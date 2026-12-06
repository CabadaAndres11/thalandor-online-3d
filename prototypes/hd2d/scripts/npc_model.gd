class_name NpcModel
extends Node3D
## A rigged villager (art/models/<id>_rigged.glb, made by tools/blender/rig_character.py). main.gd
## moves it (facing, moving, face_towards, talking, play_once). It picks its own
## animation: walking, talking while its line is on screen, a one-shot (nod, handing over), working
## at its post until it first walks away, idle otherwise. A worker stops when the hero comes close and
## turns to them, then turns back to its work (the way it faced at the start) when they leave.

const TURN_SPEED := 8.0
const BLEND := 0.2
const NEAR := 3.5  # metres: closer than this a worker stops and waits for the hero
const WALK := "Walk"  # Godot drops the "_Loop" suffix on import
const TALK := "Idle_Talking"
const IDLE := "Idle"
const WORK := "TreeChopping"  # hammering at the forge
const LOOPS := ["Idle", "Walk", "Idle_Talking", "TreeChopping"]

var id := ""
var facing := Vector2(0, 1)
var moving := false
var talking := false
var player: Node3D  # set by main.gd, to notice the hero coming close
var body: Node3D
var anim: AnimationPlayer
var tool_mesh: Node3D  # the hammer: only in the hand while working
var works := true  # at its post until it first walks somewhere else
var post_facing := Vector2.ZERO  # the way it faces its work, taken on the first frame (main.gd sets facing after setup)
var once := ""


func setup(npc_id: String) -> void:
	id = npc_id
	body = (load("res://art/models/%s_rigged.glb" % id) as PackedScene).instantiate()
	add_child(body)
	anim = body.find_children("*", "AnimationPlayer", true, false)[0]
	for n in LOOPS:
		if anim.has_animation(n):
			anim.get_animation(n).loop_mode = Animation.LOOP_LINEAR
	anim.animation_finished.connect(func(n: StringName): if n == once: once = "")
	for mi in body.find_children("*", "MeshInstance3D", true, false):
		(mi as MeshInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	var tools := body.find_children("hammer*", "", true, false)
	tool_mesh = tools[0] if tools.size() > 0 else null
	works = anim.has_animation(WORK)
	anim.play(WORK if works else IDLE)


func face_towards(p: Vector3) -> void:
	var d := Vector2(p.x - position.x, p.z - position.z)
	if d.length() > 0.01:
		facing = d.normalized()


func play_once(name: String) -> void:
	if anim.has_animation(name):
		once = name
		anim.play(name, BLEND)


func _process(delta: float) -> void:
	var goal := atan2(facing.x, facing.y)
	body.rotation.y = lerp_angle(body.rotation.y, goal, 1.0 - exp(-delta * TURN_SPEED))
	if moving:
		works = false
		once = ""
	if works and post_facing == Vector2.ZERO:
		post_facing = facing
	var near := player != null and Vector2(player.position.x - position.x, player.position.z - position.z).length() < NEAR
	if works and not talking and once == "":
		if near:
			face_towards(player.position)
		else:
			facing = post_facing
	var want := WALK if moving else TALK if talking else once if once != "" else WORK if (works and not near) else IDLE
	if not anim.has_animation(want):  # generic villagers have no work animation
		want = IDLE
	if tool_mesh:
		tool_mesh.visible = want == WORK
	if anim.current_animation != want:
		anim.play(want, BLEND)
