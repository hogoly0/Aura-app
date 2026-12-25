// Building blocks of the named palaces, group 1: lighter and more plastic than the plain houses of facade.js.
import { THREE, pane, poster } from './kit.js';
import { frameOf, run, casement, holed, archWall, archRing, arcPts, letters, FRAME, IRON } from './facade.js';

export const st = (c, m) => ({ c, s: m ? 'plaster' : 'concrete', ...(m ? { m } : {}) });
/** frame T moved by u along the wall, y up, z out */
export const sub = (T, u, y = 0, z = 0) => ({ ...T, x: T.x + u * T.c + z * T.s, y: T.y + y, z: T.z - u * T.s + z * T.c });
/** the two returns of anything that stands out: left one runs from the wall outwards, right one back to the wall */
export const leftOf = (T, u, y = 0, z = 0) => ({ ...sub(T, u, y, z), c: T.s, s: -T.c }), rightOf = (T, u, y = 0, z = 0) => ({ ...sub(T, u, y, z), c: -T.s, s: T.c });
let seedN = 7000; export const seed = () => seedN++;

/** outline -> faces; ris = { edge: [u0, u1, out] } = projecting middle part of that edge, n = window axes [left, middle, right] or [all] */
export function facesOf(pts, ris, n) {
  const P = [pts[0]], M = []; for (let i = 0; i < pts.length - 1; i++) { const [T, L] = frameOf(pts[i], pts[i + 1]), q = (u, z) => [T.x + u * T.c + z * T.s, T.z - u * T.s + z * T.c], R = ris[i]; if (R) { P.push(q(R[0], 0), q(R[0], R[2]), q(R[1], R[2]), q(R[1], 0)); M.push([i, n[i][0], 'wing'], [i, 0, 'jog'], [i, n[i][1], 'mid'], [i, 0, 'jog'], [i, n[i][2], 'wing']); } else M.push([i, n[i][0], 'flat']); P.push(q(L, 0)); }
  const F = M.map(([i, N, kind], k) => { const [T, L] = frameOf(P[k], P[k + 1]); return { T, L, i, N, kind, W: N ? L / N : L, mL: 0, mR: 0 }; });
  for (let k = 0; k < F.length - 1; k++) { const p = F[k].T, q = F[k + 1].T; F[k].mR = F[k + 1].mL = Math.tan(Math.atan2(q.s * p.c - q.c * p.s, q.c * p.c + q.s * p.s) / 2); } return F;
}
/** mitred moulding along the whole face */
export const band = (g, f, prof, y, col, z = 0) => run(g, prof, 0, f.L, y, col, f.mL, f.mR, z);
export const CORN = [[0, 0], [0.07, 0], [0.07, 0.12], [0.2, 0.24], [0.2, 0.32], [0.72, 0.36], [0.72, 0.52], [0.86, 0.68], [0.86, 0.76], [0, 0.84]], MID = [[0, 0], [0.08, 0], [0.08, 0.34], [0.2, 0.42], [0.2, 0.46], [0.42, 0.5], [0.42, 0.6], [0.5, 0.68], [0, 0.74]], BELT = [[0, 0], [0.08, 0], [0.08, 0.12], [0.18, 0.18], [0.18, 0.28], [0, 0.32]], HOOD = [[0, 0], [0.06, 0], [0.2, 0.08], [0.2, 0.14], [0.24, 0.18], [0, 0.2]];
const SILL = [[0, 0], [0.12, 0.04], [0.16, 0.12], [0, 0.14]];
export function modillions(g, f, y, col, step = 0.74) { const a = Math.max(0, -f.mL) * 0.75, L = f.L - a - Math.max(0, -f.mR) * 0.75, n = Math.round(L / step); for (let k = 0; k < n; k++) { const u = a + (L * (k + 0.5)) / n; g.box(u - 0.09, y + 0.12, 0.05, u + 0.09, y + 0.345, 0.6, col, 'kt'); } }
/** shallow raised courses with real joints between two arches; they follow the 42 cm courses of the shader */
export function courses(g, u0, u1, y0, y1, col, mL = 0, mR = 0) { for (let k = Math.ceil(y0 / 0.42); (k + 1) * 0.42 <= y1; k++) run(g, [[0, 0], [0.05, 0.02], [0.05, 0.34], [0, 0.36]], u0, u1, k * 0.42 + 0.03, col, mL, mR); }

