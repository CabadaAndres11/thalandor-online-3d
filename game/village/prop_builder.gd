class_name PropBuilder
extends RefCounted
## The loose pieces of a 3D zone built by code (Plan HD-0, from the prototype): feast tables, lamps,
## fences, well, cart, crates, stumps, rocks, tombs, troughs, garlands, the bonfire, the forge shed
## and the training dummy. Lights and flames go to `fx` ({"flicker": [[light, energy, phase]],
## "flames": [[mesh, phase, base y, height]]}) for ZoneView3D to animate. Collisions are Village3D's.


const COW := "res://assets/3d/models/cow.glb"


## A piece as a node standing at `pos` (ground level), turned `rot` degrees.
static func make(id: String, pos: Vector3, rot: int, art: VillageArt) -> Node3D:
	var n := Node3D.new()
	n.position = pos
	n.rotation_degrees.y = rot
	var seed_rng := RandomNumberGenerator.new()
	seed_rng.seed = hash(Vector2i(roundi(pos.x * 10.0), roundi(pos.z * 10.0)))
	var wood := art.mat("wood", true, 1.0)
	var stone := art.mat("wall_stone", true, 1.0)
	var P := VillageArt
	match id:
		"feast_table":
			P.part(P.bx(Vector3(2.2, 0.1, 0.9)), Vector3(0, 0.8, 0), wood, n)
			for x: float in [-0.95, 0.95]:
				for z: float in [-0.35, 0.35]:
					P.part(P.bx(Vector3(0.1, 0.8, 0.1)), Vector3(x, 0.4, z), wood, n)
			P.part(P.bx(Vector3(2.1, 0.02, 0.5)), Vector3(0, 0.86, 0), art.mat("cloth_red", true, 1.0), n)
			var food := [Color(0.85, 0.2, 0.15), Color(0.95, 0.75, 0.3), Color(0.5, 0.7, 0.25), Color(0.9, 0.55, 0.2), Color(0.75, 0.55, 0.35)]
			for i in 6:
				var c: Color = food[i % food.size()]
				P.part(P.cy(0.12, 0.03), Vector3(-0.8 + i * 0.32, 0.88, 0), P.flat(Color(0.9, 0.88, 0.8)), n)
				P.part(P.sp(0.09, 0.12), Vector3(-0.8 + i * 0.32, 0.94, 0), P.flat(c), n)
			P.part(P.cy(0.08, 0.22), Vector3(0.3, 0.97, 0.25), P.flat(Color(0.35, 0.22, 0.12)), n)
		"lantern_post":
			P.part(P.cy(0.07, 2.3), Vector3(0, 1.15, 0), wood, n)
			P.part(P.bx(Vector3(0.24, 0.06, 0.24)), Vector3(0, 2.33, 0), art.mat("iron"), n)
			P.part(P.bx(Vector3(0.2, 0.26, 0.2)), Vector3(0, 2.18, 0), P.flat(Color(1.0, 0.8, 0.45), 3.0), n)
			P.part(P.cy(0.16, 0.12, 0.02, 4), Vector3(0, 2.42, 0), art.mat("iron"), n)
		"fence":
			for x: float in [-1.0, 1.0]:
				P.part(P.bx(Vector3(0.14, 1.0, 0.14)), Vector3(x, 0.5, 0), wood, n)
			for y: float in [0.4, 0.8]:
				P.part(P.bx(Vector3(2.1, 0.08, 0.06)), Vector3(0, y, 0), wood, n)
		"cow":
			# playtest HD-0: Quaternius' farm cow (CC0), grazing on a loop from its own start
			var cow: Node3D = (load(COW) as PackedScene).instantiate()
			cow.scale = Vector3.ONE * 0.27
			n.add_child(cow)
			var ap: AnimationPlayer = cow.find_children("*", "AnimationPlayer", true, false)[0]
			if ap.has_animation("Idle"):
				ap.get_animation("Idle").loop_mode = Animation.LOOP_LINEAR
				ap.play("Idle")
				ap.seek(seed_rng.randf() * ap.current_animation_length, true)
		"well":
			P.part(P.cy(0.65, 0.8, -1.0, 14), Vector3(0, 0.4, 0), stone, n)
			# playtest HD-0: water fills the shaft up to just under a raised stone lip
			var lip := TorusMesh.new()
			lip.inner_radius = 0.5
			lip.outer_radius = 0.66
			lip.rings = 24
			P.part(lip, Vector3(0, 0.84, 0), stone, n)
			var water_mat := P.flat(Color(0.2, 0.4, 0.52))
			water_mat.metallic = 0.4
			water_mat.roughness = 0.08
			var water := P.part(P.cy(0.56, 0.012, -1.0, 24), Vector3(0, 0.806, 0), water_mat, n)
			water.name = "Water"
			for x: float in [-0.6, 0.6]:
				P.part(P.bx(Vector3(0.12, 1.8, 0.12)), Vector3(x, 0.9, 0), wood, n)
			P.part(P.cy(0.06, 1.3), Vector3(0, 1.5, 0), wood, n, Vector3(0, 0, 90))
			var roof := PrismMesh.new()
			roof.size = Vector3(1.6, 0.6, 1.2)
			P.part(roof, Vector3(0, 2.1, 0), art.mat("roof_tiles", true, 1.0), n, Vector3(0, 90, 0))
			P.part(P.cy(0.12, 0.2), Vector3(0, 1.1, 0), wood, n)
		"cart":
			P.part(P.bx(Vector3(1.6, 0.1, 0.9)), Vector3(0, 0.6, 0), wood, n)
			for z: float in [-0.45, 0.45]:
				P.part(P.bx(Vector3(1.6, 0.35, 0.06)), Vector3(0, 0.8, z), wood, n)
				P.part(P.cy(0.4, 0.08, -1.0, 14), Vector3(0, 0.4, z + signf(z) * 0.08), wood, n, Vector3(90, 0, 0))
			for z: float in [-0.3, 0.3]:
				P.part(P.bx(Vector3(1.4, 0.06, 0.06)), Vector3(1.4, 0.55, z), wood, n, Vector3(0, 0, -10))
			P.part(P.sp(0.35, 0.5), Vector3(-0.3, 0.8, 0), art.mat("hay", true, 1.0), n)
		"crates":
			P.part(P.bx(Vector3(0.6, 0.6, 0.6)), Vector3(-0.3, 0.3, 0), wood, n)
			P.part(P.bx(Vector3(0.5, 0.5, 0.5)), Vector3(0.32, 0.25, 0.05), wood, n, Vector3(0, 12, 0))
			P.part(P.bx(Vector3(0.45, 0.45, 0.45)), Vector3(-0.25, 0.83, 0), wood, n, Vector3(0, -8, 0))
		"stump":
			P.part(P.cy(0.32, 0.45, 0.28), Vector3(0, 0.22, 0), art.mat("wall_log", true, 1.0), n)
			P.part(P.cy(0.27, 0.02), Vector3(0, 0.45, 0), P.flat(Color(0.75, 0.6, 0.4)), n)
		"rock_large", "rock_small":
			n.add_child(art.nature("Rock_Medium_%d" % seed_rng.randi_range(1, 3), Vector3.ZERO, 0.55 if id == "rock_large" else 0.32, seed_rng.randf() * TAU))
		"tomb":
			n.add_child(art.nature("tomb_%d" % seed_rng.randi_range(1, 2), Vector3.ZERO, 1.0, deg_to_rad(seed_rng.randf_range(-6, 6))))
		"trough":
			P.part(P.bx(Vector3(1.8, 0.45, 0.5)), Vector3(0, 0.22, 0), wood, n)
			P.part(P.bx(Vector3(1.65, 0.02, 0.36)), Vector3(0, 0.4, 0), P.flat(Color(0.25, 0.42, 0.55)), n)
		"garland":
			for x: float in [-2.0, 2.0]:
				P.part(P.cy(0.06, 2.6), Vector3(x, 1.3, 0), wood, n)
			var flags := [Color(0.85, 0.2, 0.2), Color(0.95, 0.8, 0.25), Color(0.25, 0.5, 0.85), Color(0.4, 0.7, 0.3)]
			for i in 11:
				var t := i / 10.0
				var y := 2.5 - sin(t * PI) * 0.45
				var flag := PrismMesh.new()
				flag.size = Vector3(0.24, 0.3, 0.02)
				P.part(flag, Vector3(-2.0 + t * 4.0, y - 0.15, 0), P.flat(flags[i % flags.size()]), n, Vector3(180, 0, 0))
		"dummy":
			var hay := art.mat("hay", true, 1.0)
			P.part(P.cy(0.07, 1.9), Vector3(0, 0.95, 0), wood, n)
			P.part(P.cy(0.05, 1.1), Vector3(0, 1.35, 0), wood, n, Vector3(0, 0, 90))
			P.part(P.cy(0.24, 0.75, 0.2), Vector3(0, 1.05, 0), hay, n)
			P.part(P.sp(0.18, 0.36), Vector3(0, 1.62, 0), hay, n)
			for x: float in [-0.55, 0.55]:
				P.part(P.sp(0.08, 0.16), Vector3(x, 1.35, 0), hay, n)
			P.part(P.bx(Vector3(0.5, 0.06, 0.5)), Vector3(0, 0.03, 0), wood, n)
	return n


