// The facade language of the avenue: neo-renaissance palaces from data. A building is an outline (points seen from the street,
// left to right); every edge becomes a face with rusticated ground floor, storeys, window dressings, cornices and roof.
import { at, pane, panes, poster } from './kit.js';

export const FRAME = { c: '#e9e2d2', s: 'plain' }, BROWN = { c: '#5b3b26', s: 'wood' }, IRON = { c: '#22261f', s: 'metal' }, GREEN = { c: '#1f3a2c', s: 'wood' };
const ZINC = { c: '#8d979c', s: 'metal' };
export const frameOf = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), T = at(); T.x = a[0]; T.z = a[1]; T.y = 0; T.c = (b[0] - a[0]) / L; T.s = -(b[1] - a[1]) / L; T.r = Math.atan2(T.s, T.c); return [T, L]; };
export const lift = (T, y) => ({ ...T, y: T.y + y });

/** moulding along a face with mitred ends: mL / mR = tan(half the turn) at the corners (0 = straight, capped) */
export function run(g, prof, u0, u1, y, col, mL = 0, mR = 0, z = 0) {
  for (let i = 0; i < prof.length - 1; i++) { const [a, b] = prof[i], [c, d] = prof[i + 1]; g.quad([u0 - a * mL, y + b, z + a], [u1 + a * mR, y + b, z + a], [u1 + c * mR, y + d, z + c], [u0 - c * mL, y + d, z + c], col); }
  for (let i = 0; i < prof.length - 1; i++) { const [a, b] = prof[i], [c, d] = prof[i + 1]; if (Math.abs(d - b) < 1e-6) continue; if (!mL) g.quad([u0, y + b, z], [u0, y + b, z + a], [u0, y + d, z + c], [u0, y + d, z], col); if (!mR) g.quad([u1, y + b, z + a], [u1, y + b, z], [u1, y + d, z], [u1, y + d, z + c], col); }
}
export const STRING = [[0, 0], [0.05, 0], [0.05, 0.07], [0.1, 0.11], [0.1, 0.18], [0, 0.21]], CORNICE = [[0, 0], [0.06, 0], [0.06, 0.12], [0.16, 0.2], [0.16, 0.26], [0.5, 0.3], [0.5, 0.42], [0.62, 0.54], [0.62, 0.6], [0, 0.68]];
const SILL = [[0, 0], [0.08, 0.02], [0.14, 0.06], [0.14, 0.12], [0, 0.13]], CAP = [[0, 0], [0.05, 0], [0.12, 0.06], [0.18, 0.08], [0.18, 0.13], [0, 0.15]];
const BAL = [[0.055, 0], [0.055, 0.05], [0.03, 0.08], [0.062, 0.2], [0.05, 0.3], [0.028, 0.42], [0.055, 0.48], [0.055, 0.52]];
/** stone balustrade from u0 to u1 at height y, h high, z in front of the wall */
export function balustrade(g, u0, u1, y, col, { h = 0.85, z = 0, t = 0.16, step = 0.26, posts = true, seg = 6 } = {}) {
  const s = (h - 0.24) / 0.52; g.box(u0, y, z - t / 2, u1, y + 0.1, z + t / 2, col, 'b'); g.box(u0 - 0.02, y + h - 0.14, z - t / 2 - 0.03, u1 + 0.02, y + h, z + t / 2 + 0.03, col);
  const pw = posts ? 0.15 : 0, a = u0 + pw, b = u1 - pw, n = Math.max(1, Math.round((b - a) / step)); if (posts) for (const x of [u0, u1 - 0.15]) g.box(x, y + 0.1, z - t / 2 - 0.01, x + 0.15, y + h - 0.14, z + t / 2 + 0.01, col, 'tb');
  for (let i = 0; i < n; i++) g.lathe(BAL.map(([r, q]) => [r * 1.05, y + 0.1 + q * s]), a + ((b - a) * (i + 0.5)) / n, z, col, seg);
}
/** wrought-iron railing: rails, bars and (rich) rings and scrolls */
export function railing(g, u0, u1, y, { h = 0.95, z = 0, col = IRON, step = 0.12, rich = true, spear = false } = {}) {
  const L = u1 - u0; g.box(u0, y + h - 0.035, z - 0.022, u1, y + h, z + 0.022, col); g.box(u0, y + 0.08, z - 0.01, u1, y + 0.1, z + 0.01, col); if (rich) g.box(u0, y + h - 0.2, z - 0.008, u1, y + h - 0.185, z + 0.008, col);
  const n = Math.max(1, Math.round(L / step)); for (let i = 0; i <= n; i++) { const x = u0 + (L * i) / n, r = i % 8 === 0 ? 0.013 : 0.007, X = Math.min(u1 - r, Math.max(u0 + r, x)); g.box(X - r, y + (i % 8 === 0 ? 0 : 0.1), z - r, X + r, y + h - 0.035 + (spear ? 0.12 : 0), z + r, col, spear ? 'b' : 'tb'); }
  if (rich) for (let i = 0; i < n; i++) { const x = u0 + (L * (i + 0.5)) / n, R = Math.min(0.055, (L / n) * 0.47), pts = []; for (let k = 0; k <= 7; k++) { const t = (k / 7) * 6.283; pts.push([x + Math.cos(t) * R, y + h - 0.111 + Math.sin(t) * R, z]); } g.path(pts, 0.0055, col, 3); if (i % 4 === 2) { const sp = []; for (let k = 0; k <= 9; k++) { const t = (k / 9) * 5.5, q = 0.1 - 0.075 * (k / 9); sp.push([x + Math.cos(t) * q, y + 0.42 + Math.sin(t) * q, z + 0.004]); } g.path(sp, 0.0055, col, 3); } }
}
/** S-shaped console bracket under a balcony or cornice */
export function console_(g, u, y, w, out, h, col) { const p = [[0.02, 0], [out * 0.3, h * 0.12], [out * 0.42, h * 0.45], [out * 0.85, h * 0.62], [out, h * 0.8], [out, h], [0, h]]; run(g, p, u - w / 2, u + w / 2, y, col); }

