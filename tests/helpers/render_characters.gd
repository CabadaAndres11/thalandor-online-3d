extends SceneTree
## Art checkpoint tool (needs a window, not --headless): lines up characters on the
## arena's ground and light and saves user://render/<name>.png.
##   Godot --path . -s tests/helpers/render_characters.gd -- --set=classes
## Equipment: --set=gear --tier=1 [--rot=0|90|180] (the five classes in a full tier kit) and
## --set=weapons --tier=1 --page=0|1|2 (every weapon type in a hand); page 3: the boss uniques.
## Each set is a list of looks (see HumanRig.build) made from
## [class_id, appearance] pairs resolved through CharacterCatalog.

const PIECES := "res://assets/characters/pieces/"
const SPACING := 1.3

var _frames := 0
var _name := "classes"
var _tier := 1
var _rot := 0.0
var _page := 0
## --race=ogre: the gear set worn by that race (Plan 7).
var _race := ""


func _initialize() -> void:
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--set="):
			_name = arg.trim_prefix("--set=")
		elif arg.begins_with("--tier="):
			_tier = int(arg.trim_prefix("--tier="))
		elif arg.begins_with("--rot="):
			_rot = float(arg.trim_prefix("--rot="))
		elif arg.begins_with("--race="):
			_race = arg.trim_prefix("--race=")
		elif arg.begins_with("--page="):
			_page = int(arg.trim_prefix("--page="))
	root.size = Vector2i(1600, 700)
	var arena := ZoneView.new()
	root.add_child(arena)
	arena.build(ZoneLayout.load_id("arena"))
	if _name == "boss":
		_boss_scene()
		return
	if _name.trim_suffix("_close") in ["acolyte", "vaelthar", "nhazar", "inquisitor", "zombie", "undead_herald", "undead_queen", "goblin", "trasgo_warrior", "trasgo_archer", "trasgo_shaman", "ogre", "goblin_king", "goblin_king_back", "slime", "crocodile", "spider", "giant_spider", "setilla", "esporero", "myconid_warrior", "myconid_shaman", "fauce_fungica", "mycelial_colossus", "campanero_hueco", "madre_zarza", "capitan_agarico", "mariscal_esporon", "mariscal_definitivo", "guardian_raices", "reina_micelia"]:
		var t := _name.trim_suffix("_close")
		_turnaround({"acolyte": "cult_acolyte", "inquisitor": "cult_inquisitor"}.get(t, t), _name.ends_with("_close"))
		return
	if _name in ["heads", "heads_back"]:
		_heads(_name == "heads_back")
		return
	if _name in ["bodies", "faces"]:
		_bodies(_name == "faces")
		return
	if _name == "cloth":
		_cloth()
		return
	if _name == "beasts":
		_beasts()
		return
	if _name == "monsters_b":
		_monsters_b()
		return
	if _name == "monsters_a":
		_combat_scene()
		return
	var close := _name.ends_with("_close") # the same set, the camera on the heads
	var looks := _looks(_name.trim_suffix("_close"))
	var origin := Vector3(20.5 - (looks.size() - 1) * SPACING / 2.0, 0, 18.5)
	for i in looks.size():
		var rig := HumanRig.build(looks[i])
		rig.position = origin + Vector3(i * SPACING, 0, 0)
		rig.rotation_degrees.y = float(looks[i].get("rot", 0.0))
		root.add_child(rig)
		if looks[i].has("action") or looks[i].has("dx"):
			rig.position.x += (i - 3) * float(looks[i].get("dx", 0.35)) # spread the poses out
		var action := str(looks[i].get("action", ""))
		if action != "":
			rig.auto_update = false
			var length := rig.play_action(action)
			rig._combo_step = int(looks[i].get("step", 0))
			rig.update(length * float(looks[i].get("at", 0.4)))
	var cam := Camera3D.new()
	cam.fov = 30
	root.add_child(cam)
	if close:
		cam.look_at_from_position(Vector3(20.5, 2.2, 18.5 + 5.0), Vector3(20.5, 1.5, 18.5))
	else:
		cam.look_at_from_position(Vector3(20.5, 4.2, 18.5 + 9.5), Vector3(20.5, 0.9, 18.5))