## A loose piece of the zone data ({id, at, rot}) under `root`.
static func build_piece(p: Dictionary, root: Node3D, art: VillageArt, fx: Dictionary) -> void:
	var id := str(p.id)
	var at := Vector2(float(p.at[0]), float(p.at[1]))
	var rot := int(p.get("rot", 0))
	if id == "forge_shed":
		shed(at, root, art, fx)
		return
	if id == "bonfire":
		bonfire(Vector3(at.x, 0, at.y), root, art, fx)
		return
	var c := Village3D.piece_center(p)
	var pos := Vector3(c.x, 0, c.y)
	root.add_child(make(id, pos, rot, art))
	if id == "lantern_post":
		lamp(pos + Vector3(0, 2.2, 0.1), true, root, art, fx)


## A street lamp: the post (unless on_post) and its flickering light and glow.
static func lamp(pos: Vector3, on_post: bool, root: Node3D, art: VillageArt, fx: Dictionary) -> void:
	if not on_post:
		root.add_child(make("lantern_post", Vector3(pos.x, 0, pos.z), 0, art))
		pos.y = 2.2
	var l := OmniLight3D.new()
	l.light_color = Color(1.0, 0.72, 0.4)
	l.light_energy = 1.6
	l.omni_range = 5.5
	l.shadow_enabled = false
	l.position = pos
	l.add_to_group("lamp_light")
	root.add_child(l)
	fx.flicker.append([l, 1.6, fposmod(pos.x * 1.7 + pos.z * 0.9, 10.0)])
	var g := Sprite3D.new()
	g.texture = load(VillageArt.TEX % "glow")
	g.pixel_size = 0.035
	g.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	g.modulate = Color(1.5, 1.1, 0.6, 0.6)
	g.shaded = false
	g.position = pos
	g.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(g)


