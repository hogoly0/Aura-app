// bonsai.js — bonsai in the five classic size classes, each in a shallow footed rectangular pot.
// Anatomy: thick, fast-tapering trunk (style-driven line), exposed surface roots (nebari), branches that end in flat
// foliage pads (the defining bonsai silhouette), an apex pad, moss on the soil, optional wooden display stand.
//
// kit.create('bonsaiShohin', { params: { style: 'moyogi', leafType: 'scaleSpray', potColor: '#3d5a7a', stand: true } })
//   size:  mame (~12 cm) · shohin (~22 cm) · kifu (~40 cm) · chuhin (~65 cm) · omono (~110 cm)   (or height: metres)
//   style: chokkan (formal upright) · moyogi (informal upright) · fukinagashi (windswept) · hokidachi (broom) · kengai (cascade)
//   leafType: scaleSpray (juniper) · needles (pine) · smallSpray (ficus/elm) · mapleSpray / mapleRed (maple) · laurelSpray (olive)
//   pads, padScale, trunkScale, leafColor, barkColor, potColor, potShape ('rect' | 'oval'), stand, moss
import * as THREE from 'three';
import { MeshBuilder, hsl, lerp } from './core.js';
import { SPECIES, addLeaf, addTube, addLathe, leafMatrix, tintC } from './plants.js';
import { addBox } from './props.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0);
const C = (h, s, l, gain = 1) => hsl(h, s, l).multiplyScalar(gain);
const col = (v, fallback) => (v == null ? fallback : v.isColor ? v : new THREE.Color(v));

export const BONSAI_SIZES = { mame: 0.12, shohin: 0.22, kifu: 0.4, chuhin: 0.65, omono: 1.1 };
const PADS = { mame: 3, shohin: 5, kifu: 7, chuhin: 9, omono: 11 };
const LEAF_TINT = {
  scaleSpray: C(0.36, 0.32, 0.32, 2.0), needles: C(0.33, 0.35, 0.42, 2.0), smallSpray: C(0.3, 0.55, 0.4, 2.0),
  mapleSpray: new THREE.Color(1.05, 1.08, 1.0), mapleRed: new THREE.Color(1, 1, 1), laurelSpray: new THREE.Color(1.6, 1.31, 1.75),
};

/** Trunk centre-line for a style. Returns points from the soil (0,0,0) upward; H = tree height above soil. */
function trunkLine(r, style, H, lean) {
  const N = 14, pts = [], ph = r.float(0, 6.28);
  const perp = V3(-lean.z, 0, lean.x), at = (u, y, v) => V3(lean.x * u + perp.x * v, y, lean.z * u + perp.z * v);
  if (style === 'kengai') { // short rise, rolls straight over the rim, then falls steeply in a gentle zig-zag below the pot
    const head = [[0, 0], [0.02, 0.08], [0.08, 0.15], [0.17, 0.17], [0.26, 0.12], [0.32, 0.02]];
    for (const [u, y] of head) pts.push(at(u * H, y * H, 0));
    for (let k = 1; k <= 8; k++) pts.push(at((0.32 + 0.025 * k) * H, (0.02 - 0.13 * k) * H, 0.07 * H * Math.sin(k * 1.3 + ph)));
    return pts;
  }
  if (style === 'fukinagashi') { // windswept: curving trunk leaning downwind, sinuous, not a straight pole
    for (let i = 0; i <= N; i++) { const t = i / N; pts.push(at(H * (0.36 * Math.pow(t, 1.4) + 0.05 * Math.sin(t * Math.PI * 2 + ph)), t * H * 0.76, H * 0.045 * Math.sin(t * Math.PI * 1.5 + ph))); }
    return pts;
  }
  for (let i = 0; i <= N; i++) {
    const t = i / N, y = t * H * (style === 'fukinagashi' ? 0.82 : 0.9);
    let x = 0, z = 0;
    if (style === 'moyogi') { x = H * 0.16 * Math.sin(t * Math.PI * 1.7 + ph) * (1 - t * 0.4); z = H * 0.07 * Math.sin(t * Math.PI * 1.2 + ph * 0.7); }
    if (style === 'fukinagashi') { const s = H * 0.5 * Math.pow(t, 1.25); x = lean.x * s; z = lean.z * s; }
    if (style === 'chokkan' || style === 'hokidachi') { x = H * 0.01 * Math.sin(t * 9 + ph); z = H * 0.01 * Math.cos(t * 7 + ph); }
    if (style === 'hokidachi' && t > 0.5) break; // broom: trunk stops, branches fan out
    pts.push(V3(x, y, z));
  }
  return pts;
}

