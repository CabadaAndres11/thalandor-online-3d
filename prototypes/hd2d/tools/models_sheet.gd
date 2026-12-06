extends SceneTree
## Contact sheet of the code-built characters (plan HD-B): one row per model, columns = front idle,
## side idle, walk, attack and hit, frozen at a telling moment.
## godot --path . -s tools/models_sheet.gd -- <out_dir>

const COLS := [["idle", 0.0, 0.0, ""], ["idle", 0.0, 90.0, ""], ["walk", 0.0, 90.0, ""], ["idle", 0.0, 35.0, "attack"],
	["idle", 0.0, 90.0, "hit"]]
const ONCE_T := {"attack": [0.14, 0.27], "hit": [0.08, 0.08]}

var frames := 0


func _initialize() -> void:
	var w := Node3D.new()
	root.add_child(w)
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_COLOR
	env.environment.background_color = Color(0.78, 0.8, 0.84)
	env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.environment.ambient_light_color = Color(0.75, 0.75, 0.8)
	env.environment.ambient_light_energy = 0.6
	w.add_child(env)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-50, 30, 0)
	sun.shadow_enabled = true
	w.add_child(sun)
	var floor := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(40, 40)
	floor.mesh = pm
	var fm := StandardMaterial3D.new()
	fm.albedo_color = Color(0.62, 0.66, 0.58)
	floor.material_override = fm
	w.add_child(floor)
	var models := Rig.load_json("res://data/models.json")
	var anims := Rig.load_json("res://data/anims.json")
	var ids: Array = models.models.keys()
	for row in ids.size():
		for col in COLS.size():
			var c: Array = COLS[col]
			var r := Rig.new()
			w.add_child(r)
			r.setup(ids[row], models, anims)
			r.position = Vector3((col - 2) * 1.6, 0, (row - 1) * 1.7)
			r.moving = c[0] == "walk"
			r.base_name = c[0]
			var once: String = c[3]
			if once != "":
				r.once_name = once
				r.once_t = ONCE_T[once][0 if ids[row] != "wolf" else 1]
			r.base_t = 0.0
			r._process(0.0)
			r.body.rotation.y = deg_to_rad(c[2])
			r._sync_skeleton()
			r.frozen = true
	var cam := Camera3D.new()
	cam.fov = 40 if not OS.get_cmdline_user_args().has("cerca") else 12
	w.add_child(cam)
	if OS.get_cmdline_user_args().has("cerca"):
		cam.look_at_from_position(Vector3(-3.2, 2.6, 6.0), Vector3(-3.2, 1.1, -1.7))
	else:
		cam.look_at_from_position(Vector3(0, 3.6, 8.2), Vector3(0, 0.55, 0))


func _process(_delta: float) -> bool:
	frames += 1
	if frames == 20:
		var out: String = OS.get_cmdline_user_args()[0]
		root.get_texture().get_image().save_png("%s/modelos_%s.png" % [out, "cerca" if OS.get_cmdline_user_args().has("cerca") else "lamina"])
		return true
	return false
