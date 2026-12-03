// World pieces (Plan 8.1): village houses, fences, the forest, rocks and the crypt, at
// 5 cm voxels (shown at scale 0.5 like the props), and their footprint: the 1 m cells
// (20 voxels) they block, read from their base (voxels under 1.2 m).
//   node tools/art/make_world.mjs <out dir> <pieces.json path>
//   (assets/world and data/zones/pieces.json)
// Each piece is drawn with its origin at the corner of its cell (0, 0): voxel x 0..19 is
// cell 0. Godot axes (Y up). Trees stand on the centre of their cell.
import fs from "node:fs";
import { formatJson } from "../json_format.mjs";
import { fileURLToPath } from "node:url";
import { write, Shape, GLOW, SHADE, LIGHT, TEX_D, TEX_L, TINT_PRIMARY, TINT_SECONDARY } from "./vox.mjs";
import { ellipsoid, capsule, cylinder, roundBox, carve, noise3 } from "./sculpt.mjs";
import { villagePieces } from "./goblin_village.mjs";
import { nestPieces } from "./spider_nest.mjs";
import { fungalWorldPieces } from "./fungal_world.mjs";
import { fungalValleyPieces } from "./fungal_valley.mjs";
import { fungalForestPieces } from "./fungal_forest.mjs";
import { fungalColonyPieces, KIN_PALETTE } from "./fungal_colony.mjs";
import { armorV2 } from "./gear_armor_v2.mjs";
import { gearWeaponsV2 } from "./gear_weapons_v2.mjs";

export const CELL = 20; // voxels per metre-cell
const BASE_H = 24; // voxels under this height block the cell (1.2 m)
// Small pieces: no shadow and a shorter draw distance (Plan 8.1.1).
export const SMALL_PIECES = ["bush", "rock_small", "stump", "torch"];
// Ground details (Plan 8.1.3): tiny, no shadow, only seen up close; ZoneView sows them.
export const DECOR = ["grass_tuft", "flower_blue", "flower_white", "flower_yellow", "pebbles"];

const WOOD = 1, WOOD_D = 2, WOOD_L = 3, PLANK = 4, PLANK_D = 5, THATCH = 6, THATCH_D = 7, THATCH_L = 8,
  STONE = 9, STONE_D = 10, STONE_L = 11, MOSS = 12, LEAF = 13, LEAF_D = 14, LEAF_L = 15, PINE = 16, PINE_D = 17,
  BARK = 18, BARK_D = 19, IRON = 20, IRON_L = 21, PLASTER = 22, PLASTER_D = 23, WATER = 24, COAL = 25, HAY = 26;
const PALETTE = {
  [WOOD]: "#6b4528", [WOOD_D]: "#4b2f1b", [WOOD_L]: "#86593a", [PLANK]: "#8a6a45", [PLANK_D]: "#6d5133",
  [THATCH]: "#b08d4a", [THATCH_D]: "#8a6c33", [THATCH_L]: "#caa85f", [STONE]: "#7d7870", [STONE_D]: "#5d5953",
  [STONE_L]: "#99948a", [MOSS]: "#55683a", [LEAF]: "#3f7a32", [LEAF_D]: "#2c5a24", [LEAF_L]: "#5a9640",
  [PINE]: "#2e5a36", [PINE_D]: "#1f4027", [BARK]: "#5a4030", [BARK_D]: "#3f2c20", [IRON]: "#3a3a40",
  [IRON_L]: "#62626b", [PLASTER]: "#d8ccb2", [PLASTER_D]: "#b8aa8e", [WATER]: "#3d6f8f", [COAL]: "#22160f",
  [HAY]: "#d1b060", [GLOW]: "#ffb347", [27]: "#8a3b32", [28]: "#6a2b25",
  [29]: "#9a4a32", [30]: "#7a3826", [31]: "#b8644a", [32]: "#4f7fd6", [33]: "#eeeae0", [34]: "#e8c73a",
  [35]: "#5f9a40", [36]: "#477a30", [37]: "#7fb552",
  [38]: "#3a3530", [39]: "#5b4632", [40]: "#c8bc9a", [41]: "#a89b78", [42]: "#2f4f8f", [43]: "#d4a62a",
  [44]: "#b9b2a4", [45]: "#9b9486", [46]: "#8a2a2a", [47]: "#6a1e1e", [48]: "#7a5232",
  [49]: "#e6e0d0", [50]: "#c9c1ac", [51]: "#f4efe2", [52]: "#3c7a38", [53]: "#2c5e2a", [54]: "#5d86bd", [55]: "#e29ac0", [56]: "#2e4f8f",
  [57]: "#8e9096", [58]: "#6c6e74", [59]: "#aeb0b5", [60]: "#0e0c10",
};
// Plan 9 (the zombie mansion): grave stone (base, dark, light), turned earth (light, dark),
// dead wood (base, dark), the mansion's wallpaper (base, dark), wrought iron, dried blood,
// cobweb, a green glow and candle wax.
const GRAVE = 61, GRAVE_D = 62, GRAVE_L = 63, SOIL = 64, SOIL_D = 65, DEADWOOD = 66, DEADWOOD_D = 67,
  PAPER = 68, PAPER_D = 69, WROUGHT = 70, GORE = 71, WEB = 72, GREEN = 73, WAX = 74;
// Their own palette, so the older pieces (and their files) stay as they were.
const UNDEAD_PALETTE = {
  ...PALETTE,
  [61]: "#6e7377", [62]: "#50555a", [63]: "#8c9196", [64]: "#3a3026", [65]: "#2a221b", [66]: "#7a7570", [67]: "#5b5650",
  [68]: "#6e3038", [69]: "#4e2228", [70]: "#2b2a2e", [71]: "#5e1a1a", [72]: "#c9c4b8", [73]: "#4dff5a", [74]: "#e8dcc0",
};
// Palace rooms (2026-11-27): grey granite for the warrior statues and the dark of a stairwell.
const GRANITE = 57, GRANITE_D = 58, GRANITE_L = 59, DARKNESS = 60;
// Plan 8.3b: city stone (light and dark), the palace red (light and dark) and a horse's coat.
const CSTONE = 44, CSTONE_D = 45, RED = 46, RED_D = 47, HORSE = 48;
// Plan 8.3a: ash, earth, army canvas (light and dark), the kingdom's blue and gold.
// Plan 8.3f: marble (base, dark, light), garden greens, a pink flower, window glass, a darker blue.
const MARBLE = 49, MARBLE_D = 50, MARBLE_L = 51, HEDGE = 52, HEDGE_D = 53, GLASS = 54, FLOWER_P = 55, ROYAL_D = 56;
const ASH = 38, EARTH = 39, CANVAS = 40, CANVAS_D = 41, ROYAL = 42, ROYAL_GOLD = 43;

// Two or three tones of a material mixed in patches of 3 voxels (Plan 8.1.1: less grain,
// and equal faces side by side merge into far fewer triangles).
function paint(s, from, tones, seed) {
  for (const v of s.cells.values()) {
    if (v[3] !== from) continue;
    const n = noise3(Math.floor(v[0] / 3), Math.floor(v[1] / 3), Math.floor(v[2] / 3), seed);
    v[3] = n < 0.25 ? tones[1] : n > 0.8 ? tones[2] ?? tones[0] : tones[0];
  }
  return s;
}

function merge(...shapes) {
  const out = new Shape();
  for (const s of shapes) for (const [x, y, z, i] of s.cells.values()) out.put(x, y, z, i);
  return out;
}

// A gabled thatched roof over [x0, x1] × [z0, z1] starting at height y, ridge along x.
function roof(s, x0, x1, z0, z1, y, overhang = 3) {
  const half = (z1 - z0) / 2 + overhang;
  const mid = (z0 + z1) / 2;
  for (let h = 0; h <= half; h++) {
    for (let x = x0 - overhang; x <= x1 + overhang; x++) {
      for (const z of [Math.round(mid - half + h), Math.round(mid + half - h)]) {
        s.put(x, y + h, z, THATCH).put(x, y + h - 1, z, THATCH_D);
      }
    }
  }
  return paint(s, THATCH, [THATCH, THATCH_D, THATCH_L], 7);
}

// Walkable houses (Plan 8.1.1): 10 cm voxels (shown at scale 1.0), w × d cells, four
// parts so the game can open a house when its player steps inside: the floor with its
// furniture, the walls (3 m), the same walls cut at 1 m, and the roof. The wall ring
// blocks its cells but for a 2-cell door in the middle of the front (+Z); large
// furniture blocks its cells too. Origin at the corner of cell (0, 0).
export const HOUSE_CELL = 10;
const HOUSE_H = 30, CUT_H = 10;
const BRICK = 29, BRICK_D = 30, BRICK_L = 31, FLOWER_B = 32, FLOWER_W = 33, FLOWER_Y = 34, GRASS = 35, GRASS_D = 36, GRASS_L = 37;

// Bricks: courses of 2 voxels, staggered joints in mortar-dark tone.
function brick(s, x0, y0, z0, x1, y1, z1) {
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
    const course = Math.floor(y / 2);
    const along = (x1 - x0 >= z1 - z0 ? x : z) + (course % 2) * 2;
    s.put(x, y, z, y % 2 === 0 || along % 4 === 0 ? BRICK_D : (noise3(x >> 1, y >> 1, z >> 1, 3) > 0.7 ? BRICK_L : BRICK));
  }
  return s;
}

// A roof of planks (instead of thatch): the same gable, in boards with dark seams.
function plankRoof(s) {
  for (const v of s.cells.values()) {
    if (v[3] === THATCH || v[3] === THATCH_D || v[3] === THATCH_L) v[3] = v[0] % 4 === 0 ? PLANK_D : (v[3] === THATCH_D ? WOOD : PLANK);
  }
  return s;
}

function houseParts(w, d, furnish = () => {}, style = {}) {
  const C = HOUSE_CELL, W = w * C, D = d * C, HH = style.tall ? HOUSE_H * 2 : HOUSE_H;
  const floor = new Shape(), walls = new Shape(), roofShape = new Shape();
  const door = [[Math.floor(w / 2) - 1, d - 1], [Math.floor(w / 2), d - 1]];
  const dx0 = door[0][0] * C, dx1 = (door[1][0] + 1) * C - 1;
  // Stone footing and plank floor.
  floor.box(0, 0, 0, W - 1, 0, D - 1, STONE);
  paint(floor, STONE, [STONE, STONE_D, STONE_L], 3);
  floor.box(3, 0, 3, W - 4, 0, D - 4, PLANK);
  floor.box(dx0, 0, D - 3, dx1, 0, D - 1, PLANK);
  for (let x = 3; x <= W - 4; x += 4) floor.box(x, 0, 3, x, 0, D - 4, PLANK_D); // board seams
  // Plaster walls 3 voxels thick on the outer edge of the ring, timber corners and beams.
  walls.box(0, 1, 0, W - 1, HH, 2, PLASTER).box(0, 1, D - 3, W - 1, HH, D - 1, PLASTER);
  walls.box(0, 1, 0, 2, HH, D - 1, PLASTER).box(W - 3, 1, 0, W - 1, HH, D - 1, PLASTER);
  paint(walls, PLASTER, [PLASTER, PLASTER_D], 5);
  // Plan 8.3d: the village's other houses. Logs: horizontal trunks; beams: timber framing
  // over the plaster; barn: vertical boards.
  if (style.logs) for (const v of walls.cells.values()) v[3] = v[1] % 4 === 0 ? WOOD_D : (v[1] % 4 === 2 ? WOOD_L : WOOD);
  if (style.barn) for (const v of walls.cells.values()) v[3] = (v[0] + v[2]) % 5 === 0 ? PLANK_D : PLANK;
  if (style.beams) for (const v of walls.cells.values()) {
    if (v[3] !== PLASTER && v[3] !== PLASTER_D) continue;
    const along = (v[2] <= 2 || v[2] >= D - 3) ? v[0] : v[2];
    if (along % 12 < 2 || v[1] === HOUSE_H || v[1] === HOUSE_H + 1 || (along % 12 - 2) === Math.floor(((v[1] - 1) % HOUSE_H) / 3)) v[3] = WOOD_D;
  }
  if (style.stone) { // the forge (Plan 8.1.3): rough stone, darker at the foot
    for (const v of walls.cells.values()) v[3] = v[1] < 6 ? STONE_D : STONE;
    paint(walls, STONE, [STONE, STONE_D, STONE_L], 51);
  }
  for (const x of [0, W - 3]) for (const z of [0, D - 3]) walls.box(x, 1, z, x + 2, HH, z + 2, WOOD);
  for (const y of style.tall ? [1, HOUSE_H, HH] : [1, HH]) {
    walls.box(0, y, 0, W - 1, y, 2, WOOD).box(0, y, D - 3, W - 1, y, D - 1, WOOD);
    walls.box(0, y, 0, 2, y, D - 1, WOOD).box(W - 3, y, 0, W - 1, y, D - 1, WOOD);
  }
  walls.remove(dx0, 1, D - 3, dx1, 21, D - 1); // doorway
  walls.box(dx0 - 1, 1, D - 3, dx0 - 1, 22, D - 1, WOOD).box(dx1 + 1, 1, D - 3, dx1 + 1, 22, D - 1, WOOD);
  walls.box(dx0 - 1, 22, D - 3, dx1 + 1, 22, D - 1, WOOD);
  for (const x of [C + 3, W - C - 7]) if (x + 4 < dx0 - 1 || x > dx1 + 1) walls.remove(x, 13, D - 3, x + 4, 18, D - 1); // front windows
  walls.remove(Math.floor(W / 2) - 2, 13, 0, Math.floor(W / 2) + 2, 18, 2); // back window
  const cut = new Shape();
  for (const v of walls.cells.values()) if (v[1] <= CUT_H) cut.put(v[0], v[1], v[2], v[3]);
  // Gabled thatch, ridge along x.
  roof(roofShape, 0, W - 1, 0, D - 1, HH + 1, 3);
  // The gable ends under the roof are closed (plaster with a timber edge); they belong to
  // the roof, so they go with it when the house opens.
  {
    const half = (D - 1) / 2 + 3, mid = (D - 1) / 2;
    for (let h = 0; h <= half; h++) {
      const z0 = Math.round(mid - half + h) + 1, z1 = Math.round(mid + half - h) - 1;
      for (const x of [0, 1, 2, W - 3, W - 2, W - 1]) for (let z = Math.max(z0, 0); z <= Math.min(z1, D - 1); z++) {
        roofShape.put(x, HH + 1 + h, z, z === Math.max(z0, 0) || z === Math.min(z1, D - 1) ? WOOD : (style.stone ? STONE : PLASTER));
      }
    }
    paint(roofShape, PLASTER, [PLASTER, PLASTER_D], 47);
    paint(roofShape, STONE, [STONE, STONE_D, STONE_L], 49);
  }
  if (style.planks) plankRoof(roofShape);
  const blocked = new Set();
  const block = (cx, cz) => blocked.add(cx + "," + cz);
  const lights = [];
  furnish({ floor, roof: roofShape, W, D, C, block, lights });
  const footprint = [], interior = [];
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) {
    const ring = x === 0 || z === 0 || x === w - 1 || z === d - 1;
    const isDoor = door.some(([a, b]) => a === x && b === z);
    if (ring && !isDoor) footprint.push([x, z]);
    else if (!ring) {
      interior.push([x, z]);
      if (blocked.has(x + "," + z)) footprint.push([x, z]);
    }
  }
  footprint.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return { parts: { floor, walls, walls_cut: cut, roof: roofShape }, footprint, interior, door, lights };
}

