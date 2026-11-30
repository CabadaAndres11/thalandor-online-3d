// Bodies of their own for the goblin village (Plan 9.2), from the user's reference sheets
// (docs/Referencias/goblins): the goblin (short, hunched, a huge square head with long ears,
// lime skin, long arms with enormous forearms and fists, a loincloth and straps), three trasgos
// (tall, upright, green: a horned-helm warrior, a scale-mail archer, a bare-chested shaman with a
// skull necklace), the ogre (mustard yellow, broad, crossed straps, a stone pauldron with yellow
// feathers, stone bracers and greaves, clawed feet) and the Goblin King (the goblin's head on a
// huge obese body, a scrap crown, a bear-fur cape, gold chains with stolen cutlery).
// Same parts and parents as the v2 human, so every animation works; pivots of their own.
//   node tools/art/goblin_bodies.mjs assets/characters/vox_goblin
// Frames (voxels from each part's pivot, face +z): heads y 0..; torsos from their pivot up;
// arms and legs hang down (-y); a hand's grip is at y -4.5 (where weapon pieces sit).
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { Shape, GLOW, write } from "./vox.mjs";
import { ellipsoid, capsule, cylinder, roundBox, carve, tone, shadeByFacing, shellAround } from "./sculpt.mjs";

export const G = {
  GS: 160, GS_D: 161, GS_L: 162, TS: 163, TS_D: 164, TS_L: 165, OS: 166, OS_D: 167, OS_L: 168, KS: 169, KS_D: 170, KS_L: 171,
  LEA: 172, LEA_D: 173, LEA_L: 174, WOOD: 175, WOOD_D: 176, IRON: 177, IRON_D: 178, IRON_L: 179, STONE: 180, STONE_D: 181,
  GOLD: 182, GOLD_D: 183, FUR: 184, FUR_D: 185, BEAR: 186, BEAR_D: 187, BONE: 188, BONE_D: 189, EYE: 190, WHITE: 191,
  RED: 192, BLUE: 193, TEETH: 194, MOUTH: 195, FEATH: 196,
};
const { GS, GS_D, GS_L, TS, TS_D, TS_L, OS, OS_D, OS_L, KS, KS_D, KS_L, LEA, LEA_D, LEA_L, WOOD, WOOD_D, IRON, IRON_D, IRON_L,
  STONE, STONE_D, GOLD, GOLD_D, FUR, FUR_D, BEAR, BEAR_D, BONE, BONE_D, EYE, WHITE, RED, BLUE, TEETH, MOUTH, FEATH } = G;