const box = (g, a, y0, z0, b, y1, z1, c, hide = 'k') => g.box(a, y0, z0, b, y1, z1, c, hide);
/** casement: outer frame, mullion, transom (in the plane z) */
export function casement(g, u0, u1, y0, y1, z, col = FRAME, { transom = 0.7, mull = true, f = 0.07 } = {}) {
  box(g, u0, y0, z, u0 + f, y1, z + 0.05, col, 'klbt'); box(g, u1 - f, y0, z, u1, y1, z + 0.05, col, 'krbt'); box(g, u0 + f, y0, z, u1 - f, y0 + f, z + 0.05, col, 'klrb'); box(g, u0 + f, y1 - f, z, u1 - f, y1, z + 0.05, col, 'klrt');
  const m = (u0 + u1) / 2, ty = y0 + (y1 - y0) * transom; if (transom < 1) box(g, u0 + f, ty - 0.04, z, u1 - f, ty + 0.04, z + 0.055, col, 'klr'); if (mull) box(g, m - 0.045, y0 + f, z, m + 0.045, y1 - f, z + 0.05, col, 'kbt');
}
/** everything carved round a rectangular window u-w/2..u+w/2, y0..y1 */
export function dress(g, u, w, y0, y1, head, col, { rich = 1, apron = 'panel', sill = true, cols = false } = {}) {
  const a = u - w / 2, b = u + w / 2, k = 0.15; box(g, a - k, y0, 0, a, y1 + k, 0.05, col); box(g, b, y0, 0, b + k, y1 + k, 0.05, col); box(g, a, y1, 0, b, y1 + k, 0.05, col, 'klr');
  if (sill) { run(g, SILL, a - 0.22, b + 0.22, y0 - 0.13, col); for (const x of [a - 0.06, b + 0.06]) box(g, x - 0.07, y0 - 0.33, 0, x + 0.07, y0 - 0.13, 0.09, col, 'kt'); }
  let e = 0.05; if (cols) { e = 0.2; for (const x of [a - 0.34, b + 0.34]) { box(g, x - 0.13, y0 - 0.02, 0, x + 0.13, y0 + 0.16, 0.2, col, 'k'); g.lathe([[0.1, y0 + 0.16], [0.115, y0 + 0.2], [0.09, y0 + 0.24], [0.078, y1 - 0.02], [0.1, y1 + 0.02], [0.125, y1 + 0.13]], x, 0.09, col, 10, 0, Math.PI * 2); box(g, x - 0.14, y1 + 0.13, 0, x + 0.14, y1 + 0.2, 0.22, col, 'k'); } }
  const B = cols ? 0.5 : 0.27, y = y1 + (cols ? 0.2 : k), H = 0.2; if (head === 'key') { const q = 0.11; g.quad([u - q * 0.75, y1 - 0.02, 0.13], [u + q * 0.75, y1 - 0.02, 0.13], [u + q * 1.25, y1 + 0.34, 0.15], [u - q * 1.25, y1 + 0.34, 0.15], col); g.quad([u - q * 0.75, y1 - 0.02, 0], [u - q * 0.75, y1 - 0.02, 0.13], [u - q * 1.25, y1 + 0.34, 0.15], [u - q * 1.25, y1 + 0.34, 0], col); g.quad([u + q * 0.75, y1 - 0.02, 0.13], [u + q * 0.75, y1 - 0.02, 0], [u + q * 1.25, y1 + 0.34, 0], [u + q * 1.25, y1 + 0.34, 0.15], col); g.quad([u - q * 1.25, y1 + 0.34, 0.15], [u + q * 1.25, y1 + 0.34, 0.15], [u + q * 1.25, y1 + 0.34, 0], [u - q * 1.25, y1 + 0.34, 0], col); }
  else if (head) { // frieze, then cornice, then pediment
    const L = a - B, R = b + B; box(g, L + 0.08, y, 0, R - 0.08, y + H, e, col, 'k'); run(g, CAP.map(([o, q]) => [o + (o ? e : 0), q]), L, R, y + H, col); const yc = y + H + 0.14, out = 0.17 + e, hw = (R - L) / 2;
    if (rich > 0) for (const x of [L + 0.14, R - 0.14]) box(g, x - 0.06, y - 0.06, 0, x + 0.06, y + H, e + 0.09, col, 'kt');
    if (head === 'tri' || head === 'seg') { const n = head === 'tri' ? 2 : 8, h = head === 'tri' ? hw * 0.42 : hw * 0.36, P = []; for (let i = 0; i <= n; i++) { const t = i / n; P.push([L + (R - L) * t, yc + h * (head === 'tri' ? 1 - Math.abs(2 * t - 1) : Math.sin(Math.PI * t) ** 0.8 * 1)]); }
      const th = 0.13; for (let i = 0; i < n; i++) { const [p, q] = P[i], [r, s] = P[i + 1]; g.quad([p, yc, e * 0.6], [r, yc, e * 0.6], [r, s, e * 0.6], [p, q, e * 0.6], col); g.quad([p, q, out], [r, s, out], [r, s + th, out], [p, q + th, out], col); g.quad([p, q + th, out], [r, s + th, out], [r, s + th, 0], [p, q + th, 0], col); g.quad([p, q, 0.01], [r, s, 0.01], [r, s, out], [p, q, out], col); }
      g.quad([L, yc, 0], [L, yc, out], [L, yc + th, out], [L, yc + th, 0], col); g.quad([R, yc, out], [R, yc, 0], [R, yc + th, 0], [R, yc + th, out], col); if (rich > 0) g.lathe([[0.001, yc + h * 0.42 - 0.13], [0.1, yc + h * 0.42 - 0.08], [0.13, yc + h * 0.42], [0.1, yc + h * 0.42 + 0.08], [0.001, yc + h * 0.42 + 0.13]], u, e * 0.6, col, 6, -Math.PI, 0); }
  }
  if (apron === 'bal') { const q = y0 - 0.13, n = Math.max(3, Math.round(w / 0.27)); box(g, a - 0.22, q - 0.78, 0, a - 0.02, q, 0.12, col, 'kt'); box(g, b + 0.02, q - 0.78, 0, b + 0.22, q, 0.12, col, 'kt'); for (let i = 0; i < n; i++) g.lathe(BAL.map(([r, p]) => [r * 1.1, q - 0.7 + p * 1.3]), a + (w * (i + 0.5)) / n, 0.03, col, 8, -Math.PI, 0); }
  else if (apron === 'panel') { const q = y0 - 0.38; box(g, a - 0.02, q - 0.42, 0, b + 0.02, q - 0.36, 0.03, col); box(g, a - 0.02, q - 0.05, 0, b + 0.02, q, 0.03, col); box(g, a - 0.02, q - 0.36, 0, a + 0.04, q - 0.05, 0.03, col, 'ktb'); box(g, b - 0.04, q - 0.36, 0, b + 0.02, q - 0.05, 0.03, col, 'ktb'); }
}
export const arcPts = (u, r, y, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI * (1 - i / n); return [u + Math.cos(t) * r, y + Math.sin(t) * r]; });
/** wall panel u0..u1, y0..y1 with an arched opening (centre u, radius r, springing ys) – front skin and the reveal d deep */
export function archWall(g, u0, u1, y0, y1, u, r, ys, d, col, inner = col, back = false) {
  const P = arcPts(u, r, ys, 12); g.quad([u0, y0, 0], [u - r, y0, 0], [u - r, y1, 0], [u0, y1, 0], col); g.quad([u + r, y0, 0], [u1, y0, 0], [u1, y1, 0], [u + r, y1, 0], col);
  for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], [c, e] = P[i + 1]; g.quad([a, b, 0], [c, e, 0], [c, y1, 0], [a, y1, 0], col); g.quad([a, b, -d], [c, e, -d], [c, e, 0], [a, b, 0], inner); if (back) g.quad([c, e, -d], [a, b, -d], [a, y1, -d], [c, y1, -d], back); }
  g.quad([u - r, y0, 0], [u - r, y0, -d], [u - r, ys, -d], [u - r, ys, 0], inner); g.quad([u + r, y0, -d], [u + r, y0, 0], [u + r, ys, 0], [u + r, ys, -d], inner);
}
/** moulded arch ring with keystone in front of the wall */
export function archRing(g, u, r, ys, y0, col, { w = 0.2, z = 0.05, key = true } = {}) {
  const A = arcPts(u, r, ys, 12), B = arcPts(u, r + w, ys, 12); for (let i = 0; i < 12; i++) { g.quad([A[i][0], A[i][1], z], [A[i + 1][0], A[i + 1][1], z], [B[i + 1][0], B[i + 1][1], z], [B[i][0], B[i][1], z], col); g.quad([B[i][0], B[i][1], z], [B[i + 1][0], B[i + 1][1], z], [B[i + 1][0], B[i + 1][1], 0], [B[i][0], B[i][1], 0], col); g.quad([A[i][0], A[i][1], 0], [A[i + 1][0], A[i + 1][1], 0], [A[i + 1][0], A[i + 1][1], z], [A[i][0], A[i][1], z], col); }
  for (const s of [-1, 1]) box(g, u + Math.min(s * r, s * (r + w + 0.05)), ys - 0.16, 0, u + Math.max(s * r, s * (r + w + 0.05)), ys, z + 0.03, col);
  if (key) { const y = ys + r; g.quad([u - 0.11, y - 0.04, 0.16], [u + 0.11, y - 0.04, 0.16], [u + 0.17, y + 0.36, 0.2], [u - 0.17, y + 0.36, 0.2], col); g.quad([u - 0.11, y - 0.04, 0], [u - 0.11, y - 0.04, 0.16], [u - 0.17, y + 0.36, 0.2], [u - 0.17, y + 0.36, 0], col); g.quad([u + 0.11, y - 0.04, 0.16], [u + 0.11, y - 0.04, 0], [u + 0.17, y + 0.36, 0], [u + 0.17, y + 0.36, 0.2], col); g.quad([u - 0.17, y + 0.36, 0.2], [u + 0.17, y + 0.36, 0.2], [u + 0.17, y + 0.36, 0], [u - 0.17, y + 0.36, 0], col); g.quad([u - 0.11, y - 0.04, 0], [u + 0.11, y - 0.04, 0], [u + 0.11, y - 0.04, 0.16], [u - 0.11, y - 0.04, 0.16], col); }
}
const FACES = ['ÓRÁS', 'KÖNYV', 'VIRÁG', 'ZENEBOLT', 'KÁVÉ', 'PATIKA', 'FOTÓ', 'OPTIKA', 'KALAPOS', 'ÉTTEREM', 'PAPÍR', 'PÉKSÉG', 'DIVAT', 'BŐRDÍSZ', 'TEAHÁZ', 'KERETEZŐ', 'LAKBERENDEZÉS', 'GYERTYA', 'BÉLYEG', 'LEMEZEK'], TINT = ['#1f3a2c', '#5b2a24', '#23303f', '#4b3420', '#2c2c2a', '#6a5a2c'];
export const letters = (text, fg = '#e8cf8a', bg = '#1f3a2c', font = 'Georgia, serif') => (c, w, h) => { c.fillStyle = bg; c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; let s = h * 0.62; c.font = `600 ${s}px ${font}`; try { c.letterSpacing = `${s * 0.12}px`; } catch { /* optional */ } const m = c.measureText(text).width; if (m > w * 0.9) c.font = `600 ${(s *= (w * 0.9) / m)}px ${font}`; c.fillText(text, w / 2, h * 0.54); };
let shopNo = 0;
/** timber shop front in an arch (neighbours: no interior) */
function shopfront(b, g, set, T, u, r, ys, seed) {
  const c = { c: TINT[seed % 6], s: 'wood' }, z = -0.3, W = r - 0.02, name = FACES[shopNo++ % FACES.length], D = 0.55; box(g, u - W, 0, z, u + W, 0.5, z + 0.1, c); box(g, u - W, ys - 0.52, z, u + W, ys + 0.04, z + 0.14, c); run(g, CAP, u - W, u + W, ys + 0.02, c, 0, 0, z + 0.1);
  for (const x of [-W, -D - 0.06, D, W - 0.1]) box(g, u + x, x === -D - 0.06 || x === D ? 0 : 0.5, z, u + x + (x === -D - 0.06 ? 0.06 : 0.1), ys - 0.52, z + 0.11, c, 'ktb'); box(g, u - D, 0.12, z - 0.05, u + D, 0.6, z, c);
  pane(set, T, u, (0.5 + ys - 0.52) / 2, W, (ys - 1.02) / 2, z + 0.02, seed, 1); const hy = r * 0.5; pane(set, T, u, ys + hy, r, hy, z + 0.02, seed + 0.5, 1); // the arch cuts the light above
  const A = arcPts(u, r, ys + 0.1, 6); for (let i = 1; i < 6; i++) g.tube([u, ys + 0.1, z + 0.05], [A[i][0], A[i][1] - 0.1, z + 0.05], 0.018, 0.018, c, 4);
  poster(T, u, ys - 0.24, z + 0.145, Math.min(2.0, W * 1.7), 0.34, 230, letters(name, '#ecd59a', TINT[seed % 6]), { glow: 0.5, key: name + (seed % 6) });
}
/** two-leaved carriage gate of a neighbour */
function gate(g, u, r, ys, set, T, seed) {
  const c = seed % 2 ? BROWN : GREEN, z = -0.34, W = r - 0.02; for (const s of [-1, 1]) { const a = u + Math.min(0.01 * s, s * W), b = u + Math.max(0.01 * s, s * W); box(g, a, 0.02, z, b, ys - 0.05, z + 0.07, c); for (const [p, q] of [[0.25, 1.0], [1.15, ys - 0.25]]) { box(g, a + 0.14, p, z + 0.07, b - 0.14, q, z + 0.1, c); box(g, a + 0.24, p + 0.1, z + 0.1, b - 0.24, q - 0.1, z + 0.125, c); } }
  box(g, u - W, ys - 0.05, z, u + W, ys + 0.06, z + 0.13, c); const A = arcPts(u, r, ys, 6); for (let i = 1; i < 6; i++) g.tube([u, ys + 0.05, z + 0.05], [A[i][0], A[i][1], z + 0.05], 0.022, 0.022, IRON, 4); pane(set, T, u, ys + r * 0.5, r, r * 0.5, z + 0.02, seed + 0.3, 0.95); g.lathe([[0.03, 1.12], [0.045, 1.15], [0.03, 1.18]], u + 0.14, z + 0.14, { c: '#b8935a', s: 'metal' }, 6);
}

