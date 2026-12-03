// The named bosses of «El Reino Bajo la Espora» (Plan 9.4), from the user's reference sheets:
// the court of Mycathra in its own palette (wine-red and magenta caps with pale spots, purple
// robes, bronze, glowing eyes). Same parts as the human, so every animation works.
//   El Campanero Hueco: a hooded bell-ringer under a tattered magenta cap, two yellow eyes in
//   the dark of the hood, a long ragged purple robe (no legs seen), a small bell at the chest,
//   bony stem hands; he carries a crooked staff with a lantern hanging from its hook.
//   La Madre Zarza (Plan 9.5): the forest matriarch of brambles, rooted in a thorny skirt.
//   El Capitán Agárico (Plan 9.5): short and stocky in heavy plate under a huge red cap, mace and shield.
//   El Mariscal Esporón (Plan 9.6): a tall gaunt champion in thorned gilt armour and crimson robes.
//   node tools/art/fungal_bosses.mjs assets/characters/vox_fungal
import { fileURLToPath } from "node:url";
import { Shape, GLOW } from "./vox.mjs";
import { ellipsoid, capsule, cylinder, roundBox, tone, shadeByFacing } from "./sculpt.mjs";
import { F, cap, sprout, writeRig } from "./fungal.mjs";

const { CAP, CAP_D, CAP_L, SPOT, STEM, STEM_D, STEM_L, BLUE, BLUE_D, ROOT, ROOT_D, GILL, EYE, WOOD, WOOD_D, IRON, IRON_D, MOSS } = F;
const ROBE = 121, ROBE_D = 122, ROBE_L = 123, BRONZE = 124, BRONZE_D = 125, VOID = 126, ROPE = 127;
export const COURT_PALETTE = {
  [CAP]: "#8e2450", [CAP_D]: "#5e1634", [CAP_L]: "#b43a6a", [SPOT]: "#efcab4", [STEM]: "#c4ab92", [STEM_D]: "#957c66",
  [STEM_L]: "#dcc6ae", [BLUE]: "#6a3a8a", [BLUE_D]: "#4a2866", [ROOT]: "#4a3a52", [ROOT_D]: "#30263a", [GILL]: "#4a2438",
  [EYE]: "#141014", [WOOD]: "#5a4030", [WOOD_D]: "#3e2c20", [IRON]: "#9a7a4a", [IRON_D]: "#6a5232", [MOSS]: "#4e6a3a",
  [ROBE]: "#3e2a4e", [ROBE_D]: "#2a1c36", [ROBE_L]: "#5a3e6e", [BRONZE]: "#a8844a", [BRONZE_D]: "#74592e", [VOID]: "#08060a",
  [ROPE]: "#8a7458", [GLOW]: "#ffc84a",
};
const MATS = {
  [CAP]: [CAP, CAP_D, CAP_L], [STEM]: [STEM, STEM_D, STEM_L], [BLUE]: [BLUE, BLUE_D, BLUE], [ROOT]: [ROOT, ROOT_D, ROOT],
  [WOOD]: [WOOD, WOOD_D, WOOD], [ROBE]: [ROBE, ROBE_D, ROBE_L], [BRONZE]: [BRONZE, BRONZE_D, BRONZE],
};
function cpaint(s, seed) {
  const idxs = [], map = {};
  for (const [m, t] of Object.entries(MATS).map(([k, v]) => [Number(k), v])) {
    tone(s, m, t, seed + m, [0.72, 0.2, 0.08]);
    for (const i of t) { if (!idxs.includes(i)) idxs.push(i); map[i] = { light: t[2], shade: t[1] }; }
  }
  return shadeByFacing(s, idxs, map);
}
const r = Math.round, CX = -0.5;
const hash = (x, y, z, s = 0) => ((((x * 73856093) ^ (y * 19349663) ^ (z * 83492791) ^ (s * 2654435)) >>> 0) % 1000) / 1000;
// Tatters: knock out voxels of a robe's lower edge below `y0`, more the lower they are.
function tatter(s, y0, y1, seed) {
  for (const [k, v] of [...s.cells.entries()]) if (v[1] < y0 && (v[3] === ROBE || v[3] === ROBE_D || v[3] === ROBE_L)) {
    const t = (y0 - v[1]) / Math.max(1, y0 - y1);
    if (hash(v[0] >> 1, 0, v[2] >> 1, seed) < t * 0.8) s.cells.delete(k);
  }
}

// --- El Campanero Hueco ---------------------------------------------------------------------
function cbHead() {
  const s = new Shape();
  ellipsoid(s, [CX, 7, -1], [10, 11, 10], ROBE); // the hood
  ellipsoid(s, [CX, 6, 4], [7, 8, 7], VOID); // its dark mouth
  for (const v of [...s.cells.values()]) if (v[2] > 7 && v[3] === VOID) v[3] = VOID;
  for (const [k, v] of [...s.cells.entries()]) if (v[2] > 6 && Math.abs(v[0] - CX) < 6 && v[1] > -1 && v[1] < 13) s.cells.delete(k); // open the front
  for (let x = -6; x <= 5; x++) for (let y = -1; y <= 12; y++) s.put(x, y, 5, VOID); // the dark inside
  for (const x of [-4, 2]) s.box(x, 6, 6, x + 1, 7, 6, GLOW); // two yellow eyes
  for (let y = 12; y <= 14; y++) for (let a = 0; a < 50; a++) { const t = (a / 50) * Math.PI * 2; s.put(r(CX + Math.cos(t) * 10.5), y, r(-1 + Math.sin(t) * 10.5), ROBE_D); }
  cap(s, [CX, 15, -1], 21, 12, { jag: 2, seed: 801, spots: 9 });
  return cpaint(s, 801);
}
function cbTorso() {
  const s = new Shape();
  ellipsoid(s, [CX, 8, -0.5], [10, 13, 7], ROBE);
  ellipsoid(s, [CX, 20, 0], [13, 8, 8], ROBE);
  for (let i = 0; i < 9; i++) { const x = CX - 12 + i * 3; capsule(s, [x, 24, 6], [x + (hash(i, 0, 0, 803) - 0.5) * 3, 9 - hash(i, 1, 0, 803) * 6, 9], 1.6, 1.1, i % 2 ? ROBE_L : ROBE_D); } // a ragged mantle
  for (let y = 0; y <= 1; y++) for (let a = 0; a < 60; a++) { const t = (a / 60) * Math.PI * 2; s.put(r(CX + Math.cos(t) * 10.5), y + 2, r(-0.5 + Math.sin(t) * 7.5), ROPE); } // the rope belt
  for (let y = 10; y <= 15; y++) { const rr = 1 + (15 - y) * 0.5; for (let a = 0; a < 24; a++) { const t = (a / 24) * Math.PI * 2; s.put(r(CX + Math.cos(t) * rr), y, r(9 + Math.sin(t) * rr), BRONZE); } } // the little bell
  s.put(-1, 9, 9, BRONZE_D).put(0, 9, 9, BRONZE_D);
  for (const [x, y, z, h, R] of [[-11, 26, -4, 3, 3], [10, 27, -5, 4, 3], [-4, 27, -8, 2, 2]]) sprout(s, [x, y, z], h, R, 805 + x);
  return cpaint(s, 807);
}
function cbHips() {
  const s = new Shape();
  for (let y = 4; y >= -44; y--) { // a long robe flaring to the ground
    const k = (4 - y) / 48, rx = 10 + k * 7, rz = 7 + k * 6;
    for (let x = -18; x <= 18; x++) for (let z = -14; z <= 14; z++) {
      const d = ((x + 0.5) / rx) ** 2 + ((z + 0.5) / rz) ** 2;
      if (d <= 1 && d >= (y > -40 ? 0.7 : 0)) s.put(x, y, z, (x + 40) % 6 === 0 ? ROBE_D : ROBE);
    }
  }
  tatter(s, -34, -44, 809);
  for (let i = 0; i < 9; i++) { const t = (i / 9) * Math.PI * 2; capsule(s, [CX + Math.cos(t) * 14, -42, Math.sin(t) * 11], [CX + Math.cos(t) * 20, -46, Math.sin(t) * 16], 1.4, 0.6, ROOT); } // roots from under the hem
  return cpaint(s, 809);
}
function cbSleeve(seed, len) {
  const s = new Shape();
  for (let y = 0; y >= -len; y--) { const rr = 3.6 + (-y / len) * 2.6; for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI * 2; for (const d of [rr, rr - 1]) s.put(r(CX + Math.cos(t) * d), y, r(-0.5 + Math.sin(t) * d), y < -len + 2 ? ROBE_D : ROBE); } }
  tatter(s, -len + 4, -len, seed);
  return cpaint(s, seed);
}
function cbHand(seed) {
  const s = new Shape();
  roundBox(s, [-3, -6, -2], [2, 0, 3], 1.2, STEM);
  for (const x of [-3, -1, 1]) capsule(s, [x, -5, 2], [x, -10, 3], 0.8, 0.4, STEM_D);
  return cpaint(s, seed);
}
export function campaneroBody() {
  const parts = {};
  const leg = () => { const s = new Shape(); s.put(0, 0, 0, ROBE_D); return s; }; // hidden under the robe
  parts.hips = { shape: cbHips(), pivot: [0, 46, 0] };
  parts.torso = { shape: cbTorso(), pivot: [0, 53, 0], parent: "hips" };
  parts.head = { shape: cbHead(), pivot: [0, 80, 0], parent: "torso" };
  parts.arm_left = { shape: cbSleeve(811, 20), pivot: [15, 76, 0], parent: "torso" };
  parts.arm_right = { shape: cbSleeve(812, 20), pivot: [-16, 76, 0], parent: "torso" };
  parts.forearm_left = { shape: cbSleeve(813, 18), pivot: [15, 56, 0], parent: "arm_left" };
  parts.forearm_right = { shape: cbSleeve(814, 18), pivot: [-16, 56, 0], parent: "arm_right" };
  parts.hand_left = { shape: cbHand(815), pivot: [15, 38, 0], parent: "forearm_left" };
  parts.hand_right = { shape: cbHand(816), pivot: [-16, 38, 0], parent: "forearm_right" };
  parts.leg_left = { shape: leg(), pivot: [5, 46, 0], parent: "hips" };
  parts.leg_right = { shape: leg(), pivot: [-6, 46, 0], parent: "hips" };
  parts.shin_left = { shape: leg(), pivot: [5, 26, 0], parent: "leg_left" };
  parts.shin_right = { shape: leg(), pivot: [-6, 26, 0], parent: "leg_right" };
  return { parts, palette: COURT_PALETTE };
}
// The lantern staff (on the hand's grip, y -4.5, pointing +z): a crooked shaft, a hook at its
// head and a bronze lantern hanging from it, its flame glowing.
function lanternStaff() {
  const s = new Shape(), CY = -4.5;
  for (let z = -14; z <= 52; z++) { const y = CY + r(Math.sin(z / 7) * 0.8); s.box(-1, y, z, 0, y, z, z % 8 < 1 ? ROPE : WOOD); }
  for (let t = 0; t <= 14; t++) { const a = (t / 14) * Math.PI; s.box(-1, r(CY + Math.sin(a) * 7), r(52 + Math.cos(a) * -1 + Math.sin(a) * 6), 0, r(CY + Math.sin(a) * 7), r(52 + Math.sin(a) * 6), WOOD_D); } // the hook
  for (let y = CY + 6; y >= CY - 2; y--) s.put(-1, y, 58, IRON_D); // the chain
  roundBox(s, [-5, CY - 14, 54], [4, CY - 3, 63], 1, BRONZE); // the lantern's cage
  for (let y = CY - 12; y <= CY - 5; y++) for (let x = -3; x <= 2; x++) for (let z = 56; z <= 61; z++) s.put(x, y, z, (x === -3 || x === 2 || z === 56 || z === 61) && (y + x + z) % 3 === 0 ? BRONZE_D : GLOW);
  roundBox(s, [-4, CY - 2, 55], [3, CY, 62], 1, BRONZE_D); // its lid
  return cpaint(s, 821);
}

