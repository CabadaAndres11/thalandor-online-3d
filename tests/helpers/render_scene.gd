extends SceneTree
## A frame of a cutscene played in a 3D zone (Plan HD-0; needs a window):
##   Godot --path . -s tests/helpers/render_scene.gd -- --scene=prologo_fiesta --t=6 [--zone=aldea] [--variant=vispera] [--out=D:/x.png]
## Builds the zone, plays the scene to second t with its actors (the hero for the player) and saves
## the picture (default user://render/scene_<scene>_<t>.png).

var _frames := 0
var _out := ""
var _player: CutscenePlayer
var _t := 0.0


func _initialize() -> void:
	var zone := "aldea"
	var variant := "vispera"
	var scene := "prologo_colina"
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--zone="):
			zone = arg.trim_prefix("--zone=")
		elif arg.begins_with("--variant="):
			variant = arg.trim_prefix("--variant=")
		elif arg.begins_with("--scene="):
			scene = arg.trim_prefix("--scene=")
		elif arg.begins_with("--t="):
			_t = float(arg.trim_prefix("--t="))
		elif arg.begins_with("--out="):
			_out = arg.trim_prefix("--out=")
	if _out == "":
		_out = "user://render/scene_%s_%s.png" % [scene, str(_t)]
	root.size = Vector2i(1280, 720)
	var layout := ZoneLayout.load_variant(zone, variant)
	var view := ZoneView3D.new()
	root.add_child(view)
	for step: Callable in view.build_steps(layout, GraphicsQuality.HIGH):
		step.call()
	view.set_scene_focus(true)
	var cam := Camera3D.new()
	root.add_child(cam)
	cam.current = true
	var data: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/cutscenes/%s.json" % scene))
	_player = CutscenePlayer.new()
	root.add_child(_player)
	_player.play(data, {"camera": cam, "half": 0.0, "ground": func(x: float, z: float) -> float: return layout.height_at(x, z),
		"actor_factory": func(spec: Dictionary) -> Node3D:
			if spec.has("npc"):
				var npc := NpcAvatar.new()
				npc.setup(str(spec.npc), Vector3.ZERO, 0.0)
				if npc.rig is ModelRig:
					(npc.rig as ModelRig).works = false
				return npc
			var holder := CutsceneActor.new()
			holder.set_rig(ModelRig.create("hero"))
			return holder})
	_player.advance(_t)
	for l: Node in root.find_children("*", "Label3D", true, false): # the game hides names in scenes
		(l as Label3D).visible = false


func _process(_delta: float) -> bool:
	_frames += 1
	if _frames == 40:
		DirAccess.make_dir_recursive_absolute(_out.get_base_dir())
		root.get_texture().get_image().save_png(_out)
		print("saved ", ProjectSettings.globalize_path(_out))
		return true
	return false
