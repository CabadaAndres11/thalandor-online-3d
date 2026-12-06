class_name PlantBuilder
extends RefCounted
## Trees, bushes and rocks of a 3D zone (Plan HD-0): the ones frozen in the zone's "plants" (they
## collide, Village3D) and a ring of forest outside the map (only drawn, seeded so every client sees
## the same). Trees and bushes that would hide the hero register in `faders` [node, meshes, half
## width, alpha] for ZoneView3D to fade.

const RING_TREES := 900
const RING_SEED := 7
const RING_MARGIN := 22.0
const SOUTH_BUSHES := 10.0 # metres south of the edge where the ring is only bushes


static func build(d: Dictionary, root: Node3D, art: VillageArt, faders: Array) -> void:
	for p: Dictionary in d.get("plants", []):
		var pos := Vector3(float(p.at[0]), 0, float(p.at[1]))
		var kind := str(p.kind)
		if kind == "rock_small":
			var rock := PropBuilder.make("rock_small", pos, 0, art)
			root.add_child(rock)
			continue
		var n := art.nature(kind, pos, float(p.get("scale", 1.0)), float(p.get("rot", 0.0)))
		root.add_child(n)
		_fader(n, 1.4 if kind.contains("Tree") or kind.begins_with("Pine") else 1.0, faders)
	var rng := RandomNumberGenerator.new()
	rng.seed = RING_SEED
	var size := Vector2(float(d.size[0]), float(d.size[1]))
	var perimeter := 2.0 * (size.x + size.y)
	for i in RING_TREES:
		# playtest HD-0: thick by the edge (most within a few metres), thinning into the fog
		var out := RING_MARGIN * pow(rng.randf(), 1.8)
		var along := rng.randf() * perimeter
		var at := _ring_point(size, along, out)
		var south := at.y > size.y and at.x > 0.0 and at.x < size.x
		# the camera stands south of the hero: there the first metres are low bushes only
		var bush := (south and out < SOUTH_BUSHES) or (out < 4.0 and rng.randf() < 0.35)
		var kind: String
		if bush:
			kind = "Bush_Common_Flowers" if rng.randf() < 0.25 else "Bush_Common"
		else:
			kind = "CommonTree_%d" % rng.randi_range(1, 5) if rng.randf() < 0.5 else "Pine_%d" % rng.randi_range(1, 5)
		var scale := rng.randf_range(0.8, 1.15) if bush else rng.randf_range(0.7, 1.0)
		var rot := rng.randf() * TAU
		var n := art.nature(kind, Vector3(at.x, 0, at.y), scale, rot)
		n.set_meta("kind", kind)
		root.add_child(n)
		if at.y > size.y: # only the south ring can stand between the camera and the hero
			_fader(n, 1.4 if not bush else 1.0, faders)


## A point `out` metres outside the edge, `along` metres around it (clockwise from the north-west corner).
static func _ring_point(size: Vector2, along: float, out: float) -> Vector2:
	if along < size.x:
		return Vector2(along, -out)
	along -= size.x
	if along < size.y:
		return Vector2(size.x + out, along)
	along -= size.y
	if along < size.x:
		return Vector2(size.x - along, size.y + out)
	return Vector2(-out, size.y - (along - size.x))


static func _fader(n: Node3D, half_width: float, faders: Array) -> void:
	faders.append([n, n.find_children("*", "MeshInstance3D", true, false), half_width, 0.0])
