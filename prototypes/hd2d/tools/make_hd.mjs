// Generates high-resolution tileable textures (albedo + normal) and HD vegetation billboards by code.
// Usage: node prototypes/hd2d/tools/make_hd.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'art', 'hd');
fs.mkdirSync(OUT, { recursive: true });

const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]); };
function savePng(name, w, h, px) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; for (let i = 0; i < w * 4; i++) raw[y * (w * 4 + 1) + 1 + i] = px[y * w * 4 + i]; }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  fs.writeFileSync(path.join(OUT, name), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]));
}

const N = 512;
function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
// tileable value noise: period p cells
function tnoise(x, y, p, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const m = (a) => ((a % p) + p) % p;
  const a = hash(m(xi), m(yi), s), b = hash(m(xi + 1), m(yi), s), c = hash(m(xi), m(yi + 1), s), d = hash(m(xi + 1), m(yi + 1), s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, base, oct, s) { // x,y in [0,1)
  let t = 0, amp = 0.5, f = base;
  for (let o = 0; o < oct; o++) { t += amp * tnoise(x * f, y * f, f, s + o * 31); amp *= 0.5; f *= 2; }
  return t;
}
// tileable voronoi: returns [f1, f2, cellId]
function voronoi(x, y, cells, s, jitter = 0.8) {
  const gx = x * cells, gy = y * cells, cx = Math.floor(gx), cy = Math.floor(gy);
  let f1 = 9, f2 = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const nx = cx + i, ny = cy + j, wx = ((nx % cells) + cells) % cells, wy = ((ny % cells) + cells) % cells;
    const px = nx + 0.5 + (hash(wx, wy, s) - 0.5) * jitter, py = ny + 0.5 + (hash(wx, wy, s + 7) - 0.5) * jitter;
    const d = Math.hypot(gx - px, gy - py);
    if (d < f1) { f2 = f1; f1 = d; id = wx * 131 + wy; } else if (d < f2) f2 = d;
  }
  return [f1, f2, id];
}
const lerp = (a, b, t) => a + (b - a) * t;
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];

// fn(u,v) -> {c:[r,g,b], h: height 0..1}
function material(name, fn, normalStrength = 3) {
  const col = new Uint8Array(N * N * 4), hgt = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const r = fn(x / N, y / N), i = y * N + x;
    col[i * 4] = clamp(r.c[0], 0, 255); col[i * 4 + 1] = clamp(r.c[1], 0, 255); col[i * 4 + 2] = clamp(r.c[2], 0, 255); col[i * 4 + 3] = 255;
    hgt[i] = r.h;
  }
  const nrm = new Uint8Array(N * N * 4);
  const H = (x, y) => hgt[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * normalStrength, dy = (H(x, y + 1) - H(x, y - 1)) * normalStrength;
    const l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
    nrm[i] = (-dx / l * 0.5 + 0.5) * 255; nrm[i + 1] = (dy / l * 0.5 + 0.5) * 255; nrm[i + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[i + 3] = 255;
  }
  savePng(`${name}.png`, N, N, col); savePng(`${name}_n.png`, N, N, nrm);
}

