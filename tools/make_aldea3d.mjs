// One-off converter (Plan HD-0): turns the 3D prototype's village (prototypes/hd2d/data/village.json)
// into the game's zone data/zones/aldea.json ("style": "3d") and the shared definitions
// data/zones/pieces_3d.json. Positions stay in metres with decimals. The rule-side fields the
// prototype does not have (walkers, spawns, entries) are fixed here. Plants are filled in later by
// tools/freeze_plants.gd, so a run of this script keeps the plants already frozen in aldea.json.
//   node tools/make_aldea3d.mjs
import fs from "node:fs";
import { formatJson } from "./json_format.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => JSON.parse(fs.readFileSync(new URL(p, root), "utf8"));
const v = read("prototypes/hd2d/data/village.json");
const old = fs.existsSync(new URL("data/zones/aldea.json", root)) ? read("data/zones/aldea.json") : {};

// footprint (width, depth) of the loose pieces, kept in sync with Village3D.colliders
const PROPS = { well: [1, 1], cart: [1.6, 0.6], crates: [1.2, 0.6], stump: [0.6, 0.4], rock_large: [1.2, 0.6], rock_small: [0.8, 0.4],
  feast_table: [2.2, 0.9], lantern_post: [0.3, 0.3], trough: [1.8, 0.4], bonfire: [1.6, 1.2], tomb: [0.7, 0.35], garland: [0, 0] };

const NPC_MODEL = { brann: "brann" };
const npcs = v.npcs.map((n) => ({ id: n.id, model: n.model ?? NPC_MODEL[n.id] ?? "villager_m", at: n.at, facing: n.facing }));

const zone = {
  name: "ZONE_ALDEA",
  style: "3d",
  size: v.size,
  ambience: "atardecer",
  levels: [1, 5],
  hills: v.hills,
  paths: v.paths,
  areas: v.areas,
  buildings: v.buildings,
  pieces: v.pieces,
  torches: v.torches,
  scatter: v.scatter,
  plants: Array.isArray(old.plants) && old.style === "3d" ? old.plants : [],
  npcs,
  walkers: [
    { npc: "aldeano_anciano_1", route: [[22, 33.4], [34, 33.4]], speed: 1, pause_s: 4, loop: false },
    { npc: "aldeana_anciana_1", route: [[54, 34.6], [66, 34.6]], speed: 0.8, pause_s: 5, loop: false },
    { npc: "aldeano_1", route: [[40.6, 12], [40.6, 23]], speed: 1.2, pause_s: 2, loop: false },
    { npc: "aldeana_anciana_2", route: [[68, 33.4], [82, 33.4]], speed: 0.7, pause_s: 6, loop: false },
    { npc: "aldeano_anciano_2", route: [[39.4, 46], [39.4, 54]], speed: 0.9, pause_s: 4, loop: false },
  ],
  quest_points: v.points.map((p) => ({ id: p.id, at: p.at, radius: p.radius })),
  entries: { default: v.entry },
  respawn: v.entry,
  spawns: [{ type: "training_dummy", at: v.dummy, count: 1, radius: 0, respawn_s: 5 }],
  variants: { vispera: {} },
};

const pieces3d = { building_types: v.building_types, furniture: v.furniture, props: PROPS };

fs.writeFileSync(new URL("data/zones/aldea.json", root), formatJson(zone));
fs.writeFileSync(new URL("data/zones/pieces_3d.json", root), formatJson(pieces3d));
console.log(`aldea.json: ${zone.buildings.length} buildings, ${npcs.length} npcs, ${zone.plants.length} plants`);