## The plaza bonfire: stones, logs, swaying flame cones, a light and sparks.
static func bonfire(pos: Vector3, root: Node3D, art: VillageArt, fx: Dictionary) -> void:
	var P := VillageArt
	var b := Node3D.new()
	b.position = pos
	root.add_child(b)
	var stone := art.mat("wall_stone", true, 1.0)
	for i in 10:
		var a := TAU * i / 10.0
		P.part(P.sp(0.2, 0.26), Vector3(cos(a) * 0.75, 0.1, sin(a) * 0.75), stone, b, Vector3(0, i * 37.0, 0))
	for i in 5:
		var a := TAU * i / 5.0
		P.part(P.cy(0.08, 1.2), Vector3(cos(a) * 0.22, 0.4, sin(a) * 0.22), art.mat("wall_log", true, 1.0), b,
			Vector3(rad_to_deg(sin(a)) * -0.5, 0, rad_to_deg(cos(a)) * 0.5))
	P.part(P.cy(0.5, 0.04), Vector3(0, 0.03, 0), P.flat(Color(1.0, 0.4, 0.1), 4.0), b)
	var flame_cols := [Color(1.0, 0.35, 0.08), Color(1.0, 0.6, 0.15), Color(1.0, 0.85, 0.4)]
	for f in 5:
		var big := f < 2
		var c: Color = flame_cols[mini(f, 2)]
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.albedo_color = Color(c.r, c.g, c.b, 0.85)
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.emission_enabled = true
		m.emission = c
		m.emission_energy_multiplier = 3.0
		var cone := CylinderMesh.new()
		cone.top_radius = 0.0
		cone.bottom_radius = 0.32 if big else 0.18
		cone.height = 1.1 if big else 0.7
		cone.radial_segments = 8
		var fl := MeshInstance3D.new()
		fl.mesh = cone
		fl.material_override = m
		fl.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var a := TAU * f / 5.0
		var off := Vector3.ZERO if f == 0 else Vector3(cos(a), 0, sin(a)) * 0.16
		fl.position = off + Vector3(0, 0.15 + cone.height / 2.0, 0)
		b.add_child(fl)
		fx.flames.append([fl, f * 1.3, fl.position.y - cone.height / 2.0, cone.height])
	var l := OmniLight3D.new()
	l.light_color = Color(1.0, 0.55, 0.22)
	l.light_energy = 4.0
	l.omni_range = 10.0
	l.shadow_enabled = true
	l.position = Vector3(0, 1.2, 0)
	b.add_child(l)
	fx.flicker.append([l, 4.0, 0.0])
	var em := CPUParticles3D.new()
	em.amount = 40
	em.lifetime = 2.2
	em.position = Vector3(0, 1.2, 0)
	em.direction = Vector3.UP
	em.spread = 18.0
	em.initial_velocity_min = 0.8
	em.initial_velocity_max = 1.8
	em.gravity = Vector3(0.3, 0.2, 0)
	em.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	em.emission_sphere_radius = 0.4
	var q := QuadMesh.new()
	q.size = Vector2(0.07, 0.07)
	var pm := StandardMaterial3D.new()
	pm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	pm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	pm.albedo_color = Color(2.5, 1.2, 0.4)
	q.material = pm
	em.mesh = q
	b.add_child(em)


