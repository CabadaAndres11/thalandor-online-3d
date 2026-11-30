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
