// Generates every pixel-art asset of the HD-2D prototype (no downloads).
// Usage: node prototypes/hd2d/tools/make_art.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const ART = path.join(ROOT, 'art');
const GAME = path.resolve(ROOT, '..', '..');
fs.mkdirSync(ART, { recursive: true });

// ---------- PNG ----------
const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
class Img {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8Array(w * h * 4); }
  set(x, y, c) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || !c) return;
    const i = (y * this.w + x) * 4;
    this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = c[3] ?? 255;
  }
  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    const i = (y * this.w + x) * 4;
    return this.d[i + 3] ? [this.d[i], this.d[i + 1], this.d[i + 2], this.d[i + 3]] : null;
  }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  save(name) {
    const raw = Buffer.alloc((this.w * 4 + 1) * this.h);
    for (let y = 0; y < this.h; y++) {
      raw[y * (this.w * 4 + 1)] = 0;
      Buffer.from(this.d.buffer, y * this.w * 4, this.w * 4).copy(raw, y * (this.w * 4 + 1) + 1);
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(this.w, 0); ihdr.writeUInt32BE(this.h, 4);
    ihdr[8] = 8; ihdr[9] = 6;
    const png = Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
    ]);
    fs.writeFileSync(path.join(ART, name), png);
  }
}

// ---------- helpers ----------
const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), 255];
const mix = (a, b, t) => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)).concat(255);
const shade = (c, f) => mix(c, f < 0 ? [20, 14, 30] : [255, 244, 214], Math.abs(f));
function hash(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const dither = (x, y, t) => t * 16 > BAYER[y & 3][x & 3] + 0.5;
// Dark coloured outline around opaque pixels.
function outline(img, x0 = 0, y0 = 0, w = img.w, h = img.h) {
  const add = [];
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    if (img.get(x, y)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = (x + dx >= x0 && x + dx < x0 + w && y + dy >= y0 && y + dy < y0 + h) ? img.get(x + dx, y + dy) : null;
      if (n && n[3] === 255 && !n.outline) { add.push([x, y, mix(n, [24, 14, 26], 0.72)]); break; }
    }
  }
  for (const [x, y, c] of add) img.set(x, y, c);
}
function blob(img, cx, cy, rx, ry, base, seed, light = true) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const dx = (x - cx) / rx, dy = (y - cy) / ry;
    const r = dx * dx + dy * dy + (vnoise(x * 0.35, y * 0.35, seed) - 0.5) * 0.5;
    if (r > 1) continue;
    const l = light ? (-dx * 0.55 - dy * 0.75) : 0;
    let c = base;
    if (l > 0.35 && dither(x, y, (l - 0.35) * 2)) c = shade(base, 0.25);
    else if (l < -0.25 && dither(x, y, (-l - 0.25) * 1.6)) c = shade(base, -0.35);
    if (hash(x, y, seed) > 0.93) c = shade(c, 0.15);
    img.set(x, y, c);
  }
}

