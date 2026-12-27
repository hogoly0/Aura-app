// No. 68., across the road, corner of Vörösmarty utca: the home of a celebrated chef. k0: gateway hall with the stone stairs; k1: gallery, dining room for twelve, show kitchen,
// salon with the cookbook library, wine room behind glass, pantry, bedroom, dressing room, marble bath. Rooms, walls, windows, stairs are here; everything loose in h68f.js, h68c.js and h68r.js.
import { archWall, building } from './facade.js';
import { HOUSES } from './city.js';
import { at, block, surface, minus, Y, CEIL, OPP } from './kit.js';
import { pane64, trim64, ho } from './h64k.js';
import { gate } from './h64.js';

export const PI = Math.PI, HP = PI / 2, ZI = OPP + 0.6, XW = 46.6, XE = 65.6, V1 = 4.8, WARM = '#ffd7a2', SOFT = '#ffe6c8';
export const AX = Array.from({ length: 6 }, (_, k) => 66 - (20 / 6) * (k + 0.5)), AZ = Array.from({ length: 8 }, (_, k) => OPP + 3.25 * (k + 0.5)); // window axes: 64.33 61.0 57.67 54.33 51.0 47.67; side street 46.83 50.08 53.33 56.58
export const ST = { a: 54.2, b: 55.8, c: 58.2, d: 59.8, z0: 54.91, n: 15, t: 0.285 }, ZL = ST.z0 + (ST.n - 1) * ST.t; // two flights with an open well between b and c, landing from ZL on
export const HATCH = { z0: 47.5, z1: 49.9, y0: 1.02, y1: 2.12 }, GX = AX[2];
const pl = (c) => ({ c, s: 'plaster' }), dm = (c) => ({ c, s: 'plain', m: 'damask' }), wp = (c) => ({ c, s: 'plain', m: 'wallp' });
export const CREAM = { c: '#e9e2d2', s: 'plain' }, LIME = { c: '#ddd2be', s: 'plaster' }, HERR = { c: '#a0764e', s: 'plain', m: 'parquet' }, PARK = { c: '#8f6646', s: 'plain', m: 'parquet' }, CEILW = { c: '#efe8da', s: 'plaster' }, STONE = { c: '#cfc5b3', s: 'concrete' }, BRASS = { c: '#b8935a', s: 'metal' }, STEP = { c: '#d9d0c0', s: 'travertine' }, BRONZE = { c: '#4a3a2a', s: 'metal' }, IRON = { c: '#2b2a26', s: 'metal' }, WAL = { c: '#5e3f2a', s: 'wood' };
const MARB = { c: '#dcd3c4', s: 'plain', m: 'marble' }, BATH = { c: '#dfd6c8', s: 'plain', m: 'marble' };
const R = (id, name, lvl, r, o) => ({ id, name, home: 'h68', lvl, lvls: [+lvl[1]], r, modern: false, ...o });
export const ROOMS68 = [
  R('ckap', 'kapualj és kőlépcső', 'k0', [54.2, 45.8, 59.8, 60.3], { floor: MARB, wall: pl('#d6c9ae'), lamps: [[57.0, 3.0, 48.2, 2.2, WARM], [57.0, 3.0, 52.4, 1.8, WARM], [57.0, 5.6, 56.8, 1.8, WARM], [59.0, 1.6, 57.8, 0.7, WARM]], at: [57.67, 46.9, PI], always: true }),
  R('cgal', 'galéria', 'k1', [54.2, 52.5, 59.8, 60.3], { floor: MARB, wall: pl('#d6c9ae'), lamps: [[57.0, 3.0, 53.7, 1.5, WARM], [57.0, 2.2, 56.8, 1.6, WARM], [55.0, 1.7, 53.0, 0.5, WARM]], at: [57.4, 54.2, 0.4], always: true }),
  R('cebe', 'ebédlő tizenkét személyre', 'k1', [52.8, 45.8, 59.2, 52.3], { floor: HERR, wall: pl('#c9cdb8'), lamps: [[56.0, 2.3, 49.0, 2.2, WARM], [53.9, 1.6, 51.9, 0.7, WARM], [58.1, 1.6, 51.9, 0.7, WARM]], day: [[56, 2.2, 47.2, 2.5, '#dfe8f2']], at: [56.0, 51.6, 0.35] }),
  R('ckon', 'bemutatókonyha', 'k1', [59.4, 45.8, XE, 52.3], { floor: { c: '#d8cdb6', s: 'plain', m: 'checker' }, wall: pl('#ddd5c4'), lamps: [[62.2, 2.4, 48.2, 1.9, WARM], [62.2, 2.4, 50.4, 1.6, WARM], [64.9, 1.75, 48.8, 1.0, WARM]], day: [[62.6, 2.2, 47.2, 2.4, '#dfe8f2']], at: [60.1, 51.6, -0.6] }),
  R('cszal', 'szalon és szakácskönyvtár', 'k1', [XW, 45.8, 52.6, 52.3], { floor: HERR, wall: dm('#7f8a70'), lamps: [[49.6, 2.8, 49.0, 2.2, WARM], [47.2, 1.5, 51.6, 0.8, WARM], [49.6, 0.8, 51.6, 0.7, '#ffa860']], day: [[48.6, 2.2, 47.4, 2.5, '#dfe8f2']], at: [51.9, 46.9, PI - 0.7] }),
  R('cbor', 'borszoba üvegfal mögött', 'k1', [60.0, 52.5, 63.2, 60.3], { floor: { c: '#a3937c', s: 'plain', m: 'slabs' }, wall: pl('#8a7462'), lamps: [[61.6, 2.6, 54.0, 1.6, WARM], [61.6, 2.2, 57.6, 2.0, WARM], [61.6, 1.2, 59.6, 0.6, '#ffb070']], at: [61.0, 53.2, PI], always: true }),
  R('ckam', 'éléskamra gurulós létrával', 'k1', [63.4, 52.5, XE, 58.4], { floor: { c: '#b98f62', s: 'plain', m: 'boards' }, wall: pl('#dcd4c2'), lamps: [[64.3, 3.0, 54.0, 1.4, WARM], [64.3, 3.0, 56.8, 1.4, WARM]], at: [64.25, 53.1, PI], always: true }),
  R('chal', 'hálószoba', 'k1', [XW, 52.5, 51.2, 57.6], { floor: HERR, wall: wp('#a9b0a0'), lamps: [[48.9, 2.8, 55.0, 1.8, WARM], [50.8, 1.1, 52.9, 0.6, WARM], [50.8, 1.1, 55.5, 0.6, WARM]], day: [[47.8, 2.1, 55, 2.2, '#dfe8f2']], at: [48.6, 56.2, -0.5] }),
  R('cgar', 'öltöző', 'k1', [51.4, 52.5, 54.0, 57.6], { floor: PARK, wall: pl('#d3c5ae'), lamps: [[52.7, 3.0, 54.0, 1.4, SOFT], [52.7, 3.0, 56.4, 1.3, SOFT]], at: [52.6, 56.9, 0] }),
  R('cfur', 'márványfürdő', 'k1', [XW, 57.8, 54.0, 60.3], { floor: BATH, wall: BATH, lamps: [[48.0, 3.0, 59.0, 1.5, SOFT], [50.6, 2.2, 59.6, 1.0, SOFT], [52.8, 3.0, 59.0, 1.3, SOFT]], at: [52.4, 58.5, HP] }),
];
export const OUT68 = { chaz: ['A séf házának kapuja (68.)', GX, 42.4, PI, 0], cerk: ['Reggelizőerkély az ebédlőből', 56.0, 44.72, 0, 4.92] };
const by = Object.fromEntries(ROOMS68.map((r) => [r.id, r]));

