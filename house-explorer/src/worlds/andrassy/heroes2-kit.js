// Stonework for the named palaces of heroes2.js: mitred strips round a jogged outline, real rustication, columns, low relief,
// statues, pavilion roofs. All of it draws into the solid (flat) and soft (smooth) layer of one Batch in the frame of a face.
import { at, pane } from './kit.js';
import { IRON, archRing, archWall, arcPts, console_, frameOf, holed, run } from './facade.js';

export const st = (c, m, s = 'concrete') => (m ? { c, s, m } : { c, s });
export const BRONZE = { c: '#6e5836', s: 'metal' }, GILT = { c: '#b8935a', s: 'metal' };
/** frame moved along the face (u), up (y), out (z) and turned by r */
export const sub = (T, u, y, z, r = 0) => { const P = at(T.x + u * T.c + z * T.s, T.y + y, T.z - u * T.s + z * T.c); P.c = T.c * Math.cos(r) - T.s * Math.sin(r); P.s = T.s * Math.cos(r) + T.c * Math.sin(r); return P; };

/** the faces of an outline, with the mitre at both ends (tan of half the turn; 0 = free end) */
export function outline(b, pts) {
  const F = pts.slice(1).map((p, i) => { const [T, L] = frameOf(pts[i], p); return { T, L, mL: 0, mR: 0 }; });
  F.forEach((f, i) => { if (!i) return; const p = F[i - 1].T, q = f.T; f.mL = F[i - 1].mR = Math.tan(Math.atan2(q.s * p.c - q.c * p.s, q.c * p.c + q.s * p.s) / 2); });
  b.set ||= { p: [], n: [], w: [], s: [] }; return F;
}
/** one moulding round all faces */
export const strip = (g, F, prof, y, col) => { for (const f of F) run(g.frame(f.T), prof, 0, f.L, y, col, f.mL, f.mR); };
/** blocks (modillions, dentils) under a cornice */
export function teeth(g, L, y0, y1, z, step, w, col, m = 0.3) { const n = Math.max(1, Math.round((L - 2 * m) / step)); if (L < 1) return; for (let i = 0; i <= n; i++) { const u = m + ((L - 2 * m) * i) / n; g.box(u - w / 2, y0, 0, u + w / 2, y1, z, col, 'kt'); } }

// ------------------------------------------------------------------ smooth surfaces
/** quad with its own four normals */
function sq(g, P, N, col) {
  const n0 = g.n; g.quad(...P, col); if (g.n === n0) return; const { T } = g, a = g.a.n;
  [0, 1, 2, 0, 2, 3].forEach((k, i) => { const [x, y, z] = N[k], L = Math.hypot(x, y, z) || 1, o = (n0 + i) * 4; a[o] = Math.round(((x * T.c + z * T.s) / L) * 127); a[o + 1] = Math.round((y / L) * 127); a[o + 2] = Math.round(((-x * T.s + z * T.c) / L) * 127); });
}
/** turned round an axis that points out of the wall: profile [[r, z], ...] from the inside to the outside */
export function disc(g, prof, u, y, col, seg = 16, a0 = 0, a1 = Math.PI * 2) {
  for (let i = 0; i < prof.length - 1; i++) { const [r0, z0] = prof[i], [r1, z1] = prof[i + 1], nr = -(z1 - z0), nz = r1 - r0;
    for (let k = 0; k < seg; k++) { const s = a0 + ((a1 - a0) * k) / seg, t = a0 + ((a1 - a0) * (k + 1)) / seg, p = (r, z, q) => [u + Math.cos(q) * r, y + Math.sin(q) * r, z], n = (q) => [Math.cos(q) * nr, Math.sin(q) * nr, nz]; if (r0 < 1e-5) { g.tri(p(0, z0, s), p(r1, z1, s), p(r1, z1, t), col); continue; } sq(g, [p(r0, z0, s), p(r1, z1, s), p(r1, z1, t), p(r0, z0, t)], [n(s), n(s), n(t), n(t)], col); } }
}
/** turned round the vertical with folds: radius times mod(angle, height) */
export function rev(g, prof, x, z, col, seg = 12, mod = () => 1, a0 = 0, a1 = Math.PI * 2) {
  const p = (r, y, t) => { const q = r * mod(t, y); return [x + Math.cos(t) * q, y, z - Math.sin(t) * q]; }, da = (a1 - a0) / seg;
  for (let i = 0; i < prof.length - 1; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], ny = r0 - r1, h = y1 - y0;
    for (let k = 0; k < seg; k++) { const s = a0 + da * k, t = s + da, n = (q, y) => { const e = 0.05, m = mod(q, y), d = (mod(q + e, y) - mod(q - e, y)) / (2 * e) / m, c = Math.cos(q), w = Math.sin(q); return [(c + d * w) * h, ny, (-w + d * c) * h]; }; sq(g, [p(r0, y0, s), p(r0, y0, t), p(r1, y1, t), p(r1, y1, s)], [n(s, y0), n(t, y0), n(t, y1), n(s, y1)], col); } }
}
/** low relief: a contour (counter-clockwise, star-shaped round c) that swells to depth d */
export function relief(g, P, c, d, col, { x = 0, y = 0, z = 0, s = 1, flip = 1, rings = [[1, 0, 0.35], [0.9, 0.62, 0.7], [0.55, 0.92, 2.5]] } = {}) {
  const n = P.length, pt = ([a, b], k, h) => [x + flip * s * (c[0] + (a - c[0]) * k), y + s * (c[1] + (b - c[1]) * k), z + d * h], nr = ([a, b], w) => { const e = Math.hypot(a - c[0], b - c[1]) || 1; return [(flip * (a - c[0])) / e, (b - c[1]) / e, w]; }, top = [x + flip * s * c[0], y + s * c[1], z + d];
  for (let i = 0; i < n; i++) { let p = P[i], q = P[(i + 1) % n]; if (flip < 0) [p, q] = [q, p]; for (let j = 0; j < rings.length - 1; j++) { const [k0, h0, w0] = rings[j], [k1, h1, w1] = rings[j + 1]; sq(g, [pt(p, k0, h0), pt(q, k0, h0), pt(q, k1, h1), pt(p, k1, h1)], [nr(p, w0), nr(q, w0), nr(q, w1), nr(p, w1)], col); } const [k, h] = rings.at(-1); g.tri(pt(p, k, h), pt(q, k, h), top, col); }
}

