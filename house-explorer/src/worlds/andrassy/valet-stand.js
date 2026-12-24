// Valet parking: the stands on the pavement (desk, parasol, key cabinet, ropes, lit sign) and the marked zones on the service road. What the valets do: valet.js.
import { OPP, ROAD, at, blockAt, poster } from './kit.js';
import { NIGHT } from './life.js';
const H = Math.PI / 2, TAU = Math.PI * 2, STAND_V = 4.18;
/** measures across the street, v = metres from the building line: kerb place, lane of the service road, parking lane */
export const V = { stop: 6.68, lane: 7.42, bay: 10.22, z0: 5.5, z1: 7.8, half: 4.1 };
/** px = middle of the marked place; d = direction of the one-way service road along x; home = where the valet stands [x, z, heading]; out = where the visitor waits */
const stand = (id, x, even, px = x) => { const T = at(x, 0, even ? OPP - STAND_V : STAND_V, even ? Math.PI : 0), P = (u, w) => [T.x + u * T.c + w * T.s, T.z - u * T.s + w * T.c], r = even ? H : -H; return { id, x, px, even, T, P, d: even ? 1 : -1, z: (v) => (even ? OPP - v : v), home: [...P(0.36, 0.12), r], out: [P(0.95, 0.72), P(-0.35, 0.75), P(0.36, 0.95), P(-2.2, 0.3), P(2.3, 0.3)], desk: P(-0.62, 0.12), face: even ? Math.PI : 0 }; };
export const STANDS = [stand('63', -10, false), stand('65', 24.65, false), stand('64', -0.75, true, -2.5)];

const BRASS = { c: '#c39a4e', s: 'metal' }, WOOD = { c: '#5a3322', s: 'wood' }, LIGHTW = { c: '#7d4a2c', s: 'wood' }, WINE = { c: '#6d1f2b', s: 'fabric' }, WINEP = { c: '#6d1f2b', s: 'plain' }, CREAM = { c: '#efe6d2', s: 'fabric' }, DARK = { c: '#292624', s: 'plain' }, GOLDP = { c: '#d9b968', s: 'concrete' };
/** pictogram: a car seen from the front under the cap of the valet */
const picto = (c, x, y, s, col, back) => {
  const R = (a, b, w, h, r) => { c.beginPath(); c.moveTo(x + (a + r) * s, y + b * s); c.arcTo(x + (a + w) * s, y + b * s, x + (a + w) * s, y + (b + h) * s, r * s); c.arcTo(x + (a + w) * s, y + (b + h) * s, x + a * s, y + (b + h) * s, r * s); c.arcTo(x + a * s, y + (b + h) * s, x + a * s, y + b * s, r * s); c.arcTo(x + a * s, y + b * s, x + (a + w) * s, y + b * s, r * s); c.fill(); };
  const poly = (...p) => { c.beginPath(); p.forEach(([a, b], i) => (i ? c.lineTo(x + a * s, y + b * s) : c.moveTo(x + a * s, y + b * s))); c.closePath(); c.fill(); };
  c.fillStyle = col; R(-0.44, 0.1, 0.88, 0.24, 0.07); poly([-0.36, 0.13], [-0.25, -0.12], [0.25, -0.12], [0.36, 0.13]); R(-0.4, 0.3, 0.16, 0.14, 0.03); R(0.24, 0.3, 0.16, 0.14, 0.03);
  c.fillStyle = back; poly([-0.27, 0.09], [-0.2, -0.06], [0.2, -0.06], [0.27, 0.09]); for (const k of [-1, 1]) { c.beginPath(); c.arc(x + k * 0.31 * s, y + 0.21 * s, 0.055 * s, 0, 7); c.fill(); } R(-0.16, 0.18, 0.32, 0.05, 0.02);
  c.fillStyle = col; c.beginPath(); c.ellipse(x, y - 0.33 * s, 0.3 * s, 0.13 * s, 0, Math.PI, 0); c.lineTo(x + 0.22 * s, y - 0.23 * s); c.lineTo(x - 0.22 * s, y - 0.23 * s); c.fill(); c.beginPath(); c.moveTo(x - 0.24 * s, y - 0.205 * s); c.quadraticCurveTo(x, y - 0.12 * s, x + 0.24 * s, y - 0.205 * s); c.quadraticCurveTo(x, y - 0.18 * s, x - 0.24 * s, y - 0.205 * s); c.fill();
};
const plate = (words, k) => (c, w, h) => { c.fillStyle = '#5f1a26'; c.fillRect(-2, -2, w + 4, h + 4); c.strokeStyle = '#e0c078'; c.lineWidth = w * 0.022; c.strokeRect(w * 0.05, w * 0.05, w * 0.9, h - w * 0.1); picto(c, w / 2, h * k, w * 0.62, '#f3e6c4', '#5f1a26'); c.fillStyle = '#f3e6c4'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; words.forEach(([t, y, s]) => { c.font = `700 ${w * s}px Georgia, serif`; c.fillText(t, w / 2, h * y, w * 0.84); }); };

