// The spore-blighted lands (Plan 9.4), 10 cm voxels at scale 0.5 (20 per cell), with a palette
// of their own: the Valley's ruined bell tower overgrown with fungus, giant mushrooms (red with
// pale spots, and the court's magenta), glowing shroom clusters, a flat web of mycelium over
// the ground, and for the tunnels under the roots: root pillars, root walls, a hanging root
// curtain and glowing crystals of spore; the Resistance's palisade of stakes.
import { Shape } from "./vox.mjs";
import { ellipsoid, capsule, cylinder, roundBox, noise3 } from "./sculpt.mjs";

const CAP = 100, CAP_D = 101, SPOT = 102, STEM = 103, STEM_D = 104, MAG = 105, MAG_D = 106, GILL = 107,
  MYC = 108, MYC_D = 109, ROOT = 110, ROOT_D = 111, STONE = 112, STONE_D = 113, WOOD = 114, WOOD_D = 115,
  BRONZE = 116, BRONZE_D = 117, GLOWC = 118, ROOF = 119, BLUE = 120;
export const FUNGAL_WORLD_PALETTE = {
  [CAP]: "#a4503e", [CAP_D]: "#7c3a2e", [SPOT]: "#d6c4ac", [STEM]: "#c4ccd0", [STEM_D]: "#93a4b2", [MAG]: "#a8306a",
  [MAG_D]: "#6e1f48", [GILL]: "#7a5866", [MYC]: "#dfe6e8", [MYC_D]: "#a9c2cc", [ROOT]: "#5a4a3a", [ROOT_D]: "#3a2e24",
  [STONE]: "#7a7670", [STONE_D]: "#55524d", [WOOD]: "#6e5136", [WOOD_D]: "#4a3624", [BRONZE]: "#9a7a3a",
  [BRONZE_D]: "#6a5226", [GLOWC]: "#d8a0ff", [ROOF]: "#4a3a36", [BLUE]: "#3f6c92",
};
// The glowing voxels: drawn unshaded (index 253 in vox.mjs is GLOW).
import { GLOW } from "./vox.mjs";
FUNGAL_WORLD_PALETTE[GLOW] = "#c98bff";
const h = (x, y, z, s = 0) => ((((x * 73856093) ^ (y * 19349663) ^ (z * 83492791) ^ (s * 2654435)) >>> 0) % 1000) / 1000;
const r = Math.round;

// A mushroom: a stem from (x, 0, z) up to `top`, a cap of radius R; `court` for the magenta ones.
export function mushroom(s, x, z, top, R, seed, court = false, lean = 0) {
  capsule(s, [x, 0, z], [x + lean, top, z], R * 0.28 + 1.5, R * 0.2 + 1, STEM);
  for (const v of s.cells.values()) if (v[3] === STEM && v[1] < top * 0.3 && h(v[0] >> 2, v[1] >> 2, v[2] >> 2, seed) < 0.4) v[3] = BLUE;
  const H = R * 0.55, C = court ? MAG : CAP, CD = court ? MAG_D : CAP_D;
  for (let y = -2; y <= H; y++) {
    const k = Math.max(0, y) / H, rr = R * Math.sqrt(Math.max(0, 1 - k * k));
    for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
      const d = Math.hypot(dx, dz);
      if (d > rr) continue;
      const yy = top + y - (y < 2 ? r((d / R) * 2) : 0);
      s.put(r(x + lean + dx), yy, r(z + dz), y < 0 ? GILL : (h(dx >> 1, y, dz >> 1, seed) < 0.12 ? CD : C));
    }
  }
  for (let i = 0; i < Math.max(3, R / 2); i++) { // pale spots
    const a = h(i, 1, 1, seed) * Math.PI * 2, d = 0.2 + h(i, 2, 2, seed) * 0.6, sx = r(x + lean + Math.cos(a) * R * d), sz = r(z + Math.sin(a) * R * d), rad = 1 + R * 0.12;
    for (const v of s.cells.values()) if ((v[3] === C || v[3] === CD) && v[1] > top + 1 && Math.hypot(v[0] - sx, v[2] - sz) <= rad) v[3] = court ? GLOWC : SPOT;
  }
}
// A thread of mycelium over the ground.
function strand(s, a, b, c = MYC) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]));
  for (let k = 0; k <= n; k++) s.put(r(a[0] + (b[0] - a[0]) * k / n), 0, r(a[2] + (b[2] - a[2]) * k / n), c);
}

