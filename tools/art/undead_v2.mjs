// The undead of the zombie mansion (Plan 9), sculpted over the v2 body parts in their pivot
// frames from the user's reference sheets (docs/Referencias/no_muertos): the zombie (hunched,
// rags, a shackle and chain), the undead herald (dark plate with gold edges, ribs and spine
// bare, a greatsword) and the Queen of the Undead (a floating wraith, long wild hair, a torn
// gown, a spell book). All share the green glow (eyes, chest marks, pages).
//
// v2 frames (voxels from each part's pivot): head x -8..7, y 0..16, z -7..8 (face +z);
// torso x -12..11, y -8..29; upper arm y -21..3; forearm y -19..2; hand y -8..0;
// thigh y -1..-19; shin y 0..-26 (ground), centred on x 0, z 0.
import { Shape, GLOW, HIDDEN } from "./vox.mjs";
import { ellipsoid, capsule, cylinder, roundBox, carve, tone, shadeByFacing, shellAround } from "./sculpt.mjs";
import { headV2, torsoV2, hipsV2, upperArmV2, forearmV2, handV2, thighV2, shinV2 } from "./human_v2.mjs";

// --- Palette ------------------------------------------------------------------------------
export const U = {
  RAG: 110, RAG_D: 111, RAG_L: 112, ROT: 113, ROT_D: 114, BONE: 115, BONE_D: 116, BONE_L: 117,
  IRON: 118, IRON_D: 119, IRON_L: 120, PLATE: 121, PLATE_D: 122, PLATE_L: 123, GOLD: 124, GOLD_D: 125, GOLD_L: 126,
  CLOTH: 127, CLOTH_D: 128, GHOST: 129, GHOST_D: 130, GHOST_L: 131, MANE: 132, MANE_D: 133, MANE_L: 134,
  VOID: 135, PAGE: 136, COVER: 137, COVER_D: 138, FLESH: 139, FLESH_D: 140, FLESH_L: 141, QSKIN: 142, QSKIN_D: 143, QSKIN_L: 144,
};
const { RAG, RAG_D, RAG_L, ROT, ROT_D, BONE, BONE_D, BONE_L, IRON, IRON_D, IRON_L, PLATE, PLATE_D, PLATE_L, GOLD, GOLD_D, GOLD_L,
  CLOTH, CLOTH_D, GHOST, GHOST_D, GHOST_L, MANE, MANE_D, MANE_L, VOID, PAGE, COVER, COVER_D, FLESH, FLESH_D, FLESH_L, QSKIN, QSKIN_D, QSKIN_L } = U;