// --- El Capitán Agárico -----------------------------------------------------------------------
// From the user's reference sheet: short and stocky, a huge wine-red cap with cream spots over a
// dark face with two glowing eyes; heavy dark plate with tan trim, great layered pauldrons, a
// purple tabard and cape; a spiked mace in the right hand, a heater shield with the mushroom
// emblem on the left.
export const AGARIC_PALETTE = {
  ...COURT_PALETTE,
  [CAP]: "#6a1838", [CAP_D]: "#48102a", [CAP_L]: "#842448", [SPOT]: "#e8d2b0", [STEM]: "#d8c0a0", [STEM_D]: "#a88e72",
  [IRON]: "#4a4058", [IRON_D]: "#2e2838", [BRONZE]: "#c8a070", [BRONZE_D]: "#8a6a48",
  [ROBE]: "#4a2a6a", [ROBE_D]: "#2e1a44", [ROBE_L]: "#6a3e8e", [VOID]: "#0c0a10", [GLOW]: "#ffc84a",
};
const AMATS = { ...MATS, [IRON]: [IRON, IRON_D, IRON] };
function apaint(s, seed) {
  const idxs = [], map = {};
  for (const [m, t] of Object.entries(AMATS).map(([k, v]) => [Number(k), v])) {
    tone(s, m, t, seed + m, [0.8, 0.14, 0.06]);
    for (const i of t) { if (!idxs.includes(i)) idxs.push(i); map[i] = { light: t[2], shade: t[1] }; }
  }
  return shadeByFacing(s, idxs, map);
}
// A ring of trim round an ellipse at height y.
function trim(s, cx, y, cz, rx, rz, c = BRONZE) {
  for (let a = 0; a < 90; a++) { const t = (a / 90) * Math.PI * 2; s.put(r(cx + Math.cos(t) * rx), y, r(cz + Math.sin(t) * rz), c); }
}
function caHead() {
  const s = new Shape();
  ellipsoid(s, [CX, 3, 0], [8, 7, 7], VOID); // the dark face under the cap
  for (const x of [-4, 2]) s.box(x, 3, 6, x + 1, 4, 7, GLOW); // glowing eyes
  ellipsoid(s, [CX, 7, 0], [6, 4, 6], STEM); // the stem into the cap
  for (let y = -4; y <= -1; y++) trim(s, CX, y, 0, 9, 8, IRON); // the gorget
  trim(s, CX, -1, 0, 9.5, 8.5);
  cap(s, [CX, 7, 0], 24, 13, { jag: 2, seed: 921, spots: 14, blueBack: false });
  return apaint(s, 923);
}
function caTorso() {
  const s = new Shape();
  ellipsoid(s, [CX, 12, 0], [17, 15, 12], IRON); // a barrel breastplate
  for (const y of [4, 10, 16]) trim(s, CX, y, 0.5, 16.5, 11.5, y === 16 ? BRONZE : IRON_D); // plate bands
  for (let y = 6; y <= 22; y++) s.put(-1, y, 12, BRONZE).put(0, y, 12, BRONZE); // the ridge
  for (const side of [-1, 1]) { // great layered pauldrons with spikes
    const x = CX + side * 20;
    for (let k = 0; k < 3; k++) { ellipsoid(s, [x + side * k * 1.5, 24 - k * 5, 0], [10 - k, 7, 11 - k], k === 0 ? IRON : IRON_D); trim(s, x + side * k * 1.5, 19 - k * 5, 0, 9 - k, 10 - k); }
    for (const z of [-5, 0, 5]) capsule(s, [x, 30, z], [x + side * 2, 36, z], 1.4, 0.3, BRONZE);
  }
  for (let y = 24; y >= -6; y--) for (let x = -15; x <= 14; x++) { // the purple cape behind
    const z = -12 - (24 - y) * 0.1;
    if (y < 0 && hash(x >> 1, y >> 1, 0, 925) < (0 - y) / 8) continue;
    s.put(x, y, r(z), (x + 40) % 5 === 0 ? ROBE_D : ROBE);
  }
  return apaint(s, 927);
}
function caHips() {
  const s = new Shape();
  ellipsoid(s, [CX, 3, 0], [15, 6, 11], IRON);
  for (let y = 4; y <= 6; y++) trim(s, CX, y, 0, 15.5, 11.5, y === 5 ? BRONZE : IRON_D); // the belt
  roundBox(s, [-3, 3, 11], [2, 7, 12], 0, BRONZE); // its buckle
  for (const z of [12, -12]) for (let y = 2; y >= -18; y--) { // the tabard, front and back
    const w = 7 - (2 - y) * 0.08;
    if (y < -14 && hash(0, y, z, 929) < 0.4) continue;
    for (let x = r(CX - w); x <= r(CX + w); x++) s.put(x, y, z, Math.abs(x - CX) > w - 1.2 ? BRONZE_D : ROBE);
  }
  for (let y = -6; y >= -12; y--) for (let x = -2; x <= 1; x++) s.put(x, y, 13, BRONZE); // its emblem
  for (const side of [-1, 1]) roundBox(s, [r(CX + side * 13) - 4, -10, -7], [r(CX + side * 13) + 4, 2, 7], 1.5, IRON_D); // tassets
  return apaint(s, 931);
}
function caLimb(len, ra, rb, seed, cop) {
  const s = new Shape();
  capsule(s, [CX, 0, -0.5], [CX, -len, -0.5], ra, rb, IRON);
  trim(s, CX, -len + 2, -0.5, rb + 0.6, rb + 0.6, IRON_D);
  if (cop) ellipsoid(s, [CX, -len, 0.5], [ra * 0.9, ra * 0.8, ra * 0.9], IRON_D); // the knee or elbow cop
  if (cop) trim(s, CX, -len, 0.5, ra * 0.9, ra * 0.9);
  return apaint(s, seed);
}
function caHand(seed) {
  const s = new Shape();
  roundBox(s, [-5, -8, -4], [4, 1, 5], 2, IRON_D); // a heavy gauntlet
  trim(s, CX, 0, 0.5, 5.5, 5.5);
  return apaint(s, seed);
}
function caShin(seed) {
  const s = new Shape();
  capsule(s, [0, 0, 0], [0, -14, 0], 6.4, 6, IRON);
  trim(s, 0, -4, 0, 6.8, 6.8, BRONZE);
  roundBox(s, [-7, -20, -6], [6, -13, 10], 2, IRON_D); // a broad sabaton
  return apaint(s, seed);
}
export function agaricBody() {
  const parts = {};
  parts.hips = { shape: caHips(), pivot: [0, 34, 0] };
  parts.torso = { shape: caTorso(), pivot: [0, 41, 0], parent: "hips" };
  parts.head = { shape: caHead(), pivot: [0, 70, 0], parent: "torso" };
  parts.arm_left = { shape: caLimb(15, 6.4, 5.6, 941, true), pivot: [24, 64, 0], parent: "torso" };
  parts.arm_right = { shape: caLimb(15, 6.4, 5.6, 942, true), pivot: [-25, 64, 0], parent: "torso" };
  parts.forearm_left = { shape: caLimb(14, 6, 5.4, 943, false), pivot: [24, 49, 0], parent: "arm_left" };
  parts.forearm_right = { shape: caLimb(14, 6, 5.4, 944, false), pivot: [-25, 49, 0], parent: "arm_right" };
  parts.hand_left = { shape: caHand(945), pivot: [24, 35, 0], parent: "forearm_left" };
  parts.hand_right = { shape: caHand(946), pivot: [-25, 35, 0], parent: "forearm_right" };
  parts.leg_left = { shape: caLimb(14, 7.4, 6.6, 947, true), pivot: [8, 34, 0], parent: "hips" };
  parts.leg_right = { shape: caLimb(14, 7.4, 6.6, 948, true), pivot: [-9, 34, 0], parent: "hips" };
  parts.shin_left = { shape: caShin(949), pivot: [8, 20, 0], parent: "leg_left" };
  parts.shin_right = { shape: caShin(950), pivot: [-9, 20, 0], parent: "leg_right" };
  return { parts, palette: AGARIC_PALETTE };
}
// His mace (on the grip, y -4.5, pointing +z): a bound haft, a tan flanged head studded with spikes.
function captainMace() {
  const s = new Shape(), CY = -4.5;
  for (let z = -8; z <= 30; z++) s.box(-1, CY, z, 0, CY + 1, z, z % 4 ? WOOD_D : BRONZE_D);
  roundBox(s, [-2, CY - 1, -10], [1, CY + 2, -8], 0, BRONZE);
  ellipsoid(s, [CX, CY + 0.5, 38], [8, 8, 9], BRONZE);
  for (let i = 0; i < 14; i++) { // spikes all round
    const a = (i / 14) * Math.PI * 2, b = (hash(i, 1, 0, 951) - 0.5) * 2.2;
    const dx = Math.cos(a) * Math.cos(b), dy = Math.sin(a) * Math.cos(b), dz = Math.sin(b);
    capsule(s, [CX + dx * 7, CY + 0.5 + dy * 7, 38 + dz * 8], [CX + dx * 13, CY + 0.5 + dy * 13, 38 + dz * 14], 1.6, 0.4, BRONZE_D);
  }
  capsule(s, [CX, CY + 0.5, 42], [CX, CY + 0.5, 48], 1.4, 0.3, BRONZE_D);
  return apaint(s, 953);
}
// His shield (in the left fist, on the outer side +X): a big heater shield of dark plate with a
// tan rim and the red mushroom emblem.
function captainShield() {
  const s = new Shape(), CY = -2.5, CZ = 0.5, h = 22, w = 16;
  for (let y = -h; y <= h; y++) {
    const half = y < 0 ? w * Math.sqrt(Math.max(0, 1 - (y / h) ** 2)) : w;
    for (let z = Math.ceil(-half); z <= Math.floor(half); z++) {
      const rim = Math.abs(z) >= half - 2 || y >= h - 2 || y <= -h + 2;
      const bulge = r(2 * (1 - (z / w) ** 2));
      for (let x = 4; x <= 6 + bulge; x++) s.put(x, r(CY + y), r(CZ + z), rim ? BRONZE : IRON);
      if (rim) s.put(7 + bulge, r(CY + y), r(CZ + z), BRONZE_D);
    }
  }
  for (let y = -10; y <= 0; y++) for (let z = -2; z <= 2; z++) s.put(9, r(CY + y), r(CZ + z), STEM); // the emblem's stem
  for (let y = 0; y <= 8; y++) { const hw = 9 * Math.sqrt(1 - (y / 9) ** 2); for (let z = r(-hw); z <= r(hw); z++) s.put(9, r(CY + y), r(CZ + z), (Math.abs(z) + y) % 5 === 0 && y > 1 ? SPOT : CAP); } // its cap
  roundBox(s, [3, -7, -2], [3, -2, 3], 0, WOOD_D); // the strap
  return apaint(s, 955);
}
// --- El Mariscal Esporón ----------------------------------------------------------------------
// From the user's reference sheet: a tall gaunt champion, once human, in ornate gilt armour all
// thorns and filigree, a high collar of spikes, a long tattered crimson mantle and robes to the
// ground; a crimson cap with a ragged frill over a bony pale face with glowing eyes; a
// long-hafted spiked mace. Violet spore light about him.
export const MARSHAL_PALETTE = {
  ...COURT_PALETTE,
  [CAP]: "#8a1a2e", [CAP_D]: "#5a1020", [CAP_L]: "#b02a40", [SPOT]: "#e8c8a0", [STEM]: "#d8c4a8", [STEM_D]: "#a08a70",
  [BRONZE]: "#a8844e", [BRONZE_D]: "#6a4e2a", [IRON]: "#c8a468", [IRON_D]: "#4a3620",
  [ROBE]: "#7a1428", [ROBE_D]: "#4e0c1a", [ROBE_L]: "#9a2438", [VOID]: "#0a0608", [GLOW]: "#d890ff",
};
const MMATS = { ...MATS, [BRONZE]: [BRONZE, BRONZE_D, IRON] };
function mpaint(s, seed) {
  const idxs = [], map = {};
  for (const [m, t] of Object.entries(MMATS).map(([k, v]) => [Number(k), v])) {
    tone(s, m, t, seed + m, [0.74, 0.18, 0.08]);
    for (const i of t) { if (!idxs.includes(i)) idxs.push(i); map[i] = { light: t[2], shade: t[1] }; }
  }
  return shadeByFacing(s, idxs, map);
}
// Thorns of gilt out of a shape's bronze surface, pointing away from (cx, cz).
function gthorns(s, cx, cz, n, seed, len = 3) {
  const cl = [...s.cells.values()].filter((v) => v[3] === BRONZE || v[3] === BRONZE_D);
  for (let i = 0; i < n && cl.length; i++) {
    const v = cl[Math.floor(hash(i, 5, 0, seed) * cl.length)];
    const dx = v[0] - cx, dz = v[2] - cz, d = Math.hypot(dx, dz) || 1;
    capsule(s, [v[0], v[1], v[2]], [v[0] + (dx / d) * len, v[1] + len * 0.6, v[2] + (dz / d) * len], 0.9, 0.3, BRONZE_D);
  }
}
function msHead(final) {
  const s = new Shape();
  ellipsoid(s, [CX, 4, 1], [6, 8, 6], STEM); // a gaunt bony face
  for (const x of [-4, 2]) { s.box(x - 1, 5, 5, x + 1, 7, 7, VOID); s.box(x, 6, 7, x, 6, 7, GLOW); }
  for (let x = -3; x <= 2; x++) s.put(x, 0, 7, x % 2 ? VOID : STEM_D); // bared teeth
  for (let y = -4; y <= 2; y++) for (let a = 0; a < 60; a++) { const t = (a / 60) * Math.PI * 2; if (Math.sin(t) > -0.2 || y < -1) s.put(r(CX + Math.cos(t) * 8), y, r(1 + Math.sin(t) * 7.5), BRONZE); } // gilt gorget
  for (let i = 0; i < 9; i++) { const t = Math.PI * (0.05 + i * 0.1), x = CX + Math.cos(t) * 8; capsule(s, [x, 0, 1 - Math.sin(t) * 7], [x * 1.4, 12 + (i % 2) * 3, 1 - Math.sin(t) * 10], 1, 0.3, BRONZE_D); } // the collar of spikes behind
  cap(s, [CX, 11, 0], final ? 20 : 17, final ? 11 : 9, { jag: 4, tilt: 2, seed: 961, spots: final ? 12 : 9, blueBack: false });
  return mpaint(s, 963);
}
function msTorso(final) {
  const s = new Shape();
  ellipsoid(s, [CX, 10, 0], [11, 14, 8], BRONZE); // the ornate cuirass
  ellipsoid(s, [CX, 21, 0], [14, 6, 8], BRONZE);
  for (let y = 2; y <= 20; y += 3) for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI - Math.PI; const x = CX + Math.cos(t) * 10, z = 7.6; if (hash(a, y, 0, 965) < 0.5) s.put(r(x), y + r(Math.sin(a * 0.5)), r(z), BRONZE_D); } // filigree
  ellipsoid(s, [CX, 12, 7], [3, 4, 2], ROBE); // a crimson heart-gem
  s.put(-1, 12, 9, GLOW).put(0, 12, 9, GLOW);
  for (const side of [-1, 1]) { ellipsoid(s, [CX + side * 15, 22, 0], [7, 6, 8], BRONZE); for (let k = 0; k < (final ? 6 : 4); k++) capsule(s, [CX + side * 16, 25, -5 + k * 3], [CX + side * (21 + k % 2 * 3), 33 + k % 2 * 3, -6 + k * 3], 1.2, 0.3, BRONZE_D); } // spiked pauldrons
  gthorns(s, CX, 0, final ? 26 : 14, 967);
  for (let y = 26; y >= -40; y--) for (let x = -16; x <= 15; x++) { // the crimson mantle
    const z = -10 - (26 - y) * 0.08;
    if (y < -24 && hash(x >> 1, y >> 1, 0, 969) < (-24 - y) / 16) continue;
    s.put(x, y, r(z), (x + 40) % 6 === 0 ? ROBE_D : ROBE);
  }
  return mpaint(s, 971);
}
function msHips() {
  const s = new Shape();
  for (let y = 4; y >= -44; y--) { // robes to the ground, open at the front over gilt greaves
    const k = (4 - y) / 48, rx = 10 + k * 6, rz = 7 + k * 5;
    for (let x = -18; x <= 18; x++) for (let z = -14; z <= 14; z++) {
      const d = ((x + 0.5) / rx) ** 2 + ((z + 0.5) / rz) ** 2;
      if (d > 1 || d < (y > -40 ? 0.7 : 0)) continue;
      if (z > 3 && Math.abs(x + 0.5) < 4 + k * 3 && y < -6) continue; // the open front
      s.put(x, y, z, (x + 40) % 5 === 0 ? ROBE_D : ROBE);
    }
  }
  tatter(s, -32, -44, 973);
  for (let y = 4; y >= 1; y--) for (let a = 0; a < 60; a++) { const t = (a / 60) * Math.PI * 2; s.put(r(CX + Math.cos(t) * 10.5), y, r(Math.sin(t) * 7.5), BRONZE); } // the girdle
  for (const x of [-5, 4]) { capsule(s, [x, -6, 2], [x, -40, 3], 3.6, 3.2, BRONZE); roundBox(s, [x - 3, -46, -1], [x + 3, -40, 7], 1, BRONZE_D); } // gilt greaves seen through it
  for (let i = 0; i < 4; i++) s.box(-2, -10 - i * 6, 8, 1, -8 - i * 6, 8, BRONZE_D); // a tabard strip
  return mpaint(s, 975);
}
function msArm(seed, len, final) {
  const s = new Shape();
  capsule(s, [CX, 0, -0.5], [CX, -len, -0.5], 4, 3.4, BRONZE);
  for (let y = -3; y > -len; y -= 5) for (let a = 0; a < 30; a++) { const t = (a / 30) * Math.PI * 2; s.put(r(CX + Math.cos(t) * 4.2), y, r(-0.5 + Math.sin(t) * 4.2), BRONZE_D); }
  gthorns(s, CX, -0.5, final ? 8 : 4, seed, 2);
  return mpaint(s, seed);
}
function msHand(seed) {
  const s = new Shape();
  roundBox(s, [-4, -7, -3], [3, 0, 4], 1.4, BRONZE_D);
  for (const x of [-3, -1, 1]) capsule(s, [x, -6, 3], [x, -9, 4], 0.8, 0.4, BRONZE);
  return mpaint(s, seed);
}
export function marshalBody(final = false) {
  const parts = {};
  const leg = () => { const s = new Shape(); s.put(0, 0, 0, ROBE_D); return s; }; // seen under the robe
  parts.hips = { shape: msHips(), pivot: [0, 46, 0] };
  parts.torso = { shape: msTorso(final), pivot: [0, 53, 0], parent: "hips" };
  parts.head = { shape: msHead(final), pivot: [0, 80, 0], parent: "torso" };
  parts.arm_left = { shape: msArm(981, 20, final), pivot: [16, 76, 0], parent: "torso" };
  parts.arm_right = { shape: msArm(982, 20, final), pivot: [-17, 76, 0], parent: "torso" };
  parts.forearm_left = { shape: msArm(983, 18, final), pivot: [16, 56, 0], parent: "arm_left" };
  parts.forearm_right = { shape: msArm(984, 18, final), pivot: [-17, 56, 0], parent: "arm_right" };
  parts.hand_left = { shape: msHand(985), pivot: [16, 38, 0], parent: "forearm_left" };
  parts.hand_right = { shape: msHand(986), pivot: [-17, 38, 0], parent: "forearm_right" };
  parts.leg_left = { shape: leg(), pivot: [5, 46, 0], parent: "hips" };
  parts.leg_right = { shape: leg(), pivot: [-6, 46, 0], parent: "hips" };
  parts.shin_left = { shape: leg(), pivot: [5, 26, 0], parent: "leg_left" };
  parts.shin_right = { shape: leg(), pivot: [-6, 26, 0], parent: "leg_right" };
  return { parts, palette: MARSHAL_PALETTE };
}
// His long-hafted spiked mace (on the grip, y -4.5, pointing +z): a gilt haft wound with crimson,
// a flanged head bristling with spikes, a violet spore-gem at its heart.
function marshalMace() {
  const s = new Shape(), CY = -4.5;
  for (let z = -16; z <= 46; z++) s.box(-1, CY, z, 0, CY + 1, z, z % 6 < 2 ? ROBE : BRONZE_D);
  ellipsoid(s, [CX, CY + 0.5, 52], [6, 6, 7], BRONZE);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, b = (hash(i, 2, 0, 987) - 0.5) * 2.4;
    const dx = Math.cos(a) * Math.cos(b), dy = Math.sin(a) * Math.cos(b), dz = Math.sin(b);
    capsule(s, [CX + dx * 5, CY + 0.5 + dy * 5, 52 + dz * 6], [CX + dx * 11, CY + 0.5 + dy * 11, 52 + dz * 12], 1.3, 0.3, BRONZE_D);
  }
  capsule(s, [CX, CY + 0.5, 58], [CX, CY + 0.5, 66], 1.4, 0.3, BRONZE_D);
  ellipsoid(s, [CX, CY + 0.5, 52], [2, 2, 2], GLOW);
  for (const z of [-17, -18]) s.box(-2, CY - 1, z, 1, CY + 2, z, BRONZE);
  return mpaint(s, 989);
}
// His purple axe for the off hand (on the grip, y -4.5, pointing +z): a dark haft, a broad
// crescent blade of violet chitin with a glowing edge, a gilt collar and a spike at the back.
const AXE_PALETTE = { ...MARSHAL_PALETTE, [BLUE]: "#6a2a9a", [BLUE_D]: "#45186a", [GILL]: "#9a5ad0" };
function marshalAxe() {
  const s = new Shape(), CY = -4.5;
  for (let z = -10; z <= 40; z++) s.box(-1, CY, z, 0, CY + 1, z, z % 7 < 2 ? BRONZE_D : ROBE_D);
  roundBox(s, [-2, CY - 1, 30], [1, CY + 2, 33], 0, BRONZE);
  for (let z = 26; z <= 46; z++) { // the crescent, out to -y
    const t = (z - 36) / 10, reach = 15 * Math.sqrt(Math.max(0, 1 - t * t)) + 2;
    for (let y = 2; y <= reach; y++) {
      const edge = y > reach - 1.5;
      s.box(-1, r(CY - y), z, 0, r(CY - y), z, edge ? GLOW : (y > reach - 4 ? GILL : (hash(y, z, 0, 991) < 0.3 ? BLUE_D : BLUE)));
    }
  }
  capsule(s, [CX, CY, 36], [CX, CY + 8, 38], 1.4, 0.3, BRONZE_D); // the back spike
  capsule(s, [CX, CY + 0.5, 40], [CX, CY + 0.5, 46], 1.2, 0.3, BRONZE_D); // the top spike
  return mpaint(s, 993);
}
export function courtPieces() {
  return {
    weapon_campanero_lantern: { shape: lanternStaff(), part: "hand_right", tag: "weapon", palette: COURT_PALETTE },
    weapon_capitan_maza: { shape: captainMace(), part: "hand_right", tag: "weapon", palette: AGARIC_PALETTE },
    shield_capitan: { shape: captainShield(), part: "hand_left", tag: "weapon", palette: AGARIC_PALETTE },
    weapon_mariscal_maza: { shape: marshalMace(), part: "hand_right", tag: "weapon", palette: MARSHAL_PALETTE },
    weapon_mariscal_hacha: { shape: marshalAxe(), part: "hand_left", tag: "weapon", palette: AXE_PALETTE },
    weapon_reina_cetro: { shape: queenSceptre(), part: "hand_right", tag: "weapon", palette: QUEEN_PALETTE },
  };
}

