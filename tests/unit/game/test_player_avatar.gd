extends GutTest

const DT := 1.0 / 60.0

var avatar: PlayerAvatar


func before_each() -> void:
	avatar = PlayerAvatar.new()
	add_child_autofree(avatar)
	avatar.setup("Ana", 0, "warrior", {})
	avatar.move_speed = 5.0


func _state(pos: Vector3, facing := 0.0) -> Dictionary:
	return {"position": pos, "aim": pos, "facing": facing}


## Feeds `frames` render frames moving at `speed` m/s along X.
func _walk(frames: int, speed: float, start := Vector3.ZERO) -> Vector3:
	var pos := start
	for i in frames:
		pos += Vector3(speed * DT, 0, 0)
		avatar.apply_state(_state(pos), DT)
	return pos


func test_builds_a_character_rig() -> void:
	assert_true(avatar.rig is HumanRig)
	assert_not_null(avatar.rig)
	assert_has(avatar.rig.pieces(), "weapon_sword")
	assert_has(avatar.rig.pieces(), "pauldron_left")


func test_idle_when_still() -> void:
	for i in 30:
		avatar.apply_state(_state(Vector3(1, 0, 1)), DT)
	assert_eq(avatar.rig.current_animation(), "idle")


func test_walk_when_moving_at_move_speed() -> void:
	_walk(30, 5.0)
	assert_eq(avatar.rig.current_animation(), "walk")


func test_walk_speed_scale_matches_velocity() -> void:
	_walk(60, 2.5)
	assert_almost_eq(avatar.rig.walk_rate(), 0.5, 0.05)


## The own player's position only changes on physics ticks (30/s) while frames are
## drawn at 60/s: half the frames see no movement. That must not flicker to idle.
func test_steady_walk_at_physics_rate_does_not_flicker() -> void:
	var pos := Vector3.ZERO
	for i in 60:
		if i % 2 == 0:
			pos += Vector3(5.0 * 2 * DT, 0, 0)
		avatar.apply_state(_state(pos), DT)
		if i > 10:
			assert_eq(avatar.rig.current_animation(), "walk", "frame %d" % i)


func test_stops_walking_after_stopping() -> void:
	var pos := _walk(30, 5.0)
	for i in 30:
		avatar.apply_state(_state(pos), DT)
	assert_eq(avatar.rig.current_animation(), "idle")


func test_empty_state_keeps_idle() -> void:
	for i in 10:
		avatar.apply_state({}, DT)
	assert_eq(avatar.rig.current_animation(), "idle")


## A first state far from the origin, or a spawn jump, is not walking.
func test_teleport_jump_is_not_walking() -> void:
	avatar.apply_state(_state(Vector3(0, 0, 0)), DT)
	avatar.apply_state(_state(Vector3(3, 0, 0)), DT)
	for i in 5:
		avatar.apply_state(_state(Vector3(3, 0, 0)), DT)
	assert_eq(avatar.rig.current_animation(), "idle")


func test_faces_state_facing() -> void:
	avatar.apply_state(_state(Vector3.ZERO, 1.2), DT)
	assert_almost_eq(avatar.rotation.y, 1.2, 0.0001)


func test_action_animation_plays_then_walk_resumes() -> void:
	avatar.play_action("melee")
	assert_eq(avatar.rig.current_animation(), "melee")
	_walk(3, 5.0)
	assert_eq(avatar.rig.current_animation(), "melee", "walking does not cut the swing")
	_walk(120, 5.0)
	assert_eq(avatar.rig.current_animation(), "walk", "back to walking once it ended")


func test_dead_stays_down_until_alive_again() -> void:
	avatar.play_action("die")
	_walk(200, 0.0)
	assert_eq(avatar.rig.current_animation(), "die")
	avatar.set_health(100.0, 100.0, true)
	_walk(5, 0.0)
	assert_eq(avatar.rig.current_animation(), "idle")


func test_downed_stays_down_and_does_not_walk() -> void:
	avatar.play_action("downed")
	_walk(200, 5.0)
	assert_eq(avatar.rig.current_animation(), "downed")
	avatar.set_health(100.0, 100.0, true)
	_walk(5, 0.0)
	assert_eq(avatar.rig.current_animation(), "idle")


func test_unknown_action_is_ignored() -> void:
	avatar.play_action("teleport_to_moon")
	assert_eq(avatar.rig.current_animation(), "idle")


func test_level_is_next_to_the_name() -> void:
	var a := PlayerAvatar.new()
	add_child_autofree(a)
	a.setup("Ana", 0, "warrior", {})
	a.set_level(7)
	assert_eq(a.label_text(), tr("OVERHEAD_LEVEL") % [7, "Ana"])
	a.set_level(8)
	assert_eq(a.label_text(), tr("OVERHEAD_LEVEL") % [8, "Ana"])


func test_long_cast_raises_the_arms_and_ends_when_told() -> void:
	avatar.setup("Ana", 0, "mage", {})
	avatar.play_long_cast(2.0)
	assert_eq(avatar.rig.current_action(), "cast_long")
	avatar.rig.update(5.0) # a loop never runs out by itself
	assert_eq(avatar.rig.current_action(), "cast_long")
	avatar.stop_long_cast()
	assert_eq(avatar.rig.current_action(), "idle")


func test_a_levitating_cast_lifts_the_body_and_sets_it_down() -> void:
	avatar.setup("Ana", 0, "cleric", {})
	avatar.play_long_cast(6.0, true)
	for i in 60:
		avatar.apply_state({}, 1.0 / 60.0)
	assert_gt(avatar.rig.position.y, 0.6, "floating while singing")
	avatar.stop_long_cast()
	for i in 90:
		avatar.apply_state({}, 1.0 / 60.0)
	assert_lt(avatar.rig.position.y, 0.05, "back on the ground")


func test_a_normal_long_cast_stays_on_the_ground() -> void:
	avatar.setup("Ana", 0, "mage", {})
	avatar.play_long_cast(2.0)
	for i in 60:
		avatar.apply_state({}, 1.0 / 60.0)
	assert_lt(avatar.rig.position.y, 0.01)


func test_falling_mid_song_brings_the_body_down() -> void:
	avatar.setup("Ana", 0, "cleric", {})
	avatar.play_long_cast(6.0, true)
	for i in 60:
		avatar.apply_state({}, 1.0 / 60.0)
	avatar.play_action("downed") # the channel_end never arrives
	for i in 90:
		avatar.apply_state({}, 1.0 / 60.0)
	assert_lt(avatar.rig.position.y, 0.05, "the body lies on the ground")


## Playtest HD-0: the protagonist hides its floating name and bar; partners keep theirs.
func test_overhead_can_be_hidden() -> void:
	assert_true(avatar.overhead_shown())
	avatar.show_overhead(false)
	assert_false(avatar.overhead_shown())
	assert_false(avatar.bar.visible)
	avatar.set_level(5)
	avatar.show_overhead(true)
	assert_true(avatar.overhead_shown())