// Furniture, drawn in a cell (cx, cz) of a house; each one blocks its cells.
const CLOTH = 27, CLOTH_D = 28;
function bed(f, cx, cz) { // two cells long along z
  const x0 = cx * f.C, z0 = cz * f.C;
  f.floor.box(x0 + 1, 1, z0 + 1, x0 + 8, 4, z0 + 18, WOOD).box(x0 + 1, 5, z0 + 1, x0 + 8, 6, z0 + 18, CLOTH);
  f.floor.box(x0 + 2, 7, z0 + 2, x0 + 7, 7, z0 + 5, PLASTER).box(x0 + 1, 5, z0 + 7, x0 + 8, 6, z0 + 8, CLOTH_D);
  f.block(cx, cz);
  f.block(cx, cz + 1);
}
function table(f, cx, cz, len = 1) { // len cells along x
  const x0 = cx * f.C, z0 = cz * f.C, x1 = (cx + len) * f.C - 1;
  f.floor.box(x0 + 1, 8, z0 + 1, x1 - 1, 8, z0 + 8, PLANK);
  for (const x of [x0 + 2, x1 - 2]) for (const z of [z0 + 2, z0 + 7]) f.floor.box(x, 1, z, x, 7, z, WOOD);
  f.floor.box(x0 + 3, 9, z0 + 3, x0 + 4, 10, z0 + 4, IRON_L); // a mug
  for (let i = 0; i < len; i++) f.block(cx + i, cz);
}
function chest(f, cx, cz) {
  const x0 = cx * f.C, z0 = cz * f.C;
  f.floor.box(x0 + 2, 1, z0 + 3, x0 + 7, 5, z0 + 7, WOOD).box(x0 + 2, 6, z0 + 3, x0 + 7, 6, z0 + 7, WOOD_L);
  f.floor.box(x0 + 2, 4, z0 + 2, x0 + 7, 4, z0 + 2, IRON).put(x0 + 4, 3, z0 + 2, IRON_L);
  f.block(cx, cz);
}
function shelf(f, cx, cz) {
  const x0 = cx * f.C, z0 = cz * f.C;
  f.floor.box(x0 + 1, 1, z0 + 1, x0 + 8, 18, z0 + 3, WOOD);
  for (const y of [6, 12]) f.floor.box(x0 + 2, y, z0 + 1, x0 + 7, y + 1, z0 + 2, HAY);
  f.block(cx, cz);
}
// Plan 9.3, the weaver's workshop: a loom (two cells along x) with a half-woven cloth, and a
// spinning wheel with a skein of pale spider silk.
function loom(f, cx, cz) {
  const x0 = cx * f.C, z0 = cz * f.C, x1 = x0 + 2 * f.C - 1;
  for (const x of [x0 + 1, x1 - 1]) f.floor.box(x, 1, z0 + 2, x + 1, 22, z0 + 3, WOOD).box(x, 1, z0 + 7, x + 1, 12, z0 + 8, WOOD);
  f.floor.box(x0 + 1, 22, z0 + 2, x1 - 1, 23, z0 + 3, WOOD_L).box(x0 + 1, 10, z0 + 7, x1 - 1, 11, z0 + 8, WOOD_L);
  for (let x = x0 + 3; x <= x1 - 3; x++) for (let y = 12; y <= 21; y++) f.floor.put(x, y, z0 + 3 + (y < 15 ? 1 : 0), y > 16 ? PLASTER : ((x + y) % 4 < 2 ? ROYAL : CLOTH));
  f.floor.box(x0 + 4, 9, z0 + 4, x1 - 4, 9, z0 + 6, PLASTER); // the warp threads
  f.block(cx, cz); f.block(cx + 1, cz);
}
function spinningWheel(f, cx, cz) {
  const x0 = cx * f.C, z0 = cz * f.C;
  f.floor.box(x0 + 2, 1, z0 + 2, x0 + 7, 5, z0 + 3, WOOD);
  for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI * 2; f.floor.put(Math.round(x0 + 5 + Math.cos(t) * 4), Math.round(12 + Math.sin(t) * 4), z0 + 5, WOOD_L); }
  for (let k = 0; k < 4; k++) { const t = k * 0.8; f.floor.put(Math.round(x0 + 5 + Math.cos(t) * 2), Math.round(12 + Math.sin(t) * 2), z0 + 5, WOOD); }
  f.floor.box(x0 + 5, 5, z0 + 5, x0 + 5, 12, z0 + 5, WOOD_D);
  f.floor.box(x0 + 1, 6, z0 + 6, x0 + 3, 9, z0 + 8, PLASTER); // a skein of white silk
  f.block(cx, cz);
}
function bolts(f, cx, cz) { // a table heaped with bolts of cloth and silk
  table(f, cx, cz, 2);
  const x0 = cx * f.C, z0 = cz * f.C;
  for (const [x, c] of [[2, ROYAL], [6, CLOTH], [10, PLASTER], [14, RED_D]]) f.floor.box(x0 + x, 9, z0 + 2, x0 + x + 2, 11, z0 + 7, c);
}
// Ilsa's workshop (Plan 9.3): long and low beside the tall city houses, timber-framed, a striped
// awning over the front, and a hanging sign by the door painted with a spool and a needle.
function workshop() {
  const h = houseParts(10, 5, (f) => { loom(f, 1, 1); spinningWheel(f, 7, 1); chest(f, 8, 1); bolts(f, 1, 3); shelf(f, 8, 3); }, { beams: true, planks: true });
  const C = HOUSE_CELL, W = 10 * C, D = 5 * C, walls = h.parts.walls;
  for (let z = D; z <= D + 7; z++) { // the awning, sloping down from the wall, red and cream stripes
    const y = 27 - Math.floor((z - D) * 0.7);
    for (let x = 4; x <= W - 5; x++) walls.put(x, y, z, Math.floor(x / 5) % 2 ? RED : PLASTER);
  }
  for (let x = 4; x <= W - 5; x += 3) walls.put(x, 27 - 5, D + 8, Math.floor(x / 5) % 2 ? RED : PLASTER); // its fringe
  // The sign: an iron arm out of the wall right of the door, a board hanging from two chains.
  const sx = 66, sz = D + 4;
  walls.box(sx - 1, 25, D, sx, 25, D + 9, IRON).box(sx - 1, 24, D + 1, sx, 24, D + 1, IRON);
  for (const zz of [sz - 2, sz + 2]) walls.box(sx, 21, zz, sx, 24, zz, IRON_L);
  walls.box(sx, 11, sz - 4, sx + 1, 20, sz + 4, WOOD_L).box(sx, 11, sz - 4, sx + 1, 11, sz + 4, WOOD_D).box(sx, 20, sz - 4, sx + 1, 20, sz + 4, WOOD_D);
  for (const side of [sx - 1, sx + 2]) { // the painting, on both faces: a spool of red thread and a needle
    walls.box(side, 13, sz - 2, side, 18, sz - 2, WOOD_D).box(side, 13, sz + 1, side, 18, sz + 1, WOOD_D);
    walls.box(side, 14, sz - 1, side, 17, sz, RED);
    for (let k = 0; k < 6; k++) walls.put(side, 12 + k, sz + 3 - Math.floor(k / 3), IRON_L);
  }
  // A second sign on the end wall that faces the main street (local x 0), seen from the road.
  {
    const ez = Math.floor(D / 2);
    walls.box(-9, 25, ez, 0, 25, ez + 1, IRON);
    for (const xx of [-7, -2]) walls.box(xx, 21, ez, xx, 24, ez, IRON_L);
    walls.box(-9, 9, ez - 1, 0, 20, ez + 2, WOOD_L).box(-9, 9, ez - 1, 0, 9, ez + 2, WOOD_D).box(-9, 20, ez - 1, 0, 20, ez + 2, WOOD_D);
    for (const zz of [ez - 2, ez + 3]) {
      walls.box(-7, 11, zz, -2, 18, zz, WOOD_D); walls.box(-6, 12, zz, -3, 17, zz, RED);
      for (let k = 0; k < 8; k++) walls.put(-8 + k, 11 + k, zz, IRON_L);
    }
  }
  // Bolts of cloth drying on a rail along the front, left of the door.
  for (let x = 6; x <= 34; x += 7) walls.box(x, 6, D, x + 4, 19, D, [ROYAL, CLOTH, RED_D, PLASTER, CLOTH_D][(x / 7) | 0]);
  walls.box(4, 20, D, 36, 20, D + 1, WOOD_D);
  return h;
}
function hearth(f, cx, cz) {
  const x0 = cx * f.C, z0 = cz * f.C;
  f.floor.box(x0, 1, z0, x0 + 9, 12, z0 + 6, STONE).remove(x0 + 2, 1, z0 + 2, x0 + 7, 7, z0 + 6);
  f.floor.box(x0 + 2, 1, z0 + 2, x0 + 7, 1, z0 + 5, COAL).put(x0 + 4, 2, z0 + 3, GLOW).put(x0 + 5, 2, z0 + 4, GLOW);
  roundBox(f.roof, [x0 + 1, 31, z0 + 1], [x0 + 8, 62, z0 + 6], 0, STONE); // chimney through the roof
  f.lights.push([cx, cz]);
  f.block(cx, cz);
}
function anvil(f, cx, cz) {
  const x0 = cx * f.C, z0 = cz * f.C;
  f.floor.box(x0 + 3, 1, z0 + 3, x0 + 6, 6, z0 + 6, WOOD).box(x0 + 1, 7, z0 + 3, x0 + 8, 9, z0 + 6, IRON);
  f.floor.box(x0 + 2, 10, z0 + 3, x0 + 7, 10, z0 + 6, IRON_L);
  f.block(cx, cz);
}
function forgeFire(f, cx, cz) {
  const x0 = cx * f.C, z0 = cz * f.C;
  f.floor.box(x0, 1, z0, x0 + 9, 8, z0 + 9, STONE).box(x0 + 2, 8, z0 + 2, x0 + 7, 8, z0 + 7, COAL);
  for (const [x, z] of [[3, 3], [5, 4], [4, 6], [6, 6]]) f.floor.put(x0 + x, 9, z0 + z, GLOW);
  roundBox(f.roof, [x0 + 2, 31, z0 + 2], [x0 + 7, 66, z0 + 7], 0, STONE);
  f.lights.push([cx, cz]);
  f.block(cx, cz);
}
// A brick furnace against the back wall: an arched mouth full of embers, and (the first)
// a brick chimney up through the roof with an iron cap.
function furnace(f, cx, cz, chimney) {
  const x0 = cx * f.C, z0 = cz * f.C;
  brick(f.floor, x0, 1, z0, x0 + 9, 16, z0 + 8);
  f.floor.remove(x0 + 2, 1, z0 + 4, x0 + 7, 7, z0 + 8); // the mouth
  for (let x = x0 + 3; x <= x0 + 6; x++) f.floor.put(x, 8, z0 + 8, BRICK_D);
  f.floor.box(x0 + 2, 1, z0 + 4, x0 + 7, 1, z0 + 7, COAL);
  for (const [x, z] of [[3, 5], [5, 6], [4, 7], [6, 5]]) f.floor.put(x0 + x, 2, z0 + z, GLOW);
  if (chimney) {
    brick(f.roof, x0 + 2, 31, z0 + 1, x0 + 7, 66, z0 + 6);
    f.roof.box(x0 + 1, 67, z0, x0 + 8, 68, z0 + 7, IRON).box(x0 + 3, 69, z0 + 2, x0 + 6, 72, z0 + 5, IRON_L);
  }
  f.lights.push([cx, cz]);
  f.block(cx, cz);
}
function bellows(f, cx, cz) {
  const x0 = cx * f.C, z0 = cz * f.C;
  f.floor.box(x0 + 2, 1, z0 + 2, x0 + 7, 4, z0 + 7, WOOD).box(x0 + 3, 5, z0 + 3, x0 + 6, 7, z0 + 6, CLOTH_D);
  f.floor.box(x0 + 4, 4, z0, x0 + 5, 5, z0 + 1, IRON);
  f.block(cx, cz);
}
function toolRack(f, cx, cz) {
  const x0 = cx * f.C, z0 = cz * f.C;
  f.floor.box(x0 + 1, 1, z0 + 1, x0 + 8, 20, z0 + 2, WOOD);
  for (const x of [2, 4, 6]) f.floor.box(x0 + x, 10, z0 + 3, x0 + x, 17, z0 + 3, IRON_L).put(x0 + x, 17, z0 + 4, IRON);
  f.block(cx, cz);
}
function workbench(f, cx, cz) {
  const x0 = cx * f.C, z0 = cz * f.C;
  f.floor.box(x0 + 1, 7, z0 + 1, x0 + 8, 8, z0 + 8, PLANK).box(x0 + 1, 5, z0 + 2, x0 + 8, 6, z0 + 7, WOOD);
  for (const x of [1, 8]) for (const z of [1, 8]) f.floor.box(x0 + x, 1, z0 + z, x0 + x, 6, z0 + z, WOOD_D);
  f.floor.box(x0 + 4, 6, z0 + 7, x0 + 5, 6, z0 + 7, IRON); // drawer handle
  f.block(cx, cz);
}
function anvilStump(f, cx, cz) {
  const x0 = cx * f.C, z0 = cz * f.C;
  cylinder(f.floor, [x0 + 4.5, 1, z0 + 4.5], [x0 + 4.5, 6, z0 + 4.5], 3.4, BARK);
  f.floor.box(x0 + 3, 7, z0 + 3, x0 + 6, 8, z0 + 6, IRON).box(x0 + 1, 9, z0 + 3, x0 + 8, 10, z0 + 6, IRON).box(x0 + 1, 10, z0 + 4, x0 + 2, 10, z0 + 5, IRON_L);
  f.floor.box(x0 + 5, 11, z0 + 4, x0 + 7, 11, z0 + 4, WOOD).put(x0 + 4, 11, z0 + 4, IRON_L); // a hammer
  f.block(cx, cz);
}

// The open shed beside the forge (Plan 8.1.3, after the user's reference): posts and a
// plank roof, cobbles, a brick wall at the back and on the right, an outdoor forge, an
// anvil on a stump, a workbench and a water barrel. A house without front or left wall.
function shedParts(w, d) {
  const C = HOUSE_CELL, W = w * C, D = d * C, H = 26;
  const floor = new Shape(), walls = new Shape(), roofShape = new Shape();
  for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) { // cobbles: stones with dark joints
    const j = (x % 4 === 0) || ((z + (Math.floor(x / 4) % 2) * 2) % 4 === 0);
    floor.put(x, 0, z, j ? STONE_D : (noise3(x >> 2, 0, z >> 2, 9) > 0.6 ? STONE_L : STONE));
  }
  brick(walls, 0, 1, 0, W - 1, H, 2); // back wall
  brick(walls, W - 3, 1, 0, W - 1, H, D - 1); // right wall
  for (const [x, z] of [[0, D - 3], [0, 0]]) walls.box(x, 1, z, x + 2, H + 2, z + 2, WOOD); // posts
  walls.box(W - 3, 1, D - 3, W - 1, H + 2, D - 1, WOOD);
  walls.box(0, H, D - 3, W - 1, H + 1, D - 1, WOOD).box(0, H, 0, 2, H + 1, D - 1, WOOD); // beams
  paint(walls, WOOD, [WOOD, WOOD_D, WOOD_L], 53);
  const cut = new Shape();
  for (const v of walls.cells.values()) if (v[1] <= CUT_H) cut.put(v[0], v[1], v[2], v[3]);
  // A flat roof of boards falling to the front, overhanging all round.
  for (let x = -2; x <= W + 1; x++) for (let z = -2; z <= D + 2; z++) {
    const y = H + 4 - Math.floor((z + 2) / 8);
    roofShape.put(x, y, z, x % 5 === 0 ? PLANK_D : PLANK).put(x, y - 1, z, WOOD);
  }
  const blocked = new Set();
  const block = (cx, cz) => blocked.add(cx + "," + cz);
  const lights = [];
  const f = { floor, roof: roofShape, W, D, C, block, lights };
  workbench(f, 0, 1);
  anvilStump(f, 2, 1);
  furnace(f, w - 2, 1, false);
  barrel(f, w - 2, 2);
  block(0, d - 1); // the front post
  const footprint = [], interior = [], door = [];
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) {
    if (z === 0 || x === w - 1) { footprint.push([x, z]); continue; } // brick walls
    interior.push([x, z]);
    if (blocked.has(x + "," + z)) footprint.push([x, z]);
    else if (z === d - 1) door.push([x, z]);
  }
  footprint.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return { parts: { floor, walls, walls_cut: cut, roof: roofShape }, footprint, interior, door, lights };
}

// Ground details (Plan 8.1.3), at 5 cm voxels: a tuft of grass blades, flowers, pebbles.
function grassTuft(seed) {
  const s = new Shape();
  for (let i = 0; i < 7; i++) {
    const x = 2 + Math.floor(noise3(i, 1, seed, 1) * 6), z = 2 + Math.floor(noise3(i, 2, seed, 1) * 6);
    const h = 2 + Math.floor(noise3(i, 3, seed, 1) * 4);
    for (let y = 0; y < h; y++) s.put(x, y, z, y === h - 1 ? GRASS_L : (y < 1 ? GRASS_D : GRASS));
  }
  return s;
}
function flower(petal) {
  const s = new Shape();
  s.box(4, 0, 4, 4, 4, 4, GRASS_D).put(5, 1, 4, GRASS).put(3, 2, 4, GRASS);
  s.put(4, 6, 4, FLOWER_Y === petal ? WOOD_L : FLOWER_Y);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s.put(4 + dx, 5, 4 + dz, petal);
  s.put(4, 5, 4, petal);
  return s;
}
function pebbles() {
  const s = new Shape();
  for (const [x, z, w, d] of [[1, 1, 2, 2], [5, 2, 3, 2], [3, 5, 2, 3], [7, 6, 1, 1]]) s.box(x, 0, z, x + w - 1, 0, z + d - 1, noise3(x, 0, z, 5) > 0.5 ? STONE_L : STONE);
  s.box(5, 1, 2, 6, 1, 2, STONE_L);
  return s;
}

function barrel(f, cx, cz) {
  const x0 = cx * f.C, z0 = cz * f.C;
  cylinder(f.floor, [x0 + 4.5, 1, z0 + 4.5], [x0 + 4.5, 10, z0 + 4.5], 3.6, WOOD);
  for (const y of [3, 8]) cylinder(f.floor, [x0 + 4.5, y, z0 + 4.5], [x0 + 4.5, y, z0 + 4.5], 3.8, IRON);
  f.block(cx, cz);
}

function treeOak(seed) {
  const s = new Shape();
  capsule(s, [9.5, 0, 9.5], [9.5, 46, 9.5], 4, 2.6, BARK);
  for (const [dx, dz] of [[-6, 2], [6, -3]]) capsule(s, [9.5, 34, 9.5], [9.5 + dx * 2, 52, 9.5 + dz * 2], 1.6, 1, BARK);
  paint(s, BARK, [BARK, BARK_D], seed);
  const crown = new Shape();
  for (const [cx, cy, cz, r] of [[9.5, 64, 9.5, 20], [-2, 56, 12, 13], [21, 58, 6, 14], [12, 74, 16, 12], [6, 58, -4, 13]]) {
    ellipsoid(crown, [cx, cy, cz], [r, r * 0.8, r], LEAF);
  }
  carve(crown, (t) => { for (const v of s.cells.values()) t.put(v[0], v[1], v[2], 0); });
  paint(crown, LEAF, [LEAF, LEAF_D, LEAF_L], seed + 1);
  for (const v of crown.cells.values()) if (v[1] < 52 && v[3] === LEAF) v[3] = LEAF_D; // shade under the crown
  return merge(s, crown);
}

