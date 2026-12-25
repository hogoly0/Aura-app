// No. 64.: measures, materials and building parts of the smart home (balustrades, flights, windows, panels). No room content here.
import { casement, FRAME } from './facade.js';
import { at, block, surface, Y, CEIL } from './kit.js';
export const PI = Math.PI, HP = PI / 2, Y1 = Y.b1, Y2 = Y.b2;
export const S = (s) => (c) => ({ c, s }), W = S('wood'), F = S('fabric'), BO = S('boucle'), LE = S('leather'), CH = S('chrome'), PL = S('plain'), ST = S('travertine'), CO = S('concrete'), JU = S('jute'), PA = S('paper');
export const OAK = W('#d0b48e'), OAKD = W('#b2946c'), SMOKE = W('#5c4331'), INK = PL('#292624'), TRAV = ST('#d9ccb6'), TRAVD = ST('#b7a68c'), LINEN = F('#e9e1d2'), PAPER = PA('#f7f0df'), WARM = '#ffdcb0', SOFT = '#ffe8cf', COOL = '#dfeaf2', LEDC = '#ffd59c';
/** lime wash */
export const lime = (c) => ({ c, s: 'plaster' }), CEILC = { c: '#f1ece2', s: 'plaster' }, BOARD = { c: '#d2b893', s: 'plain', m: 'boards' };
export const WX = Array.from({ length: 7 }, (_, k) => 14 - (22 / 7) * (k + 0.5)); // window axes: 12.43 9.29 6.14 3.0 -0.14 -3.29 -6.43
export const ST1 = { x0: 3.5, x1: 5.2, z0: 48.4, n: 30, t: 0.27, w: 52.15 }, ST2 = { x0: 0.8, x1: 2.1, z0: 52.7, n: 27, t: 0.25, w: 55.5 }, SLIDE = [-7.55, 57.95, -5.15, 60.25];
export const ho = (a0, a1, y0, y1) => ({ a0, a1, y0, y1 });

