// The goblin village's world pieces (Plan 9.2), 10 cm voxels at scale 0.5 (20 per cell), with a
// palette of their own so the older pieces stay as they were: a palisade of sharpened logs and
// its gate between two watch towers, hide huts (on the ground and on stilts), a watch platform,
// a campfire, a cage, a skull totem, heaps of stolen goods, an overturned cart and the King's
// throne of scrap.
import { Shape, GLOW } from "./vox.mjs";
import { ellipsoid, capsule, cylinder, roundBox, noise3 } from "./sculpt.mjs";

const LOG = 80, LOG_D = 81, LOG_L = 82, HIDE = 83, HIDE_D = 84, HIDE_L = 85, BONE = 86, BONE_D = 87, ROPE = 88,
  STONE = 89, STONE_D = 90, ASH = 91, FIRE = 92, IRON = 93, IRON_D = 94, GOLD = 95, GOLD_D = 96, CLOTH = 97, CLOTH_D = 98,
  CRATE = 99, CRATE_D = 100, DARK = 101, MUD = 102;
export const VILLAGE_PALETTE = {
  [LOG]: "#6b4a2e", [LOG_D]: "#4a321e", [LOG_L]: "#8c6840", [HIDE]: "#a0805a", [HIDE_D]: "#7a5e40", [HIDE_L]: "#bfa078",
  [BONE]: "#e6dcc0", [BONE_D]: "#b8ab88", [ROPE]: "#9a8456", [STONE]: "#7a7d76", [STONE_D]: "#565953", [ASH]: "#3a3632",
  [FIRE]: "#ff9a2a", [IRON]: "#8a8c90", [IRON_D]: "#5c5e62", [GOLD]: "#e0b83a", [GOLD_D]: "#a8861e", [CLOTH]: "#4a6a8a",
  [CLOTH_D]: "#7a3a2a", [CRATE]: "#a07848", [CRATE_D]: "#7a5634", [DARK]: "#151210", [MUD]: "#5a4632", [GLOW]: "#ffb040",
};
function paint(s, from, tones, seed) {
  for (const v of s.cells.values()) {
    if (v[3] !== from) continue;
    const n = noise3(v[0] >> 1, v[1] >> 1, v[2] >> 1, seed);
    v[3] = n < 0.3 ? tones[1] : n > 0.82 ? tones[2] ?? tones[0] : tones[0];
  }
  return s;
}
const h = (x, y, z, s = 0) => ((((x * 73856093) ^ (y * 19349663) ^ (z * 83492791) ^ (s * 2654435)) >>> 0) % 1000) / 1000;
// A sharpened log standing upright at (x, z), height top, radius rad.
function stake(s, x, z, top, rad = 3.6, c = LOG) {
  cylinder(s, [x, 0, z], [x, top, z], rad, c);
  for (let k = 1; k <= 8; k++) cylinder(s, [x, top + k, z], [x, top + k, z], rad * (1 - k / 9), k > 6 ? LOG_L : c);
}
// A crate of stolen goods with the merchants' seal (a gold mark).
function crate(s, x, y, z, w = 12, seal = true) {
  s.box(x, y, z, x + w - 1, y + w - 1, z + w - 1, CRATE);
  for (const yy of [y, y + w - 1]) s.box(x, yy, z, x + w - 1, yy, z + w - 1, CRATE_D);
  if (seal) s.box(x + (w >> 1) - 2, y + (w >> 1) - 2, z + w, x + (w >> 1) + 1, y + (w >> 1) + 1, z + w, GOLD);
}
function barrel(s, x, z, y0 = 0) {
  for (let y = 0; y < 16; y++) { const rr = 5 + Math.sin((y / 15) * Math.PI) * 1.2; cylinder(s, [x, y0 + y, z], [x, y0 + y, z], rr, y === 3 || y === 12 ? IRON_D : LOG_L); }
}

