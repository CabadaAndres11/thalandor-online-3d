// Validates data/models.json and data/anims.json (plan HD-B): every joint parent exists and there are
// no cycles, every part hangs from a joint, animation sets exist, keys use real joints and times go up.
// Run: node tools/check_models.mjs   (exit code 1 on failure)
import { readFileSync } from "node:fs";
const M = JSON.parse(readFileSync(new URL("../data/models.json", import.meta.url)));
const A = JSON.parse(readFileSync(new URL("../data/anims.json", import.meta.url)));
const SHAPES = { box: [3], prism: [3], sphere: [1, 3], cylinder: [2], capsule: [2], cone: [3] };
const errors = [];
for (const [id, m] of Object.entries(M.models)) {
  const sk = M.skeletons[m.skeleton];
  if (!sk) { errors.push(`${id}: unknown skeleton ${m.skeleton}`); continue; }
  const J = m.joints;
  if (!J[sk.root] || J[sk.root][0] !== null) errors.push(`${id}: root ${sk.root} missing or has a parent`);
  for (const u of sk.upper) if (!J[u]) errors.push(`${id}: upper joint ${u} missing`);
  for (const [jn, [parent]] of Object.entries(J)) {
    const seen = new Set([jn]);
    for (let p = parent; p !== null; p = J[p]?.[0] ?? null) {
      if (!J[p]) { errors.push(`${id}: ${jn} has unknown parent ${p}`); break; }
      if (seen.has(p)) { errors.push(`${id}: joint cycle at ${jn}`); break; }
      seen.add(p);
    }
  }
  for (const [i, p] of m.parts.entries()) {
    if (!J[p.joint]) errors.push(`${id}: part ${i} on unknown joint ${p.joint}`);
    if (!SHAPES[p.shape]?.includes(p.size?.length)) errors.push(`${id}: part ${i} bad shape/size ${p.shape}`);
    if (!/^#[0-9a-f]{6}$/i.test(p.mat) && typeof p.mat !== "string") errors.push(`${id}: part ${i} bad material`);
  }
  const set = A[m.anims];
  if (!set) { errors.push(`${id}: unknown anim set ${m.anims}`); continue; }
  for (const need of ["idle", "walk", "attack", "hit"]) if (!set[need]) errors.push(`${id}: anim ${need} missing`);
  for (const [an, a] of Object.entries(set)) {
    let last = -1;
    if (a.keys.length < 2) errors.push(`${m.anims}.${an}: needs 2+ keys`);
    for (const k of a.keys) {
      if (!(k.t > last || (last === -1 && k.t === 0))) errors.push(`${m.anims}.${an}: time ${k.t} out of order`);
      last = k.t;
      for (const [jn, e] of Object.entries(k.j)) {
        if (!J[jn]) errors.push(`${m.anims}.${an}: unknown joint ${jn} for ${id}`);
        if (!Array.isArray(e) || e.length !== 3) errors.push(`${m.anims}.${an}: ${jn} needs [x, y, z]`);
      }
    }
    if (a.keys[0].t !== 0) errors.push(`${m.anims}.${an}: must start at t 0`);
  }
}
if (errors.length) { console.error("check_models: FAIL\n- " + [...new Set(errors)].join("\n- ")); process.exit(1); }
console.log(`check_models: OK (${Object.keys(M.models).length} models, ${Object.keys(A).length} animation sets)`);
