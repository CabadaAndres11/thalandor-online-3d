class_name GroundBuilder
extends RefCounted
## The ground of a 3D zone (Plan HD-0, from the prototype): the terrain lifted on its hills, painted by
## a splat mask (grass, dirt, cobbles), the forest floor beyond the edge, water, bridges and grass
## clumps in MultiMesh chunks. Every node it makes is marked "terrain" (already at its height).

const GRASS_CELL := 8.0 # chunk size: each chunk is one MultiMesh, culled on its own
## [model, count, scale min, scale max, model height]
const GRASS_KINDS := [["Grass_Common_Short", 9000, 0.3, 0.45, 1.3], ["Grass_Wispy_Short", 2600, 0.4, 0.6, 1.0], ["Flower_3_Group", 220, 0.25, 0.35, 0.0]]
const GRASS_SEED := 7


static func build_terrain(d: Dictionary, root: Node3D, art: VillageArt) -> void:
	var size := Vector2(float(d.size[0]), float(d.size[1]))
	var mi := MeshInstance3D.new()
	mi.position = Vector3(size.x / 2.0, 0, size.y / 2.0)
	mi.mesh = terrain_mesh(d, size, mi.position, 0.5)
	var sm := ShaderMaterial.new()
	sm.shader = load("res://game/village/ground_hd.gdshader")
	for t: String in ["grass", "dirt", "cobble"]:
		sm.set_shader_parameter(t + "_t", load(VillageArt.TEX % t))
		sm.set_shader_parameter(t + "_n", load(VillageArt.TEX % (t + "_n")))
	sm.set_shader_parameter("splat", load(VillageArt.TEX % "splat"))
	# the splat mask was drawn for the old 68 m village (the river cut off, playtest HD-0)
	var splat: Array = d.get("splat_size", d.size)
	sm.set_shader_parameter("map_size", Vector2(float(splat[0]), float(splat[1])))
	mi.material_override = sm
	_terrain(mi, root)
	var outer := MeshInstance3D.new() # wide forest floor beyond the map edge
	var om := PlaneMesh.new()
	om.size = Vector2(240, 240)
	outer.mesh = om
	outer.position = mi.position + Vector3(0, -0.02, 0)
	var omat := StandardMaterial3D.new()
	omat.albedo_color = Color(0.22, 0.4, 0.2)
	outer.material_override = omat
	_terrain(outer, root)
	for a: Dictionary in d.get("areas", []):
		if str(a.kind) == "bridge":
			_bridge(a.area, root, art)
		if str(a.kind) != "water":
			continue
		var r: Array = a.area
		var w := MeshInstance3D.new()
		var wm := PlaneMesh.new()
		wm.size = Vector2(float(r[2]) - 0.6, float(r[3]) - 0.6)
		w.mesh = wm
		w.position = Vector3(float(r[0]) + float(r[2]) / 2.0, 0.03, float(r[1]) + float(r[3]) / 2.0)
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(0.22, 0.42, 0.55, 0.82)
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		mat.metallic = 0.4
		mat.roughness = 0.08
		w.material_override = mat
		_terrain(w, root)


static func _terrain(n: Node3D, root: Node3D) -> void:
	n.set_meta("terrain", true)
	root.add_child(n)


static func _bridge(r: Array, root: Node3D, art: VillageArt) -> void:
	var wood := art.mat("wood")
	var deck := BuildingBuilder._box(Vector3(float(r[2]), 0.2, float(r[3])), Vector3(float(r[0]) + float(r[2]) / 2.0, 0.1, float(r[1]) + float(r[3]) / 2.0), wood, root)
	deck.set_meta("terrain", true)
	for k: float in [0.15, float(r[2]) - 0.15]:
		var rail := BuildingBuilder._box(Vector3(0.15, 0.8, float(r[3])), Vector3(float(r[0]) + k, 0.5, float(r[1]) + float(r[3]) / 2.0), wood, root)
		rail.set_meta("terrain", true)


