extends GutTest
## Side quests (not story) show their signs, glows and map stars in sky blue, apart from the
## story's gold.


func before_each() -> void:
	QuestDB._default = QuestDB.load_dir(QuestDB.DIR, false)


func after_each() -> void:
	QuestDB._default = null


func test_side_quest_is_not_story() -> void:
	var db := QuestDB.load_default()
	assert_true(QuestText.is_side(db, "mansion_zombie"))
	assert_false(QuestText.is_side(db, "prologo_1"))
	assert_false(QuestText.is_side(db, "no_such_quest"))


func test_mark_colour_by_kind() -> void:
	var a := NpcAvatar.new()
	add_child_autofree(a)
	a.setup("noble_herido", Vector3.ZERO, 0.0)
	a.set_mark("!side")
	assert_eq(a.mark_text(), "!")
	assert_eq(a.mark_color(), QuestText.SIDE_COLOR)
	a.set_mark("?")
	assert_eq(a.mark_text(), "?")
	assert_eq(a.mark_color(), QuestText.STORY_COLOR)


func test_point_owner_is_side() -> void:
	var log := QuestLog.new()
	log.active["mansion_zombie"] = {"step": 1, "counts": [0, 0, 0, 0]}
	assert_true(QuestText.point_is_side(log, QuestDB.load_default(), "tumba_1"))
	assert_false(QuestText.point_is_side(log, QuestDB.load_default(), "campamento"))


func test_map_star_for_side_quest() -> void:
	assert_true(MapMarks.COLORS.has("quest_side"))
	assert_eq(MapMarks.COLORS.quest_side, QuestText.SIDE_COLOR)


func test_tracker_name_in_side_colour() -> void:
	var t := QuestTracker.new()
	add_child_autofree(t)
	var log := QuestLog.new()
	log.active["mansion_zombie"] = {"step": 0, "counts": [0]}
	log.tracked = "mansion_zombie"
	t.refresh(log, QuestDB.load_default(), Inventory.new())
	assert_eq(t._name.get_theme_color("font_color"), QuestText.SIDE_COLOR)