let seedN = 1;
/** dormer of a mansard: E = foot of the roof, zr = its front edge, run = depth of the slope */
export function dormer(g, set, T, u, E, zr, depth, trim, rc, col = FRAME) { const w = 0.52, z1 = zr - 0.12, y0 = E + 0.45, yt = E + 1.95, zb = zr - depth; g.quad([u - w - 0.12, y0 - 0.1, z1], [u + w + 0.12, y0 - 0.1, z1], [u + w + 0.12, yt, z1], [u - w - 0.12, yt, z1], trim); pane(set, T, u, (y0 + yt) / 2, w - 0.08, (yt - y0) / 2 - 0.14, z1 + 0.02, seedN++, 0.4); casement(g, u - w, u + w, y0, yt - 0.06, z1 + 0.02, col, { transom: 1 }); for (const s of [-1, 1]) { const x = u + s * (w + 0.12), q = [[x, y0 - 0.1, z1], [x, yt, z1], [x, yt, zb], [x, y0 - 0.1, zb]]; g.quad(...(s > 0 ? [q[0], q[3], q[2], q[1]] : q.slice().reverse().map((_, m) => q[m])), rc); } run(g, CAP, u - w - 0.2, u + w + 0.2, yt - 0.02, trim, 0, 0, z1); const px = u - w - 0.2, qx = u + w + 0.2, yp = yt + 0.12; g.tri([px, yp, z1 + 0.14], [qx, yp, z1 + 0.14], [u, yp + 0.34, z1 + 0.14], trim); g.quad([px, yp, z1 + 0.14], [u, yp + 0.34, z1 + 0.14], [u, yp + 0.34, zb], [px, yp, zb], rc); g.quad([u, yp + 0.34, z1 + 0.14], [qx, yp, z1 + 0.14], [qx, yp, zb], [u, yp + 0.34, zb], rc); }
/**
 * building(batch, points, spec): outline seen from the street, left to right.
 * spec: h = [ground, storeys...], ax = metres per window axis, c wall colour, m wall pattern, base = ground-floor stone, t = trim,
 * heads per storey, ground = 'arch' | 'rect' | 'arcade' | 'plain', gates [[face, axis]], bal [[face, storey, a, b, 'stone' | 'iron']], pil, quoin, parapet, roof {k, c, h, run}, frieze
 */
