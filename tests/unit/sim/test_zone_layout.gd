extends GutTest
## Zones as data (Plan 8.1): pieces with footprints, scatter, paths, water, exits.

const DIR := "res://tests/data/zones/"


func _small() -> ZoneLayout:
	return ZoneLayout.load_path(DIR + "test_small.json", DIR + "pieces.json")


func test_loads_and_builds_collision() -> void:
	var z := _small()
	assert_not_null(z)
	assert_eq(z.size, Vector2i(30, 20))
	assert_eq(z.levels, Vector2i(3, 7))
	var map := z.collision()
	assert_true(map.is_solid(Vector2i(5, 5)), "the hut")
	assert_true(map.is_solid(Vector2i(6, 5)), "its second cell")
	assert_false(map.is_solid(Vector2i(12, 12)), "a bridge does not block")
	assert_eq(map.spawn_point(), Vector3(2.5, 0, 2.5))
	assert_eq(map.respawn_point(), Vector3(2.5, 0, 3.5))
	assert_eq(map.hordes.size(), 1)
	assert_eq(map.npcs.size(), 1)
	assert_eq(map.zone_id, "test_small")


func test_rotated_footprint() -> void:
	var map := _small().collision()
	assert_true(map.is_solid(Vector2i(10, 5)))
	assert_true(map.is_solid(Vector2i(10, 6)), "turned 90°: (1, 0) becomes (0, 1)")
	assert_false(map.is_solid(Vector2i(11, 5)))


func test_scatter_skips_paths_and_is_deterministic() -> void:
	var a := _small()
	var b := _small()
	var trees := a.pieces.filter(func(p: Dictionary) -> bool: return p.id == "tree")
	assert_gt(trees.size(), 20)
	assert_eq(trees, b.pieces.filter(func(p: Dictionary) -> bool: return p.id == "tree"))
	for t: Dictionary in trees:
		assert_ne((t.at as Vector2i).y, 15, "no tree on the road")


func test_water_is_solid() -> void:
	assert_true(_small().collision().is_solid(Vector2i(27, 8)))


func test_old_blocks_still_work() -> void:
	var z := ZoneLayout.load_path("res://data/zones/arena.json")
	assert_not_null(z)
	assert_true(z.collision().is_solid(Vector2i(14, 14)))
	assert_eq(z.collision().spawns.size(), 9)


func test_unknown_piece_errors_with_its_name() -> void:
	var z := ZoneLayout.from_dict("bad", {"size": [5, 5], "pieces": [{"id": "dragon_statue", "at": [1, 1]}]}, DIR + "pieces.json")
	assert_eq(z.errors, ["unknown piece dragon_statue"])
	assert_false(z.collision().is_solid(Vector2i(1, 1)))


func test_exit_at_and_entry_default() -> void:
	var z := _small()
	assert_eq(z.exit_at(Vector3(23.5, 0, 1.5)).to, "bosque")
	assert_eq(z.exit_at(Vector3(2.5, 0, 2.5)), {})
	assert_eq(z.entry("from_east"), Vector3(22.5, 0, 2.5))
	assert_eq(z.entry("nowhere"), Vector3(2.5, 0, 2.5))


func test_unknown_zone_is_null() -> void:
	assert_null(ZoneLayout.load_id("no_such_zone"))


func test_unknown_monster_and_exit_are_reported_on_load() -> void:
	var z := ZoneLayout.from_dict("bad", {"size": [5, 5],
		"hordes": [{"area": [0, 0, 5, 5], "monsters": [["dragon", 1]], "levels": [1, 1], "count": 1}],
		"spawns": [{"type": "kraken", "at": [1, 1]}],
		"exits": [{"area": [0, 0, 1, 1], "to": "atlantis", "entry": "default"}]}, DIR + "pieces.json")
	assert_has(z.errors, "unknown monster dragon")
	assert_has(z.errors, "unknown monster kraken")
	assert_has(z.warnings, "exit to unknown zone atlantis")


# --- Walkable houses (Plan 8.1.1) -------------------------------------------------------

func _house_zone(id: String, rot: int) -> ZoneLayout:
	return ZoneLayout.from_dict("h", {"size": [30, 30], "pieces": [{"id": id, "at": [12, 12], "rot": rot}]})