export const UNDEAD_GREEN = "#4dff5a";
export const UNDEAD_PALETTE = {
  [RAG]: "#4a3626", [RAG_D]: "#30231a", [RAG_L]: "#614832", [ROT]: "#5a6a52", [ROT_D]: "#6b4f38",
  [BONE]: "#d8cba8", [BONE_D]: "#a99c7c", [BONE_L]: "#ece2c6",
  [IRON]: "#4a4c52", [IRON_D]: "#2c2d31", [IRON_L]: "#6c6f76",
  [PLATE]: "#a8adb5", [PLATE_D]: "#6f747d", [PLATE_L]: "#d6dae0",
  [GOLD]: "#b8995a", [GOLD_D]: "#7d6634", [GOLD_L]: "#e2c47e",
  [CLOTH]: "#1c1c1f", [CLOTH_D]: "#0f0f11",
  [GHOST]: "#a9d6be", [GHOST_D]: "#7fae98", [GHOST_L]: "#cdeedd",
  [MANE]: "#9aa8a0", [MANE_D]: "#6f7c75", [MANE_L]: "#c3cec7",
  [VOID]: "#0a0c0a", [PAGE]: "#d9e6c4", [COVER]: "#1e1f1c", [COVER_D]: "#121310",
  [FLESH]: "#7a2e2a", [FLESH_D]: "#4f1a1a", [FLESH_L]: "#9a4a3e", [QSKIN]: "#4d6458", [QSKIN_D]: "#33463d", [QSKIN_L]: "#64806f",
  [GLOW]: UNDEAD_GREEN, [HIDDEN]: "#000000",
};
const MATS = {
  [RAG]: { tones: [RAG, RAG_D, RAG], light: RAG_L, shade: RAG_D },
  [BONE]: { tones: [BONE, BONE_D, BONE], light: BONE_L, shade: BONE_D },
  [IRON]: { tones: [IRON, IRON_D, IRON], light: IRON_L, shade: IRON_D },
  [PLATE]: { tones: [PLATE, PLATE_D, PLATE], light: PLATE_L, shade: PLATE_D },
  [GOLD]: { tones: [GOLD, GOLD_D, GOLD_L], light: GOLD_L, shade: GOLD_D },
  [CLOTH]: { tones: [CLOTH, CLOTH_D, CLOTH], light: CLOTH, shade: CLOTH_D },
  [GHOST]: { tones: [GHOST, GHOST_D, GHOST_L], light: GHOST_L, shade: GHOST_D },
  [MANE]: { tones: [MANE, MANE_D, MANE_L], light: MANE_L, shade: MANE_D },
  [FLESH]: { tones: [FLESH, FLESH_D, FLESH_L], light: FLESH_L, shade: FLESH_D },
  [QSKIN]: { tones: [QSKIN, QSKIN_D, QSKIN], light: QSKIN_L, shade: QSKIN_D },
};
function paint(s, seed = 1) {
  const idxs = [], map = {};
  for (const [m, d] of Object.entries(MATS).map(([k, v]) => [Number(k), v])) {
    tone(s, m, d.tones, seed + m, [0.65, 0.22, 0.13]);
    for (const i of d.tones) { idxs.push(i); map[i] = { light: d.light, shade: d.shade }; }
  }
  return shadeByFacing(s, idxs, map);
}

const HEAD = headV2(), TORSO = torsoV2(), ARM = upperArmV2(), FORE = forearmV2(), HAND = handV2(), THIGH = thighV2(), SHIN = shinV2();
const r = Math.round;
const CX = -0.5;
const without = (s, ...parts) => carve(s, (t) => { for (const p of parts) for (const [x, y, z] of p.cells.values()) t.put(x, y, z, 0); });
const recolor = (s, pred, idx) => { for (const v of s.cells.values()) if (pred(v[0], v[1], v[2], v[3])) v[3] = idx; return s; };
const moved = (s, dx, dy, dz) => { const o = new Shape(); for (const [x, y, z, i] of s.cells.values()) o.put(x + dx, y + dy, z + dz, i); return o; };
const TORSO_IN_HEAD = moved(TORSO, 0, -28, 0);
function front(s, x, y) { let b = null; for (const [cx, cy, cz] of s.cells.values()) if (cx === x && cy === y && (b === null || cz > b)) b = cz; return b; }
function back(s, x, y) { let b = null; for (const [cx, cy, cz] of s.cells.values()) if (cx === x && cy === y && (b === null || cz < b)) b = cz; return b; }
function ring(s, y, rx, rz, th, idx, cx = CX, cz = 0, pick = () => idx) {
  for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) for (let z = Math.floor(cz - rz - 1); z <= Math.ceil(cz + rz + 1); z++) {
    const d = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2;
    if (d <= 1 && d >= ((rx - th) / rx) ** 2) s.put(x, y, z, pick(x, z));
  }
}
// A torn cluster: true for cells in blocks (about 2 voxels) picked by the hash, so holes and
// rips come in chunks, not single voxels. `rate` 0..1 is how much is torn away.
const torn = (x, y, z, seed, rate) => ((((((x + 40) >> 2) * 73 + ((y + 40) >> 2) * 151 + ((z + 40) >> 2) * 37 + seed * 101) % 97) + 97) % 97) / 97 < rate;
// Rotting flesh: dark and light tones mixed.
const rot = (x, y, z, seed) => ((((x * 5 + y * 11 + z * 7 + seed) % 9) + 9) % 9 < 2 ? FLESH_D : ((((x + y * 3 + z) % 4) + 4) % 4 === 0 ? FLESH_L : FLESH));
// A ragged hem: the cells below `bottom` minus a hash bite out of the last rows.
const ragged = (x, z, seed) => ((x * 7 + z * 13 + seed * 5) & 7);
// The face of a head: eyes (glowing green), a dark mouth; skull = bone over the whole front.
function undeadFace(s, { skull = false, mouth = true } = {}) {
  for (let x = -7; x <= 6; x++) for (let y = 1; y <= 15; y++) {
    const z = front(HEAD, x, y);
    if (z === null) continue;
    let idx = skull ? BONE : null;
    if (skull && (x === -7 || x === 6 || y >= 14)) idx = BONE_D;
    if (y >= 8 && y <= 10 && ((x >= -5 && x <= -3) || (x >= 2 && x <= 4))) idx = skull ? VOID : null; // sockets
    if (y === 9 && (x === -4 || x === 3)) idx = GLOW;
    if (y === 9 && (x === -5 || x === -3 || x === 2 || x === 4)) idx = skull ? VOID : GLOW;
    if (skull && y >= 6 && y <= 7 && (x === -1 || x === 0)) idx = VOID; // the nose
    if (mouth && y >= 3 && y <= 4 && x >= -4 && x <= 3) idx = y === 3 && (x & 1) === 0 && skull ? BONE_L : VOID;
    if (idx !== null) s.put(x, y, z + 1, idx);
  }
}

