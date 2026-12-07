class_name Village3D
extends RefCounted
## The 3D zone format (Plan HD-0, data/zones/*.json with "style": "3d") as the simulation sees it:
## the obstacles (rectangles in metres) and the ground height. Same geometry as the view
## (game/zone_view_3d.gd) and tools/check_zone3d.mjs; positions are metres with decimals.
## Shared definitions (building types, furniture, prop sizes) are in data/zones/pieces_3d.json.

const DEFS_PATH := "res://data/zones/pieces_3d.json"
const WALL := 0.25 # keep in sync with tools/check_zone3d.mjs
const DOOR := 1.4
const RESOLUTION := 4 # collision cells per metre
const LAMP := 0.3
const WATER_INSET := 0.3

static var _defs: Dictionary = {}


static func defs() -> Dictionary:
	if _defs.is_empty():
		_defs = JSON.parse_string(FileAccess.get_file_as_string(DEFS_PATH))
	return _defs


## The zone data with the shared definitions merged in (building_types, furniture, props).
static func with_defs(d: Dictionary) -> Dictionary:
	var out := d.duplicate(true)
	for k: String in defs():
		if not out.has(k):
			out[k] = defs()[k]
	return out


## Wall rectangles of a building, with the door gap cut out.
static func wall_rects(b: Dictionary) -> Array[Rect2]:
	var x := float(b.at[0])
	var z := float(b.at[1])
	var w := float(b.size[0])
	var d := float(b.size[1])
	var out: Array[Rect2] = []
	var sides := {
		"north": Rect2(x, z, w, WALL), "south": Rect2(x, z + d - WALL, w, WALL),
		"west": Rect2(x, z, WALL, d), "east": Rect2(x + w - WALL, z, WALL, d),
	}
	for s: String in sides:
		var r: Rect2 = sides[s]
		if s != str(b.get("door", "")):
			out.append(r)
		elif s == "north" or s == "south":
			var mid := r.get_center().x
			out.append(Rect2(r.position.x, r.position.y, mid - DOOR / 2.0 - r.position.x, r.size.y))
			out.append(Rect2(mid + DOOR / 2.0, r.position.y, r.end.x - mid - DOOR / 2.0, r.size.y))
		else:
			var mid := r.get_center().y
			out.append(Rect2(r.position.x, r.position.y, r.size.x, mid - DOOR / 2.0 - r.position.y))
			out.append(Rect2(r.position.x, mid + DOOR / 2.0, r.size.x, r.end.y - mid - DOOR / 2.0))
	return out


## Plan HD-0b: north-south partitions inside a building ({"x", "door_z"}, local metres), each split
## by a door gap: the two stretches of wall, world metres.
static func partition_rects(b: Dictionary) -> Array[Rect2]:
	var x := float(b.at[0])
	var z := float(b.at[1])
	var d := float(b.size[1])
	var out: Array[Rect2] = []
	for p: Dictionary in b.get("partitions", []):
		var px := x + float(p.x) - WALL / 2.0
		var gz := z + float(p.door_z)
		out.append(Rect2(px, z + WALL, WALL, gz - DOOR / 2.0 - z - WALL))
		out.append(Rect2(px, gz + DOOR / 2.0, WALL, z + d - WALL - gz - DOOR / 2.0))
	return out


## The centre of each partition's door gap (world, ground level).
static func partition_doors(b: Dictionary) -> Array[Vector3]:
	var out: Array[Vector3] = []
	for p: Dictionary in b.get("partitions", []):
		out.append(Vector3(float(b.at[0]) + float(p.x), 0, float(b.at[1]) + float(p.door_z)))
	return out


## The footprint of a building's big chimney ({"at", "size"} local, may stand outside the walls).
static func chimney_rect(b: Dictionary) -> Rect2:
	if not b.has("chimney"):
		return Rect2()
	var c: Dictionary = b.chimney
	var w := float(c.size[0])
	var dd := float(c.size[1])
	return Rect2(float(b.at[0]) + float(c.at[0]) - w / 2.0, float(b.at[1]) + float(c.at[1]) - dd / 2.0, w, dd)