func _reach(map: CollisionMap, from: Vector2i) -> Dictionary:
	var seen := {from: true}
	var queue := [from]
	while not queue.is_empty():
		var c: Vector2i = queue.pop_front()
		for d: Vector2i in [Vector2i.LEFT, Vector2i.RIGHT, Vector2i.UP, Vector2i.DOWN]:
			var n := c + d
			if not seen.has(n) and not map.is_solid(n) and n.x >= 0 and n.y >= 0 and n.x < 30 and n.y < 30:
				seen[n] = true
				queue.append(n)
	return seen


func test_house_interior_reachable_from_door_all_rotations() -> void:
	for id: String in ["house_small", "house_large", "house_forge", "forge_shed"]:
		for rot: int in [0, 90, 180, 270]:
			var z := _house_zone(id, rot)
			var map := z.collision()
			var reach := _reach(map, Vector2i(0, 0)) # from outside, far from the house
			var h: Dictionary = z.houses[0]
			var walkable := 0
			for c: Vector2i in h.cells:
				if not map.is_solid(c):
					walkable += 1
					assert_true(reach.has(c), "%s rot %d: %s reachable" % [id, rot, c])
			assert_gt(walkable, 9, "%s rot %d walkable inside" % [id, rot])
			for c: Vector2i in h.door:
				assert_false(map.is_solid(c), "%s rot %d door %s" % [id, rot, c])


func test_house_at() -> void:
	var z := _house_zone("house_small", 0)
	assert_eq(z.house_at(Vector2i(14, 14)), 0, "inside")
	assert_eq(z.house_at(Vector2i(12, 12)), -1, "a wall")
	assert_eq(z.house_at(Vector2i(2, 2)), -1, "outside")


func test_nothing_scattered_inside_a_house() -> void:
	var z := ZoneLayout.from_dict("h", {"size": [30, 30], "pieces": [{"id": "house_large", "at": [10, 10]}],
		"scatter": [{"area": [0, 0, 30, 30], "pieces": ["bush", "tree_pine"], "density": 1.0, "seed": 2}]})
	var inside := {}
	for c: Vector2i in z.houses[0].cells:
		inside[c] = true
	for c: Vector2i in z.houses[0].door:
		inside[c] = true
	for p: Dictionary in z.pieces:
		if p.id != "house_large":
			assert_false(inside.has(p.at), "%s at %s" % [p.id, p.at])


# --- Zone edges and exit markers (Plan 8.1.1) -------------------------------------------

func _edge_zone() -> ZoneLayout:
	return ZoneLayout.from_dict("e", {"size": [40, 30], "margin": "forest", "exits": [{"area": [38, 12, 2, 5], "to": "bosque", "entry": "from_aldea"}],
		"entries": {"default": [5, 5]}})


func test_margin_surrounds_zone_except_exits() -> void:
	var z := _edge_zone()
	assert_false(z.margin_pieces.is_empty())
	var near := {}
	for p: Dictionary in z.margin_pieces:
		var at: Vector2i = p.at
		assert_false(z.walkable(at), "margin never on walkable ground: %s" % at)
		for dx in range(-2, 3):
			for dz in range(-2, 3):
				near[at + Vector2i(dx, dz)] = true
	for x in range(-1, 41):
		for zz in [-1, 30]:
			assert_true(near.has(Vector2i(x, zz)), "ring %d,%d" % [x, zz])
	for zz in range(-1, 31):
		assert_true(near.has(Vector2i(-1, zz)), "ring -1,%d" % zz)
		if zz < 11 or zz > 17:
			assert_true(near.has(Vector2i(40, zz)), "ring 40,%d" % zz)
	for p: Dictionary in z.margin_pieces:
		var at: Vector2i = p.at
		assert_false(at.x >= 40 and at.y >= 11 and at.y <= 17, "the way out stays open: %s" % at)


func test_margin_not_walkable() -> void:
	var map := _edge_zone().collision()
	for c: Vector2i in [Vector2i(-1, 5), Vector2i(40, 5), Vector2i(5, -1), Vector2i(5, 30)]:
		assert_true(map.is_solid(c), str(c))


func test_exit_markers() -> void:
	var z := _edge_zone()
	assert_eq(z.exit_markers.size(), 1)
	var m: Dictionary = z.exit_markers[0]
	assert_eq(m.to, "bosque")
	var at: Vector2i = m.at
	assert_true(at.x >= 0 and at.x < 40 and at.y >= 0 and at.y < 30, "the signpost stands inside")
	assert_true(z.pieces.any(func(p: Dictionary) -> bool: return p.id == "signpost" and p.at == at))
	assert_eq(z.torches.size(), 2, "two torches at the exit")