export const GOBLIN_PALETTE = {
  [GS]: "#7cc44a", [GS_D]: "#5c9a34", [GS_L]: "#9fdc6a", [TS]: "#4f9a3a", [TS_D]: "#3a7a2a", [TS_L]: "#6cb84e",
  [OS]: "#c9b13c", [OS_D]: "#9f8a26", [OS_L]: "#e0cb5c", [KS]: "#86b84a", [KS_D]: "#628c32", [KS_L]: "#a6d468",
  [LEA]: "#5a3a24", [LEA_D]: "#3e2716", [LEA_L]: "#7a5434", [WOOD]: "#8a6238", [WOOD_D]: "#5e4224",
  [IRON]: "#8a8c90", [IRON_D]: "#5c5e62", [IRON_L]: "#b4b6ba", [STONE]: "#7a7d76", [STONE_D]: "#565953",
  [GOLD]: "#e0b83a", [GOLD_D]: "#a8861e", [FUR]: "#8a8478", [FUR_D]: "#625d54", [BEAR]: "#5e4030", [BEAR_D]: "#3f2a1e",
  [BONE]: "#e6dcc0", [BONE_D]: "#b8ab88", [EYE]: "#141414", [WHITE]: "#f2f2ea", [RED]: "#a8322a", [BLUE]: "#2e4a8a",
  [TEETH]: "#efe6c8", [MOUTH]: "#3a1414", [FEATH]: "#e6b43a", [GLOW]: "#ff9a2a",
};
const MATS = {
  [GS]: [GS, GS_D, GS_L], [TS]: [TS, TS_D, TS_L], [OS]: [OS, OS_D, OS_L], [KS]: [KS, KS_D, KS_L], [LEA]: [LEA, LEA_D, LEA_L],
  [WOOD]: [WOOD, WOOD_D, WOOD], [IRON]: [IRON, IRON_D, IRON_L], [STONE]: [STONE, STONE_D, STONE], [GOLD]: [GOLD, GOLD_D, GOLD],
  [FUR]: [FUR, FUR_D, FUR], [BEAR]: [BEAR, BEAR, BEAR], [BONE]: [BONE, BONE_D, BONE],
};
export function gpaint(s, seed) {
  const idxs = [], map = {};
  for (const [m, t] of Object.entries(MATS).map(([k, v]) => [Number(k), v])) {
    tone(s, m, t, seed + m, [0.78, 0.16, 0.06]);
    for (const i of t) { if (!idxs.includes(i)) idxs.push(i); map[i] = { light: t[2], shade: t[1] }; }
  }
  return shadeByFacing(s, idxs, map);
}
const r = Math.round, CX = -0.5;
const h = (x, y, z, s = 0) => ((((x * 73856093) ^ (y * 19349663) ^ (z * 83492791) ^ (s * 2654435)) >>> 0) % 1000) / 1000;
const front = (s, x, y) => { let b = null; for (const [cx, cy, cz] of s.cells.values()) if (cx === x && cy === y && (b === null || cz > b)) b = cz; return b; };
// A band round a vertical limb (a bracer, a wrap, a cuff): radius R from y0 to y1.
function band(s, cx, cz, R, y0, y1, c, rim = null) {
  for (let y = y0; y <= y1; y++) for (let a = 0; a < 40; a++) {
    const t = (a / 40) * Math.PI * 2;
    s.put(r(cx + Math.cos(t) * R), y, r(cz + Math.sin(t) * R), rim !== null && (y === y0 || y === y1) ? rim : c);
  }
}
// A strap running over a body's front (and back) between two points (x, y) at the surface.
function strap(s, from, to, w, c, both = true) {
  const n = 60;
  for (let k = 0; k <= n; k++) {
    const x = from[0] + (to[0] - from[0]) * (k / n), y = from[1] + (to[1] - from[1]) * (k / n);
    for (let d = 0; d < w; d++) {
      const xx = r(x + d), yy = r(y);
      const zf = front(s, xx, yy);
      if (zf !== null) s.put(xx, yy, zf + 1, c);
      if (both) { let zb = null; for (const [cx, cy, cz] of s.cells.values()) if (cx === xx && cy === yy && (zb === null || cz < zb)) zb = cz; if (zb !== null) s.put(xx, yy, zb - 1, c); }
    }
  }
}

