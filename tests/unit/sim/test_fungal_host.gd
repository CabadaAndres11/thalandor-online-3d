extends GutTest
## Plan 9.4: the fungal host. Rooted foes never walk; the maw bites close, grabs from afar and
## grows sproutlings at its own level.


func _maw(f: CombatFixture, at: Vector3, level: int = 12) -> MonsterState:
	var m := MonsterDB.load_default().make("fauce_fungica", f.world.next_monster_id(), at, f.world, level)
	f.world.add_entity(m)
	return m


func _run(f: CombatFixture, m: MonsterState, seconds: float) -> void:
	for i in f.world.ticks(seconds):
		MonsterAI.tick(f.world, m)
		f.run(1.0 / float(f.world.balance.tick_rate))


func test_a_rooted_foe_stays_put() -> void:
	var f := CombatFixture.new()
	f.world.abilities = AbilityDB.load_default()
	var m := _maw(f, Vector3(10, 0, 10))
	var p := f.player(1, Vector3(16, 0, 10), 5000.0)
	m.add_threat(p.id, 5.0)
	_run(f, m, 3.0)
	assert_almost_eq(m.position.x, 10.0, 0.01, "it never walks")
	assert_lt(p.hp, 5000.0, "it reaches out with its roots")


func test_the_maw_grows_sproutlings_at_its_level() -> void:
	var f := CombatFixture.new()
	var m := _maw(f, Vector3(10, 0, 10), 14)
	var p := f.player(1, Vector3(12, 0, 10), 5000.0)
	m.add_threat(p.id, 5.0)
	_run(f, m, 1.0)
	var sprouts := f.world.monsters.values().filter(func(e: CombatEntity) -> bool: return e is MonsterState and (e as MonsterState).type_id == "setilla")
	assert_gt(sprouts.size(), 0)
	assert_eq((sprouts[0] as MonsterState).level, 14)
