// Beasts at 2.5 cm voxels (Plan 6.4.2): the marked hound, the marked boar and the hunter's
// wolf, the same designs as before (make_monsters.mjs v1) sculpted four times as dense, with the
// same parts and pivots (×4) so BeastRig animates them as before (rig "voxel_scale" 0.25).
// Monsters face +Z; y 0 is the ground. The skin takes the monster's tint (TINT_PRIMARY) with
// its texture and form tones.
import { Shape, TINT_PRIMARY, GLOW, SHADE, LIGHT, TEX_D, TEX_L } from "./vox.mjs";
import { ellipsoid, capsule, cylinder, roundBox, tone, shadeByFacing } from "./sculpt.mjs";

const P = TINT_PRIMARY;
export const B = { DARK: 20, BELLY: 21, BONE: 22, NOSE: 23, PAW: 24, VOID: 25, IRON: 26, IRON_L: 27, IRON_D: 28, BONE_D: 29, DARK_L: 30 };
const { DARK, BELLY, BONE, NOSE, PAW, VOID, IRON, IRON_L, IRON_D, BONE_D, DARK_L } = B;
export const BEAST_PALETTE = {
  [DARK]: "#1e2026", [DARK_L]: "#34363e", [BELLY]: "#55585f", [BONE]: "#e6dfcc", [BONE_D]: "#b7ae98", [NOSE]: "#0e0e10",
  [PAW]: "#2a2c31", [VOID]: "#070608", [IRON]: "#3a3a40", [IRON_L]: "#6c6c74", [IRON_D]: "#26262b", [GLOW]: "#ff3b2f",
};
const BOAR_PALETTE = { ...BEAST_PALETTE, [BELLY]: "#8a6a50", [PAW]: "#1b1612", [NOSE]: "#2a1a14" };
const CX = -0.5;
const r = Math.round;

// Fur: the tint in three tones by noise, darker underneath, lighter on top; fixed colours get
// a little texture of their own.
function finish(s, seed) {
  tone(s, P, [P, TEX_D(P), TEX_L(P)], seed, [0.62, 0.26, 0.12]);
  tone(s, DARK, [DARK, DARK_L, DARK], seed + 1, [0.75, 0.25, 0]);
  tone(s, IRON, [IRON, IRON_D, IRON_L], seed + 2, [0.7, 0.2, 0.1]);
  tone(s, BONE, [BONE, BONE_D, BONE], seed + 3, [0.75, 0.25, 0]);
  const form = { shade: SHADE(P), light: LIGHT(P) };
  return shadeByFacing(s, [P, TEX_D(P), TEX_L(P)], { [P]: form, [TEX_D(P)]: form, [TEX_L(P)]: form });
}
// A ring round the z axis (a collar on a neck that runs along z), radius R, from z0 to z1.
function collar(s, cy, R, z0, z1, mark = true) {
  for (let z = z0; z <= z1; z++) for (let a = 0; a < 96; a++) {
    const t = (a / 96) * Math.PI * 2;
    for (const rr of [R, R + 1]) s.put(r(CX + Math.cos(t) * rr), r(cy + Math.sin(t) * rr), z, z === z1 ? IRON_L : IRON);
  }
  for (let k = 0; k < 8; k++) { // spikes all round
    const t = (k / 8) * Math.PI * 2 + Math.PI / 8;
    capsule(s, [CX + Math.cos(t) * (R + 1), cy + Math.sin(t) * (R + 1), (z0 + z1) / 2], [CX + Math.cos(t) * (R + 5), cy + Math.sin(t) * (R + 5), (z0 + z1) / 2], 1.2, 0.3, IRON_L);
  }
  if (!mark) return;
  // The cult's mark under the throat: a black sun with five burning rays.
  const my = cy - R - 2, mz = z1 + 1;
  ellipsoid(s, [CX, my, mz], [2.4, 2.4, 1], IRON_D);
  s.put(-1, r(my), mz + 1, VOID).put(0, r(my), mz + 1, VOID);
  for (let k = 0; k < 5; k++) {
    const t = (k / 5) * Math.PI * 2 + Math.PI / 2;
    for (let d = 2; d <= 4; d++) s.put(r(CX + Math.cos(t) * d), r(my + Math.sin(t) * d), mz + 1, GLOW);
  }
}
// Glowing eyes with a dark brow over each.
function eyes(s, xs, y, z) {
  for (const x of xs) {
    roundBox(s, [x - 1, y, z], [x + 1, y + 1, z], 0, GLOW);
    roundBox(s, [x - 2, y + 2, z - 1], [x + 2, y + 3, z], 0, DARK);
  }
}