func _process(_delta: float) -> bool:
	_frames += 1
	if _frames == 30:
		DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("user://render"))
		var path := "user://render/%s.png" % _name.replace(":", "_").replace(",", "_").replace("@", "_")
		if _name.trim_suffix("_close") in ["gear", "weapons"]:
			path = "user://render/%s%s_t%d_%s.png" % [_name, ("_" + _race) if _race != "" else "", _tier, str(int(_rot)) if _name.begins_with("gear") else str(_page)]
		root.get_texture().get_image().save_png(path)
		print("saved ", ProjectSettings.globalize_path(path))
		return true
	return false


func _looks(set_name: String) -> Array:
	if set_name.begins_with("npcs:"): # --set=npcs:noble_1,noble_2 the NPCs as dressed in data/npcs
		# "id@180" turns that one round (to see backs).
		return Array(set_name.trim_prefix("npcs:").split(",")).map(func(spec: String) -> Dictionary:
			var look := NpcAvatar.look_of(NpcDB.load_default().npc(spec.get_slice("@", 0)).get("look", {}))
			look["rot"] = float(spec.get_slice("@", 1)) if spec.contains("@") else 0.0
			return look)
	match set_name:
		"races", "races_back", "races_side":
			# Plan 7: the five races side by side, the same hair and clothes where they can.
			var rot: float = {"races": 20.0, "races_back": 180.0, "races_side": 90.0}[set_name]
			return _resolved([
				["villager", {"race": "human", "hair_style": "short", "hair_color": "brown", "beard": "short"}, rot],
				["villager", {"race": "elf", "hair_style": "hair_long", "hair_color": "platinum", "skin": "elf_moon"}, rot],
				["villager", {"race": "dwarf", "hair_style": "hair_warrior_braid", "hair_color": "auburn", "beard": "dwarf_braided", "skin": "skin_3"}, rot],
				["villager", {"race": "ogre", "hair_style": "hair_mohawk", "hair_color": "black", "skin": "ogre_greygreen"}, rot],
				["villager", {"race": "lizard", "hair_style": "crest_fin", "hair_color": "crimson", "skin": "lizard_green", "eyes": "reptile"}, rot],
			])
		"beards_ogre", "beards_ogre_side", "beards_human", "beards_ogre_b", "beards_ogre_b_side":
			var race := "human" if set_name == "beards_human" else "ogre"
			var rot2 := 90.0 if set_name.ends_with("_side") else 20.0
			var outb := []
			for b: Dictionary in CharacterCatalog.load_default().options_for("beard", race):
				if set_name.begins_with("beards_ogre_b") and not str(b.piece) in ["beard_mustache", "beard_stubble", "beard_short", "beard_goatee", "beard_chinstrap"]:
					continue
				outb.append(_resolved([["villager", {"race": race, "hair_style": "short", "hair_color": "black", "beard": str(b.id), "skin": "ogre_greygreen" if race == "ogre" else "skin_2"}, rot2]])[0])
			return outb
		"hair_new":
			var out := []
			for h: String in ["hair_braids", "hair_undercut", "hair_loose", "hair_high_ponytail", "hair_warrior_braid", "hair_curls", "hair_shaggy", "hair_half_up"]:
				out.append(_resolved([["villager", {"hair_style": h, "hair_color": "chestnut"}, 35.0]])[0])
			return out
		"faces_new":
			var out := []
			for a: Array in [["dwarf", "dwarf_braided", "none"], ["dwarf", "dwarf_forked", "none"], ["human", "sideburns", "scar_eye"], ["human", "chinstrap", "scar_cheek"], ["human", "stubble", "warpaint"], ["elf", "none", "runes"], ["human", "none", "freckles"]]:
				out.append(_resolved([["villager", {"race": a[0], "hair_style": "short", "hair_color": "black", "beard": a[1], "marks": a[2]}, 15.0]])[0])
			return out
		"crests":
			var out := []
			for c: String in ["crest_fin", "crest_spikes", "crest_frill", "crest_horns", "crest_none"]:
				out.append(_resolved([["villager", {"race": "lizard", "hair_style": c, "hair_color": "crimson", "skin": "lizard_jade"}, 50.0]])[0])
			return out
		"classes":
			return _resolved([
				["warrior", {"skin": "skin_4", "hair_style": "short", "hair_color": "dark_brown", "beard": "full", "body": "robust"}],
				["cleric", {"skin": "skin_2", "hair_style": "bald", "hair_color": "grey", "beard": "short", "eyes": "blue"}],
				["mage", {"skin": "skin_6", "hair_style": "bob", "hair_color": "white", "beard": "goatee", "eyes": "amber"}],
				["archer", {"skin": "skin_3", "hair_style": "swept", "hair_color": "blond", "eyes": "green"}],
				["assassin", {"skin": "skin_7", "hair_style": "short", "hair_color": "black", "eyes": "grey"}],
			])
		"actions":
			var out := []
			for a: Array in [["warrior", "melee", 0.25], ["warrior", "melee", 0.45], ["archer", "shoot", 0.5], ["mage", "cast", 0.3], ["assassin", "dash", 0.5], ["cleric", "downed", 1.0], ["warrior", "die", 1.0]]:
				var l: Dictionary = _resolved([[a[0], {"hair_style": "short", "beard": "short"}, 35.0]])[0]
				l["action"] = a[1]
				l["at"] = a[2]
				out.append(l)
			return out
		"two_hand", "combo":
			# Two-handed grips at rest, and the basic chain (left, right, down) wound up and mid-blow.
			var out := []
			var poses := [["greatsword_t2", "", 0, 0.0, 30.0], ["great_axe_t2", "", 0, 0.0, 30.0], ["halberd_t2", "", 0, 0.0, 30.0], ["sword_t2", "", 0, 0.0, 30.0]]
			if set_name == "combo":
				poses = [["greatsword_t2", "heavy", 0, 0.3, 0.0], ["greatsword_t2", "heavy", 0, 0.5, 0.0], ["greatsword_t2", "heavy", 1, 0.5, 0.0], ["greatsword_t2", "heavy", 2, 0.5, 60.0]]
			for a: Array in poses:
				var l := CharacterCatalog.load_default().resolve("warrior", {"hair_style": "short"}, "", [a[0], "", "", "", "", "", "", ""])
				l["rot"] = a[4]
				l["dx"] = 0.6
				if a[1] != "":
					l["action"] = a[1]
					l["step"] = a[2]
					l["at"] = a[3]
				out.append(l)
			return out
		"grip":
			var out := []
			for a: Array in [["archer", "", 0.0, 50.0], ["archer", "shoot", 0.5, 70.0], ["mage", "", 0.0, 50.0], ["mage", "cast", 0.5, 70.0]]:
				var l: Dictionary = _resolved([[a[0], {"hair_style": "short"}, a[3]]])[0]
				l["dx"] = 0.6
				if a[1] != "":
					l["action"] = a[1]
					l["at"] = a[2]
				out.append(l)
			return out
		"brann":
			var b := NpcAvatar.look_of(NpcDB.load_default().npc("brann").look)
			var v: Dictionary = _resolved([["villager", {"hair_style": "bob", "hair_color": "chestnut", "skin": "skin_2"}]])[0]
			var v2: Dictionary = _resolved([["villager", {"hair_style": "short", "hair_color": "black", "skin": "skin_5", "beard": "short"}]])[0]
			return [v, b, v2]
		"cult":
			var out := []
			for a: Array in [["cultist", 0.0], ["cultist", 90.0], ["cultist", 180.0], ["cult_pyromancer", 25.0]]:
				var l := MonsterAvatar.look_of(MonsterDB.load_default().get_type(a[0]))
				l["rot"] = a[1]
				out.append(l)
			return out
		"classes_back":
			var looks := _looks("classes")
			for l: Dictionary in looks:
				l["rot"] = 180.0
			return looks
		"warrior":
			return _resolved([
				["warrior", {"skin": "skin_3", "hair_style": "short", "hair_color": "dark_brown", "beard": "full"}],
				["warrior", {"skin": "skin_6", "hair_style": "hair_ponytail", "hair_color": "black", "body": "robust"}, 35.0],
				["warrior", {"skin": "skin_2", "hair_style": "bald", "beard": "mustache", "hair_color": "red"}, 90.0],
				["warrior", {"skin": "skin_4", "hair_style": "hair_long", "hair_color": "blond"}, 180.0],
			])
		"red":
			return _resolved([
				["mage", {"hair_style": "bob", "hair_color": "crimson", "eyes": "red", "skin": "skin_1"}],
				["assassin", {"hair_style": "hair_mohawk", "hair_color": "crimson", "eyes": "red", "skin": "skin_7"}],
				["warrior", {"hair_style": "hair_long", "hair_color": "crimson", "eyes": "red", "skin": "skin_3"}],
				["archer", {"hair_style": "swept", "hair_color": "red", "eyes": "red", "skin": "skin_2"}],
			])
		"variety":
			return _resolved([
				["warrior", {"hair_style": "hair_long", "hair_color": "red", "skin": "skin_1"}],
				["warrior", {"hair_style": "hair_ponytail", "hair_color": "chestnut", "skin": "skin_5", "body": "robust"}],
				["warrior", {"hair_style": "hair_bun", "hair_color": "platinum", "skin": "skin_8"}],
				["warrior", {"hair_style": "hair_mohawk", "hair_color": "navy", "skin": "skin_3", "beard": "mustache"}],
				["warrior", {"hair_style": "hair_ponytail", "hair_color": "brown", "skin": "skin_2"}, 160.0],
				["warrior", {"hair_style": "hair_bun", "hair_color": "black", "skin": "skin_6"}, 200.0],
			])
		"gear":
			var t := "_t%d" % _tier
			var armor := func(kind: String) -> Array:
				return ["head", "shoulders", "chest", "hands", "legs", "feet"].map(func(sl: String) -> String: return kind + "_" + sl + t)
			var kits := [
				["warrior", ["sword" + t, "shield" + t] + armor.call("warrior"), {"skin": "skin_4", "hair_style": "short", "beard": "full", "body": "robust"}],
				["cleric", ["scepter" + t, "tome" + t] + armor.call("cleric"), {"skin": "skin_2", "hair_style": "bald", "beard": "short"}],
				["mage", ["staff" + t, ""] + armor.call("mage"), {"skin": "skin_6", "hair_style": "bob", "hair_color": "white"}],
				["archer", ["bow" + t, ""] + armor.call("archer"), {"skin": "skin_3", "hair_style": "swept", "hair_color": "blond"}],
				["assassin", ["dagger" + t, "dagger" + t] + armor.call("assassin"), {"skin": "skin_7", "hair_style": "short"}],
			]
			if _race != "":
				for k: Array in kits:
					k[2]["race"] = _race
			return kits.map(func(k: Array) -> Dictionary: return _geared(k[0], k[2], k[1], _rot))
		"weapons":
			var t := "_t%d" % _tier
			var pages := [
				[["warrior", "greatsword", ""], ["warrior", "great_axe", ""], ["warrior", "warhammer", ""], ["warrior", "halberd", ""], ["warrior", "sword", "shield"], ["warrior", "axe", ""]],
				[["cleric", "mace", "orb"], ["mage", "staff", ""], ["mage", "wand", "tome"], ["cleric", "scepter", "shield"], ["archer", "bow", ""], ["archer", "crossbow", ""]],
				[["archer", "short_sword", ""], ["assassin", "dagger", "dagger"], ["assassin", "short_sword", "dagger"]],
				[["cleric", "unique_acolyte", ""], ["mage", "unique_vaelthar", ""], ["warrior", "unique_nhazar", ""]],
			]
			var out := []
			for w: Array in pages[clampi(_page, 0, pages.size() - 1)]:
				var main := str(w[1]) if str(w[1]).begins_with("unique_") else str(w[1]) + t
				var gear := [main, (str(w[2]) + t) if str(w[2]) != "" else "", "", "", "", "", "", ""]
				out.append(_geared(w[0], {"hair_style": "short"}, gear, 35.0))
			return out
	push_error("unknown set " + set_name)
	return []


