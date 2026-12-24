// No. 61.: palette and fitter's shop: steel-and-oak railings whose handrails run into newels, steel windows and doors, brick caps between beams.
import { at, block } from './kit.js';
import { casement } from './facade.js';

const PI = Math.PI;
export const WMID = (k) => -34 + (21.4 / 7) * (k + 0.5);
export const V1 = 5.0, V2 = 9.3, C0 = 4.6, C1 = 8.9, C2 = 13.0;
export const PAT = { c: '#46554e', s: 'plain' }, OAKW = { c: '#a87a4a', s: 'wood' }, BEAM = { c: '#8a5f3a', s: 'wood' }, GREENP = { c: '#33513f', s: 'plain' }, BRS = { c: '#b8935a', s: 'metal' }, STONE = { c: '#cbbda2', s: 'concrete' };
export const BRICK = { c: '#c0714d', s: 'plain', m: 'brick' }, BRICKW = { c: '#e0d2ba', s: 'plain', m: 'brick' }, BOARDS = { c: '#b88a58', s: 'plain', m: 'boards' }, BOARDC = { c: '#c59a68', s: 'plain', m: 'boards' }, KERA = { c: '#b89a68', s: 'plain', m: 'keramit' }, GLA = '#dfeaec';
export const pl = (c) => ({ c, s: 'plaster' });
export const ho = (a0, a1, y0, y1) => ({ a0, a1, y0, y1 });