// ---------- characters ----------
// Sheet: 4 columns (idle, walk A, walk B, attack) x 3 rows (down, up, right). Frame 16x24.
const CHARS = {
  player:   { skin: '#f1c29a', hair: '#5a3a24', top: '#3f6fb5', bottom: '#4a3b30', accent: '#d9b25a', style: 'short' },
  mira:     { skin: '#f3c9a4', hair: '#c4482c', top: '#4f9a52', bottom: '#3d6e3c', accent: '#f0e0b0', style: 'long', dress: true },
  brann:    { skin: '#d9a07a', hair: '#8c8c8c', top: '#6b4a2e', bottom: '#3a3028', accent: '#9a6a40', style: 'beard' },
  panadero: { skin: '#f0bf96', hair: '#6a4a2a', top: '#eae3d2', bottom: '#7a5a3a', accent: '#ffffff', style: 'cap' },
  cazador:  { skin: '#d6a27c', hair: '#3a2a1a', top: '#4a6b3a', bottom: '#5a4630', accent: '#7a5a34', style: 'hood' },
  anciana:  { skin: '#e8c0a4', hair: '#d8d8e0', top: '#6a4a8a', bottom: '#4a3a5a', accent: '#c8a8e0', style: 'bun', dress: true },
  aldeano:  { skin: '#e2b08a', hair: '#2e241c', top: '#a0603a', bottom: '#4e4a3a', accent: '#c09050', style: 'short' },
  aldeana:  { skin: '#f0c4a0', hair: '#d8b060', top: '#b04a5a', bottom: '#6a3a4a', accent: '#f0d0a0', style: 'long', dress: true },
  rey:      { skin: '#f0c09a', hair: '#e8e0d0', top: '#b0202a', bottom: '#7a1420', accent: '#f0c040', style: 'beard', dress: true },
  guardia:  { skin: '#e0b08a', hair: '#3a2a20', top: '#8a94a8', bottom: '#3a4058', accent: '#c8a040', style: 'hood' },
  oriel:    { skin: '#f0c8a8', hair: '#d0d0e0', top: '#3a2a6a', bottom: '#2a1e4a', accent: '#c0a0f0', style: 'long', dress: true },
  maren:    { skin: '#e8b890', hair: '#2a1a10', top: '#1e5a4a', bottom: '#2a2a30', accent: '#d8c070', style: 'short' },
};
function drawChar(img, ox, oy, p, dir, frame) {
  const C = Object.fromEntries(Object.entries(p).filter(([, v]) => typeof v === 'string' && v[0] === '#').map(([k, v]) => [k, hex(v)]));
  const P = (x, y, c) => img.set(ox + x, oy + y, c);
  const R = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P(x + i, y + j, c); };
  const walk = frame === 1 ? 1 : frame === 2 ? -1 : 0;
  const bob = frame === 1 || frame === 2 ? 1 : 0;
  const atk = frame === 3;
  const side = dir === 2, up = dir === 1;
  const y0 = 1 + bob;
  // legs
  if (p.dress) {
    R(4, 15 + y0, 8, 5, C.bottom); R(5, 20 + y0, 6, 1, C.bottom);
    R(11, 15 + y0, 1, 5, shade(C.bottom, -0.3));
    R(5, 21, 2, 2, shade(C.bottom, -0.5)); R(9, 21, 2, 2, shade(C.bottom, -0.5));
    if (walk) { R(walk > 0 ? 5 : 9, 21, 2, 1, null); }
  } else if (side) {
    R(6 + walk, 17 + y0, 3, 5 - bob, C.bottom); R(7 - walk, 17 + y0, 3, 5 - bob, shade(C.bottom, -0.25));
    R(6 + walk, 22, 3, 1, hex('#2a1e18')); R(7 - walk, 22, 3, 1, hex('#2a1e18'));
  } else {
    R(5, 17 + y0, 3, 4 - (walk > 0 ? 1 : 0), C.bottom); R(8, 17 + y0, 3, 4 - (walk < 0 ? 1 : 0), shade(C.bottom, -0.25));
    R(5, 21 + y0 - (walk > 0 ? 1 : 0) - bob, 3, 1, hex('#2a1e18')); R(8, 21 + y0 - (walk < 0 ? 1 : 0) - bob, 3, 1, hex('#2a1e18'));
  }
  // torso
  R(4, 10 + y0, 8, 7, C.top); R(10, 10 + y0, 2, 7, shade(C.top, -0.28)); R(4, 10 + y0, 2, 3, shade(C.top, 0.2));
  R(4, 15 + y0, 8, 1, C.accent);
  if (p.style === 'cap' && !up) R(5, 11 + y0, 6, 5, C.accent); // apron
  // arms
  const armSwing = side ? 0 : walk;
  if (!side) {
    R(3, 10 + y0 + armSwing, 1, 5, C.top); P(3, 15 + y0 + armSwing, C.skin);
    if (!atk) { R(12, 10 + y0 - armSwing, 1, 5, shade(C.top, -0.28)); P(12, 15 + y0 - armSwing, C.skin); }
  } else if (!atk) {
    R(7 + walk, 11 + y0, 2, 4, shade(C.top, -0.15)); R(7 + walk, 15 + y0, 2, 1, C.skin);
  }
  // head
  R(4, 2 + y0, 8, 8, C.skin); R(10, 2 + y0, 2, 8, shade(C.skin, -0.18));
  const H = C.hair;
  if (up) {
    R(4, 1 + y0, 8, 9, H); R(10, 2 + y0, 2, 8, shade(H, -0.25)); R(5, 1 + y0, 3, 2, shade(H, 0.25));
    if (p.style === 'long') R(4, 10 + y0, 8, 4, H);
    if (p.style === 'bun') R(6, 0 + y0, 4, 2, H);
    if (p.style === 'hood') R(3, 1 + y0, 10, 11, C.top);
    if (p.style === 'beard') R(4, 1 + y0, 8, 4, shade(C.skin, -0.05));
  } else if (side) {
    R(4, 1 + y0, 8, 3, H); R(4, 1 + y0, 3, 7, H); P(10, 6 + y0, hex('#1e1420')); P(11, 7 + y0, shade(C.skin, -0.12));
    if (p.style === 'long') R(3, 3 + y0, 3, 10, H);
    if (p.style === 'bun') R(2, 2 + y0, 3, 3, H);
    if (p.style === 'beard') { R(4, 1 + y0, 8, 2, shade(C.skin, -0.05)); R(8, 7 + y0, 4, 3, H); }
    if (p.style === 'cap') R(4, 0 + y0, 9, 3, C.accent);
    if (p.style === 'hood') { R(3, 0 + y0, 8, 4, C.top); R(3, 0 + y0, 4, 11, C.top); }
  } else {
    R(4, 1 + y0, 8, 3, H); R(4, 1 + y0, 1, 6, H); R(11, 1 + y0, 1, 6, shade(H, -0.25)); R(5, 1 + y0, 3, 1, shade(H, 0.25));
    P(6, 6 + y0, hex('#1e1420')); P(9, 6 + y0, hex('#1e1420'));
    P(6, 5 + y0, shade(C.skin, 0.4)); P(9, 5 + y0, shade(C.skin, 0.4));
    P(5, 7 + y0, mix(C.skin, hex('#e06060'), 0.35)); P(10, 7 + y0, mix(C.skin, hex('#e06060'), 0.35));
    if (p.style === 'long') { R(3, 3 + y0, 1, 10, H); R(12, 3 + y0, 1, 10, shade(H, -0.25)); }
    if (p.style === 'bun') R(6, 0 + y0, 4, 2, H);
    if (p.style === 'beard') { R(4, 1 + y0, 8, 2, shade(C.skin, -0.05)); R(4, 7 + y0, 8, 3, H); P(7, 8 + y0, shade(C.skin, -0.3)); P(8, 8 + y0, shade(C.skin, -0.3)); }
    if (p.style === 'cap') R(4, 0 + y0, 8, 3, C.accent);
    if (p.style === 'hood') { R(3, 0 + y0, 10, 3, C.top); R(3, 0 + y0, 1, 10, C.top); R(12, 0 + y0, 1, 10, shade(C.top, -0.28)); }
  }
  // attack: arm + sword
  if (atk) {
    const steel = hex('#d8e0ea'), hilt = hex('#8a5a2a');
    if (side) { R(9, 12 + y0, 4, 2, C.top); P(13, 12 + y0, C.skin); R(12, 11 + y0, 3, 1, hilt); R(14, 0, 1, 11 + y0, steel); P(13, 0, steel); }
    else if (up) { R(12, 6 + y0, 1, 5, shade(C.top, -0.28)); R(12, 0, 1, 6, steel); P(12, 6 + y0, hilt); }
    else { R(12, 11 + y0, 2, 4, shade(C.top, -0.28)); R(13, 15 + y0, 1, 1, hilt); R(13, 16 + y0, 1, 7, steel); }
  }
}
function charSheet(name, p) {
  const img = new Img(64, 72);
  for (let d = 0; d < 3; d++) for (let f = 0; f < 4; f++) {
    drawChar(img, f * 16, d * 24, p, d, f);
    outline(img, f * 16, d * 24, 16, 24);
  }
  img.save(`char_${name}.png`);
}
for (const [n, p] of Object.entries(CHARS)) charSheet(n, p);

