// landscape.js — the landscaping plant palette (US/Southern foundation planting staples, bedding annuals,
// turf, hollies, conifers, shade trees) + Christmas firs. Registers into SPECIES on import (index.js imports it).
//
// Every recipe is built from the generic builders in plants.js, so all wind / LOD / AO / instancing behaviour
// is shared. Flowers are pale painted cards tinted by vertex colour: pass { bloomColor: '#hex' | THREE.Color }.
import * as THREE from 'three';
import { MeshBuilder, hsl, lerp } from './core.js';
import {
  SPECIES, addLeaf, addTube, addLathe, leafMatrix, polyCurve, alongCurve, tintC, fractalTree, rosette,
  grassClump, pine, palm, cardClump, shapedVolume, potted,
} from './plants.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0);
/** colour helper that allows >1 brightness (hsl() clamps lightness) */
export const C = (h, s, l, gain = 1) => { const c = hsl(h, s, l); return c.multiplyScalar(gain); };
const col = (v, fallback) => (v == null ? fallback : v.isColor ? v : new THREE.Color(v));
const WHITE = new THREE.Color(1.08, 1.08, 1.06);

/**
 * Sprinkle flower / berry cards over an existing plant's leaf cards (uses the recorded leaf pivots),
 * biased to the outer, upper canopy, pointing away from the crown centre. Wind is copied from the host leaf.
 * f: { type, count, size, color, top (0..1 upward bias), out (push-out, m) }
 */
export function addBlooms(r, res, f) {
  const lb = res.leaf, L = lb.leaves; if (!L.length || !f.count) return res;
  const ctr = V3(); for (const l of L) ctr.add(V3(l.bx, l.by, l.bz)); ctr.divideScalar(L.length);
  let R = 1e-3; for (const l of L) R = Math.max(R, V3(l.bx, l.by, l.bz).distanceTo(ctr));
  const color = col(f.color, WHITE);
  for (let i = 0; i < f.count; i++) {
    let l, p, d;
    for (let t = 0; t < 10; t++) { // rejection: outer shell + upper half preferred
      l = L[r.int(0, L.length - 1)]; p = V3(l.bx, l.by, l.bz); d = p.clone().sub(ctr);
      const outer = d.length() / R, up = d.y / R * 0.5 + 0.5;
      if (r.next() < outer * lerp(1, up, f.top ?? 0.5)) break;
    }
    const n = d.lengthSq() > 1e-6 ? d.normalize() : UP.clone();
    const sz = f.size * r.float(0.8, 1.2);
    const dir = n.clone().multiplyScalar(0.7).add(V3(r.gauss() * 0.2, 0.75, r.gauss() * 0.2)).normalize();
    const base = p.clone().addScaledVector(n, f.out ?? sz * 0.25).addScaledVector(dir, -sz * 0.45);
    const w = lb.wind[l.v0 * 3] ?? 0, w1 = lb.wind[(l.v1 - 1) * 3] ?? w;
    addLeaf(lb, leafMatrix(base, dir, UP, r.float(-1, 1), 1), {
      type: f.type, len: sz, fold: 0.05, droop: r.float(0.1, 0.3), segL: 2, segW: 2, color: tintC(color, r, 0.05), ao: 1, aoBase: 0.9,
      wind: [w, w1], flutter: 0.5, phase: r.float(), normalCenter: ctr, normalBlend: 0.6, normalUp: 0.3,
    });
  }
  return res;
}

/** Several fractal stems from one root zone (wax myrtle, yaupon, ligustrum tree-form, viburnum). */
function multiStem(r, o) {
  const out = { bark: new MeshBuilder(), leaf: new MeshBuilder(), height: 0, radius: 0 };
  const n = o.stems ?? 3;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + r.float(-0.4, 0.4), tilt = r.float(0.08, o.splay ?? 0.3);
    const t = fractalTree(r.fork(i + 1), { ...o, height: o.height * r.float(0.82, 1.05), roots: 0 });
    const m = new THREE.Matrix4().makeTranslation(Math.cos(a) * 0.06, 0, Math.sin(a) * 0.06)
      .multiply(new THREE.Matrix4().makeRotationAxis(V3(-Math.sin(a), 0, Math.cos(a)), tilt));
    out.bark.append(t.bark, m); out.leaf.append(t.leaf, m);
    out.height = Math.max(out.height, t.height); out.radius = Math.max(out.radius, t.radius + Math.sin(tilt) * o.height * 0.5);
  }
  return out;
}

/** Low bedding plant: mounded leaf dome + flower cards on top. */
const bedding = (r, p, d) => shapedVolume(r, {
  shape: 'dome', radius: d.radius, height: d.height, cards: d.cards, cardSize: d.card, leafType: d.leaf, leafColor: d.leafColor,
  ...p, flowers: p.flowers ?? { type: d.flower, count: d.flowerCount, size: d.flowerSize, color: col(p.bloomColor, d.bloom), top: d.top ?? 0.75 },
});