## A flat grid of `size` centred on `center`, lifted to the ground height, with normals and tangents.
static func terrain_mesh(d: Dictionary, size: Vector2, center: Vector3, cell: float) -> ArrayMesh:
	var nx := maxi(1, ceili(size.x / cell))
	var nz := maxi(1, ceili(size.y / cell))
	var verts := PackedVector3Array()
	var norms := PackedVector3Array()
	var tans := PackedFloat32Array()
	var uvs := PackedVector2Array()
	var idx := PackedInt32Array()
	var e := 0.05
	for j in nz + 1:
		for i in nx + 1:
			var lx := -size.x / 2.0 + size.x * i / nx
			var lz := -size.y / 2.0 + size.y * j / nz
			var wx := center.x + lx
			var wz := center.z + lz
			var h := Village3D.height_at(d, wx, wz)
			var dx := (Village3D.height_at(d, wx + e, wz) - Village3D.height_at(d, wx - e, wz)) / (2.0 * e)
			var dz := (Village3D.height_at(d, wx, wz + e) - Village3D.height_at(d, wx, wz - e)) / (2.0 * e)
			verts.append(Vector3(lx, h, lz))
			norms.append(Vector3(-dx, 1.0, -dz).normalized())
			var t := Vector3(1.0, dx, 0.0).normalized()
			tans.append_array([t.x, t.y, t.z, 1.0])
			uvs.append(Vector2(float(i) / nx, float(j) / nz))
	for j in nz:
		for i in nx:
			var a := j * (nx + 1) + i
			idx.append_array([a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1])
	var arr := []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = verts
	arr[Mesh.ARRAY_NORMAL] = norms
	arr[Mesh.ARRAY_TANGENT] = tans
	arr[Mesh.ARRAY_TEX_UV] = uvs
	arr[Mesh.ARRAY_INDEX] = idx
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	return m


## Grass clumps and flowers as MultiMesh chunks (one draw call per chunk and kind, no shadows, hidden
## past 40 m), off roads, plazas, buildings and obstacles. `count_scale` thins them (quality).
static func build_grass(d: Dictionary, root: Node3D, count_scale: float = 1.0) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = GRASS_SEED
	var obstacles := Village3D.colliders(d)
	var size := Vector2(float(d.size[0]), float(d.size[1]))
	for k: Array in GRASS_KINDS:
		var scene: Node3D = (load(VillageArt.NATURE % [k[0], "gltf"]) as PackedScene).instantiate()
		var mesh: Mesh = (scene.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D).mesh
		scene.free()
		var mat: Material = null
		if float(k[4]) > 0.0:
			var sm := ShaderMaterial.new()
			sm.shader = load("res://game/village/grass.gdshader")
			sm.set_shader_parameter("tip_height", k[4])
			mat = sm
		var cells := {}
		var placed := 0
		var want := int(int(k[1]) * count_scale)
		var tries := 0
		while placed < want and tries < want * 6:
			tries += 1
			var x := rng.randf_range(1, size.x - 1)
			var z := rng.randf_range(1, size.y - 1)
			if Village3D._blocked_for_plants(d, x, z, obstacles):
				continue
			var t := Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * rng.randf_range(float(k[2]), float(k[3]))),
				Vector3(x, Village3D.height_at(d, x, z), z))
			var c := Vector2i(int(x / GRASS_CELL), int(z / GRASS_CELL))
			if not cells.has(c):
				cells[c] = []
			cells[c].append(t)
			placed += 1
		for c: Vector2i in cells:
			var mm := MultiMesh.new()
			mm.transform_format = MultiMesh.TRANSFORM_3D
			mm.mesh = mesh
			mm.instance_count = cells[c].size()
			var o := Vector3((c.x + 0.5) * GRASS_CELL, 0, (c.y + 0.5) * GRASS_CELL)
			for i in cells[c].size():
				mm.set_instance_transform(i, (cells[c][i] as Transform3D).translated(-o))
			var mi := MultiMeshInstance3D.new()
			mi.position = o
			mi.multimesh = mm
			mi.material_override = mat
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			mi.visibility_range_end = 40.0
			mi.add_to_group("grass")
			_terrain(mi, root)
