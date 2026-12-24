// Kodály körönd, the square itself: ring road, four green quarters, front-garden fences, statues, lamps and the end of the avenue.
import { THREE, Batch, OPP, ROAD, XK, at, block, blockAt, surface, poster, LIGHT } from './kit.js';
import { frameOf, letters, IRON, GREEN, building } from './facade.js';
import { statue, NAMES } from './korond-statue.js';

export const ZC = 22.6, D2R = Math.PI / 180;
/** radii and distances from the centre (u along the avenue, v across it) the neighbouring street can rely on */
export const KOROND = { x: XK, z: ZC, islandR: 24, paveIn: 32, paveOut: 36.5, fenceR: 36.7, house: 42, avenue: 7.7, strip: [7.7, 11.3], pavement: [17.3, 22.6], side: [3, 6], x0: 173, x1: 257, end: 300 };
const K = KOROND, m = (c, k) => ({ c, s: 'plain', m: k }), KERB = { c: '#a9a59c', s: 'concrete', m: 'granite' }, SLAB = m('#a9a69f', 'slabs'), ASPH = m('#4b4b4c', 'asphalt'), WORN = m('#666562', 'asphalt'), LAWN = m('#5b7a37', 'lawn'), PAINT = { c: '#d6d4cb', s: 'concrete' }, STONE = { c: '#c9bda3', s: 'concrete' }, GRIT = { c: '#c4b394', s: 'concrete' }, OAK = { c: '#8a5e38', s: 'wood' };
export const pol = (deg, r) => [Math.cos(deg * D2R) * r, Math.sin(deg * D2R) * r];
export const arc = (r, a, b, n, k) => Array.from({ length: n + 1 }, (_, i) => [...pol(a + ((b - a) * i) / n, r), ...(k === undefined ? [] : [k])]);
const bez = (A, B, C, n, k) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 1 - t; return [s * s * A[0] + 2 * s * t * B[0] + t * t * C[0], s * s * A[1] + 2 * s * t * B[1] + t * t * C[1], k]; });
/** quadrant: (u, v) both positive -> world */
export const quad4 = (sx, sz) => (p) => [XK + sx * p[0], ZC + sz * p[1], ...p.slice(2)];
let q, soft, glow, spots;
const flat = (x0, z0, x1, z1, y, c) => q.frame().quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c);
/** raised slab from an outline [[x, z, kerb?]...]; the kerb belongs to the edge that starts at the point */
function slab(P, y, col, { h = 0.2, tag = 'járda', kw = 0.17, kt = 0.007, kc = KERB, walk = true } = {}) {
  q.frame(); const V = P.map((p) => new THREE.Vector2(p[0], p[1])), area = THREE.ShapeUtils.area(V), n = P.length, s = area > 0 ? 1 : -1;
  for (const t of THREE.ShapeUtils.triangulateShape(V, [])) { const [a, b, c] = t.map((i) => [P[i][0], y, P[i][1]]); (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]) > 0 ? q.tri(a, c, b, col) : q.tri(a, b, c, col); }
  const nrm = (i) => { const a = P[i], b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(-(b[1] - a[1]) / L) * s, ((b[0] - a[0]) / L) * s]; };
  const inner = (i) => { const p = P[(i + n - 1) % n], A = nrm((i + n - 1) % n), B = nrm(i); if (!p[2] || !P[i][2]) { const N = P[i][2] ? B : A; return [P[i][0] + N[0] * kw, P[i][1] + N[1] * kw]; } const d = 1 + A[0] * B[0] + A[1] * B[1]; return [P[i][0] + ((A[0] + B[0]) * kw) / d, P[i][1] + ((A[1] + B[1]) * kw) / d]; };
  for (let i = 0; i < n; i++) { if (!P[i][2]) continue; const j = (i + 1) % n, a = P[i], b = P[j], t = y + kt, C = inner(j), D = inner(i), w = (e, Y) => [e[0], Y, e[1]]; if (s > 0) { q.quad(w(b, t), w(a, t), w(D, t), w(C, t), kc); q.quad(w(b, y - h), w(a, y - h), w(a, t), w(b, t), kc); } else { q.quad(w(a, t), w(b, t), w(C, t), w(D, t), kc); q.quad(w(a, y - h), w(b, y - h), w(b, t), w(a, t), kc); } }
  if (!walk) return; const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]);
  surface(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), y, tag, (x, z) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; });
}
/** low tube railing along points */
function low(P) { soft.frame(); for (let i = 0; i < P.length; i++) { const a = P[i]; soft.cyl(a[0], a[1], 0.022, 0.022, 0, 0.47, GREEN, 6); if (i === P.length - 1) break; const b = P[i + 1], [T, L] = frameOf(a, b); soft.tube([a[0], 0.47, a[1]], [b[0], 0.47, b[1]], 0.021, 0.021, GREEN, 6); soft.tube([a[0], 0.2, a[1]], [b[0], 0.2, b[1]], 0.012, 0.012, GREEN, 4); blockAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L, 0.06, T.r, -0.2, 0.62, 'korlát'); } }
const split = (a, b, d) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / d)); return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]); };

