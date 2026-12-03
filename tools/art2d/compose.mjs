// Composes sprite pieces on the 2D skeleton into sheets (Plan HD-0).
// A sheet has one column per frame and three rows (down, up, side facing right; the game mirrors
// side for left). Each piece is also written alone, with a zone map the game recolours with.
import fs from "node:fs";
import path from "node:path";
import * as png from "../art/png.mjs";
import { DIRS, W, H, ANIMS, parsePiece } from "./sprite_data.mjs";

// Palette zones, in the order of the game's palette texture rows.
export const ZONES = ["skin", "hair", "eyes", "cloth1", "cloth2", "leather", "metal", "accent"];
export const OUTLINE_TARGET = [0x18, 0x0e, 0x1a];
const OUTLINE_MIX = 0.72;

// Back-to-front drawing order per direction. Arms are "arm_far"/"arm_near" by their joint:
// from the side the right hand is the near one; facing down or up both arms sit over the body.
export const LAYER_ORDER = {
  down: ["tail", "legs", "legs_cloth", "body", "body_cloth", "arm_far", "arm_near", "head", "face", "hair", "beard"],
  up: ["legs", "legs_cloth", "body", "body_cloth", "head", "face", "hair", "beard", "arm_far", "arm_near", "tail"],
  side: ["tail", "arm_far", "legs", "legs_cloth", "body", "body_cloth", "head", "face", "hair", "beard", "arm_near"],
};

export const DEFAULT_PALETTE = {
  skin: ["#f6d2b0", "#e8b48c", "#c98a64", "#8a5838"],
  hair: ["#9a6a40", "#6e4628", "#4a2c18", "#2a160c"],
  eyes: ["#ffffff", "#5a7ab8", "#2a3a6a", "#101828"],
  cloth1: ["#8ab0e0", "#4a78c0", "#2e5090", "#1a2e58"],
  cloth2: ["#c8b490", "#9a8460", "#6e5a3e", "#40321e"],
  leather: ["#b08050", "#8a5c34", "#603c20", "#38200e"],
  metal: ["#eef2f6", "#b8c0cc", "#7a8494", "#444c5a"],
  accent: ["#ffe08a", "#e8b040", "#b07818", "#6a4408"],
};

const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), 255];
export function outlineOf(rgba) {
  return [0, 1, 2].map((i) => Math.round(rgba[i] + (OUTLINE_TARGET[i] - rgba[i]) * OUTLINE_MIX)).concat(255);
}

export function layerSlot(piece, dir) {
  if (piece.layer !== "arm") return piece.layer;
  if (dir === "side") return piece.joint === "hand_r" ? "arm_near" : "arm_far";
  return piece.joint === "hand_r" ? "arm_near" : "arm_far";
}

// Pixels of one frame: grid of {zone, tone, piece} drawn back to front.
function frameGrid(pieces, fr, dir) {
  const grid = Array.from({ length: H }, () => new Array(W).fill(null));
  const order = LAYER_ORDER[dir];
  const sorted = [...pieces].sort((a, b) => order.indexOf(layerSlot(a, dir)) - order.indexOf(layerSlot(b, dir)));
  for (const p of sorted) {
    const base = p.dirs[dir];
    if (!base) continue;
    const poseKey = p.layer === "arm" ? (p.joint === "hand_r" ? "arm_r" : "arm_l") : p.layer.replace("_cloth", "");
    const pose = fr.poses?.[poseKey];
    const d = (pose && base.poses[pose]) || base;
    const [jx, jy] = fr.joints[p.joint];
    const ox = jx - d.anchor[0], oy = jy - d.anchor[1];
    const local = [];
    for (let y = 0; y < d.height; y++) for (let x = 0; x < d.width; x++) {
      const c = d.pixels[y][x];
      if (!c) continue;
      const gx = ox + x, gy = oy + y;
      if (gx < 0 || gy < 0 || gx >= W || gy >= H) continue;
      local.push([gx, gy, c, x, y]);
    }
    // soft form shading: lighter where the piece's own top/left edge is, darker bottom/right
    const own = (x, y) => x >= 0 && y >= 0 && y < d.height && x < d.width && d.pixels[y][x];
    for (const [gx, gy, c, x, y] of local) {
      let tone = c[1];
      if (!own(x, y - 1) || !own(x - 1, y)) tone -= 1;
      else if (!own(x, y + 1) || !own(x + 1, y)) tone += 1;
      grid[gy][gx] = { zone: c[0], tone: Math.max(0, Math.min(3, tone)), piece: p };
    }
  }
  return grid;
}

function colorOf(cell) {
  const pal = cell.piece.palette[cell.zone] ?? DEFAULT_PALETTE[cell.zone];
  if (!pal) throw new Error(`${cell.piece.id}: zone '${cell.zone}' has no colours`);
  return hex(pal[cell.tone]);
}

export function composeSheet(pieces, skeleton, anim) {
  const n = skeleton.anims[anim].frames;
  const color = png.create(n * W, 3 * H);
  const zones = png.create(n * W, 3 * H);
  DIRS.forEach((dir, row) => {
    skeleton.anims[anim].dirs[dir].forEach((fr, f) => {
      const grid = frameGrid(pieces, fr, dir);
      const ox = f * W, oy = row * H;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const c = grid[y][x];
        if (c) {
          png.set(color, ox + x, oy + y, colorOf(c));
          png.set(zones, ox + x, oy + y, [ZONES.indexOf(c.zone) + 1, c.tone * 64, 0, 255]);
          continue;
        }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const n2 = grid[y + dy]?.[x + dx];
          if (!n2) continue;
          png.set(color, ox + x, oy + y, outlineOf(colorOf(n2)));
          png.set(zones, ox + x, oy + y, [ZONES.indexOf(n2.zone) + 1, n2.tone * 64, 255, 255]);
          break;
        }
      }
    });
  });
  return { color, zones };
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith(".json") ? [path.join(dir, e.name)] : []));
}

// Builds every piece under dataDir (skipping the skeleton and races files) into outDir and writes
// outDir/manifest.json (pieces, layers, joints and frame counts) for the game.
export function buildSprites(dataDir, outDir, skeleton) {
  const files = walk(dataDir).filter((f) => !/skeleton|races\.json$/.test(f.replace(/\\/g, "/")));
  const pieces = files.map((f) => {
    const json = JSON.parse(fs.readFileSync(f, "utf8"));
    for (const d of DIRS) if (!(d in (json.dirs ?? {}))) throw new Error(`${json.id}: missing direction '${d}' (use null for nothing)`);
    return parsePiece(json);
  });
  fs.mkdirSync(outDir, { recursive: true });
  const manifest = { canvas: [W, H], anims: ANIMS, zones: ZONES, layer_order: LAYER_ORDER, pieces: {} };
  for (const p of pieces) {
    const dir = path.join(outDir, p.id);
    fs.mkdirSync(dir, { recursive: true });
    for (const anim of Object.keys(ANIMS)) {
      const { color, zones } = composeSheet([p], skeleton, anim);
      png.write(path.join(dir, `${anim}.png`), color);
      png.write(path.join(dir, `${anim}_zones.png`), zones);
    }
    manifest.pieces[p.id] = { layer: p.layer, joint: p.joint, slots: Object.fromEntries(DIRS.map((d) => [d, layerSlot(p, d)])) };
  }
  fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, "\t") + "\n");
  return pieces;
}