// --- Zombie ---------------------------------------------------------------------------------
// The face: rotting patches, sunken glowing eyes and a gaping mouth.
function zombieFace() {
  const s = new Shape();
  undeadFace(s);
  for (const [x, y] of [[-6, 12], [-5, 13], [4, 5], [5, 6], [-6, 4], [2, 13], [3, 12]]) {
    const z = front(HEAD, x, y);
    if (z !== null) s.put(x, y, z + 1, ROT_D);
  }
  for (const [x, y, z] of [[-8, 9, 0], [7, 7, 1], [-8, 5, -2], [7, 12, -3], [-3, 16, 0], [1, 16, -3]]) s.put(x, y, z, ROT); // patches
  return without(s, HEAD);
}
// A shirt in rags: big rips and holes showing rotting flesh and ribs, a long ragged hem over
// the hips, a green cross on the chest.
function zombieShirt() {
  const s = shellAround(TORSO, 1, RAG, (x, y) => y >= -6 && y <= 26);
  for (const v of [...s.cells.values()]) {
    const [x, y, z] = v, h = ragged(x, z, 3);
    if (y <= -1 && y <= -8 + h * 1.4) { s.cells.delete(`${x},${y},${z}`); continue; } // the ragged hem
    if (torn(x, y, z, 3, 0.2)) { // a rip: what is under it shows
      const ribs = z > 2 && y >= 6 && y <= 18 && (y & 1) === 0 && Math.abs(x + 0.5) > 2;
      v[3] = ribs ? BONE : rot(x, y, z, 3);
    }
  }
  for (let y = -16; y <= -6; y++) for (const x of [-9, -6, -2, 3, 7]) if (((x * 3 + y) & 3) !== 0) s.put(x, y, 7 - ((y + 16) >> 2), RAG_D); // hanging strips
  for (let x = -3; x <= 2; x++) for (let y = 14; y <= 19; y++) { // the glowing cross
    const arm = (Math.abs(x + 0.5) <= 0.5 && y >= 14 && y <= 19) || (y >= 16 && y <= 17 && x >= -3 && x <= 2);
    if (arm) { const z = front(TORSO, x, y); if (z !== null) s.put(x, y, z + 2, GLOW); }
  }
  recolor(s, (x, y, z, i) => i === RAG && ((x * 3 + y) % 9 === 0), RAG_D);
  return paint(without(s, TORSO), 61);
}
function zombieSleeve(seed) {
  const s = new Shape();
  for (let y = -12; y <= 3; y++) ring(s, y, 4.2, 4, 1.4, RAG, -0.5, -0.5);
  for (const v of [...s.cells.values()]) {
    if (v[1] <= -6 && ragged(v[0], v[2], seed) * 1.5 > v[1] + 13) s.cells.delete(`${v[0]},${v[1]},${v[2]}`);
    else if (torn(v[0], v[1], v[2], seed, 0.18)) v[3] = rot(v[0], v[1], v[2], seed);
  }
  return paint(without(s, ARM), seed);
}
// Rot on the bare forearm: patches of flesh and a bit of bone showing through the skin.
function zombieRot(seed) {
  const s = shellAround(FORE, 1, FLESH, (x, y, z) => y <= -2 && torn(x, y, z, seed, 0.25));
  for (const v of s.cells.values()) v[3] = (v[0] + v[1] * 2) % 5 === 0 ? BONE : rot(v[0], v[1], v[2], seed);
  return paint(without(s, FORE), seed);
}
// An iron shackle round the wrist with a broken chain hanging from it.
function shackle() {
  const s = new Shape();
  for (let y = -19; y <= -14; y++) ring(s, y, 4.4, 4.2, 1.6, IRON, -0.5, -0.5);
  for (const v of s.cells.values()) if (v[1] === -19 || v[1] === -14) v[3] = IRON_D;
  for (let k = 0; k < 5; k++) { // links, alternating planes
    const y = -22 - k * 4, x = -0.5 + Math.sin(k * 0.9) * 1.2;
    for (let a = 0; a < 16; a++) {
      const t = (a / 16) * Math.PI * 2, px = Math.cos(t) * 1.5, py = Math.sin(t) * 2.2;
      if (k % 2 === 0) s.put(r(x + px), r(y + py), -5, IRON); else s.put(r(x), r(y + py), r(-5 + px), IRON_D);
    }
  }
  return paint(without(s, FORE), 63);
}

