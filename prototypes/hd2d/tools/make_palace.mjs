// Throne-room materials, sampled twice from the same pattern functions:
// pixel art (32 px per 2 units, quantised, nearest) into art/palace/, and HD (512 px + normal map) into art/hd/palace/.
// Usage: node prototypes/hd2d/tools/make_palace.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PIX = path.join(ROOT, 'art', 'palace');
const HD = path.join(ROOT, 'art', 'hd', 'palace');
fs.mkdirSync(PIX, { recursive: true }); fs.mkdirSync(HD, { recursive: true });

const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]); };
function savePng(file, w, h, px) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; for (let i = 0; i < w * 4; i++) raw[y * (w * 4 + 1) + 1 + i] = px[y * w * 4 + i]; }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]));
}
function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function tnoise(x, y, p, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const m = (a) => ((a % p) + p) % p;
  const a = hash(m(xi), m(yi), s), b = hash(m(xi + 1), m(yi), s), c = hash(m(xi), m(yi + 1), s), d = hash(m(xi + 1), m(yi + 1), s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, base, oct, s) => { let t = 0, a = 0.5, f = base; for (let o = 0; o < oct; o++) { t += a * tnoise(x * f, y * f, f, s + o * 31); a *= 0.5; f *= 2; } return t; };
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

// Renders fn(u,v) -> {c, h, a?} at both resolutions. w/h in "tiles" of 16 px (pixel) / 256 px (HD) per world unit.
function material(name, unitsW, unitsH, fn, normal = 3) {
  for (const [dir, ppu, pixel] of [[PIX, 16, true], [HD, 256, false]]) {
    const W = Math.round(unitsW * ppu), H = Math.round(unitsH * ppu);
    const col = new Uint8Array(W * H * 4), hgt = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const r = fn((x + 0.5) / W, (y + 0.5) / H, pixel);
      let c = r.c;
      if (pixel) { // quantise to ~6 levels per channel with ordered dithering: reads as hand-made pixel art
        const t = (BAYER[y & 3][x & 3] / 16 - 0.5) * 22;
        c = c.map((v) => Math.round((v + t) / 32) * 32);
      }
      const i = y * W + x;
      col[i * 4] = clamp(c[0], 0, 255); col[i * 4 + 1] = clamp(c[1], 0, 255); col[i * 4 + 2] = clamp(c[2], 0, 255); col[i * 4 + 3] = r.a ?? 255;
      hgt[i] = r.h ?? 0.5;
    }
    savePng(path.join(dir, `${name}.png`), W, H, col);
    if (!pixel) {
      const nrm = new Uint8Array(W * H * 4), Hh = (x, y) => hgt[((y + H) % H) * W + ((x + W) % W)];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const dx = (Hh(x + 1, y) - Hh(x - 1, y)) * normal, dy = (Hh(x, y + 1) - Hh(x, y - 1)) * normal, l = Math.hypot(dx, dy, 1), i = (y * W + x) * 4;
        nrm[i] = (-dx / l * 0.5 + 0.5) * 255; nrm[i + 1] = (dy / l * 0.5 + 0.5) * 255; nrm[i + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[i + 3] = 255;
      }
      savePng(path.join(dir, `${name}_n.png`), W, H, nrm);
    }
  }
}

