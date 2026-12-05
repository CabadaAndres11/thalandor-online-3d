class_name Rig
extends Node3D
## Low-poly character built from primitives (data/models.json) and animated with key poses
## (data/anims.json). Plan HD-B, decision D-028. Same surface as Actor where main.gd needs it:
## facing, moving, attack_t, face_towards().

const TURN_SPEED := 12.0
const BLEND_IN := 0.08
const BLEND_OUT := 0.12

var facing := Vector2(0, 1)
var moving := false
var attack_t := 0.0:
	set(v):
		if v > 0.0 and attack_t <= 0.0:
			play_once("attack")
		attack_t = v

var model_id := ""
var joints := {}  # name -> Node3D
var rest_pos := {}  # name -> Vector3
var root_joint := ""
var upper: Array = []
var set_anims: Dictionary
var base_name := "idle"
var base_t := 0.0
var once_name := ""
var once_t := 0.0
var body: Node3D  # turns to face the walking direction
var mats := {}  # colour -> material (shared)
var frozen := false  # contact sheets: keep the pose set by hand


static func load_json(path: String) -> Dictionary:
	return JSON.parse_string(FileAccess.get_file_as_string(path))


func setup(id: String, models: Dictionary, anims: Dictionary, mat_fn := Callable()) -> void:
	model_id = id
	var m: Dictionary = models.models[id]
	var sk: Dictionary = models.skeletons[m.skeleton]
	root_joint = sk.root
	upper = sk.upper
	set_anims = anims[m.anims]
	body = Node3D.new()
	add_child(body)
	# joints: create in dependency order
	var pending: Array = m.joints.keys()
	while not pending.is_empty():
		for jn in pending.duplicate():
			var def: Array = m.joints[jn]
			var parent = def[0]
			if parent != null and not joints.has(parent):
				continue
			var j := Node3D.new()
			j.name = jn
			j.position = _v(def[1])
			(body if parent == null else joints[parent]).add_child(j)
			joints[jn] = j
			rest_pos[jn] = j.position
			pending.erase(jn)
	for p in m.parts:
		var mi := MeshInstance3D.new()
		mi.mesh = _mesh(p.shape, p.size)
		mi.position = _v(p.at)
		if p.has("rot"):
			mi.rotation_degrees = _v(p.rot)
		if p.shape == "sphere" and p.size.size() == 3:
			mi.scale = _v(p.size)
		elif p.has("scale"):
			mi.scale = _v(p.scale)
		mi.material_override = _material(p.mat, mat_fn)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		joints[p.joint].add_child(mi)
	_blob_shadow(float(m.get("height", 1.6)))


func _v(a: Array) -> Vector3:
	return Vector3(a[0], a[1], a[2])


func _mesh(shape: String, s: Array) -> Mesh:
	match shape:
		"box":
			var b := BoxMesh.new()
			b.size = _v(s)
			return b
		"prism":
			var pr := PrismMesh.new()
			pr.size = _v(s)
			return pr
		"sphere":  # [diameter] or ellipsoid [dx, dy, dz] (scaled by the part)
			var sp := SphereMesh.new()
			sp.radius = 0.5 if s.size() == 3 else s[0]
			sp.height = 1.0 if s.size() == 3 else s[0] * 2.0
			sp.radial_segments = 16
			sp.rings = 10
			return sp
		"cylinder":
			var c := CylinderMesh.new()
			c.top_radius = s[0]
			c.bottom_radius = s[0]
			c.height = s[1]
			c.radial_segments = 16
			return c
		"cone":  # [bottom radius, top radius, height]
			var cn := CylinderMesh.new()
			cn.bottom_radius = s[0]
			cn.top_radius = s[1]
			cn.height = s[2]
			cn.radial_segments = 16
			return cn
		"capsule":  # [radius, total height]
			var cp := CapsuleMesh.new()
			cp.radius = s[0]
			cp.height = maxf(s[1], s[0] * 2.0)
			cp.radial_segments = 16
			cp.rings = 6
			return cp
	push_error("unknown shape " + shape)
	return BoxMesh.new()