// ------------------------------------------------------------------ walls and openings
/** courses of real, proud stones (they hit the joints of the 'rustic' pattern); hw(y) = half width kept free round u */
export function rust(g, a, e, y0, y1, u, hw, col, p = 0.045) {
  for (let j = Math.round(y0 / 0.42); (j + 1) * 0.42 <= y1 + 0.1; j++) { const b0 = Math.max(y0, j * 0.42 + 0.025), b1 = Math.min(y1, j * 0.42 + 0.395); if (b1 - b0 < 0.1) continue; const w = Math.max(hw(b0), hw(b1), hw((b0 + b1) / 2)); if (w <= 0) g.box(a, b0, 0, e, b1, p, col, 'k'); else { if (u - w > a + 0.05) g.box(a, b0, 0, u - w, b1, p, col, 'k'); if (u + w < e - 0.05) g.box(u + w, b0, 0, e, b1, p, col, 'k'); } }
}
export const archHalf = (r, ys, sill = -1) => (y) => (y < sill ? 0 : y <= ys ? r : y < ys + r ? Math.sqrt(r * r - (y - ys) ** 2) : 0);
/** timber of an arched window: posts, bars, arch */
export function archFrame(g, u, r, y0, ys, z, col, { mull = 1, bars = [], f = 0.07 } = {}) {
  for (const s of [-1, 1]) { const x = u + s * (r - f / 2); g.box(x - f / 2, y0, z, x + f / 2, ys, z + 0.06, col, 'kbt'); } g.box(u - r + f, y0, z, u + r - f, y0 + f, z + 0.06, col, 'klrb'); g.box(u - r, ys - 0.05, z, u + r, ys + 0.05, z + 0.08, col, 'klr');
  for (let i = 1; i <= mull; i++) { const x = u - r + (2 * r * i) / (mull + 1), t = ys + Math.sqrt(r * r - (x - u) ** 2) - 0.02; g.box(x - 0.035, y0 + f, z, x + 0.035, t, z + 0.055, col, 'kbt'); } for (const y of bars) g.box(u - r + f, y - 0.022, z, u + r - f, y + 0.022, z + 0.045, col, 'klr');
  const A = arcPts(u, r - f, ys, 10), B = arcPts(u, r, ys, 10); for (let i = 0; i < 10; i++) { g.quad([...A[i], z + 0.06], [...A[i + 1], z + 0.06], [...B[i + 1], z + 0.06], [...B[i], z + 0.06], col); g.quad([...A[i], z], [...A[i + 1], z], [...A[i + 1], z + 0.06], [...A[i], z + 0.06], col); }
}
/** wall panel with an arched window: skin, reveal, glass, timber */
export function archWin(b, T, a, e, y0, y1, u, r, sill, ys, wall, o = {}) {
  const g = b.to().frame(T), d = o.d || 0.32; if (sill > y0) { g.quad([a, y0, 0], [e, y0, 0], [e, sill, 0], [a, sill, 0], wall); g.quad([u - r, sill, 0], [u + r, sill, 0], [u + r, sill, -d], [u - r, sill, -d], o.rev || wall); }
  archWall(g, a, e, sill, y1, u, r, ys, d, wall, o.rev || wall); if (o.glass !== false) { pane(b.set, T, u, (sill + ys + r) / 2, r, (ys + r - sill) / 2, -d + 0.03, o.seed || u + y0, o.lit ?? 0.5); archFrame(g, u, r, sill, ys, -d + 0.04, o.f, { mull: o.mull, bars: o.bars }); }
}
/** wall panel with a rectangular window */
export function rectWin(b, T, a, e, y0, y1, u, w, v0, v1, wall, o = {}) {
  const g = b.to().frame(T), d = o.d || 0.26; holed(g, a, e, y0, y1, u - w / 2, u + w / 2, v0, v1, d, wall, o.rev || wall); pane(b.set, T, u, (v0 + v1) / 2, w / 2, (v1 - v0) / 2, -d + 0.03, o.seed || u + y0, o.lit ?? 0.5);
  const z = -d + 0.04, f = 0.075, A = u - w / 2, B = u + w / 2, t = v0 + (v1 - v0) * 0.7, c = o.f; g.box(A, v0, z, A + f, v1, z + 0.06, c, 'klbt'); g.box(B - f, v0, z, B, v1, z + 0.06, c, 'krbt'); g.box(A + f, v0, z, B - f, v0 + f, z + 0.06, c, 'klrb'); g.box(A + f, v1 - f, z, B - f, v1, z + 0.06, c, 'klrt'); g.box(A + f, t - 0.045, z, B - f, t + 0.045, z + 0.08, c, 'klr'); g.box(u - 0.05, v0 + f, z, u + 0.05, v1 - f, z + 0.07, c, 'kbt');
}
/** arch moulding that also runs down the jambs to the sill */
export function archDress(g, u, r, sill, ys, col, { w = 0.2, z = 0.06, key = true } = {}) { archRing(g, u, r, ys, 0, col, { w, z, key }); for (const s of [-1, 1]) g.box(u + Math.min(s * r, s * (r + w)), sill, 0, u + Math.max(s * r, s * (r + w)), ys - 0.16, z, col, 'kt'); }
/** two carved leaves and a fanlight in an arch (the opening stands on the pavement) */
export function portal(b, T, u, r, ys, d, col, seed = 3) {
  const g = b.to().frame(T), z = -d + 0.04, W = r; pane(b.set, T, u, ys + r / 2, r, r / 2, z + 0.01, seed, 1);
  for (const s of [-1, 1]) { const A = u + (s < 0 ? -W : 0.012), B = u + (s < 0 ? -0.012 : W), m = (A + B) / 2, h = ys - 0.12; g.box(A, 0.02, z, B, h, z + 0.07, col, 'k');
    for (const [p, q] of [[0.18, 0.86], [0.98, h * 0.7], [h * 0.7 + 0.12, h - 0.14]]) { const x0 = A + 0.13, x1 = B - 0.13, o = 0.035, k = 0.09, zz = z + 0.07; for (const [a, c, e, f] of [[x0, p, x1, p + k], [x0, q - k, x1, q], [x0, p + k, x0 + k, q - k], [x1 - k, p + k, x1, q - k]]) g.box(a, c, zz, e, f, zz + o, col, 'k'); if (q - p > 0.45) { const M = (p + q) / 2, hh = (q - p) / 2 - 0.17, hw = (x1 - x0) / 2 - 0.17; if (hw > 0.05) for (const [P0, P1] of [[[m - hw, M], [m, M - hh]], [[m, M - hh], [m + hw, M]], [[m + hw, M], [m, M + hh]], [[m, M + hh], [m - hw, M]]]) g.tri([...P0, zz + 0.004], [...P1, zz + 0.004], [m, M, zz + 0.032], col); } }
    disc(b.to('soft').frame(T), [[0.045, 0], [0.065, 0.025], [0.085, 0]].map(([p, q]) => [p, q + z + 0.12]), u + s * 0.2, 1.22, GILT, 10); g.box(u + s * 0.2 - 0.025, 1.28, z + 0.07, u + s * 0.2 + 0.025, 1.34, z + 0.15, GILT); }
  g.box(u - 0.035, 0.05, z + 0.07, u + 0.035, ys - 0.12, z + 0.12, col, 'k'); g.box(u - W, ys - 0.12, z, u + W, ys + 0.06, z + 0.16, col, 'k'); archFrame(g, u, r, ys, ys + 0.001, z, col, { mull: 0 }); const A = arcPts(u, r - 0.06, ys, 8), I = arcPts(u, r * 0.42, ys + 0.05, 8); for (let i = 1; i < 8; i++) g.tube([...I[i], z + 0.05], [...A[i], z + 0.05], 0.02, 0.02, IRON, 4); g.path(I.map((p) => [...p, z + 0.05]), 0.02, IRON, 4);
}

