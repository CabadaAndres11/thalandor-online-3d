extends GutTest
## El Reino Bajo la Espora, missions 1-2 played through the host: Teodor in the forest, the
## silent village in the valley, the Hollow Bellringer (only there on his step), Lise, the tunnels
## and Ser Kaela Vorn.

const VERSION := "0.1.0"
const Q := "espora_1"

var net: MemoryNetwork
var host_t: MemoryTransport
var host: HostSession
var c: MemoryTransport


func before_each() -> void:
	QuestDB._default = QuestDB.load_dir(QuestDB.DIR)
	net = MemoryNetwork.new(7)
	host_t = net.create_host()
	host = HostSession.new(Balance.load_from(), ZoneLayout.load_id("bosque").collision(), VERSION)
	host.add_transport(host_t)
	var log := QuestLog.new()
	log.done.append_array(["prologo_1", "prologo_2", "prologo_3", "prologo_4"])
	log.flags.append_array(["apodo", "prologo_3_hecho", "prologo_hecho"])
	log.marks.append("tutorial_done")
	c = net.connect_client(host_t)
	c.send(Transport.HOST_PEER, Protocol.hello(VERSION, Protocol.VERSION, "Aren", "warrior", {}, [], {"level": 9},
		Inventory.new().to_wire(), {}, log.to_dict()), true)
	host.tick()


func after_each() -> void:
	QuestDB._default = null


func _p() -> PlayerState:
	return host.state_of(1)


func _act(action: String, args: Array = []) -> void:
	c.send(Transport.HOST_PEER, Protocol.quest_action(action, args), true)
	host.tick()


func _step() -> int:
	return int(_p().quests.active[Q].step) if _p().quests.is_active(Q) else -1


func _go(zone: String) -> void:
	host.send_to_zone(1, host.zones.open(zone), host.zones.layout(host.zones.open(zone)).entry("default"))
	host.tick()


func _calm() -> void:
	var w := host.world_of(1)
	for id: int in w.monsters.keys():
		w.remove_entity(id)
	_p().last_hurt_tick = -100000


func _at_point(name: String) -> void:
	var at: Vector2i = host.world_of(1).map.quest_points[name].at
	_p().position = Vector3(at.x + 0.5, 0, at.y + 0.5)


func _reach(name: String) -> void:
	_at_point(name)
	for i in host.balance.tick_rate * 2:
		host.tick()


func _examine(name: String) -> void:
	_at_point(name)
	_act("interact", [name])


func _kill(type_id: String) -> void:
	var w := host.world_of(1)
	var m := MonsterDB.load_default().make(type_id, w.next_monster_id(), _p().position + Vector3(1, 0, 0), w, 12)
	w.add_entity(m)
	m.hp = 0.0
	w.on_zero_hp(m)
	host._follow_story_moments() # as if it fell inside a tick (the events are cleared at the next)


func _watch(scene: String) -> void:
	for i in host.balance.tick_rate * 4:
		if _p().in_scene():
			break
		host.tick()
	assert_true(_p().in_scene(), scene + " plays")
	_act("scene_done", [scene])



func _near(npc: String) -> void:
	_p().position = QuestRules._npc_position(host.world_of(1), npc) + Vector3(1, 0, 0)


func _bellringers() -> Array:
	return host.world_of(1).monsters.values().filter(func(m: CombatEntity) -> bool: return m.type_id == "campanero_hueco" and m.is_alive())


func test_both_missions() -> void:
	assert_eq(str(NpcTalk.mark("teodor", _p().quests, 9, "warrior", QuestDB.load_default())), "!arc")
	_go("bosque")
	_near("teodor")
	_act("accept", [Q])
	assert_eq(_step(), 0)
	_go("valle")
	_calm()
	_reach("valle_aldea")
	assert_eq(_step(), 1, "in the village")
	for g: String in ["casa_vacia", "rastros", "pozo"]:
		_calm()
		_examine(g)
	assert_eq(_step(), 2, "the signs read")
	for t: Array in [["setilla", 10], ["esporero", 3]]:
		for i in int(t[1]):
			_kill(str(t[0]))
	assert_eq(_step(), 3, "the patrols down")
	for i in host.balance.tick_rate * 2:
		host.tick()
	assert_eq(_bellringers().size(), 0, "no Bellringer before his step")
	_calm()
	_reach("campanario")
	_watch("campanero")
	assert_eq(_step(), 4)
	for i in host.balance.tick_rate * 2:
		host.tick()
	assert_eq(_bellringers().size(), 1, "the Bellringer at his tower")
	_calm()
	_kill("campanero_hueco")
	host.tick()
	_calm()
	_watch("campanero_muerte")
	host.tick()
	assert_true(QuestRules.is_ready(host.world_of(1), _p(), Q), "ready to hand in")
	_near("lise")
	_act("turn_in", [Q, ""])
	assert_true(_p().quests.is_done(Q))
	assert_eq(str(NpcTalk.mark("lise", _p().quests, 10, "warrior", QuestDB.load_default())), "!arc")
	_near("lise")
	_act("accept", ["espora_2"])
	assert_true(_p().quests.is_active("espora_2"))
	_go("tuneles")
	_calm()
	_reach("tuneles_entrada")
	assert_eq(int(_p().quests.active["espora_2"].step), 1)
	for g: String in ["cautivo_1", "cautivo_2", "cautivo_3"]:
		_calm()
		_examine(g)
	for t: Array in [["myconid_warrior", 6], ["myconid_shaman", 3]]:
		for i in int(t[1]):
			_kill(str(t[0]))
	assert_eq(int(_p().quests.active["espora_2"].step), 2, "captives freed")
	_calm()
	_reach("campamento")
	assert_true(QuestRules.is_ready(host.world_of(1), _p(), "espora_2"))
	_near("kaela_vorn")
	_act("turn_in", ["espora_2", ""])
	assert_true(_p().quests.is_done("espora_2"))


