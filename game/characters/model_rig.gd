class_name ModelRig
extends CharacterRig
## A rigged 3D character (Plan HD-0, from the prototype's HeroModel and NpcModel):
## assets/3d/models/<id>_rigged.glb played by its baked animations. The game's actions map to them
## (melee is a three-hit sword combo, dash a roll, die a fall that stays down; talk, nod and give for
## the villagers). A villager with a work animation (Brann at the forge) works facing the way it
## stood, stops and turns to the player who comes near, and goes back to its work when they leave.
## The animation player runs from update() so it is deterministic (tests, avatars).

const PATH := "res://assets/3d/models/%s_rigged.glb"
const BLEND := 0.12
const TURN_SPEED := 8.0
const NEAR := 3.5 # metres: closer than this a worker stops and waits for the player
const WALK_MIN_SPEED := 0.4 # m/s (below it, small corrections slide the drawn player)
const WALK_REF := 1.2 # m/s the Walk animation is made for
## A combo click this soon after the previous hit ends chains the next hit.
const COMBO_WINDOW := 0.6
## The hits of the basic melee combo: animation, its recovery when no further click comes, and the
## seconds before walking may cut it short (what play_action returns).
const COMBO := [
	{"anim": "Sword_Regular_A", "rec": "Sword_Regular_A_Rec", "free": 0.47},
	{"anim": "Sword_Regular_B", "rec": "Sword_Regular_B_Rec", "free": 0.57},
	{"anim": "Sword_Regular_C", "rec": "", "free": 0.85},
]
const LOOPS := ["Idle", "Walk", "Jog_Fwd", "Sword_Idle", "Idle_Talking", "TreeChopping"]
## Actions played once, then back to walking or standing.
const ONCE := {"dash": "Roll", "dodge": "Roll", "hurt": "Hit_Chest", "cast": "Sword_Attack",
	"cast_long": "Sword_Attack", "shoot": "Sword_Attack", "nod": "Yes", "give": "Interact"}
## Actions held until another one comes: falls that stay down, talking, working.
const HOLD := {"die": "Death01", "downed": "Death01", "lie": "Death01", "talk": "Idle_Talking", "work": "TreeChopping"}
const WORK := "TreeChopping"
const FALLBACK_ATTACK := "Sword_Attack" # any other attack of the hero (HD-1 gives them their own)

var model_id: String = ""
var body: Node3D
var anim: AnimationPlayer
## The local player (villagers): a worker stops and turns to them when they come near.
var player: Node3D
## At its post (it has a work animation and has not walked away yet).
var works: bool = false
var _tool: Node3D # the hammer: only in the hand while working
var _speed: float = 0.0
var _move_speed: float = 5.0
var _once: String = "" # a one-shot playing
var _hold: String = "" # a held animation (fallen, talking)
var _combo_i: int = -1
var _combo_end: float = -1000.0 # when the last combo hit ends (_time)
var _recovering: bool = false
var _near: bool = false
var _move_dir := Vector2.ZERO # world XZ it walks
var _yaw_goal: Variant = null # world yaw the body turns to; null: the way the rig faces
var _time: float = 0.0


static func create(id: String) -> ModelRig:
	var rig := ModelRig.new()
	rig.model_id = id
	rig._build()
	return rig


func _build() -> void:
	name = "ModelRig"
	body = (load(PATH % model_id) as PackedScene).instantiate()
	add_child(body)
	anim = body.find_children("*", "AnimationPlayer", true, false)[0]
	anim.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	for n: String in LOOPS:
		if anim.has_animation(n):
			anim.get_animation(n).loop_mode = Animation.LOOP_LINEAR
	anim.animation_finished.connect(_on_finished)
	var xray := model_id == "hero" # a silhouette where trees or walls hide the hero
	for mi: MeshInstance3D in body.find_children("*", "MeshInstance3D", true, false):
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		if not xray:
			continue
		for i in mi.mesh.get_surface_count():
			var mat := mi.get_active_material(i)
			if mat is BaseMaterial3D:
				mat = mat.duplicate()
				mat.stencil_mode = BaseMaterial3D.STENCIL_MODE_XRAY
				mat.stencil_color = Color(1.0, 0.85, 0.55, 0.5)
				mi.set_surface_override_material(i, mat)
	var tools := body.find_children("hammer*", "", true, false)
	_tool = tools[0] if not tools.is_empty() else null
	works = anim.has_animation(WORK)
	_blob_shadow()
	_base()


func set_moving_speed(speed_mps: float, move_speed: float) -> void:
	_speed = speed_mps
	_move_speed = maxf(move_speed, 0.01)
	if _speed >= WALK_MIN_SPEED:
		works = false # it left its post
		if _recovering: # walking cuts a recovery short
			_once = ""
			_recovering = false