/** handrail of a flight along z: 50 x 40 mm, upright ends */
function bar(g, p, q, col) { const w = 0.025, h = 0.02, A = (o, i, j) => [o[0] + i * w, o[1] + j * h, o[2]], F = (a, b, c, d) => g.quad(a, b, c, d, col, [0, 0, 1, 20]), [a, b, c, d] = [A(p, -1, -1), A(p, 1, -1), A(p, 1, 1), A(p, -1, 1)], [e, f, k, l] = [A(q, -1, -1), A(q, 1, -1), A(q, 1, 1), A(q, -1, 1)], s = q[2] < p[2]; const T = (...v) => (s ? F(...v) : F(...v.reverse())); T(d, c, k, l); T(b, a, e, f); T(b, f, k, c); T(e, a, d, l); T(a, b, c, d); T(f, e, l, k); }
/** post where handrails meet or end; y = floor, h = top of the handrail above it */
export function newel(b, x, z, y, h = 1.06, y0 = 0, w = 0.032) { const g = b.to().frame(); g.box(x - w, y + y0, z - w, x + w, y + h + 0.02, z + w, PAT, 'b'); g.box(x - w - 0.008, y + h + 0.02, z - w - 0.008, x + w + 0.008, y + h + 0.036, z + w + 0.008, OAKW); if (!y0) g.box(x - w - 0.02, y + 0.001, z - w - 0.02, x + w + 0.02, y + 0.012, z + w + 0.02, PAT, 'b'); }
/** plate where a handrail runs into a wall (frame T on the wall) */
export const rosette = (b, x, y, z, yaw) => b.to().frame(at(x, y, z, yaw)).box(-0.045, 0.995, 0, 0.045, 1.085, 0.01, PAT, 'k');
/** level railing between two points: oak handrail, bars every 11 cm on a flat rail */
export function rail(b, x0, z0, x1, z1, y, H = 1.02) {
  const L = Math.hypot(x1 - x0, z1 - z0), g = b.to().frame(at(x0, y, z0, Math.atan2(-(z1 - z0), x1 - x0))), n = Math.max(1, Math.round(L / 0.112)); g.box(0, H, -0.025, L, H + 0.04, 0.025, OAKW); g.box(0, H - 0.012, -0.015, L, H, 0.015, PAT, 't'); g.box(0, 0.08, -0.015, L, 0.092, 0.015, PAT);
  for (let i = 1; i < n; i++) { const x = (L * i) / n, r = i % 9 === 0 ? 0.014 : 0.006; g.box(x - r, i % 9 === 0 ? 0 : 0.092, -r, x + r, H - 0.012, r, PAT, 'tb'); }
  block(Math.min(x0, x1) - 0.03, y - 0.1, Math.min(z0, z1) - 0.03, Math.max(x0, x1) + 0.03, y + 1.1, Math.max(z0, z1) + 0.03, 'korlát');
}
/** railing of a flight along z at x: za (low) to ze (high), yf(z) = height of the pitch line; the handrail ends are upright */
export function slope(b, x, za, ze, yf, H = 0.98) {
  const g = b.to().frame(), P = (z, dy) => [x, yf(z) + dy, z], L = Math.abs(ze - za), n = Math.round(L / 0.112), s = Math.sign(ze - za); bar(g, P(za, H + 0.02), P(ze, H + 0.02), OAKW); g.tube(P(za, 0.1), P(ze, 0.1), 0.009, 0.009, PAT, 6); for (let i = 1; i < n; i++) { const z = za + (s * L * i) / n; g.box(x - 0.006, yf(z) + 0.1, z - 0.006, x + 0.006, yf(z) + H, z + 0.006, PAT, 'tb'); }
  const m = Math.round(L / 0.5); for (let i = 0; i < m; i++) { const p = za + (s * L * i) / m, q = za + (s * L * (i + 1)) / m; block(x - 0.02, yf(p) - 0.1, Math.min(p, q), x + 0.02, yf(q) + 1, Math.max(p, q), 'korlát'); }
}
/** steel window in local frame T: outer bars 60, muntins 28 mm, panes; skip(c, r) = field left open for a moving pane */
export function steelWin(b, T, u0, u1, y0, y1, nc, nr, { z = 0, skip = () => false, col = PAT, heavy = [] } = {}) {
  const g = b.to().frame(T), G = b.to('glass').frame(T), f = 0.05, U = (i) => u0 + f / 2 + ((u1 - u0 - f) * i) / nc, V = (j) => y0 + f / 2 + ((y1 - y0 - f) * j) / nr, d = 0.05;
  g.box(u0, y0, z, u0 + f, y1, z + d, col); g.box(u1 - f, y0, z, u1, y1, z + d, col); g.box(u0 + f, y0, z, u1 - f, y0 + f, z + d, col, 'lr'); g.box(u0 + f, y1 - f, z, u1 - f, y1, z + d, col, 'lr');
  for (let i = 1; i < nc; i++) { const w = heavy.includes(i) ? 0.032 : 0.014; g.box(U(i) - w, y0 + f, z, U(i) + w, y1 - f, z + (heavy.includes(i) ? d + 0.03 : d - 0.004), col, 'tb'); } for (let j = 1; j < nr; j++) g.box(u0 + f, V(j) - 0.012, z + 0.004, u1 - f, V(j) + 0.012, z + d - 0.008, col, 'lr');
  for (let i = 0; i < nc; i++) for (let j = 0; j < nr; j++) if (!skip(i, j)) G.quad([U(i), V(j), z + 0.02], [U(i + 1), V(j), z + 0.02], [U(i + 1), V(j + 1), z + 0.02], [U(i), V(j + 1), z + 0.02], GLA);
  return { U, V };
}
/** builder for door(): steel leaf with panes above a kick plate */
export function steelLeaf(b, dir, w, H, { t = 0.04 } = {}) {
  const S = (a, q, y0, y1, d = t / 2, c = PAT, k = 'solid') => b.to(k).frame().box(dir > 0 ? a : -q, y0, -d, dir > 0 ? q : -a, y1, d, c), st = 0.05; S(0, st, 0, H); S(w - st, w, 0, H); S(st, w - st, H - st, H); S(st, w - st, 0, 0.09); S(st, w - st, 0.09, 0.42, 0.006); S(st, w - st, 0.42, 0.45);
  const n = Math.max(2, Math.round((H - 0.5) / 0.52)); for (let i = 1; i < n; i++) { const y = 0.45 + ((H - 0.5) * i) / n; S(st, w - st, y - 0.01, y + 0.01, 0.012); } if (w > 0.7) S(w / 2 - 0.01, w / 2 + 0.01, 0.45, H - st, 0.012); S(st, w - st, 0.45, H - st, 0.003, GLA, 'glass');
  const g = b.to().frame(), hx = (w - 0.025) * dir; for (const s of [-1, 1]) { g.tube([hx, 1.02, s * t / 2], [hx, 1.02, s * 0.065], 0.007, 0.007, BRS, 6); g.tube([hx, 1.02, s * 0.062], [hx - dir * 0.11, 1.02, s * 0.062], 0.009, 0.008, BRS, 6); }
}
/** plank door on ledges, painted; for door() */
export function plankLeaf(b, dir, w, H, { col = GREENP } = {}) {
  const g = b.to().frame(), n = Math.round(w / 0.13), X = (a, q) => (dir > 0 ? [a, q] : [-q, -a]); for (let i = 0; i < n; i++) { const [p, q] = X((w * i) / n + 0.002, (w * (i + 1)) / n - 0.002); g.box(p, 0, -0.016, q, H, 0.016, col); } { const [p, q] = X(0.004, w - 0.004); g.box(p, 0.002, -0.011, q, H - 0.002, 0.011, col); } for (const y of [0.2, H * 0.5, H - 0.3]) for (const s of [-1, 1]) { const [p, q] = X(0.02, w - 0.02); g.box(p, y, s > 0 ? 0.016 : -0.036, q, y + 0.12, s > 0 ? 0.036 : -0.016, col); }
  for (const y of [0.26, H - 0.24]) { const [p, q] = X(0, w * 0.62); g.box(p, y - 0.02, 0.036, q, y + 0.02, 0.042, PAT); } const hx = (w - 0.07) * dir; for (const s of [-1, 1]) { const z = s * 0.016; g.box(hx - 0.022, 0.92, s > 0 ? z : z - 0.006, hx + 0.022, 1.14, s > 0 ? z + 0.006 : z, BRS); g.tube([hx, 1.05, z], [hx, 1.05, z + s * 0.05], 0.008, 0.008, BRS, 6); g.tube([hx, 1.05, z + s * 0.047], [hx - dir * 0.12, 1.045, z + s * 0.047], 0.0085, 0.0075, BRS, 6); }
}
/** Prussian caps: shallow brick vaults that span in z between the lines zs, drawn from x0 to x1, crown at y */
export function caps(b, x0, x1, zs, y, col, rise = 0.14, beams = true) {
  const g = b.to().frame(), n = 6; for (let i = 0; i < zs.length - 1; i++) { const a = zs[i], e = zs[i + 1], P = (k) => { const t = k / n; return [a + (e - a) * t, y - rise * (2 * t - 1) ** 2]; }; for (let k = 0; k < n; k++) { const [za, ya] = P(k), [zb, yb] = P(k + 1), hi = Math.max(za, zb), lo = Math.min(za, zb), yh = za > zb ? ya : yb, yl = za > zb ? yb : ya; g.quad([x0, yl, lo], [x1, yl, lo], [x1, yh, hi], [x0, yh, hi], col); }
    if (beams && i) { g.box(x0, y - rise - 0.014, a - 0.05, x1, y - rise, a + 0.05, PAT); g.box(x0, y - rise, a - 0.004, x1, y - 0.02, a + 0.004, PAT, 'tb'); } }
}
/** beams under a ceiling; dir 'x' = they run along x at the places zs, 'z' = along z at the places xs */
export function beams(b, dir, a, e, list, y, w = 0.16, h = 0.2, col = BEAM) { const g = b.to().frame(); for (const c of list) dir === 'x' ? g.box(a, y - h, c - w / 2, e, y - 0.001, c + w / 2, col, 'tlr') : g.box(c - w / 2, y - h, a, c + w / 2, y - 0.001, e, col, 'tkf'); }

