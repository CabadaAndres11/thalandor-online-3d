class_name Balance
extends RefCounted
## Game-wide tuning constants loaded from data/balance.json.

const DEFAULT_PATH := "res://data/balance.json"

var move_speed: float = 5.0
var player_radius: float = 0.4
var tick_rate: int = 30
var interp_delay_ms: int = 100
var correction_ms: int = 100
var input_redundancy: int = 3
var max_pending_inputs: int = 4
var timeout_s: float = 5.0
var chat_max_len: int = 120
var port: int = 24680
var max_players: int = 4
## WebRTC: relay server that introduces players (tools/signaling) and STUN server.
var signaling_url: String = ""
var stun_url: String = ""
## Combat (Plan 3). Times in seconds; the simulation converts them to ticks.
var armor_k: float = 60.0
var mitigation_cap: float = 0.75
var crit_multiplier: float = 1.5
var damage_variance: float = 0.1
var gcd_s: float = 0.5
var dodge_distance: float = 3.0
## Plan HD-0: metres a basic melee attack steps forward in 3D zones (the sword combo's lunge).
var attack_step_m: float = 0.3
## Seconds a player cannot walk after a basic melee attack in 3D zones (the swing plays out).
var attack_lock_s: float = 0.45
var dodge_s: float = 0.2
var dodge_invuln_s: float = 0.3
var dodge_cooldown_s: float = 3.0
var in_combat_s: float = 5.0
## Players out of combat heal this share of their max life per second (plus spirit regen).
var out_of_combat_hp_pct: float = 0.02
var revive_hold_s: float = 3.0
var revive_range: float = 2.0
var revive_hp_pct: float = 0.3
## Downed players bleed out (die and respawn) after this long without a revive.
var downed_s: float = 30.0
var respawn_s: float = 3.0
var group_hp_scale: float = 0.75
var threat_switch_margin: float = 0.1
var boss_respawn_s: float = 180.0
var max_monsters_per_snapshot: int = 32
## Elite monsters: size (body and hit radius), health and damage multipliers.
var elite_scale: float = 1.3
var elite_hp_mult: float = 2.5
var elite_damage_mult: float = 1.4
## Progression (Plan 4): experience curve (see Xp).
var xp: Dictionary = {}
## Monster level scaling per level above 1 (hp, damage, armor) and arena level limits.
var monster_scaling: Dictionary = {}
## Extra armor constant per attacker level above 1 (armor loses value against stronger foes).
var armor_k_per_level: float = 6.0
## Attribute effects, soft caps and stat caps (see Attributes, Progression).
var attributes: Dictionary = {}
## Gold per character level that a reset of attributes or talents costs (Plan 8.3b).
var reset_gold_per_level: int = 20
## Mastery per direction: {stat, value}; "half_at" is the rank that gives half of the linear value.
var masteries: Dictionary = {}


static func load_from(path: String = DEFAULT_PATH) -> Balance:
	var b := Balance.new()
	if not FileAccess.file_exists(path):
		return b
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
	if not parsed is Dictionary:
		return b
	var data: Dictionary = parsed
	for key: String in data:
		var current: Variant = b.get(key)
		if current == null:
			continue
		match typeof(current):
			TYPE_INT:
				b.set(key, int(data[key]))
			TYPE_STRING:
				b.set(key, str(data[key]))
			TYPE_FLOAT:
				b.set(key, float(data[key]))
			TYPE_DICTIONARY:
				if data[key] is Dictionary:
					b.set(key, data[key])
	return b


## Seconds -> whole simulation ticks (at least 1 for positive times).
func ticks(seconds: float) -> int:
	return 0 if seconds <= 0.0 else maxi(1, roundi(seconds * tick_rate))


## Seconds per simulation tick.
func dt() -> float:
	return 1.0 / float(tick_rate)
