

class_name MonsterAI
extends RefCounted
## Monster brains (deterministic, run by the host each tick):
##   IDLE   -> a visible player inside aggro_range (or damage) -> CHASE
##   CHASE  -> follows a path (or straight line) to its target; in attack_range -> ATTACK
##   ATTACK -> casts its first ready ability at the target
##   RETURN -> beyond leash_range, no valid target or target unreachable: walks home,
##             then heals fully and forgets its threat -> IDLE
## The target is the valid player with most threat; it only switches when another
## has more than threat_switch_margin above the current one.
## Behaviors (data/monsters "behavior"):
##   melee        the above
##   charger      also charges ("charge": {ability, min_range, max_range}) when the
##                target is in that band and in sight; still while it warns and runs
##   ranged_kite  backs away while the target is closer than kite_range (shoots when
##                it cannot back away)
##   boss         phases by health (phase_for): 1 cleaves; from "jump.from_phase" it
##                also leaps at a player (a warned area); from "summon.from_phase" it
##                calls goblins every summon.every_s; "specials" ([{ability, from_phase,
##                min_range?, max_range?, at?: "self"}]) are tried in order before its
##                basic attack, and "phase_abilities" ({"<phase>": ability}) is cast once
##                on itself when that phase starts
## "pack": true monsters wake the IDLE ones of their type (or of their "pack_group") within
## pack_radius.

const REPATH_S := 0.5
const UNREACHABLE_S := 3.0
const HOME_ARRIVE := 0.5
const TERRAIN_RADIUS := 0.45


static func tick(world: SimWorld, m: MonsterState) -> void:
	if not m.is_alive():
		return
	if m.team == CombatEntity.TEAM_PLAYERS:
		_tick_ally(world, m)
		return
	if m.fled or str(m.def.get("behavior", "")) == "dummy":
		m.threat.clear()
		return # a fleeing boss or the training dummy never fights (Plan 8.3a)
	if m.ai == MonsterState.RETURN:
		_go_home(world, m)
		return
	if str(m.def.get("behavior", "")) == "boss":
		_update_phase(world, m)
	if m.forced_ticks > 0 or world.tick < m.busy_until:
		return # charging
	_clean_threat(world, m)
	if m.threat.is_empty():
		if m.ai != MonsterState.IDLE:
			_start_return(m)
			return
		var seen := _nearest_visible(world, m, float(m.def.get("aggro_range", 8.0)))
		if seen == null:
			return
		m.add_threat(seen.id, 1.0)
	if m.ai == MonsterState.IDLE:
		_alert_pack(world, m)
	if Effects.flat(m.position).distance_to(Effects.flat(m.home)) > float(m.def.get("leash_range", 20.0)):
		_start_return(m)
		return
	var target := _pick_target(world, m)
	if target == null:
		_start_return(m)
		return
	m.target_id = target.id
	var gap := Effects.flat(m.position).distance_to(Effects.flat(target.position)) - target.radius
	var rooted := bool(m.def.get("rooted", false))
	if m.def.has("summon") and str(m.def.get("behavior", "")) != "boss":
		_maybe_summon(world, m) # Plan 9.4: the fungal maw grows sproutlings while it fights
	match str(m.def.get("behavior", "melee")):
		"ranged_kite":
			if not rooted and gap < float(m.def.get("kite_range", 5.0)) and _back_away(world, m, target):
				m.ai = MonsterState.CHASE
				return
		"boss":
			_maybe_summon(world, m)
			if _try_phase_ability(world, m) or _try_jump(world, m, target, gap) or _try_special(world, m, target, gap):
				m.ai = MonsterState.ATTACK
				return
		"charger":
			if _try_charge(world, m, target, gap):
				m.ai = MonsterState.ATTACK
				return
	# Nobody attacks through a wall: without a clear line they walk closer around the obstacle.
	if gap <= float(m.def.get("attack_range", 1.5)) and world.pathfinder().clear_line(m.position, target.position):
		m.ai = MonsterState.ATTACK
		m.unreachable_ticks = 0
		var to := Effects.flat(target.position) - Effects.flat(m.position)
		if to.length() > 0.01:
			m.facing = atan2(to.x, to.y)
		for ab: String in m.def.get("abilities", []):
			# Plan 9.4: an ability with a shorter reach than the gap is skipped (the maw bites
			# close and grabs from afar).
			if gap > float(world.abilities.resolved(ab, "", world.upgrades).get("range", 999.0)) + 0.5:
				continue
			if Combat.try_cast(world, m, ab, target.position):
				break
		return
	if rooted:
		# Plan 9.4: rooted in the ground, it never walks; a foe that keeps well away is let go.
		m.ai = MonsterState.ATTACK
		if gap > float(m.def.get("aggro_range", 8.0)) * 1.5:
			m.threat.erase(target.id)
		return
	m.ai = MonsterState.CHASE
	if not _move_toward(world, m, target.position):
		m.unreachable_ticks += 1
		if m.unreachable_ticks > world.ticks(UNREACHABLE_S):
			_start_return(m)
	else:
		m.unreachable_ticks = 0