const VASE = [[0.055, 0], [0.085, 0.24], [0.036, 0.62], [0.06, 0.7]];
/** balustrade made for being seen from the street: rail, plinth and round balusters */
export function rail(b, T, u0, u1, y, z, col, { h = 0.95, step = 0.34 } = {}) {
  const g = b.to().frame(T), s = b.to('soft').frame(T), H = h - 0.24, n = Math.max(1, Math.round((u1 - u0) / step)); g.box(u0, y, z - 0.09, u1, y + 0.1, z + 0.09, col, 'b'); g.box(u0, y + h - 0.14, z - 0.11, u1, y + h, z + 0.11, col); for (let i = 0; i < n; i++) s.lathe(VASE.map(([r, q]) => [r, y + 0.1 + (q / 0.7) * H]), u0 + ((u1 - u0) * (i + 0.5)) / n, z, col, 5);
}
export function post(g, u, y, z, w, h, col) { g.box(u - w / 2, y, z - w / 2, u + w / 2, y + h, z + w / 2, col, 'b'); g.box(u - w / 2 - 0.05, y + h, z - w / 2 - 0.05, u + w / 2 + 0.05, y + h + 0.1, z + w / 2 + 0.05, col); }
export function urn(b, T, u, y, z, col, k = 1) { b.to('soft').frame(T).lathe([[0.13, 0], [0.05, 0.14], [0.2, 0.42], [0.22, 0.6], [0.12, 0.68], [0.15, 0.74], [0.001, 0.98]].map(([r, q]) => [r * k, y + q * k]), u, z, col, 7); }
/** balcony slab on consoles with a balustrade on three sides */
export function balcony(b, T, u0, u1, y, D, col, { cons = 4, h = 0.95, posts = [] } = {}) {
  const g = b.to().frame(T); run(g, [[0, 0], [D - 0.12, 0], [D, 0.08], [D, 0.2], [0, 0.202]], u0, u1, y - 0.2, col);
  for (let k = 0; k < cons; k++) { const u = u0 + 0.25 + ((u1 - u0 - 0.5) * k) / Math.max(1, cons - 1); g.frame(T); run(g, [[0.04, 0], [D * 0.3, 0.1], [D * 0.45, 0.4], [D * 0.82, 0.56], [D * 0.86, 0.75], [0, 0.752]], u - 0.14, u + 0.14, y - 0.95, col); }
  const zr = D - 0.16, P = [u0 + 0.14, ...posts, u1 - 0.14]; for (const u of P) post(b.to().frame(T), u, y + 0.002, zr, 0.24, h - 0.1, col); for (let i = 0; i < P.length - 1; i++) rail(b, T, P[i] + 0.12, P[i + 1] - 0.12, y, zr, col, { h: h - 0.02, step: 0.3 });
  rail(b, leftOf(T, u0 + 0.14), 0, zr - 0.12, y, 0, col, { h: h - 0.02, step: 0.3 }); rail(b, rightOf(T, u1 - 0.14, 0, zr - 0.12), 0, zr - 0.12, y, 0, col, { h: h - 0.02, step: 0.3 });
}
/** gable over a window or a door: triangle or segment, really standing out */
export function gable(g, L, R, y, out, k, col, kind = 'tri', back = 0.04) {
  const n = kind === 'tri' ? 2 : 6, hw = (R - L) / 2, h = hw * k, th = 0.13, P = []; for (let i = 0; i <= n; i++) { const t = i / n; P.push([L + (R - L) * t, y + h * (kind === 'tri' ? 1 - Math.abs(2 * t - 1) : Math.sin(Math.PI * t) ** 0.8)]); }
  for (let i = 0; i < n; i++) { const [p, q] = P[i], [r, s] = P[i + 1]; g.quad([p, y, back], [r, y, back], [r, s, back], [p, q, back], col); g.quad([p, q, out], [r, s, out], [r, s + th, out], [p, q + th, out], col); g.quad([p, q + th, out], [r, s + th, out], [r, s + th, 0], [p, q + th, 0], col); g.quad([p, q, back], [r, s, back], [r, s, out], [p, q, out], col); }
  g.quad([L, y, 0], [L, y, out], [L, y + th, out], [L, y + th, 0], col); g.quad([R, y, out], [R, y, 0], [R, y + th, 0], [R, y + th, out], col); return h + th;
}
/**
 * one window bay of a storey: wall a..e, y..y+h with a window w wide, y0..y1, and its carving
 * head: null | 'hood' | 'tri' | 'seg'; cols = half columns; apron: null | 'bal' | 'panel'; ears = lugged frame; key = keystone
 */
