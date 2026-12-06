class_name CollisionMap
extends RefCounted
## Solid cells of a grid on the XZ plane, `resolution` cells per metre (1 in voxel zones, 4 in 3D
## zones, Plan HD-0). Cell (x, z) covers [x, x+1) × [z, z+1) / resolution. `size` is in metres;
## anything outside it is solid, so the map borders are walls.

var size: Vector2i = Vector2i.ZERO
var spawn_cell: Vector2i = Vector2i.ZERO
## Where players reappear after dying (defaults to the spawn cell).
var respawn_cell: Vector2i = Vector2i.ZERO
## Monster spawn points: {type, at: [x, z], count, radius, respawn_s, elite_chance}.
var spawns: Array = []
## NPCs standing on the map: {id, at: [x, z], facing (degrees)}.
var npcs: Array = []
## Quest points (Plan 8.2): id -> {at: Vector2i, radius: float, look: String}.
var quest_points: Dictionary = {}
## Hordes of the zone (Plan 8.1): see Spawner.
var hordes: Array = []
## The zone this map was made from ("" for a bare layout).
var zone_id: String = ""
## Cells per metre.
var resolution: int = 1
var _solid: Dictionary = {}


static func from_layout(layout: Dictionary) -> CollisionMap:
	var map := CollisionMap.new()
	map.npcs = (layout.get("npcs", []) as Array).duplicate(true)
	var s: Array = layout.get("size", [0, 0])
	map.size = Vector2i(int(s[0]), int(s[1]))
	var sp: Array = layout.get("spawn", [0, 0])
	map.spawn_cell = Vector2i(int(sp[0]), int(sp[1]))
	var rp: Array = layout.get("respawn_point", sp)
	map.respawn_cell = Vector2i(int(rp[0]), int(rp[1]))
	map.spawns = layout.get("spawns", [])
	for block: Array in layout.get("blocks", []):
		map.set_solid(Vector2i(int(block[0]), int(block[1])), true)
	return map


func set_solid(cell: Vector2i, solid: bool) -> void:
	if solid:
		_solid[cell] = true
	else:
		_solid.erase(cell)


## Marks solid every cell the rectangle (metres) overlaps, even in part.
func set_solid_rect(r: Rect2) -> void:
	var k := float(resolution)
	var eps := 0.0001
	for cx in range(floori(r.position.x * k + eps), ceili(r.end.x * k - eps)):
		for cz in range(floori(r.position.y * k + eps), ceili(r.end.y * k - eps)):
			set_solid(Vector2i(cx, cz), true)


func is_solid(cell: Vector2i) -> bool:
	if cell.x < 0 or cell.y < 0 or cell.x >= size.x * resolution or cell.y >= size.y * resolution:
		return true
	return _solid.has(cell)


func spawn_point() -> Vector3:
	return cell_center(spawn_cell)


func respawn_point() -> Vector3:
	return cell_center(respawn_cell)


## The cell holding a world point (metres).
## The nearest point to `at` where a circle of `radius` stands on free ground (rings of cells out to
## 6 m; `at` itself when none is free). Plan HD-0: placing a player on a quest point under a prop.
func free_near(at: Vector3, radius: float) -> Vector3:
	var c := to_cell(at.x, at.z)
	var reach := 6 * resolution
	for r in reach + 1:
		var best := Vector3.ZERO
		var best_d := INF
		for dz in range(-r, r + 1):
			for dx in range(-r, r + 1):
				if maxi(absi(dx), absi(dz)) != r:
					continue
				var p := cell_center(c + Vector2i(dx, dz))
				if _circle_free(p, radius) and p.distance_to(at) < best_d:
					best = p
					best_d = p.distance_to(at)
		if best_d < INF:
			return Vector3(best.x, at.y, best.z)
	return at


func _circle_free(p: Vector3, radius: float) -> bool:
	var a := to_cell(p.x - radius, p.z - radius)
	var b := to_cell(p.x + radius, p.z + radius)
	for z in range(a.y, b.y + 1):
		for x in range(a.x, b.x + 1):
			if is_solid(Vector2i(x, z)):
				return false
	return true


func to_cell(x: float, z: float) -> Vector2i:
	return Vector2i(floori(x * resolution), floori(z * resolution))


## The centre of a cell, in metres.
func cell_center(c: Vector2i) -> Vector3:
	return Vector3((c.x + 0.5) / resolution, 0.0, (c.y + 0.5) / resolution)


## A position from the data in world metres: a voxel zone gives cells (their centre), a 3D zone
## gives metres.
func point_world(at: Array) -> Vector3:
	if resolution == 1:
		return Vector3(float(at[0]) + 0.5, 0.0, float(at[1]) + 0.5)
	return Vector3(float(at[0]), 0.0, float(at[1]))
