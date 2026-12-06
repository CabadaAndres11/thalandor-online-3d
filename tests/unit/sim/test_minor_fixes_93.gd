extends GutTest
## Plan 9.3, playtest round: quest items leave on hand-in, drop and destroy, foes heal when
## they give up, spirit refills every resource but rage, the upgrade mark in the bag.


func _fixture() -> CombatFixture:
	var f := CombatFixture.new()
	f.world.items = ItemDB.load_default()
	return f


func test_given_quest_items_leave_with_the_quest() -> void:
	var f := _fixture()
	var q := QuestDB.load_dir(QuestDB.DIR, false).quest("prologo_3")
	assert_true("q_mascara_culto" in QuestRules.quest_item_bases(f.world, q))
	var p := f.player(1, Vector3(5, 0, 5))
	p.inventory.add(ItemRoll.new_item("q_mascara_culto", 1), f.world.items)
	QuestRules._remove_quest_items(f.world, p, q)
	assert_eq(p.inventory.count_of("q_mascara_culto"), 0)


func test_drop_puts_it_on_the_ground_and_destroy_removes_it() -> void:
	var f := _fixture()
	var p := f.player(1, Vector3(5, 0, 5))
	p.inventory.bag[0] = ItemRoll.new_item("sword_t1", 3)
	p.inventory.bag[1] = ItemRoll.new_item("sword_t1", 3)
	assert_true(ItemRequests.drop(f.world, p, 0))
	assert_null(p.inventory.bag[0])
	assert_eq(f.world.loot.size(), 1, "it lies on the ground, the owner's loot")
	assert_true(ItemRequests.destroy(f.world, p, 1))
	assert_null(p.inventory.bag[1])
	assert_eq(f.world.loot.size(), 1, "destroyed, not dropped")
	p.inventory.bag[2] = ItemRoll.new_item("q_mascara_culto", 1)
	assert_false(ItemRequests.drop(f.world, p, 2), "quest items stay")
	assert_false(ItemRequests.destroy(f.world, p, 2))


func test_a_foe_that_gives_up_heals_at_once() -> void:
	var f := _fixture()
	var m := MonsterDB.load_default().make("slime", f.world.next_monster_id(), Vector3(10, 0, 10), f.world, 5)
	f.world.add_entity(m)
	m.hp = 3.0
	MonsterAI._start_return(m)
	assert_eq(m.hp, m.stats.max_hp)


func test_spirit_refills_energy_too() -> void:
	var f := _fixture()
	var p := f.player(1, Vector3(5, 0, 5))
	ClassRules.setup_player(p, "assassin", CharacterCatalog.load_default(), f.world)
	var before := p.stats.resource_regen_add
	p.progress.attributes["spirit"] = int(p.progress.attributes.get("spirit", 0)) + 40
	Progression.rebuild(p, f.world)
	assert_eq(p.resource_kind, "energy")
	assert_gt(p.stats.resource_regen_add, before)


func test_upgrade_mark() -> void:
	var s := ItemSlot.new()
	add_child_autofree(s)
	s.class_id = "warrior"
	s.level = 10
	s.worn = null
	s.set_item(ItemRoll.new_item("sword_t1", 3))
	assert_false(s.upgrade(), "the character window's slots never mark")
	s.mark_upgrades = true
	assert_true(s.upgrade(), "nothing worn there: an upgrade")
	s.worn = ItemRoll.new_item("sword_t3", 10)
	s.set_item(ItemRoll.new_item("sword_t1", 3))
	assert_false(s.upgrade(), "weaker than what is worn")
	s.worn_alt = ItemRoll.new_item("sword_t1", 1)
	assert_true(s.upgrade(), "better than the weapon in the off hand")


func test_item_card() -> void:
	var w := InventoryWindow.new()
	add_child_autofree(w)
	var inv := Inventory.new()
	inv.bag[0] = ItemRoll.new_item("halberd_t1", 5)
	w.show_for(inv, "warrior", 10)
	assert_false(w.detail.visible)
	w.select(0)
	assert_true(w.detail.visible, "picking an item opens its card")
	var text := " ".join(ItemDetailPanel.rows(inv.bag[0], "warrior", 10, null, ItemDB.load_default()).map(func(r: Array) -> String: return str(r[0])))
	assert_string_contains(text, "«")
	assert_string_contains(text, tr("CARD_FLAVOUR_HALBERD"))
	w.select(0)
	assert_false(w.detail.visible, "picking it again closes it")


func test_open_world_spawns_pin_their_level() -> void:
	var f := _fixture()
	var herald := MonsterDB.load_default().get_type("undead_herald")
	assert_eq(f.world.monster_level({"level": 14}, herald), 14)
	assert_eq(f.world.monster_level({}, herald), f.world.arena_level, "no level: the arena's")
	var z := ZoneLayout.load_id("mansion")
	assert_ne(z.ground_mist, "", "the mansion has mist on its floor")