## A look wearing equipment: gear lists main, offhand, then the six armor slots.
func _geared(class_id: String, appearance: Dictionary, gear: Array, rot: float) -> Dictionary:
	var g := gear.duplicate()
	g.resize(8)
	g = g.map(func(x: Variant) -> String: return str(x) if x != null else "")
	var look := CharacterCatalog.load_default().resolve(class_id, appearance, "", g)
	look["rot"] = rot
	return look


## [class_id, appearance(, rotation)] -> looks through the catalog.
func _resolved(list: Array) -> Array:
	var catalog := CharacterCatalog.load_default()
	var looks := []
	for entry: Array in list:
		var look := catalog.resolve(entry[0], entry[1])
		if entry.size() > 2:
			look["rot"] = entry[2]
		looks.append(look)
	return looks


## Combat checkpoint: two heroes facing hounds and cultists, a hound mid-lunge, a ground
## warning, a projectile, a shield, damage numbers and health bars.
var _fx: CombatFX
var _spots: Dictionary = {}


func _spot(id: int) -> Variant:
	return _spots.get(id)


func _combat_scene() -> void:
	var catalog := CharacterCatalog.load_default()
	var heroes := [
		[1, "warrior", {"beard": "full", "hair_color": "dark_brown", "skin": "skin_3"}, Vector3(18.5, 0, 19.5), 0.35],
		[2, "mage", {"hair_style": "bob", "hair_color": "white", "skin": "skin_6"}, Vector3(16.8, 0, 18.3), 0.6],
	]
	for h: Array in heroes:
		var p := PlayerAvatar.new()
		root.add_child(p)
		p.setup("Aldric" if h[0] == 1 else "Morwen", h[0] - 1, h[1], h[2])
		p.position = h[3]
		p.rotation.y = h[4]
		p.set_health(140.0 if h[0] == 1 else 90.0, 200.0 if h[0] == 1 else 130.0)
		_spots[h[0]] = h[3]
	var db := MonsterDB.load_default()
	var monsters := [
		[1000, "marked_hound", Vector3(20.6, 0, 21.4), -2.6, 0.5],
		[1001, "marked_hound", Vector3(22.2, 0, 20.4), -2.2, 1.0],
		[1002, "marked_hound", Vector3(21.6, 0, 22.8), -2.7, 0.2],
		[1003, "cultist", Vector3(18.0, 0, 23.0), PI, 0.7],
		[1004, "cultist", Vector3(15.6, 0, 22.4), 2.6, 1.0],
	]
	var lunging: MonsterAvatar
	for m: Array in monsters:
		var a := MonsterAvatar.new()
		root.add_child(a)
		var type := db.get_type(m[1])
		a.setup(type)
		var max_hp := float((type.get("stats", {}) as Dictionary).get("max_hp", 60.0))
		a.apply_state({"position": m[2], "facing": m[3]}, {"hp": max_hp * float(m[4]), "max_hp": max_hp, "status_bits": 0}, 0.016)
		_spots[m[0]] = m[2]
		if m[0] == 1000:
			lunging = a
	var t := lunging.play_attack()
	t.pause()
	t.custom_step(0.1)
	_fx = CombatFX.new()
	root.add_child(_fx)
	_fx.setup(_spot, func() -> int: return 0, AbilityDB.load_default(), 30)
	_fx.set_process(false)
	_fx.handle(["telegraph", 1, Vector3(17.0, 0, 22.6), 2.5, 30])
	_fx.handle(["projectile", 2, 2, "mage_missile", Vector3(16.8, 0, 18.3), Vector2(0.3, 0.95).normalized(), 22.0, 22.0])
	_fx.handle(["status", 1, "shield", 300])
	_fx.handle(["hit", 1001, 23.0, false, 1])
	_fx.handle(["hit", 1002, 41.0, true, 1])
	_fx.handle(["heal", 2, 35.0])
	_fx.advance(0.12)
	var cam := Camera3D.new()
	cam.fov = 38
	root.add_child(cam)
	cam.look_at_from_position(Vector3(19.0, 9.0, 13.5), Vector3(19.0, 0.6, 20.8))


