// Generates data/village.json from the approved plan (docs/Referencia/Aldea HD-2D plano v1.svg).
// World metres = SVG units / 10 + 4 m grass margin. Run: node tools/make_village.mjs
import { writeFileSync } from "node:fs";
const M = 4, s = (v) => +(v / 10 + M).toFixed(2);
const B = (id, type, x, y, w, h, door, interior) => ({ id, type, at: [s(x), s(y)], size: [w / 10, h / 10], door, interior });

const buildings = [
  B("forja", "forge", 240, 175, 100, 80, "south", [
    { item: "forge_hearth", at: [1.6, 1.4] }, { item: "anvil", at: [4.2, 2.4] }, { item: "barrels", at: [8.4, 1.2] },
    { item: "shelf", at: [6.5, 0.6] }, { item: "bed", at: [8.8, 5.6] }, { item: "table", at: [6.2, 5.6] }, { item: "chair", at: [5.2, 5.6] }]),
  B("casa_mira", "timber", 450, 185, 70, 65, "south", [
    { item: "bed", at: [1.0, 1.4] }, { item: "fireplace", at: [5.6, 0.6] }, { item: "table", at: [4.6, 3.2] },
    { item: "chair", at: [3.6, 3.2] }, { item: "rug", at: [2.6, 4.0] }, { item: "shelf", at: [3.0, 0.6] }]),
  B("panaderia", "bakery", 440, 370, 80, 65, "north", [
    { item: "oven", at: [1.4, 5.3] }, { item: "counter", at: [4.6, 3.0] }, { item: "barrels", at: [7.0, 5.6] },
    { item: "shelf", at: [5.8, 5.9] }, { item: "table", at: [1.6, 2.4] }]),
  B("casa_edda", "small", 255, 370, 70, 60, "north", [
    { item: "bed", at: [5.8, 4.6] }, { item: "fireplace", at: [1.2, 5.4] }, { item: "chair", at: [2.4, 4.2] },
    { item: "rug", at: [3.6, 3.2] }, { item: "shelf", at: [4.0, 5.4] }]),
  B("casa_cazador", "hunter", 590, 140, 65, 60, "south", [
    { item: "bed", at: [1.0, 1.4] }, { item: "fireplace", at: [5.4, 0.6] }, { item: "table", at: [4.4, 3.0] },
    { item: "pelt", at: [2.8, 3.6] }, { item: "barrels", at: [3.0, 0.7] }]),
  B("vecino_oeste", "small", 25, 175, 65, 60, "south", [
    { item: "bed", at: [1.0, 1.4] }, { item: "table", at: [4.4, 2.6] }, { item: "chair", at: [3.4, 2.6] }, { item: "fireplace", at: [5.4, 0.6] }]),
  B("vecino_este", "timber", 690, 190, 65, 60, "south", [
    { item: "bed", at: [5.4, 1.4] }, { item: "table", at: [2.0, 2.6] }, { item: "chair", at: [3.0, 2.6] }, { item: "shelf", at: [1.6, 0.6] }]),
  B("iglesia", "church", 575, 360, 80, 70, "north", [
    { item: "altar", at: [4.0, 6.2] }, { item: "pew", at: [2.2, 3.0] }, { item: "pew", at: [5.8, 3.0] },
    { item: "pew", at: [2.2, 4.4] }, { item: "pew", at: [5.8, 4.4] }]),
  B("establo", "barn", 15, 340, 75, 70, "east", [
    { item: "hay", at: [1.4, 1.4] }, { item: "hay", at: [1.4, 5.6] }, { item: "trough_in", at: [4.2, 6.2] }, { item: "barrels", at: [5.6, 0.8] }]),
];

