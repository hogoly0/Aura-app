// props.js — everything around the plants: rocks, forest-floor debris, planters & stands, soil / mulch top
// dressings, garden structures (planter boxes, raised beds, pergola, fences, pavers, boardwalk) and PBR terrain
// texture sets. Props register into SPECIES (kinds 'rock' | 'debris' | 'planter' | 'structure'), so they get the
// same instancing / scatter / LOD / GLB export as plants. Materials: 'pot' (matte vertex colour), 'glaze' (gloss),
// 'bark' (bark texture), 'leaf' (atlas cards: fallen leaves, needles, moss tufts).
import * as THREE from 'three';
import { MeshBuilder, RNG, hsl, lerp, smooth, clamp01, fbm2, noise2 } from './core.js';
import { SPECIES, HOOKS, addLeaf, addTube, addLathe, addPot, potInnerRadius, leafMatrix, polyCurve, tintC, POT_NAMES } from './plants.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0);
const BUILDERS = () => ({ leaf: new MeshBuilder(), bark: new MeshBuilder(), pot: new MeshBuilder(), glaze: new MeshBuilder() });
const shade = (c, k) => new THREE.Color(c.r * k, c.g * k, c.b * k);

// ------------------------------------------------------------------------------------------- geometry helpers
/** Axis-aligned box (centre, size) transformed by optional matrix; per-face AO-ish shading baked in vertex colour. */
export function addBox(b, c, s, color, m = null, o = {}) {
  const hx = s.x / 2, hy = s.y / 2, hz = s.z / 2, base = b.vertexCount;
  const faces = [
    [V3(1, 0, 0), [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]]],
    [V3(-1, 0, 0), [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]]],
    [V3(0, 1, 0), [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]]],
    [V3(0, -1, 0), [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]]],
    [V3(0, 0, 1), [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]]],
    [V3(0, 0, -1), [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]]],
  ];
  const nm = m ? new THREE.Matrix3().getNormalMatrix(m) : null;
  const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]], tile = o.tile ?? 1;
  for (const [n, vs] of faces) {
    const k = b.vertexCount, nn = n.clone(); if (nm) nn.applyMatrix3(nm).normalize();
    vs.forEach(([x, y, z], i) => {
      const p = V3(x, y, z).add(c); if (m) p.applyMatrix4(m);
      const ao = o.aoBottom ? lerp(o.aoBottom, 1, (y + hy) / (2 * hy || 1)) : 1;
      const uu = uvs[i][0] * (n.x ? s.z : s.x) * tile, vv = uvs[i][1] * (n.y ? s.z : s.y) * tile;
      b.vertex(p, nn, uu, vv, shade(color, ao * (n.y < 0 ? 0.5 : 1)), [o.wind ?? 0, 0, 0]);
    });
    b.quad(k, k + 1, k + 2, k + 3);
  }
  return base;
}
const boxM = (pos, rotY = 0, rotX = 0, rotZ = 0) => new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, rotZ)), V3(1, 1, 1));
/** Wooden board with per-board tint variation. */
function board(b, r, pos, size, color, rot = [0, 0, 0]) { addBox(b, V3(), size, tintC(color, r, 0.08), boxM(pos, rot[1], rot[0], rot[2]), { aoBottom: 0.75 }); }
/** Cylinder between two points. */
export function addRod(b, p0, p1, rad, color, radial = 6) { addTube(b, [p0, p1], [rad, rad], { radial, color, uvMode: 'solid' }); }

// ------------------------------------------------------------------------------------------- rocks
/**
 * Noise-displaced rock (lat-long sphere): fbm lumps + flattened facets + flat bottom; moss on up-facing areas.
 * o: size, squash (y scale), stretch, facet (0..1 angularity), moss (0..1), color, mossColor, seed via r
 */
