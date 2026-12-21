// biophilic.js — biophilic-design interior palette: statement trees in large planters (olive, olive standard,
// lemon), architectural foliage (rubber plant, kentia / parlor palm, ZZ, elephant ear, umbrella tree, indoor
// bamboo) and wall systems (living wall, preserved moss wall). Registers into SPECIES on import (index.js).
//
// All recipes reuse the generic builders in plants.js, so wind / LOD / AO / seasons / instancing are shared.
// Every potted species accepts the usual pot params: { pot, potRadius, potHeight, stand, standHeight, fill }.
import * as THREE from 'three';
import { MeshBuilder, hsl, lerp } from './core.js';
import { SPECIES, addLeaf, addTube, addLathe, leafMatrix, polyCurve, tintC, fractalTree, rosette, shapedVolume, potted } from './plants.js';
import { addBox } from './props.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0);
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const C = (h, s, l, gain = 1) => hsl(h, s, l).multiplyScalar(gain);
const col = (v, fallback) => (v == null ? fallback : v.isColor ? v : new THREE.Color(v));

// silvery olive foliage. r > g engages the warm-tint shader (materials.js): (r-g)/r*2.2 = 0.4 desaturates the green
// texel by 40%, then the blue-lifted tint lands it on grey-sage (~0.51, 0.62, 0.51)
const OLIVE_LEAF = new THREE.Color(1.6, 1.31, 1.75);
const OLIVE_BARK = hsl(0.08, 0.1, 0.62);

/** Append a builder set into the potted builders at the soil point, with an optional lean (radians) around a random axis. */
function plantAt(b, t, o, rot = null) {
  const m = new THREE.Matrix4().makeTranslation(o.x, o.y, o.z);
  if (rot) m.multiply(rot);
  if (t.bark) b.bark.append(t.bark, m);
  if (t.leaf) b.leaf.append(t.leaf, m);
  if (t.glaze) b.glaze.append(t.glaze, m);
}
const leanM = (r, ang) => { const a = r.float(0, Math.PI * 2); return new THREE.Matrix4().makeRotationAxis(V3(Math.cos(a), 0, Math.sin(a)), ang); };

/** Small round fruit (lemon / olive) as a lathe in the glaze builder. */
function fruit(b, p, s, color, elong = 1.15) {
  addLathe(b, [[0, -s * elong], [s * 0.7, -s * 0.8 * elong], [s, 0], [s * 0.7, s * 0.8 * elong], [0, s * elong]], {
    segments: 8, color, transform: new THREE.Matrix4().makeTranslation(p.x, p.y, p.z),
  });
}

// ------------------------------------------------------------------------------------------- statement trees
/** Multi-stem olive: 2–3 twisting, leaning trunks with an airy silver crown. */
function oliveTree(r, p, b, o) {
  const H = p.height ?? 1.8, stems = p.stems ?? r.int(2, 3);
  for (let s = 0; s < stems; s++) {
    const t = fractalTree(r, {
      height: H * r.float(0.85, 1.05), trunkRadius: (p.trunkRadius ?? 0.045) * r.float(0.75, 1), depth: 3, children: [2, 3], spread: 0.7,
      lengthRatio: 0.72, gnarl: 0.16, tropism: 0.02, leafType: 'laurelSpray', leafSize: 0.24, leafDensity: 5, crownStart: 0.45, trunkFrac: 0.5,
      sway: 0.12, barkColor: OLIVE_BARK, leafColor: col(p.leafColor, OLIVE_LEAF), ridges: 0.08,
    });
    plantAt(b, t, o, leanM(r, stems > 1 ? r.float(0.12, 0.26) : 0.05));
  }
  if (p.fruit) for (let i = 0; i < p.fruit; i++) fruit(b.glaze, V3(r.float(-0.5, 0.5), o.y + H * r.float(0.55, 0.85), r.float(-0.5, 0.5)), 0.009, hsl(0.8, 0.25, 0.18));
  return { height: H, radius: H * 0.4 };
}

/** Olive standard: clipped silver ball on a single clear stem (classic doorway / pair planting). */
function oliveStandard(r, p, b, o) {
  const stem = p.stem ?? 0.75, R = p.ballRadius ?? 0.32;
  const t = shapedVolume(r, { shape: 'sphere', radius: R, squash: 0.95, cards: 170, cardSize: 0.22, leafType: 'laurelSpray', leafColor: col(p.leafColor, OLIVE_LEAF), lift: stem, trunk: stem, trunkRadius: 0.022 });
  plantAt(b, t, o);
  return { height: stem + R * 2, radius: R + 0.05 };
}

