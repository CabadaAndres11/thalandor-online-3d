// Validates a 3D zone ("style": "3d", Plan HD-0): buildings inside the map and not overlapping, every
// door opens onto free ground, the player can walk (0.5 m grid) from the entry to every quest point,
// NPC and walker stop, and no NPC stands inside an obstacle.
// Run: node tools/check_zone3d.mjs [data/zones/aldea.json]   (exit code 1 on failure)
import { readFileSync } from "node:fs";
const zonePath = process.argv[2] ?? "data/zones/aldea.json";
const Z = JSON.parse(readFileSync(zonePath, "utf8"));
const D = JSON.parse(readFileSync(new URL("../data/zones/pieces_3d.json", import.meta.url)));
const L = { ...Z, building_types: D.building_types, furniture: D.furniture, points: Z.quest_points, entry: Z.entries.default,
  dummy: (Z.spawns.find((s) => s.type === "training_dummy") ?? { at: null }).at };
const WALL = 0.25, DOOR = 1.4, R = 0.28; // keep in sync with sim/village_3d.gd
const PROPS = D.props;
const errors = [];
const rect = (x, z, w, d) => ({ x, z, w, d });
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.z < b.z + b.d && b.z < a.z + a.d;
const has = (r, x, z, g = 0) => x > r.x - g && x < r.x + r.w + g && z > r.z - g && z < r.z + r.d + g;

export function wallRects(b) {
  const [x, z] = b.at, [w, d] = b.size, out = [];
  const side = (name, r, along) => {
    if (b.door !== name) return out.push(r);
    const mid = along === "x" ? r.x + r.w / 2 : r.z + r.d / 2, h = DOOR / 2;
    if (along === "x") { out.push(rect(r.x, r.z, mid - h - r.x, r.d), rect(mid + h, r.z, r.x + r.w - mid - h, r.d)); }
    else { out.push(rect(r.x, r.z, r.w, mid - h - r.z), rect(r.x, mid + h, r.w, r.z + r.d - mid - h)); }
  };
  side("north", rect(x, z, w, WALL), "x");
  side("south", rect(x, z + d - WALL, w, WALL), "x");
  side("west", rect(x, z, WALL, d), "z");
  side("east", rect(x + w - WALL, z, WALL, d), "z");
  return out;
}
// Plan HD-0b: north-south partitions with a door gap, the big chimney and the porch (keep in sync with Village3D)
export function partitionRects(b) {
  const [x, z] = b.at, d = b.size[1], out = [];
  for (const p of b.partitions ?? []) {
    const px = x + p.x - WALL / 2, gz = z + p.door_z;
    out.push(rect(px, z + WALL, WALL, gz - DOOR / 2 - z - WALL), rect(px, gz + DOOR / 2, WALL, z + d - WALL - gz - DOOR / 2));
  }
  return out;
}
const chimneyRect = (b) => b.chimney ? rect(b.at[0] + b.chimney.at[0] - b.chimney.size[0] / 2, b.at[1] + b.chimney.at[1] - b.chimney.size[1] / 2, ...b.chimney.size) : null;
const doorPoint = (b, out) => {
  const [x, z] = b.at, [w, d] = b.size, o = out ? 0.6 : -0.6;
  return { north: [x + w / 2, z - o], south: [x + w / 2, z + d + o], west: [x - o, z + d / 2], east: [x + w + o, z + d / 2] }[b.door];
};

// obstacles
const obs = [];
for (const b of L.buildings) {
  obs.push(...wallRects(b), ...partitionRects(b));
  if (b.chimney) obs.push(chimneyRect(b));
  for (const f of b.exterior ?? []) {
    const def = L.furniture[f.item];
    if (!def) { errors.push(`${b.id}: unknown furniture ${f.item}`); continue; }
    const [fw, fd] = f.rot === 90 || f.rot === 270 ? [def.size[1], def.size[0]] : def.size;
    const fr = rect(b.at[0] + f.at[0] - fw / 2, b.at[1] + f.at[1] - fd / 2, fw, fd);
    if (overlap(fr, rect(b.at[0], b.at[1], b.size[0], b.size[1]))) errors.push(`${b.id}: ${f.item} inside the walls`);
    if (!def.walk) obs.push(fr);
  }
  for (const f of b.interior) {
    const def = L.furniture[f.item];
    if (!def) { errors.push(`${b.id}: unknown furniture ${f.item}`); continue; }
    if (def.walk) continue;
    const [fw, fd] = f.rot === 90 || f.rot === 270 ? [def.size[1], def.size[0]] : def.size;
    const fr = rect(b.at[0] + f.at[0] - fw / 2, b.at[1] + f.at[1] - fd / 2, fw, fd);
    if (!has(rect(b.at[0] + WALL, b.at[1] + WALL, b.size[0] - 2 * WALL, b.size[1] - 2 * WALL), fr.x + 0.01, fr.z + 0.01) ||
        !has(rect(b.at[0] + WALL, b.at[1] + WALL, b.size[0] - 2 * WALL, b.size[1] - 2 * WALL), fr.x + fr.w - 0.01, fr.z + fr.d - 0.01))
      errors.push(`${b.id}: ${f.item} sticks out of the walls`);
    obs.push(fr);
  }
  const t = L.building_types[b.type];
  if (!t) errors.push(`${b.id}: unknown type ${b.type}`);
  else if (t.tower) obs.push(rect(b.at[0] + (t.tower[3] ?? b.size[0] / 2) - t.tower[0] / 2, b.at[1] - t.tower[1] + 0.01, t.tower[0], t.tower[1]));
}
for (const a of L.areas) if (a.kind === "water") obs.push({ ...rect(a.area[0] + 0.3, a.area[1] + 0.3, a.area[2] - 0.6, a.area[3] - 0.6), water: true });
const bridges = L.areas.filter((a) => a.kind === "bridge").map((a) => rect(...a.area));
for (const p of L.pieces) {
  if (p.id === "fence") { obs.push(p.rot === 90 ? rect(p.at[0] - 0.1, p.at[1], 0.2, 2) : rect(p.at[0], p.at[1] - 0.1, 2, 0.2)); continue; }
  const sz = PROPS[p.id]; if (!sz) { errors.push(`unknown piece ${p.id}`); continue; }
  if (sz[0] === 0) continue;
  const [w, d] = p.rot === 90 || p.rot === 270 ? [sz[1], sz[0]] : sz;
  obs.push(rect(p.at[0] - w / 2, p.at[1] - d / 2, w, d));
}
for (const t of L.torches) obs.push(rect(t[0] - 0.15, t[1] - 0.15, 0.3, 0.3));
if (L.dummy) obs.push(rect(L.dummy[0] - 0.3, L.dummy[1] - 0.2, 0.6, 0.4));
for (const p of Z.plants ?? []) if (p.collide) obs.push(rect(p.at[0] - p.collide[0] / 2, p.at[1] - p.collide[1] / 2, p.collide[0], p.collide[1]));
const [W, H] = L.size;
const blocked = (x, z) => x < 0.5 || z < 0.5 || x > W - 0.5 || z > H - 0.5 ||
  obs.some((o) => has(o, x, z, R) && !(o.water && bridges.some((b) => has(b, x, z))));

