class_name ForgeBuilder
extends RefCounted
## The forge's own build (Plan HD-0b, after the user's reference): a tall body under a steep slate roof
## with a dormer and a low body beside it, stone below and timber framing above, the big stone chimney
## with the forge's glowing mouth to the street, its banner and smoke, the porch with its awning and
## bunting where Brann works, and inner partitions with their doors (the protagonist's room).
## Same contract as BuildingBuilder.build: one entry in `houses`, one door per gap in `doors`.

const PLINTH := 1.2 # stone up to here, timber-framed plaster above
const BEAM := 0.12
const AWNING_DEPTH := 1.1 # from the wall: Brann stands in front of it, where the camera sees him
const FLAGS := [Color(0.85, 0.2, 0.2), Color(0.95, 0.8, 0.25), Color(0.25, 0.5, 0.85), Color(0.4, 0.7, 0.3)]


static func build(b: Dictionary, d: Dictionary, root: Node3D, art: VillageArt, fx: Dictionary, houses: Array, doors: Array) -> void:
	var t: Dictionary = d.building_types[str(b.type)]
	var x := float(b.at[0])
	var z := float(b.at[1])
	var w := float(b.size[0])
	var dd := float(b.size[1])
	var h := float(t.wall_h)
	var low: Dictionary = t.low
	var low_x := x + float(low.w) # the low body is west of this line
	var WALL := Village3D.WALL
	var m := {
		"stone": art.mat(str(t.wall)), "upper": art.mat(str(t.upper)), "wood": art.mat("wood"),
		"cut_stone": art.mat(str(t.wall)), "cut_upper": art.mat(str(t.upper)), "cut_wood": art.mat("wood"),
		"roof": art.mat(str(t.roof), true, 0.7), "chimney": art.mat("forge_stone", true, 1.3),
	}
	var body: Array = [m.stone, m.upper, m.wood, m.chimney]
	var cut: Array = [m.cut_stone, m.cut_upper, m.cut_wood, m.roof]
	var nodes: Array = []
	var center := Vector3(x + w / 2.0, 0, z + dd / 2.0)
	BuildingBuilder._box(Vector3(w - WALL, 0.06, dd - WALL), center + Vector3(0, 0.03, 0), art.mat(str(t.floor)), root)
	# walls, split where the low body meets the tall one
	for r: Rect2 in Village3D.wall_rects(b):
		for s: Rect2 in _split(r, low_x):
			var hh := float(low.wall_h) if s.end.x <= low_x + 0.001 else h
			var south := s.position.y > z + dd - WALL - 0.01
			_wall(s, hh, south, center, m, root, nodes, art)
	# the tall body's west gable over the low roof
	nodes.append(BuildingBuilder._box(Vector3(WALL, h - float(low.wall_h), dd), Vector3(low_x, (h + float(low.wall_h)) / 2.0, center.z), m.cut_upper, root))
	# the house door
	var dr := Vector3(center.x, 0, z + dd - WALL / 2.0)
	nodes.append(BuildingBuilder._box(Vector3(Village3D.DOOR, h - BuildingBuilder.DOOR_H, WALL),
		dr + Vector3(0, BuildingBuilder.DOOR_H + (h - BuildingBuilder.DOOR_H) / 2.0, 0), m.cut_upper, root))
	nodes.append(BuildingBuilder._door("south", dr, root, doors))
	_roofs(x, z, w, dd, h, float(t.roof_h), low, low_x, m, root, nodes, art)
	_partitions(b, h, m, root, doors)
	if b.has("chimney"):
		_chimney(b, m, root, fx, art)
	if b.has("porch"):
		_porch(b, h, low_x, m, root, nodes)
	for f: Dictionary in b.get("interior", []) + b.get("exterior", []):
		BuildingBuilder.furniture(f, b, d, root, art, fx)
	var inner := Rect2(x + WALL, z + WALL, w - WALL * 2.0, dd - WALL * 2.0)
	houses.append({"rect": Rect2(x, z, w, dd), "inner": inner, "body": body, "cut": cut, "nodes": nodes, "a": 1.0, "ca": 1.0})


## A wall rectangle cut in two at `at_x` when it crosses it.
static func _split(r: Rect2, at_x: float) -> Array[Rect2]:
	if r.position.x < at_x - 0.01 and r.end.x > at_x + 0.01:
		return [Rect2(r.position.x, r.position.y, at_x - r.position.x, r.size.y), Rect2(at_x, r.position.y, r.end.x - at_x, r.size.y)]
	return [r]


