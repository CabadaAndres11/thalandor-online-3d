// The Whispering Wood and the Bastion of Vhalor (Plan 9.5): grey-green whispering trees with
// hanging moss, giant trees with buttress roots, roots that arch over the way, slabs of an old
// road, the ruins of an older people (walls, an arch, columns, a tower stump), the violet foci
// of the blight, the Resistance's outpost (barricade, watchtower) and the fortress taken by the
// spore (walls, towers, the gatehouse, the keep), with the rows of cultivated mushrooms that line
// its causeway. 20 voxels per cell (scale 0.5), like the rest of the world.
import { Shape, GLOW } from "./vox.mjs";
import { ellipsoid, capsule, cylinder } from "./sculpt.mjs";
import { mushroom } from "./fungal_world.mjs";
import { VALLEY_PALETTE } from "./fungal_valley.mjs";

const MYC = 108, MYC_D = 109, ROOT = 110, ROOT_D = 111, STONE = 112, STONE_D = 113, WOOD = 114, WOOD_D = 115,
  BRONZE = 116, ROOF = 119;
const PURP = 121, PURP_D = 122, PURP_L = 123, MOSS = 124, PALE = 125, IRON = 127, STONE_L = 128, VOID = 129,
  ROOF_L = 130, MOSS_D = 131, EARTH = 132;
const BARK = 133, BARK_D = 134, LEAF = 135, LEAF_D = 136, LEAF_L = 137, HANG = 138, OLD = 139, OLD_D = 140,
  OLD_L = 141, CLOTH = 142, CLOTH_D = 143, SAND = 144, FORT = 145, FORT_D = 146, FORT_L = 147;
export const FOREST_PALETTE = {
  ...VALLEY_PALETTE,
  [BARK]: "#4d4238", [BARK_D]: "#332b24", [LEAF]: "#46523a", [LEAF_D]: "#323d2c", [LEAF_L]: "#5e6a48", [HANG]: "#8c9478",
  [OLD]: "#8a8578", [OLD_D]: "#5f5b52", [OLD_L]: "#a8a294", [CLOTH]: "#7a2e2a", [CLOTH_D]: "#55201d", [SAND]: "#8a7a5a",
  [FORT]: "#6c6a66", [FORT_D]: "#4a4845", [FORT_L]: "#86837d",
};
const WARM = { ...FOREST_PALETTE, [GLOW]: "#ffb85a" };
const h = (x, y, z, s = 0) => ((((x * 73856093) ^ (y * 19349663) ^ (z * 83492791) ^ (s * 2654435)) >>> 0) % 1000) / 1000;
const r = Math.round;