// --- The marked hound (and the hunter's wolf) ---------------------------------------------
function hound(withCollar) {
  const parts = {};
  const body = new Shape();
  ellipsoid(body, [CX, 42, 13], [11, 13, 12], P); // deep chest
  ellipsoid(body, [CX, 41, -3], [8.5, 10, 12], P); // ribs to the waist
  ellipsoid(body, [CX, 42, -16], [10, 11.5, 10], P); // haunches
  ellipsoid(body, [CX, 50, 11], [9.5, 7, 10], P); // the shoulder hump
  for (const v of body.cells.values()) if (v[1] < 33) v[3] = BELLY;
  for (let z = -20; z <= 20; z += 4) { // the spiky ridge down the back
    let top = 0;
    for (const [x, y, zz] of body.cells.values()) if (Math.abs(x - CX) < 1 && zz === z && y > top) top = y;
    capsule(body, [CX, top - 1, z], [CX, top + 5 + (z > 0 ? 4 : 1) + ((z / 4) & 1) * 2, z - 2], 1.8, 0.4, DARK);
  }
  parts.body = { shape: finish(body, 11), pivot: [0, 0, 0] };

  const head = new Shape(); // pivot at the neck
  capsule(head, [CX, -3, 0], [CX, -8, -12], 9, 10, P); // the neck, into the body
  ellipsoid(head, [CX, 1, 8], [9, 9, 10], P); // the skull
  capsule(head, [CX, -3, 14], [CX, -5, 32], 6, 4.4, P); // the snout
  capsule(head, [CX, -10, 12], [CX, -9.5, 29], 4.2, 3, P); // the lower jaw
  for (let z = 15; z <= 31; z++) for (let x = -4; x <= 3; x++) head.put(x, -8, z, VOID); // the mouth
  ellipsoid(head, [CX, -3.5, 33], [3.4, 2.6, 2], NOSE);
  for (const x of [-4, 3]) capsule(head, [x, -7, 28], [x, -13, 29], 1.1, 0.4, BONE); // fangs
  for (let z = 18; z <= 26; z += 2) for (const x of [-3, 2]) head.put(x, -9, z, BONE); // teeth
  for (const side of [-1, 1]) capsule(head, [CX + side * 5, 7, 4], [CX + side * 7.5, 17, -1], 3, 0.6, DARK); // pointed ears
  eyes(head, [-5, 4], 2, 17);
  if (withCollar) collar(head, -5, 10, -8, -4);
  for (const v of head.cells.values()) if (v[3] === P && v[1] < -9) v[3] = BELLY; // the pale throat
  parts.head = { shape: finish(head, 13), pivot: [0, 44, 24], parent: "body" }; // bobs with the body

  // Legs: a muscled thigh, a long shank, a paw with claws; the back legs bend at the hock.
  const leg = (back, seed) => {
    const l = new Shape();
    ellipsoid(l, [CX, -4, 0], [4.6, 8, 5.5], P);
    const knee = back ? [CX, -13, -3] : [CX, -15, 1];
    const hock = back ? [CX, -23, 2] : [CX, -24, 1];
    capsule(l, [CX, -8, 0], knee, 3.4, 2.6, P);
    capsule(l, knee, hock, 2.6, 2.1, P);
    capsule(l, hock, [CX, -29, 1], 2.1, 2, P);
    ellipsoid(l, [CX, -30.5, 2.5], [3.2, 1.8, 4], PAW);
    for (const x of [-2, 0, 2]) l.put(x, -31, 7, BONE).put(x, -32, 7, BONE);
    return finish(l, seed);
  };
  parts.leg_front_left = { shape: leg(false, 15), pivot: [-8, 32, 16] };
  parts.leg_front_right = { shape: leg(false, 16), pivot: [8, 32, 16] };
  parts.leg_back_left = { shape: leg(true, 17), pivot: [-8, 32, -16] };
  parts.leg_back_right = { shape: leg(true, 18), pivot: [8, 32, -16] };

  const tail = new Shape(); // pivot at the base, back and up, a dark brush at the tip
  capsule(tail, [CX, 0, 0], [CX, 3, -12], 3.2, 2.4, P);
  capsule(tail, [CX, 3, -12], [CX, 7, -24], 2.4, 1.6, P);
  capsule(tail, [CX, 6, -22], [CX, 9, -30], 2.2, 0.6, DARK);
  parts.tail = { shape: finish(tail, 19), pivot: [0, 44, -24], parent: "body" };
  return { parts, palette: BEAST_PALETTE, voxel_scale: 0.25 };
}