// fence around the ranch (svg 10,335 170x140), open on the north side by the street and joined to the stable
const fence = [];
const fx = s(10), fz = s(335), fw = 17, fd = 14;
for (let x = fx; x < fx + fw - 0.1; x += 2) {
  if (x > fx + 10 && x < fx + 14) continue; // gate towards the street
  if (x + 2 > s(90)) fence.push({ id: "fence", at: [x, fz], rot: 0 });
}
for (let x = fx; x < fx + fw - 0.1; x += 2) fence.push({ id: "fence", at: [x, fz + fd], rot: 0 });
for (let z = s(410); z < fz + fd - 0.1; z += 2) fence.push({ id: "fence", at: [fx, z], rot: 90 });
for (let z = fz; z < fz + fd - 0.1; z += 2) fence.push({ id: "fence", at: [fx + fw, z], rot: 90 });

const plaza = [44, 34];
const layout = {
  size: [88, 68],
  building_types: {
    forge:  { wall: "wall_stone",   roof: "roof_tiles",  floor: "cobble", wall_h: 3.0, chimney: true },
    small:  { wall: "wall_plaster", roof: "roof_thatch", floor: "wood",   wall_h: 2.6 },
    timber: { wall: "wall_plaster", roof: "roof_tiles",  floor: "wood",   wall_h: 2.8, timber: true },
    bakery: { wall: "wall_plaster", roof: "roof_tiles",  floor: "cobble", wall_h: 2.8, chimney: true },
    hunter: { wall: "wall_log",     roof: "roof_thatch", floor: "wood",   wall_h: 2.6 },
    barn:   { wall: "wood",         roof: "roof_thatch", floor: "dirt",   wall_h: 3.0 },
    church: { wall: "wall_white",   roof: "roof_tiles",  floor: "cobble", wall_h: 3.4, tower: [2.4, 2.4, 7.0, 1.6] },
  },
  furniture: {
    bed: { size: [1.0, 2.0], h: 0.55, tex: "wood", top: "cloth_red" },
    table: { size: [1.4, 0.9], h: 0.8, tex: "wood" },
    chair: { size: [0.5, 0.5], h: 0.5, tex: "wood" },
    shelf: { size: [1.6, 0.4], h: 2.0, tex: "wood" },
    fireplace: { size: [1.4, 0.6], h: 1.6, tex: "wall_stone", glow: true },
    oven: { size: [1.8, 1.6], h: 1.5, tex: "wall_stone", glow: true },
    forge_hearth: { size: [2.0, 1.6], h: 1.0, tex: "forge_stone", glow: true },
    anvil: { size: [0.9, 0.5], h: 0.8, tex: "iron" },
    barrels: { size: [1.2, 0.8], h: 1.0, tex: "wood" },
    counter: { size: [2.4, 0.8], h: 1.0, tex: "wood" },
    rug: { size: [2.0, 1.4], h: 0.03, tex: "cloth_red", walk: true },
    pelt: { size: [1.6, 1.2], h: 0.03, tex: "pelt", walk: true },
    pew: { size: [2.4, 0.6], h: 0.55, tex: "wood" },
    altar: { size: [1.8, 0.8], h: 1.1, tex: "wall_white", top: "cloth_red" },
    hay: { size: [1.4, 1.4], h: 1.0, tex: "hay" },
    trough_in: { size: [1.8, 0.6], h: 0.5, tex: "wood" },
  },
  paths: [
    { points: [[0, 34], [88, 34]], width: 3.6, terrain: "road" },
    { points: [[40, 0], [40, 34]], width: 3.6, terrain: "road" },
    { points: [[40, 34], [40, 56]], width: 2.4, terrain: "road" },
    { points: [[33, 15], [40, 15]], width: 1.4, terrain: "dirt" },
    { points: [[33, 9], [33, 15]], width: 1.4, terrain: "dirt" },
    { points: [[33, 29.5], [33, 34]], width: 1.4, terrain: "dirt" },
    { points: [[52.5, 29], [52.5, 34]], width: 1.2, terrain: "dirt" },
    { points: [[66.25, 24], [66.25, 34]], width: 1.2, terrain: "dirt" },
    { points: [[76.25, 29], [76.25, 34]], width: 1.2, terrain: "dirt" },
    { points: [[9.75, 27.5], [9.75, 34]], width: 1.2, terrain: "dirt" },
    { points: [[33, 34], [33, 41]], width: 1.2, terrain: "dirt" },
    { points: [[52, 34], [52, 41]], width: 1.2, terrain: "dirt" },
    { points: [[65.5, 34], [65.5, 40]], width: 1.2, terrain: "dirt" },
    { points: [[27.5, 25.5], [28, 25.5]], width: 1.2, terrain: "dirt" },
  ],
  areas: [
    { kind: "plaza", center: plaza, radius: 7.2 },
    { kind: "dirt", area: [20, 22, 7.7, 7.5] },
    { kind: "meadow", area: [60, 4, 24, 11] },
    { kind: "water", area: [0, 58, 37.4, 10] },
    { kind: "water", area: [42.6, 58, 45.4, 10] },
    { kind: "bridge", area: [37.4, 57, 5.2, 11] },
    { kind: "reserved", area: [64, 49.5, 15, 4.5] },
  ],
  buildings,
  pieces: [
    { id: "bonfire", at: plaza },
    { id: "feast_table", at: [40.5, 31] }, { id: "feast_table", at: [47.5, 31] },
    { id: "feast_table", at: [40.5, 37.5] }, { id: "feast_table", at: [47.5, 37.5] },
    { id: "garland", at: [41, 29] }, { id: "garland", at: [47, 29] },
    { id: "well", at: [55, 37] }, { id: "cart", at: [57, 44] }, { id: "crates", at: [46.5, 46] },
    { id: "crates", at: [37.5, 28] }, { id: "stump", at: [24, 30.6] },
    { id: "rock_small", at: [27.5, 10.4] }, { id: "rock_small", at: [30.2, 10.9] }, { id: "rock_small", at: [32.9, 10.4] },
    { id: "rock_large", at: [17, 9] }, { id: "rock_small", at: [84, 50] },
    { id: "trough", at: [16, 46] },
    ...fence,
  ],
  torches: [[37.5, 31.5], [50.5, 31.5], [37.5, 36.5], [50.5, 36.5], [36.5, 31]],
  npcs: [
    { id: "brann", at: [36.5, 25.2], facing: 0 },
    { id: "mira", at: [52.5, 27.2], facing: 0 },
    { id: "panadero", at: [54.6, 42.6], facing: 0 },
    { id: "cazador", at: [66.6, 20.8], facing: 0 },
    { id: "anciana_cantora", at: [34.8, 43.2], facing: 0 },
  ],
  points: [
    { id: "mira_casa", at: [52.5, 27.5], radius: 2.2 },
    { id: "colina", at: [31, 11.5], radius: 3 },
    { id: "plaza", at: plaza, radius: 4 },
  ],
  beasts: [{ model: "wolf", at: [72, 9] }, { model: "goblin", at: [44, 7] }],
  entry: [31, 27.5],
  dummy: [23.8, 25.5],
  scatter: [
    { area: [0, 0, 18, 18], density: 0.1, seed: 11 },
    { area: [44, 0, 14, 16], density: 0.08, seed: 12 },
    { area: [84, 0, 4, 58], density: 0.1, seed: 13 },
    { area: [0, 18, 4, 40], density: 0.1, seed: 14 },
    { area: [19, 12, 9, 9], density: 0.05, seed: 15 },
    { area: [44, 48, 18, 9], density: 0.05, seed: 16 },
    { area: [78, 36, 6, 20], density: 0.06, seed: 17 },
  ],
};

const out = JSON.stringify(layout, null, "\t").replace(/\[\s+([^\[\]{}]*?)\s+\]/g, (m, a) => "[" + a.replace(/\s+/g, " ") + "]")
  .replace(/\{\s+([^{}\[\]]*(?:\[[^\[\]]*\][^{}\[\]]*)*)\s+\}/g, (m, a) => (m.length < 180 ? "{" + a.replace(/\s*\n\s*/g, " ") + "}" : m));
writeFileSync(new URL("../data/village.json", import.meta.url), out + "\n");
console.log("village.json written:", buildings.length, "buildings,", layout.pieces.length, "pieces");
