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
	QuestDB._default = QuestDB.load_dir(QuestDB.DIR, false)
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
	assert_eq(step.call(), 3, "reaching the outpost is not enough: the lieutenant must be heard")
	_near("edda_rook")
	_act("talk_done", ["edda_rook", "espora3_edda_puesto"])
	assert_eq(step.call(), 4, "Edda heard at the outpost")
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
	_at_point("bastion_patio") # out of his reach while he rises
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


func _points_open(zone: String) -> void:
	var map := host.world_of(1).map
	for n: String in map.quest_points:
		assert_false(map.is_solid(map.quest_points[n].at), zone + ": " + n + " stands on open ground")


func _take(q: String, giver: String, level: int) -> void:
	assert_eq(str(NpcTalk.mark(giver, _p().quests, level, "warrior", QuestDB.load_default())), "!arc", q + " offered")
	_near(giver)
	_act("accept", [q])
	assert_true(_p().quests.is_active(q), q + " taken")


func _hand_in(q: String, npc: String) -> void:
	assert_true(QuestRules.is_ready(host.world_of(1), _p(), q), q + " ready")
	_near(npc)
	_act("turn_in", [q, ""])
	assert_true(_p().quests.is_done(q), q + " done")


func _kills(list: Array) -> void:
	for t: Array in list:
		for i in int(t[1]):
			_kill(str(t[0]))


func test_missions_5_to_7() -> void:
	_p().quests.done.append_array(["espora_1", "espora_2", "espora_3", "espora_4"])
	_p().progress.level = 38
	var step := func(q: String) -> int: return int(_p().quests.active[q].step)
	# M5: the Heart of the Colony.
	_go("bastion")
	_take("espora_5", "orven", 38)
	_go("colonia")
	_points_open("colonia")
	_calm()
	_reach("colonia_linde")
	assert_eq(step.call("espora_5"), 1)
	_kills([["myconid_warrior", 8], ["myconid_shaman", 2], ["esporero", 4]])
	assert_eq(step.call("espora_5"), 2)
	for g: String in ["conducto_1", "conducto_2", "conducto_3", "corazon"]:
		_calm()
		_examine(g)
	_go("bastion")
	_hand_in("espora_5", "orven")
	# M6: the Marshal, who withdraws.
	_take("espora_6", "orven", 38)
	_go("colonia")
	_calm()
	_reach("puesto_mariscal")
	_kills([["myconid_warrior", 8], ["myconid_shaman", 3]])
	assert_eq(_alive("mariscal_esporon").size(), 0, "no Marshal before his scene")
	_watch("mariscal")
	assert_eq(step.call("espora_6"), 2)
	for i in host.balance.tick_rate * 2:
		host.tick()
	assert_eq(_alive("mariscal_esporon").size(), 1, "the Marshal at his post")
	_calm()
	_kill("mariscal_esporon")
	host.tick()
	_calm()
	_watch("mariscal_retirada")
	host.tick()
	_go("bastion")
	_hand_in("espora_6", "orven")
	# M7: the Children of the Mycelium.
	_take("espora_7", "orven", 38)
	_go("hijos")
	_points_open("hijos")
	_calm()
	_reach("hijos_entrada")
	assert_eq(step.call("espora_7"), 1)
	_near("ysolde")
	_act("talk_done", ["ysolde", "espora7_ysolde_hablar"])
	assert_eq(step.call("espora_7"), 2, "spoke with Ysolde")
	for g: String in ["huertos", "estanque", "casas"]:
		_calm()
		_examine(g)
	assert_eq(step.call("espora_7"), 3)
	_kills([["myconid_warrior", 6], ["setilla", 6], ["mycelial_colossus", 1]])
	assert_eq(step.call("espora_7"), 4, "the settlement defended")
	_near("ysolde")
	_act("talk_done", ["ysolde", "espora7_ysolde_llave"])
	_go("bastion")
	_hand_in("espora_7", "orven")


func test_missions_8_to_10() -> void:
	_p().quests.done.append_array(["espora_1", "espora_2", "espora_3", "espora_4", "espora_5", "espora_6", "espora_7"])
	_p().quests.flags.append("semilla_llave")
	_p().progress.level = 52
	var step := func(q: String) -> int: return int(_p().quests.active[q].step)
	# M8: the city of a thousand mushrooms and the Guardian at the palace gate.
	_go("hijos")
	_take("espora_8", "ysolde", 52)
	_go("mycathra")
	_points_open("mycathra")
	_calm()
	_reach("mycathra_grieta")
	assert_eq(step.call("espora_8"), 1)
	for g: String in ["mercado", "criadero", "archivo"]:
		_calm()
		_examine(g)
	assert_eq(step.call("espora_8"), 2)
	_calm()
	_reach("puerta")
	_kills([["myconid_warrior", 8], ["myconid_shaman", 2]])
	assert_eq(_alive("guardian_raices").size(), 0, "no Guardian before his scene")
	_watch("guardian")
	_at_point("mycathra_grieta") # out of its reach while it rises
	for i in host.balance.tick_rate * 2:
		host.tick()
	assert_eq(_alive("guardian_raices").size(), 1, "the Guardian at the gate")
	_calm()
	_kill("guardian_raices")
	host.tick()
	_calm()
	assert_true(_p().quests.has_flag("puerta_palacio"), "the palace gate opens")
	_watch("guardian_caida")
	host.tick()
	_hand_in("espora_8", "kaela_vorn")
	# M9: the last march and the Marshal's death.
	_take("espora_9", "kaela_vorn", 52)
	_go("palacio_reina")
	_points_open("palacio_reina")
	_calm()
	_reach("palacio_entrada")
	_kills([["myconid_warrior", 10], ["myconid_shaman", 4], ["esporero", 3]])
	assert_eq(step.call("espora_9"), 2)
	_calm()
	_reach("salon_corte")
	_watch("mariscal_final")
	_at_point("palacio_entrada") # out of its reach while it rises
	for i in host.balance.tick_rate * 2:
		host.tick()
	assert_eq(_alive("mariscal_definitivo").size(), 1, "the Marshal in the court")
	_calm()
	_kill("mariscal_definitivo")
	host.tick()
	_calm()
	_watch("mariscal_muerte")
	host.tick()
	_go("mycathra")
	_hand_in("espora_9", "kaela_vorn")
	# M10: the Queen and the core.
	_take("espora_10", "kaela_vorn", 52)
	_go("palacio_reina")
	_calm()
	_reach("sala_trono")
	_watch("micelia")
	_at_point("palacio_entrada") # out of its reach while it rises
	for i in host.balance.tick_rate * 2:
		host.tick()
	assert_eq(_alive("reina_micelia").size(), 1, "the Queen on her throne")
	_calm()
	_kill("reina_micelia")
	host.tick()
	_calm()
	_watch("micelia_caida")
	host.tick()
	_calm()
	_examine("nucleo")
	_watch("nucleo")
	host.tick()
	assert_true(_p().quests.has_flag("espora_fin"), "the core is out")
	_go("mycathra")
	_hand_in("espora_10", "kaela_vorn")
	_go("palacio_reina")
	assert_eq(_alive("reina_micelia").size() + _alive("mariscal_definitivo").size(), 0, "the bosses stay gone")