export function fungalWorldPieces(addAny) {
  const add = (id, shape, opts = {}) => addAny(id, shape, { ...opts, palette: FUNGAL_WORLD_PALETTE });

  // The Valley's bell tower (2 x 2 cells): a square stone tower, its top storey open on four
  // arches with a cracked bronze bell hanging inside, a broken roof; fungus climbing its walls
  // and a crown of mushrooms where the roof fell in.
  const bt = new Shape();
  for (let y = 0; y < 100; y++) for (let x = 2; x < 38; x++) for (let z = 2; z < 38; z++) {
    const wall = x < 6 || x > 33 || z < 6 || z > 33;
    if (!wall) continue;
    const open = y > 70 && y < 92 && ((x > 12 && x < 27) || (z > 12 && z < 27)); // the belfry's arches
    const door = y < 18 && z > 33 && x > 15 && x < 24;
    if (open || door) continue;
    const course = (y % 8 === 0) || ((x + z + (y >> 3) * 5) % 9 === 0);
    s_put(bt, x, y, z, course ? STONE_D : STONE);
  }
  for (let x = 0; x < 40; x++) for (let z = 0; z < 40; z++) if (x < 4 || x > 35 || z < 4 || z > 35) for (let y = 0; y < 4; y++) bt.put(x, y, z, STONE_D); // plinth
  for (let y = 92; y < 100; y++) for (let x = 0; x < 40; x++) for (let z = 0; z < 40; z++) { // a cornice
    if ((x > 4 && x < 35 && z > 4 && z < 35)) continue;
    if (h(x >> 2, 0, z >> 2, 701) < 0.25 && y > 95) continue; // broken
    bt.put(x, y, z, y === 92 ? STONE_D : STONE);
  }
  for (let y = 100; y < 118; y++) { // the roof, half fallen in
    const w = (y - 100) * 1.1;
    for (let x = r(w); x < 40 - r(w); x++) for (let z = r(w); z < 40 - r(w); z++) {
      if (x > r(w) + 1 && x < 38 - r(w) && z > r(w) + 1 && z < 38 - r(w)) continue;
      if (x + z * 0.6 > 34 && y > 104) continue; // the hole
      bt.put(x, y, z, ROOF);
    }
  }
  cylinder(bt, [20, 90, 6], [20, 90, 34], 1.2, WOOD_D); // the beam
  for (let y = 70; y <= 88; y++) { const rr = 3 + (88 - y) * 0.45; for (let a = 0; a < 60; a++) { const t = (a / 60) * Math.PI * 2; bt.put(r(20 + Math.cos(t) * rr), y, r(20 + Math.sin(t) * rr), y < 73 ? BRONZE_D : (a === 7 && y < 80 ? BRONZE_D : BRONZE)); } } // the bell
  for (let i = 0; i < 260; i++) { // fungus climbing the walls: shelf brackets and mycelium
    const side = i % 4, y = r(h(i, 3, 3, 703) * 90), t = 4 + r(h(i, 5, 5, 703) * 32);
    const [x, z] = side === 0 ? [1, t] : side === 1 ? [38, t] : side === 2 ? [t, 1] : [t, 38];
    if (h(i, 7, 7, 703) < 0.3 && y > 10) for (let d = -2; d <= 2; d++) bt.put(side < 2 ? x : x + d, y, side < 2 ? z + d : z, CAP_D);
    else if (y < 50) bt.put(x, y, z, MYC);
  }
  mushroom(bt, 30, 30, 112, 9, 705); mushroom(bt, 24, 33, 108, 6, 706); mushroom(bt, 8, 8, 104, 5, 707);
  mushroom(bt, -2, 36, 14, 7, 708, false, 0);
  add("bell_tower", bt, { footprint: [[0, 0], [1, 0], [0, 1], [1, 1]], range: 160 });

  // Giant mushrooms (1 cell, about 3-4 m tall), red and the court's magenta; a ring of three.
  const ga = new Shape(); mushroom(ga, 10, 10, 34, 13, 711); add("mushroom_giant", ga, { footprint: [[0, 0]], range: 140 });
  const gm = new Shape(); mushroom(gm, 10, 10, 40, 15, 713, true, 2); add("mushroom_court", gm, { footprint: [[0, 0]], range: 140 });
  const gc = new Shape(); mushroom(gc, 8, 8, 26, 9, 715); mushroom(gc, 22, 12, 18, 7, 716); mushroom(gc, 13, 22, 12, 6, 717, true);
  add("mushroom_cluster", gc, { footprint: [[0, 0]], range: 120 });
  // Small glowing shrooms (no footprint, walkable).
  const gl = new Shape();
  for (let k = 0; k < 7; k++) { const x = 4 + r(h(k, 1, 0, 719) * 12), z = 4 + r(h(k, 2, 0, 719) * 12), t = 2 + r(h(k, 3, 0, 719) * 5); cylinder(gl, [x, 0, z], [x, t, z], 0.8, STEM); ellipsoid(gl, [x, t + 1, z], [2, 1.2, 2], GLOW); }
  add("shroom_glow", gl, { footprint: [] });
  // A web of mycelium over the ground (3 x 3 cells, flat).
  const my = new Shape();
  for (let k = 0; k < 14; k++) {
    const t = (k / 14) * Math.PI * 2 + h(k, 0, 0, 721), len = 14 + h(k, 1, 0, 721) * 16;
    let p = [30, 0, 30];
    for (let j = 0; j < 4; j++) { const q = [p[0] + Math.cos(t + (h(k, j, 1, 721) - 0.5)) * len / 2, 0, p[2] + Math.sin(t + (h(k, j, 2, 721) - 0.5)) * len / 2]; strand(my, p, q, j > 1 ? MYC_D : MYC); p = q; }
  }
  for (let x = 0; x < 60; x++) for (let z = 0; z < 60; z++) if (Math.hypot(x - 30, z - 30) < 7 + noise3(x >> 2, 0, z >> 2, 723) * 4) my.put(x, 0, z, (x + z) % 3 ? MYC : MYC_D);
  add("mycelium_ground", my, { footprint: [], flat: true });

  // The tunnels: a pillar of twisted roots floor to roof (1 cell).
  const rp = new Shape();
  for (let k = 0; k < 6; k++) { const t = k * 1.05; let p = [10 + Math.cos(t) * 5, 0, 10 + Math.sin(t) * 5]; for (let y = 6; y <= 60; y += 6) { const q = [10 + Math.cos(t + y * 0.05) * (4 + (y % 12 === 0 ? 1 : 0)), y, 10 + Math.sin(t + y * 0.05) * 4]; capsule(rp, p, q, 2.6, 2.4, k % 2 ? ROOT : ROOT_D); p = q; } }
  for (let k = 0; k < 5; k++) { const t = k * 1.3; capsule(rp, [10, 2, 10], [10 + Math.cos(t) * 12, 0, 10 + Math.sin(t) * 12], 2.2, 0.8, ROOT_D); }
  mushroom(rp, 16, 4, 30, 3, 731); mushroom(rp, 3, 14, 22, 3, 732, true);
  add("root_pillar", rp, { footprint: [[0, 0]] });
  // A wall of earth and roots (2 cells along x, about 3 m high).
  const rw = new Shape();
  for (let x = 0; x < 40; x++) for (let z = 4; z < 16; z++) { const top = 28 + r(noise3(x >> 2, 0, z >> 2, 733) * 8); for (let y = 0; y < top; y++) if (Math.abs(z - 10) < 6 - y * 0.05) rw.put(x, y, z, h(x >> 1, y >> 1, z >> 1, 734) < 0.6 ? STONE_D : ROOT_D); }
  for (let k = 0; k < 8; k++) { const x = 3 + k * 5; capsule(rw, [x, 30, 4], [x + 2, 6, 2], 1.4, 0.8, ROOT); }
  for (let k = 0; k < 5; k++) rw.put(4 + k * 8, 14 + (k % 3) * 5, 3, GLOW);
  add("root_wall", rw, { footprint: [[0, 0], [1, 0]] });
  // The cave's rock (Plan 9.7): blocks of layered stone that fill whole cells, so side by side
  // they make the tunnel walls and the zone's edge - strata of dark and grey stone, roots hanging
  // from the top edge, a dark top with roots in it, spore crystals glinting in the sides.
  // About 2.4 m high, low enough for the camera to see over into the galleries.
  const caveRock = (n, seed) => {
    const s = new Shape(), W = n * 20;
    for (let x = 0; x < W; x++) for (let z = 0; z < W; z++) {
      const top = 44 + r(noise3(x / 6, 0, z / 6, seed) * 10 + noise3(x / 2.5, 1, z / 2.5, seed + 1) * 3);
      for (let y = 0; y <= top; y++) {
        const edge = x === 0 || z === 0 || x === W - 1 || z === W - 1, band = (y + r(noise3(x / 8, 2, z / 8, seed) * 4)) % 11;
        let c = band < 2 ? ROOF : (band < 6 ? STONE_D : STONE);
        if (y > top - 2) { const k = noise3(x / 5, 3, z / 5, seed + 2); c = k > 0.8 ? ROOT_D : (h(x >> 2, 1, z >> 2, seed + 3) < 0.3 ? STONE_D : ROOF); }
        if (edge && y < top - 2 && h(x, y >> 2, z, seed + 4) < 0.025) c = GLOWC;
        s.put(x, y, z, c);
      }
    }
    for (let k = 0; k < n * 5; k++) { // roots hanging over the edges
      const side = k % 4, t = 2 + r(h(k, 1, 0, seed) * (W - 4)), [x, z] = [[t, 0], [W - 1, t], [t, W - 1], [0, t]][side], [ox, oz] = [[0, -1], [1, 0], [0, 1], [-1, 0]][side];
      capsule(s, [x, 46, z], [x + ox * 2, 20 + r(h(k, 2, 0, seed) * 16), z + oz * 2], 1, 0.6, h(k, 3, 0, seed) < 0.5 ? ROOT : ROOT_D);
    }
    return s;
  };
  add("cave_wall", caveRock(1, 761), { footprint: [[0, 0]], range: 120 });
  add("cave_wall_big", caveRock(2, 771), { footprint: [[0, 0], [1, 0], [0, 1], [1, 1]], range: 140 });
  add("cave_wall_big_b", caveRock(2, 781), { footprint: [[0, 0], [1, 0], [0, 1], [1, 1]], range: 140 });
  // A curtain of hanging roots (1 cell, no footprint: you walk through).
  const rc = new Shape();
  for (let k = 0; k < 16; k++) { const x = 2 + r(h(k, 0, 0, 741) * 16), z = 2 + r(h(k, 1, 0, 741) * 16), len = 14 + r(h(k, 2, 0, 741) * 16); capsule(rc, [x, 48, z], [x + 1, 48 - len, z + 1], 0.9, 0.4, k % 3 ? ROOT : ROOT_D); }
  add("root_curtain", rc, { footprint: [] });
  // A cluster of glowing spore crystals (the court's violet).
  const cr = new Shape();
  for (let k = 0; k < 6; k++) { const t = k * 1.1, x = 10 + Math.cos(t) * 4, z = 10 + Math.sin(t) * 4, ht = 8 + r(h(k, 0, 0, 743) * 14); capsule(cr, [x, 0, z], [x + Math.cos(t) * 3, ht, z + Math.sin(t) * 3], 2.2, 0.6, k % 2 ? GLOW : GLOWC); }
  add("spore_crystals", cr, { footprint: [[0, 0]] });
  // The Resistance's palisade of sharpened stakes (2 cells along x).
  const ps = new Shape();
  for (let x = 1; x < 40; x += 3) { const top = 26 + r(h(x, 0, 0, 745) * 6); cylinder(ps, [x, 0, 10], [x, top, 10], 1.4, h(x, 1, 0, 745) < 0.5 ? WOOD : WOOD_D); capsule(ps, [x, top, 10], [x, top + 4, 10], 1.2, 0.2, WOOD_D); }
  for (const y of [8, 20]) cylinder(ps, [0, y, 12], [40, y, 12], 0.8, ROOT_D);
  add("stake_palisade", ps, { footprint: [[0, 0], [1, 0]] });
}
function s_put(s, x, y, z, c) { s.put(x, y, z, c); }
void roundBox;
