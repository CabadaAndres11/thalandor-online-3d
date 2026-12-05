// Generates data/models.json (low-poly characters built from primitives) and data/anims.json
// (key poses per animation set). Plan HD-B, decision D-028. Run: node tools/make_models.mjs
// Units are metres. Models face +z (towards the camera). Character's left is +x.
// Joint rotations are Euler degrees [x, y, z]: x < 0 swings a limb forward, z > 0 moves it towards +x.
import { writeFileSync } from "node:fs";

const fmt = (o) => JSON.stringify(o, null, "\t")
  .replace(/\[\s+([^\[\]{}]*?)\s+\]/g, (m, a) => "[" + a.replace(/\s+/g, " ") + "]")
  .replace(/\{\s+([^{}\[\]]*(?:\[[^\[\]]*\][^{}\[\]]*)*)\s+\}/g, (m, a) => (m.length < 200 ? "{" + a.replace(/\s*\n\s*/g, " ") + "}" : m));
const P = (joint, shape, size, at, mat, rot) => (rot ? { joint, shape, size, at, mat, rot } : { joint, shape, size, at, mat });
const mirror = (parts) => parts.flatMap((p) => {
  if (!/_l$/.test(p.joint) && !p.both) return [p];
  const { both, ...q } = p;
  const r = { ...q, joint: q.joint.replace(/_l$/, "_r"), at: [-q.at[0], q.at[1], q.at[2]] };
  if (q.rot) r.rot = [q.rot[0], -q.rot[1], -q.rot[2]];
  return [q, r];
});

// ---------------------------------------------------------------- humanoid (4-5 heads)
function humanoid(o) {
  const { s = 1, head = 0.34, hip_y = 0.78, sh = 0.22 } = o;
  const k = (v) => +(v * s).toFixed(3);
  return {
    hips: [null, [0, k(hip_y), 0]],
    spine: ["hips", [0, k(0.02), 0]],
    head: ["spine", [0, k(0.46), 0]],
    arm_l: ["spine", [k(sh), k(0.4), 0]], forearm_l: ["arm_l", [0, k(-0.29), 0]],
    arm_r: ["spine", [-k(sh), k(0.4), 0]], forearm_r: ["arm_r", [0, k(-0.29), 0]],
    thigh_l: ["hips", [k(0.1), k(-0.04), 0]], shin_l: ["thigh_l", [0, k(-0.36), 0]],
    thigh_r: ["hips", [-k(0.1), k(-0.04), 0]], shin_r: ["thigh_r", [0, k(-0.36), 0]],
  };
}

const SKIN = "#f2c29a", HAIR = "#d8481e", HAIR_D = "#a02c12", JACKET = "#c42a26", JACKET_D = "#8a1a18";
const SHIRT = "#f4f1ea", DENIM = "#3c5a8c", DENIM_D = "#2c4068", SHOE = "#f6f6f2", SOLE = "#9a9a96", EYE = "#1e1a26";

