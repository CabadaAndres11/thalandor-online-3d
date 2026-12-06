extends GutTest
## CollisionMap resolution (Plan HD-0): 1 cell per metre in voxel zones, 4 in 3D zones.


func _fine_map() -> CollisionMap:
	var map := CollisionMap.new()
	map.size = Vector2i(10, 10)
	map.resolution = 4
	return map


func test_resolution_one_is_unchanged() -> void:
	var map := CollisionMap.new()
	map.size = Vector2i(10, 10)
	assert_eq(map.cell_center(Vector2i(3, 4)), Vector3(3.5, 0, 4.5))
	assert_eq(map.to_cell(3.9, 4.1), Vector2i(3, 4))
	assert_eq(map.point_world([3, 4]), Vector3(3.5, 0, 4.5))


func test_fine_map_converts_metres() -> void:
	var map := _fine_map()
	assert_eq(map.to_cell(1.3, 2.6), Vector2i(5, 10))
	assert_eq(map.cell_center(Vector2i(5, 10)), Vector3(1.375, 0, 2.625))
	assert_eq(map.point_world([31.4, 23.35]), Vector3(31.4, 0, 23.35))


func test_thin_wall_stops_a_walk() -> void:
	var map := _fine_map()
	map.set_solid_rect(Rect2(5, 0, 0.25, 10))
	var to := Movement.move_circle(Vector3(4, 0, 5), Vector2(3, 0), 0.4, map)
	assert_lte(to.x, 5.0 - 0.4 + 0.001)


func test_thin_wall_stops_a_dodge() -> void:
	var map := _fine_map()
	map.set_solid_rect(Rect2(5, 0, 0.25, 10))
	var to := Movement.move_circle(Vector3(4.2, 0, 5), Vector2(Balance.new().dodge_distance, 0), 0.4, map)
	assert_lte(to.x, 5.0 - 0.4 + 0.001)


func test_rect_rasterizes_partial_cells() -> void:
	var map := _fine_map()
	map.set_solid_rect(Rect2(1.1, 1.1, 0.1, 0.1))
	assert_true(map.is_solid(Vector2i(4, 4)))
	assert_false(map.is_solid(Vector2i(5, 4)))


func test_fine_map_borders_are_walls() -> void:
	var map := _fine_map()
	assert_true(map.is_solid(Vector2i(40, 0)))
	assert_false(map.is_solid(Vector2i(39, 39)))
	assert_eq(map.spawn_point(), Vector3(0.125, 0, 0.125))
