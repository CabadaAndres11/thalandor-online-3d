// Bodies of their own for the zombie and the undead herald (Plan 9), sculpted from the user's
// reference sheets (docs/Referencias/no_muertos) instead of dressing the human body: the
// zombie is gaunt with a big blocky head, long thin limbs, a ragged vest, ragged shorts and
// bare feet; the herald is a tall skeletal knight with a skull, a bare ribcage round a green
// core, a huge round pauldron, bracers, a long torn loincloth and heavy boots.
// Same parts, pivots and parents as the v2 human (human_v2.mjs), so every animation works.
//   node tools/art/undead_bodies.mjs assets/characters/vox_undead
// Frames (voxels from each part's pivot): head y 0..~19 (face +z); torso y -8..29; upper arm
// y -21..3; forearm y -19..2; hand y -8..0; thigh y -1..-19; shin y 0..-26 (ground).
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { Shape, GLOW, HIDDEN, write } from "./vox.mjs";
import { ellipsoid, capsule, cylinder, roundBox, carve, tone, shadeByFacing, shellAround } from "./sculpt.mjs";
import { U, UNDEAD_PALETTE } from "./undead_v2.mjs";

const { RAG, RAG_D, RAG_L, BONE, BONE_D, BONE_L, IRON, IRON_D, PLATE, PLATE_D, PLATE_L, GOLD, GOLD_D, GOLD_L,
  CLOTH, CLOTH_D, VOID, FLESH, FLESH_D, FLESH_L } = U;
// Their skins: the zombie's grey-green and the herald's dead grey, each with a rot tone.
const ZSK = 150, ZSK_D = 151, ZSK_L = 152, ZROT = 153, HSK = 154, HSK_D = 155, HSK_L = 156, NAIL = 157;
export const BODY_PALETTE = {
  ...UNDEAD_PALETTE,
  [ZSK]: "#66775a", [ZSK_D]: "#4b5a41", [ZSK_L]: "#7d8f6e", [ZROT]: "#6b4f38",
  [HSK]: "#6a7368", [HSK_D]: "#4c544b", [HSK_L]: "#858e82", [NAIL]: "#2e2a24",
};
const MATS = {
  [ZSK]: { tones: [ZSK, ZSK_D, ZSK], light: ZSK_L, shade: ZSK_D },
  [HSK]: { tones: [HSK, HSK_D, HSK], light: HSK_L, shade: HSK_D },
  [RAG]: { tones: [RAG, RAG_D, RAG], light: RAG_L, shade: RAG_D },
  [BONE]: { tones: [BONE, BONE_D, BONE], light: BONE_L, shade: BONE_D },
  [PLATE]: { tones: [PLATE, PLATE_D, PLATE], light: PLATE_L, shade: PLATE_D },
  [GOLD]: { tones: [GOLD, GOLD_D, GOLD_L], light: GOLD_L, shade: GOLD_D },
  [CLOTH]: { tones: [CLOTH, CLOTH_D, CLOTH], light: CLOTH, shade: CLOTH_D },
  [FLESH]: { tones: [FLESH, FLESH_D, FLESH_L], light: FLESH_L, shade: FLESH_D },
};
function paint(s, seed) {
  const idxs = [], map = {};
  for (const [m, d] of Object.entries(MATS).map(([k, v]) => [Number(k), v])) {
    tone(s, m, d.tones, seed + m, [0.65, 0.22, 0.13]);
    for (const i of d.tones) { idxs.push(i); map[i] = { light: d.light, shade: d.shade }; }
  }
  return shadeByFacing(s, idxs, map);
}
const r = Math.round, CX = -0.5;
const h = (x, y, z, s = 0) => ((((x * 73856093) ^ (y * 19349663) ^ (z * 83492791) ^ (s * 2654435)) >>> 0) % 1000) / 1000;
// Blobs of a colour on a shape's surface (rot patches, stains): cells near `n` random centres.
function patches(s, from, to, n, rad, seed, pick = () => to) {
  const cells = [...s.cells.values()].filter((v) => v[3] === from);
  if (!cells.length) return s;
  const centres = [];
  for (let k = 0; k < n; k++) centres.push(cells[Math.floor(h(k, 1, 2, seed) * cells.length)]);
  for (const v of cells) for (const c of centres) if (Math.hypot(v[0] - c[0], v[1] - c[1], v[2] - c[2]) <= rad * (0.6 + h(v[0], v[1], v[2], seed) * 0.6)) { v[3] = pick(v); break; }
  return s;
}
const del = (s, v) => s.cells.delete(`${v[0]},${v[1]},${v[2]}`);
const front = (s, x, y) => { let b = null; for (const [cx, cy, cz] of s.cells.values()) if (cx === x && cy === y && (b === null || cz > b)) b = cz; return b; };
const rotPick = (v) => (h(v[0], v[1], v[2], 9) < 0.3 ? FLESH_D : h(v[0], v[1], v[2], 8) < 0.2 ? BONE : FLESH);

