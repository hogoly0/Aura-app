// vines.js — the five growth habits of vining plants, each with options (kind 'vine'):
//   vine          twining vine spiralling up a support (obelisk | post | none)       e.g. jasmine, clematis, wisteria
//   climber       climber on a trellis / fence panel, leaves face the viewer (+Z)     e.g. clematis, climbing rose
//   wallCreeper   self-clinging creeper covering a wall patch (Boston ivy, autumn red) — plus existing wallIvy
//   groundCreeper ground-hugging mat of rooting stems                                 e.g. creeping jenny, vinca minor
//   runner        rosettes that send out stolons with daughter plantlets + berries   e.g. strawberry, ajuga
//   trailing*     trailers spilling from hanging basket / window box / tall planter   e.g. ivy, petunia, sweet-potato vine
// Common options: leafType, leafColor, flowerType, bloomColor, flowerChance, density
import * as THREE from 'three';
import { MeshBuilder, hsl, lerp } from './core.js';
import { SPECIES, addLeaf, addTube, addLathe, addPot, potInnerRadius, leafMatrix, polyCurve, tintC, vineTrails, wallClimber, shapedVolume } from './plants.js';
import { addBox, addRod, addTopDressing } from './props.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0);
const BUILDERS = () => ({ leaf: new MeshBuilder(), bark: new MeshBuilder(), pot: new MeshBuilder(), glaze: new MeshBuilder() });
const col = (v, f) => (v == null ? f : v.isColor ? v : new THREE.Color(v));
const STEM = hsl(0.22, 0.4, 0.35);

/** Leaves (and flowers) along a stem polyline. face: fixed facing vector (wall/trellis) or null = outward/up. */
function dressStem(r, b, pts, o, face = null) {
  const step = o.leafStep ?? 2;
  for (let k = 1; k < pts.length; k += step) {
    const q = pts[k], tang = V3().subVectors(pts[Math.min(pts.length - 1, k + 1)], pts[k - 1]).normalize();
    const side = V3().crossVectors(tang, face || UP); if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize().multiplyScalar(k % 4 < 2 ? 1 : -1);
    const ld = side.clone().add(face ? face.clone().multiplyScalar(0.6) : V3(0, 0.4, 0)).add(tang.clone().multiplyScalar(0.3)).normalize();
    const w = o.windAt ? o.windAt(q) : 0.02;
    addLeaf(b.leaf, leafMatrix(q, ld, face || UP, r.float(-0.5, 0.5), 1), {
      type: o.leafType ?? 'ivySpray', len: (o.leafSize ?? 0.2) * r.float(0.75, 1.2), fold: 0.15, droop: r.float(0.2, 0.6), segL: 2, segW: 2,
      color: tintC(col(o.leafColor, new THREE.Color(1, 1, 1)), r, 0.08), ao: r.float(0.75, 1), wind: [w, w + 0.02], flutter: 0.7, phase: r.float(),
      normalCenter: face ? q.clone().addScaledVector(face, -0.5) : null, normalBlend: 0.5,
    });
    if (o.flowerType && r.chance(o.flowerChance ?? 0.25)) {
      const fd = (face ? face.clone() : ld.clone()).add(V3(r.gauss() * 0.3, 0.4, r.gauss() * 0.3)).normalize();
      addLeaf(b.leaf, leafMatrix(q.clone().addScaledVector(fd, -0.02), fd, UP, r.float(-1, 1), 1), {
        type: o.flowerType, len: (o.flowerSize ?? 0.16) * r.float(0.8, 1.2), fold: 0, droop: 0.1, segL: 1, segW: 2, color: col(o.bloomColor, new THREE.Color(1, 1, 1)), ao: 1,
        wind: [w, w + 0.02], flutter: 0.5, phase: r.float(),
      });
    }
  }
}