export function building(b, pts, S, { depth = 12 } = {}) {
  const n = pts.length - 1, set = (b.set ||= { p: [], n: [], w: [], s: [] }), F = []; for (let i = 0; i < n; i++) { const [T, L] = frameOf(pts[i], pts[i + 1]); F.push({ T, L }); }
  const turn = (i) => { const p = F[i].T, q = F[i + 1].T, d = Math.atan2(q.s * p.c - q.c * p.s, q.c * p.c + q.s * p.s); return Math.tan(d / 2); }; // > 0 = convex corner
  F.forEach(({ L }, i) => { const m = (i ? turn(i - 1) : 0) + (i < n - 1 ? turn(i) : 0); if (m > 0.01) depth = Math.min(depth, (L / m) * 0.999); }); // a house is never deeper than its shortest side allows
  const wall = { c: S.c, s: 'plaster', m: S.m || 'render' }, base = { c: S.base || '#cfc4ae', s: 'concrete', m: S.bm || 'rustic' }, trim = { c: S.t || '#d9ceb6', s: 'concrete' }, H0 = S.h[0], top = S.h.reduce((a, q) => a + q, 0), ax = S.ax || 3.3, G = S.ground || 'arch';
  F.forEach(({ T, L }, i) => {
    const g = b.to().frame(T), side = S.main !== undefined && !S.main.includes(i), mL = i ? turn(i - 1) : 0, mR = i < n - 1 ? turn(i) : 0, N = Math.max(1, Math.round(L / ax)), W = L / N, C = (k) => W * (k + 0.5); let y = 0;
    // ---- ground floor
    const gates = (S.gates || []).filter((q) => q[0] === i).map((q) => q[1]); const PL = [[0, 0], [0.09, 0], [0.09, 0.62], [0.03, 0.68], [0, 0.68]], pc = { c: '#a79d8b', s: 'concrete' }, arch = (k) => !S.low?.(k, i) && G !== 'plain' && !(G === 'rect' || side) || gates.includes(k), rad = (k) => S.real?.(0, k)?.r ?? Math.min(G === 'arcade' ? W / 2 - 0.45 : 1.3, W / 2 - 0.42);
    { let u0 = 0; for (let k = 0; k < N; k++) if (arch(k)) { run(g, PL, u0, C(k) - rad(k) - 0.004, 0, pc, u0 ? 0 : mL, 0); u0 = C(k) + rad(k) + 0.004; } run(g, PL, u0, L, 0, pc, u0 ? 0 : mL, mR); } // the plinth stops at doors and shop fronts
    for (let k = 0; k < N && !S.real; k++) { const sd = seedN++, u = C(k), isG = gates.includes(k), a = W * k, e = a + W;
      if (S.low?.(k, i)) { const q = S.low(k, i); shopNo++; holed(g, a, e, 0, H0, u - q.w / 2, u + q.w / 2, q.y0, q.y1, 0, base); dress(g, u, q.w, q.y0, q.y1, 'key', trim, { apron: null }); continue; } // a real window, its sashes come from the house's own file
      if (S.open?.(0, k, i)) { const r = S.bayR?.(k) || 1.3; if (r !== 1.3) shopNo++; const ys = H0 - 0.55 - r; archWall(g, a, e, 0, H0, u, r, ys, 0.6, base); archRing(g, u, r, ys, 0, trim, { w: 0.17 }); continue; }
      if (G === 'plain') { g.quad([a, 0, 0], [e, 0, 0], [e, H0, 0], [a, H0, 0], base); continue; }
      if (G === 'rect' || (side && !isG)) { const w = Math.min(1.4, W - 1.2), y0 = 1.25, y1 = H0 - 1.0; holed(g, a, e, 0, H0, u - w / 2, u + w / 2, y0, y1, 0.24, base); casement(g, u - w / 2, u + w / 2, y0, y1, -0.2, S.f || FRAME); pane(set, T, u, (y0 + y1) / 2, w / 2, (y1 - y0) / 2, -0.19, sd, 0.4); dress(g, u, w, y0, y1, 'key', trim, { apron: null }); if (sd % 3 === 0) bars(g, u, w, y0, y1); continue; }
      const r = Math.min(G === 'arcade' ? W / 2 - 0.45 : 1.3, W / 2 - 0.42), ys = H0 - 0.55 - r; archWall(g, a, e, 0, H0, u, r, ys, 0.4, base); archRing(g, u, r, ys, 0, trim, { w: 0.17 }); if (isG) gate(g, u, r, ys, set, T, sd); else shopfront(b, g, set, T, u, r, ys, sd);
    }
    y = H0; run(g, STRING.map(([o, q]) => [o * 1.6, q * 1.5]), 0, L, y - 0.32, trim, mL, mR);
    // ---- storeys
    for (let s = 1; s < S.h.length; s++) {
      const h = S.h[s], hd = side ? (s === 1 ? 'flat' : 'key') : (S.heads || ['tri', 'flat', 'key'])[s - 1], w = Math.min(1.3, W - 1.0) - (s === S.h.length - 1 ? 0.08 : 0), y0 = y + 0.95, y1 = y + h - (s === 1 ? 1.15 : 0.95), wm = S.walls?.[s - 1] ? { ...wall, ...S.walls[s - 1] } : wall;
      for (let k = 0; k < N; k++) { const u = C(k), sd = seedN++, bal = !side && (S.bal || []).some((q) => q[0] === i && q[1] === s && k >= q[2] && k <= q[3]), yb = bal ? y + 0.12 : y0, rw = S.real?.(s, k), gd = S.gang && k % 2 === 1; if (rw) { dress(g, u, rw.w, rw.y0, rw.y1, hd === 'alt' ? (k % 2 ? 'seg' : 'tri') : hd, trim, { apron: rw.french ? null : s === 1 ? 'bal' : null, sill: !rw.french, cols: s === 1 && S.cols }); continue; } if (S.open?.(s, k, i)) { holed(g, W * k, W * (k + 1), y, y + h, u - w / 2, u + w / 2, yb, y1, 0, wm); dress(g, u, w, yb, y1, hd === 'alt' ? (k % 2 ? 'seg' : 'tri') : hd, trim, { apron: bal ? null : s === 1 ? 'panel' : null, sill: !bal, cols: !side && s === 1 && S.cols, rich: side ? 0 : 1 }); continue; } if (gd) { const v1 = y + 2.75; holed(g, W * k, W * (k + 1), y, y + h, u - 0.5, u + 0.5, y + 0.02, v1, 0.2, wm, trim); casement(g, u - 0.5, u + 0.5, y + 0.02, v1, -0.17, BROWN, { mull: false, transom: 0.36, f: 0.1 }); box(g, u - 0.4, y + 0.12, -0.18, u + 0.4, y + 0.98, -0.14, BROWN); pane(set, T, u, y + 1.85, 0.5, 0.9, -0.16, sd, 0.5); dress(g, u, 1.0, y + 0.02, v1, null, trim, { apron: null, sill: false }); continue; } holed(g, W * k, W * (k + 1), y, y + h, u - w / 2, u + w / 2, yb, y1, 0.2, wm, trim); casement(g, u - w / 2, u + w / 2, yb, y1, -0.17, S.f || FRAME, { transom: bal ? 0.76 : 0.68 }); pane(set, T, u, (yb + y1) / 2, w / 2, (y1 - yb) / 2, -0.16, sd, 0.5);
        dress(g, u, w, yb, y1, hd === 'alt' ? (k % 2 ? 'seg' : 'tri') : hd, trim, { apron: bal ? null : s === 1 && !side ? S.apron || 'panel' : s === 1 ? 'panel' : null, sill: !bal, cols: !side && s === 1 && S.cols, rich: side ? 0 : 1 }); }
      for (const [f, q, a, e, kind] of S.bal || []) if (f === i && q === s) { const u0 = W * a + 0.15, u1 = W * (e + 1) - 0.15, D = S.balD || 0.95; run(g, [[0, 0], [D - 0.1, 0], [D, 0.07], [D, 0.16], [0, 0.17]], u0, u1, y - 0.06, trim); for (let k = a; k <= e + 1; k++) console_(g, Math.min(u1 - 0.2, Math.max(u0 + 0.2, W * k)), y - 0.76, 0.24, D - 0.15, 0.7, trim); const R = kind === 'iron' ? (T2, p, q2) => railing(g.frame(T2), p, q2, y + 0.11, { rich: true, h: 0.95 }) : (T2, p, q2) => balustrade(g.frame(T2), p, q2, y + 0.11, trim, { h: 0.95, t: 0.14 });
          const off = (u, z, turnR) => { const c = T.c, sn = T.s, P = at(); P.x = T.x + u * c + z * sn; P.z = T.z - u * sn + z * c; P.c = turnR ? sn * turnR : c; P.s = turnR ? -c * turnR : sn; if (turnR) { P.c = turnR > 0 ? -sn : sn; P.s = turnR > 0 ? c : -c; } return P; }; const ir = kind === 'iron', e0 = ir ? 0.11 : 0.04, d1 = ir ? D - 0.12 : D - 0.2; R(off(0, D - 0.12), u0 + e0, u1 - e0); R(off(u0 + 0.11, 0, -1), 0.0, d1); R(off(u1 - 0.11, d1, 1), 0.0, d1); g.frame(T); if (ir) for (const u of [u0 + 0.11, u1 - 0.11]) { g.box(u - 0.027, y + 0.11, D - 0.147, u + 0.027, y + 1.08, D - 0.093, IRON, 'b'); g.box(u - 0.036, y + 1.08, D - 0.156, u + 0.036, y + 1.1, D - 0.084, IRON); } }
      if (s < S.h.length - 1) run(g, STRING, 0, L, y + h - 0.1, trim, mL, mR); if (S.frieze?.[s - 1] && !side) g.quad([0.02, y + h - 0.86 + 0.1, 0.012], [L - 0.02, y + h - 0.76, 0.012], [L - 0.02, y + h - 0.12, 0.012], [0.02, y + h - 0.12, 0.012], { c: '#dfc79a', s: 'plain', m: 'sgraf' }); y += h;
    }
    // ---- giant order, corner stones
    const y1 = H0 + 0.05, y2 = top - 0.05; if (S.pil && !side) for (let k = 0; k <= N; k++) { const u = Math.min(L - 0.24, Math.max(0.24, W * k)), p = 0.24; box(g, u - p - 0.05, y1 + 0.02, 0, u + p + 0.05, y1 + 0.5, 0.14, trim); box(g, u - p, y1 + 0.5, 0, u + p, y2 - 0.55, 0.09, trim, 'ktb'); box(g, u - p + 0.09, y1 + 0.8, 0.09, u + p - 0.09, y2 - 0.85, 0.11, trim); box(g, u - p - 0.03, y2 - 0.55, 0, u + p + 0.03, y2 - 0.4, 0.15, trim); box(g, u - p - 0.08, y2 - 0.4, 0, u + p + 0.08, y2 - 0.12, 0.2, trim); box(g, u - p - 0.14, y2 - 0.12, 0, u + p + 0.14, y2, 0.24, trim); }
    else if (S.quoin !== false) for (const e of [0, 1]) { if ((e ? mR : mL) < 0) continue; const nq = Math.floor((y2 - y1) / 0.42); for (let k = 0; k < nq; k++) { const w = k % 2 ? 0.34 : 0.58, a = e ? L - w : 0; box(g, a, y1 + k * 0.42 + 0.02, 0, a + w, y1 + k * 0.42 + 0.4, 0.045, trim); } }
    // ---- main cornice with modillions, parapet, roof
    if (S.dent !== false) { run(g, [[0, 0], [0.05, 0], [0.05, 0.5], [0, 0.5]], 0, L, top - 0.5, trim, mL, mR); } run(g, CORNICE, 0, L, top, trim, mL, mR); const nm = Math.round(L / 0.62); for (let k = 0; k < nm; k++) { const u = (L * (k + 0.5)) / nm; box(g, u - 0.08, top + 0.1, 0.05, u + 0.08, top + 0.3, 0.46, trim, 'kt'); }
    let E = top + 0.66; if (S.parapet) { const z = 0.1; for (let k = 0; k < N; k++) { const a = W * k + 0.3, e = W * (k + 1) - 0.3; if (S.parapet === 'full' || side) balustrade(g, a, e, E, trim, { h: 0.95, z, step: 0.34, posts: false, seg: 5 }); } for (let k = 0; k <= N; k++) { const u = Math.min(L - 0.32, Math.max(0.32, W * k)); box(g, u - 0.3, E, z - 0.18, u + 0.3, E + 1.0, z + 0.18, trim, 'b'); if (S.urns && k % 2 === 0) g.lathe([[0.1, E + 1], [0.13, E + 1.05], [0.05, E + 1.15], [0.16, E + 1.35], [0.2, E + 1.55], [0.12, E + 1.62], [0.14, E + 1.68], [0.04, E + 1.8], [0.001, E + 1.92]], u, z, trim, 8); } const zp = -0.2, p0 = -zp * mL, p1 = L + zp * mR, yp = E + 0.9; g.quad([0, E, 0], [L, E, 0], [L, yp, 0], [0, yp, 0], trim); g.quad([0, yp, 0], [L, yp, 0], [p1, yp, zp], [p0, yp, zp], trim); g.quad([p1, E, zp], [p0, E, zp], [p0, yp, zp], [p1, yp, zp], trim); for (const [x, on] of [[0, mL], [L, mR]]) if (!on) g.quad(...(x ? [[x, E, 0], [x, E, zp], [x, yp, zp], [x, yp, 0]] : [[x, E, zp], [x, E, 0], [x, yp, 0], [x, yp, zp]]), trim); }
    if (S.roof?.k === 'terrace') { const q = { c: '#b7a98f', s: 'plaster', m: 'render' }; g.quad([L, top - 0.7, -depth], [0, top - 0.7, -depth], [0, E, -depth], [L, E, -depth], S.back || q); g.quad([0, 0, -depth], [0, 0, 0], [0, E, 0], [0, E, -depth], q); g.quad([L, 0, 0], [L, 0, -depth], [L, E, -depth], [L, E, 0], q); return; } // the house carries its own top storey
    const R = { k: 'mansard', c: '#5d6468', h: 2.9, run: 1.5, ...(S.roof || {}) }; R.run = Math.min(R.run, depth - 0.35); const rc = { c: R.c, s: 'plain', m: R.k === 'mansard' ? 'slate' : 'tiles' }, zr = -0.25, zi = zr - R.run, yt = E + R.h + 0.06, uL = (z) => -z * mL, uR = (z) => L + z * mR, b0 = uL(zi), b1 = uR(zi), zd = -depth; // uL, uR = the mitre lines
    g.quad([uL(0), E + 0.02, 0], [uR(0), E + 0.02, 0], [uR(zr), E + 0.02, zr], [uL(zr), E + 0.02, zr], ZINC); g.quad([uL(zr), E - 0.06, zr], [uR(zr), E - 0.06, zr], [b1, E + R.h, zi], [b0, E + R.h, zi], rc); run(g, [[0, 0], [0.12, 0], [0.16, 0.1], [0, 0.14]], b0, b1, E + R.h - 0.04, ZINC, mL, mR, zi); if (zd < zi) g.quad([b0, yt, zi], [b1, yt, zi], [uR(zd), yt, zd], [uL(zd), yt, zd], { c: '#6f7376', s: 'metal' });
    if (R.k === 'mansard') for (let k = 0; k < N; k++) if (R.dorm === 'all' || k % 2 === 0) { const u = C(k); if (u - 0.52 < b0 || u + 0.52 > b1) continue; dormer(g, set, T, u, E, zr, R.run, trim, rc, S.f); }
    for (let k = 1; k < N && depth > 5.25; k += 3) { const u = W * k, zc = Math.min(-4.9, zi - 0.5); if (u + 0.7 > (mR ? Math.min(b1, L + 2) : L - 1.3) || u - 0.7 < (mL ? Math.max(b0, -2) : 0.3)) continue; const yq = E + R.h; g.box(u - 0.5, yq, zc - 0.3, u + 0.5, yq + 1.3, zc + 0.3, { c: '#9a5f48', s: 'plain', m: 'brick' }, 'b'); g.box(u - 0.56, yq + 1.3, zc - 0.36, u + 0.56, yq + 1.42, zc + 0.36, trim); for (const q of [-0.25, 0.25]) g.cyl(u + q, zc, 0.1, 0.12, yq + 1.42, yq + 1.75, { c: '#8d4f38', s: 'plain' }, 7); }
    // party walls where the neighbour is lower or missing, back wall
    const pw = { c: S.pw || '#b7a98f', s: 'plaster', m: 'render' }, yb = S.back ? top - 0.7 : 0; if (uR(zd) - uL(zd) > 0.05) g.quad([uR(zd), yb, zd], [uL(zd), yb, zd], [uL(zd), yt, zd], [uR(zd), yt, zd], S.back || pw);
    const end = (x, s) => { const q = [[0, -depth], [0, 0], [E, 0], [E - 0.06, zr], [E + R.h, zi], [yt, zi], [yt, -depth]].map(([y, z]) => [x, y, z]); for (const [a, e, c] of [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 6], [4, 5, 6]]) g.tri(...(s < 0 ? [q[a], q[e], q[c]] : [q[a], q[c], q[e]]), pw); }; if (i === 0 && !S.openL) end(0, -1); if (i === n - 1 && !S.openR) end(L, 1);
    // copper downpipe beside the corner
    if (!side && !mR) g.tube([L - 0.12, 0.05, 0.12], [L - 0.12, top, 0.12], 0.055, 0.055, { c: '#7d8f86', s: 'metal' }, 6);
  }); return { F, top, y: top + 0.66 };
}
/** wall rectangle with one rectangular hole and its reveals */
export function holed(g, a, e, y0, y1, h0, h1, v0, v1, d, col, rev = col) {
  g.quad([a, y0, 0], [h0, y0, 0], [h0, y1, 0], [a, y1, 0], col); g.quad([h1, y0, 0], [e, y0, 0], [e, y1, 0], [h1, y1, 0], col); g.quad([h0, y0, 0], [h1, y0, 0], [h1, v0, 0], [h0, v0, 0], col); g.quad([h0, v1, 0], [h1, v1, 0], [h1, y1, 0], [h0, y1, 0], col);
  if (d) { g.quad([h0, v0, 0], [h0, v0, -d], [h0, v1, -d], [h0, v1, 0], rev); g.quad([h1, v0, -d], [h1, v0, 0], [h1, v1, 0], [h1, v1, -d], rev); g.quad([h0, v1, -d], [h1, v1, -d], [h1, v1, 0], [h0, v1, 0], rev); g.quad([h0, v0, 0], [h1, v0, 0], [h1, v0, -d], [h0, v0, -d], rev); }
}
export function bars(g, u, w, y0, y1) { for (let i = 0; i <= 6; i++) { const x = u - w / 2 + (w * i) / 6; g.box(x - 0.01, y0, 0.03, x + 0.01, y1, 0.0525, IRON, 'tb'); } for (const y of [y0 + 0.25, (y0 + y1) / 2, y1 - 0.25]) g.box(u - w / 2 - 0.05, y - 0.012, 0.025, u + w / 2 + 0.05, y + 0.012, 0.055, IRON); }
