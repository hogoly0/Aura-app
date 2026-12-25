// No. 61., ground floor: the studio flat of the fashion designer Berkenyei Luca (label: BERKENYE). Shop windows and street door in the arches of the facade, a door from the brick hall.
// Salon with a catwalk, reception, fitting room, collection room, sewing workshop; behind them living-kitchen, bedroom and bath. Here: measures, rooms, walls, doors, windows.
import { archWall, arcPts, run } from './facade.js';
import { at, block, surface, poster, Y } from './kit.js';
import { sidesOf } from './house.js';
import { steelWin } from './h61k.js';

const PI = Math.PI, W = 21.4 / 7;
export const AMX = [0, 1, 2, 3, 4].map((k) => -34 + W * (k + 0.5)), AMR = Math.min(1.3, W / 2 - 0.42), AMYS = 5.0 - 0.55 - AMR; // the arches keep the size of the old shop fronts
export const RUN = { x0: -32.3, x1: -24.9, z: -4.05, w: 0.75, h: 0.3, xb: -33.35 }; // catwalk
const pl = (c) => ({ c, s: 'plaster' }), WARM = '#ffd9a8', SOFT = '#ffe4c0', ho = (a0, a1, y0, y1) => ({ a0, a1, y0, y1 });
const PARK = { c: '#a9825a', s: 'plain', m: 'parquet' }, BOARD = { c: '#b88a58', s: 'plain', m: 'boards' }, STONE = { c: '#cbbda2', s: 'concrete' };
export const TRIM = { c: '#e6dcc8', s: 'plain' }, SHOP = { c: '#1f3a2c', s: 'wood' }, SILL = { c: '#8a6544', s: 'wood' };
const R = (id, name, r, o) => ({ id, name, home: 'h61', lvl: 'a0', lvls: [0], modern: true, r, ...o });
export const ROOMSAM = [
  R('amfog', 'Divatszalon, fogadó', [-21.8, -4.9, -19.3, -0.6], { floor: { c: '#cdbd9c', s: 'plain', m: 'cement' }, wall: pl('#b9a68c'), lamps: [[-20.5, 2.9, -2.6, 2.4, WARM], [-20.9, 2.3, -4.3, 1.3, WARM]], day: [[-20.3, 2.2, -1.2, 2.2, '#fff0dc']], at: [-20.5, -1.7, 0.5] }),
  R('amszal', 'Divatszalon, kifutó', [-33.6, -7.6, -22.0, -0.6], { floor: PARK, wall: pl('#c4b096'), lamps: [[-30.6, 3.5, -4.1, 3.0, WARM], [-26.6, 3.5, -4.1, 3.0, WARM], [-23.3, 3.0, -5.6, 2.2, WARM]], day: [[-28.0, 2.3, -1.7, 4.4, '#fff0dc']], at: [-22.8, -3.6, PI / 2 + 0.05] }),
  R('amprob', 'Próbafülke', [-21.8, -7.6, -19.3, -5.1], { floor: PARK, wall: pl('#b98f83'), lamps: [[-20.5, 2.9, -6.2, 2.4, WARM], [-20.5, 2.2, -7.3, 1.1, SOFT]], at: [-20.4, -5.7, 0] }),
  R('amgyuj', 'Kollekciós gardrób', [-27.3, -10.7, -22.7, -7.8], { floor: PARK, wall: pl('#a99b84'), lamps: [[-26.0, 3.0, -9.2, 2.2, WARM], [-23.9, 3.0, -9.2, 2.2, WARM]], at: [-25.0, -8.4, 0.1] }),
  R('ammuh', 'Szabó- és varróműhely', [-33.6, -15.1, -27.5, -7.8], { floor: BOARD, wall: pl('#cbbda4'), lamps: [[-31.4, 2.4, -11.3, 2.6, SOFT], [-29.6, 2.4, -11.3, 2.6, SOFT], [-30.6, 2.6, -8.9, 1.8, WARM]], day: [[-30.5, 2.6, -13.9, 4.2, '#e4eefa']], at: [-28.3, -8.6, 0.65] }),
  R('amkony', 'Luca lakókonyhája', [-27.3, -15.1, -22.7, -10.9], { floor: PARK, wall: pl('#b3ab92'), lamps: [[-25.2, 2.0, -13.7, 2.0, WARM], [-23.7, 1.6, -14.6, 0.9, WARM], [-26.2, 2.8, -12.1, 1.7, SOFT]], day: [[-25.2, 2.2, -14.2, 2.8, '#e4eefa']], at: [-23.4, -11.4, 0.7] }),
  R('amhalo', 'Luca hálószobája', [-22.5, -15.1, -19.3, -10.9], { floor: PARK, wall: pl('#a98a80'), lamps: [[-21.0, 2.8, -12.9, 2.0, WARM], [-19.7, 1.1, -14.42, 0.8, WARM], [-19.7, 1.1, -12.28, 0.8, WARM]], day: [[-20.9, 2.1, -14.2, 2.4, '#e4eefa']], at: [-21.7, -11.6, -0.3] }),
  R('amfurd', 'Luca fürdője', [-22.5, -10.7, -19.3, -7.8], { floor: { c: '#c9bda8', s: 'plain', m: 'marble' }, wall: { c: '#a3b3a4', s: 'plain', m: 'metro' }, lamps: [[-20.9, 2.9, -9.2, 2.3, SOFT], [-22.0, 1.9, -9.0, 0.9, SOFT]], at: [-20.0, -10.1, PI + 0.5] }),
];
export const OUTAM = { amutca: ['A BERKENYE divatszalon kirakatai (61.)', -20.6, 3.4, 0.55] };
/** holes in the wall towards the brick hall; the wall itself is drawn by h61.js */
const HALL = ho(-2.86, -1.94, 0, 2.12);
export const hallWall = (wall) => { for (const [a, e, id, h] of [[-11.6, -10.8, 'amhalo'], [-10.8, -7.7, 'amfurd'], [-7.7, -5.0, 'amprob'], [-5.0, -0.6, 'amfog', [HALL]]]) wall('a0', 'z', -19.1, 0.4, a, e, 0, 5.0, [id, 'a61hall'], h || []); };
/** the arches of the facade that are ours: r = radius for building(), k = window axis */
export const amBay = (k) => (k < 5 ? AMR : 0);
const WINS = { ammuh: ho(-32.7, -28.4, 0.95, 3.75), amkony: ho(-26.5, -24.05, 1.05, 3.35), amhalo: ho(-21.75, -20.05, 0.95, 3.35) };

