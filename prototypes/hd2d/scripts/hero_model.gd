class_name HeroModel
extends Node3D
## The rigged hero (art/models/hero_rigged.glb, made by tools/blender/rig_character.py) driven by its
## baked animations: idle, jog, a three-hit sword combo with recoveries. What main.gd uses: facing, moving, attack_t, face_towards(), play_once(), busy().

const MODEL := "res://art/models/hero_rigged.glb"
const TURN_SPEED := 12.0
const BLEND := 0.12
const IDLE := "Idle"
const MOVE := "Jog_Fwd"
const LOOPS := ["Idle", "Walk", "Jog_Fwd", "Sword_Idle"]  # Godot drops the "_Loop" suffix on import
## Combo hits in order: animation, recovery played when no further click comes ("" if the hit has its
## own), time from which moving or clicking may cut it short, and the window [from, to] of the swing
## in which the hero steps forward and the moment the blade lands (seconds, measured from the hand
## speed of each animation).
const COMBO := [
	{"anim": "Sword_Regular_A", "rec": "Sword_Regular_A_Rec", "free": 99.0, "step": [0.12, 0.32], "impact": 0.24},
	{"anim": "Sword_Regular_B", "rec": "Sword_Regular_B_Rec", "free": 99.0, "step": [0.15, 0.32], "impact": 0.25},
	{"anim": "Sword_Regular_C", "rec": "", "free": 0.85, "step": [0.5, 0.72], "impact": 0.63},
]

## Emitted when the blade of a combo hit lands (main.gd resolves what it strikes).
signal struck
const STEP := 0.3  # metres stepped forward in each swing

var facing := Vector2(0, 1)
var moving := false
## main.gd sets this on each click (and it counts down to lock movement): each raise is one hit.
var attack_t := 0.0:
	set(v):
		if v > attack_t:
			_attack_pressed()
		attack_t = v

var body: Node3D  # turns to face the walking direction
var anim: AnimationPlayer
var combo_i := -1  # index of the hit playing or recovering, -1 when free
var recovering := false
var queued := false
var once := ""  # other one-shot animation (hit, roll...)
var hit_t := 0.0  # time into the hit playing


func _ready() -> void:
	body = (load(MODEL) as PackedScene).instantiate()
	add_child(body)
	anim = body.find_children("*", "AnimationPlayer", true, false)[0]
	for n in LOOPS:
		if anim.has_animation(n):
			anim.get_animation(n).loop_mode = Animation.LOOP_LINEAR
	anim.animation_finished.connect(_on_finished)
	for mi in body.find_children("*", "MeshInstance3D", true, false):
		var m := mi as MeshInstance3D
		m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		for i in m.mesh.get_surface_count():
			var mat := m.get_active_material(i)
			if mat is BaseMaterial3D:  # x-ray silhouette where trees or walls hide the hero
				mat = mat.duplicate()
				mat.stencil_mode = BaseMaterial3D.STENCIL_MODE_XRAY
				mat.stencil_color = Color(1.0, 0.85, 0.55, 0.5)
				m.set_surface_override_material(i, mat)
	_blob_shadow()
	anim.play(IDLE)


func face_towards(p: Vector3) -> void:
	var d := Vector2(p.x - position.x, p.z - position.z)
	if d.length() > 0.01:
		facing = d.normalized()


func play_once(name: String) -> void:
	if anim.has_animation(name):
		once = name
		combo_i = -1
		anim.play(name, BLEND)


## True while an attack or another one-shot holds the hero in place (main.gd stops walking).
func busy() -> bool:
	return once != "" or (combo_i >= 0 and not _cuttable())


## The recovery, or the settled end of a hit with its own recovery, can be cut by moving or clicking.
func _cuttable() -> bool:
	return recovering or (combo_i >= 0 and hit_t >= float(COMBO[combo_i].free))


## Ground speed of the short forward step during the swing (main.gd moves the hero by it).
func step_velocity() -> Vector3:
	if combo_i < 0 or recovering:
		return Vector3.ZERO
	var w: Array = COMBO[combo_i].step
	if hit_t < float(w[0]) or hit_t > float(w[1]):
		return Vector3.ZERO
	return Vector3(facing.x, 0, facing.y) * STEP / (float(w[1]) - float(w[0]))


func _attack_pressed() -> void:
	if combo_i < 0:
		_hit(0)
	elif _cuttable():
		_hit((combo_i + 1) % COMBO.size())  # a click during the recovery chains the next hit
	else:
		queued = true  # mid-swing: chain when this one ends


func _hit(i: int) -> void:
	combo_i = i
	recovering = false
	queued = false
	once = ""
	hit_t = 0.0
	anim.play(COMBO[i].anim, 0.08)


func _on_finished(name: StringName) -> void:
	if name == once:
		once = ""
		_base()
		return
	if combo_i < 0:
		return
	if not recovering and name == COMBO[combo_i].anim:
		if queued and combo_i + 1 < COMBO.size():
			_hit(combo_i + 1)
		elif COMBO[combo_i].rec != "":
			recovering = true
			anim.play(COMBO[combo_i].rec, 0.05)
		else:
			combo_i = -1
			_base()
	elif recovering:
		combo_i = -1
		recovering = false
		_base()


## Idle or jog, following the movement.
func _base() -> void:
	var want := MOVE if moving else IDLE
	if anim.current_animation != want:
		anim.play(want, BLEND)


func _process(delta: float) -> void:
	attack_t = maxf(0.0, attack_t - delta)
	var goal := atan2(facing.x, facing.y)
	body.rotation.y = lerp_angle(body.rotation.y, goal, 1.0 - exp(-delta * TURN_SPEED))
	hit_t += delta
	if combo_i >= 0 and not recovering:
		var at := float(COMBO[combo_i].impact)
		if hit_t - delta < at and hit_t >= at:
			struck.emit()
	if busy():
		return
	# moving cuts a recovery short and goes straight into the run
	if combo_i >= 0 and _cuttable() and moving:
		combo_i = -1
		recovering = false
	if combo_i < 0:
		_base()


func _blob_shadow() -> void:
	var shadow := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = Vector2(0.9, 0.6)
	q.orientation = PlaneMesh.FACE_Y
	shadow.mesh = q
	var m := StandardMaterial3D.new()
	m.albedo_texture = load("res://art/glow.png")
	m.albedo_color = Color(0, 0, 0, 0.5)
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	shadow.material_override = m
	shadow.position.y = 0.02
	shadow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(shadow)
