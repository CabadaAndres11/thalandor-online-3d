// One .vox of a whole monster for viewing it in MagicaVoxel (Plan 9.2): the parts of a body
// rig (tools/art/goblin_bodies.mjs) put together at their pivots in the rest pose, with the
// pieces it wears (pieces_v2) on their parts.
//   node tools/art/export_rig_vox.mjs <body> <out.vox> [piece ...]
import fs from "node:fs";
import { Shape, write } from "./vox.mjs";
import { ogreBody, goblinBody, trasgoBody, kingBody, GOBLIN_PALETTE } from "./goblin_bodies.mjs";
import { goblinV2 } from "./goblin_v2.mjs";

const BODIES = { ogre: ogreBody, goblin: goblinBody, goblin_king: kingBody,
  trasgo_warrior: () => trasgoBody("warrior"), trasgo_archer: () => trasgoBody("archer"), trasgo_shaman: () => trasgoBody("shaman") };
const [name, out, ...wear] = process.argv.slice(2);
const { parts } = BODIES[name]();
const all = new Shape();
const put = (shape, at) => { for (const [x, y, z, c] of shape.cells.values()) all.put(x + at[0], y + at[1], z + at[2], c); };
for (const p of Object.values(parts)) put(p.shape, p.pivot);
const pieces = goblinV2();
for (const id of wear) put(pieces[id].shape, parts[pieces[id].part].pivot);
// .vox has z up: turn the model so it stands (our y up, face +z → vox z up, face -y).
const turned = new Shape();
for (const [x, y, z, c] of all.cells.values()) turned.put(x, -z, y, c);
write(out, turned.size(), turned.voxels(), GOBLIN_PALETTE);
console.log(`wrote ${out}: ${turned.size().join(" x ")}`);