export function shellAM({ B, wall, door, casing, openings }) {
  const O = B.out61, g0 = B.a0, i0 = openings.length, V = 5.0, by = Object.fromEntries(ROOMSAM.map((r) => [r.id, r])); openings.push({ ...HALL, axis: 'z', c: -19.1, t: 0.4 });
  const w = (axis, c, a, e, sides, hs = [], t = 0.2) => wall('a0', axis, c, t, a, e, 0, V, sides, hs);
  // ---- walls
  const D = { fog: ho(-4.45, -2.95, 0, 2.7), prob: ho(-20.95, -19.95, 0, 2.45), hatso: ho(-33.3, -32.4, 0, 2.15), gyuj: ho(-25.75, -24.25, 0, 2.7), muh: ho(-9.65, -8.75, 0, 2.15), kony: ho(-23.95, -23.1, 0, 2.15), halo: ho(-12.25, -11.4, 0, 2.15), furd: ho(-20.45, -19.6, 0, 2.15) };
  w('z', -21.9, -5.0, -0.6, ['amszal', 'amfog'], [D.fog]); w('z', -21.9, -7.7, -5.0, ['amszal', 'amprob']); w('x', -5.0, -21.9, -19.1, ['amprob', 'amfog'], [D.prob]);
  w('x', -7.7, -33.8, -27.4, ['ammuh', 'amszal'], [D.hatso]); w('x', -7.7, -27.4, -22.6, ['amgyuj', 'amszal'], [D.gyuj]); w('x', -7.7, -22.6, -21.9, ['amfurd', 'amszal']); w('x', -7.7, -21.9, -19.1, ['amfurd', 'amprob']);
  w('z', -27.4, -15.3, -10.8, ['ammuh', 'amkony']); w('z', -27.4, -10.8, -7.7, ['ammuh', 'amgyuj'], [D.muh]); w('x', -10.8, -27.4, -22.6, ['amkony', 'amgyuj'], [D.kony]); w('x', -10.8, -22.6, -19.1, ['amhalo', 'amfurd'], [D.furd]);
  w('z', -22.6, -15.3, -10.8, ['amkony', 'amhalo'], [D.halo]); w('z', -22.6, -10.8, -7.7, ['amgyuj', 'amfurd']);
  w('z', -33.8, -15.5, -7.7, [null, 'ammuh'], [], 0.4); w('z', -33.8, -7.7, 0, [null, 'amszal'], [], 0.4); w('z', -19.1, -15.5, -11.6, ['amhalo', null], [], 0.4);
  for (const [a, e, id] of [[-34, -27.4, 'ammuh'], [-27.4, -22.6, 'amkony'], [-22.6, -19.1, 'amhalo']]) w('x', -15.3, a, e, [null, id], [WINS[id]], 0.4);
  // ---- doors
  const dr = (id, axis, c, h, o, t = 0.2) => { casing('a0', axis, c, t, h, { col: TRIM }); door(id, 'a0', axis, c, t, h, { col: TRIM, frame: false, ...o }); };
  { const t = 0.4, G = B.a0; casing('a0', 'z', -19.1, t, HALL, { col: SHOP, w: 0.055, head: false }); door('amhall', 'a0', 'z', -19.1, t, HALL, { col: SHOP, frame: false, glass: true, to: -1, hinge: 1, off: -0.12, name: 'a divatszalon ajtaja' }); void G; }
  dr('amszalajt', 'z', -21.9, D.fog, { double: true, glass: true, to: -1, name: 'a kifutó ajtaja' }); casing('a0', 'x', -5.0, 0.2, D.prob, { col: TRIM }); dr('amhatso', 'x', -7.7, D.hatso, { to: -1, hinge: 0, name: 'színfalak mögötti ajtó' }); dr('amgyujajt', 'x', -7.7, D.gyuj, { double: true, glass: true, to: -1, name: 'gardrób ajtaja' });
  dr('ammuhajt', 'z', -27.4, D.muh, { to: -1, hinge: 0, name: 'műhelyajtó' }); dr('amkonyajt', 'x', -10.8, D.kony, { to: -1, hinge: 1, name: 'a lakás ajtaja' }); dr('amhaloajt', 'z', -22.6, D.halo, { to: 1, hinge: 1, name: 'hálószobaajtó' }); dr('amfurdajt', 'x', -10.8, D.furd, { to: 1, hinge: 1, name: 'fürdőajtó' });
  // ---- steel windows to the courtyard, stone lining, wooden sill
  for (const [id, h] of Object.entries(WINS)) { const T = at(0, 0, -15.1, 0), g = g0.to().frame(T), [a, e, y0, y1] = [h.a0, h.a1, h.y0, h.y1], d = 0.4, c = TRIM; g.quad([a, y0, 0], [a, y0, -d], [a, y1, -d], [a, y1, 0], c); g.quad([e, y0, -d], [e, y0, 0], [e, y1, 0], [e, y1, -d], c); g.quad([a, y1, -d], [e, y1, -d], [e, y1, 0], [a, y1, 0], c); g.quad([a, y0, 0], [e, y0, 0], [e, y0, -d], [a, y0, -d], c); g.box(a - 0.08, y0 - 0.045, 0, e + 0.08, y0 + 0.004, 0.13, SILL, 'k'); const n = Math.round((e - a) / 0.6); steelWin(g0, at(0, 0, -15.36, 0), a, e, y0, y1, n, id === 'ammuh' ? 4 : 3, { heavy: n > 5 ? [2, n - 2] : [Math.round(n / 2)] }); }
  // ---- street side: inner skin of the arched wall, piers, shop fronts
  const N = 14, skin = (id, a, e, u) => { const g = g0.to().frame(), z = -0.6, col = by[id].wall, l = Math.max(a, u - AMR), r = Math.min(e, u + AMR), q = (p, s, y0, y1p, y1s) => g.quad([s, y0(s), z], [p, y0(p), z], [p, y1p, z], [s, y1s, z], col); if (l - a > 0.005) q(a, l, () => 0, 4.6, 4.6); if (e - r > 0.005) q(r, e, () => 0, 4.6, 4.6); const yy = (x) => AMYS + Math.sqrt(Math.max(0, AMR * AMR - (x - u) ** 2)), A = Math.acos(Math.max(-1, (l - u) / AMR)), Z = Math.acos(Math.min(1, (r - u) / AMR)), X = (i) => u + Math.cos(A + ((Z - A) * i) / N) * AMR; for (let i = 0; i < N; i++) q(X(i), X(i + 1), yy, 4.6, 4.6); };
  AMX.forEach((x, k) => { const a = k === 4 ? -21.8 : Math.max(-33.6, x - W / 2), e = Math.min(k < 4 ? -22.0 : -19.3, k === 3 ? 0 : x + W / 2); skin(k < 4 ? 'amszal' : 'amfog', a, e, x); block(x - W / 2, 0, -0.6, x - AMR, 4.95, 0, 'wall'); block(x + AMR, 0, -0.6, x + W / 2, 4.95, 0, 'wall'); block(x - AMR, 3.0, -0.6, x + AMR, 4.95, 0, 'wall'); openings.push({ axis: 'x', c: -0.3, t: 0.6, a0: x - AMR + 0.13, a1: Math.min(x + AMR - 0.13, k === 4 ? -19.3 : 0), y0: 0, y1: 4, arch: true }); shopFront(O, door, x, k); });
  { const g = g0.to().frame(); g.quad([-19.3, 0, -0.597], [-19.1, 0, -0.597], [-19.1, 4.5, -0.597], [-19.3, 4.5, -0.597], STONE); }
  // ---- floors, ceilings, thresholds, skirting, cornice
  const q4 = (g, [a, b, c, d], y, col, up) => (up ? g.quad([a, y, d], [c, y, d], [c, y, b], [a, y, b], col) : g.quad([a, y, b], [c, y, b], [c, y, d], [a, y, d], col)), g = g0.to().frame();
  for (const r of ROOMSAM) { q4(g, r.r, 0, r.floor, true); surface(...r.r, 0, r.id); q4(g, r.r, 4.6, pl('#e6dccb'), false); }
  for (const h of openings.slice(i0)) { if (h.arch || h.y0 > 0.1) continue; const m0 = h.c - h.t / 2, m1 = h.c + h.t / 2, q = h.axis === 'x' ? [h.a0, m0, h.a1, m1] : [m0, h.a0, m1, h.a1]; surface(...q, 0, 'sill'); q4(g, q, 0.003, SILL, true); }
  { const x = AMX[4]; surface(x - AMR, -0.62, x + AMR, 0.05, 0, 'sill'); O.to().frame().box(x - AMR, -0.02, -0.6, x + AMR, 0.001, -0.0, STONE, 'kf'); }
  const CR = [[0, -0.26], [0.03, -0.26], [0.045, -0.19], [0.13, -0.09], [0.2, -0.06], [0.2, 0]];
  for (const r of ROOMSAM) for (const s of sidesOf(r)) { const q = g0.to().frame(s.T); run(q, CR, 0, s.L, 4.6, TRIM, -1, -1); if (r.id === 'amfurd') { for (const [a, e] of s.free) q.box(a, 0, 0, e, 0.1, 0.0133, { c: '#4c5a4f', s: 'travertine' }, 'kb'); continue; } for (const [a, e] of s.free) { q.box(a, 0, 0, e, 0.17, 0.0233, TRIM, 'kb'); q.box(a, 0.17, 0, e, 0.195, 0.0153, TRIM, 'kb'); } }
  void archWall; void Y;
}
/** timber shop front as in the rest of the street, but with real glass; the fifth one has the door */
const CAP = [[0, 0], [0.05, 0], [0.12, 0.06], [0.18, 0.08], [0.18, 0.13], [0, 0.15]], SIGNS = ['DIVATSZALON', 'BERKENYE', 'BERKENYE', 'MÉRTÉK UTÁN', 'BERKENYE'];
const sign = (text) => (c, w, h) => { c.fillStyle = '#1f3a2c'; c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = '#e8cf8a'; c.textAlign = 'center'; c.textBaseline = 'middle'; let s = h * 0.62; c.font = `600 ${s}px Georgia, serif`; const m = c.measureText(text).width; if (m > w * 0.86) c.font = `600 ${(s * w * 0.86) / m}px Georgia, serif`; c.fillText(text, w / 2, h * 0.54); };
function shopFront(O, door, u, k) {
  const T = at(u, 0, 0), g = O.to().frame(T), G = O.to('glass').frame(T), c = SHOP, z = -0.42, Wd = AMR - 0.004, D = 0.56, ys = AMYS, top = ys - 0.52, QC = '#dfeaec', pane = (a, y0, e, y1) => G.quad([a, y0, z + 0.05], [e, y0, z + 0.05], [e, y1, z + 0.05], [a, y1, z + 0.05], QC), dr = k === 4;
  g.box(-Wd, top, z, Wd, ys + 0.04, z + 0.14, c); run(g, CAP, -Wd, Wd, ys + 0.02, c, 0, 0, z + 0.1);
  for (const s of [-1, 1]) { const q = (a, e) => (s < 0 ? [-e, -a] : [a, e]), [a, e] = q(D, Wd); g.box(a, 0, z, e, 0.5, z + 0.1, c, 'b'); g.box(a + 0.1, 0.12, z + 0.1, e - 0.1, 0.4, z + 0.118, c, 'k'); const [p0, p1] = q(D, D + 0.07), [r0, r1] = q(Wd - 0.1, Wd); g.box(p0, 0.5, z, p1, top, z + 0.1, c, 'tb'); g.box(r0, 0.5, z, r1, top, z + 0.1, c, 'tb'); const [m, n] = q(D + 0.07, Wd - 0.1); pane(m, 0.5, n, top); }
  if (dr) { const H = 2.32; g.box(-D, H, z, D, H + 0.08, z + 0.1, c, 'lr'); pane(-D, H + 0.08, D, top); door('amutcaajt', 'out61', 'x', z + 0.05, 0.1, ho(u - D, u + D, 0, H), { double: true, glass: true, to: -1, col: c, name: 'a BERKENYE szalon ajtaja', frame: false }); for (const s of [-1, 1]) block(u + (s < 0 ? -AMR : D), 0, z, u + (s < 0 ? -D : AMR), 3.2, z + 0.1, 'kirakat'); }
  else { g.box(-D, 0, z, D, 0.5, z + 0.1, c, 'blr'); g.box(-D + 0.12, 0.12, z + 0.1, D - 0.12, 0.4, z + 0.118, c, 'k'); pane(-D, 0.5, D, top); block(u - AMR, 0, z, u + AMR, 3.2, z + 0.1, 'kirakat'); }
  const A = arcPts(0, AMR - 0.03, ys + 0.14, 10), yb = ys + 0.12; for (let i = 1; i < 10; i++) { const [x, y] = A[i]; g.tube([0, yb, z + 0.05], [x, y - 0.14, z + 0.05], 0.018, 0.018, c, 5); } for (let i = 0; i < 10; i++) { g.tube([A[i][0], Math.max(yb, A[i][1] - 0.13), z + 0.05], [A[i + 1][0], Math.max(yb, A[i + 1][1] - 0.13), z + 0.05], 0.034, 0.034, c, 5); G.tri([0, yb, z + 0.05], [A[i + 1][0], Math.max(yb, A[i + 1][1] - 0.14), z + 0.05], [A[i][0], Math.max(yb, A[i][1] - 0.14), z + 0.05], QC); }
  poster(T, 0, ys - 0.24, z + 0.145, Math.min(2.0, Wd * 1.7), 0.34, 230, sign(SIGNS[k]), { glow: 0.5, key: `am${SIGNS[k]}` });
}
