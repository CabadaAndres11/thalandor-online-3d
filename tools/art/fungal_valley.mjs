// The Valley of the Fallen (Plan 9.4, redone from the reference): the blighted stone church with
// its bell tower, a low stone bridge with broken parapets, fungal altars, violet crystal growths,
// pale mushroom patches, tall red mushrooms for the skyline, a gallows lantern with a warm light
// and the mouth of the tunnels in a rocky bank. 20 voxels per cell, like the rest of the world.
import { Shape, GLOW } from "./vox.mjs";
import { ellipsoid, capsule, cylinder } from "./sculpt.mjs";
import { FUNGAL_WORLD_PALETTE, mushroom } from "./fungal_world.mjs";

const STEM = 103, ROOT = 110, ROOT_D = 111, STONE = 112, STONE_D = 113, WOOD = 114, WOOD_D = 115, BRONZE = 116,
  BRONZE_D = 117, ROOF = 119;
const PURP = 121, PURP_D = 122, PURP_L = 123, MOSS = 124, PALE = 125, PALE_D = 126, IRON = 127, STONE_L = 128,
  VOID = 129, ROOF_L = 130, MOSS_D = 131, EARTH = 132;
export const VALLEY_PALETTE = {
  ...FUNGAL_WORLD_PALETTE,
  [PURP]: "#7a3fb0", [PURP_D]: "#4e2a72", [PURP_L]: "#b27ae6", [MOSS]: "#5e6a3a", [PALE]: "#e8dcc4", [PALE_D]: "#bfae92",
  [IRON]: "#3a3a40", [STONE_L]: "#958f86", [VOID]: "#120a12", [ROOF_L]: "#5e4a44", [MOSS_D]: "#45502c", [EARTH]: "#4a3e34",
};
const WARM = { ...VALLEY_PALETTE, [GLOW]: "#ffb85a" };
const h = (x, y, z, s = 0) => ((((x * 73856093) ^ (y * 19349663) ^ (z * 83492791) ^ (s * 2654435)) >>> 0) % 1000) / 1000;
const r = Math.round;

// A violet crystal from `a` towards `dir`, glowing at the tip.
function crystal(s, a, dir, len, rad) {
  const b = [a[0] + dir[0] * len, a[1] + dir[1] * len, a[2] + dir[2] * len];
  capsule(s, a, b, rad, rad * 0.35, PURP);
  for (const v of s.cells.values()) if (v[3] === PURP && Math.hypot(v[0] - b[0], v[1] - b[1], v[2] - b[2]) < rad * 0.9) v[3] = GLOW;
  for (const v of s.cells.values()) if (v[3] === PURP && h(v[0], v[1], v[2], 5) < 0.25) v[3] = PURP_L;
}
// A clump of crystals sprouting around (x, y, z), leaning along `out` (a unit vector on x/z, or 0).
function clump(s, x, y, z, n, size, seed, out = [0, 0]) {
  for (let k = 0; k < n; k++) {
    const t = h(k, 1, 0, seed) * Math.PI * 2, up = 0.6 + h(k, 2, 0, seed) * 0.4;
    const d = [Math.cos(t) * 0.5 + out[0] * 0.8, up, Math.sin(t) * 0.5 + out[1] * 0.8], m = Math.hypot(...d);
    crystal(s, [x + Math.cos(t) * size * 0.3, y, z + Math.sin(t) * size * 0.3], d.map((c) => c / m), size * (0.5 + h(k, 3, 0, seed) * 0.7), 1.6 + size * 0.12);
  }
}
// Blight creeping over stone: violet veins in blobs around the given centres.
function blight(s, blobs) {
  for (const v of s.cells.values()) {
    if (v[3] !== STONE && v[3] !== STONE_D && v[3] !== STONE_L) continue;
    for (const [bx, by, bz, br] of blobs) {
      const d = Math.hypot(v[0] - bx, (v[1] - by) * 0.7, v[2] - bz) / br + (h(v[0] >> 1, v[1] >> 1, v[2] >> 1, 77) - 0.5) * 0.5;
      if (d < 0.55) v[3] = h(v[0], v[1], v[2], 78) < 0.3 ? PURP : PURP_D;
      else if (d < 0.9 && h(v[0] >> 1, v[1] >> 1, v[2] >> 1, 79) < 0.35) v[3] = PURP_D;
    }
  }
}
// Stone with courses and a few lighter blocks.
const stone = (x, y, z, seed) => (y % 7 === 0 ? STONE_D : (h(x >> 2, y / 7 | 0, z >> 2, seed) < 0.15 ? STONE_L : (h(x >> 2, y / 7 | 0, z >> 2, seed + 1) < 0.12 ? STONE_D : STONE)));
// Moss on the cells that face the sky.
function moss(s, seed, chance = 0.5) {
  for (const v of s.cells.values()) if ((v[3] === STONE || v[3] === STONE_L || v[3] === ROOF || v[3] === ROOF_L) && !s.cells.has(`${v[0]},${v[1] + 1},${v[2]}`) && h(v[0] >> 1, 0, v[2] >> 1, seed) < chance) v[3] = h(v[0], 1, v[2], seed) < 0.5 ? MOSS : MOSS_D;
}
// An arch-topped hole test: inside the opening of width w (centre c) with the springing at `spring`.
const inArch = (u, y, c, w, spring) => Math.abs(u - c) < w / 2 && (y < spring || Math.hypot(u - c, (y - spring) * 1.0) < w / 2);