export function rockMesh(b, r, o = {}, m = null) {
  const S = o.size ?? 0.5, sq = o.squash ?? 0.65, st = o.stretch ?? 1.25, facet = o.facet ?? 0.5, moss = o.moss ?? 0.35;
  const seed = r.int(1, 1e6), base = o.color || hsl(r.float(0.06, 0.12), r.float(0.04, 0.12), r.float(0.26, 0.36)), mc = o.mossColor || hsl(0.25, 0.5, 0.17);
  const NU = o.nu ?? 28, NV = o.nv ?? 16, grid = [], k0 = b.vertexCount;
  // random cutting planes give the angular, fractured look
  const planes = []; for (let i = 0; i < 7; i++) planes.push({ n: V3(r.gauss(), r.gauss() * 0.6, r.gauss()).normalize(), d: r.float(0.72, 0.92) });
  const P = (u, v) => {
    const th = u * Math.PI * 2, ph = v * Math.PI, d = V3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
    let rad = 1 + 0.18 * (fbm2(d.x * 1.6 + d.y, d.z * 1.6 - d.y, 4, seed) - 0.5) * 2 + 0.05 * noise2(d.x * 9 + d.z * 3, d.y * 9, seed + 2);
    for (const pl of planes) { const dp = d.dot(pl.n); if (dp > 0) rad = Math.min(rad, lerp(rad, pl.d / dp, facet)); }
    const p = d.multiplyScalar(rad);
    p.x *= st; p.y = Math.max(p.y * sq, -0.12 * sq); // flat-ish bottom, sinks into ground
    return p.multiplyScalar(S);
  };
  for (let j = 0; j <= NV; j++) { const row = []; for (let i = 0; i <= NU; i++) row.push(P(i / NU, j / NV)); grid.push(row); }
  const nm = m ? new THREE.Matrix3().getNormalMatrix(m) : null;
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const p = grid[j][i], du = V3().subVectors(grid[j][(i + 1) % NU], grid[j][(i + NU - 1) % NU]), dv = V3().subVectors(grid[Math.min(NV, j + 1)][i], grid[Math.max(0, j - 1)][i]);
    let n = V3().crossVectors(du, dv).normalize(); if (j === 0) n.set(0, 1, 0); if (j === NV) n.set(0, -1, 0);
    if (n.dot(p) < 0) n.negate();
    const g = fbm2(p.x * 3 / S + 5, p.z * 3 / S + p.y, 3, seed + 7);
    const mossAmt = clamp01(smooth(0.25, 0.75, n.y + (g - 0.5) * 0.9) * moss * 1.6);
    const ao = lerp(0.45, 1, smooth(-0.1 * S, 0.5 * S * sq, p.y));
    const streak = 0.85 + 0.3 * fbm2(p.y * 14 / S, (p.x + p.z) * 2 / S, 2, seed + 9); // strata / weathering streaks
    const c = base.clone().multiplyScalar(lerp(0.65, 1.25, g) * streak).lerp(mc, mossAmt).multiplyScalar(ao);
    const wp = p.clone(), wn = n.clone(); if (m) { wp.applyMatrix4(m); wn.applyMatrix3(nm).normalize(); }
    b.vertex(wp, wn, i / NU, j / NV, c, [0, 0, 0]);
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = k0 + j * (NU + 1) + i, c = a + NU + 1; b.quad(a, a + 1, c + 1, c); }
  return { top: S * sq, radius: S * st };
}
/** Moss tuft cards on a rock top (leaf material: reads as soft cushion moss at grazing angles). */
function mossTufts(b, r, n, R, topY) {
  for (let i = 0; i < n; i++) {
    const a = r.float(0, 6.28), rr = Math.sqrt(r.next()) * R, p = V3(Math.cos(a) * rr, topY * (1 - (rr / R) ** 2) * 0.95, Math.sin(a) * rr);
    addLeaf(b, leafMatrix(p, V3(Math.cos(a), 0.25, Math.sin(a)), UP, r.float(-1, 1), 1), { type: 'scaleSpray', len: r.float(0.08, 0.14), fold: 0.2, droop: 0.6, segL: 2, segW: 2, color: tintC(new THREE.Color(1.3, 1.6, 0.7), r, 0.1), ao: 0.95, wind: [0, 0.002] });
  }
}

