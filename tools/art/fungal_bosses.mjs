// The named bosses of «El Reino Bajo la Espora» (Plan 9.4), from the user's reference sheets:
// the court of Mycathra in its own palette (wine-red and magenta caps with pale spots, purple
// robes, bronze, glowing eyes). Same parts as the human, so every animation works.
//   El Campanero Hueco: a hooded bell-ringer under a tattered magenta cap, two yellow eyes in
//   the dark of the hood, a long ragged purple robe (no legs seen), a small bell at the chest,
//   bony stem hands; he carries a crooked staff with a lantern hanging from its hook.
//   La Madre Zarza (Plan 9.5): the forest matriarch of brambles, rooted in a thorny skirt.
//   El Capitán Agárico (Plan 9.5): Vhalor's fallen captain in rusted plate, a red agaric through his helm.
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
// Vhalor's fallen captain: rusted plate of the kingdom with its gilt trim, a torn wine-red cape,
// the mycelium seeping pale out of every joint; a great red agaric with white spots has burst
// through his helm, the visor's slit glowing. He still carries his greatsword, overgrown.
export const AGARIC_PALETTE = {
  ...COURT_PALETTE,
  [CAP]: "#b8302a", [CAP_D]: "#80201c", [CAP_L]: "#d8483a", [SPOT]: "#f2ece0",
  [IRON]: "#7c7e82", [IRON_D]: "#4e5054", [MOSS]: "#8a5a3a",
  [ROBE]: "#5a1a22", [ROBE_D]: "#3a1016", [ROBE_L]: "#7a2a30", [GLOW]: "#ffb04a",
};
const AMATS = { ...MATS, [IRON]: [IRON, IRON_D, IRON] };
function apaint(s, seed) {
  const idxs = [], map = {};
  for (const [m, t] of Object.entries(AMATS).map(([k, v]) => [Number(k), v])) {
    tone(s, m, t, seed + m, [0.72, 0.2, 0.08]);
    for (const i of t) { if (!idxs.includes(i)) idxs.push(i); map[i] = { light: t[2], shade: t[1] }; }
  }
  return shadeByFacing(s, idxs, map);
}
// Rust and mycelium on plate: some iron turns rust (MOSS here) and some pale stem.
function weather(s, seed) {
  for (const v of s.cells.values()) if (v[3] === IRON || v[3] === IRON_D) {
    const h = hash(v[0] >> 2, v[1] >> 2, v[2] >> 2, seed);
    if (h < 0.06) v[3] = MOSS; else if (h > 0.97) v[3] = STEM;
  }
}
function caHead() {
  const s = new Shape();
  roundBox(s, [-7, -2, -6], [6, 12, 7], 3, IRON); // the helm
  for (let x = -5; x <= 4; x++) s.put(x, 6, 7, x === -3 || x === 2 ? GLOW : VOID); // the visor slit
  for (let y = 0; y <= 4; y++) s.put(-1, y, 7, IRON_D).put(0, y, 7, IRON_D); // nasal
  for (let x = -7; x <= 6; x++) s.put(x, 9, 7, BRONZE); // gilt brow band
  weather(s, 881);
  for (let y = 10; y <= 15; y++) { const rr = 3 - (y - 10) * 0.2; for (let a = 0; a < 24; a++) { const t = (a / 24) * Math.PI * 2; s.put(r(CX + Math.cos(t) * rr), y, r(Math.sin(t) * rr), STEM); } } // the stem bursting out
  cap(s, [CX, 15, 0], 15, 9, { jag: 1, seed: 883, spots: 12, blueBack: false });
  return apaint(s, 885);
}
function caTorso() {
  const s = new Shape();
  ellipsoid(s, [CX, 10, 0], [12, 13, 8], IRON); // breastplate
  ellipsoid(s, [CX, 22, 0], [15, 7, 9], IRON);
  for (const x of [-15, 14]) { ellipsoid(s, [x, 24, 0], [6, 5, 7], IRON_D); for (let k = 0; k < 3; k++) s.box(x - 5, 22 - k * 3, -6, x + 5, 22 - k * 3, 6, BRONZE_D); } // pauldrons
  for (let y = 6; y <= 18; y++) s.put(-1, y, 8, BRONZE).put(0, y, 8, BRONZE); // the gilt emblem
  for (let x = -4; x <= 3; x++) s.put(x, 14, 8, BRONZE);
  weather(s, 887);
  for (let y = 26; y >= -30; y--) for (let x = -14; x <= 13; x++) { // the cape, torn
    const z = -9 - (26 - y) * 0.06;
    if (y < -18 && hash(x >> 1, y >> 1, 0, 889) < (-18 - y) / 14) continue;
    s.put(x, y, r(z), (x + 40) % 5 === 0 ? ROBE_D : ROBE);
  }
  for (const [x, y, z, h, R] of [[11, 28, -2, 3, 3], [-12, 27, 3, 2, 2]]) sprout(s, [x, y, z], h, R, 891 + x);
  return apaint(s, 893);
}
function caHips() {
  const s = new Shape();
  ellipsoid(s, [CX, 4, 0], [10, 5, 7], IRON);
  for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2, cx = r(CX + Math.cos(t) * 9), cz = r(Math.sin(t) * 7); roundBox(s, [cx - 3, -10, cz - 2], [cx + 3, 2, cz + 2], 1, i % 2 ? IRON_D : IRON); } // tassets
  for (let a = 0; a < 60; a++) { const t = (a / 60) * Math.PI * 2; s.put(r(CX + Math.cos(t) * 10.5), 4, r(Math.sin(t) * 7.5), BRONZE_D); }
  weather(s, 895);
  return apaint(s, 895);
}
function caLimb(len, ra, rb, seed) {
  const s = new Shape();
  capsule(s, [CX, 0, -0.5], [CX, -len, -0.5], ra, rb, IRON);
  for (let a = 0; a < 30; a++) { const t = (a / 30) * Math.PI * 2; s.put(r(CX + Math.cos(t) * (ra + 0.6)), -2, r(-0.5 + Math.sin(t) * (ra + 0.6)), STEM); } // the mycelium at the joint
  weather(s, seed);
  return apaint(s, seed);
}
function caHand(seed) {
  const s = new Shape();
  roundBox(s, [-4, -8, -3], [3, 0, 4], 1.6, IRON_D); // gauntlet
  weather(s, seed);
  return apaint(s, seed);
}
function caShin(seed) {
  const s = new Shape();
  capsule(s, [0, 0, 0], [0, -20, 0], 5, 4.4, IRON);
  roundBox(s, [-5, -26, -4], [4, -20, 8], 1.5, IRON_D); // sabaton
  for (let i = 0; i < 4; i++) { const t = (i / 4) * Math.PI * 2 + 0.7; capsule(s, [0, -24, 0], [Math.cos(t) * 8, -26, Math.sin(t) * 7], 1.2, 0.5, STEM); }
  weather(s, seed);
  return apaint(s, seed);
}
export function agaricBody() {
  const parts = {};
  parts.hips = { shape: caHips(), pivot: [0, 46, 0] };
  parts.torso = { shape: caTorso(), pivot: [0, 53, 0], parent: "hips" };
  parts.head = { shape: caHead(), pivot: [0, 81, 0], parent: "torso" };
  parts.arm_left = { shape: caLimb(20, 4.6, 4, 901), pivot: [18, 76, 0], parent: "torso" };
  parts.arm_right = { shape: caLimb(20, 4.6, 4, 902), pivot: [-19, 76, 0], parent: "torso" };
  parts.forearm_left = { shape: caLimb(18, 4.2, 3.8, 903), pivot: [18, 56, 0], parent: "arm_left" };
  parts.forearm_right = { shape: caLimb(18, 4.2, 3.8, 904), pivot: [-19, 56, 0], parent: "arm_right" };
  parts.hand_left = { shape: caHand(905), pivot: [18, 38, 0], parent: "forearm_left" };
  parts.hand_right = { shape: caHand(906), pivot: [-19, 38, 0], parent: "forearm_right" };
  parts.leg_left = { shape: caLimb(19, 5.4, 4.8, 907), pivot: [6, 46, 0], parent: "hips" };
  parts.leg_right = { shape: caLimb(19, 5.4, 4.8, 908), pivot: [-7, 46, 0], parent: "hips" };
  parts.shin_left = { shape: caShin(909), pivot: [6, 26, 0], parent: "leg_left" };
  parts.shin_right = { shape: caShin(910), pivot: [-7, 26, 0], parent: "leg_right" };
  return { parts, palette: AGARIC_PALETTE };
}
// His greatsword (on the grip, y -4.5, pointing +z): a long blade gone dull, the mycelium
// wrapping it, a gilt crossguard and a small red cap sprouting near the tip.
function captainSword() {
  const s = new Shape(), CY = -4.5;
  for (let z = -12; z <= 2; z++) s.box(-1, CY, z, 0, CY, z, z % 3 ? WOOD_D : BRONZE_D); // the grip
  roundBox(s, [-2, CY - 1, -14], [1, CY + 1, -12], 0, BRONZE);
  s.box(-8, CY - 1, 3, 7, CY + 1, 5, BRONZE); // the crossguard
  for (let z = 6; z <= 62; z++) { const w = z > 54 ? Math.max(0, (62 - z) / 2.6) : 3; s.box(r(CX - w), CY, z, r(CX + w), CY, z, IRON); }
  for (let z = 8; z <= 50; z++) { const t = z / 3.2; s.put(r(CX + Math.cos(t) * 3.6), r(CY + Math.sin(t) * 1.6), z, STEM); } // mycelium wrapping it
  sprout(s, [CX + 3, CY + 1, 46], 2, 2.5, 911);
  weather(s, 913);
  return apaint(s, 913);
}
export function courtPieces() {
  return {
    weapon_campanero_lantern: { shape: lanternStaff(), part: "hand_right", tag: "weapon", palette: COURT_PALETTE },
    weapon_capitan_espada: { shape: captainSword(), part: "hand_right", tag: "weapon", palette: AGARIC_PALETTE },
  };
}