// ------------------------------------------------------------------ iron fence on a stone plinth
const pier = (p, r, big) => { const w = big ? 0.27 : 0.2, h = big ? 2.05 : 1.68; q.frame(at(p[0], 0, p[1], r)).box(-w - 0.04, -0.04, -w - 0.04, w + 0.04, 0.42, w + 0.04, STONE, 'b'); q.box(-w, 0.42, -w, w, h, w, STONE, 'tb'); q.box(-w + 0.07, 0.6, w, w - 0.07, h - 0.16, w + 0.02, STONE, 'k'); q.box(-w - 0.06, h, -w - 0.06, w + 0.06, h + 0.09, w + 0.06, STONE); q.lathe([[w * 1.25, h + 0.09], [0.001, h + 0.24]], 0, 0, STONE, 4, Math.PI / 4, Math.PI * 2.25); if (big) { soft.frame(at(p[0], 0, p[1], r)).lathe([[0.07, h + 0.17], [0.06, h + 0.25], [0.13, h + 0.31], [0.18, h + 0.42], [0.13, h + 0.54], [0, h + 0.6]], 0, 0, STONE, 10); } blockAt(p[0], p[1], 2 * w + 0.08, 2 * w + 0.08, r, -0.2, 2.2, 'pillér'); };
function bars(L, y0, y1, step = 0.17, rich = true) { // in the current frame of q, from 0 to L
  for (const y of [y0 + 0.1, y1 - 0.2]) q.box(0, y, -0.017, L, y + 0.035, 0.017, IRON); q.box(0, y1 - 0.42, -0.012, L, y1 - 0.4, 0.012, IRON); const n = Math.max(2, Math.round(L / step));
  for (let i = 1; i < n; i++) { const x = (L * i) / n, r = 0.0095, t = y1 + (i % 2 ? 0.02 : -0.05); q.box(x - r, y0, -r, x + r, t, r, IRON, 'tb'); q.lathe([[0.024, t], [0.001, t + 0.12]], x, 0, IRON, 4); if (rich && i % 4 === 2) { const R = 0.095, y = y1 - 0.29, O = 0.017; for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.2832, e = ((k + 1) / 6) * 6.2832, p = (t2, s, z) => [x + Math.cos(t2) * s, y + Math.sin(t2) * s, z]; q.quad(p(a, R - O, 0.012), p(a, R, 0.012), p(e, R, 0.012), p(e, R - O, 0.012), IRON); q.quad(p(e, R - O, -0.012), p(e, R, -0.012), p(a, R, -0.012), p(a, R - O, -0.012), IRON); } } }
}
function fence(a, b, plain) { const [T, L] = frameOf(a, b); q.frame(T).box(0, -0.04, -0.15, L, 0.34, 0.15, STONE, 'blr'); q.box(0, 0.34, -0.18, L, 0.42, 0.18, STONE, 'lr'); bars(L, 0.42, 1.62, plain ? 0.24 : 0.17, !plain); blockAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L, 0.36, T.r, -0.2, 1.7, 'kerítés'); }
function frontGarden(M, id) {
  const MID = 57.2, G = 1.95, lawn = [...arc(36.6, 38.2, 80.55, 14), [6.05, 41.3], ...arc(42.4, 81.6, 32.7, 14), [34.6, 22.65]]; slab(lawn.map(M), 0.02, LAWN, { tag: 'előkert' });
  // path from the gate to the portal
  const [c, s] = pol(MID, 1), P = (r, t) => M([c * r - s * t, s * r + c * t]), Pk = (r, t, k) => [...P(r, t), k]; slab([Pk(36.42, -1.05, 1), Pk(42.3, -1.05, 0), Pk(42.3, 1.05, 1), Pk(36.42, 1.05, 0)], 0.045, SLAB, { h: 0.06, kw: 0.09, tag: 'előkert' });
  for (const t of [0, 1]) { const a = t ? MID + G : MID - G, e = t ? 80.3 : 38.4, n = 4, A = Array.from({ length: n + 1 }, (_, i) => M(pol(a + ((e - a) * i) / n, K.fenceR))); A.push(M(t ? [6.2, 38.6] : [31.6, 22.8]), M(t ? [6.2, 40.2] : [33.9, 22.8])); for (let i = 0; i < A.length - 1; i++) { fence(A[i], A[i + 1]); pier(A[i], frameOf(A[i], A[i + 1])[0].r, i === 0); }
    // open gate leaf, turned inwards
    const h = P(K.fenceR + 0.03, (t ? 1 : -1) * 0.97), f = P(K.fenceR + 0.97, (t ? 1 : -1) * 1.06), [T, L] = frameOf(h, f); q.frame({ ...T, y: 0.05 }); bars(L, 0.05, 1.75, 0.13); for (const x of [0, L - 0.035]) q.box(x, 0.02, -0.02, x + 0.035, 1.82, 0.02, IRON); q.box(0.035, 0.05, -0.008, L - 0.035, 0.5, 0.008, IRON); blockAt((h[0] + f[0]) / 2, (h[1] + f[1]) / 2, L, 0.05, T.r, 0, 1.9, 'kapu'); }
  // planting: clipped box along the fence, roses behind it, balls beside the path, a small tree on each side
  const rot = (deg) => { const [T] = frameOf(M(pol(deg - 1, 38)), M(pol(deg + 1, 38))); return T.r; }, put = (sp, deg, r, h, rr, x = {}) => { const [a, z] = M(pol(deg, r)); spots.push({ sp, x: a, y: 0.015, z, h, r: rr, seed: 1, ...x }); };
  for (const d of [41.4, 44.95, 48.5, 52.05, 62.35, 65.9, 69.45, 73, 76.55]) put('hedge', d, 37.5, 0.62, 1.4, { rot: rot(d), fit: false, params: { w: 2.3, h: 0.62, d: 0.5, cards: 210, cardSize: 0.24 } });
  for (const d of [46.5, 49, 51.5, 62.9, 65.4, 67.9]) put('roseBush', d, 38.9, 0.95, 0.55); for (const [d, r] of [[54.4, 39], [60, 39], [54.6, 40.6], [59.8, 40.6]]) put('topiaryBall', d, r, 1.05, 0.5); for (const d of [44.4, 70]) { put('shadeTree', d, 39.4, 4.7, 1.35, { params: { form: 1, height: 11 } }); const [a, z] = M(pol(d, 39.4)); blockAt(a, z, 0.2, 0.2, 0, 0, 2, 'fa'); } void id;
}