/** double casement in the facade wall (its outer face z = 45.2, t thick): white outside like the neighbours, slim and black inside */
export function pane64(out, inn, T, u0, u1, y0, y1, t, RV = OAK, FR = INK) {
  const yaw = Math.atan2(T.s, T.c), d = 0.16, SI = { c: '#d2c6ae', s: 'concrete' }, reveal = (g, a, b, e, c) => { g.quad([a, y0, 0], [a, y0, -e], [a, y1, -e], [a, y1, 0], c); g.quad([b, y0, -e], [b, y0, 0], [b, y1, 0], [b, y1, -e], c); g.quad([a, y1, -e], [b, y1, -e], [b, y1, 0], [a, y1, 0], c); g.quad([a, y0, 0], [b, y0, 0], [b, y0, -e], [a, y0, -e], c); };
  const o = out.to().frame(T); reveal(o, u0, u1, d, SI); casement(o, u0, u1, y0, y1, -d, FRAME, { f: 0.08 });
  { const m = (u0 + u1) / 2, ty = y0 + (y1 - y0) * 0.7, f = 0.08, a = u0 + f, b = u1 - f; for (const [p, q, v, w] of [[u0, a, y0, y1], [b, u1, y0, y1], [a, b, y0, y0 + f], [a, b, y1 - f, y1], [a, b, ty - 0.04, ty + 0.04], [m - 0.045, m + 0.045, y0 + f, ty - 0.04], [m - 0.045, m + 0.045, ty + 0.04, y1 - f]]) o.quad([q, v, -d], [p, v, -d], [p, w, -d], [q, w, -d], FRAME); } // the outer sash seen from the room out.to('glass').frame(T).quad([u0 + 0.05, y0 + 0.05, -d + 0.02], [u1 - 0.05, y0 + 0.05, -d + 0.02], [u1 - 0.05, y1 - 0.05, -d + 0.02], [u0 + 0.05, y1 - 0.05, -d + 0.02], '#dfeaec');
  const I = at(T.x - t * T.s, 0, T.z - t * T.c, yaw + PI), g = inn.to().frame(I), v0 = -u1, v1 = -u0; reveal(g, v0, v1, t - d - 0.005, RV); casement(g, v0, v1, y0, y1, -0.3, FR, { f: 0.045, mull: false }); g.box((v0 + v1) / 2 - 0.02, y0 + 0.045, -0.3, (v0 + v1) / 2 + 0.02, y1 - 0.045, -0.25, FR, 'kbt'); inn.to('glass').frame(I).quad([v0 + 0.04, y0 + 0.04, -0.28], [v1 - 0.04, y0 + 0.04, -0.28], [v1 - 0.04, y1 - 0.04, -0.28], [v0 + 0.04, y1 - 0.04, -0.28], '#e6eff0');
}
/** oak lining round a window on the room side, a deep travertine sill */
export function trim64(b, T, v0, v1, h, fl, LI = OAK, SI = TRAV) {
  const g = b.to().frame(T), w = 0.035, bot = h.y0 - fl < 0.2; for (const [a, e] of [[v0 - w, v0], [v1, v1 + w]]) g.box(a, bot ? fl : h.y0, 0, e, h.y1, 0.02, LI, 'kb'); g.box(v0 - w, h.y1, 0, v1 + w, h.y1 + w, 0.02, LI, 'k'); if (!bot) g.box(v0 - 0.08, h.y0 - 0.035, 0, v1 + 0.08, h.y0 + 0.002, 0.14, SI, 'k');
}
/** plain oak leaf, flush, with a black lever handle (same call as leafParts in house.js) */
export function flush(b, dir, w, H, { col = OAK, glass = false, t = 0.045 }) {
  const g = b.to().frame(), X = (a, q) => (dir > 0 ? [a, q] : [-q, -a]), slab = (a, q, y0, y1, z0, z1, c, k = 'solid') => { const [p, r] = X(a, q); b.to(k).frame().box(p, y0, z0, r, y1, z1, c); };
  if (glass) { const e = 0.04; slab(0, e, 0, H, -t / 2, t / 2, INK); slab(w - e, w, 0, H, -t / 2, t / 2, INK); slab(e, w - e, 0, e, -t / 2, t / 2, INK); slab(e, w - e, H - e, H, -t / 2, t / 2, INK); slab(e, w - e, e, H - e, -0.004, 0.004, '#dfeaec', 'glass'); } else slab(0, w, 0, H, -t / 2, t / 2, col);
  for (const s of [-1, 1]) { const z = (s * t) / 2, p = (w - 0.055) * dir; const q = X(w - 0.08, w - 0.03); g.box(q[0], 1.01, Math.min(z, z + s * 0.008), q[1], 1.06, Math.max(z, z + s * 0.008), INK); g.tube([p, 1.035, z], [p, 1.035, z + s * 0.05], 0.009, 0.009, INK, 8); const a = [p, p - dir * 0.13].sort((m, n) => m - n); g.box(a[0], 1.026, Math.min(z + s * 0.042, z + s * 0.058), a[1], 1.044, Math.max(z + s * 0.042, z + s * 0.058), INK); }
}
// ------------------------------------------------------------------ balustrades: glass in a black shoe, black handrail 56 x 35 mm, posts at every joint
export function rail(b, x0, z0, x1, z1, y, H = 1.05) {
  const [T, L] = [at(x0, y, z0, Math.atan2(-(z1 - z0), x1 - x0)), Math.hypot(x1 - x0, z1 - z0)], g = b.to().frame(T), gl = b.to('glass').frame(T), n = Math.max(1, Math.round(L / 1.25)), w = L / n; g.box(0, 0.002, -0.025, L, 0.07, 0.025, INK, 'b'); g.box(0, H, -0.028, L, H + 0.035, 0.028, INK); for (let i = 0; i < n; i++) { gl.box(i * w + 0.008, 0.07, -0.007, (i + 1) * w - 0.008, H - 0.001, 0.007, '#dfeaec'); if (i) g.box(i * w - 0.007, 0.07, -0.01, i * w + 0.007, H, 0.01, INK, 'tb'); }
  block(Math.min(x0, x1) - 0.03, y - 0.1, Math.min(z0, z1) - 0.03, Math.max(x0, x1) + 0.03, y + 1.1, Math.max(z0, z1) + 0.03, 'korlát');
}
function bar(g, p, q) { const w = 0.028, h = 0.0175, A = (o, i, j) => [o[0] + i * w, o[1] + j * h, o[2]], K = (a, b, c, d) => g.quad(a, b, c, d, INK), [a, b, c, d] = [A(p, -1, -1), A(p, 1, -1), A(p, 1, 1), A(p, -1, 1)], [e, f, k, l] = [A(q, -1, -1), A(q, 1, -1), A(q, 1, 1), A(q, -1, 1)]; K(d, c, k, l); K(b, a, e, f); K(b, f, k, c); K(e, a, d, l); K(a, b, c, d); K(f, e, l, k); }
export function newel(b, x, z, y, h = 1.085, w = 0.035, y0 = 0) { const g = b.to().frame(); g.box(x - w, y + y0, z - w, x + w, y + h + 0.012, z + w, INK, 'b'); }
export const rosette = (b, x, y, z, yaw) => b.to().frame(at(x, y, z, yaw)).box(-0.05, 1.02, 0, 0.05, 1.12, 0.012, INK, 'k');
/** balustrade of a flight that rises towards +z: from its top (za) down to its foot (ze) */
export function slope(b, x, za, ze, yf) {
  const g = b.to().frame(), gl = b.to('glass').frame(), n = Math.max(1, Math.round((za - ze) / 1.1)), H = 0.98, P = (i, dy) => { const z = za + ((ze - za) * i) / n; return [x, yf(z) + dy, z]; };
  for (let i = 0; i < n; i++) { const e = 0.012, a = P(i + e, 0.02), c = P(i + 1 - e, 0.02), d = P(i + 1 - e, H), f = P(i + e, H); gl.quad(a, c, d, f, '#dfeaec'); gl.quad(c, a, f, d, '#dfeaec'); } bar(g, P(0, H + 0.0175), P(n, H + 0.0175)); for (let i = 1; i < n; i++) g.tube(P(i, -0.02), P(i, H + 0.004), 0.01, 0.01, INK, 6);
  for (let i = 0; i < n * 2; i++) { const p = P(i / 2, 0), q = P((i + 1) / 2, 0); block(x - 0.02, Math.min(p[1], q[1]) - 0.1, q[2], x + 0.02, Math.max(p[1], q[1]) + 0.9, p[2], 'korlát'); }
}
/** surface of a flight towards +z */
export const climb = ({ x0, x1, z0, n, t }, ya, yb, tag = 'lépcső') => surface(x0, z0, x1, z0 + (n - 1) * t + 0.02, (x, z) => Math.min(yb, ya + Math.max(0, ((z - z0) / t + 1) * ((yb - ya) / n))), tag);
/** a floating ceiling: slab under the ceiling, light hidden above its edge */
export function floatCeiling(b, [x0, z0, x1, z1], H, inset = 0.35, c = CEILC) { const g = b.to().frame(); g.box(x0 + inset, H - 0.11, z0 + inset, x1 - inset, H - 0.05, z1 - inset, c); }
export { at, block, surface, Y, CEIL };
