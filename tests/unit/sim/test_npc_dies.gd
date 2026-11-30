extends GutTest
## Plan 9: an NPC with "dies_with" dies for whoever takes (or finished) that quest: no talk,
## no mark, not even a greeting. Each player sees it from their own quest log.

var quests: QuestDB
var npc := {"id": "noble_herido", "dies_with": "mansion_zombie"}


func before_each() -> void:
	quests = QuestDB.load_dir("res://tests/data/quests/")


func test_alive_until_quest_taken() -> void:
	var log := QuestLog.new()
	assert_false(NpcTalk.is_dead(npc, log))
	log.active["mansion_zombie"] = {"step": 0, "counts": [0]}
	assert_true(NpcTalk.is_dead(npc, log), "dies once the quest is taken")
	log.active.erase("mansion_zombie")
	log.done.append("mansion_zombie")
	assert_true(NpcTalk.is_dead(npc, log), "and stays dead")
	assert_false(NpcTalk.is_dead({"id": "brann"}, log), "an NPC without dies_with never dies")


func test_pick_and_mark_follow_death() -> void:
	var log := QuestLog.new()
	assert_eq(str(NpcTalk.pick("noble_herido", log, 10, "warrior", quests).kind), "offer")
	assert_eq(NpcTalk.mark("noble_herido", log, 10, "warrior", quests), "!side", "a side quest: its own colour")
	log.active["mansion_zombie"] = {"step": 0, "counts": [0]}
	assert_eq(str(NpcTalk.pick("noble_herido", log, 10, "warrior", quests).kind), "dead")
	assert_eq(NpcTalk.mark("noble_herido", log, 10, "warrior", quests), "")


func test_dead_npc_has_no_greet() -> void:
	var log := QuestLog.new()
	log.done.append("mansion_zombie")
	assert_eq(str(NpcTalk.pick("noble_herido", log, 10, "warrior", quests).dialogue), "")
