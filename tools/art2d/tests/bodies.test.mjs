import { test } from "node:test";
import assert from "node:assert/strict";
import { composeSheet } from "../compose.mjs";
import { loadPiece, loadSkeleton, ANIMS, W, H } from "../sprite_data.mjs";
import * as png from "../../art/png.mjs";

const sk = loadSkeleton("data/sprites/skeleton/humanoid.json");
const set = (sex) => [`body/${sex}`, `body/${sex}_legs`, `arms/${sex}_r`, `arms/${sex}_l`].map((f) => loadPiece(`data/sprites/${f}.json`));

for (const sex of ["male", "female"]) {
  test(`${sex}: every animation stays inside the canvas`, () => {
    const pieces = set(sex);
    for (const anim of Object.keys(ANIMS)) for (const dir of ["down", "up", "side"]) sk.anims[anim].dirs[dir].forEach((fr, f) => {
      for (const p of pieces) {
        const base = p.dirs[dir];
        const key = p.layer === "arm" ? (p.joint === "hand_r" ? "arm_r" : "arm_l") : p.layer;
        const d = base.poses[fr.poses?.[key]] ?? base;
        const [jx, jy] = fr.joints[p.joint];
        for (let y = 0; y < d.height; y++) for (let x = 0; x < d.width; x++) if (d.pixels[y][x]) {
          const gx = jx - d.anchor[0] + x, gy = jy - d.anchor[1] + y;
          assert.ok(gx >= 0 && gx < W && gy >= 0 && gy < H, `${p.id} ${anim} ${dir} ${f} pixel at ${gx},${gy}`);
        }
      }
    });
  });

  test(`${sex}: feet touch row 31 in idle facing down`, () => {
    const { color } = composeSheet(set(sex), sk, "idle");
    let bottom = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (png.get(color, x, y)[3]) bottom = Math.max(bottom, y);
    assert.equal(bottom, 31);
  });
}