// ---------- props & vegetation ----------
function treeOak(seed) {
  const img = new Img(48, 64);
  const trunk = hex('#5a3c24');
  img.rect(21, 38, 7, 24, trunk); img.rect(25, 38, 3, 24, shade(trunk, -0.3)); img.rect(17, 59, 14, 3, trunk);
  for (const [cx, cy, rx, ry] of [[24, 24, 20, 17], [14, 32, 10, 9], [34, 31, 11, 10], [24, 12, 13, 10]]) blob(img, cx, cy, rx, ry, hex('#3f7a34'), seed);
  outline(img); img.save(`tree_oak_${seed}.png`);
}
function treePine(seed) {
  const img = new Img(32, 64);
  img.rect(14, 50, 4, 13, hex('#4a3020'));
  const g = hex('#2f5e3a');
  for (let layer = 0; layer < 5; layer++) {
    const top = 4 + layer * 9, h = 16, half0 = 2 + layer * 1.5, half1 = 8 + layer * 1.8;
    for (let y = 0; y < h; y++) {
      const half = half0 + (half1 - half0) * (y / h);
      for (let x = Math.round(16 - half); x <= 16 + half; x++) {
        const l = (16 - x) / half;
        let c = g;
        if (l > 0.3 && dither(x, y + top, l - 0.2)) c = shade(g, 0.2);
        if (l < -0.4 && dither(x, y + top, -l)) c = shade(g, -0.35);
        if (y > h - 3 && hash(x, y, seed) > 0.5) c = shade(g, -0.3);
        img.set(x, top + y, c);
      }
    }
  }
  outline(img); img.save(`tree_pine_${seed}.png`);
}
for (const s of [1, 2, 3]) { treeOak(s); treePine(s); }
{ const img = new Img(28, 18); blob(img, 14, 10, 12, 7, hex('#477d38'), 7); for (let i = 0; i < 4; i++) img.set(6 + i * 5, 6 + (i % 2) * 3, hex('#e8d06a')); outline(img); img.save('bush.png'); }
for (let v = 0; v < 4; v++) {
  const img = new Img(10, 10);
  const base = [hex('#5d9a40'), hex('#6aa848'), hex('#4f8a3a'), hex('#6aa848')][v];
  for (let b = 0; b < 5; b++) { const x = 1 + b * 2, h = 4 + Math.floor(hash(b, v, 3) * 5); for (let y = 0; y < h; y++) img.set(x + (y > h - 3 && b % 2 ? 1 : 0), 9 - y, y > h - 3 ? shade(base, 0.2) : base); }
  if (v === 3) { img.set(2, 3, hex('#f4f0f0')); img.set(6, 2, hex('#e66a8a')); img.set(8, 4, hex('#f0d040')); }
  img.save(`grass_${v}.png`);
}
{ // rock
  const img = new Img(24, 16); blob(img, 12, 9, 11, 7, hex('#8a8a92'), 4); outline(img); img.save('rock.png');
}
{ // stump
  const img = new Img(16, 14); img.rect(3, 4, 10, 9, hex('#6a4528')); img.rect(10, 4, 3, 9, hex('#4e321c'));
  img.rect(3, 2, 10, 3, hex('#c09860')); img.rect(6, 3, 4, 1, hex('#9a7040')); outline(img); img.save('stump.png');
}
{ // crates
  const img = new Img(26, 26); const w = hex('#a0703c');
  const crate = (x, y, s) => { img.rect(x, y, s, s, w); img.rect(x, y, s, 2, shade(w, 0.2)); img.rect(x + s - 2, y, 2, s, shade(w, -0.3));
    for (let i = 0; i < s; i++) { img.set(x + i, y + i, shade(w, -0.4)); } img.rect(x, y + Math.floor(s / 2), s, 1, shade(w, -0.25)); };
  crate(1, 11, 14); crate(12, 13, 12); crate(5, 1, 11); outline(img); img.save('crates.png');
}
{ // well
  const img = new Img(32, 40); const st = hex('#9a9aa4');
  for (let y = 22; y < 38; y++) for (let x = 3; x < 29; x++) { const row = Math.floor((y - 22) / 4), off = row % 2 ? 3 : 0;
    let c = shade(st, (x - 16) / -40); if ((x + off) % 6 === 0 || (y - 22) % 4 === 0) c = shade(st, -0.35); img.set(x, y, c); }
  img.rect(4, 20, 24, 3, hex('#b8b8c0')); img.rect(7, 21, 18, 2, hex('#2a3a5a'));
  img.rect(5, 4, 2, 17, hex('#6a4528')); img.rect(25, 4, 2, 17, hex('#4e321c'));
  for (let i = 0; i < 6; i++) img.rect(2 + i, 4 - i / 2, 28 - i * 2, 2, i % 2 ? hex('#8a3a2a') : hex('#a84a32'));
  img.rect(7, 10, 18, 1, hex('#5a3a20')); img.rect(15, 11, 1, 8, hex('#c8b090')); img.rect(13, 16, 5, 4, hex('#7a5030'));
  outline(img); img.save('well.png');
}
{ // lantern post
  const img = new Img(16, 44); img.rect(7, 8, 2, 36, hex('#4a3a2a')); img.rect(4, 6, 8, 2, hex('#3a2a20'));
  img.rect(5, 8, 6, 8, hex('#2a2018')); img.rect(6, 9, 4, 6, hex('#ffd070')); img.rect(7, 10, 2, 3, hex('#fff4c0')); img.rect(5, 41, 6, 3, hex('#4a3a2a'));
  outline(img); img.save('lantern.png');
}
for (let f = 0; f < 3; f++) { // bonfire
  const img = new Img(32, 40);
  for (let i = 0; i < 5; i++) { const x = 6 + i * 4; img.rect(x, 30 + (i % 2), 4, 6, i % 2 ? hex('#5a3a22') : hex('#6e4a2a')); }
  img.rect(4, 35, 24, 3, hex('#4a4a52'));
  for (let y = 4; y < 32; y++) for (let x = 6; x < 26; x++) {
    const t = (y - 4) / 28, half = 10 * Math.sin(t * Math.PI * 0.95) * (0.6 + 0.4 * t);
    const wob = Math.sin(y * 0.6 + f * 2.1) * 1.5;
    const dx = Math.abs(x - 16 - wob);
    if (dx > half || vnoise(x * 0.4, y * 0.3 + f * 3, 9) < 0.25 * (1 - t)) continue;
    const k = 1 - dx / half;
    img.set(x, y, k > 0.7 && t > 0.35 ? hex('#fff6c8') : k > 0.4 ? hex('#ffc040') : hex('#f06a20'));
  }
  img.save(`bonfire_${f}.png`);
}
{ // training dummy
  const img = new Img(20, 32); const straw = hex('#d8b860');
  img.rect(9, 18, 2, 14, hex('#6a4528')); img.rect(2, 12, 16, 3, hex('#7a5030'));
  blob(img, 10, 15, 5, 6, straw, 3); blob(img, 10, 6, 4, 4, hex('#e8d8a0'), 5);
  img.rect(6, 14, 8, 1, hex('#8a3a2a')); img.set(8, 6, hex('#2a1e18')); img.set(11, 6, hex('#2a1e18'));
  outline(img); img.save('dummy.png');
}
{ // feast table
  const img = new Img(40, 22); const w = hex('#8a5a32');
  img.rect(2, 6, 36, 6, w); img.rect(2, 6, 36, 2, shade(w, 0.25)); img.rect(4, 12, 3, 9, shade(w, -0.3)); img.rect(33, 12, 3, 9, shade(w, -0.3));
  const food = [hex('#e8c070'), hex('#c04040'), hex('#f0e8d0'), hex('#80b050'), hex('#d08030')];
  for (let i = 0; i < 6; i++) { img.rect(4 + i * 6, 3, 4, 3, food[i % 5]); img.set(5 + i * 6, 3, shade(food[i % 5], 0.3)); }
  outline(img); img.save('table.png');
}
{ // cart
  const img = new Img(44, 30); const w = hex('#8a6038');
  img.rect(4, 8, 34, 10, w); img.rect(4, 8, 34, 2, shade(w, 0.25)); for (let x = 6; x < 38; x += 6) img.rect(x, 10, 1, 8, shade(w, -0.3));
  img.rect(36, 14, 8, 2, shade(w, -0.2)); blob(img, 14, 6, 9, 5, hex('#d8b860'), 2, false);
  for (const cx of [10, 30]) for (let a = 0; a < 64; a++) { const r = 6; img.set(cx + Math.round(Math.cos(a / 10.2) * r), 21 + Math.round(Math.sin(a / 10.2) * r), hex('#4a3020')); }
  outline(img); img.save('cart.png');
}
{ // fence segment (2 tiles)
  const img = new Img(32, 16); const w = hex('#8a6a42');
  for (const x of [1, 15, 29]) img.rect(x, 1, 2, 15, shade(w, -0.15));
  img.rect(0, 4, 32, 2, w); img.rect(0, 10, 32, 2, w); outline(img); img.save('fence.png');
}
{ // trough
  const img = new Img(32, 14); img.rect(1, 3, 30, 9, hex('#7a5a38')); img.rect(3, 4, 26, 3, hex('#4a78a8')); img.rect(3, 4, 10, 1, hex('#90c0e8')); outline(img); img.save('trough.png');
}
{ // garland: pennants on a rope between two posts (64 px = 4 tiles)
  const img = new Img(64, 40); const post = hex('#6a4a2a');
  img.rect(1, 4, 2, 36, post); img.rect(61, 4, 2, 36, post);
  const cols = [hex('#d84a4a'), hex('#e8c040'), hex('#4a8ad8'), hex('#58b058')];
  for (let x = 3; x < 61; x++) { const y = 6 + Math.round(Math.sin((x - 3) / 58 * Math.PI) * 6); img.set(x, y, hex('#3a2a1a'));
    if ((x - 3) % 7 === 2) for (let j = 1; j < 6; j++) for (let i = -Math.floor((6 - j) / 2); i <= Math.floor((6 - j) / 2); i++) img.set(x + i + 1, y + j, cols[Math.floor((x - 3) / 7) % 4]); }
  img.save('garland.png');
}
{ // brazier: bowl on a tripod
  const img = new Img(24, 30); const g = hex('#c89a3a');
  img.rect(11, 12, 2, 16, hex('#6a4a1a')); img.rect(6, 27, 12, 2, hex('#6a4a1a')); img.rect(5, 26, 2, 3, hex('#6a4a1a')); img.rect(17, 26, 2, 3, hex('#6a4a1a'));
  for (let y = 4; y < 12; y++) { const half = 11 - (y - 4) * 0.9; for (let x = Math.round(12 - half); x < 12 + half; x++) img.set(x, y, (x < 12 - half + 3) ? shade(g, 0.3) : x > 12 + half - 4 ? shade(g, -0.35) : g); }
  img.rect(2, 3, 20, 2, hex('#e8c060')); outline(img); img.save('brazier.png');
}
{ // throne: red cushion, gold frame and wings
  const img = new Img(40, 48); const gold = hex('#e0b040'), red = hex('#b0202a');
  blob(img, 20, 10, 18, 9, gold, 4); img.rect(9, 6, 22, 34, gold); img.rect(12, 9, 16, 22, red); img.rect(12, 9, 3, 22, shade(red, 0.2));
  img.rect(6, 28, 28, 6, gold); img.rect(10, 30, 20, 4, shade(red, -0.2)); img.rect(6, 34, 5, 13, shade(gold, -0.3)); img.rect(29, 34, 5, 13, shade(gold, -0.3));
  blob(img, 20, 4, 4, 4, hex('#f06030'), 5); outline(img); img.save('throne.png');
}
{ // guardian statue: bird-headed warrior in dark stone with gold details
  const img = new Img(32, 72); const st = hex('#4a4058'), gold = hex('#d8a840');
  img.rect(4, 60, 24, 12, shade(st, -0.2)); img.rect(4, 60, 24, 2, shade(st, 0.2)); img.rect(8, 64, 16, 1, gold);
  img.rect(10, 26, 12, 34, st); img.rect(18, 26, 4, 34, shade(st, -0.3)); img.rect(10, 34, 12, 3, gold); img.rect(10, 46, 12, 2, gold);
  img.rect(6, 26, 4, 20, st); img.rect(22, 26, 4, 20, shade(st, -0.3)); img.rect(24, 8, 2, 52, hex('#3a2a1a'));
  blob(img, 16, 16, 7, 9, st, 6); img.rect(20, 14, 8, 4, gold); img.set(14, 13, hex('#ffd860')); img.rect(10, 8, 12, 3, hex('#3048a0'));
  outline(img); img.save('statue.png');
}
{ // potted palm
  const img = new Img(28, 36); blob(img, 14, 30, 7, 6, hex('#b06a3a'), 8);
  for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.42; for (let t = 0; t < 16; t++) { const x = 14 + Math.cos(a) * t, y = 24 + Math.sin(a) * t + t * t * 0.03; img.rect(x, y, 2, 1, t > 10 ? hex('#6ab04a') : hex('#3a7a2e')); } }
  outline(img); img.save('plant.png');
}
{ // light glow (soft additive sprite for lamps)
  const img = new Img(32, 32);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot(x - 15.5, y - 15.5) / 16; if (d < 1) img.set(x, y, [255, 210, 140, Math.round(255 * (1 - d) ** 2)]); }
  img.save('glow.png');
}