// Plan 9.3: the same oak and pine shrouded in spider silk: a veil over the crown, strands
// hanging from it, and webs from the trunk down to the ground all round.
function webbed(tree, seed) {
  const s = new Shape();
  for (const [x, y, z, c] of tree.cells.values()) s.put(x, y, z, c);
  const hv = (x, y, z) => ((((x * 73856093) ^ (y * 19349663) ^ (z * 83492791) ^ (seed * 2654435)) >>> 0) % 1000) / 1000;
  const thread = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); for (let k = 0; k <= n; k++) s.put(Math.round(a[0] + (b[0] - a[0]) * k / n), Math.round(a[1] + (b[1] - a[1]) * k / n), Math.round(a[2] + (b[2] - a[2]) * k / n), WEB); };
  const leaves = [...tree.cells.values()].filter((v) => v[3] !== BARK && v[3] !== BARK_D && v[1] > 24);
  const cx = 9.5, cz = 9.5;
  for (const [x, y, z] of leaves) { // the veil: silk laid over the outer leaves
    const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz) || 1;
    if (hv(x >> 1, y >> 1, z >> 1) < 0.35) s.put(Math.round(x + dx / d), y + 1, Math.round(z + dz / d), WEB);
  }
  let low = 999; for (const v of leaves) low = Math.min(low, v[1]);
  for (let k = 0; k < 10; k++) { // strands hanging from the crown's underside
    const t = k * 0.63, r = 8 + (k % 3) * 4, x = cx + Math.cos(t) * r, z = cz + Math.sin(t) * r;
    thread([x, low + 2, z], [x + 1, low - 8 - (k % 4) * 3, z]);
  }
  for (let k = 0; k < 6; k++) { // webs from the trunk to the ground
    const t = k * 1.05 + seed, top = 18 + (k % 3) * 6;
    const a = [cx + Math.cos(t) * 3, top, cz + Math.sin(t) * 3], b = [cx + Math.cos(t) * 24, 0, cz + Math.sin(t) * 24];
    thread(a, b);
    const a2 = [cx + Math.cos(t + 0.5) * 3, top - 6, cz + Math.sin(t + 0.5) * 3], b2 = [cx + Math.cos(t + 0.5) * 22, 0, cz + Math.sin(t + 0.5) * 22];
    thread(a2, b2);
    for (let q = 0.3; q < 1; q += 0.25) thread([a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q], [a2[0] + (b2[0] - a2[0]) * q, a2[1] + (b2[1] - a2[1]) * q, a2[2] + (b2[2] - a2[2]) * q]);
  }
  return s;
}

function treePine(seed) {
  const s = new Shape();
  cylinder(s, [9.5, 0, 9.5], [9.5, 30, 9.5], 2.6, BARK);
  paint(s, BARK, [BARK, BARK_D], seed);
  for (let i = 0; i < 5; i++) {
    const y = 26 + i * 15, r = 18 - i * 3.2;
    for (let h = 0; h < 18; h++) {
      const rr = r * (1 - h / 18);
      for (let x = Math.floor(9.5 - rr); x <= Math.ceil(9.5 + rr); x++)
        for (let z = Math.floor(9.5 - rr); z <= Math.ceil(9.5 + rr); z++)
          if (Math.hypot(x - 9.5, z - 9.5) <= rr) s.put(x, y + h, z, h < 2 ? PINE_D : PINE);
    }
  }
  return paint(s, PINE, [PINE, PINE_D, LEAF_D], seed + 2);
}

function rock(rx, ry, rz, seed) {
  const s = new Shape();
  ellipsoid(s, [rx, ry * 0.6, rz], [rx, ry, rz], STONE);
  ellipsoid(s, [rx * 1.3, ry * 0.5, rz * 0.8], [rx * 0.6, ry * 0.7, rz * 0.6], STONE);
  carve(s, (t) => roundBox(t, [-20, -40, -20], [80, -1, 80], 0, 1));
  paint(s, STONE, [STONE, STONE_D, STONE_L], seed);
  for (const v of s.cells.values()) if (v[1] > ry * 1.1 && noise3(v[0], 0, v[2], seed) > 0.5) v[3] = MOSS;
  return s;
}

// A house after the assault (Plan 8.3a): the same house with the walls burnt down to
// ragged stumps, the roof gone but for a few charred beams, and ash on the floor. The cells
// it blocks are the healthy house's, so the ruins stand where the houses stood.
function burntHouse(h, seed) {
  const { floor, walls, roof: roofShape } = h.parts;
  const W = Math.max(...[...floor.cells.values()].map((v) => v[0])) + 1;
  const D = Math.max(...[...floor.cells.values()].map((v) => v[2])) + 1;
  for (const v of [...walls.cells.values()]) {
    const top = 6 + Math.floor(noise3(v[0] >> 2, 0, v[2] >> 2, seed) * 22);
    if (v[1] > top) { walls.cells.delete(`${v[0]},${v[1]},${v[2]}`); continue; }
    const n = noise3(v[0] >> 1, v[1] >> 1, v[2] >> 1, seed + 1);
    v[3] = v[3] === WOOD || v[1] > top - 3 ? COAL : (n < 0.45 ? ASH : n < 0.7 ? STONE_D : v[3]);
  }
  const cut = new Shape();
  for (const v of walls.cells.values()) if (v[1] <= CUT_H) cut.put(v[0], v[1], v[2], v[3]);
  const beams = new Shape();
  for (const v of roofShape.cells.values()) if (v[3] === STONE || v[3] === STONE_D || v[3] === STONE_L) beams.put(v[0], Math.min(v[1], 40), v[2], STONE_D);
  for (const x of [3, W - 6]) beams.box(x, HOUSE_H - 2, 1, x + 2, HOUSE_H, D - 2, COAL); // two beams still across
  for (let i = 0; i < W - 6; i++) beams.put(4 + i, 2 + Math.floor(i * 0.25), Math.floor(D / 2), COAL).put(4 + i, 2 + Math.floor(i * 0.25), Math.floor(D / 2) + 1, COAL); // one fallen in
  for (const v of floor.cells.values()) {
    if (v[1] > 0) { v[3] = noise3(v[0], v[1], v[2], seed + 2) > 0.4 ? COAL : WOOD_D; continue; }
    const n = noise3(v[0] >> 1, 0, v[2] >> 1, seed + 3);
    if (n > 0.55) v[3] = ASH; else if (n < 0.15) v[3] = COAL;
  }
  for (let i = 0; i < 6; i++) floor.put(5 + Math.floor(noise3(i, 1, seed, 4) * (W - 10)), 1, 5 + Math.floor(noise3(i, 2, seed, 4) * (D - 10)), GLOW); // embers
  return { ...h, parts: { floor, walls, walls_cut: cut, roof: beams }, lights: [] };
}

// Charred planks and broken stones, a low heap that blocks its cells.
function rubbleHeap(seed) {
  const s = new Shape();
  for (const [cx, cz, r] of [[12, 14, 10], [26, 22, 9], [18, 28, 7]]) ellipsoid(s, [cx, 0, cz], [r, r * 0.6, r], STONE);
  carve(s, (t) => roundBox(t, [-20, -20, -20], [60, -1, 60], 0, 1));
  paint(s, STONE, [STONE, STONE_D, ASH], seed);
  for (const [x, z, len, dir] of [[4, 8, 26, 0], [10, 30, 22, 1], [20, 6, 18, 0]]) {
    for (let i = 0; i < len; i++) s.box(dir ? x + 1 : x + i, 5 + (i % 7 === 0 ? 1 : 0), dir ? z - i : z, dir ? x + 2 : x + i, 6, dir ? z - i : z + 1, i % 3 ? COAL : WOOD_D);
  }
  return s;
}

// A giant warrior of grey granite on a plinth, 40 × 40 voxels (2 × 2 m), facing +Z.
// lunge false: sword raised over the head and the shield forward; true: a lunge with a
// two-handed sword thrust up and forward.
function warriorStatue(lunge) {
  const s = new Shape();
  s.box(0, 0, 0, 39, 9, 39, GRANITE_D).box(1, 10, 1, 38, 13, 38, GRANITE_L); // the plinth
  const limb = (a, b, r1, r2) => capsule(s, a, b, r1, r2, GRANITE);
  if (!lunge) {
    limb([15, 50, 21], [12, 32, 28], 4.2, 3.6); limb([12, 32, 28], [12, 15, 30], 3.6, 3.2); // front leg, bent
    limb([24, 50, 18], [26, 32, 12], 4.2, 3.6); limb([26, 32, 12], [27, 15, 8], 3.6, 3.2); // back leg
    s.box(9, 14, 28, 15, 18, 36, GRANITE_D).box(24, 14, 4, 30, 18, 11, GRANITE_D); // boots
    ellipsoid(s, [19.5, 56, 19.5], [10, 8, 6.5], GRANITE_D); // the tassets
    ellipsoid(s, [19.5, 68, 19.5], [11, 12, 7], GRANITE); // the breastplate
    s.box(9, 56, 13, 30, 58, 26, GRANITE_D); // the belt
    for (const x of [7.5, 31.5]) ellipsoid(s, [x, 78, 19.5], [5.5, 4.5, 6], GRANITE_L); // pauldrons
    limb([31, 77, 19], [36, 90, 18], 3.4, 3); limb([36, 90, 18], [30, 100, 18], 3, 2.8); // the sword arm, up
    capsule(s, [30, 100, 18], [10, 120, 15], 1.8, 1.2, GRANITE_L); // the blade over the head
    s.box(27, 97, 15, 33, 99, 21, GRANITE_D); // the guard
    limb([8, 77, 19], [5, 66, 25], 3.4, 3); // the shield arm, forward
    ellipsoid(s, [8, 64, 31], [8.5, 11, 2.2], GRANITE_D); // the shield
    ellipsoid(s, [8, 64, 33], [3, 3, 1.2], GRANITE_L); // its boss
  } else {
    limb([15, 48, 21], [13, 32, 31], 4.2, 3.6); limb([13, 32, 31], [13, 15, 34], 3.6, 3.2); // front leg, deep lunge
    limb([24, 48, 18], [26, 30, 9], 4.2, 3.6); limb([26, 30, 9], [27, 15, 3], 3.6, 3.2); // back leg, straight
    s.box(10, 14, 31, 16, 18, 38, GRANITE_D).box(24, 14, 1, 30, 18, 7, GRANITE_D);
    ellipsoid(s, [19.5, 54, 21], [10, 7, 6.5], GRANITE_D);
    capsule(s, [19.5, 58, 20], [19.5, 76, 25], 10, 9, GRANITE); // the body, leaning in
    s.box(9, 54, 14, 30, 56, 27, GRANITE_D);
    for (const x of [8.5, 30.5]) ellipsoid(s, [x, 77, 24], [5.5, 4.5, 6], GRANITE_L);
    limb([9, 75, 24], [15, 66, 33], 3.3, 3); limb([30, 75, 24], [24, 66, 33], 3.3, 3); // both hands on the hilt
    s.box(16, 63, 31, 23, 69, 36, GRANITE_D); // the hilt and hands
    s.box(13, 69, 34, 26, 71, 37, GRANITE_D); // the guard
    capsule(s, [19.5, 71, 36], [19.5, 110, 46], 2.2, 1.2, GRANITE_L); // the blade, up and forward
  }
  // The head under a crested helm, on a neck.
  const hz = lunge ? 28 : 20;
  capsule(s, [19.5, lunge ? 74 : 76, lunge ? 25 : 19.5], [19.5, 86, hz], 3.6, 3.4, GRANITE);
  ellipsoid(s, [19.5, 88, hz], [5.5, 6.5, 5.5], GRANITE);
  s.box(14, 86, hz + 4, 25, 87, hz + 5, GRANITE_D); // the visor slit
  for (let k = 0; k < 9; k++) s.box(19, 94 - Math.round(Math.abs(k - 3) * 0.7), hz + 4 - k, 20, 97, hz + 4 - k, GRANITE_D); // the crest
  return paint(s, GRANITE, [GRANITE, GRANITE_D, GRANITE_L], lunge ? 151 : 149);
}

// The rig's joints (head, torso, arms...), in character voxels from the feet.
const RIG = JSON.parse(fs.readFileSync(new URL("../../assets/characters/vox_v2/human_v2.json", import.meta.url))).parts;
let _armor = null, _weapons = null;
const armor = () => (_armor ??= armorV2());
const weapons = () => (_weapons ??= gearWeaponsV2());
// A tint (P or S) of the gear as a fixed colour, with its shade, light and texture tones.
function tintColors(tint, hex) {
  const mix = (f) => "#" + hex.slice(1).match(/../g).map((h) => Math.max(0, Math.min(255, Math.round(parseInt(h, 16) * f))).toString(16).padStart(2, "0")).join("");
  return { [tint]: hex, [SHADE(tint)]: mix(0.7), [LIGHT(tint)]: mix(1.25), [TEX_D(tint)]: mix(0.88), [TEX_L(tint)]: mix(1.1) };
}
const CLASS_COLORS = Object.fromEntries(JSON.parse(fs.readFileSync(new URL("../../data/characters/classes.json", import.meta.url))).map((c) => [c.id, [c.primary, c.secondary]]));
const CHAR_SCALE = 0.18; // a character voxel (1.8 cm) in world voxels of 10 cm

// A class's armour set at a tier on a stand: every piece at its joint, as worn, on a wooden
// post with a cross-bar and a round plinth; the set's colours and the class's tints.
function gearStand(cls, t) {
  const s = new Shape();
  const C1 = 27; // the centre of the 1 m cell in character voxels (55 to the metre)
  cylinder(s, [C1, 0, C1], [C1, 3, C1], 13, 83); // the plinth (gear wood, dark)
  s.box(C1 - 1, 4, C1 - 5, C1, 80, C1 - 4, 82).box(C1 - 15, 73, C1 - 5, C1 + 14, 75, C1 - 4, 82); // post and bar, behind the body
  let palette = null;
  for (const [id, p] of Object.entries(armor())) {
    if (!id.startsWith(`${cls}_`) || !id.includes(`_t${t}`) || id.includes("lizard") || !RIG[p.part]) continue;
    palette ??= p.palette;
    const pv = RIG[p.part].pivot;
    for (const [x, y, z, i] of p.shape.cells.values()) s.put(x + pv[0] + C1, y + pv[1] + 4, z + pv[2] + C1, i);
  }
  const [pri, sec] = CLASS_COLORS[cls];
  return { shape: s, scale: CHAR_SCALE, palette: { ...palette, ...tintColors(TINT_PRIMARY, pri), ...tintColors(TINT_SECONDARY, sec) } };
}

// A 2 m wooden rack with weapons standing in it, points up (a held weapon's grip runs
// along +Z; upright ones, staves and bows, are left out).
function weaponRack(ids) {
  const s = new Shape();
  const W = 110, Z = 27;
  s.box(0, 0, Z - 6, W, 3, Z + 5, 83).box(0, 52, Z - 6, W, 54, Z - 5, 82).box(0, 24, Z - 6, W, 25, Z - 5, 82); // base and bars
  for (const x of [0, W - 2]) s.box(x, 0, Z - 6, x + 2, 70, Z - 5, 82);
  let palette = null;
  ids.forEach((id, k) => {
    const w = weapons()[id];
    if (!w) return;
    palette ??= w.palette;
    let minY = Infinity;
    for (const [, , z] of w.shape.cells.values()) minY = Math.min(minY, z);
    const x0 = 9 + k * 18;
    for (const [x, y, z, i] of w.shape.cells.values()) s.put(x0 + x, z - minY + 4, Z - y - 4, i); // the grip's +Z points up
  });
  return { shape: s, scale: CHAR_SCALE, palette };
}

// The stairs down (see worldPieces): 4 cells wide (x 0..79) and 4 deep (z 0..79), entered
// from the north (-Z) and going down to the south, ten steps to 2.5 m below. The walls stand
// a voxel inside the pit, so they never share a face with the ground's own pit walls (that
// flickered, 2026-11-27).
function stairsDown(closed) {
  const g = new Shape();
  for (let k = 0; k < 10; k++) {
    const z0 = k * 8, top = -5 * (k + 1);
    g.box(4, top - 6, z0, 75, top, z0 + 7, k % 2 ? MARBLE_D : MARBLE); // a slab: below it nothing shows
    g.box(4, top, z0, 75, top, z0, MARBLE_L); // the nosing catches the light
  }
  for (const x of [1, 76]) g.box(x, -52, 1, x + 2, -1, 78, MARBLE_D); // the side walls
  g.box(1, -52, 76, 78, -1, 78, MARBLE_D); // the far wall
  g.box(4, -52, 72, 75, -50, 75, DARKNESS); // the bottom, lost in the dark
  for (let y = -52; y < -24; y++) g.box(4, y, 75, 75, y, 75, DARKNESS);
  // A low marble kerb with a gold top round the sides and the far end, on the floor.
  for (const x of [-4, 80]) g.box(x, 0, 0, x + 3, 6, 83, MARBLE_D).box(x, 7, 0, x + 3, 7, 83, ROYAL_GOLD);
  g.box(-4, 0, 80, 83, 6, 83, MARBLE_D).box(-4, 7, 80, 83, 7, 83, ROYAL_GOLD);
  if (closed) { // posts and a chain across the top step
    for (const x of [-2, 81]) g.box(x - 1, 7, 3, x + 1, 26, 5, IRON);
    for (let x = 0; x < 80; x++) g.put(x, 22 - Math.round(Math.sin((Math.PI * x) / 80) * 6), 4, x % 3 ? IRON_L : IRON);
  }
  return g;
}