## Plan 6.4.3: robes, skirts and capes mid-stride (side on), so the cloth following the legs shows.
func _cloth() -> void:
	var cat := CharacterCatalog.load_default()
	var looks := [cat.resolve("mage", {}), cat.resolve("warrior", {}, "", ["sword_t3", "", "", "", "warrior_chest_t3", "", "", ""]), cat.resolve("cleric", {}), MonsterAvatar.look_of(MonsterDB.load_default().get_type("cultist")), cat.resolve("mage", {}, "", ["staff_t3", "", "", "", "mage_chest_t3", "", "", ""])]
	for i in looks.size():
		var rig := HumanRig.build(looks[i])
		rig.auto_update = false
		rig.position = Vector3(16.5 + i * 2.0, 0, 20.0)
		rig.rotation.y = PI / 2.0
		root.add_child(rig)
		rig.set_moving_speed(5.0, 5.0)
		for k in 30 + i * 7:
			rig.update(1.0 / 60.0)
	var cam := Camera3D.new()
	cam.fov = 38
	root.add_child(cam)
	cam.look_at_from_position(Vector3(20.5, 2.2, 28.0), Vector3(20.5, 1.0, 20.0))


## Plan 6.4.2: the three beasts side on and three-quarter, a cultist for scale.
func _beasts() -> void:
	var db := MonsterDB.load_default()
	var row := [["marked_hound", PI / 2.0], ["marked_hound", 0.6], ["marked_boar", PI / 2.0], ["marked_boar", 0.6], ["hunter_wolf", PI / 2.0], ["cultist", 0.0]]
	for i in row.size():
		var a := MonsterAvatar.new()
		root.add_child(a)
		a.setup(db.get_type(row[i][0]))
		a.apply_state({"position": Vector3(14.0 + i * 2.6, 0, 20.0), "facing": row[i][1]}, {"hp": 1.0, "max_hp": 1.0, "status_bits": 0}, 0.016)
		a.bar.visible = false
	var cam := Camera3D.new()
	cam.fov = 42
	root.add_child(cam)
	cam.look_at_from_position(Vector3(20.5, 3.4, 30.5), Vector3(20.5, 0.9, 20.0))