// ---------- building materials (triplanar, 16 px per world unit) ----------
function tex(name, size, fn) { const img = new Img(size, size); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) img.set(x, y, fn(x, y)); img.save(name); }
tex('wall_plaster.png', 32, (x, y) => { // timber frame + plaster
  const beam = hex('#5a3a22'), pl = hex('#e6dcc4');
  if (x % 16 < 2 || y % 32 < 2 || (y % 32 > 14 && y % 32 < 17)) return shade(beam, x % 16 === 0 || y % 32 === 0 ? 0.15 : 0);
  if (Math.abs((x % 16) - (y % 16)) < 1 && y % 32 < 15) return beam;
  return hash(x, y, 1) > 0.85 ? shade(pl, -0.06) : pl;
});
tex('wall_stone.png', 32, (x, y) => {
  const st = hex('#9c968c'), row = Math.floor(y / 8), off = row % 2 ? 6 : 0;
  if (y % 8 === 0 || (x + off) % 12 === 0) return shade(st, -0.4);
  const v = vnoise(x * 0.3, y * 0.3, row); return shade(st, (v - 0.5) * 0.3 + ((y % 8) === 1 ? 0.12 : 0));
});
tex('wall_log.png', 32, (x, y) => {
  const lg = hex('#7a5232'), r = y % 8;
  if (r === 0) return shade(lg, -0.5);
  return shade(lg, r < 3 ? 0.15 : r > 6 ? -0.25 : (hash(x >> 2, y, 4) - 0.5) * 0.15);
});
tex('roof_thatch.png', 32, (x, y) => {
  const th = hex('#c09a52'), r = y % 6;
  const n = hash(x, Math.floor(y / 6), 2);
  if (r === 5) return shade(th, -0.4);
  return shade(th, (n - 0.5) * 0.35 + (r < 2 ? 0.1 : 0) + (x % 3 === 0 ? -0.1 : 0));
});
tex('roof_tiles.png', 32, (x, y) => {
  const t = hex('#a04a34'), r = y % 8, off = Math.floor(y / 8) % 2 ? 4 : 0;
  if (r === 7 || (x + off) % 8 === 0) return shade(t, -0.45);
  return shade(t, r < 2 ? 0.18 : -r * 0.03);
});
tex('wood.png', 32, (x, y) => { const w = hex('#8a6038'); return (x % 8 === 0) ? shade(w, -0.4) : shade(w, (vnoise(x * 0.2, y * 0.05, 3) - 0.5) * 0.3); });
tex('door.png', 16, (x, y) => (x === 0 || x === 15 || y === 0) ? hex('#3a2416') : (x % 5 === 0 ? hex('#5a3820') : hex('#7a4e2c')));
tex('window.png', 16, (x, y) => (x < 2 || x > 13 || y < 2 || y > 13 || x === 7 || x === 8 || y === 7) ? hex('#4a3020') : (x + y < 12 ? hex('#ffe6a0') : hex('#f0b860')));