export function bay(b, f, a, e, y, h, w, y0, y1, wall, trim, { head = null, cols = false, apron = null, key = false, french = false, lit = 0.5, frame = FRAME, fw = 0.16, open = false } = {}) {
  const T = f.T, g = b.to().frame(T), u = (a + e) / 2, l = u - w / 2, r = u + w / 2; holed(g, a, e, y, y + h, l, r, y0, y1, open ? 0 : 0.24, wall, trim); { const s = seed(); if (!open) { casement(g, l, r, y0, y1, -0.21, frame, { transom: french ? 0.76 : 0.68 }); pane(b.set, T, u, (y0 + y1) / 2, w / 2, (y1 - y0) / 2, -0.2, s, lit); } } // open = the module of the house puts real windows in
  g.box(l - fw, y0, 0, l, y1 + fw, 0.06, trim, 'k'); g.box(r, y0, 0, r + fw, y1 + fw, 0.06, trim, 'k'); g.box(l, y1, 0, r, y1 + fw, 0.06, trim, 'klr'); const X = cols ? 0.52 : 0.22;
  if (!french) { run(g, SILL, l - X, r + X, y0 - 0.14, trim); if (!apron) for (const x of [l - 0.06, r + 0.06]) g.box(x - 0.08, y0 - 0.36, 0, x + 0.08, y0 - 0.14, 0.1, trim, 'kt'); }
  if (cols) for (const x of [l - 0.34, r + 0.34]) { g.box(x - 0.14, y0 + 0.001, 0, x + 0.14, y0 + 0.16, 0.2, trim, 'kb'); b.to('soft').frame(T).lathe([[0.11, y0 + 0.16], [0.085, y0 + 0.26], [0.074, y1 - 0.06], [0.125, y1 + 0.08]], x, 0.06, trim, 6, -Math.PI, 0); g.frame(T).box(x - 0.14, y1 + 0.08, 0, x + 0.14, y1 + 0.18, 0.21, trim, 'k'); }
  if (key) { const q = y1 + 0.36; g.quad([u - 0.09, y1 - 0.02, 0.14], [u + 0.09, y1 - 0.02, 0.14], [u + 0.15, q, 0.18], [u - 0.15, q, 0.18], trim); for (const s of [-1, 1]) { const p = [[u + s * 0.09, y1 - 0.02, 0.14], [u + s * 0.09, y1 - 0.02, 0], [u + s * 0.15, q, 0], [u + s * 0.15, q, 0.18]]; g.quad(...(s > 0 ? p : [p[1], p[0], p[3], p[2]]), trim); } g.quad([u - 0.15, q, 0.18], [u + 0.15, q, 0.18], [u + 0.15, q, 0], [u - 0.15, q, 0], trim); }
  if (head) { const v = y1 + (cols ? 0.18 : fw), d = cols ? 0.17 : 0.06, A = l - X, B = r + X; g.box(A + 0.04, v, 0, B - 0.04, v + 0.24, d, trim, 'k'); run(g, HOOD.map(([o, q]) => [o && o + d, q]), A, B, v + 0.24, trim); if (!cols) for (const x of [A + 0.12, B - 0.12]) g.box(x - 0.07, v - 0.12, 0, x + 0.07, v + 0.241, 0.19, trim, 'kt'); if (head !== 'hood') { const H = gable(g, A - 0.06, B + 0.06, v + 0.43, d + 0.23, head === 'tri' ? 0.44 : 0.4, trim, head, d); boss(b, T, u, v + 0.43 + H * 0.36, d, trim, 0.15); } }
  if (apron === 'bal') { const q = y0 - 0.14, s = b.to('soft').frame(T), n = Math.round(w / 0.3); for (const x of [l - 0.3, r + 0.3]) g.frame(T).box(x - 0.2, q - 0.72, 0, x + 0.2, q + 0.001, 0.13, trim, 'kt'); for (let i = 0; i < n; i++) s.lathe([[0.05, q - 0.72], [0.095, q - 0.46], [0.045, q - 0.06], [0.08, q]], l - 0.1 + ((w + 0.2) * (i + 0.5)) / n, 0.02, trim, 4, -Math.PI, 0); g.frame(T); }
  else if (apron === 'panel') { const q = y0 - 0.26; g.box(l - 0.02, q - 0.46, 0, r + 0.02, q, 0.035, trim, 'k'); g.box(l + 0.1, q - 0.36, 0.035, r - 0.1, q - 0.1, 0.06, trim, 'k'); }
}
/** round carved boss (head, rosette) */
export function boss(b, T, u, y, z, col, r = 0.16) { b.to('soft').frame(T).lathe([[0.001, y - r * 1.25], [r * 0.8, y - r * 0.7], [r, y], [r * 0.7, y + r * 0.8], [0.001, y + r * 1.2]], u, z, col, 5, -Math.PI, 0); }
/** hanging garland between two rosettes */
export function swag(b, T, u, y, w, drop, col, r = 0.055, z = 0.03) { const s = b.to('soft').frame(T), n = 6, P = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 2 - 1; return [u + (t * w) / 2, y - drop * (1 - t * t), z]; }); for (let i = 0; i < n; i++) { const q = (k) => r * (1.35 - 0.75 * Math.abs((k / n) * 2 - 1)); s.tube(P[i], P[i + 1], q(i), q(i + 1), col, 5); } for (const x of [-1, 1]) s.tube([u + (x * w) / 2, y + 0.04, z], [u + (x * w) / 2, y - drop * 1.1, z], r, r * 0.35, col, 5); }
/** shield with scrolls and a festoon */
export function shield(b, T, u, y, z, w, col, field) { const g = b.to().frame(T), h = w * 1.25, P = [[-0.5, 0.5], [-0.42, 0], [-0.3, -0.3], [0, -0.5], [0.3, -0.3], [0.42, 0], [0.5, 0.5]], O = (k, d) => P.map(([p, q]) => [u + p * w * k, y + q * h * k, z + d]); for (const [k, d, c] of [[1.22, 0.1, col], [0.94, 0.16, field || col]]) { const q = O(k, d); for (let i = 0; i < 6; i++) { const p = O(k, 0); g.quad(p[i], p[i + 1], q[i + 1], q[i], c); if (i < 5) g.tri(q[6], q[i], q[i + 1], c); } g.quad(q[0], q[6], O(k, 0)[6], O(k, 0)[0], c); } const s = b.to('soft').frame(T); for (const x of [-1, 1]) { const pts = []; for (let k = 0; k <= 7; k++) { const t = (k / 7) * 4.4 + 0.6, R = w * (0.3 - 0.03 * k); pts.push([u + x * (w * 0.72 + Math.cos(t) * R), y + h * 0.18 + Math.sin(t) * R, z + 0.08]); } s.path(pts, w * 0.055, col, 5); } }
/** standing draped figure, h metres; arm: 'up' holds a wreath, 'staff' leans on a staff, 'book' holds a tablet */
export function statue(b, T, u, y, z, h, col, arm = 'up', m = 1) {
  const s = b.to('soft').frame(T), k = h / 1.8, X = (x) => u + x * k * m, Y = (q) => y + q * k, L = (p, q, r0, r1, n = 6) => s.tube([X(p[0]), Y(p[1]), z + p[2] * k], [X(q[0]), Y(q[1]), z + q[2] * k], r0 * k, r1 * k, col, n);
  b.to().frame(T).box(u - 0.3 * k, y - 0.001, z - 0.26 * k, u + 0.3 * k, y + 0.09 * k, z + 0.26 * k, col, 'b');
  s.lathe([[0.27, 0.08], [0.21, 0.3], [0.17, 0.72], [0.185, 0.92], [0.15, 1.1], [0.2, 1.36], [0.16, 1.46], [0.06, 1.51], [0.055, 1.58]].map(([r, q]) => [r * k, Y(q)]), u, z, col, 9); s.lathe([[0.03, 1.55], [0.09, 1.62], [0.1, 1.7], [0.075, 1.78], [0.001, 1.82]].map(([r, q]) => [r * k, Y(q)]), X(0.01), z + 0.015 * k, col, 7);
  L([0.13, 0.1, 0.1], [0.08, 0.86, 0.09], 0.075, 0.11); L([-0.2, 1.4, 0.0], [0.14, 0.86, 0.13], 0.07, 0.085); L([0.14, 0.86, 0.13], [0.24, 0.3, 0.02], 0.09, 0.03); // free leg, sash of the cloak
  L([-0.2, 1.38, 0], [-0.3, 1.1, 0.05], 0.06, 0.048); if (arm === 'up') { L([-0.3, 1.1, 0.05], [-0.16, 0.95, 0.2], 0.048, 0.035); L([0.2, 1.38, 0], [0.38, 1.62, 0.06], 0.06, 0.045); L([0.38, 1.62, 0.06], [0.34, 1.9, 0.1], 0.045, 0.032); const P = []; for (let i = 0; i <= 7; i++) P.push([X(0.34 + 0.13 * Math.cos(i * 0.898)), Y(2.03 + 0.13 * Math.sin(i * 0.898)), z + 0.1 * k]); s.path(P, 0.024 * k, col, 4); }
  else { L([0.2, 1.38, 0], [0.33, 1.12, 0.08], 0.06, 0.048); if (arm === 'staff') { L([0.33, 1.12, 0.08], [0.38, 1.28, 0.22], 0.045, 0.034); L([0.39, 0.06, 0.22], [0.39, 1.95, 0.22], 0.02, 0.02, 5); L([-0.3, 1.1, 0.05], [-0.18, 0.92, 0.17], 0.048, 0.035); } else { L([0.33, 1.12, 0.08], [0.1, 1.1, 0.24], 0.045, 0.034); L([-0.3, 1.1, 0.05], [-0.06, 1.02, 0.24], 0.048, 0.035); b.to().frame(T).box(u - 0.14 * k, Y(1.0), z + 0.22 * k, u + 0.14 * k, Y(1.32), z + 0.27 * k, col); } }
}
/** clock face with ticks and hands; shines softly at night */
export function clock(b, T, u, y, z, r, rim) { const disc = (g, R, d, c, n = 20) => { for (let i = 0; i < n; i++) { const p = (i / n) * 6.28319, q = ((i + 1) / n) * 6.28319; g.tri([u, y, z + d], [u + Math.cos(p) * R, y + Math.sin(p) * R, z + d], [u + Math.cos(q) * R, y + Math.sin(q) * R, z + d], c); } }, P = []; for (let i = 0; i <= 20; i++) P.push([u + Math.cos(i * 0.314159) * r, y + Math.sin(i * 0.314159) * r, z + 0.05]); b.to('soft').frame(T).path(P, 0.09, rim, 6); disc(b.to('glow').frame(T), r, 0.03, '#f3ead2');
  const g = b.to().frame(T), hand = (t, l, w, d) => { const c = Math.cos(t), s = Math.sin(t), q = (a, o) => [u + s * a + c * o, y + c * a - s * o, z + d]; g.quad(q(-l * 0.18, -w), q(-l * 0.18, w), q(l, w * 0.4), q(l, -w * 0.4), '#1a1a1a'); }; for (let i = 0; i < 12; i++) { const t = (i / 12) * 6.28319, c = Math.cos(t), s = Math.sin(t), q = (a, o) => [u + s * a + c * o, y + c * a - s * o, z + 0.036], w = i % 3 ? 0.018 : 0.035; g.quad(q(r * 0.74, -w), q(r * 0.74, w), q(r * 0.88, w), q(r * 0.88, -w), '#1a1a1a'); } hand(5.3, r * 0.5, 0.05, 0.044); hand(0.95, r * 0.78, 0.035, 0.052); }

