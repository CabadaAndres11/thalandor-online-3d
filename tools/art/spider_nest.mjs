// The spiders' nest on the road to the capital (Plan 9.3), 10 cm voxels at scale 0.5 (20 per
// cell), with a palette of their own: great webs strung between two dead trunks, a web sheet
// over the ground, clusters of pale eggs in silk, a wrapped victim and a funnel nest.
import { Shape } from "./vox.mjs";
import { ellipsoid, capsule, cylinder, noise3 } from "./sculpt.mjs";

const SILK = 110, SILK_D = 111, EGG = 112, EGG_D = 113, BARK = 114, BARK_D = 115, DARK = 116, WRAP = 117;
export const NEST_PALETTE = {
  [SILK]: "#e8e6de", [SILK_D]: "#bdb9ac", [EGG]: "#e6dcb4", [EGG_D]: "#c2b48a", [BARK]: "#5e5247", [BARK_D]: "#3f362e",
  [DARK]: "#151210", [WRAP]: "#d4cfc0",
};
const h = (x, y, z, s = 0) => ((((x * 73856093) ^ (y * 19349663) ^ (z * 83492791) ^ (s * 2654435)) >>> 0) % 1000) / 1000;
// A thread between two points (one voxel thick).
function thread(s, a, b, c = SILK) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  for (let k = 0; k <= n; k++) s.put(Math.round(a[0] + (b[0] - a[0]) * k / n), Math.round(a[1] + (b[1] - a[1]) * k / n), Math.round(a[2] + (b[2] - a[2]) * k / n), c);
}
// An orb web in the plane z = zc, centre (cx, cy), radius R, sagging a little.
function orb(s, cx, cy, zc, R, seed) {
  const spokes = 12;
  for (let k = 0; k < spokes; k++) { const t = (k / spokes) * Math.PI * 2; thread(s, [cx, cy, zc], [cx + Math.cos(t) * R, cy + Math.sin(t) * R, zc]); }
  for (let r = 4; r < R; r += 4) for (let k = 0; k < spokes; k++) {
    if (h(k, r, 0, seed) < 0.12) continue; // torn
    const t0 = (k / spokes) * Math.PI * 2, t1 = ((k + 1) / spokes) * Math.PI * 2;
    thread(s, [cx + Math.cos(t0) * r, cy + Math.sin(t0) * r, zc], [cx + Math.cos(t1) * r, cy + Math.sin(t1) * r, zc], r > R - 6 ? SILK_D : SILK);
  }
}
function trunk(s, x, z, top, seed) { // a dead trunk with a couple of bare branches
  cylinder(s, [x, 0, z], [x, top, z], 3.4, BARK);
  for (let k = 0; k < 3; k++) { const t = k * 2.1 + seed, y = top - 14 - k * 10; capsule(s, [x, y, z], [x + Math.cos(t) * 12, y + 10, z + Math.sin(t) * 12], 1.4, 0.6, BARK_D); }
}
function eggs(s, cx, cz, n, seed) {
  ellipsoid(s, [cx, 2, cz], [9, 3, 9], SILK_D);
  for (let k = 0; k < n; k++) { const t = k * 2.4, rr = 2 + (k % 3) * 2.2; ellipsoid(s, [cx + Math.cos(t) * rr, 4 + (k % 2) * 2, cz + Math.sin(t) * rr], [2, 2.4, 2], h(k, 0, 0, seed) < 0.3 ? EGG_D : EGG); }
}

export function nestPieces(addAny) {
  const add = (id, shape, opts = {}) => addAny(id, shape, { ...opts, palette: NEST_PALETTE });
  // A great web between two dead trunks (3 cells along x).
  const wt = new Shape();
  trunk(wt, 4, 10, 90, 1); trunk(wt, 55, 10, 84, 4);
  orb(wt, 30, 46, 10, 24, 601);
  for (const [a, b] of [[[4, 70, 10], [14, 64, 10]], [[55, 72, 10], [46, 64, 10]], [[4, 22, 10], [14, 28, 10]], [[55, 24, 10], [46, 28, 10]]]) thread(wt, a, b); // anchors
  add("web_trees", wt, { footprint: [[0, 0], [2, 0]] });
  // A sheet of web over the ground (3 x 2 cells), flat and walkable.
  const sh = new Shape();
  for (let x = 0; x < 60; x++) for (let z = 0; z < 40; z++) {
    const n = noise3(x >> 2, 0, z >> 2, 603);
    const edge = Math.hypot((x - 29.5) / 30, (z - 19.5) / 20); // thinning out to a ragged oval edge
    if (edge > 0.75 + n * 0.35) continue;
    if (((x + z) % 5 === 0 || (x - z + 100) % 7 === 0) && n > 0.25) sh.put(x, 0, z, n > 0.7 ? SILK_D : SILK);
  }
  add("web_ground", sh, { footprint: [], flat: true });
  // A cluster of eggs in silk.
  const eg = new Shape();
  eggs(eg, 10, 10, 9, 605);
  add("spider_eggs", eg, { footprint: [] });
  // A wrapped victim: a cocoon of silk, a hand and a boot sticking out.
  const co = new Shape();
  capsule(co, [4, 4, 10], [34, 5, 10], 4.5, 3.8, WRAP);
  for (const v of co.cells.values()) if ((v[0] + v[1] * 2) % 5 === 0) v[3] = SILK_D;
  co.box(35, 2, 8, 38, 6, 12, BARK_D); // a boot
  co.box(14, 9, 12, 15, 11, 13, EGG_D); // fingers
  add("cocoon", co, { footprint: [] });
  // A funnel nest (2 cells): a cone of thick silk round a dark hole, threads out to the ground.
  const fn = new Shape();
  for (let y = 0; y <= 24; y++) {
    const ro = 18 - y * 0.35, ri = Math.max(0, 4 + (y - 14) * 0.9);
    for (let a = 0; a < 100; a++) { const t = (a / 100) * Math.PI * 2; for (let r = ri; r <= ro; r += 1) fn.put(Math.round(20 + Math.cos(t) * r), y, Math.round(20 + Math.sin(t) * r), r <= ri + 1 && y > 14 ? DARK : (h(a >> 2, y >> 2, 0, 607) < 0.3 ? SILK_D : SILK)); }
  }
  for (let k = 0; k < 10; k++) { const t = k * 0.63; thread(fn, [20 + Math.cos(t) * 12, 18, 20 + Math.sin(t) * 12], [20 + Math.cos(t) * 30, 0, 20 + Math.sin(t) * 30]); }
  eggs(fn, 34, 34, 5, 609);
  add("funnel_nest", fn);
}
