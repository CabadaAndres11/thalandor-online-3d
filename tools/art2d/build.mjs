// Builds every sprite piece of data/sprites into assets/sprites (sheets, zone maps, manifest).
// Usage: node tools/art2d/build.mjs
import { buildSprites } from "./compose.mjs";
import { loadSkeleton } from "./sprite_data.mjs";

const pieces = buildSprites("data/sprites", "assets/sprites", loadSkeleton("data/sprites/skeleton/humanoid.json"));
console.log(`sprites ok: ${pieces.length} pieces`);