## The walkable deck along a building's south front ({"depth"}).
static func porch_rect(b: Dictionary) -> Rect2:
	if not b.has("porch"):
		return Rect2()
	return Rect2(float(b.at[0]), float(b.at[1]) + float(b.size[1]), float(b.size[0]), float(b.porch.depth))


## Footprint of a piece of furniture (world metres): its size turned with "rot" 90/270.
static func furniture_rect(f: Dictionary, b: Dictionary, d: Dictionary) -> Rect2:
	var def: Dictionary = d.furniture.get(str(f.item), {})
	var sz: Array = def.get("size", [0, 0])
	var rot := int(f.get("rot", 0))
	var turned := rot == 90 or rot == 270
	var fw := float(sz[1]) if turned else float(sz[0])
	var fd := float(sz[0]) if turned else float(sz[1])
	var c := Vector2(float(b.at[0]) + float(f.at[0]), float(b.at[1]) + float(f.at[1]))
	return Rect2(c.x - fw / 2.0, c.y - fd / 2.0, fw, fd)


## Where a loose piece stands: fences are placed by their corner.
static func piece_center(p: Dictionary) -> Vector2:
	var at := Vector2(float(p.at[0]), float(p.at[1]))
	if str(p.id) == "fence":
		var rot := int(p.get("rot", 0))
		return at + (Vector2(0, 1) if rot == 90 else Vector2(1, 0))
	return at


static func piece_rect(p: Dictionary, d: Dictionary) -> Rect2:
	var id := str(p.id)
	var c := piece_center(p)
	if id == "forge_shed":
		var sc := Vector2(float(p.at[0]) + 2.0, float(p.at[1]) + 1.5)
		return Rect2(sc.x - 1.0, sc.y - 0.6, 0.8, 0.6)
	var sz: Array = (d.get("props", {}) as Dictionary).get(id, [0, 0])
	if id == "fence":
		sz = [2.0, 0.2]
	var w := float(sz[0])
	var h := float(sz[1])
	var rot := int(p.get("rot", 0))
	if rot == 90 or rot == 270:
		var t := w
		w = h
		h = t
	return Rect2(c.x - w / 2.0, c.y - h / 2.0, w, h)


## Every obstacle of the zone (metres). The map borders are walls already (CollisionMap).
static func colliders(d: Dictionary) -> Array[Rect2]:
	var out: Array[Rect2] = []
	for b: Dictionary in d.get("buildings", []):
		out.append_array(wall_rects(b))
		var t: Dictionary = d.building_types.get(str(b.type), {})
		if t.has("tower"):
			var tw: Array = t.tower
			var tc := Vector2(float(b.at[0]) + float(tw[3]), float(b.at[1]) - float(tw[1]) / 2.0 + 0.01)
			out.append(Rect2(tc.x - float(tw[0]) / 2.0, tc.y - float(tw[1]) / 2.0, float(tw[0]), float(tw[1])))
		out.append_array(partition_rects(b))
		if b.has("chimney"):
			out.append(chimney_rect(b))
		for f: Dictionary in b.get("interior", []) + b.get("exterior", []):
			if not bool((d.furniture.get(str(f.item), {}) as Dictionary).get("walk", false)):
				out.append(furniture_rect(f, b, d))
	for a: Dictionary in d.get("areas", []):
		if str(a.kind) == "water":
			var r: Array = a.area
			out.append(Rect2(float(r[0]) + WATER_INSET, float(r[1]) + WATER_INSET, float(r[2]) - WATER_INSET * 2.0, float(r[3]) - WATER_INSET * 2.0))
		elif str(a.kind) == "bridge":
			var r: Array = a.area
			for k: float in [0.15, float(r[2]) - 0.15]:
				out.append(Rect2(float(r[0]) + k - 0.1, float(r[1]), 0.2, float(r[3])))
	for p: Dictionary in d.get("pieces", []):
		var r := piece_rect(p, d)
		if r.size.x > 0.0:
			out.append(r)
	for t: Array in d.get("torches", []):
		out.append(Rect2(float(t[0]) - LAMP / 2.0, float(t[1]) - LAMP / 2.0, LAMP, LAMP))
	for p: Dictionary in d.get("plants", []):
		var c: Variant = p.get("collide")
		if c is Array:
			out.append(Rect2(float(p.at[0]) - float(c[0]) / 2.0, float(p.at[1]) - float(c[1]) / 2.0, float(c[0]), float(c[1])))
	return out


