// The fungal host (Plan 9.4), from the user's sketches (a sad little mushroom on legs, Lv 1;
// a grotesque jagged cap over a maw of fangs on writhing roots, Lv 4): red caps with pale
// spots bleeding into blue, pale bluish stems, green roots.
//   Beasts (BeastRig, 2.5 cm voxels): the sproutling (setilla) on two legs, the sporer
//   (esporero) and the fungal maw (fauce) rooted in the ground.
//   Humanoids (HumanRig bodies, same parts as the human): the myconid warrior and shaman, and
//   the mycelial colossus (an elite), plus their weapons as v2 pieces.
//   node tools/art/fungal.mjs assets/characters/vox_fungal
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { Shape, GLOW, write } from "./vox.mjs";
import { ellipsoid, capsule, cylinder, roundBox, tone, shadeByFacing } from "./sculpt.mjs";

export const F = {
  CAP: 100, CAP_D: 101, CAP_L: 102, SPOT: 103, STEM: 104, STEM_D: 105, STEM_L: 106, BLUE: 107, BLUE_D: 108,
  ROOT: 109, ROOT_D: 110, GILL: 111, EYE: 112, TEETH: 113, MOUTH: 114, WOOD: 115, WOOD_D: 116, BONE: 117,
  IRON: 118, IRON_D: 119, MOSS: 120,
};
const { CAP, CAP_D, CAP_L, SPOT, STEM, STEM_D, STEM_L, BLUE, BLUE_D, ROOT, ROOT_D, GILL, EYE, TEETH, MOUTH, WOOD, WOOD_D, BONE, IRON, IRON_D, MOSS } = F;
export const FUNGAL_PALETTE = {
  [CAP]: "#b8402e", [CAP_D]: "#8a2a22", [CAP_L]: "#d0604a", [SPOT]: "#ece4d4", [STEM]: "#d8cfc2", [STEM_D]: "#b2a494",
  [STEM_L]: "#f4eee4", [BLUE]: "#d8c4a8", [BLUE_D]: "#a8907a", [ROOT]: "#5e8a5a", [ROOT_D]: "#3e6040", [GILL]: "#7a5866",
  [EYE]: "#121214", [TEETH]: "#e6dcc0", [MOUTH]: "#2a1218", [WOOD]: "#7a5a38", [WOOD_D]: "#54402a", [BONE]: "#ddd2b4",
  [IRON]: "#6e6a64", [IRON_D]: "#4a4642", [MOSS]: "#4e7a3e", [GLOW]: "#f0f0a0",
};
const MATS = {
  [CAP]: [CAP, CAP_D, CAP_L], [STEM]: [STEM, STEM_D, STEM_L], [BLUE]: [BLUE, BLUE_D, BLUE], [ROOT]: [ROOT, ROOT_D, ROOT],
  [WOOD]: [WOOD, WOOD_D, WOOD], [IRON]: [IRON, IRON_D, IRON], [MOSS]: [MOSS, ROOT_D, MOSS],
};
export function fpaint(s, seed) {
  const idxs = [], map = {};
  for (const [m, t] of Object.entries(MATS).map(([k, v]) => [Number(k), v])) {
    tone(s, m, t, seed + m, [0.72, 0.2, 0.08]);
    for (const i of t) { if (!idxs.includes(i)) idxs.push(i); map[i] = { light: t[2], shade: t[1] }; }
  }
  return shadeByFacing(s, idxs, map);
}
const r = Math.round, CX = -0.5;
const hash = (x, y, z, s = 0) => ((((x * 73856093) ^ (y * 19349663) ^ (z * 83492791) ^ (s * 2654435)) >>> 0) % 1000) / 1000;
const frontZ = (s, x, y) => { let b = null; for (const [cx, cy, cz] of s.cells.values()) if (cx === x && cy === y && (b === null || cz > b)) b = cz; return b; };

