extends GutTest
## Plan HD-0: in 3D zones a basic melee attack steps the attacker forward attack_step_m.


func _fixture(fine: bool) -> CombatFixture:
	var f := CombatFixture.new()
	if fine:
		var map := CollisionMap.new()
		map.size = Vector2i(30, 30)
		map.resolution = 4
		f.world.map = map
	return f


func test_basic_attack_steps_forward() -> void:
	var f := _fixture(true)
	var p := f.player(1, Vector3(5, 0, 5))
	assert_true(Combat.try_cast(f.world, p, "t_arc", Vector3(8, 0, 5)))
	assert_almost_eq(p.position.x, 5.0 + f.world.balance.attack_step_m, 0.01)
	assert_almost_eq(p.position.z, 5.0, 0.01)
	assert_almost_eq(f.world.balance.attack_step_m, 0.3, 0.001)


func test_attack_step_stops_at_wall() -> void:
	var f := _fixture(true)
	f.world.map.set_solid_rect(Rect2(5.5, 0, 0.25, 30))
	var p := f.player(1, Vector3(5.5 - p_radius(), 0, 5))
	Combat.try_cast(f.world, p, "t_arc", Vector3(8, 0, 5))
	assert_true(p.position.x + p.radius <= 5.5 + 0.001, "never inside the wall: %s" % p.position)


func test_voxel_attack_does_not_step() -> void:
	var f := _fixture(false)
	var p := f.player(1, Vector3(5, 0, 5))
	Combat.try_cast(f.world, p, "t_arc", Vector3(8, 0, 5))
	assert_eq(p.position, Vector3(5, 0, 5))


func test_ranged_basic_does_not_step() -> void:
	var f := _fixture(true)
	var p := f.player(1, Vector3(5, 0, 5))
	Combat.try_cast(f.world, p, "t_proj", Vector3(8, 0, 5))
	assert_eq(p.position, Vector3(5, 0, 5))


func p_radius() -> float:
	return CombatEntity.new().radius