## The body turns to where it walks (the hero walking away from the mouse does not moonwalk).
func set_moving_dir(dir: Vector2) -> void:
	_move_dir = dir.normalized()


func play_action(kind: String, combo: bool = false) -> float:
	if kind == "idle":
		_once = ""
		_hold = ""
		_recovering = false
		_base()
		return 0.0
	if HOLD.has(kind) and anim.has_animation(HOLD[kind]):
		_once = ""
		_hold = HOLD[kind]
		if kind in ["die", "downed", "lie"]:
			works = false
		_play(_hold)
		return anim.get_animation(_hold).length
	if kind == "melee" and anim.has_animation(COMBO[0].anim):
		var i := 0
		if combo and _combo_i >= 0 and _combo_i < COMBO.size() - 1 and _time <= _combo_end + COMBO_WINDOW:
			i = _combo_i + 1
		_combo_i = i
		_hold = ""
		_recovering = false
		_once = str(COMBO[i].anim)
		_combo_end = _time + anim.get_animation(_once).length
		_play(_once, 0.08)
		return float(COMBO[i].free)
	var name_once: String = ONCE.get(kind, FALLBACK_ATTACK if model_id == "hero" else "")
	if name_once == "" or not anim.has_animation(name_once):
		return 0.0
	_hold = ""
	_recovering = false
	_once = name_once
	_play(_once)
	return anim.get_animation(_once).length


func set_pose_now(kind: String) -> void:
	play_action(kind)
	if HOLD.has(kind) and anim.has_animation(HOLD[kind]):
		anim.seek(anim.get_animation(HOLD[kind]).length, true)


func current_action() -> String:
	if _once != "":
		return _once
	if _hold != "":
		return _hold
	return str(anim.assigned_animation)


func action_progress() -> float:
	if _once == "":
		return 0.0
	return clampf(anim.current_animation_position / maxf(anim.current_animation_length, 0.01), 0.0, 1.0)


func overhead_height() -> float:
	return 2.25


func update(delta: float) -> void:
	_time += delta
	_near = false
	if works and player != null and is_inside_tree() and player.is_inside_tree():
		var d := Vector2(player.global_position.x - global_position.x, player.global_position.z - global_position.z)
		_near = d.length() < NEAR
		_yaw_goal = atan2(d.x, d.y) if _near and _once == "" and _hold == "" else null
	elif not works:
		var walking := _speed >= WALK_MIN_SPEED and _once == "" and _hold == "" and _move_dir != Vector2.ZERO
		_yaw_goal = atan2(_move_dir.x, _move_dir.y) if walking else null
	if body != null and is_inside_tree():
		var goal := 0.0 if _yaw_goal == null else angle_difference(global_rotation.y, float(_yaw_goal))
		body.rotation.y = lerp_angle(body.rotation.y, goal, 1.0 - exp(-delta * TURN_SPEED))
	if _once == "" and _hold == "":
		_base()
	if _tool != null:
		_tool.visible = anim.assigned_animation == WORK
	anim.advance(delta)


## Walking, working at its post or standing.
func _base() -> void:
	var want := ""
	if _speed >= WALK_MIN_SPEED:
		want = "Jog_Fwd" if anim.has_animation("Jog_Fwd") else "Walk"
		anim.speed_scale = clampf(_speed / (_move_speed if want == "Jog_Fwd" else WALK_REF), 0.6, 1.6)
	else:
		anim.speed_scale = 1.0
		want = WORK if works and not _near else ("Sword_Idle" if anim.has_animation("Sword_Idle") else "Idle")
	if anim.assigned_animation != want:
		_play(want)


func _play(n: String, blend: float = BLEND) -> void:
	if n != "Jog_Fwd" and n != "Walk":
		anim.speed_scale = 1.0
	anim.play(n, blend)


func _on_finished(n: StringName) -> void:
	if str(n) != _once:
		return
	_once = ""
	if not _recovering and _combo_i >= 0 and str(n) == str(COMBO[_combo_i].anim) and str(COMBO[_combo_i].rec) != "" and _speed < WALK_MIN_SPEED:
		_recovering = true
		_once = str(COMBO[_combo_i].rec)
		_play(_once, 0.05)
		return
	_recovering = false
	_base()


func _blob_shadow() -> void:
	var shadow := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = Vector2(0.9, 0.6)
	q.orientation = PlaneMesh.FACE_Y
	shadow.mesh = q
	var m := StandardMaterial3D.new()
	m.albedo_texture = load("res://assets/3d/textures/glow.png")
	m.albedo_color = Color(0, 0, 0, 0.5)
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	shadow.material_override = m
	shadow.position.y = 0.02
	shadow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(shadow)
