// No. 70., across the road: the flat of a retired railway engineer. Gate and stairs on the ground floor (r0), the whole home on the first floor (r1), a model railway through all of it.
// The house stands at z 45.2 .. 60.7, x 66 .. 90; its street side is -z. Rooms, walls, windows, stairs and the little tunnels are here; furniture in h70f.js, the railway in h70r.js.
import { archWall, building, run } from './facade.js';
import { HOUSES } from './city.js';
import { minus, OPP, doorstep, at, block, surface, Y, CEIL } from './kit.js';
import { sidesOf } from './house.js';
import { pane64, trim64, climb, ho } from './h64k.js';
import { PORTALS, P0, PS, P1 } from './h70t.js';

const PI = Math.PI, HP = PI / 2, S = (s) => (c) => ({ c, s }), W = S('wood'), PL = S('plain'), MT = S('metal');
export const MAH = W('#6e412b'), MAHD = W('#4f3020'), BR = MT('#c0984f'), CRM = { c: '#efe7d6', s: 'plain' }, GRN = PL('#2c4a3e'), TRAV = { c: '#d6cab4', s: 'travertine' }, TUN = { c: '#8d8577', s: 'concrete' };
export const Y1 = Y.r1, H1 = 4.2, ZI = OPP + 0.6, WX = Array.from({ length: 7 }, (_, k) => 90 - (24 / 7) * (k + 0.5)); // window axes: 88.29 84.86 81.43 78.0 74.57 71.14 67.71
export const ST = { x0: 78.9, x1: 80.6, z0: 48.4, n: 30, t: 0.27, w: 52.15 };
const lime = (c) => ({ c, s: 'plaster' }), WARM = '#ffdcae', SOFT = '#ffe8cc';
const PARQ = { c: '#9a6b42', s: 'leather', m: 'parquet' }, CHK = { c: '#ffffff', s: 'plain', m: 'checker' }, CEM = { c: '#cdbd9c', s: 'plain', m: 'cement' }, TER = { c: '#c3b8a4', s: 'plain', m: 'terrazzo' }, WHT = { c: '#e9e7df', s: 'plain', m: 'white' };
const R = (id, name, lvl, r, o) => ({ id, name, home: 'h70', lvl, lvls: [+lvl[1]], r, modern: true, ...o });
export const ROOMS70 = [
  R('ekap', 'kapualj és lépcső', 'r0', [76.0, ZI, 80.6, 60.3], { floor: CHK, wall: lime('#d8cbb0'), lamps: [[77.4, 3.3, 48.2, 2.4, WARM], [77.4, 3.3, 52.6, 2.2, WARM], [78.0, 3.2, 58.4, 2.2, WARM], [79.7, 6.8, 55.0, 1.8, WARM]], at: [77.3, 46.9, PI], always: true }),
  R('ehal', 'előszoba, a főpályaudvar', 'r1', [76.0, 51.7, 80.6, 60.3], { floor: CHK, wall: lime('#e4dac4'), lamps: [[77.45, 3.3, 53.6, 1.36, WARM], [78.3, 3.2, 57.7, 1.60, WARM], [77.72, 2.2, 59.6, 0.56, WARM]], at: [77.4, 54.2, PI] }),
  R('esza', 'szalon', 'r1', [72.9, ZI, 83.0, 51.5], { floor: PARQ, wall: lime('#e8dfca'), lamps: [[75.6, 2.9, 48.7, 1.44, WARM], [80.4, 2.9, 48.7, 1.44, WARM], [73.4, 1.6, 50.9, 0.64, WARM], [82.5, 1.6, 50.9, 0.64, WARM]], at: [73.7, 50.4, -HP - 0.5] }),
  R('eetk', 'étkezőkocsi', 'r1', [66.4, ZI, 72.7, 51.5], { floor: PARQ, wall: lime('#e9dfc8'), lamps: [[68.0, 3.2, 48.6, 1.36, WARM], [71.0, 3.2, 48.6, 1.36, WARM], [69.4, 1.4, 46.9, 0.64, WARM]], at: [72.1, 50.4, HP - 0.35] }),
  R('ekon', 'konyha', 'r1', [66.4, 51.7, 72.9, 55.4], { floor: CEM, wall: lime('#ece5d3'), lamps: [[68.4, 3.1, 53.5, 1.52, SOFT], [71.2, 3.1, 53.5, 1.52, SOFT]], at: [72.2, 54.7, HP - 0.35] }),
  R('emos', 'vendégmosdó', 'r1', [73.1, 51.7, 75.8, 55.4], { floor: TER, wall: lime('#e6decb'), lamps: [[74.45, 3.0, 53.5, 1.52, SOFT]], at: [75.3, 54.7, 0.5] }),
  R('evas', 'vasútszoba', 'r1', [66.4, 55.6, 75.8, 60.3], { floor: PARQ, wall: lime('#d9d8c4'), lamps: [[69.6, 3.5, 58.0, 1.44, SOFT], [72.4, 3.3, 57.2, 1.28, WARM], [74.6, 2.9, 58.6, 1.36, WARM]], at: [74.9, 56.5, HP - 0.35] }),
  R('eszo', 'hálókocsi, a hálószoba', 'r1', [83.2, ZI, 89.6, 51.5], { floor: PARQ, wall: lime('#e6dcc9'), lamps: [[86.4, 3.1, 48.5, 1.28, WARM], [85.85, 1.6, 51.1, 0.56, WARM], [88.15, 1.6, 51.1, 0.56, WARM]], at: [83.8, 47.2, -HP - 0.6] }),
  R('eolt', 'poggyászszoba, a gardrób', 'r1', [80.8, 51.7, 84.9, 55.4], { floor: PARQ, wall: lime('#e4dac6'), lamps: [[82.8, 3.0, 53.5, 1.60, SOFT]], at: [84.2, 52.3, PI - 0.7] }),
  R('efur', 'fürdőszoba', 'r1', [85.1, 51.7, 89.6, 55.4], { floor: TER, wall: lime('#e3ddcd'), lamps: [[86.6, 3.0, 53.5, 1.36, SOFT], [88.6, 2.8, 53.5, 1.04, SOFT]], at: [85.9, 53.5, -HP + 0.1] }),
  R('eki', 'könyvtár', 'r1', [80.8, 55.6, 85.7, 60.3], { floor: PARQ, wall: lime('#dcd7c0'), lamps: [[83.2, 3.0, 57.9, 1.52, WARM], [81.1, 1.8, 58.62, 0.56, WARM], [84.9, 1.5, 56.3, 0.64, WARM]], at: [81.5, 56.5, -HP - 0.5] }),
  R('emuh', 'műhely', 'r1', [85.9, 55.6, 89.6, 60.3], { floor: { c: '#8a6a4a', s: 'plain', m: 'boards' }, wall: lime('#ded9c8'), lamps: [[87.7, 3.0, 57.0, 1.52, SOFT], [87.7, 2.2, 59.0, 1.20, WARM]], at: [86.6, 56.9, -HP - 0.5] }),
];
export const OUT70 = { ehaz: ['A vasútmodellező kapuja (70.)', 78.0, 42.6, PI, 0] };
const byId = Object.fromEntries(ROOMS70.map((r) => [r.id, r]));

