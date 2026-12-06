extends SceneTree
## A picture of a 3D zone from any camera (needs a window), with an optional stand-in by a door:
##   Godot --path . -s tests/helpers/render_view3d.gd -- --at=19,3,44 --look=12,1,41.5 [--zone=aldea] [--variant=vispera] [--actor=13,41.5] [--name=x]
## --actor puts an invisible walker there (it opens the doors near it). Saves user://render/view3d_<name>.png,
## or a JPG where --out says (--out=res://assets/ui/loading/aldea_1.jpg: the loading screens).

var _frames := 0
var _name := "view"
var _out := ""


func _initialize() -> void:
	var zone := "aldea"
	var variant := "vispera"
	var at := Vector3(44, 8, 50)
	var look := Vector3(44, 0, 38)
	var actor: Variant = null
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--zone="):
			zone = arg.trim_prefix("--zone=")
		elif arg.begins_with("--variant="):
			variant = arg.trim_prefix("--variant=")
		elif arg.begins_with("--at="):
			at = _vec3(arg.trim_prefix("--at="))
		elif arg.begins_with("--look="):
			look = _vec3(arg.trim_prefix("--look="))
		elif arg.begins_with("--actor="):
			var p := arg.trim_prefix("--actor=").split(",")
			actor = Vector3(float(p[0]), 0, float(p[1]))
		elif arg.begins_with("--out="):
			_out = arg.trim_prefix("--out=")
		elif arg.begins_with("--name="):
			_name = arg.trim_prefix("--name=")
	root.size = Vector2i(1280, 720)
	var layout := ZoneLayout.load_variant(zone, variant)
	var view := ZoneView3D.new()
	var actors := Node3D.new()
	root.add_child(actors)
	view.actors_root = actors
	root.add_child(view)
	for step: Callable in view.build_steps(layout, GraphicsQuality.HIGH):
		step.call()
	view.set_scene_focus(true)
	if actor != null:
		var a := Node3D.new()
		a.position = actor
		actors.add_child(a)
	var cam := Camera3D.new()
	cam.look_at_from_position(at, look) # works before the node is in the tree
	root.add_child(cam)
	cam.current = true


func _vec3(s: String) -> Vector3:
	var p := s.split(",")
	return Vector3(float(p[0]), float(p[1]), float(p[2]))


func _process(_delta: float) -> bool:
	_frames += 1
	if _frames == 60:
		var out := "user://render/view3d_%s.png" % _name if _out == "" else _out
		DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(out.get_base_dir()))
		var img := root.get_texture().get_image()
		if out.ends_with(".jpg"):
			img.save_jpg(ProjectSettings.globalize_path(out), 0.88)
		else:
			img.save_png(out)
		print("saved ", ProjectSettings.globalize_path(out))
		return true
	return false
