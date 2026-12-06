class_name ZoneMapImage
extends RefCounted
## The picture of a zone for the map (M) and the minimap (Plan 8.1.1): the ground by
## colour, houses, rocks and trees from above, and the marks drawn over it (you, your
## party, the NPCs, the ways out and the dungeon doors).

## Pixels per cell (metre).
const PX := 4
const HOUSE := Color("#8a5a3a")
const PIECE := Color("#5d4a38")
const TREE := Color("#2f5a2a")
const ROCK := Color("#77736b")
const TREES := ["tree_oak", "tree_pine", "bush", "stump"]
const ROCKS := ["rock_small", "rock_large", "crypt_wall", "crypt_pillar", "crypt_arch"]

static var _zone_graph: Dictionary = {}
static var _instanced: Dictionary = {} # zone id -> instanced (exits that lead to dungeons)


static func make(layout: ZoneLayout, px: int = PX) -> Image:
	if layout.style == "3d":
		return _make_3d(layout, px)
	var img := Image.create(layout.size.x * px, layout.size.y * px, false, Image.FORMAT_RGBA8)
	var cells := ZoneView.ground_cells_of(layout)
	for c: Vector2i in cells:
		var col: Color = ZoneView.GROUND.get(cells[c], ZoneView.GROUND.grass)
		img.fill_rect(Rect2i(c * px, Vector2i(px, px)), col)
	for p: Dictionary in layout.pieces:
		var id := str(p.id)
		if id in TREES:
			var at: Vector2i = p.at
			var r := px if id != "bush" else px / 2
			img.fill_rect(Rect2i(at * px + Vector2i(px / 2 - r, px / 2 - r), Vector2i(r * 2, r * 2)).intersection(Rect2i(Vector2i.ZERO, img.get_size())), TREE)
			continue
		var col := ROCK if id in ROCKS else PIECE
		for c: Vector2i in layout.footprint(id, p.at, p.rot):
			if Rect2i(Vector2i.ZERO, layout.size).has_point(c):
				img.fill_rect(Rect2i(c * px, Vector2i(px, px)), col)
	if layout.band > 0: # the edge band: thick forest
		for x in layout.size.x:
			for z in layout.size.y:
				if layout.in_band(Vector2i(x, z)):
					img.fill_rect(Rect2i(Vector2i(x, z) * px, Vector2i(px, px)), TREE)
	for h: Dictionary in layout.houses:
		for c: Vector2i in layout.footprint(h.id, h.at, h.rot) + h.cells:
			img.fill_rect(Rect2i(c * px, Vector2i(px, px)), HOUSE)
	return img


## [{kind: "self"|"partner"|"npc"|"exit"|"dungeon", cell: Vector2, label, yaw}] in cells.
static func markers(layout: ZoneLayout, client: ClientSession) -> Array:
	var out := []
	var npcs := NpcDB.load_default()
	for n: Dictionary in layout.npcs:
		var w := layout.point_world(n.at)
		var cell := Vector2(w.x, w.z)
		# Plan 9.1: an NPC with a quest to give or to hand in shows its "!" or "?" in the quest's colour.
		var sign := NpcTalk.mark(str(n.id), client.quests, client.progress.level, client.class_id, QuestDB.load_default()) if client != null else ""
		if sign != "":
			out.append({"kind": "npc_quest", "sign": sign, "cell": cell, "label": tr_key(str(npcs.npc(str(n.id)).get("name", n.id))), "yaw": 0.0})
			continue
		if bool(npcs.npc(str(n.id)).get("minor", false)):
			continue # townsfolk and vendors are not marked (2026-11-27)
		out.append({"kind": "npc", "cell": cell,
			"label": tr_key(str(npcs.npc(str(n.id)).get("name", n.id))), "yaw": 0.0})
	for e: Dictionary in layout.exits:
		var r: Rect2i = e.area
		var to := str(e.to)
		out.append({"kind": "dungeon" if _is_instanced(to) else "exit", "cell": Vector2(r.position) + Vector2(r.size) / 2.0,
			"label": tr_key("ZONE_" + to.to_upper()), "yaw": 0.0})
	if client != null:
		var star: String = {"side": "quest_side", "arc": "quest_arc"}.get(QuestText.kind_of(QuestDB.load_default(), client.quests.tracked), "quest") # Plan 9
		for target: Dictionary in quest_targets(layout, client.quests, QuestDB.load_default()):
			out.append({"kind": star, "cell": target.get("at", target.get("exit", Vector2.ZERO)), "label": "", "yaw": 0.0})
		var wanted := QuestText.target_monsters(client.quests, QuestDB.load_default())
		if not wanted.is_empty():
			for mid: int in client.monsters:
				if not str(client.monsters[mid].get("type", "")) in wanted or int(client.monsters[mid].get("hp", 0)) <= 0:
					continue
				var ms := client.monster_render_state(mid)
				if not ms.is_empty():
					out.append({"kind": "foe", "cell": Vector2(ms.position.x, ms.position.z), "label": "", "yaw": 0.0})
		for id: int in client.roster:
			var rs := client.render_state(id)
			if rs.is_empty():
				continue
			var pos: Vector3 = rs.position
			out.append({"kind": "self" if id == client.my_id else "partner", "cell": Vector2(pos.x, pos.z),
				"label": str(client.roster[id].get("name", "")), "yaw": float(rs.get("facing", 0.0))})
	return out


