import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { composeSheet, buildSprites, OUTLINE_TARGET, outlineOf } from "../compose.mjs";
import { parsePiece, loadSkeleton, W, H } from "../sprite_data.mjs";
import * as png from "../../art/png.mjs";

const sk = loadSkeleton("data/sprites/skeleton/humanoid.json");
const dot = (joint, dirs = ["down", "up", "side"]) => parsePiece({
  id: "dot", layer: "head", joint, legend: { a: ["skin", 1] }, palette: { skin: ["#ffe0c0", "#e0b090", "#b07850", "#704830"] },
  dirs: Object.fromEntries(dirs.map((d) => [d, { anchor: [1, 1], rows: ["aaa", "aaa", "aaa"] }])),
});

test("sheet size is frames x 24 by 3 x 32", () => {
  const { color, zones } = composeSheet([dot("head")], sk, "walk");
  assert.equal(color.width, 6 * W); assert.equal(color.height, 3 * H);
  assert.equal(zones.width, 6 * W); assert.equal(zones.height, 3 * H);
});

test("an empty pixel touching the piece gets the outline colour", () => {
  const { color } = composeSheet([dot("head")], sk, "idle");
  const [hx, hy] = sk.anims.idle.dirs.down[0].joints.head;
  // the piece covers hx-1..hx+1; hx-2 is the outline
  const got = png.get(color, hx - 2, hy);
  const tone = png.get(color, hx - 1, hy);
  assert.deepEqual(got.slice(0, 3), outlineOf(tone).slice(0, 3));
  assert.equal(got[3], 255);
  assert.equal(OUTLINE_TARGET.length, 3);
});

test("a piece anchored at head follows the joint every frame", () => {
  const { color } = composeSheet([dot("head")], sk, "walk");
  sk.anims.walk.dirs.down.forEach((fr, f) => {
    const [hx, hy] = fr.joints.head;
    // anchor [1,1] sits on the joint, so the joint pixel is opaque and not outline
    const px = png.get(color, f * W + hx, hy);
    assert.equal(px[3], 255, `frame ${f}`);
  });
});

test("buildSprites fails naming a piece that lacks a direction", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sprites-"));
  const data = path.join(dir, "data"); fs.mkdirSync(data);
  fs.writeFileSync(path.join(data, "broken.json"), JSON.stringify({ id: "broken_piece", layer: "head", joint: "head", legend: { a: ["skin", 1] }, dirs: { down: { anchor: [0, 0], rows: ["a"] }, side: { anchor: [0, 0], rows: ["a"] } } }));
  assert.throws(() => buildSprites(data, path.join(dir, "out"), sk), /broken_piece/);
});
