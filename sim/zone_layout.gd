class_name ZoneLayout
extends RefCounted
## A zone of the world as data (Plan 8.1, data/zones/<id>.json): its size, ground, the
## pieces placed on it (houses, trees, rocks from data/zones/pieces.json, each with the
## cells it blocks), scattered fill (a forest), paths kept clear, NPCs, exits to other
## zones, named entries, hordes and monster points. collision() turns it into the
## CollisionMap the simulation and the client prediction walk on.

const DIR := "res://data/zones/"
const PIECES_PATH := "res://data/zones/pieces.json"
## Exits and entries keep this many cells around them free of scattered pieces.
const CLEAR_RADIUS := 2
## Nothing is scattered this close to an exit area, so every way out (a crypt door in the
## woods) can be seen from afar (Plan 8.1.1).
const EXIT_CLEAR := 6
## Cells of decorated, never walkable land drawn around a zone (Plan 8.1.1; deeper in
## 8.1.2 so the camera never sees past it).
const MARGIN := 30
## The last cells inside an outdoor zone are a thick band of trees, never walked but by
## the path of each way out (Plan 8.1.2).
const BAND := 10
## A way out triggers this many cells before the edge, inside its path.
const EXIT_DEPTH := 5
const MARGIN_KINDS := {
	"forest": ["tree_oak", "tree_pine", "tree_pine", "tree_oak", "rock_large"],
	"rock": ["crypt_wall", "crypt_wall", "rock_large"],
	# The capital: only small trees and bushes behind its wall (a rock would cut through it).
	"city": ["tree_oak", "tree_pine", "bush"],
	# The palace grounds (Plan 8.3f): a marble wall, then clipped gardens, all closed (no gaps).
	"palace": ["palace_block", "hedge"],
	# The mansion's grounds (Plan 9.1): a hedge round the walls, then lawn with a few bushes and dead trees.
	"garden": ["hedge", "bush", "dead_tree_a", "dead_tree_b"],
	# The spore-blighted lands (Plan 9.4): dead trees, giant mushrooms and a few pines.
	"blight": ["dead_tree_a", "tree_pine", "dead_tree_b", "rock_large", "dead_tree_a", "tree_pine", "dead_tree_b", "tree_pine", "rock_large"],
	# The Whispering Wood (Plan 9.5): grey-green whispering trees, a giant now and then, rocks.
	"whisper": ["whisper_tree_a", "whisper_tree_b", "whisper_tree_a", "tree_pine", "whisper_tree_b", "rock_large", "whisper_tree_giant", "whisper_tree_a", "whisper_tree_b"],
	# The Colony (Plan 9.6): spires of shelf fungi, giant and towering mushrooms, dead trees, sacs.
	# The tunnels (Plan 9.7): blocks of cave rock, closed all round.
	"cave": ["cave_wall_big", "cave_wall_big_b"],
	"colony": ["mushroom_giant", "fungal_spire", "dead_tree_a", "mushroom_tall", "rock_large", "vesicle_cluster", "mushroom_giant", "dead_tree_b", "fungal_spire"],
}
## sim/ does not know the visual Ambience class: the same default id.
const DEFAULT_AMBIENCE := "exterior_dia"
## A step higher than this between neighbouring cells is a cliff: both cells are solid (Plan 8.3d).
const CLIFF_M := 0.6
## The height step of the ground: one voxel (hills rise in terraces of this size).
const VOXEL_M := 0.5

var id: String = ""
var name: String = ""
var size: Vector2i = Vector2i.ZERO
var ambience: String = DEFAULT_AMBIENCE
var levels: Vector2i = Vector2i.ZERO
var safe: bool = false
var instanced: bool = false
## Placed pieces, the scatter already expanded: {id, at: Vector2i, rot: int (degrees)}.
var pieces: Array = []
## Ground: {"base": kind, "areas": [{kind, area: [x, z, w, d]}]}; paths add their cells.
var terrain: Dictionary = {}
var paths: Array = []
var npcs: Array = []
## Quest points (Plan 8.2): id -> {at: Vector2i, radius: float, look: String}.
var quest_points: Dictionary = {}
## Variants of this zone for story moments (raw data) and the one applied ("" for the base).
var variants: Dictionary = {}
## Villagers that walk their routes (Plan 8.3a): [{npc, route: [[x, z], ...], speed, pause_s, loop}].
var walkers: Array = []
## The relief (Plan 8.3d): hills, hollows and plateaus that add up to the ground's height.
var relief: Array = []
## Pieces shown until their quest point is done (Plan 8.3d): [{id, at, rot, point}]; drawn only.
var story_pieces: Array = []
var _corner_cache: Dictionary = {}
var variant: String = ""
## Collision cells per metre (4 in 3D zones, Plan HD-0); entries, respawn and quest points are in these cells.
var resolution: int = 1
## "voxel" or "3d" (Plan HD-0: built from data/zones/pieces_3d.json and the zone's buildings).
var style: String = "voxel"
## A 3D zone's data with the shared definitions merged in (Village3D.with_defs).
var data3d: Dictionary = {}
var _raw: Dictionary = {}
var _pieces_path: String = PIECES_PATH
var _zone_dir: String = DIR
## {area: Rect2i, to: zone id, entry: entry name}
var exits: Array = []
## entry name -> Vector2i
var entries: Dictionary = {}
var respawn: Vector2i = Vector2i.ZERO
var hordes: Array = []
var spawns: Array = []
var torches: Array = []
## Old-style solid cells ([x, z, height]) of the test arena.
var blocks: Array = []
## What could not be understood ("unknown piece dragon_statue").
var errors: Array = []
## What is suspicious but not broken ("exit to unknown zone atlantis").
var warnings: Array = []
## Walkable houses placed (Plan 8.1.1), in placing order: {index, id, at, rot,
## cells: Array (world interior cells), door: Array (world door cells)}.
var houses: Array = []
var _house_cells: Dictionary = {} # Vector2i -> house index
## Pieces outside the map (a thick tree line or rock), drawn only: {id, at, rot}.
var margin_pieces: Array = []
## The kind of outer margin ("forest", "rock", "garden"...): the view picks the ground beyond by it.
var margin_kind: String = "forest"
## Plan 9.3: low mist drifting over the floor (its colour; "" none).
var ground_mist: String = ""
## Depth of the edge band (0: none, as in dungeons) and the paths through it.
var band: int = 0
var _paths_out: Array = [] # Rect2i
## A signpost and two torches at each way out on the zone's edge: {at, to, rot, exit}.
var exit_markers: Array = []
var _sign_clear: Array = [] # Rect2i kept free of trees and rocks round each signpost and its torches
const OBSTRUCTIONS := ["tree_oak", "tree_pine", "bush", "stump", "rock_small", "rock_large"]

