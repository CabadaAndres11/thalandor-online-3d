// The Colony and the Children of the Mycelium (Plan 9.6). The Colony is flesh more than plant:
// veins glowing in the ground, clusters of pulsing sacs, spires of shelf fungi, membranes
// stretched between stalks, and at its heart the Heart of the Mycelium, a vast organ that beats.
// The Children's settlement is gentle: cottages roofed by a great soft cap with lit windows,
// mushroom gardens in tilled rows, lanterns of glowing puffballs and a pool of shared memories.
// 20 voxels per cell (scale 0.5), like the rest of the world.
import { Shape, GLOW } from "./vox.mjs";
import { ellipsoid, capsule } from "./sculpt.mjs";
import { FOREST_PALETTE } from "./fungal_forest.mjs";

const MYC = 108, MYC_D = 109, ROOT = 110, ROOT_D = 111, STONE = 112, STONE_D = 113, WOOD = 114, WOOD_D = 115;
const PURP = 121, PURP_D = 122, PURP_L = 123, MOSS = 124, PALE = 125, PALE_D = 126, STONE_L = 128, VOID = 129, EARTH = 132;
const FLESH = 148, FLESH_D = 149, FLESH_L = 150, VEIN = 151, SAC = 152, TILL = 153, KCAP = 154, KCAP_D = 155, KCAP_L = 156, POOL = 157;
export const COLONY_PALETTE = {
  ...FOREST_PALETTE,
  [FLESH]: "#8a4a6a", [FLESH_D]: "#5e2e4a", [FLESH_L]: "#b06a8c", [VEIN]: "#d8a0ff", [SAC]: "#c08ab8", [TILL]: "#3e2e22",
  [KCAP]: "#7e5a9a", [KCAP_D]: "#56406e", [KCAP_L]: "#a07ec0", [POOL]: "#5a4a9a", [GLOW]: "#e89cff",
};
const KIN = { ...COLONY_PALETTE, [GLOW]: "#a8f0dc" };
export const KIN_PALETTE = KIN;
const h = (x, y, z, s = 0) => ((((x * 73856093) ^ (y * 19349663) ^ (z * 83492791) ^ (s * 2654435)) >>> 0) % 1000) / 1000;
const r = Math.round;
const cells = (w, d) => { const f = []; for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) f.push([x, z]); return f; };

// Flesh shaded in blotches; veins running over it, some glowing.
function flesh(s, seed) {
  for (const v of s.cells.values()) if (v[3] === FLESH) {
    const k = h(v[0] >> 2, v[1] >> 2, v[2] >> 2, seed);
    v[3] = k < 0.25 ? FLESH_D : (k > 0.85 ? FLESH_L : FLESH);
  }
}
function veins(s, [cx, cy, cz], n, len, seed, glow = 0.3) {
  for (let k = 0; k < n; k++) {
    let p = [cx, cy, cz], a = h(k, 0, 0, seed) * Math.PI * 2, b = (h(k, 1, 0, seed) - 0.5) * 1.4;
    for (let i = 0; i < len; i++) {
      a += (h(k, i, 2, seed) - 0.5) * 0.6; b += (h(k, i, 3, seed) - 0.5) * 0.3;
      p = [p[0] + Math.cos(a) * Math.cos(b) * 2, p[1] + Math.sin(b) * 2, p[2] + Math.sin(a) * Math.cos(b) * 2];
      const key = `${r(p[0])},${r(p[1])},${r(p[2])}`;
      if (s.cells.has(key)) s.cells.get(key)[3] = h(k, i, 4, seed) < glow ? GLOW : VEIN;
    }
  }
}
// A sac on a stalk: a translucent-looking bulb with a glowing core showing through its top.
function sac(s, x, z, y0, top, R, seed) {
  capsule(s, [x, y0, z], [x, top - R * 0.6, z], 1.6, 1.1, FLESH_D);
  ellipsoid(s, [x, top, z], [R, R * 1.2, R], SAC);
  for (const v of s.cells.values()) if (v[3] === SAC && Math.hypot(v[0] - x, v[2] - z) < R * 0.45 && v[1] > top + R * 0.7) v[3] = GLOW;
  for (const v of s.cells.values()) if (v[3] === SAC && h(v[0], v[1] >> 1, v[2], seed) < 0.18) v[3] = FLESH_L;
}