/** Flat cloud of foliage cards: a squashed half-ellipsoid (radius pr, thickness th) with some cards inside for depth. */
/** Foliage pad grown on wood: a fan of twigs from the branch tip c, with leaf cards clustered along each twig, so no
 *  foliage floats. Squashed dome (radius pr, thickness th); stretchDir/stretch elongate it downwind only (never upwind). */
function pad(r, b, c, pr, th, o) {
  const m = Math.min(12, Math.max(4, Math.round(pr / o.card * 2.2))), segs = []; // {s, e}: every leaf grows on one of these
  for (let j = 0; j < m; j++) {
    const a = (j + r.float(-0.3, 0.3)) / m * Math.PI * 2, rr = pr * r.float(0.6, 1);
    let dx = Math.cos(a) * rr, dz = Math.sin(a) * rr * 0.85;
    if (o.stretchDir) { const k = dx * o.stretchDir.x + dz * o.stretchDir.z, f = k > 0 ? o.stretch - 1 : -0.45; dx += o.stretchDir.x * k * f; dz += o.stretchDir.z * k * f; }
    const e = V3(c.x + dx, c.y + th * r.float(0.05, 0.45), c.z + dz);
    const mid = c.clone().lerp(e, 0.5).add(V3(0, th * 0.25, 0));
    addTube(b.bark, [c.clone(), mid, e], [o.twigR, o.twigR * 0.75, o.twigR * 0.45], { radial: 3, uvMode: 'bark', color: o.barkC, winds: [o.wind * 0.6, o.wind * 0.8, o.wind] });
    segs.push({ s: mid, e });
    // side twiglet off the middle, so foliage is spread over a small branched structure, not one stick
    const dir = V3().subVectors(e, c), side = V3(-dir.z, 0, dir.x).normalize().multiplyScalar(r.chance(0.5) ? 1 : -1);
    const e2 = mid.clone().addScaledVector(dir, 0.3).addScaledVector(side, dir.length() * 0.35).add(V3(0, th * 0.1, 0));
    addTube(b.bark, [mid.clone(), e2], [o.twigR * 0.6, o.twigR * 0.3], { radial: 3, uvMode: 'bark', color: o.barkC, winds: [o.wind * 0.8, o.wind] });
    segs.push({ s: mid, e: e2 });
    segs.push({ s: c, e: mid });
  }
  const n = Math.min(520, Math.max(30, Math.round(o.density * (pr * pr) / (o.card * o.card))));
  for (let i = 0; i < n; i++) {
    const sg = segs[i % segs.length], e = sg.e, inner = i > n * 0.8, f = r.float(inner ? 0 : 0.25, 1);
    const p = sg.s.clone().lerp(e, f).add(V3(r.gauss() * o.card * 0.2, r.float(0, th * 0.3), r.gauss() * o.card * 0.2));
    const out = V3(e.x - c.x, 0, e.z - c.z).normalize();
    const dir = out.multiplyScalar(0.45).add(V3(r.gauss() * 0.25, 0.55 + r.float(0, 0.4), r.gauss() * 0.25)).normalize();
    addLeaf(b.leaf, leafMatrix(p.clone().addScaledVector(dir, -o.card * 0.4), dir, UP, r.float(-1, 1), 1), {
      type: o.leafType, len: o.card * r.float(0.75, 1.2), fold: 0.2, droop: r.float(0.2, 0.5), segL: 2, segW: 2,
      color: tintC(o.tint, r, 0.07), ao: (inner ? 0.55 : lerp(0.75, 1, f)) * o.ao, wind: [o.wind, 0.02], flutter: 0.3, phase: r.float(),
      normalCenter: V3(c.x, c.y - th, c.z), normalBlend: 0.75, normalUp: 0.25,
    });
  }
}