const hero = {
  skeleton: "humanoid", anims: "hero", height: 1.6,
  joints: humanoid({}),
  parts: mirror([
    // legs: jeans and white sneakers
    P("hips", "box", [0.32, 0.16, 0.2], [0, -0.03, 0], DENIM),
    P("hips", "box", [0.33, 0.04, 0.21], [0, 0.04, 0], "#5a3a22"),
    P("thigh_l", "box", [0.15, 0.38, 0.17], [0, -0.17, 0], DENIM),
    P("shin_l", "box", [0.13, 0.32, 0.15], [0, -0.16, 0], DENIM_D),
    P("shin_l", "box", [0.15, 0.1, 0.26], [0, -0.36, 0.04], SHOE),
    P("shin_l", "box", [0.16, 0.03, 0.27], [0, -0.41, 0.04], SOLE),
    // torso: white T-shirt with the open red jacket over it
    P("spine", "box", [0.32, 0.42, 0.2], [0, 0.22, 0], SHIRT),
    P("spine", "box", [0.11, 0.44, 0.23], [0.12, 0.22, 0], JACKET),
    P("spine", "box", [0.36, 0.44, 0.06], [0, 0.22, -0.09], JACKET),
    P("spine", "box", [0.06, 0.12, 0.05], [0.07, 0.4, 0.11], JACKET_D, [0, 0, -20]),
    P("spine", "box", [0.3, 0.06, 0.24], [0, 0.42, -0.01], JACKET_D),
    P("spine", "box", [0.12, 0.06, 0.12], [0, 0.46, 0], SKIN),
    // arms: red sleeves, bare hands
    P("arm_l", "box", [0.12, 0.31, 0.13], [0, -0.13, 0], JACKET),
    P("forearm_l", "box", [0.11, 0.22, 0.12], [0, -0.1, 0], JACKET),
    P("forearm_l", "box", [0.12, 0.05, 0.13], [0, -0.21, 0], JACKET_D),
    P("forearm_l", "box", [0.09, 0.1, 0.1], [0, -0.28, 0], SKIN),
    // head: big and expressive
    P("head", "box", [0.32, 0.32, 0.3], [0, 0.17, 0], SKIN),
    P("head", "box", [0.06, 0.08, 0.02], [0.075, 0.17, 0.15], EYE),
    P("head", "box", [0.02, 0.025, 0.01], [0.085, 0.19, 0.162], "#ffffff"),
    P("head", "box", [0.075, 0.018, 0.015], [0.075, 0.235, 0.152], HAIR_D),
    P("head", "box", [0.07, 0.015, 0.01], [0, 0.07, 0.152], "#b05a4a"),
    P("head", "box", [0.04, 0.07, 0.06], [0.17, 0.15, 0.0], SKIN),
    // hair: cap plus spikes
    P("head", "box", [0.36, 0.12, 0.34], [0, 0.34, -0.01], HAIR),
    P("head", "box", [0.36, 0.22, 0.08], [0, 0.24, -0.15], HAIR),
    P("head", "box", [0.05, 0.16, 0.3], [0.17, 0.25, -0.02], HAIR),
    P("head", "box", [0.05, 0.16, 0.3], [-0.17, 0.25, -0.02], HAIR),
    P("head", "box", [0.34, 0.06, 0.06], [0, 0.29, 0.15], HAIR),
    ...[[-0.12, 0.42, 0.06, 0, -25], [0, 0.45, 0.04, 10, 0], [0.12, 0.42, 0.06, 0, 25], [-0.07, 0.43, -0.1, -30, -15],
      [0.07, 0.43, -0.1, -30, 15], [0, 0.4, -0.18, -60, 0], [-0.08, 0.32, 0.17, 35, -10], [0.06, 0.33, 0.17, 40, 15]]
      .map(([x, y, z, rx, rz]) => P("head", "prism", [0.13, 0.17, 0.11], [x, y, z], HAIR, [rx, 0, rz])),
    // sword in the right hand
    P("forearm_r", "box", [0.035, 0.04, 0.16], [0, -0.28, 0.06], "#5a3a22"),
    P("forearm_r", "box", [0.16, 0.035, 0.04], [0, -0.28, 0.15], "#c8a040"),
    P("forearm_r", "box", [0.05, 0.015, 0.62], [0, -0.28, 0.47], "#d8dce4"),
  ].map((p) => (p.joint === "spine" && p.at[0] > 0 && p.mat === JACKET ? { ...p, both: true } : p))
    .map((p) => (p.joint === "head" && p.at[0] > 0 && p.shape === "box" && p.mat !== HAIR ? { ...p, both: true } : p))),
};