material('grass', (u, v) => {
  const n = fbm(u, v, 4, 5, 1), d = fbm(u, v, 16, 3, 2);
  const blade = Math.pow(tnoise(u * 180, v * 60, 0, 3) * 0 + fbm(u * 1, v * 1, 64, 2, 4), 2);
  let c = mixc(hex('#3f8a2a'), hex('#7ec23c'), clamp(n * 1.4 - 0.2));
  c = mixc(c, hex('#2f6a22'), clamp(0.5 - d) * 0.8);
  c = mixc(c, hex('#a8dc58'), clamp(blade * 2 - 0.9));
  return { c, h: n * 0.4 + blade * 0.6 };
}, 4);
material('dirt', (u, v) => {
  const n = fbm(u, v, 4, 6, 10), [f1, , id] = voronoi(u, v, 22, 11, 0.9);
  const pebble = f1 < 0.22 && hash(id, 1, 12) > 0.6;
  let c = mixc(hex('#7a5a3a'), hex('#b08a5c'), n);
  if (pebble) c = mixc(hex('#8a8478'), hex('#c8c0b0'), hash(id, 2, 13));
  return { c, h: n * 0.5 + (pebble ? 0.5 - f1 : 0) };
}, 5);
material('cobble', (u, v) => {
  const [f1, f2, id] = voronoi(u, v, 6, 20, 0.85);
  const edge = f2 - f1, n = fbm(u, v, 8, 5, 21);
  const stone = clamp(edge * 6);
  const tone = hash(id, 3, 22);
  let c = mixc(hex('#9a8c78'), hex('#d4c6aa'), tone * 0.7 + n * 0.3);
  c = mixc(c, [c[0] * 1.1, c[1] * 1.1, c[2] * 1.08], clamp((f1 < 0.3 ? 0.3 - f1 : 0) * 3));
  const moss = mixc(hex('#3d6a2a'), hex('#6a8a3a'), n);
  if (edge < 0.06) c = mixc(moss, hex('#4a4236'), 0.4);
  return { c: mixc(c, moss, clamp(0.1 - edge) * 6), h: Math.sqrt(stone) * 0.8 + n * 0.2 };
}, 6);
material('roof_tiles', (u, v) => {
  const rows = 10, cols = 8, ry = v * rows, row = Math.floor(ry), fy = ry - row;
  const fx = (u * cols + (row % 2) * 0.5) % 1, col = Math.floor(u * cols + (row % 2) * 0.5);
  const round = Math.sin(fx * Math.PI), n = fbm(u, v, 8, 4, 30);
  const tone = hash(col % cols, row, 31);
  let c = mixc(hex('#8a3424'), hex('#c8583a'), tone * 0.5 + round * 0.4 + n * 0.2);
  c = mixc(c, hex('#3a1a14'), clamp((fy - 0.82) * 6));
  return { c, h: round * 0.6 + (1 - fy) * 0.4 };
}, 4);
material('roof_slate', (u, v) => { // Plan HD-0b: the forge's flat blue slates
  const rows = 12, cols = 7, ry = v * rows, row = Math.floor(ry), fy = ry - row;
  const fx = (u * cols + (row % 2) * 0.5) % 1, col = Math.floor(u * cols + (row % 2) * 0.5);
  const n = fbm(u, v, 8, 4, 50), tone = hash(col % cols, row, 51);
  let c = mixc(hex('#34485f'), hex('#6f8cae'), tone * 0.6 + n * 0.3);
  const joint = Math.max(clamp((fy - 0.86) * 7), clamp((Math.abs(fx - 0.5) - 0.46) * 25));
  c = mixc(c, hex('#1c2633'), joint);
  return { c, h: (1 - fy) * 0.5 + n * 0.2 + (1 - joint) * 0.3 };
}, 3);
material('roof_thatch', (u, v) => {
  const s = fbm(u, v * 0.1 + u * 0, 32, 3, 40), n = fbm(u, v, 6, 4, 41);
  const band = (v * 8) % 1;
  let c = mixc(hex('#8a6a34'), hex('#d8b46a'), s * 0.7 + n * 0.3);
  c = mixc(c, hex('#4a3618'), clamp((band - 0.85) * 5));
  return { c, h: s * 0.7 + (1 - band) * 0.3 };
}, 5);
material('wall_plaster', (u, v) => {
  const n = fbm(u, v, 4, 6, 50), fine = fbm(u, v, 32, 2, 51);
  const bx = u * 4 % 1, by = v * 2 % 1;
  const beam = bx < 0.07 || by < 0.06 || (Math.abs(bx - by * 0.5 - 0.25) < 0.03 && by > 0.5);
  if (beam) { const g = fbm(u * 1, v * 8, 16, 3, 52); return { c: mixc(hex('#3a2414'), hex('#6a4426'), g), h: 0.9 }; }
  return { c: mixc(mixc(hex('#cfc2a4'), hex('#eee4cc'), n), hex('#a89a80'), clamp(0.35 - fine) * 0.6), h: 0.3 + fine * 0.15 };
}, 4);
material('wall_stone', (u, v) => {
  const rows = 8, ry = v * rows, row = Math.floor(ry), fy = ry - row;
  const cols = 4, rx = u * cols + (row % 2) * 0.5 + hash(row, 0, 60) * 0.3, col = Math.floor(rx), fx = rx - col;
  const e = Math.min(fx, 1 - fx, fy * 0.5, (1 - fy) * 0.5) * 2;
  const n = fbm(u, v, 8, 5, 61), tone = hash(col % 8, row, 62);
  let c = mixc(hex('#7a7468'), hex('#b8b0a0'), tone * 0.6 + n * 0.4);
  if (e < 0.05) c = hex('#4a443a');
  return { c, h: clamp(e * 8) * 0.7 + n * 0.3 };
}, 5);
material('wall_log', (u, v) => {
  const ry = v * 6 % 1, round = Math.sin(ry * Math.PI), g = fbm(u * 1, v, 24, 4, 70);
  let c = mixc(hex('#4a2e18'), hex('#8a5a32'), round * 0.6 + g * 0.4);
  return { c, h: round };
}, 5);
material('wood', (u, v) => {
  const px = u * 6 % 1, g = fbm(u, v * 0.2, 32, 4, 80);
  let c = mixc(hex('#5a3a20'), hex('#9a6a3c'), g);
  if (px < 0.04) c = hex('#2a1a0e');
  return { c, h: px < 0.04 ? 0 : 0.5 + g * 0.3 };
}, 4);


