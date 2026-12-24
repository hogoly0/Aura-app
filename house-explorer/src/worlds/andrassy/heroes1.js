// Named palaces, group 1: the four corner palaces of the Oktogon, No. 60 (Terror Háza) and No. 74 (Kolibri Színház).
import { Batch, block, pane, poster } from './kit.js';
import { run, casement, holed, archWall, letters, FRAME, IRON } from './facade.js';
import { HOUSES, HERO1 } from './city.js';
import { st, sub, seed, facesOf, band, CORN, MID, BELT, modillions, courses, rail, post, urn, balcony, gable, bay, boss, swag, shield, statue, clock, shop, gate, arched, lantern, roof, plate, rings } from './heroes1-parts.js';

const PLINTH = [[0, 0], [0.1, 0], [0.1, 0.6], [0.04, 0.68], [0, 0.68]], FOOT = { c: '#a0968a', s: 'concrete' }, ZINC = { c: '#8d979c', s: 'metal' };
const SHOPS = [['OKTOGON KÁVÉHÁZ', '#3d2417', '#7c2f26'], ['LÁMPÁS KÖNYVESBOLT', '#1f3a2c', null], ['KÉK TOLL PAPÍRBOLT', '#22344a', '#2d4767'], ['RÓZSA CUKRÁSZDA', '#5b2430', '#a4505a'], ['TÜKÖR OPTIKA', '#2a2b2b', null], ['HÁROM HUSZÁR ÉTTEREM', '#4a2a1c', '#46563a'], ['PILLANGÓ PATIKA', '#24413a', null], ['CSILLAG CIPŐBOLT', '#39302a', '#8a6d3a']];
const cap = (g, q, z0, z1, col) => { for (let i = 1; i < q.length - 1; i++) g.tri([...q[0], z1], [...q[i], z1], [...q[i + 1], z1], col); for (let i = 0; i < q.length; i++) { const a = q[i], e = q[(i + 1) % q.length]; g.quad([...a, z0], [...e, z0], [...e, z1], [...a, z1], col); } }; // slab with the outline q (counter-clockwise, all of it visible from q[0])

/** ground floor of arches: shops in groups under one name, house gates; front(k) -> 'gate' | shop options */
function arcade(b, f, H, r, ys, base, trim, front, { a0 = 0, a1 = 0 } = {}) {
  const g = b.to().frame(f.T), W = (f.L - a0 - a1) / f.N; let u0 = 0; if (a0) g.quad([0, 0, 0], [a0, 0, 0], [a0, H, 0], [0, H, 0], base); if (a1) g.quad([f.L - a1, 0, 0], [f.L, 0, 0], [f.L, H, 0], [f.L - a1, H, 0], base);
  const pier = (p, q, mL, mR) => { run(g.frame(f.T), PLINTH, p, q, 0, FOOT, mL, mR); courses(g, p, q, 0.75, ys - 0.2, base, mL, mR); };
  for (let k = 0; k < f.N; k++) { const a = a0 + W * k, u = a + W / 2, o = front(k); arched(g.frame(f.T), a, a + W, H, u, r, ys, base, trim); g.box(u - r, -0.06, -0.44, u + r, 0.012, 0.02, FOOT, 'kb'); pier(u0, u - r - 0.004, u0 ? 0 : f.mL, 0); u0 = u + r + 0.004; if (o.gate) { gate(b, f.T, u, r, ys, o.gate); for (const s of [-1, 1]) lantern(b, f.T, u + s * W / 2, 2.75); } else shop(b, f.T, u, r, ys, o); }
  pier(u0, f.L, 0, f.mR);
}
const jogWall = (g, f, y0, y1, H, base, wall) => { if (y0 < H) g.quad([0, 0, 0], [f.L, 0, 0], [f.L, H, 0], [0, H, 0], base); g.quad([0, H, 0], [f.L, H, 0], [f.L, y1, 0], [0, y1, 0], wall); };
/** the houses are open at the back: an inner skin keeps the sun from shining through the shop fronts */
const inner = (b, F, y1) => F.forEach((f) => { const z = -0.7, a = -z * f.mL, e = f.L + z * f.mR; b.to().frame(f.T).quad([e, 0, z], [a, 0, z], [a, y1, z], [e, y1, z], '#3a3632'); });
function pilaster(g, u, y0, y1, w, t) { const p = w / 2; g.box(u - p - 0.05, y0, 0, u + p + 0.05, y0 + 0.75, 0.17, t, 'kb'); g.box(u - p, y0 + 0.75, 0, u + p, y1 - 0.62, 0.11, t, 'ktb'); g.box(u - p + 0.1, y0 + 1.0, 0.11, u + p - 0.1, y1 - 0.85, 0.135, t, 'k'); g.box(u - p - 0.03, y1 - 0.62, 0, u + p + 0.03, y1 - 0.54, 0.16, t, 'k'); g.quad([u - p, y1 - 0.54, 0.12], [u + p, y1 - 0.54, 0.12], [u + p + 0.12, y1 - 0.12, 0.24], [u - p - 0.12, y1 - 0.12, 0.24], t); for (const s of [-1, 1]) { const q = [[u + s * p, y1 - 0.54, 0.12], [u + s * p, y1 - 0.54, 0], [u + s * (p + 0.12), y1 - 0.12, 0], [u + s * (p + 0.12), y1 - 0.12, 0.24]]; g.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), t); } g.box(u - p - 0.14, y1 - 0.12, 0, u + p + 0.14, y1, 0.27, t, 'k'); }