## Water rectangles that a bridge deck crosses are walkable: the bridge areas.
static func bridges(d: Dictionary) -> Array[Rect2]:
	var out: Array[Rect2] = []
	for a: Dictionary in d.get("areas", []):
		if str(a.kind) == "bridge":
			var r: Array = a.area
			out.append(Rect2(float(r[0]), float(r[1]), float(r[2]), float(r[3])))
	return out


## The collision map of a 3D zone at RESOLUTION cells per metre.
static func fill_map(map: CollisionMap, d: Dictionary) -> void:
	map.resolution = RESOLUTION
	for r: Rect2 in colliders(d):
		map.set_solid_rect(r)
	for br: Rect2 in bridges(d): # the deck between the rails
		var k := float(RESOLUTION)
		for cx in range(ceili((br.position.x + 0.25) * k), floori((br.end.x - 0.25) * k)):
			for cz in range(floori(br.position.y * k), ceili(br.end.y * k)):
				map.set_solid(Vector2i(cx, cz), false)


## Ground height at (x, z): the sum of the zone's hills, each a smooth cosine bump.
static func height_at(d: Dictionary, x: float, z: float) -> float:
	var h := 0.0
	for hl: Dictionary in d.get("hills", []):
		var dist := Vector2(x - float(hl.at[0]), z - float(hl.at[1])).length() / float(hl.radius)
		if dist < 1.0:
			h += float(hl.height) * (0.5 + 0.5 * cos(PI * dist))
	return h


## True where no plant may grow: roads, plazas, areas (not meadows), round buildings, near obstacles.
static func _blocked_for_plants(d: Dictionary, x: float, z: float, obstacles: Array[Rect2]) -> bool:
	var at := Vector2(x, z)
	for p: Dictionary in d.get("paths", []):
		var a := Vector2(float(p.points[0][0]), float(p.points[0][1]))
		var b := Vector2(float(p.points[1][0]), float(p.points[1][1]))
		if Geometry2D.get_closest_point_to_segment(at, a, b).distance_to(at) < float(p.width) / 2.0 + 0.6:
			return true
	for a: Dictionary in d.get("areas", []):
		if str(a.kind) == "plaza":
			if at.distance_to(Vector2(float(a.center[0]), float(a.center[1]))) < float(a.radius) + 0.5:
				return true
			continue
		var r: Array = a.area
		if str(a.kind) != "meadow" and Rect2(float(r[0]) - 0.5, float(r[1]) - 0.5, float(r[2]) + 1, float(r[3]) + 1).has_point(at):
			return true
	for b: Dictionary in d.get("buildings", []):
		if Rect2(float(b.at[0]) - 1.0, float(b.at[1]) - 3.0, float(b.size[0]) + 2.0, float(b.size[1]) + 4.0).has_point(at):
			return true
		if b.has("porch") and porch_rect(b).grow(0.6).has_point(at): # Plan HD-0b: nothing grows on the deck
			return true
	for c: Rect2 in obstacles:
		if c.grow(0.6).has_point(at):
			return true
	return false


