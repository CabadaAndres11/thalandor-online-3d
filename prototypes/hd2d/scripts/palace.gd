extends Node3D
## Throne room of the palace, to compare pixel-art and code-generated HD materials indoors.
## Pass "hd" after "--" on the command line for the HD materials.

const PX := 1.0 / 16.0
const W := 20.0
const D := 22.0

var hd := OS.get_cmdline_user_args().has("hd")
var rng := RandomNumberGenerator.new()
var flicker: Array = []
var fires: Array = []  # [sprite frames]
var player: Actor
var camera: Camera3D


func _ready() -> void:
	rng.seed = 3
	_environment()
	_room()
	_props()
	_characters()


# ---------------------------------------------------------------- helpers

func _tex(name: String) -> Texture2D:
	var dir := "res://art/hd/palace/" if hd else "res://art/palace/"
	var img := Image.load_from_file(ProjectSettings.globalize_path(dir + name + ".png"))
	if hd:
		img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


func _mat(name: String, triplanar := true, scale := 0.5) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_texture = _tex(name)
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC if hd else BaseMaterial3D.TEXTURE_FILTER_NEAREST
	if hd:
		m.normal_enabled = true
		m.normal_texture = _tex(name + "_n")
	if triplanar:
		m.uv1_triplanar = true
		m.uv1_world_triplanar = true
		m.uv1_scale = Vector3.ONE * scale
	return m


func _box(size: Vector3, pos: Vector3, mat: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	mi.mesh = bm
	mi.position = pos
	mi.material_override = mat
	add_child(mi)
	return mi


func _quad(size: Vector2, pos: Vector3, mat: Material, flat := false) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = size
	if flat:
		q.orientation = PlaneMesh.FACE_Y
	mi.mesh = q
	mi.position = pos
	mi.material_override = mat
	add_child(mi)
	return mi


func _sprite(file: String, pos: Vector3, scale := 1.0, billboard := false) -> Sprite3D:
	var s := Sprite3D.new()
	s.texture = load("res://art/%s.png" % file)
	s.pixel_size = PX * scale
	s.offset = Vector2(0, s.texture.get_height() / 2.0)
	s.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	s.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	s.shaded = true
	if billboard:
		s.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	s.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	s.position = pos
	add_child(s)
	return s


# ---------------------------------------------------------------- scene

func _environment() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.02, 0.02, 0.05)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.4, 0.5, 0.9)
	env.ambient_light_energy = 0.5
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure = 1.0
	env.glow_enabled = true
	env.glow_intensity = 1.0
	env.glow_bloom = 0.15
	env.glow_hdr_threshold = 0.8
	env.ssao_enabled = true
	env.ssao_intensity = 2.0
	env.volumetric_fog_enabled = true
	env.volumetric_fog_density = 0.008
	env.volumetric_fog_albedo = Color(1.0, 0.85, 0.7)
	env.adjustment_enabled = true
	env.adjustment_saturation = 1.25
	env.adjustment_contrast = 1.1
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	# warm sunset light through the window, from behind the throne
	var sun := DirectionalLight3D.new()
	sun.light_color = Color(1.0, 0.62, 0.35)
	sun.light_energy = 0.5
	sun.rotation_degrees = Vector3(-40, 180, 0)
	sun.shadow_enabled = true
	sun.light_volumetric_fog_energy = 0.6
	add_child(sun)
	camera = Camera3D.new()
	camera.fov = 42.0
	camera.position = Vector3(W / 2.0, 10.0, D + 2.5)
	var attrs := CameraAttributesPractical.new()
	attrs.dof_blur_far_enabled = true
	attrs.dof_blur_far_distance = 22.0
	attrs.dof_blur_far_transition = 8.0
	attrs.dof_blur_near_enabled = true
	attrs.dof_blur_near_distance = 8.0
	attrs.dof_blur_near_transition = 4.0
	attrs.dof_blur_amount = 0.12
	camera.attributes = attrs
	add_child(camera)
	camera.look_at(Vector3(W / 2.0, 1.2, 9.0))


