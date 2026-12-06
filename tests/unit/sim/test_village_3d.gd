extends GutTest
## Village3D: the 3D zone format (Plan HD-0) seen by the simulation.


func _zone(buildings: Array, extra := {}) -> Dictionary:
	var d := {"style": "3d", "size": [20, 20], "hills": [], "paths": [], "areas": [], "buildings": buildings,
		"pieces": [], "torches": [], "scatter": [], "plants": [], "npcs": [], "quest_points": [],
		"entries": {"default": [1, 1]}, "spawns": []}
	d.merge(extra, true)
	return Village3D.with_defs(d)


func _house(interior := []) -> Dictionary:
	return {"id": "h", "type": "small", "at": [4, 4], "size": [6, 5], "door": "south", "interior": interior}


func test_wall_has_door_gap() -> void:
	var map := ZoneLayout.from_dict("t3d", _zone([_house()])).collision()
	assert_eq(map.resolution, 4)
	# south wall z in [8.75, 9]; the door gap is centred at x = 7, 1.4 m wide
	assert_false(map.is_solid(map.to_cell(7.0, 8.9)), "door gap free")
	assert_true(map.is_solid(map.to_cell(5.0, 8.9)), "wall left of the door")
	assert_true(map.is_solid(map.to_cell(9.0, 8.9)), "wall right of the door")
	assert_true(map.is_solid(map.to_cell(7.0, 4.1)), "north wall")
	assert_false(map.is_solid(map.to_cell(7.0, 6.5)), "inside free")


func test_rotated_furniture_swaps_size() -> void:
	var map := ZoneLayout.from_dict("t3d", _zone([_house([{"item": "bed", "at": [2, 2], "rot": 90}])])).collision()
	var bed: Array = Village3D.defs().furniture.bed.size # [1.5, 1.95] at rot 0
	# turned: 1.95 wide along x, 1.5 deep along z, centred at (6, 6)
	assert_true(map.is_solid(map.to_cell(6.0 + float(bed[1]) / 2.0 - 0.05, 6.0)))
	assert_false(map.is_solid(map.to_cell(6.0, 6.0 + float(bed[0]) / 2.0 + 0.2)))


func test_height_on_hill_top() -> void:
	var d := _zone([], {"hills": [{"at": [10, 10], "radius": 4, "height": 2.4}]})
	assert_almost_eq(Village3D.height_at(d, 10, 10), 2.4, 0.001)
	assert_almost_eq(Village3D.height_at(d, 15, 10), 0.0, 0.001)


func test_points_in_fine_cells() -> void:
	var z := ZoneLayout.from_dict("t3d", _zone([], {"quest_points": [{"id": "p", "at": [5.5, 6.25], "radius": 2}],
		"entries": {"default": [3.2, 4.4]}}))
	assert_eq(z.resolution, 4)
	assert_eq(z.quest_points.p.at, Vector2i(22, 25))
	assert_almost_eq(z.entry("default").x, 3.125, 0.001)
	assert_almost_eq(z.point_world([31.4, 23.35]).x, 31.4, 0.001)


func test_plants_collide_only_when_asked() -> void:
	var z := ZoneLayout.from_dict("t3d", _zone([], {"plants": [
		{"kind": "Bush_Common", "at": [3, 3], "scale": 1.0, "rot": 0.0, "collide": [0.9, 0.7]},
		{"kind": "Grass", "at": [8, 8], "scale": 1.0, "rot": 0.0}]}))
	var map := z.collision()
	assert_true(map.is_solid(map.to_cell(3, 3)))
	assert_false(map.is_solid(map.to_cell(8, 8)))


func test_scatter_is_deterministic_and_off_roads() -> void:
	var d := _zone([], {"paths": [{"points": [[0, 10], [20, 10]], "width": 3, "terrain": "road"}],
		"scatter": [{"area": [0, 0, 20, 20], "density": 0.3, "seed": 5}]})
	var a := Village3D.scatter_plants(d)
	var b := Village3D.scatter_plants(d)
	assert_gt(a.size(), 0)
	assert_eq(a, b)
	for p: Dictionary in a:
		assert_true(absf(float(p.at[1]) - 10.0) >= 2.1, "plant on the road at %s" % [p.at])