/** panelled dado like the wall of a carriage: plinth, raised fields, brass line, capping; ends at doors, dives under the windows */
export function wains(b, r, { H = 1.02, col = MAH, fld = MAH, line = BR, step = 0.62 } = {}) {
  const g = b.to(), y = r.y0; for (const s of sidesOf(r)) { g.frame(s.T); for (const [p0, q0] of s.free) { let cut = [[p0, q0, H]]; for (const w of s.wins) if (w[2] - y < H + 0.1) cut = cut.flatMap(([a, e, h]) => (w[0] < e && w[1] > a ? [[a, w[0] + 0.04, h], [Math.max(a, w[0] + 0.04), Math.min(e, w[1] - 0.04), Math.min(h, w[2] - y - 0.012)], [w[1] - 0.04, e, h]] : [[a, e, h]])).filter(([a, e]) => e - a > 0.03);
    for (const [a, e, h] of cut) { g.box(a, y, 0, e, y + 0.13, 0.02, MAHD, 'kb'); g.box(a, y + 0.13, 0, e, y + h - 0.035, 0.012, col, 'kbt'); g.box(a, y + h - 0.035, 0, e, y + h, 0.023, col, 'k'); if (line) g.box(a, y + h - 0.052, 0.012, e, y + h - 0.044, 0.0145, line, 'k'); const n = Math.round((e - a) / step); if (e - a > 0.3) for (let i = 0, m = Math.max(1, n), w = (e - a) / m; i < m; i++) { const x0 = a + i * w + 0.05, x1 = a + (i + 1) * w - 0.05; if (x1 - x0 < 0.08) continue; g.box(x0, y + 0.2, 0.012, x1, y + h - 0.11, 0.019, fld, 'k'); } } } }
}
/** cornice: cream cove with a brass or green line */
export function cornice(b, r, line = GRN) { const g = b.to(), H = r.y1; for (const s of sidesOf(r)) { g.frame(s.T); run(g, [[0, -0.2], [0.018, -0.2], [0.018, -0.17], [0.03, -0.165], [0.06, -0.1], [0.12, -0.05], [0.12, -0.025], [0.15, -0.025], [0.15, 0]], 0, s.L, H, CRM, -1, -1); g.box(0, H - 0.262, 0, s.L, H - 0.25, 0.006, line, 'klr'); } }