// dark polished marble, 1-unit tiles (texture spans 2x2 units)
material('marble', 2, 2, (u, v) => {
  const tu = (u * 2) % 1, tv = (v * 2) % 1, tile = Math.floor(u * 2) + Math.floor(v * 2) * 2;
  const warp = fbm(u, v, 3, 5, 10 + tile);
  const vein = Math.pow(1 - Math.abs(Math.sin((u * 3 + v * 2 + warp * 3) * Math.PI)), 18);
  let c = mix(hex('#262c48'), hex('#3c4470'), fbm(u, v, 4, 4, 20 + tile));
  c = mix(c, hex('#b8b0d8'), vein * 0.6);
  const grout = Math.min(tu, 1 - tu, tv, 1 - tv) < 0.02;
  if (grout) c = hex('#14162a');
  return { c, h: grout ? 0 : 0.6 };
}, 2);
// sandstone wall blocks
material('wall', 2, 2, (u, v) => {
  const row = Math.floor(v * 4), fy = (v * 4) % 1, rx = u * 2 + (row % 2) * 0.5, fx = rx % 1, id = Math.floor(rx) * 7 + row;
  const e = Math.min(fx, 1 - fx, fy * 0.5, (1 - fy) * 0.5) * 2;
  const n = fbm(u, v, 6, 5, 30);
  let c = mix(hex('#5a4038'), hex('#8a6656'), hash(id, 1, 31) * 0.5 + n * 0.5);
  if (e < 0.04) c = hex('#2e2020');
  return { c, h: clamp(e * 10) * 0.7 + n * 0.3 };
}, 4);
// red velvet curtain: vertical folds
material('curtain', 2, 2, (u, v) => {
  const f = Math.sin(u * Math.PI * 8 + fbm(u, v, 2, 2, 40) * 2), n = fbm(u, v, 16, 3, 41);
  return { c: mix(mix(hex('#4a0a12'), hex('#c8202a'), f * 0.5 + 0.5), hex('#ff6050'), clamp(f - 0.85) * 3 + n * 0.05), h: f * 0.5 + 0.5 };
}, 6);
// fluted column
material('column', 1, 2, (u, v) => {
  const f = Math.abs(Math.sin(u * Math.PI * 6)), n = fbm(u, v, 4, 4, 50);
  return { c: mix(hex('#5a5068'), hex('#b0a8c0'), f * 0.7 + n * 0.3), h: f };
}, 3);
// gold trim
material('gold', 1, 1, (u, v) => {
  const n = fbm(u, v, 8, 4, 60), band = Math.sin(v * Math.PI * 8);
  return { c: mix(hex('#7a5010'), hex('#ffd870'), n * 0.6 + band * 0.25 + 0.15), h: band * 0.5 + 0.5 };
}, 3);
// royal carpet, not tiled: 6 x 16 units, blue field with border bands and a gold emblem near the front
material('carpet', 6, 16, (u, v) => {
  const x = u * 6, y = v * 16, ex = Math.min(x, 6 - x), ey = Math.min(y, 16 - y), e = Math.min(ex, ey);
  const weave = fbm(u, v, 64, 2, 70);
  let c = mix(hex('#1a3aa0'), hex('#2a58d0'), fbm(u, v, 6, 4, 71) * 0.7 + weave * 0.3);
  // diamond lattice
  const dx = Math.abs(((x + y) % 1) - 0.5), dy = Math.abs(((x - y + 100) % 1) - 0.5);
  if (Math.min(dx, dy) < 0.03) c = mix(c, hex('#4a78e8'), 0.5);
  // border: gold line, red band with dotted pattern, gold line
  if (e < 0.12) c = hex('#e8b840');
  else if (e < 0.55) { c = mix(hex('#a02018'), hex('#d84a20'), weave); if (Math.abs(e - 0.33) < 0.06 && Math.floor((x + y) * 4) % 2 === 0) c = hex('#f0c850'); }
  else if (e < 0.65) c = hex('#e8b840');
  // emblem: gold sun ring near the front
  const r = Math.hypot(x - 3, y - 12.5);
  const a = Math.atan2(y - 12.5, x - 3);
  if (Math.abs(r - 1.2) < 0.08 || (r > 1.35 && r < 1.75 && Math.cos(a * 12) > 0.6) || r < 0.4) c = mix(c, hex('#f0c850'), 0.85);
  return { c, h: 0.5 + weave * 0.3 };
}, 2);
// hanging banner: blue with gold sun, red fringe
material('banner', 1.5, 4, (u, v) => {
  const x = u * 1.5, y = v * 4;
  let c = mix(hex('#18245a'), hex('#28408a'), fbm(u, v, 4, 3, 80));
  if (x < 0.08 || x > 1.42) c = hex('#e8b840');
  const r = Math.hypot(x - 0.75, y - 1.6), a = Math.atan2(y - 1.6, x - 0.75);
  if (r < 0.3 || (r > 0.38 && r < 0.6 && Math.cos(a * 10) > 0.5)) c = hex('#f0c850');
  if (y > 3.6) c = Math.floor(x * 16) % 2 ? hex('#b02020') : hex('#e8b840');
  return { c, h: 0.5, a: y > 3.6 && Math.floor(x * 16) % 2 && y > 3.85 ? 0 : 255 };
}, 2);
// sunset sky behind the window (emissive)
material('sky', 3, 5, (u, v) => {
  let c = mix(hex('#ffcf7a'), hex('#e06a30'), v);
  const cl = fbm(u, v * 0.6, 3, 4, 90);
  c = mix(c, hex('#fff0c0'), clamp(cl - 0.55) * 2);
  return { c };
}, 1);
console.log('palace ok');
