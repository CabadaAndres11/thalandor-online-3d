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

// Shapes (rounded low-poly, D-028): sphere [dx, dy, dz] (ellipsoid, diameters), capsule [radius, height],
// cone [bottom radius, top radius, height] (tapered cylinder), box [x, y, z], prism [x, y, z].
const S = (joint, size, at, mat, rot) => P(joint, "sphere", size, at, mat, rot);
const C = (joint, r, h, at, mat, rot) => P(joint, "capsule", [r, h], at, mat, rot);
const T = (joint, rb, rt, h, at, mat, rot, scale) => {
  const p = P(joint, "cone", [rb, rt, h], at, mat, rot);
  if (scale) p.scale = scale;
  return p;
};
const both = (p) => ({ ...p, both: true });

const SKIN = "#f4c6a0", SKIN_D = "#e0a682", HAIR = "#d8481e", HAIR_D = "#a02c12", JACKET = "#c8302a", JACKET_D = "#8a1a18";
const SHIRT = "#f6f3ec", DENIM = "#4a6aa0", DENIM_D = "#34507e", SHOE = "#f6f6f2", SOLE = "#a4a4a0", EYE = "#2a1c1a", IRIS = "#6a3a22";

// spiky hair: cones radiating from the head, [x, y, z, rot x, rot z, length]
const SPIKES = [
  [0, 0.42, 0.02, -10, 0, 0.22], [-0.1, 0.4, 0.04, -5, 35, 0.2], [0.1, 0.4, 0.04, -5, -35, 0.2],
  [-0.06, 0.4, -0.1, -45, 20, 0.22], [0.06, 0.4, -0.1, -45, -20, 0.22], [0, 0.36, -0.17, -80, 0, 0.22],
  [-0.15, 0.33, -0.08, -40, 60, 0.18], [0.15, 0.33, -0.08, -40, -60, 0.18], [-0.12, 0.24, -0.16, -100, 30, 0.16],
  [0.12, 0.24, -0.16, -100, -30, 0.16], [-0.18, 0.28, 0.02, 0, 80, 0.15], [0.18, 0.28, 0.02, 0, -80, 0.15],
  [-0.08, 0.31, 0.15, 120, 15, 0.14], [0.02, 0.32, 0.16, 125, -10, 0.15], [0.1, 0.3, 0.14, 120, -30, 0.13],
];

const hero = {
  skeleton: "humanoid", anims: "hero", height: 1.6,
  joints: humanoid({}),
  parts: mirror([
    // legs: jeans and white sneakers
    S("hips", [0.32, 0.2, 0.22], [0, -0.02, 0], DENIM),
    T("hips", 0.165, 0.165, 0.05, [0, 0.07, 0], "#5a3a22", null, [1, 1, 0.72]),
    C("thigh_l", 0.085, 0.42, [0, -0.17, 0], DENIM),
    C("shin_l", 0.07, 0.36, [0, -0.16, 0], DENIM_D),
    S("shin_l", [0.15, 0.12, 0.27], [0, -0.35, 0.04], SHOE),
    S("shin_l", [0.16, 0.05, 0.28], [0, -0.4, 0.04], SOLE),
    // torso: white T-shirt showing through the open red jacket
    T("spine", 0.155, 0.185, 0.44, [0, 0.22, -0.01], JACKET, null, [1, 1, 0.7]),
    T("spine", 0.095, 0.11, 0.38, [0, 0.2, 0.05], SHIRT, null, [1, 1, 0.7]),
    S("spine", [0.37, 0.12, 0.26], [0, 0.43, -0.01], JACKET),
    T("spine", 0.11, 0.08, 0.07, [0, 0.47, -0.005], JACKET_D, null, [1, 1, 0.8]),
    P("spine", "cylinder", [0.05, 0.1], [0, 0.48, 0], SKIN),
    // arms: red sleeves, bare hands
    S("arm_l", [0.15, 0.15, 0.15], [0, -0.02, 0], JACKET),
    C("arm_l", 0.06, 0.32, [0, -0.13, 0], JACKET),
    C("forearm_l", 0.055, 0.26, [0, -0.1, 0], JACKET),
    T("forearm_l", 0.064, 0.064, 0.04, [0, -0.21, 0], JACKET_D),
    S("forearm_l", [0.09, 0.11, 0.1], [0, -0.28, 0.01], SKIN),
    S("forearm_l", [0.04, 0.06, 0.04], [0.045, -0.26, 0.03], SKIN),
    // head: big round face with large eyes
    S("head", [0.34, 0.36, 0.32], [0, 0.17, 0], SKIN),
    both(S("head", [0.065, 0.09, 0.025], [0.072, 0.165, 0.147], EYE)),
    both(S("head", [0.04, 0.055, 0.02], [0.072, 0.155, 0.155], IRIS)),
    both(S("head", [0.022, 0.022, 0.012], [0.082, 0.185, 0.16], "#ffffff")),
    both(P("head", "box", [0.075, 0.016, 0.015], [0.072, 0.225, 0.145], HAIR_D, [0, 0, -8])),
    S("head", [0.03, 0.025, 0.025], [0, 0.12, 0.165], SKIN_D),
    S("head", [0.06, 0.016, 0.012], [0, 0.08, 0.14], "#b05a4a"),
    both(S("head", [0.04, 0.08, 0.06], [0.172, 0.15, 0.0], SKIN)),
    // hair: volume plus spikes
    S("head", [0.38, 0.26, 0.37], [0, 0.29, -0.02], HAIR),
    S("head", [0.36, 0.32, 0.2], [0, 0.2, -0.1], HAIR),
    both(S("head", [0.06, 0.18, 0.24], [0.165, 0.24, -0.03], HAIR)),
    ...SPIKES.map(([x, y, z, rx, rz, l]) => T("head", 0.06, 0.0, l, [x, y, z], HAIR, [rx, 0, rz])),
    // sword in the right hand
    P("forearm_r", "cylinder", [0.022, 0.16], [0, -0.28, 0.04], "#5a3a22", [90, 0, 0]),
    P("forearm_r", "box", [0.17, 0.035, 0.04], [0, -0.28, 0.13], "#c8a040"),
    P("forearm_r", "box", [0.05, 0.016, 0.58], [0, -0.28, 0.44], "#d8dce4"),
    P("forearm_r", "prism", [0.05, 0.08, 0.016], [0, -0.28, 0.77], "#d8dce4", [90, 0, 0]),
  ]),
};

