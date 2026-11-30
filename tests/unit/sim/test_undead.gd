extends GutTest
## Plan 9: the undead of the zombie mansion: the zombie, the undead herald (charges) and the
## Queen of the Undead (bolts and volleys; calls zombies from phase 2, at most 6 alive;
## blight pools only from phase 3).


func _fixture() -> CombatFixture:
	var f := CombatFixture.new([], Vector2i(48, 48))
	f.world.abilities = AbilityDB.load_default()
	return f


func _make(f: CombatFixture, type: String, pos := Vector3(20, 0, 20)) -> MonsterState:
	var m := MonsterDB.load_default().make(type, f.world.next_monster_id(), pos, f.world)
	f.world.add_entity(m)
	return m


func _steps(f: CombatFixture, seconds: float) -> void:
	for i in f.world.ticks(seconds):
		f.world.events.clear()
		f.world.step({})
		f.log.append_array(f.world.events)


func _cast(f: CombatFixture, ability: String) -> int:
	return f.log.filter(func(ev: Array) -> bool: return str(ev[0]) == "cast" and str(ev[2]) == ability).size()


func _zombies(f: CombatFixture) -> Array:
	return f.world.monsters.values().filter(func(m: CombatEntity) -> bool: return m.type_id == "zombie" and m.is_alive())


func test_undead_load() -> void:
	var db := MonsterDB.load_default()
	for id: String in ["zombie", "undead_herald", "undead_queen"]:
		var d := db.get_type(id)
		assert_false(d.is_empty(), id)
		var abs: Array = (d.abilities as Array).duplicate()
		for s: Dictionary in d.get("specials", []):
			abs.append(s.ability)
		if d.has("charge"):
			abs.append(d.charge.ability)
		for ab: String in abs:
			assert_true(AbilityDB.load_default().has(ab), ab)
	assert_true(bool(db.get_type("undead_queen").get("boss", false)))
	assert_false(bool(db.get_type("undead_herald").get("boss", false)))


func test_queen_summons_from_phase_2() -> void:
	var f := _fixture()
	var q := _make(f, "undead_queen")
	f.player(1, Vector3(20, 0, 26), 500000.0)
	_steps(f, 3.0)
	assert_eq(_zombies(f).size(), 0, "no zombies in phase 1")
	q.hp = q.stats.max_hp * 0.6
	_steps(f, 0.3)
	assert_eq(_zombies(f).size(), 3, "3 zombies when phase 2 starts")
	_steps(f, 60.0)
	assert_lte(_zombies(f).size(), 6, "never more than 6 alive")


func test_queen_blight_only_phase_3() -> void:
	var f := _fixture()
	var q := _make(f, "undead_queen")
	f.player(1, Vector3(20, 0, 26), 500000.0)
	q.hp = q.stats.max_hp * 0.6
	_steps(f, 20.0)
	assert_eq(_cast(f, "undead_queen_blight"), 0, "no blight in phase 2")
	q.hp = q.stats.max_hp * 0.3
	_steps(f, 20.0)
	assert_gt(_cast(f, "undead_queen_blight"), 0, "blight in phase 3")


func test_herald_charges() -> void:
	var f := _fixture()
	_make(f, "undead_herald")
	f.player(1, Vector3(20, 0, 26), 500000.0)
	_steps(f, 6.0)
	assert_gt(_cast(f, "undead_herald_charge"), 0)
