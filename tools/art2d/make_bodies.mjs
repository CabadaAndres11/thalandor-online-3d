// Writes the base body pieces as data (Plan HD-0, task 3): torso, legs, arms for male and female,
// and the basic shirt and trousers that follow the same shapes. Shapes are drawn with small
// helpers so a proportion change here regenerates every direction and pose consistently.
// Usage: node tools/art2d/make_bodies.mjs
import fs from "node:fs";
import path from "node:path";

const OUT = "data/sprites";

// A drawing is a char grid; anchor is where the piece's joint sits inside it.
function grid(w, h) { return Array.from({ length: h }, () => new Array(w).fill(".")); }
function rect(g, x, y, w, h, ch) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j] && i >= 0 && i < g[0].length) g[j][i] = ch; }
const rows = (g) => g.map((r) => r.join(""));
const draw = (w, h, anchor, fn) => { const g = grid(w, h); fn(g); return { anchor, rows: rows(g) }; };

function write(file, json) {
  fs.mkdirSync(path.dirname(path.join(OUT, file)), { recursive: true });
  const lines = JSON.stringify(json, null, "\t").replace(/\[\n\t+("[^"]*")(,\n\t+"[^"]*")*\n\t+\]/g, (m) => m); // keep rows one per line
  fs.writeFileSync(path.join(OUT, file), lines + "\n");
}

// ---- proportions (pixels) ----
const SHAPE = {
  male: { shoulders: 9, waist: 8, hips: 8, chest: 0, leg: 3, gap: 1, sideTorso: 6 },
  female: { shoulders: 8, waist: 6, hips: 8, chest: 1, leg: 3, gap: 0, sideTorso: 6 },
};
const TORSO_H = 9; // neck (y 12) to hips (y 21)
const LEG_H = 11; // hips (y 21) to the ground (y 31)
const NECK_Y = 12;

function torso(s, ch, opts = {}) {
  const w = 12;
  const cx = 6;
  const front = draw(w, TORSO_H + 1, [cx, 0], (g) => {
    rect(g, cx - 1, 0, 2, 1, opts.neck ?? ch); // neck
    for (let y = 1; y <= TORSO_H; y++) {
      const t = (y - 1) / (TORSO_H - 1);
      const width = Math.round(t < 0.55 ? s.shoulders + (s.waist - s.shoulders) * (t / 0.55) : s.waist + (s.hips - s.waist) * ((t - 0.55) / 0.45));
      rect(g, cx - Math.floor(width / 2), y, width, 1, ch);
    }
    if (s.chest && opts.chest !== false) rect(g, cx - 3, 3, 6, 1, opts.shade ?? ch);
  });
  const side = draw(w, TORSO_H + 1, [cx, 0], (g) => {
    rect(g, cx - 1, 0, 2, 1, opts.neck ?? ch);
    for (let y = 1; y <= TORSO_H; y++) rect(g, cx - 3, y, s.sideTorso + (s.chest && y >= 2 && y <= 4 ? 1 : 0), 1, ch);
  });
  return { down: front, up: front, side };
}

function legs(s, ch, foot = ch) {
  const w = 12, cx = 6;
  const anchor = [cx, -(TORSO_H)]; // the drawing starts at the hips, 9 rows under the neck joint
  const frontPose = (liftR, liftL, crouch = false) => draw(w, LEG_H, anchor, (g) => {
    const h = crouch ? LEG_H - 3 : LEG_H;
    const off = 0;
    const lx = cx - s.leg - Math.ceil(s.gap / 2), rx = cx + Math.floor(s.gap / 2);
    rect(g, lx, off, s.leg, h - 1 - liftR, ch); rect(g, lx - (crouch ? 1 : 0), off + h - 1 - liftR, s.leg + 1, 1, foot);
    rect(g, rx, off, s.leg, h - 1 - liftL, ch); rect(g, rx + (crouch ? 1 : 0), off + h - 1 - liftL, s.leg + 1, 1, foot);
    rect(g, lx, off, rx + s.leg - lx, 2, ch); // hips
  });
  const sidePose = (spread, crouch = false) => draw(w, LEG_H, anchor, (g) => {
    const h = crouch ? LEG_H - 3 : LEG_H;
    const off = 0;
    rect(g, cx - 3, off, 6, 2, ch);
    for (let y = 2; y < h - 1; y++) {
      const k = (y - 2) / (h - 3);
      const front = Math.round(spread * k), back = Math.round(-spread * k);
      rect(g, cx - 1 + back - 1, off + y, s.leg, 1, ch);
      rect(g, cx - 1 + front, off + y, s.leg, 1, ch);
    }
    rect(g, cx - 2 - spread, off + h - 1, s.leg + 1, 1, foot);
    rect(g, cx - 1 + spread, off + h - 1, s.leg + 2, 1, foot);
  });
  const dir = (front) => ({ ...front.pass, poses: { stride_r: front.stride_r, stride_l: front.stride_l, crouch: front.crouch, pass: front.pass } });
  const fr = { pass: frontPose(0, 0), stride_r: frontPose(1, 0), stride_l: frontPose(0, 1), crouch: frontPose(0, 0, true) };
  const sd = { pass: sidePose(0), stride_r: sidePose(3), stride_l: sidePose(-3), crouch: sidePose(1, true) };
  return { down: dir(fr), up: dir(fr), side: dir(sd) };
}

