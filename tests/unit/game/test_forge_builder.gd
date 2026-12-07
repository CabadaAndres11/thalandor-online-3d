extends GutTest
## ForgeBuilder (Plan HD-0b): the forge's own build, two bodies, the big chimney, the porch and the
## partition with its door.

const FORGE_TYPE := {"builder": "forge", "wall": "wall_stone", "upper": "wall_plaster", "roof": "roof_slate", "floor": "cobble",
	"wall_h": 3.4, "roof_h": 4.2, "low": {"w": 3.6, "wall_h": 2.6, "roof_h": 1.6}}

var d: Dictionary
var b: Dictionary
var root: Node3D
var fx: Dictionary
var houses: Array
var doors: Array


func before_each() -> void:
	b = {"id": "f", "type": "forge", "at": [10, 10], "size": [10, 8], "door": "south",
		"interior": [{"item": "bed", "at": [8.9, 1.3]}],
		"partitions": [{"x": 6.6, "door_z": 5.6}], "chimney": {"at": [-1.0, 6.6], "size": [2.0, 2.2], "h": 7.5},
		"porch": {"depth": 2.2, "awning": [0.6, 5.0]}, "exterior": [{"item": "anvil", "at": [2.0, 9.0]}]}
	d = Village3D.with_defs({"size": [40, 40], "buildings": [b]})
	d.building_types["forge"] = FORGE_TYPE
	root = add_child_autofree(Node3D.new())
	fx = {"flicker": [], "flames": []}
	houses = []
	doors = []
	BuildingBuilder.build(b, d, root, VillageArt.new(), fx, houses, doors)


func _named(n: String) -> Node3D:
	return root.find_child(n, true, false) as Node3D


func _top(n: Node3D) -> float:
	var mi := n as MeshInstance3D
	return (mi.global_transform * mi.get_aabb()).end.y


func test_builds_named_parts() -> void:
	for n: String in ["ForgeRoofHigh", "ForgeRoofLow", "ForgeChimney", "ForgeMouth", "ForgePorch", "ForgeAwning", "ForgeBanner", "ForgeSmoke"]:
		assert_not_null(_named(n), n)
	var high := _named("ForgeRoofHigh") as MeshInstance3D
	assert_string_contains(((high.material_override as StandardMaterial3D).albedo_texture as Texture2D).resource_path, "roof_slate")
	assert_gt(_top(high), _top(_named("ForgeRoofLow")))


func test_one_door_per_gap() -> void:
	assert_eq(doors.size(), 2, "house door and partition door")
	var gap: Vector3 = Village3D.partition_doors(b)[0]
	assert_true(doors.any(func(dr: Array) -> bool: return (dr[3] as Vector3).is_equal_approx(gap)))


func test_mouth_glows_and_flickers() -> void:
	var mouth := _named("ForgeMouth") as MeshInstance3D
	assert_true((mouth.material_override as StandardMaterial3D).emission_enabled)
	assert_eq(fx.flicker.size(), 1)


func test_cut_covers_both_roofs_and_south() -> void:
	assert_eq(houses.size(), 1)
	var nodes: Array = houses[0].nodes
	assert_has(nodes, _named("ForgeRoofHigh"))
	assert_has(nodes, _named("ForgeRoofLow"))
	assert_does_not_have(nodes, _named("ForgeChimney"))
	var south := nodes.filter(func(n: Node3D) -> bool: return n is MeshInstance3D and absf(n.position.z - (18.0 - Village3D.WALL / 2.0)) < 0.01)
	assert_gt(south.size(), 0, "south wall in the cut")
	for r: Rect2 in Village3D.partition_rects(b):
		for n: Node3D in nodes:
			assert_false(r.has_point(Vector2(n.position.x, n.position.z)), "partition stays (%s)" % n.name)


func test_inner_spans_the_room() -> void:
	assert_true((houses[0].inner as Rect2).has_point(Vector2(18.2, 14.0)))


## Playtest HD-0b: the tall body's wall over the low roof vanishes with the roofs when inside.
func test_cut_hides_the_gable_between_bodies() -> void:
	var low_x := 10.0 + float(FORGE_TYPE.low.w)
	var gable := (houses[0].nodes as Array).filter(func(n: Node3D) -> bool:
		return absf(n.position.x - low_x) < 0.01 and n.position.y > float(FORGE_TYPE.low.wall_h))
	assert_eq(gable.size(), 1)


## Playtest HD-0b: a fire, not a glowing square: flames and embers in a dark mouth.
func test_mouth_burns_with_flames() -> void:
	assert_gte(fx.flames.size(), 3)
	var mouth := _named("ForgeMouth")
	assert_lt((mouth as MeshInstance3D).get_aabb().size.y, 0.25, "a low bed of coals")