export function worldPieces() {
  const out = {};
  // Two pieces sharing an id would silently overwrite one another (Plan 9.7: a Mycathra stall
  // replaced the capital's), so a repeated id stops the generator.
  const fresh = (id) => { if (id in out) throw new Error(`world piece "${id}" defined twice`); };
  const add = (id, shape, opts = {}) => {
    fresh(id);
    out[id] = { shape, ...opts };
    out[id].footprint = opts.footprint ?? footprintOf(out[id]);
  };
  const addHouse = (id, h) => { fresh(id); out[id] = { ...h, scale: 1 }; };
  addHouse("house_small", houseParts(6, 6, (f) => { bed(f, 1, 1); table(f, 4, 1); chest(f, 4, 4); }));
  addHouse("house_large", houseParts(8, 7, (f) => {
    bed(f, 1, 1); bed(f, 2, 1); table(f, 4, 3, 2); hearth(f, 6, 1); shelf(f, 6, 5);
  }));
  addHouse("house_forge", houseParts(7, 7, (f) => {
    furnace(f, 1, 1, true); furnace(f, 5, 1, false); bellows(f, 3, 1); toolRack(f, 5, 4); barrel(f, 1, 5);
  }, { stone: true, planks: true }));
  addHouse("forge_shed", shedParts(6, 4));
  // Plan 9.6: the Children of the Mycelium's homes - each one the hollow stem of a great
  // mushroom: a round wall of pale stem tissue with a doorway, windows glowing teal, and a
  // violet cap far wider than the stem; inside, a moss bed, cap stools and a glowing basin.
  // n x n cells: the ring of the wall blocks its cells, the cells inside it are the interior.
  const kinHouse = (id, n, items, seed, tall = 1) => {
    const C = HOUSE_CELL, W = n * C, c = (W - 1) / 2, RO = W / 2 - 2, RI = RO - 3, HH = Math.round((HOUSE_H + 2) * tall);
    const floor = new Shape(), walls = new Shape(), cap = new Shape(), lights = [];
    const door = [[n / 2 - 1, n - 1], [n / 2, n - 1]], dx0 = (n / 2 - 1) * C + 2, dx1 = (n / 2 + 1) * C - 3;
    const k = (x, y, z, sd) => (((x * 73856093) ^ (y * 19349663) ^ (z * 83492791) ^ sd) >>> 0) % 100;
    for (let x = 0; x < W; x++) for (let z = 0; z < W; z++) {
      const d = Math.hypot(x - c, z - c);
      if (d <= RI + 0.5) floor.put(x, 0, z, k(x >> 2, 0, z >> 2, seed) < 20 ? 124 : 126); // moss on stem flesh
      for (let y = 1; y <= HH; y++) {
        const ro = RO + (y < 5 ? (5 - y) * 0.6 : 0);
        if (d > ro + 0.5 || d < RI - 0.5) continue;
        const inDoor = z > c && x >= dx0 && x <= dx1 && y <= 22;
        if (inDoor) continue;
        const ang = Math.atan2(z - c, x - c), win = (y - 13) % 30 <= 6 && y >= 13 && [0.5, 2.6, -1.2, -2.2].some((t) => Math.abs(ang - t) < 0.09);
        walls.put(x, y, z, win ? GLOW : (k(x >> 1, y >> 2, z >> 1, seed) < 18 ? 126 : (y % 9 === 0 ? 126 : 125)));
      }
    }
    for (const x of [dx0 - 1, dx1 + 1]) for (let y = 1; y <= 23; y++) for (let z = Math.round(c + RI) - 1; z < W; z++) if (Math.hypot(x - c, z - c) <= RO + 1.5) walls.put(x, y, z, 155);
    for (let x = dx0 - 1; x <= dx1 + 1; x++) for (let z = Math.round(c + RI) - 1; z < W; z++) if (Math.hypot(x - c, z - c) <= RO + 1.5) walls.put(x, 23, z, 155);
    const cut = new Shape();
    for (const v of walls.cells.values()) if (v[1] <= CUT_H) cut.put(v[0], v[1], v[2], v[3]);
    // The cap: centred on the stem, about 1.5 times as wide, its gills glowing under the rim.
    const R = RO * 1.55, y0 = HH + 1;
    for (let x = Math.floor(c - R); x <= c + R; x++) for (let z = Math.floor(c - R); z <= c + R; z++) {
      const dd = Math.hypot(x - c, z - c) / R;
      if (dd > 1) continue;
      const top = y0 + 3 + Math.round(Math.sqrt(1 - dd * dd) * R * 0.42), bot = y0 - Math.round(dd * dd * 6);
      for (let y = bot; y <= top; y++) {
        const kk = k(x >> 2, y >> 2, z >> 2, seed);
        const gill = y === bot && dd > 0.45 && Math.round(Math.atan2(z - c, x - c) * 12) % 2 === 0;
        cap.put(x, y, z, gill ? GLOW : (y === bot ? 122 : (y === top && kk < 9 ? 125 : (dd > 0.92 ? 155 : (kk < 25 ? 156 : 154)))));
      }
    }
    for (let x = 0; x < W; x++) for (let z = 0; z < W; z++) { const d = Math.hypot(x - c, z - c); if (d <= RO + 0.5) for (let y = HH - 1; y <= y0; y++) cap.put(x, y, z, d >= RI - 0.5 ? 126 : 122); }
    // Furniture (cell coordinates): bed of moss, a cap table, a cap stool, a glowing basin.
    const blocked = new Set();
    for (const [what, cx, cz] of items) {
      const x0 = cx * C, z0 = cz * C;
      blocked.add(cx + "," + cz);
      if (what === "bed") { ellipsoid(floor, [x0 + 5, 2, z0 + 9], [4.5, 2.5, 9], 124); ellipsoid(floor, [x0 + 5, 4, z0 + 3], [3, 1.5, 2.5], 156); blocked.add(cx + "," + (cz + 1)); }
      if (what === "table") { capsule(floor, [x0 + 5, 1, z0 + 5], [x0 + 5, 8, z0 + 5], 1.6, 1.2, 126); ellipsoid(floor, [x0 + 5, 9, z0 + 5], [5, 1.2, 5], 154); }
      if (what === "stool") { capsule(floor, [x0 + 5, 1, z0 + 5], [x0 + 5, 4, z0 + 5], 1.2, 1, 126); ellipsoid(floor, [x0 + 5, 5, z0 + 5], [3, 1, 3], 156); }
      if (what === "basin") { ellipsoid(floor, [x0 + 5, 2, z0 + 5], [4.5, 3, 4.5], 126); floor.remove(x0 + 2, 4, z0 + 2, x0 + 8, 5, z0 + 8); for (let x = x0 + 2; x <= x0 + 8; x++) for (let z = z0 + 2; z <= z0 + 8; z++) if (Math.hypot(x - x0 - 5, z - z0 - 5) < 3.2) floor.put(x, 4, z, GLOW); lights.push([cx, cz]); }
    }
    const footprint = [], interior = [];
    for (let x = 0; x < n; x++) for (let z = 0; z < n; z++) {
      const d = Math.hypot(x + 0.5 - n / 2, z + 0.5 - n / 2), isDoor = door.some(([p, q]) => p === x && q === z);
      if (d <= n / 2 - 1.1) { interior.push([x, z]); if (blocked.has(x + "," + z)) footprint.push([x, z]); }
      else if (d <= n / 2 + 0.3 && !isDoor) footprint.push([x, z]);
    }
    if (!lights.length) lights.push([n / 2, n / 2 - 1]);
    out[id] = { parts: { floor, walls, walls_cut: cut, roof: cap }, footprint, interior, door, lights, scale: 1, palette: { ...PALETTE, ...KIN_PALETTE } };
  };
  kinHouse("kin_house", 8, [["bed", 2, 2], ["table", 4, 3], ["stool", 5, 4], ["basin", 5, 2]], 3);
  kinHouse("kin_house_b", 8, [["bed", 5, 2], ["table", 3, 4], ["stool", 2, 3], ["basin", 2, 5]], 5);
  kinHouse("kin_house_small", 6, [["bed", 1, 2], ["basin", 3, 2]], 7);
  kinHouse("myc_tower", 8, [["table", 4, 3], ["stool", 5, 4], ["basin", 2, 4]], 11, 2.4); // Plan 9.7: the hollow towers of Mycathra
  kinHouse("myc_tower_small", 6, [["basin", 3, 2]], 13, 1.8);
  add("grass_tuft", grassTuft(3), { footprint: [] });
  add("flower_blue", flower(FLOWER_B), { footprint: [] });
  add("flower_white", flower(FLOWER_W), { footprint: [] });
  add("flower_yellow", flower(FLOWER_Y), { footprint: [] });
  add("pebbles", pebbles(), { footprint: [] });
  const fence = new Shape();
  for (const x of [1, 19, 38]) fence.box(x, 0, 9, x + 1, 22, 10, WOOD);
  for (const y of [8, 17]) fence.box(0, y, 9, 39, y + 1, 9, PLANK);
  add("fence", paint(fence, WOOD, [WOOD, WOOD_D, WOOD_L], 2));
  const wall = new Shape();
  wall.box(0, 0, 6, 39, 20, 13, STONE);
  for (let x = 0; x < 40; x += 6) wall.box(x, 21, 6, x + 3, 24, 13, STONE);
  add("wall_low", paint(wall, STONE, [STONE, STONE_D, STONE_L], 4));
  const well = new Shape();
  cylinder(well, [19.5, 0, 19.5], [19.5, 18, 19.5], 15, STONE);
  cylinder(well, [19.5, 1, 19.5], [19.5, 19, 19.5], 11, 0);
  for (const v of [...well.cells.values()]) if (v[3] === 0) well.cells.delete(`${v[0]},${v[1]},${v[2]}`);
  well.box(10, 10, 10, 29, 10, 29, WATER);
  for (const x of [6, 32]) well.box(x, 18, 18, x + 1, 50, 21, WOOD);
  well.box(6, 50, 18, 33, 51, 21, WOOD);
  roof(well, 2, 37, 10, 29, 52, 2);
  add("well", paint(well, STONE, [STONE, STONE_D, STONE_L], 6));
  const cart = new Shape();
  cart.box(4, 12, 6, 50, 14, 33, PLANK).box(4, 15, 6, 50, 24, 7, PLANK).box(4, 15, 32, 50, 24, 33, PLANK);
  for (const [x, z] of [[14, 3], [14, 36], [40, 3], [40, 36]]) cylinder(cart, [x, 10, z], [x, 10, z + 2], 10, WOOD);
  cart.box(50, 12, 18, 70, 13, 21, WOOD).box(10, 15, 9, 46, 21, 30, HAY);
  add("cart", paint(cart, PLANK, [PLANK, PLANK_D], 8));
  const crates = new Shape();
  for (const [x, z, h] of [[2, 2, 16], [20, 4, 14], [8, 20, 12], [6, 6, 30]]) crates.box(x, h > 16 ? 17 : 0, z, x + 14, h > 16 ? 30 : h, z + 14, PLANK);
  add("crates", paint(crates, PLANK, [PLANK, PLANK_D, WOOD_L], 10));
  add("tree_oak", treeOak(21));
  add("tree_pine", treePine(23));
  add("tree_oak_webbed", webbed(treeOak(21), 31), { footprint: [[0, 0]], palette: UNDEAD_PALETTE }); // Plan 9.3
  add("tree_pine_webbed", webbed(treePine(23), 33), { footprint: [[0, 0]], palette: UNDEAD_PALETTE });
  const bush = new Shape();
  for (const [cx, cz, r] of [[9, 9, 9], [15, 6, 6], [5, 14, 6]]) ellipsoid(bush, [cx, 5, cz], [r, r * 0.8, r], LEAF);
  carve(bush, (t) => roundBox(t, [-20, -20, -20], [40, -1, 40], 0, 1));
  add("bush", paint(bush, LEAF, [LEAF, LEAF_D, LEAF_L], 25), { footprint: [] });
  add("rock_small", rock(9, 8, 8, 27));
  add("rock_large", rock(26, 22, 22, 29));
  const stump = new Shape();
  cylinder(stump, [9.5, 0, 9.5], [9.5, 8, 9.5], 6, BARK);
  stump.box(5, 8, 5, 14, 8, 14, WOOD_L);
  add("stump", paint(stump, BARK, [BARK, BARK_D], 30));
  const bridge = new Shape();
  for (let x = 0; x < 160; x++) bridge.box(x, 4, 2, x, 5, 37, x % 4 === 0 ? PLANK_D : PLANK);
  for (const z of [1, 38]) { bridge.box(0, 6, z, 159, 18, z, 0); bridge.box(0, 17, z, 159, 18, z, WOOD); for (let x = 0; x < 160; x += 10) bridge.box(x, 0, z, x + 1, 18, z, WOOD); }
  for (const v of [...bridge.cells.values()]) if (v[3] === 0) bridge.cells.delete(`${v[0]},${v[1]},${v[2]}`);
  // The deck (8 m x 2 m) is walkable even over water (the zone clears those cells).
  add("bridge", bridge, { footprint: [], deck: Array.from({ length: 16 }, (_, i) => [i >> 1, i & 1]) });
  // A signpost at each way out of a zone (Plan 8.1.1): a post and a board.
  const sign = new Shape();
  sign.box(8, 0, 8, 11, 44, 11, WOOD);
  sign.box(0, 30, 7, 19, 39, 8, PLANK).box(0, 30, 9, 19, 39, 9, PLANK_D);
  sign.box(-6, 31, 7, -1, 38, 8, PLANK).put(-7, 34, 7, PLANK).put(-7, 35, 7, PLANK); // arrow tip
  add("signpost", paint(sign, WOOD, [WOOD, WOOD_D], 45), { footprint: [[0, 0]] });
  const torch = new Shape();
  torch.box(7, 0, 7, 11, 1, 11, IRON).box(8, 2, 8, 9, 25, 9, WOOD).box(7, 26, 7, 10, 26, 10, IRON);
  torch.box(6, 27, 6, 11, 29, 11, IRON).remove(7, 27, 7, 10, 29, 10).box(7, 27, 7, 10, 27, 10, COAL).box(8, 28, 8, 9, 29, 9, GLOW);
  add("torch", torch, { footprint: [] });
  const arch = new Shape();
  roundBox(arch, [0, 0, 6], [79, 70, 25], 1, STONE);
  carve(arch, (t) => { roundBox(t, [16, 0, 0], [63, 48, 40], 0, 1); ellipsoid(t, [39.5, 48, 15], [23.5, 16, 30], 1); });
  add("crypt_arch", paint(arch, STONE, [STONE, STONE_D, STONE_L], 31), {
    footprint: [[0, 0], [0, 1], [3, 0], [3, 1]],
  });
  const cwall = new Shape();
  cwall.box(0, 0, 0, 39, 64, 19, STONE);
  for (let y = 8; y < 64; y += 10) cwall.box(0, y, 0, 39, y, 0, STONE_D); // courses of stone
  add("crypt_wall", paint(cwall, STONE, [STONE, STONE_D, STONE_L], 33));
  const pillar = new Shape();
  cylinder(pillar, [9.5, 0, 9.5], [9.5, 70, 9.5], 7, STONE);
  pillar.box(1, 0, 1, 18, 4, 18, STONE).box(1, 66, 1, 18, 70, 18, STONE);
  add("crypt_pillar", paint(pillar, STONE, [STONE, STONE_D, STONE_L], 35));
  // The wooden sparring dummy of the prologue (Plan 8.3a): a cross base, a post, a straw body
  // tied with rope, a straw head and two wooden arms.
  const dummy = new Shape();
  dummy.box(2, 0, 8, 17, 2, 11, WOOD_D).box(8, 0, 2, 11, 2, 17, WOOD_D);
  dummy.box(8, 2, 8, 11, 40, 11, WOOD);
  ellipsoid(dummy, [9.5, 26, 9.5], [6, 9, 5], THATCH);
  ellipsoid(dummy, [9.5, 40, 9.5], [4.5, 4.5, 4.5], THATCH_L);
  for (const y of [20, 31]) dummy.box(3, y, 4, 16, y, 15, WOOD_D);
  dummy.box(-4, 29, 8, 23, 31, 10, WOOD).box(-5, 27, 8, -3, 31, 10, WOOD_D).box(22, 27, 8, 24, 31, 10, WOOD_D);
  add("training_dummy", paint(dummy, THATCH, [THATCH, THATCH_D, THATCH_L], 41), { footprint: [[0, 0]] });

  // --- The road and the capital (Plan 8.3b) ---
  // The city wall: 2 m of dressed stone, 4 m high, with merlons.
  const cityWall = new Shape();
  cityWall.box(0, 0, 4, 39, 72, 15, CSTONE);
  for (let x = 0; x < 40; x += 10) cityWall.box(x, 73, 4, x + 5, 80, 15, CSTONE);
  for (let y = 10; y < 72; y += 12) cityWall.box(0, y, 4, 39, y, 4, CSTONE_D);
  add("city_wall", paint(cityWall, CSTONE, [CSTONE, CSTONE_D], 91));
  // The cityGate: two towers and an arch over a 3 m way through (cells 1-3 stay free).
  const cityGate = new Shape();
  for (const x0 of [0, 80]) { cityGate.box(x0, 0, 0, x0 + 19, 100, 19, CSTONE); for (let x = x0; x < x0 + 20; x += 8) cityGate.box(x, 101, 0, x + 4, 108, 19, CSTONE); }
  cityGate.box(20, 64, 4, 79, 84, 15, CSTONE);
  ellipsoid(cityGate, [49.5, 64, 9.5], [30, 10, 6], 0);
  for (const v of [...cityGate.cells.values()]) if (v[3] === 0) cityGate.cells.delete(`${v[0]},${v[1]},${v[2]}`);
  cityGate.box(42, 86, 2, 57, 99, 3, ROYAL).box(48, 90, 1, 51, 95, 1, ROYAL_GOLD);
  add("city_gate", paint(cityGate, CSTONE, [CSTONE, CSTONE_D], 93), { footprint: [[0, 0], [4, 0]] });
  // A corner tower of the city wall (2026-11-27): 2 × 2 m, as high as the gate's towers, closing
  // the corners where the walls meet.
  const tower = new Shape();
  tower.box(0, 0, 0, 39, 100, 39, CSTONE);
  for (let x = 0; x < 40; x += 8) for (const z of [0, 35]) tower.box(x, 101, z, x + 4, 108, z + 4, CSTONE);
  for (let z = 8; z < 35; z += 8) for (const x of [0, 35]) tower.box(x, 101, z, x + 4, 108, z + 4, CSTONE);
  for (let y = 10; y < 100; y += 12) tower.box(0, y, 0, 39, y, 39, CSTONE_D);
  tower.box(-1, 96, -1, 40, 100, 40, CSTONE_D);
  add("city_tower", paint(tower, CSTONE, [CSTONE, CSTONE_D], 155), { footprint: [[0, 0], [1, 0], [0, 1], [1, 1]] });
  // A two-storey stone house of the capital, walkable like the village's.
  addHouse("house_city", houseParts(7, 6, (f) => { table(f, 2, 2, 2); shelf(f, 5, 1); chest(f, 5, 3); }, { stone: true, tall: true, planks: true }));
  // Two more interiors so the capital's houses differ: a home with a hearth, and a bedroom.
  addHouse("house_city_b", houseParts(7, 6, (f) => { hearth(f, 3, 1); bed(f, 1, 1); shelf(f, 5, 1); chest(f, 5, 3); }, { stone: true, tall: true, planks: true }));
  addHouse("house_city_workshop", workshop());
  addHouse("house_city_c", houseParts(7, 6, (f) => { bed(f, 1, 1); bed(f, 5, 1); table(f, 2, 2, 2); chest(f, 1, 4); }, { stone: true, tall: true, planks: true }));
  // A market stall: a counter, four posts and a striped awning; goods on the counter.
  const stall = new Shape();
  stall.box(2, 0, 10, 37, 16, 17, PLANK).box(2, 16, 9, 37, 17, 18, PLANK_D);
  for (const [x, z] of [[2, 2], [36, 2], [2, 17], [36, 17]]) stall.box(x, 0, z, x + 1, 44, z + 1, WOOD);
  for (let x = 0; x < 40; x++) for (let z = 0; z < 22; z++) stall.put(x, 45 + Math.floor((21 - z) / 7), z, Math.floor(x / 5) % 2 ? FLOWER_W : CLOTH);
  for (let x = 5; x < 36; x += 7) ellipsoid(stall, [x, 19, 13.5], [2.5, 2, 2.5], x % 2 ? HAY : CLOTH);
  add("market_stall", paint(stall, PLANK, [PLANK, PLANK_D], 95));
  // The fountain of the square: a round basin, water and a column with a bowl.
  const fountain = new Shape();
  cylinder(fountain, [29.5, 0, 29.5], [29.5, 12, 29.5], 28, CSTONE);
  cylinder(fountain, [29.5, 3, 29.5], [29.5, 13, 29.5], 25, 0);
  for (const v of [...fountain.cells.values()]) if (v[3] === 0) fountain.cells.delete(`${v[0]},${v[1]},${v[2]}`);
  cylinder(fountain, [29.5, 3, 29.5], [29.5, 9, 29.5], 25, WATER);
  cylinder(fountain, [29.5, 0, 29.5], [29.5, 40, 29.5], 3, CSTONE);
  cylinder(fountain, [29.5, 40, 29.5], [29.5, 43, 29.5], 9, CSTONE_D);
  cylinder(fountain, [29.5, 43, 29.5], [29.5, 44, 29.5], 7, WATER);
  add("fountain", paint(fountain, CSTONE, [CSTONE, CSTONE_D], 97));
  // A street cityLamp of the city: an iron post and a glowing cage.
  const cityLamp = new Shape();
  cityLamp.box(7, 0, 7, 12, 2, 12, CSTONE_D).box(9, 3, 9, 10, 54, 10, IRON).box(6, 55, 6, 13, 55, 13, IRON).box(6, 64, 6, 13, 64, 13, IRON).box(7, 56, 7, 12, 63, 12, GLOW).box(8, 65, 8, 11, 67, 11, IRON_L);
  for (const [x, z] of [[6, 6], [13, 6], [6, 13], [13, 13]]) cityLamp.box(x, 56, z, x, 63, z, IRON);
  add("city_lamp", cityLamp, { footprint: [[0, 0]] });
  // The palace: a column 6 m high, a red carpet, the throne on its dais, braziers and the crypt's cityGate.
  const column = new Shape();
  cylinder(column, [9.5, 4, 9.5], [9.5, 116, 9.5], 7, CSTONE);
  column.box(0, 0, 0, 19, 4, 19, CSTONE_D).box(0, 116, 0, 19, 120, 19, CSTONE_D);
  for (let y = 10; y < 116; y += 3) for (let a = 0; a < 8; a++) column.put(Math.round(9.5 + Math.cos(a * Math.PI / 4) * 7), y, Math.round(9.5 + Math.sin(a * Math.PI / 4) * 7), CSTONE_D);
  add("palace_column", column, { footprint: [[0, 0]], flat: true });
  const carpet = new Shape();
  carpet.box(0, 0, 0, 39, 0, 79, RED);
  for (const x of [1, 38]) carpet.box(x, 0, 0, x, 0, 79, ROYAL_GOLD);
  for (let z = 6; z < 80; z += 14) carpet.box(16, 0, z, 23, 0, z + 2, RED_D);
  add("palace_carpet", carpet, { footprint: [] });
  const throne = new Shape();
  throne.box(0, 0, 0, 39, 4, 39, CSTONE).box(4, 5, 0, 35, 8, 30, CSTONE_D);
  throne.box(10, 9, 8, 29, 18, 24, ROYAL_GOLD).box(12, 19, 8, 27, 20, 22, RED);
  throne.box(10, 9, 4, 29, 64, 8, ROYAL_GOLD).box(13, 22, 8, 26, 58, 9, RED);
  throne.box(17, 64, 4, 22, 72, 8, ROYAL_GOLD);
  for (const x of [8, 29]) throne.box(x, 18, 8, x + 2, 28, 24, ROYAL_GOLD);
  add("throne", throne);
  const brazier = new Shape();
  brazier.box(8, 0, 8, 11, 26, 11, IRON);
  cylinder(brazier, [9.5, 26, 9.5], [9.5, 31, 9.5], 7, IRON);
  cylinder(brazier, [9.5, 30, 9.5], [9.5, 31, 9.5], 6, COAL);
  for (let i = 0; i < 18; i++) brazier.put(6 + (i * 7) % 8, 32 + (i % 4), 6 + (i * 5) % 8, GLOW);
  add("brazier", brazier, { footprint: [[0, 0]] });
  const gatePosts = (sh) => { for (const x0 of [0, 40]) sh.box(x0, 0, 6, x0 + 19, 90, 13, STONE_D); sh.box(20, 80, 6, 39, 90, 13, STONE_D); };
  const shut = new Shape();
  gatePosts(shut);
  for (let x = 21; x < 40; x += 4) shut.box(x, 0, 9, x + 1, 79, 10, IRON);
  for (let y = 10; y < 80; y += 18) shut.box(20, y, 9, 39, y + 1, 10, IRON_L);
  add("crypt_gate_closed", paint(shut, STONE_D, [STONE_D, STONE], 99), { footprint: [[0, 0], [2, 0]] });
  const raised = new Shape();
  gatePosts(raised);
  for (let x = 21; x < 40; x += 4) raised.box(x, 70, 9, x + 1, 79, 10, IRON);
  add("crypt_gate_open", paint(raised, STONE_D, [STONE_D, STONE], 99), { footprint: [[0, 0], [2, 0]] });
  // Palace rooms (2026-11-27): two giant grey granite warriors in a fighting pose, 2 × 2 m
  // and about 5.5 m high, facing +Z (their front); ZoneLayout turns them toward the carpet.
  add("statue_warrior_a", warriorStatue(false), { footprint: [[0, 0], [1, 0], [0, 1], [1, 1]] });
  add("statue_warrior_b", warriorStatue(true), { footprint: [[0, 0], [1, 0], [0, 1], [1, 1]] });
  {
    const h3 = (x, y, z) => ((((x * 73856093) ^ (y * 19349663) ^ (z * 83492791) ^ 977) >>> 0) % 1000) / 1000, r = Math.round;
    // The Whispering Wood's ruins (Plan 9.7): a knight of Vhalor broken in two - legs on the
    // plinth, the upper half fallen beside it on its back, its face covered with moss (2 x 5 cells).
    {
      const src = warriorStatue(false), s = new Shape();
      for (const [x, y, z, c] of src.cells.values()) {
        if (y < 60) { s.put(x, y, z, c); continue; }
        const nz = 40 + (y - 60), ny = Math.max(0, z - 8);
        s.put(x, ny, nz, y >= 82 && y <= 100 && x > 10 && x < 30 && h3(x >> 1, y >> 1, z >> 1) < 0.85 ? MOSS : c);
      }
      for (let x = 4; x < 36; x++) for (let z = 4; z < 36; z++) if (h3(x >> 1, 59, z >> 1) < 0.5) s.put(x, 59 + (h3(x, 1, z) < 0.3 ? 1 : 0), z, GRANITE_D); // the broken top of the legs
      add("statue_knight_broken", s, { footprint: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2], [0, 3], [1, 3], [0, 4], [1, 4]] });
    }
    // An abandoned Resistance camp (3 x 2 cells): three bedrolls round a dead fire, ash and charred
    // logs in a ring of stones, and a shield with the Resistance's emblem leaning on a pack.
    {
      const s = new Shape(), RED = 27, BLUE = 32, WHITE = 33, GOLD = 34;
      for (let a = 0; a < 14; a++) { const t = (a / 14) * Math.PI * 2; ellipsoid(s, [30 + Math.cos(t) * 7, 1.5, 20 + Math.sin(t) * 7], [2, 1.8, 2], a % 2 ? STONE_D : STONE); }
      for (let x = 25; x <= 35; x++) for (let z = 15; z <= 25; z++) if (Math.hypot(x - 30, z - 20) < 5.5) s.put(x, 0, z, h3(x, 0, z) < 0.5 ? COAL : STONE_D);
      capsule(s, [26, 1, 18], [34, 2, 22], 1.3, 1.1, COAL); capsule(s, [27, 1, 23], [33, 2, 16], 1.2, 1, WOOD_D);
      for (const [x0, z0, c, rot] of [[4, 6, RED, 0], [4, 26, BLUE, 0], [46, 4, HAY, 1]]) { // the bedrolls, rumpled
        const w = rot ? 22 : 10, d = rot ? 10 : 22;
        for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) { const k = rot ? x : z, top = 2 + (h3(x >> 1, 2, z >> 1) < 0.3 ? 1 : 0); s.box(x0 + x, 0, z0 + z, x0 + x, top, z0 + z, k < 4 ? WHITE : ((x + z) % 6 === 0 ? COAL : c)); }
      }
      roundBox(s, [44, 0, 26], [54, 8, 34], 2, WOOD); // a pack
      for (let x = -7; x <= 7; x++) for (let y = -9; y <= 9; y++) { // the shield, leaning on it
        const d = (x / 7) ** 2 + (y / 9) ** 2; if (d > 1) continue;
        const emblem = (Math.abs(x) <= 1 && Math.abs(y) <= 6) || (Math.abs(y + 2) <= 1 && Math.abs(x) <= 4);
        s.put(49 + x, 12 + y, 37 + r(y * -0.35), d > 0.8 ? IRON_L : (emblem ? GOLD : BLUE));
      }
      add("camp_abandoned", s, { footprint: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]] });
    }
  }
  const shelf2 = new Shape();
  shelf2.box(0, 0, 0, 39, 79, 0, WOOD_D).box(0, 0, 0, 1, 79, 8, WOOD_D).box(38, 0, 0, 39, 79, 8, WOOD_D).box(0, 77, 0, 39, 79, 8, WOOD_D);
  for (let y = 0; y < 80; y += 16) shelf2.box(0, y, 0, 39, y + 1, 8, PLANK_D);
  const BOOKS = [RED, ROYAL, HEDGE, ROYAL_GOLD, RED_D, PLASTER, ROYAL_D];
  for (let y = 2; y < 76; y += 16) {
    let x = 2;
    while (x < 37) {
      const w = 1 + Math.floor(noise3(x, y, 0, 123) * 3), h = 9 + Math.floor(noise3(x, y, 1, 125) * 5);
      shelf2.box(x, y, 1, x + w - 1, y + h, 7, BOOKS[Math.floor(noise3(x, y, 2, 127) * BOOKS.length)]);
      x += w + (noise3(x, y, 3, 129) > 0.8 ? 3 : 0);
    }
  }
  add("bookshelf", shelf2, { footprint: [[0, 0], [1, 0]] });
  const desk = new Shape();
  desk.box(2, 18, 2, 37, 21, 17, PLANK).box(2, 0, 2, 4, 17, 4, WOOD_D).box(35, 0, 2, 37, 17, 4, WOOD_D).box(2, 0, 15, 4, 17, 17, WOOD_D).box(35, 0, 15, 37, 17, 17, WOOD_D);
  desk.box(8, 22, 6, 18, 23, 13, PLASTER).box(13, 22, 6, 13, 24, 13, WOOD_D); // an open book
  desk.box(24, 22, 6, 29, 25, 11, RED).box(24, 25, 6, 29, 26, 11, ROYAL_GOLD); // a closed one
  desk.box(31, 22, 9, 32, 27, 10, PLASTER).box(31, 28, 9, 32, 29, 10, GLOW); // a candle
  add("reading_desk", desk, { footprint: [[0, 0], [1, 0]] });
  // The archive: a bookshelf seen from both sides, a reading table, a chair and books dropped on the floor.
  const dshelf = new Shape();
  for (const [x, y, z, i] of shelf2.cells.values()) { dshelf.put(x, y, 9 - z, i); dshelf.put(x, y, 10 + z, i); }
  dshelf.box(0, 0, 9, 39, 79, 10, WOOD_D);
  add("bookshelf_double", dshelf, { footprint: [[0, 0], [1, 0]] });
  const chair = new Shape();
  chair.box(4, 10, 4, 15, 11, 15, PLANK).box(4, 12, 4, 15, 34, 5, WOOD); // seat and back (the back at -Z, it faces +Z)
  for (const [x, z] of [[4, 4], [14, 4], [4, 14], [14, 14]]) chair.box(x, 0, z, x + 1, 9, z + 1, WOOD_D);
  chair.box(6, 26, 3, 13, 31, 3, RED); // a red cushion on the back
  add("chair", paint(chair, WOOD, [WOOD, WOOD_D], 141), { footprint: [] });
  const books = new Shape();
  const BOOK_TONES = [RED, ROYAL, HEDGE, RED_D, ROYAL_D, PLASTER];
  for (let k = 0; k < 9; k++) { // a heap of books and open pages
    const x = 2 + Math.floor(noise3(k, 0, 0, 143) * 12), z = 2 + Math.floor(noise3(k, 1, 0, 143) * 12), y = k % 3 === 2 ? 2 : 0;
    const w = 4 + (k % 3), d = 3 + (k % 2);
    books.box(x, y, z, x + w, y + 1, z + d, BOOK_TONES[k % BOOK_TONES.length]);
    if (k % 4 === 0) books.box(x, y + 2, z, x + w, y + 2, z + d, PLASTER); // pages open
  }
  books.box(14, 0, 3, 17, 0, 9, PLASTER_D).box(14, 0, 3, 14, 1, 9, WOOD_D); // a scroll unrolled
  add("books_floor", books, { footprint: [] });
  // The armoury (only seen, 2026-11-27): the game's own armour sets on stands and its own
  // weapons on racks, at the characters' voxel size (scale 0.18: 1.8 cm voxels).
  for (const [cls, t] of [["warrior", 1], ["warrior", 3], ["cleric", 2], ["archer", 2], ["assassin", 3], ["mage", 2]]) {
    out[`armor_stand_${cls}_t${t}`] = { ...gearStand(cls, t), footprint: [[0, 0]] };
  }
  out["weapon_rack_a"] = { ...weaponRack(["w_sword_t1", "w_spear_t1", "w_axe_t1", "w_mace_t2", "w_spear_t2", "w_greatsword_t1"]), footprint: [[0, 0], [1, 0]] };
  out["weapon_rack_b"] = { ...weaponRack(["w_spear_t3", "w_greataxe_t2", "w_sword_t3", "w_hammer_t1", "w_spear_t1", "w_short_sword_t2"]), footprint: [[0, 0], [1, 0]] };
  // A torch on a wall (ZoneView: torches {"at", "wall"}): a plate, an arm and a cup at 2.1 m,
  // 0.25 m out; the flame and its light are the Torch's.
  const wtorch = new Shape();
  wtorch.box(7, 30, 0, 12, 46, 1, IRON).box(9, 36, 2, 10, 37, 4, IRON).box(6, 38, 2, 13, 41, 8, IRON);
  wtorch.box(7, 41, 3, 12, 41, 7, COAL).box(8, 42, 4, 11, 43, 6, GLOW).box(9, 33, 1, 10, 33, 1, IRON_L);
  add("wall_torch", paint(wtorch, IRON, [IRON, IRON_L], 153), { footprint: [] });
  // The crypt's way down (2026-11-27): stairs going down into the floor, 4 m wide, to the
  // north, with a low marble kerb round the opening; the closed one has a chain across.
  add("stairs_down", stairsDown(false), { footprint: [], flat: true }); // drawn from the floor, not from the pit under it
  add("stairs_down_closed", stairsDown(true), { footprint: [], flat: true });
  // Plan 8.3f: the palace in marble and gardens: a wall block, a hedge and the palace seen from the city.
  const pwall = new Shape();
  pwall.box(0, 0, 0, 39, 64, 19, MARBLE).box(0, 60, 0, 39, 63, 19, MARBLE_L).box(0, 64, 0, 39, 66, 19, ROYAL_GOLD);
  for (let y = 8; y < 60; y += 10) pwall.box(0, y, 0, 39, y, 0, MARBLE_D);
  add("palace_wall", paint(pwall, MARBLE, [MARBLE, MARBLE_D, MARBLE_L], 111), { flat: true }); // walls stand on the floor, not on a dais
  const pblock = new Shape();
  pblock.box(0, 0, 0, 19, 70, 19, MARBLE).box(-1, 66, -1, 20, 70, 20, MARBLE_L).box(0, 71, 0, 19, 72, 19, ROYAL_GOLD);
  for (let y = 8; y < 64; y += 10) pblock.box(0, y, 0, 19, y, 0, MARBLE_D);
  add("palace_block", paint(pblock, MARBLE, [MARBLE, MARBLE_D, MARBLE_L], 113), { footprint: [[0, 0]] });
  const hedge = new Shape();
  roundBox(hedge, [0, 0, 0], [19, 44, 19], 3, HEDGE);
  for (const v of hedge.cells.values()) {
    const n = noise3(v[0], v[1], v[2], 115);
    v[3] = n < 0.12 ? FLOWER_P : n < 0.5 ? HEDGE_D : HEDGE;
  }
  add("hedge", hedge, { footprint: [[0, 0]] });
  // The palace seen from the city (10 voxels a metre): a marble front with a colonnade, a door
  // between two towers with blue roofs and a dome.
  const pal = new Shape();
  const PW = 200, PD = 56;
  pal.box(0, 0, 0, PW - 1, 3, PD - 1, MARBLE_D); // plinth
  pal.box(0, 4, 40, PW - 1, 89, 44, MARBLE).box(0, 4, 0, PW - 1, 89, 4, MARBLE); // front and back
  pal.box(0, 4, 0, 4, 89, 44, MARBLE).box(PW - 5, 4, 0, PW - 1, 89, 44, MARBLE); // sides
  pal.box(0, 86, 0, PW - 1, 92, 47, MARBLE_L).box(0, 93, 0, PW - 1, 94, 47, ROYAL_GOLD); // cornice
  for (let x = 10; x < PW - 10; x += 20) { // the colonnade on the porch
    cylinder(pal, [x, 4, 50], [x, 86, 50], 4, MARBLE_L);
    pal.box(x - 5, 4, 45, x + 5, 6, 55, MARBLE_D).box(x - 5, 85, 45, x + 5, 88, 55, MARBLE_D);
  }
  pal.box(0, 86, 45, PW - 1, 89, 55, MARBLE_L); // porch roof
  for (let x = 20; x < PW - 20; x += 20) if (x < 85 || x > 115) pal.box(x - 4, 30, 44, x + 4, 70, 44, GLASS).box(x - 5, 28, 44, x + 5, 29, 45, ROYAL_GOLD);
  pal.box(88, 4, 40, 111, 55, 44, WOOD_D).box(88, 56, 40, 111, 58, 45, ROYAL_GOLD).box(99, 4, 44, 100, 55, 45, ROYAL_GOLD);
  for (const cx of [15, PW - 16]) { // towers
    pal.box(cx - 15, 4, 0, cx + 15, 135, 4, MARBLE).box(cx - 15, 4, 40, cx + 15, 135, 44, MARBLE);
    pal.box(cx - 15, 4, 0, cx - 11, 135, 44, MARBLE).box(cx + 11, 4, 0, cx + 15, 135, 44, MARBLE);
    pal.box(cx - 17, 130, -2, cx + 17, 136, 46, MARBLE_L).box(cx - 17, 137, -2, cx + 17, 138, 46, ROYAL_GOLD);
    pal.box(cx - 4, 85, 44, cx + 4, 118, 44, GLASS);
    for (let y = 139; y < 200; y++) {
      const r = Math.round(19 * (1 - (y - 139) / 61));
      cylinder(pal, [cx, y, 22], [cx, y, 22], r, y % 6 < 3 ? ROYAL : ROYAL_D);
    }
    pal.box(cx, 200, 22, cx, 212, 22, ROYAL_GOLD).box(cx - 2, 206, 22, cx + 2, 207, 22, ROYAL_GOLD);
  }
  ellipsoid(pal, [PW / 2, 94, 22], [34, 40, 22], ROYAL); // the dome
  for (const v of [...pal.cells.values()]) if (v[3] === ROYAL && v[1] < 94) pal.cells.delete(`${v[0]},${v[1]},${v[2]}`);
  pal.box(PW / 2 - 1, 130, 22, PW / 2, 150, 22, ROYAL_GOLD);
  const palFoot = [];
  for (let x = 0; x < PW / 10; x++) for (let z = 0; z < 6; z++) palFoot.push([x, z]);
  out["palace_facade"] = { shape: paint(pal, MARBLE, [MARBLE, MARBLE_D, MARBLE_L], 117), scale: 1, footprint: palFoot };
  // The road: the caravan's wagon with its canvas, a horse standing still, the bandits' palisade.
  const wagon = new Shape();
  wagon.box(4, 12, 6, 70, 14, 33, PLANK).box(4, 15, 6, 70, 22, 7, PLANK).box(4, 15, 32, 70, 22, 33, PLANK);
  for (const [x, z] of [[16, 3], [16, 36], [58, 3], [58, 36]]) cylinder(wagon, [x, 10, z], [x, 10, z + 2], 10, WOOD);
  for (let x = 6; x <= 68; x++) for (let a = 0; a <= 20; a++) {
    const t = (a / 20) * Math.PI;
    wagon.put(x, 22 + Math.round(Math.sin(t) * 22), Math.round(19.5 - Math.cos(t) * 14), x % 12 < 2 ? CANVAS_D : CANVAS);
  }
  wagon.box(70, 12, 18, 90, 13, 21, WOOD);
  add("caravan_wagon", paint(wagon, PLANK, [PLANK, PLANK_D], 101));
  const horse = new Shape();
  ellipsoid(horse, [20, 30, 9.5], [16, 8, 6], HORSE);
  for (const [x, z] of [[9, 6], [9, 13], [31, 6], [31, 13]]) horse.box(x, 0, z, x + 2, 24, z + 2, HORSE);
  capsule(horse, [33, 34, 9.5], [40, 46, 9.5], 4, 3, HORSE);
  ellipsoid(horse, [43, 46, 9.5], [6, 3.5, 3], HORSE);
  horse.box(32, 38, 9, 37, 48, 10, COAL).box(2, 22, 9, 5, 34, 10, COAL);
  for (const [x, z] of [[9, 6], [9, 13], [31, 6], [31, 13]]) horse.box(x, 0, z, x + 2, 2, z + 2, COAL);
  add("horse", paint(horse, HORSE, [HORSE, WOOD_D], 103));
  const palisade = new Shape();
  for (let x = 1; x < 60; x += 5) { cylinder(palisade, [x + 1.5, 0, 9.5], [x + 1.5, 44, 9.5], 2.3, x % 2 ? WOOD : BARK); palisade.box(x + 1, 45, 9, x + 2, 48, 10, WOOD_L); }
  palisade.box(0, 20, 7, 59, 21, 7, WOOD_D).box(0, 34, 7, 59, 35, 7, WOOD_D);
  add("bandit_palisade", paint(palisade, WOOD, [WOOD, WOOD_D], 105));

  // --- The prologue (Plan 8.3a) ---
  // The festival on the eve: pennants on a rope between two posts, 3 m wide.
  const garland = new Shape();
  for (const x of [8, 49]) garland.box(x, 0, 9, x + 1, 56, 10, WOOD);
  const FLAGS = [CLOTH, FLOWER_Y, FLOWER_B, FLOWER_W];
  for (let x = 10; x <= 48; x++) {
    const y = 54 - Math.round(6 * Math.sin(((x - 10) / 38) * Math.PI));
    garland.put(x, y, 9, WOOD_D);
    if ((x - 11) % 5 === 0) for (let h = 1; h <= 5; h++) for (let w = -2 + Math.ceil(h / 2); w <= 2 - Math.ceil(h / 2) + 1; w++) garland.put(x + w, y - h, 9, FLAGS[((x - 11) / 5) % 4]);
  }
  add("garland", paint(garland, WOOD, [WOOD, WOOD_D], 61), { footprint: [[0, 0], [2, 0]], walkable: true });
  // A post with an arm and a lantern hanging from it.
  const lantern = new Shape();
  lantern.box(6, 0, 6, 13, 2, 13, STONE).box(8, 3, 8, 11, 52, 11, WOOD).box(8, 50, 8, 22, 52, 11, WOOD);
  lantern.box(18, 47, 8, 18, 49, 11, IRON).box(15, 38, 7, 21, 46, 12, IRON).box(16, 39, 8, 20, 45, 11, GLOW);
  lantern.box(15, 46, 7, 21, 46, 12, IRON_L);
  add("lantern_post", paint(lantern, WOOD, [WOOD, WOOD_D], 63), { footprint: [[0, 0]] });
  // A long table with benches on both sides and the feast on it: 3 m along x.
  const feast = new Shape();
  feast.box(0, 15, 5, 59, 16, 14, PLANK);
  for (const x of [2, 29, 56]) feast.box(x, 0, 6, x + 1, 14, 13, WOOD);
  for (const z of [0, 17]) { feast.box(0, 8, z, 59, 9, z + 2, PLANK_D); for (const x of [2, 56]) feast.box(x, 0, z + 1, x + 1, 7, z + 1, WOOD); }
  feast.box(4, 15, 5, 55, 15, 14, CLOTH_D).box(2, 16, 7, 57, 16, 12, CLOTH); // a cloth
  for (let x = 6; x < 56; x += 9) {
    ellipsoid(feast, [x, 18.5, 9.5], [3, 1.6, 2], HAY); // bread
    feast.box(x + 4, 17, 6, x + 5, 19, 7, IRON_L).box(x + 4, 17, 12, x + 5, 19, 13, IRON_L); // mugs
  }
  ellipsoid(feast, [30, 19, 9.5], [5, 2.5, 3], WOOD_L); // a roast
  add("feast_table", paint(feast, PLANK, [PLANK, PLANK_D], 65));
  // The bonfire on the green: a ring of stones, logs leaning together, embers and flames.
  const bonfire = new Shape();
  for (let a = 0; a < 16; a++) {
    const x = 19.5 + Math.cos(a / 16 * Math.PI * 2) * 15, z = 19.5 + Math.sin(a / 16 * Math.PI * 2) * 15;
    ellipsoid(bonfire, [x, 1, z], [2.6, 2.4, 2.6], STONE);
  }
  for (let a = 0; a < 6; a++) {
    const x = 19.5 + Math.cos(a / 6 * Math.PI * 2) * 11, z = 19.5 + Math.sin(a / 6 * Math.PI * 2) * 11;
    capsule(bonfire, [x, 0, z], [19.5, 24, 19.5], 1.8, 1.2, a % 2 ? WOOD : BARK);
  }
  bonfire.box(12, 0, 12, 27, 1, 27, COAL);
  for (let y = 2; y < 18; y++) for (let x = 13; x <= 26; x++) for (let z = 13; z <= 26; z++) {
    const r = Math.hypot(x - 19.5, z - 19.5);
    if (r < 7 * (1 - y / 20) && noise3(x, y, z, 67) > 0.35) bonfire.put(x, y, z, GLOW);
  }
  add("bonfire", paint(bonfire, STONE, [STONE, STONE_D], 69));

  // The ruins after the assault, on the healthy houses' cells.
  addHouse("house_burnt_small", burntHouse(houseParts(6, 6, (f) => { bed(f, 1, 1); table(f, 4, 1); chest(f, 4, 4); }), 71));
  addHouse("house_burnt_large", burntHouse(houseParts(8, 7, (f) => {
    bed(f, 1, 1); bed(f, 2, 1); table(f, 4, 3, 2); hearth(f, 6, 1); shelf(f, 6, 5);
  }), 73));
  // Plan 8.3d: three more village houses (and their ruins), the ranch's barn, cows and a trough.
  const timber = () => houseParts(7, 6, (f) => { bed(f, 1, 1); table(f, 4, 1, 2); shelf(f, 5, 3); }, { tall: true, planks: true, beams: true });
  const logHouse = () => houseParts(6, 5, (f) => { bed(f, 1, 1); chest(f, 4, 1); barrel(f, 4, 3); }, { logs: true, planks: true });
  const stoneHouse = () => houseParts(6, 6, (f) => { furnace(f, 1, 1, true); table(f, 3, 3, 2); shelf(f, 4, 1); }, { stone: true });
  addHouse("house_timber", timber());
  addHouse("house_log", logHouse());
  addHouse("house_stone", stoneHouse());
  addHouse("house_burnt_timber", burntHouse(timber(), 107));
  addHouse("house_burnt_log", burntHouse(logHouse(), 109));
  addHouse("house_burnt_stone", burntHouse(stoneHouse(), 111));
  addHouse("barn", houseParts(8, 7, (f) => {
    for (const [cx, cz] of [[1, 1], [2, 1], [5, 1], [6, 1]]) { f.floor.box(cx * f.C + 1, 1, cz * f.C + 1, cx * f.C + 8, 8, cz * f.C + 8, HAY); f.block(cx, cz); }
    for (const cx of [1, 5]) { f.floor.box(cx * f.C + 1, 1, 4 * f.C + 2, cx * f.C + 18, 5, 4 * f.C + 7, WOOD); f.floor.box(cx * f.C + 2, 5, 4 * f.C + 3, cx * f.C + 17, 5, 4 * f.C + 6, HAY); f.block(cx, 4); f.block(cx + 1, 4); }
  }, { barn: true, planks: true }));
  const cow = new Shape();
  ellipsoid(cow, [20, 22, 9.5], [15, 8, 7], 33);
  for (const [x, z] of [[9, 5], [9, 12], [30, 5], [30, 12]]) cow.box(x, 0, z, x + 2, 16, z + 2, 33);
  capsule(cow, [33, 24, 9.5], [38, 26, 9.5], 4, 3.5, 33);
  ellipsoid(cow, [41, 25, 9.5], [5, 4, 4], 33);
  cow.box(44, 22, 7, 46, 25, 12, CLOTH_D).box(39, 30, 5, 40, 32, 6, PLASTER_D).box(39, 30, 13, 40, 32, 14, PLASTER_D);
  for (const v of cow.cells.values()) if (v[3] === 33 && noise3(v[0] >> 2, v[1] >> 2, v[2] >> 2, 113) > 0.6) v[3] = COAL;
  for (const [x, z] of [[9, 5], [9, 12], [30, 5], [30, 12]]) cow.box(x, 0, z, x + 2, 1, z + 2, COAL);
  cow.box(2, 16, 9, 3, 26, 10, COAL);
  add("cow", cow, { footprint: [] });
  const trough = new Shape();
  trough.box(0, 0, 4, 39, 8, 15, WOOD).remove(2, 3, 6, 37, 8, 13).box(2, 3, 6, 37, 5, 13, WATER);
  add("trough", paint(trough, WOOD, [WOOD, WOOD_D], 115));
  add("rubble", rubbleHeap(75));
  // A roof beam, charred, fallen across the ground: 3 m along x.
  const beam = new Shape();
  for (let x = 0; x < 58; x++) beam.box(x, 0 + Math.floor(x / 20), 8, x, 4 + Math.floor(x / 20), 12, x % 5 === 0 ? COAL : (noise3(x, 0, 0, 77) > 0.5 ? COAL : WOOD_D));
  beam.box(55, 0, 6, 57, 7, 14, COAL);
  add("fallen_beam", beam);
  // A fresh grave: a mound of earth, 1 × 2 m, and a wooden cross at its head.
  const grave = new Shape();
  ellipsoid(grave, [9.5, 0, 22], [7, 4, 15], EARTH);
  carve(grave, (t) => roundBox(t, [-20, -20, -20], [40, -1, 60], 0, 1));
  paint(grave, EARTH, [EARTH, WOOD_D, STONE_D], 79);
  grave.box(8, 0, 4, 11, 32, 6, WOOD).box(3, 22, 4, 16, 25, 6, WOOD).box(7, 0, 3, 12, 3, 7, STONE);
  for (const x of [5, 13]) grave.put(x, 4, 30, FLOWER_W).put(x, 4, 18, FLOWER_Y);
  add("grave", grave);

  // Verrin's camp: a canvas tent (3 × 3 m, open to the front, +Z) and the kingdom's banner.
  const tent = new Shape();
  for (let h = 0; h <= 28; h++) {
    const half = 29 - h;
    for (let z = 2; z <= 57; z++) for (const x of [29.5 - half, 29.5 + half]) {
      tent.put(Math.round(x), h, z, z % 12 < 2 ? CANVAS_D : CANVAS);
    }
  }
  for (let h = 0; h <= 28; h++) for (let x = Math.round(0.5 + h); x <= Math.round(58.5 - h); x++) tent.put(x, h, 2, CANVAS_D); // back wall
  for (const z of [1, 58]) tent.box(29, 0, z, 30, 32, z, WOOD); // poles
  tent.box(29, 29, 1, 30, 30, 58, WOOD); // ridge
  tent.box(18, 0, 58, 41, 0, 59, ASH); // trodden ground at the door
  for (const [x, z] of [[-3, 6], [62, 6], [-3, 54], [62, 54]]) tent.box(x, 0, z, x + 1, 3, z + 1, WOOD_D); // pegs
  add("army_tent", tent, { footprint: [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] });
  const banner = new Shape();
  banner.box(6, 0, 6, 13, 2, 13, STONE).box(8, 3, 8, 11, 78, 11, WOOD).box(8, 74, 8, 30, 75, 11, WOOD);
  banner.box(12, 40, 9, 29, 73, 10, ROYAL);
  for (let y = 40; y <= 73; y++) for (const x of [12, 29]) banner.put(x, y, 9, ROYAL_GOLD).put(x, y, 10, ROYAL_GOLD);
  for (let x = 12; x <= 29; x++) if ((x - 12) % 6 < 3) banner.put(x, 39, 9, ROYAL).put(x, 39, 10, ROYAL);
  for (const [x, y] of [[20, 62], [21, 62], [19, 58], [22, 58], [20, 54], [21, 54], [18, 60], [23, 60], [20, 50], [21, 50]]) { banner.put(x, y, 9, ROYAL_GOLD).put(x, y, 10, ROYAL_GOLD); } // a gold star
  banner.box(9, 79, 9, 10, 81, 10, ROYAL_GOLD);
  add("kingdom_banner", banner, { footprint: [[0, 0]] });

  // The trail in the forest: a ruined camp (a cold fire, a fallen tent, smashed crates),
  // the ruts of a cart, and a river bank (stones and reeds before the water).
  const camp = new Shape();
  for (let a = 0; a < 10; a++) ellipsoid(camp, [30 + Math.cos(a / 10 * Math.PI * 2) * 7, 0.5, 30 + Math.sin(a / 10 * Math.PI * 2) * 7], [1.8, 1.6, 1.8], STONE);
  camp.box(26, 0, 26, 34, 0, 34, COAL);
  for (let i = 0; i < 26; i++) camp.box(4 + i, Math.max(0, 8 - Math.floor(i / 3)), 4, 4 + i, Math.max(0, 8 - Math.floor(i / 3)), 22, i % 7 < 2 ? CANVAS_D : CANVAS); // a tent fallen flat
  camp.box(40, 0, 40, 51, 6, 51, PLANK).remove(42, 2, 40, 50, 6, 50); // a smashed crate
  for (const [x, z] of [[44, 10], [48, 16], [10, 44], [15, 50]]) camp.box(x, 0, z, x + 8, 1, z + 1, PLANK_D); // boards scattered
  camp.box(52, 0, 28, 55, 3, 31, IRON_L); // a pot
  add("camp_ruined", paint(camp, STONE, [STONE, STONE_D], 81));
  const tracks = new Shape();
  for (let z = 0; z < 60; z++) for (const x of [4, 14]) {
    const dx = Math.round(Math.sin(z / 18) * 1.5);
    tracks.box(x + dx, 0, z, x + dx + 2, 0, z, noise3(x, 0, z >> 1, 83) > 0.3 ? EARTH : WOOD_D);
  }
  add("cart_tracks", tracks, { footprint: [] });
  const bank = new Shape();
  for (let x = 0; x < 80; x++) {
    const edge = 18 + Math.round(noise3(x >> 2, 0, 0, 85) * 6);
    bank.box(x, 0, 0, x, 1, edge, EARTH);
    if (noise3(x, 1, 0, 85) > 0.55) ellipsoid(bank, [x, 1, edge], [2.5, 2, 2], STONE);
    if (x % 5 === 2) bank.box(x, 2, edge - 3, x, 10 + (x % 4) * 2, edge - 3, GRASS_D); // reeds
  }
  paint(bank, EARTH, [EARTH, MOSS, STONE_D], 87);
  add("river_bank", bank, { footprint: [[0, 1], [1, 1], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2]] });
  undeadPieces(add);
  villagePieces(add); // Plan 9.2
  nestPieces(add); // Plan 9.3
  fungalWorldPieces(add); // Plan 9.4
  fungalValleyPieces(add); // Plan 9.4, the Valley from its reference
  fungalForestPieces(add); // Plan 9.5, the Whispering Wood and the Bastion
  fungalColonyPieces(add); // Plan 9.6, the Colony and the Children of the Mycelium
  return out;
}

