class_name ZoneView3D
extends ZoneView
## Draws a 3D zone (Plan HD-0, "style": "3d", the village of the prototype prototypes/hd2d): ground on
## its hills, walk-in buildings with furniture and doors, lamps, the bonfire, plants and the dusk
## light. It answers what GameSession asks of a ZoneView. Every frame it flickers the lights, sways
## the flames, opens the doors someone comes near (actors_root's children), fades the houses and
## trees that hide the player and lifts the cut (roof and south wall) of the house they are in.

const DOOR_NEAR := 2.2 # metres from the door at which it opens
const DOOR_OPEN := 100.0 # degrees it swings inwards

## The nodes whose children open doors (players, NPCs, walkers): GameSession's avatar root.
var actors_root: Node3D
var data: Dictionary = {}
var art := VillageArt.new()
var fx := {"flicker": [], "flames": []}
var houses: Array = []
var doors: Array = []
var faders: Array = []
var _player := Vector3(-1000, 0, -1000)
var _time := 0.0
var _attrs: CameraAttributesPractical


func build_steps(p_layout: ZoneLayout, quality_level: int = GraphicsQuality.MEDIUM) -> Array[Callable]:
	layout = p_layout
	data = layout.data3d
	quality = GraphicsQuality.clamp_level(quality_level)
	ambience_id = Ambience.resolve_id(layout.ambience)
	var steps: Array[Callable] = [
		func() -> void: GroundBuilder.build_terrain(data, self, art),
		func() -> void:
			for p: Dictionary in data.get("pieces", []):
				PropBuilder.build_piece(p, self, art, fx),
	]
	for b: Dictionary in data.get("buildings", []):
		steps.append(func() -> void: BuildingBuilder.build(b, data, self, art, fx, houses, doors))
	steps.append(func() -> void:
		for t: Array in data.get("torches", []):
			PropBuilder.lamp(Vector3(float(t[0]), 0, float(t[1])), false, self, art, fx))
	steps.append(func() -> void: PlantBuilder.build(data, self, art, faders))
	steps.append(func() -> void: GroundBuilder.build_grass(data, self, 0.5 if quality <= GraphicsQuality.LOW else 1.0))
	steps.append(_settle_on_terrain)
	steps.append(_apply_lighting)
	return steps


## Lifts everything built on flat ground onto the hills (the terrain is already at its height).
func _settle_on_terrain() -> void:
	for c: Node in get_children():
		if c is Node3D and not c.has_meta("terrain") and not (c is DirectionalLight3D or c is WorldEnvironment):
			(c as Node3D).position.y += Village3D.height_at(data, (c as Node3D).position.x, (c as Node3D).position.z)


## The dusk light of the prototype: warm low sun, sky, fog, bloom and ambient occlusion.
func _apply_lighting() -> void:
	if _sun == null:
		_sun = DirectionalLight3D.new()
		_sun.name = "Sun"
		add_child(_sun)
	_sun.light_color = Color(1.0, 0.76, 0.52)
	_sun.light_energy = 1.2
	_sun.rotation_degrees = Vector3(-32, 48, 0)
	_sun.shadow_enabled = quality >= GraphicsQuality.LOW
	_sun.shadow_blur = 1.5
	_sun.directional_shadow_max_distance = 30.0
	_sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	if _world_env == null:
		_world_env = WorldEnvironment.new()
		_world_env.name = "Environment"
		add_child(_world_env)
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color(0.32, 0.42, 0.68)
	sky_mat.sky_horizon_color = Color(1.0, 0.66, 0.42)
	sky_mat.ground_horizon_color = Color(0.85, 0.55, 0.38)
	sky_mat.ground_bottom_color = Color(0.2, 0.16, 0.14)
	sky_mat.sun_angle_max = 30.0
	var sky := Sky.new()
	sky.sky_material = sky_mat
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.42
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure = 0.88
	env.glow_enabled = true
	env.glow_intensity = 0.6
	env.glow_bloom = 0.12
	env.glow_hdr_threshold = 0.85
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SOFTLIGHT
	env.ssao_enabled = quality >= GraphicsQuality.MEDIUM
	env.ssao_radius = 1.2
	env.ssao_intensity = 1.6
	env.fog_enabled = true
	env.fog_light_color = Color(0.95, 0.68, 0.5)
	env.fog_density = 0.006
	env.fog_sky_affect = 0.4
	env.adjustment_enabled = true
	env.adjustment_saturation = 1.2
	env.adjustment_contrast = 1.12
	_world_env.environment = env
	var attrs := CameraAttributesPractical.new() # the tilt-shift look of the prototype
	_attrs = attrs
	attrs.dof_blur_far_enabled = quality >= GraphicsQuality.MEDIUM
	attrs.dof_blur_far_distance = 21.0
	attrs.dof_blur_far_transition = 9.0
	attrs.dof_blur_near_enabled = quality >= GraphicsQuality.MEDIUM
	attrs.dof_blur_near_distance = 9.0
	attrs.dof_blur_near_transition = 4.0
	attrs.dof_blur_amount = 0.14
	_world_env.camera_attributes = attrs


## A cutscene's close shots (Plan HD-0): no near blur and a farther far blur while it plays.
func set_scene_focus(on: bool) -> void:
	if _attrs == null:
		return
	_attrs.dof_blur_near_enabled = not on and quality >= GraphicsQuality.MEDIUM
	_attrs.dof_blur_far_distance = 30.0 if on else 21.0