// A mushroom cap: a dome of radius R and height H over (cx, y0, cz), the rim drooping, gills
// underneath, pale spots (ringed in blue towards the back, as in the sketches). `jag`: a torn,
// spiky rim and top (the grotesque ones); `tilt`: leans forward (+z) by that many voxels.
export function cap(s, [cx, y0, cz], R, H, { jag = 0, tilt = 0, spots = 7, seed = 1, blueBack = false } = {}) {
  for (let y = -2; y <= H; y++) {
    const k = Math.max(0, y) / H;
    let rr = R * Math.sqrt(Math.max(0, 1 - k * k)) + (y < 0 ? -1 + y * 0.5 : 0);
    for (let x = -R - 3; x <= R + 3; x++) for (let z = -R - 3; z <= R + 3; z++) {
      const a = Math.atan2(z, x), j = jag ? (Math.sin(a * 11 + seed) * 0.5 + 0.5) * jag * (hash(x, 0, z, seed) * 0.6 + 0.4) : 0;
      if (Math.hypot(x + 0.5, z + 0.5) > rr + j * Math.max(0, 1 - Math.max(0, y + 2) / (H * 0.6))) continue; // the jagged rim fades smoothly up the dome, no ledge
      const yy = y0 + y - (y < 2 ? r((Math.hypot(x, z) / R) * 2) : 0); // the rim droops
      // the rim droops; fill the column up to where the row above starts, or the cap splits in two
      for (let t = yy; t <= (y >= 0 && y < 2 ? y0 + y : yy); t++) s.put(r(cx + x), t, r(cz + z + tilt * k), y < 0 ? GILL : CAP);
    }
  }
  if (jag) for (let k = 0; k < 9; k++) { // spikes along the crest
    const x = cx + (k - 4) * R * 0.2, z = cz + tilt * 0.8 + Math.cos(k) * 2;
    capsule(s, [x, y0 + H - 1, z], [x + Math.sin(k * 2) * 1.5, y0 + H + 2 + jag * 0.6 * hash(k, 1, 1, seed), z], 1.4, 0.4, CAP_D);
  }
  for (let i = 0; i < spots; i++) { // pale spots on the dome, blue-ringed on the back side
    const a = hash(i, 3, 7, seed) * Math.PI * 2, d = 0.25 + hash(i, 5, 2, seed) * 0.55;
    const sx = r(cx + Math.cos(a) * R * d), sz = r(cz + Math.sin(a) * R * d + tilt * 0.6), rad = 1.3 + hash(i, 9, 9, seed) * 1.6;
    let top = null; for (const [x, y, z] of s.cells.values()) if (x === sx && z === sz && (top === null || y > top)) top = y;
    if (top === null) continue;
    for (const v of s.cells.values()) {
      const dd = Math.hypot(v[0] - sx, v[2] - sz);
      if (v[1] < top - 3 || v[3] !== CAP && v[3] !== BLUE) continue;
      if (dd <= rad) v[3] = SPOT; else if (blueBack && dd <= rad + 1.2 && Math.sin(a) < 0.2) v[3] = BLUE;
    }
  }
  if (blueBack) for (const v of s.cells.values()) if (v[3] === CAP && v[2] < cz - R * 0.35 && hash(v[0] >> 2, v[1] >> 2, v[2] >> 2, seed) < 0.6) v[3] = BLUE; // the blue bleed
}
// A sad face on a stem's front: two dot eyes (glowing in the warriors) and a frowning mouth.
export function face(s, cx, ey, my, { glow = false, w = 3 } = {}) {
  for (const ex of [cx - w, cx + w - 1]) { const z = frontZ(s, r(ex), ey); if (z !== null) s.put(r(ex), ey, z + 1, glow ? GLOW : EYE).put(r(ex), ey + 1, z + 1, glow ? GLOW : EYE); }
  for (let x = -w + 1; x <= w - 2; x++) { const y = my + (Math.abs(x + 0.5) > w - 2.5 ? -1 : 0); const z = frontZ(s, r(cx + x), y); if (z !== null) s.put(r(cx + x), y, z, MOUTH); }
}
// Root strands from a point fanning out over the ground (y 0).
export function roots(s, cx, cz, y0, R, n, seed, c = ROOT) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + hash(i, 1, 2, seed);
    capsule(s, [cx, y0, cz], [cx + Math.cos(a) * R, 0, cz + Math.sin(a) * R], 2.2, 0.8, c);
  }
}
// A small mushroom sprouting at p (for growths on backs and root tips).
export function sprout(s, p, h, R, seed) {
  capsule(s, p, [p[0], p[1] + h, p[2]], 1, 0.9, STEM);
  cap(s, [p[0], p[1] + h, p[2]], R, Math.max(2, R * 0.6), { spots: 2, seed, blueBack: false });
}