func _room() -> void:
	var marble := _mat("marble")
	marble.roughness = 0.25
	marble.metallic_specular = 0.8
	_box(Vector3(W, 0.2, D), Vector3(W / 2.0, -0.1, D / 2.0), marble)
	var wall := _mat("wall")
	_box(Vector3(W, 9, 0.6), Vector3(W / 2.0, 4.5, -0.3), wall)
	_box(Vector3(0.6, 9, D), Vector3(-0.3, 4.5, D / 2.0), wall)
	_box(Vector3(0.6, 9, D), Vector3(W + 0.3, 4.5, D / 2.0), wall)
	var gold := _mat("gold", true, 1.0)
	gold.metallic = 0.9
	gold.roughness = 0.3
	for y in [0.9, 8.2]:
		_box(Vector3(W, 0.25, 0.15), Vector3(W / 2.0, y, 0.05), gold)
		_box(Vector3(0.15, 0.25, D), Vector3(0.05, y, D / 2.0), gold)
		_box(Vector3(0.15, 0.25, D), Vector3(W - 0.05, y, D / 2.0), gold)
	# window with the sunset behind the throne
	var sky := StandardMaterial3D.new()
	sky.albedo_texture = _tex("sky")
	sky.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	sky.albedo_color = Color(1.6, 1.4, 1.2)
	sky.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR if hd else BaseMaterial3D.TEXTURE_FILTER_NEAREST
	_quad(Vector2(3, 5), Vector3(W / 2.0, 4.3, 0.02), sky)
	for x in [W / 2.0 - 1.6, W / 2.0 + 1.6]:
		_box(Vector3(0.25, 5.4, 0.3), Vector3(x, 4.3, 0.1), gold)
	_box(Vector3(3.5, 0.3, 0.3), Vector3(W / 2.0, 7.0, 0.1), gold)
	var window_light := OmniLight3D.new()
	window_light.light_color = Color(1.0, 0.7, 0.4)
	window_light.light_energy = 1.8
	window_light.omni_range = 9.0
	window_light.position = Vector3(W / 2.0, 4.5, 1.2)
	add_child(window_light)
	# curtains and banners
	var curtain := _mat("curtain", false)
	curtain.uv1_scale = Vector3(1.5, 1, 1)
	for x in [W / 2.0 - 2.8, W / 2.0 + 2.8, 2.6, W - 2.6]:
		_quad(Vector2(2.2, 7.6), Vector3(x, 4.6, 0.12), curtain)
	var banner := _mat("banner", false)
	banner.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	for x in [5.6, W - 5.6]:
		_quad(Vector2(1.5, 4), Vector3(x, 5.0, 0.1), banner)
	# carpet down the aisle and the dais
	var carpet := _mat("carpet", false)
	_quad(Vector2(6, 16), Vector3(W / 2.0, 0.01, 13.0), carpet, true)
	var dais := _box(Vector3(8, 0.45, 4), Vector3(W / 2.0, 0.225, 3.0), marble)
	dais.material_override = marble
	_box(Vector3(8.3, 0.12, 4.3), Vector3(W / 2.0, 0.06, 3.0), gold)
	# columns with gold capitals
	var column := _mat("column", false)
	column.uv1_scale = Vector3(3, 4, 1)
	for z in [4.0, 10.0, 16.0]:
		for x in [3.2, W - 3.2]:
			var mi := MeshInstance3D.new()
			var cm := CylinderMesh.new()
			cm.top_radius = 0.45
			cm.bottom_radius = 0.5
			cm.height = 8.0
			mi.mesh = cm
			mi.position = Vector3(x, 4.0, z)
			mi.material_override = column
			add_child(mi)
			_box(Vector3(1.3, 0.4, 1.3), Vector3(x, 8.0, z), gold)
			_box(Vector3(1.3, 0.3, 1.3), Vector3(x, 0.15, z), gold)