// The head is a whole skull: bone all round, cracked, with deep sockets burning green, a
// row of teeth and scraps of rotting flesh still stuck to it.
function heraldSkull() {
  const s = shellAround(HEAD, 1, BONE, () => true);
  for (let x = -7; x <= 6; x++) for (let y = 0; y <= 15; y++) { // the face of the skull
    const z = front(s, x, y);
    if (z === null) continue;
    const ax = x < 0 ? -x - 1 : x;
    let idx = null;
    if (y >= 7 && y <= 11 && ax >= 1 && ax <= 5 && !(y === 11 && (ax === 1 || ax === 5))) idx = VOID; // deep sockets
    if (y >= 8 && y <= 9 && ax >= 2 && ax <= 3) idx = GLOW; // burning eyes
    if (y >= 5 && y <= 6 && ax === 0) idx = VOID; // the nose hole
    if (y === 4 && ax <= 4) idx = VOID; // between the jaws
    if (y === 3 && ax <= 4) idx = (x & 1) ? BONE_L : VOID; // teeth
    if (y === 5 && ax <= 4 && ax >= 1) idx = BONE_L; // upper teeth
    if (idx !== null) { s.put(x, y, z, idx); if (idx === VOID) s.put(x, y, z - 1, VOID); }
  }
  for (const v of s.cells.values()) {
    const [x, y, z] = v;
    if (v[3] !== BONE) continue;
    if ((((x * 7 + y * 3) % 31) + 31) % 31 === 0 || (y === 13 && x > -2 && x < 4)) v[3] = BONE_D; // cracks
    else if (torn(x, y, z, 71, 0.08) && y < 8) v[3] = rot(x, y, z, 71); // flesh still on it
  }
  return paint(without(s, HEAD), 71);
}
// Silver plate on the chest and shoulders, torn open in chunks: through the rips and between
// the bare ribs and spine there is rotting flesh; a green core in the middle; a torn skirt.
function heraldCuirass() {
  const s = new Shape();
  const shell = shellAround(TORSO, 2, PLATE, (x, y) => y >= -8 && y <= 27);
  for (const v of shell.cells.values()) {
    const [x, y, z] = v;
    const isFront = z > 2, isBack = z < -3;
    if (y >= 15) {
      if (torn(x, y, z, 73, 0.16)) { s.put(x, y, z, rot(x, y, z, 73)); continue; } // the plate ripped open
      if (torn(x, y + 1, z, 74, 0.12)) continue; // and gone in places
      s.put(x, y, z, y === 15 || y === 27 ? GOLD : PLATE);
    } else if (y >= 0 && isFront) { // ribs with rotting flesh between them
      if (Math.abs(x + 0.5) <= 1.5) s.put(x, y, z, BONE_D); // the sternum
      else s.put(x, y, z, y % 3 === 0 ? BONE : (((x + y) % 5 === 0) ? FLESH : FLESH_D));
    } else if (y >= 0 && isBack) s.put(x, y, z, Math.abs(x + 0.5) <= 1.5 ? ((y & 1) ? BONE : BONE_D) : (torn(x, y, z, 76, 0.4) ? rot(x, y, z, 76) : PLATE)); // the spine
    else if (y >= 0) s.put(x, y, z, torn(x, y, z, 77, 0.3) ? rot(x, y, z, 77) : PLATE); // the flanks, plate torn in places
    else if (y < 0 && y >= -3 && !torn(x, y, z, 78, 0.3)) s.put(x, y, z, GOLD_D); // the belt, broken
  }
  for (let y = -26; y <= -4; y++) for (let x = -11; x <= 10; x++) for (const side of [1, -1]) { // the torn skirt
    if (ragged(x, side, 9) * 2.4 + y < -24 || torn(x, y, side, 79, 0.18)) continue;
    s.put(x, y, side * (8 + Math.floor((-4 - y) / 7)), CLOTH);
  }
  for (let x = -2; x <= 1; x++) for (let y = 19; y <= 22; y++) { const z = front(TORSO, x, y); if (z !== null) s.put(x, y, z + 3, Math.abs(x + 0.5) < 1 && Math.abs(y - 20.5) < 1 ? GLOW : GOLD); }
  for (const v of s.cells.values()) if (v[3] === PLATE && (((v[0] * 5 + v[1] * 3) % 23) + 23) % 23 === 0) v[3] = PLATE_D; // dents
  return paint(without(s, TORSO), 73);
}
// A huge stepped pauldron on the right shoulder (`big`) or a plain one on the left, in silver,
// bent and broken through in chunks with flesh under the holes.
function heraldPauldron(outer, big) {
  const s = new Shape();
  const layers = big ? [[3, 7.4], [-2, 8.0], [-7, 8.4]] : [[2, 6.0], [-3, 6.5]];
  for (const [y, R] of layers) {
    for (let yy = y - 2; yy <= y + 3; yy++) for (let x = -13; x <= 13; x++) for (let z = -13; z <= 13; z++) {
      const d = Math.hypot(x + 0.5 - outer * 1.5, z + 0.5);
      if (d > R || d < R - 2.2 || outer * (x + 0.5) < -3) continue;
      if (torn(x, yy, z, 80 + outer, 0.15)) continue;
      s.put(x, yy, z, yy === y - 2 ? GOLD : PLATE);
    }
  }
  ellipsoid(s, [-0.5 + outer * 1.5, big ? 6 : 4, -0.5], big ? [7.6, 5, 7.2] : [6.2, 4, 5.8], PLATE);
  for (const v of s.cells.values()) if (v[1] >= 4 && torn(v[0], v[1], v[2], 82 + outer, 0.12)) v[3] = rot(v[0], v[1], v[2], 83);
  return paint(without(s, ARM), 75 + outer);
}
function heraldVambrace(seed) {
  const s = new Shape();
  for (let y = -18; y <= -3; y++) ring(s, y, 4.6, 4.4, 1.6, y === -18 || y === -3 ? GOLD : PLATE, -0.5, -0.5);
  for (const v of [...s.cells.values()]) {
    if (torn(v[0], v[1], v[2], seed, 0.2)) s.cells.delete(`${v[0]},${v[1]},${v[2]}`);
    else if (torn(v[0], v[1], v[2], seed + 1, 0.1)) v[3] = rot(v[0], v[1], v[2], seed);
  }
  shellAround(FORE, 1, FLESH, (x, y, z) => y <= -2 && torn(x, y, z, seed, 0.2)).cells.forEach((v) => s.put(v[0], v[1], v[2], rot(v[0], v[1], v[2], seed)));
  return paint(without(s, FORE), seed);
}
function heraldGreave(seed) {
  const s = new Shape();
  for (let y = -21; y <= 1; y++) ring(s, y, 4.6, 4.4, 1.6, y === 1 || y === -12 ? GOLD : PLATE, 0, 0.5);
  for (const v of [...s.cells.values()]) {
    if (torn(v[0], v[1], v[2], seed, 0.2)) s.cells.delete(`${v[0]},${v[1]},${v[2]}`);
    else if (torn(v[0], v[1], v[2], seed + 1, 0.1)) v[3] = rot(v[0], v[1], v[2], seed);
  }
  roundBox(s, [-5, -26, -4], [4, -21, 8], 1.4, PLATE);
  for (const v of s.cells.values()) if (v[1] === -26) v[3] = PLATE_D;
  return paint(without(s, SHIN), seed);
}
// The greatsword (fist frame, grip along +Z through (-0.5, -4.5)): a long silver blade, notched
// and chipped along one edge, saw-toothed along the other, the tip snapped off at a slant; a
// plain cross-guard and a wrapped grip.
function heraldGreatsword() {
  const s = new Shape(), CY = -4.5;
  cylinder(s, [CX, CY, -9], [CX, CY, 4], 1.5, CLOTH);
  ellipsoid(s, [CX, CY, -10], [2.2, 2.2, 1.8], PLATE_D);
  roundBox(s, [-2, r(CY) - 11, 4], [1, r(CY) + 11, 7], 0.8, PLATE_D);
  for (let z = 8; z <= 74; z++) {
    let lo = CY - 4.6, hi = CY + 4.6;
    if (z % 6 < 3) hi -= 1.6; // saw teeth along the top edge
    if ((z * 7) % 23 < 3) lo += 2 + ((z * 3) % 3); // chips bitten out of the bottom edge
    const tip = z - 66; // the snapped tip, slanting
    if (tip > 0) hi = Math.min(hi, CY + 4.6 - tip * 1.2);
    for (let y = Math.ceil(lo); y <= Math.floor(hi); y++) {
      const edge = y === Math.ceil(lo) || y === Math.floor(hi);
      const mid = Math.abs(y - CY) < 1 && z < 62;
      for (const x of [-1, 0]) s.put(x, y, z, edge ? PLATE_L : mid ? PLATE_D : ((((z * 5 + y) % 13) + 13) % 13 === 0 ? PLATE_D : PLATE));
    }
  }
  return without(paint(s, 79), HAND);
}

