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


## Playtest HD-0: doors were hard to hit. A walk aimed 0.35 m off the door's middle still goes in.
func test_doors_forgive_an_off_centre_walk() -> void:
	var r := Balance.load_from().player_radius
	for b: Dictionary in layout.data3d.buildings:
		var x := float(b.at[0])
		var z := float(b.at[1])
		var w := float(b.size[0])
		var d := float(b.size[1])
		for off: float in [-0.35, 0.35]:
			var out: Vector2
			var dir: Vector2
			match str(b.door):
				"south": out = Vector2(x + w / 2.0 + off, z + d + 1.5); dir = Vector2(0, -3)
				"north": out = Vector2(x + w / 2.0 + off, z - 1.5); dir = Vector2(0, 3)
				"west": out = Vector2(x - 1.5, z + d / 2.0 + off); dir = Vector2(3, 0)
				_: out = Vector2(x + w + 1.5, z + d / 2.0 + off); dir = Vector2(-3, 0)
			var to := Movement.move_circle(Vector3(out.x, 0, out.y), dir, r, map)
			assert_gt(Vector2(to.x, to.z).distance_to(out), 2.5, "door of %s, %+.2f m off" % [b.id, off])


## Playtest HD-0: the camera looks from the south, so a door on an east or west wall is seen
## edge-on and seems not to open (the barn). Doors go on the north or south walls.
func test_doors_face_the_camera_axis() -> void:
	for b: Dictionary in layout.data3d.buildings:
		assert_true(str(b.door) in ["north", "south"], "%s has its door on the %s wall" % [b.id, b.door])


## Playtest HD-0: cows graze in the paddock by the barn (x 5-23, z 37.5-51.5), solid like the fences.
func test_cows_in_the_paddock() -> void:
	var cows := (layout.data3d.pieces as Array).filter(func(p: Dictionary) -> bool: return str(p.id) == "cow")
	assert_gte(cows.size(), 2)
	for c: Dictionary in cows:
		var at := Vector2(float(c.at[0]), float(c.at[1]))
		assert_true(Rect2(5, 37.5, 18, 14).has_point(at), "cow at %s" % at)
		assert_true(map.is_solid(map.to_cell(at.x, at.y)), "cow at %s blocks" % at)
	var node := PropBuilder.make("cow", Vector3.ZERO, 90, VillageArt.new())
	add_child_autofree(node)
	assert_eq(node.find_children("*", "AnimationPlayer", true, false).size(), 1, "the cow is the animated model")


## Playtest HD-0: a dense band of trees and bushes closes the map inside its edge,
## every 3 m of the north, west and east edges (the south stays open: the camera stops there) has a plant within 3 m of it.
func test_a_forest_band_closes_the_edges() -> void:
	var size := Vector2(layout.data3d.size[0], layout.data3d.size[1])
	var near := (layout.data3d.plants as Array).filter(func(p: Dictionary) -> bool: return p.has("collide"))
	var gaps := []
	var probes := []
	for x in range(1, int(size.x) - 1, 3):
		probes.append([Vector2(x, 0), Vector2(x + 3, 3)])
	for z in range(1, int(size.y - Village3D.SOUTH_CLEAR) - 3, 3):
		probes.append([Vector2(0, z), Vector2(3, z + 3)])
		probes.append([Vector2(size.x - 3, z), Vector2(size.x, z + 3)])
	for pr: Array in probes:
		var r := Rect2(pr[0], pr[1] - pr[0]).grow(0.2)
		if not near.any(func(p: Dictionary) -> bool: return r.has_point(Vector2(p.at[0], p.at[1]))):
			gaps.append(r.position)
	assert_eq(gaps, [], "gaps in the edge forest")


## Outside the map the forest is thick right from the edge, so its end is never seen.
func test_outer_forest_is_dense_by_the_edge() -> void:
	var root := Node3D.new()
	add_child_autofree(root)
	PlantBuilder.build({"size": [40, 30], "plants": []}, root, VillageArt.new(), [])
	var close := 0
	for n: Node in root.get_children():
		var p: Vector3 = (n as Node3D).position
		var out := maxf(maxf(-p.x, p.x - 40.0), maxf(-p.z, p.z - 30.0))
		if out > 0.0 and out < 5.0:
			close += 1
	assert_gte(close, 60, "trees and bushes within 5 m outside the edge (%d)" % close)



## Playtest HD-0: no river nor bridge in the village any more.
func test_no_river() -> void:
	for a: Dictionary in layout.data3d.areas:
		assert_false(str(a.kind) in ["water", "bridge"], str(a))


## Playtest HD-0: the well is full of water up near its rim.
func test_well_holds_water() -> void:
	var well := PropBuilder.make("well", Vector3.ZERO, 0, VillageArt.new())
	add_child_autofree(well)
	var water := well.find_child("Water", true, false) as MeshInstance3D
	assert_not_null(water)
	if water != null:
		assert_between(water.position.y, 0.65, 0.81)


## Playtest HD-0: nothing grows by the south edge, where it would hide the hero from the camera
## (the camera stops before showing past that edge).
func test_nothing_grows_by_the_south_edge() -> void:
	var size := Vector2(layout.data3d.size[0], layout.data3d.size[1])
	for p: Dictionary in layout.data3d.plants:
		assert_lt(float(p.at[1]), size.y - 4.0, "plant at %s" % [p.at])
	var root := Node3D.new()
	add_child_autofree(root)
	PlantBuilder.build({"size": [40, 30], "plants": []}, root, VillageArt.new(), [])
	for n: Node in root.get_children():
		var p: Vector3 = (n as Node3D).position
		assert_lte(p.z, 30.0, "nothing south of the edge (%s)" % p)


