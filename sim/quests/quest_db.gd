class_name QuestDB
extends RefCounted
## Quests as data (Plan 8.2): data/quests/<id>.json. Each quest has ordered steps; a step
## holds objectives that may be done in any order. Objectives are normalized on load
## (count defaults to 1) so the rules never guess. validate() names every broken reference.

const DIR := "res://data/quests/"
const ACTIVE_FILE := "active.json"
const TYPES := ["talk", "deliver", "kill", "collect", "reach", "interact", "scene", "choice", "hit", "hit_secondary", "dodge", "class"]

## Where load_default() reads (the test suite points it at an empty folder).
static var dir: String = DIR
static var _default: QuestDB
var _by_id: Dictionary = {}
var _order: Array = []
## Plan HD-0: the quests playable now (<dir>/active.json "quests"; empty: every quest in the folder)
## and where a player who finished them all stands ("end_place": {zone, variant, point}).
var _active: Array = []
var _end_place: Dictionary = {}


static func load_default() -> QuestDB:
	if _default == null:
		_default = load_dir(dir)
	return _default


## only_active false: every quest in the folder, active or not (tests of content that waits for its stretch).
static func load_dir(dir: String, only_active: bool = true) -> QuestDB:
	var db := QuestDB.new()
	if not DirAccess.dir_exists_absolute(dir):
		return db
	var active_path := dir.path_join(ACTIVE_FILE)
	if FileAccess.file_exists(active_path):
		var a: Variant = JSON.parse_string(FileAccess.get_file_as_string(active_path))
		if a is Dictionary:
			for id: Variant in (a as Dictionary).get("quests", []):
				db._active.append(str(id))
			if (a as Dictionary).get("end_place") is Dictionary:
				db._end_place = (a as Dictionary).end_place
	var files := Array(DirAccess.get_files_at(dir))
	files.sort()
	for f: String in files:
		if not f.ends_with(".json") or f == ACTIVE_FILE:
			continue
		var d: Variant = JSON.parse_string(FileAccess.get_file_as_string(dir.path_join(f)))
		if d is Dictionary and str((d as Dictionary).get("id", "")) != "":
			if only_active and not db._active.is_empty() and not str((d as Dictionary).id) in db._active:
				continue # waits for its stretch of the world
			db._add(_normalize(d))
	return db


## Adds a quest given as a dictionary (tests build their own).
func add(d: Dictionary) -> void:
	_add(_normalize(d))


func _add(q: Dictionary) -> void:
	if not _by_id.has(q.id):
		_order.append(q.id)
	_by_id[q.id] = q


static func _normalize(d: Dictionary) -> Dictionary:
	var q := d.duplicate(true)
	q.id = str(q.id)
	q["story"] = bool(q.get("story", false))
	q["auto"] = bool(q.get("auto", false))
	q["giver"] = str(q.get("giver", ""))
	q["turn_in"] = str(q.get("turn_in", q.giver))
	for k in ["requires", "on_done", "rewards", "dialogues"]:
		if not q.get(k) is Dictionary:
			q[k] = {}
	var steps: Array = []
	for s: Variant in q.get("steps", []):
		if not s is Dictionary:
			continue
		var step: Dictionary = (s as Dictionary).duplicate(true)
		if not step.get("on_done") is Dictionary:
			step["on_done"] = {}
		var objs: Array = []
		for o: Variant in step.get("objectives", []):
			if o is Dictionary:
				var ob: Dictionary = (o as Dictionary).duplicate(true)
				ob["type"] = str(ob.get("type", ""))
				ob["count"] = maxi(1, int(ob.get("count", 1)))
				objs.append(ob)
		step["objectives"] = objs
		steps.append(step)
	q["steps"] = steps
	return q


func quest(id: String) -> Dictionary:
	return _by_id.get(id, {})


## The quests listed as active (Plan HD-0); empty when the folder has no active.json.
func active_ids() -> Array[String]:
	var out: Array[String] = []
	out.assign(_active)
	return out


## Where a player who finished every active quest stands: {zone, variant, point} ({} if nowhere).
func end_place() -> Dictionary:
	return _end_place


## Whether the group stays locked until the character has the tutorial_done mark: while some
## loaded quest gives it (prologo_2), or when there is no active list at all (the old world, tests).
## Plan HD-0: with only the eve active nobody could ever earn it, so the group is open.
func tutorial_locks() -> bool:
	if _active.is_empty():
		return true
	for id: String in _by_id:
		var marks: Variant = (_by_id[id].on_done as Dictionary).get("marks", [])
		if marks is Array and "tutorial_done" in marks:
			return true
	return false


## The scenes the loaded quests play (objectives and on_done).
func scene_ids() -> Array[String]:
	var out: Array[String] = []
	for id: String in _order:
		var q: Dictionary = _by_id[id]
		var ods: Array = [q.get("on_done", {})]
		for st: Dictionary in q.steps:
			ods.append(st.get("on_done", {}))
			for o: Dictionary in st.get("objectives", []):
				if str(o.get("scene", "")) != "" and not str(o.scene) in out:
					out.append(str(o.scene))
		for od: Variant in ods:
			if od is Dictionary and str((od as Dictionary).get("scene", "")) not in ["", "<null>"] and not str(od.scene) in out:
				out.append(str(od.scene))
	return out