## Where the tracked objective is on this zone's map (Plan 8.2): {at} (a cell centre) when it
## is here, {exit} (the way out toward its zone) when it is elsewhere, {} when unknown.
static func quest_target(layout: ZoneLayout, log: QuestLog, quests: QuestDB) -> Dictionary:
	var all := quest_targets(layout, log, quests)
	return all[0] if not all.is_empty() else {}


## Every unfinished objective of the tracked quest on this map, at once (several places to
## reach show together); the same exit only once.
static func quest_targets(layout: ZoneLayout, log: QuestLog, quests: QuestDB) -> Array:
	var out: Array = []
	var id := log.tracked
	if layout == null or id == "" or not log.is_active(id):
		return out
	var objs := QuestText.objectives(log, quests, id)
	var q := quests.quest(id)
	var targets: Array = []
	for i in objs.size():
		var o: Dictionary = objs[i]
		if int(log.active[id].counts[i]) >= int(o.count):
			continue
		targets.append(o)
	if objs.is_empty():
		targets.append({"type": "talk", "npc": str(q.turn_in)})
	for o: Dictionary in targets:
		var zone := str(o.get("zone", ""))
		if zone == "" and o.has("npc") and not _npc_here(layout, str(o.npc)):
			zone = _zone_of_npc(str(o.npc)) # a talk objective in another zone
		if zone != "" and zone != layout.id:
			var toward := _exit_toward(layout.id, zone)
			for e: Dictionary in layout.exits:
				if str(e.to) == toward:
					var r: Rect2i = e.area
					var spot := {"exit": Vector2(r.position) + Vector2(r.size) / 2.0}
					if not spot in out:
						out.append(spot)
			continue
		if str(o.type) in ["reach", "interact"] and layout.quest_points.has(str(o.get("point", ""))):
			var at := layout.cell_center(layout.quest_points[str(o.point)].at)
			out.append({"at": Vector2(at.x, at.z)})
			continue
		if o.has("npc"):
			for n: Dictionary in layout.npcs:
				if str(n.id) == str(o.npc):
					var w := layout.point_world(n.at)
					out.append({"at": Vector2(w.x, w.z)})
					break
	return out


static func _npc_here(layout: ZoneLayout, npc: String) -> bool:
	for n: Dictionary in layout.npcs:
		if str(n.id) == npc:
			return true
	return false


## Zone ids -> {exits: [zone ids], npcs: [npc ids]}, read once from data/zones (not instanced ones).
static func _graph() -> Dictionary:
	if _zone_graph.is_empty():
		var dir := DirAccess.open(ZoneLayout.DIR)
		if dir != null:
			for f: String in dir.get_files():
				if not f.ends_with(".json") or f.begins_with("pieces"): # pieces.json, pieces_3d.json
					continue
				var d: Variant = JSON.parse_string(FileAccess.get_file_as_string(ZoneLayout.DIR + f))
				if not d is Dictionary:
					continue
				var zid := f.get_basename()
				var ex := []
				for e: Dictionary in d.get("exits", []):
					ex.append(str(e.to))
				var np := []
				for n: Dictionary in d.get("npcs", []):
					np.append(str(n.id))
				_zone_graph[zid] = {"exits": ex, "npcs": np}
	return _zone_graph