// --- Plan 9: the graveyard and the zombie mansion ---------------------------------------------
function undeadPieces(addAny) {
  const add = (id, shape, opts = {}) => addAny(id, shape, { ...opts, palette: UNDEAD_PALETTE });
  const h = (x, y, z, s = 0) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791) ^ (s * 2654435)) >>> 0;
  const mound = (s, x0, z0, x1, z1, top = 3) => { // a low heap of turned earth
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const k = Math.min(x - x0, x1 - x, z - z0, z1 - z);
      s.box(x, 0, z, x, Math.min(top, k), z, h(x, 0, z) % 5 === 0 ? SOIL_D : SOIL);
    }
  };
  // Headstones: rounded, a cross and a broken slab, each on its mound, leaning a little.
  const stone = (kind, seed) => {
    const s = new Shape();
    mound(s, 3, 2, 16, 19, 2);
    const lean = kind === 2 ? 3 : 1;
    for (let y = 0; y <= (kind === 2 ? 12 : 20); y++) {
      const dz = Math.floor((y * lean) / 20);
      if (kind === 1) { // a cross
        s.box(8, y, 2 + dz, 11, y, 4 + dz, GRAVE);
        if (y >= 12 && y <= 15) s.box(4, y, 2 + dz, 15, y, 4 + dz, GRAVE);
      } else {
        const half = kind === 0 && y > 16 ? Math.round(Math.sqrt(Math.max(0, 16 - (y - 16) ** 2)) * 1.4) : 6;
        s.box(9 - half, y, 2 + dz, 10 + half, y, 4 + dz, GRAVE);
      }
    }
    if (kind === 2) for (let x = 4; x <= 15; x++) if (h(x, 12, 0) % 3) s.put(x, 13, 3, GRAVE_D); // the broken edge
    for (const v of s.cells.values()) if (v[3] === GRAVE && h(v[0], v[1], v[2], seed) % 9 === 0) v[3] = MOSS;
    return paint(s, GRAVE, [GRAVE, GRAVE_D, GRAVE_L], seed);
  };
  add("grave_stone_a", stone(0, 201));
  add("grave_stone_b", stone(2, 203));
  add("grave_cross", stone(1, 205));
  // An open grave (1 x 2 cells): a black pit, the earth thrown up round it, a fallen slab.
  const open = new Shape();
  mound(open, 0, 0, 19, 39, 5);
  open.remove(4, 0, 6, 15, 5, 33).box(4, 0, 6, 15, 0, 33, DARKNESS);
  for (let x = 2; x <= 17; x++) open.box(x, 6, 34 + (x & 1), x, 6 + (h(x, 6, 34) % 4), 38, SOIL);
  open.box(1, 6, 1, 16, 8, 5, GRAVE_D);
  add("grave_open", paint(open, SOIL, [SOIL, SOIL_D, EARTH], 207));
  // A mausoleum (3 x 3 cells): steps, four columns, a gabled roof and a dark doorway.
  const mau = new Shape();
  mau.box(0, 0, 0, 59, 4, 59, GRAVE_D).box(4, 5, 4, 55, 64, 55, GRAVE);
  mau.remove(22, 5, 52, 37, 44, 55).box(22, 5, 54, 37, 44, 54, DARKNESS);
  for (const x of [6, 50]) mau.box(x, 5, 56, x + 4, 64, 59, GRAVE_L);
  for (let y = 65; y <= 84; y++) { const k = y - 65; mau.box(2 + k, y, 2, 57 - k, y, 57, GRAVE_D); }
  mau.box(26, 50, 56, 33, 57, 56, GREEN); // a green rune over the door
  add("mausoleum", paint(mau, GRAVE, [GRAVE, GRAVE_D, MOSS], 209));
  // Wrought-iron fence (2 cells) with spiked bars, and a gate between two stone posts.
  const fenceI = new Shape();
  for (let x = 1; x < 40; x += 4) { fenceI.box(x, 0, 9, x, 30, 10, WROUGHT); fenceI.box(x, 31, 9, x, 33, 10, GRAVE_L); }
  for (const y of [4, 26]) fenceI.box(0, y, 9, 39, y + 1, 10, WROUGHT);
  add("iron_fence", fenceI);
  // The graveyard gate (5 cells, Plan 9.1): two stone posts on the outer cells, in line with the
  // fence, and the two iron leaves swung wide open, leaving the middle three cells clear.
  const gate = new Shape();
  for (const x of [0, 90]) gate.box(x, 0, 5, x + 9, 46, 14, GRAVE).box(x - 1, 47, 4, x + 10, 50, 15, GRAVE_D).box(x + 2, 51, 7, x + 7, 55, 12, GRAVE_L);
  for (const [x0, dir] of [[10, 1], [89, -1]]) for (let k = 0; k < 18; k += 3) { // each leaf turned back against the fence
    const x = x0 + dir * Math.round(k * 0.35), z = 10 + k;
    gate.box(x, 0, z, x, 40, z + 1, WROUGHT).box(x, 41, z, x, 43, z + 1, GRAVE_L);
    if (k > 0) for (const y of [4, 36]) gate.box(Math.min(x, x0 + dir * Math.round((k - 3) * 0.35)), y, z - 2, Math.max(x, x0 + dir * Math.round((k - 3) * 0.35)), y + 1, z, WROUGHT);
  }
  gate.box(10, 44, 9, 89, 46, 10, WROUGHT); // the arch bar over the way in
  add("iron_gate", paint(gate, GRAVE, [GRAVE, GRAVE_D, GRAVE_L], 211), { footprint: [[0, 0], [4, 0]] });
  // Dead trees: a grey twisted trunk and bare branches.
  const deadTree = (seed, n) => {
    const s = new Shape();
    capsule(s, [9.5, 0, 9.5], [10.5, 70, 11], 4, 2.5, DEADWOOD);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + seed, y0 = 34 + k * 9, len = 18 + (h(k, seed, 0) % 12);
      const x1 = 10 + Math.cos(a) * len, z1 = 10 + Math.sin(a) * len;
      capsule(s, [10, y0, 10], [x1, y0 + 14, z1], 1.6, 0.7, DEADWOOD);
      capsule(s, [x1, y0 + 14, z1], [x1 + Math.cos(a + 1) * 7, y0 + 22, z1 + Math.sin(a + 1) * 7], 0.8, 0.5, DEADWOOD_D);
    }
    return paint(s, DEADWOOD, [DEADWOOD, DEADWOOD_D], seed);
  };
  add("dead_tree_a", deadTree(213, 5));
  add("dead_tree_b", deadTree(215, 4));
  add("mansion_facade", mansionExterior(h), { footprint: mansionFoot(), scale: 1 });
  // Inside the mansion: a wall block (2 x 1 cells, 4 m) of dark wallpaper over a wainscot.
  const mwall = new Shape();
  mwall.box(0, 0, 0, 39, 80, 19, PAPER).box(0, 0, 0, 39, 22, 19, WOOD_D).box(0, 23, 0, 39, 24, 19, WOOD_L);
  for (let x = 2; x < 40; x += 8) mwall.box(x, 25, 0, x, 78, 19, PAPER_D);
  for (const v of mwall.cells.values()) if (v[3] === PAPER && h(v[0], v[1], v[2], 9) % 23 === 0) v[3] = PAPER_D;
  add("mansion_wall", mwall, { flat: true });
  // A grand stair (4 x 5 cells) up to a landing, with a dusty red runner.
  const stairs = new Shape();
  for (let k = 0; k < 20; k++) stairs.box(0, 0, 99 - k * 5, 79, 4 + k * 4, 99 - k * 5 - 4, WOOD);
  stairs.box(24, 0, 0, 55, 84, 99, 0);
  for (const v of [...stairs.cells.values()]) if (v[3] === 0) stairs.cells.delete(`${v[0]},${v[1]},${v[2]}`);
  for (let k = 0; k < 20; k++) stairs.box(28, 4 + k * 4, 99 - k * 5 - 4, 51, 5 + k * 4, 99 - k * 5, RED_D);
  for (const x of [0, 79]) stairs.box(x, 4, 0, x, 92, 99, WOOD_D);
  add("mansion_stairs", paint(stairs, WOOD, [WOOD, WOOD_D], 219));
  // Broken furniture.
  const btable = new Shape();
  btable.box(0, 14, 4, 39, 16, 35, WOOD).box(2, 0, 6, 4, 13, 8, WOOD_D).box(35, 0, 6, 37, 13, 8, WOOD_D).box(2, 0, 31, 4, 13, 33, WOOD_D);
  for (let x = 24; x < 40; x++) btable.box(x, 14 - Math.floor((x - 24) * 0.8), 4, x, 16 - Math.floor((x - 24) * 0.8), 35, WOOD); // snapped, one end down
  btable.box(30, 0, 28, 36, 2, 34, PLASTER).box(10, 17, 12, 14, 22, 15, WAX);
  add("broken_table", paint(btable, WOOD, [WOOD, WOOD_D, WOOD_L], 221));
  const bchair = new Shape();
  bchair.box(2, 0, 2, 17, 3, 17, WOOD).box(2, 3, 2, 17, 4, 4, WOOD_D).box(2, 4, 4, 4, 22, 5, WOOD_D); // fallen on its back
  bchair.box(6, 0, 12, 14, 2, 14, RED_D);
  add("broken_chair", paint(bchair, WOOD, [WOOD, WOOD_D], 223));
  add("torn_painting", portrait(h), { footprint: [] });
  add("torn_landscape", landscape(h), { footprint: [] });
  brokenFurniture(add, h);
  const web = new Shape(); // a cobweb in a corner, near the ceiling
  for (let k = 0; k <= 20; k += 4) for (let t = 0; t <= k; t++) web.put(t, 78 - (k - t), 0, WEB);
  for (let t = 0; t <= 20; t++) web.put(t, 78 - t, 0, WEB).put(0, 78 - t, t, WEB);
  add("cobweb", web, { footprint: [] });
  const stain = new Shape(); // dried blood on the boards
  for (let x = 0; x < 30; x++) for (let z = 0; z < 26; z++) if (Math.hypot((x - 14) / 1.3, z - 12) < 10 + (h(x, 0, z) % 4)) stain.put(x, 0, z, (x + z) % 7 ? GORE : PAPER_D);
  add("blood_stain", stain, { footprint: [], flat: true });
  const cand = new Shape(); // a tall iron candelabrum, three candles
  cand.box(8, 0, 8, 11, 1, 11, WROUGHT).box(9, 2, 9, 10, 40, 10, WROUGHT).box(2, 40, 9, 17, 41, 10, WROUGHT);
  for (const x of [2, 9, 16]) cand.box(x, 42, 9, x + 1, 47, 10, WAX).put(x, 48, 9, GLOW).put(x + 1, 48, 10, GLOW);
  add("candelabra", cand, { footprint: [[0, 0]] });
}

