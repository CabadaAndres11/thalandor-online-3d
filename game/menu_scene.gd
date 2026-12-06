class_name MenuScene
extends Node3D
## The black sun altar behind the menus (Plan 7): ruins at night, cultists chanting around
## the altar, braziers and a red glow. Built from data (data/scenes/title_altar.json); the
## title only moves its camera (set_shot). Playtest HD-0: all 3D, the pieces built by code with
## the village's textures and the rigged Meshy cultist.

const DEFAULT_PATH := "res://data/scenes/title_altar.json"
const CULTIST := "res://assets/3d/models/cultist_rigged.glb"
const CHANT := "Spell_Simple_Idle" # Godot drops the "_Loop" of the file and loops it
const SHOT_BLEND_S := 1.0

var camera: Camera3D
var hero: HumanRig
var cultists: Array[Node3D] = []
var _art := VillageArt.new()
var _flames: Array = [] # [mesh, phase]
var lights: Array[OmniLight3D] = []

var _data: Dictionary = {}
var _quality: int = GraphicsQuality.MEDIUM
var _world_env: WorldEnvironment
var _sun: DirectionalLight3D
var _particles: GPUParticles3D
var _light_energy: Dictionary = {} # OmniLight3D -> base energy (the flickering ones)
var _time: float = 0.0
var _shot: Dictionary = {}
var _from := Transform3D.IDENTITY
var _blend: float = 1.0


func build(path: String = DEFAULT_PATH) -> void:
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
	_data = parsed if parsed is Dictionary else {}
	_add_ground()
	for p: Dictionary in _data.get("props", []):
		_add_prop(p)
	_add_cultists()
	for l: Dictionary in _data.get("lights", []):
		_add_light(l)
	var fill := OmniLight3D.new() # a cold fill so the cultists are not black shapes
	fill.position = Vector3(0, 5.0, 1.0)
	fill.light_color = Color("#8fa6d6")
	fill.light_energy = 2.2
	fill.omni_range = 16.0
	add_child(fill)
	camera = Camera3D.new()
	camera.name = "Camera"
	camera.fov = 38
	add_child(camera)
	_apply_ambience()
	set_shot("title", true)


## Moves the camera to a shot of the data ("title" orbits the altar), in SHOT_BLEND_S.
func set_shot(id: String, instant: bool = false) -> void:
	_shot = (_data.get("shots", {}) as Dictionary).get(id, {})
	if camera == null:
		return
	_from = camera.transform
	_blend = 1.0 if instant else 0.0
	_place_camera(0.0)


## The character standing in front of the altar ({} = nobody). Returns it.
func show_character(look: Dictionary) -> HumanRig:
	var turn := 0.0 # a new look keeps the way the player turned the character
	if hero != null:
		turn = hero.rotation.y
		remove_child(hero)
		hero.free()
		hero = null
	if look.is_empty():
		return null
	hero = HumanRig.build(look)
	var spot: Array = _data.get("hero_spot", [0, 0, 0])
	hero.position = _vec(spot)
	hero.rotation.y = turn
	add_child(hero)
	return hero


func set_quality(q: int) -> void:
	_quality = GraphicsQuality.clamp_level(q)
	_apply_ambience()
	for l: OmniLight3D in lights:
		l.shadow_enabled = _quality == GraphicsQuality.HIGH


func _process(delta: float) -> void:
	_time += delta
	for l: OmniLight3D in _light_energy:
		l.light_energy = float(_light_energy[l]) * Torch.flicker(_time, l.position.x)
	for f: Array in _flames:
		(f[0] as Node3D).scale = Vector3.ONE * (1.0 + 0.12 * sin(_time * 9.0 + float(f[1])))
	_place_camera(delta)