// --- Queen of the Undead ------------------------------------------------------------------
// A pale hollow face with burning eyes in a mass of long, wild grey-green hair that floats
// out sideways and falls down the back to the ground.
function queenMane() {
  const s = shellAround(HEAD, 2, MANE, (x, y, z) => y >= 3 && !(z >= 4 && y <= 14 && x >= -6 && x <= 5));
  for (const side of [-1, 1]) for (let k = 0; k < 7; k++) { // wild locks streaming out
    const y0 = 14 - k * 2, z0 = -4 + k;
    for (let t = 0; t <= 18; t += 0.5) {
      const x = side * (8 + t), y = y0 + Math.sin(t * 0.6 + k) * 2.2 - t * 0.25, z = z0 + Math.sin(t * 0.4 + k * 2) * 1.5;
      s.put(r(x - (side < 0 ? 1 : 0)), r(y), r(z), t > 14 ? MANE_L : MANE);
    }
  }
  for (let y = 14; y >= -60; y--) { // the back, falling to the ground
    const drop = 14 - y, w = Math.floor(drop / 8), bz = -8 - Math.floor(drop / 9);
    for (let x = -9 - w; x <= 8 + w; x++) {
      if (y < -46 - ((x * 7) & 13)) continue;
      s.put(x, y, bz, MANE).put(x, y, bz + 1, MANE_D);
    }
  }
  for (const x of [-9, -8, 7, 8]) for (let y = -34 - (x & 3) * 3; y <= 6; y++) s.put(x, y, 8 + (y < -4 ? 1 : 0), MANE); // locks down the front
  recolor(s, (x, y, z, i) => i === MANE && ((x * 3 + (y >> 2)) % 5 === 0), MANE_L);
  recolor(s, (x, y, z, i) => i === MANE && ((x + (y >> 3)) & 1) === 1, MANE_D);
  for (let x = -6; x <= 5; x++) for (let y = 0; y <= 13; y++) { // the face: dark grey-green skin, rage and pain
    const z = front(HEAD, x, y);
    if (z === null) continue;
    const ax = x < 0 ? -x - 1 : x; // distance from the middle (mirrored)
    let idx = QSKIN;
    if (y >= 4 && y <= 6 && ax === 4) idx = QSKIN_D; // hollow cheeks
    if (ax >= 1 && ax <= 5 && y === 10 + Math.floor((ax - 1) / 2)) idx = VOID; // brows drawn down to the middle
    if (y >= 11 && y <= 12 && ax === 0) idx = QSKIN_D; // the furrow between them
    if (y === 8 && ax >= 2 && ax <= 4) idx = VOID; // narrowed eyes
    if (y === 8 && ax === 3) idx = GLOW;
    if (y >= 1 && y <= 5 && ax <= (y === 1 || y === 5 ? 1 : 2)) idx = VOID; // the mouth wide open, screaming
    if (y === 5 && ax === 1) idx = BONE_L; // teeth
    if (y === 1 && ax === 0) idx = BONE_L;
    if (y >= 6 && y <= 7 && ax === 3) idx = QSKIN_D; // creases from the nose
    s.put(x, y, z + 1, idx);
  }
  return paint(without(s, HEAD, TORSO_IN_HEAD), 81);
}
// A torn gown flaring from the chest to below the floating hips, in layered jagged points.
function queenDress() {
  const s = shellAround(TORSO, 1, GHOST, (x, y) => y >= -8 && y <= 25);
  for (let y = -8; y >= -62; y--) {
    const k = (-8 - y) / 54;
    ring(s, y, 12 + k * 8, 9.5 + k * 6, 2.2, GHOST, CX, -0.5);
  }
  for (const v of [...s.cells.values()]) { // jagged points: long and short, layered
    if (v[1] > -30) continue;
    const a = Math.atan2(v[2] + 0.5, v[0] + 0.5), tooth = Math.abs(Math.sin(a * 6 + (v[0] & 1))) * 22 + ragged(v[0], v[2], 4) * 2;
    if (v[1] < -62 + tooth) s.cells.delete(`${v[0]},${v[1]},${v[2]}`);
  }
  recolor(s, (x, y, z, i) => i === GHOST && y < -10 && Math.sin(Math.atan2(z, x) * 9 + y * 0.15) > 0.7, GHOST_D); // folds
  for (const v of s.cells.values()) if (v[3] === GHOST && (v[0] * 7 + v[1] * 5 + v[2] * 3) % 41 === 0) v[3] = ROT; // grime
  return paint(without(s, TORSO), 83);
}
function queenSleeve(seed) {
  const s = new Shape();
  for (let y = -26; y <= 3; y++) { const k = (3 - y) / 29; ring(s, y, 4.6 + k * 4, 4.4 + k * 4, 1.6, GHOST, -0.5, -0.5 - k * 2); }
  for (const v of [...s.cells.values()]) if (v[1] <= -16 && v[1] < -26 + ragged(v[0], v[2], seed) * 2) s.cells.delete(`${v[0]},${v[1]},${v[2]}`);
  return paint(without(s, ARM), seed);
}
// The spell book floating open beside the left hand, turned towards her: its pages face up and
// back to her face, the dark cover outwards; green runes on the pages.
function queenBook() {
  const s = new Shape();
  const o = [9, -2, 9], e2 = [0, 0.8, 0.6], n = [0, 0.6, -0.8]; // origin, the page's up, the page's face
  const at = (u, v, w) => [r(o[0] + u), r(o[1] + v * e2[1] + w * n[1]), r(o[2] + v * e2[2] + w * n[2])];
  for (const side of [-1, 1]) for (let x = 0; x <= 8; x++) for (let v = -6; v <= 6; v++) {
    const lift = x * 0.3; // the halves rise a little from the spine, like an open book
    s.put(...at(side * x, v, -lift), x === 8 || Math.abs(v) === 6 ? COVER_D : COVER);
    s.put(...at(side * x, v, -lift - 0.6), COVER_D); // no gaps between the turned cells
    if (x <= 7 && Math.abs(v) <= 5) s.put(...at(side * x, v, 1 - lift), (x > 1 && (x * 3 + v * 5) % 7 === 0) ? GLOW : PAGE);
  }
  for (let v = -6; v <= 6; v++) s.put(...at(0, v, -1), COVER_D); // the spine
  return without(paint(s, 85), HAND);
}

