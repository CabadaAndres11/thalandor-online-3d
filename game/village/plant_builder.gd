class_name PlantBuilder
extends RefCounted
## Trees, bushes and rocks of a 3D zone (Plan HD-0): the ones frozen in the zone's "plants" (they
## collide, Village3D) and a ring of forest outside the map (only drawn, seeded so every client sees
## the same). Trees and bushes that would hide the hero register in `faders` [node, meshes, half
## width, alpha] for ZoneView3D to fade.

const RING_TREES := 520
const RING_SEED := 7
const RING_MARGIN := 22.0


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
	for i in RING_TREES:
		var x := rng.randf_range(-RING_MARGIN, size.x + RING_MARGIN)
		var z := rng.randf_range(-RING_MARGIN, size.y + RING_MARGIN)
		var kind := "CommonTree_%d" % rng.randi_range(1, 5) if rng.randf() < 0.5 else "Pine_%d" % rng.randi_range(1, 5)
		var scale := rng.randf_range(0.7, 0.95)
		var rot := rng.randf() * TAU
		if x > -1 and x < size.x + 1 and z > -1 and z < size.y + 1:
			continue
		var n := art.nature(kind, Vector3(x, 0, z), scale, rot)
		root.add_child(n)
		_fader(n, 1.4, faders)


static func _fader(n: Node3D, half_width: float, faders: Array) -> void:
	faders.append([n, n.find_children("*", "MeshInstance3D", true, false), half_width, 0.0])
