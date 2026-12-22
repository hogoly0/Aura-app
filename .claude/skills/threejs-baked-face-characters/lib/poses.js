// Pose library for the skeleton built in critter.js (bone names: hips, spine, chest, head,
// upperArm.L/R, lowerArm.L/R, hand.L/R, <finger><0..2>.L/R, upperLeg.L/R, lowerLeg.L/R, foot.L/R).
// A pose is { bone: [rx, ry, rz] (radians, ADDED to the rest rotation) , hands: { L:{curl,thumbCurl,spread}, R:{…} } }.
// Arm bones hang along -Y: upperArm z = swing out/in (side-ward raise, use +z for .L, -z for .R),
// x = swing forward(-)/back(+); lowerArm x(-) bends the elbow forward. Legs: x(-) lifts forward, lowerLeg x(+) bends the knee.
// A value may be a function (t) => number for an animated pose.
import { setHandPose } from './rig.js';
import { HAND_DEFAULTS } from './rig.js';
import { reach } from './grip.js';

export const POSES = {
  bind: {},
  fists: { hands: { L: { curl: 1, thumbCurl: 1 }, R: { curl: 1, thumbCurl: 1 } } },
  open: { hands: { L: { curl: 0.05, thumbCurl: 0, spread: 0.12 }, R: { curl: 0.05, thumbCurl: 0, spread: 0.12 } } },
  wave: {
    'upperArm.R': [-0.5, 0, -1.75], 'lowerArm.R': [-0.9, 0, (t) => -0.3 * Math.sin(t * 6)], 'hand.R': [0, 0, 0],
    'upperArm.L': [0, 0, 0.05], head: [0, 0, 0.1], chest: [0, 0, -0.04],
    hands: { R: { curl: 0.08, thumbCurl: 0.05, spread: 0.14 }, L: { curl: 0.9, thumbCurl: 0.8 } },
  },
  point: {
    'upperArm.R': [-1.35, 0, -0.35], 'lowerArm.R': [-0.15, 0, 0], head: [0, -0.25, 0],
    hands: { R: { curl: 0.9, thumbCurl: 0.7, fingers: { index: 0 } } },
  },
  walk: {
    'upperLeg.L': [(t) => -0.45 * Math.cos(t * 4), 0, 0], 'upperLeg.R': [(t) => 0.45 * Math.cos(t * 4), 0, 0],
    'lowerLeg.L': [(t) => 0.5 * Math.max(0, Math.sin(t * 4)), 0, 0], 'lowerLeg.R': [(t) => 0.5 * Math.max(0, -Math.sin(t * 4)), 0, 0],
    'upperArm.L': [(t) => 0.4 * Math.cos(t * 4), 0, 0.08], 'upperArm.R': [(t) => -0.4 * Math.cos(t * 4), 0, -0.08],
    'lowerArm.L': [-0.3, 0, 0], 'lowerArm.R': [-0.3, 0, 0], hips: [0, (t) => 0.08 * Math.cos(t * 4), 0], chest: [0, (t) => -0.12 * Math.cos(t * 4), 0],
  },
  // group-shot poses (demo/group.html): big readable silhouettes
  cheer: { // both arms thrown up, elbows soft, open hands
    'upperArm.L': [-0.25, 0, 2.45], 'upperArm.R': [-0.25, 0, -2.45], 'lowerArm.L': [-0.35, 0, 0], 'lowerArm.R': [-0.35, 0, 0],
    head: [-0.08, 0, 0], chest: [-0.05, 0, 0],
    hands: { L: { curl: 0.05, thumbCurl: 0, spread: 0.16 }, R: { curl: 0.05, thumbCurl: 0, spread: 0.16 } },
  },
  armsOut: { // "ta-da": arms flung wide, slight lean
    'upperArm.L': [-0.35, 0, 1.25], 'upperArm.R': [-0.35, 0, -1.25], 'lowerArm.L': [-0.5, 0, 0.25], 'lowerArm.R': [-0.5, 0, -0.25],
    head: [0, 0, 0.12], chest: [0, 0, -0.05],
    hands: { L: { curl: 0.05, thumbCurl: 0, spread: 0.16 }, R: { curl: 0.05, thumbCurl: 0, spread: 0.16 } },
  },
  hop: { // mid-jump heel kick: thighs stay in the lap (an upperLeg swing drags the lap/trouser top into a lump);
    // only the knee bends, so just the shin + foot kick back (lift the root ~0.3 too)
    'upperLeg.L': [0.05, 0, 0], 'lowerLeg.L': [1.25, 0, 0], 'upperLeg.R': [-0.05, 0, 0], 'lowerLeg.R': [0.25, 0, 0],
    'upperArm.L': [-0.3, 0, 1.9], 'upperArm.R': [-0.6, 0, -2.2], 'lowerArm.L': [-0.4, 0, 0], 'lowerArm.R': [-0.3, 0, 0],
    head: [-0.05, 0, -0.1],
    hands: { L: { curl: 0.05, thumbCurl: 0, spread: 0.16 }, R: { curl: 0.05, thumbCurl: 0, spread: 0.16 } },
  },
};
// static frame of the walk for stills
POSES.stride = Object.fromEntries(Object.entries(POSES.walk).map(([k, v]) => [k, v.map((x) => (typeof x === 'function' ? x(0) : x))]));

const rest = new WeakMap();
/** apply pose (weight w, time t) on top of the rest pose; P = character params (for hand defaults) */
export function applyPose(bones, pose, w = 1, P = {}, t = 0) {
  for (const name in bones) {
    const b = bones[name];
    if (!rest.has(b)) rest.set(b, b.rotation.clone());
    const r = rest.get(b), v = pose[name];
    if (name.match(/^(index|middle|ring|pinky|thumb)/)) continue; // fingers: driven by hand poses below
    const val = (x) => (typeof x === 'function' ? x(t) : x || 0);
    b.rotation.set(r.x + w * val(v?.[0]), r.y + w * val(v?.[1]), r.z + w * val(v?.[2]));
  }
  const Hd = { ...HAND_DEFAULTS, ...(P.hands || {}) };
  if (pose.reach) for (const k in pose.reach) reach(bones, '.' + k, pose.reach[k], Hd); // arm IK: hand placed + oriented for what it holds
  for (const sfx of ['L', 'R']) {
    const h = pose.hands?.[sfx] || {};
    const chains = handChains(bones, '.' + sfx);
    if (chains) setHandPose(chains, Hd, { curl: h.curl ?? Hd.curl, thumbCurl: h.thumbCurl ?? Hd.thumbCurl, spread: h.spread ?? Hd.spread, fingers: h.fingers });
  }
}
// rebuild finger chains from bone names (works on SkeletonUtils clones too)
export function handChains(bones, sfx) {
  const hand = bones['hand' + sfx]; if (!hand || !bones['index0' + sfx]) return null;
  const s = sfx === '.L' ? 1 : -1, out = {};
  for (const f of ['index', 'middle', 'ring', 'pinky', 'thumb']) {
    const ch = [0, 1, 2].map((j) => bones[`${f}${j}${sfx}`]);
    ch.dir = ch[1].position.clone().normalize(); ch.palmN = ch[0].position.clone().set(-s, 0, 0);
    out[f] = ch;
  }
  return out;
}