static var _pieces_cache: Dictionary = {}
var _piece_defs: Dictionary = {}
var _road: Dictionary = {} # Vector2i -> true: path cells (nothing is scattered on them)


static func load_id(zone_id: String) -> ZoneLayout:
	return load_path(DIR + zone_id + ".json")


## A zone with a story variant applied (Plan 8.2); the base zone when the variant is "" or unknown.
static func load_variant(zone_id: String, variant: String) -> ZoneLayout:
	var z := load_id(zone_id)
	if z == null or variant == "" or not z.has_variant(variant):
		return z
	return z.apply_variant(variant)


static func load_path(path: String, pieces_path: String = PIECES_PATH) -> ZoneLayout:
	if not FileAccess.file_exists(path):
		push_warning("ZoneLayout: no zone at " + path)
		return null
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
	if not parsed is Dictionary:
		push_error("ZoneLayout: bad JSON in " + path)
		return null
	var z := from_dict(path.get_file().get_basename(), parsed, pieces_path, path.get_base_dir() + "/")
	for e: String in z.errors:
		push_error("ZoneLayout %s: %s" % [z.id, e])
	for w: String in z.warnings:
		push_warning("ZoneLayout %s: %s" % [z.id, w])
	return z


static func from_dict(zone_id: String, d: Dictionary, pieces_path: String = PIECES_PATH, zone_dir: String = DIR) -> ZoneLayout:
	if str(d.get("style", "")) == "3d":
		return _from_3d(zone_id, d, pieces_path, zone_dir)
	var z := ZoneLayout.new()
	z.id = zone_id
	z._piece_defs = _load_pieces(pieces_path)
	z.name = str(d.get("name", ""))
	z.size = _v2i(d.get("size", [0, 0]))
	z.ambience = str(d.get("ambience", DEFAULT_AMBIENCE))
	z.levels = _v2i(d.get("levels", [0, 0]))
	z.safe = bool(d.get("safe", false))
	z.instanced = bool(d.get("instanced", false))
	z.terrain = d.get("terrain", {"base": "grass", "areas": []})
	z.paths = d.get("paths", [])
	z.npcs = (d.get("npcs", []) as Array).duplicate(true)
	z._raw = d
	z._pieces_path = pieces_path
	z._zone_dir = zone_dir
	z.variants = d.get("variants", {}) if d.get("variants") is Dictionary else {}
	z.walkers = (d.get("walkers", []) as Array).duplicate(true) if d.get("walkers") is Array else []
	z.relief = (d.get("relief", []) as Array).duplicate(true) if d.get("relief") is Array else []
	for sp: Variant in d.get("story_pieces", []):
		if sp is Dictionary:
			z.story_pieces.append({"id": str(sp.get("id", "")), "at": _v2i(sp.get("at", [0, 0])), "rot": int(sp.get("rot", 0)), "point": str(sp.get("point", ""))})
	for qp: Variant in d.get("quest_points", []):
		if qp is Dictionary and str((qp as Dictionary).get("id", "")) != "":
			z.quest_points[str(qp.id)] = {"at": _v2i(qp.get("at", [0, 0])), "radius": float(qp.get("radius", 2.0)),
				"look": str(qp.get("look", "")), "text": str(qp.get("text", "")),
				"frees": qp.get("frees", {}) if qp.get("frees") is Dictionary else {}}
	z.hordes = d.get("hordes", [])
	z.spawns = d.get("spawns", [])
	z.torches = d.get("torches", [])
	z.blocks = d.get("blocks", [])
	for k: String in d.get("entries", {}):
		z.entries[k] = _v2i(d.entries[k])
	if not z.entries.has("default"):
		z.entries["default"] = _v2i(d.get("spawn", [0, 0])) # the test arena's old key
	z.respawn = _v2i(d.get("respawn", d.get("respawn_point", [z.entries.default.x, z.entries.default.y])))
	for e: Dictionary in d.get("exits", []):
		var a: Array = e.get("area", [0, 0, 1, 1])
		z.exits.append({"area": Rect2i(int(a[0]), int(a[1]), int(a[2]), int(a[3])), "to": str(e.get("to", "")),
			"entry": str(e.get("entry", "default")),
			"requires": e.get("requires", {}) if e.get("requires") is Dictionary else {},
			"gate": e.get("gate", {}) if e.get("gate") is Dictionary else {}})
	for p: Dictionary in z.paths:
		for c: Vector2i in path_cells(p):
			z._road[c] = true
	for p: Dictionary in d.get("pieces", []):
		z._place(str(p.get("id", "")), _v2i(p.get("at", [0, 0])), int(p.get("rot", 0)))
	z._carve_cave(d.get("cave", {}))
	var margin_kind := str(d.get("margin", "rock" if z.instanced else "forest"))
	# Zones that say "margin": "forest" end in a band of trees inside the map (Plan 8.1.2).
	z.band = int(d.get("band", BAND if str(d.get("margin", "")) in ["forest", "blight", "whisper", "colony"] else 0))
	z._open_paths()
	z._add_exit_markers()
	for s: Dictionary in d.get("scatter", []):
		z._scatter(s)
	z.margin_kind = margin_kind
	z.ground_mist = str(d.get("ground_mist", ""))
	if margin_kind != "none":
		z._add_margin(margin_kind)
	z._web_over(d.get("webs", []))
	var monsters := MonsterDB.load_default()
	for h: Dictionary in z.hordes:
		for m: Variant in h.get("monsters", []):
			if m is Array and not (m as Array).is_empty() and monsters.get_type(str(m[0])).is_empty():
				z.errors.append("unknown monster " + str(m[0]))
	for sp: Dictionary in z.spawns:
		if monsters.get_type(str(sp.get("type", ""))).is_empty():
			z.errors.append("unknown monster " + str(sp.get("type", "")))
	if not z.walkers.is_empty():
		var map := z.collision()
		for w: Variant in z.walkers:
			for pt: Variant in (w.get("route", []) if w is Dictionary else []):
				var c := _v2i(pt)
				if c.x < 0 or c.y < 0 or c.x >= z.size.x or c.y >= z.size.y or map.is_solid(c):
					z.errors.append("walker %s: punto (%d, %d) sólido o fuera del mapa" % [w.get("npc", "?"), c.x, c.y])
	for e: Dictionary in z.exits:
		if not FileAccess.file_exists(zone_dir + str(e.to) + ".json"):
			z.warnings.append("exit to unknown zone " + str(e.to))
	return z