function trellisPanel(b, r, W, H, color) {
  const t = 0.022, c = col(color, hsl(0.1, 0.08, 0.92));
  for (const x of [-W / 2, W / 2]) addBox(b.pot, V3(x, H / 2, 0), V3(0.045, H, 0.045), c);
  addBox(b.pot, V3(0, H, 0), V3(W + 0.05, 0.045, 0.045), c);
  const n = Math.round(W / 0.2), m = Math.round(H / 0.2);
  for (let i = 1; i < n; i++) addBox(b.pot, V3(-W / 2 + i * W / n, H / 2, 0.01), V3(t, H, 0.012), c);
  for (let j = 1; j < m; j++) addBox(b.pot, V3(0, j * H / m, -0.004), V3(W, t, 0.012), c);
}
function obelisk(b, H, R, color) {
  const c = col(color, hsl(0.6, 0.05, 0.12));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; addRod(b.glaze, V3(Math.cos(a) * R, 0, Math.sin(a) * R), V3(Math.cos(a) * R * 0.08, H, Math.sin(a) * R * 0.08), 0.008, c); }
  for (let k = 1; k < 5; k++) { const y = k / 5 * H * 0.9, rr = R * (1 - y / H) + R * 0.08 * y / H; addLathe(b.glaze, [[rr - 0.006, y], [rr + 0.006, y], [rr + 0.006, y + 0.01], [rr - 0.006, y + 0.01]], { segments: 24, color: c }); }
  addLathe(b.glaze, [[1e-4, H - 0.01], [0.03, H + 0.02], [1e-4, H + 0.08]], { segments: 10, color: c });
}

