class_name VillageArt
extends RefCounted
## Materials, primitive meshes and nature models shared by the builders of a 3D zone (Plan HD-0,
## ported from the prototype prototypes/hd2d). Textures are the code-made HD ones in
## assets/3d/textures; nature models are the Quaternius Stylized Nature MegaKit (CC0).

const TEX := "res://assets/3d/textures/%s.png"
const NATURE := "res://assets/3d/nature/%s.%s"
const PROPS := "res://assets/3d/props/%s.gltf"

var _nature: Dictionary = {} # path -> PackedScene, and the shadow-only meshes


func mat(tex_name: String, triplanar := true, scale := 0.5) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_texture = load(TEX % tex_name)
	if ResourceLoader.exists(TEX % (tex_name + "_n")):
		m.normal_enabled = true
		m.normal_texture = load(TEX % (tex_name + "_n"))
		m.normal_scale = 1.2
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	m.roughness = 0.9
	if triplanar:
		m.uv1_triplanar = true
		m.uv1_world_triplanar = true
		m.uv1_scale = Vector3.ONE * scale
	return m


static func flat(c: Color, glow := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = 0.85
	if glow > 0.0:
		m.emission_enabled = true
		m.emission = c
		m.emission_energy_multiplier = glow
	return m


static func part(mesh: Mesh, pos: Vector3, material: Material, parent: Node3D, rot := Vector3.ZERO) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.position = pos
	mi.rotation_degrees = rot
	mi.material_override = material
	parent.add_child(mi)
	return mi


static func bx(size: Vector3) -> BoxMesh:
	var m := BoxMesh.new()
	m.size = size
	return m


static func cy(r: float, h: float, top := -1.0, sides := 12) -> CylinderMesh:
	var m := CylinderMesh.new()
	m.top_radius = r if top < 0.0 else top
	m.bottom_radius = r
	m.height = h
	m.radial_segments = sides
	m.rings = 1
	return m


static func sp(r: float, h: float) -> SphereMesh:
	var m := SphereMesh.new()
	m.radius = r
	m.height = h
	m.radial_segments = 10
	m.rings = 6
	return m


## A model of the nature pack, turned by `rot` (radians). Trees cast the shadow of a plain canopy.
func nature(kind: String, pos: Vector3, scale: float, rot: float) -> Node3D:
	var path := NATURE % [kind, "glb" if kind.begins_with("tomb") else "gltf"]
	var fresh := not _nature.has(path)
	if fresh:
		_nature[path] = load(path)
	var n: Node3D = (_nature[path] as PackedScene).instantiate()
	if fresh:
		_tune_leaves(n)
	n.position = pos
	n.rotation.y = rot
	n.scale = Vector3.ONE * scale
	for m: Node in n.find_children("*", "MeshInstance3D", true, false):
		(m as GeometryInstance3D).visibility_range_end = 45.0
		if kind.contains("Tree") or kind.begins_with("Pine"):
			_tree_shadow(m as MeshInstance3D)
	return n


## A Quaternius prop (assets/3d/props) casting shadows.
static func prop(model: String) -> Node3D:
	var m: Node3D = (load(PROPS % model) as PackedScene).instantiate()
	for mi: Node in m.find_children("*", "MeshInstance3D", true, false):
		(mi as MeshInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	return m


## Leaf cards casting their own shadows cost half the frame: trees cast a plain canopy and trunk.
func _tree_shadow(m: MeshInstance3D) -> void:
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	if not _nature.has("canopy"):
		var sph := SphereMesh.new()
		sph.radial_segments = 12
		sph.rings = 6
		var cyl := CylinderMesh.new()
		cyl.radial_segments = 8
		cyl.top_radius = 0.12
		cyl.bottom_radius = 0.2
		_nature["canopy"] = sph
		_nature["trunk"] = cyl
	var bb := m.get_aabb()
	var c := MeshInstance3D.new()
	c.mesh = _nature["canopy"]
	c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
	c.position = Vector3(bb.get_center().x, bb.position.y + bb.size.y * 0.68, bb.get_center().z)
	c.scale = Vector3(bb.size.x * 0.8, bb.size.y * 0.64, bb.size.z * 0.8)
	m.add_child(c)
	var t := MeshInstance3D.new()
	t.mesh = _nature["trunk"]
	t.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
	t.scale = Vector3(1, bb.size.y * 0.5, 1)
	t.position = Vector3(0, bb.size.y * 0.25, 0)
	m.add_child(t)


## Leaf cards lit only from the front turn dark: light them through, and keep every bush green.
func _tune_leaves(n: Node3D) -> void:
	for mi: Node in n.find_children("*", "MeshInstance3D", true, false):
		var mesh: Mesh = (mi as MeshInstance3D).mesh
		for i in mesh.get_surface_count():
			var m := mesh.surface_get_material(i) as StandardMaterial3D
			if m == null or not m.resource_name.begins_with("Lea"):
				continue
			if m.resource_name == "Leaves_TwistedTree":
				m.albedo_texture = load("res://assets/3d/nature/Leaves_NormalTree_C.png")
			m.albedo_color = Color(1.2, 1.25, 1.1)
			m.backlight_enabled = true
			m.backlight = Color(0.45, 0.55, 0.2)
			m.roughness = 1.0
			# the leaves are cut in the mesh: an alpha test only stops the GPU from skipping hidden
			# leaves (it doubled the frame by the forest edges)
			m.transparency = BaseMaterial3D.TRANSPARENCY_DISABLED