export function shell68({ B, wall, door, casing, dressRoom, openings }) {
  const O = B.out68, i0 = openings.length, H = HOUSES.find((h) => h.id === '68');
  building(O, H.pts, { ...H.S, open: (s, k, i) => (i === 0 ? s === 1 || (s === 0 && k === 2) : i === 1 && s === 1 && k < 4) }, { depth: 15.5 });
  // ---- solid masses: the shops beside the gateway, the closed storeys above
  { const [x0, z0, x1, z1] = by.ckap.r; block(x1, -1, OPP, 66, 4.75, OPP + 15.5, 'haz'); block(46, -1, OPP, x0, 4.75, OPP + 15.5, 'haz'); block(x0, -1, z1, x1, 4.75, OPP + 15.5, 'haz'); block(46, 8.92, OPP, 66, 17.6, OPP + 15.5, 'haz'); block(x0, 0, OPP, GX - 1.3, 4.75, ZI, 'wall'); block(GX + 1.3, 0, OPP, x1, 4.75, ZI, 'wall'); block(x0, 3.3, OPP, x1, 4.75, ZI, 'wall');
    archWall(B.k0.to().frame(at(0, 0, ZI, 0)), x0, x1, 0, CEIL.k0, GX, 1.3, 2.95, 0.001, by.ckap.wall, STONE); wall('k0', 'z', x0 - 0.2, 0.4, z0, z1, 0, V1, [null, 'ckap']); wall('k0', 'z', x1 + 0.2, 0.4, z0, z1, 0, V1, ['ckap', null]); wall('k0', 'x', z1 + 0.2, 0.4, x0, x1, 0, V1, ['ckap', null]); }
  gate(O, door, GX, 1.3, 2.95, { id: 'cgate', name: 'a séf kapuja', col: '#33463c', b1: '#3a5044', b2: '#2f4238', smart: false });
  // ---- outer walls and windows of the bel étage; French doors on the balcony
  const L = 'k1', TOP = 9.0, win = (c) => ho(c - 0.65, c + 0.65, 5.75, 8.15), bal = (k) => k === 2 || k === 3, HX = AX.map((x, k) => (bal(k) ? { ...win(x), y0: 4.92 } : win(x))), HZ = AZ.slice(0, 4).map(win);
  for (const [a, e, id] of [[46, 52.7, 'cszal'], [52.7, 59.3, 'cebe'], [59.3, 66, 'ckon']]) wall(L, 'x', OPP + 0.3, 0.6, a, e, V1, TOP, [null, id], HX.filter((h) => h.a0 > a && h.a1 < e));
  for (const [a, e, id] of [[OPP, 52.4, 'cszal'], [52.4, 57.7, 'chal'], [57.7, 60.7, 'cfur']]) wall(L, 'z', 46.3, 0.6, a, e, V1, TOP, [null, id], HZ.filter((h) => h.a0 > a && h.a1 < e));
  HX.forEach((h, k) => { if (bal(k)) { casing(L, 'x', OPP + 0.3, 0.6, h, { w: 0.09, head: false, col: CREAM }); door(`cerkely${k}`, L, 'x', OPP + 0.3, 0.6, h, { double: true, glass: true, to: 1, col: CREAM, gap: 0.0015, name: 'erkélyajtó', off: 0.2, frame: false }); surface(h.a0, OPP - 0.05, h.a1, ZI + 0.02, 4.918, 'sill'); B[L].to().frame().box(h.a0, 4.79, OPP, h.a1, 4.918, ZI, STONE, 'kf'); } else { pane64(O, B[L], at(66, 0, OPP, PI), 66 - h.a1, 66 - h.a0, h.y0, h.y1, 0.6, CREAM, CREAM); trim64(B[L], at(0, 0, ZI, 0), h.a0, h.a1, h, V1, CREAM, CREAM); } });
  for (const h of HZ) { pane64(O, B[L], at(46, 0, 0, -HP), h.a0, h.a1, h.y0, h.y1, 0.6, CREAM, CREAM); trim64(B[L], at(XW, 0, 0, HP), -h.a1, -h.a0, h, V1, CREAM, CREAM); }
  { const a = AX[3] - 1.5, e = AX[2] + 1.5; surface(a, 44.36, e, ZI, 4.915, 'erkély'); block(a - 0.22, 4.7, 44.15, e + 0.22, 6.0, 44.4, 'rail'); block(a - 0.22, 4.7, 44.15, a + 0.08, 6.0, OPP, 'rail'); block(e - 0.08, 4.7, 44.15, e + 0.22, 6.0, OPP, 'rail'); }
  for (const [a, e, id] of [[OPP, 52.4, 'ckon'], [52.4, 58.5, 'ckam'], [58.5, 60.7, null]]) wall(L, 'z', 65.8, 0.4, a, e, V1, TOP, [id, null]); for (const [a, e, id] of [[46, 54.1, 'cfur'], [54.1, 59.9, 'cgal'], [59.9, 63.3, 'cbor'], [63.3, 66, null]]) wall(L, 'x', 60.5, 0.4, a, e, V1, TOP, [id, null]);
  // ---- inner walls
  const D = (axis, c, a, e, sides, hs = []) => { const Q = hs.map((q) => ho(q[0], q[1], V1 + (q[3]?.lift || 0), V1 + q[2])); wall(L, axis, c, 0.2, a, e, V1, TOP, sides, Q); hs.forEach((q, i) => { const o = q[3] || {}; casing(L, axis, c, 0.2, Q[i], { col: o.trim || CREAM, head: !!o.head, w: o.w || 0.1 }); if (o.id) door(o.id, L, axis, c, 0.2, Q[i], { col: CREAM, frame: false, ...o }); }); };
  const VIT = { trim: BRONZE, w: 0.05 };
  D('x', 52.4, 46, 51.3, ['cszal', 'chal']); D('x', 52.4, 51.3, 52.7, ['cszal', 'cgar']); D('x', 52.4, 52.7, 54.1, ['cebe', 'cgar']); D('x', 52.4, 54.1, 59.3, ['cebe', 'cgal'], [[55.2, 56.8, 2.7, { id: 'cebedlo', double: true, glass: true, to: 1, head: true, name: 'az ebédlő szárnyas ajtaja' }]]); D('x', 52.4, 59.3, 59.9, ['ckon', 'cgal']);
  D('x', 52.4, 59.9, 63.3, ['ckon', 'cbor'], [[60.35, 62.15, 2.6, VIT]]); D('x', 52.4, 63.3, 66, ['ckon', 'ckam'], [[63.75, 64.65, 2.2, { id: 'ckamra', to: 1, hinge: 0, glass: true, name: 'a kamra ajtaja' }]]);
  D('z', 52.7, OPP, 52.4, ['cszal', 'cebe'], [[48.2, 49.9, 2.8, { id: 'cszalon', double: true, glass: true, to: -1, head: true, name: 'a szalon üvegajtaja' }]]); D('z', 59.3, OPP, 52.4, ['cebe', 'ckon'], [[HATCH.z0, HATCH.z1, HATCH.y1, { lift: HATCH.y0, trim: WAL, w: 0.07 }], [50.75, 51.75, 2.3, { trim: CREAM, head: true }]]);
  D('z', 54.1, 52.4, 57.7, ['cgar', 'cgal'], [[53.1, 54.0, 2.2, { id: 'coltozo', to: -1, hinge: 0, name: 'az öltöző ajtaja' }]]); D('z', 54.1, 57.7, 60.7, ['cfur', 'cgal']); D('z', 59.9, 52.4, 60.7, ['cgal', 'cbor'], [[52.62, 53.62, 2.6, VIT], [53.74, 54.66, 2.6, { ...VIT, id: 'cborajto', to: 1, hinge: 1, glass: true, col: BRONZE, name: 'a borszoba üvegajtaja', build: glassLeaf }]]);
  D('z', 51.3, 52.4, 57.7, ['chal', 'cgar'], [[56.25, 57.15, 2.2, { id: 'chalo', to: 1, hinge: 1, name: 'a háló ajtaja' }]]); D('x', 57.7, 46, 51.3, ['chal', 'cfur']); D('x', 57.7, 51.3, 54.1, ['cgar', 'cfur'], [[52.25, 53.1, 2.2, { id: 'cfurdo', to: -1, hinge: 1, name: 'a fürdő ajtaja' }]]); D('z', 63.3, 52.4, 58.5, ['cbor', 'ckam']); D('z', 63.3, 58.5, 60.7, ['cbor', null]); D('x', 58.5, 63.3, 66, ['ckam', null]);
  // fixed glass of the wine room, bronze bars
  for (const [T, u0, u1, box] of [[at(59.9, V1, 0, HP), -53.62, -52.62, [59.85, 52.62, 59.95, 53.62]], [at(0, V1, 52.4, 0), 60.35, 62.15, [60.35, 52.35, 62.15, 52.45]]]) { const g = B[L].to().frame(T), G = B[L].to('glass').frame(T), k = 0.035, n = Math.round((u1 - u0) / 0.6), w = (u1 - u0) / n; for (let i = 0; i <= n; i++) { const u = Math.max(u0, Math.min(u1 - k, u0 + i * w - k / 2)); g.box(u, 0.004, -0.02, u + k, 2.588, 0.02, BRONZE); if (i < n) { const a = Math.max(u0, u0 + i * w - k / 2) + k, e = Math.min(u1 - k, u0 + (i + 1) * w - k / 2); g.box(a, 0.004, -0.018, e, 0.06, 0.018, BRONZE, 'lr'); g.box(a, 2.55, -0.018, e, 2.588, 0.018, BRONZE, 'lr'); g.box(a, 2.0, -0.012, e, 2.02, 0.012, BRONZE, 'lr'); G.box(a, 0.06, -0.004, e, 2.55, 0.004, '#dfeaec'); } } block(box[0], V1, box[1], box[2], V1 + 2.6, box[3], 'üvegfal'); }
  // ---- floors, ceilings, thresholds
  const q4 = (g, [a, b, c, d], y, col, up) => (up ? g.quad([a, y, d], [c, y, d], [c, y, b], [a, y, b], col) : g.quad([a, y, b], [c, y, b], [c, y, d], [a, y, d], col)), WELL = [ST.a, ST.z0, ST.d, 60.3];
  for (const r of ROOMS68) { const g = B[r.lvl].to().frame(); for (const q of r.id === 'cgal' ? minus(r.r, [WELL]) : [r.r]) { q4(g, q, r.y0, r.floor, true); surface(...q, r.y0, r.id); } for (const q of r.id === 'ckap' ? minus(r.r, [WELL]) : [r.r]) q4(g, q, r.y1, CEILW, false); }
  for (const h of openings.slice(i0)) { const l = ['k0', 'k1'].find((k) => Math.abs(Y[k] - h.y0) < 0.03); if (!l) continue; const m0 = h.c - h.t / 2, m1 = h.c + h.t / 2, q = h.axis === 'x' ? [h.a0, m0, h.a1, m1] : [m0, h.a0, m1, h.a1]; surface(...q, Y[l], 'sill'); q4(B[l].to().frame(), h.axis === 'x' ? [h.a0, m0 - 0.006, h.a1, m1 + 0.006] : [m0 - 0.006, h.a0, m1 + 0.006, h.a1], Y[l] + 0.003, WAL, true); }
  for (const r of ROOMS68) if (!/ckap|cgal|cbor|cfur/.test(r.id)) dressRoom(r, CREAM);
  stairs(B); trimHall(B);
}
/** bronze framed glass leaf with a long vertical pull */
function glassLeaf(b, dir, w, H) { const g = b.to().frame(), S = (a, q, y0, y1, d, c, k = 'solid') => b.to(k).frame().box(dir > 0 ? a : -q, y0, -d, dir > 0 ? q : -a, y1, d, c), t = 0.018, k = 0.04; S(0, k, 0, H, t, BRONZE); S(w - k, w, 0, H, t, BRONZE); S(k, w - k, 0, k, t, BRONZE); S(k, w - k, H - k, H, t, BRONZE); S(k, w - k, k, H - k, 0.004, '#dfeaec', 'glass'); for (const s of [-1, 1]) { const x = dir * (w - 0.09); g.tube([x, 0.85, s * 0.055], [x, 1.55, s * 0.055], 0.012, 0.012, BRASS, 8); for (const y of [0.95, 1.45]) { g.tube([x, y, s * 0.004], [x, y, s * 0.055], 0.008, 0.008, BRASS, 6); } } }
/** two flights of limestone round an open well, moss green runner under brass rods; the undersides, edges and the slab above are all closed */
function stairs(B) {
  const { a, b, c, d, z0, n, t } = ST, RUN = { c: '#4d5b45', s: 'boucle' }, EDGE = { c: '#c2a052', s: 'boucle' }, h = V1 / (2 * n), yl = n * h, g = B.k0.to().frame(), k = 0.5, FL = { c: '#dcd3c4', s: 'plain', m: 'marble' };
  const flight = (x0, x1, up, y0, solid) => { const zs = up > 0 ? z0 : ZL, m = (x0 + x1) / 2, th = 0.24, Z = (i) => zs + up * i * t, S = (z) => ((z - zs) * up) / t, yf = (i) => y0 + (i + 1) * h, soff = (i) => (solid ? y0 : y0 + i * h - th);
    const front = (u0, u1, v0, v1, z, col) => (up > 0 ? g.quad([u1, v0, z], [u0, v0, z], [u0, v1, z], [u1, v1, z], col) : g.quad([u0, v0, z], [u1, v0, z], [u1, v1, z], [u0, v1, z], col)), flat = (u0, u1, y, p, q, col) => g.quad([u0, y, Math.max(p, q)], [u1, y, Math.max(p, q)], [u1, y, Math.min(p, q)], [u0, y, Math.min(p, q)], col);
    surface(x0, z0, x1, ZL, (x, z) => y0 + Math.min(n, Math.max(0, S(z) + 1)) * h, 'lépcső');
    for (let i = 0; i < n; i++) { const p = Z(i), q = Z(i + 1), y = yf(i), last = i === n - 1, nose = p - up * (last ? 0 : 0.02); front(x0, x1, y - h, last ? y : y - 0.035, p, STEP); if (!last) { block(x0, solid ? y0 : y - 0.3, Math.min(p, q), x1, y - 0.01, Math.max(p, q), 'lépcső'); flat(x0, x1, y, nose, q, STEP); front(x0, x1, y - 0.035, y, nose, STEP); g.quad([x0, y - 0.035, Math.min(p, nose)], [x1, y - 0.035, Math.min(p, nose)], [x1, y - 0.035, Math.max(p, nose)], [x0, y - 0.035, Math.max(p, nose)], STEP); }
      for (const [u, col, e] of [[k, EDGE, 0.003], [k - 0.05, RUN, 0.005]]) { const f = nose - up * e; if (!last) flat(m - u, m + u, y + e, f, q, col); front(m - u, m + u, y - h, y + e, f, col); } { const r = nose - up * 0.014; g.box(m - k - 0.05, y - h + 0.012, r - 0.007, m + k + 0.05, y - h + 0.026, r + 0.007, BRASS); }
      if (!last) for (const [x, s] of [[x0, -1], [x1, 1]]) { const Q = [[x, soff(i), p], [x, soff(i + 1), q], [x, y, q], [x, y, p]]; g.quad(...(s * up > 0 ? [Q[1], Q[0], Q[3], Q[2]] : Q), LIME); const N = [[x, y - 0.035, nose], [x, y - 0.035, p], [x, y, p], [x, y, nose]]; g.quad(...(s * up > 0 ? [N[1], N[0], N[3], N[2]] : N), STEP); } }
    if (!solid) { const c4 = [[x0, soff(0), Z(0)], [x1, soff(0), Z(0)], [x1, soff(n - 1), Z(n - 1)], [x0, soff(n - 1), Z(n - 1)]]; g.quad(...(up > 0 ? c4 : [c4[1], c4[0], c4[3], c4[2]]), LIME); }
    return (z) => y0 + (S(z) + 0.5) * h; };
  const W = flight(a, b, 1, 0, true), E = flight(c, d, -1, yl, false);
  g.quad([a, 0, ZL], [b, 0, ZL], [b, yl - 0.24, ZL], [a, yl - 0.24, ZL], LIME); // back of the solid flight, seen from under the landing
  g.quad([a, yl - 0.24, ZL], [d, yl - 0.24, ZL], [d, yl - 0.24, 60.3], [a, yl - 0.24, 60.3], LIME); g.quad([c, yl - 0.24, ZL], [b, yl - 0.24, ZL], [b, yl, ZL], [c, yl, ZL], LIME); g.box(b, yl - 0.09, ZL - 0.03, c, yl - 0.03, ZL, STONE, 'f'); g.box(b, yl - 0.24, ZL - 0.025, c, yl - 0.18, ZL, STONE, 'f');
  g.quad([a, yl, 60.3], [d, yl, 60.3], [d, yl, ZL], [a, yl, ZL], FL); surface(a, ZL - 0.01, d, 60.3, yl, 'pihenő'); block(a, yl - 0.24, ZL, d, yl - 0.02, 60.3, 'lépcső');
  for (const [x0, x1] of [[a, b], [c, d]]) { const m = (x0 + x1) / 2; for (const [u, col, e] of [[k, EDGE, 0.003], [k - 0.05, RUN, 0.005]]) g.quad([m - u, yl + e, ZL + 0.25 + (e > 0.004 ? 0 : 0.05)], [m + u, yl + e, ZL + 0.25 + (e > 0.004 ? 0 : 0.05)], [m + u, yl + e, ZL], [m - u, yl + e, ZL], col); }
  slopeRail(B.k0, b - 0.05, z0 + 0.04, ZL, W); slopeRail(B.k0, c + 0.05, ZL - 0.04, z0, E); flatRail(B.k0, b - 0.05, ZL + 0.03, c + 0.05, ZL + 0.03, yl); post(B.k0, b - 0.05, z0 - 0.02, 0, 1.12);
  // edge of the gallery slab, its railing
  const G = B.k1.to().frame(); G.quad([a, 4.4, z0], [c, 4.4, z0], [c, V1, z0], [a, V1, z0], LIME); G.box(a, V1 - 0.09, z0, c, V1 - 0.03, z0 + 0.03, STONE, 'k'); G.box(a, 4.4, z0, c, 4.47, z0 + 0.025, STONE, 'k'); G.quad([c, 4.4, z0], [d, 4.4, z0], [d, V1 - h, z0], [c, V1 - h, z0], LIME); block(a, 4.4, 52.5, d, V1 - 0.02, z0, 'födém'); flatRail(B.k1, a, z0 - 0.03, c + 0.05, z0 - 0.03, V1, true);
}
export function post(b, x, z, y, h = 1.0) { const g = b.to().frame(); g.box(x - 0.035, y, z - 0.035, x + 0.035, y + h, z + 0.035, IRON, 'b'); b.to('soft').frame().lathe([[0.045, y + h], [0.05, y + h + 0.02], [0.03, y + h + 0.035], [0.05, y + h + 0.07], [0.052, y + h + 0.1], [0.03, y + h + 0.135], [0.001, y + h + 0.145]], x, z, BRASS, 12); }
const collar = (b, x, y, z) => b.to('soft').frame().lathe([[0.008, y - 0.035], [0.02, y - 0.012], [0.02, y + 0.012], [0.008, y + 0.035]], x, z, BRASS, 7);
export function flatRail(b, x0, z0, x1, z1, y, wallEnd = false, H = 1.0) {
  const L = Math.hypot(x1 - x0, z1 - z0), g = b.to().frame(at(x0, y, z0, Math.atan2(-(z1 - z0), x1 - x0))), n = Math.max(2, Math.round(L / 0.12)); g.box(0, H, -0.028, L, H + 0.045, 0.028, BRASS); g.box(0, 0.07, -0.012, L, 0.095, 0.012, IRON); g.box(0, H - 0.16, -0.008, L, H - 0.145, 0.008, IRON); for (let i = 1; i < n; i++) { const x = (L * i) / n; g.box(x - 0.007, 0.095, -0.007, x + 0.007, H, 0.007, IRON, 'tb'); }
  for (let i = 2; i < n; i += 2) collar(b, x0 + ((x1 - x0) * i) / n, y + 0.52, z0 + ((z1 - z0) * i) / n); if (!wallEnd) post(b, x0, z0, y); else g.box(0, H - 0.03, -0.045, 0.012, H + 0.075, 0.045, BRASS, 'l'); post(b, x1, z1, y); block(Math.min(x0, x1) - 0.03, y - 0.1, Math.min(z0, z1) - 0.03, Math.max(x0, x1) + 0.03, y + 1.1, Math.max(z0, z1) + 0.03, 'korlát');
}
export function slopeRail(b, x, za, ze, yf) {
  const g = b.to().frame(), s = Math.sign(ze - za), L = Math.abs(ze - za), n = Math.round(L / 0.1425), H = 0.96, q = b.to('soft').frame(); q.tube([x, yf(za) + H, za], [x, yf(ze) + H, ze], 0.028, 0.028, BRASS, 8); g.tube([x, yf(za) + H - 0.16, za], [x, yf(ze) + H - 0.16, ze], 0.008, 0.008, IRON, 4);
  for (let i = 1; i < n; i++) { const z = za + (s * L * i) / n; g.box(x - 0.007, yf(z) - 0.09, z - 0.007, x + 0.007, yf(z) + H - 0.02, z + 0.007, IRON, 'tb'); if (i % 2 === 0) collar(b, x, yf(z) + 0.45, z); } const m = Math.round(L / 0.5); for (let i = 0; i < m; i++) { const p = za + (s * L * i) / m, r = za + (s * L * (i + 1)) / m; block(x - 0.02, Math.min(yf(p), yf(r)) - 0.1, Math.min(p, r), x + 0.02, Math.max(yf(p), yf(r)) + 0.95, Math.max(p, r), 'korlát'); }
}
/** stone dado, string courses and panels of the gateway hall and the gallery */
function trimHall(B) {
  const { a, d, z0 } = ST, [, Z0, , Z1] = by.ckap.r, DADO = { c: '#b9a88c', s: 'travertine' }, FOOT = { c: '#5d5348', s: 'travertine' }, g = B.k0.to(), G = B.k1.to(), yl = 2.4;
  const dado = (q, T, u0, u1, y) => { q.frame(T); q.box(u0, y + 0.006, 0, u1, y + 0.9, 0.012, DADO, 'kb'); q.box(u0, y + 0.9, 0, u1, y + 0.95, 0.03, STONE, 'k'); q.box(u0, y + 0.006, 0.012, u1, y + 0.16, 0.024, FOOT, 'kb'); }, frame = (q, T, u0, u1, y0, y1) => { q.frame(T); const w = 0.05; for (const [p, r, s, e] of [[u0, u1, y0, y0 + w], [u0, u1, y1 - w, y1], [u0, u0 + w, y0 + w, y1 - w], [u1 - w, u1, y0 + w, y1 - w]]) q.box(p, s, 0, r, e, 0.02, LIME, 'k'); }, course = (q, T, u0, u1, y) => { q.frame(T); q.box(u0, y, 0, u1, y + 0.18, 0.045, LIME, 'k'); q.box(u0, y + 0.1, 0.045, u1, y + 0.18, 0.075, LIME, 'k'); };
  const W = at(a, 0, 0, HP), E = at(d, 0, 0, -HP), S = at(0, 0, Z1, PI); dado(g, W, -z0 + 0.02, -Z0, 0); dado(g, E, Z0, Z1, 0); dado(g, S, -d, -a, yl); g.frame(S); g.box(-d, 0.006, 0, -a, 0.9, 0.012, DADO, 'kb'); g.box(-d, 0.9, 0, -a, 0.95, 0.03, STONE, 'k');
  for (const [u0, u1] of [[Z0 + 0.35, 48.6], [48.95, 51.75], [52.1, z0 - 0.3]]) { frame(g, E, u0, u1, 1.15, 3.7); frame(g, W, -u1, -u0, 1.15, 3.7); } course(g, W, -z0, -Z0, 4.2); course(g, E, Z0, z0, 4.2);
  // gallery: dado beside the doors, cornice all round
  dado(G, W, -z0, -54.12, V1); dado(G, W, -52.98, -52.5, V1); G.frame(at(0, 0, 52.5, 0)); for (const [p, q] of [[a, 55.08], [56.92, d]]) dado(G, at(0, 0, 52.5, 0), p, q, V1); const H = CEIL.k1; for (const [T, p, q] of [[W, -Z1, -52.5], [E, 52.5, Z1], [S, -d, -a], [at(0, 0, 52.5, 0), a, d]]) { G.frame(T); G.box(p, H - 0.2, 0, q, H - 0.08, 0.05, CREAM, 'k'); G.box(p, H - 0.08, 0, q, H, 0.12, CREAM, 'kt'); }
  // string course where the storeys meet in the open stairwell, panels above it
  course(G, W, -Z1, -z0 - 0.02, V1 - 0.16); course(G, S, -d, -a, V1 - 0.16); course(G, E, z0 + 0.75, Z1, V1 - 0.16); frame(G, S, -d + 0.5, -a - 0.5, V1 + 0.35, V1 + 3.4); frame(G, W, -Z1 + 0.4, -z0 - 0.5, V1 + 0.35, V1 + 3.4); frame(G, E, z0 + 0.9, Z1 - 0.4, V1 + 0.35, V1 + 3.4);
}