## A 3D zone (Plan HD-0): positions in metres with decimals; entries, respawn and quest points are
## kept in collision cells (Village3D.RESOLUTION per metre) so their users stay in cells.
static func _from_3d(zone_id: String, d: Dictionary, pieces_path: String, zone_dir: String) -> ZoneLayout:
	var z := ZoneLayout.new()
	z.id = zone_id
	z.style = "3d"
	z.resolution = Village3D.RESOLUTION
	z._raw = d
	z._pieces_path = pieces_path
	z._zone_dir = zone_dir
	z.data3d = Village3D.with_defs(d)
	z.name = str(d.get("name", ""))
	z.size = _v2i(d.get("size", [0, 0]))
	z.ambience = str(d.get("ambience", DEFAULT_AMBIENCE))
	z.levels = _v2i(d.get("levels", [0, 0]))
	z.safe = bool(d.get("safe", false))
	z.margin_kind = "none"
	z.npcs = (d.get("npcs", []) as Array).duplicate(true)
	z.variants = d.get("variants", {}) if d.get("variants") is Dictionary else {}
	z.walkers = (d.get("walkers", []) as Array).duplicate(true) if d.get("walkers") is Array else []
	z.spawns = d.get("spawns", [])
	z.hordes = d.get("hordes", [])
	var k := float(z.resolution)
	var cell := func(a: Variant) -> Vector2i:
		var arr: Array = a if a is Array and (a as Array).size() >= 2 else [0, 0]
		return Vector2i(floori(float(arr[0]) * k), floori(float(arr[1]) * k))
	for qp: Variant in d.get("quest_points", []):
		if qp is Dictionary and str((qp as Dictionary).get("id", "")) != "":
			z.quest_points[str(qp.id)] = {"at": cell.call(qp.get("at", [0, 0])), "radius": float(qp.get("radius", 2.0)),
				"look": str(qp.get("look", "")), "text": str(qp.get("text", "")),
				"frees": qp.get("frees", {}) if qp.get("frees") is Dictionary else {}}
	for e: String in d.get("entries", {}):
		z.entries[e] = cell.call(d.entries[e])
	if not z.entries.has("default"):
		z.entries["default"] = Vector2i.ZERO
	z.respawn = cell.call(d.get("respawn", d.get("entries", {}).get("default", [0, 0])))
	var monsters := MonsterDB.load_default()
	for sp: Dictionary in z.spawns:
		if monsters.get_type(str(sp.get("type", ""))).is_empty():
			z.errors.append("unknown monster " + str(sp.get("type", "")))
	for b: Dictionary in z.data3d.get("buildings", []):
		if not (z.data3d.building_types as Dictionary).has(str(b.get("type", ""))):
			z.errors.append("building %s: unknown type %s" % [b.get("id", "?"), b.get("type", "")])
		for f: Dictionary in b.get("interior", []):
			if not (z.data3d.furniture as Dictionary).has(str(f.get("item", ""))):
				z.errors.append("building %s: unknown furniture %s" % [b.get("id", "?"), f.get("item", "")])
	for p: Dictionary in z.data3d.get("pieces", []):
		if not (z.data3d.props as Dictionary).has(str(p.get("id", ""))) and not str(p.get("id", "")) in ["fence", "forge_shed"]:
			z.errors.append("unknown piece " + str(p.get("id", "")))
	if not z.walkers.is_empty():
		var map := z.collision()
		for w: Variant in z.walkers:
			for pt: Variant in (w.get("route", []) if w is Dictionary else []):
				var c := map.to_cell(float(pt[0]), float(pt[1]))
				if map.is_solid(c):
					z.errors.append("walker %s: punto (%.1f, %.1f) sólido o fuera del mapa" % [w.get("npc", "?"), float(pt[0]), float(pt[1])])
	return z