// --- The marked boar ----------------------------------------------------------------------------
function boar() {
  const parts = {};
  const body = new Shape();
  ellipsoid(body, [CX, 34, -2], [15, 14, 22], P); // the barrel
  ellipsoid(body, [CX, 45, 9], [13, 10, 12], P); // the hump, higher at the front
  for (const v of body.cells.values()) if (v[1] < 24) v[3] = BELLY;
  for (let z = -18; z <= 20; z += 2) { // the bristle crest
    let top = 0;
    for (const [x, y, zz] of body.cells.values()) if (Math.abs(x - CX) < 1 && zz === z && y > top) top = y;
    const h = (z >= 0 ? 7 : 4) + ((z / 2) & 1) * 2;
    for (const dx of [-1, 0]) capsule(body, [CX + dx, top - 1, z], [CX + dx, top + h, z - 1], 1, 0.4, DARK);
  }
  parts.body = { shape: finish(body, 21), pivot: [0, 0, 0] };

  const head = new Shape(); // pivot at the neck; the head hangs low and forward
  capsule(head, [CX, -2, 0], [CX, -6, -10], 10, 11, P); // neck, into the hump
  ellipsoid(head, [CX, -4, 8], [11, 11, 12], P);
  capsule(head, [CX, -8, 16], [CX, -10, 31], 7, 6, P); // the snout
  cylinder(head, [CX, -10, 32], [CX, -10, 34], 6.4, NOSE); // the snout disc...
  for (const x of [-3, 2]) ellipsoid(head, [x, -10, 35], [1.2, 1.6, 0.6], VOID); // ...and its nostrils
  for (const side of [-1, 1]) { // long tusks curving up and out from the jaw
    capsule(head, [CX + side * 6, -14, 26], [CX + side * 8.5, -10, 33], 1.8, 1.4, BONE);
    capsule(head, [CX + side * 8.5, -10, 33], [CX + side * 9.5, -1, 37], 1.4, 0.6, BONE);
  }
  for (const side of [-1, 1]) capsule(head, [CX + side * 7, 6, 3], [CX + side * 11, 10, -2], 3, 1, DARK); // ears
  eyes(head, [-6, 5], 0, 17);
  collar(head, -5, 11, -6, -2);
  parts.head = { shape: finish(head, 23), pivot: [0, 40, 24], parent: "body" }; // bobs with the body

  const leg = (seed) => { // short and thick, ending in a split hoof
    const l = new Shape();
    ellipsoid(l, [CX, -3, 0], [5.5, 7, 6], P);
    capsule(l, [CX, -6, 0], [CX, -16, 1], 4.5, 3.6, P);
    roundBox(l, [-4, -20, -2], [3, -17, 5], 1, PAW);
    for (let y = -20; y <= -17; y++) for (let z = 1; z <= 5; z++) l.cells.delete(`${-1},${y},${z}`); // the split
    return finish(l, seed);
  };
  parts.leg_front_left = { shape: leg(25), pivot: [-10, 20, 12] };
  parts.leg_front_right = { shape: leg(26), pivot: [10, 20, 12] };
  parts.leg_back_left = { shape: leg(27), pivot: [-10, 20, -16] };
  parts.leg_back_right = { shape: leg(28), pivot: [10, 20, -16] };

  const tail = new Shape(); // a short curly tail
  for (let k = 0; k <= 24; k++) {
    const t = (k / 24) * Math.PI * 2.2, rr = 4 - k * 0.12;
    ellipsoid(tail, [CX, Math.sin(t) * rr + 2, 3 - Math.cos(t) * rr - k * 0.3], [1.4, 1.4, 1.4], k > 20 ? DARK : P); // starts in the rump
  }
  parts.tail = { shape: finish(tail, 29), pivot: [0, 40, -24], parent: "body" };
  return { parts, palette: BOAR_PALETTE, voxel_scale: 0.25 };
}