// ------------------------------------------------------------------ lamps
const LAMPS = [];
function lantern(T, s = 1) { q.frame(T); const g = glow.frame(T); q.lathe([[0.03 * s, 0], [0.13 * s, 0.05 * s], [0.13 * s, 0.075 * s]], 0, 0, GREEN, 6); g.lathe([[0.115 * s, 0.075 * s], [0.18 * s, 0.46 * s]], 0, 0, '#ffe3b0', 6); q.lathe([[0.17 * s, 0.4549 * s], [0.215 * s, 0.455 * s], [0.215 * s, 0.485 * s], [0.12 * s, 0.6 * s], [0.07 * s, 0.67 * s], [0, 0.76 * s]], 0, 0, GREEN, 6); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832, c = Math.cos(a), k = -Math.sin(a); q.tube([c * 0.119 * s, 0.07 * s, k * 0.119 * s], [c * 0.186 * s, 0.47 * s, k * 0.186 * s], 0.009 * s, 0.009 * s, GREEN, 4); } }
function lamp([x, z], y = 0, real = true) { const h = 4.9; q.frame(at(x, y, z)).lathe([[0.25, 0], [0.25, 0.1], [0.2, 0.14], [0.2, 0.6], [0.24, 0.66], [0.15, 0.78]], 0, 0, GREEN, 8); soft.frame(at(x, y, z)).lathe([[0.15, 0.78], [0.1, 1.05], [0.07, 1.25], [0.095, 1.3], [0.07, 1.35], [0.05, 3.4], [0.08, 3.46], [0.05, 3.55], [0.045, h]], 0, 0, GREEN, 10); lantern(at(x, y + h, z), 1.25); blockAt(x, z, 0.5, 0.5, 0, -0.2, 3, 'lámpa'); if (real) LAMPS.push([x, y + h + 0.3, z]); }
/** near the körönd the ten free outdoor lights of the kit belong to the lamps of the square (they serve the courtyard of No. 63 otherwise) */
function lampLights(b) {
  const c = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); c.frustumCulled = false; c.raycast = () => {}; let mine = false, keep = null; const N = Math.min(LAMPS.length, LIGHT.uOP.value.length), col = new THREE.Color('#ffc98a');
  const back = () => { mine = false; if (keep) { LIGHT.uON.value = keep.n; keep.p.forEach((v, i) => LIGHT.uOP.value[i].copy(v)); keep.c.forEach((v, i) => LIGHT.uOC.value[i].copy(v)); } };
  c.onBeforeRender = (r, s, cam) => { const night = LIGHT.uLampC.value.x > 0; if (mine && LIGHT.uON.value !== N) mine = false; const want = night && cam.position.x > 135; if (want && !mine) { keep = { n: LIGHT.uON.value, p: LIGHT.uOP.value.map((v) => v.clone()), c: LIGHT.uOC.value.map((v) => v.clone()) }; LIGHT.uON.value = N; for (let i = 0; i < N; i++) { LIGHT.uOP.value[i].set(...LAMPS[i]); LIGHT.uOC.value[i].set(col.r, col.g, col.b).multiplyScalar(5); } mine = true; } else if (!want && mine) back(); }; b.objects.push(c);
}
function bench(x, z, rot) { const T = at(x, 0, z, rot); q.frame(T); for (const u of [-0.72, 0.72]) { soft.frame(T).path([[u, 0, 0.24], [u, 0.22, 0.2], [u, 0.42, 0.24], [u, 0.42, -0.2], [u, 0.86, -0.32]], 0.022, IRON, 6); soft.path([[u, 0, -0.3], [u, 0.2, -0.2], [u, 0.42, -0.2]], 0.022, IRON, 6); } for (let i = 0; i < 5; i++) q.box(-0.9, 0.442, -0.18 + i * 0.088, 0.9, 0.472, -0.105 + i * 0.088, OAK); for (let i = 0; i < 4; i++) { const h = 0.52 + i * 0.09, d = -0.2 - (h - 0.42) * 0.27; q.box(-0.9, h, d + 0.02, 0.9, h + 0.07, d + 0.045, OAK); } blockAt(x, z, 1.8, 0.6, rot, 0, 0.9, 'pad'); }
const plane = (x, z, h, r, y = 0.01) => { spots.push({ sp: 'shadeTree', x, y, z, h, r, reach: 1, seed: 1, params: { form: 1, height: 11 } }); };