// --- La Madre Zarza ---------------------------------------------------------------------------
// The forest's matriarch (Plan 9.7, after the reference sheet): a tall dryad of lavender-grey
// bark, a gaunt wooden face with green glowing eyes under a great magenta cap spotted pale, a
// smaller cap on top, and bare gnarled branches rising from behind it like antlers; a trunk of
// ridged bark patched with moss, a long gown of torn bark strips flaring to a jagged hem with
// little mushrooms at its foot; long branch arms with twig fingers, a green orb of spores in
// one hand.
export const BRIAR_PALETTE = {
  ...COURT_PALETTE,
  [CAP]: "#6e3488", [CAP_D]: "#4a205e", [CAP_L]: "#9056aa", [SPOT]: "#ecdce6",
  [ROBE]: "#6e5a66", [ROBE_D]: "#46343f", [ROBE_L]: "#9a8492", [ROOT]: "#4a3a40", [ROOT_D]: "#30242a",
  [STEM]: "#8a7482", [STEM_D]: "#5e4a58", [STEM_L]: "#a8929e",
  [BRONZE]: "#5a4652", [BRONZE_D]: "#3e2e38", [MOSS]: "#6e9a3a", [ROPE]: "#8aae4a", [GLOW]: "#a6ff7a", [GILL]: "#d8b8cc",
};
// Bark: the robe tones in vertical ridges, with patches of moss (and lighter moss, ROPE).
function bark(s, seed, moss = 0.18) {
  for (const v of s.cells.values()) if (v[3] === ROBE || v[3] === ROBE_D || v[3] === ROBE_L) {
    const ridge = (v[0] * 3 + v[2] * 5 + (hash(v[0] >> 1, v[1] >> 3, v[2] >> 1, seed) < 0.5 ? 1 : 0)) % 4;
    const m = hash(v[0] >> 2, v[1] >> 2, v[2] >> 2, seed + 1);
    v[3] = m < moss ? (m < moss * 0.4 ? ROPE : MOSS) : (ridge === 0 ? ROBE_D : (ridge === 2 ? ROBE_L : ROBE));
  }
}
// A bramble: a wavy vine from a to b.
function vine(s, a, b, R, seed, c = ROBE) {
  const n = 6;
  let p = a;
  for (let i = 1; i <= n; i++) {
    const t = i / n, w = i < n ? 1 : 0;
    const q = [a[0] + (b[0] - a[0]) * t + (hash(i, 0, 0, seed) - 0.5) * 3 * w, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + (hash(i, 1, 0, seed) - 0.5) * 3 * w];
    capsule(s, p, q, R, R * 0.85, c);
    p = q;
  }
}
// A gnarled branch that forks as it climbs: from p along dir (normalised inside), `len` long.
function branch(s, p, dir, len, R, depth, seed) {
  const d = Math.hypot(...dir), u = dir.map((x) => x / d);
  const q = [p[0] + u[0] * len + (hash(depth, 0, 0, seed) - 0.5) * 2, p[1] + u[1] * len, p[2] + u[2] * len + (hash(depth, 1, 0, seed) - 0.5) * 2];
  capsule(s, p, q, R, Math.max(0.4, R * 0.65), depth > 1 ? BRONZE : BRONZE_D);
  if (depth <= 0) return;
  for (const side of [-1, 1]) {
    const tw = side * (0.5 + hash(depth, side + 2, 0, seed) * 0.4);
    branch(s, q, [u[0] + tw, u[1] + 0.3, u[2] + tw * 0.4 * side], len * 0.68, R * 0.65, depth - 1, seed + side * 7 + depth);
  }
}
function mzHead() {
  const s = new Shape();
  ellipsoid(s, [CX, 3, 1], [5.5, 8, 5], STEM); // the long wooden face
  for (let y = -4; y <= 9; y++) for (const x of [-4, -1, 2]) s.put(x, y, r(1 + Math.sqrt(Math.max(0, 25 - (x + 0.5) ** 2)) * 0.98), STEM_D); // grain
  for (const x of [-3, 2]) { s.box(x - 1, 5, 5, x + 1, 6, 6, VOID); s.box(x, 5, 6, x, 6, 6, GLOW); } // green glowing eyes
  for (let x = -2; x <= 1; x++) s.put(x, -1, 6, VOID); // a thin mouth
  s.box(-1, 1, 6, 0, 4, 7, STEM_L); // the nose
  // The great cap, magenta with pale spots, and a smaller one on top.
  cap(s, [CX, 9, 0], 14, 8, { seed: 835, spots: 12, blueBack: false });
  cap(s, [CX + 1, 16, -1], 6, 5, { seed: 836, spots: 4, blueBack: false });
  // Branches rising from behind the cap like antlers.
  for (const [x, z, dx, dz, len] of [[-6, -6, -0.7, -0.3, 9], [6, -6, 0.7, -0.3, 9], [-2, -9, -0.25, -0.6, 7], [3, -9, 0.3, -0.6, 7]]) branch(s, [x, 12, z], [dx, 1, dz], len, 1.6, 3, 840 + x * 3 + z);
  for (let i = 0; i < 10; i++) { // moss and roots hanging from under the rim
    const t = (i / 10) * Math.PI * 2, x = CX + Math.cos(t) * 11, z = Math.sin(t) * 11;
    if (z > 3) continue; // keep the face clear
    vine(s, [x, 8, z], [x * 1.05, -2 - hash(i, 2, 0, 831) * 8, z * 1.05], 0.7, 831 + i, i % 2 ? MOSS : ROBE_D);
  }
  return cpaint(s, 839);
}
function mzTorso() {
  const s = new Shape();
  for (let y = -2; y <= 26; y++) { // a tall, lean trunk of bark, broad at the shoulders
    const w = 7 + Math.max(0, y - 18) * 0.6, dz = 5 + Math.max(0, y - 18) * 0.15;
    for (let x = -14; x <= 14; x++) for (let z = -8; z <= 8; z++) if (((x + 0.5) / w) ** 2 + ((z + 0.5) / dz) ** 2 <= 1) s.put(x, y, z, ROBE);
  }
  for (let i = 0; i < 5; i++) vine(s, [CX - 6 + i * 3, 24, 5], [CX + 5 - i * 2.5, -2, 5], 0.9, 841 + i, ROBE_D); // twisting fibres
  ellipsoid(s, [CX, 10, 5], [2.5, 3, 1.5], GLOW); // a heart of spores showing through
  bark(s, 845, 0.22);
  // Shoots of branch at the shoulders.
  for (const [x, dx] of [[-11, -1], [10, 1]]) { branch(s, [x, 25, -2], [dx * 0.6, 1, -0.3], 6, 1.2, 2, 846 + x); }
  return cpaint(s, 847);
}
function mzHips() {
  const s = new Shape();
  const N = 40;
  for (let i = 0; i < N; i++) { // the gown: strips of bark hanging from the waist, flaring
    const t = (i / N) * Math.PI * 2, hem = -40 - r(hash(i, 0, 0, 851) * 7), w = 0.11;
    for (let y = 4; y >= hem; y--) {
      const k = (4 - y) / 48, rx = 8 + k * k * 18, rz = 6 + k * k * 15;
      for (let a = -1; a <= 1; a++) {
        const tt = t + a * w;
        s.put(r(CX + Math.cos(tt) * rx), y, r(Math.sin(tt) * rz), ROBE);
        s.put(r(CX + Math.cos(tt) * (rx - 1)), y, r(Math.sin(tt) * (rz - 1)), ROBE_D);
      }
    }
  }
  for (let y = 4; y >= -8; y--) for (let x = -10; x <= 10; x++) for (let z = -8; z <= 8; z++) if (((x + 0.5) / 8.5) ** 2 + ((z + 0.5) / 6.5) ** 2 <= 1) s.put(x, y, z, ROBE); // the waist
  bark(s, 852, 0.2);
  for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2; capsule(s, [CX + Math.cos(t) * 22, -44, Math.sin(t) * 18], [CX + Math.cos(t) * 29, -47, Math.sin(t) * 24], 1.6, 0.6, ROOT); } // roots at the hem
  for (const [x, z, h, R] of [[18, 12, 5, 3], [-20, 8, 4, 3], [8, -18, 4, 2], [-12, -16, 6, 3], [22, -6, 3, 2]]) sprout(s, [x, -46, z], h, R, 857 + x); // mushrooms at her feet
  return cpaint(s, 859);
}
function mzArm(seed, len) {
  const s = new Shape();
  vine(s, [CX, 0, 0], [CX, -len, 0], 2.6, seed);
  vine(s, [CX + 1.5, 0, 1], [CX - 1, -len, -1], 1.2, seed + 1, ROBE_D);
  bark(s, seed + 2, 0.25);
  branch(s, [CX + 2, -len * 0.4, 0], [1, 0.6, -0.2], 4, 0.8, 1, seed + 3); // a twig sprouting from it
  return cpaint(s, seed);
}
function mzHand(seed, orb) {
  const s = new Shape();
  roundBox(s, [-3, -5, -2], [2, 0, 3], 1, ROBE_D);
  for (const [x, z] of [[-3, 2], [-1, 3], [1, 2], [2, 0]]) { // long twig fingers, curling
    const tip = [x * 1.6, -15, z + 3];
    capsule(s, [x, -4, z], [x * 1.3, -10, z + 2], 0.9, 0.6, BRONZE_D);
    capsule(s, [x * 1.3, -10, z + 2], tip, 0.6, 0.3, BRONZE);
  }
  capsule(s, [-3, -3, -1], [-7, -8, 2], 0.8, 0.4, BRONZE);
  if (orb) { // the orb of spores, held in the curled fingers, with motes around it
    ellipsoid(s, [0, -11, 6], [4.5, 4.5, 4.5], GLOW);
    for (let i = 0; i < 10; i++) { const t = i * 2.4; s.put(r(Math.cos(t) * 7), r(-11 + Math.sin(t * 1.3) * 7), r(6 + Math.sin(t) * 6), GLOW); }
  }
  return cpaint(s, seed);
}
export function zarzaBody() {
  const parts = {};
  const leg = () => { const s = new Shape(); s.put(0, 0, 0, ROBE_D); return s; };
  parts.hips = { shape: mzHips(), pivot: [0, 46, 0] };
  parts.torso = { shape: mzTorso(), pivot: [0, 53, 0], parent: "hips" };
  parts.head = { shape: mzHead(), pivot: [0, 80, 0], parent: "torso" };
  parts.arm_left = { shape: mzArm(861, 22), pivot: [14, 76, 0], parent: "torso" };
  parts.arm_right = { shape: mzArm(864, 22), pivot: [-15, 76, 0], parent: "torso" };
  parts.forearm_left = { shape: mzArm(867, 22), pivot: [14, 54, 0], parent: "arm_left" };
  parts.forearm_right = { shape: mzArm(870, 22), pivot: [-15, 54, 0], parent: "arm_right" };
  parts.hand_left = { shape: mzHand(873, true), pivot: [14, 32, 0], parent: "forearm_left" };
  parts.hand_right = { shape: mzHand(874, false), pivot: [-15, 32, 0], parent: "forearm_right" };
  parts.leg_left = { shape: leg(), pivot: [5, 46, 0], parent: "hips" };
  parts.leg_right = { shape: leg(), pivot: [-6, 46, 0], parent: "hips" };
  parts.shin_left = { shape: leg(), pivot: [5, 26, 0], parent: "leg_left" };
  parts.shin_right = { shape: leg(), pivot: [-6, 26, 0], parent: "leg_right" };
  return { parts, palette: BRIAR_PALETTE };
}
// --- Plan 9.7: Mycathra ---------------------------------------------------------------------
// El Mariscal Esporón, forma definitiva: the same champion, the mycelium breaking through him -
// roots bursting out of the cracked gilt, a larger cap, a green-violet glow where his heart was.
export const MARSHAL_FINAL_PALETTE = { ...MARSHAL_PALETTE, [GLOW]: "#a8ff9a", [ROOT]: "#5a4a3a", [ROOT_D]: "#3a2e24", [MOSS]: "#7aa05a", [GILL]: "#8a4aaa" };
function burst(s, n, [cx, cy, cz], [ry, rr], seed) {
  for (let i = 0; i < n; i++) {
    const a = hash(i, 0, 0, seed) * Math.PI * 2, y = cy + (hash(i, 1, 0, seed) - 0.5) * ry;
    const p0 = [cx + Math.cos(a) * rr * 0.6, y, cz + Math.sin(a) * rr * 0.6];
    const p1 = [cx + Math.cos(a) * (rr + 6 + hash(i, 2, 0, seed) * 6), y + (hash(i, 3, 0, seed) - 0.3) * 8, cz + Math.sin(a) * (rr + 6)];
    capsule(s, p0, p1, 1.6, 0.4, i % 3 ? ROOT : ROOT_D);
    if (i % 4 === 0) s.put(r(p1[0]), r(p1[1]), r(p1[2]), GLOW);
  }
  for (const v of s.cells.values()) if ((v[3] === BRONZE || v[3] === BRONZE_D) && hash(v[0] >> 1, v[1] >> 1, v[2] >> 1, seed + 5) < 0.07) v[3] = GILL; // cracks glowing through
}
export function marshalFinalBody() {
  const b = marshalBody(true);
  burst(b.parts.torso.shape, 22, [CX, 12, 0], [22, 11], 1101);
  burst(b.parts.hips.shape, 16, [CX, -20, 0], [40, 12], 1103);
  for (const p of ["arm_left", "arm_right", "forearm_left", "forearm_right"]) burst(b.parts[p].shape, 4, [CX, -9, 0], [16, 4], 1105 + p.length);
  ellipsoid(b.parts.torso.shape, [CX, 12, 7], [3, 4, 2], GLOW); // the heart-gem now burns green
  const h = b.parts.head.shape;
  for (let i = 0; i < 7; i++) sprout(h, [CX + (hash(i, 0, 0, 1107) - 0.5) * 26, 16 + hash(i, 1, 0, 1107) * 4, (hash(i, 2, 0, 1107) - 0.5) * 22], 3, 2, 1108 + i);
  return { parts: b.parts, palette: MARSHAL_FINAL_PALETTE };
}