// ------------------------------------------------------------------------------------------- forest-floor debris
const LEAF_BROWNS = [new THREE.Color(1.9, 0.95, 0.45), new THREE.Color(2.2, 1.4, 0.4), new THREE.Color(1.5, 0.75, 0.4), new THREE.Color(2.4, 0.9, 0.35), new THREE.Color(1.2, 0.9, 0.55)];
function flatCard(b, r, p, type, len, color, curl = 0.25) {
  const a = r.float(0, 6.28);
  addLeaf(b, leafMatrix(p, V3(Math.cos(a), r.float(-0.05, 0.12), Math.sin(a)), V3(r.gauss() * 0.2, 1, r.gauss() * 0.2), r.float(-0.3, 0.3), 1), {
    type, len, fold: r.float(0, 0.25), droop: -r.float(0, curl), curl: r.float(0, 0.03), segL: 2, segW: 2, color: tintC(color, r, 0.12), ao: r.float(0.7, 1), aoBase: 0.9, wind: [0, 0.004], flutter: 0.1,
  });
}
function pinecone(b, r, m) {
  const L = r.float(0.06, 0.1), R = L * 0.38, prof = [];
  for (let k = 0; k <= 12; k++) { const t = k / 12; prof.push([Math.max(1e-4, R * Math.sin(Math.PI * Math.pow(t, 0.8)) * (1 + 0.12 * (k % 2))), t * L]); }
  addLathe(b, prof, { segments: 12, radiusFn: (th, y) => 1 + 0.15 * Math.sin(th * 8 + y * 120), colorFn: (th, y) => hsl(0.07, 0.45, 0.2 + 0.08 * Math.sin(th * 8 + y * 120)), transform: m });
}
function mushroom(b, r, m, o = {}) {
  const h = r.float(0.03, 0.07) * (o.scale ?? 1), cap = h * r.float(0.45, 0.7), capC = o.color || r.pick([hsl(0.07, 0.45, 0.45), hsl(0.09, 0.3, 0.7), hsl(0.02, 0.7, 0.42), hsl(0.1, 0.2, 0.85)]);
  addLathe(b, [[h * 0.1, 0], [h * 0.12, h * 0.1], [h * 0.09, h * 0.85], [1e-4, h * 0.9]], { segments: 8, color: hsl(0.1, 0.15, 0.85), transform: m });
  addLathe(b, [[h * 0.08, h * 0.82], [cap * 0.85, h * 0.85], [cap, h * 0.92], [cap * 0.75, h * 1.08], [1e-4, h * 1.15]], { segments: 14, colorFn: (th, y) => (y < h * 0.88 ? hsl(0.1, 0.2, 0.75) : capC), transform: m });
}
function twig(bark, r, p, L) {
  const a = r.float(0, 6.28), dir = V3(Math.cos(a), 0.02, Math.sin(a));
  const pts = polyCurve(p, dir, L, 5, (d) => d.add(V3(r.gauss() * 0.15, 0, r.gauss() * 0.15)).setY(0.01).normalize());
  pts.forEach((q) => { q.y = Math.max(q.y, 0.006); });
  addTube(bark, pts, pts.map((_, k) => lerp(0.008, 0.003, k / 5) * (L / 0.4)), { radial: 5, uvMode: 'bark', color: hsl(0.07, 0.25, 0.55), aos: pts.map(() => 0.7) });
  if (r.chance(0.5)) { const k = r.int(1, 3), q = pts[k]; const b2 = polyCurve(q, dir.clone().applyAxisAngle(UP, r.sign() * 0.7), L * 0.35, 3, (d) => d); addTube(bark, b2, b2.map(() => 0.003), { radial: 4, uvMode: 'bark', color: hsl(0.07, 0.25, 0.55) }); }
}
function barkChip(bark, r, p, sc = 1) {
  const L = r.float(0.06, 0.16) * sc, W = L * r.float(0.4, 0.7), a = r.float(0, 6.28), m = boxM(p.clone().setY(p.y + W * 0.14), a, 0, r.float(-0.2, 0.2));
  // curved slab: a strip of a tube wall
  const k0 = bark.vertexCount, nm = new THREE.Matrix3().getNormalMatrix(m);
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 3; j++) {
    const th = lerp(-0.9, 0.9, j / 3), q = V3(Math.sin(th) * W * 0.6, (Math.cos(th) - 0.7) * W * 0.4, (i / 4 - 0.5) * L), n = V3(Math.sin(th), Math.cos(th), 0);
    bark.vertex(q.applyMatrix4(m), n.applyMatrix3(nm).normalize(), j / 3 * 0.3, i / 4 * 0.6, hsl(0.07, 0.25, r.float(0.45, 0.6)), [0, 0, 0]);
  }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const a0 = k0 + i * 4 + j; bark.quad(a0, a0 + 4, a0 + 5, a0 + 1); }
}

/** Ground-cover debris patch: o.radius, counts per item. Use kit.scatter / place to cover large areas. */
function debrisPatch(r, o) {
  const b = BUILDERS(), R = o.radius ?? 0.8;
  const at = () => { const a = r.float(0, 6.28), rr = Math.sqrt(r.next()) * R; return V3(Math.cos(a) * rr, 0.004, Math.sin(a) * rr); };
  for (let i = 0; i < (o.leaves ?? 0); i++) flatCard(b.leaf, r, at().setY(r.float(0.004, 0.02)), r.pick(o.leafTypes ?? ['broad', 'maple', 'mapleRed', 'laurel']), r.float(0.08, 0.15), r.pick(o.leafColors ?? LEAF_BROWNS));
  for (let i = 0; i < (o.needles ?? 0); i++) flatCard(b.leaf, r, at().setY(0.006), 'needles', r.float(0.12, 0.2), new THREE.Color(2.9, 1.5, 0.75), 0.05);
  for (let i = 0; i < (o.twigs ?? 0); i++) twig(b.bark, r, at(), r.float(0.15, 0.5));
  for (let i = 0; i < (o.bark ?? 0); i++) barkChip(b.bark, r, at());
  for (let i = 0; i < (o.cones ?? 0); i++) { const p = at(); pinecone(b.pot, r, boxM(p.setY(0.025), r.float(0, 6.28), Math.PI / 2 + r.float(-0.3, 0.3), 0)); }
  for (let i = 0; i < (o.mushrooms ?? 0); i++) {
    const p = at(); const g = r.int(1, 4); // small clusters
    for (let k = 0; k < g; k++) mushroom(b.pot, r, boxM(p.clone().add(V3(r.float(-0.03, 0.03), -0.004, r.float(-0.03, 0.03))), r.float(0, 6.28), r.float(-0.2, 0.2), r.float(-0.2, 0.2)), o);
  }
  for (let i = 0; i < (o.pebbles ?? 0); i++) { const p = at(); rockMesh(b.pot, r, { nu: 9, nv: 5, size: r.float(0.015, 0.05), squash: 0.6, facet: 0.3, moss: 0 }, boxM(p.setY(0), r.float(0, 6.28))); }
  return { ...b, height: 0.1, radius: R };
}