func _zarzas() -> Array:
	return host.world_of(1).monsters.values().filter(func(m: CombatEntity) -> bool: return m.type_id == "madre_zarza" and m.is_alive())


func test_mission_3() -> void:
	const Q3 := "espora_3"
	_p().quests.done.append_array(["espora_1", "espora_2"])
	_p().progress.level = 14
	_go("tuneles")
	assert_eq(str(NpcTalk.mark("kaela_vorn", _p().quests, 14, "warrior", QuestDB.load_default())), "!arc")
	_near("kaela_vorn")
	_act("accept", [Q3])
	assert_true(_p().quests.is_active(Q3))
	var step := func() -> int: return int(_p().quests.active[Q3].step)
	_go("susurros")
	_calm()
	_reach("susurros_linde")
	assert_eq(step.call(), 1, "in the wood")
	for t: Array in [["setilla", 8], ["esporero", 4], ["myconid_warrior", 4]]:
		for i in int(t[1]):
			_kill(str(t[0]))
	assert_eq(step.call(), 2, "the host down")
	for g: String in ["ruinas_estatua", "ruinas_foco", "ruinas_campamento"]:
		_calm()
		_examine(g)
	assert_eq(step.call(), 3, "the ruins read")
	_calm()
	_reach("puesto")
	assert_eq(step.call(), 4, "at the outpost")
	for i in host.balance.tick_rate * 2:
		host.tick()
	assert_eq(_zarzas().size(), 0, "no Mother Briar before her step")
	_calm()
	_reach("colonia")
	_watch("madre_zarza")
	assert_eq(step.call(), 5)
	for i in host.balance.tick_rate * 2:
		host.tick()
	assert_eq(_zarzas().size(), 1, "the Mother Briar in her clearing")
	_calm()
	_kill("madre_zarza")
	host.tick()
	_calm()
	_watch("madre_zarza_muerte")
	host.tick()
	assert_true(QuestRules.is_ready(host.world_of(1), _p(), Q3), "ready to hand in")
	_near("edda_rook")
	_act("turn_in", [Q3, ""])
	assert_true(_p().quests.is_done(Q3))


func _alive(type_id: String) -> Array:
	return host.world_of(1).monsters.values().filter(func(m: CombatEntity) -> bool: return m.type_id == type_id and m.is_alive())


func test_mission_4_and_the_bastion_kept() -> void:
	const Q4 := "espora_4"
	_p().quests.done.append_array(["espora_1", "espora_2", "espora_3"])
	_p().progress.level = 20
	_go("susurros")
	assert_eq(str(NpcTalk.mark("edda_rook", _p().quests, 20, "warrior", QuestDB.load_default())), "!arc")
	_near("edda_rook")
	_act("accept", [Q4])
	assert_true(_p().quests.is_active(Q4))
	var step := func() -> int: return int(_p().quests.active[Q4].step)
	_go("bastion")
	var map := host.world_of(1).map
	for n: String in map.quest_points:
		var at: Vector2i = map.quest_points[n].at
		assert_false(map.is_solid(at), n + " stands on open ground")
	_calm()
	_reach("bastion_patio")
	assert_eq(step.call(), 1, "in the courtyard")
	for g: String in ["celda_1", "celda_2", "celda_3"]:
		_calm()
		_examine(g)
	for t: Array in [["myconid_warrior", 6], ["myconid_shaman", 3]]:
		for i in int(t[1]):
			_kill(str(t[0]))
	assert_eq(step.call(), 2, "the prisoners free")
	for g: String in ["suministros_1", "suministros_2", "suministros_3"]:
		_calm()
		_examine(g)
	assert_eq(step.call(), 3, "the supplies back")
	for g: String in ["brasero_1", "brasero_2", "brasero_3", "brasero_4"]:
		_calm()
		_examine(g)
	assert_eq(step.call(), 4, "the braziers lit")
	for i in host.balance.tick_rate * 2:
		host.tick()
	assert_eq(_alive("capitan_agarico").size(), 0, "no Captain before his step")
	_calm()
	_reach("torre")
	_watch("capitan_agarico")
	assert_eq(step.call(), 5)
	for i in host.balance.tick_rate * 2:
		host.tick()
	assert_eq(_alive("capitan_agarico").size(), 1, "the Captain before his keep")
	_calm()
	_kill("capitan_agarico")
	host.tick()
	_calm()
	_watch("capitan_agarico_muerte")
	host.tick()
	_near("brom_hale")
	_act("turn_in", [Q4, ""])
	assert_true(_p().quests.is_done(Q4))
	var horde: Dictionary = ZoneLayout.load_id("bastion").hordes[0]
	assert_false(Spawner._story_open(host.world_of(1), horde), "the Bastion, taken back, keeps no host")
	_p().quests.done.erase(Q4)
	assert_true(Spawner._story_open(host.world_of(1), horde), "while it is not taken back")