// El Guardián de las Mil Raíces: a colossus of braided roots, broad and stooped, moss in its
// joints, a glowing knot of a heart in a cage of roots, a crown of little caps on a faceless head
// with two deep green eyes; legs like trunks, fists like stumps.
export const GUARDIAN_PALETTE = {
  ...COURT_PALETTE,
  [ROBE]: "#5a4632", [ROBE_D]: "#3c2e20", [ROBE_L]: "#76604a", [ROOT]: "#4a3a2a", [ROOT_D]: "#2e241a",
  [BRONZE]: "#8a7a5a", [BRONZE_D]: "#5e5240", [MOSS]: "#5a7a3a", [GLOW]: "#7affc8", [CAP]: "#8a3a6a", [CAP_D]: "#5e2448", [CAP_L]: "#b25a8e",
};
function braid(s, a, b, R, seed, n = 3) {
  for (let k = 0; k < n; k++) {
    const ph = (k / n) * Math.PI * 2, pts = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, w = R * 0.55;
      pts.push([a[0] + (b[0] - a[0]) * t + Math.cos(ph + t * 5) * w, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + Math.sin(ph + t * 5) * w]);
    }
    for (let i = 1; i < pts.length; i++) capsule(s, pts[i - 1], pts[i], R * 0.55, R * 0.55, k === 0 ? ROBE_L : (k === 1 ? ROBE : ROBE_D));
  }
  for (const v of s.cells.values()) if (v[3] === ROBE && hash(v[0] >> 1, v[1] >> 1, v[2] >> 1, seed) < 0.12) v[3] = MOSS;
}
function gdHead() {
  const s = new Shape();
  braid(s, [CX, -2, 0], [CX, 14, 0], 9, 1121, 4);
  ellipsoid(s, [CX, 6, 2], [8, 9, 7], ROBE_D);
  for (const x of [-4, 3]) { s.box(x - 1, 6, 8, x + 1, 8, 9, VOID); s.box(x, 7, 9, x, 7, 9, GLOW); }
  for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; sprout(s, [CX + Math.cos(t) * 7, 13, Math.sin(t) * 6], 2 + (i % 3), 2 + (i % 2), 1122 + i); }
  return cpaint(s, 1129);
}
function gdTorso() {
  const s = new Shape();
  for (let i = 0; i < 7; i++) { const x = CX - 15 + i * 5; braid(s, [x * 0.6, -2, 0], [x * 1.25, 26, (i % 2) * 2 - 1], 6, 1131 + i, 3); }
  ellipsoid(s, [CX, 14, 0], [16, 15, 11], ROBE); // the mass of the chest
  for (const [k, v] of [...s.cells.entries()]) if (v[2] > 6 && Math.hypot(v[0] - CX, v[1] - 14) < 6) s.cells.delete(k); // the cage open over the heart
  ellipsoid(s, [CX, 14, 4], [4.5, 5, 4], GLOW);
  for (let i = 0; i < 6; i++) capsule(s, [CX - 7 + i * 2.8, 8, 9], [CX - 7 + i * 2.8, 20, 9], 1, 1, ROOT_D); // the bars of the cage
  for (const side of [-1, 1]) { ellipsoid(s, [CX + side * 18, 24, 0], [8, 7, 9], ROBE_D); for (let i = 0; i < 3; i++) sprout(s, [CX + side * (16 + i * 3), 30, -4 + i * 4], 3 + i, 3, 1140 + i + side); }
  for (let i = 0; i < 10; i++) { const a = hash(i, 0, 0, 1145) * Math.PI - Math.PI; capsule(s, [CX + Math.cos(a) * 12, 18 + i, -8], [CX + Math.cos(a) * 18, 30 + i * 1.5, -16], 1.2, 0.4, ROOT); } // roots trailing up its back
  return cpaint(s, 1149);
}
function gdHips() {
  const s = new Shape();
  ellipsoid(s, [CX, 0, 0], [14, 8, 10], ROBE);
  braid(s, [CX - 12, 2, 0], [CX + 12, 2, 0], 6, 1151, 3);
  return cpaint(s, 1153);
}
function gdLimb(len, R, seed) {
  const s = new Shape();
  braid(s, [CX, 0, 0], [CX, -len, 0], R, seed, 3);
  for (let i = 0; i < 4; i++) {
    const y = -hash(i, 0, 0, seed) * len;
    capsule(s, [CX, y, 0], [CX + (hash(i, 1, 0, seed) - 0.5) * R * 3, y - 6, (hash(i, 2, 0, seed) - 0.5) * R * 3], 0.9, 0.3, ROOT);
  }
  return cpaint(s, seed);
}
function gdFist(seed) {
  const s = new Shape();
  ellipsoid(s, [CX, -5, 0], [7, 7, 7], ROBE_D);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; capsule(s, [CX + Math.cos(a) * 5, -9, Math.sin(a) * 5], [CX + Math.cos(a) * 8, -15, Math.sin(a) * 8], 1.6, 0.5, ROOT); }
  return cpaint(s, seed);
}
function gdFoot(seed) {
  const s = new Shape();
  braid(s, [CX, 0, 0], [CX, -22, 0], 8, seed, 3);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; capsule(s, [CX, -20, 0], [CX + Math.cos(a) * 10, -27, Math.sin(a) * 10 + 2], 2, 0.8, ROOT); }
  return cpaint(s, seed);
}
export function guardianBody() {
  const parts = {};
  parts.hips = { shape: gdHips(), pivot: [0, 46, 0] };
  parts.torso = { shape: gdTorso(), pivot: [0, 50, 0], parent: "hips" };
  parts.head = { shape: gdHead(), pivot: [0, 78, 4], parent: "torso" };
  parts.arm_left = { shape: gdLimb(22, 8, 1161), pivot: [22, 74, 0], parent: "torso" };
  parts.arm_right = { shape: gdLimb(22, 8, 1162), pivot: [-23, 74, 0], parent: "torso" };
  parts.forearm_left = { shape: gdLimb(22, 9, 1163), pivot: [22, 52, 0], parent: "arm_left" };
  parts.forearm_right = { shape: gdLimb(22, 9, 1164), pivot: [-23, 52, 0], parent: "arm_right" };
  parts.hand_left = { shape: gdFist(1165), pivot: [22, 30, 0], parent: "forearm_left" };
  parts.hand_right = { shape: gdFist(1166), pivot: [-23, 30, 0], parent: "forearm_right" };
  parts.leg_left = { shape: gdLimb(22, 9, 1167), pivot: [8, 44, 0], parent: "hips" };
  parts.leg_right = { shape: gdLimb(22, 9, 1168), pivot: [-9, 44, 0], parent: "hips" };
  parts.shin_left = { shape: gdFoot(1169), pivot: [8, 24, 0], parent: "leg_left" };
  parts.shin_right = { shape: gdFoot(1170), pivot: [-9, 24, 0], parent: "leg_right" };
  return { parts, palette: GUARDIAN_PALETTE };
}

