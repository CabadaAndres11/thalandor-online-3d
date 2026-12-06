extends GutTest
## The prologue (Plan 8.3a) played through the host with the requests a client would send.
## Plan HD-0: only the eve is in the 3D village; it ends in "to be continued" (the assault and
## "Llegan tarde" come back with HD-2).

const VERSION := "0.1.0"

var net: MemoryNetwork
var host_t: MemoryTransport
var host: HostSession
var c: MemoryTransport


func before_each() -> void:
	QuestDB._default = QuestDB.load_dir(QuestDB.DIR)
	var layout := ZoneLayout.load_id("aldea")
	net = MemoryNetwork.new(7)
	host_t = net.create_host()
	host = HostSession.new(Balance.load_from(), layout.collision(), VERSION)
	host.add_transport(host_t)
	c = _join("Aren")
	host.tick()


func after_each() -> void:
	QuestDB._default = null


func _join(name: String) -> MemoryTransport:
	var t := net.connect_client(host_t)
	t.send(Transport.HOST_PEER, Protocol.hello(VERSION, Protocol.VERSION, name, "villager", {}, [], {"level": 1}, {}, {}, {}), true)
	return t


func _p(id: int = 1) -> PlayerState:
	return host.state_of(id)


func _act(action: String, args: Array = [], t: MemoryTransport = null) -> void:
	(t if t != null else c).send(Transport.HOST_PEER, Protocol.quest_action(action, args), true)
	host.tick()


func _at(x: float, z: float, id: int = 1) -> void:
	_p(id).position = Vector3(x + 0.5, 0, z + 0.5)


func _ticks(seconds: float) -> void:
	for i in host.balance.tick_rate * seconds:
		host.tick()


func _step(id: String) -> int:
	return int(_p().quests.active[id].step) if _p().quests.is_active(id) else -1


func _key() -> String:
	return str(host._players[1].zone_key)


## Watches the scene the host started: it has to be playing (the player is safe).
func _watch(scene: String) -> void:
	for i in host.balance.tick_rate * 4:
		if _p().in_scene():
			break
		host.tick()
	assert_true(_p().in_scene(), scene + " plays")
	_act("scene_done", [scene])


func _point(name: String) -> Vector2i:
	return host.world_of(1).map.quest_points[name].at


func _reach(name: String) -> void:
	_p().position = host.world_of(1).map.cell_center(_point(name))
	_ticks(1.5)


func _clear_monsters(keep: String = "") -> void:
	var w := host.world_of(1)
	for id: int in w.monsters.keys():
		if (w.monsters[id] as MonsterState).type_id != keep:
			w.remove_entity(id)
	_p().last_hurt_tick = -100000 # the horde was biting: out of combat now, so the scene may start


func _kill(type_id: String) -> void:
	var w := host.world_of(1)
	var m := MonsterDB.load_default().make(type_id, w.next_monster_id(), _p().position + Vector3(1, 0, 0), w, 1)
	w.add_entity(m)
	m.hp = 0.0
	w.on_zero_hp(m)


func _talk(npc: String, dialogue: String) -> void:
	var at: Vector3 = QuestRules._npc_position(host.world_of(1), npc)
	_p().position = at + Vector3(1, 0, 0)
	_act("talk_done", [npc, dialogue])


func test_the_prologue() -> void:
	# 1. The eve.
	assert_true(_p().quests.is_active("prologo_1"), "a new character starts the prologue")
	host.tick()
	assert_eq(_key(), "aldea~vispera#p1", "alone in the festive village")
	assert_eq(host.world_of(1).map.resolution, 4, "the 3D village")
	_reach("mira_casa")
	assert_eq(_step("prologo_1"), 1)
	_talk("mira", "prologo_mira_despierta")
	_talk("brann", "prologo_brann_recados")
	for item: String in ["q_pala_horno", "q_puntas_flecha", "q_candil"]:
		assert_eq(_p().inventory.count_of(item), 1, item)
	_talk("panadero", "prologo_panadero_recado")
	_talk("cazador", "prologo_cazador_recado")
	_talk("anciana_cantora", "prologo_anciana_recado")
	assert_eq(_step("prologo_1"), 4, "the errands are done")
	var potions := _p().inventory.count_of("potion_health")
	_talk("brann", "prologo_brann_practica")
	assert_eq(_p().inventory.count_of("potion_health"), potions + 2)
	var w := host.world_of(1)
	var dummy: MonsterState = w.monsters.values().filter(func(m: MonsterState) -> bool: return m.type_id == "training_dummy")[0]
	for i in 10:
		QuestRules.on_hit(w, _p(), dummy, "basic")
	for i in 3:
		QuestRules.on_dodge(w, _p())
	assert_eq(_step("prologo_1"), 7, "the practice is done")
	_reach("colina")
	_watch("prologo_colina")
	_reach("plaza")
	_watch("prologo_fiesta")
	# Plan HD-0: the eve ends here, "to be continued".
	assert_true(_p().quests.is_done("prologo_1"))
	assert_false(_p().quests.is_active("prologo_2"), "the assault comes with HD-2")
	assert_has(host.world_of(1).events, ["quest_end", 1, "continuara"])