// --- Zombie ---------------------------------------------------------------------------------
function zHead() {
  const s = new Shape();
  roundBox(s, [-10, 0, -9], [9, 20, 10], 4.5, ZSK); // a big blocky head
  roundBox(s, [-9, -2, -6], [8, 4, 9], 2, ZSK); // the heavy jaw
  roundBox(s, [-9, 12, 8], [8, 13, 11], 1, ZSK_D); // the brow ridge
  for (const x of [-12, 11]) ellipsoid(s, [x, 10, -1], [1.5, 3, 2], ZSK); // ears
  carve(s, (c) => { for (const x of [-7, 2]) roundBox(c, [x, 8, 8], [x + 4, 12, 12], 0, 0); }); // sunken sockets
  for (const [x0, slant] of [[-7, 1], [2, -1]]) for (let k = 0; k < 4; k++) { // slanted glowing eyes
    const y = 10 + (slant > 0 ? (k >> 1) : 1 - (k >> 1));
    s.put(x0 + k, y, 8, GLOW).put(x0 + k, y - 1, 8, k === 0 || k === 3 ? VOID : GLOW);
  }
  for (let x = -7; x <= 6; x++) for (let y = 0; y <= 3; y++) { // the gaping mouth with a few teeth
    const z = front(s, x, y);
    if (z !== null) s.put(x, y, z, y === 3 && x % 3 === 0 ? BONE_L : VOID);
  }
  patches(s, ZSK, ZROT, 6, 2.5, 11);
  return paint(s, 201);
}
function zTorso() {
  const s = new Shape();
  ellipsoid(s, [CX, 6, -1], [9.5, 13, 6], ZSK); // the belly
  ellipsoid(s, [CX, 17, 0], [11.5, 9, 7], ZSK); // the chest
  cylinder(s, [CX, 23, -1], [CX, 30, -1], 4.2, ZSK); // the neck
  carve(s, (c) => roundBox(c, [-20, 26, -12], [20, 34, 12], 0, 0).put(0, 0, 0, 0));
  cylinder(s, [CX, 24, -1], [CX, 30, -1], 4.2, ZSK);
  // The vest: dark brown rags over chest and belly down to a long jagged hem.
  const vest = shellAround(s, 1, RAG, (x, y) => y >= -10 && y <= 24);
  for (let y = -14; y <= -2; y++) for (let x = -9; x <= 8; x++) for (const z of [-7, 7]) if (y > -14 + h(x, 0, z, 3) * 10) vest.put(x, y, z, RAG);
  for (const v of [...vest.cells.values()]) {
    if (h(v[0] >> 1, v[1] >> 1, v[2] >> 1, 4) < 0.16) { // rips: rot and ribs underneath
      const ribs = v[2] > 2 && v[1] >= 8 && v[1] <= 18 && v[1] % 3 === 0;
      v[3] = ribs ? BONE : rotPick(v);
    } else if (h(v[0], v[1], v[2], 5) < 0.12) v[3] = RAG_D;
  }
  for (const v of vest.cells.values()) s.put(...v);
  for (let x = -3; x <= 2; x++) for (let y = 13; y <= 20; y++) { // the glowing cross
    const arm = (Math.abs(x + 0.5) <= 0.5) || (y >= 16 && y <= 17);
    if (arm) { const z = front(s, x, y); if (z !== null) s.put(x, y, z + 1, GLOW); }
  }
  return paint(s, 203);
}
function zHips() {
  const s = new Shape();
  ellipsoid(s, [CX, 3, -0.5], [10.4, 8, 7.2], RAG_D); // ragged shorts
  carve(s, (c) => roundBox(c, [-20, 8, -12], [20, 16, 12], 0, 0));
  for (const v of [...s.cells.values()]) if (v[1] < -2 + h(v[0], 0, v[2], 6) * 4) del(s, v);
  return paint(s, 205);
}
function zArm(seed) {
  const s = new Shape();
  capsule(s, [CX, 0, -0.5], [CX, -20, -0.5], 3.4, 3, ZSK); // the upper arm
  for (let y = -6; y <= 3; y++) { const rr = 4.3; for (let a = 0; a < 24; a++) { const t = a / 24 * Math.PI * 2; if (y > -6 + h(a, y, 0, seed) * 6) s.put(r(CX + Math.cos(t) * rr), y, r(-0.5 + Math.sin(t) * rr), RAG); } } // a torn sleeve stub
  patches(s, ZSK, ZROT, 3, 2, seed);
  return paint(s, seed);
}
function zForearm(seed, shackle) {
  const s = new Shape();
  capsule(s, [CX, 0, -0.5], [CX, -18, -0.5], 3.1, 2.6, ZSK);
  patches(s, ZSK, FLESH, 2, 2.2, seed, rotPick);
  if (shackle) {
    for (let y = -17; y <= -12; y++) for (let a = 0; a < 28; a++) { const t = a / 28 * Math.PI * 2; s.put(r(CX + Math.cos(t) * 4.1), y, r(-0.5 + Math.sin(t) * 4.1), y === -17 || y === -12 ? IRON_D : IRON); }
    for (let k = 0; k < 5; k++) for (let a = 0; a < 16; a++) { // the chain
      const t = a / 16 * Math.PI * 2, y = -20 - k * 4;
      if (k % 2 === 0) s.put(r(CX + Math.cos(t) * 1.5), r(y + Math.sin(t) * 2.2), -4, IRON); else s.put(r(CX), r(y + Math.sin(t) * 2.2), r(-4 + Math.cos(t) * 1.5), IRON_D);
    }
  }
  return paint(s, seed);
}
function zHand(seed) {
  const s = new Shape();
  roundBox(s, [-3, -5, -2], [2, 0, 3], 1.2, ZSK); // the palm
  for (const [i, x] of [-2.5, -0.8, 0.8, 2.3].entries()) { // long fingers curling like claws
    for (let t = 0; t <= 7; t += 0.5) for (const dx of [0, 1]) s.put(r(x - 0.5) + dx * 0, r(-5 - t), r(1 + (t * t) / 14) + dx, t > 6 ? NAIL : ZSK);
    void i;
  }
  for (let t = 0; t <= 4; t += 0.5) s.put(r(CX + 3.5 + t * 0.2), r(-2 - t * 0.6), r(2 + t * 0.4), ZSK); // the thumb
  return paint(s, seed);
}
function zThigh(seed) {
  const s = new Shape();
  capsule(s, [0, -1, 0], [0, -19, 0], 4, 3.4, ZSK);
  for (let y = -6; y <= 0; y++) for (let a = 0; a < 26; a++) { const t = a / 26 * Math.PI * 2; if (y > -6 + h(a, y, 1, seed) * 5) s.put(r(Math.cos(t) * 4.9), y, r(Math.sin(t) * 4.9), RAG_D); } // the shorts' leg
  patches(s, ZSK, ZROT, 2, 2, seed);
  return paint(s, seed);
}
function zShin(seed) {
  const s = new Shape();
  capsule(s, [0, 0, 0], [0, -22, 0], 3.4, 2.9, ZSK);
  roundBox(s, [-4, -26, -3], [3, -22, 7], 1.4, ZSK); // a bare foot
  for (const x of [-4, -2, 0, 2]) s.put(x, -26, 8, ZSK).put(x, -25, 8, NAIL); // toes
  patches(s, ZSK, FLESH, 2, 1.8, seed, rotPick);
  return paint(s, seed);
}
export function zombieBody() {
  const parts = {};
  parts.hips = { shape: zHips(), pivot: [0, 46, 0] };
  parts.torso = { shape: zTorso(), pivot: [0, 53, 0], parent: "hips" };
  parts.head = { shape: zHead(), pivot: [0, 81, 0], parent: "torso" };
  parts.arm_left = { shape: zArm(211), pivot: [15, 76, 0], parent: "torso" };
  parts.arm_right = { shape: zArm(212), pivot: [-16, 76, 0], parent: "torso" };
  parts.forearm_left = { shape: zForearm(213, false), pivot: [15, 55, 0], parent: "arm_left" };
  parts.forearm_right = { shape: zForearm(214, true), pivot: [-16, 55, 0], parent: "arm_right" };
  parts.hand_left = { shape: zHand(215), pivot: [15, 36, 0], parent: "forearm_left" };
  parts.hand_right = { shape: zHand(216), pivot: [-16, 36, 0], parent: "forearm_right" };
  parts.leg_left = { shape: zThigh(217), pivot: [4, 46, 0], parent: "hips" };
  parts.leg_right = { shape: zThigh(218), pivot: [-5, 46, 0], parent: "hips" };
  parts.shin_left = { shape: zShin(219), pivot: [4, 26, 0], parent: "leg_left" };
  parts.shin_right = { shape: zShin(220), pivot: [-5, 26, 0], parent: "leg_right" };
  return { parts, palette: BODY_PALETTE };
}

