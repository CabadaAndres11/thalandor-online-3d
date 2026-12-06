class_name QuestText
extends RefCounted
## How quests read on screen (Plan 8.2): objective lines with their counts, shared by the
## tracker and the journal, and which quest points the local player should see.


static func _tr(key: String) -> String:
	return TranslationServer.translate(key)


## The objectives of a quest's current step for this log ([] when ready to turn in).
static func objectives(log: QuestLog, quests: QuestDB, id: String) -> Array:
	var q := quests.quest(id)
	if q.is_empty() or not log.is_active(id):
		return []
	var step := int(log.active[id].step)
	return q.steps[step].objectives if step < (q.steps as Array).size() else []


## One line per objective of the current step, e.g. "Lobo cazador 3/5".
static func objective_lines(log: QuestLog, quests: QuestDB, id: String, bag: Inventory) -> Array:
	var out: Array = []
	var objs := objectives(log, quests, id)
	if objs.is_empty() and log.is_active(id):
		var q := quests.quest(id)
		var npc := NpcDB.load_default().npc(str(q.turn_in))
		return [_tr("UI_QUEST_TURN_IN") % _tr(str(npc.get("name", q.turn_in)))]
	for i in objs.size():
		var o: Dictionary = objs[i]
		var have := int(log.active[id].counts[i])
		var need := int(o.count)
		var line := ""
		match str(o.type):
			"kill":
				line = "%s %d/%d" % [_tr(str(MonsterDB.load_default().get_type(str(o.monster)).get("name", o.monster))), have, need]
			"collect":
				have = mini(need, bag.count_of(str(o.item)) if bag != null else have)
				line = "%s %d/%d" % [_tr(str(ItemDB.load_default().base(str(o.item)).get("name", o.item))), have, need]
			"talk", "deliver":
				var npc := NpcDB.load_default().npc(str(o.npc))
				line = _tr("UI_QUEST_TALK" if str(o.type) == "talk" else "UI_QUEST_DELIVER") % _tr(str(npc.get("name", o.npc)))
			"reach", "interact":
				line = _tr(str(o.get("label", "UI_QUEST_REACH" if str(o.type) == "reach" else "UI_QUEST_EXAMINE")))
			"hit", "hit_secondary":
				line = "%s %d/%d" % [_tr("UI_QUEST_HIT_SECONDARY" if str(o.type) == "hit_secondary" else "UI_QUEST_HIT") % _tr(str(MonsterDB.load_default().get_type(str(o.monster)).get("name", o.monster))), have, need]
			"dodge":
				line = "%s %d/%d" % [_tr("UI_QUEST_DODGE"), have, need]
			"class":
				line = _tr("UI_QUEST_CLASS")
		# The tutorial says it its own way (Plan 8.3a): a label with the count when there is one.
		if o.has("label") and not str(o.type) in ["reach", "interact"]:
			line = _tr(str(o.label)) + (" %d/%d" % [have, need] if need > 1 else "")
		if line != "":
			out.append(("✓ " if have >= need else "") + line)
	return out


## The text of the step being done (or of the last one when all are done).
static func step_text(log: QuestLog, quests: QuestDB, id: String) -> String:
	var q := quests.quest(id)
	if q.is_empty() or not log.is_active(id):
		return ""
	var step := mini(int(log.active[id].step), (q.steps as Array).size() - 1)
	return _tr(str(q.steps[step].get("text", "")))


## The monster types the player's current objectives need (kill, hit, collect), Plan 8.3d.
static func target_monsters(log: QuestLog, quests: QuestDB) -> Array:
	var out: Array = []
	for id: String in log.active:
		var objs := objectives(log, quests, id)
		for i in objs.size():
			var o: Dictionary = objs[i]
			if int(log.active[id].counts[i]) >= int(o.count):
				continue
			var t := str(o.get("monster", o.get("from", ""))) if str(o.type) in ["kill", "hit", "hit_secondary", "collect"] else ""
			if t != "" and not t in out:
				out.append(t)
	return out


