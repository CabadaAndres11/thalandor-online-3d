extends GutTest
## ModelRig (Plan HD-0): the rigged 3D models of the prototype (hero, villagers) driven by the
## action names the game already uses.


func _rig(id: String) -> ModelRig:
	var rig := ModelRig.create(id)
	rig.auto_update = false
	add_child_autofree(rig)
	return rig


func test_hero_combo_advances() -> void:
	var rig := _rig("hero")
	var seen: Array = []
	for i in 3:
		rig.play_action("melee", true)
		seen.append(rig.current_action())
	assert_eq(seen, ["Sword_Regular_A", "Sword_Regular_B", "Sword_Regular_C"])


func test_hero_combo_restarts_after_a_pause() -> void:
	var rig := _rig("hero")
	rig.play_action("melee", true)
	for i in 30:
		rig.update(0.1)
	rig.play_action("melee", true)
	assert_eq(rig.current_action(), "Sword_Regular_A")


func test_hero_roll_and_death() -> void:
	var rig := _rig("hero")
	assert_gt(rig.play_action("dash"), 0.0)
	assert_eq(rig.current_action(), "Roll")
	assert_gt(rig.play_action("die"), 0.0)
	assert_eq(rig.current_action(), "Death01")
	for i in 40:
		rig.update(0.1)
	assert_eq(rig.current_action(), "Death01", "the dead stay down")


func test_hero_walks_and_stands() -> void:
	var rig := _rig("hero")
	rig.set_moving_speed(4.0, 5.0)
	rig.update(0.1)
	assert_eq(rig.current_action(), "Jog_Fwd")
	rig.set_moving_speed(0.0, 5.0)
	rig.update(0.1)
	assert_eq(rig.current_action(), "Sword_Idle")


func test_npc_turns_to_player_and_back() -> void:
	var rig := _rig("brann")
	var player: Node3D = add_child_autofree(Node3D.new())
	player.position = Vector3(10, 0, 0)
	rig.player = player
	rig.update(0.1)
	assert_eq(rig.current_action(), "TreeChopping")
	player.position = Vector3(2, 0, 0)
	for i in 30:
		rig.update(0.1)
	assert_ne(rig.current_action(), "TreeChopping")
	assert_almost_eq(angle_difference(rig.body.global_rotation.y, atan2(1.0, 0.0)), 0.0, 0.05)
	player.position = Vector3(6, 0, 0)
	for i in 30:
		rig.update(0.1)
	assert_eq(rig.current_action(), "TreeChopping")
	assert_almost_eq(angle_difference(rig.body.global_rotation.y, 0.0), 0.0, 0.05)


func test_npc_talk_and_nod() -> void:
	var rig := _rig("villager_f")
	rig.play_action("talk")
	assert_eq(rig.current_action(), "Idle_Talking")
	assert_gt(rig.play_action("nod"), 0.0)
	assert_eq(rig.current_action(), "Yes")
	for i in 30:
		rig.update(0.1)
	assert_eq(rig.current_action(), "Idle")


func test_avatar_uses_model_rig_in_3d() -> void:
	var a: PlayerAvatar = add_child_autofree(PlayerAvatar.new())
	a.setup("Ana", 0, CharacterCatalog.DEFAULT_CLASS, {}, "", [], true)
	assert_true(a.rig is ModelRig)
	var b: PlayerAvatar = add_child_autofree(PlayerAvatar.new())
	b.setup("Ana", 0, CharacterCatalog.DEFAULT_CLASS, {}, "", [])
	assert_true(b.rig is HumanRig)


func test_npc_avatar_uses_its_model() -> void:
	var n: NpcAvatar = add_child_autofree(NpcAvatar.new())
	n.setup("brann", Vector3.ZERO, 0.0)
	assert_true(n.rig is ModelRig)


func test_dummy_is_the_3d_prop() -> void:
	var m: MonsterAvatar = add_child_autofree(MonsterAvatar.new())
	m.setup(MonsterDB.load_default().get_type("training_dummy"))
	assert_gt(m.find_children("*", "MeshInstance3D", true, false).size(), 0)
	assert_eq(m._kind, "glb")


## Playtest HD-0: walking away from the mouse, the body turns to where it walks (no moonwalk).
func test_hero_body_faces_where_it_walks() -> void:
	var rig := _rig("hero") # the rig faces +z (yaw 0)
	rig.set_moving_dir(Vector2(0, -1))
	rig.set_moving_speed(5.0, 5.0)
	for i in 30:
		rig.update(0.1)
	assert_almost_eq(absf(angle_difference(rig.body.rotation.y, PI)), 0.0, 0.05)
	rig.set_moving_speed(0.0, 5.0)
	for i in 30:
		rig.update(0.1)
	assert_almost_eq(rig.body.rotation.y, 0.0, 0.05, "standing still it faces the mouse again")


## Playtest HD-0: stopping goes to the standing pose at once (the drawn speed fades fast).
func test_avatar_stops_walking_quickly() -> void:
	var a := PlayerAvatar.new()
	add_child_autofree(a)
	a.setup("Ana", 0, CharacterCatalog.DEFAULT_CLASS, {}, "", [], true)
	var pos := Vector3(5, 0, 5)
	for i in 10:
		pos.x += 5.0 / 30.0
		a.apply_state({"position": pos, "aim": pos, "facing": 0.0}, 1.0 / 30.0)
	assert_eq(a.rig.current_action(), "Jog_Fwd")
	for i in 6: # 0.2 s standing still
		a.apply_state({"position": pos, "aim": pos, "facing": 0.0}, 1.0 / 30.0)
	assert_ne(a.rig.current_action(), "Jog_Fwd")


## Mira has her own model (Meshy, rigged with rig_character.py profile=mira), used in the village.
func test_mira_has_her_own_model() -> void:
	var rig := _rig("mira")
	for a: String in ["Idle", "Walk", "Jog_Fwd", "Idle_Talking", "Yes", "Interact"]:
		assert_true(rig.anim.has_animation(a), a)
	for n: Dictionary in ZoneLayout.load_id("aldea").npcs:
		if str(n.id) == "mira":
			assert_eq(str(n.model), "mira")
	assert_eq(str(JSON.parse_string(FileAccess.get_file_as_string("res://data/npcs/mira.json")).model), "mira")