// An arm hangs from the shoulder to the hand; its joint is the hand, so the drawing's anchor is
// the hand's centre at the bottom. "raise" flips it (hand on top); "strike" is horizontal.
function arm(ch, hand, sideFacing = 1) {
  const rest = draw(3, 9, [1, 7], (g) => { rect(g, 0, 0, 2, 7, ch); rect(g, 0, 7, 2, 2, hand); });
  const raise = draw(3, 9, [1, 1], (g) => { rect(g, 0, 0, 2, 2, hand); rect(g, 0, 2, 2, 7, ch); });
  const strike = draw(9, 3, sideFacing > 0 ? [8, 1] : [0, 1], (g) => {
    if (sideFacing > 0) { rect(g, 0, 0, 7, 2, ch); rect(g, 7, 0, 2, 2, hand); } else { rect(g, 2, 0, 7, 2, ch); rect(g, 0, 0, 2, 2, hand); }
  });
  // seen from the front a forward strike is foreshortened: a short arm reaching toward the viewer
  const short = draw(3, 6, [1, 4], (g) => { rect(g, 0, 0, 2, 4, ch); rect(g, 0, 4, 2, 2, hand); });
  const front = { ...rest, poses: { rest, raise, strike: short } };
  return { down: front, up: front, side: { ...rest, poses: { rest, raise, strike } } };
}

const SKIN = { s: ["skin", 1], S: ["skin", 2] };
for (const sex of ["male", "female"]) {
  const s = SHAPE[sex];
  write(`body/${sex}.json`, { id: `body_${sex}`, layer: "body", joint: "body", legend: SKIN, dirs: torso(s, "s", { shade: "S" }) });
  write(`body/${sex}_legs.json`, { id: `legs_${sex}`, layer: "legs", joint: "body", legend: SKIN, dirs: legs(s, "s") });
  for (const side of ["r", "l"]) write(`arms/${sex}_${side}.json`, { id: `arm_${sex}_${side}`, layer: "arm", joint: `hand_${side}`, legend: SKIN, dirs: arm("s", "s") });
  // basic clothes, same shapes: shirt over the torso and the upper arm, trousers with boots
  const CL = { c: ["cloth1", 1], C: ["cloth1", 2], b: ["leather", 2] };
  write(`clothes/shirt_${sex}.json`, { id: `shirt_basic_${sex}`, layer: "body_cloth", joint: "body", legend: CL, dirs: torso(s, "c", { neck: ".", shade: "C" }) });
  write(`clothes/trousers_${sex}.json`, { id: `trousers_basic_${sex}`, layer: "legs_cloth", joint: "body", legend: { t: ["cloth2", 1], b: ["leather", 2] }, dirs: legs(s, "t", "b") });
  for (const side of ["r", "l"]) {
    const sleeve = arm("c", ".");
    write(`clothes/shirt_${sex}_sleeve_${side}.json`, { id: `shirt_basic_${sex}_sleeve_${side}`, layer: "arm", joint: `hand_${side}`, legend: CL, dirs: sleeve });
  }
}
console.log("bodies ok");