// --- The plague rat (Plan 9.1) ----------------------------------------------------------------
// A rat the size of a dog: a hunched body, mangy patches showing pink skin, a long pointed head
// with big round ears and yellow teeth, short legs and a long bare tail.
const RAT_PALETTE = { ...BEAST_PALETTE, [BELLY]: "#8f7f72", [PAW]: "#c98f8a", [NOSE]: "#d97f86", [BONE]: "#e0c56a", [BONE_D]: "#a88c3c", [GLOW]: "#ff2a2a" };
function rat() {
  const parts = {};
  const body = new Shape();
  ellipsoid(body, [CX, 24, 6], [9, 10, 11], P); // the shoulders
  ellipsoid(body, [CX, 28, -8], [11, 13, 13], P); // the hunched back
  for (const v of body.cells.values()) if (v[1] < 18) v[3] = BELLY;
  for (const v of body.cells.values()) { // mange: bare pink skin in patches
    const k = ((v[0] >> 2) * 73856093) ^ ((v[1] >> 2) * 19349663) ^ ((v[2] >> 2) * 83492791);
    if (v[3] === P && ((k >>> 0) % 11) === 0) v[3] = PAW;
  }
  for (let z = -18; z <= 8; z += 3) { // a ridge of bristles
    let top = 0;
    for (const [x, y, zz] of body.cells.values()) if (Math.abs(x - CX) < 1 && zz === z && y > top) top = y;
    capsule(body, [CX, top - 1, z], [CX, top + 3, z - 2], 1.2, 0.3, DARK);
  }
  parts.body = { shape: finish(body, 41), pivot: [0, 0, 0] };
  const head = new Shape(); // pivot at the neck
  capsule(head, [CX, -2, -6], [CX, 0, 6], 7, 6.5, P);
  capsule(head, [CX, -1, 6], [CX, -4, 22], 5.5, 2.4, P); // the long pointed snout
  ellipsoid(head, [CX, -3.5, 23], [2.2, 1.8, 1.6], NOSE);
  for (const x of [-2, 1]) capsule(head, [x, -6, 19], [x, -10, 19.5], 1.0, 0.6, BONE); // the big yellow incisors
  for (const side of [-1, 1]) { // round ears, pink inside
    ellipsoid(head, [CX + side * 6, 7, 0], [3.6, 4.2, 1.4], P);
    ellipsoid(head, [CX + side * 6, 7, 1.2], [2.4, 3, 0.6], NOSE);
  }
  for (const x of [-4, 3]) roundBox(head, [x - 1, 1, 12], [x + 1, 2, 12], 0, GLOW);
  for (const side of [-1, 1]) for (let k = 0; k < 3; k++) capsule(head, [CX + side * 3, -3, 18], [CX + side * 11, -2 + k * 1.5, 16 + k], 0.4, 0.3, DARK_L); // whiskers
  parts.head = { shape: finish(head, 43), pivot: [0, 28, 16], parent: "body" };
  const leg = (back, seed) => {
    const l = new Shape();
    ellipsoid(l, [CX, -2, back ? -2 : 0], [back ? 4.5 : 3.2, back ? 7 : 5, back ? 6 : 3.5], P);
    capsule(l, [CX, -4, 0], [CX, -15, back ? -2 : 1], 1.8, 1.4, P);
    ellipsoid(l, [CX, -16, back ? 0 : 2.5], [2.4, 1.2, back ? 4 : 2.8], PAW); // pink paws
    for (const x of [-1, 1]) l.put(x, -16, back ? 4 : 5, DARK);
    return finish(l, seed);
  };
  parts.leg_front_left = { shape: leg(false, 45), pivot: [-6, 16, 10] };
  parts.leg_front_right = { shape: leg(false, 46), pivot: [6, 16, 10] };
  parts.leg_back_left = { shape: leg(true, 47), pivot: [-8, 16, -12] };
  parts.leg_back_right = { shape: leg(true, 48), pivot: [8, 16, -12] };
  const tail = new Shape(); // long, bare and ringed, dragging behind
  const pts = [[0, 0, 0], [0, -6, -12], [2, -12, -24], [-2, -15, -36], [-6, -16, -46]];
  for (let k = 0; k < pts.length - 1; k++) capsule(tail, [CX + pts[k][0], pts[k][1], pts[k][2]], [CX + pts[k + 1][0], pts[k + 1][1], pts[k + 1][2]], 2.6 - k * 0.5, 2.1 - k * 0.5, PAW);
  for (const v of tail.cells.values()) if ((v[2] & 3) === 0) v[3] = NOSE;
  parts.tail = { shape: finish(tail, 49), pivot: [0, 26, -20], parent: "body" };
  return { parts, palette: RAT_PALETTE, voxel_scale: 0.25, tail_tilt: 0 }; // it drags behind, not into the ground
}