// ------------------------------------------------------------------ one quarter: island, pavement, kerbs
function quarter(sx, sz, i) {
  const M = quad4(sx, sz), W = sx < 0, U = W ? 42 : 85, map = (P) => P.map(M);
  // green quarter
  const isl = (d, k) => [...bez([3 + d, 9.7 + d], [3 + d, 7.7 + d], [5 + d, 7.7 + d], 4, k), ...bez([20.6 - d * 1.4, 7.7 + d], [22.73 - d * 1.4, 7.7 + d], pol(23.6 + d * 0.4, 24 - d), 4, k), ...arc(24 - d, 27.5, 79, 14, k), ...bez(pol(80.2 - d, 24 - d), [3 + d, 23.81 - d], [3 + d, 21.6 - d], 4, k)];
  slab(map(isl(0, 1)), 0.02, LAWN, { tag: 'gyep' });
  const S = [11.4, 13.4], E = [21.9, 9.0], dx = S[0] - E[0], dz = S[1] - E[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, w = 1.05, pathA = [[E[0] + nx * w, E[1] + nz * w, 1], [S[0] - (dx / L) * 2.5 + nx * w, S[1] - (dz / L) * 2.5 + nz * w, 0], [S[0] - (dx / L) * 2.5 - nx * w, S[1] - (dz / L) * 2.5 - nz * w, 1], [E[0] - nx * w, E[1] - nz * w, 0]];
  slab(map(pathA), 0.042, GRIT, { h: 0.06, kw: 0.08, tag: 'sétány' }); slab(map(Array.from({ length: 20 }, (_, k) => [S[0] + Math.cos((k / 20) * 6.2832) * 2.75, S[1] + Math.sin((k / 20) * 6.2832) * 2.75, 1])), 0.05, GRIT, { h: 0.06, kw: 0.1, tag: 'sétány' });
  { // railing with the gap at the path
    const p = isl(0.45), R = [[3.45, 21], ...split([3.45, 21], [3.45, 10.2], 2).slice(1), ...split([5.4, 8.15], [19.6, 8.15], 2)], Q = [...arc(23.55, 25.6, 79.6, 13)]; void p; low(map(R)); low(map(Q)); }
  const [sX, sZ] = M(S), [eX, eZ] = M(E), face = Math.atan2(eX - sX, eZ - sZ); statue(q, soft, at(sX, 0.05, sZ, face), i); blockAt(sX, sZ, 2.0, 2.0, face, 0, 4, 'szobor');
  for (const d of [-0.9, 0.9, 2.2, -2.2]) spots.push({ sp: 'roseBush', x: sX + Math.cos(-face + (d > 0 ? 0 : Math.PI)) * 1.75 + Math.sin(face) * (Math.abs(d) > 1 ? -0.9 : 0.4), y: 0.04, z: sZ + Math.sin(-face + (d > 0 ? 0 : Math.PI)) * 1.75 + Math.cos(face) * (Math.abs(d) > 1 ? -0.9 : 0.4), h: 0.7, r: 0.4, seed: 1 });
  for (const [u, v, h] of [[6.3, 10.8, 14.2], [6.6, 20, 15.6], [15.9, 14.9, 14.9]]) { const [x, z] = M([u, v]); plane(x, z, h + 0.5 * Math.sin(x + z), 6); blockAt(x, z, 0.55, 0.55, 0, 0, 3, 'fa'); }
  // outer pavement, round into the side street
  const pv = [[U, 17.3, 1], ...bez([29.12, 17.3], [26.92, 17.3], pol(36.66, 32), 5, 1), ...arc(32, 39, 79, 13, 1), ...bez(pol(80.68, 32), [3, 31.86], [3, 34.06], 5, 1), [3, 62, 1], [6, 62, 0], [6, 36, 0], ...arc(36.5, 80.5, 38.26, 14, 0), [U, 22.6, 0]]; slab(map(pv), 0, SLAB);
  // green strip of the avenue: paved nose, then lawn
  const T = W ? 13.5 : 11.3, mid = (7.7 + T) / 2, R = (T - 7.7) / 2, nose = [[39.8, 7.7, 1], ...arc(R, 270, 90, 8, 1).map(([a, b, k]) => [33.4 + R + a * 1, mid + b, k]).map(([a, b, k]) => [a, b, k]), [39.8, T, 0]]; slab(map(nose), 0.03, SLAB, { tag: 'sziget' }); slab(map([[U, 7.7, 0], [39.8, 7.7, 0], [39.8, T, 1], [U, T, W ? 1 : 0]].map((p, k) => (k === 0 ? [p[0], p[1], 1] : p)).map((p, k) => (k === 0 ? p : p))), 0.03, LAWN, { tag: 'gyep' });
  { const a = [40.1, 8.05], e = [U - (W ? 0.05 : 0.4), 8.05], c = [40.1, T - 0.35], f = [U - (W ? 0.3 : 0.4), T - 0.35]; low(map(split(a, e, 2.6))); low(map(split(a, c, 2))); low(map(split(c, f, 2.6))); }
  if (W) { const [x, z] = M([41, 10.2]); plane(x - sx * 0.4, z, 11.5, 3.6, 0.03); blockAt(x, z, 0.4, 0.4, 0, 0, 3, 'fa'); } else for (let u = 43.5; u < 128; u += 8) { const [x, z] = M([u, 9.5]); plane(x, z, 11 + Math.sin(u * 3), 3.8, 0.03); if (u < 86) blockAt(x, z, 0.4, 0.4, 0, 0, 3, 'fa'); }
  for (const d of [43.5, 70.5]) lamp(M(pol(d, 32.75))); { const [x, z] = M([34.8, mid]); lamp([x, z], 0.03, W || sz > 0); }
  for (const d of [49, 66]) { const [x, z] = M(pol(d, 35.6)), [cx, cz] = M([0, 0]); bench(x, z, Math.atan2(cx - x, cz - z)); }
}
function markings() {
  const y = ROAD + 0.009, L = (x0, z0, x1, z1) => q.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], PAINT); q.frame();
  for (const [a, b] of [[173, 175.4], [179.6, 190.5], [239.5, 250.4], [254.6, 345]]) { L(a, 22.42, b, 22.54); L(a, 22.66, b, 22.78); } for (const z of [18.7, 26.38]) for (const [a, b] of [[181.1, 207], [223, 249], [257.1, 340]]) for (let x = a; x < b; x += 6) L(x, z, x + 3, z + 0.12);
  for (const s of [-1, 1]) { const a = XK + s * 37.6 - 1.5; for (let z = 15.25; z < 30; z += 1) L(a, z, a + 3, z + 0.5); for (const k of [-1, 1]) { for (let v = s < 0 ? 13.85 : 11.65; v < 17; v += 1) L(a, ZC + k * v + (k < 0 ? -0.5 : 0), a + 3, ZC + k * v + (k < 0 ? 0 : 0.5)); for (let u = 24.3; u < 33; u += 1) L(XK + s * u - 0.25, ZC + k * 9.5 - 1.2, XK + s * u + 0.25, ZC + k * 9.5 + 1.2); for (let u = -2.6; u < 2.7; u += 1) L(XK + u - 0.25 + 0.1, ZC + k * 36 - 1.5, XK + u + 0.25 + 0.1, ZC + k * 36 + 1.5); } }
}

