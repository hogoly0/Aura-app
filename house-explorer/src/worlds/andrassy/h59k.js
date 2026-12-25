// No. 59., the botanist's home: measures, palette, balustrade with leaves, iron glazing, leaf and flower shapes, lamps that follow the switch.
import { casement, FRAME } from './facade.js';
import { M, loose, at, block, surface } from './kit.js';
import { roomById } from './house.js';
import { F as FL, mk, put, wallPut, picture } from './place.js';
import { act, every, sfx, ACTS, lightOf } from './acts.js';
export { at, block, surface, FL, mk, put, wallPut, picture, act, every, sfx, ACTS, lightOf, roomById };
export const PI = Math.PI, HP = PI / 2, TAU = PI * 2, { sin, cos, abs, min, max, hypot } = Math;
export const Y1 = 4.9, C0 = 4.5, C1 = 9.2, GX = -45, WX = Array.from({ length: 7 }, (_, k) => -56 + (22 / 7) * (k + 0.5)), SZ = [-1.625, -4.875, -8.125, -11.375, -14.625];
export const WELL = [-43.4, -15.1, -40.5, -9.7], ST = { t: 0.28, h: Y1 / 30, za: -9.7, zl: -13.62, xa: [-43.4, -42.05], xb: [-41.85, -40.5] };
const S = (s) => (c) => ({ c, s }); export const W = S('wood'), F = S('fabric'), BO = S('boucle'), LE = S('leather'), CH = S('chrome'), PL = S('plain'), TR = S('travertine'), CO = S('concrete'), JU = S('jute'), PA = S('paper'), MT = S('metal'), TI = S('tile');
export const OAK = W('#a87d4e'), OAKD = W('#7d5836'), OAKL = W('#c39c6b'), BR = MT('#b8935a'), IRON = PL('#2c4036'), INK = PL('#292624'), DEEP = PL('#2f4a3d'), SAGE = PL('#8b987c'), LIME = TR('#d8ceb8'), LIMED = TR('#b9ad93'), GMAR = { c: '#3f5a4c', s: 'plain', m: 'marble' }, WMAR = { c: '#ddd5c4', s: 'plain', m: 'marble' }, CREAM = PL('#ebe3d1'), CER = CH('#f1ece0'), TERRA = PL('#b06f4c'), SOIL = { c: '#3d2f23', s: 'grass' }, GL = '#dfeaec', VELV = F('#355243'), LINEN = F('#e8e0cf'), PAPER = PA('#f2ead6'), BULB = '#ffe2b4';
export const pl = (c) => ({ c, s: 'plaster' }), ho = (a0, a1, y0, y1) => ({ a0, a1, y0, y1 }), WARM = '#ffdcae', SOFT = '#ffe8cc';
export const rnd = (s) => { let a = s * 7919 + 13; return () => ((a = (a * 16807) % 2147483647) / 2147483647); };