## Task 12 set: marked boar (warning its charge), cultists (one elite), cult archer and an
## elite marked_hound, around a warrior.
func _monsters_b() -> void:
	var hero := PlayerAvatar.new()
	root.add_child(hero)
	hero.setup("Aldric", 0, "warrior", {"beard": "full", "hair_color": "dark_brown", "skin": "skin_3"})
	hero.position = Vector3(19.0, 0, 19.6)
	hero.rotation.y = 0.5
	hero.set_health(150.0, 200.0)
	_spots[1] = hero.position
	var db := MonsterDB.load_default()
	var monsters := [
		[1000, "marked_boar", Vector3(15.6, 0, 22.6), 2.3, 1.0, false],
		[1001, "cultist", Vector3(20.2, 0, 21.4), -2.7, 0.7, false],
		[1002, "cultist", Vector3(21.7, 0, 20.3), -2.2, 1.0, true],
		[1003, "cult_pyromancer", Vector3(23.6, 0, 23.4), -2.4, 0.9, false],
		[1004, "marked_hound", Vector3(17.6, 0, 24.4), 2.8, 1.0, true],
	]
	for m: Array in monsters:
		var a := MonsterAvatar.new()
		root.add_child(a)
		var type := db.get_type(m[1])
		a.setup(type, m[5], 1.3)
		var max_hp := float((type.get("stats", {}) as Dictionary).get("max_hp", 60.0)) * (2.5 if m[5] else 1.0)
		a.apply_state({"position": m[2], "facing": m[3]}, {"hp": max_hp * float(m[4]), "max_hp": max_hp, "status_bits": 0}, 0.016)
		_spots[m[0]] = m[2]
		if m[0] == 1001:
			a.play_attack("melee")
		elif m[0] == 1003:
			a.play_attack("shoot")
	_fx = CombatFX.new()
	root.add_child(_fx)
	_fx.setup(_spot, func() -> int: return 0, AbilityDB.load_default(), 30)
	_fx.set_process(false)
	_fx.handle(["telegraph_line", 7, Vector3(15.6, 0, 22.6), Vector3(15.6, 0, 22.6) + Vector3(sin(2.3), 0, cos(2.3)) * 8.0, 1.4, 90])
	_fx.handle(["projectile", 8, 1003, "cult_fire_bolt", Vector3(23.6, 0, 23.4), Vector2(-0.75, -0.66).normalized(), 18.0, 60.0])
	_fx.advance(1.2)
	var cam := Camera3D.new()
	cam.fov = 38
	root.add_child(cam)
	cam.look_at_from_position(Vector3(19.5, 9.0, 14.0), Vector3(19.5, 0.6, 21.6))