## One light set for now: the ambience stays the dusk (other ambiences come with their stretch).
func set_ambience(id: String) -> bool:
	if not id in Ambience.ids():
		return false
	ambience_id = id
	return true


func follow(pos: Vector3) -> void:
	_player = pos


## The houses fade themselves (_process): nothing to open from outside.
func occluders(_cam_pos: Vector3, _target: Vector3) -> Array:
	return []


func open_houses(_indices: Array) -> void:
	pass


func show_gates(_log: QuestLog) -> void:
	pass


func show_story_pieces(_log: QuestLog, _quests: QuestDB) -> void:
	pass


## Ground height under (x, z).
func height_under(x: float, z: float) -> float:
	return Village3D.height_at(data, x, z)


func _process(delta: float) -> void:
	_time += delta
	var t := _time
	for f: Array in fx.flicker:
		(f[0] as OmniLight3D).light_energy = float(f[1]) * (0.82 + 0.1 * sin(t * 9.0 + float(f[2])) + 0.08 * sin(t * 23.0 + float(f[2]) * 2.0))
	for f: Array in fx.flames: # [mesh, phase, base y, height]
		var k := 1.0 + 0.22 * sin(t * 9.0 + float(f[1])) + 0.1 * sin(t * 21.0 + float(f[1]) * 3.0)
		var fl: MeshInstance3D = f[0]
		fl.scale = Vector3(1.0 - 0.1 * (k - 1.0), k, 1.0 - 0.1 * (k - 1.0))
		fl.position.y = float(f[2]) + float(f[3]) * k / 2.0
		fl.rotation.z = 0.08 * sin(t * 5.0 + float(f[1]))
	_update_doors(delta)
	_update_houses(delta)
	_update_faders(delta)


func _update_doors(delta: float) -> void:
	var actors: Array = actors_root.get_children() if actors_root != null else []
	for dr: Array in doors:
		var c: Vector3 = dr[3]
		var someone := false
		for a: Node in actors:
			if a is Node3D and (a as Node3D).visible and Vector2((a as Node3D).position.x - c.x, (a as Node3D).position.z - c.z).length() < DOOR_NEAR:
				someone = true
				break
		dr[2] = move_toward(float(dr[2]), 1.0 if someone else 0.0, delta * 2.5)
		(dr[0] as Node3D).rotation_degrees.y = float(dr[1]) + DOOR_OPEN * smoothstep(0.0, 1.0, float(dr[2]))


## Houses between the camera (south, above) and the player turn see-through; the roof and the south
## wall of the one the player is in vanish.
func _update_houses(delta: float) -> void:
	var pp := Vector2(_player.x, _player.z)
	for h: Dictionary in houses:
		var r: Rect2 = h.rect
		var inside: bool = (h.inner as Rect2).has_point(pp)
		var hides := not inside and r.position.y > pp.y - 1.0 and r.position.y < pp.y + 12.0 and pp.x > r.position.x - 2.0 and pp.x < r.end.x + 2.0
		var goal := 0.3 if hides else 1.0
		var cut_goal := 0.0 if inside else goal
		if absf(float(h.a) - goal) > 0.001:
			h.a = move_toward(float(h.a), goal, delta * 3.5)
			_fade(h.body, float(h.a))
		if absf(float(h.ca) - cut_goal) > 0.001:
			h.ca = move_toward(float(h.ca), cut_goal, delta * 5.0)
			_fade(h.cut, float(h.ca))
			for n: Node3D in h.nodes:
				n.visible = float(h.ca) > 0.01


## True while the player stands inside house `index` (its cut is lifted).
func house_open(index: int) -> bool:
	return index >= 0 and index < houses.size() and float(houses[index].ca) < 0.5


static func _fade(mats: Array, alpha: float) -> void:
	for m: BaseMaterial3D in mats:
		m.albedo_color.a = alpha
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA if alpha < 0.99 else BaseMaterial3D.TRANSPARENCY_DISABLED


## Trees and bushes between the camera and the player fade so the player stays visible.
func _update_faders(delta: float) -> void:
	for f: Array in faders:
		var n: Node3D = f[0]
		var dz := n.position.z - _player.z
		var hides := dz > 0.2 and dz < 7.0 and absf(n.position.x - _player.x) < float(f[2])
		var goal := 0.7 if hides else 0.0
		if absf(float(f[3]) - goal) < 0.001:
			continue
		var was := float(f[3])
		f[3] = move_toward(was, goal, delta * 3.0)
		for m: MeshInstance3D in f[1]:
			if was == 0.0: # alpha-scissor materials cannot fade: blended copies while faded
				for i in m.mesh.get_surface_count():
					m.set_surface_override_material(i, _blended(m.mesh.surface_get_material(i)))
			m.transparency = float(f[3])
			if float(f[3]) == 0.0:
				for i in m.mesh.get_surface_count():
					m.set_surface_override_material(i, null)


var _blend_cache: Dictionary = {}


func _blended(m: Material) -> Material:
	if not m is BaseMaterial3D:
		return m
	var key := m.get_instance_id()
	if not _blend_cache.has(key):
		var b := (m as BaseMaterial3D).duplicate() as BaseMaterial3D
		b.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_DEPTH_PRE_PASS
		_blend_cache[key] = b
	return _blend_cache[key]