function post(b, S, u, w, h = 0.98) { // brass stanchion
  b.to('soft').frame(S.T).lathe([[0.155, 0.006], [0.155, 0.02], [0.13, 0.034], [0.045, 0.05], [0.024, 0.09], [0.022, h - 0.1], [0.034, h - 0.09], [0.034, h - 0.05], [0.022, h - 0.04], [0.03, h - 0.025], [0.038, h + 0.005], [0.03, h + 0.035], [0, h + 0.045]], u, w, BRASS, 14); const [x, z] = S.P(u, w); blockAt(x, z, 0.24, 0.24, 0, 0, 1, 'kordon');
}
function rope(b, S, a, e, y = 0.91) { // velvet rope between two posts, sagging, with brass ends
  const s = b.to('soft').frame(S.T), P = (t) => [a[0] + (e[0] - a[0]) * t, y - 0.17 * 4 * t * (1 - t), a[1] + (e[1] - a[1]) * t], L = Math.hypot(e[0] - a[0], e[1] - a[1]), k = 0.034 / L, n = 12; const Q = Array.from({ length: n + 1 }, (_, i) => P(k + 0.05 + (1 - 2 * k - 0.1) * (i / n))); s.path(Q, 0.018, WINE, 7); s.tube(P(k), Q[0], 0.011, 0.021, BRASS, 7); s.tube(Q[n], P(1 - k), 0.021, 0.011, BRASS, 7);
  const [x, z] = S.P((a[0] + e[0]) / 2, (a[1] + e[1]) / 2); blockAt(x, z, Math.abs(e[0] - a[0]) + 0.06, Math.abs(e[1] - a[1]) + 0.06, 0, 0, 1, 'kordon');
}
function desk(b, S, u, w) {
  const g = b.to(), s = b.to('soft'), T = at(...((p) => [p[0], 0, p[1]])(S.P(u, w)), S.face); g.frame(T); s.frame(T);
  g.box(-0.34, 0.008, -0.23, 0.34, 0.1, 0.23, DARK, 'b'); g.box(-0.31, 0.1, -0.2, 0.31, 1.02, 0.2, WOOD, 'b'); g.box(-0.335, 0.1, -0.225, 0.335, 0.13, 0.225, BRASS); g.box(-0.34, 1.02, -0.23, 0.34, 1.05, 0.23, LIGHTW);
  // slanted top, falls towards the valet's side, with the open book of tickets
  g.quad([-0.33, 1.13, 0.215], [0.33, 1.13, 0.215], [0.33, 1.06, -0.2], [-0.33, 1.06, -0.2], LIGHTW); g.quad([-0.33, 1.05, 0.215], [0.33, 1.05, 0.215], [0.33, 1.13, 0.215], [-0.33, 1.13, 0.215], WOOD); g.quad([0.33, 1.05, -0.2], [-0.33, 1.05, -0.2], [-0.33, 1.06, -0.2], [0.33, 1.06, -0.2], WOOD); for (const k of [-1, 1]) { const q = [[k * 0.33, 1.05, 0.215], [k * 0.33, 1.05, -0.2], [k * 0.33, 1.06, -0.2], [k * 0.33, 1.13, 0.215]]; k > 0 ? g.quad(...q, WOOD) : g.quad(q[1], q[0], q[3], q[2], WOOD); }
  const Y = (z) => 1.06 + ((z + 0.2) / 0.415) * 0.07, page = (x0, x1, l) => g.quad([x0, Y(0.11) + l, 0.11], [x1, Y(0.11) + l, 0.11], [x1, Y(-0.12) + l, -0.12], [x0, Y(-0.12) + l, -0.12], l > 0.007 ? { c: '#f3eddc', s: 'plain' } : WINEP); page(-0.2, 0.2, 0.006); page(-0.185, -0.004, 0.011); page(0.004, 0.185, 0.011); for (let i = 0; i < 5; i++) for (const k of [-1, 1]) { const z = 0.08 - i * 0.04; g.quad([k * 0.095 - 0.07, Y(z) + 0.013, z], [k * 0.095 + 0.07, Y(z) + 0.013, z], [k * 0.095 + 0.07, Y(z - 0.005) + 0.013, z - 0.005], [k * 0.095 - 0.07, Y(z - 0.005) + 0.013, z - 0.005], { c: '#8a8378', s: 'plain' }); }
  // service bell on the ledge
  s.lathe([[0.042, 1.128], [0.042, 1.138], [0.036, 1.15], [0.02, 1.168], [0.006, 1.173], [0.006, 1.182], [0, 1.184]], 0.27, 0.185, BRASS, 14);
  // raised panel of the front with a brass moulding
  for (const [x0, y0, x1, y1] of [[-0.26, 0.2, 0.26, 0.215], [-0.26, 0.925, 0.26, 0.94], [-0.26, 0.215, -0.245, 0.925], [0.245, 0.215, 0.26, 0.925]]) g.box(x0, y0, 0.2, x1, y1, 0.212, BRASS, 'k'); poster(T, 0, 0.57, 0.206, 0.48, 0.7, 200, plate([['PARKOLÓ-', 0.8, 0.15], ['INAS', 0.92, 0.15]], 0.42), { key: 'inas-pult', glow: 0.35 });
  g.frame(); s.frame(); blockAt(T.x, T.z, 0.68, 0.46, S.face, 0, 1.2, 'inaspult');
}
function cabinet(b, S, u, w) { // key cabinet on two legs, its velvet back full of keys
  const [x, z] = S.P(u, w), T = at(x, 0, z, S.face), g = b.to().frame(T), s = b.to('soft').frame(T); for (const k of [-0.24, 0.24]) { g.box(k - 0.022, 0.008, -0.022, k + 0.022, 0.86, 0.022, WOOD, 'b'); g.box(k - 0.03, 0.008, -0.15, k + 0.03, 0.045, 0.15, WOOD, 'b'); } g.box(-0.218, 0.3, -0.012, 0.218, 0.34, 0.012, WOOD, 'lr');
  const a = 0.86, e = 1.56; g.box(-0.3, a, -0.06, 0.3, e, -0.045, WOOD); g.box(-0.3, a, -0.045, -0.275, e, 0.06, WOOD, 'k'); g.box(0.275, a, -0.045, 0.3, e, 0.06, WOOD, 'k'); g.box(-0.275, a, -0.045, 0.275, a + 0.025, 0.06, WOOD, 'klr'); g.box(-0.275, e - 0.025, -0.045, 0.275, e, 0.06, WOOD, 'klr'); g.box(-0.33, e, -0.075, 0.33, e + 0.03, 0.085, LIGHTW); g.quad([-0.275, a + 0.025, -0.043], [0.275, a + 0.025, -0.043], [0.275, e - 0.025, -0.043], [-0.275, e - 0.025, -0.043], { c: '#24443a', s: 'fabric' });
  const TAG = ['#c23a34', '#efe6d2', '#2f5f94', '#d9a72c', '#3d6b45']; for (let r = 0; r < 4; r++) { const y = e - 0.075 - r * 0.15; g.box(-0.26, y, -0.043, 0.26, y + 0.012, -0.03, BRASS, 'k'); for (let i = 0; i < 7; i++) { const p = -0.225 + i * 0.075; s.tube([p, y + 0.006, -0.03], [p, y + 0.012, -0.006], 0.003, 0.003, BRASS, 4); if ((r * 5 + i * 3) % 4 === 3) continue; const h = y - 0.005, q = -0.014; s.path([0, 1, 2, 3, 4, 5, 6].map((k) => [p + Math.sin((k / 6) * TAU) * 0.012, h - 0.008 + Math.cos((k / 6) * TAU) * 0.012, q]), 0.0025, BRASS, 4); s.tube([p, h - 0.02, q], [p, h - 0.07, q], 0.0035, 0.0035, BRASS, 4); g.box(p - 0.001, h - 0.07, q - 0.002, p + 0.012, h - 0.055, q + 0.002, BRASS); g.box(p - 0.016, h - 0.066, q - 0.012, p - 0.003, h - 0.028, q - 0.008, { c: TAG[(r + i) % 5], s: 'plain' }); } }
  g.box(-0.26, e - 0.031, 0.0, 0.26, e - 0.025, 0.02, DARK); b.to('glow').frame(T).box(-0.25, e - 0.036, 0.003, 0.25, e - 0.031, 0.017, '#ffe2ae', 't'); b.to('glow').frame(); g.frame(); s.frame(); blockAt(x, z, 0.62, 0.3, S.face, 0, 1.6, 'kulcsszekrény');
}
function parasol(b, S, u, w, r) { // wine and cream, scalloped valance, small bulbs along the edge, a lantern at the pole
  const g = b.to().frame(S.T), s = b.to('soft').frame(S.T), n = b.to('night').frame(S.T), ye = 2.24, yt = 2.72, N = 8, P = (t, q, y) => [u + Math.cos(t) * q, y, w - Math.sin(t) * q], two = (q, c) => { g.quad(...q, c); g.quad(q[3], q[2], q[1], q[0], c); };
  s.lathe([[0.23, 0.008], [0.23, 0.05], [0.2, 0.075], [0.05, 0.09], [0.035, 0.12], [0.035, 0.3], [0.023, 0.32]], u, w, DARK, 18); s.cyl(u, w, 0.022, 0.022, 0.3, yt + 0.05, LIGHTW, 10); s.lathe([[0.03, yt + 0.02], [0.045, yt + 0.06], [0.03, yt + 0.1], [0.012, yt + 0.13], [0, yt + 0.15]], u, w, BRASS, 10); s.lathe([[0.04, 2.3], [0.04, 2.36]], u, w, BRASS, 10);
  for (let j = 0; j < N; j++) { const a = (j / N) * TAU, e = ((j + 1) / N) * TAU, c = j % 2 ? CREAM : WINE, d = j % 2 ? WINE : CREAM, ro = 0.035; two([P(a, r, ye), P(e, r, ye), P(e, ro, yt), P(a, ro, yt)], c); for (let k = 0; k < 3; k++) { const A = P(a, r, ye), E = P(e, r, ye), m = (t, y) => [A[0] + (E[0] - A[0]) * t, y, A[2] + (E[2] - A[2]) * t], t0 = k / 3, t1 = (k + 1) / 3, tm = (t0 + t1) / 2; two([m(t0, ye - 0.1), m(tm, ye - 0.15), m(tm, ye), m(t0, ye)], c); two([m(tm, ye - 0.15), m(t1, ye - 0.1), m(t1, ye), m(tm, ye)], c); } s.tube(P(a, 0.04, 2.33), P(a, r * 0.72, ye + (yt - ye) * 0.26), 0.008, 0.008, LIGHTW, 4); s.tube(P(a, 0.035, yt - 0.02), P(a, r - 0.01, ye - 0.012), 0.007, 0.007, LIGHTW, 4); n.lathe([[0, ye - 0.21], [0.024, ye - 0.193], [0.026, ye - 0.17], [0.01, ye - 0.145]], P(a, r, 0)[0], P(a, r, 0)[2], '#ffd08a', 7); void d; }
  // lantern on a small arm
  s.path([[u, 2.02, w], [u + 0.1, 2.09, w + 0.02], [u + 0.2, 2.06, w + 0.04], [u + 0.2, 2.0, w + 0.04]], 0.009, BRASS, 6); s.lathe([[0.012, 1.99], [0.07, 1.95], [0.075, 1.935], [0.06, 1.93]], u + 0.2, w + 0.04, BRASS, 8); b.to('glow').frame(S.T).lathe([[0.045, 1.76], [0.06, 1.93]], u + 0.2, w + 0.04, '#ffdca0', 8); s.lathe([[0, 1.73], [0.05, 1.735], [0.055, 1.76], [0.045, 1.762]], u + 0.2, w + 0.04, BRASS, 8); b.to('glow').frame(); g.frame(); s.frame(); n.frame();
  const [x, z] = S.P(u, w); blockAt(x, z, 0.3, 0.3, 0, 0, 2.3, 'napernyő'); const l = S.P(u + 0.35, w + 0.5); NIGHT.push([l[0], 2.0, l[1], '#ffcf92', 2.3]);
}
function sign(b, S, u, w) { // tall brass post, enamel sign seen by the arriving driver and from behind
  const g = b.to().frame(S.T), s = b.to('soft').frame(S.T), y0 = 1.72, y1 = 2.58, h = 0.29; s.lathe([[0.17, 0.006], [0.17, 0.026], [0.14, 0.045], [0.05, 0.07], [0.03, 0.12], [0.026, 0.84], [0.036, 0.86], [0.036, 0.93], [0.026, 0.95], [0.024, y0]], u, w, BRASS, 14); s.lathe([[0.024, y1], [0.04, y1 + 0.03], [0.03, y1 + 0.07], [0.045, y1 + 0.1], [0, y1 + 0.17]], u, w, BRASS, 12);
  g.box(u - 0.035, y0, w - h - 0.03, u + 0.035, y1, w + h + 0.03, BRASS); for (const k of [-1, 1]) { const [x, z] = S.P(u, w); poster(at(x, 0, z, S.face + k * H), 0, (y0 + y1) / 2, 0.038, 2 * h, y1 - y0 - 0.06, 250, plate([['PARKOLÓ-', 0.8, 0.15], ['INAS', 0.92, 0.15]], 0.42), { key: 'inas-tabla', glow: 0.8 }); }
  g.frame(); s.frame(); const [x, z] = S.P(u, w); blockAt(x, z, 0.26, 0.26, 0, 0, 3, 'tábla');
}
/** the place on the road where one stops: golden frame, plate in the middle, brass studs with lenses along the edge */
function zone(b, S) {
  const g = b.to().frame(), y = ROAD + 0.007, L = (x0, v0, x1, v1, c = GOLDP) => { const a = S.z(v0), e = S.z(v1), z0 = Math.min(a, e), z1 = Math.max(a, e); g.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c); }, x0 = S.px - V.half, x1 = S.px + V.half, { z0, z1 } = V, t = 0.09;
  L(x0, z0, x1, z0 + t); L(x0, z1 - t, x1, z1); L(x0, z0 + t, x0 + t, z1 - t); L(x1 - t, z0 + t, x1, z1 - t); for (const [a, e] of [[x0 + 0.2, x0 + 0.9], [x1 - 0.9, x1 - 0.2]]) { L(a, z0 + 0.2, e, z0 + 0.24); L(a, z1 - 0.24, e, z1 - 0.2); } for (const x of [x0 + 0.2, x1 - 0.24]) { L(x, z0 + 0.24, x + 0.04, z0 + 0.7); L(x, z1 - 0.7, x + 0.04, z1 - 0.24); }
  // readable for whoever drives in: top of the picture = direction of travel
  poster(at(S.px, ROAD, S.z((z0 + z1) / 2), -S.d * H), 0, 0.0075, 0, 1.5, 2.1, 300, plate([['PARKOLÓ-', 0.8, 0.15], ['INAS', 0.92, 0.15]], 0.42), { key: 'inas-ut', tilt: H, glow: 0.3 });
  const s = b.to('soft').frame(), l = b.to('glow').frame(), stud = (x, v) => { const z = S.z(v); s.lathe([[0.062, ROAD + 0.004], [0.052, ROAD + 0.017], [0.036, ROAD + 0.019]], x, z, BRASS, 12); l.lathe([[0.036, ROAD + 0.018], [0.02, ROAD + 0.025], [0, ROAD + 0.027]], x, z, '#ffd890', 10); }; for (let i = 0; i <= 6; i++) stud(x0 + t / 2 + ((x1 - x0 - t) * i) / 6, z1 - t / 2); for (const x of [x0 + t / 2, x1 - t / 2]) { stud(x, z0 + t / 2); stud(x, (z0 + z1) / 2); }
}
export function buildValet(b) {
  for (const S of STANDS) {
    const g = b.to().frame(S.T); g.box(-1.42, 0.001, -0.8, 1.42, 0.009, 0.84, WINE, 'b'); for (const [x0, z0, x1, z1] of [[-1.35, -0.73, 1.35, -0.7], [-1.35, 0.74, 1.35, 0.77], [-1.35, -0.7, -1.32, 0.74], [1.32, -0.7, 1.35, 0.74]]) g.box(x0, 0.009, z0, x1, 0.0105, z1, { c: '#c9a24a', s: 'fabric' }, 'b'); g.frame();
    const [a, c, d] = [[-1.5, 0.74], [-1.5, -0.7], [1.5, -0.7]], e = [1.5, 0.74]; post(b, S, ...a); post(b, S, ...c); post(b, S, ...d); sign(b, S, ...e); rope(b, S, a, c); rope(b, S, e, d);
    desk(b, S, -0.62, 0.12); cabinet(b, S, 1.02, -0.56); parasol(b, S, -0.36, -0.52, 1.22); zone(b, S);
  }
}
