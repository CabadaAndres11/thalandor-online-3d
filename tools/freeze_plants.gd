extends SceneTree
## Freezes the trees, bushes and rocks of a 3D zone into its JSON (Plan HD-0): the simulation and every
## client must see them in the same place. Run after changing a zone's scatter areas, then format it:
##   godot --headless --path . -s tools/freeze_plants.gd -- [zone_id=aldea]
##   node tools/json_format.mjs data/zones/<zone_id>.json


func _init() -> void:
	var args := OS.get_cmdline_user_args()
	var zone_id := args[0] if args.size() > 0 else "aldea"
	var path := "res://data/zones/%s.json" % zone_id
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(path))
	d.plants = []
	d.plants = Village3D.scatter_plants(Village3D.with_defs(d))
	var f := FileAccess.open(path, FileAccess.WRITE)
	f.store_string(JSON.stringify(d, "\t", false) + "\n")
	f.close()
	print("%s: %d plants" % [zone_id, (d.plants as Array).size()])
	quit()