## True when this player is done with a quest point (Plan 8.3d: the rubble is moved away):
## its quest is finished, its step is behind, or its objective there is complete.
static func point_done(log: QuestLog, quests: QuestDB, point: String) -> bool:
	for id: String in quests.ids():
		var q := quests.quest(id)
		for s in (q.steps as Array).size():
			var objs: Array = q.steps[s].objectives
			for i in objs.size():
				var o: Dictionary = objs[i]
				if str(o.get("point", "")) != point or not str(o.type) in ["reach", "interact"]:
					continue
				if log.is_done(id):
					return true
				if log.is_active(id):
					var step := int(log.active[id].step)
					if step > s or (step == s and int(log.active[id].counts[i]) >= int(o.count)):
						return true
	return false


## The quest points of a zone the local player has an objective for right now.
static func visible_points(points: Dictionary, log: QuestLog, quests: QuestDB, zone_id: String) -> Array:
	var out: Array = []
	for id: String in log.active:
		var objs := objectives(log, quests, id)
		for i in objs.size():
			var o: Dictionary = objs[i]
			if not str(o.type) in ["reach", "interact"] or int(log.active[id].counts[i]) >= int(o.count):
				continue
			if o.has("zone") and str(o.zone) != zone_id:
				continue
			var pt := str(o.get("point", ""))
			if points.has(pt) and not pt in out:
				out.append(pt)
	return out


## Quest signs: the story in gold, side quests (not story) in sky blue (Plan 9).
const STORY_COLOR := Color("#ffcc33")
const SIDE_COLOR := Color("#5cc8ff")
## Plan 9.4: a side story of its own ("arc" in the quest, e.g. "espora"), in violet.
const ARC_COLOR := Color("#c98bff")


## "story", "arc" or "side": which kind of quest this is (story unless it says not).
static func kind_of(quests: QuestDB, id: String) -> String:
	var q := quests.quest(id)
	if q.is_empty() or bool(q.get("story", true)):
		return "story"
	return "arc" if str(q.get("arc", "")) != "" else "side"


## The colour of a quest's signs and title.
static func color_of(quests: QuestDB, id: String) -> Color:
	match kind_of(quests, id):
		"arc":
			return ARC_COLOR
		"side":
			return SIDE_COLOR
	return STORY_COLOR


## The colour of a sign kind ("!", "?side", "!arc", "!grey"...).
static func sign_color(sign: String) -> Color:
	if sign == "!grey":
		return Color(0.6, 0.6, 0.6)
	if sign.ends_with("arc"):
		return ARC_COLOR
	return SIDE_COLOR if sign.ends_with("side") else STORY_COLOR


static func is_side(quests: QuestDB, id: String) -> bool:
	var q := quests.quest(id)
	return not q.is_empty() and not bool(q.get("story", true)) # like NpcTalk.mark: story unless it says not


## True when the active quest that wants this point is a side quest.
static func point_is_side(log: QuestLog, quests: QuestDB, point: String) -> bool:
	for id: String in log.active:
		for o: Dictionary in objectives(log, quests, id):
			if str(o.get("point", "")) == point:
				return is_side(quests, id)
	return false


## The colour of the quest that wants this point (the story's gold if none).
static func point_color(log: QuestLog, quests: QuestDB, point: String) -> Color:
	for id: String in log.active:
		for o: Dictionary in objectives(log, quests, id):
			if str(o.get("point", "")) == point:
				return color_of(quests, id)
	return STORY_COLOR


## An interact point the local player can examine from `pos` ("" if none).
static func interact_point_near(points: Dictionary, log: QuestLog, quests: QuestDB, zone_id: String, pos: Vector3) -> String:
	for id: String in log.active:
		for o: Dictionary in objectives(log, quests, id):
			if str(o.type) != "interact" or (o.has("zone") and str(o.zone) != zone_id):
				continue
			var pt: Variant = points.get(str(o.get("point", "")))
			if pt != null and Vector2(pos.x - (pt.at.x + 0.5), pos.z - (pt.at.y + 0.5)).length() <= maxf(QuestRules.INTERACT_RANGE, float(pt.radius)):
				return str(o.point)
	return ""


## Playtest HD-0: a quest point this close to an NPC with a «?» hides its glow (the sign wins).
const SIGN_COVER_M := 2.5


static func under_a_sign(at: Vector2, signs: Array[Vector2]) -> bool:
	return signs.any(func(s: Vector2) -> bool: return s.distance_to(at) < SIGN_COVER_M)