## A monster seen from the front, its left, the back and its right, with a cultist for scale.
func _turnaround(type_id: String, close := false) -> void:
	var db := MonsterDB.load_default()
	var tall := float(db.get_type(type_id).get("bar_height", 1.9)) / 1.9 # a big head needs room and a wider shot
	var spacing := 3.0 * maxf(1.0, tall * 0.95)
	var row := [[type_id, 0.0], [type_id, -PI / 2.0], [type_id, PI], [type_id, PI / 2.0], ["cultist", 0.0]]
	for i in row.size():
		var a := MonsterAvatar.new()
		root.add_child(a)
		var type := db.get_type(row[i][0])
		a.setup(type)
		a.apply_state({"position": Vector3(20.0 + (i - 2) * spacing, 0, 20.0), "facing": row[i][1]}, {"hp": 1.0, "max_hp": 1.0, "status_bits": 0}, 0.016)
		a.bar.visible = false
	var cam := Camera3D.new()
	cam.fov = 40
	root.add_child(cam)
	if close: # "<set>_close": the front view up close (Plan 9: faces and details)
		var top := float(db.get_type(type_id).get("scale", 1.0)) * 1.75 + float(db.get_type(type_id).get("hover", 0.0))
		cam.look_at_from_position(Vector3(20.0 - 2.0 * spacing, top * 0.85, 20.0 + top * 1.3), Vector3(20.0 - 2.0 * spacing, top * 0.7, 20.0))
	else:
		cam.look_at_from_position(Vector3(20.0, 3.4 * tall, 34.0 + 10.0 * (tall - 1.0)), Vector3(20.0, 2.0 * tall, 20.0))