// --- Undead herald ------------------------------------------------------------------------
function hHead() {
  const s = new Shape();
  ellipsoid(s, [CX, 11, 0], [8, 9, 8.5], BONE); // the skull
  roundBox(s, [-6, 0, -2], [5, 6, 8], 2, BONE); // the jaw
  carve(s, (c) => { for (const x of [-6, 1]) roundBox(c, [x, 7, 4], [x + 4, 12, 10], 1, 0); }); // deep sockets
  for (const x of [-5, -4, 2, 3]) for (const y of [9, 10]) s.put(x, y, 5, GLOW);
  for (const x of [-6, 1]) for (let y = 7; y <= 12; y++) for (let k = 0; k <= 4; k++) if (!s.cells.has(`${x + k},${y},5`)) s.put(x + k, y, 4, VOID);
  carve(s, (c) => roundBox(c, [-1, 5, 6], [0, 7, 10], 0, 0)); // the nose hole
  s.put(-1, 5, 6, VOID).put(0, 5, 6, VOID);
  for (let x = -5; x <= 4; x++) { s.put(x, 4, 8, VOID); s.put(x, 3, 8, x & 1 ? BONE_L : BONE_D); s.put(x, 5, 8, x & 1 ? BONE_D : BONE_L); } // teeth
  for (const v of s.cells.values()) if (v[3] === BONE && h(v[0] >> 1, v[1] >> 1, v[2] >> 1, 31) < 0.06) v[3] = FLESH_D; // scraps
  for (let y = 12; y <= 18; y++) s.put(r(-2 + (y - 12) * 0.5), y, 7 - (y > 16 ? 1 : 0), BONE_D); // a crack
  return paint(s, 231);
}
function hTorso() {
  const s = new Shape();
  ellipsoid(s, [CX, 5, -1], [7, 12, 4.5], FLESH_D); // what is left of the belly, dark
  cylinder(s, [CX, -6, -2], [CX, 24, -2], 1.8, BONE); // the spine inside
  for (let y = 8; y <= 23; y += 3) { // the ribcage: bone bars round the chest, gaps between
    const rx = 10.5 - Math.abs(y - 16) * 0.25, rz = 7 - Math.abs(y - 16) * 0.15;
    for (let a = 0; a < 64; a++) { const t = a / 64 * Math.PI * 2; if (Math.abs(Math.cos(t)) < 0.15 && Math.sin(t) > 0) continue; s.put(r(CX + Math.cos(t) * rx), y, r(-0.5 + Math.sin(t) * rz), BONE); }
  }
  for (let y = 7; y <= 24; y++) s.put(-1, y, 7, BONE_D).put(0, y, 7, BONE_D); // the sternum
  ellipsoid(s, [CX, 15, 1], [7, 7, 4.5], FLESH_D); // rot inside the ribs
  ellipsoid(s, [CX, 16, 3], [2.5, 2.5, 2.5], GLOW); // the green core
  for (let y = -6; y <= 24; y += 2) for (const x of [-2, -1, 0, 1]) s.put(x, y, -6, (y & 2) ? BONE : BONE_L); // the spine at the back
  ellipsoid(s, [CX, 26, -0.5], [11, 3.5, 7], PLATE); // a silver gorget over the shoulders
  for (const v of [...s.cells.values()]) if (v[3] === PLATE && h(v[0] >> 1, v[1] >> 1, v[2] >> 1, 33) < 0.2) del(s, v);
  for (let x = -11; x <= 10; x++) s.put(x, 23, 7, GOLD_D);
  cylinder(s, [CX, 27, -1], [CX, 31, -1], 2.6, BONE); // the neck bones
  carve(s, (c) => roundBox(c, [-20, 32, -12], [20, 40, 12], 0, 0));
  patches(s, FLESH_D, FLESH, 6, 2.5, 35);
  return paint(s, 233);
}
function hHips() {
  const s = new Shape();
  ellipsoid(s, [CX, 3, -0.5], [9, 6, 6], FLESH_D);
  for (let y = 3; y <= 7; y++) for (let a = 0; a < 70; a++) { const t = a / 70 * Math.PI * 2; s.put(r(CX + Math.cos(t) * 10.5), y, r(-0.5 + Math.sin(t) * 7.2), y === 3 || y === 7 ? GOLD_D : CLOTH); } // the belt
  roundBox(s, [-3, 2, 7], [2, 8, 8], 0, GOLD); s.put(-1, 5, 9, PLATE_L).put(0, 5, 9, PLATE_L); // the buckle
  for (const side of [1, -1]) for (let y = -34; y <= 3; y++) { // the long torn loincloth, front and back
    const w = 6 - Math.max(0, (-y - 20) * 0.15);
    for (let x = r(CX - w); x <= r(CX + w); x++) {
      if (y < -34 + h(x, side, 0, 37) * 14) continue;
      if (h(x >> 1, y >> 1, side, 38) < 0.1) continue; // holes
      s.put(x, y, side * (8 + Math.floor((3 - y) / 12)), CLOTH);
    }
  }
  return paint(s, 235);
}
function hArm(seed, big, outer) {
  const s = new Shape();
  capsule(s, [CX, 0, -0.5], [CX, -20, -0.5], 2.6, 2.2, HSK); // thin dead arm
  patches(s, HSK, FLESH, 2, 2, seed, rotPick);
  const R = big ? 10 : 6.5; // the round pauldron
  for (let x = -14; x <= 14; x++) for (let y = -12; y <= 10; y++) for (let z = -14; z <= 14; z++) {
    const d = Math.hypot(x + 0.5 - outer * (big ? 2 : 1), (y - (big ? 1 : 0)) * 1.15, z + 0.5);
    if (d > R || d < R - 2 || y < (big ? -10 : -6) || outer * (x + 0.5) < -4) continue;
    if (h(x >> 1, y >> 1, z >> 1, seed) < 0.1) continue; // dents and holes
    s.put(x, y, z, d > R - 0.8 && y < (big ? -8 : -4) ? GOLD : PLATE);
  }
  if (big) for (let y = -9; y <= 9; y++) s.put(r(CX + outer * 9.5), y, r(Math.sin(y * 0.4) * 2), GOLD_D); // a gold seam
  return paint(s, seed);
}
function hForearm(seed) {
  const s = new Shape();
  capsule(s, [CX, 0, -0.5], [CX, -18, -0.5], 2.3, 2, HSK);
  for (let y = -17; y <= -6; y++) for (let a = 0; a < 30; a++) { // the bracer, silver with gold rims
    const t = a / 30 * Math.PI * 2;
    if (h(a >> 1, y >> 1, 0, seed) < 0.12) continue;
    s.put(r(CX + Math.cos(t) * 3.6), y, r(-0.5 + Math.sin(t) * 3.6), y === -17 || y === -6 ? GOLD : PLATE);
  }
  return paint(s, seed);
}
function hHand(seed) {
  const s = new Shape();
  roundBox(s, [-3, -8, -2], [2, 0, 3], 1.4, HSK); // a fist (holds the sword)
  for (let x = -3; x <= 2; x++) s.put(x, -6, 4, BONE_D).put(x, -3, 4, BONE); // knuckle bones
  return paint(s, seed);
}
function hThigh(seed) {
  const s = new Shape();
  capsule(s, [0, -1, 0], [0, -19, 0], 3.2, 2.7, HSK);
  patches(s, HSK, FLESH, 3, 2.2, seed, rotPick);
  return paint(s, seed);
}
function hShin(seed) {
  const s = new Shape();
  capsule(s, [0, 0, 0], [0, -8, 0], 2.6, 2.6, HSK);
  cylinder(s, [0, -2, 0.5], [0, -21, 0.5], 4.4, PLATE); // the heavy boot
  roundBox(s, [-5, -26, -4], [4, -20, 9], 1.6, PLATE);
  for (const v of s.cells.values()) {
    if (v[3] !== PLATE) continue;
    if (v[1] === -2 || v[1] === -3 || v[1] === -20) v[3] = GOLD;
    else if (v[1] === -26) v[3] = PLATE_D;
    else if (h(v[0] >> 1, v[1] >> 1, v[2] >> 1, seed) < 0.1) v[3] = FLESH_D; // broken through
  }
  return paint(s, seed);
}
export function heraldBody() {
  const parts = {};
  parts.hips = { shape: hHips(), pivot: [0, 46, 0] };
  parts.torso = { shape: hTorso(), pivot: [0, 53, 0], parent: "hips" };
  parts.head = { shape: hHead(), pivot: [0, 84, 0], parent: "torso" };
  parts.arm_left = { shape: hArm(241, false, 1), pivot: [14, 76, 0], parent: "torso" };
  parts.arm_right = { shape: hArm(242, true, -1), pivot: [-15, 76, 0], parent: "torso" };
  parts.forearm_left = { shape: hForearm(243), pivot: [14, 56, 0], parent: "arm_left" };
  parts.forearm_right = { shape: hForearm(244), pivot: [-15, 56, 0], parent: "arm_right" };
  parts.hand_left = { shape: hHand(245), pivot: [14, 38, 0], parent: "forearm_left" };
  parts.hand_right = { shape: hHand(246), pivot: [-15, 38, 0], parent: "forearm_right" };
  parts.leg_left = { shape: hThigh(247), pivot: [4, 46, 0], parent: "hips" };
  parts.leg_right = { shape: hThigh(248), pivot: [-5, 46, 0], parent: "hips" };
  parts.shin_left = { shape: hShin(249), pivot: [4, 26, 0], parent: "leg_left" };
  parts.shin_right = { shape: hShin(250), pivot: [-5, 26, 0], parent: "leg_right" };
  return { parts, palette: BODY_PALETTE };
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
  const outDir = process.argv[2] ?? "assets/characters/vox_undead";
  writeRig("zombie", zombieBody, outDir, "res://assets/characters/vox_undead");
  writeRig("herald", heraldBody, outDir, "res://assets/characters/vox_undead");
}
void HIDDEN; void carve;
