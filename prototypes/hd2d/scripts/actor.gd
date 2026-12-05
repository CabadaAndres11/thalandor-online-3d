class_name Actor
extends Node3D
## Billboard pixel-art character: 4 frames (idle, walk A, walk B, attack) x 3 rows (down, up, right).

const PX := 1.0 / 16.0

var sprite: Sprite3D
var shadow: MeshInstance3D
var facing := Vector2(0, 1)
var moving := false
var attack_t := 0.0
var _anim_t := 0.0
# fixed protagonist (D-027): front-view strips of 64x96 frames, used for every direction until the other views exist
const HERO_FRAMES := {"idle": [4, 0.22], "walk": [8, 0.15]}
var hero := false
var hero_tex := {}


func setup(sheet: String) -> void:
	sprite = Sprite3D.new()
	if sheet == "hero":
		hero = true
		for k in HERO_FRAMES:
			hero_tex[k] = load("res://art/hero_%s.png" % k)
		sprite.texture = hero_tex.idle
		sprite.hframes = HERO_FRAMES.idle[0]
		sprite.pixel_size = 1.8 / 96.0
		sprite.offset = Vector2(0, 46)
	else:
		_setup_sheet(sheet)
	sprite.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	sprite.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	sprite.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	sprite.shaded = true
	sprite.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(sprite)
	_setup_shadow()


func _setup_sheet(sheet: String) -> void:
	sprite.texture = load("res://art/char_%s.png" % sheet)
	sprite.hframes = 4
	sprite.vframes = 3
	sprite.pixel_size = PX * 1.25
	sprite.offset = Vector2(0, 12)


func _setup_shadow() -> void:
	# soft blob under the feet, keeps characters grounded at any light angle
	shadow = MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = Vector2(0.9, 0.5)
	q.orientation = PlaneMesh.FACE_Y
	shadow.mesh = q
	var m := StandardMaterial3D.new()
	m.albedo_texture = load("res://art/glow.png")
	m.albedo_color = Color(0, 0, 0, 0.55)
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


func _process(delta: float) -> void:
	_anim_t += delta
	attack_t = maxf(0.0, attack_t - delta)
	if hero:
		var k := "walk" if moving else "idle"
		if sprite.texture != hero_tex[k]:
			sprite.texture = hero_tex[k]
			sprite.hframes = HERO_FRAMES[k][0]
			_anim_t = 0.0
		sprite.frame = int(_anim_t / HERO_FRAMES[k][1]) % int(HERO_FRAMES[k][0])
		return
	var row := 0
	if absf(facing.x) > absf(facing.y) * 1.1:
		row = 2
	elif facing.y < 0:
		row = 1
	sprite.flip_h = row == 2 and facing.x < 0
	var col := 0
	if attack_t > 0.0:
		col = 3
	elif moving:
		col = [1, 0, 2, 0][int(_anim_t * 8.0) % 4]
	sprite.frame = row * 4 + col
