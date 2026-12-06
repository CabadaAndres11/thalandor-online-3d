// Fuses each model of data/models.json into ONE smooth skinned mesh (plan HD-B, D-028).
// Every non-detail part becomes a signed distance field; the fields are smooth-unioned like clay,
// polygonised with marching tetrahedra, coloured by the nearest part and skinned to the joints.
// The mesh is built in the skeleton's "bind" pose (limbs apart). Output per model:
//   data/meshes/<id>.bin  float32 pos(3) nrm(3) col(4) wts(4) + int32 bones(4) per vertex, then uint32 indices
//   data/meshes/<id>.json counts, bone order and inverse bind transforms
// Run: node tools/make_meshes.mjs [id ...]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const M = JSON.parse(readFileSync(new URL("../data/models.json", import.meta.url)));
const OUT = new URL("../data/meshes/", import.meta.url);
mkdirSync(OUT, { recursive: true });
const CELL = 0.0105;   // grid step (m)
const BLEND = 0.028;  // smooth union radius (m)
const SKIN_R = 0.07;  // skinning falloff (m)
const COL_SOFT = 0.001;  // colour border softness (m)

// ---------------------------------------------------------------- small linear algebra (3x3 rows + t)
const d2r = Math.PI / 180;
const mul3 = (a, b) => a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
const app = (m, v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const tr = (m) => [0, 1, 2].map((i) => [m[0][i], m[1][i], m[2][i]]);
const rx = (a) => [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]];
const ry = (a) => [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]];
const rz = (a) => [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
const euler = (e) => (e ? mul3(mul3(ry(e[1] * d2r), rx(e[0] * d2r)), rz(e[2] * d2r)) : [[1, 0, 0], [0, 1, 0], [0, 0, 1]]); // Godot YXZ
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (x, y, z = 0) => Math.hypot(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------- distance functions (local space, y up)
function sdf(shape, s, p) {
  const [x, y, z] = p;
  switch (shape) {
    case "sphere": {
      const r = s.length === 3 ? [s[0] / 2, s[1] / 2, s[2] / 2] : [s[0], s[0], s[0]];
      const k0 = len(x / r[0], y / r[1], z / r[2]), k1 = len(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2]));
      return k1 === 0 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
    }
    case "box": {
      const rr = Math.min(s[0], s[1], s[2]) * 0.25;
      const q = [Math.abs(x) - s[0] / 2 + rr, Math.abs(y) - s[1] / 2 + rr, Math.abs(z) - s[2] / 2 + rr];
      return len(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(q[0], q[1], q[2]), 0) - rr;
    }
    case "cylinder": return capped(len(x, z), y, s[0], s[0], s[1] / 2);
    case "cone": return capped(len(x, z), y, s[0], s[1], s[2] / 2);
    case "capsule": { const a = Math.max(0, s[1] / 2 - s[0]); return len(x, y - clamp(y, -a, a), z) - s[0]; }
    case "prism": {
      const [sx, sy, sz] = s, nx = sy, ny = sx / 2, nl = Math.hypot(nx, ny);
      const side = (Math.abs(x) * nx + y * ny - (sx / 2 * nx - sy / 2 * ny)) / nl;
      return Math.max(Math.abs(z) - sz / 2, -y - sy / 2, side);
    }
  }
  throw new Error("shape " + shape);
}
function capped(qx, qy, r1, r2, h) { // iq capped cone: r1 at y=-h, r2 at y=+h
  const k1x = r2, k1y = h, k2x = r2 - r1, k2y = 2 * h;
  const cax = qx - Math.min(qx, qy < 0 ? r1 : r2), cay = Math.abs(qy) - h;
  const t = clamp(((k1x - qx) * k2x + (k1y - qy) * k2y) / (k2x * k2x + k2y * k2y), 0, 1);
  const cbx = qx - k1x + k2x * t, cby = qy - k1y + k2y * t;
  const s = cbx < 0 && cay < 0 ? -1 : 1;
  return s * Math.sqrt(Math.min(cax * cax + cay * cay, cbx * cbx + cby * cby));
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// ---------------------------------------------------------------- per model
function build(id) {
  const m = M.models[id], sk = M.skeletons[m.skeleton], bind = sk.bind || {};
  const names = Object.keys(m.joints);
  const G = {};
  const solve = (j) => {
    if (G[j]) return G[j];
    const [parent, off] = m.joints[j];
    const R = euler(bind[j]);
    if (parent === null) return (G[j] = { R, t: off });
    const P = solve(parent);
    return (G[j] = { R: mul3(P.R, R), t: add(P.t, app(P.R, off)) });
  };
  names.forEach(solve);
  // fused parts in mesh space
  const parts = m.parts.filter((p) => !p.detail).map((p) => {
    const J = G[p.joint];
    const R = mul3(J.R, euler(p.rot));
    const t = add(J.t, app(J.R, p.at));
    const sc = p.scale || [1, 1, 1];
    const ext = Math.max(...p.size.map((v) => (p.shape === "sphere" && p.size.length === 3 ? v / 2 : v))) * Math.max(...sc);
    const rad = p.shape === "capsule" || p.shape === "cylinder" ? Math.hypot(p.size[0], p.size[1] / 2) : p.shape === "cone" ? Math.hypot(Math.max(p.size[0], p.size[1]), p.size[2] / 2) : ext;
    return { RT: tr(R), t, sc, ms: Math.min(...sc), shape: p.shape, size: p.size, bone: names.indexOf(p.joint), col: hex(p.mat), rad: rad * Math.max(...sc) };
  });
  const local = (q, p) => { const l = app(q.RT, sub(p, q.t)); return [l[0] / q.sc[0], l[1] / q.sc[1], l[2] / q.sc[2]]; };
  const partD = (q, p) => sdf(q.shape, q.size, local(q, p)) * q.ms;
  const field = (p) => {
    let d = 1e9;
    for (const q of parts) {
      const lb = len(p[0] - q.t[0], p[1] - q.t[1], p[2] - q.t[2]) - q.rad;
      if (lb > d + BLEND) continue;
      d = smin(d, partD(q, p), BLEND);
    }
    return d;
  };
  // grid bounds
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const q of parts) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q.t[i] - q.rad); hi[i] = Math.max(hi[i], q.t[i] + q.rad); }
  lo = lo.map((v) => v - 0.04); hi = hi.map((v) => v + 0.04);
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / CELL) + 1);
  const V = new Float32Array(n[0] * n[1] * n[2]);
  const idx = (i, j, k) => (k * n[1] + j) * n[0] + i;
  const pos = (i, j, k) => [lo[0] + i * CELL, lo[1] + j * CELL, lo[2] + k * CELL];
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) V[idx(i, j, k)] = field(pos(i, j, k));
  // marching tetrahedra
  const CORNER = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
  const TETS = [[0, 5, 1, 6], [0, 1, 2, 6], [0, 2, 3, 6], [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6]];
  const verts = [], vmap = new Map(), tris = [];
  const vert = (a, b) => {
    const key = a < b ? a * 1e8 + b : b * 1e8 + a;
    let v = vmap.get(key);
    if (v !== undefined) return v;
    const pa = gp(a), pb = gp(b), fa = V[a], fb = V[b], t = fa / (fa - fb);
    verts.push([pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t, pa[2] + (pb[2] - pa[2]) * t]);
    vmap.set(key, (v = verts.length - 1));
    return v;
  };
  const gp = (g) => { const i = g % n[0], j = Math.floor(g / n[0]) % n[1], k = Math.floor(g / (n[0] * n[1])); return pos(i, j, k); };
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const c = CORNER.map(([a, b, e]) => idx(i + a, j + b, k + e));
    let any = 0;
    for (const g of c) any |= V[g] < 0 ? 1 : 2;
    if (any !== 3) continue;
    for (const T of TETS) {
      const g = T.map((t) => c[t]), ins = g.filter((x) => V[x] < 0), out = g.filter((x) => V[x] >= 0);
      if (ins.length === 1) tris.push([vert(ins[0], out[0]), vert(ins[0], out[1]), vert(ins[0], out[2])]);
      else if (ins.length === 3) tris.push([vert(out[0], ins[0]), vert(out[0], ins[1]), vert(out[0], ins[2])]);
      else if (ins.length === 2) {
        const [a, b] = ins, [cc, dd] = out;
        tris.push([vert(a, cc), vert(a, dd), vert(b, dd)], [vert(a, cc), vert(b, dd), vert(b, cc)]);
      }
    }
  }
  // attributes: normal from the field gradient, colour from the nearest part, skin weights by distance
  const e = CELL * 0.5;
  const nrm = verts.map((p) => {
    const g = [field([p[0] + e, p[1], p[2]]) - field([p[0] - e, p[1], p[2]]), field([p[0], p[1] + e, p[2]]) - field([p[0], p[1] - e, p[2]]),
      field([p[0], p[1], p[2] + e]) - field([p[0], p[1], p[2] - e])];
    const l = Math.hypot(...g) || 1;
    return g.map((v) => v / l);
  });
  const col = [], bones = [], wts = [];
  for (const p of verts) {
    let best = 1e9, bc = null;
    const per = new Float64Array(names.length), ds = [];
    for (const q of parts) {
      const d = partD(q, p);
      ds.push(d);
      if (d < best) { best = d; bc = q; }
      const w = Math.max(0, 1 - Math.max(d, 0) / SKIN_R) ** 3;
      per[q.bone] = Math.max(per[q.bone], w);
    }
    // colour: soft mix of the closest parts so material borders are clean lines, not stair steps
    const c = [0, 0, 0, 0];
    parts.forEach((q, i) => { const w = Math.exp(-(ds[i] - best) / COL_SOFT); for (let k = 0; k < 4; k++) c[k] += q.col[k] * w; c[3] += 0; });
    let cw = 0; parts.forEach((q, i) => (cw += Math.exp(-(ds[i] - best) / COL_SOFT)));
    col.push([c[0] / cw, c[1] / cw, c[2] / cw, 1]);
    const top = [...per.keys()].sort((a, b) => per[b] - per[a]).slice(0, 4);
    let sum = top.reduce((s, b) => s + per[b], 0);
    if (sum <= 0) { top[0] = bc.bone; per[bc.bone] = 1; sum = 1; }
    bones.push(top);
    wts.push(top.map((b) => per[b] / sum));
  }
  // consistent winding: Godot treats clockwise as front, so the face normal must point inside
  const idxs = new Uint32Array(tris.length * 3);
  tris.forEach(([a, b, c], i) => {
    const u = sub(verts[b], verts[a]), v = sub(verts[c], verts[a]);
    const cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const out = cr[0] * nrm[a][0] + cr[1] * nrm[a][1] + cr[2] * nrm[a][2] > 0;
    idxs.set(out ? [a, c, b] : [a, b, c], i * 3);
  });
  // binary
  const nv = verts.length, f = new Float32Array(nv * 14), bi = new Int32Array(nv * 4);
  for (let i = 0; i < nv; i++) {
    f.set([...verts[i], ...nrm[i], ...col[i], ...wts[i]], i * 14);
    bi.set(bones[i], i * 4);
  }
  writeFileSync(new URL(`${id}.bin`, OUT), Buffer.concat([Buffer.from(f.buffer), Buffer.from(bi.buffer), Buffer.from(idxs.buffer)]));
  // inverse bind: mesh space -> bone space
  const binds = names.map((j) => { const RT = tr(G[j].R), t = app(RT, G[j].t).map((v) => -v); return [...[0, 1, 2].flatMap((c) => [RT[0][c], RT[1][c], RT[2][c]]), ...t]; });
  writeFileSync(new URL(`${id}.json`, OUT), JSON.stringify({ vertices: nv, indices: idxs.length, bones: names, binds: binds.map((b) => b.map((v) => +v.toFixed(6))) }));
  console.log(`${id}: ${nv} vertices, ${tris.length} triangles, grid ${n.join("x")}`);
}
function hex(h) { return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => c).concat(1); }

const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(M.models);
for (const id of ids) build(id);