const GSKIN = "#6a9a3a", GSKIN_D = "#4a7428", RAG = "#6a4a2a", RAG_D = "#4a3018";
const goblin = {
  skeleton: "humanoid", anims: "goblin", height: 1.1,
  joints: humanoid({ s: 0.68, hip_y: 0.74, sh: 0.24 }),
  parts: mirror([
    P("hips", "box", [0.24, 0.12, 0.16], [0, -0.02, 0], RAG),
    P("hips", "box", [0.14, 0.18, 0.02], [0, -0.12, 0.08], RAG_D),
    P("thigh_l", "box", [0.1, 0.26, 0.11], [0, -0.12, 0], GSKIN),
    P("shin_l", "box", [0.09, 0.22, 0.1], [0, -0.11, 0], GSKIN_D),
    P("shin_l", "box", [0.11, 0.06, 0.2], [0, -0.25, 0.04], GSKIN_D),
    P("spine", "box", [0.26, 0.3, 0.18], [0, 0.15, 0.01], GSKIN),
    P("spine", "box", [0.28, 0.12, 0.2], [0, 0.04, 0.01], RAG),
    P("spine", "box", [0.08, 0.32, 0.02], [0.06, 0.16, 0.1], RAG_D, [0, 0, 25]),
    P("arm_l", "box", [0.09, 0.22, 0.09], [0, -0.1, 0], GSKIN),
    P("forearm_l", "box", [0.08, 0.18, 0.08], [0, -0.08, 0], GSKIN_D),
    P("forearm_l", "box", [0.1, 0.08, 0.1], [0, -0.2, 0], GSKIN),
    P("head", "box", [0.34, 0.28, 0.28], [0, 0.15, 0.01], GSKIN),
    P("head", "box", [0.1, 0.1, 0.12], [0, 0.12, 0.17], GSKIN_D),
    P("head", "box", [0.08, 0.06, 0.02], [0.08, 0.19, 0.155], "#f0d040"),
    P("head", "box", [0.03, 0.05, 0.01], [0.08, 0.19, 0.167], EYE),
    P("head", "box", [0.1, 0.025, 0.015], [0.08, 0.235, 0.152], GSKIN_D, [0, 0, -18]),
    P("head", "box", [0.16, 0.03, 0.015], [0, 0.06, 0.152], "#2a1a14"),
    P("head", "box", [0.025, 0.04, 0.015], [0.05, 0.075, 0.156], "#f4f0d8"),
    P("head", "prism", [0.06, 0.26, 0.12], [0.24, 0.2, -0.02], GSKIN, [0, 0, -70]),
    P("head", "box", [0.3, 0.06, 0.26], [0, 0.31, -0.02], "#3a2a1a"),
    P("forearm_r", "box", [0.03, 0.035, 0.1], [0, -0.2, 0.05], RAG_D),
    P("forearm_r", "prism", [0.05, 0.3, 0.012], [0, -0.2, 0.24], "#a8acb4", [90, 0, 0]),
  ].map((p) => (p.joint === "head" && p.at[0] > 0 ? { ...p, both: true } : p))),
};

const FUR = "#7a7a80", FUR_D = "#4e4e56", FUR_L = "#b4b2ae";
const wolf = {
  skeleton: "quadruped", anims: "wolf", height: 0.9,
  joints: {
    body: [null, [0, 0.58, 0]],
    neck: ["body", [0, 0.08, 0.36]], head: ["neck", [0, 0.16, 0.1]],
    leg_fl: ["body", [0.11, -0.1, 0.3]], paw_fl: ["leg_fl", [0, -0.26, 0]],
    leg_fr: ["body", [-0.11, -0.1, 0.3]], paw_fr: ["leg_fr", [0, -0.26, 0]],
    leg_bl: ["body", [0.11, -0.08, -0.3]], paw_bl: ["leg_bl", [0, -0.26, 0]],
    leg_br: ["body", [-0.11, -0.08, -0.3]], paw_br: ["leg_br", [0, -0.26, 0]],
    tail: ["body", [0, 0.08, -0.42]], tail_tip: ["tail", [0, 0, -0.2]],
  },
  parts: [
    P("body", "box", [0.32, 0.3, 0.84], [0, 0, 0], FUR),
    P("body", "box", [0.36, 0.34, 0.3], [0, 0.03, 0.24], FUR),
    P("body", "box", [0.26, 0.1, 0.6], [0, -0.16, 0.04], FUR_L),
    P("body", "box", [0.2, 0.06, 0.7], [0, 0.17, -0.02], FUR_D),
    P("neck", "box", [0.24, 0.28, 0.22], [0, 0.06, 0.04], FUR, [-30, 0, 0]),
    P("neck", "box", [0.2, 0.16, 0.12], [0, -0.04, 0.1], FUR_L, [-30, 0, 0]),
    P("head", "box", [0.26, 0.22, 0.24], [0, 0.02, 0.04], FUR),
    P("head", "box", [0.13, 0.11, 0.2], [0, -0.04, 0.23], FUR),
    P("head", "box", [0.12, 0.04, 0.18], [0, -0.1, 0.22], FUR_L),
    P("head", "box", [0.06, 0.05, 0.04], [0, -0.01, 0.33], "#1a1a1e"),
    P("head", "box", [0.05, 0.035, 0.02], [0.08, 0.06, 0.16], "#e8c040"),
    P("head", "box", [0.05, 0.035, 0.02], [-0.08, 0.06, 0.16], "#e8c040"),
    P("head", "prism", [0.08, 0.13, 0.05], [0.08, 0.18, -0.02], FUR_D),
    P("head", "prism", [0.08, 0.13, 0.05], [-0.08, 0.18, -0.02], FUR_D),
    ...["fl", "fr", "bl", "br"].flatMap((l) => [
      P(`leg_${l}`, "box", [0.1, 0.28, 0.12], [0, -0.12, 0], FUR),
      P(`paw_${l}`, "box", [0.08, 0.22, 0.09], [0, -0.1, 0], FUR_D),
      P(`paw_${l}`, "box", [0.1, 0.05, 0.13], [0, -0.21, 0.02], FUR_D),
    ]),
    P("tail", "box", [0.1, 0.1, 0.22], [0, 0, -0.1], FUR),
    P("tail_tip", "box", [0.08, 0.08, 0.2], [0, 0, -0.1], FUR_L),
  ],
};