// 1. buildings inside the map, not overlapping (each other, plus tower) nor the reserved camp
const brs = L.buildings.map((b) => ({ b, r: rect(b.at[0], b.at[1], b.size[0], b.size[1]) }));
const reserved = L.areas.filter((a) => a.kind === "reserved").map((a) => rect(...a.area));
for (const [i, { b, r }] of brs.entries()) {
  if (r.x < 0 || r.z < 0 || r.x + r.w > W || r.z + r.d > H) errors.push(`${b.id}: outside the map`);
  for (const { b: c, r: q } of brs.slice(i + 1)) if (overlap(r, rect(q.x - 1, q.z - 1, q.w + 2, q.d + 2))) errors.push(`${b.id} overlaps ${c.id} (1 m gap)`);
  for (const q of reserved) if (overlap(r, q)) errors.push(`${b.id}: on the reserved camp`);
}
// 2. doors open onto free ground, both sides
for (const b of L.buildings) for (const out of [true, false]) {
  const [x, z] = doorPoint(b, out);
  if (blocked(x, z)) errors.push(`${b.id}: door blocked ${out ? "outside" : "inside"} at ${x.toFixed(1)},${z.toFixed(1)}`);
}
// 3. walkable path from the entry to every target
const G = 0.5, cols = Math.ceil(W / G), rows = Math.ceil(H / G);
const cell = (x, z) => [Math.floor(x / G), Math.floor(z / G)];
const seen = new Uint8Array(cols * rows);
const [sx, sz] = cell(...L.entry);
if (blocked(L.entry[0], L.entry[1])) errors.push("entry is blocked");
const q = [[sx, sz]]; seen[sz * cols + sx] = 1;
while (q.length) {
  const [cx, cz] = q.pop();
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = cx + dx, nz = cz + dz;
    if (nx < 0 || nz < 0 || nx >= cols || nz >= rows || seen[nz * cols + nx]) continue;
    if (blocked((nx + 0.5) * G, (nz + 0.5) * G)) continue;
    seen[nz * cols + nx] = 1; q.push([nx, nz]);
  }
}
const reach = (x, z, rad) => {
  for (let cz = 0; cz < rows; cz++) for (let cx = 0; cx < cols; cx++)
    if (seen[cz * cols + cx] && Math.hypot((cx + 0.5) * G - x, (cz + 0.5) * G - z) < rad) return true;
  return false;
};
// a character's body (0.3 m around its feet) must not overlap furniture, walls or props
for (const n of L.npcs) if (obs.some((o) => overlap(o, rect(n.at[0] - 0.3, n.at[1] - 0.3, 0.6, 0.6)))) errors.push(`npc ${n.id} stands inside an obstacle`);
for (const n of L.npcs) if (!reach(n.at[0], n.at[1], 2.0)) errors.push(`npc ${n.id} unreachable`);
for (const p of L.points) if (!reach(p.at[0], p.at[1], p.radius)) errors.push(`point ${p.id} unreachable`);
if (L.dummy && !reach(L.dummy[0], L.dummy[1], 1.5)) errors.push("dummy unreachable");
for (const w of Z.walkers ?? []) for (const pt of w.route) {
  if (blocked(pt[0], pt[1])) errors.push(`walker ${w.npc}: stop ${pt} blocked`);
  else if (!reach(pt[0], pt[1], 0.5)) errors.push(`walker ${w.npc}: stop ${pt} unreachable`);
}
for (const b of L.buildings) if (!reach(...doorPoint(b, false), 0.5)) errors.push(`${b.id}: interior unreachable`);
for (const b of L.buildings) for (const p of b.partitions ?? []) {
  const [x, z] = [b.at[0] + p.x, b.at[1] + p.door_z];
  if (blocked(x, z)) errors.push(`${b.id}: partition door blocked`);
  else for (const dx of [-0.6, 0.6]) if (!reach(x + dx, z, 0.5)) errors.push(`${b.id}: partition door unreachable at ${(x + dx).toFixed(1)}`);
}

if (errors.length) { console.error("check_zone3d: FAIL\n- " + errors.join("\n- ")); process.exit(1); }
console.log(`check_zone3d: OK (${L.buildings.length} buildings, ${obs.length} obstacles, ${L.npcs.length} npcs, ${L.points.length} points)`);