// ------------------------------------------------------------------ orders
/** column (or half column when z is small): order 'ion' or 'cor' */
export function column(b, T, u, y0, y1, z, r, col, order = 'ion', seg = 14) {
  const g = b.to().frame(T), s = b.to('soft').frame(T), k = r / 0.2, cap = (order === 'cor' ? 0.52 : 0.26) * k, yc = y1 - cap; g.box(u - 1.36 * r, y0, Math.max(0, z - 1.36 * r), u + 1.36 * r, y0 + 0.09 * k, z + 1.36 * r, col, 'kb');
  s.lathe([[1.34, 0.09], [1.36, 0.14], [1.22, 0.18], [1.1, 0.2], [1.2, 0.24], [1.16, 0.28], [1, 0.31]].map(([q, h]) => [q * r, y0 + h * k]), u, z, col, seg); s.lathe([[r, y0 + 0.31 * k], [r * 0.99, y0 + (yc - y0) * 0.36], [r * 0.85, yc - 0.04 * k], [r * 0.96, yc - 0.03 * k], [r * 0.96, yc], [r * 0.85, yc]], u, z, col, seg);
  if (order === 'cor') { const m = (t) => 1 + 0.1 * Math.cos(8 * t); rev(s, [[0.86, 0], [1.02, 0.12], [1.22, 0.2], [0.98, 0.2], [1.1, 0.32], [1.42, 0.41], [1.3, 0.43]].map(([q, h]) => [q * r, yc + h * k]), u, z, col, 16, m); g.box(u - 1.45 * r, y1 - 0.09 * k, 0, u + 1.45 * r, y1, z + 1.45 * r, col, 'k'); disc(s, [[0, 0.12], [0.2, 0.09], [0.3, 0]].map(([p, q]) => [p * r, z + 1.45 * r + q * r]), u, y1 - 0.05 * k, col, 8); }
  else { s.lathe([[r * 0.88, yc], [r * 1.12, yc + 0.08 * k]], u, z, col, seg); const zf = z + 1.02 * r; g.box(u - 1.05 * r, yc + 0.06 * k, 0, u + 1.05 * r, yc + 0.17 * k, zf, col, 'k'); for (const q of [-1, 1]) disc(s, [[0.08, 0.02], [0.2, 0.06], [0.3, 0], [0.42, 0.06], [0.52, 0], [0.52, -1]].map(([p, o]) => [p * r, zf + o * r]), u + q * 1.05 * r, yc + 0.04 * k, col, 12); g.box(u - 1.38 * r, yc + 0.17 * k, 0, u + 1.38 * r, y1, z + 1.3 * r, col, 'k'); }
}
/** flat pilaster with sunk shaft panel and leaf capital */
export function pilaster(b, T, u, y0, y1, w, d, col, { base = 0.4, order = 'cor', panel = true } = {}) {
  const g = b.to().frame(T), s = b.to('soft').frame(T), h = w / 2, cap = order === 'cor' ? w * 1.05 : w * 0.5, yc = y1 - cap; g.box(u - h - 0.07, y0, 0, u + h + 0.07, y0 + base * 0.55, d + 0.07, col, 'k'); g.box(u - h - 0.03, y0 + base * 0.55, 0, u + h + 0.03, y0 + base, d + 0.03, col, 'kb'); g.box(u - h, y0 + base, 0, u + h, yc, d, col, 'kbt');
  if (panel) for (const [a, c, e, f] of [[u - h + 0.05, y0 + base + 0.14, u - h + 0.1, yc - 0.16], [u + h - 0.1, y0 + base + 0.14, u + h - 0.05, yc - 0.16], [u - h + 0.1, y0 + base + 0.14, u + h - 0.1, y0 + base + 0.19], [u - h + 0.1, yc - 0.21, u + h - 0.1, yc - 0.16]]) g.box(a, c, d, e, f, d + 0.022, col, 'k');
  g.box(u - h - 0.03, yc - 0.06, 0, u + h + 0.03, yc, d + 0.035, col, 'k'); g.quad([u - h, yc, d], [u + h, yc, d], [u + h + 0.09, y1 - 0.1, d + 0.09], [u - h - 0.09, y1 - 0.1, d + 0.09], col); g.quad([u - h, yc, 0], [u - h, yc, d], [u - h - 0.09, y1 - 0.1, d + 0.09], [u - h - 0.09, y1 - 0.1, 0], col); g.quad([u + h, yc, d], [u + h, yc, 0], [u + h + 0.09, y1 - 0.1, 0], [u + h + 0.09, y1 - 0.1, d + 0.09], col); g.box(u - h - 0.13, y1 - 0.1, 0, u + h + 0.13, y1, d + 0.13, col, 'k');
  if (order === 'cor') { const L = [[-0.09, 0], [0.09, 0], [0.13, 0.14], [0.08, 0.27], [0, 0.32], [-0.08, 0.27], [-0.13, 0.14]]; for (const q of [-1, 0, 1]) relief(s, L, [0, 0.16], 0.09, col, { x: u + q * h * 0.66, y: yc + 0.01, z: d + 0.02, s: w * 1.15, rings: [[1, 0, 0.5], [0.72, 0.8, 1.6]] }); for (const q of [-1, 1]) disc(s, [[0.02, 0.05], [0.055, 0.03], [0.09, 0.05], [0.11, 0]].map(([p, o]) => [p * w * 1.7, d + 0.08 + o]), u + q * h * 0.92, y1 - 0.1 - w * 0.2, col, 8); }
}
/** balustrade with balusters of few triangles (the long parapets need hundreds) */
export function balustrade(g, u0, u1, y, col, { h = 0.95, z = 0, t = 0.16, step = 0.27, posts = true, seg = 6 } = {}) {
  g.box(u0, y, z - t / 2, u1, y + 0.1, z + t / 2, col, 'b'); g.box(u0 - 0.02, y + h - 0.14, z - t / 2 - 0.03, u1 + 0.02, y + h, z + t / 2 + 0.03, col); const p = posts ? 0.15 : 0, a = u0 + p, b = u1 - p, n = Math.max(1, Math.round((b - a) / step)), q = h - 0.24; if (posts) for (const x of [u0, u1 - 0.15]) g.box(x, y + 0.1, z - t / 2 - 0.01, x + 0.15, y + h - 0.14, z + t / 2 + 0.01, col, 'tb');
  for (let i = 0; i < n; i++) g.lathe([[0.058, 0], [0.034, 0.12], [0.068, 0.38], [0.03, 0.8], [0.058, 1]].map(([r, v]) => [r, y + 0.1 + v * q]), a + ((b - a) * (i + 0.5)) / n, z, col, seg);
}
/** balcony slab on consoles with a stone balustrade that returns to the wall */
export function balcony(b, T, u0, u1, y, D, col, { cons = [], h = 0.95, ch = 0.7, step = 0.27, posts = [] } = {}) {
  const g = b.to().frame(T); run(g, [[0, 0], [D - 0.1, 0], [D, 0.07], [D, 0.16], [0, 0.17]], u0, u1, y - 0.06, col); for (const u of cons) console_(g, u, y - 0.06 - ch, 0.26, D - 0.14, ch, col);
  const stops = [u0 + 0.04, ...posts, u1 - 0.04]; for (let i = 0; i < stops.length - 1; i++) balustrade(g, stops[i], stops[i + 1], y + 0.11, col, { h, z: D - 0.12, t: 0.14, step, posts: true }); for (const u of [u0 + 0.12, u1 - 0.12]) balustrade(g.frame(sub(T, u, 0, 0.0, -Math.PI / 2)), 0.0, D - 0.21, y + 0.11, col, { h, t: 0.14, step, posts: false }); g.frame(T);
}
/** gable with raking cornice */
export function gable(g, u0, u1, y, h, out, col, field, th = 0.26) {
  const m = (u0 + u1) / 2, k = h / (m - u0); g.tri([u0, y, 0.03], [u1, y, 0.03], [m, y + h, 0.03], field); for (const [p, q, s] of [[[u0, y], [m, y + h], 1], [[m, y + h], [u1, y], -1]]) { for (const [a, o, c] of [[0, out * 0.45, th * 0.45], [th * 0.45, out, th]]) { g.quad([p[0], p[1] + a, o], [q[0], q[1] + a, o], [q[0], q[1] + c, o], [p[0], p[1] + c, o], col); g.quad([p[0], p[1] + a, 0], [q[0], q[1] + a, 0], [q[0], q[1] + a, o], [p[0], p[1] + a, o], col); } g.quad([p[0], p[1] + th, out], [q[0], q[1] + th, out], [q[0], q[1] + th, -0.5], [p[0], p[1] + th, -0.5], col); const x = s > 0 ? u0 : u1; g.quad(...(s > 0 ? [[x, y, 0], [x, y, out], [x, y + th, out], [x, y + th, 0]] : [[x, y, out], [x, y, 0], [x, y + th, 0], [x, y + th, out]]), col); } return k;
}