// ---- village HD-A: interiors and the white church ----
material('wall_white', (u, v) => {
  // whitewashed ashlar: faint block joints, plaster flaking off to show stone, grime streaks
  const n = fbm(u, v, 4, 6, 90), fine = fbm(u, v, 32, 2, 91);
  const rows = 6, ry = v * rows, row = Math.floor(ry), fy = ry - row;
  const rx = u * 3 + (row % 2) * 0.5, fx = rx - Math.floor(rx);
  const joint = Math.min(fx, 1 - fx, fy * 0.5, (1 - fy) * 0.5) * 2;
  const tone = hash(Math.floor(rx) % 3, row, 92);
  let c = mixc(mixc(hex('#dcd4c2'), hex('#fbf8f0'), n * 0.7 + tone * 0.3), hex('#c8c0b0'), clamp(0.3 - fine) * 0.8);
  let h = 0.5 + fine * 0.2;
  if (joint < 0.05) { c = mixc(c, hex('#a8a090'), 0.55); h = 0.2; }
  const flake = fbm(u, v, 6, 4, 93);
  if (flake > 0.66) {
    const st = fbm(u, v, 16, 3, 94);
    c = mixc(hex('#8a8272'), hex('#b8ae98'), st); h = 0.1 + st * 0.2;
    if (flake < 0.68) c = hex('#6a6256');
  }
  const streak = fbm(u * 8, v * 0.6, 4, 3, 95);
  c = mixc(c, hex('#8a826a'), clamp(streak - 0.6) * 0.9);
  return { c, h };
}, 5);
material('forge_stone', (u, v) => {
  const [f1, f2] = voronoi(u, v, 6, 92), d = f1, edge = f2 - f1;
  const n = fbm(u, v, 8, 4, 93);
  let c = mixc(hex('#3a3634'), hex('#6a625a'), n * 0.7 + (1 - d) * 0.3);
  c = mixc(c, hex('#1a1614'), clamp(0.08 - edge) * 10);
  c = mixc(c, hex('#a04a1a'), clamp(n - 0.62) * 2);
  return { c, h: clamp(edge * 6) * 0.8 + n * 0.2 };
}, 5);
material('iron', (u, v) => {
  const n = fbm(u, v, 8, 4, 94);
  return { c: mixc(hex('#2a2c30'), hex('#5a5e66'), n), h: n * 0.4 };
}, 2);
material('cloth_red', (u, v) => {
  const w = (Math.sin(u * N * 0.5) * Math.sin(v * N * 0.5)) * 0.5 + 0.5, n = fbm(u, v, 4, 4, 95);
  let c = mixc(hex('#6a1a18'), hex('#a83028'), n * 0.7 + w * 0.3);
  const bu = Math.min(u, 1 - u), bv = Math.min(v, 1 - v);
  if (bu < 0.06 || bv < 0.06) c = mixc(c, hex('#d8a040'), 0.7);
  return { c, h: w * 0.3 };
}, 2);
material('pelt', (u, v) => {
  const s = fbm(u * 0.3, v, 48, 3, 96), n = fbm(u, v, 4, 4, 97);
  return { c: mixc(hex('#4a3020'), hex('#a07a52'), s * 0.6 + n * 0.4), h: s };
}, 4);
material('hay', (u, v) => {
  const s = fbm(u, v * 0.15, 40, 3, 98), n = fbm(u, v, 6, 4, 99);
  return { c: mixc(hex('#a8862e'), hex('#ecd07a'), s * 0.7 + n * 0.3), h: s };
}, 4);