/** Spikes of flowers over a low leaf mound (salvia, liriope-like, gaura wands). */
function spikes(r, res, o) {
  for (let i = 0; i < o.count; i++) {
    const a = r.float(0, 6.28), rr = Math.sqrt(r.next()) * o.spread, lean = r.float(0, o.lean ?? 0.25);
    const out = V3(Math.cos(a), 0, Math.sin(a));
    const h = o.height * r.float(0.8, 1.15);
    const pts = polyCurve(out.clone().multiplyScalar(rr), V3(out.x * lean, 1, out.z * lean), h, 6, (d, t) => d.addScaledVector(out, (o.arch ?? 0) * t * 0.2).normalize());
    addTube(res.leaf, pts, pts.map((_, k) => (o.stem ?? 0.003) * lerp(1, 0.6, k / 6)), { radial: 3, uvMode: 'solid', color: o.stemColor || hsl(0.27, 0.4, 0.38), winds: pts.map((q) => q.y * 0.18) });
    const tip = pts[pts.length - 1], td = V3().subVectors(tip, pts[pts.length - 2]).normalize();
    for (let k = 0; k < (o.cross ?? 2); k++) addLeaf(res.leaf, leafMatrix(tip.clone().addScaledVector(td, -o.size * (o.sink ?? 0.7)), td, V3(Math.cos(a + k * 1.57), 0, Math.sin(a + k * 1.57)), 0, 1), {
      type: o.type, len: o.size * r.float(0.85, 1.15), fold: 0.05, droop: 0.05 + (o.arch ?? 0) * 0.2, segL: 2, segW: 2, color: tintC(o.color, r, 0.05), ao: 1, aoBase: 0.85,
      wind: [tip.y * 0.18, tip.y * 0.22], flutter: 0.5, phase: r.float(),
    });
  }
  res.height = Math.max(res.height, o.height * 1.1);
  return res;
}

/** Turf / lawn grass clump: fine and dense. Use through kit.grassField({ mix: { turfBermuda: 1 } }). */
const turf = (d) => ({ kind: 'turf', fn: (r, p) => grassClump(r, { segL: 2, droop: 0.35, fold: 0.15, ...d, ...p }) });

/** Fir / Christmas tree: symmetrical cone of upturned tiered branches. size presets via height. */
function fir(r, o) {
  const H = o.height;
  const t = pine(r, {
    whorls: Math.round(H * 8 + 8), start: 0.06, spreadRatio: 0.32, tipRatio: 0.02, coneCurve: 1.0, branchUp: 0.1, jitter: 0.015,
    needleLen: lerp(0.22, 0.36, Math.min(1, H / 3.5)), needleDroop: 0.5, sprayStep: 0.07, needleColor: C(0.36, 0.35, 0.42, 2.0), barkColor: hsl(0.06, 0.25, 0.45), ...o,
  });
  // leader tip spray so the top is never bald
  const top = t.trunk[t.trunk.length - 1];
  for (let k = 0; k < 3; k++) addLeaf(t.leaf, leafMatrix(top.clone().add(V3(0, -0.1 * H / 2, 0)), V3(0, 1, 0), V3(Math.cos(k * 2.1), 0, Math.sin(k * 2.1)), 0, 1), {
    type: 'needles', len: H * 0.09, fold: 0.4, droop: 0.05, segL: 2, segW: 2, color: tintC(C(0.36, 0.35, 0.42, 2.0), r), ao: 1, wind: [0.02, 0.03], flutter: 0.3,
  });
  return t;
}

function decorate(r, b, t, o) {
  const H = t.height, trunk = t.trunk, glaze = b.glaze;
  const palette = (o.ornamentColors || ['#b3122e', '#d4a017', '#e8e8f0', '#1f4fa3', '#b3122e']).map((c) => new THREE.Color(c));
  const n = o.ornaments ?? Math.round(H * 22);
  for (let i = 0; i < n; i++) {
    const s = Math.pow(r.float(0.04, 0.92), 0.85), y = s * H, rad = lerp(H * 0.3, H * 0.03, s) * r.float(0.55, 0.85);
    const a = r.float(0, 6.28), c = alongCurve(trunk, s);
    const R = H * 0.016 * r.float(0.8, 1.3), cc = palette[r.int(0, palette.length - 1)];
    const prof = []; for (let k = 0; k <= 8; k++) { const th = k / 8 * Math.PI; prof.push([Math.max(1e-4, Math.sin(th) * R), -Math.cos(th) * R]); }
    addLathe(glaze, prof, { segments: 10, color: cc, transform: new THREE.Matrix4().makeTranslation(c.x + Math.cos(a) * rad, y - R * 1.5, c.z + Math.sin(a) * rad) });
  }
  if (o.star !== false) { // gold star: two flattened bipyramids
    const top = trunk[trunk.length - 1], s = H * 0.05;
    for (let k = 0; k < 2; k++) {
      const prof = [[1e-4, -s], [s * 0.45, 0], [1e-4, s]];
      addLathe(glaze, prof, { segments: 5, color: new THREE.Color('#e9c25a'), transform: new THREE.Matrix4().makeTranslation(top.x, top.y + s * 0.9, top.z).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY(k * Math.PI / 5)).multiply(new THREE.Matrix4().makeScale(1, 1, 0.35)) });
    }
  }
}
const christmas = (H) => ({ kind: 'holiday', fn: potted((r, p, b, o) => {
  const t = fir(r, { height: H, ...p });
  const m = new THREE.Matrix4().makeTranslation(o.x, o.y, o.z);
  b.bark.append(t.bark, m); b.leaf.append(t.leaf, m);
  if (p.decorated) decorate(r, b, { ...t, trunk: t.trunk.map((q) => q.clone().add(o)) }, p);
  return { height: H, radius: H * 0.32 };
}, { style: null, R: H * 0.11, H: H * 0.1 }) });