export function undeadV2() {
  const p = (shape, part, tag = "monster") => ({ shape, part, tag, palette: UNDEAD_PALETTE });
  return {
    zombie_face: p(zombieFace(), "head"),
    zombie_shirt: p(zombieShirt(), "torso"),
    zombie_sleeve_left: p(zombieSleeve(64), "arm_left"),
    zombie_sleeve_right: p(zombieSleeve(65), "arm_right"),
    zombie_shackle: p(shackle(), "forearm_right"),
    zombie_rot_left: p(zombieRot(66), "forearm_left"),
    zombie_rot_right: p(zombieRot(67), "forearm_right"),
    herald_skull: p(heraldSkull(), "head"),
    herald_cuirass: p(heraldCuirass(), "torso"),
    herald_pauldron_left: p(heraldPauldron(1, false), "arm_left"),
    herald_pauldron_right: p(heraldPauldron(-1, true), "arm_right"),
    herald_vambrace_left: p(heraldVambrace(77), "forearm_left"),
    herald_vambrace_right: p(heraldVambrace(78), "forearm_right"),
    herald_greave_left: p(heraldGreave(87), "shin_left"),
    herald_greave_right: p(heraldGreave(88), "shin_right"),
    weapon_herald_greatsword: p(heraldGreatsword(), "hand_right", "weapon"),
    queen_mane: p(queenMane(), "head"),
    queen_dress: p(queenDress(), "torso"),
    queen_sleeve_left: p(queenSleeve(91), "arm_left"),
    queen_sleeve_right: p(queenSleeve(92), "arm_right"),
    queen_book: p(queenBook(), "hand_left"),
    ...undeadCuffsV2(),
    ...undeadHipsV2(),
  };
}
void back; void capsule; void THIGH;
// A ragged pale cuff over the forearm (hides the body's bracer).
function queenCuff(seed) {
  const s = new Shape();
  for (let y = -20; y <= 1; y++) { const k = (1 - y) / 21; ring(s, y, 4.4 + k * 2.5, 4.2 + k * 2.5, 1.6, GHOST, -0.5, -0.5); }
  for (const v of [...s.cells.values()]) if (v[1] < -21 + ragged(v[0], v[2], seed)) s.cells.delete(`${v[0]},${v[1]},${v[2]}`);
  return paint(without(s, FORE), seed);
}
export function undeadCuffsV2() {
  const p = (shape, part) => ({ shape, part, tag: "monster", palette: UNDEAD_PALETTE });
  return { queen_cuff_left: p(queenCuff(93), "forearm_left"), queen_cuff_right: p(queenCuff(94), "forearm_right") };
}
// The gown over the hips (hides the body's belt).
function queenHips() {
  const s = shellAround(hipsV2(), 2, GHOST, () => true);
  return paint(without(s, hipsV2()), 95);
}
export function undeadHipsV2() {
  return { queen_hips: { shape: queenHips(), part: "hips", tag: "monster", palette: UNDEAD_PALETTE } };
}