function bonsai(r, p) {
  const b = { leaf: new MeshBuilder(), bark: new MeshBuilder(), pot: new MeshBuilder(), glaze: new MeshBuilder() };
  const size = p.size ?? 'shohin', H = p.height ?? BONSAI_SIZES[size] ?? 0.22, style = p.style ?? 'moyogi', cascade = style === 'kengai';
  const leafType = p.leafType ?? 'scaleSpray', tint = col(p.leafColor, LEAF_TINT[leafType] || new THREE.Color(1, 1, 1));
  const barkC = col(p.barkColor, leafType === 'needles' ? hsl(0.07, 0.12, 0.5) : leafType === 'scaleSpray' ? hsl(0.04, 0.3, 0.52) : hsl(0.08, 0.12, 0.58));
  const card = THREE.MathUtils.clamp(H * 0.15, 0.03, 0.11) * (p.cardScale ?? 1), wind = 0.004 * H;
  const la = r.float(0, 6.28), lean = V3(Math.cos(la), 0, Math.sin(la));

  // ---------------------------------------------------------------- pot (shallow, footed; tall square for cascade) + stand
  const Wp = cascade ? Math.max(0.07, H * 0.42) : Math.max(0.09, H * (style === 'fukinagashi' ? 0.62 : 0.72)), Dp = cascade ? Wp : Wp * 0.68;
  const hp = cascade ? Wp * 1.05 : Math.max(0.022, H * 0.12), wall = Math.max(0.004, Wp * 0.045), foot = hp * 0.12;
  const potC = col(p.potColor, [hsl(0.05, 0.35, 0.24), hsl(0.58, 0.32, 0.32), hsl(0.1, 0.18, 0.7), hsl(0.33, 0.2, 0.3)][r.int(0, 3)]);
  const standH = p.stand ? (p.standHeight ?? Math.max(0.05, H * (cascade ? 0.75 : 0.22))) : 0, y0 = standH;
  if (p.stand) { // low wooden display table (jiita / kei-dai)
    const wood = hsl(0.06, 0.45, 0.22), sw = Wp * 1.35, sd = Dp * 1.45, st = Math.max(0.01, Math.min(standH * 0.18, Wp * 0.07));
    addBox(b.pot, V3(0, standH - st / 2, 0), V3(sw, st, sd), wood);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) addBox(b.pot, V3(sx * (sw / 2 - st), (standH - st) / 2, sz * (sd / 2 - st)), V3(st, standH - st, st), wood);
  }
  const g = b.glaze, py = y0 + foot;
  if (p.potShape === 'oval') {
    addLathe(g, [[0, 0], [Wp * 0.46, 0], [Wp * 0.5, hp * 0.85], [Wp * 0.53, hp], [Wp * 0.47, hp], [Wp * 0.46, hp * 0.6]], {
      segments: 36, color: potC, transform: new THREE.Matrix4().makeTranslation(0, py, 0).multiply(new THREE.Matrix4().makeScale(1, 1, Dp / Wp)),
    });
  } else {
    addBox(g, V3(0, py + wall / 2, 0), V3(Wp, wall, Dp), potC); // floor
    addBox(g, V3(0, py + hp / 2, Dp / 2 - wall / 2), V3(Wp, hp, wall), potC); addBox(g, V3(0, py + hp / 2, -Dp / 2 + wall / 2), V3(Wp, hp, wall), potC);
    addBox(g, V3(Wp / 2 - wall / 2, py + hp / 2, 0), V3(wall, hp, Dp - 2 * wall), potC); addBox(g, V3(-Wp / 2 + wall / 2, py + hp / 2, 0), V3(wall, hp, Dp - 2 * wall), potC);
    const lipC = potC.clone().multiplyScalar(0.92), lw = wall * 1.6, ly = py + hp - wall * 0.4; // rim frame (open in the middle)
    addBox(g, V3(0, ly, Dp / 2 - lw / 2 + wall * 0.3), V3(Wp + wall * 0.6, wall * 0.8, lw), lipC); addBox(g, V3(0, ly, -Dp / 2 + lw / 2 - wall * 0.3), V3(Wp + wall * 0.6, wall * 0.8, lw), lipC);
    addBox(g, V3(Wp / 2 - lw / 2 + wall * 0.3, ly, 0), V3(lw, wall * 0.8, Dp + wall * 0.6), lipC); addBox(g, V3(-Wp / 2 + lw / 2 - wall * 0.3, ly, 0), V3(lw, wall * 0.8, Dp + wall * 0.6), lipC);
  }
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) addBox(g, V3(sx * Wp * 0.36, y0 + foot / 2, sz * Dp * 0.32), V3(Wp * 0.12, foot, Dp * 0.12), potC.clone().multiplyScalar(0.8));
  const soilY = py + hp * 0.88;
  const oval = p.potShape === 'oval', ovalR = Wp * 0.46; // oval: inner wall radius where the soil sits (x), z scaled by Dp/Wp
  if (oval) addLathe(b.pot, [[ovalR, soilY - hp * 0.3], [ovalR, soilY], [0, soilY + hp * 0.04]], { segments: 36, color: hsl(0.07, 0.3, 0.12), transform: new THREE.Matrix4().makeScale(1, 1, Dp / Wp) });
  else addBox(b.pot, V3(0, soilY - hp * 0.2, 0), V3(Wp - wall * 2.05, hp * 0.4, Dp - wall * 2.05), hsl(0.07, 0.3, 0.12)); // soil reaches the walls: no see-through gap
  if (p.moss !== false) { // cushion moss on the soil
    const n = Math.round((Wp * Dp) / (card * card) * 6);
    for (let i = 0; i < n; i++) {
      const mx = Math.max(0.002, (Wp - wall * 2) / 2 - card * 0.5), mz = Math.max(0.002, (Dp - wall * 2) / 2 - card * 0.5); // card reach stays inside the rim
      let q = V3(r.float(-mx, mx), soilY + 0.001, r.float(-mz, mz));
      if (oval) { const a = r.float(0, 6.28), rr = Math.sqrt(r.next()) * Math.max(0.002, ovalR - card * 0.5); q = V3(Math.cos(a) * rr, soilY + hp * 0.02, Math.sin(a) * rr * Dp / Wp); }
      const d = V3(r.gauss(), 0.18, r.gauss()).normalize();
      addLeaf(b.leaf, leafMatrix(q, d, UP, r.float(-0.3, 0.3), 1), { type: 'scaleSpray', len: card * r.float(0.3, 0.5), fold: 0.05, droop: 0.1, segL: 2, segW: 2, color: tintC(C(0.24, 0.55, 0.38, 2.0), r, 0.1), ao: 0.8, wind: [0, 0.005], flutter: 0.1, phase: r.float() });
    }
  }

  // ---------------------------------------------------------------- trunk, nebari, branches, pads
  const base = V3(cascade ? -Wp * 0.15 * lean.x : 0, soilY - hp * 0.1, cascade ? -Wp * 0.15 * lean.z : 0);
  const line = trunkLine(r, style, H, lean).map((q) => q.add(base));
  const r0 = H * 0.085 * (p.trunkScale ?? 1), radAt = (t) => r0 * (1 - 0.8 * Math.pow(t, 0.7));
  const winds = line.map((q) => wind * Math.max(0, q.y - base.y) / H);
  addTube(b.bark, line, line.map((_, i) => radAt(i / (line.length - 1))), { radial: 9, uvMode: 'bark', color: barkC, winds, ridges: 0.07 });
  for (let i = 0; i < (p.roots ?? 5); i++) { // nebari: surface roots flaring into the soil
    const a = i / 5 * 6.28 + r.float(-0.3, 0.3), rp = [], rr = [];
    for (let k = 0; k <= 4; k++) { const s = k / 4; rp.push(V3(base.x + Math.cos(a) * r0 * lerp(0.3, 2.6, s), soilY + r0 * lerp(0.9, -0.15, Math.pow(s, 0.7)), base.z + Math.sin(a) * r0 * lerp(0.3, 2.6, s))); rr.push(r0 * lerp(0.55, 0.12, s)); }
    addTube(b.bark, rp, rr, { radial: 5, uvMode: 'bark', color: barkC });
  }
  const nPads = p.pads ?? PADS[size] ?? 5, padO = { card, leafType, tint, wind, density: p.density ?? 18, ao: 1, barkC, twigR: Math.max(0.0016, H * 0.008) };
  const padScale = p.padScale ?? 1;
  let az = r.float(0, 6.28);
  for (let k = 0; k < nPads; k++) {
    const t = style === 'hokidachi' ? 1 : lerp(cascade ? 0.42 : 0.32, cascade ? 1 : 0.88, nPads > 1 ? k / (nPads - 1) : 0.5);
    const idx = Math.min(line.length - 1, Math.round(t * (line.length - 1))), q = line[idx];
    // bonsai rhythm: alternate left / right with every third branch to the back; windswept + cascade bias to the lean side
    az += k % 3 === 2 ? 2.2 : Math.PI * 0.85 + r.float(-0.25, 0.25);
    let d = V3(Math.cos(az), 0, Math.sin(az));
    const side = V3(-lean.z, 0, lean.x).multiplyScalar(k % 2 ? 1 : -1);
    if (style === 'fukinagashi') d.lerp(lean, 0.6).addScaledVector(side, r.float(-0.35, 0.35)).normalize(); // streams downwind, fanned, not a comb
    if (cascade) d = side.clone().addScaledVector(lean, 0.45).normalize();     // alternate left / right off the falling trunk
    if (style === 'hokidachi') d = V3(Math.cos(k / nPads * 6.28 + r.float(-0.3, 0.3)), 0, Math.sin(k / nPads * 6.28));
    const bl = H * (style === 'hokidachi' ? 0.34 : lerp(0.42, 0.16, t)) * r.float(0.7, 1.2) * (cascade ? 0.6 : style === 'fukinagashi' ? 0.62 : 1);
    const up = style === 'hokidachi' ? 0.9 : cascade ? 0.05 : style === 'fukinagashi' ? r.float(-0.25, 0.1) : -0.12;
    const bp = [q.clone()];
    for (let s = 1; s <= 4; s++) bp.push(bp[s - 1].clone().addScaledVector(V3(d.x, (s < 3 ? up : up + 0.45), d.z).normalize(), bl / 4));
    addTube(b.bark, bp, bp.map((_, s) => radAt(t) * lerp(0.6, 0.18, s / 4)), { radial: 5, uvMode: 'bark', color: barkC, winds: bp.map((x) => wind * Math.max(0, x.y - base.y) / H) });
    const pr = (bl * 0.55 + H * 0.06) * padScale * (style === 'hokidachi' ? 0.85 : 1);
    const windy = style === 'fukinagashi';
    pad(r, b, bp[4].clone(), pr * (cascade ? 0.8 : windy ? 0.72 : 1), pr * 0.36,
      windy ? { ...padO, stretchDir: lean, stretch: 1.7 } : padO);
  }
  // apex pad (cascade: a small one on top of the bend; the falling tip gets the last pad above)
  const apex = cascade ? line[3] : line[line.length - 1];
  pad(r, b, apex.clone(), H * (style === 'hokidachi' ? 0.34 : cascade ? 0.2 : 0.17) * padScale, H * 0.08 * padScale,
    style === 'fukinagashi' ? { ...padO, stretchDir: lean, stretch: 1.6 } : padO);

  const minY = Math.min(...line.map((q) => q.y)), top = Math.max(...line.map((q) => q.y)) + H * 0.1;
  return { ...b, height: Math.max(top, soilY), radius: Math.max(Wp * 0.6, H * 0.55), minY };
}