// ------------------------------------------------------------------ sculpture
/** hanging garland with ribbons */
export function swag(s, u0, u1, y, sag, r, z, col, tails = true) { const n = 8, P = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [u0 + (u1 - u0) * t, y - sag * 4 * t * (1 - t), z + r * 0.5]; }), R = (i) => r * (0.45 + 0.75 * Math.sin((Math.PI * i) / n)); for (let i = 0; i < n; i++) s.tube(P[i], P[i + 1], R(i), R(i + 1), col, 6); for (const u of [u0, u1]) { disc(s, [[0, r * 1.7], [r * 1.0, r * 1.3], [r * 1.5, 0]].map(([p, q]) => [p, z + q]), u, y, col, 8); if (tails) s.tube([u, y, z + r * 0.4], [u + (u < (u0 + u1) / 2 ? -1 : 1) * r * 0.6, y - sag * 1.35, z + r * 0.4], r * 0.45, r * 0.75, col, 5); } }
const FACE = [[-0.24, -0.6], [0.02, -0.7], [0.13, -0.6], [0.14, -0.43], [0.2, -0.37], [0.33, -0.37], [0.37, -0.28], [0.33, -0.215], [0.375, -0.165], [0.355, -0.12], [0.385, -0.075], [0.355, -0.02], [0.47, 0.02], [0.44, 0.08], [0.36, 0.19], [0.385, 0.27], [0.35, 0.41], [0.23, 0.53], [0.03, 0.58], [-0.18, 0.52], [-0.32, 0.36], [-0.35, 0.14], [-0.3, -0.08], [-0.22, -0.22]];
// hair (and beard) of six neutral heads: contour, centre
const HAIR = [
  [[[0.24, 0.46], [0.18, 0.6], [0.02, 0.66], [-0.22, 0.61], [-0.4, 0.42], [-0.46, 0.08], [-0.45, -0.3], [-0.36, -0.42], [-0.2, -0.36], [-0.12, -0.14], [-0.08, 0.1], [0.04, 0.26], [0.16, 0.34]], [-0.2, 0.22]],                              // long straight hair
  [[[0.27, 0.42], [0.25, 0.56], [0.12, 0.7], [-0.06, 0.66], [-0.2, 0.72], [-0.34, 0.58], [-0.48, 0.5], [-0.47, 0.32], [-0.56, 0.16], [-0.46, 0.02], [-0.44, -0.16], [-0.26, -0.18], [-0.12, -0.04], [-0.06, 0.16], [0.1, 0.32]], [-0.2, 0.26]],     // wild hair
  [[[0.24, 0.44], [0.2, 0.62], [0.0, 0.7], [-0.26, 0.66], [-0.46, 0.48], [-0.56, 0.2], [-0.52, 0.02], [-0.6, -0.16], [-0.5, -0.32], [-0.52, -0.48], [-0.3, -0.54], [-0.12, -0.4], [-0.16, -0.22], [-0.06, -0.06], [-0.08, 0.14], [0.08, 0.3]], [-0.25, 0.1]], // full-bottomed wig
  [[[0.26, 0.42], [0.2, 0.56], [0.02, 0.65], [-0.2, 0.6], [-0.38, 0.42], [-0.44, 0.16], [-0.46, -0.1], [-0.44, -0.4], [-0.35, -0.5], [-0.3, -0.36], [-0.28, -0.12], [-0.12, -0.02], [-0.08, 0.14], [0.08, 0.28]], [-0.2, 0.2]],                    // wig with queue
];
const BEARD = [[-0.12, 0.04], [-0.14, -0.2], [-0.04, -0.42], [0.14, -0.56], [0.33, -0.52], [0.41, -0.36], [0.37, -0.23], [0.3, -0.18], [0.2, -0.1], [0.02, -0.02]];
/** round frame with a profile head in low relief */
export function medallion(s, u, y, R, kind, col, back, flip = 1) {
  disc(s, [[0.0, 0.03], [R * 0.8, 0.012]], u, y, back, 20); disc(s, [[0.8, 0.012], [0.8, 0.075], [0.86, 0.1], [0.9, 0.06], [0.95, 0.13], [1.06, 0.11], [1.1, 0]].map(([p, q]) => [p * R, q]), u, y, col, 24); const o = { x: u - flip * R * 0.02, y: y + R * 0.07, z: 0.02, s: R * 0.98, flip }; relief(s, FACE, [0.03, 0.02], 0.085, col, o); const [H, c] = HAIR[kind % 4]; relief(s, H, c, 0.105, col, { ...o, z: 0.032 }); if (kind > 3) relief(s, BEARD, [0.13, -0.28], 0.08, col, { ...o, z: 0.045 }); if (kind % 4 > 1) for (const [a, e] of [[-0.3, 0.2], [-0.36, -0.05], [-0.3, -0.27]].slice(0, kind % 4 === 2 ? 3 : 2)) disc(s, [[0.02, 0.05], [0.07, 0.04], [0.1, 0]].map(([p, q]) => [p * R, o.z + 0.1 + q]), o.x + flip * a * o.s, o.y + e * o.s, col, 7);
}
export { FACE, HAIR, BEARD };
/** standing draped figure, h high, attribute: 'wheel' | 'torch' | 'scroll' | 'lyre' | 'palette' | 'hammer' */
export function statue(b, T, u, y, z, h, col, kind = 'scroll', side = 1) {
  const s = b.to('soft').frame(sub(T, u, y, z)), k = h / 1.8, q = (p) => p.map((v) => v * k), fold = (t, v) => 1 + 0.11 * Math.max(0, 1 - v / k / 1.15) * Math.cos(9 * t + v * 2) + 0.05 * Math.cos(2 * t); s.lathe([[0.27, 0], [0.27, 0.07], [0, 0.07]].map(q), 0, 0, col, 10);
  rev(s, [[0.26, 0.05], [0.23, 0.2], [0.19, 0.62], [0.205, 0.88], [0.15, 1.06], [0.19, 1.26], [0.185, 1.38], [0.1, 1.47], [0.06, 1.5], [0.06, 1.56]].map(q), 0, 0, col, 15, fold); s.lathe([[0.05, 1.53], [0.09, 1.58], [0.105, 1.66], [0.09, 1.75], [0.05, 1.79], [0, 1.8]].map(q), 0, 0.02 * k, col, 9); s.lathe([[0.06, 1.62], [0.075, 1.68], [0.05, 1.74], [0, 1.75]].map(q), 0, -0.09 * k, col, 7);
  const arm = (P, r = 0.05) => { for (let i = 0; i < P.length - 1; i++) s.tube(q(P[i]), q(P[i + 1]), r * k * (1 - 0.18 * i), r * k * (0.86 - 0.18 * i), col, 7); }, S = side; s.tube(q([-0.2 * S, 1.36, 0.02]), q([0.2 * S, 0.8, 0.17]), 0.05 * k, 0.07 * k, col, 6); s.tube(q([0.2 * S, 0.8, 0.17]), q([0.24 * S, 0.3, 0.14]), 0.07 * k, 0.03 * k, col, 6);
  if (kind === 'torch') { arm([[0.19 * S, 1.38, 0], [0.34 * S, 1.5, 0.1], [0.36 * S, 1.8, 0.14]]); s.lathe([[0.02, 1.66], [0.03, 1.92], [0.075, 1.99], [0.03, 2.05], [0.06, 2.12], [0, 2.26]].map(q), 0.36 * S * k, 0.14 * k, col, 7); arm([[-0.19 * S, 1.36, 0], [-0.27 * S, 1.08, 0.04], [-0.12 * S, 0.92, 0.2]]); }
  else { arm([[-0.19 * S, 1.36, 0], [-0.29 * S, 1.08, 0.04], [-0.24 * S, 0.84, 0.16]]); arm([[0.19 * S, 1.36, 0], [0.33 * S, 1.14, 0.06], [0.27 * S, 1.06, 0.24]]);
    if (kind === 'wheel') { const X = 0.36 * S * k, Yc = 0.32 * k, o = 0.2 * k; disc(s, [[0.2, 0.0], [0.22, 0.05], [0.3, 0.05], [0.32, -0.03]].map(([p, w]) => [p * k, o + w * k]), X, Yc, col, 14); disc(s, [[0, 0.06], [0.06, 0.05], [0.08, 0]].map(([p, w]) => [p * k, o + w * k]), X, Yc, col, 7); for (let i = 0; i < 3; i++) { const t = (i * Math.PI) / 3; s.tube([X + Math.cos(t) * 0.21 * k, Yc + Math.sin(t) * 0.21 * k, o + 0.015], [X - Math.cos(t) * 0.21 * k, Yc - Math.sin(t) * 0.21 * k, o + 0.015], 0.018 * k, 0.018 * k, col, 4); } }
    if (kind === 'scroll') s.tube(q([0.2 * S, 0.92, 0.28]), q([0.34 * S, 1.28, 0.24]), 0.045 * k, 0.045 * k, col, 7); if (kind === 'hammer') { s.tube(q([0.3 * S, 0.3, 0.26]), q([0.27 * S, 1.12, 0.26]), 0.022 * k, 0.022 * k, col, 5); s.tube(q([0.18 * S, 0.27, 0.26]), q([0.42 * S, 0.27, 0.26]), 0.06 * k, 0.06 * k, col, 6); }
    if (kind === 'palette') relief(s, [[-0.2, -0.05], [-0.08, -0.17], [0.12, -0.15], [0.22, 0], [0.14, 0.15], [-0.08, 0.17]], [0, 0], 0.05 * k, col, { x: 0.27 * S * k, y: 1.12 * k, z: 0.26 * k, s: k }); if (kind === 'lyre') lyre(s, 0.26 * S * k, 0.98 * k, 0.27 * k, 0.48 * k, col); }
}
/** lyre, h high, standing at (u, y) */
export function lyre(s, u, y, z, h, col) { const P = [[0.1, 0.12], [0.26, 0.22], [0.34, 0.42], [0.25, 0.62], [0.2, 0.8], [0.32, 0.98]]; for (const q of [-1, 1]) { for (let i = 0; i < P.length - 1; i++) s.tube([u + q * P[i][0] * h, y + P[i][1] * h, z], [u + q * P[i + 1][0] * h, y + P[i + 1][1] * h, z], (0.075 - 0.007 * i) * h, (0.068 - 0.007 * i) * h, col, 7); disc(s, [[0.0, 0.07], [0.05, 0.06], [0.08, -0.03]].map(([a, c]) => [a * h, z + c * h]), u + q * 0.36 * h, y + 0.98 * h, col, 8); } s.tube([u - 0.24 * h, y + 0.82 * h, z], [u + 0.24 * h, y + 0.82 * h, z], 0.035 * h, 0.035 * h, col, 6); for (const x of [-0.08, 0, 0.08]) s.tube([u + x * h, y + 0.1 * h, z], [u + x * h, y + 0.82 * h, z], 0.011 * h, 0.011 * h, col, 4); s.lathe([[0.17, 0], [0.17, 0.05], [0.1, 0.09], [0.13, 0.16], [0, 0.18]].map(([a, c]) => [a * h, y + c * h]), u, z, col, 10); }
/** wheel with a pair of wings, R = radius of the wheel */
export function wingedWheel(s, u, y, z, R, col) {
  disc(s, [[0.76, 0.02], [0.78, 0.2], [0.98, 0.2], [1.02, 0.02]].map(([a, c]) => [a * R, z + c * R]), u, y, col, 24); disc(s, [[0, 0.3], [0.16, 0.26], [0.22, 0]].map(([a, c]) => [a * R, z + c * R]), u, y, col, 10); for (let i = 0; i < 8; i++) { const t = (i * Math.PI) / 4; s.tube([u + Math.cos(t) * 0.15 * R, y + Math.sin(t) * 0.15 * R, z + 0.09 * R], [u + Math.cos(t) * 0.8 * R, y + Math.sin(t) * 0.8 * R, z + 0.09 * R], 0.055 * R, 0.04 * R, col, 5); }
  for (const q of [-1, 1]) for (const [t, L, r0, w, o] of [[0.06, 1.75, 0.9, 0.17, 0], [0.2, 2.05, 0.9, 0.18, 0.05], [0.35, 2.2, 0.85, 0.18, 0.1], [0.52, 2.0, 0.8, 0.18, 0.15], [0.24, 1.0, 0.8, 0.2, 0.22], [0.5, 1.0, 0.8, 0.2, 0.26]]) { const c = Math.cos(t), n = Math.sin(t), P = [[0, -w * 0.6], [L * 0.6, -w], [L * 0.92, -w * 0.5], [L, w * 0.5], [L * 0.75, w], [0, w * 0.7]].map(([a, e]) => [(r0 + a) * c - e * n - 0.0, (r0 + a) * n + e * c - 0.12]), m = [(r0 + L * 0.5) * c, (r0 + L * 0.5) * n - 0.12]; relief(s, P, m, 0.13 * R, col, { x: u, y, z: z + o * R, s: R, flip: q, rings: [[1, 0, 0.35], [0.8, 0.75, 1.4]] }); }
}
export const urn = (s, u, y, z, h, col) => { s.lathe([[0.17, 0], [0.17, 0.06], [0.07, 0.12], [0.07, 0.2], [0.22, 0.4], [0.27, 0.58], [0.25, 0.66], [0.16, 0.7], [0.18, 0.76], [0.1, 0.86], [0.03, 0.92], [0.05, 0.97], [0, 1]].map(([r, q]) => [r * h * 0.9, y + q * h]), u, z, col, 8); };
/** wall lantern on an iron arm */
export function lantern(b, T, u, y, z = 0.5, s = 1) { const g = b.to().frame(T), l = b.to('glow').frame(T); g.box(u - 0.05, y - 0.16, 0.04, u + 0.05, y + 0.5, 0.08, IRON, 'k'); g.path([[u, y - 0.1, 0.07], [u, y + 0.1, z * 0.5], [u, y + 0.42, z * 0.72], [u, y + 0.56, z]], 0.016, IRON, 5); const Y = y - 0.08 * s; l.lathe([[0.07, Y], [0.115, Y + 0.34 * s]].map(([r, q]) => [r * s, q]), u, z, '#ffd9a0', 6); g.lathe([[0.02, Y - 0.1 * s], [0.075 * s, Y - 0.02], [0.08 * s, Y]], u, z, IRON, 6); g.lathe([[0.14 * s, Y + 0.34 * s], [0.14 * s, Y + 0.37 * s], [0.05 * s, Y + 0.5 * s], [0.03, Y + 0.54 * s], [0, Y + 0.64 * s]], u, z, IRON, 6); for (let i = 0; i < 6; i++) { const t = ((i + 0) * Math.PI) / 3; g.tube([u + Math.cos(t) * 0.075 * s, Y, z + Math.sin(t) * 0.075 * s], [u + Math.cos(t) * 0.12 * s, Y + 0.34 * s, z + Math.sin(t) * 0.12 * s], 0.008, 0.008, IRON, 3); } }

