extends GutTest
## Plan 9.1: the mansion stands in a garden (hedges and lawn, no rock blocks), its floor is
## boards, and plague rats roam the graveyard and the mansion.


func test_mansion_margin_is_a_garden() -> void:
	var z := ZoneLayout.load_id("mansion")
	assert_eq(z.margin_kind, "garden")
	assert_false(z.margin_pieces.is_empty())
	for p: Dictionary in z.margin_pieces:
		assert_true(str(p.id) in ["hedge", "bush", "dead_tree_a", "dead_tree_b"], str(p.id))


func test_planks_have_seams() -> void:
	var seam := ZoneView.plank_color(5, 0) # the top row of a cell: the gap between boards
	var board := ZoneView.plank_color(5, 2)
	assert_lt(seam.get_luminance(), board.get_luminance())


func test_rats_in_both_zones() -> void:
	for id: String in ["cementerio", "mansion"]:
		var z := ZoneLayout.load_id(id)
		var rats := z.hordes.filter(func(h: Dictionary) -> bool: return str(h.monsters[0][0]) == "plague_rat")
		assert_false(rats.is_empty(), id)
	assert_false(MonsterDB.load_default().get_type("plague_rat").is_empty())


func test_graveyard_gate_is_the_way_out() -> void:
	var z := ZoneLayout.load_id("cementerio")
	var out: Array = z.exits.filter(func(e: Dictionary) -> bool: return str(e.to) == "bosque")
	assert_eq(out.size(), 1)
	var r: Rect2i = out[0].area
	assert_eq(r.position.y, 85, "on the gate")
	for x in range(59, 62):
		assert_true(z.walkable(Vector2i(x, 85)), "the gate is three cells wide: %d" % x)


func test_no_stairs_in_the_mansion() -> void:
	for p: Dictionary in ZoneLayout.load_id("mansion").pieces:
		assert_ne(str(p.id), "mansion_stairs")



func test_no_signposts_indoors() -> void:
	for id: String in ["mansion", "palacio"]:
		var z := ZoneLayout.load_id(id)
		assert_true(z.exit_markers.is_empty(), id)
		for p: Dictionary in z.pieces:
			assert_ne(str(p.id), "signpost", id)


func test_signs_stand_clear_of_the_band() -> void:
	var z := ZoneLayout.load_id("bosque")
	for m: Dictionary in z.exit_markers:
		assert_false(z.in_band(m.at), "%s sign at %s" % [m.to, m.at])


func test_floor_debris_blocks() -> void:
	var z := ZoneLayout.load_id("mansion")
	for p: Dictionary in z.pieces:
		if str(p.id) in ["debris_planks", "fallen_chandelier", "fallen_bookcase"]:
			assert_true(z.collision().is_solid(p.at), str(p.id))


func test_scene_monsters_animate_on_their_own() -> void:
	var m := MonsterAvatar.for_scene("goblin_king")
	add_child_autofree(m)
	assert_true(m._humanoid.auto_update, "a monster in a cutscene plays its poses")


func test_turn_in_dialogues_hand_the_quest_in() -> void:
	# A quest's "turn_in" dialogue must end in a choice with the turn_in action, or the
	# player talks and nothing is handed in (Plan 9.2 playtest).
	var db := QuestDB.load_dir(QuestDB.DIR, false)
	for id: String in db.ids():
		var dlg := str((db.quest(id).get("dialogues", {}) as Dictionary).get("turn_in", ""))
		if dlg == "":
			continue
		var text := FileAccess.get_file_as_string(DialogueRunner.DIR + "/" + dlg + ".json")
		assert_string_contains(text, "\"turn_in\"", id)


func test_slime_hops_and_squashes() -> void:
	var rig := BeastRig.build("slime", Color("#6ad04a"))
	add_child_autofree(rig)
	assert_eq(rig.gait, "slime")
	rig.animate(2.4, 0.3)
	assert_ne(rig.part("body").scale, Vector3.ONE, "it squashes as it moves")
	var first: Dictionary = ZoneLayout.load_id("bosque").hordes[0]
	assert_eq(str(first.monsters[0][0]), "slime", "the forest's first foes")
	assert_lte(int(first.levels[0]), 3)


func test_crocodiles_by_the_water() -> void:
	var z := ZoneLayout.load_id("bosque")
	var crocs := z.hordes.filter(func(h: Dictionary) -> bool: return str(h.monsters[0][0]) == "crocodile")
	assert_eq(crocs.size(), 2)
	for h: Dictionary in crocs:
		var a: Array = h.area
		var near := false
		for w: Dictionary in z.terrain.get("areas", []):
			if str(w.kind) == "water":
				var r := Rect2i(int(w.area[0]), int(w.area[1]), int(w.area[2]), int(w.area[3])).grow(4)
				near = near or r.intersects(Rect2i(int(a[0]), int(a[1]), int(a[2]), int(a[3])))
		assert_true(near, "on a bank: %s" % [a])


func test_crocodile_tail_stays_above_ground() -> void:
	for beast: String in ["crocodile", "marked_hound", "plague_rat", "spider"]:
		var rig := BeastRig.build(beast, Color.WHITE)
		add_child_autofree(rig)
		rig.animate(0.0, 0.1)
		var low := INF
		if rig.part("tail") == null:
			continue
		for mi: MeshInstance3D in rig.part("tail").find_children("*", "MeshInstance3D", true, false):
			var box := mi.global_transform * mi.get_aabb()
			low = minf(low, box.position.y)
		assert_gt(low, -0.02, "%s: the tail does not sink into the ground (%.2f)" % [beast, low])