## One stretch of wall `hh` high: stone plinth, plaster above, beams on its outer face, a lit
## window when long enough. The south ones (but their foot) go into the cut.
static func _wall(s: Rect2, hh: float, south: bool, center: Vector3, m: Dictionary, root: Node3D, nodes: Array, art: VillageArt) -> void:
	var c := Vector3(s.get_center().x, 0, s.get_center().y)
	var foot := BuildingBuilder.SOUTH_BASE if south else 0.0
	var stone: Material = m.cut_stone if south else m.stone
	var upper: Material = m.cut_upper if south else m.upper
	var wood: Material = m.cut_wood if south else m.wood
	var made: Array = []
	if south:
		BuildingBuilder._box(Vector3(s.size.x, foot, s.size.y), c + Vector3(0, foot / 2.0, 0), m.stone, root)
	made.append(BuildingBuilder._box(Vector3(s.size.x, PLINTH - foot, s.size.y), c + Vector3(0, foot + (PLINTH - foot) / 2.0, 0), stone, root))
	made.append(BuildingBuilder._box(Vector3(s.size.x, hh - PLINTH, s.size.y), c + Vector3(0, PLINTH + (hh - PLINTH) / 2.0, 0), upper, root))
	var horiz := s.size.x > s.size.y
	var out := c - center
	out = Vector3(0, 0, signf(out.z)) if horiz else Vector3(signf(out.x), 0, 0)
	var length := s.size.x if horiz else s.size.y
	var face := c + out * (Village3D.WALL / 2.0 + 0.03)
	var along := Vector3(1, 0, 0) if horiz else Vector3(0, 0, 1)
	var beam_size := func(l: float, tall: float) -> Vector3:
		return Vector3(l, tall, BEAM) if horiz else Vector3(BEAM, tall, l)
	for y: float in [PLINTH, hh - BEAM / 2.0]: # sill and top beams
		made.append(BuildingBuilder._box(beam_size.call(length, BEAM), face + Vector3(0, y, 0), wood, root))
	var bays := maxi(1, roundi(length / 1.6))
	for i in bays + 1: # posts
		var p := face + along * (-length / 2.0 + length * i / bays + (BEAM / 2.0 if i == 0 else (-BEAM / 2.0 if i == bays else 0.0)))
		made.append(BuildingBuilder._box(beam_size.call(BEAM, hh - PLINTH), p + Vector3(0, (hh + PLINTH) / 2.0, 0), wood, root))
	if length > 2.6:
		made.append(BuildingBuilder._quad(art, c + out * (Village3D.WALL / 2.0 + 0.05) + Vector3(0, PLINTH + (hh - PLINTH) * 0.5, 0), Vector2(0.9, 0.9), atan2(out.x, out.z), root))
	if south:
		nodes.append_array(made)


## The tall slate roof (ridge east-west) with its dormer on the street side, and the low one beside it.
static func _roofs(x: float, z: float, w: float, dd: float, h: float, t_roof_h: float, low: Dictionary, low_x: float, m: Dictionary, root: Node3D, nodes: Array, art: VillageArt) -> void:
	var high_w := x + w - low_x
	var high := MeshInstance3D.new()
	high.name = "ForgeRoofHigh"
	var pr := PrismMesh.new()
	pr.size = Vector3(dd + 0.9, t_roof_h, high_w + 0.5)
	high.mesh = pr
	high.rotation_degrees.y = 90
	high.position = Vector3(low_x + high_w / 2.0 + 0.25, h + t_roof_h / 2.0, z + dd / 2.0)
	high.material_override = m.roof
	root.add_child(high)
	nodes.append(high)
	var lr := MeshInstance3D.new()
	lr.name = "ForgeRoofLow"
	var lp := PrismMesh.new()
	lp.size = Vector3(float(low.w) + 0.6, float(low.roof_h), dd + 0.5)
	lr.mesh = lp
	lr.position = Vector3(x + float(low.w) / 2.0 - 0.15, float(low.wall_h) + float(low.roof_h) / 2.0, z + dd / 2.0)
	lr.material_override = m.roof
	root.add_child(lr)
	nodes.append(lr)
	# the dormer, on the south slope of the tall roof
	var half := (dd + 0.9) / 2.0
	var front := z + dd - 1.4
	var slope_y := h + t_roof_h * (1.0 - (front - (z + dd / 2.0)) / half)
	var dc := Vector3(low_x + high_w / 2.0, slope_y + 0.3, front - 0.6)
	nodes.append(BuildingBuilder._box(Vector3(1.4, 1.3, 1.2), dc, m.cut_upper, root))
	var cap := MeshInstance3D.new()
	var cp := PrismMesh.new()
	cp.size = Vector3(1.8, 0.7, 1.5)
	cap.mesh = cp
	cap.position = dc + Vector3(0, 1.0, 0)
	cap.material_override = m.roof
	root.add_child(cap)
	nodes.append(cap)
	nodes.append(BuildingBuilder._quad(art, Vector3(dc.x, dc.y, front + 0.01), Vector2(0.8, 0.8), 0.0, root))