// ---- HD billboards (alpha), linear filtered in engine ----
function billboard(name, w, h, fn) {
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = fn(x, y); if (!r) continue; const i = (y * w + x) * 4; px[i] = r[0]; px[i + 1] = r[1]; px[i + 2] = r[2]; px[i + 3] = r[3] ?? 255; }
  savePng(name, w, h, px);
}
// grass clump: many tapered blades
{
  const w = 128, h = 96, blades = [];
  for (let i = 0; i < 70; i++) blades.push({ x: 10 + hash(i, 0, 90) * 108, len: 30 + hash(i, 1, 90) * 60, lean: (hash(i, 2, 90) - 0.5) * 40, wid: 2 + hash(i, 3, 90) * 2.5, t: hash(i, 4, 90) });
  billboard('grass_clump.png', w, h, (x, y) => {
    let best = null;
    for (const b of blades) {
      const k = (h - 1 - y) / b.len; if (k < 0 || k > 1) continue;
      const cx = b.x + b.lean * k * k, half = b.wid * (1 - k);
      if (Math.abs(x - cx) <= half) { const c = mixc(mixc(hex('#2e6a1e'), hex('#5aa832'), k), hex('#b8e070'), Math.pow(k, 3) * b.t); best = [...c, 255]; }
    }
    return best;
  });
}
// leafy blob (bush / tree canopy) built from many small leaf discs, lit from top-left
function foliage(name, w, h, blobs, trunk) {
  const leaves = [];
  let s = 0;
  for (const [cx, cy, rx, ry, n] of blobs) for (let i = 0; i < n; i++, s++) {
    const a = hash(s, 0, 100) * Math.PI * 2, r = Math.sqrt(hash(s, 1, 100));
    leaves.push({ x: cx + Math.cos(a) * rx * r, y: cy + Math.sin(a) * ry * r, r: 4 + hash(s, 2, 100) * 5, cx, cy, rx, ry });
  }
  leaves.sort((a, b) => a.y - b.y);
  billboard(name, w, h, (x, y) => {
    let c = null;
    if (trunk && x > trunk[0] && x < trunk[0] + trunk[2] && y > trunk[1]) { const g = fbm(x / w, y / h * 0.2, 32, 3, 101); c = [...mixc(hex('#3a2412'), hex('#6a4426'), g + (x - trunk[0]) / trunk[2] * -0.3), 255]; }
    for (const l of leaves) {
      const d = Math.hypot(x - l.x, y - l.y); if (d > l.r) continue;
      const lx = (l.x - l.cx) / l.rx, ly = (l.y - l.cy) / l.ry, light = clamp(0.55 - lx * 0.3 - ly * 0.45 + (1 - d / l.r) * 0.25);
      c = [...mixc(mixc(hex('#1e4a16'), hex('#4c9a2c'), light), hex('#b8e05a'), clamp(light - 0.75) * 2), 255];
    }
    return c;
  });
}
foliage('bush.png', 128, 96, [[64, 56, 52, 32, 260]], null);
foliage('tree.png', 256, 320, [[128, 120, 100, 80, 700], [80, 170, 55, 45, 200], [176, 165, 60, 45, 200], [128, 60, 60, 45, 220]], [112, 180, 32]);
console.log('hd ok');

// ---- splat mask for the village ground: R = dirt, G = road (organic edges) ----
{
  const zone = JSON.parse(fs.readFileSync(path.resolve(OUT, '..', '..', 'data', 'village.json'), 'utf8'));
  const [MW, MH] = zone.size, S = 8, W = MW * S, Hh = MH * S;
  const kind = (x, y) => {
    let k = 0;
    for (const a of zone.areas) {
      if (a.kind === 'plaza') { if (Math.hypot(x - a.center[0], y - a.center[1]) < a.radius) k = 2; continue; }
      const [ax, ay, aw, ah] = a.area; if (a.kind === 'dirt' && x >= ax && x < ax + aw && y >= ay && y < ay + ah) k = Math.max(k, 1);
    }
    for (const p of zone.paths) {
      const [[x0, y0], [x1, y1]] = p.points, r = p.width / 2;
      if (x >= Math.min(x0, x1) - r && x <= Math.max(x0, x1) + r && y >= Math.min(y0, y1) - r && y <= Math.max(y0, y1) + r) k = p.terrain === 'road' ? 2 : Math.max(k, 1);
    }
    return k;
  };
  const px = new Uint8Array(W * Hh * 4);
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
    const wx = x / S, wy = y / S;
    const jx = wx + (fbm(wx / 96, wy / 96, 24, 3, 200) - 0.5) * 1.6, jy = wy + (fbm(wx / 96, wy / 96, 24, 3, 201) - 0.5) * 1.6;
    // soft edge: sample a small neighbourhood
    let d = 0, r = 0, n = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = kind(jx + i * 0.35, jy + j * 0.35); if (k === 1) d++; if (k === 2) { r++; d++; } n++; }
    const i = (y * W + x) * 4;
    px[i] = (d / n) * 255; px[i + 1] = (r / n) * 255; px[i + 2] = 0; px[i + 3] = 255;
  }
  savePng('splat.png', W, Hh, px);
}
console.log('splat ok');
