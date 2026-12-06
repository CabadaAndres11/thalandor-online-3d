extends SceneTree
## Renders the palace prototype and saves a screenshot (the village moved to the game, Plan HD-0):
## godot --path . -s tools/shot.gd -- <out_dir> [hd]

var frames := 0
var main: Node3D


func _initialize() -> void:
	main = load("res://palace.tscn").instantiate()
	root.add_child(main)


func _process(_delta: float) -> bool:
	frames += 1
	var args := OS.get_cmdline_user_args()
	var out: String = args[0]
	var mode := "hd" if args.has("hd") else "pixel"
	if frames == 90:
		var tag := "palacio_" + mode
		root.get_texture().get_image().save_png("%s/%s.png" % [out, tag])
		return true
	return false