// ---------- village layout + ground ----------
const zone = JSON.parse(fs.readFileSync(path.join(GAME, 'data', 'zones', 'aldea.json'), 'utf8'));
const V = zone.variants.vispera;
const burnt = (p) => /burnt|rubble|fallen_beam|grave|army_tent|kingdom_banner/.test(p.id);
const pieces = zone.pieces.filter((p) => !burnt(p)).concat(V.add_pieces);
const layout = {
  size: zone.size,
  paths: zone.paths, areas: zone.terrain.areas, pieces, torches: zone.torches,
  npcs: V.npcs, points: V.quest_points, entry: V.entries.default, dummy: V.spawns[0].at,
  scatter: zone.scatter,
};
const lines = ['{'];
const keys = Object.keys(layout);
keys.forEach((k, i) => {
  const v = layout[k];
  const sep = i < keys.length - 1 ? ',' : '';
  if (Array.isArray(v) && v.length && typeof v[0] === 'object' && !Array.isArray(v[0])) {
    lines.push(`\t"${k}": [`);
    v.forEach((o, j) => lines.push(`\t\t${JSON.stringify(o)}${j < v.length - 1 ? ',' : ''}`));
    lines.push(`\t]${sep}`);
  } else lines.push(`\t"${k}": ${JSON.stringify(v)}${sep}`);
});
lines.push('}');
fs.writeFileSync(path.join(ROOT, 'data', 'village.json'), lines.join('\n') + '\n');