## Where the edge band may not grow: water, buildings and anything solid (it does cover the paths).
static func _blocked_for_border(d: Dictionary, x: float, z: float, obstacles: Array[Rect2]) -> bool:
	var at := Vector2(x, z)
	for a: Dictionary in d.get("areas", []):
		if str(a.kind) in ["water", "bridge"]:
			var r: Array = a.area
			if Rect2(float(r[0]) - 0.5, float(r[1]) - 0.5, float(r[2]) + 1, float(r[3]) + 1).has_point(at):
				return true
	for b: Dictionary in d.get("buildings", []):
		if Rect2(float(b.at[0]) - 1.0, float(b.at[1]) - 3.0, float(b.size[0]) + 2.0, float(b.size[1]) + 4.0).has_point(at):
			return true
	for c: Rect2 in obstacles:
		if c.grow(0.45).has_point(at):
			return true
	return false


## Metres along the south edge (the camera's side) where nothing grows.
const SOUTH_CLEAR := 4.0


## Trees, bushes and rocks of the "scatter" areas, each area with its own seed (the generator of
## the prototype). Run once by tools/freeze_plants.gd: the result is kept in the zone's "plants".
## [{kind, at: [x, z], scale, rot (radians), collide: [w, d] or absent}]
static func scatter_plants(d: Dictionary) -> Array:
	var out := []
	var obstacles := colliders(d)
	for sc: Dictionary in d.get("scatter", []):
		var rng := RandomNumberGenerator.new()
		rng.seed = int(sc.get("seed", 7))
		# "border": a band that wide along the inside of the whole edge (it closes the map, paths too)
		var border := float(sc.get("border", 0.0))
		var r: Array = sc.area if border <= 0.0 else [0.4, 0.4, float(d.size[0]) - 0.8, float(d.size[1]) - 0.8]
		var band_area := float(r[2]) * float(r[3])
		if border > 0.0:
			band_area -= (float(r[2]) - 2.0 * border) * (float(r[3]) - 2.0 * border)
		var n := int(band_area * float(sc.density) * 0.6)
		var tries := n if border <= 0.0 else n * 8
		var placed := 0
		for i in tries:
			if placed >= n:
				break
			var x := snappedf(rng.randf_range(float(r[0]), float(r[0]) + float(r[2])), 0.01)
			var z := snappedf(rng.randf_range(float(r[1]), float(r[1]) + float(r[3])), 0.01)
			if z > float(d.size[1]) - SOUTH_CLEAR:
				continue # playtest HD-0: the camera side stays clear (it would hide the hero)
			if border > 0.0:
				var inside := minf(minf(x - float(r[0]), float(r[0]) + float(r[2]) - x), minf(z - float(r[1]), float(r[1]) + float(r[3]) - z))
				if inside > border or _blocked_for_border(d, x, z, obstacles):
					continue
			elif _blocked_for_plants(d, x, z, obstacles):
				continue
			placed += 1
			var pick := rng.randf()
			var plant := {"at": [x, z], "rot": snappedf(rng.randf() * TAU, 0.01)}
			if pick < 0.72:
				plant.kind = "CommonTree_%d" % rng.randi_range(1, 5)
				plant.scale = snappedf(rng.randf_range(0.7, 0.95), 0.01)
				plant.collide = [0.8, 0.6]
			elif pick < 0.9:
				plant.kind = "Bush_Common_Flowers" if rng.randf() < 0.3 else "Bush_Common"
				plant.scale = snappedf(rng.randf_range(0.8, 1.1), 0.01)
				plant.collide = [0.9, 0.7]
			else:
				plant.kind = "rock_small"
				plant.scale = 1.0
				plant.collide = [0.8, 0.4]
			var rect := Rect2(x - float(plant.collide[0]) / 2.0, z - float(plant.collide[1]) / 2.0, float(plant.collide[0]), float(plant.collide[1]))
			obstacles.append(rect)
			out.append(plant)
	return out