## The cells a path covers: a polyline of cell points, `width` cells wide.
static func path_cells(p: Dictionary) -> Array:
	var out: Array = []
	var pts: Array = p.get("points", [])
	var half := int(p.get("width", 1)) / 2
	for i in range(pts.size() - 1):
		var a := _v2i(pts[i])
		var b := _v2i(pts[i + 1])
		var steps := maxi(absi(b.x - a.x), absi(b.y - a.y))
		for s in steps + 1:
			var t := float(s) / maxf(float(steps), 1.0)
			var c := Vector2i(roundi(lerpf(a.x, b.x, t)), roundi(lerpf(a.y, b.y, t)))
			for dx in range(-half, half + 1):
				for dz in range(-half, half + 1):
					out.append(c + Vector2i(dx, dz))
	return out


## The cells a piece blocks at `at`, turned `rot` degrees (90° steps: (dx, dz) -> (-dz, dx)).
func footprint(piece_id: String, at: Vector2i, rot: int) -> Array:
	return cells_of(piece_id, "footprint", at, rot)


## A list of relative cells of a piece's data ("footprint", "interior", "door"), placed
## at `at` and turned like its footprint.
func cells_of(piece_id: String, key: String, at: Vector2i, rot: int) -> Array:
	var out: Array = []
	for f: Array in (_piece_defs.get(piece_id, {}) as Dictionary).get(key, []):
		out.append(at + turn(Vector2i(int(f[0]), int(f[1])), rot))
	return out


## A relative cell turned `rot` degrees ((dx, dz) -> (-dz, dx) per 90°).
static func turn(c: Vector2i, rot: int) -> Vector2i:
	for i in posmod(roundi(rot / 90.0), 4):
		c = Vector2i(-c.y, c.x)
	return c


## The house whose inside holds `cell` (its index in houses), or -1.
func house_at(cell: Vector2i) -> int:
	return int(_house_cells.get(cell, -1))


func piece_def(piece_id: String) -> Dictionary:
	return _piece_defs.get(piece_id, {})


func has_variant(name: String) -> bool:
	return variants.has(name) and variants[name] is Dictionary


## A new layout: this zone with a variant applied (null if there is no such variant). A
## variant replaces the ambience, NPCs, hordes, respawn or entries, adds pieces and quest points, and
## removes pieces by id and cell ("remove_pieces": [{id, at}]).
func apply_variant(name: String) -> ZoneLayout:
	if not has_variant(name):
		return null
	var v: Dictionary = variants[name]
	var d := _raw.duplicate(true)
	for k in ["ambience", "npcs", "hordes", "respawn", "spawns", "torches", "walkers", "entries", "story_pieces"]:
		if v.has(k):
			d[k] = v[k]
	var gone: Array = v.get("remove_pieces", [])
	d["pieces"] = (d.get("pieces", []) as Array).filter(func(p: Dictionary) -> bool:
		return not gone.any(func(g: Dictionary) -> bool:
			return str(g.get("id", "")) == str(p.get("id", "")) and _v2i(g.get("at", [-1, -1])) == _v2i(p.get("at", [0, 0]))))
	d["pieces"] += (v.get("add_pieces", []) as Array).duplicate(true)
	d["quest_points"] = (d.get("quest_points", []) as Array) + (v.get("quest_points", []) as Array).duplicate(true)
	var z := from_dict(id, d, _pieces_path, _zone_dir)
	z.variant = name
	return z