func _place_camera(delta: float) -> void:
	if camera == null or _shot.is_empty():
		return
	var target: Transform3D
	if _shot.has("orbit"):
		var o: Dictionary = _shot.orbit
		var a := _time / maxf(float(o.get("period_s", 60.0)), 1.0) * TAU
		var c := _vec(o.get("center", [0, 0, 0]))
		var r := float(o.get("radius", 7.0))
		var pos := c + Vector3(sin(a) * r, float(o.get("height", 3.0)) - c.y, cos(a) * r)
		target = Transform3D.IDENTITY.translated(pos).looking_at(c, Vector3.UP)
	else:
		target = Transform3D.IDENTITY.translated(_vec(_shot.get("pos", [0, 2, 8]))).looking_at(_vec(_shot.get("look", [0, 1, 0])), Vector3.UP)
	_blend = minf(1.0, _blend + delta / SHOT_BLEND_S)
	var k := _blend * _blend * (3.0 - 2.0 * _blend) # smoothstep
	camera.transform = _from.interpolate_with(target, k) if _blend < 1.0 else target


func _add_ground() -> void:
	var ground := MeshInstance3D.new()
	ground.name = "Ground"
	var plane := PlaneMesh.new()
	plane.size = Vector2(80, 80)
	var mat := _art.mat("dirt", true, 0.35)
	mat.albedo_color = Color(str(_data.get("ground", "#1b1916"))).lightened(0.25)
	plane.material = mat
	ground.mesh = plane
	ground.position.y = -0.01
	add_child(ground)


func _add_prop(p: Dictionary) -> void:
	var id := str(p.get("id", ""))
	var pivot := Node3D.new()
	pivot.name = id
	pivot.position = _vec(p.get("pos", [0, 0, 0]))
	pivot.rotation_degrees.y = float(p.get("rot", 0.0))
	var P := VillageArt
	var stone := _art.mat("forge_stone", true, 0.6)
	var dark := P.flat(Color(0.05, 0.04, 0.045))
	var iron := _art.mat("iron")
	var rng := RandomNumberGenerator.new()
	rng.seed = hash(id + str(pivot.position))
	match id:
		"dais": # the round stone floor of the ruin, two steps high
			P.part(P.cy(4.6, 0.16, -1.0, 40), Vector3(0, 0.08, 0), _art.mat("cobble", true, 0.45), pivot)
			P.part(P.cy(2.2, 0.12, -1.0, 32), Vector3(0, 0.22, 0), stone, pivot)
		"altar_sun": # a stone block and, behind it, the black sun with its red crown
			P.part(P.bx(Vector3(1.9, 0.85, 1.0)), Vector3(0, 0.7, 0), stone, pivot)
			P.part(P.bx(Vector3(2.1, 0.12, 1.15)), Vector3(0, 1.18, 0), stone, pivot)
			P.part(P.bx(Vector3(1.4, 0.03, 0.5)), Vector3(0, 1.255, 0.1), _art.mat("cloth_red", true, 1.0), pivot)
			P.part(P.cy(0.18, 2.0), Vector3(0, 1.2, -0.75), stone, pivot)
			P.part(P.cy(1.05, 0.12, -1.0, 32), Vector3(0, 2.55, -0.75), dark, pivot, Vector3(90, 0, 0))
			var ring := TorusMesh.new()
			ring.inner_radius = 1.05
			ring.outer_radius = 1.2
			ring.rings = 32
			P.part(ring, Vector3(0, 2.55, -0.75), P.flat(Color(0.9, 0.12, 0.05), 4.0), pivot, Vector3(90, 0, 0))
			for i in 12: # the black rays
				var a := TAU * i / 12.0
				var ray := P.part(P.bx(Vector3(0.1, 0.5, 0.06)), Vector3(sin(a) * 1.45, 2.55 + cos(a) * 1.45, -0.78), dark, pivot)
				ray.rotation.z = -a
		"candles":
			for i in 5:
				var h := rng.randf_range(0.15, 0.4)
				var at := Vector3(rng.randf_range(-0.35, 0.35), 0, rng.randf_range(-0.25, 0.25))
				P.part(P.cy(0.045, h), at + Vector3(0, h / 2.0, 0), P.flat(Color(0.85, 0.8, 0.7)), pivot)
				var f := P.part(P.sp(0.035, 0.09), at + Vector3(0, h + 0.05, 0), P.flat(Color(1.0, 0.7, 0.3), 5.0), pivot)
				_flames.append([f, rng.randf() * TAU])
		"brazier": # an iron bowl on three legs, burning
			for i in 3:
				var a := TAU * i / 3.0
				P.part(P.bx(Vector3(0.06, 0.95, 0.06)), Vector3(sin(a) * 0.28, 0.45, cos(a) * 0.28), iron, pivot, Vector3(cos(a) * 12.0, 0, -sin(a) * 12.0))
			P.part(P.cy(0.45, 0.25, 0.3, 16), Vector3(0, 0.98, 0), iron, pivot)
			P.part(P.cy(0.38, 0.04, -1.0, 16), Vector3(0, 1.1, 0), P.flat(Color(1.0, 0.35, 0.08), 3.0), pivot)
			for i in 3:
				var f := P.part(P.sp(0.22 - i * 0.05, 0.55 - i * 0.1), Vector3(rng.randf_range(-0.1, 0.1), 1.3 + i * 0.12, rng.randf_range(-0.1, 0.1)),
					P.flat(Color(1.0, 0.55 - i * 0.15, 0.15), 4.0), pivot)
				_flames.append([f, rng.randf() * TAU])
		"column_broken": # a ruined column with its broken drum lying by it
			var h := rng.randf_range(1.4, 3.2)
			P.part(P.bx(Vector3(1.0, 0.3, 1.0)), Vector3(0, 0.15, 0), stone, pivot)
			P.part(P.cy(0.36, h, 0.33, 14), Vector3(0, 0.3 + h / 2.0, 0), stone, pivot)
			P.part(P.cy(0.36, 0.7, -1.0, 14), Vector3(0.9, 0.36, 0.4), stone, pivot, Vector3(0, 0, 96))
		_:
			push_error("MenuScene: unknown prop " + id)
			return
	add_child(pivot)