// --- Beasts ---------------------------------------------------------------------------------
// The sproutling (Lv 1): a stubby pale stem with a sad face and two little legs under a round red
// cap with white spots, the stem going blue on one side and at the foot.
function setilla() {
  const parts = {};
  const body = new Shape();
  for (let y = 7; y <= 27; y++) { const rr = 8.5 - (y - 7) * 0.07 + (y < 10 ? 0.8 : 0); for (let x = -10; x <= 10; x++) for (let z = -10; z <= 10; z++) if (Math.hypot(x + 0.5, z + 0.5) <= rr) body.put(x, y, z, (x > 2 && z > -2 && y < 24) || y < 9 ? BLUE : STEM); }
  face(body, CX, 19, 14, { w: 3 });
  parts.body = { shape: fpaint(body, 501), pivot: [0, 0, 0] };
  const head = new Shape();
  cap(head, [CX, 0, 0], 16, 12, { seed: 503, spots: 6 });
  parts.head = { shape: fpaint(head, 503), pivot: [0, 26, 0], parent: "body" };
  const leg = (seed) => { const l = new Shape(); capsule(l, [CX, 0, 0], [CX, -6, 0], 2.6, 2.2, STEM); roundBox(l, [-3, -8, -2], [2, -6, 4], 1, BLUE); return fpaint(l, seed); };
  parts.leg_front_left = { shape: leg(505), pivot: [-4, 8, 0], parent: "body" };
  parts.leg_front_right = { shape: leg(506), pivot: [4, 8, 0], parent: "body" };
  return { parts, palette: FUNGAL_PALETTE, voxel_scale: 0.25 };
}
// The sporer (Lv 2): a squat, swollen stem rooted in the ground under a huge puffball cap riddled
// with dark pores that breathe out spores; small spotted mushrooms at its foot.
function esporero() {
  const parts = {};
  const body = new Shape();
  for (let y = 0; y <= 26; y++) { const k = y / 26, rr = 9 + Math.sin(k * Math.PI) * 4 - k * 2; for (let x = -15; x <= 15; x++) for (let z = -15; z <= 15; z++) if (Math.hypot(x + 0.5, z + 0.5) <= rr) body.put(x, y, z, y < 4 ? ROOT : (z < -3 && hash(x, y, z, 7) < 0.6) ? BLUE : STEM); }
  roots(body, CX, 0, 4, 22, 7, 511);
  face(body, CX, 18, 12, { glow: true, w: 4 });
  sprout(body, [14, 0, 8], 5, 3, 512); sprout(body, [-16, 0, -4], 7, 4, 513); sprout(body, [6, 0, -17], 4, 3, 514);
  parts.body = { shape: fpaint(body, 511), pivot: [0, 0, 0] };
  const head = new Shape();
  cap(head, [CX, 0, 0], 20, 18, { seed: 515, spots: 9 });
  for (const v of head.cells.values()) if (v[1] > 6 && hash(v[0], v[1], v[2], 516) < 0.07) v[3] = MOUTH; // pores
  parts.head = { shape: fpaint(head, 515), pivot: [0, 26, 0], parent: "body" };
  return { parts, palette: FUNGAL_PALETTE, voxel_scale: 0.25, gait: "rooted" };
}
// The fungal maw (Lv 4): a thick fibrous trunk on a nest of roots, a ring of long fangs where it
// opens, and over it a torn, spiky cap leaning forward with more fangs hanging under its rim (the
// bite closes it); four root tentacles writhe on the ground, small red mushrooms on their tips.
function fauce() {
  const parts = {};
  const body = new Shape();
  for (let y = 0; y <= 34; y++) { const k = y / 34, rr = 15 - k * 5 + (y < 6 ? (6 - y) * 1.2 : 0); for (let x = -22; x <= 22; x++) for (let z = -22; z <= 22; z++) if (Math.hypot(x + 0.5, z + 0.5) <= rr) body.put(x, y, z, y < 5 ? ROOT : (hash(x, y >> 2, z, 9) < 0.35 ? BLUE : STEM)); }
  for (const v of body.cells.values()) if (v[3] === STEM && (v[0] * 3 + v[2]) % 5 === 0) v[3] = STEM_D; // fibres
  for (let a = 0; a < 18; a++) { // the lower ring of fangs, inside the open top
    const t = (a / 18) * Math.PI * 2, R = 9;
    capsule(body, [CX + Math.cos(t) * R, 33, Math.sin(t) * R + 2], [CX + Math.cos(t) * (R - 2), 40 + (a % 2) * 2, Math.sin(t) * (R - 2) + 2], 1.2, 0.3, TEETH);
  }
  ellipsoid(body, [CX, 34, 2], [8, 2, 8], MOUTH);
  parts.body = { shape: fpaint(body, 521), pivot: [0, 0, 0] };
  const head = new Shape(); // pivot at the back of the maw: the cap's jaw
  cap(head, [CX, 6, 4], 22, 14, { jag: 5, tilt: 6, seed: 523, spots: 8 });
  for (let a = 0; a < 16; a++) { const t = (a / 16) * Math.PI * 2, R = 10; capsule(head, [CX + Math.cos(t) * R, 4, Math.sin(t) * R + 6], [CX + Math.cos(t) * (R - 1), -4 - (a % 3), Math.sin(t) * (R - 1) + 6], 1.2, 0.3, TEETH); }
  for (const x of [-7, 6]) { head.put(x, 5, 19, GLOW).put(x + 1, 5, 19, GLOW).put(x, 6, 19, GLOW); } // eyes under the rim
  parts.head = { shape: fpaint(head, 523), pivot: [0, 34, -4], parent: "body" };
  const tentacle = (ax, az, seed) => { // along the ground outwards, curling up at the tip
    const l = new Shape();
    let p = [0, 0, 0];
    for (let i = 1; i <= 10; i++) {
      const k = i / 10, q = [ax * 30 * k, -3 + Math.sin(k * Math.PI) * 3 + (k > 0.8 ? (k - 0.8) * 40 : 0), az * 30 * k + Math.sin(k * 5) * 3];
      capsule(l, p, q, 4.2 - k * 2.6, 4 - k * 2.6, i % 3 ? ROOT : BLUE); p = q;
    }
    sprout(l, [p[0], p[1], p[2]], 4, 3.5, seed + 1);
    return fpaint(l, seed);
  };
  parts.leg_front_left = { shape: tentacle(-0.8, 0.6, 525), pivot: [-10, 4, 8] };
  parts.leg_front_right = { shape: tentacle(0.8, 0.6, 527), pivot: [10, 4, 8] };
  parts.leg_back_left = { shape: tentacle(-0.75, -0.65, 529), pivot: [-10, 4, -8] };
  parts.leg_back_right = { shape: tentacle(0.75, -0.65, 531), pivot: [10, 4, -8] };
  return { parts, palette: FUNGAL_PALETTE, voxel_scale: 0.25, gait: "rooted" };
}
export function fungalBeasts() {
  return { setilla: setilla(), esporero: esporero(), fauce_fungica: fauce() };
}