func collision() -> CollisionMap:
	var map := CollisionMap.new()
	map.zone_id = id
	map.size = size
	map.spawn_cell = entries.default
	map.respawn_cell = respawn
	map.spawns = spawns
	map.hordes = hordes
	map.npcs = npcs.duplicate(true)
	map.quest_points = quest_points.duplicate(true)
	if style == "3d":
		Village3D.fill_map(map, data3d)
		return map
	for p: Dictionary in pieces:
		if bool(piece_def(str(p.id)).get("walkable", false)):
			continue # thin posts (the festival garlands): a whole blocked cell stops you short of them
		for c: Vector2i in footprint(p.id, p.at, p.rot):
			map.set_solid(c, true)
	for e: Dictionary in exits: # a gate the story opens is only drawn, but its walls stand either way
		var gate: Dictionary = e.get("gate", {})
		if not gate.is_empty():
			for c: Vector2i in footprint(str(gate.get("closed", "")), _v2i(gate.get("at", [0, 0])), int(gate.get("rot", 0))):
				map.set_solid(c, true)
	for a: Dictionary in terrain.get("areas", []):
		if str(a.get("kind", "")) == "water":
			var r: Array = a.get("area", [0, 0, 0, 0])
			for x in range(int(r[0]), int(r[0]) + int(r[2])):
				for z in range(int(r[1]), int(r[1]) + int(r[3])):
					map.set_solid(Vector2i(x, z), true)
	for p: Dictionary in pieces: # a bridge's deck is walkable even over water
		for c: Vector2i in cells_of(str(p.id), "deck", p.at, p.rot):
			map.set_solid(c, false)
	for b: Array in blocks:
		map.set_solid(Vector2i(int(b[0]), int(b[1])), true)
	if band > 0:
		for x in size.x:
			for zz in size.y:
				if in_band(Vector2i(x, zz)):
					map.set_solid(Vector2i(x, zz), true)
	if not relief.is_empty():
		for c: Vector2i in cliff_cells():
			map.set_solid(c, true)
	return map


## Cells beside a step higher than CLIFF_M to a neighbour (both sides of a cliff).
func cliff_cells() -> Array:
	var out := {}
	for x in size.x:
		for zz in size.y:
			var h := height_at(x + 0.5, zz + 0.5)
			for n: Vector2i in [Vector2i(x + 1, zz), Vector2i(x, zz + 1)]:
				if n.x < size.x and n.y < size.y and absf(height_at(n.x + 0.5, n.y + 0.5) - h) > CLIFF_M:
					out[Vector2i(x, zz)] = true
					out[n] = true
	return out.keys()


## The ground's height in metres at a point (Plan 8.3d): the sum of the relief's shapes.
## hill / hollow: {at, radius, height} with a cosine fall; plateau: {area, height, slope}
## flat inside its area and falling linearly over `slope` cells outside it.
func height_at(x: float, z: float) -> float:
	if style == "3d":
		return Village3D.height_at(data3d, x, z) # smooth hills (Plan HD-0)
	# Voxel ground: one height per cell, in steps of a voxel (hills are terraces).
	return snappedf(smooth_height_at(floorf(x) + 0.5, floorf(z) + 0.5), VOXEL_M)


## The relief before it is cut into voxel steps.
func smooth_height_at(x: float, z: float) -> float:
	if style == "3d":
		return Village3D.height_at(data3d, x, z)
	var h := 0.0
	for f: Variant in relief:
		if not f is Dictionary:
			continue
		var s: Dictionary = f
		match str(s.get("kind", "")):
			"hill", "hollow":
				var at: Array = s.get("at", [0, 0])
				var r := maxf(0.01, float(s.get("radius", 1.0)))
				var d := Vector2(x - float(at[0]) - 0.5, z - float(at[1]) - 0.5).length()
				if d < r:
					h += float(s.get("height", 0.0)) * (1.0 + cos(PI * d / r)) / 2.0
			"plateau":
				var a: Array = s.get("area", [0, 0, 0, 0])
				var dx := maxf(maxf(float(a[0]) - x, 0.0), x - float(a[0]) - float(a[2]))
				var dz := maxf(maxf(float(a[1]) - z, 0.0), z - float(a[1]) - float(a[3]))
				var d := Vector2(dx, dz).length()
				var slope := float(s.get("slope", 0.0))
				if d <= 0.0:
					h += float(s.get("height", 0.0))
				elif slope > 0.0 and d < slope:
					h += float(s.get("height", 0.0)) * (1.0 - d / slope)
	return h


## The height at a cell's corner (x, z), cached: the ground mesh's vertices.
func corner_height(c: Vector2i) -> float:
	if not _corner_cache.has(c):
		_corner_cache[c] = smooth_height_at(float(c.x), float(c.y))
	return _corner_cache[c]


## How far a cell is from the zone's edge (0 on the edge).
func depth(c: Vector2i) -> int:
	return mini(mini(c.x, c.y), mini(size.x - 1 - c.x, size.y - 1 - c.y))


## Inside the edge band and off every path out.
func in_band(c: Vector2i) -> bool:
	if band <= 0 or c.x < 0 or c.y < 0 or c.x >= size.x or c.y >= size.y or depth(c) >= band:
		return false
	for r: Rect2i in _paths_out:
		if r.has_point(c):
			return false
	return true


## Inside the map and not in the edge band (pieces and water aside).
func walkable(c: Vector2i) -> bool:
	return c.x >= 0 and c.y >= 0 and c.x < size.x and c.y < size.y and not in_band(c)


func entry(entry_name: String) -> Vector3:
	var c: Vector2i = entries.get(entry_name, entries.default)
	return Vector3((c.x + 0.5) / resolution, 0.0, (c.y + 0.5) / resolution)


## A data position in world metres: cells (their centre) in a voxel zone, metres in a 3D zone.
func point_world(at: Array) -> Vector3:
	if resolution == 1:
		return Vector3(float(at[0]) + 0.5, 0.0, float(at[1]) + 0.5)
	return Vector3(float(at[0]), 0.0, float(at[1]))