// ------------------------------------------------------------------ balustrade: brass bars, mahogany handrail
export function bal(b, x0, z0, x1, z1, y, H = 1.02) {
  const T = at(x0, y, z0, Math.atan2(-(z1 - z0), x1 - x0)), L = Math.hypot(x1 - x0, z1 - z0), g = b.to().frame(T), n = Math.round(L / 0.11); g.box(0, H, -0.03, L, H + 0.022, 0.03, MAH); g.box(0, H + 0.022, -0.02, L, H + 0.04, 0.02, MAH, 'b'); for (const [h, t] of [[0.07, 0.008], [H - 0.09, 0.006]]) g.box(0, h - t, -t, L, h + t, t, BR);
  for (let i = 0; i < n; i++) { const u = ((i + 0.5) * L) / n; g.tube([u, i % 3 === 1 ? 0.001 : 0.07, 0], [u, H, 0], 0.007, 0.007, BR, 5); if (i % 3 === 1) b.to('soft').frame(T).lathe([[0.007, 0.5], [0.018, 0.53], [0.007, 0.56]], u, 0, BR, 7); }
  block(Math.min(x0, x1) - 0.03, y - 0.1, Math.min(z0, z1) - 0.03, Math.max(x0, x1) + 0.03, y + 1.1, Math.max(z0, z1) + 0.03, 'korlát');
}
export function post(b, x, z, y, h = 1.12, y0 = 0) { const g = b.to().frame(); g.box(x - 0.045, y + y0, z - 0.045, x + 0.045, y + h, z + 0.045, MAH, 'b'); b.to('soft').frame().lathe([[0.03, y + h], [0.032, y + h + 0.012], [0.02, y + h + 0.024], [0.042, y + h + 0.06], [0.03, y + h + 0.092], [0.001, y + h + 0.1]], x, z, BR, 12); }
/** along a flight that rises towards +z, from the top (za) down to the foot (ze) */
function balSlope(b, x, za, ze, yf, H = 0.94) {
  const g = b.to().frame(), n = Math.round((za - ze) / 0.135), P = (k, dy) => { const z = za + (ze - za) * k; return [x, yf(z) + dy, z]; }, bar = (w, h0, h1, col) => { const A = (k, i, h) => { const p = P(k, h); return [p[0] + i * w, p[1], p[2]]; }, q = (a, c, d, e) => g.quad(e, d, c, a, col); q(A(0, -1, h1), A(1, -1, h1), A(1, 1, h1), A(0, 1, h1)); q(A(0, 1, h0), A(1, 1, h0), A(1, -1, h0), A(0, -1, h0)); q(A(0, -1, h0), A(1, -1, h0), A(1, -1, h1), A(0, -1, h1)); q(A(1, 1, h0), A(0, 1, h0), A(0, 1, h1), A(1, 1, h1)); };
  bar(0.03, H, H + 0.022, MAH); bar(0.02, H + 0.022, H + 0.04, MAH); bar(0.006, H - 0.1, H - 0.088, BR); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; g.tube(P(k, -0.06), P(k, H), 0.007, 0.007, BR, 5); }
  for (let i = 0; i < 14; i++) { const p = P(i / 14, 0), q = P((i + 1) / 14, 0); block(x - 0.02, Math.min(p[1], q[1]) - 0.1, q[2], x + 0.02, Math.max(p[1], q[1]) + 0.9, p[2], 'korlát'); }
}
/** mouth of a little tunnel in a wall t thick: masonry spandrels in the opening, a ring of stones on both faces, lined all through */
export function portal70(b, { axis, c, m, r }, t, sides) {
  const y0 = Y1 + P0, ys = Y1 + PS(r), y1 = Y1 + P1(r); [-1, 1].forEach((s, i) => { const T = axis === 'x' ? at(0, 0, c + (s * t) / 2, s > 0 ? 0 : PI) : at(c + (s * t) / 2, 0, 0, s > 0 ? HP : -HP), u = axis === 'x' ? s * m : -s * m, g = b.to().frame(T); archWall(g, u - r, u + r, y0, y1, u, r - 0.0005, ys, t / 2, sides[i], TUN); g.quad([u - r, y0, 0], [u + r, y0, 0], [u + r, y0, -t / 2], [u - r, y0, -t / 2], TUN);
    const w = 0.05, z = 0.022, n = r > 0.2 ? 11 : 9, A = (R, k) => { const q = PI * (1 - k); return [u + Math.cos(q) * R, ys + Math.sin(q) * R]; }; for (let k = 0; k < n; k++) { const e = 0.003 / r, a = A(r, k / n + e), d = A(r, (k + 1) / n - e), f = A(r + w, (k + 1) / n - e), h = A(r + w, k / n + e), key = k === (n - 1) / 2 ? 0.012 : 0, Z = z + key, q = (p, o, v, l) => g.quad(p, o, v, l, TRAV); q([a[0], a[1], Z], [d[0], d[1], Z], [f[0], f[1], Z], [h[0], h[1], Z]); q([h[0], h[1], Z], [f[0], f[1], Z], [f[0], f[1], 0], [h[0], h[1], 0]); q([a[0], a[1], 0], [d[0], d[1], 0], [d[0], d[1], Z], [a[0], a[1], Z]); q([a[0], a[1], 0], [a[0], a[1], Z], [h[0], h[1], Z], [h[0], h[1], 0]); q([d[0], d[1], Z], [d[0], d[1], 0], [f[0], f[1], 0], [f[0], f[1], Z]); }
    for (const q of [-1, 1]) for (let k = 0; k < 2; k++) { const h = (ys - y0) / 2, x0 = u + (q > 0 ? r : -r - w - (k ? 0 : 0.015)), x1 = u + (q > 0 ? r + w + (k ? 0 : 0.015) : -r); g.box(x0, y0 + k * h, 0, x1, y0 + (k + 1) * h - 0.003, z, TRAV, 'k'); } });
}