export function fungalColonyPieces(addAny) {
  const add = (id, shape, opts = {}) => addAny(id, shape, { palette: COLONY_PALETTE, ...opts });

  // Glowing veins in the ground (3 x 3 cells, flat).
  {
    const s = new Shape();
    for (let k = 0; k < 9; k++) {
      let p = [30, 30], a = (k / 9) * Math.PI * 2;
      for (let i = 0; i < 26; i++) {
        a += (h(k, i, 0, 961) - 0.5) * 0.7;
        p = [p[0] + Math.cos(a) * 1.4, p[1] + Math.sin(a) * 1.4];
        for (let w = -1; w <= (i < 10 ? 1 : 0); w++) s.put(r(p[0] + w * Math.sin(a)), 0, r(p[1] - w * Math.cos(a)), h(k, i, 1, 961) < 0.25 ? GLOW : (i < 14 ? VEIN : PURP_D));
      }
    }
    for (let x = 20; x <= 40; x++) for (let z = 20; z <= 40; z++) if (Math.hypot(x - 30, z - 30) < 9 && !s.cells.has(`${x},0,${z}`) && h(x >> 1, 0, z >> 1, 962) < 0.6) s.put(x, 0, z, FLESH_D);
    add("colony_veins", s, { footprint: [], flat: true });
  }
  // A cluster of pulsing sacs on stalks (1 cell, about 1.5 m).
  for (const [id, seed, n] of [["vesicle_cluster", 963, 5], ["vesicle_small", 965, 3]]) {
    const s = new Shape();
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + h(k, 0, 0, seed), d = k === 0 ? 0 : 5;
      sac(s, r(10 + Math.cos(a) * d), r(10 + Math.sin(a) * d), 0, (id === "vesicle_cluster" ? 18 : 10) + h(k, 1, 0, seed) * 12 - (k === 0 ? 0 : 6), 3.5 + h(k, 2, 0, seed) * 2.5, seed + k);
    }
    for (let x = 2; x <= 18; x++) for (let z = 2; z <= 18; z++) if (Math.hypot(x - 10, z - 10) < 8 && h(x, 0, z, seed) < 0.5) s.put(x, 0, z, FLESH_D);
    add(id, s, { footprint: id === "vesicle_cluster" ? [[0, 0]] : [], range: 110 });
  }
  // A spire of shelf fungi (2 x 2 cells, about 10 m): a twisted fleshy stalk, tiers of brackets
  // round it, sacs in its crooks, glowing at the tip.
  {
    const s = new Shape();
    let p = [20, 0, 20];
    for (let k = 1; k <= 8; k++) { const q = [20 + (h(k, 0, 0, 967) - 0.5) * 8, k * 24, 20 + (h(k, 1, 0, 967) - 0.5) * 8]; capsule(s, p, q, 14 - k * 1.2, 13 - k * 1.2, FLESH); p = q; }
    for (let t = 0; t < 7; t++) { // the brackets
      const y = 30 + t * 22, a = t * 2.2, R = 26 - t * 2.4;
      for (let x = -R; x <= R; x++) for (let z = 0; z <= R; z++) {
        if (Math.hypot(x, z) > R) continue;
        const wx = 20 + Math.cos(a) * z - Math.sin(a) * x, wz = 20 + Math.sin(a) * z + Math.cos(a) * x;
        s.put(r(wx), y - r(Math.hypot(x, z) * 0.25), r(wz), Math.hypot(x, z) > R - 1.5 ? PURP_L : (h(r(wx) >> 1, y, r(wz) >> 1, 968) < 0.3 ? PURP_D : PURP));
      }
    }
    ellipsoid(s, [p[0], p[1] + 4, p[2]], [5, 7, 5], GLOW);
    for (const [y, a] of [[50, 1], [96, 3.5], [140, 5.5]]) sac(s, r(20 + Math.cos(a) * 9), r(20 + Math.sin(a) * 9), y - 4, y + 6, 4, 969 + y);
    flesh(s, 970); veins(s, [20, 10, 20], 8, 40, 971);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; capsule(s, [20, 6, 20], [20 + Math.cos(a) * 26, 0, 20 + Math.sin(a) * 26], 4, 1.5, FLESH_D); }
    add("fungal_spire", s, { footprint: cells(2, 2), range: 220 });
  }
  // A membrane stretched between two fleshy stalks (3 cells along x, about 3.5 m), veined.
  {
    const s = new Shape();
    for (const x of [6, 54]) { capsule(s, [x, 0, 10], [x + (x < 30 ? 2 : -2), 72, 10], 5, 3.5, FLESH); ellipsoid(s, [x, 74, 10], [5, 5, 5], FLESH_D); }
    for (let x = 8; x <= 52; x++) {
      const sag = Math.sin(((x - 8) / 44) * Math.PI) * 10;
      for (let y = 6; y <= 66 - sag; y++) {
        if (h(x >> 2, y >> 2, 0, 973) < 0.04) continue; // torn holes
        s.put(x, y, 10, h(x >> 1, y >> 1, 1, 974) < 0.3 ? FLESH_L : SAC);
      }
    }
    flesh(s, 975); veins(s, [30, 30, 10], 10, 30, 976, 0.25);
    add("membrane_wall", s, { footprint: cells(3, 1), range: 160 });
  }
  // A standard of the Marshal's host: a pole of bone-white stem with a hide of red-violet
  // membrane hanging from a crossbar, a cap at its head (1 cell, about 4.5 m).
  {
    const s = new Shape();
    capsule(s, [10, 0, 10], [10, 92, 10], 1.8, 1.4, PALE);
    capsule(s, [-4, 84, 10], [24, 84, 10], 1.2, 1.2, PALE_D);
    for (let x = -2; x <= 22; x++) for (let y = 40; y <= 82; y++) { if (y < 48 && h(x, y, 0, 977) < (48 - y) / 8) continue; s.put(x, y, 11, (x === -2 || x === 22) ? FLESH_D : (Math.abs(x - 10) < 3 && y > 56 && y < 74 ? VEIN : FLESH)); }
    ellipsoid(s, [10, 96, 10], [8, 4, 8], PURP); ellipsoid(s, [10, 94, 10], [7, 2, 7], PURP_D);
    flesh(s, 978);
    add("spore_standard", s, { footprint: [[0, 0]], range: 140 });
  }
  // The Heart of the Mycelium (5 x 5 cells, about 6 m): a vast lumpy organ, veined and glowing
  // in its seams, arteries splaying into the ground, sacs round its foot.
  {
    const s = new Shape(), C = [50, 0, 50];
    ellipsoid(s, [50, 60, 50], [44, 56, 40], FLESH);
    ellipsoid(s, [38, 104, 56], [24, 24, 22], FLESH);
    ellipsoid(s, [66, 92, 40], [22, 26, 20], FLESH);
    ellipsoid(s, [50, 130, 50], [14, 16, 14], FLESH_D);
    for (const [k, v] of [...s.cells.entries()]) if (v[1] < 2) s.cells.delete(k);
    flesh(s, 981);
    for (const v of s.cells.values()) { // glowing seams where the lobes meet
      const seam = Math.abs(Math.sin((v[0] - 50) * 0.18 + (v[1]) * 0.06) * Math.cos((v[2] - 50) * 0.16)) < 0.06;
      if (seam && h(v[0] >> 1, v[1] >> 1, v[2] >> 1, 982) < 0.8) v[3] = GLOW;
    }
    veins(s, [50, 60, 50], 22, 60, 983, 0.35);
    for (let k = 0; k < 10; k++) { // arteries into the ground
      const a = (k / 10) * Math.PI * 2 + h(k, 0, 0, 984);
      capsule(s, [C[0] + Math.cos(a) * 26, 18, C[2] + Math.sin(a) * 22], [C[0] + Math.cos(a) * 48, 1, C[2] + Math.sin(a) * 48], 6, 2.5, k % 2 ? FLESH_D : PURP_D);
    }
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + 0.3; sac(s, r(50 + Math.cos(a) * 40), r(50 + Math.sin(a) * 40), 0, 12 + h(k, 1, 0, 985) * 12, 4 + h(k, 2, 0, 985) * 3, 986 + k); }
    const fp = cells(5, 5).filter(([x, z]) => !((x === 0 || x === 4) && (z === 0 || z === 4)));
    add("colony_heart", s, { footprint: fp, range: 260 });
  }

  // --- The Children of the Mycelium ---------------------------------------------------------
  // A mushroom garden (2 x 2 cells): tilled rows with little caps in lines, a stake at a corner.
  {
    const s = new Shape();
    for (let x = 2; x <= 37; x++) for (let z = 2; z <= 37; z++) s.put(x, 0, z, (z % 8 < 4) ? TILL : EARTH);
    for (let z = 4; z <= 36; z += 8) for (let x = 5; x <= 35; x += 5) {
      const t = 3 + r(h(x, 0, z, 995) * 4), R = 2 + h(x, 1, z, 995) * 1.5;
      capsule(s, [x, 1, z], [x, t, z], 0.8, 0.6, PALE);
      for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) if (Math.hypot(dx, dz) <= R) s.put(r(x + dx), t + 1, r(z + dz), (x + z) % 3 ? KCAP : (x % 2 ? PURP_L : KCAP_L));
    }
    capsule(s, [2, 0, 2], [2, 16, 2], 0.8, 0.8, WOOD_D);
    add("mushroom_garden", s, { footprint: [], flat: true, palette: KIN });
  }
  // A lantern: a crooked post with a glowing puffball hung from its hook (1 cell, about 2.5 m).
  {
    const s = new Shape();
    for (let y = 0; y <= 48; y++) s.put(10 + (y > 30 ? 1 : 0), y, 10, y % 9 ? WOOD : WOOD_D).put(11 + (y > 30 ? 1 : 0), y, 10, WOOD_D);
    for (let x = 11; x <= 20; x++) s.put(x, 48, 10, WOOD_D);
    for (let y = 44; y <= 47; y++) s.put(19, y, 10, ROOT_D);
    ellipsoid(s, [19, 39, 10], [4, 5, 4], GLOW);
    for (const v of s.cells.values()) if (v[3] === GLOW && v[1] > 42) v[3] = KCAP;
    add("glow_lantern", s, { footprint: [[0, 0]], range: 120, palette: KIN });
  }
  // The pool of shared memories (3 x 3 cells): a round basin of old stones, its water violet and
  // glowing, mycelium threads drinking from it, little caps on the rim.
  {
    const s = new Shape();
    for (let x = 0; x < 60; x++) for (let z = 0; z < 60; z++) {
      const d = Math.hypot(x - 29.5, z - 29.5);
      if (d > 29) continue;
      if (d > 24) { for (let y = 0; y <= 3 + (h(x >> 2, 0, z >> 2, 997) < 0.4 ? 1 : 0); y++) s.put(x, y, z, h(x >> 2, y, z >> 2, 998) < 0.3 ? STONE_L : STONE); continue; }
      s.put(x, 1, z, h(x >> 1, 0, z >> 1, 999) < 0.12 ? GLOW : (d < 12 ? PURP_L : POOL));
    }
    for (let k = 0; k < 12; k++) { // threads running in
      const a = (k / 12) * Math.PI * 2;
      for (let d = 16; d < 25; d++) s.put(r(29.5 + Math.cos(a + d * 0.03) * d), 2, r(29.5 + Math.sin(a + d * 0.03) * d), VEIN);
    }
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + 0.2, x = r(29.5 + Math.cos(a) * 27), z = r(29.5 + Math.sin(a) * 27); capsule(s, [x, 4, z], [x, 9, z], 0.9, 0.7, PALE); ellipsoid(s, [x, 10, z], [3, 1.5, 3], KCAP); }
    add("memory_pool", s, { footprint: [[1, 1]], range: 160, palette: KIN });
  }

  // --- Mycathra (Plan 9.7) -------------------------------------------------------------------
  // A braid of roots: three strands twisting from a to b.
  const braid = (s, a, b, R, seed, cols = [ROOT, ROOT_D, WOOD_D]) => {
    for (let k = 0; k < 3; k++) {
      const ph = (k / 3) * Math.PI * 2;
      let p = null;
      for (let i = 0; i <= 12; i++) {
        const t = i / 12, q = [a[0] + (b[0] - a[0]) * t + Math.cos(ph + t * 7) * R * 0.5, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + Math.sin(ph + t * 7) * R * 0.5];
        if (p) capsule(s, p, q, R * 0.55, R * 0.55, cols[k]);
        p = q;
      }
    }
    for (const v of s.cells.values()) if (v[3] === ROOT && h(v[0] >> 2, v[1] >> 2, v[2] >> 2, seed) < 0.06) v[3] = GLOW;
  };
  // A pillar of braided roots rising into the dark (2 x 2 cells, about 14 m), knots glowing,
  // flaring into roots at its foot and spreading at its top.
  {
    const s = new Shape();
    braid(s, [20, 0, 20], [20, 280, 20], 14, 1301);
    for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; capsule(s, [20, 14, 20], [20 + Math.cos(a) * 26, 0, 20 + Math.sin(a) * 26], 5, 2, k % 2 ? ROOT : ROOT_D); capsule(s, [20, 260, 20], [20 + Math.cos(a + 0.4) * 34, 300, 20 + Math.sin(a + 0.4) * 34], 4, 1.5, ROOT_D); }
    add("myc_root_pillar", s, { footprint: cells(2, 2), range: 300 });
  }
  // An arch of roots over a road (4 cells along x, about 6 m), little caps along its crown.
  {
    const s = new Shape();
    for (let i = 0; i < 16; i++) {
      const t0 = (i / 16) * Math.PI, t1 = ((i + 1) / 16) * Math.PI;
      const p = (t) => [40 - Math.cos(t) * 32, Math.sin(t) * 150, 10];
      capsule(s, p(t0), p(t1), 7, 7, i % 2 ? ROOT : ROOT_D);
    }
    braid(s, [8, 0, 10], [8, 40, 10], 12, 1303); braid(s, [72, 0, 10], [72, 40, 10], 12, 1304);
    for (let i = 1; i < 10; i++) { const t = (i / 10) * Math.PI; capsule(s, [40 - Math.cos(t) * 32, Math.sin(t) * 150 + 6, 10], [40 - Math.cos(t) * 32, Math.sin(t) * 150 + 12, 10], 1, 1, PALE); ellipsoid(s, [40 - Math.cos(t) * 32, Math.sin(t) * 150 + 13, 10], [4, 2, 4], i % 3 ? KCAP : GLOW); }
    for (let i = 0; i < 6; i++) { const t = 0.5 + i * 0.4; capsule(s, [40 - Math.cos(t) * 32, Math.sin(t) * 150 - 6, 10], [40 - Math.cos(t) * 32, Math.sin(t) * 150 - 26, 10], 0.8, 0.5, VEIN); } // hanging threads
    add("myc_root_arch", s, { footprint: [[0, 0], [3, 0]], range: 220 });
  }
  // A market stall (2 x 1 cells): a counter of stem-wood under a wide cap canopy on one stem,
  // baskets of glowing mushrooms, spore-pods in a net.
  {
    const s = new Shape();
    s.box(2, 0, 4, 37, 12, 15, WOOD).box(1, 13, 3, 38, 14, 16, WOOD_D);
    capsule(s, [20, 0, 2], [20, 52, 2], 2.5, 2, PALE);
    for (let x = -6; x <= 46; x++) for (let z = -18; z <= 26; z++) { const d = Math.hypot((x - 20) / 26, (z - 4) / 22); if (d <= 1) { const y = 50 + Math.round((1 - d * d) * 8); s.box(x, y - 1, z, x, y, z, d > 0.9 ? KCAP_D : (h(x >> 2, 0, z >> 2, 1305) < 0.2 ? KCAP_L : KCAP)); if (d > 0.7 && (Math.round(Math.atan2(z - 4, x - 20) * 10) % 2 === 0)) s.put(x, y - 2, z, GLOW); } }
    for (const x of [7, 19, 31]) { s.box(x - 4, 15, 6, x + 4, 18, 13, ROOT_D); for (let k = 0; k < 6; k++) ellipsoid(s, [x - 3 + (k % 3) * 3, 20, 7 + (k >> 1) * 2], [1.6, 1.4, 1.6], k % 2 ? GLOW : PURP_L); }
    add("myc_market_stall", s, { footprint: cells(2, 1), range: 140, palette: KIN });
  }
  // The spore archive (3 x 1 cells, about 5 m): a wall of honeycomb cells grown from the stem of a
  // shelf fungus, each holding a glowing pod - Mycathra's memories, kept like books.
  {
    const s = new Shape();
    for (let x = 0; x < 60; x++) for (let y = 0; y < 96; y++) for (let z = 4; z < 16; z++) {
      const hx = x % 10, hy = (y + (Math.floor(x / 10) % 2) * 5) % 10, wall = hx < 2 || hy < 2 || z === 4;
      if (wall) s.put(x, y, z, (hx + hy) % 3 ? PALE_D : PALE);
      else if (z > 6 && z < 13 && Math.hypot(hx - 5.5, hy - 5.5) < 3) s.put(x, y, z, h(x >> 3, y >> 3, 0, 1307) < 0.55 ? GLOW : SAC);
    }
    for (let x = -4; x < 64; x++) for (let z = -2; z < 22; z++) s.box(x, 96, z, x, 99, z, KCAP_D);
    add("spore_archive", s, { footprint: cells(3, 1), range: 180, palette: KIN });
  }
  // The palace gate (8 x 2 cells, about 15 m): two great towers of braided roots, an arch of roots
  // overhead knotted round a glowing eye of mycelium, the passage between them 4 cells wide.
  {
    const s = new Shape();
    for (const x0 of [20, 140]) { braid(s, [x0, 0, 20], [x0, 230, 20], 34, 1309 + x0); ellipsoid(s, [x0, 240, 20], [30, 22, 30], ROOT_D); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; capsule(s, [x0, 250, 20], [x0 + Math.cos(a) * 16, 290 + k * 4, 20 + Math.sin(a) * 16], 3, 1, ROOT); } }
    for (let i = 0; i < 20; i++) { const t0 = (i / 20) * Math.PI, t1 = ((i + 1) / 20) * Math.PI, p = (t) => [80 - Math.cos(t) * 60, 160 + Math.sin(t) * 70, 20]; capsule(s, p(t0), p(t1), 12, 12, i % 2 ? ROOT : ROOT_D); }
    ellipsoid(s, [80, 226, 26], [16, 16, 10], FLESH_D); ellipsoid(s, [80, 226, 30], [9, 9, 8], GLOW); ellipsoid(s, [80, 226, 36], [4, 4, 3], VOID);
    for (let k = 0; k < 14; k++) { const x = 30 + h(k, 0, 0, 1311) * 100; capsule(s, [x, 170 + h(k, 1, 0, 1311) * 40, 20], [x, 120 + h(k, 2, 0, 1311) * 30, 22], 0.9, 0.5, VEIN); }
    const fp = []; for (const x of [0, 1, 6, 7]) for (const z of [0, 1]) fp.push([x, z]);
    add("palace_gate", s, { footprint: fp, range: 320 });
  }
  // The queen's throne (4 x 3 cells, about 7 m): a dais of pale stem, a seat whose back is a great
  // fan of glowing gills, caps crowning it, threads of mycelium running from it into the floor.
  {
    const s = new Shape();
    for (let y = 0; y < 14; y++) for (let x = 0; x < 80; x++) for (let z = 0; z < 60; z++) { const k = y / 14; if (x >= k * 8 && x < 80 - k * 8 && z >= k * 8 && z < 60 - k * 4) s.put(x, y, z, y === 13 ? PALE : (y % 4 === 0 ? PALE_D : STONE_L)); }
    s.box(28, 14, 28, 51, 26, 46, PALE_D).box(28, 27, 26, 51, 29, 46, KCAP);
    for (let i = 0; i < 17; i++) { const a = Math.PI * (0.1 + 0.8 * (i / 16)); for (let d = 4; d < 64; d++) { const x = 40 + Math.cos(a) * d * 0.7, y = 26 + Math.sin(a) * d; s.box(Math.round(x), Math.round(y), 22, Math.round(x), Math.round(y), 25, d > 58 ? GLOW : (i % 2 ? PURP : PURP_D)); } }
    for (let k = 0; k < 5; k++) { const a = Math.PI * (0.2 + 0.15 * k); ellipsoid(s, [40 + Math.cos(a) * 44, 26 + Math.sin(a) * 64, 23], [5, 3, 5], KCAP_L); }
    veins(s, [40, 8, 30], 14, 40, 1313, 0.5);
    add("queen_throne", s, { footprint: cells(4, 3), range: 260 });
  }
  // The core (4 x 4 cells, about 6 m): the mechanism under the throne that drives the spread - a
  // glowing organ held in turning rings of pale bone-stem, arteries running out into the floor.
  {
    const s = new Shape();
    ellipsoid(s, [40, 56, 40], [26, 30, 26], FLESH); flesh(s, 1315);
    ellipsoid(s, [40, 56, 40], [16, 18, 16], GLOW);
    for (const [k, v] of [...s.cells.entries()]) if (v[3] !== GLOW && v[2] > 52 && Math.abs(v[0] - 40) < 10 && Math.abs(v[1] - 56) < 12) s.cells.delete(k); // a window onto its light
    for (const [tilt, R] of [[0, 36], [0.9, 32], [-0.9, 30]]) for (let a = 0; a < 240; a++) { const t = (a / 240) * Math.PI * 2, x = 40 + Math.cos(t) * R, y = 56 + Math.sin(t) * Math.sin(tilt) * R, z = 40 + Math.sin(t) * Math.cos(tilt) * R; ellipsoid(s, [x, y, z], [2.5, 2.5, 2.5], a % 20 < 3 ? GLOW : PALE_D); }
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; capsule(s, [40 + Math.cos(a) * 18, 30, 40 + Math.sin(a) * 18], [40 + Math.cos(a) * 40, 1, 40 + Math.sin(a) * 40], 5, 2, k % 2 ? FLESH_D : PURP_D); }
    veins(s, [40, 56, 40], 16, 50, 1317, 0.5);
    add("queen_core", s, { footprint: cells(4, 4), range: 260 });
  }

  // --- Mycathra's civic works (Plan 9.7): pale nacre stone, gilt, the queen's magenta ---------
  const NACRE = 158, NACRE_D = 159, GILT = 160, GILT_D = 161, ROYAL = 162, ROYAL_D = 163;
  const RP = { ...KIN, [NACRE]: "#d6cce2", [NACRE_D]: "#a094b8", [GILT]: "#d8b45e", [GILT_D]: "#9a7a3a", [ROYAL]: "#9a2a7e", [ROYAL_D]: "#641a54", [GLOW]: "#e8b4ff" };
  const shapes = {};
  const radd = (id, shape, opts) => { shapes[id] = [shape, opts]; add(id, shape, { palette: RP, ...opts }); };
  const dome = (s, cx, y, cz, R, H, c, cd) => { for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) { const d = Math.hypot(x, z) / R; if (d > 1) continue; const top = y + Math.round(Math.sqrt(1 - d * d) * H); for (let yy = y; yy <= top; yy++) s.put(cx + x, yy, cz + z, d > 0.85 ? cd : c); } };
  // A balustrade (4 cells along x, about 1.3 m): nacre posts capped by little gilt-ringed glowing
  // caps, a rail and balusters between.
  {
    const s = new Shape();
    for (let x = 0; x < 80; x++) { s.box(x, 0, 8, x, 3, 12, NACRE_D); s.box(x, 22, 8, x, 25, 12, x % 20 < 2 ? GILT : NACRE); }
    for (let x = 3; x < 80; x += 4) if (x % 20 > 3 && x % 20 < 17) capsule(s, [x, 4, 10], [x, 21, 10], 1.6, 1.2, NACRE);
    for (const x of [0, 20, 40, 60, 79]) { s.box(Math.max(0, x - 3), 0, 6, Math.min(79, x + 3), 28, 14, NACRE); s.box(Math.max(0, x - 3), 27, 6, Math.min(79, x + 3), 28, 14, GILT); capsule(s, [x, 29, 10], [x, 32, 10], 1, 1, PALE); dome(s, x, 33, 10, 4, 3, ROYAL, GILT); s.put(x, 37, 10, GLOW); }
    radd("myc_balustrade", s, { footprint: cells(4, 1), range: 120 });
  }
  // A column (1 cell, about 7 m): a slender fluted nacre shaft on a gilt base, a capital of
  // spreading gills, a glowing ring at its neck and a small cap on top.
  {
    const s = new Shape();
    s.box(2, 0, 2, 17, 5, 17, NACRE_D).box(3, 6, 3, 16, 8, 16, GILT);
    for (let y = 9; y < 118; y++) for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI * 2, R = 5 - (y > 100 ? 0 : 0); s.put(Math.round(9.5 + Math.cos(t) * R), y, Math.round(9.5 + Math.sin(t) * R), a % 5 === 0 ? NACRE_D : NACRE); }
    for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI * 2; for (let y = 104; y <= 106; y++) s.put(Math.round(9.5 + Math.cos(t) * 5.5), y, Math.round(9.5 + Math.sin(t) * 5.5), GLOW); }
    for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; capsule(s, [9.5, 116, 9.5], [9.5 + Math.cos(t) * 10, 124, 9.5 + Math.sin(t) * 10], 1.2, 0.6, i % 2 ? KCAP_L : GILT); }
    dome(s, 10, 124, 10, 11, 5, ROYAL, ROYAL_D);
    radd("myc_column", s, { footprint: [[0, 0]], range: 220 });
  }
  // A street lamp (1 cell, about 4 m): a nacre post curling into a gilt hook from which hangs a
  // glowing cap-lantern.
  {
    const s = new Shape();
    s.box(6, 0, 6, 13, 3, 13, NACRE_D);
    capsule(s, [10, 3, 10], [10, 70, 10], 1.8, 1.2, NACRE);
    for (let i = 0; i <= 10; i++) { const t = (i / 10) * Math.PI; s.box(Math.round(10 + Math.sin(t) * 8), Math.round(70 + Math.cos(t - Math.PI / 2) * 0 + Math.sin(t) * 6), 10, Math.round(10 + Math.sin(t) * 8), Math.round(70 + Math.sin(t) * 6), 10, GILT); }
    capsule(s, [18, 70, 10], [18, 64, 10], 0.6, 0.6, GILT);
    ellipsoid(s, [18, 58, 10], [4, 5, 4], GLOW); dome(s, 18, 62, 10, 6, 3, ROYAL, GILT);
    radd("myc_lamp", s, { footprint: [[0, 0]], range: 140 });
  }
  // A fountain (4 x 4 cells): a round nacre basin rimmed in gilt, glowing water, and in its middle
  // a stem bearing three tiers of caps from which light falls like water.
  {
    const s = new Shape();
    for (let x = 0; x < 80; x++) for (let z = 0; z < 80; z++) {
      const d = Math.hypot(x - 39.5, z - 39.5);
      if (d > 38) continue;
      if (d > 34) s.box(x, 0, z, x, 12, z, d > 37 ? NACRE_D : NACRE), s.put(x, 13, z, GILT);
      else s.box(x, 0, z, x, 7, z, h(x >> 2, 0, z >> 2, 1401) < 0.25 ? GLOW : POOL);
    }
    capsule(s, [39.5, 0, 39.5], [39.5, 110, 39.5], 4, 2.5, NACRE);
    for (const [y, R] of [[44, 18], [76, 12], [104, 7]]) {
      dome(s, 40, y, 40, R, Math.round(R * 0.4), ROYAL, GILT);
      for (let a = 0; a < 24; a++) { const t = (a / 24) * Math.PI * 2, x = Math.round(40 + Math.cos(t) * R), z = Math.round(40 + Math.sin(t) * R); for (let yy = y - 1; yy > y - 14 && yy > 7; yy -= 2) s.put(x, yy, z, GLOW); }
    }
    ellipsoid(s, [40, 114, 40], [3, 3, 3], GLOW);
    radd("spore_fountain", s, { footprint: [[1, 1], [1, 2], [2, 1], [2, 2]], range: 220 });
  }
  // A royal banner (1 cell, about 7 m): a gilt-tipped pole, a long magenta banner with the queen's
  // sign - a crowned cap - in gilt.
  {
    const s = new Shape();
    capsule(s, [10, 0, 10], [10, 140, 10], 1.6, 1.2, GILT_D); ellipsoid(s, [10, 142, 10], [3, 3, 3], GILT);
    s.box(0, 128, 10, 20, 129, 10, GILT);
    for (let y = 40; y < 128; y++) for (let x = 1; x <= 19; x++) { const tail = y < 52 && Math.abs(x - 10) < (52 - y); if (tail) continue; s.put(x, y, 11, x < 3 || x > 17 ? GILT : ROYAL); }
    for (let x = -6; x <= 6; x++) for (let y = 0; y <= 6; y++) if (Math.hypot(x, y * 1.4) <= 6) s.put(10 + x, 96 + y, 12, GILT); // the cap
    for (let x = -4; x <= 4; x++) s.put(10 + x, 95, 12, GILT); for (const x of [-4, 0, 4]) s.box(10 + x, 103, 12, 10 + x, 106, 12, GILT); // the crown
    capsule(s, [10, 88, 12], [10, 94, 12], 1, 1, GILT);
    radd("myc_banner", s, { footprint: [[0, 0]], range: 200 });
  }
  // A planter (2 x 1 cells): a long nacre box rimmed in gilt, full of glowing mushrooms.
  {
    const s = new Shape();
    s.box(1, 0, 3, 38, 12, 16, NACRE).box(1, 12, 3, 38, 13, 16, GILT).box(3, 12, 5, 36, 12, 14, MOSS);
    for (let x = 5; x <= 35; x += 5) { const t = 15 + (x * 7) % 9; capsule(s, [x, 12, 9 + (x % 3) - 1], [x, t, 9], 0.8, 0.6, PALE); dome(s, x, t, 9, 3, 2, x % 10 ? KCAP : ROYAL, GLOW); }
    radd("myc_planter", s, { footprint: cells(2, 1), range: 110 });
  }

  // --- The Queen's palace (Plan 9.7): white marble, jade, crimson and gold ------------------
  // The palace has its own palette, brighter and richer than the city's violet nacre.
  const PP = { ...RP, [NACRE]: "#f2eee4", [NACRE_D]: "#cfc6b2", [GILT]: "#eec24a", [GILT_D]: "#b08424", [ROYAL]: "#c81e36", [ROYAL_D]: "#801022",
    [PURP]: "#2aa068", [PURP_D]: "#156e44", [GLOW]: "#9affc8", [POOL]: "#1e9a78", [MOSS]: "#2e7a40", [KCAP]: "#c81e36", [KCAP_L]: "#3cc884", [PALE]: "#f2eee4" };
  const JADE = PURP, JADE_D = PURP_D;
  const padd = (id, shape, opts) => add(id, shape, { ...opts, palette: PP });
  // Veined marble: streaks of the darker tone running through the white.
  const marble = (s, seed) => { for (const v of s.cells.values()) if (v[3] === NACRE && h(v[0] >> 1, (v[1] + v[0]) >> 3, v[2] >> 1, seed) < 0.12) v[3] = NACRE_D; };
  // The city's civic works, recoloured for the palace.
  for (const id of ["myc_column", "myc_banner", "spore_fountain", "myc_planter"]) { const [s, o] = shapes[id]; padd("pal_" + id.replace(/^(myc_|spore_)/, ""), s, o); }
  // A palace wall (4 cells along x, about 8 m, its face to +z): marble between gilt-footed pilasters
  // crowned with gills, a tall arched window of green light in each bay, a gilt cornice with caps.
  for (const [id, tap] of [["myc_palace_wall", false], ["myc_palace_wall_tapestry", true]]) {
    const s = new Shape();
    s.box(0, 0, 4, 79, 160, 15, NACRE);
    s.box(0, 0, 15, 79, 8, 16, JADE_D).box(0, 8, 15, 79, 9, 16, GILT);
    for (const x of [0, 20, 40, 60, 79]) {
      const x0 = Math.max(0, x - 3), x1 = Math.min(79, x + 3);
      s.box(x0, 0, 15, x1, 150, 18, NACRE).box(x0, 0, 15, x1, 10, 20, GILT).box(x0, 140, 15, x1, 143, 19, GILT);
      for (let y = 14; y < 138; y += 6) s.put(x, y, 19, JADE);
      for (let i = 0; i < 5; i++) capsule(s, [x, 146, 18], [x - 6 + i * 3, 156, 22], 1, 0.5, i % 2 ? GILT : JADE);
    }
    for (let b = 0; b < 4; b++) {
      const cx = b * 20 + 10;
      for (let x = cx - 5; x <= cx + 5; x++) for (let y = 30; y <= 120; y++) {
        if (y > 110 && Math.abs(x - cx) > Math.sqrt(Math.max(0, 25 - (y - 110) ** 2 * 2.5))) continue;
        const lead = (x - cx) % 3 === 0 || y % 10 === 0;
        s.put(x, y, 16, Math.abs(x - cx) === 5 || y === 30 ? GILT : (lead ? GILT_D : GLOW));
      }
    }
    s.box(0, 158, 4, 79, 164, 22, GILT).box(0, 161, 22, 79, 161, 22, ROYAL).box(0, 165, 6, 79, 168, 20, NACRE);
    for (let x = 5; x < 80; x += 10) dome(s, x, 169, 13, 4, 3, ROYAL, GILT);
    if (tap) { // a crimson tapestry with the queen's crowned cap in gold, a jade border and fringe
      for (let x = 22; x <= 57; x++) for (let y = 20; y <= 140; y++) {
        const fringe = y < 26 && x % 3 === 0, edge = x < 24 || x > 55 || y > 136;
        if (y < 26 && !fringe) continue;
        s.put(x, y, 21, edge ? GILT : (fringe ? GILT : (x < 27 || x > 52 || y > 132 || y < 30 ? JADE : ((x + y) % 8 === 0 ? ROYAL_D : ROYAL))));
      }
      for (let x = -12; x <= 12; x++) for (let y = 0; y <= 12; y++) if (Math.hypot(x, y * 1.3) <= 12) s.put(40 + x, 84 + y, 22, GILT);
      capsule(s, [40, 70, 22], [40, 84, 22], 2, 2, GILT);
      for (const x of [-8, -4, 0, 4, 8]) s.box(40 + x, 100, 22, 40 + x, 106 + (x === 0 ? 4 : 0), 22, GILT);
      for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; s.put(r(40 + Math.cos(t) * 20), r(90 + Math.sin(t) * 20), 22, GLOW); }
    }
    marble(s, 1601);
    padd(id, s, { footprint: cells(4, 1), range: 260 });
  }
  // A statue (2 x 2 cells, about 8 m): a noble of Mycathra in white marble on a jade plinth.
  {
    const s = new Shape();
    s.box(2, 0, 2, 37, 22, 37, JADE_D).box(4, 4, 4, 35, 18, 35, JADE).box(1, 22, 1, 38, 25, 38, GILT).box(4, 26, 4, 35, 28, 35, NACRE);
    for (let y = 28; y < 110; y++) { const R = 13 - ((y - 28) / 82) * 7; for (let a = 0; a < 80; a++) { const t = (a / 80) * Math.PI * 2; s.put(r(20 + Math.cos(t) * R), y, r(20 + Math.sin(t) * R * 0.8), a % 8 === 0 ? NACRE_D : NACRE); } }
    for (let a = 0; a < 80; a++) { const t = (a / 80) * Math.PI * 2; s.put(r(20 + Math.cos(t) * 12.6), 32, r(20 + Math.sin(t) * 10), GILT); }
    ellipsoid(s, [20, 118, 20], [5, 7, 5], NACRE);
    dome(s, 20, 124, 20, 15, 7, ROYAL, ROYAL_D);
    for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; capsule(s, [20 + Math.cos(t) * 6, 131, 20 + Math.sin(t) * 6], [20 + Math.cos(t) * 7, 137, 20 + Math.sin(t) * 7], 1, 0.6, GILT); }
    for (const sd of [-1, 1]) capsule(s, [20 + sd * 7, 100, 20], [20 + sd * 4, 128, 30], 2.4, 2, NACRE);
    ellipsoid(s, [20, 134, 31], [5, 5, 5], GLOW);
    marble(s, 1603);
    padd("myc_statue", s, { footprint: cells(2, 2), range: 220 });
  }
  // A brazier (1 cell, about 2.5 m): a gilt tripod holding a bowl of green spore-fire.
  {
    const s = new Shape();
    for (let i = 0; i < 3; i++) { const t = (i / 3) * Math.PI * 2; capsule(s, [10 + Math.cos(t) * 7, 0, 10 + Math.sin(t) * 7], [10 + Math.cos(t) * 3, 34, 10 + Math.sin(t) * 3], 1.2, 1, GILT_D); }
    for (let y = 34; y <= 42; y++) for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI * 2, R = 4 + (y - 34) * 0.7; s.put(r(10 + Math.cos(t) * R), y, r(10 + Math.sin(t) * R), y === 38 ? ROYAL : GILT); }
    ellipsoid(s, [10, 44, 10], [6, 5, 6], GLOW); ellipsoid(s, [10, 50, 10], [3, 5, 3], GLOW);
    padd("spore_brazier", s, { footprint: [[0, 0]], range: 140 });
  }
  // A candelabrum (1 cell, about 6 m): a marble stem with curving gilt arms, crimson caps and green lights.
  {
    const s = new Shape();
    s.box(5, 0, 5, 14, 4, 14, GILT);
    capsule(s, [10, 4, 10], [10, 116, 10], 2, 1.4, NACRE);
    for (const y of [40, 60]) for (let a = 0; a < 20; a++) { const t = (a / 20) * Math.PI * 2; s.put(r(10 + Math.cos(t) * 2.5), y, r(10 + Math.sin(t) * 2.5), GILT); }
    for (const [y, R] of [[80, 9], [100, 6]]) for (let i = 0; i < 3; i++) { const t = (i / 3) * Math.PI * 2 + y; const x = r(10 + Math.cos(t) * R), z = r(10 + Math.sin(t) * R); capsule(s, [10, y, 10], [x, y + 8, z], 1, 0.8, GILT); dome(s, x, y + 9, z, 3, 2, ROYAL, GILT); s.put(x, y + 8, z, GLOW); }
    dome(s, 10, 117, 10, 4, 3, ROYAL, GILT); ellipsoid(s, [10, 116, 10], [2, 2, 2], GLOW);
    padd("myc_candelabra", s, { footprint: [[0, 0]], range: 160 });
  }
  // The queen's throne (8 x 6 cells, about 13 m, centred on its footprint, facing +z): a dais of
  // three veined-marble steps with gilt nosings and jade risers, a crimson runner up the middle; a
  // seat carved with jade panels and a tufted crimson cushion; a tall back of marble framed in gold
  // with a tufted crimson panel and the queen's crowned cap; scrolled armrests holding green orbs;
  // two crowned pillars at the corners; and behind it all a fan of jade and white gills rimmed in gold.
  {
    const s = new Shape();
    const W = 160, D = 120, cx = 79.5;
    for (const [k, y0] of [[0, 0], [1, 10], [2, 20]]) {
      const m = 6 + k * 12, x0 = m, x1 = W - 1 - m, z0 = m, z1 = D - 1 - m;
      s.box(x0, y0, z0, x1, y0 + 8, z1, NACRE);
      s.box(x0, y0 + 9, z0, x1, y0 + 9, z1, GILT); // the nosing
      for (let x = x0; x <= x1; x++) for (let y = y0 + 2; y <= y0 + 6; y++) { // jade risers with gilt diamonds
        const c = (Math.abs(((x - x0) % 12) - 6) + Math.abs(y - y0 - 4)) <= 2 ? GILT : JADE;
        s.put(x, y, z1, c).put(x, y, z0, c);
      }
      for (let z = z0; z <= z1; z++) for (let y = y0 + 2; y <= y0 + 6; y++) { s.put(x0, y, z, JADE); s.put(x1, y, z, JADE); }
      s.box(r(cx - 14), y0 + 10, z1 - 11, r(cx + 14), y0 + 10, z1, ROYAL); s.box(r(cx - 14), y0 + 10, z1 - 11, r(cx - 13), y0 + 10, z1, GILT).box(r(cx + 13), y0 + 10, z1 - 11, r(cx + 14), y0 + 10, z1, GILT); // the runner
    }
    const top = 30;
    // the seat: carved front of jade panels framed in gold, a tufted crimson cushion
    s.box(54, top, 48, 105, top + 30, 86, NACRE);
    for (let x = 54; x <= 105; x++) for (let y = top; y <= top + 30; y++) {
      const px = (x - 54) % 13, edge = px === 0 || y === top + 2 || y === top + 28;
      if (y < top + 2) continue;
      s.put(x, y, 87, edge ? GILT : (Math.abs(px - 6.5) + Math.abs(y - top - 15) * 0.5 < 4 ? GLOW : JADE));
    }
    s.box(52, top + 31, 46, 107, top + 36, 88, ROYAL);
    for (let x = 56; x <= 104; x += 6) for (let z = 50; z <= 86; z += 6) s.put(x, top + 37, z, GILT).put(x, top + 36, z, ROYAL_D);
    s.box(52, top + 31, 88, 107, top + 32, 88, GILT);
    // the back: marble slab framed in gold, a tufted crimson panel, the crowned cap emblem
    s.box(50, top + 30, 34, 109, top + 120, 46, NACRE);
    for (let x = 50; x <= 109; x++) for (let y = top + 30; y <= top + 120; y++) {
      const fr = x <= 52 || x >= 107 || y >= top + 118;
      const inner = x >= 58 && x <= 101 && y >= top + 40 && y <= top + 104;
      const ring = (x === 57 || x === 102) && y >= top + 39 && y <= top + 105 || (y === top + 39 || y === top + 105) && x >= 57 && x <= 102;
      s.put(x, y, 47, fr || ring ? GILT : (inner ? ((x + y) % 7 === 0 ? GILT : ((x - y + 70) % 7 === 0 ? ROYAL_D : ROYAL)) : NACRE));
    }
    for (let x = -10; x <= 10; x++) for (let y = 0; y <= 10; y++) if (Math.hypot(x, y * 1.3) <= 10) s.put(r(cx + x), top + 108 + y, 48, GILT);
    for (const x of [-7, -3.5, 0, 3.5, 7]) s.box(r(cx + x), top + 119, 48, r(cx + x), top + 124 + (x === 0 ? 4 : 0), 48, GILT);
    ellipsoid(s, [cx, top + 113, 49], [3, 3, 2], GLOW);
    for (let y = top + 120; y <= top + 128; y++) { const w = 30 - (y - top - 120) * 3; s.box(r(cx - w), y, 36, r(cx + w), y, 44, y % 2 ? GILT : NACRE); }
    // armrests: marble with gilt scrolls, green orbs on gilt cups
    for (const sd of [-1, 1]) {
      const x = r(cx + sd * 33);
      s.box(x - 6, top, 40, x + 6, top + 50, 92, NACRE);
      for (let z = 42; z <= 90; z += 8) s.box(x - 7, top + 10, z, x + 7, top + 40, z + 3, JADE).box(x - 7, top + 10, z, x + 7, top + 11, z + 3, GILT);
      s.box(x - 7, top + 50, 39, x + 7, top + 53, 93, GILT);
      for (let a = 0; a < 24; a++) { const t = (a / 24) * Math.PI * 2; s.box(x - 7, r(top + 40 + Math.sin(t) * 9), r(92 + Math.cos(t) * 9) , x + 7, r(top + 40 + Math.sin(t) * 9), r(92 + Math.cos(t) * 9), GILT); }
      for (let y = top + 54; y <= top + 58; y++) for (let a = 0; a < 30; a++) { const t = (a / 30) * Math.PI * 2, R = 3 + (y - top - 54); s.put(r(x + Math.cos(t) * R), y, r(86 + Math.sin(t) * R), GILT); }
      ellipsoid(s, [x, top + 64, 86], [6, 6, 6], GLOW);
    }
    // crowned pillars at the corners of the top step
    for (const sd of [-1, 1]) {
      const x = r(cx + sd * 50), z = 86;
      s.box(x - 5, top, z - 5, x + 5, top + 4, z + 5, GILT);
      for (let y = top + 4; y < top + 90; y++) for (let a = 0; a < 32; a++) { const t = (a / 32) * Math.PI * 2; s.put(r(x + Math.cos(t) * 4), y, r(z + Math.sin(t) * 4), a % 4 === 0 ? JADE : NACRE); }
      for (const y of [top + 30, top + 60]) for (let a = 0; a < 32; a++) { const t = (a / 32) * Math.PI * 2; s.put(r(x + Math.cos(t) * 5), y, r(z + Math.sin(t) * 5), GILT); }
      dome(s, x, top + 90, z, 9, 4, ROYAL, GILT); ellipsoid(s, [x, top + 97, z], [3, 4, 3], GLOW);
    }
    // the fan of gills behind the back
    for (let i = 0; i < 31; i++) {
      const a = Math.PI * (0.04 + 0.92 * (i / 30));
      for (let d = 20; d < 120; d++) {
        const x = r(cx + Math.cos(a) * d * 0.62), y = r(top + 70 + Math.sin(a) * d);
        const c = d > 115 ? GILT : (d > 110 ? GLOW : (i % 2 ? (d % 9 === 0 ? JADE_D : JADE) : (d % 9 === 0 ? NACRE_D : NACRE)));
        s.box(x, y, 26, x + 1, y, 32, c);
      }
    }
    for (let k = 0; k < 11; k++) { const a = Math.PI * (0.08 + 0.84 * (k / 10)); const x = r(cx + Math.cos(a) * 76), y = r(top + 70 + Math.sin(a) * 122); capsule(s, [x, y, 29], [x, y + 8, 29], 1.4, 1, GILT); dome(s, x, y + 8, 29, 6, 3, ROYAL, GILT); s.put(x, y + 12, 29, GLOW); }
    marble(s, 1605);
    padd("queen_throne_grand", s, { footprint: cells(8, 6), range: 320 });
  }
}
void MYC_D; void ROOT; void MOSS; void VOID; void STONE_D;