## The centre of a collision cell (entries, respawn, quest points), in metres.
func cell_center(c: Vector2i) -> Vector3:
	return Vector3((c.x + 0.5) / resolution, 0.0, (c.y + 0.5) / resolution)


## The exit whose area holds `pos`, or {}.
## True when this player's story opens the exit (Plan 8.3b): no "requires", or every flag it asks.
static func exit_open(exit: Dictionary, log: QuestLog) -> bool:
	for fl: Variant in (exit.get("requires", {}) as Dictionary).get("flags", []):
		if log == null or not log.has_flag(str(fl)):
			return false
	return true


func exit_at(pos: Vector3) -> Dictionary:
	var c := Vector2i(floori(pos.x), floori(pos.z))
	for e: Dictionary in exits:
		if (e.area as Rect2i).has_point(c):
			return e
	return {}


func _place(piece_id: String, at: Vector2i, rot: int) -> void:
	if not _piece_defs.has(piece_id):
		errors.append("unknown piece " + piece_id)
		return
	pieces.append({"id": piece_id, "at": at, "rot": rot})
	if (_piece_defs[piece_id] as Dictionary).has("interior"):
		var h := {"index": houses.size(), "id": piece_id, "at": at, "rot": rot,
			"cells": cells_of(piece_id, "interior", at, rot), "door": cells_of(piece_id, "door", at, rot)}
		for c: Vector2i in h.cells:
			_house_cells[c] = h.index
		houses.append(h)


func _scatter(s: Dictionary) -> void:
	var r: Array = s.get("area", [0, 0, 0, 0])
	var kinds: Array = s.get("pieces", [])
	if kinds.is_empty():
		return
	var rng := RandomNumberGenerator.new()
	rng.seed = int(s.get("seed", 1))
	var density := float(s.get("density", 0.1))
	var taken := {}
	for p: Dictionary in pieces:
		for c: Vector2i in footprint(p.id, p.at, p.rot):
			taken[c] = true
	for p: Dictionary in pieces:
		for c: Vector2i in cells_of(str(p.id), "deck", p.at, p.rot):
			taken[c] = true
	for h: Dictionary in houses: # the inside, the door and the cell in front of it stay free
		for c: Vector2i in h.cells + h.door:
			taken[c] = true
		for c: Vector2i in h.door:
			taken[c + turn(Vector2i(0, 1), h.rot)] = true
	var keep_clear: Array = entries.values()
	for e: Dictionary in exits:
		keep_clear.append((e.area as Rect2i).get_center())
	for x in range(int(r[0]), int(r[0]) + int(r[2])):
		for z in range(int(r[1]), int(r[1]) + int(r[3])):
			var c := Vector2i(x, z)
			var roll := rng.randf()
			var kind := str(kinds[rng.randi_range(0, kinds.size() - 1)])
			var rot := rng.randi_range(0, 3) * 90
			if roll >= density or _road.has(c) or taken.has(c) or _near_any(c, keep_clear) or _near_exit(c) or in_band(c) or _in_sign_clear(c) or _in_water(c):
				continue
			if _in_rects(c, s.get("skip", [])): # a clearing kept free (Plan 9.2: the goblin village)
				continue
			if not _piece_defs.has(kind):
				errors.append("unknown piece " + kind)
				return
			var cells := footprint(kind, c, rot)
			if cells.any(func(k: Vector2i) -> bool: return taken.has(k) or _road.has(k)):
				continue
			for k: Vector2i in cells:
				taken[k] = true
			pieces.append({"id": kind, "at": c, "rot": rot})


## The inward direction of an exit on the zone's edge (ZERO for one inside the map).
func exit_inward(area: Rect2i) -> Vector2i:
	if area.end.x >= size.x:
		return Vector2i(-1, 0)
	if area.position.x <= 0:
		return Vector2i(1, 0)
	if area.end.y >= size.y:
		return Vector2i(0, -1)
	if area.position.y <= 0:
		return Vector2i(0, 1)
	return Vector2i.ZERO


## With an edge band, each way out on the edge becomes a path through it, as wide as the
## exit, and the exit triggers EXIT_DEPTH cells before the edge (Plan 8.1.2).
func _open_paths() -> void:
	if band <= 0:
		return
	for e: Dictionary in exits:
		var r: Rect2i = e.area
		var inward := exit_inward(r)
		if inward == Vector2i.ZERO:
			continue
		if inward.x != 0:
			var x0 := 0 if inward.x > 0 else size.x - band
			var t0 := 0 if inward.x > 0 else size.x - EXIT_DEPTH
			_paths_out.append(Rect2i(x0, r.position.y, band, r.size.y))
			e.area = Rect2i(t0, r.position.y, EXIT_DEPTH, r.size.y)
		else:
			var z0 := 0 if inward.y > 0 else size.y - band
			var t1 := 0 if inward.y > 0 else size.y - EXIT_DEPTH
			_paths_out.append(Rect2i(r.position.x, z0, r.size.x, band))
			e.area = Rect2i(r.position.x, t1, r.size.x, EXIT_DEPTH)