// --- Humanoids ------------------------------------------------------------------------------
// Myconids: tall and lean like the trasgos, every limb a pale stem with blue streaks and root
// fibres, the head a mushroom (a short stalk with the sad face, the cap over it). The warrior
// wears plates cut from old red caps on its shoulders and hips; the shaman a mantle of moss
// with spore sacs hanging from its belt.
function mHead(kind) {
  const s = new Shape();
  cylinder(s, [CX, 0, 0], [CX, 12, 0], 7.5, STEM);
  face(s, CX, 7, 3, { glow: true, w: 4 });
  cap(s, [CX, 12, 0], kind === "shaman" ? 19 : 22, kind === "shaman" ? 18 : 13, { seed: kind === "shaman" ? 541 : 543, spots: 6, jag: kind === "warrior" ? 1.5 : 0 });
  return fpaint(s, 541);
}
function mTorso(kind) {
  const s = new Shape();
  ellipsoid(s, [CX, 7, -0.5], [10, 12, 7], STEM);
  ellipsoid(s, [CX, 18, 0], [13, 8, 7.5], STEM);
  capsule(s, [CX, 21, 0], [CX, 28, 0], 4.4, 4.4, STEM);
  for (const v of s.cells.values()) if ((v[0] > 2 && v[1] < 13) || hash(v[0] >> 3, v[1] >> 3, v[2] >> 3, 548) < 0.25) v[3] = BLUE; // patches
  for (let y = 19; y <= 21; y++) for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI * 2; s.put(r(CX + Math.cos(t) * 9), y, r(Math.sin(t) * 6), GILL); } // a gill collar
  if (kind === "warrior") for (const side of [-1, 1]) { // red cap-plates on the shoulders
    const p = new Shape(); cap(p, [CX + side * 10, 19, 0], 7, 4, { seed: 545 + side, spots: 2, blueBack: false });
    for (const v of p.cells.values()) s.put(...v);
  } else { // a mantle of moss over the shoulders and back
    for (const v of s.cells.values()) if (v[1] >= 15 && (v[2] < 2 || Math.abs(v[0]) > 6)) v[3] = MOSS;
    for (let i = 0; i < 4; i++) sprout(s, [CX - 6 + i * 4, 22, -5], 2 + i % 2, 2, 547 + i);
  }
  return fpaint(s, 549);
}
function mHips(kind) {
  const s = new Shape();
  ellipsoid(s, [CX, 3, -0.5], [10, 7, 7], STEM);
  for (let i = 0; i < 18; i++) { // a skirt of root strands
    const t = (i / 18) * Math.PI * 2, x = CX + Math.cos(t) * 9.5, z = Math.sin(t) * 7;
    capsule(s, [x, 3, z], [x * 1.1, -8 - hash(i, 2, 3, 551) * 5, z * 1.15], 1.4, 0.7, i % 3 ? ROOT : ROOT_D);
  }
  if (kind === "warrior") { const p = new Shape(); cap(p, [CX, 2, 3], 8, 3, { seed: 553, spots: 2, blueBack: false }); for (const v of p.cells.values()) if (v[2] > 1) s.put(...v); }
  else for (const x of [-6, 5]) { ellipsoid(s, [x, -2, 5], [2.4, 3, 2.4], BLUE); s.put(x, 2, 5, ROOT_D); } // spore sacs
  return fpaint(s, 551);
}
function mLimb(len, ra, rb, seed, c = STEM) {
  const s = new Shape();
  capsule(s, [CX, 0, -0.5], [CX, -len, -0.5], ra, rb, c);
  for (const v of s.cells.values()) if (hash(v[0] >> 3, v[1] >> 3, v[2] >> 3, seed) < 0.3) v[3] = BLUE;
  for (let i = 0; i < 3; i++) { const y = -len * (0.3 + i * 0.25), t = hash(i, 4, 4, seed) * 6; capsule(s, [CX + Math.cos(t) * ra, y, Math.sin(t) * ra], [CX + Math.cos(t) * (ra + 2), y - 3, Math.sin(t) * (ra + 2)], 0.8, 0.4, ROOT); }
  return fpaint(s, seed);
}
function mHand(seed) {
  const s = new Shape();
  roundBox(s, [-4, -8, -3], [3, 0, 4], 1.8, STEM);
  for (const x of [-3, -1, 1]) capsule(s, [x, -7, 2], [x, -10, 3], 0.9, 0.5, ROOT);
  return fpaint(s, seed);
}
function mShin(seed) {
  const s = new Shape();
  capsule(s, [0, 0, 0], [0, -22, 0], 4, 3.6, STEM);
  for (const v of s.cells.values()) if (v[1] < -14) v[3] = BLUE;
  for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2 + 0.6; capsule(s, [0, -21, 0], [Math.cos(t) * 6, -26, Math.sin(t) * 6 + 2], 1.8, 0.8, ROOT); } // root feet
  return fpaint(s, seed);
}
export function myconidBody(kind) {
  const parts = {};
  parts.hips = { shape: mHips(kind), pivot: [0, 46, 0] };
  parts.torso = { shape: mTorso(kind), pivot: [0, 53, 0], parent: "hips" };
  parts.head = { shape: mHead(kind), pivot: [0, 81, 0], parent: "torso" };
  parts.arm_left = { shape: mLimb(20, 4.2, 3.6, 561), pivot: [17, 76, 0], parent: "torso" };
  parts.arm_right = { shape: mLimb(20, 4.2, 3.6, 562), pivot: [-18, 76, 0], parent: "torso" };
  parts.forearm_left = { shape: mLimb(18, 3.8, 3.4, 563), pivot: [17, 56, 0], parent: "arm_left" };
  parts.forearm_right = { shape: mLimb(18, 3.8, 3.4, 564), pivot: [-18, 56, 0], parent: "arm_right" };
  parts.hand_left = { shape: mHand(565), pivot: [17, 38, 0], parent: "forearm_left" };
  parts.hand_right = { shape: mHand(566), pivot: [-18, 38, 0], parent: "forearm_right" };
  parts.leg_left = { shape: mLimb(19, 5, 4.2, 567), pivot: [5, 46, 0], parent: "hips" };
  parts.leg_right = { shape: mLimb(19, 5, 4.2, 568), pivot: [-6, 46, 0], parent: "hips" };
  parts.shin_left = { shape: mShin(569), pivot: [5, 26, 0], parent: "leg_left" };
  parts.shin_right = { shape: mShin(570), pivot: [-6, 26, 0], parent: "leg_right" };
  return { parts, palette: FUNGAL_PALETTE };
}