static func _zone_of_npc(npc: String) -> String:
	var g := _graph()
	for zid: String in g:
		if npc in g[zid].npcs:
			return zid
	return ""


## The neighbour of `from` on the shortest way to `to` ("" when there is none).
static func _exit_toward(from: String, to: String) -> String:
	var g := _graph()
	var first := {} # zone -> the neighbour of from it was reached through
	var queue := [from]
	first[from] = ""
	while not queue.is_empty():
		var z: String = queue.pop_front()
		if not g.has(z):
			continue
		for nx: String in g[z].exits:
			if first.has(nx):
				continue
			first[nx] = nx if z == from else first[z]
			if nx == to:
				return first[nx]
			queue.append(nx)
	return ""


static func tr_key(key: String) -> String:
	return TranslationServer.translate(key)


static func _is_instanced(zone_id: String) -> bool:
	if not _instanced.has(zone_id):
		var z := ZoneLayout.load_id(zone_id) if FileAccess.file_exists(ZoneLayout.DIR + zone_id + ".json") else null
		_instanced[zone_id] = z != null and z.instanced
	return _instanced[zone_id]


## A 3D zone (Plan HD-0) from above: grass, painted areas, roads, buildings, pieces and plants.
static func _make_3d(layout: ZoneLayout, px: int) -> Image:
	var d := layout.data3d
	var img := Image.create(layout.size.x * px, layout.size.y * px, false, Image.FORMAT_RGBA8)
	img.fill(ZoneView.GROUND.grass)
	var k := float(px)
	var box := func(r: Rect2, col: Color) -> void:
		var ri := Rect2i(Vector2i(floori(r.position.x * k), floori(r.position.y * k)), Vector2i(maxi(1, ceili(r.size.x * k)), maxi(1, ceili(r.size.y * k))))
		ri = ri.intersection(Rect2i(Vector2i.ZERO, img.get_size()))
		if ri.has_area():
			img.fill_rect(ri, col)
	var area_col := {"dirt": ZoneView.GROUND.dirt, "water": ZoneView.GROUND.water, "bridge": ZoneView.GROUND.planks}
	for a: Dictionary in d.get("areas", []):
		if str(a.kind) == "plaza":
			var c := Vector2(float(a.center[0]), float(a.center[1]))
			var r := float(a.radius)
			for x in range(floori((c.x - r) * k), ceili((c.x + r) * k)):
				for z in range(floori((c.y - r) * k), ceili((c.y + r) * k)):
					if Vector2((x + 0.5) / k, (z + 0.5) / k).distance_to(c) <= r and x >= 0 and z >= 0 and x < img.get_width() and z < img.get_height():
						img.set_pixel(x, z, ZoneView.GROUND.cobble)
		elif area_col.has(str(a.kind)):
			var ar: Array = a.area
			box.call(Rect2(float(ar[0]), float(ar[1]), float(ar[2]), float(ar[3])), area_col[str(a.kind)])
	for p: Dictionary in d.get("paths", []):
		var from := Vector2(float(p.points[0][0]), float(p.points[0][1]))
		var to := Vector2(float(p.points[1][0]), float(p.points[1][1]))
		var hw := float(p.width) / 2.0
		box.call(Rect2(minf(from.x, to.x) - hw, minf(from.y, to.y) - hw, absf(to.x - from.x) + hw * 2.0, absf(to.y - from.y) + hw * 2.0),
			ZoneView.GROUND.road if str(p.get("terrain", "road")) == "road" else ZoneView.GROUND.dirt)
	for b: Dictionary in d.get("buildings", []):
		box.call(Rect2(float(b.at[0]), float(b.at[1]), float(b.size[0]), float(b.size[1])), HOUSE)
	for p: Dictionary in d.get("pieces", []):
		var r := Village3D.piece_rect(p, d)
		if r.size.x > 0.0:
			box.call(r, ROCK if str(p.id).begins_with("rock") or str(p.id) == "tomb" else PIECE)
	for p: Dictionary in d.get("plants", []):
		var c := Vector2(float(p.at[0]), float(p.at[1]))
		var rock := str(p.kind) == "rock_small"
		var r := 0.4 if rock else (1.0 if str(p.kind).contains("Tree") else 0.5)
		box.call(Rect2(c - Vector2(r, r), Vector2(r, r) * 2.0), ROCK if rock else TREE)
	return img