const GSKIN = "#6aa03e", GSKIN_D = "#4a7a2a", RAG = "#7a5432", RAG_D = "#4e3420";
const goblin = {
  skeleton: "humanoid", anims: "goblin", height: 1.1,
  joints: humanoid({ s: 0.68, hip_y: 0.74, sh: 0.24 }),
  parts: mirror([
    S("hips", [0.26, 0.16, 0.18], [0, -0.02, 0], RAG),
    S("hips", [0.14, 0.2, 0.03], [0, -0.12, 0.08], RAG_D),
    C("thigh_l", 0.06, 0.28, [0, -0.12, 0], GSKIN),
    C("shin_l", 0.05, 0.24, [0, -0.11, 0], GSKIN_D),
    S("shin_l", [0.11, 0.07, 0.2], [0, -0.24, 0.04], GSKIN_D),
    T("spine", 0.13, 0.14, 0.3, [0, 0.15, 0.01], GSKIN, null, [1, 1, 0.75]),
    S("spine", [0.22, 0.2, 0.2], [0, 0.08, 0.04], GSKIN),
    T("spine", 0.15, 0.15, 0.08, [0, 0.04, 0.01], RAG, null, [1, 1, 0.8]),
    P("spine", "box", [0.05, 0.34, 0.02], [0.03, 0.16, 0.115], RAG_D, [0, 0, 25]),
    S("arm_l", [0.1, 0.1, 0.1], [0, -0.01, 0], GSKIN),
    C("arm_l", 0.045, 0.24, [0, -0.1, 0], GSKIN),
    C("forearm_l", 0.04, 0.2, [0, -0.08, 0], GSKIN_D),
    S("forearm_l", [0.09, 0.09, 0.09], [0, -0.2, 0], GSKIN),
    S("head", [0.36, 0.3, 0.3], [0, 0.15, 0.01], GSKIN),
    S("head", [0.1, 0.12, 0.14], [0, 0.12, 0.16], GSKIN_D),
    both(S("head", [0.08, 0.06, 0.03], [0.08, 0.19, 0.14], "#f0d040")),
    both(S("head", [0.03, 0.05, 0.015], [0.08, 0.19, 0.155], EYE)),
    both(P("head", "box", [0.1, 0.025, 0.015], [0.08, 0.235, 0.14], GSKIN_D, [0, 0, -18])),
    S("head", [0.16, 0.035, 0.02], [0, 0.06, 0.145], "#2a1a14"),
    both(T("head", 0.012, 0.0, 0.04, [0.05, 0.075, 0.15], "#f4f0d8")),
    both(T("head", 0.06, 0.0, 0.26, [0.24, 0.2, -0.02], GSKIN, [0, 0, -75])),
    S("head", [0.3, 0.12, 0.28], [0, 0.29, -0.02], "#3a2a1a"),
    P("forearm_r", "cylinder", [0.018, 0.1], [0, -0.2, 0.04], RAG_D, [90, 0, 0]),
    P("forearm_r", "prism", [0.05, 0.3, 0.012], [0, -0.2, 0.24], "#a8acb4", [90, 0, 0]),
  ]),
};

