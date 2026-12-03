// Writes data/sprites/skeleton/humanoid.json: joint positions per frame and direction for every
// base animation of the 24x32 humanoid (Plan HD-0). The numbers are the animation's design: edit
// them here and regenerate.  Usage: node tools/art2d/make_skeleton.mjs
import fs from "node:fs";
import { ANIMS, DIRS } from "./sprite_data.mjs";

// Rest pose. Screen coordinates (x right, y down); the character's right hand is on the
// viewer's left when facing down, on the right when facing up, and is the near hand from the side.
const REST = {
  down: { head: [12, 12], body: [12, 12], hand_r: [6, 21], hand_l: [18, 21], foot_r: [10, 31], foot_l: [14, 31] },
  up: { head: [12, 12], body: [12, 12], hand_r: [18, 21], hand_l: [6, 21], foot_r: [14, 31], foot_l: [10, 31] },
  side: { head: [13, 12], body: [12, 12], hand_r: [14, 21], hand_l: [10, 21], foot_r: [13, 31], foot_l: [11, 31] },
};

const add = (p, dx, dy) => [p[0] + dx, p[1] + dy];

function frame(dir, o) {
  const r = REST[dir];
  const dy = o.dy ?? 0;
  const side = dir === "side";
  const j = {
    head: add(r.head, o.headX ?? 0, dy + (o.headY ?? 0)),
    body: add(r.body, o.bodyX ?? 0, dy),
    hand_r: add(r.hand_r, o.hrx ?? 0, dy + (o.hry ?? 0)),
    hand_l: add(r.hand_l, o.hlx ?? 0, dy + (o.hly ?? 0)),
    foot_r: add(r.foot_r, side ? (o.frx ?? 0) : 0, -(o.fry ?? 0)),
    foot_l: add(r.foot_l, side ? (o.flx ?? 0) : 0, -(o.fly ?? 0)),
  };
  return { joints: j, poses: o.poses ?? {} };
}

const ANIM = {
  idle: (dir, f) => frame(dir, { headY: [0, 0, 1, 1][f], hry: [0, 0, 1, 1][f], hly: [0, 0, 1, 1][f] }),
  walk: (dir, f) => {
    const s = Math.sin((f / 6) * Math.PI * 2);
    const side = dir === "side";
    const stride = ["pass", "stride_r", "stride_r", "pass", "stride_l", "stride_l"][f];
    return frame(dir, {
      dy: f % 3 === 0 ? 0 : -1,
      hry: side ? 0 : Math.round(-s * 2), hly: side ? 0 : Math.round(s * 2),
      hrx: side ? Math.round(-s * 3) : 0, hlx: side ? Math.round(s * 3) : 0,
      fry: s > 0.3 ? 1 : 0, fly: s < -0.3 ? 1 : 0,
      frx: Math.round(s * 3), flx: Math.round(-s * 3),
      poses: { legs: stride },
    });
  },
  attack: (dir, f) => {
    // wind up (arm back and up), strike across, follow through, recover
    const k = [[2, -8], [3, -10], [0, -3], [-1, 1], [0, 0]][f];
    const fwd = dir === "side" ? [[-3, -8], [-4, -10], [5, -3], [6, 0], [2, 0]][f] : k;
    return frame(dir, { hrx: fwd[0], hry: fwd[1], bodyX: dir === "side" ? [0, -1, 1, 1, 0][f] : 0, headX: dir === "side" ? [0, -1, 1, 1, 0][f] : 0, poses: { arm_r: ["raise", "raise", "strike", "strike", "rest"][f] } });
  },
  dodge: (dir, f) => frame(dir, { dy: [3, 3, 3, 0][f], hry: [1, 2, 2, 0][f], hly: [1, 2, 2, 0][f], poses: { legs: ["crouch", "crouch", "crouch", "pass"][f] } }),
  cast: (dir, f) => {
    const up = [-2, -6, -9, -9, -4][f];
    return frame(dir, { hry: up, hly: up, hrx: dir === "down" ? 2 : 0, hlx: dir === "down" ? -2 : 0, headY: f === 3 ? -1 : 0, poses: { arm_r: f > 0 && f < 4 ? "raise" : "rest", arm_l: f > 0 && f < 4 ? "raise" : "rest" } });
  },
  hurt: (dir, f) => frame(dir, { headY: [1, 2][f], headX: [0, dir === "side" ? -1 : 0][f], hry: 2, hly: 2 }),
  // death collapses to the knees; the game fades the body out (a lying pose would need its own drawings)
  death: (dir, f) => frame(dir, { dy: [0, 3, 3, 3, 3][f], headY: [1, 1, 2, 3, 3][f], hry: [2, 3, 4, 5, 5][f], hly: [2, 3, 4, 5, 5][f], poses: { legs: f === 0 ? "pass" : "crouch" } }),
};

const out = { canvas: [24, 32], anims: {} };
for (const [anim, n] of Object.entries(ANIMS)) {
  const dirs = {};
  for (const d of DIRS) dirs[d] = Array.from({ length: n }, (_, f) => ANIM[anim](d, f));
  out.anims[anim] = { frames: n, dirs };
}
// one frame per line keeps the file readable and diffable
const lines = ["{", '\t"canvas": [24, 32],', '\t"anims": {'];
const animNames = Object.keys(out.anims);
animNames.forEach((a, ai) => {
  lines.push(`\t\t"${a}": {"frames": ${out.anims[a].frames}, "dirs": {`);
  DIRS.forEach((d, di) => {
    lines.push(`\t\t\t"${d}": [`);
    out.anims[a].dirs[d].forEach((fr, fi) => lines.push(`\t\t\t\t${JSON.stringify(fr)}${fi < out.anims[a].dirs[d].length - 1 ? "," : ""}`));
    lines.push(`\t\t\t]${di < DIRS.length - 1 ? "," : ""}`);
  });
  lines.push(`\t\t}}${ai < animNames.length - 1 ? "," : ""}`);
});
lines.push("\t}", "}");
fs.writeFileSync("data/sprites/skeleton/humanoid.json", lines.join("\n") + "\n");
console.log("skeleton ok");