/** Potted lemon: compact rounded citrus with glossy leaves, white blossom and yellow fruit. */
function lemonTree(r, p, b, o) {
  const H = p.height ?? 1.4;
  const t = fractalTree(r, {
    height: H, trunkRadius: 0.03, depth: 3, children: [3, 4], spread: 0.75, lengthRatio: 0.68, gnarl: 0.09, tropism: 0.05,
    leafType: 'laurelSpray', leafSize: 0.24, leafDensity: 6, crownStart: 0.5, trunkFrac: 0.45, sway: 0.08,
    barkColor: hsl(0.08, 0.12, 0.6), leafColor: col(p.leafColor, C(0.3, 0.5, 0.42, 2.0)),
  });
  plantAt(b, t, o);
  const L = t.leaf.leaves, n = p.fruit ?? 18;
  for (let i = 0; i < n && L.length; i++) {
    const l = L[r.int(0, L.length - 1)];
    const lp = V3(l.bx, l.by - 0.04, l.bz), out = V3(lp.x, 0, lp.z); if (out.lengthSq() > 1e-6) lp.addScaledVector(out.normalize(), 0.1); // hang on the outer canopy
    fruit(b.glaze, lp.add(o), 0.042 * r.float(0.85, 1.15), col(p.fruitColor, hsl(0.14, 0.85, 0.55)));
  }
  return { height: H, radius: H * 0.4 };
}

// ------------------------------------------------------------------------------------------- architectural foliage
/** Rubber plant (Ficus elastica): 1–3 upright canes with large glossy alternate leaves. burgundy: true for 'Burgundy'. */
function rubberPlant(r, p, b, o) {
  const H = p.height ?? 1.3, canes = p.canes ?? r.int(1, 3);
  const tint = col(p.leafColor, p.burgundy ? new THREE.Color(0.95, 0.42, 0.42) : C(0.34, 0.5, 0.24, 2.0));
  for (let c = 0; c < canes; c++) {
    const h = H * r.float(0.65, 1), base = o.clone().add(V3(r.float(-0.05, 0.05), 0, r.float(-0.05, 0.05)));
    const pts = polyCurve(base, V3(r.float(-0.12, 0.12), 1, r.float(-0.12, 0.12)), h, 12, (d) => d.add(V3(r.gauss() * 0.015, 0, r.gauss() * 0.015)).normalize());
    addTube(b.bark, pts, pts.map((_, i) => 0.014 * lerp(1, 0.55, i / 12)), { radial: 6, uvMode: 'bark', color: hsl(0.1, 0.15, 0.75), winds: pts.map((q) => (q.y - o.y) * 0.01) });
    const n = Math.round(h * 17);
    for (let i = 0; i < n; i++) {
      const s = lerp(0.25, 1, i / n), q = pts[Math.round(s * 12)], az = i * 2.4 + c;
      const d = V3(Math.cos(az), lerp(0.05, 0.85, s * s), Math.sin(az)).normalize();
      addLeaf(b.leaf, leafMatrix(q, d, UP, r.float(-0.15, 0.15), 1), {
        type: 'fiddle', len: r.float(0.27, 0.36) * lerp(1, 0.65, s), fold: 0.1, droop: 0.3, segL: 5, segW: 4, curl: 0.02,
        color: tintC(tint, r, 0.05), ao: lerp(0.65, 1, s), wind: [0.01, 0.025], flutter: 0.2, phase: r.float(),
      });
    }
    // rosy sheath at each tip
    addLeaf(b.leaf, leafMatrix(pts[12], V3(0, 1, 0.05).normalize(), V3(0, 0, 1), 0, 1), { type: 'snake', len: 0.07, fold: 0.5, droop: 0, segL: 2, segW: 2, color: new THREE.Color(1.3, 0.55, 0.5), ao: 1, wind: [0.01, 0.02], phase: 0 });
  }
  return { height: H + 0.1, radius: 0.35 };
}

/** Feather palms grown from a pot: kentia (tall, arching) and parlor (compact, upright). */
const pottedPalm = (o0) => (r, p, b, o) => rosette(r, {
  leafType: 'palm', stemRadius: o0.stemRadius, stemArc: 0.55, segL: 7, segW: 4, fold: 0.2, twist: 0.1, sway: 0.05, flutter: 0.35,
  stemColor: hsl(0.22, 0.35, 0.38), ...o0, ...p,
}, b, o);

