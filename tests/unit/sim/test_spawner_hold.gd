extends GutTest
## Plan 9: a boss keeps its spawn point's respawn_s; a spawn can hold its respawns while some
## player in the world is on given steps of a quest (the zombie mansion's heralds).

const HOLD := {"quest": "mansion_zombie", "steps": [2.0, 3.0]} # as JSON reads it


func _world(spawns: Array) -> SimWorld:
	var map := CollisionMap.from_layout({"size": [40, 40], "spawn": [20, 20], "blocks": [],
		"respawn_point": [20, 20], "spawns": spawns})
	return SimWorld.new(Balance.load_from(), map, 3)


func _alive(w: SimWorld) -> Array:
	return w.monsters.values().filter(func(m: CombatEntity) -> bool: return m.is_alive())


func _kill_all(w: SimWorld) -> void:
	for m: CombatEntity in _alive(w):
		Damage.apply(m, {"amount": 999999.0, "crit": false, "dodged": false, "absorbed": 0.0}, w)


func _run(w: SimWorld, seconds: float) -> void:
	for i in w.ticks(seconds):
		w.step({})


func _on_step(w: SimWorld, step: int) -> PlayerState:
	var p := w.add_player(1, Vector3(1, 0, 1))
	p.quests.active["mansion_zombie"] = {"step": step, "counts": [0]}
	return p


func test_boss_uses_point_respawn() -> void:
	var w := _world([{"type": "cult_acolyte", "at": [30, 30], "count": 1, "radius": 0, "boss_respawn_s": 300}])
	w.step({})
	_kill_all(w)
	_run(w, 200)
	assert_eq(_alive(w).size(), 0, "not back at the default 180 s")
	_run(w, 101)
	assert_eq(_alive(w).size(), 1, "back after its own 300 s")


func test_hold_pauses_while_quest_on_step() -> void:
	var w := _world([{"type": "marked_hound", "at": [30, 30], "count": 1, "radius": 0, "respawn_s": 5, "hold": HOLD}])
	var p := _on_step(w, 2)
	w.step({})
	_kill_all(w)
	_run(w, 10)
	assert_eq(_alive(w).size(), 0, "held while someone is on step 2")
	p.quests.active.erase("mansion_zombie")
	_run(w, 1)
	assert_eq(_alive(w).size(), 1, "back once nobody is on those steps")


func test_hold_ignores_other_steps() -> void:
	var w := _world([{"type": "marked_hound", "at": [30, 30], "count": 1, "radius": 0, "respawn_s": 5, "hold": HOLD}])
	_on_step(w, 1)
	w.step({})
	_kill_all(w)
	_run(w, 10)
	assert_eq(_alive(w).size(), 1, "step 1 does not hold it")


## Review fix: the herald-kill step itself (2) must not hold, or a herald killed without
## credit never comes back for whoever still needs it.
func test_zone_hold_lets_the_kill_step_respawn() -> void:
	var yard := ZoneLayout.load_id("cementerio")
	var hold: Dictionary = yard.spawns.filter(func(s: Dictionary) -> bool: return s.type == "undead_herald")[0].hold
	var w := _world([{"type": "marked_hound", "at": [30, 30], "count": 1, "radius": 0, "respawn_s": 5, "hold": hold}])
	_on_step(w, 2)
	w.step({})
	_kill_all(w)
	_run(w, 10)
	assert_eq(_alive(w).size(), 1, "back for a player still on the kill step")


## Review fix: a boss keeps balance.boss_respawn_s unless its point opts in with boss_respawn_s.
func test_boss_point_respawn_needs_opt_in() -> void:
	var w := _world([{"type": "cult_acolyte", "at": [30, 30], "count": 1, "radius": 0, "respawn_s": 60}])
	w.step({})
	_kill_all(w)
	_run(w, 100)
	assert_eq(_alive(w).size(), 0, "respawn_s alone does not change a boss's time")