// The mycelial colossus (elite): an ogre-sized heap of knotted mycelium, hunched, the head a torn
// cap over a maw of fangs, shelf fungi and spotted mushrooms bursting from its shoulders and
// back, the weapons of those it swallowed still stuck in it (a rusty sword through the back, a
// broken spear in the shoulder), one arm ending in a root claw.
function cHead() {
  const s = new Shape();
  ellipsoid(s, [CX, 6, 2], [9, 8, 9], STEM);
  ellipsoid(s, [CX, 2, 9], [7, 3, 3], MOUTH);
  for (let i = 0; i < 10; i++) { const x = CX - 6 + i * 1.4; capsule(s, [x, 5, 11], [x, -1 - (i % 2) * 2, 11], 0.9, 0.3, TEETH); capsule(s, [x, -2, 10], [x, 2 + (i % 2), 11], 0.9, 0.3, TEETH); }
  for (const x of [-5, 4]) s.put(x, 9, 11, GLOW).put(x + 1, 9, 11, GLOW);
  cap(s, [CX, 12, 2], 25, 13, { jag: 4, tilt: 4, seed: 581, spots: 9 });
  return fpaint(s, 581);
}
function cTorso() {
  const s = new Shape();
  ellipsoid(s, [CX, 10, 0], [17, 15, 12], STEM);
  ellipsoid(s, [CX, 24, -3], [21, 10, 13], STEM); // the hunched shoulders
  for (const v of s.cells.values()) if (hash(v[0] >> 3, v[1] >> 3, v[2] >> 3, 583) < 0.35) v[3] = BLUE; else if (hash(v[0] >> 2, v[1] >> 4, v[2] >> 2, 584) < 0.12) v[3] = ROOT;
  for (const [x, y, z, h, R] of [[-14, 30, -6, 6, 5], [12, 31, -8, 8, 6], [-4, 32, -12, 5, 4], [16, 26, 4, 4, 3], [-18, 25, 2, 5, 4], [3, 22, -14, 3, 3]]) sprout(s, [x, y, z], h, R, 585 + x);
  for (const [y, side] of [[14, -1], [20, 1], [8, 1]]) for (let x = -5; x <= 5; x++) for (let z = 0; z <= 4; z++) if (Math.hypot(x, z - 2) < 5) s.put(r(CX + side * 14 + x), y, -10 - z, CAP_D); // shelf fungi
  cylinder(s, [CX + 6, 12, -24], [CX + 2, 18, -6], 1, IRON); // a rusty sword through the back
  for (let y = 10; y <= 14; y++) s.box(5, y, -25, 8, y, -25, IRON_D);
  roundBox(s, [4, 15, -6], [8, 17, -4], 0, WOOD_D);
  cylinder(s, [CX - 18, 30, 6], [CX - 24, 42, 10], 0.9, WOOD); // a broken spear in the shoulder
  capsule(s, [CX - 24, 42, 10], [CX - 25, 46, 11], 1.4, 0.3, IRON);
  return fpaint(s, 587);
}
function cHips() {
  const s = new Shape();
  ellipsoid(s, [CX, 4, 0], [15, 9, 11], STEM);
  for (let i = 0; i < 22; i++) { const t = (i / 22) * Math.PI * 2, x = CX + Math.cos(t) * 14, z = Math.sin(t) * 10; capsule(s, [x, 4, z], [x * 1.1, -10 - hash(i, 1, 1, 589) * 6, z * 1.15], 2, 0.9, i % 3 ? ROOT : BLUE); }
  return fpaint(s, 589);
}
function cLimb(len, ra, rb, seed) {
  const s = new Shape();
  capsule(s, [CX, 0, -0.5], [CX, -len, -0.5], ra, rb, STEM);
  for (const v of s.cells.values()) if (hash(v[0] >> 3, v[1] >> 3, v[2] >> 3, seed) < 0.3) v[3] = BLUE;
  for (let i = 0; i < 4; i++) { const y = -len * (0.2 + i * 0.2), t = i * 1.7; capsule(s, [CX + Math.cos(t) * ra, y, Math.sin(t) * ra], [CX + Math.cos(t) * (ra + 3), y - 4, Math.sin(t) * (ra + 3)], 1.1, 0.5, ROOT); }
  if (seed % 2) sprout(s, [CX, -len * 0.3, -ra], 3, 3, seed);
  return fpaint(s, seed);
}
function cHand(claw, seed) {
  const s = new Shape();
  roundBox(s, [-5, -10, -4], [4, 0, 5], 2.4, STEM);
  if (claw) for (const x of [-4, -1, 2]) capsule(s, [x, -8, 3], [x, -18, 6], 1.6, 0.5, ROOT_D);
  return fpaint(s, seed);
}
function cShin(seed) {
  const s = new Shape();
  capsule(s, [0, 0, 0], [0, -20, 0], 5.4, 5, STEM);
  for (const v of s.cells.values()) if (v[1] < -12) v[3] = BLUE;
  for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2 + 0.5; capsule(s, [0, -20, 0], [Math.cos(t) * 10, -26, Math.sin(t) * 9 + 3], 2.6, 1, ROOT); }
  return fpaint(s, seed);
}
export function colossusBody() {
  const parts = {};
  parts.hips = { shape: cHips(), pivot: [0, 46, 0] };
  parts.torso = { shape: cTorso(), pivot: [0, 53, 0], parent: "hips" };
  parts.head = { shape: cHead(), pivot: [0, 80, 8], parent: "torso" };
  parts.arm_left = { shape: cLimb(21, 7, 6, 591), pivot: [22, 76, 0], parent: "torso" };
  parts.arm_right = { shape: cLimb(21, 7, 6, 592), pivot: [-23, 76, 0], parent: "torso" };
  parts.forearm_left = { shape: cLimb(19, 6.4, 5.6, 593), pivot: [22, 55, 0], parent: "arm_left" };
  parts.forearm_right = { shape: cLimb(19, 6.4, 5.6, 594), pivot: [-23, 55, 0], parent: "arm_right" };
  parts.hand_left = { shape: cHand(true, 595), pivot: [22, 36, 0], parent: "forearm_left" };
  parts.hand_right = { shape: cHand(false, 596), pivot: [-23, 36, 0], parent: "forearm_right" };
  parts.leg_left = { shape: cLimb(20, 7, 6, 597), pivot: [9, 46, 0], parent: "hips" };
  parts.leg_right = { shape: cLimb(20, 7, 6, 598), pivot: [-10, 46, 0], parent: "hips" };
  parts.shin_left = { shape: cShin(599), pivot: [9, 26, 0], parent: "leg_left" };
  parts.shin_right = { shape: cShin(600), pivot: [-10, 26, 0], parent: "leg_right" };
  return { parts, palette: FUNGAL_PALETTE };
}