/** ZZ plant: stiff upright stems with paired glossy leaflets. */
function zzPlant(r, p, b, o) {
  const n = p.stems ?? 9, H = p.height ?? 0.65;
  for (let s = 0; s < n; s++) {
    const az = s * GOLDEN, h = H * r.float(0.6, 1), tilt = r.float(0.08, 0.35);
    const pts = polyCurve(o.clone().add(V3(Math.cos(az) * 0.02, 0, Math.sin(az) * 0.02)), V3(Math.cos(az) * tilt, 1, Math.sin(az) * tilt), h, 8, (d) => d);
    addTube(b.leaf, pts, pts.map((_, i) => 0.008 * lerp(1.3, 0.5, i / 8)), { radial: 5, uvMode: 'solid', color: hsl(0.22, 0.4, 0.4), winds: pts.map((q) => (q.y - o.y) * 0.05) });
    for (let k = 3; k <= 8; k++) {
      const q = pts[k], tdir = V3().subVectors(pts[Math.min(8, k + 1)], pts[k - 1]).normalize();
      const side = V3().crossVectors(tdir, UP); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize();
      for (const sg of [-1, 1]) {
        const d = side.clone().multiplyScalar(sg).addScaledVector(tdir, 0.8).normalize();
        addLeaf(b.leaf, leafMatrix(q, d, UP, 0, 1), {
          type: 'laurel', len: r.float(0.07, 0.1) * (k === 8 ? 0.8 : 1), fold: 0.12, droop: 0.15, segL: 3, segW: 2,
          color: tintC(C(0.3, 0.55, 0.3, 2.0), r, 0.05), ao: lerp(0.7, 1, k / 8), wind: [0.02 * (q.y - o.y), 0.03], flutter: 0.2, phase: r.float(),
        });
      }
    }
  }
  return { height: H, radius: 0.3 };
}

/** Elephant ear (Alocasia): few huge arrow leaves held high on long upright petioles. */
const alocasia = (r, p, b, o) => rosette(r, {
  count: 6, leafType: 'calathea', len: [0.32, 0.45], petiole: [0.55, 0.85], stemRadius: 0.008, stemArc: 0.15, elevation: [1.0, 1.4],
  droop: 0.55, fold: 0.2, segL: 6, segW: 4, curl: 0.03, sway: 0.05, flutter: 0.3, stemColor: hsl(0.25, 0.35, 0.45), ...p,
}, b, o);

/** Umbrella tree (Schefflera): canes carrying palmate whorls of 7–9 glossy leaflets. */
function schefflera(r, p, b, o) {
  const H = p.height ?? 1.3, canes = p.canes ?? 3;
  const tint = col(p.leafColor, C(0.3, 0.55, 0.35, 2.0));
  for (let c = 0; c < canes; c++) {
    const h = H * r.float(0.6, 1), pts = polyCurve(o.clone().add(V3(r.float(-0.04, 0.04), 0, r.float(-0.04, 0.04))), V3(r.float(-0.15, 0.15), 1, r.float(-0.15, 0.15)), h, 10, (d) => d.add(V3(r.gauss() * 0.02, 0, r.gauss() * 0.02)).normalize());
    addTube(b.bark, pts, pts.map((_, i) => 0.012 * lerp(1, 0.5, i / 10)), { radial: 6, uvMode: 'bark', color: hsl(0.1, 0.12, 0.7), winds: pts.map((q) => (q.y - o.y) * 0.01) });
    const n = Math.round(h * 9);
    for (let i = 0; i < n; i++) {
      const s = lerp(0.35, 1, i / n), q = pts[Math.round(s * 10)], az = i * GOLDEN * 2 + c;
      const pd = V3(Math.cos(az), lerp(0.25, 0.9, s), Math.sin(az)).normalize(), pl = r.float(0.14, 0.24) * lerp(1, 0.6, s);
      const pp = polyCurve(q, pd, pl, 4, (d) => d.add(V3(0, -0.06, 0)).normalize());
      addTube(b.leaf, pp, pp.map(() => 0.003), { radial: 3, uvMode: 'solid', color: hsl(0.22, 0.4, 0.45), winds: pp.map((x) => (x.y - o.y) * 0.03) });
      const tip = pp[pp.length - 1], m = r.int(7, 9), dirT = V3().subVectors(tip, pp[2]).normalize();
      for (let k = 0; k < m; k++) { // radial whorl of leaflets, held near-horizontal
        const a = k / m * Math.PI * 2, d = V3(Math.cos(a), 0.15, Math.sin(a)).addScaledVector(dirT, 0.35).normalize();
        addLeaf(b.leaf, leafMatrix(tip, d, UP, 0, 1), {
          type: 'laurel', len: r.float(0.14, 0.19) * lerp(1, 0.75, s), fold: 0.12, droop: 0.3, segL: 3, segW: 2,
          color: tintC(tint, r, 0.05), ao: lerp(0.6, 1, s), wind: [0.03 * (tip.y - o.y), 0.035], flutter: 0.35, phase: r.float(),
        });
      }
    }
  }
  return { height: H + 0.15, radius: 0.45 };
}

