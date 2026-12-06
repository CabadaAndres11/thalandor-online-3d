extends GutTest
## Plan 9, "La mansión zombie", played through the host with a client's requests: the dying
## noble in the forest, the graveyard (zombies and three graves), the heralds at the door (held
## while the quest is on them), the Queen's scene and the Queen; done at once, no turn-in.

const VERSION := "0.1.0"
const Q := "mansion_zombie"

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
	c.send(Transport.HOST_PEER, Protocol.hello(VERSION, Protocol.VERSION, "Aren", "warrior", {}, [], {"level": 10},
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
	_p().position = QuestRules._npc_position(host.world_of(1), "noble_herido") + Vector3(1, 0, 0)
	_act("accept", [Q])


func test_full_run() -> void:
	var noble := NpcDB.load_default().npc("noble_herido")
	assert_false(NpcTalk.is_dead(noble, _p().quests), "alive before the quest")
	_accept()
	assert_eq(_step(), 0)
	assert_true(NpcTalk.is_dead(noble, _p().quests), "the noble dies once he has told you")
	var level := _p().progress.level
	var gold := _p().inventory.gold
	_go("cementerio")
	_calm()
	_reach("entrada")
	assert_eq(_step(), 1, "in the graveyard")
	for i in 20:
		_kill("zombie")
	for g: String in ["tumba_1", "tumba_2", "tumba_3"]:
		_calm()
		_examine(g)
	assert_eq(_step(), 2, "the zombies and the graves")
	_calm()
	for i in 2:
		_kill("undead_herald")
	assert_eq(_step(), 3, "the heralds fell")
	_go("mansion")
	_calm()
	_reach("recibidor")
	_watch("mansion_reina")
	assert_eq(_step(), 4)
	_calm()
	var gold_before_queen := _p().inventory.gold
	var level_before_queen := _p().progress.level
	_kill("undead_queen")
	host.tick()
	assert_false(_p().quests.is_done(Q), "her fall plays first (Plan 9.1)")
	_calm()
	_watch("mansion_reina_muerte")
	host.tick()
	assert_true(_p().quests.is_done(Q), "done at once, nobody to hand it to")
	assert_gte(_p().progress.level, level_before_queen + 1, "a whole level from the quest")
	assert_gt(_p().progress.level, level)
	assert_gte(_p().inventory.gold, gold_before_queen + 300)
	assert_gt(_p().inventory.gold, gold)
	assert_true(NpcTalk.is_dead(noble, _p().quests), "and he stays dead")


func test_second_player_sees_noble_alive() -> void:
	_accept()
	assert_eq(str(NpcTalk.pick("noble_herido", QuestLog.new(), 10, "warrior", QuestDB.load_default()).kind), "offer")
	assert_eq(str(NpcTalk.pick("noble_herido", _p().quests, 10, "warrior", QuestDB.load_default()).kind), "dead")


func test_heralds_held_for_group() -> void:
	_accept()
	_go("cementerio")
	_p().quests.active[Q].step = 3 # beat them, on the way into the mansion
	for i in host.balance.tick_rate:
		host.tick()
	var w := host.world_of(1)
	var heralds := func() -> Array: return w.monsters.values().filter(func(m: CombatEntity) -> bool: return m.type_id == "undead_herald" and m.is_alive())
	assert_eq(heralds.call().size(), 2, "two heralds at the door")
	for m: CombatEntity in heralds.call():
		Damage.apply(m, {"amount": 9999999.0, "crit": false, "dodged": false, "absorbed": 0.0}, w)
	_p().position = Vector3(60.5, 0, 80.5) # far from the door
	for i in host.balance.tick_rate * 200:
		host.tick()
	assert_eq(heralds.call().size(), 0, "held while someone who beat them is on the way in")
	_p().quests.active.erase(Q)
	_p().quests.done.append(Q)
	for i in host.balance.tick_rate * 2:
		host.tick()
	assert_eq(heralds.call().size(), 2, "back once nobody is on it")


func test_full_bag_does_not_block() -> void:
	var bag := _p().inventory
	for i in bag.bag.size():
		bag.bag[i] = ItemRoll.new_item("w_sword_t1", 10)
	assert_eq(bag.free_slots(), 0)
	_accept()
	_p().quests.active[Q].step = 4
	_p().quests.active[Q].counts = [1, 0]
	_go("mansion")
	_calm()
	_kill("undead_queen")
	host.tick()
	_calm()
	_watch("mansion_reina_muerte")
	host.tick()
	assert_true(_p().quests.is_done(Q), "no items, so a full bag does not hold it")