const VINES = {
  vine: { kind: 'vine', fn: (r, p) => { // twining stems spiral around an obelisk / post
    const b = BUILDERS(), H = p.height ?? 1.9, R = p.supportRadius ?? 0.28, support = p.support ?? 'obelisk';
    if (support === 'obelisk') obelisk(b, H, R, p.supportColor);
    else if (support === 'post') addBox(b.pot, V3(0, H / 2, 0), V3(0.09, H, 0.09), col(p.supportColor, hsl(0.08, 0.3, 0.45)));
    const stems = p.stems ?? 4;
    for (let s = 0; s < stems; s++) {
      const pts = [], turns = r.float(1.6, 2.6) * (r.chance(0.5) ? 1 : -1), a0 = r.float(0, 6.28), h = H * r.float(0.8, 1.02);
      for (let k = 0; k <= 40; k++) { const t = k / 40, y = t * h, rr = support === 'obelisk' ? R * (1 - y / H) + 0.05 : (support === 'post' ? 0.07 : R * 0.6 * (1 - t * 0.5)), a = a0 + turns * t * 6.283; pts.push(V3(Math.cos(a) * rr + r.gauss() * 0.01, y, Math.sin(a) * rr + r.gauss() * 0.01)); }
      addTube(b.leaf, pts, pts.map(() => 0.004), { radial: 4, uvMode: 'solid', color: STEM, winds: pts.map((q) => 0.01 + q.y * 0.01) });
      dressStem(r, b, pts, { leafType: 'laurelSpray', leafSize: 0.2, flowerType: 'vinca', flowerChance: 0.3, bloomColor: new THREE.Color(1.1, 1.1, 1.05), windAt: (q) => 0.01 + q.y * 0.012, ...p });
    }
    return { ...b, height: H, radius: R + 0.25 };
  } },
  climber: { kind: 'vine', fn: (r, p) => { // trellis panel climber, viewed from +Z
    const b = BUILDERS(), W = p.width ?? 1.2, H = p.height ?? 2.0, face = V3(0, 0, 1);
    if ((p.support ?? 'trellis') === 'trellis') trellisPanel(b, r, W, H, p.supportColor);
    const stems = p.stems ?? 6;
    for (let s = 0; s < stems; s++) {
      let x = r.float(-W / 4, W / 4), dx = r.float(-0.4, 0.4); const pts = [], h = H * r.float(0.75, 1.0);
      for (let k = 0; k <= 30; k++) { const y = k / 30 * h; dx = THREE.MathUtils.clamp(dx + r.gauss() * 0.25, -0.8, 0.8); x = THREE.MathUtils.clamp(x + dx * h / 30 * 0.6, -W / 2 + 0.05, W / 2 - 0.05); pts.push(V3(x, y, 0.04 + r.float(0, 0.03))); }
      addTube(b.leaf, pts, pts.map((_, k) => lerp(0.007, 0.003, k / 30)), { radial: 4, uvMode: 'solid', color: hsl(0.12, 0.3, 0.32) });
      dressStem(r, b, pts, { leafType: 'broadSpray', leafSize: 0.22, flowerType: 'bloom', flowerChance: 0.3, flowerSize: 0.2, bloomColor: new THREE.Color(0.95, 0.7, 1.25), windAt: () => 0.015, ...p }, face);
    }
    return { ...b, height: H, radius: W / 2 + 0.1 };
  } },
  wallCreeper: { kind: 'vine', fn: (r, p) => wallClimber(r, { width: 2.4, height: 3.0, leafType: p.autumn ? 'mapleRed' : 'mapleSpray', cardSize: 0.3, ...p }) },
  groundCreeper: { kind: 'vine', fn: (r, p) => { // rooting stems radiating along the ground, tiny round leaves
    const b = BUILDERS(), R = p.radius ?? 0.7, n = p.stems ?? 20;
    for (let s = 0; s < n; s++) {
      const a = s / n * 6.283 + r.float(-0.2, 0.2), L = R * r.float(0.5, 1.0), pts = [];
      let d = V3(Math.cos(a), 0, Math.sin(a)), q = V3(0, 0.02, 0);
      for (let k = 0; k <= 20; k++) { pts.push(q.clone()); d.add(V3(r.gauss() * 0.25, 0, r.gauss() * 0.25)).setY(0).normalize(); q = q.clone().addScaledVector(d, L / 20); q.y = 0.012 + 0.01 * Math.sin(k * 1.3); }
      addTube(b.leaf, pts, pts.map(() => 0.0025), { radial: 3, uvMode: 'solid', color: STEM });
      for (let k = 1; k < pts.length; k++) for (const sd of [-1, 1]) {
        const tg = V3().subVectors(pts[k], pts[k - 1]).normalize(), side = V3().crossVectors(tg, UP).multiplyScalar(sd);
        addLeaf(b.leaf, leafMatrix(pts[k], side.add(V3(0, 0.35, 0)).normalize(), UP, r.float(-0.3, 0.3), 1), {
          type: p.leafType ?? 'pothos', len: (p.leafSize ?? 0.05) * r.float(0.8, 1.2), fold: 0.1, droop: 0.2, segL: 2, segW: 2, color: tintC(col(p.leafColor, new THREE.Color(1.35, 1.45, 0.75)), r, 0.08), ao: r.float(0.7, 1), wind: [0.003, 0.006], flutter: 0.3, phase: r.float(),
        });
      }
      if (p.flowerType) for (let k = 3; k < pts.length; k += 5) addLeaf(b.leaf, leafMatrix(pts[k].clone().add(V3(0, 0.01, 0)), V3(r.gauss() * 0.3, 1, r.gauss() * 0.3).normalize(), V3(1, 0, 0), r.float(0, 6), 1), {
        type: p.flowerType, len: p.flowerSize ?? 0.06, fold: 0, droop: 0, segL: 1, segW: 2, color: col(p.bloomColor, new THREE.Color(1.2, 1.1, 0.4)), wind: [0.003, 0.006],
      });
    }
    return { ...b, height: 0.05, radius: R };
  } },
  runner: { kind: 'vine', fn: (r, p) => { // strawberry-style: mother rosette, stolons, daughter plantlets, flowers, berries
    const b = BUILDERS();
    const plantlet = (o, scale, nLeaves) => {
      for (let i = 0; i < nLeaves; i++) {
        const a = i * 2.4 + r.float(-0.3, 0.3), out = V3(Math.cos(a), 0, Math.sin(a)), pl = r.float(0.1, 0.17) * scale;
        const pts = polyCurve(o, out.clone().multiplyScalar(0.45).add(UP).normalize(), pl, 5, (d) => d.lerp(out, 0.12).normalize());
        addTube(b.leaf, pts, pts.map(() => 0.0025 * scale), { radial: 3, uvMode: 'solid', color: hsl(0.2, 0.4, 0.4), winds: pts.map((q) => (q.y - o.y) * 0.08) });
        const tip = pts[pts.length - 1];
        for (let k = -1; k <= 1; k++) { // trifoliate: three leaflets fanned at the petiole tip
          const dir = out.clone().applyAxisAngle(UP, k * 0.75).add(V3(0, 0.15, 0)).normalize();
          addLeaf(b.leaf, leafMatrix(tip, dir, UP, 0, 1), { type: p.leafType ?? 'broad', len: 0.06 * scale * r.float(0.85, 1.1), fold: 0.25, droop: 0.4, segL: 3, segW: 2, color: tintC(col(p.leafColor, new THREE.Color(1, 1.05, 0.9)), r), ao: 0.95, wind: [0.01, 0.02], flutter: 0.5, phase: r.float() });
        }
      }
    };
    plantlet(V3(), 1, p.leaves ?? 9);
    const runners = p.runners ?? r.int(2, 4);
    for (let s = 0; s < runners; s++) {
      const a = r.float(0, 6.28), L = r.float(0.35, 0.7), out = V3(Math.cos(a), 0, Math.sin(a)), pts = [];
      for (let k = 0; k <= 14; k++) { const t = k / 14; pts.push(out.clone().multiplyScalar(0.05 + t * L).add(V3(r.gauss() * 0.01, 0.06 * Math.sin(Math.PI * Math.min(1, t * 1.6)) * (1 - t) + 0.005, r.gauss() * 0.01))); }
      addTube(b.leaf, pts, pts.map(() => 0.002), { radial: 3, uvMode: 'solid', color: hsl(0.98, 0.35, 0.4) });
      plantlet(pts[pts.length - 1], 0.55, 4);
      if (r.chance(0.5)) plantlet(pts[7], 0.35, 3);
    }
    for (let i = 0; i < (p.flowers ?? 4); i++) { const a = r.float(0, 6.28), q = V3(Math.cos(a) * 0.08, 0.12, Math.sin(a) * 0.08); for (let k = 0; k < 2; k++) addLeaf(b.leaf, leafMatrix(q, V3(0, 1, 0), V3(Math.cos(a + k * 1.57), 0, Math.sin(a + k * 1.57)), 0, 1), { type: p.flowerType ?? 'vinca', len: 0.05, fold: 0, droop: 0, segL: 1, segW: 2, color: col(p.bloomColor, new THREE.Color(1.1, 1.1, 1.05)), wind: [0.01, 0.02] }); }
    for (let i = 0; i < (p.berries ?? 5); i++) { // red strawberries (glossy), hanging low
      const a = r.float(0, 6.28), rr = r.float(0.06, 0.14), s = r.float(0.012, 0.018), red = r.chance(0.75);
      addLathe(b.glaze, [[1e-4, -s * 1.3], [s * 0.6, -s * 0.9], [s, 0], [s * 0.95, s * 0.5], [s * 0.4, s * 0.8], [1e-4, s * 0.85]], { segments: 10, color: red ? hsl(0.99, 0.8, 0.42) : hsl(0.2, 0.5, 0.6), transform: new THREE.Matrix4().makeTranslation(Math.cos(a) * rr, s * 1.4, Math.sin(a) * rr) });
    }
    return { ...b, height: 0.2, radius: 0.8 };
  } },
  trailingBasket: { kind: 'vine', fn: (r, p) => { // hanging basket: mounded centre + trailing stems, hung from 3 chains
    const b = BUILDERS(), R = p.potRadius ?? 0.17, Hp = p.potHeight ?? 0.16, hang = p.hangHeight ?? 1.9;
    const t = BUILDERS(); const soil = addPot(t, r, p.pot ?? 'basket', R, Hp); addTopDressing(t, r, 'moss', potInnerRadius(p.pot ?? 'basket', R, Hp), soil);
    const M = new THREE.Matrix4().makeTranslation(0, hang, 0); for (const k of Object.keys(b)) b[k].append(t[k], M);
    const o = V3(0, hang + soil, 0), hook = V3(0, hang + 0.55, 0);
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; addRod(b.glaze, V3(Math.cos(a) * R, hang + Hp, Math.sin(a) * R), hook, 0.002, hsl(0.6, 0.05, 0.2), 3); }
    trailInto(r, b, o, R, p, [0, 6.283]);
    return { ...b, height: hang + 0.6, radius: R + 0.4 };
  } },
  trailingWindowBox: { kind: 'vine', fn: (r, p) => { // rectangular box; trailers spill over the front edge (+Z)
    const b = BUILDERS(), W = p.width ?? 0.9, D = 0.22, H = 0.2, mount = p.mountHeight ?? 0;
    const c = col(p.boxColor, hsl(0.1, 0.06, 0.92)), M = new THREE.Matrix4().makeTranslation(0, mount, 0);
    addBox(b.pot, V3(0, mount + H / 2, D / 2), V3(W, H, 0.02), c); addBox(b.pot, V3(0, mount + H / 2, -D / 2), V3(W, H, 0.02), c);
    addBox(b.pot, V3(W / 2, mount + H / 2, 0), V3(0.02, H, D), c); addBox(b.pot, V3(-W / 2, mount + H / 2, 0), V3(0.02, H, D), c);
    addBox(b.pot, V3(0, mount + 0.01, 0), V3(W, 0.02, D), c); addBox(b.pot, V3(0, mount + H - 0.03, 0), V3(W - 0.04, 0.01, D - 0.04), hsl(0.07, 0.35, 0.1));
    const n = Math.round(W / 0.22);
    for (let i = 0; i < n; i++) trailInto(r, b, V3(-W / 2 + (i + 0.5) * W / n, mount + H - 0.02, D * 0.25), 0.06, { trails: 2, ...p, mound: (p.mound ?? 'whitePetunia') }, [0.2, Math.PI - 0.2], M);
    return { ...b, height: mount + H + 0.25, radius: W / 2 + 0.2 };
  } },
  trailingPlanter: { kind: 'vine', fn: (r, p) => { // tall planter with long trailing ivy / sweet-potato vine
    const b = BUILDERS(), R = p.potRadius ?? 0.2, Hp = p.potHeight ?? 0.55;
    const soil = addPot(b, r, p.pot ?? 'fiberstone', R, Hp);
    trailInto(r, b, V3(0, soil, 0), R, { trails: 14, leafScale: 0.95, trailLength: [0.5, 0.95], mound: p.mound ?? null, leafType: 'ivy', ...p }, [0, 6.283]);
    return { ...b, height: Hp + 0.3, radius: R + 0.3 };
  } },
};
/** trailing stems (+ optional mounded centre plant from any species name) from origin o */
function trailInto(r, b, o, rimR, p, arc) {
  vineTrails(r, { trails: p.trails ?? 9, length: p.trailLength ?? [0.35, 0.8], leafType: p.leafType ?? 'pothos', leafScale: p.leafScale ?? 0.6, leafColor: p.leafColor, flowerType: p.flowerType ?? (p.mound === undefined ? 'trumpet' : null), flowerColor: col(p.bloomColor, new THREE.Color(1.15, 0.55, 0.95)), flowerChance: p.flowerChance ?? 0.35, flowerSize: p.flowerSize ?? 0.09, arc }, b.leaf, o, rimR);
  const mound = p.mound === undefined ? 'whitePetunia' : p.mound;
  if (mound && SPECIES[mound]) {
    const m = SPECIES[mound].fn(r.fork(7), { bloomColor: p.bloomColor });
    const M = new THREE.Matrix4().makeTranslation(o.x, o.y - 0.02, o.z).multiply(new THREE.Matrix4().makeScale(0.8, 0.8, 0.8));
    for (const k of Object.keys(b)) if (m[k]) b[k].append(m[k], M);
  }
}
Object.assign(SPECIES, VINES);
export const VINE_SPECIES = Object.keys(VINES);