func _material(m: String, mat_fn: Callable) -> Material:
	if mats.has(m):
		return mats[m]
	var mat: Material
	if m.begins_with("#"):
		var sm := StandardMaterial3D.new()
		sm.albedo_color = Color(m)
		sm.roughness = 0.8
		mat = sm
	else:
		mat = mat_fn.call(m)
	mats[m] = mat
	return mat


func _blob_shadow(h: float) -> void:
	var shadow := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = Vector2(0.9, 0.6) * clampf(h / 1.6, 0.7, 1.2)
	q.orientation = PlaneMesh.FACE_Y
	shadow.mesh = q
	var m := StandardMaterial3D.new()
	m.albedo_texture = load("res://art/glow.png")
	m.albedo_color = Color(0, 0, 0, 0.5)
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	shadow.material_override = m
	shadow.position.y = 0.02
	shadow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(shadow)


func face_towards(p: Vector3) -> void:
	var d := Vector2(p.x - position.x, p.z - position.z)
	if d.length() > 0.01:
		facing = d.normalized()


## Plays a one-shot animation (attack, hit) over the looping base animation.
func play_once(anim: String) -> void:
	if set_anims.has(anim):
		once_name = anim
		once_t = 0.0


func busy() -> bool:
	return once_name != ""


## Pose of an animation at time t: joint -> Quaternion, plus root bob.
func _sample(anim: Dictionary, t: float) -> Array:
	var keys: Array = anim.keys
	var dur: float = keys[-1].t
	if anim.loop:
		t = fmod(t, dur)
	t = clampf(t, 0.0, dur)
	var i := 0
	while i < keys.size() - 2 and t > float(keys[i + 1].t):
		i += 1
	var a: Dictionary = keys[i]
	var b: Dictionary = keys[mini(i + 1, keys.size() - 1)]
	var span := maxf(0.0001, float(b.t) - float(a.t))
	var u := smoothstep(0.0, 1.0, clampf((t - float(a.t)) / span, 0.0, 1.0))
	var pose := {}
	for jn in joints:
		var qa := _q(a.j.get(jn, null))
		var qb := _q(b.j.get(jn, null))
		pose[jn] = qa.slerp(qb, u)
	return [pose, lerpf(float(a.get("bob", 0.0)), float(b.get("bob", 0.0)), u)]


func _q(e) -> Quaternion:
	if e == null:
		return Quaternion.IDENTITY
	return Quaternion.from_euler(Vector3(deg_to_rad(e[0]), deg_to_rad(e[1]), deg_to_rad(e[2])))


func _process(delta: float) -> void:
	if frozen:
		return
	attack_t = maxf(0.0, attack_t - delta)
	# turn towards the facing direction
	var goal := atan2(facing.x, facing.y)
	body.rotation.y = lerp_angle(body.rotation.y, goal, 1.0 - exp(-delta * TURN_SPEED))
	# base loop: walk or idle, restarting the clock on change
	var want := "walk" if moving else "idle"
	if want != base_name:
		base_name = want
		base_t = 0.0
	base_t += delta
	var base := _sample(set_anims[base_name], base_t)
	var pose: Dictionary = base[0]
	var bob: float = base[1]
	if once_name != "":
		once_t += delta
		var anim: Dictionary = set_anims[once_name]
		var dur: float = anim.keys[-1].t
		if once_t >= dur:
			once_name = ""
		else:
			var over := _sample(anim, once_t)
			var w := clampf(minf(once_t / BLEND_IN, (dur - once_t) / BLEND_OUT), 0.0, 1.0)
			var mask: Array = upper if anim.get("overlay", false) else joints.keys()
			for jn in mask:
				pose[jn] = (pose[jn] as Quaternion).slerp(over[0][jn], w)
			bob = lerpf(bob, over[1], w)
	for jn in joints:
		joints[jn].quaternion = pose[jn]
	joints[root_joint].position = rest_pos[root_joint] + Vector3(0, bob, 0)