const make = (defaults, extra = {}) => ({ kind: 'interior', tags: ['bonsai', 'biophilic'], ...extra, fn: (r, p) => bonsai(r, { ...defaults, ...p }) });
export const BONSAI_SPECIES = {
  bonsaiMame: make({ size: 'mame', style: 'moyogi', leafType: 'smallSpray' }),                         // ficus, palm-sized
  bonsaiShohin: make({ size: 'shohin', style: 'moyogi', leafType: 'scaleSpray' }),                     // juniper
  bonsaiKifu: make({ size: 'kifu', style: 'hokidachi', leafType: 'mapleSpray', potShape: 'oval' }, { habit: 'deciduous' }), // maple broom
  bonsaiChuhin: make({ size: 'chuhin', style: 'chokkan', leafType: 'needles', stand: true }),          // formal upright pine
  bonsaiOmono: make({ size: 'omono', style: 'fukinagashi', leafType: 'scaleSpray', pads: 8, potColor: '#5a3b2c' }),                  // large windswept juniper
  bonsaiCascade: make({ size: 'kifu', style: 'kengai', leafType: 'scaleSpray', stand: true }),         // cascade juniper
  bonsaiMapleRed: make({ size: 'shohin', style: 'moyogi', leafType: 'mapleRed', potShape: 'oval', potColor: '#c9c2b2' }, { habit: 'deciduous' }),
  bonsaiOlive: make({ size: 'chuhin', style: 'moyogi', leafType: 'laurelSpray' }),
};
Object.assign(SPECIES, BONSAI_SPECIES);