func test_margin_kind_rock_for_dungeons() -> void:
	var z := ZoneLayout.from_dict("d", {"size": [20, 20], "instanced": true, "entries": {"default": [5, 5]}})
	assert_true(z.margin_pieces.all(func(p: Dictionary) -> bool: return p.id in ["crypt_wall", "rock_large"]))


# --- The edge as an obstacle inside the map (Plan 8.1.2) --------------------------------

func test_band_blocks_the_edge_but_not_the_path() -> void:
	var z := _edge_zone()
	assert_eq(z.band, ZoneLayout.BAND)
	var map := z.collision()
	assert_true(map.is_solid(Vector2i(35, 5)), "inside the band")
	assert_true(map.is_solid(Vector2i(5, 20)), "west band")
	assert_true(map.is_solid(Vector2i(20, 29 - 9)), "south band, depth 9")
	assert_false(map.is_solid(Vector2i(20, 29 - 10)), "depth 10 is walkable")
	for x in range(30, 40):
		assert_false(map.is_solid(Vector2i(x, 14)), "the path through the band at %d" % x)
	assert_false(z.walkable(Vector2i(35, 5)))
	assert_true(z.walkable(Vector2i(20, 15)))


func test_exit_triggers_inside_the_path_before_the_edge() -> void:
	var z := _edge_zone()
	var r: Rect2i = z.exits[0].area
	assert_eq(r, Rect2i(40 - ZoneLayout.EXIT_DEPTH, 12, ZoneLayout.EXIT_DEPTH, 5))


func test_markers_at_the_mouth_of_the_path() -> void:
	var z := _edge_zone()
	var at: Vector2i = z.exit_markers[0].at
	assert_lte(at.x, 39 - ZoneLayout.BAND, "the signpost stands on walkable ground")
	for t: Array in z.torches:
		assert_eq(int(t[0]), 39 - ZoneLayout.BAND, "torches flank the mouth")


func test_margin_runs_deep() -> void:
	var z := _edge_zone()
	var deepest := 0
	for m: Dictionary in z.margin_pieces:
		deepest = maxi(deepest, -(m.at as Vector2i).x)
	assert_gte(deepest, ZoneLayout.MARGIN - 2)


func test_no_band_for_dungeons_or_without_margin() -> void:
	assert_eq(ZoneLayout.from_dict("d", {"size": [20, 20], "instanced": true, "entries": {"default": [5, 5]}}).band, 0)
	var none := ZoneLayout.from_dict("n", {"size": [20, 20], "margin": "none", "entries": {"default": [5, 5]}})
	assert_eq(none.band, 0)
	assert_true(none.margin_pieces.is_empty())


func test_cave_fills_all_but_galleries_and_rooms() -> void:
	var z := ZoneLayout.from_dict("c", {"size": [24, 20], "margin": "cave", "entries": {"default": [2, 10]},
		"cave": {"paths": [{"points": [[0, 10], [23, 10]], "width": 3}], "rooms": [[16, 5, 3]]}})
	var map := z.collision()
	assert_false(map.is_solid(Vector2i(2, 10)), "the gallery is open")
	assert_false(map.is_solid(Vector2i(20, 10)))
	assert_false(map.is_solid(Vector2i(16, 5)), "the room is open")
	assert_true(map.is_solid(Vector2i(5, 2)), "rock off the galleries")
	assert_true(map.is_solid(Vector2i(5, 18)))
	var ids := {}
	for p: Dictionary in z.pieces:
		ids[str(p.id)] = true
	assert_true(ids.has("cave_wall") or ids.has("cave_wall_big"), "the rock is cave wall")
	for p: Dictionary in z.margin_pieces:
		assert_true(str(p.id).begins_with("cave_wall"), "the edge is cave wall too")


func test_quest_point_keeps_the_captive_it_frees() -> void:
	var z := ZoneLayout.load_id("tuneles")
	var f: Dictionary = z.quest_points.cautivo_1.frees
	assert_ne(str(f.get("npc", "")), "", "a captive runs out of the cocoon (Plan 9.7)")
	assert_false((f.get("route", []) as Array).is_empty())
	assert_eq(z.collision().quest_points.cautivo_1.frees, f)