// --- The slime (Plan 9.3) ---------------------------------------------------------------------
// The forest's first foe: a wobbling dome of green jelly, lighter on top with a wet shine, two
// big round eyes and a small open mouth, a few bubbles and a swallowed bone inside showing
// through a clearer window low on its side. One part (body): it squashes and hops (gait "slime").
const SLIME_PALETTE = { ...BEAST_PALETTE, [BELLY]: "#3f8f2e", [BONE]: "#e6dfcc", [NOSE]: "#1a3a14", [PAW]: "#b8f08a", [DARK]: "#0e0e10", [DARK_L]: "#f4f4ee" };
function slime() {
  const body = new Shape();
  for (let y = 0; y <= 20; y++) { // a dome: wide and flat at the base, round on top
    const k = y / 20, rr = 15 * Math.sqrt(Math.max(0, 1 - k * k * k)) + (y < 3 ? 1 : 0);
    for (let x = -17; x <= 16; x++) for (let z = -17; z <= 16; z++) if (Math.hypot(x + 0.5, z + 0.5) <= rr) body.put(x, y, z, y < 3 ? BELLY : P);
  }
  for (const v of body.cells.values()) if (v[1] >= 15 && v[2] > 0 && v[0] < 0 && v[3] === P) v[3] = PAW; // the wet shine
  for (const [x, y, z] of [[-6, 6, 13], [8, 10, 12], [3, 4, 14]]) body.put(x, y, z, PAW); // bubbles
  for (let x = -4; x <= 5; x++) body.put(x, 5, 14 - (x === -4 || x === 5 ? 1 : 0), BONE); // a swallowed bone, near the skin
  for (const ex of [-6, 5]) { // big eyes, a white glint each
    for (let x = ex - 3; x <= ex + 3; x++) for (let y = 9; y <= 15; y++) {
      if (Math.hypot(x - ex, (y - 12) * 0.9) > 3.2) continue;
      let z = null; for (const [cx, cy, cz] of body.cells.values()) if (cx === x && cy === y && (z === null || cz > z)) z = cz;
      if (z !== null) body.put(x, y, z + 1, Math.hypot(x - ex, y - 12) < 1.8 ? DARK : DARK_L);
    }
    body.put(ex + 1, 13, 16, DARK_L);
  }
  for (let x = -2; x <= 2; x++) { let z = null; for (const [cx, cy, cz] of body.cells.values()) if (cx === x && cy === 6 && (z === null || cz > z)) z = cz; if (z !== null) body.put(x, 6, z, NOSE); } // the mouth
  tone(body, P, [P, TEX_D(P), TEX_L(P)], 61, [0.75, 0.15, 0.1]);
  const form = { shade: SHADE(P), light: LIGHT(P) };
  const shaded = shadeByFacing(body, [P, TEX_D(P), TEX_L(P)], { [P]: form, [TEX_D(P)]: form, [TEX_L(P)]: form });
  return { parts: { body: { shape: shaded, pivot: [0, 0, 0] } }, palette: SLIME_PALETTE, voxel_scale: 0.25, gait: "slime" };
}