// --- Goblin ------------------------------------------------------------------------------
// The goblin's head (shared with the King): a big rounded block, long ears out sideways and
// up, a long hooked nose, black eyes with a white glint under a heavy brow, a wide mouth with
// two lower fangs.
export function goblinHead(SK, SK_D) {
  const s = new Shape();
  roundBox(s, [-12, 0, -10], [11, 21, 11], 5, SK);
  roundBox(s, [-11, -2, -6], [10, 5, 11], 3, SK); // the jaw, wide
  roundBox(s, [-11, 13, 9], [10, 15, 13], 1, SK_D); // the brow
  for (const side of [-1, 1]) { // the long ears
    capsule(s, [CX + side * 11, 12, -1], [CX + side * 27, 19, -5], 3.4, 1, SK);
    capsule(s, [CX + side * 13, 12, 0], [CX + side * 24, 17, -3], 1.4, 0.6, SK_D);
  }
  capsule(s, [CX, 11, 11], [CX, 5, 17], 2.6, 2, SK); // the nose
  capsule(s, [CX, 5, 17], [CX, 4, 15], 2, 1.6, SK);
  for (const x0 of [-8, 3]) { // the eyes
    for (let x = x0; x <= x0 + 4; x++) for (let y = 9; y <= 12; y++) { const z = front(s, x, y); if (z !== null) s.put(x, y, z, EYE); }
    const z = front(s, x0 + 3, 12); if (z !== null) s.put(x0 + 3, 12, z, WHITE);
  }
  for (let x = -7; x <= 6; x++) { const z = front(s, x, 2); if (z !== null) s.put(x, 2, z, MOUTH); } // the mouth
  for (const x of [-6, 5]) { const z = front(s, x, 2); if (z !== null) s.put(x, 2, z + 1, TEETH).put(x, 3, z + 1, TEETH).put(x, 4, z + 1, TEETH); } // the fangs
  return s;
}
function gTorso() {
  const s = new Shape();
  ellipsoid(s, [CX, 6, 1], [8, 9, 6], GS); // a narrow chest, hunched forward
  ellipsoid(s, [CX, 13, 3], [10, 6, 6], GS); // the shoulders
  capsule(s, [CX, 16, 4], [CX, 21, 6], 4, 4, GS); // the neck
  strap(s, [-8, 18], [5, 0], 2, LEA); strap(s, [5, 18], [-8, 0], 2, LEA, false); // crossed straps
  return gpaint(s, 301);
}
function gHips() {
  const s = new Shape();
  ellipsoid(s, [CX, 2, 0], [7.5, 5, 5.5], GS);
  for (let y = -1; y <= 4; y++) band(s, CX, 0, 7.8 - (y < 2 ? 0.4 : 0), y, y, y >= 3 ? LEA_D : LEA);
  for (const side of [1, -1]) for (let y = -9; y <= 0; y++) for (let x = -4; x <= 3; x++) { // the loincloth flaps
    if (y < -9 + h(x, side, 0, 303) * 3) continue;
    s.put(x, y, side * 6, LEA_D);
  }
  s.box(-2, 1, 7, 1, 3, 7, GOLD); // a buckle
  return gpaint(s, 305);
}
function gArm(seed) {
  const s = new Shape();
  capsule(s, [CX, 0, 0], [CX, -12, 0], 3.4, 3, GS);
  return gpaint(s, seed);
}
function gForearm(seed) { // the huge forearm
  const s = new Shape();
  capsule(s, [CX, -1, 0], [CX, -14, 0.5], 4.6, 6.4, GS);
  for (const v of s.cells.values()) if (h(v[0] >> 1, v[1] >> 1, v[2] >> 1, seed) < 0.1) v[3] = GS_D; // blotches
  return gpaint(s, seed);
}
function gHand(seed) { // an enormous fist
  const s = new Shape();
  roundBox(s, [-6, -11, -5], [5, 0, 6], 2.6, GS);
  for (const x of [-5, -2, 1, 4]) s.box(x, -11, 6, x + 1, -9, 7, GS_D); // knuckles
  for (const x of [-5, -1, 3]) s.put(x, -12, 4, BONE).put(x, -12, 5, BONE); // claws
  return gpaint(s, seed);
}
function gThigh(seed) {
  const s = new Shape();
  capsule(s, [0, -1, 0], [0, -11, 1], 3.6, 3, GS);
  return gpaint(s, seed);
}
function gShin(seed) {
  const s = new Shape();
  capsule(s, [0, 0, 1], [0, -10, 0], 2.8, 2.6, GS);
  band(s, 0, 0, 3.3, -8, -5, BONE_D); // a rag wrap
  roundBox(s, [-4, -13, -3], [3, -10, 7], 1.4, GS); // a big bare foot
  for (const x of [-3, 0, 2]) s.put(x, -13, 8, BONE); // claws
  return gpaint(s, seed);
}
export function goblinBody() {
  const parts = {};
  parts.hips = { shape: gHips(), pivot: [0, 24, 0] };
  parts.torso = { shape: gTorso(), pivot: [0, 28, 0], parent: "hips" };
  const head = gpaint(goblinHead(GS, GS_D), 307);
  parts.head = { shape: head, pivot: [0, 48, 6], parent: "torso" };
  parts.arm_left = { shape: gArm(311), pivot: [12, 42, 3], parent: "torso" };
  parts.arm_right = { shape: gArm(312), pivot: [-13, 42, 3], parent: "torso" };
  parts.forearm_left = { shape: gForearm(313), pivot: [12, 30, 3], parent: "arm_left" };
  parts.forearm_right = { shape: gForearm(314), pivot: [-13, 30, 3], parent: "arm_right" };
  parts.hand_left = { shape: gHand(315), pivot: [12, 15, 3], parent: "forearm_left" };
  parts.hand_right = { shape: gHand(316), pivot: [-13, 15, 3], parent: "forearm_right" };
  parts.leg_left = { shape: gThigh(317), pivot: [4, 24, 0], parent: "hips" };
  parts.leg_right = { shape: gThigh(318), pivot: [-5, 24, 0], parent: "hips" };
  parts.shin_left = { shape: gShin(319), pivot: [4, 13, 0], parent: "leg_left" };
  parts.shin_right = { shape: gShin(320), pivot: [-5, 13, 0], parent: "leg_right" };
  return { parts, palette: GOBLIN_PALETTE };
}

