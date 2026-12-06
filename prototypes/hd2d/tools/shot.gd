extends SceneTree
## Renders the prototype and saves screenshots:
## godot --path . -s tools/shot.gd -- <out_dir> [hd] [palacio] [vistas]
## "vistas" saves one picture per view of the village (plaza, forge inside, church, ranch, hill...);
## naming views after it ("vistas plaza lobo") saves only those.

const VIEWS := {
	"plaza": Vector3(44, 0, 39), "forja_dentro": Vector3(31, 0, 27.5), "casa_mira_dentro": Vector3(52.5, 0, 27.5),
	"iglesia": Vector3(65.5, 0, 50), "iglesia_dentro": Vector3(65.5, 0, 44), "rancho": Vector3(16, 0, 44),
	"colina": Vector3(31, 0, 13), "lobo": Vector3(72, 0, 12), "goblin": Vector3(44, 0, 10), "puente": Vector3(40, 0, 55), "panaderia_dentro": Vector3(52, 0, 44.5),
	"brann_cerca": Vector3(33.4, 0, 25.6), "puerta_mira": Vector3(52.5, 0, 33.5), "puerta_mira_abierta": Vector3(52.5, 0, 30.4),
}

var frames := 0
var main: Node3D
var queue: Array = []


func _initialize() -> void:
	var palace := OS.get_cmdline_user_args().has("palacio")
	main = load("res://palace.tscn" if palace else "res://main.tscn").instantiate()
	root.add_child(main)
	if OS.get_cmdline_user_args().has("vistas"):
		queue = VIEWS.keys()
		var only := VIEWS.keys().filter(func(k): return OS.get_cmdline_user_args().has(k))
		if not only.is_empty():
			queue = only


func _process(_delta: float) -> bool:
	frames += 1
	var args := OS.get_cmdline_user_args()
	var out: String = args[0]
	var mode := "hd" if args.has("hd") else "pixel"
	if not queue.is_empty():
		var k: String = queue[0]
		if frames % 60 == 5:
			main.player.position = VIEWS[k]
			main.camera.position = main.player.position + main.CAM_OFFSET
		if frames % 60 == 0:
			root.get_texture().get_image().save_png("%s/aldea_%s_%s.png" % [out, k, mode])
			queue.pop_front()
			return queue.is_empty()
		return false
	if frames == 90:
		var tag := ("palacio_" if args.has("palacio") else "aldea_") + mode
		root.get_texture().get_image().save_png("%s/%s.png" % [out, tag])
		return true
	return false