/** double casement window of the facade in a wall t thick: outside as next door, inside green with an oak sill */
export function window61(out, inn, u0, u1, y0, y1, t, floor, hasDoor = false) {
  const d = 0.16, T = at(), S = { c: '#d2c6ae', s: 'concrete' }, reveal = (g, a, b, e, c) => { g.quad([a, y0, 0], [a, y0, -e], [a, y1, -e], [a, y1, 0], c); g.quad([b, y0, -e], [b, y0, 0], [b, y1, 0], [b, y1, -e], c); g.quad([a, y1, -e], [b, y1, -e], [b, y1, 0], [a, y1, 0], c); g.quad([a, y0, 0], [b, y0, 0], [b, y0, -e], [a, y0, -e], c); };
  const I = at(0, 0, -t, PI), g = inn.to(), v0 = -u1, v1 = -u0; if (!hasDoor) { const o = out.to().frame(T); reveal(o, u0, u1, d, S); casement(o, u0, u1, y0, y1, -d, { c: '#e9e2d2', s: 'plain' }, { f: 0.08 }); out.to('glass').frame(T).quad([u0 + 0.05, y0 + 0.05, -d + 0.02], [u1 - 0.05, y0 + 0.05, -d + 0.02], [u1 - 0.05, y1 - 0.05, -d + 0.02], [u0 + 0.05, y1 - 0.05, -d + 0.02], GLA);
    g.frame(I); reveal(g, v0, v1, t - d - 0.005, pl('#efe6d2')); casement(g, v0, v1, y0, y1, -0.2, GREENP, { f: 0.065 }); inn.to('glass').frame(I).quad([v0 + 0.05, y0 + 0.05, -0.18], [v1 - 0.05, y0 + 0.05, -0.18], [v1 - 0.05, y1 - 0.05, -0.18], [v0 + 0.05, y1 - 0.05, -0.18], '#e6eff0'); }
  g.frame(I); const w = 0.07, bot = y0 - floor < 0.2, yb = bot ? floor : y0; for (const [a, e] of [[v0 - w, v0], [v1, v1 + w]]) g.box(a, yb, 0, e, y1, 0.0315, OAKW, 'kbt'); g.box(v0 - w - 0.02, y1, 0, v1 + w + 0.02, y1 + 0.1, 0.0345, OAKW, 'k'); if (!bot) { g.box(v0 - w - 0.03, y0 - 0.045, 0, v1 + w + 0.03, y0 + 0.002, 0.17, OAKW, 'k'); g.box(v0 - w, y0 - 0.12, 0, v1 + w, y0 - 0.045, 0.018, OAKW, 'k'); }
}
