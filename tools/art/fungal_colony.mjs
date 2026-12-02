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
  // A cottage (3 x 3 cells) of old stone and timber, roofed by a great soft violet cap grown
  // over it, windows lit, a little door, mushrooms at its foot.
  for (const [id, seed, R] of [["kin_cottage", 991, 40], ["kin_cottage_small", 993, 34]]) {
    const s = new Shape();
    const W = id === "kin_cottage" ? 56 : 46, x0 = 30 - W / 2, x1 = 30 + W / 2 - 1;
    for (let y = 0; y <= 40; y++) for (let x = x0; x <= x1; x++) for (let z = x0; z <= x1; z++) {
      const edge = x === x0 || x === x1 || z === x0 || z === x1;
      if (!edge) continue;
      const u = (x === x0 || x === x1) ? z : x;
      if (y > 14 && y < 28 && Math.abs(u - 30) < 5) { s.put(x, y, z, GLOW); continue; } // a window each side
      if ((z === x1) && y < 26 && Math.abs(x - 30 - 10) < 5) { if (y < 25) s.put(x, y, z, WOOD_D); continue; } // the door
      const timber = (u - x0) % 12 === 0 || y === 0 || y === 40;
      s.put(x, y, z, timber ? WOOD_D : (y < 12 ? (h(x >> 2, y >> 2, z >> 2, seed) < 0.3 ? STONE_D : STONE) : PALE_D));
    }
    capsule(s, [30, 38, 30], [30, 50, 30], 7, 6, PALE); // the stem coming up through the roof
    for (let x = 30 - R; x <= 30 + R; x++) for (let z = 30 - R; z <= 30 + R; z++) { // the cap
      const d = Math.hypot(x - 30, z - 30) / R;
      if (d > 1) continue;
      const top = 48 + r(Math.sqrt(1 - d * d) * R * 0.55), bot = top - (d > 0.85 ? 4 : 3);
      for (let y = bot; y <= top; y++) s.put(x, y, z, y === bot ? PURP_D : (y === top && h(x >> 2, 0, z >> 2, seed) < 0.12 ? PALE : (d > 0.9 ? KCAP_D : (h(x >> 2, y >> 2, z >> 2, seed + 1) < 0.25 ? KCAP_L : KCAP))));
    }
    for (let k = 0; k < 10; k++) { // gills glowing softly under the rim
      const a = (k / 10) * Math.PI * 2;
      for (let d = R * 0.6; d < R * 0.95; d++) s.put(r(30 + Math.cos(a) * d), 47 - (d > R * 0.85 ? 1 : 0), r(30 + Math.sin(a) * d), GLOW);
    }
    for (const [x, z] of [[x0 - 3, x1 - 4], [x1 + 3, 20], [12, x1 + 4]]) { capsule(s, [x, 0, z], [x, 8, z], 1.4, 1, PALE); ellipsoid(s, [x, 9, z], [4, 2, 4], KCAP); }
    add(id, s, { footprint: cells(3, 3), range: 200, palette: KIN });
  }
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
}
void MYC_D; void ROOT; void MOSS; void VOID; void STONE_D;