## Performance: the leaves are cut in the mesh, so they draw opaque (an alpha test let the GPU
## skip no hidden leaf and halved the frame rate by the forest edges).
func test_leaves_draw_opaque() -> void:
	for kind: String in ["CommonTree_1", "Pine_1", "Bush_Common"]:
		var n := VillageArt.new().nature(kind, Vector3.ZERO, 1.0, 0.0)
		var leaves := 0
		for mi: MeshInstance3D in n.find_children("*", "MeshInstance3D", true, false):
			for i in mi.mesh.get_surface_count():
				var m := mi.get_active_material(i) as BaseMaterial3D
				if m != null and m.resource_name.begins_with("Lea"):
					leaves += 1
					assert_eq(m.transparency, BaseMaterial3D.TRANSPARENCY_DISABLED, "%s %s" % [kind, m.resource_name])
		assert_gt(leaves, 0, "%s has leaves" % kind)
		n.free()


# --- Plan HD-0b: the new forge ---

func _forge() -> Dictionary:
	for b: Dictionary in layout.data3d.buildings:
		if str(b.id) == "forja":
			return b
	return {}


func test_forge_has_the_protagonists_room() -> void:
	var b := _forge()
	assert_eq((b.get("partitions", []) as Array).size(), 1)
	var px := float(b.partitions[0].x) + Village3D.WALL
	var items := (b.interior as Array).filter(func(f: Dictionary) -> bool: return float(f.at[0]) > px).map(func(f: Dictionary) -> String: return str(f.item))
	assert_has(items, "bed")
	assert_has(items, "chest")


func test_forge_works_outside() -> void:
	var b := _forge()
	assert_false((b.interior as Array).any(func(f: Dictionary) -> bool: return str(f.item) == "forge_hearth"))
	assert_true((b.get("exterior", []) as Array).any(func(f: Dictionary) -> bool: return str(f.item) == "anvil"))


func test_brann_on_the_porch() -> void:
	var porch := Village3D.porch_rect(_forge())
	for n: Dictionary in layout.npcs:
		if str(n.id) == "brann":
			assert_true(porch.has_point(Vector2(float(n.at[0]), float(n.at[1]))), "Brann at %s" % [n.at])
			return
	fail_test("no Brann")


func test_walk_to_the_room() -> void:
	var r := Balance.load_from().player_radius
	var entry: Array = layout.data3d.entries.default
	var gap: Vector3 = Village3D.partition_doors(_forge())[0]
	var pos := Vector3(float(entry[0]), 0, float(entry[1]))
	for goal: Vector3 in [Vector3(gap.x - 1.0, 0, pos.z), Vector3(gap.x - 1.0, 0, gap.z), gap + Vector3(1.5, 0, 0)]:
		for i in 40:
			var step := goal - pos
			if step.length() < 0.01:
				break
			var s2 := Vector2(step.x, step.z).limit_length(0.25)
			pos = Movement.move_circle(pos, s2, r, map)
		assert_lt(Vector2(pos.x, pos.z).distance_to(Vector2(goal.x, goal.z)), 0.05, "reached %s (at %s)" % [goal, pos])


func test_no_plant_on_porch_or_chimney() -> void:
	var b := _forge()
	for zone: Rect2 in [Village3D.porch_rect(b), Village3D.chimney_rect(b)]:
		var grown := zone.grow(0.3)
		for p: Dictionary in layout.data3d.plants:
			assert_false(grown.has_point(Vector2(float(p.at[0]), float(p.at[1]))), "plant %s at %s" % [p.kind, p.at])


## Playtest HD-0b: no awning on the porch (its posts and valance crossed the anvil).
func test_porch_has_no_awning() -> void:
	assert_false((_forge().porch as Dictionary).has("awning"))


## Playtest HD-0b: the room's chest is a real chest (Quaternius Chest_Wood).
func test_room_chest_is_a_chest() -> void:
	assert_eq(str(layout.data3d.furniture.chest.get("model", "")), "Chest_Wood")


## Playtest HD-0b: Brann's hammer lands on the anvil. Where the work swing strikes, measured on his rig
## facing 0 (x to his side, z ahead): keep in step with brann_rigged.glb's TreeChopping.
const STRIKE := Vector2(-0.23, 0.57)


func test_brann_hammers_the_anvil() -> void:
	var anvil := Vector2.ZERO
	for f: Dictionary in _forge().exterior:
		if str(f.item) == "anvil":
			anvil = Vector2(float(_forge().at[0]) + float(f.at[0]), float(_forge().at[1]) + float(f.at[1]))
	for n: Dictionary in layout.npcs:
		if str(n.id) == "brann":
			var yaw := float(n.facing)
			var hit := Vector2(float(n.at[0]), float(n.at[1])) + Vector2(STRIKE.x * cos(yaw) + STRIKE.y * sin(yaw), -STRIKE.x * sin(yaw) + STRIKE.y * cos(yaw))
			assert_lt(hit.distance_to(anvil), 0.15, "hammer at %s, anvil at %s" % [hit, anvil])