// --- Trasgos ----------------------------------------------------------------------------
// Tall and upright like a man, lean, green; a narrow head with long pointed ears straight out,
// a long nose, yellow-green eyes, two lower tusks. The kit makes the warrior, archer, shaman.
function tHead(kind) {
  const s = new Shape();
  roundBox(s, [-7, 0, -7], [6, 15, 7], 3.5, TS);
  roundBox(s, [-6, -2, -4], [5, 4, 7], 2, TS); // the jaw
  for (const side of [-1, 1]) capsule(s, [CX + side * 7, 9, -1], [CX + side * 18, 11, -3], 2.4, 0.6, TS); // the ears
  capsule(s, [CX, 9, 7], [CX, 5, 10], 1.6, 1.2, TS); // the nose
  for (const x0 of [-5, 2]) { for (let x = x0; x <= x0 + 2; x++) { const z = front(s, x, 8); if (z !== null) s.put(x, 8, z, GLOW).put(x, 9, z, EYE); } }
  for (let x = -4; x <= 3; x++) { const z = front(s, x, 1); if (z !== null) s.put(x, 1, z, MOUTH); }
  for (const x of [-4, 3]) { const z = front(s, x, 1); if (z !== null) s.put(x, 1, z + 1, TEETH).put(x, 2, z + 1, TEETH); }
  if (kind === "warrior") { // a horned helm with a red gem
    for (const v of shellAround(s, 1, IRON, (x, y) => y >= 10 && Math.abs(x + 0.5) <= 8).cells.values()) s.put(...v);
    s.box(-1, 14, 8, 0, 15, 8, RED);
    for (const side of [-1, 1]) { capsule(s, [CX + side * 7, 15, 0], [CX + side * 11, 22, -1], 2, 1.2, BONE); capsule(s, [CX + side * 11, 22, -1], [CX + side * 10, 28, -2], 1.2, 0.5, BONE); }
  } else if (kind === "archer") { // a round steel helm with a nasal
    for (const v of shellAround(s, 1, IRON_L, (x, y) => y >= 9 && Math.abs(x + 0.5) <= 8).cells.values()) s.put(...v);
    s.box(-1, 5, 8, 0, 11, 9, IRON);
    for (let y = 16; y <= 18; y++) s.box(-1, y, -2, 0, y, 2, IRON);
  } else { // the shaman: a brown mohawk and feathers
    for (let z = -6; z <= 6; z++) s.box(-1, 15, z, 0, 18 + (z > 0 ? 1 : 0), z, LEA_D);
    capsule(s, [CX + 6, 14, -5], [CX + 9, 22, -7], 0.9, 0.5, FEATH);
  }
  return gpaint(s, 331);
}
function tTorso(kind) {
  const s = new Shape();
  ellipsoid(s, [CX, 6, -0.5], [8, 12, 5], TS);
  ellipsoid(s, [CX, 17, 0], [10, 7.5, 5.5], TS);
  capsule(s, [CX, 21, 0], [CX, 28, 0], 3.4, 3.4, TS);
  if (kind === "warrior") { // a dark leather vest and grey fur pauldrons
    for (const v of shellAround(s, 1, LEA_D, (x, y) => y <= 19 && Math.abs(x) <= 8).cells.values()) s.put(...v);
    for (const side of [-1, 1]) ellipsoid(s, [CX + side * 10, 20, 0], [5.5, 4, 6], FUR);
  } else if (kind === "archer") { // scale mail, shoulders of scales too, a quiver on the back
    for (const v of shellAround(s, 1, LEA, (x, y) => y <= 21).cells.values()) s.put(v[0], v[1], v[2], (v[0] + (v[1] >> 1) * 1) % 2 ? LEA_L : LEA);
    for (const side of [-1, 1]) ellipsoid(s, [CX + side * 10, 19, 0], [5, 3.5, 5.5], LEA_L);
    cylinder(s, [CX + 4, 4, -8], [CX - 4, 22, -8], 2.6, LEA_D);
    for (const x of [-4, -2, 0]) s.box(x, 22, -9, x, 27, -8, RED); // fletchings
  } else { // bare, with a necklace of teeth and a skull
    for (let a = 0; a <= 20; a++) { const t = (a / 20) * Math.PI, x = r(CX + Math.cos(t) * 8), y = r(21 - Math.sin(t) * 7); const z = front(s, x, y); if (z !== null) s.put(x, y, z + 1, a % 3 ? LEA_D : BONE); }
    const z = front(s, 0, 13) ?? 5;
    roundBox(s, [-3, 9, z], [2, 14, z + 2], 1, BONE); s.put(-2, 12, z + 3, EYE).put(1, 12, z + 3, EYE);
    for (let y = 2; y <= 10; y += 4) { const zz = front(s, 5, y); if (zz !== null) s.box(4, y, zz + 1, 6, y, zz + 1, RED); } // war paint
  }
  return gpaint(s, 333);
}
function tHips(kind) {
  const s = new Shape();
  ellipsoid(s, [CX, 3, -0.5], [8.4, 7, 5.6], kind === "archer" ? BLUE : LEA_D);
  carve(s, (c) => roundBox(c, [-20, 8, -12], [20, 16, 12], 0, 0));
  for (let y = 4; y <= 7; y++) band(s, CX, -0.5, 8.7, y, y, LEA);
  s.box(-2, 4, 9, 1, 7, 9, GOLD);
  for (const side of [1, -1]) for (let y = -12; y <= 3; y++) for (let x = -4; x <= 3; x++) { // the cloth hanging front and back
    if (y < -12 + h(x, side, 1, 335) * 4) continue;
    s.put(x, y, side * 7, kind === "shaman" ? RED : LEA_D);
  }
  return gpaint(s, 335);
}
function tArm(seed, kind) {
  const s = new Shape();
  capsule(s, [CX, 0, -0.5], [CX, -20, -0.5], 3, 2.6, TS);
  if (kind === "warrior") band(s, CX, -0.5, 3.4, -19, -14, LEA_D);
  return gpaint(s, seed);
}
function tForearm(seed, kind) {
  const s = new Shape();
  capsule(s, [CX, 0, -0.5], [CX, -18, -0.5], 2.8, 2.4, TS);
  band(s, CX, -0.5, 3.3, -16, -9, kind === "archer" ? LEA_L : kind === "shaman" ? BONE_D : LEA_D, kind === "warrior" ? IRON : null);
  return gpaint(s, seed);
}
function tHand(seed) {
  const s = new Shape();
  roundBox(s, [-3, -8, -2], [2, 0, 3], 1.4, TS);
  return gpaint(s, seed);
}
function tThigh(seed, kind) {
  const s = new Shape();
  capsule(s, [0, -1, 0], [0, -19, 0], 3.8, 3.2, kind === "archer" ? BLUE : kind === "warrior" ? LEA_D : TS);
  return gpaint(s, seed);
}
function tShin(seed, kind) {
  const s = new Shape();
  capsule(s, [0, 0, 0], [0, -22, 0], 3, 2.6, TS);
  if (kind === "warrior") { cylinder(s, [0, -10, 0], [0, -23, 0], 3.6, LEA); band(s, 0, 0, 3.8, -11, -9, BONE_D); }
  else band(s, 0, 0, 3.4, -18, -4, kind === "archer" ? BONE_D : LEA_L); // wraps
  roundBox(s, [-4, -26, -3], [3, -22, 7], 1.4, kind === "warrior" ? LEA_D : TS);
  if (kind !== "warrior") for (const x of [-3, 0, 2]) s.put(x, -26, 8, BONE);
  return gpaint(s, seed);
}
export function trasgoBody(kind) {
  const parts = {};
  parts.hips = { shape: tHips(kind), pivot: [0, 46, 0] };
  parts.torso = { shape: tTorso(kind), pivot: [0, 53, 0], parent: "hips" };
  parts.head = { shape: tHead(kind), pivot: [0, 81, 0], parent: "torso" };
  parts.arm_left = { shape: tArm(341, kind), pivot: [14, 76, 0], parent: "torso" };
  parts.arm_right = { shape: tArm(342, kind), pivot: [-15, 76, 0], parent: "torso" };
  parts.forearm_left = { shape: tForearm(343, kind), pivot: [14, 56, 0], parent: "arm_left" };
  parts.forearm_right = { shape: tForearm(344, kind), pivot: [-15, 56, 0], parent: "arm_right" };
  parts.hand_left = { shape: tHand(345), pivot: [14, 38, 0], parent: "forearm_left" };
  parts.hand_right = { shape: tHand(346), pivot: [-15, 38, 0], parent: "forearm_right" };
  parts.leg_left = { shape: tThigh(347, kind), pivot: [5, 46, 0], parent: "hips" };
  parts.leg_right = { shape: tThigh(348, kind), pivot: [-6, 46, 0], parent: "hips" };
  parts.shin_left = { shape: tShin(349, kind), pivot: [5, 26, 0], parent: "leg_left" };
  parts.shin_right = { shape: tShin(350, kind), pivot: [-6, 26, 0], parent: "leg_right" };
  return { parts, palette: GOBLIN_PALETTE };
}