## Plan 6.2 sets: the bare v1 and v2 bodies (front, side, back) side by side; "faces"
## frames the heads close up.
func _bodies(close: bool) -> void:
	var catalog := CharacterCatalog.load_default()
	var look := catalog.resolve("warrior", {"skin": "skin_3", "eyes": "green"})
	look["pieces"] = []
	var row := [["v1", 0.0], ["v2", 0.0], ["v2", 90.0], ["v2", 180.0]]
	for i in row.size():
		var l: Dictionary = look.duplicate()
		l["body"] = row[i][0]
		var rig := HumanRig.build(l)
		rig.position = Vector3(18.5 + i * 1.3, 0, 18.5)
		rig.rotation_degrees.y = row[i][1]
		root.add_child(rig)
	var cam := Camera3D.new()
	cam.fov = 30
	root.add_child(cam)
	var cx := 18.5 + 1.5 * 1.3
	if close:
		cam.fov = 12
		cam.look_at_from_position(Vector3(cx, 1.75, 18.5 + 9.0), Vector3(cx, 1.55, 18.5))
	else:
		cam.look_at_from_position(Vector3(cx, 1.6, 18.5 + 8.5), Vector3(cx, 0.9, 18.5))


## Plan 6.2 set: every hair style (with a beard each) on the v2 head, close up, front and
## three-quarter back views.
func _heads(back: bool) -> void:
	var catalog := CharacterCatalog.load_default()
	var styles := ["short", "bob", "swept", "bald", "hair_long", "hair_ponytail", "hair_bun", "hair_mohawk"]
	var beards := ["none", "full", "mustache", "short", "goatee", "none", "none", "full"]
	var colors := ["dark_brown", "blond", "black", "grey", "red", "chestnut", "white", "black"]
	for i in styles.size():
		for row in [1 if back else 0]:
			var look := catalog.resolve("villager", {"hair_style": styles[i], "beard": beards[i], "hair_color": colors[i],
				"skin": "skin_%d" % (1 + i % 8)})
			look["pieces"] = (look.pieces as Array).filter(func(p: Dictionary) -> bool:
				return str(p.part) == "head")
			var rig := HumanRig.build(look)
			rig.position = Vector3(16.0 + i * 0.75, 0, 18.5)
			rig.rotation_degrees.y = 0.0 if row == 0 else 150.0
			root.add_child(rig)
	var cam := Camera3D.new()
	cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	cam.size = 2.0
	root.add_child(cam)
	cam.look_at_from_position(Vector3(16.0 + 3.5 * 0.75, 1.45, 26.0), Vector3(16.0 + 3.5 * 0.75, 1.45, 18.5))