func _add_exit_markers() -> void:
	for i in exits.size():
		var r: Rect2i = exits[i].area
		var inward := exit_inward(r)
		if inward == Vector2i.ZERO:
			continue
		# The exit's inner line (with a band, the mouth of its path), and the two cells
		# just beyond its ends along that line.
		var a: Vector2i
		var b: Vector2i
		if inward.x != 0:
			var x := r.position.x if inward.x < 0 else r.end.x - 1
			if band > 0:
				x = band if inward.x > 0 else size.x - 1 - band
			a = Vector2i(x, r.position.y - 1)
			b = Vector2i(x, r.end.y)
		else:
			var zz := r.position.y if inward.y < 0 else r.end.y - 1
			if band > 0:
				zz = band if inward.y > 0 else size.y - 1 - band
			a = Vector2i(r.position.x - 1, zz)
			b = Vector2i(r.end.x, zz)
		if bool(_raw.get("exit_torches", true)): # indoors (the palace) the walls carry their own
			torches.append([a.x, a.y])
			torches.append([b.x, b.y])
		var sign := a + inward + (a - b).sign()
		if in_band(sign): # beside the trees of the band the trees hide it (Plan 9.1): the other side
			sign = b + inward + (b - a).sign()
		# The board points out of the zone (its arrow is -x at rot 0; turn() turns it like a footprint).
		var rot := 0
		if inward.x < 0:
			rot = 180
		elif inward.y > 0:
			rot = 90
		elif inward.y < 0:
			rot = 270
		# Nothing tall stands round the sign and the torches (their text is read from the iso camera).
		var lo := Vector2i(mini(mini(a.x, b.x), sign.x), mini(mini(a.y, b.y), sign.y)) - Vector2i(2, 2)
		var hi := Vector2i(maxi(maxi(a.x, b.x), sign.x), maxi(maxi(a.y, b.y), sign.y)) + Vector2i(3, 3)
		_sign_clear.append(Rect2i(lo, hi - lo))
		if not bool(_raw.get("exit_signs", true)): # indoors (the palace, the mansion): no signpost (Plan 9.1)
			continue
		if _piece_defs.has("signpost"): # (test piece tables have none)
			_place("signpost", sign, rot)
		exit_markers.append({"at": sign, "to": str(exits[i].to), "rot": rot, "exit": i})
	var kept: Array = []
	for p: Dictionary in pieces:
		var hidden := false
		if str(p.id) in OBSTRUCTIONS:
			for c: Vector2i in footprint(str(p.id), p.at, p.rot):
				if _in_sign_clear(c):
					hidden = true
					break
		if not hidden:
			kept.append(p)
	pieces = kept


## True when `c` lies in a water area (nothing is planted there).
func _in_water(c: Vector2i) -> bool:
	for a: Dictionary in terrain.get("areas", []):
		if str(a.get("kind", "")) == "water":
			var r: Array = a.get("area", [0, 0, 0, 0])
			if c.x >= int(r[0]) and c.y >= int(r[1]) and c.x < int(r[0]) + int(r[2]) and c.y < int(r[1]) + int(r[3]):
				return true
	return false


func _in_sign_clear(c: Vector2i) -> bool:
	for r: Rect2i in _sign_clear:
		if r.has_point(c):
			return true
	return false


## A thick band of trees (or rock) around the map, denser near the edge, leaving the
## way out of each exit open; seeded by the zone id so it never changes.
func _add_margin(kind: String) -> void:
	var kinds: Array = MARGIN_KINDS.get(kind, MARGIN_KINDS.forest)
	if not _piece_defs.has(str(kinds[0])):
		return
	var rng := RandomNumberGenerator.new()
	rng.seed = hash(id + "#margin")
	var open := []
	for e: Dictionary in exits:
		var r: Rect2i = e.area
		if exit_inward(r) != Vector2i.ZERO:
			open.append(r.grow(1))
	for x in range(-MARGIN, size.x + MARGIN):
		for zz in range(-MARGIN, size.y + MARGIN):
			var c := Vector2i(x, zz)
			var inside := x >= 0 and zz >= 0 and x < size.x and zz < size.y
			if inside and not in_band(c):
				continue
			var ring := maxi(maxi(-x, x - size.x + 1), maxi(-zz, zz - size.y + 1))
			var density := 0.85 if inside else (0.9 if ring <= 4 else (0.6 if ring <= 12 else 0.4))
			if _margin_skipped(c) or _in_sign_clear(c) or _in_water(c):
				continue
			var roll := rng.randf()
			var piece := str(kinds[rng.randi_range(0, kinds.size() - 1)])
			var rot := rng.randi_range(0, 3) * 90
			if kind == "palace":
				piece = str(kinds[0] if ring <= 2 else kinds[1])
				rot = 0
				density = 1.0 if ring <= 8 else 0.8
			elif kind == "cave":
				if posmod(x, 2) != 0 or posmod(zz, 2) != 0:
					continue
				rot = 0
				density = 1.0 if ring <= 9 else 0.0
			elif kind == "garden":
				piece = str(kinds[0] if ring <= 2 else kinds[rng.randi_range(1, kinds.size() - 1)])
				rot = 0 if ring <= 2 else rot
				density = 1.0 if ring <= 2 else 0.06
			if roll >= density or (not inside and _in_way_out(c, open)):
				continue
			margin_pieces.append({"id": piece, "at": c, "rot": rot})


