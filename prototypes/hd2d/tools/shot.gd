extends SceneTree
## Renders the prototype and saves a screenshot:
## godot --path . -s tools/shot.gd -- <out_dir> [hd] [palacio]

var frames := 0
var main: Node3D


func _initialize() -> void:
	var palace := OS.get_cmdline_user_args().has("palacio")
	main = load("res://palace.tscn" if palace else "res://main.tscn").instantiate()
	root.add_child(main)


func _process(_delta: float) -> bool:
	frames += 1
	var args := OS.get_cmdline_user_args()
	var out: String = args[0]
	var tag := ("palacio_" if args.has("palacio") else "aldea_") + ("hd" if args.has("hd") else "pixel")
	if frames == 5 and not args.has("palacio"):
		main.player.position = Vector3(45, 0, 47.5)
	if frames == 90:
		root.get_texture().get_image().save_png("%s/%s.png" % [out, tag])
		return true
	return false