// --- Ogre -------------------------------------------------------------------------------
function oHead() {
  const s = new Shape();
  roundBox(s, [-9, 0, -8], [8, 17, 8], 4, OS);
  roundBox(s, [-9, -3, -4], [8, 6, 10], 3, OS); // the big jaw
  roundBox(s, [-9, 11, 7], [8, 13, 10], 1, OS_D); // the brow
  for (const side of [-1, 1]) ellipsoid(s, [CX + side * 10, 9, -1], [2, 3, 2], OS); // small ears
  capsule(s, [CX, 12, -1], [CX, 21, -3], 2.2, 0.8, LEA_D); // the topknot
  for (const x0 of [-6, 2]) for (let x = x0; x <= x0 + 3; x++) { const z = front(s, x, 9); if (z !== null) s.put(x, 9, z, GLOW).put(x, 10, z, EYE); }
  for (let x = -6; x <= 5; x++) for (let y = -1; y <= 3; y++) { const z = front(s, x, y); if (z !== null) s.put(x, y, z, (y === 3 || y === -1) && x % 2 === 0 ? TEETH : MOUTH); }
  return gpaint(s, 361);
}
function oTorso() {
  const s = new Shape();
  ellipsoid(s, [CX, 7, 0], [13, 13, 8], OS);
  ellipsoid(s, [CX, 19, 0], [16, 10, 9], OS);
  capsule(s, [CX, 24, 1], [CX, 29, 1], 6, 6, OS);
  strap(s, [-13, 24], [9, 0], 3, LEA); strap(s, [10, 24], [-12, 0], 3, LEA);
  const z = front(s, -1, 13) ?? 9; s.box(-3, 11, z + 1, 2, 15, z + 1, GOLD); // the buckle where they cross
  for (const v of s.cells.values()) if (v[3] === OS && h(v[0] >> 1, v[1] >> 1, v[2] >> 1, 363) < 0.06) v[3] = OS_D; // scars
  return gpaint(s, 363);
}
function oHips() {
  const s = new Shape();
  ellipsoid(s, [CX, 3, 0], [12, 8, 8.4], LEA_D);
  carve(s, (c) => roundBox(c, [-20, 9, -14], [20, 16, 14], 0, 0));
  for (let y = 4; y <= 8; y++) band(s, CX, 0, 12.6, y, y, LEA);
  s.box(-4, 3, 13, 3, 9, 13, GOLD).box(-2, 5, 14, 1, 7, 14, GOLD_D);
  for (const side of [1, -1]) for (let y = -14; y <= 3; y++) for (let x = -7; x <= 6; x++) {
    if (y < -14 + h(x, side, 2, 365) * 4) continue;
    s.put(x, y, side * 9, LEA_D);
  }
  return gpaint(s, 365);
}
function oArm(seed, pauldron) {
  const s = new Shape();
  capsule(s, [CX, 0, 0], [CX, -20, 0], 5.6, 5, OS);
  if (pauldron) { // a stone pauldron with yellow feathers
    ellipsoid(s, [CX + 2, 3, 0], [8, 5, 8], STONE);
    for (let k = 0; k < 4; k++) capsule(s, [CX + 2 + k * 2 - 3, 6, -2], [CX + k * 3 - 4, 14 + k, -4], 1.3, 0.6, FEATH);
  }
  return gpaint(s, seed);
}
function oForearm(seed) {
  const s = new Shape();
  capsule(s, [CX, 0, 0], [CX, -18, 0], 5, 4.6, OS);
  for (let y = -17; y <= -5; y++) band(s, CX, 0, 5.8, y, y, (y === -17 || y === -5) ? STONE_D : STONE); // stone bracer
  return gpaint(s, seed);
}
function oHand(seed) {
  const s = new Shape();
  roundBox(s, [-5, -10, -4], [4, 0, 5], 2.2, OS);
  return gpaint(s, seed);
}
function oThigh(seed) {
  const s = new Shape();
  capsule(s, [0, -1, 0], [0, -19, 0], 6, 5.4, OS);
  return gpaint(s, seed);
}
function oShin(seed) {
  const s = new Shape();
  capsule(s, [0, 0, 0], [0, -20, 0], 5, 4.6, OS);
  ellipsoid(s, [0, -1, 3], [6, 5, 4.5], STONE); // the knee guard
  cylinder(s, [0, -5, 0.5], [0, -20, 0.5], 6, STONE); // the greave
  for (const v of s.cells.values()) if (v[3] === STONE && (v[1] === -6 || v[1] === -14)) v[3] = STONE_D;
  roundBox(s, [-6, -26, -4], [5, -20, 9], 2, OS); // the foot
  for (const x of [-5, -2, 1, 4]) s.box(x, -26, 10, x, -25, 11, BONE); // claws
  return gpaint(s, seed);
}
export function ogreBody() {
  const parts = {};
  parts.hips = { shape: oHips(), pivot: [0, 46, 0] };
  parts.torso = { shape: oTorso(), pivot: [0, 53, 0], parent: "hips" };
  parts.head = { shape: oHead(), pivot: [0, 82, 2], parent: "torso" };
  parts.arm_left = { shape: oArm(371, true), pivot: [21, 76, 0], parent: "torso" };
  parts.arm_right = { shape: oArm(372, false), pivot: [-22, 76, 0], parent: "torso" };
  parts.forearm_left = { shape: oForearm(373), pivot: [21, 55, 0], parent: "arm_left" };
  parts.forearm_right = { shape: oForearm(374), pivot: [-22, 55, 0], parent: "arm_right" };
  parts.hand_left = { shape: oHand(375), pivot: [21, 36, 0], parent: "forearm_left" };
  parts.hand_right = { shape: oHand(376), pivot: [-22, 36, 0], parent: "forearm_right" };
  parts.leg_left = { shape: oThigh(377), pivot: [8, 46, 0], parent: "hips" };
  parts.leg_right = { shape: oThigh(378), pivot: [-9, 46, 0], parent: "hips" };
  parts.shin_left = { shape: oShin(379), pivot: [8, 26, 0], parent: "leg_left" };
  parts.shin_right = { shape: oShin(380), pivot: [-9, 26, 0], parent: "leg_right" };
  return { parts, palette: GOBLIN_PALETTE };
}