func ids() -> Array:
	return _order.duplicate()


func by_giver(npc: String) -> Array:
	return _order.filter(func(id: String) -> bool: return _by_id[id].giver == npc)


func by_turn_in(npc: String) -> Array:
	return _order.filter(func(id: String) -> bool: return _by_id[id].turn_in == npc)


static func _has_text(key: String) -> bool:
	return key != "" and TranslationServer.translate(key) != key


## Problems in the data, as readable lines (empty when everything is fine).
func validate(npcs: NpcDB, monsters: MonsterDB, items: ItemDB, zones_dir: String, dialogues_dir: String,
		cutscenes_dir: String) -> Array[String]:
	var errors: Array[String] = []
	var zone_points := {} # zone id -> {point id: true} (null when the zone does not exist)
	var point_ok := func(zone: String, point: String) -> bool:
		if not zone_points.has(zone):
			var path := zones_dir.path_join(zone + ".json")
			var pts := {}
			if FileAccess.file_exists(path):
				var z: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
				if z is Dictionary:
					for p: Variant in (z as Dictionary).get("quest_points", []):
						if p is Dictionary:
							pts[str(p.get("id", ""))] = true
					for v: Variant in ((z as Dictionary).get("variants", {}) as Dictionary).values():
						for p: Variant in (v as Dictionary).get("quest_points", []) if v is Dictionary else []:
							if p is Dictionary:
								pts[str(p.get("id", ""))] = true
				zone_points[zone] = pts
			else:
				zone_points[zone] = null
		return zone_points[zone] != null and (zone_points[zone] as Dictionary).has(point)
	var npc_ok := func(id: String) -> bool: return not npcs.npc(id).is_empty()
	var file_ok := func(dir: String, id: String) -> bool: return id != "" and FileAccess.file_exists(dir.path_join(id + ".json"))
	for id: String in _order:
		var q: Dictionary = _by_id[id]
		var err := func(msg: String) -> void: errors.append("%s: %s" % [id, msg])
		for k in ["name", "summary"]:
			if not _has_text(str(q.get(k, ""))):
				err.call("texto sin traducir '%s'" % q.get(k, ""))
		if q.giver != "" and not npc_ok.call(q.giver):
			err.call("PNJ desconocido '%s'" % q.giver)
		if q.turn_in != "" and not npc_ok.call(q.turn_in):
			err.call("PNJ desconocido '%s'" % q.turn_in)
		if q.steps.is_empty():
			err.call("sin pasos")
		for prev: Variant in (q.requires as Dictionary).get("quests", []):
			if not _by_id.has(str(prev)):
				err.call("misión previa desconocida '%s'" % prev)
		for dk: String in (q.dialogues as Dictionary):
			if not file_ok.call(dialogues_dir, str(q.dialogues[dk])):
				err.call("diálogo desconocido '%s'" % q.dialogues[dk])
		var dones: Array = [q.on_done]
		for step: Dictionary in q.steps:
			dones.append(step.on_done)
			if not _has_text(str(step.get("text", ""))):
				err.call("texto sin traducir '%s'" % step.get("text", ""))
			for o: Dictionary in step.objectives:
				var t: String = o.type
				if not t in TYPES:
					err.call("tipo de objetivo desconocido '%s'" % t)
					continue
				if t in ["talk", "deliver", "interact"] or o.has("npc"):
					if t != "interact" and not npc_ok.call(str(o.get("npc", ""))):
						err.call("PNJ desconocido '%s'" % o.get("npc", ""))
				if o.has("dialogue") and not file_ok.call(dialogues_dir, str(o.dialogue)):
					err.call("diálogo desconocido '%s'" % o.dialogue)
				if t in ["kill", "collect", "hit", "hit_secondary"]:
					var m := str(o.get("monster", o.get("from", "")))
					if monsters.get_type(m).is_empty():
						err.call("monstruo desconocido '%s'" % m)
				if t in ["collect", "deliver"]:
					if not items.is_quest(str(o.get("item", ""))):
						err.call("objeto de misión desconocido '%s'" % o.get("item", ""))
				if t in ["reach", "interact"] and not point_ok.call(str(o.get("zone", "")), str(o.get("point", ""))):
					err.call("punto de misión desconocido '%s' en '%s'" % [o.get("point", ""), o.get("zone", "")])
				if t == "scene" and not file_ok.call(cutscenes_dir, str(o.get("scene", ""))):
					err.call("escena desconocida '%s'" % o.get("scene", ""))
				if t == "choice" and (o.get("any_flag", []) as Array).is_empty():
					err.call("elección sin marcas (any_flag)")
		for od: Dictionary in dones:
			if od.get("scene") != null and str(od.get("scene", "")) != "" and not file_ok.call(cutscenes_dir, str(od.scene)):
				err.call("escena desconocida '%s'" % od.scene)
			if str(od.get("next", "")) != "" and not _by_id.has(str(od.next)):
				err.call("misión siguiente desconocida '%s'" % od.next)
		for it: Variant in (q.rewards as Dictionary).get("items", []) + (q.rewards as Dictionary).get("choice", []):
			if items.base(str(it)).is_empty():
				err.call("objeto desconocido '%s'" % it)
	return errors
