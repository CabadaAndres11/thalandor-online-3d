class_name BuildingBuilder
extends RefCounted
## Walk-in buildings of a 3D zone (Plan HD-0, from the prototype): floor, four walls with a door gap,
## lit windows, a roof, a door that swings open and the furniture inside. The roof and the south wall
## (facing the camera) are the "cut" that fades while the player is inside; the walls fade when the
## house stands between the camera and the player. Collisions are Village3D's.

const DOOR_H := 2.2
const SOUTH_BASE := 0.6 # height of the south wall that stays when the player is inside
const DOOR_MODEL := "Door_2_Flat"


## Builds building `b` under `root`. Appends to `houses` its fading record
## {rect, inner, body, cut, nodes, a, ca} and to `doors` [hinge, closed yaw, how open, centre].
static func build(b: Dictionary, d: Dictionary, root: Node3D, art: VillageArt, fx: Dictionary, houses: Array, doors: Array) -> void:
	var t: Dictionary = d.building_types[str(b.type)]
	if str(t.get("builder", "")) == "forge": # Plan HD-0b: the forge has its own build
		ForgeBuilder.build(b, d, root, art, fx, houses, doors)
		return
	var x := float(b.at[0])
	var z := float(b.at[1])
	var w := float(b.size[0])
	var dd := float(b.size[1])
	var h := float(t.wall_h)
	var WALL := Village3D.WALL
	var DOOR := Village3D.DOOR
	var center := Vector3(x + w / 2.0, 0, z + dd / 2.0)
	var wall_mat := art.mat(str(t.wall))
	var cut_mat := art.mat(str(t.wall))
	var roof_mat := art.mat(str(t.roof))
	var stone := art.mat("wall_stone")
	var cut_stone := art.mat("wall_stone")
	var body: Array = [wall_mat, stone]
	var cut: Array = [cut_mat, roof_mat, cut_stone]
	var cut_nodes: Array = []
	_box(Vector3(w - WALL, 0.06, dd - WALL), center + Vector3(0, 0.03, 0), art.mat(str(t.floor)), root)
	for r: Rect2 in Village3D.wall_rects(b):
		var south := r.position.y > z + dd - WALL - 0.01
		var c := Vector3(r.get_center().x, 0, r.get_center().y)
		var base := SOUTH_BASE if south else 0.0
		if south:
			_box(Vector3(r.size.x, base, r.size.y), c + Vector3(0, base / 2.0, 0), wall_mat, root)
		var wm := _box(Vector3(r.size.x, h - base, r.size.y), c + Vector3(0, base + (h - base) / 2.0, 0), cut_mat if south else wall_mat, root)
		_box(Vector3(r.size.x + 0.08, 0.3, r.size.y + 0.08), c + Vector3(0, 0.15, 0), stone, root)
		if south:
			cut_nodes.append(wm)
		var horiz := r.size.x > r.size.y
		var length := r.size.x if horiz else r.size.y
		if length > 2.6: # a lit window in the middle of every long enough wall, on its outer face
			var out := c - center
			out = Vector3(0, 0, signf(out.z)) if horiz else Vector3(signf(out.x), 0, 0)
			var q := _quad(art, c + out * (WALL / 2.0 + 0.02) + Vector3(0, 1.45, 0), Vector2(1.0, 1.0), atan2(out.x, out.z), root)
			if south:
				cut_nodes.append(q)
	var door_side := str(b.door)
	var dr: Vector3 = {"north": Vector3(x + w / 2.0, 0, z + WALL / 2.0), "south": Vector3(x + w / 2.0, 0, z + dd - WALL / 2.0),
		"west": Vector3(x + WALL / 2.0, 0, z + dd / 2.0), "east": Vector3(x + w - WALL / 2.0, 0, z + dd / 2.0)}[door_side]
	var ns := door_side == "north" or door_side == "south"
	var lintel := _box(Vector3(DOOR if ns else WALL, h - DOOR_H, WALL if ns else DOOR), dr + Vector3(0, DOOR_H + (h - DOOR_H) / 2.0, 0),
		cut_mat if door_side == "south" else wall_mat, root)
	if door_side == "south":
		cut_nodes.append(lintel)
	var door := _door(door_side, dr, root, doors)
	if door_side == "south":
		cut_nodes.append(door)
	var roof := MeshInstance3D.new() # ridge along the longer side
	var pr := PrismMesh.new()
	var long_x := w >= dd
	pr.size = Vector3((dd if long_x else w) + 0.9, 1.9, (w if long_x else dd) + 0.5)
	roof.mesh = pr
	roof.position = center + Vector3(0, h + 0.95, 0)
	if long_x:
		roof.rotation_degrees.y = 90
	roof.material_override = roof_mat
	root.add_child(roof)
	cut_nodes.append(roof)
	if bool(t.get("chimney", false)):
		cut_nodes.append(_box(Vector3(0.7, 1.6, 0.7), center + Vector3(w * 0.3, h + 1.5, -dd * 0.15), cut_stone, root))
	if t.has("tower"):
		var tw: Array = t.tower
		var tc := Vector3(x + float(tw[3]), 0, z - float(tw[1]) / 2.0 + 0.01)
		_box(Vector3(float(tw[0]), float(tw[2]), float(tw[1])), tc + Vector3(0, float(tw[2]) / 2.0, 0), wall_mat, root)
		var spire := MeshInstance3D.new()
		var sp := PrismMesh.new()
		sp.size = Vector3(float(tw[0]) + 0.4, 2.2, float(tw[1]) + 0.4)
		spire.mesh = sp
		spire.position = tc + Vector3(0, float(tw[2]) + 1.1, 0)
		var spire_mat := art.mat(str(t.roof))
		spire.material_override = spire_mat
		root.add_child(spire)
		body.append(spire_mat)
		_quad(art, tc + Vector3(0, float(tw[2]) - 1.4, float(tw[1]) / 2.0 + 0.02), Vector2(1.1, 1.4), 0.0, root)
	for f: Dictionary in b.get("interior", []):
		furniture(f, b, d, root, art, fx)
	var inner := Rect2(x + WALL, z + WALL, w - WALL * 2.0, dd - WALL * 2.0)
	houses.append({"rect": Rect2(x, z, w, dd), "inner": inner, "body": body, "cut": cut, "nodes": cut_nodes, "a": 1.0, "ca": 1.0})