## A save with the eve finished lands in the eve's plaza, free to walk (Plan HD-0).
func test_finished_save_lands_on_the_plaza() -> void:
	var log := QuestLog.new()
	log.done.append("prologo_1")
	var t := net.connect_client(host_t)
	t.send(Transport.HOST_PEER, Protocol.hello(VERSION, Protocol.VERSION, "Ciro", "villager", {}, [], {"level": 1}, {}, {}, log.to_dict()), true)
	host.tick()
	host.tick()
	var id := 2
	assert_eq(str(host._players[id].zone_key), "aldea~vispera#p%d" % id)
	var plaza := host.world_of(id).map.cell_center(host.world_of(id).map.quest_points["plaza"].at)
	assert_lt(host.state_of(id).position.distance_to(plaza), 4.0)
	assert_false(host.state_of(id).quests.is_active("prologo_1"), "the eve is not played again")


## A friend who joins while the host is in a story moment lands in the shared village.
func test_a_guest_never_lands_in_the_hosts_moment() -> void:
	host.tick()
	assert_eq(_key(), "aldea~vispera#p1")
	var guest := _join("Bea")
	host.tick()
	host.tick()
	var guest_id := 2
	assert_true(host._players.has(guest_id))
	var gkey := str(host._players[guest_id].zone_key)
	assert_ne(gkey, "aldea~vispera#p1", "never in the host's own moment")
	assert_true(gkey == "aldea" or gkey.ends_with("#p%d" % guest_id), "shared village or the guest's own moment: " + gkey)
	assert_not_null(guest)


func test_the_prologue_data_is_valid() -> void:
	var errors := QuestDB.load_default().validate(NpcDB.load_default(), MonsterDB.load_default(), ItemDB.load_default(),
		ZoneLayout.DIR, DialogueRunner.DIR, CutsceneData.DIR)
	assert_eq(errors, [])
	for id: String in QuestDB.load_default().scene_ids():
		assert_eq(CutsceneData.validate(id), [], id)
	assert_eq(QuestDB.load_default().ids(), ["prologo_1"], "Plan HD-0: only the eve is active")


## Review point 1: leaving in the middle of the awakening and coming back puts the player in
## the assault again, and the scene plays again (its step waits for it), then the class.
func test_coming_back_in_the_awakening() -> void:
	pending("Plan HD-0: prologo_2 (the assault) is inactive until HD-2")
	return
	var log := QuestLog.new()
	log.done.append("prologo_1")
	log.active["prologo_2"] = {"step": 2, "counts": [0, 0]}
	var t := net.connect_client(host_t)
	t.send(Transport.HOST_PEER, Protocol.hello(VERSION, Protocol.VERSION, "Ciro", "villager", {}, [], {"level": 1}, {}, {}, log.to_dict()), true)
	host.tick()
	host.tick()
	var id := 2
	assert_eq(str(host._players[id].zone_key), "aldea~asalto#p%d" % id, "back in the assault")
	assert_true(host.state_of(id).in_scene(), "the awakening plays again")
	t.send(Transport.HOST_PEER, Protocol.quest_action("scene_done", ["prologo_despertar"]), true)
	host.tick()
	assert_true(QuestRules.allows_class_choice(host.world_of(id), host.state_of(id)), "and the class is chosen")