const HUMAN_UPPER = ["spine", "head", "arm_l", "forearm_l", "arm_r", "forearm_r"];
const models = {
  skeletons: {
    humanoid: { root: "hips", upper: HUMAN_UPPER },
    quadruped: { root: "body", upper: ["body", "neck", "head", "leg_fl", "paw_fl", "leg_fr", "paw_fr", "leg_bl", "paw_bl", "leg_br", "paw_br", "tail", "tail_tip"] },
  },
  models: { hero, goblin, wolf },
};

// ---------------------------------------------------------------- animations
// Each key: { t: seconds, j: { joint: [x, y, z] }, bob: root height offset }. Joints left out are at rest.
const K = (t, j, bob = 0) => ({ t, j, bob });
const walk = (sw, kn, arm, d = 0.8) => {
  const a = (s) => ({ thigh_l: [-sw * s, 0, 0], shin_l: [s > 0 ? 8 : kn * 0.6, 0, 0], thigh_r: [sw * s, 0, 0], shin_r: [s < 0 ? 8 : kn * 0.6, 0, 0],
    arm_l: [arm * s, 0, 6], arm_r: [-arm * s, 0, -6], forearm_l: [-18, 0, 0], forearm_r: [-18, 0, 0], spine: [4, -5 * s, 0] });
  const pass = (s) => ({ thigh_l: [s > 0 ? 0 : -8, 0, 0], shin_l: [s > 0 ? 6 : kn, 0, 0], thigh_r: [s < 0 ? 0 : -8, 0, 0], shin_r: [s < 0 ? 6 : kn, 0, 0],
    arm_l: [0, 0, 6], arm_r: [0, 0, -6], forearm_l: [-14, 0, 0], forearm_r: [-14, 0, 0], spine: [4, 0, 0] });
  return { loop: true, keys: [K(0, a(1)), K(d / 4, pass(1), 0.035), K(d / 2, a(-1)), K(d * 3 / 4, pass(-1), 0.035), K(d, a(1))] };
};
const idleH = (d = 2.4, hunch = 0) => ({ loop: true, keys: [
  K(0, { spine: [hunch, 0, 0], arm_l: [0, 0, 7], arm_r: [-6, 0, -7], forearm_l: [-8, 0, 0], forearm_r: [-20, 0, 0], head: [-hunch, 0, 0] }),
  K(d / 2, { spine: [hunch + 3, 0, 0], arm_l: [2, 0, 9], arm_r: [-4, 0, -9], forearm_l: [-12, 0, 0], forearm_r: [-24, 0, 0], head: [-hunch - 2, 0, 0] }, -0.012),
  K(d, { spine: [hunch, 0, 0], arm_l: [0, 0, 7], arm_r: [-6, 0, -7], forearm_l: [-8, 0, 0], forearm_r: [-20, 0, 0], head: [-hunch, 0, 0] }),
] });
const hitH = { loop: false, keys: [
  K(0, {}), K(0.08, { spine: [-18, 8, 0], head: [-14, 0, 0], arm_l: [-20, 0, 30], arm_r: [-20, 0, -30] }, -0.03), K(0.35, {}),
] };