export function villagePieces(addAny) {
  const add = (id, shape, opts = {}) => addAny(id, shape, { ...opts, palette: VILLAGE_PALETTE });
  // The palisade (2 cells along x): sharpened logs of uneven height, two cross rails behind.
  const pal = new Shape();
  for (let x = 3; x < 40; x += 7) stake(pal, x, 10, 52 + Math.floor(h(x, 0, 0, 501) * 12));
  for (const y of [12, 38]) pal.box(0, y, 4, 39, y + 2, 5, LOG_D);
  for (let k = 0; k < 3; k++) pal.box(6 + k * 13, 20, 14, 7 + k * 13, 24, 15, ROPE); // lashings
  add("palisade", paint(pal, LOG, [LOG, LOG_D, LOG_L], 503));
  // The gate (6 cells): two watch towers of logs with a roof of hides, the way between open
  // (cells 2-3), a skull over it on a crossbeam.
  const gate = new Shape();
  for (const x0 of [0, 80]) {
    for (const [dx, dz] of [[4, 4], [34, 4], [4, 34], [34, 34]]) stake(gate, x0 + dx, dz, 88, 3.2);
    gate.box(x0, 60, 0, x0 + 39, 63, 39, LOG_D); // the floor of the lookout
    for (let x = x0; x < x0 + 40; x += 4) gate.box(x, 64, 0, x + 1, 74, 1, LOG).box(x, 64, 38, x + 1, 74, 39, LOG);
    for (let k = 0; k < 14; k++) gate.box(x0 - 2 + k, 96 + k, -2 + k, x0 + 41 - k, 96 + k, 41 - k, k % 3 ? HIDE : HIDE_D); // the roof
    for (let y = 0; y < 60; y += 6) gate.box(x0 + 36, y, 18, x0 + 39, y + 1, 21, LOG_L); // a ladder up its side
  }
  gate.box(40, 86, 16, 79, 90, 22, LOG_D); // the crossbeam
  ellipsoid(gate, [59.5, 80, 22], [5, 5, 4], BONE); gate.put(57, 80, 26, DARK).put(62, 80, 26, DARK);
  for (const x of [52, 67]) capsule(gate, [x, 86, 21], [x, 76, 23], 0.8, 0.8, ROPE);
  add("goblin_gate", paint(gate, LOG, [LOG, LOG_D, LOG_L], 505), { footprint: [[0, 0], [1, 0], [0, 1], [1, 1], [4, 0], [5, 0], [4, 1], [5, 1]] });
  // A hide hut (3 cells): a cone of stitched hides on poles, bones on top, a dark doorway.
  const hut = new Shape();
  for (let y = 0; y <= 64; y++) {
    const rr = 28 * (1 - y / 70);
    for (let a = 0; a < 140; a++) {
      const t = (a / 140) * Math.PI * 2, x = Math.round(30 + Math.cos(t) * rr), z = Math.round(30 + Math.sin(t) * rr);
      if (y < 30 && Math.sin(t) > 0.92) { hut.put(x, y, z, DARK); continue; } // the doorway, facing +z
      hut.put(x, y, z, ((Math.floor(a / 18) + (y >> 4)) % 3 === 0) ? HIDE_D : (y % 16 === 0 ? ROPE : HIDE));
    }
  }
  for (let k = 0; k < 5; k++) { const t = k * 1.26; capsule(hut, [30, 58, 30], [30 + Math.cos(t) * 8, 78, 30 + Math.sin(t) * 8], 1.2, 0.8, LOG_D); }
  ellipsoid(hut, [30, 46, 58], [4, 4, 3], BONE); hut.put(28, 47, 61, DARK).put(32, 47, 61, DARK);
  add("goblin_hut", paint(hut, HIDE, [HIDE, HIDE_D, HIDE_L], 507));
  // A hut on stilts (3 cells): four poles, a plank floor at 1.8 m, a hide hut on it, a ladder.
  const sh = new Shape();
  for (const [x, z] of [[6, 6], [52, 6], [6, 52], [52, 52]]) cylinder(sh, [x, 0, z], [x, 38, z], 3, LOG_D);
  sh.box(0, 36, 0, 59, 39, 59, LOG);
  for (let y = 40; y <= 82; y++) {
    const rr = 24 * (1 - (y - 40) / 50);
    for (let a = 0; a < 120; a++) { const t = (a / 120) * Math.PI * 2, x = Math.round(30 + Math.cos(t) * rr), z = Math.round(30 + Math.sin(t) * rr); sh.put(x, y, z, y < 60 && Math.sin(t) > 0.9 ? DARK : ((a >> 4) % 2 ? HIDE : HIDE_D)); }
  }
  for (let y = 0; y < 38; y += 5) sh.box(24, y, 62, 35, y + 1, 63, LOG_L);
  for (const x of [24, 35]) sh.box(x, 0, 62, x, 38, 63, LOG_D);
  add("stilt_hut", paint(sh, LOG, [LOG, LOG_D, LOG_L], 509), { footprint: [[0, 0], [2, 0], [0, 2], [2, 2]] });
  // A watch platform (2 cells): four poles, a floor at 3 m with a railing, a hide awning.
  const wp = new Shape();
  for (const [x, z] of [[4, 4], [35, 4], [4, 35], [35, 35]]) cylinder(wp, [x, 0, z], [x, 76, z], 2.6, LOG_D);
  wp.box(0, 58, 0, 39, 61, 39, LOG);
  for (let x = 0; x < 40; x += 4) wp.box(x, 62, 0, x + 1, 70, 1, LOG_L).box(x, 62, 38, x + 1, 70, 39, LOG_L);
  wp.box(0, 76, 0, 39, 77, 39, HIDE_D);
  for (const [a, b] of [[[4, 10, 4], [35, 50, 35]], [[35, 10, 4], [4, 50, 35]]]) capsule(wp, a, b, 1.2, 1.2, LOG_D); // braces
  add("watch_platform", paint(wp, LOG, [LOG, LOG_D, LOG_L], 511), { footprint: [[0, 0], [1, 0], [0, 1], [1, 1]] });
  // A campfire: a ring of stones, crossed logs, embers and flames (it glows).
  const fire = new Shape();
  for (let a = 0; a < 12; a++) { const t = (a / 12) * Math.PI * 2; roundBox(fire, [Math.round(10 + Math.cos(t) * 8) - 2, 0, Math.round(10 + Math.sin(t) * 8) - 2], [Math.round(10 + Math.cos(t) * 8) + 1, 3, Math.round(10 + Math.sin(t) * 8) + 1], 1, a % 2 ? STONE : STONE_D); }
  fire.box(4, 0, 4, 16, 0, 16, ASH);
  for (const [a, b] of [[[4, 1, 6], [16, 4, 14]], [[4, 1, 14], [16, 4, 6]]]) capsule(fire, a, b, 1.4, 1.4, LOG_D);
  for (let k = 0; k < 14; k++) { const x = 7 + (k * 7) % 7, z = 7 + (k * 5) % 7, top = 5 + (k * 3) % 8; fire.box(x, 3, z, x, top, z, k % 3 ? GLOW : FIRE); }
  add("goblin_campfire", fire);
  // A cage of lashed poles (2 cells), its door hanging open, bones inside.
  const cage = new Shape();
  for (let k = 0; k < 40; k += 5) { cage.box(k, 0, 0, k + 1, 40, 1, LOG).box(k, 0, 38, k + 1, 40, 39, LOG); cage.box(0, 0, k, 1, 40, k + 1, LOG); if (k < 15 || k > 30) cage.box(38, 0, k, 39, 40, k + 1, LOG); }
  cage.box(0, 41, 0, 39, 43, 39, LOG_D);
  for (let z = 15; z <= 30; z += 5) cage.box(40 + (z - 15), 0, 30 + Math.floor((z - 15) * 0.6), 41 + (z - 15), 38, 31 + Math.floor((z - 15) * 0.6), LOG);
  ellipsoid(cage, [18, 3, 20], [4, 3, 4], BONE); cage.box(10, 0, 26, 24, 1, 27, BONE_D);
  add("goblin_cage", paint(cage, LOG, [LOG, LOG_D, LOG_L], 513));
  // A totem: a pole of skulls and horns, feathers and a hide banner.
  const tot = new Shape();
  cylinder(tot, [10, 0, 10], [10, 80, 10], 2.4, LOG_D);
  for (const y of [30, 50, 68]) { ellipsoid(tot, [10, y, 12], [5, 5, 4.5], BONE); tot.put(8, y, 16, DARK).put(12, y, 16, DARK).box(8, y - 3, 16, 12, y - 3, 16, DARK); }
  for (const side of [-1, 1]) capsule(tot, [10 + side * 4, 72, 10], [10 + side * 12, 84, 8], 1.6, 0.5, BONE_D);
  tot.box(12, 36, 9, 22, 48, 9, CLOTH_D);
  add("goblin_totem", tot, { footprint: [[0, 0]] });
  // A heap of stolen goods (2 cells): sealed crates, barrels, sacks, a cart wheel, coins.
  const loot = new Shape();
  crate(loot, 2, 0, 4); crate(loot, 15, 0, 6); crate(loot, 6, 12, 6); crate(loot, 24, 0, 20, 10);
  barrel(loot, 30, 8); barrel(loot, 8, 30);
  ellipsoid(loot, [20, 3, 30], [6, 4, 5], CLOTH); ellipsoid(loot, [28, 3, 32], [4, 4, 4], CLOTH_D); // sacks
  for (let a = 0; a < 60; a++) { const t = (a / 60) * Math.PI * 2; loot.box(Math.round(36 + Math.cos(t) * 9), Math.round(9 + Math.sin(t) * 9), 34, Math.round(36 + Math.cos(t) * 9), Math.round(9 + Math.sin(t) * 9), 35, LOG_D); } // a wheel
  for (let k = 0; k < 6; k++) capsule(loot, [36, 9, 34], [36 + Math.cos(k) * 9, 9 + Math.sin(k) * 9, 34], 0.6, 0.6, LOG_D);
  ellipsoid(loot, [14, 1, 32], [5, 2, 4], GOLD);
  add("loot_pile", paint(loot, CRATE, [CRATE, CRATE_D, CRATE], 515));
  // An overturned cart (3 x 2 cells): on its side, a wheel in the air, its load spilled.
  const cart = new Shape();
  cart.box(0, 0, 6, 59, 22, 9, CRATE).box(0, 0, 9, 59, 2, 34, CRATE_D).box(0, 20, 9, 59, 22, 30, CRATE);
  for (const x of [12, 46]) for (let a = 0; a < 60; a++) { const t = (a / 60) * Math.PI * 2; cart.box(Math.round(x + Math.cos(t) * 10), Math.round(12 + Math.sin(t) * 10), 3, Math.round(x + Math.cos(t) * 10), Math.round(12 + Math.sin(t) * 10), 5, LOG_D); }
  cart.box(60, 2, 14, 78, 4, 16, LOG_D); // the shaft, snapped
  crate(cart, 20, 0, 36, 10); barrel(cart, 44, 44); ellipsoid(cart, [10, 3, 42], [6, 3, 4], CLOTH);
  for (let k = 0; k < 4; k++) capsule(cart, [30 + k * 3, 0, 46], [33 + k * 3, 0, 52], 0.8, 0.8, k % 2 ? BONE : ROPE);
  add("overturned_cart", paint(cart, CRATE, [CRATE, CRATE_D, CRATE], 517));
  // The King's throne of scrap (3 x 2 cells): crates for a seat, cart wheels for a back, shields
  // and swords stuck in, gold heaped at its feet, a hide over the seat.
  const th = new Shape();
  th.box(4, 0, 4, 55, 18, 34, CRATE); th.box(2, 18, 2, 57, 22, 36, HIDE);
  for (const x of [12, 30, 48]) for (let a = 0; a < 70; a++) { const t = (a / 70) * Math.PI * 2; th.box(Math.round(x + Math.cos(t) * 13), Math.round(42 + Math.sin(t) * 18), 2, Math.round(x + Math.cos(t) * 13), Math.round(42 + Math.sin(t) * 18), 5, LOG_D); }
  th.box(4, 18, 2, 55, 60, 6, LOG);
  for (const [x, y] of [[10, 48], [30, 62], [50, 48]]) { ellipsoid(th, [x, y, 7], [6, 7, 1.5], IRON); th.box(x - 1, y - 2, 9, x, y + 2, 9, GOLD); }
  for (const x of [20, 40]) th.box(x, 50, 3, x + 1, 86, 4, IRON_D).box(x - 3, 58, 3, x + 4, 59, 4, IRON_D);
  ellipsoid(th, [30, 74, 5], [7, 6, 5], BONE); th.put(27, 75, 10, DARK).put(32, 75, 10, DARK);
  for (const [x, z] of [[8, 40], [22, 42], [40, 41], [52, 38]]) ellipsoid(th, [x, 2, z], [6, 3, 4], GOLD);
  crate(th, 0, 0, 36, 8); barrel(th, 58, 30);
  add("scrap_throne", paint(th, CRATE, [CRATE, CRATE_D, CRATE], 519));
  void MUD; void GOLD_D;
}
