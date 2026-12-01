extends GutTest
## Plan 9.3: Ilsa's workshop in the capital, her spider quest, and the nest on the road.


func test_workshop_and_weaver() -> void:
	var z := ZoneLayout.load_id("capital")
	assert_true(z.pieces.any(func(p: Dictionary) -> bool: return str(p.id) == "house_city_workshop") \
		or z.houses.any(func(h: Dictionary) -> bool: return str(h.id) == "house_city_workshop"))
	var ilsa: Array = z.npcs.filter(func(n: Dictionary) -> bool: return str(n.id) == "tejedora_ilsa")
	assert_eq(ilsa.size(), 1)
	var c := Vector2i(int(ilsa[0].at[0]), int(ilsa[0].at[1]))
	assert_false(z.collision().is_solid(c), "she stands on a free cell inside")
	var shop: Array = z.houses.filter(func(h: Dictionary) -> bool: return str(h.id) == "house_city_workshop")
	assert_eq(shop.size(), 1)
	assert_true(c in shop[0].cells, "inside the workshop")


func test_quest_is_side_with_turn_in() -> void:
	var db := QuestDB.load_dir(QuestDB.DIR)
	var q := db.quest("hilo_de_arana")
	assert_true(QuestText.is_side(db, "hilo_de_arana"))
	assert_eq(str(q.turn_in), "tejedora_ilsa")
	var kills: Array = (q.steps[0].objectives as Array).map(func(o: Dictionary) -> String: return str(o.monster))
	assert_eq(kills, ["spider", "giant_spider"])


func test_nest_on_the_road() -> void:
	var z := ZoneLayout.load_id("camino")
	for id: String in ["tree_oak_webbed", "tree_pine_webbed", "funnel_nest", "spider_eggs", "cocoon", "web_ground"]:
		assert_true(z.pieces.any(func(p: Dictionary) -> bool: return str(p.id) == id), id)
	assert_true(z.hordes.any(func(h: Dictionary) -> bool: return str(h.monsters[0][0]) == "spider"))