const L = {
  // ================================================================== shrubs — evergreen foundation
  dwarfAbelia: { kind: 'landscape', fn: (r, p) => bedding(r, p, { radius: 0.5, height: 0.6, cards: 150, card: 0.26, leaf: 'smallSpray', leafColor: C(0.26, 0.3, 0.5, 2.0), flower: 'tinyFlowers', flowerCount: 40, flowerSize: 0.16, bloom: new THREE.Color(1.1, 1.0, 1.02) }) },
  dwarfBoxwood: { kind: 'landscape', fn: (r, p) => shapedVolume(r, { shape: 'sphere', radius: 0.3, squash: 0.85, cards: 130, cardSize: 0.2, leafType: 'smallSpray', leafColor: C(0.28, 0.35, 0.45, 2.0), ...p }) },
  boxwoodLarge: { kind: 'landscape', fn: (r, p) => fractalTree(r, { height: 1.7, trunkRadius: 0.035, depth: 3, children: [4, 5], spread: 0.95, lengthRatio: 0.78, gnarl: 0.22, tropism: 0.03, leafType: 'smallSpray', leafSize: 0.34, leafDensity: 5, crownStart: 0.02, trunkFrac: 0.28, sway: 0.2, leafColor: C(0.28, 0.32, 0.45, 2.0), ...p }) },
  globeArborvitae: { kind: 'landscape', fn: (r, p) => shapedVolume(r, { shape: 'sphere', radius: 0.5, squash: 0.92, cards: 200, cardSize: 0.32, leafType: 'scaleSpray', leafColor: C(0.25, 0.4, 0.5, 2.0), ...p }) },
  falseCypress: { kind: 'landscape', fn: (r, p) => shapedVolume(r, { shape: 'cone', radius: 1.0, height: 3.2, cards: 420, cardSize: 0.45, leafType: 'scaleSpray', leafColor: C(0.2, 0.45, 0.52, 2.0), trunk: 0.15, ...p }) },
  juniperSpartan: { kind: 'landscape', fn: (r, p) => shapedVolume(r, { shape: 'cone', radius: 0.85, height: 4.2, cards: 460, cardSize: 0.42, leafType: 'scaleSpray', leafColor: C(0.36, 0.3, 0.38, 2.0), trunk: 0.12, ...p }) },
  juniperTaylor: { kind: 'landscape', fn: (r, p) => shapedVolume(r, { shape: 'column', radius: 0.42, height: 4.8, cards: 380, cardSize: 0.36, leafType: 'scaleSpray', leafColor: C(0.42, 0.18, 0.42, 2.0), trunk: 0.1, ...p }) },
  podocarpus: { kind: 'landscape', fn: (r, p) => shapedVolume(r, { shape: 'column', radius: 0.55, height: 2.8, cards: 340, cardSize: 0.4, leafType: 'needles', leafColor: C(0.3, 0.35, 0.5, 2.1), trunk: 0.12, ...p }) },
  // hollies
  dwarfHolly: { kind: 'landscape', fn: (r, p) => shapedVolume(r, { shape: 'dome', radius: 0.55, height: 0.65, cards: 170, cardSize: 0.3, leafType: 'hollySpray', ...p }) },
  dwarfYaupon: { kind: 'landscape', fn: (r, p) => shapedVolume(r, { shape: 'sphere', radius: 0.42, squash: 0.85, cards: 170, cardSize: 0.24, leafType: 'smallSpray', leafColor: C(0.24, 0.22, 0.5, 2.0), ...p }) },
  japaneseHolly: { kind: 'landscape', fn: (r, p) => shapedVolume(r, { shape: 'sphere', radius: 0.48, squash: 0.8, cards: 210, cardSize: 0.24, leafType: 'smallSpray', leafColor: C(0.32, 0.38, 0.36, 2.0), ...p }) },
  pyramidalHolly: { kind: 'landscape', fn: (r, p) => shapedVolume(r, { shape: 'cone', radius: 1.0, height: 3.6, cards: 420, cardSize: 0.42, leafType: 'hollySpray', trunk: 0.15, flowers: { type: 'tinyFlowers', count: 50, size: 0.2, color: new THREE.Color(1.1, 0.12, 0.1), top: 0.2 }, ...p }) },
  uprightHolly: { kind: 'landscape', fn: (r, p) => shapedVolume(r, { shape: 'column', radius: 0.6, height: 2.6, cards: 300, cardSize: 0.38, leafType: 'hollySpray', trunk: 0.1, ...p }) },
  yauponHolly: { kind: 'landscape', fn: (r, p) => addBlooms(r, multiStem(r, { stems: 4, splay: 0.35, height: 4.2, trunkRadius: 0.05, depth: 3, children: [3, 4], spread: 0.7, lengthRatio: 0.7, gnarl: 0.14, tropism: 0.04, leafType: 'smallSpray', leafSize: 0.42, leafDensity: 5, crownStart: 0.35, trunkFrac: 0.42, sway: 0.25, barkColor: hsl(0.1, 0.08, 0.8), leafColor: C(0.24, 0.24, 0.48, 2.0), ...p }), { type: 'tinyFlowers', count: p.berries ?? 70, size: 0.22, color: new THREE.Color(1.1, 0.14, 0.1), top: 0.3 }) },
  // broadleaf evergreen shrubs
  ligustrum: { kind: 'landscape', fn: (r, p) => multiStem(r, { stems: 3, splay: 0.28, height: 3.4, trunkRadius: 0.05, depth: 3, children: [3, 4], spread: 0.75, lengthRatio: 0.72, gnarl: 0.12, tropism: 0.05, leafType: 'laurelSpray', leafSize: 0.5, leafDensity: 5, crownStart: 0.3, trunkFrac: 0.4, sway: 0.25, leafColor: C(0.3, 0.4, 0.4, 2.1), ...p }) },
  pittosporum: { kind: 'landscape', fn: (r, p) => shapedVolume(r, { shape: 'dome', radius: 0.9, height: 1.2, cards: 260, cardSize: 0.36, leafType: 'laurelSpray', leafColor: C(0.25, 0.35, 0.5, 2.1), ...p }) },
  indianHawthorn: { kind: 'landscape', fn: (r, p) => bedding(r, p, { radius: 0.6, height: 0.75, cards: 170, card: 0.34, leaf: 'broadSpray', leafColor: C(0.32, 0.35, 0.36, 2.0), flower: 'tinyFlowers', flowerCount: 45, flowerSize: 0.2, bloom: new THREE.Color(1.12, 1.0, 1.02), top: 0.8 }) },
  loropetalum: { kind: 'landscape', fn: (r, p) => bedding(r, p, { radius: 0.75, height: 1.0, cards: 210, card: 0.32, leaf: 'smallSpray', leafColor: C(0.27, 0.3, 0.45, 2.0), flower: 'tinyFlowers', flowerCount: 40, flowerSize: 0.22, bloom: new THREE.Color(1.12, 1.1, 0.95), top: 0.5 }) },
  gardenia: { kind: 'landscape', fn: (r, p) => bedding(r, p, { radius: 0.6, height: 0.9, cards: 190, card: 0.34, leaf: 'laurelSpray', leafColor: C(0.32, 0.45, 0.34, 2.1), flower: 'bloom', flowerCount: 26, flowerSize: 0.22, bloom: WHITE, top: 0.5 }) },
  camellia: { kind: 'landscape', fn: (r, p) => addBlooms(r, fractalTree(r, { height: 2.6, trunkRadius: 0.045, depth: 3, children: [3, 4], spread: 0.6, lengthRatio: 0.72, gnarl: 0.12, tropism: 0.09, leafType: 'laurelSpray', leafSize: 0.5, leafDensity: 5, crownStart: 0.08, trunkFrac: 0.3, sway: 0.2, leafColor: C(0.33, 0.5, 0.3, 2.0), ...p }), { type: 'bloom', count: p.blooms ?? 45, size: 0.26, color: col(p.bloomColor, new THREE.Color(1.15, 0.5, 0.62)) }) },
  azalea: { kind: 'landscape', fn: (r, p) => bedding(r, p, { radius: 0.65, height: 0.85, cards: 170, card: 0.3, leaf: 'smallSpray', leafColor: C(0.27, 0.3, 0.42, 2.0), flower: 'trumpet', flowerCount: 70, flowerSize: 0.26, bloom: new THREE.Color(1.2, 0.45, 0.78), top: 0.55 }) },
  nandina: { kind: 'landscape', fn: (r, p) => {
    const res = multiStem(r, { stems: 8, splay: 0.22, height: 1.3, trunkRadius: 0.01, depth: 1, children: [3, 4], spread: 0.55, lengthRatio: 0.55, gnarl: 0.05, tropism: 0.06, leafType: 'laurelSpray', leafSize: 0.3, leafDensity: 7, crownStart: 0.35, trunkFrac: 0.6, sway: 0.3, barkColor: hsl(0.08, 0.3, 0.55), leafColor: C(0.12, 0.35, 0.45, 2.0), ...p });
    return addBlooms(r, res, { type: 'tinyFlowers', count: p.berries ?? 12, size: 0.16, color: new THREE.Color(1.15, 0.15, 0.1), top: 0.7 });
  } },
  spirea: { kind: 'landscape', fn: (r, p) => bedding(r, p, { radius: 0.6, height: 0.7, cards: 170, card: 0.28, leaf: 'smallSpray', leafColor: C(0.22, 0.45, 0.55, 2.0), flower: 'tinyFlowers', flowerCount: 40, flowerSize: 0.2, bloom: new THREE.Color(1.2, 0.72, 0.9), top: 0.8 }) },
  sweetViburnum: { kind: 'landscape', fn: (r, p) => addBlooms(r, multiStem(r, { stems: 4, splay: 0.22, height: 3.2, trunkRadius: 0.04, depth: 3, children: [3, 4], spread: 0.65, lengthRatio: 0.72, gnarl: 0.1, tropism: 0.08, leafType: 'laurelSpray', leafSize: 0.6, leafDensity: 5, crownStart: 0.08, trunkFrac: 0.3, sway: 0.2, leafColor: C(0.3, 0.45, 0.4, 2.1), ...p }), { type: 'tinyFlowers', count: p.blooms ?? 30, size: 0.3, color: WHITE, top: 0.8 }) },
  waxMyrtle: { kind: 'landscape', fn: (r, p) => multiStem(r, { stems: 4, splay: 0.38, height: 4.5, trunkRadius: 0.05, depth: 3, children: [3, 4], spread: 0.75, lengthRatio: 0.72, gnarl: 0.14, tropism: 0.04, leafType: 'laurelSpray', leafSize: 0.48, leafDensity: 5, crownStart: 0.3, trunkFrac: 0.38, sway: 0.3, barkColor: hsl(0.1, 0.06, 0.82), leafColor: C(0.22, 0.3, 0.45, 2.0), ...p }) },
  hydrangeaMophead: { kind: 'landscape', fn: (r, p) => SPECIES.hydrangea.fn(r, p) },
  dwarfWhiteRose: { kind: 'landscape', fn: (r, p) => bedding(r, p, { radius: 0.35, height: 0.55, cards: 110, card: 0.24, leaf: 'broadSpray', leafColor: C(0.3, 0.35, 0.4, 2.0), flower: 'bloom', flowerCount: 30, flowerSize: 0.16, bloom: WHITE, top: 0.75 }) },
  // ================================================================== perennials, groundcovers, grasses
  agapanthus: { kind: 'landscape', fn: (r, p) => spikes(r, rosette(r, { count: 18, leafType: 'blade', wide: 2.2, len: [0.45, 0.6], elevation: [0.45, 1.25], droop: 1.1, fold: 0.25, segL: 5, spread: 0.06, sway: 0.15, leafColor: C(0.3, 0.35, 0.42, 2.0), ...p }),
    { count: p.stalks ?? 5, spread: 0.06, lean: 0.18, height: 0.85, stem: 0.005, type: 'umbel', size: 0.24, sink: 0.62, color: col(p.bloomColor, new THREE.Color(0.62, 0.8, 1.35)) }) },
  alyssum: { kind: 'landscape', fn: (r, p) => bedding(r, p, { radius: 0.24, height: 0.12, cards: 30, card: 0.12, leaf: 'smallSpray', leafColor: C(0.28, 0.3, 0.45, 2.0), flower: 'tinyFlowers', flowerCount: 34, flowerSize: 0.14, bloom: WHITE, top: 0.95 }) },
  waxBegonia: { kind: 'landscape', fn: (r, p) => bedding(r, p, { radius: 0.18, height: 0.22, cards: 30, card: 0.13, leaf: 'broadSpray', leafColor: p.bronze ? C(0.02, 0.35, 0.32, 2.0) : C(0.3, 0.45, 0.42, 2.0), flower: 'vinca', flowerCount: 14, flowerSize: 0.12, bloom: new THREE.Color(1.2, 0.55, 0.7), top: 0.9 }) },
  dianthus: { kind: 'landscape', fn: (r, p) => {
    const g = grassClump(r, { blades: 40, height: 0.14, spread: 0.1, segL: 3, droop: 1.0, wide: 1.6, color: C(0.45, 0.18, 0.5, 2.0) });
    return spikes(r, g, { count: p.flowers ?? 7, spread: 0.08, lean: 0.35, height: 0.22, type: 'dianthus', size: 0.12, color: col(p.bloomColor, new THREE.Color(1.2, 0.62, 0.8)) });
  } },
  flaxLily: { kind: 'landscape', fn: (r, p) => grassClump(r, { blades: 26, height: 0.6, spread: 0.08, segL: 5, droop: 0.9, wide: 2.6, fold: 0.25, color: p.variegated ? new THREE.Color(1.25, 1.3, 1.0) : C(0.3, 0.3, 0.42, 2.0), plumes: 3, plumeType: 'starCluster', plumeColor: new THREE.Color(0.5, 0.6, 1.3), plumeLen: 0.16, plumeHeight: [1.0, 1.2], plumeFold: 0, stalkColor: hsl(0.3, 0.3, 0.35), plumeCross: 2, ...p }) },
  whiteGaura: { kind: 'landscape', fn: (r, p) => {
    const base = shapedVolume(r, { shape: 'dome', radius: 0.25, height: 0.25, cards: 40, cardSize: 0.16, leafType: 'laurelSpray', leafColor: C(0.28, 0.3, 0.42, 2.0) });
    return spikes(r, base, { count: p.wands ?? 16, spread: 0.12, lean: 0.55, arch: 0.6, height: 0.75, stem: 0.0025, stemColor: hsl(0.02, 0.25, 0.42), type: 'vinca', size: 0.18, sink: 0.6, color: col(p.bloomColor, WHITE) });
  } },
  liriope: { kind: 'landscape', fn: (r, p) => grassClump(r, { blades: 46, height: 0.36, spread: 0.1, segL: 4, droop: 1.3, wide: 1.8, fold: 0.2, color: p.variegated ? new THREE.Color(1.3, 1.3, 0.95) : C(0.33, 0.35, 0.3, 2.0), plumes: 6, plumeType: 'salvia', plumeColor: col(p.bloomColor, new THREE.Color(0.85, 0.6, 1.25)), plumeLen: 0.14, plumeHeight: [0.9, 1.1], plumeFold: 0, plumeCross: 2, stalkColor: hsl(0.75, 0.25, 0.35), ...p }) },
  sedge: { kind: 'landscape', fn: (r, p) => grassClump(r, { blades: 70, height: 0.32, spread: 0.08, segL: 4, droop: 1.7, wide: 0.9, color: p.variegated === false ? C(0.25, 0.4, 0.45, 2.0) : new THREE.Color(1.2, 1.25, 0.7), ...p }) },
  fountainGrass: { kind: 'landscape', fn: (r, p) => grassClump(r, { wide: 0.7, blades: 110, height: 0.95, spread: 0.12, segL: 5, droop: 1.6, color: C(0.2, 0.3, 0.45, 2.0), plumes: 14, plumeType: 'salvia', plumeFold: 0, plumeLen: 0.26, plumeLean: 0.8, plumeArch: 1.0, plumeHeight: [0.95, 1.25], plumeColor: col(p.plumeColor, new THREE.Color(1.3, 1.1, 0.8)), plumeCross: 2, ...p }) },
  dwarfFountainGrass: { kind: 'landscape', fn: (r, p) => grassClump(r, { wide: 0.7, blades: 80, height: 0.5, spread: 0.08, segL: 4, droop: 1.6, color: C(0.2, 0.3, 0.45, 2.0), plumes: 10, plumeType: 'salvia', plumeFold: 0, plumeLen: 0.16, plumeLean: 0.8, plumeArch: 1.0, plumeHeight: [0.95, 1.2], plumeColor: col(p.plumeColor, new THREE.Color(1.3, 1.18, 0.8)), plumeCross: 2, ...p }) },
  understoryFern: { kind: 'landscape', fn: (r, p) => rosette(r, { count: 11, leafType: 'fern', len: [0.45, 0.7], elevation: [0.25, 1.1], droop: 1.4, fold: 0.25, twist: 0.3, segL: 7, sway: 0.2, ao: 0.45, volumeNormals: true, leafColor: C(0.3, 0.3, 0.4, 2.0), ...p }) },
  foxtailFern: { kind: 'landscape', fn: (r, p) => {
    const res = { leaf: new MeshBuilder(), height: 0.6, radius: 0.5 };
    const n = p.fronds ?? 13;
    for (let i = 0; i < n; i++) { // plume-like tapering fronds: crossed needle cards stacked along an arching stem
      const a = i * 2.4 + r.float(-0.3, 0.3), elev = lerp(0.75, 1.5, i / n) + r.float(-0.1, 0.1), L = r.float(0.5, 0.75);
      const out = V3(Math.cos(a), 0, Math.sin(a));
      const pts = polyCurve(out.clone().multiplyScalar(0.03), V3(out.x * Math.cos(elev), Math.sin(elev), out.z * Math.cos(elev)), L, 6, (d) => d.add(V3(0, -0.03, 0)).normalize());
      for (let k = 0; k < 5; k++) {
        const q = alongCurve(pts, k / 5), q1 = alongCurve(pts, (k + 1) / 5), td = V3().subVectors(q1, q).normalize();
        for (let c = 0; c < 3; c++) addLeaf(res.leaf, leafMatrix(q, td, V3(Math.cos(a + c * 1.05), 0.2, Math.sin(a + c * 1.05)), c * Math.PI / 3, 1), {
          type: 'needles', len: L * 0.34 * lerp(1, 0.6, k / 5), wide: lerp(2.2, 1.1, k / 5), fold: 0.5, droop: 0.15, segL: 2, segW: 2, color: tintC(C(0.27, 0.5, 0.45, 2.2), r), ao: lerp(0.6, 1, k / 5),
          wind: [q.y * 0.1, q.y * 0.14], flutter: 0.4, phase: r.float(), normalCenter: V3(0, 0.1, 0), normalBlend: 0.5, normalUp: 0.4,
        });
      }
    }
    return res;
  } },
  dracaena: { kind: 'landscape', fn: potted((r, p, b, o) => { // Dracaena marginata: slender canes topped with blade tufts
    const canes = p.canes ?? r.int(2, 4); let H = 0;
    for (let i = 0; i < canes; i++) {
      const h = (p.height ?? 1.5) * r.float(0.55, 1.0), a = r.float(0, 6.28), lean = r.float(0.05, 0.3);
      const pts = polyCurve(o.clone().add(V3(Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03)), V3(Math.cos(a) * lean, 1, Math.sin(a) * lean), h, 10, (d, t) => d.add(V3(r.gauss() * 0.06, 0.04, r.gauss() * 0.06)).normalize());
      addTube(b.bark, pts, pts.map((_, k) => 0.018 * lerp(1, 0.75, k / 10)), { radial: 6, uvMode: 'bark', color: hsl(0.08, 0.15, 0.75), winds: pts.map((q) => (q.y - o.y) * 0.02), capEnd: true });
      rosette(r, { count: 26, leafType: 'blade', wide: 1.3, len: [0.32, 0.42], elevation: [-0.2, 1.4], droop: 0.7, fold: 0.15, segL: 4, sway: 0.06, spread: 0.01, leafColor: new THREE.Color(1.0, 0.95, 0.9), stemColor: hsl(0.95, 0.4, 0.4) }, b, pts[pts.length - 1].clone().add(V3(0, -0.03, 0)));
      H = Math.max(H, h);
    }
    return { height: H + 0.25, radius: 0.45 };
  }, { style: null, R: 0.16, H: 0.3 }) },
  salvia: { kind: 'landscape', fn: (r, p) => spikes(r, shapedVolume(r, { shape: 'dome', radius: 0.25, height: 0.22, cards: 45, cardSize: 0.16, leafType: 'broadSpray', leafColor: C(0.3, 0.3, 0.42, 2.0) }),
    { count: p.spikes ?? 14, spread: 0.16, lean: 0.25, height: 0.45, type: 'salvia', size: 0.2, cross: 1, color: col(p.bloomColor, new THREE.Color(0.85, 0.72, 1.3)) }) },
  verbena: { kind: 'landscape', fn: (r, p) => bedding(r, p, { radius: 0.4, height: 0.22, cards: 60, card: 0.18, leaf: 'smallSpray', leafColor: C(0.28, 0.35, 0.4, 2.0), flower: 'starCluster', flowerCount: 22, flowerSize: 0.2, bloom: new THREE.Color(0.95, 0.62, 1.3), top: 0.9 }) },
  whitePentas: { kind: 'landscape', fn: (r, p) => bedding(r, p, { radius: 0.28, height: 0.4, cards: 55, card: 0.2, leaf: 'broadSpray', leafColor: C(0.3, 0.35, 0.42, 2.0), flower: 'starCluster', flowerCount: 16, flowerSize: 0.2, bloom: WHITE, top: 0.9 }) },
  whitePetunia: { kind: 'landscape', fn: (r, p) => bedding(r, p, { radius: 0.3, height: 0.22, cards: 45, card: 0.17, leaf: 'broadSpray', leafColor: C(0.25, 0.35, 0.45, 2.0), flower: 'trumpet', flowerCount: 20, flowerSize: 0.2, bloom: WHITE, top: 0.85 }) },
  whiteVinca: { kind: 'landscape', fn: (r, p) => bedding(r, p, { radius: 0.24, height: 0.28, cards: 45, card: 0.16, leaf: 'laurelSpray', leafColor: C(0.32, 0.45, 0.35, 2.0), flower: 'vinca', flowerCount: 16, flowerSize: 0.15, bloom: WHITE, top: 0.85 }) },
  // ================================================================== palms
  pygmyPalm: { kind: 'landscape', fn: (r, p) => palm(r, { height: 1.9, fronds: 20, frondLen: 0.85, lean: 0.12, coconuts: 0, ...p }) },
  palmetto: { kind: 'landscape', fn: (r, p) => rosette(r, { count: 11, leafType: 'fanPalm', len: [0.7, 0.95], petiole: [0.5, 1.0], stemRadius: 0.012, stemArc: 0.25, elevation: [0.75, 1.35], droop: 0.25, fold: 0.35, bladeMaxPitch: 0.95, segL: 4, segW: 4, sway: 0.1, spread: 0.08, stemColor: hsl(0.2, 0.3, 0.4), leafColor: C(0.35, 0.25, 0.45, 2.1), ...p }) },
  // ================================================================== trees
  liveOak: { kind: 'landscape', fn: (r, p) => fractalTree(r, { height: 9, trunkRadius: 0.5, depth: 4, children: [3, 4], spread: 1.1, lengthRatio: 0.78, gnarl: 0.14, tropism: 0.0, leafType: 'smallSpray', leafSize: 1.35, leafDensity: 5, crownStart: 0.7, trunkFrac: 0.34, roots: 6, sway: 0.25, barkColor: hsl(0.08, 0.12, 0.6), leafColor: C(0.28, 0.28, 0.35, 2.0), ...p }) },
  shadeOak: { kind: 'landscape', fn: (r, p) => fractalTree(r, { height: 15, trunkRadius: 0.42, depth: 4, children: [3, 4], spread: 0.78, lengthRatio: 0.64, gnarl: 0.09, tropism: 0.03, leafType: 'broadSpray', leafSize: 1.7, leafDensity: 6, crownStart: 0.4, trunkFrac: 0.4, roots: 5, barkColor: hsl(0.08, 0.15, 0.7), leafColor: C(0.25, 0.3, 0.42, 2.0), ...p }) },
  shadeTree: { kind: 'landscape', fn: (r, p) => { // mixed mature deciduous: each seed picks an oak / maple / elm-vase / linden form
    const forms = [
      { height: 13, trunkRadius: 0.36, spread: 0.75, lengthRatio: 0.64, tropism: 0.03, leafType: 'broadSpray', leafColor: C(0.25, 0.3, 0.42, 2.0), trunkFrac: 0.4 },
      { height: 11, trunkRadius: 0.3, spread: 0.6, lengthRatio: 0.7, tropism: 0.06, leafType: 'mapleSpray', leafColor: C(0.22, 0.35, 0.45, 2.0), trunkFrac: 0.38 },
      { height: 14, trunkRadius: 0.32, spread: 0.45, lengthRatio: 0.78, tropism: 0.1, leafType: 'laurelSpray', leafColor: C(0.24, 0.35, 0.42, 2.0), trunkFrac: 0.3, children: [2, 3] },
      { height: 12, trunkRadius: 0.32, spread: 0.7, lengthRatio: 0.62, tropism: 0.08, leafType: 'ivySpray', leafColor: C(0.25, 0.4, 0.45, 2.0), trunkFrac: 0.45, leader: true },
    ];
    const f = forms[p.form ?? r.int(0, forms.length - 1)];
    return fractalTree(r, { depth: 4, children: [3, 4], gnarl: 0.08, leafSize: 1.6, leafDensity: 6, crownStart: 0.42, roots: 4, barkColor: hsl(0.08, 0.15, 0.7), ...f, ...p });
  } },
  // ================================================================== turf (kind 'turf' — feed to kit.grassField)
  turfBermuda: turf({ blades: 60, height: 0.06, spread: 0.2, wide: 0.7, color: C(0.24, 0.5, 0.4, 2.1) }),
  turfStAugustine: turf({ blades: 26, height: 0.1, spread: 0.2, wide: 2.2, droop: 0.6, color: C(0.3, 0.4, 0.38, 2.0) }),
  turfFescue: turf({ blades: 36, height: 0.12, spread: 0.18, wide: 1.2, droop: 0.5, color: C(0.29, 0.38, 0.33, 2.0) }),
  turfZoysia: turf({ blades: 70, height: 0.05, spread: 0.2, wide: 0.85, droop: 0.25, color: C(0.27, 0.45, 0.4, 2.0) }),
  // ================================================================== Christmas firs (kind 'holiday'): { decorated: true, pot: 'basket' }
  christmasTreeSmall: christmas(1.2),
  christmasTreeMedium: christmas(2.1),
  christmasTreeTall: christmas(3.2),
};
Object.assign(SPECIES, L);
export const LANDSCAPE_SPECIES = Object.keys(L);

// growth habit used by seasons (applySeason): deciduous plants colour and drop leaves, herbaceous go dormant
for (const n of ['oak', 'maple', 'japaneseMaple', 'floweringBush', 'hydrangea', 'hydrangeaMophead', 'roseBush', 'shadeOak', 'shadeTree', 'spirea', 'bush', 'wallCreeper'])
  if (SPECIES[n]) SPECIES[n].habit = 'deciduous';
for (const n of ['grass', 'ornamentalGrass', 'wildflowers', 'hosta', 'fern', 'lavender', 'agapanthus', 'alyssum', 'waxBegonia', 'dianthus', 'whiteGaura', 'salvia', 'verbena', 'whitePentas', 'whitePetunia', 'whiteVinca', 'fountainGrass', 'dwarfFountainGrass', 'understoryFern', 'banana'])
  if (SPECIES[n]) SPECIES[n].habit = 'herbaceous';