/** shop front in an arch; o = { c, name, awn, door } */
export function shop(b, T, u, r, ys, o) {
  const c = { c: o.c, s: 'wood' }, g = b.to().frame(T), z = -0.36, W = r - 0.006, D = 0.52, q = ys - 0.62, X = (x0, x1, y0, y1, d, h = 'k') => g.box(u + x0, y0, z, u + x1, y1, z + d, c, h);
  X(-W, W, q, ys + 0.02, 0.16); run(g, [[0, 0], [0.1, 0.03], [0.16, 0.12], [0, 0.14]], u - W, u + W, ys + 0.018, c, 0, 0, z + 0.1);
  if (o.door) { for (const s of [-1, 1]) { const a = s < 0 ? -W : D, e = s < 0 ? -D : W; X(a, e, 0.001, 0.62, 0.12); X(a + 0.1, e - 0.1, 0.16, 0.5, 0.15); X(s < 0 ? -W : W - 0.09, s < 0 ? -W + 0.09 : W, 0.62, q, 0.1, 'kbt'); X(s < 0 ? -D - 0.08 : D, s < 0 ? -D : D + 0.08, 0.62, q, 0.12, 'kbt'); } X(-D, D, 0.02, 0.24, 0.07); for (const x of [-D, D - 0.09]) X(x, x + 0.09, 0.24, q, 0.06, 'kbt'); X(-D + 0.09, D - 0.09, 2.42, 2.54, 0.065, 'klr'); g.tube([u + 0.36, 0.95, z + 0.12], [u + 0.36, 1.45, z + 0.12], 0.016, 0.016, { c: '#b8935a', s: 'metal' }, 5); }
  else { X(-W, W, 0.001, 0.62, 0.12); for (const x of [-W + 0.1, 0.05]) X(x, x + W - 0.15, 0.16, 0.5, 0.15); X(-W, -W + 0.09, 0.62, q, 0.1, 'kbt'); X(W - 0.09, W, 0.62, q, 0.1, 'kbt'); X(-0.035, 0.035, 0.62, q, 0.09, 'kbt'); }
  pane(b.set, T, u, (0.1 + q) / 2, W, (q - 0.1) / 2, z + 0.02, seed(), 1); pane(b.set, T, u, ys + r / 2, r, r / 2, z + 0.02, seed(), 1); const A = arcPts(u, r, ys + 0.12, 6); for (let i = 1; i < 6; i++) g.tube([u, ys + 0.12, z + 0.05], [A[i][0], A[i][1] - 0.12, z + 0.05], 0.02, 0.02, c, 4);
  if (o.name) poster(T, u, ys - 0.3, z + 0.165, W * 1.86, 0.4, 250, letters(o.name, '#efdca6', o.c), { glow: 0.55, key: `h1${o.name}` });
  if (o.awn) { const f = { c: o.awn, s: 'fabric' }, y1 = q - 0.02, y0 = y1 - 0.72, z0 = 0.07, z1 = 1.25, a = u - W, e = u + W; for (const d of [0, 1]) { const p = [[a, y0, z1], [e, y0, z1], [e, y1, z0], [a, y1, z0]], v = [[a, y0 - 0.2, z1], [e, y0 - 0.2, z1], [e, y0, z1], [a, y0, z1]]; if (d) for (const k of [p, v]) { k.reverse(); for (const n of k) { n[2] -= 0.004; n[1] -= 0.004; } } g.quad(...p, f); g.quad(...v, f); } for (const x of [a + 0.03, e - 0.03]) g.tube([x, y0 - 0.02, z1 - 0.02], [x, y0 - 0.02, z0 - 0.02], 0.012, 0.012, IRON, 4); }
}
/** panelled double door with a fan light */
export function gate(b, T, u, r, ys, col) {
  const g = b.to().frame(T), z = -0.38, W = r - 0.006; for (const s of [-1, 1]) { const a = u + (s < 0 ? -W : 0.008), e = u + (s < 0 ? -0.008 : W); g.box(a, 0.02, z, e, ys - 0.05, z + 0.07, col, 'k'); for (const [p, q] of [[0.25, 1.05], [1.2, ys - 0.25]]) { g.box(a + 0.14, p, z + 0.07, e - 0.14, q, z + 0.1, col, 'k'); g.box(a + 0.26, p + 0.12, z + 0.1, e - 0.26, q - 0.12, z + 0.13, col, 'k'); } }
  g.box(u - W, ys - 0.05, z, u + W, ys + 0.08, z + 0.14, col, 'k'); const A = arcPts(u, r, ys, 6); for (let i = 1; i < 6; i++) g.tube([u, ys + 0.06, z + 0.05], [A[i][0], A[i][1], z + 0.05], 0.022, 0.022, IRON, 4); pane(b.set, T, u, ys + r / 2, r, r / 2, z + 0.02, seed(), 0.95); g.tube([u + 0.16, 1.05, z + 0.14], [u + 0.16, 1.25, z + 0.14], 0.02, 0.02, { c: '#b8935a', s: 'metal' }, 5);
}
export function arched(g, a, e, H, u, r, ys, base, trim) { archWall(g, a, e, 0, H, u, r, ys, 0.45, base); archRing(g, u, r, ys, 0, trim, { w: 0.22, z: 0.07 }); }
/** wall lantern on a bracket */
export function lantern(b, T, u, y) { const g = b.to().frame(T), z = 0.42; g.tube([u, y + 0.62, 0], [u, y + 0.68, z], 0.018, 0.018, IRON, 5); g.tube([u, y + 0.3, 0], [u, y + 0.64, z * 0.7], 0.012, 0.012, IRON, 4); g.lathe([[0.1, y + 0.4], [0.17, y + 0.42], [0.05, y + 0.58], [0.015, y + 0.68]], u, z, IRON, 6); g.lathe([[0.02, y - 0.06], [0.09, y]], u, z, IRON, 6); b.to('glow').frame(T).lathe([[0.075, y], [0.125, y + 0.4]], u, z, '#ffd9a0', 6); }

