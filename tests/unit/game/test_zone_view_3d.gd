extends GutTest
## ZoneView3D (Plan HD-0): the 3D village built from its data.

var layout: ZoneLayout


func before_all() -> void:
	layout = ZoneLayout.load_id("aldea")


func _built() -> ZoneView3D:
	var view: ZoneView3D = add_child_autofree(ZoneView3D.new())
	for step: Callable in view.build_steps(layout, GraphicsQuality.LOW):
		step.call()
	return view


func test_builds_aldea_without_errors() -> void:
	var view := _built()
	assert_gt(view.find_children("*", "MeshInstance3D", true, false).size(), 100)
	var partitions := 0
	for b: Dictionary in layout.data3d.buildings:
		partitions += (b.get("partitions", []) as Array).size()
	assert_eq(partitions, 1, "the forge's room (Plan HD-0b)")
	assert_eq(view.doors.size(), (layout.data3d.buildings as Array).size() + partitions)
	assert_eq(view.houses.size(), (layout.data3d.buildings as Array).size())
	assert_eq(get_tree().get_nodes_in_group("lamp_light").filter(func(n: Node) -> bool: return view.is_ancestor_of(n)).size(),
		(layout.data3d.torches as Array).size())


func test_door_opens_near_actor() -> void:
	var view := _built()
	var actors: Node3D = add_child_autofree(Node3D.new())
	view.actors_root = actors
	var dr: Array = view.doors[0]
	var someone := Node3D.new()
	actors.add_child(someone)
	someone.position = (dr[3] as Vector3) + Vector3(0.0, 0, 1.0)
	for i in 10:
		view._process(0.1)
	var turned := absf(angle_difference(deg_to_rad((dr[0] as Node3D).rotation_degrees.y), deg_to_rad(float(dr[1]))))
	assert_gt(rad_to_deg(turned), 60.0)


func test_house_cut_lifts_inside() -> void:
	var view := _built()
	var h: Dictionary = view.houses[0]
	var c: Vector2 = (h.inner as Rect2).get_center()
	view.follow(Vector3(c.x, 0, c.y))
	for i in 10:
		view._process(0.1)
	assert_true(view.house_open(0))


func test_session_picks_3d_view() -> void:
	var game: GameSession = add_child_autofree(GameSession.new())
	game.build_zone(ZoneLayout.load_id("aldea"), ["build"], false)
	assert_true(game.zone_view is ZoneView3D)
	assert_eq((game.zone_view as ZoneView3D).actors_root, game._avatar_root)
	assert_almost_eq(game.ground_y(31, 11.5), Village3D.height_at(layout.data3d, 31, 11.5), 0.001)