/** Indoor bamboo in a long trough: jointed culms with fine leaf sprays in the upper third. */
function indoorBamboo(r, p, b, o, R) {
  const H = p.height ?? 2.2, n = p.culms ?? 11, W = (p.potRadius ?? R) * 0.8;
  for (let i = 0; i < n; i++) {
    const base = o.clone().add(V3(r.float(-W, W), 0, r.float(-W, W) * 0.6)), h = H * r.float(0.65, 1);
    const pts = polyCurve(base, V3(r.float(-0.05, 0.05), 1, r.float(-0.05, 0.05)), h, 14, (d) => d.add(V3(r.gauss() * 0.006, 0, r.gauss() * 0.006)).normalize());
    const rad = r.float(0.011, 0.016) * (p.culmScale ?? 1), culmC = p.green ? hsl(r.float(0.21, 0.27), 0.42, r.float(0.26, 0.36)) : r.chance(0.5) ? hsl(0.2, 0.45, 0.42) : hsl(0.16, 0.45, 0.48);
    const winds = pts.map((q) => Math.pow((q.y - o.y) / H, 2) * 0.12);
    addTube(b.leaf, pts, pts.map((_, k) => rad * (k % 3 === 0 ? 1.18 : 1) * lerp(1, 0.6, k / 14)), { radial: 6, uvMode: 'solid', color: culmC, winds }); // swollen nodes
    for (let k = 6; k <= 14; k++) {
      const q = pts[k], sprays = r.int(1, 2) + (p.lush ?? 0);
      for (let s = 0; s < sprays; s++) {
        const az = r.float(0, 6.28), d = V3(Math.cos(az), r.float(-0.2, 0.35), Math.sin(az)).normalize();
        for (let l = 0; l < 4; l++) {
          const ld = d.clone().add(V3(r.gauss() * 0.3, r.float(-0.35, 0), r.gauss() * 0.3)).normalize();
          addLeaf(b.leaf, leafMatrix(q.clone().addScaledVector(d, 0.03), ld, UP, r.float(-0.5, 0.5), 1), {
            type: 'blade', len: r.float(0.11, 0.17) * (p.leafScale ?? 1), wide: 1.8, fold: 0.15, droop: 0.5, segL: 3, segW: 2,
            color: tintC(C(0.25, 0.5, 0.45, 1.9), r, 0.08), ao: lerp(0.7, 1, k / 14), wind: [winds[k] + 0.02, 0.05], flutter: 0.7, phase: r.float(),
          });
        }
      }
    }
  }
  return { height: H, radius: W + 0.25 };
}

// ------------------------------------------------------------------------------------------- wall systems
const POCKET_MIX = [
  { type: 'pothos', len: [0.08, 0.12], color: C(0.28, 0.5, 0.4, 2.0) },
  { type: 'fern', len: [0.18, 0.26], color: C(0.27, 0.5, 0.45, 2.0), droop: 1.2 },
  { type: 'calathea', len: [0.1, 0.14], color: new THREE.Color(1.1, 1.1, 1.05) },
  { type: 'ivySpray', len: [0.14, 0.2], color: C(0.3, 0.5, 0.4, 2.0) },
  { type: 'laurel', len: [0.08, 0.11], color: C(0.33, 0.45, 0.35, 2.0) },
  { type: 'broad', len: [0.09, 0.13], color: C(0.25, 0.55, 0.45, 2.0) },
];