// --- Weapons (v2 pieces on the hand's grip, y -4.5, pointing +z) ------------------------------
const CY = -4.5;
function spear() { // a crooked wooden shaft bound with roots, a bone tip, a small mushroom at the butt
  const s = new Shape();
  for (let z = -10; z <= 40; z++) s.box(-1, CY + r(Math.sin(z / 9) * 0.8), z, 0, CY + r(Math.sin(z / 9) * 0.8), z, z % 9 < 2 ? ROOT : WOOD);
  for (let z = 40; z <= 50; z++) { const w = (50 - z) / 4; s.box(r(CX - w), CY, z, r(CX + w), CY, z, BONE); }
  sprout(s, [CX, CY, -11], 0, 2.5, 611);
  return fpaint(s, 611);
}
function sporeStaff() { // a gnarled staff ending in a glowing puffball held in roots
  const s = new Shape();
  for (let z = -12; z <= 34; z++) s.box(-1, CY + r(Math.sin(z / 5)), z, 0, CY + r(Math.sin(z / 5)), z, z % 6 ? WOOD : WOOD_D);
  ellipsoid(s, [CX, CY, 39], [4.5, 4.5, 4.5], STEM);
  for (const v of s.cells.values()) if (v[2] > 35 && hash(v[0], v[1], v[2], 613) < 0.3) v[3] = GLOW;
  for (let k = 0; k < 4; k++) { const t = k * Math.PI / 2; capsule(s, [CX, CY, 32], [CX + Math.cos(t) * 4, CY + Math.sin(t) * 4, 38], 0.8, 0.5, ROOT); }
  return fpaint(s, 613);
}
function trunk() { // the colossus's club: a rotten log overgrown with shelf fungi and mushrooms
  const s = new Shape();
  capsule(s, [CX, CY, -8], [CX, CY, 38], 3, 6.5, WOOD);
  for (const v of s.cells.values()) if (hash(v[0], v[1], v[2] >> 1, 615) < 0.2) v[3] = MOSS;
  for (const [z, t] of [[18, 0.4], [26, 2.4], [33, 4.4], [22, 3.6]]) for (let x = -4; x <= 4; x++) for (let d = 0; d <= 3; d++) if (Math.hypot(x, d) < 4.2) s.put(r(CX + Math.cos(t) * (6 + d) - Math.sin(t) * x * 0.3), r(CY + Math.sin(t) * (6 + d)), z + r(x * 0.4), CAP_D);
  sprout(s, [CX + 3, CY + 6, 30], 3, 3, 616); sprout(s, [CX - 4, CY + 5, 14], 2, 2.5, 617);
  return fpaint(s, 615);
}
export function fungalPieces() {
  const p = (shape, part, tag = "weapon") => ({ shape, part, tag, palette: FUNGAL_PALETTE });
  return { weapon_myconid_spear: p(spear(), "hand_right"), weapon_myconid_staff: p(sporeStaff(), "hand_right"), weapon_colossus_trunk: p(trunk(), "hand_right") };
}
void STEM_L; void BLUE_D; void IRON_D;

export function writeRig(name, build, outDir, resDir) {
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
  const outDir = process.argv[2] ?? "assets/characters/vox_fungal", res = "res://assets/characters/vox_fungal";
  writeRig("myconid_warrior", () => myconidBody("warrior"), outDir, res);
  writeRig("myconid_shaman", () => myconidBody("shaman"), outDir, res);
  writeRig("mycelial_colossus", colossusBody, outDir, res);
}