// ------------------------------------------------------------------ balustrade: iron bars, every fourth with a pair of leaves, brass handrail that runs into newels
const leafPair = (g, x, y, z, ax) => { for (const s of [-1, 1]) { const p = [0, 0], q = [s * 0.032, 0.05], r = [s * 0.012, 0.11], P = ([u, v], e) => (ax ? [x + e * s, y + v, z - u] : [x + u, y + v, z + e * s]), E = 0.0025; g.tri(P(p, E), P(q, E), P(r, E), IRON); g.tri(P(p, -E), P(r, -E), P(q, -E), IRON); } };
export function newel(b, x, z, y, h = 1.06, y0 = 0, w = 0.03) { const g = b.to().frame(); g.box(x - w, y + y0, z - w, x + w, y + h, z + w, IRON, 'b'); g.box(x - w - 0.008, y + h, z - w - 0.008, x + w + 0.008, y + h + 0.014, z + w + 0.008, BR, ''); g.lathe([[0.012, y + h + 0.014], [0.034, y + h + 0.04], [0.03, y + h + 0.062], [0.001, y + h + 0.078]], x, z, BR, 10); }
export const rosette = (b, x, y, z, yaw) => b.to().frame(at(x, y, z, yaw)).box(-0.045, 0.985, 0, 0.045, 1.075, 0.01, BR, 'k');
export function rail(b, x0, z0, x1, z1, y, H = 1.01) {
  const L = hypot(x1 - x0, z1 - z0), g = b.to().frame(at(x0, y, z0, Math.atan2(-(z1 - z0), x1 - x0))), n = max(1, Math.round(L / 0.115)), m = Math.round(L / 1.2);
  g.tube([0, H + 0.02, 0], [L, H + 0.02, 0], 0.022, 0.022, BR, 8); g.box(0, H - 0.014, -0.014, L, H, 0.014, IRON); g.box(0, 0.08, -0.014, L, 0.092, 0.014, IRON);
  for (let i = 1; i < n; i++) { const x = (L * i) / n; g.box(x - 0.006, 0.092, -0.006, x + 0.006, H - 0.014, 0.006, IRON, 'tb'); if (i % 4 === 2) { leafPair(g, x, 0.38, 0, false); leafPair(g, x, 0.62, 0, false); } }
  for (let i = 1; i < m; i++) { const x = (L * i) / m + 0.02; g.box(x - 0.009, 0, -0.009, x + 0.009, 0.08, 0.009, IRON, 'tb'); }
  block(min(x0, x1) - 0.03, y - 0.1, min(z0, z1) - 0.03, max(x0, x1) + 0.03, y + 1.1, max(z0, z1) + 0.03, 'korlát');
}
/** railing of a flight along z at x: za (low) to ze (high), yf(z) = pitch line */
export function slope(b, x, za, ze, yf, H = 0.98) {
  const g = b.to().frame(), P = (z, d) => [x, yf(z) + d, z], L = abs(ze - za), n = Math.round(L / 0.115), s = Math.sign(ze - za), m = Math.round(L / 0.5);
  g.tube(P(za, H + 0.02), P(ze, H + 0.02), 0.022, 0.022, BR, 8); g.tube(P(za, 0.1), P(ze, 0.1), 0.009, 0.009, IRON, 6);
  for (let i = 1; i < n; i++) { const z = za + (s * L * i) / n; g.box(x - 0.006, yf(z) + 0.1, z - 0.006, x + 0.006, yf(z) + H, z + 0.006, IRON, 'tb'); if (i % 4 === 2) { leafPair(g, x, yf(z) + 0.38, z, true); leafPair(g, x, yf(z) + 0.62, z, true); } }
  for (let i = 0; i < m; i++) { const p = za + (s * L * i) / m, q = za + (s * L * (i + 1)) / m; block(x - 0.02, yf(p) - 0.1, min(p, q), x + 0.02, yf(q) + 1, max(p, q), 'korlát'); }
}
// ------------------------------------------------------------------ windows: white outside like the neighbours, cream sash inside; T = frame of the facade, t = thickness
export function window59(out, inn, T, u0, u1, y0, y1, t, fl) {
  const yaw = Math.atan2(T.s, T.c), d = 0.16, SI = CO('#d2c6ae'), ty = y0 + (y1 - y0) * 0.7;
  const rev = (g, a, b, e, c) => { g.quad([a, y0, 0], [a, y0, -e], [a, y1, -e], [a, y1, 0], c); g.quad([b, y0, -e], [b, y0, 0], [b, y1, 0], [b, y1, -e], c); g.quad([a, y1, -e], [b, y1, -e], [b, y1, 0], [a, y1, 0], c); g.quad([a, y0, 0], [b, y0, 0], [b, y0, -e], [a, y0, -e], c); };
  const back = (g, a, b, z, f, c, w = 0.045) => { const m = (a + b) / 2; for (const [p, q, v, k] of [[a, a + f, y0, y1], [b - f, b, y0, y1], [a + f, b - f, y0, y0 + f], [a + f, b - f, y1 - f, y1], [a + f, b - f, ty - 0.04, ty + 0.04], [m - w, m + w, y0 + f, ty - 0.04], [m - w, m + w, ty + 0.04, y1 - f]]) g.quad([q, v, z], [p, v, z], [p, k, z], [q, k, z], c); };
  const o = out.to().frame(T); rev(o, u0, u1, d, SI); casement(o, u0, u1, y0, y1, -d, FRAME, { f: 0.08 }); back(o, u0, u1, -d, 0.08, FRAME); out.to('glass').frame(T).quad([u0 + 0.05, y0 + 0.05, -d + 0.02], [u1 - 0.05, y0 + 0.05, -d + 0.02], [u1 - 0.05, y1 - 0.05, -d + 0.02], [u0 + 0.05, y1 - 0.05, -d + 0.02], GL);
  const g = inn.to().frame(at(T.x - t * T.s, 0, T.z - t * T.c, yaw + PI)), v0 = -u1, v1 = -u0; rev(g, v0, v1, t - d - 0.005, CREAM); casement(g, v0, v1, y0, y1, -0.24, CREAM, { f: 0.065 }); back(g, v0, v1, -0.24, 0.065, CREAM); casing59(g, v0, v1, y0, y1, fl);
}
/** moulded casing and stone sill round a window, in the wall frame of g */
export function casing59(g, a, e, y0, y1, fl, c = CREAM, sill = LIME) {
  const w = 0.11, bot = y0 - fl < 0.2, yb = bot ? fl : y0; for (const [p, q, s] of [[a - w, a, 1], [e, e + w, -1]]) { g.box(p, yb, 0, q, y1, 0.026, c, 'kbt'); g.box(s > 0 ? p : q - 0.03, yb, 0.026, s > 0 ? p + 0.03 : q, y1, 0.04, c, 'kbt'); }
  g.box(a - w, y1, 0, e + w, y1 + w, 0.026, c, 'k'); g.box(a - w, y1 + w - 0.03, 0.026, e + w, y1 + w, 0.04, c, 'k'); g.box(a - w - 0.03, y1 + w, 0, e + w + 0.03, y1 + w + 0.05, 0.07, c, 'k');
  if (!bot) { g.box(a - w - 0.04, y0 - 0.04, 0, e + w + 0.04, y0 + 0.002, 0.16, sill, 'k'); g.box(a - w, y0 - 0.12, 0, e + w, y0 - 0.04, 0.02, c, 'k'); }
}
/** iron glazing in frame T: nc x nr fields; heavy = strong mullions, skip(c, r) leaves a field open, arch = fans in the top row */
export function ironWin(b, T, u0, u1, y0, y1, nc, nr, { col = IRON, heavy = [], skip = () => false, d = 0.05, arch = false } = {}) {
  const g = b.to().frame(T), f = 0.05, U = (i) => u0 + f / 2 + ((u1 - u0 - f) * i) / nc, V = (j) => y0 + f / 2 + ((y1 - y0 - f) * j) / nr, h = d / 2; g.box(u0, y0, -h, u0 + f, y1, h, col); g.box(u1 - f, y0, -h, u1, y1, h, col); g.box(u0 + f, y0, -h, u1 - f, y0 + f, h, col, 'lr'); g.box(u0 + f, y1 - f, -h, u1 - f, y1, h, col, 'lr');
  for (let i = 1; i < nc; i++) { const s = heavy.includes(i), w = s ? 0.028 : 0.013, k = s ? h + 0.012 : h - 0.006; g.box(U(i) - w, y0 + f, -k, U(i) + w, y1 - f, k, col, 'tb'); } for (let j = 1; j < nr; j++) g.box(u0 + f, V(j) - 0.012, -h + 0.008, u1 - f, V(j) + 0.012, h - 0.008, col, 'lr');
  if (arch) { const yb = V(nr - 1), H = V(nr) - yb; for (let i = 0; i < nc; i++) { const m = (U(i) + U(i + 1)) / 2, r = (U(i + 1) - U(i)) / 2; let p = [m - r, yb, 0]; for (let k = 1; k <= 8; k++) { const t = PI * (1 - k / 8), q = [m + cos(t) * r, yb + sin(t) * min(H, r) * 0.98, 0]; g.tube(p, q, 0.009, 0.009, col, 5); p = q; } } }
  const G = b.to('glass').frame(T); for (let i = 0; i < nc; i++) for (let j = 0; j < nr; j++) if (!skip(i, j)) G.quad([U(i), V(j), 0], [U(i + 1), V(j), 0], [U(i + 1), V(j + 1), 0], [U(i), V(j + 1), 0], GL);
  b.to(); return { U, V };
}
/** builder for door(): iron leaf with panes above a kick plate */
export function ironLeaf(b, dir, w, H, { t = 0.04, col = IRON } = {}) {
  const S2 = (a, q, y0, y1, d = t / 2, c = col, k = 'solid') => b.to(k).frame().box(dir > 0 ? a : -q, y0, -d, dir > 0 ? q : -a, y1, d, c), s = 0.05, n = max(2, Math.round((H - 0.5) / 0.6)); S2(0, s, 0, H); S2(w - s, w, 0, H); S2(s, w - s, H - s, H); S2(s, w - s, 0, 0.09); S2(s, w - s, 0.09, 0.42, 0.006); S2(s, w - s, 0.42, 0.45);
  for (let i = 1; i < n; i++) { const y = 0.45 + ((H - 0.5) * i) / n; S2(s, w - s, y - 0.01, y + 0.01, 0.011); } if (w > 0.7) S2(w / 2 - 0.01, w / 2 + 0.01, 0.45, H - s, 0.0125); S2(s, w - s, 0.45, H - s, 0.003, GL, 'glass');
  const g = b.to().frame(), hx = (w - 0.028) * dir; for (const q of [-1, 1]) { g.box(hx - 0.017, 0.94, q > 0 ? t / 2 : -t / 2 - 0.006, hx + 0.017, 1.14, q > 0 ? t / 2 + 0.006 : -t / 2, BR); g.tube([hx, 1.06, q * t / 2], [hx, 1.06, q * (t / 2 + 0.045)], 0.008, 0.008, BR, 6); g.tube([hx, 1.06, q * (t / 2 + 0.042)], [hx - dir * 0.115, 1.055, q * (t / 2 + 0.042)], 0.009, 0.0075, BR, 6); }
}