// ------------------------------------------------------------------ Oktogon
const H = [6.0, 11.0, 15.3, 19.6], EO = H[3] + 0.82;
/** v = { c, t, crown: 'clock' | 'shield' | 'sign', mid: statues on the columns, top: statues on the attic, shift } */
function oktogon(b, pts, v) {
  const wall = st(v.c, 'render'), base = st(v.base, 'rustic'), t = st(v.t), len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), n = len.map((l) => Math.round(l / 3.43)), LM = 10.4, um = (len[1] - LM) / 2;
  const F = facesOf(pts, { 1: [um, um + LM, 0.45] }, [[n[0]], [2, 3, 2], [n[2]]]); let shopK = 0; inner(b, F, EO);
  F.forEach((f) => {
    const g = b.to().frame(f.T), mid = f.kind === 'mid', W = f.W, r = Math.min(1.26, W / 2 - 0.45), ys = 4.05;
    if (f.kind === 'jog') { jogWall(g, f, 0, H[3], H[0], base, wall); band(g, f, PLINTH, 0, FOOT); courses(g, 0, f.L, 0.75, ys - 0.2, base, f.mL, f.mR); }
    else arcade(b, f, H[0], r, ys, base, t, (k) => { if (f.kind === 'flat' && k === (f.N >> 1)) return { gate: { c: '#4a3020', s: 'wood' } }; const q = shopK++, sh = SHOPS[((q >> 1) + v.shift) % 8]; return { name: sh[0], c: sh[1], awn: sh[2], door: q % 2 === 0 }; });
    band(g.frame(f.T), f, BELT, H[0] - 0.32, t); band(g, f, MID, H[2], t); band(g, f, CORN, H[3], t); modillions(g, f, H[3], t); band(g, f, [[0, 0], [0.09, 0.02], [0.09, 0.14], [0, 0.18]], H[1] - 0.09, t);
    for (let k = 0; k < f.N; k++) { const a = W * k, e = a + W, alt = (k + (mid ? 1 : 0)) % 2 ? 'seg' : 'tri';
      if (mid) bay(b, f, a, e, H[0], 5, 1.4, H[0] + 0.21, 9.35, wall, t, { head: alt, french: true }); else bay(b, f, a, e, H[0], 5, 1.3, 7.2, 9.55, wall, t, { head: alt, cols: true, apron: 'bal' });
      bay(b, f, a, e, H[1], 4.3, 1.25, 12.05, 14.15, wall, t, { head: 'hood', apron: 'panel' }); bay(b, f, a, e, H[2], 4.3, 1.2, 16.95, 18.65, wall, t, { key: true });
      if (mid) swag(b, f.T, a + W / 2, 14.98, 1.5, 0.16, t, 0.05); }
    if (!mid && f.N) for (let k = 0; k <= f.N; k++) { const u = Math.min(f.L - 0.42, Math.max(0.42, W * k)); pilaster(b.to().frame(f.T), u, H[0] + 0.001, H[2], 0.5, t); g.box(u - 0.2, 16.05, 0, u + 0.2, H[3] - 0.3, 0.07, t, 'kb'); g.box(u - 0.27, H[3] - 0.3, 0, u + 0.27, H[3], 0.13, t, 'kt'); }
    if (mid) { balcony(b, f.T, 0.02, f.L - 0.02, H[0] + 0.2, 1.4, t, { cons: 4, posts: [W, 2 * W] });
      for (let k = 0; k <= 3; k++) { const u = Math.min(f.L - 0.5, Math.max(0.5, W * k)), z = 0.44, y = H[0] + 0.2; g.frame(f.T); g.box(u - 0.42, y, 0, u + 0.42, y + 0.86, 0.86, t, 'kb'); g.box(u - 0.47, y + 0.86, 0, u + 0.47, y + 0.98, 0.91, t, 'k'); b.to('soft').frame(f.T).lathe([[0.4, y + 0.98], [0.41, y + 1.1], [0.31, y + 1.2], [0.3, y + 3.6], [0.255, 14.6], [0.3, 14.64], [0.27, 14.7], [0.31, 14.95], [0.42, 15.16]], u, z, t, 12); for (const s of [-1, 0, 1]) boss(b, f.T, u + s * 0.24, 14.88, z + (s ? 0.18 : 0.26), t, 0.11); g.frame(f.T); g.box(u - 0.42, 15.16, 0.02, u + 0.42, H[2] + 0.52, 0.87, t); g.box(u - 0.52, H[2] + 0.52, 0, u + 0.52, H[2] + 0.78, 0.97, t);
        if (v.mid) statue(b, f.T, u, H[2] + 0.78, 0.48, 2.15, t, ['up', 'book', 'staff', 'up'][k], k > 1 ? -1 : 1); else { g.box(u - 0.26, H[2] + 0.78, 0, u + 0.26, H[3] - 0.32, 0.16, t, 'kb'); g.box(u - 0.33, H[3] - 0.32, 0, u + 0.33, H[3], 0.24, t, 'kt'); } }
    } else if (f.N) for (let k = 0; k <= f.N; k++) { const u = Math.min(f.L - 0.34, Math.max(0.34, W * k)), q = Math.min(f.L - 0.34, W * (k + 1)); post(g.frame(f.T), u, EO, 0.3, 0.5, 0.95, t); if (k % 2 === (f.N % 2 ? 0 : 1)) urn(b, f.T, u, EO + 1.05, 0.3, t); if (k < f.N) rail(b, f.T, u + 0.25, q - 0.25, EO, 0.3, t, { h: 0.95, step: 0.37 }); }
    if (mid) crown(b, f, v, t, st(v.c, 'render'));
  });
  roof(b, pts, EO, H[3], { trim: t, n, dorm: 2, h: 3.0, run: 1.9, skip: (i, u) => i === 1 && Math.abs(u - len[1] / 2) < LM / 2 + 0.6, ...(v.roof || {}) });
}
/** attic crown over the cut corner */
function crown(b, f, v, t, wall) {
  const g = b.to().frame(f.T), L = f.L, c = L / 2, y = EO, y1 = y + 1.15; g.box(0.1, y - 0.03, -1.9, L - 0.1, y1, 0.42, t, 'b'); g.box(0, y1, -2, L, y1 + 0.16, 0.52, t); for (const s of [-1, 1]) g.box(c + s * 3.75 - 1.05, y + 0.25, 0.42, c + s * 3.75 + 1.05, y + 0.92, 0.47, t, 'k'); for (const s of [-1, 1]) swag(b, f.T, c + s * 3.75, y + 0.8, 1.7, 0.3, t, 0.08, 0.5); const Y = y1 + 0.16;
  if (v.crown === 'sign') return sign(b, f.T, c, Y);
  const w = 2.05, h = 2.75, z = 0.22; g.box(c - w, Y, -1.5, c + w, Y + h, z, wall, 'b'); for (const s of [-1, 1]) { const u = c + s * (w - 0.24); g.box(u - 0.27, Y, z, u + 0.27, Y + 0.3, z + 0.2, t, 'kb'); g.box(u - 0.2, Y + 0.3, z, u + 0.2, Y + h - 0.25, z + 0.13, t, 'kb'); g.box(u - 0.28, Y + h - 0.25, z, u + 0.28, Y + h, z + 0.22, t, 'k'); const q = [[c + s * w, Y], [c + s * (w + 1.5), Y], [c + s * (w + 1.45), Y + 0.35], [c + s * (w + 0.85), Y + 0.55], [c + s * (w + 0.45), Y + 1.05], [c + s * (w + 0.3), Y + 1.9], [c + s * w, Y + 2.05]]; if (s < 0) q.push(...q.splice(1).reverse()); cap(g, q, -0.5, 0.05, t); }
  g.box(c - w - 0.12, Y + h, -1.6, c + w + 0.12, Y + h + 0.22, z + 0.3, t); const T = sub(f.T, 0, 0, 0.001); g.box(c - w, Y + h + 0.22, -1.5, c + w, Y + h + 0.3, 0.0, t, 'b'); const Q = gable(g.frame(T), c - w - 0.15, c + w + 0.15, Y + h + 0.22, 0.6, 0.42, t, 'seg', 0.2); g.frame(f.T);
  { const n = 6, hw = w + 0.15, yy = Y + h + 0.22, P = []; for (let i = 0; i <= n; i++) P.push([c - hw + (2 * hw * i) / n, yy + 0.13 + hw * 0.42 * Math.sin((Math.PI * i) / n) ** 0.8]); for (let i = 0; i < n; i++) { const [p, q] = P[i], [r, s] = P[i + 1]; g.quad([p, q, 0.02], [r, s, 0.02], [r, s, -1.5], [p, q, -1.5], ZINC); g.quad([r, yy, -1.5], [p, yy, -1.5], [p, q, -1.5], [r, s, -1.5], t); } }
  if (v.crown === 'clock') { clock(b, f.T, c, Y + 1.36, z, 0.86, t); swag(b, f.T, c, Y + h - 0.05, 1.7, 0.12, t, 0.06, z + 0.03); } else { shield(b, f.T, c, Y + 1.45, z, 1.15, t, st('#9c7f4c')); swag(b, f.T, c, Y + 0.55, 2.0, 0.22, t, 0.07, z + 0.03); }
  boss(b, f.T, c, Y + h + 0.6, 0.23, t, 0.24); urn(b, f.T, c, Y + h + 0.22 + Q - 0.02, 0.05, t, 1.25); for (const s of [-1, 1]) if (v.top) statue(b, f.T, c + s * (L / 2 - 0.75), Y, -0.1, 2.35, t, s < 0 ? 'staff' : 'up', s); else urn(b, f.T, c + s * (L / 2 - 0.75), Y, -0.1, t, 1.4);
}
/** neon letters on a steel frame: strokes of a simple alphabet, one unit high */
const STROKES = { T: [0.8, [[0, 1], [0.8, 1]], [[0.4, 1], [0.4, 0]]], U: [0.75, [[0, 1], [0, 0.3], [0.12, 0.07], [0.375, 0], [0.63, 0.07], [0.75, 0.3], [0.75, 1]]], L: [0.6, [[0, 1], [0, 0], [0.6, 0]]], I: [0.05, [[0.025, 1], [0.025, 0]]], P: [0.68, [[0, 0], [0, 1], [0.42, 1], [0.64, 0.88], [0.68, 0.72], [0.62, 0.55], [0.42, 0.45], [0, 0.45]]], 'Á': [0.85, [[0, 0], [0.425, 1], [0.85, 0]], [[0.16, 0.35], [0.69, 0.35]], [[0.42, 1.12], [0.6, 1.32]]], N: [0.75, [[0, 0], [0, 1], [0.75, 0], [0.75, 1]]] };
function sign(b, T, c, Y) {
  const S = 2.1, word = [...'TULIPÁN'], gap = 0.36, wd = word.reduce((a, q) => a + STROKES[q][0] + gap, -gap) * S, g = b.to().frame(T), y = Y + 0.55, x0 = c - wd / 2, red = { c: '#8e2a26', s: 'metal' };
  for (let i = 0; i <= 6; i++) { const u = x0 - 0.2 + ((wd + 0.4) * i) / 6; g.tube([u, Y, -0.35], [u, y + S + 0.1, -0.35], 0.045, 0.045, IRON, 5); g.tube([u, y + S * 0.8, -0.35], [u, Y, -1.5], 0.03, 0.03, IRON, 4); } for (const q of [y - 0.12, y + S * 0.5, y + S]) g.tube([x0 - 0.25, q, -0.33], [x0 + wd + 0.25, q, -0.33], 0.035, 0.035, IRON, 5);
  let u = x0; for (const k of word) { const [w, ...L] = STROKES[k]; for (const l of L) { const P = (z) => l.map(([p, q]) => [u + p * S, y + q * S, z]); b.to('soft').frame(T).path(P(-0.2), 0.17, red, 6); b.to('glow').frame(T).path(P(-0.05), 0.06, '#ffb59a', 5); } u += (w + gap) * S; }
}
const OKT = {
  'okt-a': { c: '#e0cda4', t: '#e6dcc4', base: '#cbbfa6', crown: 'clock', mid: true, top: false, shift: 0 },
  'okt-b': { c: '#d9c6a6', t: '#e4dac6', base: '#c4b8a2', crown: 'shield', mid: false, top: true, shift: 2, roof: { c: '#4f5a55' } },
  'okt-c': { c: '#d6c4a0', t: '#e2d7bf', base: '#c8bca4', crown: 'sign', mid: true, top: false, shift: 4 },
  'okt-d': { c: '#dfc9a0', t: '#e8dcc2', base: '#c9bb9e', crown: 'clock', mid: false, top: true, shift: 6, roof: { c: '#4a5257' } },
};