## A wooden door hinged at one side of the gap, front outwards; ZoneView3D swings it inwards.
static func _door(side: String, centre: Vector3, root: Node3D, doors: Array) -> Node3D:
	var yaw: float = {"south": 0.0, "north": 180.0, "west": -90.0, "east": 90.0}[side]
	var along := Vector3(cos(deg_to_rad(yaw)), 0, -sin(deg_to_rad(yaw))) # the door's local +x
	var hinge := Node3D.new()
	hinge.position = centre - along * (Village3D.DOOR / 2.0)
	hinge.rotation_degrees.y = yaw
	hinge.add_to_group("door_hinge")
	root.add_child(hinge)
	var m := VillageArt.prop(DOOR_MODEL)
	m.scale = Vector3(Village3D.DOOR / 1.12, DOOR_H / 2.14, 0.6)
	hinge.add_child(m)
	doors.append([hinge, yaw, 0.0, centre])
	return hinge


## One piece of furniture (centre relative to the building corner). Its front is +z at rot 0.
static func furniture(f: Dictionary, b: Dictionary, d: Dictionary, root: Node3D, art: VillageArt, fx: Dictionary) -> void:
	var def: Dictionary = d.furniture[str(f.item)]
	var sz: Array = def.size
	var w := float(sz[0])
	var dd := float(sz[1])
	var hgt := float(def.h)
	var n := Node3D.new()
	n.position = Vector3(float(b.at[0]) + float(f.at[0]), 0.06, float(b.at[1]) + float(f.at[1]))
	n.rotation_degrees.y = int(f.get("rot", 0))
	root.add_child(n)
	if def.has("tex"):
		VillageArt.part(VillageArt.bx(Vector3(w, hgt, dd)), Vector3(0, hgt / 2.0, 0), art.mat(str(def.tex), true, 1.0), n)
	if def.has("top"):
		VillageArt.part(VillageArt.bx(Vector3(w * 0.9, 0.08, dd * 0.7)), Vector3(0, hgt + 0.04, dd * 0.1), art.mat(str(def.top), true, 1.0), n)
	var parts: Array = def.get("parts", [])
	if def.has("model"):
		parts = [{"model": def.model, "scale": def.get("scale", 1.0)}]
	for p: Dictionary in parts:
		var m := VillageArt.prop(str(p.model))
		var at: Array = p.get("at", [0, 0])
		m.position = Vector3(float(at[0]), float(p.get("y", 0.0)), float(at[1]))
		var s: Variant = p.get("scale", 1.0)
		m.scale = Vector3(float(s[0]), float(s[1]), float(s[2])) if s is Array else Vector3.ONE * float(s)
		n.add_child(m)
	if bool(def.get("glow", false)):
		var g := art.mat("glow", false)
		g.albedo_color = Color(1.0, 0.55, 0.2)
		g.emission_enabled = true
		g.emission = Color(1.0, 0.45, 0.15)
		g.emission_energy_multiplier = 3.0
		VillageArt.part(VillageArt.bx(Vector3(w * 0.5, hgt * 0.35, 0.04)), Vector3(0, hgt * 0.3, dd / 2.0 + 0.02), g, n)
		var l := OmniLight3D.new()
		l.light_color = Color(1.0, 0.55, 0.22)
		l.light_energy = 1.4
		l.omni_range = 4.5
		l.position = Vector3(0, hgt + 0.3, dd / 2.0 + 0.4)
		n.add_child(l)
		fx.flicker.append([l, 1.4, fposmod(n.position.x + n.position.z, TAU)])


static func _box(size: Vector3, pos: Vector3, material: Material, root: Node3D) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	mi.mesh = bm
	mi.position = pos
	mi.material_override = material
	root.add_child(mi)
	return mi


static func _quad(art: VillageArt, pos: Vector3, size: Vector2, yaw: float, root: Node3D) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = size
	mi.mesh = q
	var m := art.mat("window", false)
	m.emission_enabled = true
	m.emission_texture = m.albedo_texture
	m.emission_energy_multiplier = 1.6
	mi.material_override = m
	mi.position = pos
	mi.rotation.y = yaw
	root.add_child(mi)
	return mi