export function fungalValleyPieces(addAny) {
  const add = (id, shape, opts = {}) => addAny(id, shape, { palette: VALLEY_PALETTE, ...opts });

  // The church (5 x 9 cells), walkable like the houses: floor (flags, pews, the blighted altar),
  // walls, the walls cut at 1 m, and the "roof" (the slate roof with its fallen hole, the upper
  // tower with its open belfry, bell, spire and cross), which fades when someone goes in.
  // The nave fills cells x 0-4, z 0-5; the tower cells x 0-4, z 6-8, its door (x 1-3, z 8) three cells wide.
  {
    const floor = new Shape(), walls = new Shape(), roofS = new Shape(), lit = [];
    const WH = 72, T0 = 10, T1 = 89, TZ0 = 120, TZ1 = 179;
    // Flagstones, cracked, the blight seeping through them by the altar.
    for (let x = 0; x < 100; x++) for (let z = 0; z < 180; z++) {
      if (z >= 120 && (x < T0 || x > T1)) continue;
      floor.put(x, 0, z, (x % 10 === 0 || z % 10 === 0) ? STONE_D : (h(x >> 2, 0, z >> 2, 21) < 0.2 ? STONE_L : STONE));
    }
    for (let k = 0; k < 3; k++) floor.box(20 - k * 3, 0, 180 + k * 4, 79 + k * 3, 2 - k, 183 + k * 4, k === 0 ? STONE_L : STONE); // the steps
    const wall = (x, y, z, seed) => walls.put(x, y, z, stone(x, y, z, seed));
    for (let y = 1; y <= WH; y++) for (let x = 0; x < 100; x++) for (let z = 0; z < 120; z++) { // the nave
      const side = x < 5 || x > 94, back = z < 5, front = z > 114 && (x < T0 + 5 || x > T1 - 5);
      if (!side && !back && !front) continue;
      const u = side ? z : x, win = side ? [30, 70, 100] : [50];
      if (!front && win.some((c) => inArch(u, y, c, 9, 46)) && y > 26) { if (x === 2 || x === 97 || z === 2) walls.put(x, y, z, VOID); continue; }
      wall(x, y, z, 11);
    }
    for (const x of [-5, 100]) for (const z of [0, 50, 90]) for (let y = 1; y <= 44; y++) { // buttresses
      const out = Math.max(0, Math.floor((y - 20) / 6));
      for (let dx = 0; dx < 5 - Math.min(out, 4); dx++) for (let dz = 0; dz < 7; dz++) wall(x < 0 ? -1 - dx : 100 + dx, y, z + dz, 12);
    }
    const tower = (y0, y1, part) => { for (let y = y0; y <= y1; y++) for (let x = T0; x <= T1; x++) for (let z = TZ0; z <= TZ1; z++) {
      if (!(x < T0 + 6 || x > T1 - 6 || z > TZ1 - 6)) continue; // open to the nave at the back
      const sideOn = x < T0 + 6 || x > T1 - 6, u = sideOn ? z - TZ0 : x - T0, c = sideOn ? 30 : 40;
      if (y > 120 && y < 162 && inArch(u, y, c, 18, 146)) continue; // belfry arches
      if (y > 70 && y < 96 && inArch(u, y, c, 7, 86)) { if (x === T0 + 3 || x === T1 - 3 || z === TZ1 - 3) part.put(x, y, z, VOID); continue; } // slits
      if (z > TZ1 - 6 && inArch(x - T0, y, 40, 56, 36)) continue; // the doorway, three cells wide
      part.put(x, y, z, stone(x, y, z, 15));
    } };
    tower(1, WH, walls); tower(WH + 1, 176, roofS);
    for (let y = WH + 1; y <= 176; y++) for (let x = T0; x <= T1; x++) for (const z of [TZ0, TZ0 + 1, TZ0 + 2, TZ0 + 3, TZ0 + 4, TZ0 + 5]) { // its back wall, above the nave roof
      if (y > 120 && y < 162 && inArch(x - T0, y, 30, 18, 146)) continue;
      roofS.put(x, y, z, stone(x, y, z, 15));
    }
    for (const y of [118, 162]) for (let x = T0 - 3; x <= T1 + 3; x++) for (let z = TZ0 - 3; z <= TZ1 + 3; z++) for (let k = 0; k < 4; k++)
      if (x < T0 + 3 || x > T1 - 3 || z < TZ0 + 3 || z > TZ1 - 3 || y === 162) if (!(y === 162 && k > 2)) roofS.put(x, y + k, z, k === 0 ? STONE_D : STONE_L); // string courses, belfry floor
    for (let y = 166; y < 214; y++) { // the spire
      const half = (214 - y) * 0.6;
      for (let x = r(49.5 - half); x <= r(49.5 + half); x++) for (let z = r(149.5 - half); z <= r(149.5 + half); z++) {
        if (Math.abs(x - 49.5) < half - 2 && Math.abs(z - 149.5) < half - 2) continue;
        roofS.put(x, y, z, (x + y) % 4 === 0 ? ROOF_L : ROOF);
      }
    }
    roofS.box(49, 214, 149, 51, 240, 151, IRON); roofS.box(42, 228, 149, 58, 230, 151, IRON); // the cross
    for (let y = 124; y <= 146; y++) { const rr = 4 + (146 - y) * 0.42; for (let a = 0; a < 70; a++) { const t = (a / 70) * Math.PI * 2; roofS.put(r(50 + Math.cos(t) * rr), y, r(150 + Math.sin(t) * rr), y < 127 ? BRONZE_D : BRONZE); } }
    cylinder(roofS, [T0 + 4, 148, 150], [T1 - 4, 148, 150], 1.5, WOOD_D);
    for (let y = WH + 1; y < 120; y++) { // the roof: a steep gable along z, its end walls, fallen in over the altar
      const half = (120 - y) * 1.1;
      for (let x = r(49.5 - half) - 3; x <= r(49.5 + half) + 3; x++) for (let z = -3; z < 123; z++) {
        const edge = Math.abs(Math.abs(x - 49.5) - half) < 3.5, end = z < 5 || z > 114;
        if (!edge && !end) continue;
        if (end && !edge && (z < 0 || z > 4) && (z < 115 || z > 119)) continue;
        if (end && !edge && (x < 0 || x > 99)) continue;
        if (z < 52 && z > 6 && x < 50 && h(x >> 3, y >> 3, z >> 3, 13) < 0.7 && y < 108) continue; // the hole
        roofS.put(x, y, z, end && !edge ? stone(x, y, z, 14) : ((x + z) % 5 === 0 ? ROOF_L : ROOF));
      }
    }
    for (let z = 10; z < 52; z += 8) cylinder(roofS, [8, WH + 2, z], [49, 112, z], 1.3, WOOD_D); // bare rafters in the hole
    // Inside: pews either side of the aisle (one overturned), the altar under the hole, choked
    // with blight and crystals, rubble from the roof, a pale mushroom, the bell rope.
    const block = [];
    for (const z of [44, 62, 80, 98]) for (const [x0, x1] of [[22, 37], [62, 77]]) {
      if (z === 80 && x0 === 62) { floor.box(x0, 1, z, x1, 3, z + 9, WOOD_D); continue; } // overturned
      floor.box(x0, 1, z + 2, x1, 5, z + 6, WOOD).box(x0, 6, z + 6, x1, 12, z + 7, WOOD_D);
      for (const x of [x0, x1]) floor.box(x, 1, z + 2, x, 6, z + 6, WOOD_D);
    }
    for (const z of [2, 3, 4]) block.push([1, z], [3, z]);
    floor.box(38, 1, 22, 61, 4, 36, STONE_D).box(40, 5, 24, 59, 16, 34, STONE).box(37, 17, 21, 62, 19, 37, STONE_L); // the altar
    for (let x = 37; x <= 62; x++) for (let z = 18; z <= 40; z++) if (h(x >> 1, 0, z >> 1, 31) < 0.5 && Math.hypot(x - 50, z - 29) < 13) floor.put(x, 0, z, h(x, 0, z, 32) < 0.4 ? PURP : PURP_D);
    clump(floor, 50, 19, 29, 6, 18, 120, [0, 0]); clump(floor, 39, 1, 37, 3, 10, 121, [-0.5, 0.5]);
    block.push([2, 1]); lit.push([2, 2]);
    for (let k = 0; k < 14; k++) { const x = 22 + r(h(k, 4, 0, 33) * 16), z = 22 + r(h(k, 5, 0, 33) * 16); ellipsoid(floor, [x, 2, z], [2 + h(k, 6, 0, 33) * 3, 2 + h(k, 7, 0, 33) * 2, 2 + h(k, 8, 0, 33) * 3], k % 3 ? STONE : ROOF); } // rubble
    block.push([1, 1]);
    mushroom(floor, 70, 1, 28, 7, 108); block.push([3, 1]);
    clump(floor, 8, 1, 108, 3, 12, 122, [0.5, -0.5]); clump(floor, 92, 1, 12, 3, 12, 123, [-0.5, 0.5]);
    cylinder(floor, [50, 1, 150], [50, 30, 150], 0.8, PALE_D); // the bell rope, fallen
    lit.push([2, 6]);
    // Outside: the blight veins the walls, crystals burst at the foot of the tower and the nave.
    for (const s of [walls, roofS]) blight(s, [[T0, 20, TZ1, 34], [T1, 60, TZ1 - 10, 22], [T0 + 4, 110, TZ0 + 30, 18], [0, 10, 60, 26], [99, 30, 100, 20], [50, 140, TZ1, 14]]);
    moss(roofS, 16, 0.45);
    for (const s of [walls, floor]) moss(s, 17, 0.3);
    clump(floor, 12, 0, 172, 8, 30, 101, [-0.7, 0.7]); clump(floor, 88, 0, 172, 5, 22, 110, [0.6, 0.8]);
    clump(walls, T0 - 1, 40, TZ1 - 14, 4, 14, 102, [-1, 0]); clump(walls, T1 + 1, 50, TZ1 - 8, 4, 12, 103, [1, 0]);
    clump(floor, -3, 0, 72, 6, 24, 104, [-1, 0]); clump(floor, 103, 0, 104, 4, 14, 106, [1, 0]);
    clump(roofS, T0 + 8, 118, TZ1 + 1, 3, 10, 105, [0, 1]);
    const cut = new Shape();
    for (const v of walls.cells.values()) if (v[1] <= 20) cut.put(v[0], v[1], v[2], v[3]);
    const footprint = [], interior = [], door = [[1, 8], [2, 8], [3, 8]];
    for (let x = 0; x < 5; x++) for (let z = 0; z < 9; z++) {
      const nave = z <= 5, inside = x >= 1 && x <= 3 && (nave ? z >= 1 : true);
      if (z === 8 && inside) continue; // the doorway
      if (!nave && (x === 0 || x === 4)) { footprint.push([x, z]); continue; } // the tower's walls
      if (inside) { interior.push([x, z]); if (block.some(([a, b]) => a === x && b === z)) footprint.push([x, z]); } else footprint.push([x, z]);
    }
    addAny("valley_church", null, { palette: VALLEY_PALETTE, scale: 0.5, range: 220, parts: { floor, walls, walls_cut: cut, roof: roofS }, footprint, interior, door, lights: lit });
  }

  // A low stone bridge (8 x 3 cells; the deck is walkable over the water): worn flags, broken
  // parapets with fallen blocks, moss and a crystal growth at one end.
  const br = new Shape();
  for (let x = 0; x < 160; x++) for (let z = 2; z < 58; z++) for (let y = 0; y < 5; y++) br.put(x, y, z, y === 4 ? ((x >> 3) + (z >> 3)) % 3 === 0 ? STONE_L : STONE : STONE_D);
  for (const z of [0, 54]) for (let x = 0; x < 160; x++) {
    const gap = (x > 58 && x < 84 && z === 0) || (x > 100 && x < 118 && z === 54);
    const top = 18 + (x < 6 || x > 153 ? 6 : 0) - (gap ? 14 : 0) - r(h(x >> 2, 0, z, 201) * 3);
    for (let y = 0; y < top; y++) for (let k = 0; k < 6; k++) br.put(x, y, z + k, stone(x, y, z + k, 202));
  }
  for (const [x, z, s] of [[70, -6, 5], [78, -4, 4], [110, 62, 4], [62, 4, 3]]) br.box(x, 0, z, x + s, s, z + s, STONE);
  moss(br, 203, 0.5); clump(br, 152, 0, 2, 4, 12, 204, [0.7, -0.7]);
  br.cells.forEach((v, k) => { if (v[2] < 0 || v[2] > 59) br.cells.delete(k); });
  add("stone_bridge", br, { footprint: [], deck: Array.from({ length: 24 }, (_, i) => [i % 8, (i / 8) | 0]) });

  // A fungal altar (1 cell): a stone block with a carved stele, a glowing spiral on it, crystals
  // and pale mushrooms growing over the top.
  const al = new Shape();
  al.box(2, 0, 3, 17, 2, 16, STONE_D); al.box(4, 3, 5, 15, 11, 14, STONE); al.box(3, 12, 4, 16, 13, 15, STONE_L);
  al.box(6, 14, 11, 13, 34, 14, STONE); al.box(5, 34, 10, 14, 36, 15, STONE_L);
  for (let a = 0; a < 40; a++) { const t = a * 0.32, rr = 0.6 + a * 0.08; al.put(r(9.5 + Math.cos(t) * rr), r(24 + Math.sin(t) * rr), 10, GLOW); }
  blight(al, [[4, 4, 4, 8]]); clump(al, 13, 13, 6, 4, 8, 211); clump(al, 4, 0, 4, 3, 6, 212, [-0.7, -0.7]);
  for (let k = 0; k < 3; k++) { const x = 6 + k * 3, z = 6 + k; cylinder(al, [x, 13, z], [x, 16 + k, z], 0.6, PALE_D); ellipsoid(al, [x, 17 + k, z], [1.6, 0.8, 1.6], PALE); }
  add("fungal_altar", al, { footprint: [[0, 0]] });

  // Violet crystal growth over the ground (no footprint).
  const pg = new Shape(); clump(pg, 10, 0, 10, 8, 24, 221); clump(pg, 16, 0, 4, 4, 12, 222); clump(pg, 3, 0, 14, 3, 10, 224);
  for (let x = 0; x < 20; x++) for (let z = 0; z < 20; z++) if (Math.hypot(x - 10, z - 9) < 7 && h(x, 0, z, 223) < 0.6) pg.put(x, 0, z, PURP_D);
  add("purple_growth", pg, { footprint: [] });
  // Pale mushrooms (no footprint): a patch of cream caps on thin stems.
  const pm = new Shape();
  for (let k = 0; k < 7; k++) { const x = 3 + r(h(k, 1, 0, 231) * 14), z = 3 + r(h(k, 2, 0, 231) * 14), t = 4 + r(h(k, 3, 0, 231) * 12), R = 2 + t * 0.25; cylinder(pm, [x, 0, z], [x, t, z], 0.9, STEM); ellipsoid(pm, [x, t + 1, z], [R, R * 0.45, R], h(k, 4, 0, 231) < 0.3 ? PALE_D : PALE); }
  add("mushroom_pale", pm, { footprint: [] });
  // A towering red mushroom for the skyline (1 cell).
  const mt = new Shape(); mushroom(mt, 20, 20, 96, 30, 241, false, 4); add("mushroom_tall", mt, { footprint: [[0, 0]], range: 260 });

  // The gallows lantern (1 cell): a post with an arm, an iron lantern hanging from it lit warm.
  const gl = new Shape();
  gl.box(8, 0, 8, 11, 60, 11, WOOD); gl.box(8, 56, 8, 26, 59, 11, WOOD_D); capsule(gl, [10, 46, 10], [20, 57, 10], 1, 1, WOOD_D);
  gl.box(6, 0, 6, 13, 3, 13, STONE_D); cylinder(gl, [23, 55, 9.5], [23, 50, 9.5], 0.4, IRON);
  gl.box(20, 40, 7, 26, 49, 12, IRON); gl.box(21, 41, 8, 25, 48, 11, GLOW); gl.box(22, 49, 8, 24, 51, 11, IRON);
  add("gallows_lantern", gl, { footprint: [[0, 0]], palette: WARM });

  // The mouth of the tunnels (6 x 3 cells): a rocky bank with an arched opening shored with old
  // timbers, roots hanging over it, crystals on both sides and the dark beyond.
  const tm = new Shape();
  for (let x = 0; x < 120; x++) for (let z = 0; z < 60; z++) {
    const side = Math.min(x, 119 - x), top = 64 + r(h(x >> 3, 0, z >> 3, 251) * 14) - (side < 20 ? (20 - side) * 2.2 : 0) - (z < 14 ? (14 - z) * 2 : 0);
    for (let y = 0; y < top; y++) {
      const open = Math.abs(x - 60) < 19 && (y < 34 || Math.hypot(x - 60, (y - 34) * 1.2) < 19) && z < 56;
      if (open) { if (z === 55) tm.put(x, y, z, VOID); continue; }
      tm.put(x, y, z, h(x >> 2, y >> 2, z >> 2, 252) < 0.55 ? STONE_D : (h(x >> 2, y >> 2, z >> 2, 253) < 0.5 ? EARTH : STONE));
    }
  }
  for (let z = 0; z < 56; z++) for (let x = 43; x < 78; x++) tm.put(x, 0, z, z > 30 ? VOID : EARTH);
  for (const z of [2, 20, 38]) { tm.box(40, 0, z, 43, 44, z + 3, WOOD); tm.box(77, 0, z, 80, 44, z + 3, WOOD); tm.box(38, 44, z, 82, 47, z + 3, WOOD_D); }
  for (let k = 0; k < 14; k++) { const x = 44 + r(h(k, 0, 0, 254) * 32), len = 8 + r(h(k, 1, 0, 254) * 18); capsule(tm, [x, 46, 2], [x + 1, 46 - len, 1], 1, 0.4, k % 3 ? ROOT : ROOT_D); }
  moss(tm, 255, 0.6); clump(tm, 30, 0, 6, 5, 16, 256, [-0.5, -1]); clump(tm, 92, 0, 8, 4, 14, 257, [0.5, -1]); clump(tm, 20, 40, 20, 3, 10, 258);
  mushroom(tm, 100, 30, 74, 10, 259); mushroom(tm, 14, 40, 50, 7, 260);
  const tf = []; for (let x = 0; x < 6; x++) for (let z = 0; z < 3; z++) if (x === 0 || x === 5 || (x === 1 || x === 4)) tf.push([x, z]);
  add("tunnel_mouth", tm, { footprint: tf, range: 200 });
}