const anims = {
  hero: {
    idle: idleH(),
    walk: walk(30, 50, 26),
    // diagonal cross slash: wind up over the right shoulder, cut down across the body to the left hip
    attack: { loop: false, overlay: true, keys: [
      K(0, {}),
      K(0.12, { spine: [-6, -28, 0], head: [0, 18, 0], arm_r: [-150, 0, -35], forearm_r: [-30, 0, 0], arm_l: [-20, 0, 25] }),
      K(0.26, { spine: [12, 32, 0], head: [6, -20, 0], arm_r: [-55, -10, 45], forearm_r: [-10, 0, 0], arm_l: [20, 0, 15] }),
      K(0.5, {}),
    ] },
    hit: hitH,
  },
  goblin: {
    idle: idleH(1.6, 14),
    walk: walk(34, 55, 30, 0.6),
    // quick dagger stab
    attack: { loop: false, overlay: true, keys: [
      K(0, {}),
      K(0.14, { spine: [8, -20, 0], arm_r: [35, 0, -20], forearm_r: [-80, 0, 0], arm_l: [-30, 0, 20] }),
      K(0.26, { spine: [22, 18, 0], arm_r: [-85, 0, 5], forearm_r: [0, 0, 0], arm_l: [25, 0, 15] }),
      K(0.45, {}),
    ] },
    hit: hitH,
  },
  wolf: {
    idle: { loop: true, keys: [
      K(0, { tail: [25, 18, 0], head: [6, 0, 0], neck: [0, 0, 0] }),
      K(1.0, { tail: [25, -18, 0], head: [2, 12, 0], neck: [-4, 0, 0] }, -0.01),
      K(2.0, { tail: [25, 18, 0], head: [6, 0, 0], neck: [0, 0, 0] }),
    ] },
    walk: (() => {
      const a = (s) => ({ leg_fl: [-30 * s, 0, 0], paw_fl: [s < 0 ? 45 : 5, 0, 0], leg_br: [-30 * s, 0, 0], paw_br: [s < 0 ? -10 : 30, 0, 0],
        leg_fr: [30 * s, 0, 0], paw_fr: [s > 0 ? 45 : 5, 0, 0], leg_bl: [30 * s, 0, 0], paw_bl: [s > 0 ? -10 : 30, 0, 0],
        tail: [20, 10 * s, 0], head: [4, 0, 0], body: [0, 0, 3 * s] });
      return { loop: true, keys: [K(0, a(1)), K(0.15, a(0), 0.03), K(0.3, a(-1)), K(0.45, a(0), 0.03), K(0.6, a(1))] };
    })(),
    // lunge and snap
    attack: { loop: false, overlay: true, keys: [
      K(0, {}),
      K(0.18, { body: [8, 0, 0], neck: [10, 0, 0], head: [-25, 0, 0], leg_fl: [25, 0, 0], leg_fr: [25, 0, 0], paw_fl: [-20, 0, 0], paw_fr: [-20, 0, 0], tail: [-10, 0, 0] }, -0.08),
      K(0.3, { body: [-6, 0, 0], neck: [-20, 0, 0], head: [20, 0, 0], leg_fl: [-45, 0, 0], leg_fr: [-40, 0, 0], leg_bl: [20, 0, 0], leg_br: [20, 0, 0], tail: [30, 0, 0] }, 0.06),
      K(0.55, {}),
    ] },
    hit: { loop: false, keys: [K(0, {}), K(0.08, { body: [-12, 0, 6], neck: [-25, 0, 0], head: [-15, 20, 0], tail: [-20, 0, 0] }, 0.02), K(0.35, {})] },
  },
};

writeFileSync(new URL("../data/models.json", import.meta.url), fmt(models) + "\n");
writeFileSync(new URL("../data/anims.json", import.meta.url), fmt(anims) + "\n");
console.log("models.json and anims.json written:", Object.keys(models.models).join(", "));
