extends GutTest
## The 3D village (data/zones/aldea.json, Plan HD-0): its collisions let everyone through.

var layout: ZoneLayout
var map: CollisionMap


func before_all() -> void:
	layout = ZoneLayout.load_id("aldea")
	map = layout.collision()


func test_loads_as_3d_without_errors() -> void:
	assert_eq(layout.style, "3d")
	assert_eq(layout.errors, [])


func test_every_door_is_passable() -> void:
	var r := Balance.load_from().player_radius
	for b: Dictionary in layout.data3d.buildings:
		var x := float(b.at[0])
		var z := float(b.at[1])
		var w := float(b.size[0])
		var d := float(b.size[1])
		var out: Vector2
		var dir: Vector2
		match str(b.door):
			"south": out = Vector2(x + w / 2.0, z + d + 1.5); dir = Vector2(0, -3)
			"north": out = Vector2(x + w / 2.0, z - 1.5); dir = Vector2(0, 3)
			"west": out = Vector2(x - 1.5, z + d / 2.0); dir = Vector2(3, 0)
			_: out = Vector2(x + w + 1.5, z + d / 2.0); dir = Vector2(-3, 0)
		var to := Movement.move_circle(Vector3(out.x, 0, out.y), dir, r, map)
		var want := out + dir
		assert_lt(Vector2(to.x, to.z).distance_to(want), 0.05, "door of %s" % b.id)


func test_walkers_and_npcs_stand_free() -> void:
	for w: Dictionary in layout.walkers:
		for p: Array in w.route:
			var c := map.point_world(p)
			assert_false(map.is_solid(map.to_cell(c.x, c.z)), "walker %s at %s" % [w.npc, p])
	for n: Dictionary in layout.npcs:
		var c := map.point_world(n.at)
		assert_false(map.is_solid(map.to_cell(c.x, c.z)), "npc %s" % n.id)
	for id: String in layout.quest_points: # a reach point may hold a prop (the plaza's bonfire): free ground near it
		var qp: Dictionary = layout.quest_points[id]
		var c := map.cell_center(qp.at)
		var free := false
		for dx in range(-4, 5):
			for dz in range(-4, 5):
				var p := c + Vector3(dx, 0, dz) * float(qp.radius) / 4.0
				if Vector2(p.x - c.x, p.z - c.z).length() < float(qp.radius) and not map.is_solid(map.to_cell(p.x, p.z)):
					free = true
		assert_true(free, "point %s" % id)


func test_prologo_1_points_exist() -> void:
	for p: String in ["mira_casa", "colina", "plaza"]:
		assert_true(layout.quest_points.has(p), p)
	var ids := layout.npcs.map(func(n: Dictionary) -> String: return str(n.id))
	for n: String in ["brann", "mira", "panadero", "cazador", "anciana_cantora"]:
		assert_has(ids, n)


func test_plants_are_frozen() -> void:
	assert_gt((layout.data3d.plants as Array).size(), 50)