// The whole mansion seen from the graveyard (Plan 9.1), at 10 cm voxels (scale 1), 22 x 11
// cells: a two-floor main body with a gabled roof full of holes, two forward wings with their
// own gables, a square tower with a broken spire on the left, the right wing half fallen in,
// a porch with a broken balcony over the great door (cells 10-11 of the front row stay open),
// windows dark, boarded or lit green, ivy climbing the walls.
function mansionFoot() {
  const out = [];
  for (let x = 0; x < 22; x++) for (let z = 0; z < 11; z++) if (!(z === 10 && (x === 10 || x === 11))) out.push([x, z]);
  return out;
}
function mansionExterior(h) {
  const m = new Shape();
  const WALL = GRAVE_D, TRIM = GRAVE_L, ROOF = WROUGHT;
  const n = (x, y, z, sd) => (h(x, y, z, sd) % 1000) / 1000;
  const del = (x, y, z) => m.cells.delete(`${x},${y},${z}`);
  const hollow = (x0, z0, x1, z1, top, t = 3) => {
    m.box(x0, 0, z0, x1, top, z0 + t, WALL).box(x0, 0, z1 - t, x1, top, z1, WALL);
    m.box(x0, 0, z0, x0 + t, top, z1, WALL).box(x1 - t, 0, z0, x1, top, z1, WALL);
    m.box(x0 + t + 1, 0, z0 + t + 1, x1 - t - 1, 0, z1 - t - 1, DARKNESS); // the dark inside
    m.box(x0 + t + 1, top - 1, z0 + t + 1, x1 - t - 1, top - 1, z1 - t - 1, DARKNESS); // the attic floor, seen through the holes
    for (const y of [45, top]) m.box(x0 - 1, y, z0 - 1, x1 + 1, y + 1, z1 + 1, TRIM); // cornices
  };
  // A window 10 x 18: dark glass, some boarded, some lit green; a sill and a lintel in front.
  const win = (x, y, z, face) => {
    const r = n(x, y, z, 31);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 18; j++) {
      const board = r < 0.25 && (Math.abs(j - i * 1.6) < 2 || (j > 6 && j < 9));
      const col = board ? WOOD_D : (r > 0.85 && j < 10 && i > 2 && i < 8 ? GREEN : DARKNESS);
      if (face === "z") {
        for (let k = 0; k <= 3; k++) del(x + i, y + j, z - k);
        m.put(x + i, y + j, z - 3, col);
        if (board) m.put(x + i, y + j, z, col);
      } else {
        const dir = face === "x-" ? 1 : -1;
        for (let k = 0; k <= 3; k++) del(x + dir * k, y + j, z + i);
        m.put(x + dir * 3, y + j, z + i, col);
        if (board) m.put(x, y + j, z + i, col);
      }
    }
    if (face === "z") m.box(x - 1, y - 2, z, x + 10, y - 1, z + 1, TRIM).box(x - 1, y + 18, z, x + 10, y + 20, z + 1, TRIM);
  };
  // The main body (x 40-179, z 8-104), 9 m, its roof along x.
  hollow(40, 8, 179, 104, 90);
  for (let k = 0; k <= 51; k++) {
    const y = 91 + Math.floor(k * 0.85), z0 = 5 + k, z1 = 107 - k;
    if (z0 > z1) break;
    for (let x = 38; x <= 181; x++) for (const z of z1 - z0 <= 3 ? [z0, z1] : [z0, z0 + 1, z1 - 1, z1]) {
      if (n(x >> 3, y >> 2, z >> 3, 41) < 0.13 && x > 50 && x < 170 && k > 3 && k < 44) continue; // holes in the roof
      m.put(x, y, z, ROOF);
    }
  }
  for (const [x, top] of [[60, 150], [150, 128]]) m.box(x, 90, 40, x + 9, top, 49, WALL).box(x - 1, top - 3, 39, x + 10, top, 50, TRIM); // chimneys (one broken)
  // The front of the main body: pilasters, two rows of windows, the door and the porch.
  for (let x = 40; x <= 172; x += 22) m.box(x, 0, 105, x + 4, 90, 106, TRIM);
  for (let x = 47; x < 175; x += 22) for (const y of [12, 58]) {
    if (y === 12 && x > 84 && x < 128) continue;
    win(x + 3, y, 104, "z");
  }
  m.remove(100, 0, 100, 119, 38, 109);
  m.box(100, 0, 99, 119, 38, 99, DARKNESS);
  for (let x = 100; x <= 119; x++) { const top = 38 + Math.round(Math.sqrt(Math.max(0, 100 - (x - 109.5) ** 2)) * 0.6); m.box(x, 38, 101, x, top, 104, DARKNESS); }
  for (const x of [93, 122]) m.box(x, 0, 104, x + 4, 46, 109, TRIM); // the porch columns
  m.box(88, 47, 100, 131, 50, 109, TRIM); // the balcony
  for (let x = 88; x <= 131; x += 3) if (n(x, 0, 0, 33) > 0.35) m.box(x, 51, 108, x + 1, 57, 109, TRIM); // its broken balustrade
  m.box(88, 58, 108, 112, 59, 109, TRIM);
  m.box(96, 0, 106, 123, 1, 109, TRIM); // a low step
  // The wings (x 0-39 and 180-219, z 0-109), 10 m, gables to the front.
  for (const [x0, x1] of [[0, 39], [180, 219]]) {
    const right = x0 > 100;
    hollow(x0, 0, x1, 109, 100);
    for (let k = 0; k <= 21; k++) {
      const y = 101 + Math.floor(k * 1.4), a = x0 - 2 + k, b = x1 + 2 - k;
      if (a > b) break;
      for (let z = -2; z <= 111; z++) for (const x of b - a <= 3 ? [a, b] : [a, a + 1, b - 1, b]) {
        if (right && z < 70) continue; // the right wing's roof has fallen in
        if (n(x >> 3, y >> 2, z >> 3, 43) < 0.08 && z > 6 && z < 104) continue;
        m.put(x, y, z, ROOF);
      }
      if (a + 2 <= b - 2) { m.box(a + 2, y, 107, b - 2, y, 109, WALL); if (!right) m.box(a + 2, y, 0, b - 2, y, 2, WALL); }
    }
    for (const y of [12, 58]) for (const x of [x0 + 7, x0 + 23]) win(x, y, 109, "z");
    for (const y of [12, 58]) for (let z = 14; z < 70; z += 22) win(x0 === 0 ? 0 : 219, y, z, x0 === 0 ? "x-" : "x+");
  }
  m.box(15, 110, 107, 24, 119, 109, DARKNESS); // a dark round window in the left gable
  // The right wing broken: the top of its walls gone in a jagged line, rubble inside.
  for (const v of [...m.cells.values()]) {
    if (v[0] < 180 || v[2] > 80) continue;
    const top = 50 + Math.floor(n(v[0] >> 2, 0, v[2] >> 2, 45) * 30) + Math.floor(v[2] / 2);
    if (v[1] > top) del(v[0], v[1], v[2]);
  }
  for (let i = 0; i < 70; i++) { const x = 185 + (h(i, 1, 0, 47) % 30), z = 6 + (h(i, 2, 0, 47) % 70), y = h(i, 3, 0, 47) % 14; m.box(x, 0, z, x + 3, y, z + 3, i % 3 ? WALL : WOOD_D); }
  // The tower on the left wing's front corner, its spire broken.
  m.box(2, 0, 74, 36, 160, 108, WALL);
  m.remove(6, 1, 78, 32, 158, 104);
  for (const y of [100, 160]) m.box(0, y, 72, 38, y + 2, 110, TRIM);
  for (const y of [70, 125]) { for (let x = 15; x <= 23; x++) for (let yy = y; yy <= y + 18; yy++) { for (let k = 105; k <= 108; k++) del(x, yy, k); m.put(x, yy, 104, DARKNESS); } }
  for (let k = 0; k <= 19; k++) { const y = 163 + k * 3; m.box(1 + k, y, 73 + k, 37 - k, y + 2, 109 - k, ROOF); }
  for (const v of [...m.cells.values()]) if (v[1] > 188 && v[0] > 15) del(v[0], v[1], v[2]);
  // Ivy climbing the walls from the ground.
  for (const v of m.cells.values()) {
    if (v[3] !== WALL && v[3] !== TRIM) continue;
    const reach = n(v[0] >> 3, 0, v[2] >> 3, 49) * 90 - 25;
    if (v[1] < reach && n(v[0] >> 1, v[1] >> 1, v[2] >> 1, 51) < 0.7) v[3] = MOSS;
  }
  paint(m, WALL, [WALL, GRAVE, WALL], 53);
  return paint(m, ROOF, [ROOF, GRAVE_D, ROOF], 55);
}

