extends GutTest
## Plan 9.2, "La aldea goblin", played through the host: the sergeant on the forest road, the
## village (goblins, trasgos, ogres), the stolen goods, the King (only there once someone is on
## his step), his two scenes, and the turn-in back to the sergeant.

const VERSION := "0.1.0"
const Q := "aldea_goblin"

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
	c.send(Transport.HOST_PEER, Protocol.hello(VERSION, Protocol.VERSION, "Aren", "warrior", {}, [], {"level": 16},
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


func _accept() -> void:
	_go("bosque")
	_p().position = QuestRules._npc_position(host.world_of(1), "sargento_holt") + Vector3(1, 0, 0)
	_act("accept", [Q])


func _kings() -> Array:
	return host.world_of(1).monsters.values().filter(func(m: CombatEntity) -> bool: return m.type_id == "goblin_king" and m.is_alive())


func test_full_run() -> void:
	assert_eq(str(NpcTalk.mark("sargento_holt", _p().quests, 16, "warrior", QuestDB.load_default())), "!side")
	_accept()
	assert_eq(_step(), 0)
	var level := _p().progress.level
	var gold := _p().inventory.gold
	_calm()
	_reach("aldea_puerta")
	assert_eq(_step(), 1, "at the gate")
	for t: Array in [["goblin", 15], ["trasgo_warrior", 2], ["trasgo_archer", 2], ["trasgo_shaman", 2], ["ogre", 3]]:
		for i in int(t[1]):
			_kill(str(t[0]))
	assert_eq(_step(), 2, "the village cleared")
	for i in host.balance.tick_rate * 2:
		host.tick()
	assert_eq(_kings().size(), 0, "no King before his step")
	for g: String in ["botin_1", "botin_2", "botin_3"]:
		_calm()
		_examine(g)
	_watch("rey_goblin") # the last pile is far from the throne: no fight holds the scene back
	assert_eq(_step(), 3)
	for i in host.balance.tick_rate * 2:
		host.tick()
	assert_eq(_kings().size(), 1, "the King on his throne")
	_calm()
	_kill("goblin_king")
	host.tick()
	_calm()
	_watch("rey_goblin_muerte")
	host.tick()
	assert_true(QuestRules.is_ready(host.world_of(1), _p(), Q), "ready to hand in")
	assert_false(_p().quests.is_done(Q), "not done until the sergeant hears it")
	_p().position = QuestRules._npc_position(host.world_of(1), "sargento_holt") + Vector3(1, 0, 0)
	_act("turn_in", [Q, ""])
	assert_true(_p().quests.is_done(Q))
	assert_gte(_p().progress.level, level + 1)
	assert_gte(_p().inventory.gold, gold + 500)
