class_name Movement
extends RefCounted
## Pure, deterministic player movement with circle-vs-grid collision.

const MIN_AIM_DISTANCE := 0.01
## Tolerance for "was outside this face before the step" (float rounding).
const FACE_EPSILON := 0.001
## A circle touching a cell side within this distance only grazes it: it does not
## block movement along that side (float rounding leaves tiny overlaps when sliding).
const CONTACT_EPSILON := 0.001
## How far sideways a blocked circle looks for a gap to slide into, and in what steps (metres).
const CORNER_REACH := 0.45
const CORNER_STEP := 0.05


static func apply(state: PlayerState, input: PlayerInput, dt: float, balance: Balance, map: CollisionMap,
		speed_mult: float = 1.0) -> void:
	_start_dodge(state, input, balance, speed_mult)
	if state.dash_ticks > 0:
		# Dodge: a short dash at fixed speed, ignoring the movement keys.
		var per_tick := balance.dodge_distance / float(balance.ticks(balance.dodge_s))
		state.position = move_circle(state.position, state.dash_dir * per_tick, balance.player_radius, map)
		state.dash_ticks -= 1
	else:
		var dir := input.move.limit_length(1.0)
		var delta := dir * balance.move_speed * speed_mult * dt
		state.position = move_circle(state.position, delta, balance.player_radius, map)
	state.aim = input.aim
	var to_aim := Vector2(input.aim.x - state.position.x, input.aim.z - state.position.z)
	if to_aim.length() > MIN_AIM_DISTANCE and not state.lock_facing:
		state.facing = atan2(to_aim.x, to_aim.y)


## Dodge (Space): toward the movement direction, or the aim when standing still.
## Its cooldown is counted in input sequence numbers, the same on the client
## (prediction) and on the host. Can't dodge while rooted, stunned or frozen.
static func _start_dodge(state: PlayerState, input: PlayerInput, balance: Balance, speed_mult: float) -> void:
	if not input.pressed(PlayerInput.BTN_DODGE) or state.dash_ticks > 0 or speed_mult <= 0.0:
		return
	if input.seq < state.dodge_ready_seq:
		return
	var dir := input.move
	if dir.length() < 0.1:
		dir = Vector2(input.aim.x - state.position.x, input.aim.z - state.position.z)
	if dir.length() < 0.01:
		dir = Vector2(sin(state.facing), cos(state.facing))
	state.dash_dir = dir.normalized()
	state.dash_ticks = balance.ticks(balance.dodge_s)
	state.dodge_ready_seq = input.seq + balance.ticks(balance.dodge_cooldown_s)
	state.dodge_started = true


## Moves a circle of `radius` by `delta` (world XZ) with sliding collision against
## solid cells, in sub-steps so it never tunnels. Used by players, dashes, monsters.
static func move_circle(position: Vector3, delta: Vector2, radius: float, map: CollisionMap) -> Vector3:
	var steps := maxi(1, ceili(delta.length() / (radius * 0.5)))
	var step := delta / float(steps)
	var x := position.x
	var z := position.z
	for i in steps:
		if step.x != 0.0:
			var nx := _resolve_x(x + step.x, z, step.x, radius, map)
			if map.resolution > 1 and absf(nx - (x + step.x)) > FACE_EPSILON and absf(step.y) < absf(step.x) * 0.5:
				z = _round_corner(Vector2(nx, z), Vector2(signf(step.x), 0.0), absf(step.x), radius, map).y
			x = nx
		if step.y != 0.0:
			var nz := _resolve_z(x, z + step.y, step.y, radius, map)
			if map.resolution > 1 and absf(nz - (z + step.y)) > FACE_EPSILON and absf(step.x) < absf(step.y) * 0.5:
				x = _round_corner(Vector2(x, nz), Vector2(0.0, signf(step.y)), absf(step.y), radius, map).x
			z = nz
	return Vector3(x, position.y, z)


## Playtest HD-0 (doors): blocked head-on by the edge of a gap, the circle slides sideways toward
## the gap when one opens within CORNER_REACH, so walking a little off a door's middle still goes
## in. Returns the new position (only the sideways coordinate changes). 3D zones only.
static func _round_corner(at: Vector2, forward: Vector2, slide: float, r: float, map: CollisionMap) -> Vector2:
	var side := Vector2(forward.y, forward.x) # the other axis
	var d := CORNER_STEP
	while d <= CORNER_REACH + 0.0001:
		for sgn: float in [1.0, -1.0]:
			var off := side * sgn * d
			var ahead := at + off + forward * (r + 0.1)
			if map._circle_free(Vector3(at.x + off.x, 0, at.y + off.y), r * 0.98) and map._circle_free(Vector3(ahead.x, 0, ahead.y), r * 0.98):
				var move := side * sgn * minf(slide, d)
				if side.x != 0.0:
					return Vector2(_resolve_x(at.x + move.x, at.y, move.x, r, map), at.y)
				return Vector2(at.x, _resolve_z(at.x, at.y + move.y, move.y, r, map))
		d += CORNER_STEP
	return at


## Moves along one axis and stops at the face of any solid cell the circle crosses in this
## step. Only faces approached from outside count: a circle grazing a cell's side (it
## overlaps by a rounding error) must not be pushed out of the cell's far face.
static func _resolve_x(x: float, z: float, dx: float, r: float, map: CollisionMap) -> float:
	var prev := x - dx
	var k := float(map.resolution)
	var s := 1.0 / k
	for cz in range(floori((z - r) * k), floori((z + r) * k) + 1):
		for cx in range(floori((x - r) * k), floori((x + r) * k) + 1):
			if not map.is_solid(Vector2i(cx, cz)):
				continue
			var x0 := cx * s
			var x1 := (cx + 1) * s
			var off_z := z - clampf(z, cz * s, (cz + 1) * s)
			if absf(off_z) >= r - CONTACT_EPSILON:
				continue
			var reach := sqrt(r * r - off_z * off_z)
			if dx > 0.0 and x + reach > x0 and prev + reach <= x0 + FACE_EPSILON:
				x = x0 - reach
			elif dx < 0.0 and x - reach < x1 and prev - reach >= x1 - FACE_EPSILON:
				x = x1 + reach
	return x


static func _resolve_z(x: float, z: float, dz: float, r: float, map: CollisionMap) -> float:
	var prev := z - dz
	var k := float(map.resolution)
	var s := 1.0 / k
	for cx in range(floori((x - r) * k), floori((x + r) * k) + 1):
		for cz in range(floori((z - r) * k), floori((z + r) * k) + 1):
			if not map.is_solid(Vector2i(cx, cz)):
				continue
			var z0 := cz * s
			var z1 := (cz + 1) * s
			var off_x := x - clampf(x, cx * s, (cx + 1) * s)
			if absf(off_x) >= r - CONTACT_EPSILON:
				continue
			var reach := sqrt(r * r - off_x * off_x)
			if dz > 0.0 and z + reach > z0 and prev + reach <= z0 + FACE_EPSILON:
				z = z0 - reach
			elif dz < 0.0 and z - reach < z1 and prev - reach >= z1 - FACE_EPSILON:
				z = z1 + reach
	return z