## The north-south partitions inside, plaster on a stone foot, each with its lintel and door.
static func _partitions(b: Dictionary, h: float, m: Dictionary, root: Node3D, doors: Array) -> void:
	for r: Rect2 in Village3D.partition_rects(b):
		var c := Vector3(r.get_center().x, 0, r.get_center().y)
		BuildingBuilder._box(Vector3(r.size.x, h, r.size.y), c + Vector3(0, h / 2.0, 0), m.upper, root)
	for gap: Vector3 in Village3D.partition_doors(b):
		BuildingBuilder._box(Vector3(Village3D.WALL, h - BuildingBuilder.DOOR_H, Village3D.DOOR),
			gap + Vector3(0, BuildingBuilder.DOOR_H + (h - BuildingBuilder.DOOR_H) / 2.0, 0), m.upper, root)
		BuildingBuilder._door("west", gap, root, doors)


## The big stone chimney: the forge's glowing mouth to the south, a flickering light, a banner over
## it and smoke from the top.
static func _chimney(b: Dictionary, m: Dictionary, root: Node3D, fx: Dictionary, art: VillageArt) -> void:
	var r := Village3D.chimney_rect(b)
	var ch := float(b.chimney.h)
	var c := Vector3(r.get_center().x, 0, r.get_center().y)
	var base_h := ch * 0.5 # wide hearth below, a narrower flue above (the reference's tapering stack)
	var stack := BuildingBuilder._box(Vector3(r.size.x, base_h, r.size.y), c + Vector3(0, base_h / 2.0, 0), m.chimney, root)
	stack.name = "ForgeChimney"
	BuildingBuilder._box(Vector3(r.size.x + 0.2, 0.3, r.size.y + 0.2), c + Vector3(0, base_h + 0.15, 0), m.chimney, root)
	var flue := Vector2(r.size.x * 0.6, r.size.y * 0.6)
	BuildingBuilder._box(Vector3(flue.x, ch - base_h, flue.y), c + Vector3(0, (ch + base_h) / 2.0, -r.size.y * 0.15), m.chimney, root)
	BuildingBuilder._box(Vector3(flue.x + 0.25, 0.3, flue.y + 0.25), c + Vector3(0, ch + 0.15, -r.size.y * 0.15), m.chimney, root)
	var face := r.end.y
	# the mouth: a dark opening under a stone lintel, a bed of glowing coals and flames licking up
	BuildingBuilder._box(Vector3(1.3, 1.15, 0.06), Vector3(c.x, 0.62, face + 0.02), VillageArt.flat(Color(0.05, 0.035, 0.03)), root)
	BuildingBuilder._box(Vector3(1.6, 0.25, 0.22), Vector3(c.x, 1.3, face + 0.09), m.chimney, root)
	BuildingBuilder._box(Vector3(1.5, 0.12, 0.45), Vector3(c.x, 0.06, face + 0.2), m.chimney, root) # the hearth stone
	var coals := VillageArt.flat(Color(0.3, 0.07, 0.03), 1.0)
	coals.emission = Color(0.45, 0.08, 0.02)
	var mouth := BuildingBuilder._box(Vector3(1.0, 0.14, 0.22), Vector3(c.x, 0.19, face + 0.14), coals, root)
	mouth.name = "ForgeMouth"
	for i in 7: # lumps of coal, the hottest in the middle
		var k := (i - 3) / 3.0
		var ember := VillageArt.flat(Color(1.0, 0.45 - absf(k) * 0.25, 0.1), 3.5 - absf(k) * 1.5)
		VillageArt.part(VillageArt.sp(0.08, 0.1), Vector3(c.x + k * 0.42, 0.28, face + 0.12 + 0.05 * sin(i * 2.1)), ember, root)
	var flame_cols := [Color(1.0, 0.35, 0.08), Color(1.0, 0.6, 0.15), Color(1.0, 0.85, 0.4)]
	for f in 4:
		var col: Color = flame_cols[f % 3]
		var fm := StandardMaterial3D.new()
		fm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		fm.albedo_color = Color(col.r, col.g, col.b, 0.8)
		fm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		fm.emission_enabled = true
		fm.emission = col
		fm.emission_energy_multiplier = 3.0
		var cone := CylinderMesh.new()
		cone.top_radius = 0.0
		cone.bottom_radius = 0.14 if f < 2 else 0.09
		cone.height = 0.55 if f < 2 else 0.35
		cone.radial_segments = 8
		var fl := MeshInstance3D.new()
		fl.mesh = cone
		fl.material_override = fm
		fl.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		fl.position = Vector3(c.x + [-0.18, 0.16, -0.38, 0.36][f], 0.25 + cone.height / 2.0, face + 0.12)
		root.add_child(fl)
		fx.flames.append([fl, f * 1.7, 0.25, cone.height])
	var l := OmniLight3D.new()
	l.light_color = Color(1.0, 0.55, 0.22)
	l.light_energy = 1.4
	l.omni_range = 4.5
	l.position = Vector3(c.x, 1.0, face + 0.6)
	root.add_child(l)
	fx.flicker.append([l, 1.4, fposmod(c.x + c.z, TAU)])
	var banner := MeshInstance3D.new()
	banner.name = "ForgeBanner"
	var q := QuadMesh.new()
	q.size = Vector2(0.8, 1.9)
	banner.mesh = q
	banner.position = Vector3(c.x, 2.6, face + 0.05)
	banner.material_override = art.mat("cloth_red", false)
	root.add_child(banner)
	BuildingBuilder._box(Vector3(1.0, 0.06, 0.06), Vector3(c.x, 3.58, face + 0.06), m.wood, root)
	var smoke := CPUParticles3D.new()
	smoke.name = "ForgeSmoke"
	smoke.position = c + Vector3(0, ch + 0.5, 0)
	smoke.amount = 10
	smoke.lifetime = 4.0
	smoke.direction = Vector3(0.2, 1, 0)
	smoke.spread = 12.0
	smoke.gravity = Vector3(0.15, 0.25, 0)
	smoke.initial_velocity_min = 0.5
	smoke.initial_velocity_max = 0.8
	smoke.scale_amount_min = 0.5
	smoke.scale_amount_max = 1.1
	var puff := SphereMesh.new()
	puff.radius = 0.35
	puff.height = 0.7
	puff.radial_segments = 8
	puff.rings = 4
	var pm := VillageArt.flat(Color(0.35, 0.33, 0.32, 0.35))
	pm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	pm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	puff.material = pm
	smoke.mesh = puff
	smoke.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(smoke)