## The cultists in a ring around the altar, facing it, chanting out of step.
func _add_cultists() -> void:
	var ring: Dictionary = _data.get("ring", {})
	var center := _vec(ring.get("center", [0, 0, 0]))
	var radius := float(ring.get("radius", 2.5))
	var rng := RandomNumberGenerator.new()
	rng.seed = 7
	var scene := load(CULTIST) as PackedScene
	for c: Dictionary in _data.get("cultists", []):
		var model: Node3D = scene.instantiate()
		var a := deg_to_rad(float(c.get("angle", 0.0)))
		model.position = center + Vector3(sin(a), 0.2, cos(a)) * Vector3(radius, 1, radius)
		model.rotation.y = a + PI # facing the centre
		model.scale *= float(c.get("scale", 1.0))
		add_child(model)
		var ap: AnimationPlayer = model.find_children("*", "AnimationPlayer", true, false)[0]
		ap.get_animation(CHANT).loop_mode = Animation.LOOP_LINEAR
		ap.play(CHANT)
		ap.seek(rng.randf() * ap.current_animation_length, true) # each one in its own breath
		cultists.append(model)


func _add_light(l: Dictionary) -> void:
	var light := OmniLight3D.new()
	light.position = _vec(l.get("pos", [0, 1, 0]))
	light.light_color = Color(str(l.get("color", "#ffffff")))
	light.light_energy = float(l.get("energy", 1.0))
	light.omni_range = float(l.get("range", 6.0))
	light.omni_attenuation = 1.2
	light.light_volumetric_fog_energy = 0.0
	add_child(light)
	lights.append(light)
	if bool(l.get("flicker", false)):
		_light_energy[light] = light.light_energy


func _apply_ambience() -> void:
	var a := Ambience.load_id(str(_data.get("ambience", Ambience.DEFAULT_ID)))
	if _sun == null:
		_sun = DirectionalLight3D.new()
		_sun.name = "Moon"
		add_child(_sun)
	AmbienceBuilder.configure_sun(_sun, a, _quality)
	if _world_env == null:
		_world_env = WorldEnvironment.new()
		_world_env.name = "Environment"
		add_child(_world_env)
	_world_env.environment = AmbienceBuilder.make_environment(a, _quality)
	_world_env.camera_attributes = AmbienceBuilder.camera_attributes(a, _quality)
	if _particles != null:
		remove_child(_particles)
		_particles.free()
	_particles = AmbienceBuilder.make_particles(a, _quality)
	if _particles != null:
		_particles.position = Vector3(0, 0, 1.5)
		add_child(_particles)


static func _vec(a: Variant) -> Vector3:
	if a is Array and (a as Array).size() >= 3:
		return Vector3(float(a[0]), float(a[1]), float(a[2]))
	return Vector3.ZERO
