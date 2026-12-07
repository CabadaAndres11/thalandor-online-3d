extends GutTest
## The zone map image shared by the map (M) and the minimap (Plan 8.1.1).


func test_image_size_and_ground_colours() -> void:
	var z := ZoneLayout.load_id("aldea")
	var img := ZoneMapImage.make(z)
	assert_eq(img.get_size(), z.size * ZoneMapImage.PX)
	# A cell of the village's main street (z 34) away from pieces (Plan HD-0: the 3D village).
	var c: Color = img.get_pixel(30 * ZoneMapImage.PX + 1, 34 * ZoneMapImage.PX + 1)
	var road: Color = ZoneView.GROUND.road
	assert_almost_eq(c.r, road.r, 0.12)
	assert_almost_eq(c.g, road.g, 0.12)
	assert_almost_eq(c.b, road.b, 0.12)


func test_markers() -> void:
	var z := ZoneLayout.load_id("palacio")
	var marks := ZoneMapImage.markers(z, null)
	var dungeon := marks.filter(func(m: Dictionary) -> bool: return m.kind == "dungeon")
	assert_eq(dungeon.size(), 1, "the crypt is under the palace (Plan 8.3b)")
	assert_eq(dungeon[0].label, tr("ZONE_CRIPTA_PRUEBA"))
	var forest := ZoneMapImage.markers(ZoneLayout.load_id("bosque"), null)
	assert_eq(forest.filter(func(m: Dictionary) -> bool: return m.kind == "dungeon").size(), 0)
	assert_eq(forest.filter(func(m: Dictionary) -> bool: return m.kind == "exit").size(), 4, "to the village, the road, the graveyard and the valley")
	var village := ZoneMapImage.markers(ZoneLayout.load_id("aldea"), null)
	var brann := village.filter(func(m: Dictionary) -> bool: return m.kind == "npc" and m.label == tr("NPC_BRANN"))
	assert_eq(brann.size(), 1)
	assert_almost_eq(Vector2(brann[0].cell).x, 28.57, 0.01, "3D zones place NPCs in metres")


## Plan 8.1.2: the edge band is drawn as forest on the map.
func test_band_drawn_as_forest() -> void:
	var z := ZoneLayout.load_id("bosque")
	var img := ZoneMapImage.make(z)
	var c: Color = img.get_pixel(2 * ZoneMapImage.PX + 1, 2 * ZoneMapImage.PX + 1)
	assert_almost_eq(c.g, ZoneMapImage.TREE.g, 0.05)


func test_3d_buildings_drawn_as_houses() -> void:
	var z := ZoneLayout.load_id("aldea")
	var img := ZoneMapImage.make(z)
	var b: Dictionary = z.data3d.buildings[0]
	var c: Color = img.get_pixel(int((float(b.at[0]) + 1.0) * ZoneMapImage.PX), int((float(b.at[1]) + 1.0) * ZoneMapImage.PX))
	assert_almost_eq(c.r, ZoneMapImage.HOUSE.r, 0.05)


func test_townsfolk_and_vendors_are_not_marked() -> void:
	var z := ZoneLayout.load_id("capital")
	var labels := ZoneMapImage.markers(z, null).filter(func(m: Dictionary) -> bool: return m.kind == "npc").map(func(m: Dictionary) -> String: return str(m.label))
	assert_false(labels.has(tr("NPC_VENDEDOR")), "no vendor dots")
	assert_true(labels.has(tr("NPC_MAESE_CORWIN")), "the ones with a role are still marked")