// --- The crocodile (Plan 9.3) -----------------------------------------------------------------
// Low and long: a flat armoured back with rows of ridged scutes, a pale yellowish belly, a long
// flat snout with jagged teeth showing outside the closed mouth, yellow eyes on bumps on top of
// the head, four short splayed legs and a long tail with a double crest.
const CROC_PALETTE = { ...BEAST_PALETTE, [BELLY]: "#b8b07a", [BONE]: "#ece4c8", [NOSE]: "#1a1c14", [GLOW]: "#e8c020", [PAW]: "#3a4a2a", [DARK]: "#2a3420", [DARK_L]: "#4a5a36" };
function scutes(sh, z0, z1, xs, seed) { // rows of ridged plates along the back
  for (let z = z0; z <= z1; z += 3) for (const x of xs) {
    let top = null; for (const [cx, cy, cz] of sh.cells.values()) if (cx === x && cz === z && (top === null || cy > top)) top = cy;
    if (top !== null) sh.put(x, top + 1, z, DARK).put(x, top + 1, z + 1, DARK_L);
    void seed;
  }
}
function croc() {
  const parts = {};
  const body = new Shape(); // faces +z; the belly 3 voxels above the ground
  ellipsoid(body, [CX, 9, 4], [11, 6, 22], P);
  for (const v of body.cells.values()) if (v[1] < 7) v[3] = BELLY;
  scutes(body, -16, 22, [-6, -3, 2, 5], 71);
  parts.body = { shape: finish(body, 71), pivot: [0, 0, 0] };
  const head = new Shape(); // pivot at the neck
  ellipsoid(head, [CX, 0, 4], [8, 5, 8], P); // the skull
  roundBox(head, [-5, -3, 8], [4, 1, 32], 2, P); // the long flat snout
  roundBox(head, [-5, -6, 8], [4, -3, 31], 2, BELLY); // the lower jaw
  for (let z = 11; z <= 30; z += 2) for (const x of [-5, 4]) head.put(x, -3 + ((z >> 1) & 1), z, BONE); // teeth along the sides
  for (const x of [-4, 3]) { ellipsoid(head, [x, 4, 6], [2, 2, 2], P); head.put(x, 5, 8, GLOW).put(x, 5, 7, GLOW); } // eye bumps
  head.put(-2, 1, 32, NOSE).put(1, 1, 32, NOSE); // nostrils
  scutes(head, -2, 6, [-3, 2], 73);
  parts.head = { shape: finish(head, 73), pivot: [0, 10, 24], parent: "body" };
  const leg = (back, side, seed) => { // short, splayed out to the side
    const l = new Shape();
    capsule(l, [CX, 0, 0], [CX + side * 6, -4, back ? -1 : 1], 3, 2.6, P);
    capsule(l, [CX + side * 6, -4, 0], [CX + side * 7, -8, 1], 2.4, 2, P);
    roundBox(l, [CX + side * 7 - 3, -10, -1], [CX + side * 7 + 3, -8, 5], 0.8, PAW);
    for (const dx of [-2, 0, 2]) l.put(r(CX + side * 7 + dx), -10, 6, BONE);
    return finish(l, seed);
  };
  parts.leg_front_left = { shape: leg(false, -1, 75), pivot: [-9, 9, 14] };
  parts.leg_front_right = { shape: leg(false, 1, 76), pivot: [9, 9, 14] };
  parts.leg_back_left = { shape: leg(true, -1, 77), pivot: [-9, 9, -10] };
  parts.leg_back_right = { shape: leg(true, 1, 78), pivot: [9, 9, -10] };
  const tail = new Shape(); // long, thick at the root, flattened, a double crest
  for (let z = 0; z >= -48; z--) {
    const k = -z / 48, w = 8 * (1 - k * 0.85), hgt = 5 * (1 - k * 0.7);
    for (let x = -Math.ceil(w); x <= Math.ceil(w); x++) for (let y = -Math.ceil(hgt); y <= Math.ceil(hgt); y++) {
      if ((x + 0.5) ** 2 / (w * w) + y * y / (hgt * hgt) > 1) continue;
      tail.put(x, y - Math.round(k * 4), z, y < -hgt * 0.4 ? BELLY : P);
    }
    if (z % 3 === 0) for (const x of k < 0.5 ? [-3, 2] : [-1]) tail.put(x, Math.ceil(hgt) + 1 - Math.round(k * 4), z, DARK);
  }
  parts.tail = { shape: finish(tail, 79), pivot: [0, 9, -18], parent: "body" };
  return { parts, palette: CROC_PALETTE, voxel_scale: 0.25, tail_tilt: 0 }; // the tail lies along the ground
}