const T = 16, [MW, MH] = zone.size;
const kind = Array.from({ length: MH }, () => new Array(MW).fill('grass'));
for (const a of zone.terrain.areas) { const [ax, ay, aw, ah] = a.area; for (let y = ay; y < ay + ah; y++) for (let x = ax; x < ax + aw; x++) kind[y][x] = a.kind; }
for (const p of zone.paths) {
  const [[x0, y0], [x1, y1]] = p.points, r = (p.width - 1) / 2;
  for (let y = Math.min(y0, y1) - Math.ceil(r); y <= Math.max(y0, y1) + Math.ceil(r); y++)
    for (let x = Math.min(x0, x1) - Math.ceil(r); x <= Math.max(x0, x1) + Math.ceil(r); x++)
      if (y >= 0 && x >= 0 && y < MH && x < MW && kind[y][x] !== 'water') kind[y][x] = p.terrain;
}
const g = new Img(MW * T, MH * T);
const GR = [hex('#4f8a3a'), hex('#5a9842'), hex('#66a64a'), hex('#477e35')];
const DI = [hex('#9a7a50'), hex('#8a6a44'), hex('#a88a5c')];
const RO = [hex('#b8a27c'), hex('#a89070'), hex('#c8b48c')];
const kindAt = (px, py) => { const tx = Math.floor(px / T), ty = Math.floor(py / T); return kind[Math.min(MH - 1, Math.max(0, ty))][Math.min(MW - 1, Math.max(0, tx))]; };
for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
  // jitter the lookup so terrain borders are organic, then dither
  const jx = x + (vnoise(x * 0.08, y * 0.08, 21) - 0.5) * 14, jy = y + (vnoise(x * 0.08, y * 0.08, 22) - 0.5) * 14;
  const k = kindAt(jx, jy);
  const n = vnoise(x * 0.05, y * 0.05, 5) * 0.6 + vnoise(x * 0.2, y * 0.2, 6) * 0.4;
  let c;
  if (k === 'road') {
    const bx = Math.floor((x + (Math.floor(y / 6) % 2) * 4) / 8), by = Math.floor(y / 6);
    c = RO[Math.floor(hash(bx, by, 7) * 3)];
    if ((x + (Math.floor(y / 6) % 2) * 4) % 8 === 0 || y % 6 === 0) c = shade(c, -0.22);
  } else if (k === 'dirt') c = DI[n > 0.62 ? 2 : n < 0.38 ? 1 : 0];
  else if (k === 'water') c = hex('#3a5a4a');
  else {
    const t = n * 3.2; const i = Math.min(3, Math.floor(t));
    c = GR[dither(x, y, t - i) ? Math.min(3, i + 1) % 3 : i % 3];
    if (vnoise(x * 0.03, y * 0.03, 8) > 0.72) c = mix(c, GR[3], 0.5);
  }
  if (hash(x, y, 11) > 0.985) c = shade(c, 0.15);
  g.set(x, y, c);
}
g.save('ground.png');
console.log('art ok:', fs.readdirSync(ART).filter((f) => f.endsWith('.png')).length, 'png');