// La Reina Micelia: the sovereign of all her kind, plain at a glance - the greatest cap of any of
// them, tiered like a crown and ringed with upright gilt spires each tipped with light; behind her
// head a radiant halo of gills; a pale serene face with violet eyes; a gilt collar and a spore-jewel;
// great gill-fan mantles at the shoulders; a gown of violet pleats hemmed in gold, and a royal
// train down her back; long open sleeves.
export const QUEEN_PALETTE = {
  ...COURT_PALETTE,
  [CAP]: "#9a2a7e", [CAP_D]: "#641a54", [CAP_L]: "#c652aa", [SPOT]: "#f8e4f4",
  [ROBE]: "#4e2c82", [ROBE_D]: "#321a5a", [ROBE_L]: "#7048a8", [BRONZE]: "#e2be64", [BRONZE_D]: "#a8823a",
  [STEM]: "#ece2da", [STEM_D]: "#c0aea8", [STEM_L]: "#faf4ee", [GLOW]: "#e8b4ff", [GILL]: "#e6b8f4",
};
function qnHead() {
  const s = new Shape();
  ellipsoid(s, [CX, 5, 1], [5.5, 7.5, 5.5], STEM); // a serene pale face
  for (const x of [-3, 2]) { s.box(x - 1, 6, 5, x + 1, 6, 6, VOID); s.box(x, 6, 6, x, 6, 6, GLOW); }
  for (let x = -2; x <= 1; x++) s.put(x, 1, 6, CAP_D); // the lips
  s.box(-1, 10, 6, 0, 11, 6, GLOW); // a jewel on the brow
  for (let a = 0; a < 90; a++) { const t = (a / 90) * Math.PI * 2; s.put(r(CX + Math.cos(t) * 6), 9, r(1 + Math.sin(t) * 6), BRONZE); } // a gilt circlet
  // The halo: a great disc of radiating gills standing behind her head.
  for (let a = 0; a < 48; a++) {
    const t = (a / 48) * Math.PI * 2;
    for (let d = 9; d <= 30; d++) { const x = CX + Math.cos(t) * d, y = 12 + Math.sin(t) * d; if (y < -2) continue; s.put(r(x), r(y), -8, d > 28 ? BRONZE : (a % 2 ? GILL : ROBE_L)); if (d > 26 && a % 4 === 0) s.put(r(x), r(y), -7, GLOW); }
  }
  // The crown-cap in two tiers, the widest of all her kind.
  cap(s, [CX, 12, 0], 26, 9, { seed: 1181, spots: 16, blueBack: false });
  cap(s, [CX, 20, 0], 15, 8, { seed: 1183, spots: 8, blueBack: false });
  for (let a = 0; a < 140; a++) { const t = (a / 140) * Math.PI * 2; s.put(r(CX + Math.cos(t) * 15.5), 20, r(Math.sin(t) * 15.5), BRONZE).put(r(CX + Math.cos(t) * 26.5), 11, r(Math.sin(t) * 26.5), BRONZE_D); } // gilt bands at the rims
  // The crown: upright gilt spires round the upper tier, each tipped with a glowing pearl.
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2, x = CX + Math.cos(t) * 11, z = Math.sin(t) * 11, hgt = i % 2 ? 9 : 14;
    capsule(s, [x, 24, z], [x * 1.15, 26 + hgt, z * 1.15], 1.4, 0.6, BRONZE);
    ellipsoid(s, [x * 1.15, 27 + hgt, z * 1.15], [1.6, 1.6, 1.6], GLOW);
  }
  capsule(s, [CX, 27, 0], [CX, 44, 0], 1.8, 0.8, BRONZE); ellipsoid(s, [CX, 46, 0], [3, 3, 3], GLOW); // the high spire
  for (let y = -4; y <= 4; y++) for (let a = 0; a < 70; a++) { // the high collar of gills behind
    const t = (a / 70) * Math.PI * 2, R = 8 + (y + 4) * 0.7;
    if (Math.sin(t) < 0.3) s.put(r(CX + Math.cos(t) * R), y, r(1 + Math.sin(t) * R), a % 3 ? GILL : BRONZE);
  }
  for (const v of s.cells.values()) if (v[3] === SPOT && hash(v[0], v[1], v[2], 1191) < 0.4) v[3] = GLOW;
  return cpaint(s, 1193);
}
function qnTorso() {
  const s = new Shape();
  ellipsoid(s, [CX, 10, 0], [8, 12, 6], ROBE); // a slender bodice
  ellipsoid(s, [CX, 20, 0], [11, 5, 6], ROBE_L);
  for (let y = 2; y <= 22; y++) { const c = y % 3 ? BRONZE : GLOW; s.put(-1, y, 6, c).put(0, y, 6, c); } // a line of light
  for (let a = 0; a < 70; a++) { const t = (a / 70) * Math.PI * 2; for (let y = 21; y <= 24; y++) s.put(r(CX + Math.cos(t) * (11 - (y - 21))), y, r(Math.sin(t) * 6.5), BRONZE); } // the gilt collar
  ellipsoid(s, [CX, 14, 5], [3.5, 3.5, 2], GLOW); // the spore-jewel
  for (let a = 0; a < 30; a++) { const t = (a / 30) * Math.PI * 2; s.put(r(CX + Math.cos(t) * 4.5), r(14 + Math.sin(t) * 4.5), 6, BRONZE); }
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) { // great gill-fan mantles at the shoulders
    const t = (i / 8) * Math.PI * 0.9;
    capsule(s, [CX + side * 9, 22, -3], [CX + side * (10 + Math.cos(t) * 14), 22 + Math.sin(t) * 14, -5], 1.2, 0.5, i % 2 ? GILL : BRONZE);
  }
  // The royal train from her shoulders down her back and far along the ground behind her.
  for (let y = 22; y >= -46; y--) for (let x = -14; x <= 13; x++) {
    const back = -8 - Math.max(0, -10 - y) * 0.15, w = 12 + (22 - y) * 0.12;
    if (Math.abs(x + 0.5) > w) continue;
    const edge = Math.abs(x + 0.5) > w - 1.5;
    s.put(x, y, r(back), edge ? BRONZE : ((x + 40) % 5 === 0 ? ROBE_D : (hash(x >> 1, y >> 2, 0, 1197) < 0.06 ? GLOW : ROBE)));
  }
  return cpaint(s, 1195);
}
function qnHips() {
  const s = new Shape();
  for (let y = 4; y >= -44; y--) { // the gown of gill-pleats, wide at the hem
    const k = (4 - y) / 48, rx = 8 + k * k * 18, rz = 6 + k * k * 14;
    for (let x = -28; x <= 28; x++) for (let z = -24; z <= 22; z++) {
      const d = ((x + 0.5) / rx) ** 2 + ((z + 0.5) / rz) ** 2;
      if (d > 1 || d < (y > -40 ? 0.7 : 0)) continue;
      const pleat = Math.round(Math.atan2(z, x) * 9);
      s.put(x, y, z, y < -40 ? BRONZE : (pleat % 2 ? ROBE : (hash(x, y >> 2, z, 1201) < 0.15 ? GLOW : ROBE_D)));
    }
  }
  for (let i = 0; i < 12; i++) { // gilt seams down the pleats
    const t = (i / 12) * Math.PI * 2;
    for (let y = -2; y >= -40; y--) { const k = (4 - y) / 48; s.put(r(CX + Math.cos(t) * (8 + k * k * 18)), y, r(Math.sin(t) * (6 + k * k * 14)), i % 2 ? BRONZE : GILL); }
  }
  for (let y = 4; y >= 1; y--) for (let a = 0; a < 60; a++) { const t = (a / 60) * Math.PI * 2; s.put(r(CX + Math.cos(t) * 8.5), y, r(Math.sin(t) * 6.5), BRONZE); }
  return cpaint(s, 1203);
}
function qnArm(seed, len, sleeve) {
  const s = new Shape();
  capsule(s, [CX, 0, 0], [CX, -len, 0], 2.8, sleeve ? 4.5 : 2.4, sleeve ? ROBE_L : ROBE);
  if (sleeve) for (let y = -len + 2; y > -len - 10; y--) for (let a = 0; a < 40; a++) { // a long open sleeve
    const t = (a / 40) * Math.PI * 2, R = 5 + (-len + 2 - y) * 0.3;
    s.put(r(CX + Math.cos(t) * R), y, r(Math.sin(t) * R - (-len - y) * 0.3), a % 4 ? ROBE_L : GILL);
  }
  return cpaint(s, seed);
}
function qnHand(seed) {
  const s = new Shape();
  roundBox(s, [-2, -5, -2], [1, 0, 2], 1, STEM);
  for (const x of [-2, -1, 0, 1]) capsule(s, [x, -4, 1], [x * 1.2, -9, 2], 0.6, 0.4, STEM_L);
  return cpaint(s, seed);
}
export function queenBody() {
  const parts = {};
  const leg = () => { const s = new Shape(); s.put(0, 0, 0, ROBE_D); return s; };
  parts.hips = { shape: qnHips(), pivot: [0, 46, 0] };
  parts.torso = { shape: qnTorso(), pivot: [0, 53, 0], parent: "hips" };
  parts.head = { shape: qnHead(), pivot: [0, 79, 0], parent: "torso" };
  parts.arm_left = { shape: qnArm(1211, 20, false), pivot: [11, 75, 0], parent: "torso" };
  parts.arm_right = { shape: qnArm(1212, 20, false), pivot: [-12, 75, 0], parent: "torso" };
  parts.forearm_left = { shape: qnArm(1213, 18, true), pivot: [11, 55, 0], parent: "arm_left" };
  parts.forearm_right = { shape: qnArm(1214, 18, true), pivot: [-12, 55, 0], parent: "arm_right" };
  parts.hand_left = { shape: qnHand(1215), pivot: [11, 37, 0], parent: "forearm_left" };
  parts.hand_right = { shape: qnHand(1216), pivot: [-12, 37, 0], parent: "forearm_right" };
  parts.leg_left = { shape: leg(), pivot: [5, 46, 0], parent: "hips" };
  parts.leg_right = { shape: leg(), pivot: [-6, 46, 0], parent: "hips" };
  parts.shin_left = { shape: leg(), pivot: [5, 26, 0], parent: "leg_left" };
  parts.shin_right = { shape: leg(), pivot: [-6, 26, 0], parent: "leg_right" };
  return { parts, palette: QUEEN_PALETTE };
}
// Her sceptre (on the grip, y -4.5, pointing +z): a pale twisting stem crowned by an orb of
// glowing spores in a cage of gills.
function queenSceptre() {
  const s = new Shape(), CY = -4.5;
  for (let z = -14; z <= 50; z++) { const w = Math.sin(z * 0.3) * 0.8; s.box(r(-1 + w), CY, z, r(w), CY + 1, z, z % 9 < 2 ? BRONZE_D : STEM); }
  ellipsoid(s, [CX, CY + 0.5, 58], [5, 5, 5], GLOW);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, p = [CX + Math.cos(a) * 7, CY + 0.5 + Math.sin(a) * 7, 58];
    capsule(s, [CX, CY + 0.5, 50], p, 0.8, 0.8, GILL);
    capsule(s, p, [CX, CY + 0.5, 67], 0.8, 0.5, BRONZE);
  }
  return cpaint(s, 1221);
}

void CAP_L; void SPOT; void BLUE; void BLUE_D; void GILL; void EYE; void IRON; void MOSS; void cylinder; void ROOT_D;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const outDir = process.argv[2] ?? "assets/characters/vox_fungal", res = "res://assets/characters/vox_fungal";
  writeRig("campanero_hueco", campaneroBody, outDir, res);
  writeRig("madre_zarza", zarzaBody, outDir, res);
  writeRig("capitan_agarico", agaricBody, outDir, res);
  writeRig("mariscal_esporon", () => marshalBody(false), outDir, res);
  writeRig("mariscal_definitivo", marshalFinalBody, outDir, res);
  writeRig("guardian_raices", guardianBody, outDir, res);
  writeRig("reina_micelia", queenBody, outDir, res);
}