/** Living wall / vertical garden: framed panel (local XY, facing +Z) packed with pocket plants. */
function livingWall(r, p) {
  const b = { leaf: new MeshBuilder(), bark: new MeshBuilder(), pot: new MeshBuilder(), glaze: new MeshBuilder() };
  const W = p.width ?? 1.6, H = p.height ?? 1.8, y0 = p.mountHeight ?? (p.mounted ? 0.6 : 0.35), frameC = col(p.frameColor, hsl(0.08, 0.3, 0.3));
  addBox(b.pot, V3(0, y0 + H / 2, -0.03), V3(W + 0.08, H + 0.08, 0.04), hsl(0.1, 0.2, 0.035)); // felt backer
  if (!p.mounted) { // freestanding green screen: planter trough base the panel stands in
    addBox(b.glaze, V3(0, y0 / 2, 0), V3(W + 0.2, y0, 0.32), col(p.baseColor, hsl(0.08, 0.04, 0.2)), null, { aoBottom: 0.6 });
    addBox(b.pot, V3(0, y0 - 0.005, 0), V3(W + 0.14, 0.01, 0.26), hsl(0.07, 0.35, 0.09));
  }
  for (const [x, y, sx, sy] of [[0, y0 - 0.02, W + 0.1, 0.04], [0, y0 + H + 0.02, W + 0.1, 0.04], [-W / 2 - 0.03, y0 + H / 2, 0.04, H + 0.1], [W / 2 + 0.03, y0 + H / 2, 0.04, H + 0.1]]) addBox(b.pot, V3(x, y, 0.0), V3(sx, sy, 0.1), frameC);
  const cols = Math.max(2, Math.round(W / 0.16)), rows = Math.max(2, Math.round(H / 0.16)), mix = p.mix ? POCKET_MIX.filter((m) => p.mix.includes(m.type)) : POCKET_MIX;
  // drifts: neighbouring pockets share a plant type (reads designed, not random)
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const drift = Math.floor((i / cols) * 3 + Math.sin(j * 0.6 + i * 0.3) * 1.2 + 3);
    const m = mix[(drift + (r.chance(0.12) ? 1 : 0)) % mix.length];
    const cx = -W / 2 + (i + 0.5) * W / cols + r.float(-0.03, 0.03), cy = y0 + (j + 0.5) * H / rows + r.float(-0.03, 0.03);
    const n = r.int(9, 13);
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2 + r.float(-0.3, 0.3), out = r.float(0.3, 0.85);
      const d = V3(Math.cos(a) * (1 - out * 0.6), Math.sin(a) * (1 - out * 0.6) + (m.droop ? -0.3 : 0.1), out).normalize();
      addLeaf(b.leaf, leafMatrix(V3(cx, cy, 0.02), d, V3(0, 0, 1), r.float(-0.5, 0.5), 1), {
        type: m.type, len: r.range(m.len) * 1.55, fold: 0.15, droop: (m.droop ?? 0.35) * r.float(0.7, 1.2), segL: 3, segW: 2,
        color: tintC(m.color, r, 0.08), ao: lerp(0.55, 1, out), wind: [0.006, 0.025], flutter: 0.4, phase: r.float(),
        normalCenter: V3(cx, cy, -0.3), normalBlend: 0.5,
      });
    }
  }
  return { ...b, height: y0 + H, radius: W / 2 };
}

/** Preserved moss wall: framed panel of dense cushion moss with fern and reindeer-moss accents. */
function mossWall(r, p) {
  const b = { leaf: new MeshBuilder(), bark: new MeshBuilder(), pot: new MeshBuilder(), glaze: new MeshBuilder() };
  const W = p.width ?? 1.4, H = p.height ?? 1.0, y0 = p.mountHeight ?? 0.9, frameC = col(p.frameColor, hsl(0.08, 0.35, 0.36));
  addBox(b.pot, V3(0, y0 + H / 2, -0.02), V3(W, H, 0.03), hsl(0.22, 0.45, 0.06));
  if (!p.mounted) for (const sx of [-1, 1]) { // slim gallery easel legs so a freestanding panel is grounded
    addBox(b.glaze, V3(sx * W * 0.32, (y0 + 0.1) / 2, -0.05), V3(0.025, y0 + 0.1, 0.025), hsl(0.6, 0.03, 0.18));
    addBox(b.glaze, V3(sx * W * 0.32, 0.01, -0.05), V3(0.06, 0.02, 0.34), hsl(0.6, 0.03, 0.18));
  }
  for (const [x, y, sx, sy] of [[0, y0 - 0.02, W + 0.1, 0.04], [0, y0 + H + 0.02, W + 0.1, 0.04], [-W / 2 - 0.03, y0 + H / 2, 0.04, H + 0.1], [W / 2 + 0.03, y0 + H / 2, 0.04, H + 0.1]]) addBox(b.pot, V3(x, y, 0.0), V3(sx, sy, 0.09), frameC);
  const n = p.cards ?? Math.round(W * H * 1300);
  for (let i = 0; i < n; i++) {
    const x = r.float(-W / 2 + 0.02, W / 2 - 0.02), y = y0 + r.float(0.02, H - 0.02);
    const hump = 0.5 + 0.5 * Math.sin(x * 9 + Math.sin(y * 7) * 2) * Math.sin(y * 8 + x * 3); // cushion mounds
    const reindeer = Math.sin(x * 5.3 - y * 4.1) > 0.82, fern = !reindeer && r.chance(0.025);
    const d = V3(r.gauss() * 0.5, r.gauss() * 0.5 + 0.1, 1).normalize();
    addLeaf(b.leaf, leafMatrix(V3(x, y, 0.0 + hump * 0.03), d, V3(0, 1, 0), r.float(-3, 3), 1), {
      type: fern ? 'fern' : 'scaleSpray', len: fern ? r.float(0.16, 0.24) : r.float(0.08, 0.14), fold: 0.1, droop: fern ? 0.8 : 0.2, segL: 2, segW: 2,
      color: tintC(reindeer ? C(0.2, 0.25, 0.75, 1.45) : fern ? C(0.27, 0.55, 0.4, 2.0) : C(0.25, 0.6, 0.4 + hump * 0.12, 2.0), r, 0.1),
      ao: lerp(0.55, 1, hump), wind: [0, 0.004], flutter: 0.1, phase: r.float(), normalCenter: V3(x, y, -0.5), normalBlend: 0.6,
    });
  }
  return { ...b, height: y0 + H, radius: W / 2 };
}