// ------------------------------------------------------------------------------------------- planters & stands
export const STAND_STYLES = ['wood', 'metal', 'hairpin', 'tripod'];
/** Plant stand under a pot: returns height of the top surface. */
export function addStand(b, r, style, R, H = 0.35) {
  const wood = hsl(0.08, 0.4, 0.45), metal = hsl(0.6, 0.05, 0.12);
  if (style === 'wood' || style === 'tripod') { // mid-century splayed legs + ring
    const n = style === 'tripod' ? 3 : 4;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.4; addRod(b.pot, V3(Math.cos(a) * R * 1.25, 0, Math.sin(a) * R * 1.25), V3(Math.cos(a) * R * 0.75, H, Math.sin(a) * R * 0.75), 0.012, wood); }
    addLathe(b.pot, [[R * 0.78, H - 0.015], [R * 0.82, H - 0.015], [R * 0.82, H], [R * 0.78, H]], { segments: 28, color: wood });
    addLathe(b.pot, [[0, H - 0.01], [R * 0.8, H - 0.01], [R * 0.8, H], [0, H]], { segments: 28, color: shade(wood, 0.8) });
  } else { // 'metal' cylinder cage / 'hairpin' legs, black powder-coat
    const n = style === 'hairpin' ? 3 : 4;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283; addRod(b.glaze, V3(Math.cos(a) * R * 0.95, 0, Math.sin(a) * R * 0.95), V3(Math.cos(a) * R * 0.9, H, Math.sin(a) * R * 0.9), 0.006, metal); if (style === 'hairpin') addRod(b.glaze, V3(Math.cos(a + 0.25) * R * 0.95, 0, Math.sin(a + 0.25) * R * 0.95), V3(Math.cos(a + 0.12) * R * 0.9, H, Math.sin(a + 0.12) * R * 0.9), 0.006, metal); }
    addLathe(b.glaze, [[R * 0.92, H - 0.008], [R * 0.95, H - 0.008], [R * 0.95, H], [R * 0.92, H]], { segments: 28, color: metal });
    if (style === 'metal') addLathe(b.glaze, [[R * 0.92, H * 0.3], [R * 0.95, H * 0.3], [R * 0.95, H * 0.3 + 0.008], [R * 0.92, H * 0.3 + 0.008]], { segments: 28, color: metal });
    addLathe(b.glaze, [[0, H - 0.006], [R * 0.93, H - 0.006], [R * 0.93, H], [0, H]], { segments: 28, color: metal });
  }
  return H;
}
/** Mulch / bark / pebbles / moss laid on a soil disc of radius R (the pot's inner radius). Pieces are scaled to the
 *  container and kept fully inside: every piece's centre stays at least its own reach away from the wall. */