// ------------------------------------------------------------------ Andrássy út 60.
// letters as outlines, one unit high, top = 1; no closed counters, so every one is a single clean cut
const CUT = { M: [1.15, [[0, 0], [0.26, 0], [0.26, 0.56], [0.575, 0.14], [0.89, 0.56], [0.89, 0], [1.15, 0], [1.15, 1], [0.9, 1], [0.575, 0.52], [0.25, 1], [0, 1]]], U: [0.95, [[0, 0.2], [0.2, 0], [0.75, 0], [0.95, 0.2], [0.95, 1], [0.69, 1], [0.69, 0.32], [0.62, 0.25], [0.33, 0.25], [0.26, 0.32], [0.26, 1], [0, 1]]], Z: [0.9, [[0, 0], [0.9, 0], [0.9, 0.25], [0.4, 0.25], [0.9, 0.77], [0.9, 1], [0, 1], [0, 0.75], [0.5, 0.75], [0, 0.23]]], E: [0.82, [[0, 0], [0.82, 0], [0.82, 0.23], [0.26, 0.23], [0.26, 0.39], [0.7, 0.39], [0.7, 0.61], [0.26, 0.61], [0.26, 0.77], [0.82, 0.77], [0.82, 1], [0, 1]]] };
CUT['Ú'] = [...CUT.U, [[0.36, 1.08], [0.6, 1.08], [0.78, 1.34], [0.5, 1.34]]];
const STAR = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.25 : 0.62, a = Math.PI / 2 + i * 0.628319; return [Math.cos(a) * r, 0.5 + Math.sin(a) * r]; }), CROSS = [[-0.15, 0], [0.15, 0], [0.15, 0.35], [0.5, 0.35], [0.5, 0.65], [0.15, 0.65], [0.15, 1], [-0.15, 1], [-0.15, 0.65], [-0.5, 0.65], [-0.5, 0.35], [-0.15, 0.35]];
function no60(b, pts) {
  const c = '#a3adb3', wall = st(c, 'render'), base = st('#98a2a8', 'ashlar'), t = st('#b1b9bd'), GR = { c: '#34373a', s: 'travertine' }, BLACK = { c: '#17191b', s: 'metal' }, fr = { c: '#4a5054', s: 'plain' }, F = facesOf(pts, {}, [[9], [8]]), Q = [5, 9.6, 13.9, 18.8], top = Q[3], E = top + 0.52, D = 2.1, yc = top + 0.34; inner(b, F, E);
  F.forEach((f, i) => { const g = b.to().frame(f.T), W = f.W, main = !i, dk = main ? 4 : -1, du = W * 4.5, dw = 2.1, PG = [[0, 0], [0.12, 0], [0.12, 1.86], [0.07, 1.92], [0, 1.92]];
    if (main) { run(g, PG, 0, du - dw / 2 - 0.34, 0, GR, 0, 0); run(g, PG, du + dw / 2 + 0.34, f.L, 0, GR, 0, f.mR); } else run(g, PG, 0, f.L, 0, GR, f.mL, 0);
    for (let k = 0; k < f.N; k++) { const a = W * k, e = a + W, u = a + W / 2;
      if (k === dk) { const l = u - dw / 2, r = u + dw / 2, y1 = 3.75, z = -0.55, DK = { c: '#1d1e20', s: 'wood' }; holed(g, a, e, 0, Q[0], l, r, 0, y1, 0.6, base, GR); g.box(l - 0.34, 0, 0, l, y1 + 0.34, 0.2, GR, 'kb'); g.box(r, 0, 0, r + 0.34, y1 + 0.34, 0.2, GR, 'kb'); g.box(l, y1, 0, r, y1 + 0.34, 0.2, GR, 'klr'); g.box(l - 0.45, y1 + 0.34, 0, r + 0.45, y1 + 0.46, 0.34, GR, 'k'); g.box(l, 0.001, z, r, 0.12, -0.002, GR, 'klr');
        for (const s of [-1, 1]) { const p = u + (s < 0 ? -dw / 2 : 0.008), q = u + (s < 0 ? -0.008 : dw / 2); g.box(p, 0.12, z, q, 2.85, z + 0.07, DK, 'k'); for (const [m, o] of [[0.3, 1.1], [1.25, 2.68]]) g.box(p + 0.14, m, z + 0.07, q - 0.14, o, z + 0.1, DK, 'k'); g.tube([u + s * 0.14, 1.05, z + 0.14], [u + s * 0.14, 1.65, z + 0.14], 0.018, 0.018, { c: '#9a9c9e', s: 'metal' }, 5); } g.box(l, 2.85, z, r, 2.97, z + 0.12, DK, 'k'); pane(b.set, f.T, u, (2.97 + y1) / 2, dw / 2, (y1 - 2.97) / 2, z + 0.03, seed(), 1); for (const x of [-0.35, 0.35]) g.box(u + x - 0.03, 2.97, z + 0.032, u + x + 0.03, y1, z + 0.09, DK, 'ktb');
      } else bay(b, f, a, e, 0, Q[0], 1.25, 2.2, 3.95, base, t, { key: true, frame: fr, lit: 0.3 });
      bay(b, f, a, e, Q[0], Q[1] - Q[0], 1.25, 6.05, 8.15, wall, t, { head: k === dk || !main && k % 2 ? 'tri' : 'hood', apron: 'panel', frame: fr, lit: 0.25 }); bay(b, f, a, e, Q[1], Q[2] - Q[1], 1.25, 10.55, 12.55, wall, t, { head: 'hood', frame: fr, lit: 0.25 }); bay(b, f, a, e, Q[2], Q[3] - Q[2], 1.2, 14.85, 16.6, wall, t, { frame: fr, lit: 0.25 }); }
    band(g.frame(f.T), f, BELT, Q[0] - 0.3, t); for (const y of [Q[1], Q[2]]) band(g, f, [[0, 0], [0.09, 0.02], [0.09, 0.14], [0, 0.18]], y - 0.09, t); band(g, f, [[0, 0], [0.08, 0.02], [0.08, 0.1], [0.22, 0.16], [0.22, 0.28], [0, 0.3]], top, t); g.quad([0, top, 0], [f.L, top, 0], [f.L, E, 0], [0, E, 0], wall);
    if (!main) return;
    // the black steel frame: two blades and the canopy; its cuts are slanted along the low western sun, so that the shadow on the wall stands upright
    const holes = [], put = (o, u, S = 1) => holes.push(o.map(([x, y]) => { const d = 1.96 - y * S; return [u + x * S * 1.18 + d * 1.905, d]; })), word = [...'MÚZEUM'], gap = 0.24, wd = word.reduce((s, k) => s + CUT[k][0] + gap, -gap) * 1.18, mid = (f.L - 3.8) / 2; let u = mid - wd / 2; for (const k of word) { const [w, ...o] = CUT[k]; for (const q of o) put(q, u); u += (w + gap) * 1.18; } put(STAR, mid - wd / 2 - 3.1); put(CROSS, mid + wd / 2 + 3.1);
    plate(g, f.L, D, yc, 0.04, holes, BLACK); g.box(0, yc - 0.26, D, f.L, yc + 0.08, D + 0.05, BLACK); for (const x of [0, f.L - 0.16]) { g.box(x, 0, 0.001, x + 0.16, yc - 0.001, D, BLACK, 'kb'); const p = f.T.x - x, z = f.T.z; block(p - 0.16, 0, z - D, p, 9, z, 'haz'); }
    // ceramic portraits of the victims: small neutral ovals
    const g2 = b.to(); for (let q = 0.62, j = 0; q < f.L - 0.5; q += 0.43, j++) { if (Math.abs(q - du) < dw / 2 + 0.55) continue; for (const [R, z0, z, col] of [[1, 0.12, 0.132, { c: '#83878a', s: 'metal' }], [0.84, 0.132, 0.137, { c: ['#c9c8c3', '#bdbdb9', '#d0cdc6'][j % 3], s: 'tile' }]]) { const P = Array.from({ length: 10 }, (_, m) => [q + Math.cos(m * 0.628319) * 0.07 * R, 1.56 + Math.sin(m * 0.628319) * 0.096 * R]); cap(g2, P, z0, z, col); } }
  });
  roof(b, pts, E, top, { c: '#3f454a', trim: t, n: [9, 8], dorm: 0, h: 2.6, run: 2.2 });
}