## Task 13 set: the orc king facing two heroes, warning its jump on one of them,
## with two of its goblins.
func _boss_scene() -> void:
	var heroes := [
		[1, "warrior", {"beard": "full", "hair_color": "dark_brown", "skin": "skin_3"}, Vector3(18.4, 0, 19.0), 0.4, "Aldric"],
		[2, "cleric", {"hair_style": "bob", "hair_color": "white", "skin": "skin_6"}, Vector3(21.6, 0, 18.4), -0.3, "Elora"],
	]
	for h: Array in heroes:
		var p := PlayerAvatar.new()
		root.add_child(p)
		p.setup(h[5], h[0] - 1, h[1], h[2])
		p.position = h[3]
		p.rotation.y = h[4]
		p.set_health(150.0, 200.0)
		_spots[h[0]] = h[3]
	var db := MonsterDB.load_default()
	var monsters := [
		[1000, "cult_acolyte", Vector3(20.0, 0, 23.0), PI, 0.55],
		[1001, "cultist", Vector3(16.6, 0, 22.2), 2.6, 1.0],
		[1002, "cultist", Vector3(23.4, 0, 22.0), -2.6, 0.8],
	]
	for m: Array in monsters:
		var a := MonsterAvatar.new()
		root.add_child(a)
		var type := db.get_type(m[1])
		a.setup(type)
		var max_hp := float((type.get("stats", {}) as Dictionary).get("max_hp", 60.0))
		a.apply_state({"position": m[2], "facing": m[3]}, {"hp": max_hp * float(m[4]), "max_hp": max_hp, "status_bits": 0}, 0.016)
		_spots[m[0]] = m[2]
		if m[0] == 1000:
			a.play_attack("melee")
	_fx = CombatFX.new()
	root.add_child(_fx)
	_fx.setup(_spot, func() -> int: return 0, AbilityDB.load_default(), 30)
	_fx.handle(["telegraph", 9, Vector3(18.4, 0, 19.0), 4.0, 90])
	_fx.advance(1.2)
	var cam := Camera3D.new()
	cam.fov = 40
	root.add_child(cam)
	cam.look_at_from_position(Vector3(20.0, 10.5, 12.5), Vector3(20.0, 1.0, 21.0))


## bow, an elite, and one falling apart.