export function addTopDressing(b, r, kind, R, y, m = null, rectSize = null) {
  if (!kind || kind === 'soil') return;
  if (rectSize) R = Math.min(rectSize.w, rectSize.d) / 2; // chip size follows the narrow side
  const T = (p) => (m ? p.applyMatrix4(m) : p);
  const sc = THREE.MathUtils.clamp(R / 0.3, 0.25, 1); // chip / card size follows the container
  const reach = kind === 'pebbles' ? 0.016 * Math.max(1, R / 0.25) * 1.3 : kind === 'moss' ? 0.07 * sc * 1.05 : 0.08 * sc + 0.012;
  const Rin = Math.max(R * 0.2, R - reach);
  const rect = rectSize, area = rect ? rect.w * rect.d : Math.PI * R * R;
  const n = Math.round(area / (Math.PI * 0.01) * (kind === 'pebbles' ? 40 : 60) / Math.max(0.35, sc));
  for (let i = 0; i < n; i++) {
    let p;
    if (rect) { // rectangular bed (planter / window box): centres kept `reach` inside every wall
      const hx = Math.max(0.01, rect.w / 2 - reach), hz = Math.max(0.01, rect.d / 2 - reach), x = r.float(-hx, hx), z = r.float(-hz, hz);
      p = V3(x, y + 0.006 * (1 - (x / (rect.w / 2)) ** 2) * (1 - (z / (rect.d / 2)) ** 2), z);
    } else { const a = r.float(0, 6.28), rr = Math.sqrt(r.next()) * Rin; p = V3(Math.cos(a) * rr, y + 0.012 * (1 - (rr / R) ** 2) * (R / 0.15), Math.sin(a) * rr); }
    if (kind === 'pebbles') rockMesh(b.pot, r, { nu: 6, nv: 4, size: r.float(0.008, 0.016) * Math.max(1, R / 0.25), squash: 0.6, facet: 0.2, moss: 0, color: r.pick([hsl(0.1, 0.05, 0.75), hsl(0.08, 0.08, 0.55), hsl(0.1, 0.03, 0.35)]) }, boxM(T(p), r.float(0, 6.28)));
    else if (kind === 'moss') flatCard(b.leaf, r, T(p), 'scaleSpray', r.float(0.04, 0.07) * sc, new THREE.Color(1.3, 1.6, 0.7), 0.4);
    else barkChip(b.bark, r, T(p).setY(T(p).y + 0.004), sc); // mulch / bark
  }
}

