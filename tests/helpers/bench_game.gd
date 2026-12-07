extends SceneTree
## Frame time of the whole game (Main: UI, HUD, windows) on a new game in the 3D village, with its own
## save folder and settings (yours are not touched). Needs a window:
##   Godot --path . -s tests/helpers/bench_game.gd -- [--off=ui,zone,players,lights,grass,trees,shadows]
## Prints the ms per frame after the eve's opening has settled.

const N := 600
var main: Main
var f := 0
var t0 := 0
var off: Array = []
var quality := -1
var size := Vector2i(1280, 720)
var spot := Vector3.INF
var gpu := 0.0
var cpu := 0.0


func _initialize() -> void:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--off="):
			off = Array(a.trim_prefix("--off=").split(","))
		elif a.begins_with("--at="):
			var q := a.trim_prefix("--at=").split(",")
			spot = Vector3(float(q[0]), 0, float(q[1]))
		elif a.begins_with("--quality="):
			quality = int(a.trim_prefix("--quality="))
		elif a.begins_with("--size="):
			var p := a.trim_prefix("--size=").split("x")
			size = Vector2i(int(p[0]), int(p[1]))
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	DisplayServer.window_set_size(size)
	root.size = size
	var dir := "user://bench_chars"
	for file in DirAccess.get_files_at(dir) if DirAccess.dir_exists_absolute(dir) else PackedStringArray():
		DirAccess.remove_absolute(dir + "/" + file)
	main = Main.new()
	main.settings_path = "user://bench_settings.json"
	main.characters_dir = dir
	root.add_child(main)


func _process(_d: float) -> bool:
	f += 1
	if f == 5:
		main.settings.vsync = false
		main.settings.max_fps = 0
		if quality >= 0:
			main.settings.quality = quality
		main._start_new()
	if f == 560 and spot != Vector3.INF: # the hero stands there (host and own prediction)
		var g0: GameSession = main.game
		var me := g0.client.my_id
		g0.host.world_of(me).players[me].position = spot
		g0.client._predicted.position = spot
	if f == 600:
		DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
		_apply_off()
		var g: GameSession = main.game
		print("BENCH cutscene=%s zone=%s" % [g.cutscene != null, g.map.zone_id])
	if f == 600:
		RenderingServer.viewport_set_measure_render_time(root.get_viewport_rid(), true)
	if f > 640:
		gpu += RenderingServer.viewport_get_measured_render_time_gpu(root.get_viewport_rid())
		cpu += RenderingServer.viewport_get_measured_render_time_cpu(root.get_viewport_rid())
	if f == 640:
		t0 = Time.get_ticks_usec()
	if f == 640 + N:
		var ms := (Time.get_ticks_usec() - t0) / 1000.0 / N
		print("BENCH at=%s q=%d %s off=%s  %.2f ms (%.1f fps)  gpu %.2f  rcpu %.2f  draws %d  objects %d  prims %d" % [main.game.client.render_state(main.game.client.my_id).position, main.settings.quality, root.size, off, ms, 1000.0 / ms, gpu / N, cpu / N,
			Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME), Performance.get_monitor(Performance.RENDER_TOTAL_OBJECTS_IN_FRAME), Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)])
		return true
	return false


func _apply_off() -> void:
	var g: GameSession = main.game
	if "ui" in off:
		main._ui.visible = false
		main._ui.process_mode = Node.PROCESS_MODE_DISABLED
	if "zone" in off:
		g.zone_view.visible = false
	if "players" in off:
		g._avatar_root.visible = false
	if "faders" in off:
		g.zone_view.faders.clear()
	if "ring" in off:
		for n: Node in g.zone_view.get_children():
			if n.has_meta("kind"):
				(n as Node3D).visible = false
	if "grass" in off:
		for n: Node in g.zone_view.find_children("*", "MultiMeshInstance3D", true, false):
			(n as Node3D).visible = false
	if "trees" in off:
		for n: Node in g.zone_view.get_children():
			if n.scene_file_path.contains("/nature/") and not n.scene_file_path.contains("Grass"):
				(n as Node3D).visible = false
	if "shadows" in off:
		for l: Node in g.zone_view.find_children("*", "Light3D", true, false):
			(l as Light3D).shadow_enabled = false
	if "env" in off:
		for n: Node in g.zone_view.find_children("*", "WorldEnvironment", true, false):
			(n as WorldEnvironment).environment = null
			(n as WorldEnvironment).camera_attributes = null
	for n: Node in g.zone_view.find_children("*", "WorldEnvironment", true, false):
		var env := (n as WorldEnvironment).environment
		if env == null:
			continue
		if "glow" in off:
			env.glow_enabled = false
		if "fog" in off:
			env.fog_enabled = false
		if "adj" in off:
			env.adjustment_enabled = false
		if "sky" in off:
			env.background_mode = Environment.BG_COLOR
			env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
		if "dof" in off:
			(n as WorldEnvironment).camera_attributes = null
	if "lights" in off:
		for l: Node in g.zone_view.find_children("*", "OmniLight3D", true, false):
			(l as Light3D).visible = false