// A hollow blob of leaves (a shell `t` thick, ragged by noise): canopies without the dead inside.
function leaves(s, [cx, cy, cz], [rx, ry, rz], seed, t = 4) {
  for (let x = r(cx - rx); x <= r(cx + rx); x++) for (let y = r(cy - ry); y <= r(cy + ry); y++) for (let z = r(cz - rz); z <= r(cz + rz); z++) {
    const d = Math.hypot((x - cx) / rx, (y - cy) / ry, (z - cz) / rz), n = (h(x >> 2, y >> 2, z >> 2, seed) - 0.5) * 0.25;
    if (d > 1 + n || d < 1 - t / Math.min(rx, ry, rz) + n) continue;
    const k = h(x >> 1, y >> 1, z >> 1, seed + 1);
    s.put(x, y, z, y < cy - ry * 0.3 ? LEAF_D : (k < 0.2 ? LEAF_L : (k < 0.45 ? LEAF_D : LEAF)));
  }
}
// Strands of grey moss hanging from the underside of a canopy.
function hanging(s, [cx, cy, cz], R, n, seed) {
  for (let k = 0; k < n; k++) {
    const a = h(k, 1, 0, seed) * Math.PI * 2, d = R * (0.3 + h(k, 2, 0, seed) * 0.6), x = r(cx + Math.cos(a) * d), z = r(cz + Math.sin(a) * d);
    const len = 6 + r(h(k, 3, 0, seed) * 14);
    for (let y = 0; y < len; y++) s.put(x + (y > len / 2 ? 1 : 0), cy - y, z, HANG);
  }
}
// A twisted trunk: capsules from the ground up through a few bends.
function trunk(s, x, z, top, rad, seed) {
  let p = [x, 0, z];
  for (let k = 1; k <= 4; k++) {
    const q = [x + (h(k, 0, 0, seed) - 0.5) * rad * 1.6, top * k / 4, z + (h(k, 1, 0, seed) - 0.5) * rad * 1.6];
    capsule(s, p, q, rad * (1.15 - k * 0.12), rad * (1.05 - k * 0.12), BARK); p = q;
  }
  for (const v of s.cells.values()) if (v[3] === BARK && h(v[0] >> 1, v[1] >> 2, v[2] >> 1, seed + 2) < 0.35) v[3] = BARK_D;
  return p;
}
// Roots splaying from a trunk's foot over the ground.
function roots(s, x, z, n, len, rad, seed) {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + h(k, 0, 0, seed), l = len * (0.6 + h(k, 1, 0, seed) * 0.5);
    capsule(s, [x, rad * 1.2, z], [x + Math.cos(a) * l * 0.5, rad * 0.5, z + Math.sin(a) * l * 0.5], rad, rad * 0.6, k % 2 ? ROOT : BARK_D);
    capsule(s, [x + Math.cos(a) * l * 0.5, rad * 0.5, z + Math.sin(a) * l * 0.5], [x + Math.cos(a + 0.3) * l, 0, z + Math.sin(a + 0.3) * l], rad * 0.6, rad * 0.25, ROOT_D);
  }
}
// Stone with courses: `pal` = [main, dark, light].
const masonry = (x, y, z, seed, [M, D, L]) => (y % 6 === 0 ? D : (h(x >> 2, y / 6 | 0, z >> 2, seed) < 0.15 ? L : (h(x >> 2, y / 6 | 0, z >> 2, seed + 1) < 0.12 ? D : M)));
const OLDS = [OLD, OLD_D, OLD_L], FORTS = [FORT, FORT_D, FORT_L];
// Moss over what faces the sky; blight in blobs (violet veins); mycelium dripping down walls.
function moss(s, seed, chance) {
  for (const v of s.cells.values()) if ([OLD, OLD_L, FORT, FORT_L, STONE].includes(v[3]) && !s.cells.has(`${v[0]},${v[1] + 1},${v[2]}`) && h(v[0] >> 1, 0, v[2] >> 1, seed) < chance) v[3] = h(v[0], 1, v[2], seed) < 0.5 ? MOSS : MOSS_D;
}
function blight(s, blobs) {
  for (const v of s.cells.values()) {
    if (![OLD, OLD_D, OLD_L, FORT, FORT_D, FORT_L].includes(v[3])) continue;
    for (const [bx, by, bz, br] of blobs) {
      const d = Math.hypot(v[0] - bx, (v[1] - by) * 0.7, v[2] - bz) / br + (h(v[0] >> 1, v[1] >> 1, v[2] >> 1, 77) - 0.5) * 0.5;
      if (d < 0.55) v[3] = h(v[0], v[1], v[2], 78) < 0.3 ? PURP : PURP_D;
      else if (d < 0.9 && h(v[0] >> 1, v[1] >> 1, v[2] >> 1, 79) < 0.35) v[3] = PURP_D;
    }
  }
}
function drip(s, seed, chance) { // pale mycelium running down from the tops of walls
  const tops = [...s.cells.values()].filter((v) => [FORT, FORT_D, FORT_L].includes(v[3]) && !s.cells.has(`${v[0]},${v[1] + 1},${v[2]}`));
  for (const [x, y, z] of tops) {
    if (h(x >> 1, 0, z >> 1, seed) > chance) continue;
    const len = 3 + r(h(x, 1, z, seed) * 12);
    for (let k = 0; k <= len; k++) { const key = `${x},${y - k},${z}`; if (s.cells.has(key)) s.cells.get(key)[3] = k > len - 4 ? MYC_D : (k < 2 ? MYC : FORT_L); }
  }
}
// A violet crystal from `a` towards `dir`, glowing at the tip; a clump of them.
function crystal(s, a, dir, len, rad) {
  const b = [a[0] + dir[0] * len, a[1] + dir[1] * len, a[2] + dir[2] * len];
  capsule(s, a, b, rad, rad * 0.35, PURP);
  for (const v of s.cells.values()) if (v[3] === PURP && Math.hypot(v[0] - b[0], v[1] - b[1], v[2] - b[2]) < rad * 0.9) v[3] = GLOW;
  for (const v of s.cells.values()) if (v[3] === PURP && h(v[0], v[1], v[2], 5) < 0.25) v[3] = PURP_L;
}
function clump(s, x, y, z, n, size, seed) {
  for (let k = 0; k < n; k++) {
    const t = h(k, 1, 0, seed) * Math.PI * 2, up = 0.6 + h(k, 2, 0, seed) * 0.4, d = [Math.cos(t) * 0.5, up, Math.sin(t) * 0.5], m = Math.hypot(...d);
    crystal(s, [x + Math.cos(t) * size * 0.3, y, z + Math.sin(t) * size * 0.3], d.map((c) => c / m), size * (0.5 + h(k, 3, 0, seed) * 0.7), 1.6 + size * 0.12);
  }
}
const cells = (w, d) => { const f = []; for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) f.push([x, z]); return f; };