const ALLY_FOLLOW_MAX := 4.0
const ALLY_TELEPORT := 25.0
const ALLY_SEE := 20.0


## An allied summon: stays near its owner (2-4 m), attacks what the owner last damaged or
## whoever is attacking the owner, and jumps to the owner when left more than 25 m behind.
static func _tick_ally(world: SimWorld, m: MonsterState) -> void:
	var owner := world.entity(m.summoned_by)
	if owner == null or m.forced_ticks > 0 or world.tick < m.busy_until:
		return
	var away := Effects.flat(m.position).distance_to(Effects.flat(owner.position))
	if away > ALLY_TELEPORT:
		m.position = owner.position + Vector3(1.5, 0, 0)
		return
	var target := _ally_target(world, m, owner)
	if target != null:
		m.target_id = target.id
		var gap := Effects.flat(m.position).distance_to(Effects.flat(target.position)) - target.radius
		if gap <= float(m.def.get("attack_range", 1.5)) and world.pathfinder().clear_line(m.position, target.position):
			var to := Effects.flat(target.position) - Effects.flat(m.position)
			if to.length() > 0.01:
				m.facing = atan2(to.x, to.y)
			for ab: String in m.def.get("abilities", []):
				if Combat.try_cast(world, m, ab, target.position):
					break
		else:
			_move_toward(world, m, target.position)
		return
	m.target_id = 0
	if away > ALLY_FOLLOW_MAX:
		_move_toward(world, m, owner.position)


static func _ally_target(world: SimWorld, m: MonsterState, owner: CombatEntity) -> CombatEntity:
	var last := world.entity(owner.last_target_id)
	if last != null and last.team != m.team and last.is_alive() \
			and Effects.flat(last.position).distance_to(Effects.flat(owner.position)) <= ALLY_SEE:
		return last
	for o: CombatEntity in Effects.enemies_of(world, m):
		if o.target_id == owner.id and Effects.flat(o.position).distance_to(Effects.flat(owner.position)) <= ALLY_SEE:
			return o
	return null


static func _valid_target(e: CombatEntity) -> bool:
	return e != null and e.team == CombatEntity.TEAM_PLAYERS and e.is_alive() and not e.has_status("stealth") \
			and not e.has_status("in_scene")


static func _clean_threat(world: SimWorld, m: MonsterState) -> void:
	for id: int in m.threat.keys():
		if not _valid_target(world.entity(id)):
			m.threat.erase(id)


