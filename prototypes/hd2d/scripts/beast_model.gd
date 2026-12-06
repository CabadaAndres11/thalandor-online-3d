class_name BeastModel
extends Node3D
## A rigged monster from a pack (art/models/<id>_rigged.glb: the wolf keeps its own animations, the
## goblin takes the library ones through tools/blender/rig_character.py) with the surface main.gd uses
## for beasts: facing, moving, face_towards(), play_once("attack" | "hit"), busy().

const TURN_SPEED := 10.0
const BLEND := 0.15
## Our action -> the model's animation (Godot drops the "_Loop" suffix on import).
const ANIMS := {
	"wolf": {"idle": "idle", "walk": "trot", "attack": "claw_attack", "hit": "damage", "death": "stunned"},
	"goblin": {"idle": "Idle", "walk": "Walk", "attack": "Sword_Regular_A", "hit": "Hit_Chest", "death": "Death01"},
}

var id := ""
var facing := Vector2(0, 1)
var moving := false
var body: Node3D
var anim: AnimationPlayer
var names: Dictionary
var once := ""


func setup(beast_id: String) -> void:
	id = beast_id
	names = ANIMS[id]
	body = (load("res://art/models/%s_rigged.glb" % id) as PackedScene).instantiate()
	add_child(body)
	anim = body.find_children("*", "AnimationPlayer", true, false)[0]
	for n in [names.idle, names.walk]:
		anim.get_animation(n).loop_mode = Animation.LOOP_LINEAR
	anim.animation_finished.connect(func(n: StringName): if n == once: once = "")
	for mi in body.find_children("*", "MeshInstance3D", true, false):
		(mi as MeshInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	anim.play(names.idle)


func face_towards(p: Vector3) -> void:
	var d := Vector2(p.x - position.x, p.z - position.z)
	if d.length() > 0.01:
		facing = d.normalized()


func play_once(what: String) -> void:
	if names.has(what):
		once = names[what]
		anim.play(once, 0.08)


func busy() -> bool:
	return once != ""


func _process(delta: float) -> void:
	var goal := atan2(facing.x, facing.y)
	body.rotation.y = lerp_angle(body.rotation.y, goal, 1.0 - exp(-delta * TURN_SPEED))
	if once != "":
		return
	var want: String = names.walk if moving else names.idle
	if anim.current_animation != want:
		anim.play(want, BLEND)