// ------------------------------------------------------------------------------------------- structures
function planterBox(r, o) {
  const b = BUILDERS(), W = o.width ?? 1.2, D = o.depth ?? 0.4, H = o.height ?? 0.45, t = 0.025;
  const c = o.color ? new THREE.Color(o.color) : hsl(0.07, 0.4, 0.3);
  const rows = Math.max(2, Math.round(H / 0.14));
  for (let k = 0; k < rows; k++) {
    const y = (k + 0.5) * H / rows, h = H / rows - 0.004;
    board(b.pot, r, V3(0, y, D / 2 - t / 2), V3(W, h, t), c); board(b.pot, r, V3(0, y, -D / 2 + t / 2), V3(W, h, t), c);
    board(b.pot, r, V3(W / 2 - t / 2, y, 0), V3(t, h, D - 2 * t), c); board(b.pot, r, V3(-W / 2 + t / 2, y, 0), V3(t, h, D - 2 * t), c);
  }
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) board(b.pot, r, V3(x * (W / 2 - 0.03), H / 2, z * (D / 2 - 0.03)), V3(0.05, H + 0.02, 0.05), shade(c, 0.85));
  board(b.pot, r, V3(0, H + 0.01, D / 2 - 0.03), V3(W + 0.04, 0.02, 0.08), shade(c, 1.1)); board(b.pot, r, V3(0, H + 0.01, -D / 2 + 0.03), V3(W + 0.04, 0.02, 0.08), shade(c, 1.1));
  addBox(b.pot, V3(0, H - 0.04, 0), V3(W - 2 * t, 0.02, D - 2 * t), hsl(0.07, 0.35, 0.12));
  addTopDressing(b, r, o.fill ?? 'mulch', 0, H - 0.03, null, { w: W - 2 * t, d: D - 2 * t });
  return { ...b, height: H, radius: Math.hypot(W, D) / 2, soilY: H - 0.03 };
}
function raisedBed(r, o) {
  const b = BUILDERS(), W = o.width ?? 2.4, D = o.depth ?? 1.2, H = o.height ?? 0.6, t = 0.03;
  const corten = o.material === 'corten', c = corten ? hsl(0.05, 0.55, 0.32) : (o.color ? new THREE.Color(o.color) : hsl(0.08, 0.35, 0.36));
  if (corten) {
    for (const [cx, cz, sx, sz] of [[0, D / 2, W, t], [0, -D / 2, W, t], [W / 2, 0, t, D], [-W / 2, 0, t, D]]) {
      const k = b.pot.vertexCount; addBox(b.pot, V3(cx, H / 2, cz), V3(sx, H, sz), c, null, { aoBottom: 0.6 });
      for (let v = k; v < b.pot.vertexCount; v++) { const n = 0.8 + 0.4 * fbm2(b.pot.pos[v * 3] * 3, b.pot.pos[v * 3 + 1] * 3 + b.pot.pos[v * 3 + 2] * 3, 3, 5); for (let q = 0; q < 3; q++) b.pot.col[v * 3 + q] *= n; }
    }
  } else {
    const rows = Math.max(2, Math.round(H / 0.15));
    for (let k = 0; k < rows; k++) { const y = (k + 0.5) * H / rows, h = H / rows - 0.005;
      board(b.pot, r, V3(0, y, D / 2), V3(W, h, 0.04), c); board(b.pot, r, V3(0, y, -D / 2), V3(W, h, 0.04), c);
      board(b.pot, r, V3(W / 2, y, 0), V3(0.04, h, D), c); board(b.pot, r, V3(-W / 2, y, 0), V3(0.04, h, D), c); }
    board(b.pot, r, V3(0, H + 0.015, D / 2), V3(W + 0.1, 0.03, 0.12), c); board(b.pot, r, V3(0, H + 0.015, -D / 2), V3(W + 0.1, 0.03, 0.12), c);
    board(b.pot, r, V3(W / 2, H + 0.015, 0), V3(0.12, 0.03, D), c); board(b.pot, r, V3(-W / 2, H + 0.015, 0), V3(0.12, 0.03, D), c);
  }
  // soil surface (slightly mounded, lumpy)
  const NX = 16, NZ = 8, k0 = b.pot.vertexCount;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const x = (i / NX - 0.5) * (W - 0.06), z = (j / NZ - 0.5) * (D - 0.06), e = Math.min(1, Math.min(i, NX - i, j, NZ - j) / 2);
    b.pot.vertex(V3(x, H - 0.06 + e * 0.04 + 0.01 * noise2(x * 8, z * 8, 3), z), UP, 0, 0, hsl(0.07, 0.35, 0.1 + 0.03 * noise2(x * 20, z * 20, 4)), [0, 0, 0]);
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = k0 + j * (NX + 1) + i, c2 = a + NX + 1; b.pot.quad(a, c2, c2 + 1, a + 1); }
  return { ...b, height: H, radius: Math.hypot(W, D) / 2, soilY: H - 0.04 };
}
function pergola(r, o) {
  const b = BUILDERS(), W = o.width ?? 3.6, D = o.depth ?? 3, H = o.height ?? 2.6, c = o.color ? new THREE.Color(o.color) : hsl(0.08, 0.35, 0.36), P = 0.14;
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) board(b.pot, r, V3(x * W / 2, H / 2, z * D / 2), V3(P, H, P), c);
  for (const z of [1, -1]) board(b.pot, r, V3(0, H - 0.1, z * D / 2), V3(W + 0.6, 0.22, 0.07), c);
  const n = Math.round(W / 0.4);
  for (let i = 0; i <= n; i++) board(b.pot, r, V3(-W / 2 - 0.1 + i * (W + 0.2) / n, H + 0.07, 0), V3(0.05, 0.16, D + 0.5), shade(c, 1.05));
  const m = Math.round(D / 0.25);
  for (let i = 0; i <= m; i++) board(b.pot, r, V3(0, H + 0.17, -D / 2 + i * D / m), V3(W + 0.3, 0.04, 0.04), shade(c, 1.1));
  return { ...b, height: H + 0.2, radius: Math.hypot(W, D) / 2 + 0.3 };
}
function fence(r, o) {
  const b = BUILDERS(), L = o.length ?? 3, H = o.height ?? 1.2, style = o.style ?? 'picket', c = o.color ? new THREE.Color(o.color) : style === 'picket' ? hsl(0.1, 0.1, 0.92) : hsl(0.07, 0.4, 0.28);
  const posts = Math.max(2, Math.round(L / 1.8) + 1);
  for (let i = 0; i < posts; i++) board(b.pot, r, V3(-L / 2 + i * L / (posts - 1), (H + 0.1) / 2, 0), V3(0.09, H + 0.1, 0.09), shade(c, 0.95));
  if (style === 'picket') {
    for (const y of [H * 0.25, H * 0.75]) board(b.pot, r, V3(0, y, 0.06), V3(L, 0.07, 0.03), c);
    const n = Math.round(L / 0.13);
    for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.5) * L / n, h = H * r.float(0.97, 1.0); board(b.pot, r, V3(x, h / 2, 0.085), V3(0.075, h, 0.018), c); addBox(b.pot, V3(), V3(0.053, 0.053, 0.018), c, boxM(V3(x, h, 0.085), 0, 0, Math.PI / 4)); }
  } else if (style === 'slat') { // modern horizontal slats
    const n = Math.round(H / 0.12);
    for (let i = 0; i < n; i++) board(b.pot, r, V3(0, 0.08 + i * (H - 0.04) / n, 0.06), V3(L, 0.09, 0.022), c);
  } else { // 'rail' post-and-rail
    for (const y of [H * 0.35, H * 0.8]) board(b.pot, r, V3(0, y, 0), V3(L, 0.09, 0.05), c);
  }
  return { ...b, height: H, radius: L / 2 };
}
function paverPath(r, o) {
  const b = BUILDERS(), L = o.length ?? 4, style = o.style ?? 'stepping';
  const stone = o.color ? new THREE.Color(o.color) : hsl(0.09, 0.06, 0.48);
  if (style === 'stepping') {
    const n = Math.round(L / 0.65);
    for (let i = 0; i < n; i++) { const z = -L / 2 + (i + 0.5) * L / n; addBox(b.pot, V3(), V3(r.float(0.45, 0.55), 0.04, r.float(0.38, 0.45)), tintC(stone, r, 0.07), boxM(V3(r.float(-0.06, 0.06), 0.01, z), r.float(-0.15, 0.15)), { aoBottom: 0.6 }); }
  } else if (style === 'flagstone') {
    const n = Math.round(L * 3);
    for (let i = 0; i < n; i++) rockMesh(b.pot, r, { size: r.float(0.18, 0.28), squash: 0.12, stretch: r.float(1, 1.4), facet: 0.9, moss: 0.05, color: tintC(stone, r, 0.08) }, boxM(V3(r.float(-0.4, 0.4), -0.005, -L / 2 + (i + 0.5) * L / n), r.float(0, 6.28)));
  } else { // 'pavers' running-bond brick / block path 1 m wide
    const W = o.width ?? 1, bw = 0.2, bl = 0.1;
    // odd rows start half a brick early and are clipped to the edges, so both edges are flush (no holes at strip seams)
    for (let z = -L / 2, row = 0; z < L / 2 - 0.01; z += bl + 0.006, row++) for (let x = -W / 2 - (row % 2) * bw / 2; x < W / 2 - 0.01; x += bw + 0.006) {
      const x0 = Math.max(x, -W / 2), x1 = Math.min(x + bw, W / 2), d = Math.min(bl, L / 2 - z); if (x1 - x0 < 0.01) continue;
      addBox(b.pot, V3((x0 + x1) / 2, 0.015, z + d / 2), V3(x1 - x0, 0.03, d), tintC(o.color ? stone : hsl(0.03, 0.45, 0.33), r, 0.08));
    }
  }
  return { ...b, height: 0.05, radius: L / 2 };
}
function boardwalk(r, o) {
  const b = BUILDERS(), L = o.length ?? 4, W = o.width ?? 1.1, c = o.color ? new THREE.Color(o.color) : hsl(0.08, 0.35, 0.34);
  for (const x of [-W / 2 + 0.08, 0, W / 2 - 0.08]) board(b.pot, r, V3(x, 0.05, 0), V3(0.07, 0.1, L), shade(c, 0.7));
  const n = Math.round(L / 0.15);
  for (let i = 0; i < n; i++) board(b.pot, r, V3(0, 0.115, -L / 2 + (i + 0.5) * L / n), V3(W, 0.03, 0.135), c);
  return { ...b, height: 0.13, radius: L / 2 };
}