// --- Goblin King ------------------------------------------------------------------------
// The goblin's head with a double chin and a scrap crown; a huge round belly and fat chest,
// gold chains with stolen spoons and forks, a bear-fur cape to the ground; short thick legs.
function kHead() {
  const s = goblinHead(KS, KS_D);
  ellipsoid(s, [CX, -1, 5], [11, 4, 7], KS); // the double chin
  for (let a = 0; a < 64; a++) { // the crown: a band of scrap, with spikes of iron and gold
    const t = (a / 64) * Math.PI * 2, x = r(CX + Math.cos(t) * 11), z = r(Math.sin(t) * 10);
    for (let y = 19; y <= 23; y++) s.put(x, y, z, a % 16 < 8 ? GOLD : IRON);
    if (a % 8 === 0) capsule(s, [x, 23, z], [x * 1.05, 29 + (a % 16 === 0 ? 3 : 0), z * 1.05], 1.4, 0.4, a % 16 === 0 ? GOLD : IRON_L);
  }
  ellipsoid(s, [CX, 24, 10], [2, 2, 1], RED); // a stolen ruby
  return gpaint(s, 391);
}
function kTorso() {
  const s = new Shape();
  ellipsoid(s, [CX, 20, 0], [17, 12, 11], KS); // the fat chest and shoulders
  ellipsoid(s, [CX, 6, 4], [19, 14, 13], KS); // the belly, heavy and wide
  ellipsoid(s, [CX, -1, 6], [18, 8, 12], KS); // sagging low over the belt
  ellipsoid(s, [CX, 3, 17], [2.5, 2.5, 2], KS_D); // the navel
  ellipsoid(s, [CX, 3, 18], [1.4, 1.4, 1.4], 0); for (const v of [...s.cells.values()]) if (v[3] === 0) s.cells.delete(v[0] + "," + v[1] + "," + v[2]);
  capsule(s, [CX, 28, 3], [CX, 33, 4], 9, 9, KS);
  for (const v of s.cells.values()) if (v[3] === KS && v[1] === -6 && v[2] > 8) v[3] = KS_D; // the fold under the belly
  // Gold chains with stolen spoons, forks and coins.
  for (const [rad, drop, k] of [[13, 12, 0], [16, 18, 1]]) for (let a = 0; a <= 40; a++) {
    const t = (a / 40) * Math.PI, x = r(CX + Math.cos(t) * rad), y = r(32 - Math.sin(t) * drop);
    const z = front(s, x, y); if (z === null) continue;
    s.put(x, y, z + 1, GOLD);
    if (a % 8 === 4) { if (k) s.box(x, y - 4, z + 1, x, y - 1, z + 1, IRON_L).box(x - 1, y - 6, z + 1, x + 1, y - 5, z + 1, IRON_L); else s.box(x - 1, y - 2, z + 1, x + 1, y, z + 2, GOLD_D); }
  }
  // The bear-fur cape down the back to the ground, the bear's head on the left shoulder.
  // A solid slab behind the back (no gaps where it would follow the body), flaring a little
  // towards the hem, fur in vertical streaks, the hem ragged.
  for (let y = -40; y <= 30; y++) {
    const half = 18 + Math.floor((30 - y) * 0.06), z = -13 - Math.floor((30 - y) * 0.04);
    for (let x = -half; x <= half - 1; x++) {
      if (y < -40 + h(x, 0, 0, 393) * 4) continue;
      const c = (x + 64) % 5 === 0 ? BEAR_D : BEAR;
      s.put(x, y, z, c).put(x, y, z - 1, BEAR_D);
    }
  }
  for (let x = -18; x <= 17; x++) for (let z = -14; z <= -6; z++) s.put(x, 30, z, BEAR); // over the shoulders
  ellipsoid(s, [CX + 15, 33, -6], [6, 5, 6], BEAR); s.put(13, 34, 0, EYE).put(17, 34, 0, EYE);
  return gpaint(s, 395);
}
function kHips() {
  const s = new Shape();
  ellipsoid(s, [CX, 3, 2], [17, 9, 14], KS);
  carve(s, (c) => roundBox(c, [-30, 9, -20], [30, 16, 22], 0, 0));
  for (let y = 4; y <= 8; y++) for (let a = 0; a < 90; a++) { const t = (a / 90) * Math.PI * 2; s.put(r(CX + Math.cos(t) * 17.4), y, r(2 + Math.sin(t) * 14.4), LEA); }
  s.box(-4, 3, 17, 3, 9, 17, GOLD);
  for (let y = -12; y <= 3; y++) for (let x = -8; x <= 7; x++) if (y > -12 + h(x, 3, 3, 397) * 4) s.put(x, y, 15, BEAR);
  return gpaint(s, 397);
}
function kArm(seed) {
  const s = new Shape();
  capsule(s, [CX, 0, 0], [CX, -18, 0], 7.4, 6.4, KS);
  return gpaint(s, seed);
}
function kForearm(seed) {
  const s = new Shape();
  capsule(s, [CX, 0, 0], [CX, -16, 0], 6.4, 6, KS);
  for (let y = -15; y <= -11; y++) band(s, CX, 0, 6.8, y, y, GOLD); // a gold bracelet
  return gpaint(s, seed);
}
function kHand(seed) {
  const s = new Shape();
  roundBox(s, [-6, -10, -5], [5, 0, 6], 2.8, KS);
  s.box(-6, -4, 2, -6, -2, 3, GOLD); // a ring
  return gpaint(s, seed);
}
function kThigh(seed) {
  const s = new Shape();
  capsule(s, [0, -1, 0], [0, -13, 1], 8, 7, KS);
  return gpaint(s, seed);
}
function kShin(seed) {
  const s = new Shape();
  capsule(s, [0, 0, 1], [0, -14, 0], 6.6, 6, KS);
  roundBox(s, [-7, -19, -5], [6, -14, 10], 2.2, KS);
  for (const x of [-6, -2, 2, 5]) s.box(x, -19, 11, x, -18, 12, BONE);
  return gpaint(s, seed);
}
export function kingBody() {
  const parts = {};
  parts.hips = { shape: kHips(), pivot: [0, 34, 0] };
  parts.torso = { shape: kTorso(), pivot: [0, 42, 0], parent: "hips" };
  parts.head = { shape: kHead(), pivot: [0, 76, 6], parent: "torso" };
  parts.arm_left = { shape: kArm(381), pivot: [24, 68, 2], parent: "torso" };
  parts.arm_right = { shape: kArm(382), pivot: [-25, 68, 2], parent: "torso" };
  parts.forearm_left = { shape: kForearm(383), pivot: [26, 51, 4], parent: "arm_left" };
  parts.forearm_right = { shape: kForearm(384), pivot: [-27, 51, 4], parent: "arm_right" };
  parts.hand_left = { shape: kHand(385), pivot: [26, 35, 4], parent: "forearm_left" };
  parts.hand_right = { shape: kHand(386), pivot: [-27, 35, 4], parent: "forearm_right" };
  parts.leg_left = { shape: kThigh(387), pivot: [10, 34, 0], parent: "hips" };
  parts.leg_right = { shape: kThigh(388), pivot: [-11, 34, 0], parent: "hips" };
  parts.shin_left = { shape: kShin(389), pivot: [10, 19, 0], parent: "leg_left" };
  parts.shin_right = { shape: kShin(390), pivot: [-11, 19, 0], parent: "leg_right" };
  return { parts, palette: GOBLIN_PALETTE };
}

function writeRig(name, build, outDir, resDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const { parts, palette } = build();
  const rig = { parts: {} };
  for (const [part, { shape, pivot, parent }] of Object.entries(parts)) {
    const file = `${name}_${part}.vox`;
    write(`${outDir}/${file}`, shape.size(), shape.voxels(), palette);
    rig.parts[part] = { file: `${resDir}/${file}`, pivot, offset: shape.min(), ...(parent ? { parent } : {}) };
  }
  fs.writeFileSync(`${outDir}/${name}.json`, JSON.stringify(rig, null, "\t") + "\n");
  console.log(`wrote ${name}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const outDir = process.argv[2] ?? "assets/characters/vox_goblin", res = "res://assets/characters/vox_goblin";
  writeRig("goblin", goblinBody, outDir, res);
  writeRig("trasgo_warrior", () => trasgoBody("warrior"), outDir, res);
  writeRig("trasgo_archer", () => trasgoBody("archer"), outDir, res);
  writeRig("trasgo_shaman", () => trasgoBody("shaman"), outDir, res);
  writeRig("ogre", ogreBody, outDir, res);
  writeRig("goblin_king", kingBody, outDir, res);
}