// ------------------------------------------------------------------ roofs (world coordinates)
/** hipped roof over the rectangle [x0, z0, x1, z1]: profile [[in, up], ...]; free = sides that stay upright (l r k f) */
export function hip(g, [x0, z0, x1, z1], y, prof, col, top, free = '') {
  g.frame(); const R = (o) => [x0 + (free.includes('l') ? 0 : o), z0 + (free.includes('k') ? 0 : o), x1 - (free.includes('r') ? 0 : o), z1 - (free.includes('f') ? 0 : o)];
  for (let i = 0; i < prof.length - 1; i++) { const [o, a] = prof[i], [p, c] = prof[i + 1], A = R(o), B = R(p), Y = y + a, Z = y + c; if (!free.includes('f')) g.quad([A[0], Y, A[3]], [A[2], Y, A[3]], [B[2], Z, B[3]], [B[0], Z, B[3]], col); if (!free.includes('k')) g.quad([A[2], Y, A[1]], [A[0], Y, A[1]], [B[0], Z, B[1]], [B[2], Z, B[1]], col); if (!free.includes('l')) g.quad([A[0], Y, A[1]], [A[0], Y, A[3]], [B[0], Z, B[3]], [B[0], Z, B[1]], col); if (!free.includes('r')) g.quad([A[2], Y, A[3]], [A[2], Y, A[1]], [B[2], Z, B[1]], [B[2], Z, B[3]], col); }
  const [o, h] = prof.at(-1), A = R(o); if (A[2] - A[0] > 0.05 && A[3] - A[1] > 0.05) g.quad([A[0], y + h, A[3]], [A[2], y + h, A[3]], [A[2], y + h, A[1]], [A[0], y + h, A[1]], top); return A;
}
/** dormer: front at z (local), cheeks back to z - deep; head 'tri' | 'seg' | 'round' */
export function dormer(b, T, u, y, z, w, h, deep, col, roof, f, head = 'tri', seed = 1) {
  const g = b.to().frame(T), s = b.to('soft').frame(T), k = 0.24, W = w / 2, A = u - W - k, B = u + W + k, zb = z - deep;
  if (head === 'round') { const r = W, yc = y + h / 2, n = 20; g.quad([A, y - 0.1, z - 0.02], [B, y - 0.1, z - 0.02], [B, yc, z - 0.02], [A, yc, z - 0.02], col); const P = arcPts(u, r + k, yc, 10); for (let i = 0; i < 10; i++) { g.tri([u, yc, z - 0.02], [...P[i + 1], z - 0.02], [...P[i], z - 0.02], col); g.quad([...P[i], z + 0.06], [...P[i + 1], z + 0.06], [...P[i + 1], zb], [...P[i], zb], roof); } pane(b.set, T, u, yc, r * 0.72, r * 0.72, z + 0.005, seed, 0.4); disc(s, [[0.7, 0.03], [0.74, 0.1], [0.9, 0.12], [1.1, 0.08], [1.16, 0]].map(([p, q]) => [p * r, z + q]), u, yc, col, n); g.box(u - 0.025, yc - r * 0.72, z + 0.01, u + 0.025, yc + r * 0.72, z + 0.05, f, 'k'); g.box(u - r * 0.72, yc - 0.025, z + 0.01, u + r * 0.72, yc + 0.025, z + 0.045, f, 'k'); for (const q of [-1, 1]) { const x = u + q * (W + k); g.quad(...(q < 0 ? [[x, y - 0.1, zb], [x, y - 0.1, z], [x, yc, z], [x, yc, zb]] : [[x, y - 0.1, z], [x, y - 0.1, zb], [x, yc, zb], [x, yc, z]]), roof); g.box(x - 0.08, y - 0.1, z - 0.02, x + 0.08, yc - 0.1, z + 0.1, col, 'k'); } return; }
  const v1 = y + h; pane(b.set, T, u, y + h / 2, W, h / 2, z - 0.1, seed, 0.4); g.box(u - 0.04, y, z - 0.09, u + 0.04, v1, z - 0.03, f, 'kbt'); g.box(u - W, y + h * 0.66, z - 0.09, u + W, y + h * 0.66 + 0.07, z - 0.03, f, 'klr'); for (const q of [-1, 1]) { const a = u + Math.min(q * W, q * (W + k)), c = u + Math.max(q * W, q * (W + k)), x = u + q * (W + k); g.box(a, y - 0.12, z - 0.12, c, v1, z + 0.06, col, 'k'); g.quad(...(q < 0 ? [[x, y - 0.1, zb], [x, y - 0.1, z - 0.12], [x, v1 + 0.2, z - 0.12], [x, v1 + 0.2, zb]] : [[x, y - 0.1, z - 0.12], [x, y - 0.1, zb], [x, v1 + 0.2, zb], [x, v1 + 0.2, z - 0.12]]), roof); }
  g.box(A - 0.06, y - 0.24, z - 0.12, B + 0.06, y - 0.12, z + 0.12, col, 'k'); g.box(A, v1, z - 0.12, B, v1 + 0.2, z + 0.06, col, 'kt'); run(g, [[0, 0], [0.16, 0.02], [0.24, 0.1], [0.24, 0.16], [0, 0.18]], A - 0.16, B + 0.16, v1 + 0.2, col, 0, 0, z - 0.05); const L = A - 0.16, R = B + 0.16, Y = v1 + 0.36, H = head === 'tri' ? (R - L) * 0.24 : (R - L) * 0.26, n = head === 'tri' ? 2 : 8;
  for (let i = 0; i < n; i++) { const P = (j) => { const t = j / n; return [L + (R - L) * t, Y + H * (head === 'tri' ? 1 - Math.abs(2 * t - 1) : Math.sin(Math.PI * t) ** 0.8)]; }, p = P(i), q = P(i + 1); g.quad([p[0], Y - 0.01, z], [q[0], Y - 0.01, z], [...q, z], [...p, z], col); g.quad([...p, z + 0.16], [...q, z + 0.16], [q[0], q[1] + 0.11, z + 0.19], [p[0], p[1] + 0.11, z + 0.19], col); g.quad([...p, z - 0.05], [...q, z - 0.05], [...q, z + 0.16], [...p, z + 0.16], col); g.quad([p[0], p[1] + 0.11, z + 0.19], [q[0], q[1] + 0.11, z + 0.19], [q[0], q[1] + 0.11, zb], [p[0], p[1] + 0.11, zb], roof); }
}
export function chimney(g, x, z, y0, y1, w = 1.1, trim = '#cdbfa4') { g.frame(); const d = 0.6; g.box(x - w / 2, y0, z - d / 2, x + w / 2, y1, z + d / 2, st('#96604b', 'brick', 'plain'), 'b'); g.box(x - w / 2 - 0.07, y1, z - d / 2 - 0.07, x + w / 2 + 0.07, y1 + 0.13, z + d / 2 + 0.07, st(trim)); for (const q of [-0.27, 0.27]) g.cyl(x + q, z, 0.1, 0.12, y1 + 0.13, y1 + 0.5, { c: '#8d4f38', s: 'plain' }, 7); }