// ------------------------------------------------------------------------------------------- registry
export const BIOPHILIC_SPECIES = {
  oliveTree: { kind: 'interior', habit: 'evergreen', fn: potted(oliveTree, { style: 'fiberstone', R: 0.3, H: 0.5 }) },
  oliveStandard: { kind: 'interior', habit: 'evergreen', fn: potted(oliveStandard, { style: 'concrete', R: 0.22, H: 0.38 }) },
  lemonTree: { kind: 'interior', habit: 'evergreen', fn: potted(lemonTree, { style: 'terracotta', R: 0.25, H: 0.42 }) },
  rubberPlant: { kind: 'interior', fn: potted(rubberPlant, { style: 'ceramic', R: 0.17, H: 0.3 }) },
  rubberPlantBurgundy: { kind: 'interior', fn: potted((r, p, b, o) => rubberPlant(r, { burgundy: true, ...p }, b, o), { style: 'charcoal', R: 0.17, H: 0.3 }) },
  kentiaPalm: { kind: 'interior', fn: potted(pottedPalm({ count: 9, len: [0.9, 1.3], petiole: [0.5, 0.85], stemRadius: 0.009, elevation: [0.55, 1.3], droop: 0.9 }), { style: 'basket', R: 0.24, H: 0.42 }) },
  parlorPalm: { kind: 'interior', fn: potted(pottedPalm({ count: 12, len: [0.35, 0.5], petiole: [0.2, 0.4], stemRadius: 0.004, elevation: [0.8, 1.4], droop: 0.45, spread: 0.04 }), { style: 'ceramic', R: 0.12, H: 0.2 }) },
  zzPlant: { kind: 'interior', fn: potted(zzPlant, { style: 'concrete', R: 0.14, H: 0.24 }) },
  alocasia: { kind: 'interior', fn: potted(alocasia, { style: 'brass', R: 0.15, H: 0.26 }) },
  schefflera: { kind: 'interior', fn: potted(schefflera, { style: 'fiberstone', R: 0.18, H: 0.32 }) },
  indoorBamboo: { kind: 'interior', fn: potted(indoorBamboo, { style: 'metal', R: 0.28, H: 0.4 }) },
  livingWall: { kind: 'interior', static: true, fn: livingWall },
  mossWall: { kind: 'interior', static: true, fn: mossWall },
};
Object.assign(SPECIES, BIOPHILIC_SPECIES);
// 'biophilic' collection tag: the new palette + existing interior staples that suit biophilic schemes
export const BIOPHILIC_NAMES = [...Object.keys(BIOPHILIC_SPECIES), 'monstera', 'fiddleLeafFig', 'ficusTree', 'birdOfParadise', 'bostonFern', 'pothos', 'snakePlant', 'calathea'];
for (const n of BIOPHILIC_NAMES) if (SPECIES[n]) SPECIES[n].tags = [...new Set([...(SPECIES[n].tags || []), 'biophilic'])];