// ------------------------------------------------------------------------------------------- registry
const PROPS = {
  // rocks
  pebbles: { kind: 'rock', fn: (r, p) => { const b = BUILDERS(), n = p.count ?? 14, R = p.radius ?? 0.4; for (let i = 0; i < n; i++) { const a = r.float(0, 6.28), rr = Math.sqrt(r.next()) * R; rockMesh(b.pot, r, { nu: 12, nv: 7, size: r.float(0.02, 0.07), squash: r.float(0.45, 0.7), facet: 0.25, moss: 0 }, boxM(V3(Math.cos(a) * rr, 0, Math.sin(a) * rr), r.float(0, 6.28))); } return { ...b, height: 0.06, radius: R }; } },
  rock: { kind: 'rock', fn: (r, p) => { const b = BUILDERS(); const res = rockMesh(b.pot, r, { size: 0.35, moss: 0.15, ...p }); return { ...b, height: res.top, radius: res.radius }; } },
  mossyBoulder: { kind: 'rock', fn: (r, p) => { const b = BUILDERS(); const res = rockMesh(b.pot, r, { size: 0.9, squash: 0.7, facet: 0.35, moss: 0.85, ...p }); mossTufts(b.leaf, r, p.tufts ?? 40, res.radius * 0.6, res.top); return { ...b, height: res.top, radius: res.radius }; } },
  rockFormation: { kind: 'rock', fn: (r, p) => { // outcrop: big slabs + leaning boulders + scree
    const b = BUILDERS(), S = p.size ?? 1.5, n = p.count ?? 6; let H = 0;
    for (let i = 0; i < n; i++) { const a = i * 2.4 + r.float(-0.4, 0.4), d = i ? r.float(0.4, 1.0) * S : 0, s = S * (i ? r.float(0.35, 0.7) : 0.9);
      const res = rockMesh(b.pot, r, { size: s, squash: r.float(0.55, 0.95), stretch: r.float(1, 1.5), facet: 0.75, moss: p.moss ?? 0.3 }, boxM(V3(Math.cos(a) * d, -s * 0.15, Math.sin(a) * d), r.float(0, 6.28), r.float(-0.25, 0.25), r.float(-0.25, 0.25)));
      H = Math.max(H, res.top); }
    for (let i = 0; i < (p.scree ?? 18); i++) { const a = r.float(0, 6.28), d = S * r.float(0.9, 1.7); rockMesh(b.pot, r, { size: r.float(0.05, 0.14), facet: 0.6, moss: 0.1 }, boxM(V3(Math.cos(a) * d, 0, Math.sin(a) * d), r.float(0, 6.28))); }
    return { ...b, height: H, radius: S * 1.8 };
  } },
  steppingStone: { kind: 'rock', fn: (r, p) => { const b = BUILDERS(); rockMesh(b.pot, r, { size: 0.28, squash: 0.15, stretch: 1.25, facet: 0.85, moss: 0.1, ...p }); return { ...b, height: 0.05, radius: 0.35 }; } },
  // debris (scatter densely; each patch ~1.6 m across)
  leafLitter: { kind: 'debris', fn: (r, p) => debrisPatch(r, { leaves: 70, twigs: 2, ...p }) },
  pineNeedles: { kind: 'debris', fn: (r, p) => debrisPatch(r, { needles: 90, cones: 3, twigs: 2, ...p }) },
  twigs: { kind: 'debris', fn: (r, p) => debrisPatch(r, { twigs: 8, ...p }) },
  barkPieces: { kind: 'debris', fn: (r, p) => debrisPatch(r, { bark: 14, ...p }) },
  pinecones: { kind: 'debris', fn: (r, p) => debrisPatch(r, { cones: 7, radius: 0.5, ...p }) },
  mushrooms: { kind: 'debris', fn: (r, p) => debrisPatch(r, { mushrooms: 4, radius: 0.25, ...p }) },
  forestFloor: { kind: 'debris', fn: (r, p) => debrisPatch(r, { leaves: 40, needles: 30, twigs: 4, bark: 4, cones: 2, mushrooms: r.chance(0.4) ? 1 : 0, pebbles: 6, ...p }) },
  // planters (empty). Any potted plant accepts { pot, potRadius, potHeight, stand, standHeight, fill } as well.
  planter: { kind: 'planter', fn: (r, p) => { const b = BUILDERS(), R = p.radius ?? 0.2, H = p.height ?? 0.3; let y0 = 0;
    if (p.stand) y0 = addStand(b, r, p.stand, R, p.standHeight ?? 0.35);
    const t = BUILDERS(); const soilY = addPot(t, r, p.style ?? 'terracotta', R, H); addTopDressing(t, r, p.fill, potInnerRadius(p.style ?? 'terracotta', R, H), soilY);
    const m = new THREE.Matrix4().makeTranslation(0, y0, 0); for (const k of Object.keys(b)) b[k].append(t[k], m);
    return { ...b, height: y0 + H, radius: R * 1.3 }; } },
  planterBox: { kind: 'structure', fn: (r, p) => planterBox(r, p) },
  windowBox: { kind: 'structure', fn: (r, p) => planterBox(r, { width: 0.9, depth: 0.22, height: 0.2, color: '#f0eee8', fill: 'soil', ...p }) },
  raisedBed: { kind: 'structure', fn: (r, p) => raisedBed(r, p) },
  raisedBedCorten: { kind: 'structure', fn: (r, p) => raisedBed(r, { material: 'corten', height: 0.7, ...p }) },
  pergola: { kind: 'structure', fn: (r, p) => pergola(r, p) },
  fencePicket: { kind: 'structure', fn: (r, p) => fence(r, { style: 'picket', ...p }) },
  fenceSlat: { kind: 'structure', fn: (r, p) => fence(r, { style: 'slat', height: 1.8, ...p }) },
  fenceRail: { kind: 'structure', fn: (r, p) => fence(r, { style: 'rail', ...p }) },
  steppingPath: { kind: 'structure', fn: (r, p) => paverPath(r, { style: 'stepping', ...p }) },
  flagstonePath: { kind: 'structure', fn: (r, p) => paverPath(r, { style: 'flagstone', ...p }) },
  brickPath: { kind: 'structure', fn: (r, p) => paverPath(r, { style: 'pavers', ...p }) },
  boardwalk: { kind: 'structure', fn: (r, p) => boardwalk(r, p) },
};
Object.assign(SPECIES, PROPS);
HOOKS.stand = addStand; HOOKS.dressing = addTopDressing;
export const PROP_SPECIES = Object.keys(PROPS);
export { POT_NAMES };