// --- The spiders (Plan 9.3) -------------------------------------------------------------------
// One rig for both sizes: a big round hairy abdomen with a pale marking, a small thorax, a head
// with eight glowing eyes and two fangs, and eight jointed legs, two to each leg part (so the
// four-legged walk cycle moves them in diagonal pairs of pairs).
const SPIDER_PALETTE = { ...BEAST_PALETTE, [BELLY]: "#2a2420", [BONE]: "#d8cfb8", [NOSE]: "#120e0c", [GLOW]: "#ff3020", [DARK]: "#141110", [DARK_L]: "#c8b89a" };
function spider() {
  const parts = {};
  const body = new Shape();
  ellipsoid(body, [CX, 13, -12], [10, 9, 12], P); // the abdomen
  ellipsoid(body, [CX, 10, 4], [7, 5, 7], P); // the thorax
  for (const v of body.cells.values()) if (v[1] < 8) v[3] = BELLY;
  for (const v of body.cells.values()) { // a pale hourglass marking on the abdomen's top
    if (v[2] > -3 || v[2] < -21 || v[1] < 17) continue;
    const w = 1.5 + Math.abs(v[2] + 12) * 0.35;
    if (Math.abs(v[0] - CX) < w) v[3] = DARK_L;
  }
  for (const v of body.cells.values()) if (v[3] === P && ((v[0] * 7 + v[1] * 3 + v[2] * 5) % 9 === 0)) v[3] = DARK; // bristles
  parts.body = { shape: finish(body, 81), pivot: [0, 0, 0] };
  const head = new Shape(); // pivot where it meets the thorax
  ellipsoid(head, [CX, 0, 3], [5, 4, 4], P);
  for (const [x, y] of [[-3, 2], [2, 2], [-1, 3], [0, 3], [-4, 0], [3, 0], [-2, 1], [1, 1]]) head.put(x, y, 7, GLOW); // eight eyes
  for (const x of [-3, 2]) capsule(head, [x, -2, 6], [x + (x < 0 ? 1 : -1), -7, 8], 1.4, 0.6, NOSE); // the fangs
  parts.head = { shape: finish(head, 83), pivot: [0, 10, 10], parent: "body" };
  const legs = (side, front, seed) => { // two legs out to one side, each in two segments, knee high
    const l = new Shape();
    for (const dz of front ? [4, 1.5] : [-1.5, -4]) {
      const knee = [CX + side * 13, 7, dz * 2.2], foot = [CX + side * 21, -10, dz * 3.4];
      capsule(l, [CX, 0, dz * 0.6], knee, 1.6, 1.3, P);
      capsule(l, knee, foot, 1.3, 0.7, P);
      for (const t of [0.3, 0.6]) { const p = [knee[0] + (foot[0] - knee[0]) * t, knee[1] + (foot[1] - knee[1]) * t, knee[2] + (foot[2] - knee[2]) * t]; ellipsoid(l, p, [1.5, 1, 1.5], DARK); } // bands
    }
    return finish(l, seed);
  };
  parts.leg_front_left = { shape: legs(-1, true, 85), pivot: [-5, 10, 4] };
  parts.leg_front_right = { shape: legs(1, true, 86), pivot: [5, 10, 4] };
  parts.leg_back_left = { shape: legs(-1, false, 87), pivot: [-5, 10, 2] };
  parts.leg_back_right = { shape: legs(1, false, 88), pivot: [5, 10, 2] };
  return { parts, palette: SPIDER_PALETTE, voxel_scale: 0.25 };
}

export function beastsV2() {
  return { marked_hound: hound(true), marked_boar: boar(), hunter_wolf: hound(false), plague_rat: rat(), slime: slime(), crocodile: croc(), spider: spider() };
}