// ------------------------------------------------------------------ Andrássy út 74.
function no74(b, pts) {
  const wall = st('#dca446', 'render'), base = st('#d8c39a', 'rustic'), t = st('#eee0bd'), COP = { c: '#6f9a86', s: 'plain' }, F = facesOf(pts, {}, [[7], [5]]), Q = [4.9, 9.4, 13.6, 17.5], E = Q[3] + 0.82, top = Q[3], M0 = 2.1, WINE = '#5b1f24'; inner(b, F, E);
  F.forEach((f, i) => { const g = b.to().frame(f.T), main = i === 1, a0 = main ? M0 : 0, a1 = main ? 0 : M0, W = (f.L - a0 - a1) / f.N, r = 1.2, ys = 3.1, X = (k) => a0 + W * (k + 0.5);
    arcade(b, f, Q[0], r, ys, base, t, (k) => { if (main && k === 2) return { c: WINE, door: true }; if (main ? k === 4 : k === 3) return { gate: { c: '#3a2618', s: 'wood' } }; const s = SHOPS[[7, 3, 0, 5, 1, 2, 6][main ? k : (k + 2) % 7]]; return { name: s[0], c: s[1], awn: main ? null : s[2], door: k % 2 === 0 }; }, { a0, a1 });
    g.frame(f.T); const m0 = main ? 0 : f.L - M0, m1 = main ? M0 : f.L; g.quad([m0, Q[0], 0], [m1, Q[0], 0], [m1, top, 0], [m0, top, 0], wall);
    band(g, f, BELT, Q[0] - 0.32, t); for (const y of [Q[1], Q[2]]) band(g, f, [[0, 0], [0.09, 0.02], [0.09, 0.12], [0.15, 0.17], [0.15, 0.24], [0, 0.27]], y - 0.14, t); band(g, f, CORN, top, t); modillions(g, f, top, t); band(g, f, [[0, 0], [0.05, 0.02], [0.05, 0.08], [0, 0.1]], top - 0.62, t);
    for (let k = 0; k < f.N; k++) { const a = a0 + W * k, e = a + W, u = X(k), fr = main && k === 2; bay(b, f, a, e, Q[0], 4.5, 1.3, fr ? Q[0] + 0.21 : 6.1, 7.95, wall, t, { head: k % 2 ? 'tri' : 'seg', apron: fr ? null : 'bal', french: fr, cols: fr }); bay(b, f, a, e, Q[1], 4.2, 1.25, 10.55, 12.4, wall, t, { head: 'hood' }); swag(b, f.T, u, 10.28, 1.5, 0.3, t, 0.06); bay(b, f, a, e, Q[2], 3.9, 1.2, 14.45, 16.2, wall, t, { key: true, apron: 'panel' });
      if (k) { const p = a; for (const y of [7.6, 15.5]) { shield(b, f.T, p, y, 0, 0.62, t, st('#c98f3a')); boss(b, f.T, p, y - 0.62, 0, t, 0.12); } g.frame(f.T).box(p - 0.24, 10.2, 0, p + 0.24, 12.9, 0.05, t, 'k'); g.box(p - 0.15, 10.35, 0.05, p + 0.15, 12.75, 0.054, wall, 'k'); boss(b, f.T, p, 11.6, 0.054, t, 0.13); } swag(b, f.T, u, top - 0.1, 1.9, 0.26, t, 0.055); }
    if (main) { const u = X(2); balcony(b, f.T, u - 1.75, u + 1.75, Q[0] + 0.2, 1.1, t, { cons: 2 });
      // theatre: marquee on two rods, lit sign, playbills
      const y = 3.12, D = 1.95, w = 1.95, R = { c: WINE, s: 'metal' }, BR = { c: '#b8935a', s: 'metal' }; g.frame(f.T); g.box(u - w, y, 0.08, u + w, y + 0.52, D, R); g.box(u - w - 0.04, y + 0.52, 0.08, u + w + 0.04, y + 0.58, D + 0.05, BR); g.box(u - w - 0.03, y - 0.05, 0.08, u + w + 0.03, y, D + 0.04, BR); b.to('glow').frame(f.T).box(u - w + 0.3, y - 0.062, 0.5, u + w - 0.3, y - 0.052, D - 0.35, '#ffe2b0'); poster(f.T, u, y + 0.26, D + 0.006, 3.5, 0.44, 260, letters('SZÍNHÁZ', '#ffe9b0', WINE), { glow: 1.1, key: 'h1szinhaz' });
      const s = b.to('glow').frame(f.T); for (let q = 0; q <= 14; q++) for (const v of [y - 0.03, y + 0.55]) s.lathe([[0.001, v - 0.035], [0.035, v], [0.001, v + 0.035]], u - w + 0.05 + ((2 * w - 0.1) * q) / 14, D + 0.06, '#ffd890', 4); for (const x of [-1.55, 1.55]) g.tube([u + x, y + 0.56, D - 0.25], [u + x, 4.42, 0.02], 0.022, 0.022, IRON, 5);
      const bill = (c1, c2, a, l) => (c, W2, H2) => { c.fillStyle = c1; c.fillRect(-2, -2, W2 + 4, H2 + 4); c.fillStyle = c2; c.beginPath(); c.arc(W2 / 2, H2 * 0.4, W2 * 0.3, 0, 7); c.fill(); c.fillStyle = c1; c.beginPath(); c.arc(W2 * 0.6, H2 * 0.36, W2 * 0.25, 0, 7); c.fill(); c.fillStyle = '#f6ead0'; c.textAlign = 'center'; c.font = `700 ${W2 * 0.17}px Georgia, serif`; c.fillText(a, W2 / 2, H2 * 0.78); c.font = `${W2 * 0.1}px Georgia, serif`; c.fillText(l, W2 / 2, H2 * 0.9); };
      for (const [x, d, key] of [[-1, bill('#23303f', '#d9b45a', 'HOLDFÉNY', 'szombat 11 óra'), 'h1p1'], [1, bill('#6a2a24', '#e8c98a', 'BÁBJÁTÉK', 'vasárnap 15 óra'), 'h1p2']]) { const p = u + x * W / 2; g.frame(f.T).box(p - 0.36, 1.12, 0.03, p + 0.36, 2.28, 0.11, BR, 'k'); poster(f.T, p, 1.7, 0.117, 0.62, 1.05, 120, d, { glow: 0.5, key }); }
      // gable over the middle axis
      const Y = E; g.frame(f.T).box(u - 1.9, Y - 0.03, -1.3, u + 1.9, Y + 2.3, 0.28, wall, 'b'); for (const x of [-1.68, 1.68]) { g.box(u + x - 0.22, Y, 0.28, u + x + 0.22, Y + 2.3, 0.4, t, 'kb'); urn(b, f.T, u + x, Y + 2.52, 0.1, t); } g.frame(f.T).box(u - 2.05, Y + 2.3, -1.4, u + 2.05, Y + 2.52, 0.55, t); gable(g, u - 1.4, u + 1.4, Y + 2.52, 0.4, 0.62, t, 'seg', 0.2); g.box(u - 1.38, Y + 2.52, -0.05, u + 1.38, Y + 2.66, 0.02, t, 'b'); urn(b, f.T, u, Y + 3.5, 0.12, t, 1.1); shield(b, f.T, u, Y + 1.3, 0.28, 1.05, t, st('#a8432f')); swag(b, f.T, u, Y + 0.5, 2.0, 0.2, t, 0.07, 0.31); }
    g.frame(f.T); });
  // closed oriel on the corner: corbel, three storeys of windows, drum and dome
  const [cx, cz] = pts[1], R = 1.72, q = R * Math.tan(Math.PI / 8), V = [[0, R], [q, R], [R, q], [R, -q], [q, -R], [-q, -R], [-R, -q], [-R, 0]], g = b.to(), k8 = Math.tan(Math.PI / 8), G = facesOf(V.map(([x, z]) => [cx + x, cz + z]), {}, V.slice(1).map(() => [1])); G[0].mL = G[6].mR = 0; const y0 = Q[0] - 0.1;
  rings(g, V, cx, cz, [[0.08, 2.75], [0.16, 2.85], [0.16, 3.0], [0.3, 3.2], [0.36, 3.55], [0.44, 3.62], [0.5, 3.95], [0.74, 4.4], [0.8, 4.42], [0.86, 4.6], [1.0, y0]], t); boss(b, { ...G[3].T, x: cx, z: cz, y: 0 }, 0, 2.7, 0, t, 0.2);
  G.forEach((f, j) => { const full = j > 0 && j < 6; for (const [s, a, e, h0, h1] of [[0, y0, Q[1], 6.05, 8.35], [1, Q[1], Q[2], 10.4, 12.5], [2, Q[2], top, 14.4, 16.3]]) { g.frame(f.T); if (full) { bay(b, f, 0, f.L, a, e - a, 0.8, h0, h1, wall, t, { fw: 0.1, lit: 0.7, head: null, key: s === 2 }); g.frame(f.T); if (!s) gable(g, 0.17, f.L - 0.17, h1 + 0.14, 0.2, 0.4, t, 'seg', 0.02); g.box(0.26, a + (s ? 0.28 : 0.3), 0, f.L - 0.26, h0 - 0.38, 0.05, t, 'k'); boss(b, f.T, f.L / 2, (a + h0) / 2 - 0.05, 0.05, t, 0.17); if (s === 1) swag(b, f.T, f.L / 2, h1 + 0.36, 0.8, 0.14, t, 0.04); } else g.quad([0, a, 0], [f.L, a, 0], [f.L, e, 0], [0, e, 0], wall); }
    for (const y of [y0, Q[1] - 0.14, Q[2] - 0.14]) band(g.frame(f.T), f, [[0, 0], [0.1, 0.02], [0.1, 0.12], [0.18, 0.18], [0.18, 0.26], [0, 0.29]], y, t); band(g, f, CORN.map(([o, y]) => [o * 0.75, y]), top, t);
    if (j) for (const [a, e] of [[y0 + 0.3, Q[1] - 0.14], [Q[1] + 0.15, Q[2] - 0.14], [Q[2] + 0.15, top]]) b.to('soft').frame(f.T).lathe([[0.13, a], [0.09, a + 0.25], [0.08, e - 0.25], [0.14, e]], 0, 0.02, t, 7); });
  const V8 = [[q, R], [R, q], [R, -q], [q, -R], [-q, -R], [-R, -q], [-R, q], [-q, R], [q, R]], K = 0.9, DR = facesOf(V8.map(([x, z]) => [cx + x * K, cz + z * K]), {}, V8.slice(1).map(() => [1])), Yd = E + 2.75; DR[0].mL = DR[7].mR = k8;
  rings(g, V8, cx, cz, [[1.36, E - 0.02], [1.0, E + 0.18], [0.99, E + 0.42], [0.9, E + 0.44]], t); DR.forEach((f) => { const u = f.L / 2, a = E + 0.42; g.frame(f.T); archWall(g, 0, f.L, a, Yd, u, 0.36, E + 1.75, 0.2, wall, t); pane(b.set, f.T, u, a + 0.86, 0.36, 0.86, -0.16, seed(), 1); casement(g, u - 0.355, u + 0.355, a + 0.02, a + 1.72, -0.15, FRAME, { transom: 0.78, f: 0.05 }); band(g, f, [[0, 0], [0.08, 0.02], [0.08, 0.12], [0.3, 0.2], [0.3, 0.32], [0.36, 0.4], [0, 0.44]], Yd - 0.12, t); b.to('soft').frame(f.T).lathe([[0.12, a], [0.08, a + 0.2], [0.07, Yd - 0.4], [0.13, Yd - 0.14]], 0, 0.02, t, 6); });
  const dome = [[1.04, Yd + 0.3], [1.0, Yd + 0.45], [0.98, Yd + 0.9], [0.88, Yd + 1.4], [0.7, Yd + 1.85], [0.46, Yd + 2.2], [0.27, Yd + 2.45], [0.24, Yd + 2.6]]; rings(g, V8, cx, cz, dome, COP); rings(g, V8, cx, cz, [[0.2, Yd + 2.6], [0.2, Yd + 3.15], [0.34, Yd + 3.2], [0.34, Yd + 3.27], [0.2, Yd + 3.5], [0.07, Yd + 3.75], [0.03, Yd + 4.2]], COP); rings(g, V8, cx, cz, [[0.31, Yd + 2.58], [0.31, Yd + 2.66], [0.2, Yd + 2.67]], COP);
  b.to('soft').frame(null).lathe([[0.03, Yd + 4.1], [0.13, Yd + 4.3], [0.03, Yd + 4.5], [0.012, Yd + 5.3]], cx, cz, { c: '#c9a24e', s: 'metal' }, 7); for (let j = 0; j < 8; j++) b.to('soft').path(dome.map(([k, y]) => [cx + V8[j][0] * k, y, cz + V8[j][1] * k]), 0.05, COP, 5);
  roof(b, pts, E, top, { trim: t, n: [7, 5], dorm: 2, h: 3.0, run: 1.8, skip: (i, u) => i === 1 ? Math.abs(u - (M0 + 3.58 * 2.5)) < 2.8 : u > 21.5 });
}

/** want(id) = is this house asked for */
export function buildHeroes1(want) { return HERO1.filter(want).map((id) => { const h = HOUSES.find((q) => q.id === id), b = new Batch(id); b.set = { p: [], n: [], w: [], s: [] }; if (id === '60') no60(b, h.pts); else if (id === '74') no74(b, h.pts); else oktogon(b, h.pts, OKT[id]); return b; }); }