// ------------------------------------------------------------------ leaves and flowers from triangles (seen from both sides)
/** curved blade: base p, yaw = direction, rise = angle above the horizon, w = half width; curl = how far it bends down */
export function blade(o, [x, y, z], yaw, rise, len, w, { n = 5, curl = 1.1, fold = 0.18, tip = 0.8 } = {}) {
  const s = sin(yaw), c = cos(yaw); let px = 0, py = 0, A = null;
  for (let i = 0; i <= n; i++) { const t = i / n, a = rise - curl * t, k = w * max(0, sin(PI * (0.07 + 0.93 * t))) ** tip * (i === n ? 0.05 : 1), Q = [[x + s * px - c * k, y + py + k * fold, z + c * px + s * k], [x + s * px, y + py, z + c * px], [x + s * px + c * k, y + py + k * fold, z + c * px - s * k]]; if (A) for (const j of [0, 1]) { const [a0, b0, c0, d0] = [A[j], A[j + 1], Q[j + 1], Q[j]]; o.push(...a0, ...b0, ...c0, ...a0, ...c0, ...d0, ...c0, ...b0, ...a0, ...d0, ...c0, ...a0); } A = Q; px += (cos(a) * len) / n; py += (sin(a) * len) / n; } return o;
}
/** flower facing (yaw, pitch): n petals, r = size */
export function bloom(o, p, yaw, pitch, r, n = 5, cup = 0.25, wide = 0.42) {
  const N = [sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)], U = [cos(yaw), 0, -sin(yaw)], V = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]], P = (a, q, h) => [0, 1, 2].map((k) => p[k] + (U[k] * cos(a) + V[k] * sin(a)) * q + N[k] * h);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.3, A = P(a, 0, 0), L = P(a - wide, r * 0.62, r * cup * 0.6), R = P(a + wide, r * 0.62, r * cup * 0.6), T = P(a, r, r * cup); o.push(...A, ...L, ...T, ...A, ...T, ...R, ...T, ...L, ...A, ...R, ...T, ...A); } return o;
}
/** moth orchid in a small pot: straps, one or two arching stems with blossoms */
export function orchid(b, x, y, z, { c = '#f0e6ea', lip = '#b0487a', h = 0.52, pot = '#ded5c2', seed = 1, stems = 1, yaw = 0 } = {}) {
  const R = rnd(seed), g = [], f = []; b.lathe([[0.001, y], [0.045, y], [0.062, y + 0.1], [0.058, y + 0.1], [0.05, y + 0.085], [0.001, y + 0.085]], x, z, CH(pot), 14, 'soft'); for (let i = 0; i < 5; i++) blade(g, [x, y + 0.09, z], yaw + i * 1.26 + R() * 0.4, 0.5, 0.17 + 0.05 * R(), 0.03, { n: 3, curl: 1.0 }); b.tris(g, PL('#4a6b3f'), 'soft');
  for (let s = 0; s < stems; s++) { const a = yaw + (s ? 1.9 : -0.5) + R() * 0.3, P = (t) => [x + sin(a) * h * 0.42 * t ** 1.8, y + 0.09 + (h - 0.09) * sin(t * 1.75) * 0.98, z + cos(a) * h * 0.42 * t ** 1.8]; for (let i = 0; i < 6; i++) b.limb(P(i / 6), P((i + 1) / 6), 0.0032, 0.0028, PL('#5b6b3c'), 4); for (let i = 0; i < 6; i++) { const p = P(0.55 + i * 0.09), v = yaw + (i % 2 ? 0.45 : -0.45), q = [p[0] + sin(v) * 0.02, p[1] - 0.004, p[2] + cos(v) * 0.02]; bloom(f, q, v, 0.05, 0.036 - 0.002 * i, 5, 0.12, 0.5); b.ico(0.0085, q[0] + sin(v) * 0.005, q[1] - 0.006, q[2] + cos(v) * 0.005, PL(lip), 0); } }
  b.tris(f, F(c), 'soft');
}
/** pot: k 0 = terracotta with rim, 1 = bowl on a foot, 2 = tall cylinder */
export function potOn(b, x, y, z, r, h, c = TERRA, k = 0, seg = 16) { b.lathe((k === 1 ? [[0.001, 0], [r * 0.45, 0], [r * 0.4, h * 0.12], [r * 0.85, h * 0.5], [r, h * 0.94], [r * 0.97, h], [r * 0.88, h], [r * 0.84, h * 0.84]] : k === 2 ? [[0.001, 0], [r * 0.86, 0], [r, h * 0.05], [r, h], [r * 0.9, h], [r * 0.9, h * 0.84]] : [[0.001, 0], [r * 0.68, 0], [r * 0.9, h * 0.8], [r, h * 0.8], [r * 1.02, h], [r * 0.9, h], [r * 0.86, h * 0.84]]).map(([a, q]) => [a, y + q]), x, z, c, seg, 'soft'); b.cyl(r * 0.85, r * 0.85, y + h * 0.8, y + h * 0.88, x, z, SOIL, seg); }
/** orangery box: painted panels in an iron frame with brass balls */
export const planter = (w = 0.62, h = 0.62, c = PL('#e5dcc7')) => mk(w, w, h + 0.06, (b) => {
  const a = w / 2, t = 0.045; for (const x of [-1, 1]) for (const z of [-1, 1]) { b.boxMM(min(x * a, x * (a - t)), 0, min(z * a, z * (a - t)), max(x * a, x * (a - t)), h, max(z * a, z * (a - t)), IRON); b.lathe([[0.012, h], [0.024, h + 0.02], [0.02, h + 0.04], [0.001, h + 0.05]], x * (a - t / 2), z * (a - t / 2), BR, 8, 'soft'); }
  b.boxMM(-a + 0.012, 0.09, -a + 0.012, a - 0.012, h - 0.012, a - 0.012, c); for (const y of [0.09, h - 0.05]) for (const s of [-1, 1]) { b.boxMM(-a + t, y, s > 0 ? a - 0.012 : -a, a - t, y + 0.04, s > 0 ? a : -a + 0.012, IRON); b.boxMM(s > 0 ? a - 0.012 : -a, y, -a + t, s > 0 ? a : -a + 0.012, y + 0.04, a - t, IRON); } b.boxMM(-a + 0.05, h - 0.012, -a + 0.05, a - 0.05, h - 0.009, a - 0.05, SOIL);
});
// ------------------------------------------------------------------ foliage kit
export const spots = [];
/** plant of the foliage kit without its (heavy) pot; y above the floor of the room */
export const leafy = (room, sp, x, z, h, r, { y = 0, seed = 1, rot, params = {} } = {}) => spots.push({ sp, x, y: roomById[room].y0 + y, z, h, r, rot, seed, near: true, params: { pot: null, ...params } });
/** the same in one of our pots, with collision when it stands on the floor */
export function potted(room, sp, x, z, h, r, { pr = 0.2, ph = 0.32, c = TERRA, k = 0, y = 0, seed = 1, rot, params, box = 0 } = {}) {
  const spec = box ? planter(box, ph) : mk(pr * 2.04, pr * 2.04, ph, (b) => potOn(b, 0, 0, 0, pr, ph, c, k, pr > 0.12 ? 20 : 12)); put(room, `cserép-${sp}${x}|${z}`, spec, x, z, 0, y ? { y, on: true } : {}); leafy(room, sp, x, z, h, r, { y: y + (box ? ph - 0.014 : ph * 0.86), seed, rot, params });
}
// ------------------------------------------------------------------ lamps whose shades go dark with the switch of the room
const SHADES = {}; export function lamp(room, id, spec, x, z, rot = 0, o = {}) { put(room, id, { ...spec, build: () => {} }, x, z, rot, o); (SHADES[room] ??= []).push([spec, x, roomById[room].y0 + (o.y || 0), z, rot]); }
export function buildLamps59() { for (const [room, list] of Object.entries(SHADES)) { const g = loose((b) => list.forEach((q) => b.place(...q))), m = M.glow.clone(); m.onBeforeCompile = M.glow.onBeforeCompile; m.customProgramCacheKey = M.glow.customProgramCacheKey; g.traverse((o) => { if (o.isMesh && o.material === M.glow) o.material = m; }); FL[roomById[room].lvl].objects.push(g); every(() => { m.emissiveIntensity = M.glow.emissiveIntensity * max(0, min(1.2, (ACTS.light[room]?.k ?? 1) * 1.02 - 0.02)); }); } }
/** act that tells something new each time */
export const says = (o, first, lines, fx) => { let i = -1; return act({ ...o, verb: () => (i < 0 ? first : lines[i % lines.length]), on: (d) => { i++; fx?.(i, d); } }); };