## An open forge shed (4 × 3 m, corner at `at`): posts, thatch, an anvil and the glow of the fire.
static func shed(at: Vector2, root: Node3D, art: VillageArt, fx: Dictionary) -> void:
	var w := 4.0
	var d := 3.0
	var n := Node3D.new()
	n.position = Vector3(at.x + w / 2.0, 0, at.y + d / 2.0)
	root.add_child(n)
	for o: Vector3 in [Vector3(-1.8, 0, -1.3), Vector3(1.8, 0, -1.3), Vector3(-1.8, 0, 1.3), Vector3(1.8, 0, 1.3)]:
		VillageArt.part(VillageArt.bx(Vector3(0.25, 2.3, 0.25)), o + Vector3(0, 1.15, 0), art.mat("wood"), n)
	var pr := PrismMesh.new()
	pr.size = Vector3(d + 0.9, 1.2, w + 0.6)
	VillageArt.part(pr, Vector3(0, 2.9, 0), art.mat("roof_thatch"), n, Vector3(0, 90, 0))
	var steel := StandardMaterial3D.new()
	steel.albedo_color = Color(0.25, 0.25, 0.3)
	steel.metallic = 0.8
	steel.roughness = 0.35
	VillageArt.part(VillageArt.bx(Vector3(0.8, 0.6, 0.4)), Vector3(-0.6, 0.3, -0.3), steel, n)
	var forge := OmniLight3D.new()
	forge.light_color = Color(1.0, 0.45, 0.15)
	forge.light_energy = 2.5
	forge.omni_range = 6.0
	forge.position = Vector3(1.0, 0.8, -0.8)
	n.add_child(forge)
	fx.flicker.append([forge, 2.5, 3.0])