func _brazier(pos: Vector3) -> void:
	_sprite("brazier", pos, 1.3, true)
	var frames: Array = []
	for f in 3:
		var s := _sprite("bonfire_%d" % f, pos + Vector3(0, 1.4, 0.05), 0.75, true)
		s.shaded = false
		s.modulate = Color(2.0, 1.5, 1.1)
		s.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		s.visible = f == 0
		frames.append(s)
	fires.append(frames)
	var l := OmniLight3D.new()
	l.light_color = Color(1.0, 0.55, 0.25)
	l.light_energy = 2.6
	l.omni_range = 8.0
	l.shadow_enabled = true
	l.light_volumetric_fog_energy = 2.0
	l.position = pos + Vector3(0, 2.2, 0.3)
	add_child(l)
	flicker.append([l, 2.6, rng.randf() * 10.0])
	var em := CPUParticles3D.new()
	em.amount = 24
	em.lifetime = 1.6
	em.position = pos + Vector3(0, 2.0, 0)
	em.direction = Vector3.UP
	em.spread = 20.0
	em.initial_velocity_min = 0.6
	em.initial_velocity_max = 1.4
	em.gravity = Vector3(0, 0.3, 0)
	var q := QuadMesh.new()
	q.size = Vector2(0.06, 0.06)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	m.albedo_color = Color(3, 1.4, 0.4)
	q.material = m
	em.mesh = q
	add_child(em)


func _props() -> void:
	_sprite("throne", Vector3(W / 2.0, 0.45, 1.6), 1.4)
	for p in [Vector3(6.2, 0, 7.0), Vector3(W - 6.2, 0, 7.0), Vector3(4.6, 0, 2.4), Vector3(W - 4.6, 0, 2.4)]:
		_brazier(p)
	for z in [7.0, 13.0, 19.0]:
		_sprite("statue", Vector3(1.6, 0, z), 1.5, true)
		_sprite("statue", Vector3(W - 1.6, 0, z), 1.5, true).flip_h = true
	for x in [7.0, 13.0, 3.0, W - 3.0]:
		_sprite("plant", Vector3(x, 0.45 if absf(x - W / 2.0) < 4.0 else 0.0, 1.0), 1.1)


func _actor(sheet: String, pos: Vector3, facing: Vector2) -> Actor:
	var a := Actor.new()
	add_child(a)
	a.setup(sheet)
	a.position = pos
	a.facing = facing
	return a


func _characters() -> void:
	_actor("rey", Vector3(W / 2.0, 0.45, 2.3), Vector2(0, 1))
	_actor("guardia", Vector3(7.6, 0, 5.6), Vector2(0, 1))
	_actor("guardia", Vector3(W - 7.6, 0, 5.6), Vector2(0, 1))
	_actor("oriel", Vector3(5.4, 0, 9.5), Vector2(1, 0))
	_actor("maren", Vector3(W - 5.4, 0, 9.5), Vector2(-1, 0))
	player = _actor("player", Vector3(W / 2.0, 0, 14.5), Vector2(0, -1))
	_actor("mira", Vector3(W / 2.0 - 1.6, 0, 15.6), Vector2(0, -1))
	_actor("brann", Vector3(W / 2.0 + 1.6, 0, 15.6), Vector2(0, -1))


func _process(delta: float) -> void:
	var t := Time.get_ticks_msec() / 1000.0
	for f in flicker:
		f[0].light_energy = f[1] * (0.82 + 0.1 * sin(t * 9.0 + f[2]) + 0.08 * sin(t * 23.0 + f[2] * 2.0))
	var k := int(t * 8.0) % 3
	for frames in fires:
		for i in frames.size():
			frames[i].visible = i == k
	var v := Vector3.ZERO
	if Input.is_physical_key_pressed(KEY_W): v.z -= 1
	if Input.is_physical_key_pressed(KEY_S): v.z += 1
	if Input.is_physical_key_pressed(KEY_A): v.x -= 1
	if Input.is_physical_key_pressed(KEY_D): v.x += 1
	player.moving = v != Vector3.ZERO
	if player.moving:
		v = v.normalized()
		player.facing = Vector2(v.x, v.z)
		player.position += v * 4.5 * delta
		player.position.x = clampf(player.position.x, 4.5, W - 4.5)
		player.position.z = clampf(player.position.z, 5.6, D - 0.5)