export function fungalForestPieces(addAny) {
  const add = (id, shape, opts = {}) => addAny(id, shape, { palette: FOREST_PALETTE, ...opts });

  // Whispering trees (1 cell, about 5 m): a twisted grey trunk, a ragged canopy of dull green,
  // grey moss hanging from it. Two shapes.
  for (const [id, seed, top] of [["whisper_tree_a", 801, 70], ["whisper_tree_b", 811, 82]]) {
    const s = new Shape(), t = trunk(s, 10, 10, top, 3.4, seed);
    roots(s, 10, 10, 4, 14, 2.4, seed + 1);
    for (const [k, b] of [[0, [-14, 8, 4]], [1, [12, 4, -6]], [2, [2, 14, 10]]]) capsule(s, [t[0], top * 0.7, t[2]], [t[0] + b[0], top * 0.7 + b[1], t[2] + b[2]], 1.8, 1, BARK_D);
    for (const [k, c] of [[0, [t[0], top + 12, t[2], 20, 14, 20]], [1, [t[0] - 14, top + 4, t[2] + 4, 12, 10, 12]], [2, [t[0] + 12, top + 2, t[2] - 6, 12, 9, 12]], [3, [t[0] + 2, top + 8, t[2] + 12, 11, 9, 11]]])
      { leaves(s, [c[0], c[1], c[2]], [c[3], c[4], c[5]], seed + 3 + k); hanging(s, [c[0], c[1] - c[4] * 0.6, c[2]], c[3], 7, seed + 9 + k); }
    add(id, s, { footprint: [[0, 0]], range: 120 });
  }
  // A giant tree (2 x 2 cells, about 10 m): a massive trunk on buttress roots, its canopy a
  // few great blobs high up, moss hanging in curtains.
  for (const [id, seed] of [["whisper_tree_giant", 821]]) {
    const s = new Shape(), t = trunk(s, 20, 20, 160, 9, seed);
    roots(s, 20, 20, 7, 44, 6, seed + 1);
    for (const b of [[-40, 30, 10], [34, 24, -20], [6, 36, 36], [-10, 40, -34]]) capsule(s, [t[0], 140, t[2]], [t[0] + b[0], 140 + b[1], t[2] + b[2]], 4.5, 2.4, BARK_D);
    for (const [k, c] of [[0, [t[0], 196, t[2], 40, 26, 40]], [1, [t[0] - 40, 178, t[2] + 10, 26, 18, 26]], [2, [t[0] + 34, 172, t[2] - 20, 26, 18, 26]], [3, [t[0] + 6, 182, t[2] + 38, 24, 16, 24]], [4, [t[0] - 12, 186, t[2] - 34, 24, 16, 24]]])
      { leaves(s, [c[0], c[1], c[2]], [c[3], c[4], c[5]], seed + 3 + k, 5); hanging(s, [c[0], c[1] - c[4] * 0.6, c[2]], c[3], 18, seed + 9 + k); }
    add(id, s, { footprint: cells(2, 2), range: 220 });
  }
  // A root arching over the way (4 cells along x; you walk beneath it), and roots crawling flat
  // over the ground (3 x 3 cells, no footprint).
  {
    const s = new Shape();
    let p = [6, 0, 10];
    for (let k = 1; k <= 12; k++) { const u = k / 12, q = [6 + u * 68, Math.sin(u * Math.PI) * 58, 10 + Math.sin(u * 9) * 3]; capsule(s, p, q, 6 - Math.sin(u * Math.PI) * 2.5, 6 - Math.sin(u * Math.PI) * 2.5, k % 3 ? ROOT : BARK_D); p = q; }
    for (const x of [8, 72]) roots(s, x, 10, 4, 14, 2.5, 831 + x);
    for (const v of s.cells.values()) if (v[1] > 20 && h(v[0] >> 1, v[1] >> 1, v[2] >> 1, 833) < 0.15) v[3] = MOSS;
    hanging(s, [40, 52, 10], 18, 10, 835);
    add("root_arch", s, { footprint: [[0, 0], [3, 0]], range: 140 });
    const g = new Shape();
    roots(g, 30, 30, 9, 56, 3.2, 837);
    for (const v of [...g.cells.values()]) if (v[1] > 4) g.cells.delete(`${v[0]},${v[1]},${v[2]}`);
    add("roots_ground", g, { footprint: [], flat: true });
  }
  // Slabs of an old paved road (2 x 2 cells, flat): worn flags, gaps of earth and grass.
  {
    const s = new Shape();
    for (let x = 0; x < 40; x++) for (let z = 0; z < 40; z++) {
      const fx = (x + ((z / 8 | 0) % 2) * 4) / 8 | 0, fz = z / 8 | 0;
      if (h(fx, 0, fz, 841) < 0.28) continue; // a missing slab
      if ((x + ((z / 8 | 0) % 2) * 4) % 8 === 0 || z % 8 === 0) { s.put(x, 0, z, h(x, 0, z, 842) < 0.5 ? EARTH : MOSS_D); continue; }
      const k = h(fx, 1, fz, 843);
      s.put(x, k < 0.4 ? 1 : 0, z, k < 0.2 ? OLD_L : (k < 0.6 ? OLD : OLD_D));
    }
    moss(s, 845, 0.12);
    add("old_road", s, { footprint: [], flat: true });
  }

  // The ruins of an older people: a broken wall with an arched window (3 cells along x), a
  // standing arch (3 cells; you walk under it), a column and a fallen one, a tower stump (3 x 3).
  {
    const s = new Shape();
    for (let x = 0; x < 60; x++) {
      const top = 30 + r(Math.abs(Math.sin(x * 0.11 + 1)) * 40 + h(x >> 2, 0, 0, 851) * 10);
      for (let y = 0; y < top; y++) for (let z = 4; z < 16; z++) {
        if (Math.abs(x - 30) < 6 && y > 18 && (y < 34 || Math.hypot(x - 30, y - 34) < 6)) continue; // the window
        s.put(x, y, z, masonry(x, y, z, 852, OLDS));
      }
    }
    for (let k = 0; k < 9; k++) ellipsoid(s, [4 + h(k, 0, 0, 853) * 52, 2, 16 + h(k, 1, 0, 853) * 4], [3, 2.5, 3], k % 2 ? OLD_D : OLD);
    moss(s, 854, 0.6); blight(s, [[46, 10, 14, 14]]);
    add("ruin_wall", s, { footprint: [[0, 0], [1, 0], [2, 0]], range: 140 });
    const a = new Shape();
    for (const x0 of [2, 44]) for (let y = 0; y < 72; y++) for (let x = x0; x < x0 + 14; x++) for (let z = 4; z < 16; z++) a.put(x, y, z, masonry(x, y, z, 861, OLDS));
    for (let x = 2; x < 58; x++) for (let y = 60; y < 90; y++) for (let z = 4; z < 16; z++) { // the arch, its keystone side fallen
      if (Math.hypot(x - 30, y - 62) < 16) continue;
      if (x > 34 && x < 44 && y > 76) continue;
      a.put(x, y, z, masonry(x, y, z, 862, OLDS));
    }
    for (let k = 0; k < 5; k++) ellipsoid(a, [36 + k * 3, 2, 20 + (k % 2) * 3], [3, 2.5, 3], OLD_D);
    moss(a, 863, 0.6); blight(a, [[52, 30, 16, 16]]);
    add("ruin_arch", a, { footprint: [[0, 0], [2, 0]], range: 160 });
    const c = new Shape();
    for (let y = 0; y < 76; y++) for (let x = 2; x < 18; x++) for (let z = 2; z < 18; z++) {
      const d = Math.hypot(x - 9.5, z - 9.5);
      const top = 62 + r(h(x >> 1, 0, z >> 1, 871) * 12);
      if (y > top) continue;
      if (y < 4 || (y > top - 4 && y > 58) ? d < 8 : d < 5.5 + (Math.floor(Math.atan2(z - 9.5, x - 9.5) * 4) % 2) * 0.6) c.put(x, y, z, masonry(x, y, z, 872, OLDS));
    }
    moss(c, 873, 0.6);
    add("ruin_column", c, { footprint: [[0, 0]], range: 140 });
    const f = new Shape();
    for (const [x0, x1] of [[2, 26], [30, 58]]) cylinder(f, [x0, 6, 10], [x1, 6 + (x0 > 2 ? 1 : 0), 10], 5.5, OLD);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 16; x++) for (let z = 2; z < 18; z++) f.put(x, y, z, OLD_D);
    for (const v of f.cells.values()) if (v[3] === OLD && h(v[0] >> 2, 0, v[2] >> 1, 875) < 0.25) v[3] = OLD_D;
    moss(f, 876, 0.5);
    add("ruin_column_fallen", f, { footprint: [[0, 0], [1, 0], [2, 0]] });
    const t = new Shape();
    for (let y = 0; y < 110; y++) for (let x = 0; x < 60; x++) for (let z = 0; z < 60; z++) {
      const d = Math.hypot(x - 29.5, z - 29.5), ang = Math.atan2(z - 29.5, x - 29.5);
      if (d > 28 || d < 22) continue;
      const top = 50 + r((Math.sin(ang * 2 + 0.7) + 1) * 26 + h(r(ang * 8), 0, 0, 881) * 10);
      if (y > top) continue;
      if (z > 50 && Math.abs(x - 29.5) < 6 && (y < 26 || Math.hypot(x - 29.5, y - 26) < 6)) continue; // the doorway (front)
      if (y > 60 && y < 74 && Math.abs(Math.sin(ang * 3)) < 0.12) continue; // slits
      t.put(x, y, z, masonry(x, y, z, 882, OLDS));
    }
    for (let k = 0; k < 10; k++) ellipsoid(t, [8 + h(k, 0, 0, 883) * 44, 2, 8 + h(k, 1, 0, 883) * 44], [3.5, 3, 3.5], k % 2 ? OLD_D : OLD);
    moss(t, 884, 0.6); blight(t, [[6, 30, 30, 18], [40, 90, 10, 14]]);
    clump(t, 4, 0, 30, 4, 16, 885);
    const fp = cells(3, 3).filter(([x, z]) => !(x === 1 && z >= 1)); // the inside and the doorway are open
    add("ruin_tower", t, { footprint: fp, range: 180 });
  }
  // A focus of the blight (2 x 2 cells): a pool of glowing mycelium, violet veins, crystals.
  {
    const s = new Shape();
    for (let x = 0; x < 40; x++) for (let z = 0; z < 40; z++) {
      const d = Math.hypot(x - 20, z - 20) + (h(x >> 2, 0, z >> 2, 891) - 0.5) * 6;
      if (d < 9) s.put(x, 0, z, h(x, 0, z, 892) < 0.3 ? GLOW : PURP_L);
      else if (d < 15) s.put(x, 0, z, h(x >> 1, 0, z >> 1, 893) < 0.5 ? PURP : PURP_D);
      else if (d < 20 && h(x, 0, z, 894) < 0.4) s.put(x, 0, z, PURP_D);
    }
    clump(s, 20, 0, 20, 8, 26, 895); clump(s, 8, 0, 30, 3, 12, 896); clump(s, 32, 0, 8, 3, 12, 897);
    mushroom(s, 30, 30, 14, 5, 898, true);
    add("blight_focus", s, { footprint: [[0, 0], [1, 0], [0, 1], [1, 1]], range: 140 });
  }

  // The Resistance: a barricade (2 cells along x) of crossed stakes, crates and sacks, and a
  // watchtower (2 x 2 cells, about 7 m) on four log legs with a ladder, a roofed platform and
  // a lantern (warm light).
  {
    const s = new Shape();
    for (const x of [6, 22, 36]) { capsule(s, [x - 8, 0, 4], [x + 6, 26, 14], 1.6, 1.2, WOOD); capsule(s, [x + 8, 0, 4], [x - 6, 26, 14], 1.6, 1.2, WOOD_D); }
    cylinder(s, [0, 14, 9], [40, 14, 9], 1.6, WOOD_D);
    s.box(2, 0, 14, 13, 11, 25, WOOD).box(3, 11, 15, 12, 11, 24, WOOD_D).box(26, 0, 15, 35, 9, 24, WOOD_D);
    for (let k = 0; k < 7; k++) ellipsoid(s, [15 + (k % 4) * 3, 2 + (k > 3 ? 4 : 0), 19 + (k % 2) * 2], [3, 2.2, 2.4], SAND);
    add("barricade", s, { footprint: [[0, 0], [1, 0]], range: 120 });
    const w = new Shape();
    for (const [x, z] of [[4, 4], [35, 4], [4, 35], [35, 35]]) cylinder(w, [x, 0, z], [x + (x < 20 ? 2 : -2), 112, z + (z < 20 ? 2 : -2)], 2, WOOD);
    for (const y of [30, 70]) for (const [a, b] of [[[4, 4], [35, 4]], [[4, 35], [35, 35]], [[4, 4], [4, 35]], [[35, 4], [35, 35]]]) capsule(w, [a[0], y, a[1]], [b[0], y + 26, b[1]], 1, 1, WOOD_D);
    w.box(1, 110, 1, 38, 112, 38, WOOD);
    for (let x = 1; x <= 38; x += 3) w.box(x, 112, 1, x, 112, 38, WOOD_D);
    for (const [x0, z0, x1, z1] of [[1, 1, 38, 2], [1, 37, 38, 38], [1, 1, 2, 38], [37, 1, 38, 38]]) { w.box(x0, 113, z0, x1, 113, z1, WOOD_D); w.box(x0, 122, z0, x1, 122, z1, WOOD); }
    for (const [x, z] of [[1, 1], [38, 1], [1, 38], [38, 38]]) w.box(x, 113, z, x, 136, z, WOOD_D);
    for (let y = 136; y <= 150; y++) { const k = y - 136; w.box(-2 + k, y, -2 + k, 41 - k, y, 41 - k, ROOF); }
    for (const v of w.cells.values()) if (v[3] === ROOF && (v[0] + v[2]) % 5 === 0) v[3] = ROOF_L;
    for (let y = 0; y <= 110; y += 5) w.box(16, y, 38, 23, y, 39, WOOD_D); // the ladder
    for (const x of [16, 23]) w.box(x, 0, 39, x, 112, 39, WOOD);
    w.box(28, 113, 30, 32, 118, 34, IRON).box(29, 114, 31, 31, 117, 33, GLOW); // the lantern
    w.box(8, 113, 8, 18, 128, 8, CLOTH); // a banner of the kingdom tied to the rail
    for (let y = 113; y <= 128; y++) for (let x = 8; x <= 18; x++) if ((x + y) % 7 === 0) w.put(x, y, 8, CLOTH_D);
    add("watchtower", w, { footprint: [[0, 0], [1, 0], [0, 1], [1, 1]], range: 180, palette: WARM });
  }

  // The Bastion of Vhalor, taken by the spore: a curtain wall (4 cells along x, about 3.5 m,
  // crenellated, on a rocky footing), a corner tower (3 x 3, about 7 m), the gatehouse (6 cells
  // along x: two towers and a gate two cells wide, shut by a membrane of glowing fungus), and the keep
  // (5 x 5, about 12 m) crowned with a fungal spire, its silhouette seen across the wood.
  const fortify = (s, seed, blobs) => { moss(s, seed, 0.25); drip(s, seed + 1, 0.3); blight(s, blobs); };
  const crenel = (s, x0, x1, z0, z1, y, seed) => {
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const edge = x - x0 < 3 || x1 - x < 3 || z - z0 < 3 || z1 - z < 3;
      if (!edge) continue;
      const u = (x - x0 < 3 || x1 - x < 3) ? z : x;
      if (u % 10 < 5) for (let k = 0; k < 8; k++) s.put(x, y + k, z, masonry(x, y + k, z, seed, FORTS));
    }
  };
  {
    const s = new Shape();
    for (let x = 0; x < 80; x++) for (let y = 0; y < 70; y++) for (let z = 2; z < 18; z++) {
      const batter = y < 14 ? 0 : 3; // the footing is wider
      if (z < 2 + batter || z > 17 - batter) continue;
      s.put(x, y, z, masonry(x, y, z, 901, FORTS));
    }
    for (let x = 0; x < 80; x++) for (let z = 2; z < 18; z++) if ((z < 6 || z > 13) && x % 10 < 5) for (let k = 0; k < 8; k++) s.put(x, 70 + k, z, masonry(x, 70 + k, z, 902, FORTS));
    for (let x = 0; x < 80; x++) for (let z = 18; z < 24; z++) { const top = r(h(x >> 2, 0, z, 903) * 8 + (24 - z) * 1.2); for (let y = 0; y < top; y++) s.put(x, y, z, h(x >> 1, y, z, 904) < 0.4 ? STONE_D : STONE); } // rocks at its foot
    fortify(s, 905, [[20, 40, 18, 16], [64, 20, 18, 12]]);
    mushroom(s, 52, 20, 18, 6, 906); mushroom(s, 58, 22, 12, 4, 907, true);
    add("bastion_wall", s, { footprint: [[0, 0], [1, 0], [2, 0], [3, 0]], range: 200 });
    const t = new Shape();
    for (let y = 0; y < 140; y++) for (let x = 2; x < 58; x++) for (let z = 2; z < 58; z++) {
      const b = y < 18 ? 0 : 3;
      if (x < 2 + b || x > 57 - b || z < 2 + b || z > 57 - b) continue;
      if (x > 8 && x < 51 && z > 8 && z < 51) continue;
      if (y > 90 && y < 110 && (Math.abs(x - 29.5) < 2 || Math.abs(z - 29.5) < 2)) { t.put(x, y, z, VOID); continue; } // arrow slits
      t.put(x, y, z, masonry(x, y, z, 911, FORTS));
    }
    for (let x = 2; x < 58; x++) for (let z = 2; z < 58; z++) t.put(x, 140, z, FORT_D);
    crenel(t, 2, 57, 2, 57, 141, 912);
    fortify(t, 913, [[10, 80, 58, 18], [56, 30, 30, 16], [30, 130, 58, 12]]);
    mushroom(t, 46, 50, 154, 8, 914, true); mushroom(t, 12, 14, 148, 5, 915);
    add("bastion_tower", t, { footprint: cells(3, 3), range: 240 });
    const g = new Shape();
    for (const x0 of [0, 80]) for (let y = 0; y < 120; y++) for (let x = x0; x < x0 + 40; x++) for (let z = 0; z < 50; z++) {
      const b = y < 16 ? 0 : 3;
      if (x < x0 + b || x > x0 + 39 - b || z < b || z > 49 - b) continue;
      if (x > x0 + 8 && x < x0 + 31 && z > 8 && z < 41 && y > 4 && y < 118) continue; // hollow
      g.put(x, y, z, masonry(x, y, z, 921, FORTS));
    }
    for (const x0 of [0, 80]) crenel(g, x0, x0 + 39, 0, 49, 120, 922);
    for (let y = 0; y < 100; y++) for (let x = 40; x < 80; x++) for (let z = 6; z < 44; z++) { // the gate between, two cells wide (Plan 9.7)
      if (z > 14 && z < 38 && y > 70 && y < 96) continue;
      if (y < 64 && Math.hypot(x - 59.5, Math.max(0, y - 46)) < 19 && z > 10) continue;
      if (y < 66 && z >= 6 && z <= 10 && Math.hypot(x - 59.5, Math.max(0, y - 46)) < 19) { g.put(x, y, z, (h(x >> 1, y >> 1, 0, 923) < 0.3 ? GLOW : (h(x, y, 1, 924) < 0.5 ? PURP_D : PURP))); continue; } // the membrane
      g.put(x, y, z, masonry(x, y, z, 925, FORTS));
    }
    crenel(g, 40, 79, 6, 43, 100, 926);
    for (const x of [36, 80]) for (let y = 74; y < 106; y++) for (let k = 0; k < 4; k++) g.put(x + k, y, 50, y % 8 < 1 ? PURP_D : PURP); // the banners of Mycathra
    fortify(g, 927, [[59, 40, 46, 22], [10, 30, 50, 14], [110, 60, 50, 14]]);
    clump(g, 38, 0, 52, 4, 18, 928); clump(g, 82, 0, 52, 4, 18, 929);
    add("bastion_gate", g, { footprint: cells(6, 3).filter(([x, z]) => !((x === 2 || x === 3) && z === 2)), range: 240 });
    const k = new Shape();
    for (let y = 0; y < 200; y++) for (let x = 0; x < 100; x++) for (let z = 0; z < 100; z++) {
      const inset = y < 20 ? 0 : (y < 150 ? 4 : 14);
      if (x < inset || x > 99 - inset || z < inset || z > 99 - inset) continue;
      const wall = x < inset + 6 || x > 93 - inset || z < inset + 6 || z > 93 - inset;
      if (!wall && y % 60 !== 0) continue;
      if (y > 108 && y < 132 && (Math.abs(x - 49.5) < 4 || Math.abs(z - 49.5) < 4) && wall) { k.put(x, y, z, VOID); continue; } // windows
      k.put(x, y, z, masonry(x, y, z, 931, FORTS));
    }
    crenel(k, 4, 95, 4, 95, 150, 932);
    crenel(k, 14, 85, 14, 85, 200, 933);
    for (let y = 206; y < 254; y++) { // the fungal spire grown out of the top
      const rr = 28 * (1 - (y - 206) / 48) ** 0.8 + 2;
      for (let a = 0; a < 140; a++) { const t2 = (a / 140) * Math.PI * 2, tw = (y - 206) * 0.08; k.put(r(49.5 + Math.cos(t2 + tw) * rr), y, r(49.5 + Math.sin(t2 + tw) * rr), (y % 12 < 2) ? GLOW : (h(a >> 2, y >> 2, 0, 934) < 0.3 ? PURP_L : PURP)); }
    }
    fortify(k, 935, [[50, 140, 99, 30], [0, 90, 50, 30], [99, 60, 40, 24], [50, 190, 50, 30]]);
    add("bastion_keep", k, { footprint: cells(5, 5), range: 320 });
  }
  // The order of Mycathra along the causeway: tall mushrooms grown in rows, all alike (1 cell):
  // a slender pale stem with a ring, a bell cap of dull violet with glowing gills beneath.
  for (const [id, top, R, seed] of [["mushroom_row", 86, 17, 941], ["mushroom_row_small", 50, 11, 943]]) {
    const s = new Shape();
    capsule(s, [10, 0, 10], [10, top, 10], 3.6, 2.6, PALE);
    for (const v of s.cells.values()) if (v[1] < 8 || h(v[0], v[1] >> 2, v[2], seed) < 0.12) v[3] = MYC_D;
    for (let a = 0; a < 60; a++) { const t = (a / 60) * Math.PI * 2; for (let d = 2; d <= 5; d++) s.put(r(10 + Math.cos(t) * d), r(top * 0.62) - (d > 4 ? 1 : 0), r(10 + Math.sin(t) * d), MYC); } // the ring
    const H = R * 0.55;
    for (let y = -1; y <= H; y++) {
      const k = Math.max(0, y) / H, rr = R * Math.sqrt(1 - k ** 2.2);
      for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
        const d = Math.hypot(dx, dz);
        if (d > rr) continue;
        if (y === -1) { s.put(10 + dx, top - 1, 10 + dz, d < R - 2 && (r(Math.atan2(dz, dx) * 8) % 2 === 0) ? GLOW : PURP_D); continue; }
        if (d < rr - 3 && rr > 4 && y < H - 2) continue;
        s.put(10 + dx, top + y - (d > R - 3 ? 2 : 0), 10 + dz, y < 2 || d > R - 3 ? PURP_D : (h(dx >> 1, y >> 1, dz >> 1, seed) < 0.15 ? PURP_L : (h(dx >> 2, y, dz >> 2, seed + 2) < 0.5 ? PURP_D : PURP)));
      }
    }
    roots(s, 10, 10, 4, 12, 1.6, seed + 1);
    for (const v of s.cells.values()) if (v[3] === ROOT || v[3] === BARK_D || v[3] === ROOT_D) v[3] = v[3] === ROOT ? MYC : MYC_D;
    add(id, s, { footprint: [[0, 0]], range: 160 });
  }
  // The bastion's cells (3 cells along x, 2 deep): a stone back wall and partitions, iron bars
  // in front with one door hanging open, straw and chains inside, mycelium creeping in.
  {
    const s = new Shape();
    for (let y = 0; y < 64; y++) for (let x = 0; x < 60; x++) for (let z = 0; z < 40; z++) {
      const wall = z < 6 || x < 4 || x > 55 || (x >= 18 && x < 22) || (x >= 38 && x < 42);
      if (wall && z < 34) s.put(x, y, z, masonry(x, y, z, 951, FORTS));
      else if (y > 58 && z < 36) s.put(x, y, z, FORT_D);
    }
    for (let x = 4; x < 56; x++) for (let y = 0; y < 58; y++) {
      if ((x >= 18 && x < 22) || (x >= 38 && x < 42)) continue;
      if (x % 4 === 0 || y === 2 || y === 56 || y === 30) { if (!(x > 44 && x < 54 && y < 58)) s.put(x, y, 34, IRON); }
    }
    for (let k = 0; k < 9; k++) s.box(44 + k, k < 1 ? 0 : 2, 35 + k, 44 + k, 56, 35 + k, IRON); // the door swung out
    for (const x0 of [6, 24, 44]) { for (let k = 0; k < 30; k++) s.put(x0 + (k * 7) % 12, 0, 10 + (k * 5) % 20, SAND); s.box(x0 + 4, 20, 6, x0 + 4, 40, 7, IRON); }
    for (const v of s.cells.values()) if (v[1] < 3 && [FORT, FORT_D, FORT_L].includes(v[3]) && h(v[0] >> 1, 0, v[2] >> 1, 953) < 0.4) v[3] = MYC;
    blight(s, [[50, 20, 4, 14]]);
    add("cell_block", s, { footprint: cells(3, 2), range: 140 });
  }
}
