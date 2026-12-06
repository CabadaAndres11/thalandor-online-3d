extends GutTest
## Plan HD-0: «Continuará…» at the end of the eve.


func test_a_key_closes_it_and_says_whether_to_leave() -> void:
	var o: ToBeContinuedOverlay = add_child_autofree(ToBeContinuedOverlay.new())
	watch_signals(o)
	o.show_end(true)
	assert_true(o.visible)
	assert_eq(o.text(), "Continuará…")
	var key := InputEventKey.new()
	key.keycode = KEY_SPACE
	key.pressed = true
	o._unhandled_input(key)
	assert_false(o.visible)
	assert_signal_emitted_with_parameters(o, "closed", [true])


func test_session_tells_the_story_ended() -> void:
	var game: GameSession = add_child_autofree(GameSession.new())
	watch_signals(game)
	game.on_story_event(["quest_end", 0, "continuara"], 0)
	assert_signal_emitted_with_parameters(game, "story_ended", ["continuara"])
	game.on_story_event(["quest_end", 5, "continuara"], 0)
	assert_signal_emit_count(game, "story_ended", 1, "only its own player's story")
