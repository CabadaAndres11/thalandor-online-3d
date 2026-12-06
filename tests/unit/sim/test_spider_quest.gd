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
	var db := QuestDB.load_dir(QuestDB.DIR, false)
	var q := db.quest("hilo_de_arana")
	assert_true(QuestText.is_side(db, "hilo_de_arana"))
	assert_eq(str(q.turn_in), "tejedora_ilsa")
	var kills: Array = (q.steps[0].objectives as Array).map(func(o: Dictionary) -> String: return str(o.monster))
	assert_eq(kills, ["spider", "giant_spider"])


func test_nest_on_the_road() -> void:
	var z := ZoneLayout.load_id("camino")
	for id: String in ["tree_oak_webbed", "tree_pine_webbed", "funnel_nest", "spider_eggs", "cocoon", "web_ground"]:
		if id.ends_with("_webbed"):
			assert_true((z.pieces + z.margin_pieces).any(func(p: Dictionary) -> bool: return str(p.id) == id), id + " (the trees inside the webs)")
			continue
		assert_true(z.pieces.any(func(p: Dictionary) -> bool: return str(p.id) == id), id)
	assert_true(z.hordes.any(func(h: Dictionary) -> bool: return str(h.monsters[0][0]) == "spider"))


func test_nest_keeps_the_grass_and_has_no_straight_edge() -> void:
	var z := ZoneLayout.load_id("camino")
	assert_false(z.terrain.get("areas", []).any(func(a: Dictionary) -> bool: return str(a.kind) == "dirt" and int(a.area[0]) == 127), "no brown patch")
	assert_eq(z.pieces.filter(func(p: Dictionary) -> bool: return str(p.id) == "funnel_nest").size(), 3, "several nests")
	assert_true(z.in_webs(Vector2i(131, 43), z._raw.webs))
	assert_false(z.in_webs(Vector2i(118, 30), z._raw.webs), "the road stays clear")
	for p: Dictionary in z.pieces:
		if str(p.id) in ["tree_oak", "tree_pine"]:
			assert_false(z.in_webs(p.at, z._raw.webs), "every tree in the webs is shrouded")


func test_capital_fountain_sprays() -> void:
	var v := ZoneView.new()
	add_child_autofree(v)
	v.layout = ZoneLayout.load_id("capital")
	v._add_fountain_jets()
	assert_not_null(v.get_node_or_null("FountainJet"))
	assert_not_null(v.get_node_or_null("FountainSpill"))