const FUR = "#7e7e86", FUR_D = "#52525a", FUR_L = "#b8b6b2";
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
    S("body", [0.32, 0.3, 0.9], [0, 0, -0.02], FUR),
    S("body", [0.38, 0.38, 0.42], [0, 0.03, 0.22], FUR),
    S("body", [0.24, 0.14, 0.6], [0, -0.12, 0.04], FUR_L),
    S("body", [0.2, 0.08, 0.7], [0, 0.14, -0.02], FUR_D),
    S("neck", [0.26, 0.32, 0.26], [0, 0.06, 0.04], FUR, [-30, 0, 0]),
    S("neck", [0.2, 0.2, 0.14], [0, -0.04, 0.1], FUR_L, [-30, 0, 0]),
    S("head", [0.27, 0.24, 0.27], [0, 0.02, 0.04], FUR),
    T("head", 0.075, 0.05, 0.22, [0, -0.04, 0.22], FUR, [90, 0, 0], [1, 0.85, 1]),
    S("head", [0.12, 0.05, 0.18], [0, -0.09, 0.22], FUR_L),
    S("head", [0.06, 0.05, 0.04], [0, -0.02, 0.33], "#1a1a1e"),
    S("head", [0.05, 0.035, 0.02], [0.075, 0.05, 0.165], "#e8c040"),
    S("head", [0.05, 0.035, 0.02], [-0.075, 0.05, 0.165], "#e8c040"),
    T("head", 0.045, 0.0, 0.14, [0.08, 0.18, -0.02], FUR_D, [-10, 0, -10], [1, 1, 0.6]),
    T("head", 0.045, 0.0, 0.14, [-0.08, 0.18, -0.02], FUR_D, [-10, 0, 10], [1, 1, 0.6]),
    ...["fl", "fr", "bl", "br"].flatMap((l) => [
      C(`leg_${l}`, 0.06, 0.32, [0, -0.12, 0], FUR),
      C(`paw_${l}`, 0.045, 0.24, [0, -0.1, 0], FUR_D),
      S(`paw_${l}`, [0.1, 0.06, 0.13], [0, -0.21, 0.02], FUR_D),
    ]),
    S("tail", [0.13, 0.13, 0.28], [0, 0, -0.1], FUR),
    S("tail_tip", [0.12, 0.12, 0.26], [0, 0, -0.1], FUR_L),
  ],
};


// Small features and props stay rigid meshes on their bone ("detail"); everything else is fused into one skinned mesh.
const DETAIL_MATS = new Set([EYE, IRIS, "#ffffff", HAIR_D, SKIN_D, "#b05a4a", "#f0d040", "#2a1a14", "#f4f0d8", "#a8acb4", "#1a1a1e", "#e8c040"]);
const markDetail = (p) => (DETAIL_MATS.has(p.mat) || p.joint === "forearm_r" && !/^(#c8302a|#8a1a18|#f4c6a0|#4a7a2a|#6aa03e)$/.test(p.mat) || p.joint === "head" && p.shape === "box" ? { ...p, detail: true } : p);
const HUMAN_UPPER = ["spine", "head", "arm_l", "forearm_l", "arm_r", "forearm_r"];
const models = {
  skeletons: {
    // bind: pose the fused mesh is generated in (limbs apart so they do not melt together)
    humanoid: { root: "hips", upper: HUMAN_UPPER, bind: { arm_l: [0, 0, 42], arm_r: [0, 0, -42], thigh_l: [0, 0, 7], thigh_r: [0, 0, -7] } },
    quadruped: { bind: {}, root: "body", upper: ["body", "neck", "head", "leg_fl", "paw_fl", "leg_fr", "paw_fr", "leg_bl", "paw_bl", "leg_br", "paw_br", "tail", "tail_tip"] },
  },
  models: Object.fromEntries(Object.entries({ hero, goblin, wolf }).map(([id, m]) => [id, { ...m, parts: m.parts.map(markDetail) }])),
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
