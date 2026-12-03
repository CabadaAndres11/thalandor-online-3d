// Sprite piece and 2D skeleton data (Plan HD-0).
// A piece is drawn once per direction as text rows; each character is "." (empty) or a key of
// the piece's legend, which maps it to [zone, tone] (tone 0 = lightest .. 3 = darkest).
// Pieces may add "poses": named variants used by skeleton frames (e.g. legs in mid-stride).
import fs from "node:fs";

export const W = 24;
export const H = 32;
export const DIRS = ["down", "up", "side"];
export const JOINTS = ["head", "body", "hand_r", "hand_l", "foot_r", "foot_l"];
export const ANIMS = { idle: 4, walk: 6, attack: 5, dodge: 4, cast: 5, hurt: 2, death: 5 };

function parseDrawing(id, where, d, legend) {
  if (!d || !Array.isArray(d.rows)) throw new Error(`${id}: ${where} has no rows`);
  const width = d.rows[0]?.length ?? 0;
  const pixels = d.rows.map((row, y) => {
    if (row.length !== width) throw new Error(`${id}: ${where} row ${y} is ${row.length} wide, expected ${width}`);
    return [...row].map((ch) => {
      if (ch === "." || ch === " ") return null;
      if (!legend[ch]) throw new Error(`${id}: ${where} row ${y} uses '${ch}', which is not in the legend`);
      return legend[ch];
    });
  });
  return { anchor: d.anchor ?? [0, 0], width, height: pixels.length, pixels };
}

export function parsePiece(json) {
  const legend = json.legend ?? {};
  const dirs = {};
  for (const dir of DIRS) {
    const d = json.dirs?.[dir];
    if (!d) continue;
    const drawing = parseDrawing(json.id, dir, d, legend);
    drawing.poses = {};
    for (const [pose, pd] of Object.entries(d.poses ?? {})) drawing.poses[pose] = parseDrawing(json.id, `${dir} pose ${pose}`, pd, legend);
    dirs[dir] = drawing;
  }
  return { id: json.id, layer: json.layer, joint: json.joint ?? "body", palette: json.palette ?? {}, dirs, mirrorSide: json.mirror_side ?? false };
}

export function loadPiece(path) {
  return parsePiece(JSON.parse(fs.readFileSync(path, "utf8")));
}

export function loadSkeleton(path) {
  const sk = JSON.parse(fs.readFileSync(path, "utf8"));
  for (const [anim, n] of Object.entries(ANIMS)) {
    const a = sk.anims?.[anim];
    if (!a || a.frames !== n) throw new Error(`${path}: animation ${anim} needs ${n} frames`);
  }
  return sk;
}