static func _nearest_visible(world: SimWorld, m: MonsterState, reach: float) -> CombatEntity:
	var best: CombatEntity = null
	var best_d := INF
	for p: CombatEntity in Effects.enemies_of(world, m): # players and allied summons
		if not _valid_target(p):
			continue
		var d := Effects.flat(p.position).distance_to(Effects.flat(m.position))
		# Only players it can see: nobody notices you through a wall.
		if d <= reach and d < best_d and world.pathfinder().clear_line(m.position, p.position):
			best = p
			best_d = d
	return best


static func _pick_target(world: SimWorld, m: MonsterState) -> CombatEntity:
	# Provocar: while taunted it attacks whoever taunted it, whatever the threat.
	for s: StatusEffect in m.statuses:
		if s.kind == "taunted":
			var taunter := world.entity(s.source_id)
			if _valid_target(taunter):
				if not m.threat.has(taunter.id):
					m.add_threat(taunter.id, 1.0)
				return taunter
	var current := world.entity(m.target_id) if m.threat.has(m.target_id) else null
	var best_id := -1
	var best_threat := -1.0
	for id: int in m.threat:
		if float(m.threat[id]) > best_threat:
			best_threat = m.threat[id]
			best_id = id
	if current != null and _valid_target(current):
		var current_threat := float(m.threat[m.target_id])
		if best_threat <= current_threat * (1.0 + world.balance.threat_switch_margin):
			return current
	return world.entity(best_id) if best_id >= 0 else null


## One tick of movement toward `goal`; false when there is no way to get there.
static func _move_toward(world: SimWorld, m: MonsterState, goal: Vector3) -> bool:
	var pf := world.pathfinder()
	var step := m.speed() / float(world.balance.tick_rate)
	if step <= 0.0:
		return true # rooted or stunned: not unreachable, just stuck for now
	var waypoint := Effects.flat(goal)
	if not pf.clear_line(m.position, goal):
		var goal_flat := Effects.flat(goal)
		if world.tick >= m.repath_tick or m.path_goal.distance_to(goal_flat) > 1.0:
			m.path = pf.path(m.position, goal)
			m.path_index = 0
			m.path_goal = goal_flat
			m.repath_tick = world.tick + world.ticks(REPATH_S)
		if m.path.is_empty():
			return false
		while m.path_index < m.path.size() - 1 and Effects.flat(m.position).distance_to(m.path[m.path_index]) < step:
			m.path_index += 1
		waypoint = m.path[mini(m.path_index, m.path.size() - 1)]
	var to := waypoint - Effects.flat(m.position)
	if to.length() < 0.001:
		return true
	var move := to.normalized() * minf(step, to.length())
	# Paths run through cell centres: bodies wider than half a cell would snag on
	# corners, so terrain collision uses at most TERRAIN_RADIUS (hits use m.radius).
	m.position = Movement.move_circle(m.position, move, minf(m.radius, TERRAIN_RADIUS), world.map)
	m.facing = atan2(to.x, to.y)
	return true


static func _start_return(m: MonsterState) -> void:
	m.ai = MonsterState.RETURN
	# Plan 9.3: losing its target heals it at once (not only once home), so it cannot be
	# pulled away, worn down and caught again on its way back.
	m.hp = m.stats.max_hp
	m.statuses.clear()
	m.target_id = 0
	m.threat.clear()
	m.path = PackedVector2Array()
	m.path_goal = Vector2.INF
	m.unreachable_ticks = 0


static func _go_home(world: SimWorld, m: MonsterState) -> void:
	if Effects.flat(m.position).distance_to(Effects.flat(m.home)) <= HOME_ARRIVE:
		m.ai = MonsterState.IDLE
		m.hp = m.stats.max_hp
		m.statuses.clear()
		m.threat.clear()
		m.phase_casts.clear()
		dismiss_minions(world, m)
		return
	if not _move_toward(world, m, m.home):
		m.position = m.home # walled in: never stay stuck away from home