// ------------------------------------------------------------------ the avenue goes on: fences of the villas, trees, the column of the Heroes far away
function beyond() {
  for (const s of [-1, 1]) { const M = quad4(1, s), P = (a) => a.map(M); slab(P([[49, 22.6, 0], [135, 22.6, 0], [135, 60, 0], [49, 60, 0]]), 0.005, LAWN, { walk: false }); slab(P([[85, 17.3, 1], [130, 17.3, 0], [130, 22.6, 0], [85, 22.6, 0]]), 0, SLAB, { walk: false }); slab(P([[85, 7.7, 1], [130, 7.7, 0], [130, 11.3, 1], [85, 11.3, 0]]), 0.03, LAWN, { walk: false });
    const F = [[49.2, 22.8], [52.8, 22.8], [56.4, 22.8], [60, 22.8], [63.6, 22.8], [67.2, 22.8], [70.8, 22.8], [74.4, 22.8], [78, 22.8], [81.6, 22.8], [85.2, 22.8]].map(M); F.forEach((p, i) => { pier(p, 0, false); if (i < F.length - 1) fence(p, F[i + 1], true); });
    for (const [u, v, h] of [[51.5, 26, 9], [51.5, 36, 12], [70, 27, 8], [70, 38, 13], [87, 25.5, 10], [91, 31, 13], [97, 26, 12], [103, 32, 14], [109, 26, 12], [116, 30, 14], [123, 26, 13], [131, 20, 13], [133, 27, 14], [131.5, 13, 12]]) { const [x, z] = M([u, v]); plane(x, z, h, h * 0.42, 0); }
    for (let u = 87; u < 128; u += 2.4) { const [x, z] = M([u, 23]); spots.push({ sp: 'hedge', x, y: 0, z, h: 1.3, r: 1.4, seed: 2, rot: 0, fit: false, params: { w: 2.5, h: 1.3, d: 0.7, cards: 220 } }); } }
  const x = 352, c = { c: '#cfc6b2', s: 'concrete' }, z = { c: '#5f7466', s: 'metal' }; flat(345, -40, 380, 86, ROAD, SLAB); q.frame(at(x, 0, ZC)); q.box(-3, -0.2, -3, 3, 1.4, 3, c, 'b'); q.box(-1.3, 1.4, -1.3, 1.3, 3, 1.3, c, 'b'); soft.frame(at(x, 0, ZC)).lathe([[0.85, 3], [0.7, 3.4], [0.62, 13], [0.95, 13.6], [0.95, 14], [0, 14]], 0, 0, c, 12); soft.lathe([[0.3, 14], [0.26, 15], [0.34, 15.6], [0.15, 16], [0.16, 16.3], [0, 16.5]], 0, 0, z, 8); q.box(-0.1, 15, -1.1, 0.1, 15.9, 1.1, z);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = 0.2 + i * 0.16, r = 19, X = r - 8 - Math.cos(a) * r * 0.2, Zz = s * (3.5 + i * 2.6); q.frame(at(x, 0, ZC)).box(X - 0.45, -0.1, Zz - 0.45, X + 0.45, 5.4, Zz + 0.45, c, 'b'); if (i < 5) q.box(X - 0.6, 5.4, Math.min(Zz, Zz + s * 2.6) - 0.5, X + 0.7, 6.3 + i * 0.002, Math.max(Zz, Zz + s * 2.6) + 0.5, c); }
  block(299.6, -1, -20, 300.6, 6, 70, 'vége');
}
export function buildGround(out) {
  spots = out; const b = new Batch('korond-ter'); q = b.to().frame(); soft = b.to('soft').frame(); glow = b.to('glow').frame();
  flat(K.x0, 14.9, 345, 30.3, ROAD, ASPH); surface(K.x0, 14.9, 300, 30.3, ROAD, 'úttest'); for (const s of [-1, 1]) { const z = (a, e) => [ZC + Math.min(s * a, s * e), ZC + Math.max(s * a, s * e)]; const R = (x0, v0, x1, v1) => { const [a, e] = z(v0, v1); flat(x0, a, x1, e, ROAD, WORN); surface(x0, a, x1, e, ROAD, 'úttest'); }; R(K.x0, 7.7, 345, 33); R(XK - 3.2, 33, XK + 3.2, 62); R(XK - 30, 62, XK + 30, 66.6);
    // the side street is closed by a plain house
    const Q = [[XK - 22, ZC + s * 66.6], [XK + 22, ZC + s * 66.6]], h = new Batch('x'); h.g = b.g; h.set = (b.set ||= { p: [], n: [], w: [], s: [] }); building(h, s < 0 ? Q : Q.reverse(), { h: [4.8, 4.3, 4.0, 3.7], ax: 5.5, c: s < 0 ? '#cbbfa5' : '#d0a58c', heads: ['flat', 'key', 'key'], ground: 'rect', apron: null, quoin: false }); { const [a, e] = z(61, 63); block(XK - 6, -1, a, XK + 6, 9, e, 'vége'); } }
  let i = 0; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { quarter(sx, sz, i++); frontGarden(quad4(sx, sz)); } markings(); beyond(); lampLights(b);
  // street name plates on posts
  const nm = letters('KODÁLY KÖRÖND', '#1c2a55', '#f3f1ea', 'Arial'); for (const [sx, sz] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) { const [x, z] = quad4(sx, sz)([28.6, 18.2]), T = at(x, 0, z, sz < 0 ? 0 : Math.PI); soft.frame(at(x, 0, z)).cyl(0, 0, 0.03, 0.03, 0, 2.85, GREEN, 8, 't'); q.frame(T).box(-0.55, 2.5, 0.032, 0.55, 2.76, 0.05, GREEN); poster(T, 0, 2.63, 0.054, 1.06, 0.22, 150, nm, { key: 'korond-nev', glow: 0.2 }); const T2 = at(x, 0, z, sz < 0 ? Math.PI : 0); poster(T2, 0, 2.63, -0.028, 1.06, 0.22, 150, nm, { key: 'korond-nev', glow: 0.2 }); blockAt(x, z, 0.1, 0.1, 0, 0, 3, 'tábla'); }
  q.frame(); return b;
}
void OPP; void NAMES;
