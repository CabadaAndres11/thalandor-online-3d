import { test } from "node:test";
import assert from "node:assert/strict";
import { loadSkeleton, parsePiece, ANIMS, DIRS, JOINTS } from "../sprite_data.mjs";

test("humanoid skeleton has every animation, frame count, direction and joint", () => {
  const sk = loadSkeleton("data/sprites/skeleton/humanoid.json");
  const want = { idle: 4, walk: 6, attack: 5, dodge: 4, cast: 5, hurt: 2, death: 5 };
  assert.deepEqual(ANIMS, want);
  for (const [anim, n] of Object.entries(want)) {
    assert.equal(sk.anims[anim].frames, n, anim);
    for (const d of DIRS) {
      assert.equal(sk.anims[anim].dirs[d].length, n, `${anim} ${d}`);
      for (const f of sk.anims[anim].dirs[d]) for (const j of JOINTS) assert.equal(f.joints[j].length, 2, `${anim} ${d} ${j}`);
    }
  }
});

const base = (rows) => ({ id: "p", layer: "body", joint: "body", legend: { a: ["skin", 1] }, dirs: { down: { anchor: [0, 0], rows }, up: { anchor: [0, 0], rows }, side: { anchor: [0, 0], rows } } });

test("parsePiece rejects a row of different width, naming piece, direction and row", () => {
  assert.throws(() => parsePiece(base(["aa", "a"])), /p.*down.*row 1/);
});

test("parsePiece rejects a character missing from the legend", () => {
  assert.throws(() => parsePiece(base(["ab"])), /p.*down.*row 0.*'b'/);
});

test("parsePiece turns rows into zone/tone pixels", () => {
  const p = parsePiece(base([".a"]));
  assert.equal(p.dirs.down.pixels[0][0], null);
  assert.deepEqual(p.dirs.down.pixels[0][1], ["skin", 1]);
});