## Wakes the idle pack mates (same type, within pack_radius) with this monster's threat.
static func _alert_pack(world: SimWorld, m: MonsterState) -> void:
	if not bool(m.def.get("pack", false)):
		return
	var reach := float(m.def.get("pack_radius", 10.0))
	for e: CombatEntity in world.monsters.values():
		var o := e as MonsterState
		if o == null or o == m or not o.is_alive() or _pack_of(o) != _pack_of(m) or o.ai != MonsterState.IDLE:
			continue
		if Effects.flat(o.position).distance_to(Effects.flat(m.position)) > reach:
			continue
		for id: int in m.threat:
			if not o.threat.has(id):
				o.add_threat(id, 1.0)


static func _pack_of(m: MonsterState) -> String:
	return str(m.def.get("pack_group", m.type_id))


## Charger: starts the charge when the target is in the charge band and in sight.
static func _try_charge(world: SimWorld, m: MonsterState, target: CombatEntity, gap: float) -> bool:
	var c: Dictionary = m.def.get("charge", {})
	var id := str(c.get("ability", ""))
	if id == "" or gap < float(c.get("min_range", 3.0)) or gap > float(c.get("max_range", 8.0)):
		return false
	if not world.pathfinder().clear_line(m.position, target.position):
		return false
	if not Combat.try_cast(world, m, id, target.position):
		return false
	var windup := 0.0
	for eff: Dictionary in world.abilities.get_ability(id).get("effects", []):
		windup = maxf(windup, float(eff.get("windup_s", 0.0)))
	m.busy_until = world.tick + world.ticks(windup) + 1
	return true


## Ranged kiter: one step straight away from the target; false when it cannot move
## back (a wall), so it fights instead.
static func _back_away(world: SimWorld, m: MonsterState, target: CombatEntity) -> bool:
	var away := Effects.flat(m.position) - Effects.flat(target.position)
	if away.length() < 0.01:
		away = -Effects.forward(m.facing)
	var dir := away.normalized()
	var step := m.speed() / float(world.balance.tick_rate)
	if step <= 0.0:
		return false
	var before := m.position
	m.position = Movement.move_circle(m.position, dir * step, minf(m.radius, TERRAIN_RADIUS), world.map)
	if Effects.flat(m.position).distance_to(Effects.flat(before)) < step * 0.5:
		m.position = before
		return false
	m.facing = atan2(dir.x, dir.y)
	return true


## Boss phase for a health fraction: 1 above 66 %, 2 above 33 %, then 3.
static func phase_for(fraction: float) -> int:
	if fraction > 0.66:
		return 1
	if fraction > 0.33:
		return 2
	return 3


static func _update_phase(world: SimWorld, m: MonsterState) -> void:
	var p := phase_for(m.hp / maxf(m.stats.max_hp, 1.0))
	if p != m.phase:
		m.phase = p
		world.emit(["boss_phase", m.id, p])


## Boss leap: a warned area on the target; the boss lands there when it goes off.
static func _try_jump(world: SimWorld, m: MonsterState, target: CombatEntity, gap: float) -> bool:
	var j: Dictionary = m.def.get("jump", {})
	var id := str(j.get("ability", ""))
	if id == "" or m.phase < int(j.get("from_phase", 2)):
		return false
	# Centre to centre, the same distance the area is clamped to (never short of the
	# target, so never inside the wall it stands against), and only with a clear line.
	var dist := Effects.flat(m.position).distance_to(Effects.flat(target.position))
	if gap < float(j.get("min_range", 4.0)) or dist > minf(float(j.get("max_range", 14.0)), float(world.abilities.get_ability(id).get("range", 14.0))):
		return false
	if not world.pathfinder().clear_line(m.position, target.position):
		return false
	if not Combat.try_cast(world, m, id, target.position):
		return false
	var delay := 0.0
	for eff: Dictionary in world.abilities.get_ability(id).get("effects", []):
		delay = maxf(delay, float(eff.get("delay_s", 0.0)))
	m.busy_until = world.tick + world.ticks(delay) + 1
	return true