## The wooden deck along the south front, its awning over the work and bunting from the eave.
static func _porch(b: Dictionary, h: float, low_x: float, m: Dictionary, root: Node3D, nodes: Array) -> void:
	var r := Village3D.porch_rect(b)
	var deck := BuildingBuilder._box(Vector3(r.size.x, 0.08, r.size.y), Vector3(r.get_center().x, 0.04, r.get_center().y), m.wood, root)
	deck.name = "ForgePorch"
	var aw: Array = b.porch.get("awning", [])
	if aw.size() == 2:
		var x0 := float(b.at[0]) + float(aw[0])
		var x1 := float(b.at[0]) + float(aw[1])
		var front := r.position.y + AWNING_DEPTH
		for px: float in [x0 + 0.1, x1 - 0.1]:
			VillageArt.part(VillageArt.cy(0.06, 2.4), Vector3(px, 1.2, front - 0.05), m.wood, root)
		var drop := 0.45
		var awning := MeshInstance3D.new()
		awning.name = "ForgeAwning"
		awning.mesh = VillageArt.bx(Vector3(x1 - x0 + 0.3, 0.04, AWNING_DEPTH + 0.2))
		awning.position = Vector3((x0 + x1) / 2.0, 2.4 + drop / 2.0, r.position.y + AWNING_DEPTH / 2.0)
		awning.rotation.x = -atan2(drop, AWNING_DEPTH)
		var cloth := VillageArt.flat(Color(0.25, 0.42, 0.62))
		cloth.cull_mode = BaseMaterial3D.CULL_DISABLED
		awning.material_override = cloth
		root.add_child(awning)
		VillageArt.part(VillageArt.bx(Vector3(x1 - x0 + 0.3, 0.32, 0.03)), Vector3((x0 + x1) / 2.0, 2.4 - 0.12, front + 0.1), cloth, root) # its front valance
		for i in int((x1 - x0) / 0.6) + 1: # stripes
			VillageArt.part(VillageArt.bx(Vector3(0.28, 0.33, 0.035)), Vector3(x0 + 0.15 + i * 0.6, 2.4 - 0.12, front + 0.1), VillageArt.flat(Color(0.9, 0.82, 0.62)), root)
	var bunting := Node3D.new()
	bunting.name = "ForgeBunting"
	root.add_child(bunting)
	nodes.append(bunting)
	var bx0 := low_x + 0.3
	var bx1 := r.end.x - 0.3
	var count := int((bx1 - bx0) / 0.45)
	for i in count + 1:
		var k := float(i) / count
		var flag := PrismMesh.new()
		flag.size = Vector3(0.24, 0.3, 0.02)
		VillageArt.part(flag, Vector3(bx0 + (bx1 - bx0) * k, h - 0.2 - sin(k * PI) * 0.35, r.position.y + 0.5), VillageArt.flat(FLAGS[i % FLAGS.size()]), bunting, Vector3(180, 0, 0))