export function shell70({ B, wall, door, casing, openings }) {
  const O = B.out70, b1 = B.r1, i0 = openings.length, H = HOUSES.find((h) => h.id === '70'), GX = WX[3];
  building(O, H.pts, { ...H.S, open: (s, k) => (s === 0 ? k === 3 : s === 1) }, { depth: 15.5 });
  { const [x0, z0, x1, z1] = byId.ekap.r, w = byId.ekap.wall; block(x1, -1, OPP, 90, 4.75, OPP + 15.5, 'haz'); block(66, -1, OPP, x0, 4.75, OPP + 15.5, 'haz'); block(x0, -1, z1, x1, 4.75, OPP + 15.5, 'haz'); block(66, 9.25, OPP, 90, 18, OPP + 15.5, 'haz'); block(x0, 0, OPP, GX - 1.3, 4.75, ZI, 'wall'); block(GX + 1.3, 0, OPP, x1, 4.75, ZI, 'wall'); block(x0, 3.35, OPP, x1, 4.75, ZI, 'wall');
    archWall(B.r0.to().frame(at(0, 0, ZI, 0)), x0, x1, 0, CEIL.r0, GX, 1.3, 3.15, 0.001, w, w); wall('r0', 'z', x0 - 0.2, 0.4, z0, z1, 0, Y1, [null, 'ekap']); wall('r0', 'z', x1 + 0.2, 0.4, z0, z1, 0, Y1, ['ekap', null]); wall('r0', 'x', z1 + 0.2, 0.4, x0, x1, 0, Y1, ['ekap', null]); }
  gate70(O, door, GX, 1.3, 3.15);
  // ---- outer walls and windows
  const YT = 9.4, HO = WX.map((x) => ho(x - 0.65, x + 0.65, 5.95, 8.45)), hole = (q) => ho(q.m - q.r, q.m + q.r, Y1 + P0, Y1 + P1(q.r));
  for (const [a, e, id] of [[66, 72.8, 'eetk'], [72.8, 83.1, 'esza'], [83.1, 90, 'eszo']]) wall('r1', 'x', OPP + 0.3, 0.6, a, e, Y1, YT, [null, id], HO.filter((h) => h.a0 > a && h.a1 < e));
  for (const [a, e, id] of [[OPP, 51.6, 'eetk'], [51.6, 55.5, 'ekon'], [55.5, 60.7, 'evas']]) wall('r1', 'z', 66.2, 0.4, a, e, Y1, YT, [null, id]);
  for (const [a, e, id] of [[OPP, 51.6, 'eszo'], [51.6, 55.5, 'efur'], [55.5, 60.7, 'emuh']]) wall('r1', 'z', 89.8, 0.4, a, e, Y1, YT, [id, null]);
  for (const [a, e, id] of [[66, 75.9, 'evas'], [75.9, 80.7, 'ehal'], [80.7, 85.8, 'eki'], [85.8, 90, 'emuh']]) wall('r1', 'x', 60.5, 0.4, a, e, Y1, YT, [id, null]);
  for (const h of HO) { pane64(O, b1, at(90, 0, OPP, PI), 90 - h.a1, 90 - h.a0, h.y0, h.y1, 0.6, CRM, MAH); trim64(b1, at(0, 0, ZI, 0), h.a0, h.a1, h, Y1, MAH, MAH); }
  // ---- inner walls: doors in mahogany casings, tunnels for the train
  const D = (axis, c, a, e, sides, hs = []) => { const P = PORTALS.filter((q) => q.axis === axis && Math.abs(q.c - c) < 0.01 && q.m > a && q.m < e), Q = hs.map((q) => ho(q[0], q[1], Y1, Y1 + q[2])); wall('r1', axis, c, 0.2, a, e, Y1, YT, sides, [...Q, ...P.map(hole)]); hs.forEach((q, i) => { casing('r1', axis, c, 0.2, Q[i], { col: MAH, w: 0.145 }); if (q[3]) door(q[3].id, 'r1', axis, c, 0.2, Q[i], { col: MAH, frame: false, ...q[3] }); }); for (const p of P) portal70(b1, p, 0.2, sides.map((s) => byId[s]?.wall)); };
  D('x', 51.6, 66, 72.8, ['eetk', 'ekon'], [[70.4, 71.3, 2.35, { id: 'ekonyha', to: 1, hinge: 1, glass: true, name: 'konyhaajtó', off: 0.05 }]]); D('x', 51.6, 72.8, 73.0, ['esza', null]); D('x', 51.6, 73.0, 75.9, ['esza', 'emos']); D('x', 51.6, 75.9, 80.7, ['esza', 'ehal'], [[76.7, 78.2, 2.5, { id: 'eszalon', double: true, glass: true, to: -1, name: 'szalonajtó', off: -0.05 }]]); D('x', 51.6, 80.7, 83.1, ['esza', 'eolt']); D('x', 51.6, 83.1, 85.0, ['eszo', 'eolt'], [[83.7, 84.55, 2.3, { id: 'egardrob', to: 1, hinge: 1, name: 'gardróbajtó', off: 0.05 }]]); D('x', 51.6, 85.0, 90, ['eszo', 'efur']);
  D('z', 72.8, OPP, 51.6, ['eetk', 'esza'], [[47.6, 49.2, 2.5, { id: 'eetkezo', double: true, glass: true, to: -1, name: 'étkezőajtó', off: -0.05 }]]); D('z', 83.1, OPP, 51.6, ['esza', 'eszo'], [[47.7, 48.65, 2.35, { id: 'ehalo', to: 1, hinge: 0, name: 'hálószobaajtó', off: 0.05 }]]);
  D('z', 73.0, 51.6, 55.5, ['ekon', 'emos']); D('z', 75.9, 51.6, 55.5, ['emos', 'ehal'], [[52.6, 53.45, 2.3, { id: 'emosdo', to: -1, hinge: 0, name: 'mosdóajtó', off: -0.05 }]]); D('z', 75.9, 55.5, 60.7, ['evas', 'ehal'], [[56.9, 58.4, 2.5, { id: 'evasut', double: true, glass: true, to: -1, name: 'vasútszoba ajtaja', off: -0.05 }]]);
  D('z', 80.7, 51.6, 55.5, ['ehal', 'eolt']); D('z', 80.7, 55.5, 60.7, ['ehal', 'eki'], [[57.0, 58.3, 2.5, { id: 'ekonyvtar', double: true, glass: true, to: 1, name: 'könyvtárajtó', off: 0.05 }]]); D('z', 85.0, 51.6, 55.5, ['eolt', 'efur'], [[53.1, 53.95, 2.3, { id: 'efurdo', to: 1, hinge: 1, name: 'fürdőajtó', off: 0.05 }]]); D('z', 85.8, 55.5, 60.7, ['eki', 'emuh'], [[57.2, 58.1, 2.35, { id: 'emuhely', to: 1, hinge: 0, glass: true, name: 'műhelyajtó', off: 0.05 }]]);
  D('x', 55.5, 66, 73.0, ['ekon', 'evas'], [[71.75, 72.6, 2.3, { id: 'ekonyha2', to: -1, hinge: 1, name: 'konyha hátsó ajtaja', off: -0.05 }]]); D('x', 55.5, 73.0, 75.9, ['emos', 'evas']); D('x', 55.5, 80.7, 85.0, ['eolt', 'eki']); D('x', 55.5, 85.0, 85.8, ['efur', 'eki']); D('x', 55.5, 85.8, 90, ['efur', 'emuh']);
  // ---- floors, ceilings, thresholds
  const zt = ST.z0 + (ST.n - 1) * ST.t, well = [ST.x0, ST.w, ST.x1, zt], q4 = (g, [a, b, c, d], y, col, up) => (up ? g.quad([a, y, d], [c, y, d], [c, y, b], [a, y, b], col) : g.quad([a, y, b], [c, y, b], [c, y, d], [a, y, d], col)), CE = { c: '#f0eadc', s: 'plaster' };
  for (const r of ROOMS70) { const g = B[r.lvl].to().frame(); for (const q of minus(r.r, r.id === 'ehal' ? [well] : [])) { q4(g, q, r.y0, r.floor, true); surface(...q, r.y0, r.id); } for (const q of minus(r.r, r.id === 'ekap' ? [well] : [])) q4(g, q, r.y1, CE, false); }
  for (const h of openings.slice(i0)) { if (Math.abs(h.y0 - Y1) > 0.03) continue; const m0 = h.c - h.t / 2, m1 = h.c + h.t / 2, q = h.axis === 'x' ? [h.a0, m0, h.a1, m1] : [m0, h.a0, m1, h.a1]; surface(...q, Y1, 'sill'); q4(b1.to().frame(), h.axis === 'x' ? [h.a0, m0 - 0.006, h.a1, m1 + 0.006] : [m0 - 0.006, h.a0, m1 + 0.006, h.a1], Y1 + 0.002, MAHD, true); }
  { const Q = (p, q) => b1.to().frame().quad([q[0], CEIL.r0, q[1]], [p[0], CEIL.r0, p[1]], [p[0], Y1, p[1]], [q[0], Y1, q[1]], TRAV), [a, z0, c, z1] = well; Q([c, z0], [a, z0]); Q([a, z1], [c, z1]); Q([c, z1], [c, z0]); Q([a, z0], [a, z1]); }
  for (const r of ROOMS70) { if (r.id === 'ekap') continue; const tiled = /emos|efur/.test(r.id), k = r.id === 'ekon'; if (tiled || k) tiles(b1, r, k ? 1.5 : 1.35); else wains(b1, r, r.id === 'eki' || r.id === 'evas' ? { col: GRN, fld: GRN } : r.id === 'eetk' ? { H: 1.02 } : {}); cornice(b1, r, r.id === 'eki' || r.id === 'evas' ? BR : GRN); }
  // ---- gateway: stone dado, ceiling beams, runner
  { const r = byId.ekap, g = B.r0.to(), MAR = { c: '#3f5a4c', s: 'travertine' }; for (const s of sidesOf(r)) { if (s.axis === 'x') continue; const rgt = s.c > 78, L = rgt ? [[60.3 - 60.3, 60.3 - zt]] : [[0, s.L]]; g.frame(s.T); for (const [a0, e0] of rgt ? [[s.u(ST.z0), s.u(ZI)], [s.u(60.3), s.u(zt)]].map((q) => q.sort((p, q2) => p - q2)) : L) { g.box(a0, 0, 0, e0, 0.16, 0.03, MAHD, 'kb'); g.box(a0, 0.16, 0, e0, 1.24, 0.015, MAR, 'kb'); g.box(a0, 1.24, 0, e0, 1.31, 0.035, TRAV, 'k'); g.box(a0, 1.17, 0.015, e0, 1.185, 0.019, BR, 'k'); } run(g, [[0, -0.22], [0.04, -0.22], [0.06, -0.12], [0.16, -0.05], [0.16, 0]], 0, s.L, 4.6, CRM); }
    q4(g.frame(), [80.6 - 0.16, ST.w, 80.6, zt], 4.6, CRM, true); // top of the cornice where the stairs pass it
    for (const z of [47.0, 50.2]) g.frame().box(76.0, 4.34, z - 0.15, 80.6, 4.6, z + 0.15, CRM, 'tlr'); }
  // ---- the flight: travertine, a green runner under brass rods, closed below
  { const { x0, x1, z0, n, t } = ST, h = Y1 / n, g = B.r0.to().frame(), RUN = { c: '#2f5344', s: 'fabric' }, EDG = { c: '#b9935a', s: 'fabric' }, xa = x0 + 0.28, xb = x1 - 0.22, w = byId.ekap.wall; climb(ST, 0, Y1);
    for (let i = 0; i < n - 1; i++) { const a = z0 + i * t, y = (i + 1) * h; g.box(x0, i ? y - h : 0, a, x1, y, a + t, TRAV, 'brf'); g.box(x0 - 0.02, y - 0.035, a - 0.025, x1, y + 0.0004, a + t, TRAV, 'rf'); block(x0, 0, a, x1, y - 0.01, a + t, 'lépcső'); for (const [p, q, c, e] of [[xa, xb, EDG, 0], [xa + 0.06, xb - 0.06, RUN, 0.0015]]) { const f = a - 0.031 - e, o = y + 0.006 + e; g.quad([p, o, a + t - 0.031 - e], [q, o, a + t - 0.031 - e], [q, o, f], [p, o, f], c); g.quad([q, y - h + 0.006, f], [p, y - h + 0.006, f], [p, o, f], [q, o, f], c); } g.tube([xa - 0.04, y + 0.014, a + t - 0.045], [xb + 0.04, y + 0.014, a + t - 0.045], 0.007, 0.007, BR, 5);
      g.quad([x0, 0, a], [x0, 0, a + t], [x0, y - h + 0.001, a + t], [x0, y - h + 0.001, a], i ? w : TRAV); }
    { const f = zt - 0.031, y = Y1 + 0.006; g.quad([xa, y - h, f], [xa, y, f], [xb, y, f], [xb, y - h, f], EDG); }
    g.quad([x1, 0, zt], [x0, 0, zt], [x0, Y1 - h, zt], [x1, Y1 - h, zt], w); g.quad([x0, 0, zt], [x1, 0, zt], [x1, Y1 - h, zt], [x0, Y1 - h, zt], w); g.box(x0, Y1 - h, zt - 0.002, x1, Y1 - 0.001, zt + 0.02, TRAV, 't');
    const yf = (z) => ((z - z0) / t + 0.5) * h, xr = x0 + 0.05; balSlope(B.r0, xr, zt - 0.03, z0 + 0.09, yf); post(B.r0, xr, z0 + 0.09, h, 1.12); post(b1, x0 - 0.02, zt, Y1, 1.08, -0.4); bal(b1, x0 - 0.045, ST.w - 0.045, x0 - 0.045, zt - 0.045, Y1); bal(b1, x0 - 0.045, ST.w - 0.045, x1, ST.w - 0.045, Y1); post(b1, x0 - 0.045, ST.w - 0.045, Y1, 1.08); }
}
/** white tiles with a green line, cut round doors */
function tiles(b, r, H) { const g = b.to(), y = r.y0; for (const s of sidesOf(r)) { g.frame(s.T); for (const [a, e] of s.free) { g.box(a, y, 0, e, y + H, 0.0133, WHT, 'kb'); g.box(a, y, 0.0133, e, y + 0.1, 0.02, GRN, 'kb'); g.box(a, y + H, 0, e, y + H + 0.035, 0.022, GRN, 'kb'); } } }
/** carriage gate: mahogany with raised fields and brass, an iron fan above; opens inwards (+z) */
function gate70(b, door, x, r, ys) {
  const c = W('#5a3322'), f0 = W('#653a27'), IR = { c: '#22261f', s: 'metal' }, z = OPP + 0.4, T = at(x, 0, z, PI), g = b.to().frame(T), H = ys - 0.1; g.box(-r, H, 0, r, ys + 0.06, 0.16, c); const A = Array.from({ length: 13 }, (_, i) => { const t = PI * (1 - i / 12); return [Math.cos(t) * (r - 0.02), ys + Math.sin(t) * (r - 0.02)]; });
  for (let i = 1; i < 12; i++) g.tube([0, ys + 0.06, 0.06], [A[i][0], A[i][1], 0.06], 0.014, 0.014, IR, 5); for (const q of [0.42, 0.7]) for (let i = 0; i < 12; i++) g.tube([A[i][0] * q, ys + 0.05 + (A[i][1] - ys) * q, 0.06], [A[i + 1][0] * q, ys + 0.05 + (A[i + 1][1] - ys) * q, 0.06], 0.012, 0.012, IR, 5);
  // a spoked wheel in the middle of the fan
  { const R = 0.3, y = ys + 0.4, P = (k, q) => [Math.cos(k * PI / 8) * q, y + Math.sin(k * PI / 8) * q, 0.075]; for (let k = 0; k < 16; k++) { g.tube(P(k, R), P(k + 1, R), 0.018, 0.018, BR, 6); if (k % 2) g.tube(P(k, 0.05), P(k, R), 0.009, 0.009, BR, 5); } g.tube([0, y, 0.05], [0, y, 0.1], 0.055, 0.05, BR, 12); }
  for (let i = 0; i < 12; i++) b.to('glass').frame(T).tri([0, ys + 0.05, 0.03], [A[i + 1][0], A[i + 1][1], 0.03], [A[i][0], A[i][1], 0.03], '#dfeaec');
  const leaf = (bb, dir, w, h) => { const G = bb.to().frame(), Q = (a, q, y0, y1, z0, z1, col = c) => G.box(dir > 0 ? a : -q, y0, z0, dir > 0 ? q : -a, y1, z1, col); Q(0, w, 0, h, -0.035, 0.035); for (const s of [-1, 1]) { const f = (d0, d1) => (s > 0 ? [0.035 + d0, 0.035 + d1] : [-0.035 - d1, -0.035 - d0]); for (const [y0, y1] of [[0.16, 0.86], [1.0, 1.98], [2.1, h - 0.12]]) { Q(0.12, w - 0.12, y0, y1, ...f(0, 0.02), f0); Q(0.2, w - 0.2, y0 + 0.08, y1 - 0.08, ...f(0.02, 0.045), f0); } Q(0.02, w - 0.02, 0.0, 0.11, ...f(0, 0.004), BR); const hx = w - 0.055; Q(hx - 0.022, hx + 0.022, 1.0, 1.26, ...f(0, 0.01), BR); const px = dir * hx; G.tube([px, 1.14, s * 0.045], [px, 1.14, s * 0.1], 0.012, 0.012, BR, 6); G.tube([px, 1.14, s * 0.095], [px - dir * 0.13, 1.13, s * 0.095], 0.011, 0.009, BR, 6); } };
  door('ekapu', 'out70', 'x', z + 0.02, 0.1, ho(x - r + 0.005, x + r - 0.005, 0, H), { double: true, to: 1, name: 'kapu', frame: false, build: leaf, thick: 0.1, max: 1.5 }); surface(x - r, OPP - 0.05, x + r, OPP + 0.62, 0, 'sill'); doorstep(b, x, r, 1);
}
