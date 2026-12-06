class_name CharacterRig
extends Node3D
## What the avatars and the cutscenes ask of a character's body (Plan HD-0): the voxel HumanRig and
## the rigged 3D ModelRig both answer it. Defaults do nothing.

## Updated by its own _process; the avatars turn it off and call update() themselves.
var auto_update: bool = true


## Walks at this ground speed (`move_speed` is the normal walking speed).
func set_moving_speed(_speed_mps: float, _move_speed: float) -> void:
	pass


## The world direction it walks (XZ), for bodies that turn to it (ModelRig).
func set_moving_dir(_dir: Vector2) -> void:
	pass


## Starts an action ("melee", "dash", "die", "talk"...; "idle" cancels it). Returns its seconds.
## combo: a basic melee attack, which chains its swings.
func play_action(_kind: String, _combo: bool = false) -> float:
	return 0.0


## Puts the body in a pose at once, already finished ("lie", "die", "kneel").
func set_pose_now(_kind: String) -> void:
	pass


func current_action() -> String:
	return "idle"


## How far the current action has gone (0 to 1).
func action_progress() -> float:
	return 0.0


func update(_delta: float) -> void:
	pass


## Height for the name over the head.
func overhead_height() -> float:
	return 2.25


func set_bow_charging(_on: bool) -> void:
	pass


## [hand, tip] of the weapon in that hand, in global space ([] without one: no slash trail).
func weapon_points(_side: String = "right") -> Array:
	return []


## The hands whose weapons swing in the current attack.
func combo_hands() -> Array:
	return ["right"]


func _process(delta: float) -> void:
	if auto_update:
		update(delta)