// --- La Madre Zarza ---------------------------------------------------------------------------
// The forest's matriarch: a gaunt pale face under a crown of thorns and violet caps, long moss
// hanging like hair, a bodice and a great skirt of woven brambles rooted in the ground (no legs
// seen), long thorny arms ending in claws. Violet eyes; the thorns pale.
export const BRIAR_PALETTE = {
  ...COURT_PALETTE,
  [CAP]: "#6a3a8a", [CAP_D]: "#4a2866", [CAP_L]: "#8e5ab0", [SPOT]: "#d8c8e8",
  [ROBE]: "#3a4a2a", [ROBE_D]: "#26321c", [ROBE_L]: "#52643a", [ROOT]: "#4a3a2c", [ROOT_D]: "#30261c",
  [BRONZE]: "#c8b896", [BRONZE_D]: "#9a8a6a", [MOSS]: "#5e7a3e", [ROPE]: "#6a5a3a", [GLOW]: "#c88aff",
};
// Thorns: short pale spikes out of a shape's surface, pointing away from (cx, cz).
function thorns(s, cx, cz, n, seed, len = 2) {
  const cells = [...s.cells.values()].filter((v) => v[3] === ROBE || v[3] === ROBE_D || v[3] === ROBE_L);
  for (let i = 0; i < n && cells.length; i++) {
    const v = cells[Math.floor(hash(i, 3, 0, seed) * cells.length)];
    const dx = v[0] - cx, dz = v[2] - cz, d = Math.hypot(dx, dz) || 1;
    for (let k = 1; k <= len; k++) s.put(r(v[0] + (dx / d) * k), v[1] + (k > 1 ? 1 : 0), r(v[2] + (dz / d) * k), k === len ? BRONZE : BRONZE_D);
  }
}
// A bramble: a wavy vine from a to b.
function vine(s, a, b, R, seed, c = ROBE) {
  const n = 6;
  let p = a;
  for (let i = 1; i <= n; i++) {
    const t = i / n, w = i < n ? 1 : 0;
    const q = [a[0] + (b[0] - a[0]) * t + (hash(i, 0, 0, seed) - 0.5) * 3 * w, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + (hash(i, 1, 0, seed) - 0.5) * 3 * w];
    capsule(s, p, q, R, R, i % 2 ? c : ROBE_D);
    p = q;
  }
}
function mzHead() {
  const s = new Shape();
  ellipsoid(s, [CX, 6, 0], [6, 8, 6], STEM); // the gaunt face
  for (const x of [-4, 3]) { s.box(x - 1, 6, 5, x + 1, 8, 6, VOID); s.box(x, 7, 6, x, 7, 6, GLOW); } // hollow eyes
  for (let x = -3; x <= 2; x++) s.put(x, 1, 6, VOID); // a thin mouth
  for (let x = -2; x <= 1; x++) s.put(x, 4, 7, STEM_D); // the nose
  ellipsoid(s, [CX, 9, -2], [7, 7, 6], ROBE_D); // the woven cowl over the back of the head
  for (let i = 0; i < 14; i++) { // moss hanging like hair
    const t = (i / 14) * Math.PI * 1.4 + Math.PI * 0.8, x = CX + Math.cos(t) * 6.5, z = -1 + Math.sin(t) * 6.5;
    vine(s, [x, 10, z], [x * 1.3, -14 - hash(i, 2, 0, 831) * 12, z * 1.3 - 2], 0.9, 831 + i, i % 3 ? MOSS : ROBE_L);
  }
  for (let i = 0; i < 9; i++) { // the crown of thorns
    const t = (i / 9) * Math.PI * 2, x = CX + Math.cos(t) * 6, z = Math.sin(t) * 6;
    capsule(s, [x, 13, z], [x * 1.4, 21 + hash(i, 0, 0, 833) * 4, z * 1.4], 1, 0.3, i % 2 ? BRONZE : BRONZE_D);
  }
  cap(s, [CX - 4, 15, -2], 6, 4, { jag: 1, seed: 835, spots: 3, blueBack: false });
  cap(s, [CX + 4, 17, 1], 4, 3, { seed: 836, spots: 2, blueBack: false });
  cap(s, [CX + 1, 19, -4], 3, 3, { seed: 837, spots: 1, blueBack: false });
  return cpaint(s, 839);
}
function mzTorso() {
  const s = new Shape();
  ellipsoid(s, [CX, 9, 0], [8, 12, 6], ROBE); // a gaunt woven bodice
  ellipsoid(s, [CX, 20, 0], [12, 6, 7], ROBE);
  ellipsoid(s, [CX, 14, 3], [4, 6, 3], STEM); // the pale breastbone showing through
  for (let i = 0; i < 6; i++) vine(s, [CX - 9 + i * 3.6, 24, 6], [CX + 9 - i * 3.6, 0, 6], 1, 841 + i, i % 2 ? ROBE_L : ROBE_D); // woven across
  for (const [x, y, z, h, R] of [[-11, 25, -2, 4, 4], [10, 26, -3, 5, 4], [-6, 25, -6, 3, 2]]) sprout(s, [x, y, z], h, R, 843 + x);
  thorns(s, CX, 0, 30, 845);
  return cpaint(s, 847);
}
function mzHips() {
  const s = new Shape();
  for (let y = 4; y >= -44; y--) { // the skirt of brambles flaring to the ground
    const k = (4 - y) / 48, rx = 9 + k * k * 14, rz = 7 + k * k * 12;
    for (let x = -24; x <= 24; x++) for (let z = -20; z <= 20; z++) {
      const d = ((x + 0.5) / rx) ** 2 + ((z + 0.5) / rz) ** 2;
      if (d <= 1 && d >= (y > -40 ? 0.68 : 0)) s.put(x, y, z, hash(x >> 1, y >> 2, z >> 1, 851) < 0.3 ? ROBE_D : (hash(x, y, z, 852) < 0.1 ? MOSS : ROBE));
    }
  }
  for (let i = 0; i < 14; i++) { // brambles twisting down it
    const t = (i / 14) * Math.PI * 2;
    vine(s, [CX + Math.cos(t) * 9, 2, Math.sin(t) * 7], [CX + Math.cos(t + 0.6) * 24, -44, Math.sin(t + 0.6) * 20], 1.3, 853 + i, ROBE_L);
  }
  for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; capsule(s, [CX + Math.cos(t) * 20, -42, Math.sin(t) * 16], [CX + Math.cos(t) * 30, -46, Math.sin(t) * 25], 1.8, 0.7, ROOT); } // roots into the ground
  thorns(s, CX, 0, 90, 855, 3);
  for (const [x, z] of [[14, 10], [-16, 6], [6, -14], [-10, -12]]) sprout(s, [x, -40, z], 4, 3, 857 + x);
  return cpaint(s, 859);
}
function mzArm(seed, len) {
  const s = new Shape();
  vine(s, [CX, 0, 0], [CX, -len, 0], 2.4, seed);
  vine(s, [CX + 1.5, 0, 1], [CX - 1, -len, -1], 1.2, seed + 1, ROBE_L);
  thorns(s, CX, 0, 12, seed + 2);
  return cpaint(s, seed);
}
function mzHand(seed) {
  const s = new Shape();
  roundBox(s, [-3, -5, -2], [2, 0, 3], 1, STEM_D);
  for (const x of [-3, -1, 1]) capsule(s, [x, -4, 2], [x * 1.3, -14, 6], 0.9, 0.3, BRONZE); // long thorn claws
  capsule(s, [2, -3, 0], [4, -9, 4], 0.8, 0.3, BRONZE);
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
  parts.hand_left = { shape: mzHand(873), pivot: [14, 32, 0], parent: "forearm_left" };
  parts.hand_right = { shape: mzHand(874), pivot: [-15, 32, 0], parent: "forearm_right" };
  parts.leg_left = { shape: leg(), pivot: [5, 46, 0], parent: "hips" };
  parts.leg_right = { shape: leg(), pivot: [-6, 46, 0], parent: "hips" };
  parts.shin_left = { shape: leg(), pivot: [5, 26, 0], parent: "leg_left" };
  parts.shin_right = { shape: leg(), pivot: [-6, 26, 0], parent: "leg_right" };
  return { parts, palette: BRIAR_PALETTE };
}
void CAP_L; void SPOT; void BLUE; void BLUE_D; void GILL; void EYE; void IRON; void MOSS; void cylinder; void ROOT_D;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const outDir = process.argv[2] ?? "assets/characters/vox_fungal", res = "res://assets/characters/vox_fungal";
  writeRig("campanero_hueco", campaneroBody, outDir, res);
  writeRig("madre_zarza", zarzaBody, outDir, res);
  writeRig("capitan_agarico", agaricBody, outDir, res);
}
