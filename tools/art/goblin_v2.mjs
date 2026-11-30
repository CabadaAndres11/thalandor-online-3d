// The goblin village's weapons and kit as v2 pieces (Plan 9.2), on the hand's grip (y -4.5,
// pointing +z) like the other weapons: the goblin's pickaxe and its backpack of loot, the
// trasgo's axe and the shaman's skull staff, the ogre's spiked club and the King's anchor.
import { Shape, GLOW } from "./vox.mjs";
import { ellipsoid, capsule, cylinder, roundBox } from "./sculpt.mjs";
import { G, GOBLIN_PALETTE, gpaint } from "./goblin_bodies.mjs";

const { WOOD, WOOD_D, IRON, IRON_D, IRON_L, GOLD, GOLD_D, LEA, LEA_D, BONE, BONE_D, EYE, RED, BLUE, FEATH, STONE } = G;
const CX = -0.5, CY = -4.5, r = Math.round;

function pick() { // a miner's pick: a long haft, a curved iron head
  const s = new Shape();
  cylinder(s, [CX, CY, -6], [CX, CY, 30], 1.3, WOOD);
  for (let t = -12; t <= 12; t++) { const y = CY + t, z = 30 - Math.abs(t) * 0.25; s.box(-1, y, r(z) - 1, 0, y, r(z) + 1, Math.abs(t) > 10 ? IRON_L : IRON); }
  s.box(-1, CY - 1, 28, 0, CY + 1, 32, IRON_D);
  return gpaint(s, 401);
}
function pack() { // a wooden crate strapped to the back, gold and potions on top (torso frame)
  const s = new Shape();
  roundBox(s, [-10, 2, -21], [9, 24, -8], 1, WOOD);
  for (const y of [6, 18]) s.box(-10, y, -22, 9, y + 1, -21, IRON_D);
  for (let y = 3; y < 24; y += 4) s.box(-10, y, -21, 9, y, -21, WOOD_D);
  ellipsoid(s, [CX - 2, 25, -15], [7, 3, 5], GOLD); // a heap of coins
  s.box(3, 24, -18, 7, 29, -14, GOLD_D); // a gold bar
  s.box(10, 6, -16, 13, 12, -13, RED).box(10, 12, -15, 11, 14, -14, LEA_D); // a red potion
  s.box(10, 4, -12, 12, 9, -10, BLUE);
  for (const x of [-7, 6]) s.box(x, 8, -8, x + 1, 22, -6, LEA_D); // the straps
  cylinder(s, [-6, 20, -14], [-12, 34, -14], 1, WOOD_D); // a spare tool handle
  return gpaint(s, 403);
}
function axe() { // a rough trasgo axe: a haft and a broad notched blade
  const s = new Shape();
  cylinder(s, [CX, CY, -6], [CX, CY, 26], 1.3, WOOD);
  for (let z = 18; z <= 28; z++) for (let y = CY; y <= CY + 9 - Math.abs(z - 23) * 0.6; y++) if (!(z === 22 && y > CY + 6)) s.box(-1, r(y), z, 0, r(y), z, y > CY + 7 ? IRON_L : IRON);
  return gpaint(s, 405);
}
function staff() { // a crooked staff with a skull and feathers
  const s = new Shape();
  for (let z = -10; z <= 34; z++) s.box(-1 + ((z >> 3) & 1 ? 0 : 0), CY + Math.round(Math.sin(z / 6)), z, 0, CY + Math.round(Math.sin(z / 6)), z, z % 7 ? WOOD : WOOD_D);
  roundBox(s, [-3, CY - 2, 34], [2, CY + 4, 39], 1.4, BONE);
  s.put(-2, CY + 1, 40, EYE).put(1, CY + 1, 40, EYE).put(-2, CY + 1, 39, GLOW);
  for (const k of [0, 1, 2]) capsule(s, [CX, CY - 2, 32], [CX + (k - 1) * 3, CY - 9, 31 - k], 0.9, 0.4, k === 1 ? RED : FEATH);
  return gpaint(s, 407);
}
function club() { // the ogre's club: a thick log with iron spikes
  const s = new Shape();
  capsule(s, [CX, CY, -6], [CX, CY, 34], 2.2, 5.2, WOOD);
  for (let k = 0; k < 14; k++) { const t = k * 2.4, z = 16 + (k * 13) % 18; capsule(s, [CX + Math.cos(t) * 4, CY + Math.sin(t) * 4, z], [CX + Math.cos(t) * 7.5, CY + Math.sin(t) * 7.5, z], 0.9, 0.3, IRON_L); }
  cylinder(s, [CX, CY, -6], [CX, CY, 2], 2.6, LEA_D);
  return gpaint(s, 409);
}
function anchor() { // a ship's anchor as a mace: a shaft, a ring and two curved flukes
  const s = new Shape();
  cylinder(s, [CX, CY, -8], [CX, CY, 40], 2, IRON);
  for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI * 2; s.box(-1, r(CY + Math.cos(t) * 4), r(-11 + Math.sin(t) * 3.4), 0, r(CY + Math.cos(t) * 4), r(-11 + Math.sin(t) * 3.4), IRON_D); }
  s.box(-1, CY - 10, 30, 0, CY + 10, 32, IRON_D); // the stock
  for (const side of [-1, 1]) for (let t = 0; t <= 16; t++) { // the flukes
    const y = CY + side * (t * 0.9), z = 40 - (t * t) / 18;
    s.box(-1, r(y) - 1, r(z), 0, r(y) + 1, r(z) + 1, t > 13 ? IRON_L : IRON);
  }
  for (let z = 6; z < 26; z += 5) s.box(-2, CY - 2, z, 1, CY + 2, z + 1, RED); // rags of a sail wound round
  return gpaint(s, 411);
}

export function goblinV2() {
  const p = (shape, part, tag = "weapon") => ({ shape, part, tag, palette: GOBLIN_PALETTE });
  return {
    weapon_goblin_pick: p(pick(), "hand_right"),
    goblin_pack: p(pack(), "torso", "monster"),
    weapon_trasgo_axe: p(axe(), "hand_right"),
    weapon_trasgo_staff: p(staff(), "hand_right"),
    weapon_ogre_club: p(club(), "hand_right"),
    weapon_king_anchor: p(anchor(), "hand_right"),
  };
}
void STONE;