// A torn portrait (Plan 9.1): a gilt frame, a lady in black on dark red, her eyes lit green,
// a long slash across the canvas with its flap hanging out. Hung on a wall (faces +z).
function portrait(h) {
  const p = new Shape();
  const W = 28, Y0 = 26, H = 40;
  p.box(0, Y0, 0, W - 1, Y0 + H - 1, 0, PAPER_D);
  for (let x = 0; x < W; x++) for (let y = Y0; y < Y0 + H; y++) {
    const fx = x - (W - 1) / 2, fy = y - Y0;
    let c = fy > 20 ? RED_D : RED;
    if (Math.hypot(fx / 11, (fy - 4) / 9) < 1 && fy < 12) c = WROUGHT; // the black dress
    if (Math.abs(fx) < 2 && fy >= 11 && fy < 15) c = PLASTER_D; // the neck
    if (Math.hypot(fx / 7, (fy - 23) / 8) < 1 && (fy > 26 || Math.abs(fx) > 4.6)) c = WOOD_D; // the hair
    if (Math.hypot(fx / 5, (fy - 21) / 6.5) < 1) c = PLASTER; // the face
    if (fy === 22 && (Math.abs(fx + 2) < 1 || Math.abs(fx - 2) < 1)) c = GREEN;
    if (fy === 18 && Math.abs(fx) < 1.5) c = GORE;
    p.put(x, y, 1, c);
  }
  for (let x = 0; x < W; x++) for (let y = Y0; y < Y0 + H; y++) if (x < 3 || x >= W - 3 || y < Y0 + 3 || y >= Y0 + H - 3) p.box(x, y, 0, x, y, (x === 1 || x === W - 2 || y === Y0 + 1 || y === Y0 + H - 2) ? 3 : 2, ROYAL_GOLD);
  for (let t = 0; t <= 26; t++) { // the slash, top left to bottom right, and its flap
    const x = 6 + Math.round(t * 0.6), y = Y0 + 34 - t;
    p.put(x, y, 1, DARKNESS).put(x + 1, y, 1, DARKNESS);
    if (t > 10 && t % 2) p.put(x + 2, y - 1, 2, RED_D).put(x + 2, y - 2, 3, RED_D);
  }
  return p;
}
// A torn landscape: a dark sky, a moon, black hills and the mansion on them, slashed twice.
function landscape(h) {
  const p = new Shape();
  const W = 38, Y0 = 34, H = 26;
  for (let x = 0; x < W; x++) for (let y = Y0; y < Y0 + H; y++) {
    const fy = y - Y0;
    const hill = 8 + Math.round(Math.sin(x / 5) * 2 + Math.sin(x / 2.3));
    let c = fy < hill ? (fy < hill - 3 ? GRAVE_D : MOSS) : (fy > 18 ? ROYAL_D : CANVAS_D);
    if (Math.hypot(x - 28, fy - 18) < 3) c = WAX;
    if (x >= 10 && x <= 17 && fy >= hill && fy < hill + 6 + (x === 13 || x === 14 ? 3 : 0)) c = WROUGHT;
    p.put(x, y, 1, c);
  }
  p.box(0, Y0, 0, W - 1, Y0 + H - 1, 0, PAPER_D);
  for (let x = 0; x < W; x++) for (let y = Y0; y < Y0 + H; y++) if (x < 2 || x >= W - 2 || y < Y0 + 2 || y >= Y0 + H - 2) p.box(x, y, 0, x, y, 2, ROYAL_GOLD);
  for (const [x0, y0] of [[4, Y0 + 20], [20, Y0 + 22]]) for (let t = 0; t < 16; t++) p.put(x0 + t, y0 - Math.round(t * 1.1), 1, DARKNESS);
  return p;
}