## Plan 9.7: "cave": {"paths": [{"points", "width"}], "rooms": [[x, z, r], ...]} makes a tunnel
## map: every cell off its galleries and (slightly ragged) rooms is rock, cave_wall pieces, 2×2
## where they fit.
func _carve_cave(cave: Variant) -> void:
	if not (cave is Dictionary) or (cave as Dictionary).is_empty() or not _piece_defs.has("cave_wall"):
		return
	var open := {}
	for p: Variant in cave.get("paths", []):
		for c: Vector2i in path_cells(p):
			open[c] = true
	for r: Variant in cave.get("rooms", []):
		var a: Array = r
		var cx := float(a[0])
		var cz := float(a[1])
		var rad := float(a[2])
		for x in range(int(cx - rad) - 2, int(cx + rad) + 3):
			for zz in range(int(cz - rad) - 2, int(cz + rad) + 3):
				var wob := 0.7 * sin(x * 1.3 + zz * 0.7) + 0.4 * sin(x * 0.4 - zz * 1.1)
				if Vector2(x + 0.5 - cx, zz + 0.5 - cz).length() <= rad + wob:
					open[Vector2i(x, zz)] = true
	var done := {}
	var quad := [Vector2i(1, 0), Vector2i(0, 1), Vector2i(1, 1)]
	for zz in size.y:
		for x in size.x:
			var c := Vector2i(x, zz)
			if open.has(c) or done.has(c):
				continue
			var big := true
			for d: Vector2i in quad:
				var n := c + d
				if n.x >= size.x or n.y >= size.y or open.has(n) or done.has(n):
					big = false
			done[c] = true
			if big:
				for d: Vector2i in quad:
					done[c + d] = true
				_place("cave_wall_big" if (x * 7 + zz * 13) % 3 else "cave_wall_big_b", c, 0)
			else:
				_place("cave_wall", c, ((x * 5 + zz * 3) % 4) * 90)


## True when `c` lies in one of the rects [[x, z, w, d], ...].
static func _in_rects(c: Vector2i, rects: Variant) -> bool:
	for r: Variant in (rects if rects is Array else []):
		var a: Array = r
		if c.x >= int(a[0]) and c.y >= int(a[1]) and c.x < int(a[0]) + int(a[2]) and c.y < int(a[1]) + int(a[3]):
			return true
	return false


## Plan 9.3: "webs": [[x, z, r], ...] blobs of spider silk; their trees (the scatter's and the
## margin's oaks and pines) are swapped for the same trees shrouded in webs. The edge wanders a
## little (noise on the radius), so the nest has no straight sides.
func in_webs(c: Vector2i, blobs: Array) -> bool:
	for b: Variant in blobs:
		var a: Array = b
		var r := float(a[2]) * (0.8 + 0.4 * absf(sin(c.x * 0.9 + c.y * 1.7)))
		if Vector2(c.x + 0.5 - float(a[0]), c.y + 0.5 - float(a[1])).length() <= r:
			return true
	return false


func _web_over(blobs: Array) -> void:
	if blobs.is_empty() or not _piece_defs.has("tree_oak_webbed"):
		return
	for list: Array in [pieces, margin_pieces]:
		for p: Dictionary in list:
			if str(p.id) in ["tree_oak", "tree_pine"] and in_webs(p.at, blobs):
				p.id = str(p.id) + "_webbed"


## Cells the zone keeps free of margin ("margin_skip": [[x, z, w, d], ...]): a building stands there.
func _margin_skipped(c: Vector2i) -> bool:
	for r: Variant in _raw.get("margin_skip", []):
		var a: Array = r
		if c.x >= int(a[0]) and c.y >= int(a[1]) and c.x < int(a[0]) + int(a[2]) and c.y < int(a[1]) + int(a[3]):
			return true
	return false


## Outside the map in line with an exit (its rows or columns, one more on each side).
func _in_way_out(c: Vector2i, open: Array) -> bool:
	for r: Rect2i in open:
		var inward := exit_inward(r.grow(-1))
		if inward.x != 0 and c.y >= r.position.y and c.y < r.end.y and (c.x < 0 if inward.x > 0 else c.x >= size.x):
			return true
		if inward.y != 0 and c.x >= r.position.x and c.x < r.end.x and (c.y < 0 if inward.y > 0 else c.y >= size.y):
			return true
	return false


func _near_exit(c: Vector2i) -> bool:
	for e: Dictionary in exits:
		if (e.area as Rect2i).grow(EXIT_CLEAR).has_point(c):
			return true
	return false


static func _near_any(c: Vector2i, points: Array) -> bool:
	for p: Vector2i in points:
		if absi(p.x - c.x) <= CLEAR_RADIUS and absi(p.y - c.y) <= CLEAR_RADIUS:
			return true
	return false


static func _load_pieces(path: String) -> Dictionary:
	if not _pieces_cache.has(path):
		var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(path)) if FileAccess.file_exists(path) else null
		_pieces_cache[path] = parsed if parsed is Dictionary else {}
	return _pieces_cache[path]


static func _v2i(a: Variant) -> Vector2i:
	if a is Array and (a as Array).size() >= 2:
		return Vector2i(int(a[0]), int(a[1]))
	return Vector2i.ZERO