/** roof over the plain outline: slope (slate or tiles), ridge, flat deck, dormers, chimneys, party walls */
export function roof(b, pts, E, top, { c = '#565d63', m = 'slate', h = 2.6, run: R = 1.7, dorm = 2, n = [], trim, depth = 12, skip = () => false } = {}) {
  const F = facesOf(pts, {}, pts.slice(1).map((_, i) => [n[i] || 6])), rc = { c, s: 'plain', m }, zr = -0.3, zi = zr - R, yt = E + h, yd = yt + 0.06, pw = { c: '#b7a98f', s: 'plaster', m: 'render' };
  F.forEach((f, i) => { const g = b.to().frame(f.T), A = (z) => -z * f.mL, B = (z) => f.L + z * f.mR; g.quad([A(zr), E - 0.08, zr], [B(zr), E - 0.08, zr], [B(zi), yt, zi], [A(zi), yt, zi], rc); g.quad([A(zi), yd, zi], [B(zi), yd, zi], [B(-depth), yd, -depth], [A(-depth), yd, -depth], { c: '#6f7376', s: 'metal' }); run(g, [[0, 0], [0.08, 0], [0.1, 0.08], [0, 0.12]], A(zi), B(zi), yt - 0.05, { c: '#8d979c', s: 'metal' }, f.mL, f.mR, zi); g.quad([A(0), E + 0.015, 0], [B(0), E + 0.015, 0], [B(zr), E + 0.015, zr], [A(zr), E + 0.015, zr], { c: '#8d979c', s: 'metal' });
    for (let k = 0; k < f.N; k++) { const u = f.W * (k + 0.5); if (!dorm || k % dorm || skip(i, u) || u - 0.8 < A(zi) || u + 0.8 > B(zi)) continue; const w = 0.62, y0 = E + 0.3, y1 = E + h * 0.72, z1 = zr - 0.1, zb = zi; g.box(u - w, y0 - 0.2, zb, u + w, y1, z1, trim, 'kb'); pane(b.set, f.T, u, (y0 + y1) / 2 + 0.05, w - 0.16, (y1 - y0) / 2 - 0.16, z1 + 0.012, seed(), 0.4); g.box(u - 0.025, y0 + 0.2, z1 + 0.014, u + 0.025, y1 - 0.12, z1 + 0.05, FRAME, 'k'); gable(g.frame(sub(f.T, 0, 0, z1)), u - w - 0.12, u + w + 0.12, y1, 0.16, 0.4, trim, 'seg', 0.01); g.frame(f.T); const H = w * 0.44; g.quad([u - w - 0.12, y1 + 0.1, z1], [u, y1 + H + 0.1, z1], [u, y1 + H + 0.1, zb], [u - w - 0.12, y1 + 0.1, zb], rc); g.quad([u, y1 + H + 0.1, z1], [u + w + 0.12, y1 + 0.1, z1], [u + w + 0.12, y1 + 0.1, zb], [u, y1 + H + 0.1, zb], rc); }
    for (let u = 3.2; u < f.L - 3; u += 8.3) { g.box(u - 0.55, yt, -5.4, u + 0.55, yt + 1.3, -4.7, { c: '#9a5f48', s: 'plain', m: 'brick' }, 'b'); g.box(u - 0.62, yt + 1.3, -5.47, u + 0.62, yt + 1.42, -4.63, trim); for (const q of [-0.28, 0.28]) g.cyl(u + q, -5.05, 0.1, 0.12, yt + 1.42, yt + 1.78, { c: '#8d4f38', s: 'plain' }, 6); }
    const end = (x, s) => { const q = [[0, -depth], [0, 0], [E, 0], [E - 0.08, zr], [yt, zi], [yd, zi], [yd, -depth]].map(([y, z]) => [x, y, z]); for (const [a, e, o] of [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 6], [4, 5, 6]]) g.tri(...(s < 0 ? [q[a], q[e], q[o]] : [q[a], q[o], q[e]]), pw); }; if (!i) end(0, -1); if (i === F.length - 1) end(f.L, 1); g.quad([B(-depth), 0, -depth], [A(-depth), 0, -depth], [A(-depth), yd, -depth], [B(-depth), yd, -depth], pw); // party walls, back wall
  });
}
/** horizontal plate 0..L x 0..D (u along the wall, d out of it) at height y, t thick, with holes [[u, d]...] cut right through */
export function plate(g, L, D, y, t, holes, col) {
  const V = (p) => new THREE.Vector2(p[0], p[1]), C = [[0, 0], [L, 0], [L, D], [0, D]], all = [...C, ...holes.flat()], cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (const q of THREE.ShapeUtils.triangulateShape(C.map(V), holes.map((h) => h.map(V)))) { let [a, e, c] = q.map((i) => all[i]); if (cross(a, e, c) > 0) [a, c] = [c, a]; const P = (p, Y) => [p[0], Y, p[1]]; g.tri(P(a, y + t), P(c, y + t), P(e, y + t), col); g.tri(P(a, y), P(e, y), P(c, y), col); }
  for (const [h, s] of [[C, 1], ...holes.map((q) => [q, -1])]) { const n = h.length, area = h.reduce((q, p, i) => q + p[0] * h[(i + 1) % n][1] - h[(i + 1) % n][0] * p[1], 0) * s; for (let i = 0; i < n; i++) { let a = h[i], e = h[(i + 1) % n]; if (area > 0) [a, e] = [e, a]; g.quad([a[0], y, a[1]], [e[0], y, e[1]], [e[0], y + t, e[1]], [a[0], y + t, a[1]], col); } }
}
/** prism skin through scaled copies of a polygon round (x, z): prof = [[scale, y]...] (world coordinates, points seen from outside left to right) */
export function rings(g, P, x, z, prof, col) { g.frame(null); for (let i = 0; i < prof.length - 1; i++) { const [k, y] = prof[i], [m, w] = prof[i + 1]; for (let j = 0; j < P.length - 1; j++) { const [a, c] = P[j], [d, e] = P[j + 1]; g.quad([x + a * k, y, z + c * k], [x + d * k, y, z + e * k], [x + d * m, w, z + e * m], [x + a * m, w, z + c * m], col); } } }
