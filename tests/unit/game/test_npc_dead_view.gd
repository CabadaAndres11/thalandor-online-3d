extends GutTest
## Plan 9: a dead NPC lies in a pool of blood and never shows "[E] Hablar" or a quest sign.


func test_dead_npc_lies_without_prompt() -> void:
	var a := NpcAvatar.new()
	add_child_autofree(a)
	a.setup("noble_herido", Vector3.ZERO, 0.0)
	a.set_mark("!")
	a.set_dead(true)
	assert_true(a.lying)
	a.set_prompt_visible(true)
	assert_false(a.prompt_visible(), "no prompt while dead")
	assert_eq(a.mark_text(), "")
