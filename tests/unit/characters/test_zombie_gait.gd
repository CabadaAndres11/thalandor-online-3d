extends GutTest
## Plan 9: the zombies walk hunched with both arms reaching forward.


func test_zombie_gait_hunches_and_reaches() -> void:
	var type := MonsterDB.load_default().get_type("zombie")
	var rig := HumanRig.build(MonsterAvatar.look_of(type))
	add_child_autofree(rig)
	rig.set_moving_speed(2.4, 2.4)
	rig.update(0.1)
	assert_almost_eq(rig.part("torso").rotation.x, HumanRig.ZOMBIE_HUNCH, 0.01, "hunched")
	assert_lt(rig.part("arm_left").rotation.x, -1.0, "left arm forward")
	assert_lt(rig.part("arm_right").rotation.x, -1.0, "right arm forward")
	var plain := HumanRig.build(MonsterAvatar.look_of(MonsterDB.load_default().get_type("cultist")))
	add_child_autofree(plain)
	plain.update(0.1)
	assert_gt(plain.part("arm_left").rotation.x, -0.5, "others swing their arms as before")


## Plan 9: the zombie and the herald wear bodies of their own, not the human one.
func test_undead_bodies_of_their_own() -> void:
	for id: String in ["zombie", "undead_herald"]:
		var rig := HumanRig.build(MonsterAvatar.look_of(MonsterDB.load_default().get_type(id)))
		add_child_autofree(rig)
		assert_ne(rig.body, "v2", id)
		for part: String in HumanRig.PARTS:
			assert_not_null(rig.part_mesh(part), "%s: %s" % [id, part])