## Boss: the ability of its current phase ("phase_abilities"), once, aimed at itself.
static func _try_phase_ability(world: SimWorld, m: MonsterState) -> bool:
	var id := str((m.def.get("phase_abilities", {}) as Dictionary).get(str(m.phase), ""))
	if id == "" or m.phase_casts.has(m.phase):
		return false
	if not Combat.try_cast(world, m, id, m.position):
		return false
	m.phase_casts.append(m.phase)
	m.busy_until = world.tick + world.ticks(_wait_s(world, id)) + 1
	return true


## Boss: the first ready "specials" entry its phase and the target's distance allow.
## It stands still while the ability warns (its delay or windup).
static func _try_special(world: SimWorld, m: MonsterState, target: CombatEntity, gap: float) -> bool:
	for s: Dictionary in m.def.get("specials", []):
		var id := str(s.get("ability", ""))
		if m.phase < int(s.get("from_phase", 1)) or world.tick < int(m.cooldowns.get(id, 0)):
			continue
		if gap < float(s.get("min_range", 0.0)) or gap > float(s.get("max_range", INF)):
			continue
		var on_self := str(s.get("at", "")) == "self"
		if not on_self and not world.pathfinder().clear_line(m.position, target.position):
			continue
		if not on_self:
			var to := Effects.flat(target.position) - Effects.flat(m.position)
			if to.length() > 0.01:
				m.facing = atan2(to.x, to.y)
		if Combat.try_cast(world, m, id, m.position if on_self else target.position):
			m.busy_until = world.tick + world.ticks(_wait_s(world, id)) + 1
			return true
	return false


## Seconds an ability keeps its caster still: its longest delay or windup.
static func _wait_s(world: SimWorld, id: String) -> float:
	var wait := 0.0
	for eff: Dictionary in world.abilities.get_ability(id).get("effects", []):
		wait = maxf(wait, maxf(float(eff.get("delay_s", 0.0)), float(eff.get("windup_s", 0.0))))
	return wait


## Boss call: `count` monsters of summon.type around it, fighting its targets.
static func _maybe_summon(world: SimWorld, m: MonsterState) -> void:
	var s: Dictionary = m.def.get("summon", {})
	if s.is_empty() or m.phase < int(s.get("from_phase", 3)) or world.tick < m.next_summon_tick:
		return
	m.next_summon_tick = world.tick + world.ticks(float(s.get("every_s", 20.0)))
	m.minions = m.minions.filter(func(id: int) -> bool:
		var e := world.entity(id)
		return e != null and e.is_alive())
	var room := int(s.get("max_alive", 6)) - m.minions.size()
	var count := mini(int(s.get("count", 3)), room)
	for i in count:
		var a := TAU * float(i) / float(maxi(count, 1)) + m.facing
		var pos := m.position + Vector3(sin(a), 0, cos(a)) * (m.radius + 1.5)
		if world.map.is_solid(Vector2i(floori(pos.x), floori(pos.z))):
			pos = m.position
		var g_type := str(s.get("type", "cultist"))
		var g := MonsterDB.load_default().make(g_type, world.next_monster_id(), pos, world,
			m.level if m.level > 1 else world.monster_level({}, MonsterDB.load_default().get_type(g_type)))
		Spawner.scale_health(world, g, 1.0)
		g.summoned_by = m.id
		for pid: int in m.threat:
			g.add_threat(pid, 1.0)
		world.add_entity(g)
		m.minions.append(g.id)
		world.emit(["spawned", g.id, g.type_id, g.position])


## A boss's called monsters leave with it (reset at home, or its death): they never
## respawn, so they would otherwise pile up between attempts.
static func dismiss_minions(world: SimWorld, m: MonsterState) -> void:
	for id: int in m.minions:
		if world.monsters.has(id):
			world.remove_entity(id)
	m.minions.clear()
	m.next_summon_tick = 0
