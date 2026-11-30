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


## Review fix: abandoning the quest brings the noble back up, with no blood left behind.
func test_alive_again_after_abandon() -> void:
	var a := NpcAvatar.new()
	add_child_autofree(a)
	a.setup("noble_herido", Vector3.ZERO, 0.0)
	var children := a.get_child_count()
	a.set_dead(true)
	a.set_dead(false)
	assert_false(a.lying)
	assert_eq(a.get_child_count(), children, "the blood pool is gone")
	a.set_prompt_visible(true)
	assert_true(a.prompt_visible())