// Broken furniture to fill the mansion (Plan 9.1): a bookcase with a snapped shelf and books on
// the floor, one fallen on its face, a torn armchair, a wardrobe with a door torn off, a rug in
// rags, a chandelier fallen on the boards, a grandfather clock and a heap of broken planks.
function brokenFurniture(add, h) {
  const BOOKS = [RED_D, ROYAL_D, MOSS, CANVAS, WOOD_L, GRAVE_L];
  const books = (s, x0, x1, y, z0, z1, seed) => {
    for (let x = x0; x <= x1; x += 2) {
      const k = h(x, y, seed) % 9;
      if (k < 2) continue; // a gap
      s.box(x, y, z0, x + 1, y + 6 + (k % 3), z1, BOOKS[k % BOOKS.length]);
    }
  };
  const floorBooks = (s, x0, x1, z0, z1, seed) => {
    for (let i = 0; i < 9; i++) { const x = x0 + h(i, 1, seed) % (x1 - x0), z = z0 + h(i, 2, seed) % (z1 - z0); s.box(x, 0, z, x + 3 + (i & 1) * 2, 1, z + 4, BOOKS[i % BOOKS.length]); }
  };
  const bc = new Shape();
  bc.box(0, 0, 0, 39, 56, 1, WOOD_D).box(0, 0, 0, 1, 56, 9, WOOD).box(38, 0, 0, 39, 56, 9, WOOD).box(0, 55, 0, 39, 57, 10, WOOD);
  for (const y of [0, 14, 28, 42]) {
    if (y === 28) { // snapped and sagging, its books slid down
      for (let x = 2; x < 38; x++) { const dy = Math.round(Math.max(0, (x - 18) * 0.5)); bc.box(x, y - dy, 2, x, y - dy + 1, 9, WOOD); }
      continue;
    }
    bc.box(2, y, 2, 37, y + 1, 9, WOOD);
    books(bc, 3, 35, y + 2, 3, 8, y + 5);
  }
  floorBooks(bc, 2, 36, 11, 19, 61);
  add("broken_bookcase", paint(bc, WOOD, [WOOD, WOOD_D, WOOD_L], 61), { footprint: [[0, 0], [1, 0]] });
  const fb = new Shape(); // fallen on its face, books spilled round it
  fb.box(0, 0, 0, 39, 9, 55, WOOD).box(2, 10, 2, 37, 10, 53, WOOD_D);
  for (let z = 4; z < 52; z += 7) fb.box(4, 10, z, 35, 11, z + 1, WOOD_L);
  floorBooks(fb, 0, 38, 56, 66, 63);
  floorBooks(fb, 40, 52, 4, 50, 65);
  add("fallen_bookcase", paint(fb, WOOD, [WOOD, WOOD_D], 63)); // it blocks the way (Plan 9.1)
  const ch = new Shape(); // a wing armchair, the seat and back torn open
  ch.box(2, 8, 2, 21, 14, 21, RED_D).box(2, 15, 2, 21, 40, 6, RED_D).box(0, 8, 2, 3, 24, 21, RED_D).box(20, 8, 2, 23, 24, 21, RED_D);
  for (const [x, z] of [[1, 3], [22, 3], [1, 20]]) ch.box(x, 0, z, x + 1, 7, z + 1, WOOD_D);
  ch.box(22, 0, 20, 23, 3, 21, WOOD_D); // the fourth leg snapped short
  ch.box(8, 14, 9, 15, 16, 16, PLASTER).box(10, 30, 6, 13, 34, 7, PLASTER);
  add("broken_armchair", paint(ch, RED_D, [RED_D, RED, RED_D], 67)); // it blocks the way (Plan 9.1)
  const wd = new Shape(); // a wardrobe, a door torn off and leaning, dark inside, clothes in rags
  wd.box(0, 0, 0, 29, 64, 13, WOOD).remove(2, 3, 3, 27, 60, 13).box(2, 3, 3, 27, 60, 3, DARKNESS);
  wd.box(0, 62, 0, 29, 66, 14, WOOD_L);
  for (let y = 3; y < 61; y++) wd.box(16, y, 13, 27, y, 14, WOOD_D); // the right door, closed
  for (let y = 3; y < 54; y++) wd.box(30 + Math.round((54 - y) * 0.15), y, 14, 31 + Math.round((54 - y) * 0.15), y, 26, WOOD_D); // the left door, leaning on the side
  for (const x of [5, 9]) wd.box(x, 26, 5, x + 2, 54, 7, x === 9 ? CANVAS_D : RED_D);
  add("broken_wardrobe", paint(wd, WOOD, [WOOD, WOOD_D], 69), { footprint: [[0, 0], [1, 0]] });
  const rug = new Shape(); // a long rug (8 x 12 cells), gold border, a pattern of lozenges, ragged holes and frayed ends
  const RW = 160, RL = 240;
  for (let x = 0; x < RW; x++) for (let z = 0; z < RL; z++) {
    if (h(x >> 3, 0, z >> 3, 71) % 17 === 0 || ((z < 4 || z > RL - 5) && h(x, 0, z, 72) % 3 === 0)) continue;
    const bx = Math.min(x, RW - 1 - x), bz = Math.min(z, RL - 1 - z);
    const lz = Math.abs(((x - RW / 2) % 40 + 40) % 40 - 20) + Math.abs(((z - RL / 2) % 40 + 40) % 40 - 20);
    rug.put(x, 0, z, bx < 8 || bz < 8 ? ((bx === 3 || bz === 3) ? RED_D : ROYAL_GOLD) : (lz < 6 ? ROYAL_GOLD : lz < 12 ? ROYAL_D : RED_D));
  }
  add("torn_rug", rug, { footprint: [], flat: true });
  const cl = new Shape(); // a chandelier fallen on the boards: a bent ring, candles strewn, its chain
  for (let a = 0; a < 90; a++) { const t = (a / 90) * Math.PI * 2, x = Math.round(16 + Math.cos(t) * 14), z = Math.round(16 + Math.sin(t) * 12); cl.box(x, 0, z, x + 1, a > 60 ? 4 : 1, z + 1, WROUGHT); }
  for (let k = 0; k < 6; k++) { const x = 4 + h(k, 0, 73) % 26, z = 4 + h(k, 1, 73) % 26; cl.box(x, 0, z, x + 5, 1, z + 1, WAX); }
  for (let z = 16; z < 40; z += 2) cl.put(16, 0, z, WROUGHT);
  add("fallen_chandelier", cl); // it blocks the way (Plan 9.1)
  const ck = new Shape(); // a grandfather clock, its glass gone, its face cracked
  ck.box(0, 0, 0, 13, 58, 9, WOOD).box(0, 58, 0, 13, 62, 10, WOOD_L).remove(3, 6, 6, 10, 38, 9).box(3, 6, 6, 10, 38, 6, DARKNESS);
  ck.box(2, 43, 10, 11, 53, 10, PLASTER);
  ck.box(6, 48, 11, 6, 51, 11, WROUGHT).box(6, 48, 11, 9, 48, 11, WROUGHT);
  for (let y = 14; y < 34; y++) ck.put(6, y, 7, ROYAL_GOLD); // the pendulum
  ck.box(5, 10, 7, 8, 13, 7, ROYAL_GOLD);
  add("broken_clock", paint(ck, WOOD, [WOOD, WOOD_D], 75), { footprint: [[0, 0]] });
  const db = new Shape(); // broken planks and plaster fallen from the ceiling
  for (let i = 0; i < 14; i++) {
    const x = h(i, 0, 77) % 24, z = h(i, 1, 77) % 24, len = 10 + h(i, 2, 77) % 14, y = (i % 4);
    if (i & 1) db.box(x, y, z, x + len, y + 1, z + 2, i % 3 ? WOOD : WOOD_D); else db.box(x, y, z, x + 2, y + 1, z + len, i % 3 ? WOOD_D : WOOD);
  }
  for (let i = 0; i < 10; i++) { const x = h(i, 4, 77) % 30, z = h(i, 5, 77) % 30; db.box(x, 0, z, x + 3, 2, z + 3, PLASTER_D); }
  add("debris_planks", db); // it blocks the way (Plan 9.1)
}

// The cells a piece blocks: 1 m cells holding a voxel under BASE_H, sorted.
export function footprintOf(piece) {
  if (piece.footprint && piece.shape === undefined) return piece.footprint;
  const cells = new Set();
  for (const [x, y, z] of piece.shape.cells.values()) {
    if (y < BASE_H) cells.add(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`);
  }
  return [...cells].map((k) => k.split(",").map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [outDir, jsonPath] = process.argv.slice(2);
  if (!outDir || !jsonPath) {
    console.error("usage: node make_world.mjs <out dir> <pieces.json path>");
    process.exit(1);
  }
  fs.mkdirSync(outDir, { recursive: true });
  const table = {};
  for (const [id, p] of Object.entries(worldPieces())) {
    if (p.parts) {
      const parts = {};
      for (const [part, sh] of Object.entries(p.parts)) {
        write(`${outDir}/${id}_${part}.vox`, sh.size(), sh.voxels(), p.palette ?? PALETTE);
        parts[part] = { vox: `res://assets/world/${id}_${part}.vox`, offset: sh.min() };
      }
      table[id] = { parts, scale: p.scale ?? 1.0, footprint: p.footprint, interior: p.interior, door: p.door, lights: p.lights,
        shadow: "medium", range: p.range ?? 90 };
      continue;
    }
    write(`${outDir}/${id}.vox`, p.shape.size(), p.shape.voxels(), p.palette ?? PALETTE);
    const small = SMALL_PIECES.includes(id) || DECOR.includes(id);
    table[id] = { vox: `res://assets/world/${id}.vox`, scale: p.scale ?? 0.5, offset: p.shape.min(), footprint: p.footprint, ...(p.deck ? { deck: p.deck } : {}), ...(p.flat ? { flat: true } : {}), ...(p.walkable ? { walkable: true } : {}),
      shadow: small ? "never" : "medium", range: DECOR.includes(id) ? 30 : (small ? 55 : 90) };
  }
  fs.writeFileSync(jsonPath, formatJson(table));
  console.log(`wrote ${Object.keys(table).length} world pieces and ${jsonPath}`);
}
