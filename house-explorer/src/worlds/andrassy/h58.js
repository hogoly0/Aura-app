// No. 58., corner of the avenue: „Rózsalugas”, a renovated country-style home on the ground floor round its own garden. One storey (n0): gateway, entrance hall with cement tiles,
// living room with the fireplace, farmhouse kitchen, sewing and painting room, reading nook, pantry, bath, dressing room, flower room, bedroom. The wing along the side street is
// only 17.6 m long here, so the garden (z 55.6..71) gets the sun; garden walls and paths are drawn here, everything loose in h58f.js (rooms) and h58g.js (garden).
import { building, casement, run } from './facade.js';
import { HOUSES } from './city.js';
import { at, block, surface, pane, OPP } from './kit.js';
import { pane64, trim64, ho } from './h64k.js';
import { gate } from './h64.js';
import { sidesOf } from './house.js';

export const PI = Math.PI, HP = PI / 2, H = 3.5, ZI = OPP + 0.6, ZA = 55.6, XB = -78.4, WARM = '#ffdcb0', SOFT = '#ffe9cc', DAY = '#eef0e6';
const pl = (c) => ({ c, s: 'plaster' }), P = (c) => ({ c, s: 'plain' }), W = (c) => ({ c, s: 'wood' }), CO = (c) => ({ c, s: 'concrete' }), sprig = (c) => ({ c, s: 'plain', m: 'sprig' });
export const CREAM = P('#efe8d8'), SAGE = P('#97a58a'), GREEN = P('#5f7a62'), OAK = W('#b98f5e'), OAKD = W('#8f6a43'), RENDER = { c: '#ead9b4', s: 'plaster', m: 'render' }, STONE = CO('#d6cbb5'), TERRA = { c: '#b5653f', s: 'plain' };
const BOARD = { c: '#b98a57', s: 'plain', m: 'boards' }, FLAG = { c: '#cdbd9f', s: 'plain', m: 'slabs' }, CEMENT = { c: '#cdbd9c', s: 'plain', m: 'cement' }, SAKK = (c) => ({ c, s: 'plain', m: 'sakk' });
/** wn = height and colour of the panelling, beams = direction and places of the ceiling beams */
const R = (id, name, r, o) => ({ id, name, home: 'h58', lvl: 'n0', lvls: [0], r, ...o });
export const ROOMS58 = [
  R('npas', 'kapualj a kerthez', [-87.7, 45.8, -84.9, 55.2], { floor: FLAG, wall: pl('#eadfc8'), lamps: [[-86.3, 2.6, 48.2, 1.6, WARM], [-86.3, 2.6, 52.4, 1.6, WARM]], day: [[-86.3, 1.8, 54.2, 1.6, DAY]], at: [-86.3, 47.0, PI], always: true, wn: [1.0, GREEN], beams: ['x', [47.2, 49.4, 51.6, 53.8]] }),
  R('nelo', 'előszoba', [-84.7, 51.0, -81.9, 55.2], { floor: CEMENT, wall: sprig('#e9e0c8'), lamps: [[-83.3, 2.5, 53.0, 1.9, WARM], [-82.3, 1.4, 51.6, 0.6, WARM]], day: [[-83.3, 1.9, 54.6, 1.4, DAY]], at: [-83.9, 54.4, -0.5], wn: [1.0, SAGE] }),
  R('nnap', 'nappali a kandallóval', [-84.7, 45.8, -78.1, 50.8], { floor: BOARD, wall: sprig('#efe4cc'), lamps: [[-81.4, 2.6, 48.3, 2.2, WARM], [-80.85, 1.4, 46.55, 0.9, WARM]], day: [[-81.4, 2.0, 47.3, 2.4, DAY]], at: [-79.1, 49.9, 0.9], wn: [0.9, CREAM], beams: ['z', [-83.6, -82.13, -80.67, -79.2]] }),
  R('nkon', 'parasztkonyha', [-81.7, 51.0, -74.5, 55.2], { floor: FLAG, wall: pl('#f0e6d0'), lamps: [[-78.1, 1.9, 53.2, 1.5, WARM], [-80.6, 2.6, 52.6, 1.2, WARM], [-75.8, 2.6, 52.6, 1.5, WARM]], day: [[-80.0, 1.9, 54.0, 2.6, DAY]], at: [-81.0, 54.5, -0.9], beams: ['z', [-80.9, -79.3, -77.7, -76.1, -74.9]] }),
  R('nvar', 'varró- és festőszoba', [-77.9, 45.8, -71.4, 50.8], { floor: BOARD, wall: pl('#dfe3d2'), lamps: [[-74.6, 2.5, 48.3, 2.1, WARM], [-75.8, 1.2, 46.3, 0.7, WARM]], day: [[-74.6, 2.0, 47.2, 2.6, DAY]], at: [-76.9, 49.6, -0.6], wn: [0.9, CREAM], beams: ['z', [-76.8, -75.3, -73.8, -72.3]] }),
  R('nolv', 'olvasósarok', [-71.2, 45.8, -68.6, 50.8], { floor: BOARD, wall: sprig('#d3dbe0'), lamps: [[-69.9, 2.5, 48.6, 1.7, WARM], [-70.9, 1.4, 50.2, 0.7, WARM]], day: [[-69.7, 1.9, 46.8, 2.0, DAY]], at: [-70.75, 47.75, -0.4], wn: [0.9, CREAM] }),
  R('nfol', 'belső folyosó', [-74.3, 51.0, -72.7, 57.4], { floor: BOARD, wall: pl('#e9d9bd'), lamps: [[-73.5, 2.6, 52.6, 1.3, WARM], [-73.5, 2.6, 55.8, 1.3, WARM]], at: [-73.5, 51.6, PI], always: true, wn: [1.0, SAGE] }),
  R('nspa', 'kamra lekvárokkal', [-72.5, 51.0, -68.6, 55.2], { floor: SAKK('#b9714c'), wall: pl('#efe6d2'), lamps: [[-70.6, 2.5, 52.2, 1.4, WARM], [-70.6, 2.5, 54.2, 1.2, WARM]], day: [[-69.4, 1.9, 53.8, 1.1, DAY]], at: [-71.6, 53.9, -HP + 0.4] }),
  R('nfur', 'fürdőszoba', [-72.5, 55.4, -68.6, 59.4], { floor: SAKK('#8b9d86'), wall: sprig('#ece5d3'), lamps: [[-70.6, 2.6, 57.4, 1.7, SOFT], [-70.6, 1.7, 55.75, 0.8, WARM]], day: [[-69.4, 2.0, 57.4, 1.3, DAY]], at: [-71.8, 58.6, -0.7], wn: [1.15, CREAM] }),
  R('ngar', 'gardrób', [-72.5, 59.6, -68.6, 62.4], { floor: BOARD, wall: sprig('#ead9cf'), lamps: [[-70.6, 2.5, 61.0, 1.7, SOFT]], day: [[-69.4, 1.9, 61.0, 1.1, DAY]], at: [-71.9, 60.7, -HP] }),
  R('nvir', 'virágkamra', [-78.0, 55.4, -74.5, 57.4], { floor: SAKK('#a98d63'), wall: pl('#dde2cd'), lamps: [[-76.2, 2.5, 56.4, 1.6, WARM]], day: [[-77.3, 1.9, 56.4, 1.6, DAY]], at: [-75.4, 56.0, HP] }),
  R('nhal', 'hálószoba baldachinnal', [-78.0, 57.6, -72.7, 62.4], { floor: BOARD, wall: sprig('#ecdcd2'), lamps: [[-76.6, 2.6, 60.0, 1.5, WARM], [-77.2, 0.95, 62.1, 0.6, WARM], [-74.8, 0.95, 62.1, 0.6, WARM]], day: [[-77.1, 1.9, 60.0, 2.2, DAY]], at: [-77.2, 58.3, -2.2], wn: [0.9, CREAM], beams: ['z', [-77.2, -76.0, -74.8, -73.6]] }),
];
export const OUT58 = { nhaz: ['Rózsalugas, kapu az Andrássyra (58.)', -86.33, 42.4, PI, 0], nkert: ['Rózsalugas, a hátsó kert', -86.2, 58.4, -2.1, 0], nlug: ['Rózsalugas, a rózsaívek alatt', -80.0, 69.0, 0.2, 0] };
const by = Object.fromEntries(ROOMS58.map((r) => [r.id, r]));
/** windows on the avenue (by axis), on the side street (z), on the garden */
export const AX = Array.from({ length: 6 }, (_, k) => -68 - (20 / 6) * (k + 0.5)), SZ = Array.from({ length: 5 }, (_, k) => 62.8 - 3.52 * (k + 0.5));
const AW = AX.slice(0, 5).map((x) => ho(x - 0.7, x + 0.7, 1.0, 3.05)), SW = [0, 1, 2, 4].map((k) => ho(SZ[k] - 0.5, SZ[k] + 0.5, k === 4 ? 1.0 : 1.35, 3.05));
export const GA = { pas: ho(-87.35, -85.25, 0, 2.75), elo: ho(-83.85, -82.75, 1.0, 2.75), kon: ho(-81.0, -79.2, 0, 2.75) }, GB = { vir: ho(55.95, 56.85, 1.0, 2.75), hal: ho(59.2, 60.8, 1.0, 2.75) };

export function shell58({ B, wall, door, casing, openings }) {
  const O = B.out58, b = B.n0, i0 = openings.length, HS = HOUSES.find((h) => h.id === '58'), L = 'n0', T = 3.62;
  building(O, HS.pts, { ...HS.S, open: (s, k, i) => i === 1 && k === 5 && s === 0, low: (k, i) => (i === 1 && k < 5 ? { w: 1.4, y0: 1.0, y1: 3.05 } : i === 0 && k !== 3 ? { w: 1.0, y0: k === 4 ? 1.0 : 1.35, y1: 3.05 } : null), back: RENDER, pw: '#d9c49a' }, { depth: 10.4 });
  // ---- masses: everything above the flat, the gate pier walls
  block(-88, 3.55, OPP, -68, 17.6, ZA, 'haz'); block(XB, 3.55, ZA, -68, 17.6, 62.8, 'haz');
  { const p = by.npas.r; block(p[0], 0, OPP, AX[5] - 1.3, T, ZI, 'wall'); block(AX[5] + 1.3, 0, OPP, p[2], T, ZI, 'wall'); block(p[0], 3.3, OPP, p[2], T, ZI, 'wall'); archBack(b, p); }
  gate(O, door, AX[5], 1.3, 2.95, { id: 'nkapu', name: 'a Rózsalugas kapuja', col: '#4c6650', b1: '#587459', b2: '#506b52', smart: false });
  // ---- outer walls
  wall(L, 'z', -87.85, 0.3, ZI, 55.2, 0, T, [null, 'npas']);
  for (const [a, e, id, h] of [[-84.8, -78, 'nnap', [3, 4]], [-78, -71.3, 'nvar', [1, 2]], [-71.3, -68, 'nolv', [0]]]) wall(L, 'x', OPP + 0.3, 0.6, a, e, 0, T, [null, id], h.map((k) => AW[k]));
  for (const [a, e, id, h] of [[OPP, 50.9, 'nolv', 3], [50.9, 55.3, 'nspa', 2], [55.3, 59.5, 'nfur', 1], [59.5, 62.8, 'ngar', 0]]) wall(L, 'z', -68.3, 0.6, a, e, 0, T, [id, null], [SW[h]]);
  for (const [a, e, id] of [[-72.6, -68, 'ngar'], [XB, -72.6, 'nhal']]) wall(L, 'x', 62.6, 0.4, a, e, 0, T, [id, null]);
  for (const [a, e, id, h] of [[-88, -84.8, 'npas', 'pas'], [-84.8, -81.8, 'nelo', 'elo'], [-81.8, XB, 'nkon', 'kon']]) wall(L, 'x', 55.4, 0.4, a, e, 0, T, [id, null], [GA[h]]);
  for (const [a, e, id, h] of [[55.4, 57.5, 'nvir', 'vir'], [57.5, 62.8, 'nhal', 'hal']]) wall(L, 'z', XB + 0.2, 0.4, a, e, 0, T, [null, id], [GB[h]]);
  AW.forEach((h) => { pane64(O, b, at(-68, 0, OPP, PI), -68 - h.a1, -68 - h.a0, h.y0, h.y1, 0.6, CREAM, CREAM); trim64(b, at(0, 0, ZI, 0), h.a0, h.a1, h, 0, CREAM, OAK); });
  SW.forEach((h) => { pane64(O, b, at(-68, 0, 0, HP), -h.a1, -h.a0, h.y0, h.y1, 0.6, CREAM, CREAM); trim64(b, at(-68.6, 0, 0, -HP), h.a0, h.a1, h, 0, CREAM, OAK); });
  window40(O, b, at(0, 0, ZA, 0), GA.elo); trim64(b, at(0, 0, 55.2, PI), -GA.elo.a1, -GA.elo.a0, GA.elo, 0, CREAM, OAK);
  for (const h of Object.values(GB)) { window40(O, b, at(XB, 0, 0, -HP), h); trim64(b, at(XB + 0.4, 0, 0, HP), -h.a1, -h.a0, h, 0, CREAM, OAK); }
  for (const [k, id, name] of [['pas', 'nkertk', 'kertkapu'], ['kon', 'nterasz', 'a konyha üvegajtaja a kertre']]) { casing(L, 'x', 55.4, 0.4, GA[k], { col: CREAM, head: false, w: 0.1 }); door(id, L, 'x', 55.4, 0.4, GA[k], { double: true, glass: true, to: 1, col: k === 'pas' ? GREEN : CREAM, off: 0.12, frame: false, name, max: 1.5 }); }
  // ---- inner walls
  const D = (axis, c, a, e, sides, hs = []) => { const Q = hs.map((q) => ho(q[0], q[1], 0, q[2])); wall(L, axis, c, 0.2, a, e, 0, T, sides, Q); hs.forEach((q, i) => { const o = q[3] || {}; casing(L, axis, c, 0.2, Q[i], { col: o.trim || CREAM, head: !!o.head, w: 0.1 }); if (o.id) door(o.id, L, axis, c, 0.2, Q[i], { col: o.col || CREAM, frame: false, ...o }); }); }, dv = 2.15;
  D('z', -84.8, ZI, 50.9, ['npas', 'nnap']); D('z', -84.8, 50.9, 55.2, ['npas', 'nelo'], [[52.3, 53.3, 2.3, { id: 'nbej', to: -1, hinge: 0, glass: true, col: GREEN, head: true, name: 'a lakás ajtaja' }]]);
  D('x', 50.9, -84.7, -81.8, ['nnap', 'nelo'], [[-83.9, -82.5, 2.4, { id: 'nnappa', double: true, glass: true, to: -1, head: true, name: 'a nappali üvegajtaja' }]]); D('x', 50.9, -81.8, -78, ['nnap', 'nkon'], [[-80.75, -79.05, 2.4, { trim: OAK, head: true }]]); D('x', 50.9, -78, -74.4, ['nvar', 'nkon']); D('x', 50.9, -74.4, -72.6, ['nvar', 'nfol'], [[-73.95, -73.05, dv, { id: 'nvarro', to: -1, hinge: 0, glass: true, name: 'a varrószoba ajtaja' }]]); D('x', 50.9, -72.6, -71.3, ['nvar', 'nspa']); D('x', 50.9, -71.3, -68.6, ['nolv', 'nspa']);
  D('z', -78, ZI, 50.8, ['nnap', 'nvar'], [[49.3, 50.2, dv, { id: 'natjaro', to: -1, hinge: 0, name: 'átjáró a varrószobába' }]]); D('z', -71.3, ZI, 50.8, ['nvar', 'nolv'], [[46.75, 49.85, 2.6, { trim: CREAM, head: true }]]);
  D('z', -81.8, 51.0, 55.2, ['nelo', 'nkon'], [[53.4, 54.4, 2.3, { id: 'nkonyha', to: -1, hinge: 1, glass: true, name: 'a konyha ajtaja' }]]); D('z', -74.4, 51.0, 55.2, ['nkon', 'nfol'], [[53.5, 54.5, 2.3, { trim: OAK, head: true }]]);
  D('x', 55.3, XB, -74.5, ['nkon', 'nvir'], [[-76.0, -75.15, dv, { id: 'nvirag', to: 1, hinge: 0, glass: true, name: 'a virágkamra ajtaja' }]]); D('z', -74.4, 55.2, 57.5, ['nvir', 'nfol']); D('x', 57.5, -78, -74.4, ['nvir', 'nhal']); D('x', 57.5, -74.4, -72.6, ['nfol', 'nhal'], [[-73.95, -73.05, dv, { id: 'nhalo', to: 1, hinge: 1, name: 'a háló ajtaja' }]]);
  D('z', -72.6, 51.0, 55.3, ['nfol', 'nspa'], [[51.55, 52.45, dv, { id: 'nkamra', to: 1, hinge: 0, glass: true, name: 'a kamra ajtaja' }]]); D('z', -72.6, 55.3, 57.5, ['nfol', 'nfur'], [[56.0, 56.9, dv, { id: 'nfurdo', to: 1, hinge: 0, name: 'a fürdő ajtaja' }]]); D('z', -72.6, 57.5, 59.5, ['nhal', 'nfur']); D('z', -72.6, 59.5, 62.4, ['nhal', 'ngar'], [[60.4, 61.2, dv, { trim: OAK, head: true }]]);
  D('x', 55.3, -72.5, -68.6, ['nspa', 'nfur']); D('x', 59.5, -72.5, -68.6, ['nfur', 'ngar']);
  // ---- floors, ceilings, thresholds
  const g = b.to().frame(), q4 = ([a, z0, c, z1], y, col, up) => (up ? g.quad([a, y, z1], [c, y, z1], [c, y, z0], [a, y, z0], col) : g.quad([a, y, z0], [c, y, z0], [c, y, z1], [a, y, z1], col));
  for (const r of ROOMS58) { q4(r.r, 0, r.floor, true); q4(r.r, H, pl('#f3ecdc'), false); surface(...r.r, 0, r.id); }
  for (const h of openings.slice(i0)) { if (h.y0 > 0.1) continue; const m0 = h.c - h.t / 2, m1 = h.c + h.t / 2, q = h.axis === 'x' ? [h.a0, m0, h.a1, m1] : [m0, h.a0, m1, h.a1]; surface(...q, 0, 'sill'); q4(h.axis === 'x' ? [h.a0, m0 - 0.006, h.a1, m1 + 0.006] : [m0 - 0.006, h.a0, m1 + 0.006, h.a1], 0.004, h.t > 0.3 ? STONE : OAKD, true); }
  trimRooms(b); gardenSide(O); garden(O);
}
/** round the arch of the gate, seen from inside */
function archBack(b, [x0, , x1]) { const g = b.to().frame(at(0, 0, ZI, 0)), u = AX[5], r = 1.3, ys = 2.95, W0 = by.npas.wall, n = 12, A = (i) => { const t = PI * (1 - i / n); return [u + Math.cos(t) * r, Math.min(H + 0.1, ys + Math.sin(t) * r)]; }; g.quad([x0, 0, 0], [u - r, 0, 0], [u - r, H, 0], [x0, H, 0], W0); g.quad([u + r, 0, 0], [x1, 0, 0], [x1, H, 0], [u + r, H, 0], W0); for (let i = 0; i < n; i++) { const p = A(i), q = A(i + 1); if (p[1] < H && q[1] < H) g.quad([p[0], p[1], 0], [q[0], q[1], 0], [q[0], H, 0], [p[0], H, 0], W0); } }
/** single sash window in a 40 cm wall: cream casement with a glazing bar cross, seen from both sides */
function window40(out, inn, T, h, d = 0.14) {
  const { a0: u0, a1: u1, y0, y1 } = h, o = out.to().frame(T), S = STONE, rev = (g, a, e, z0, z1, c) => { g.quad([a, y0, z0], [a, y0, z1], [a, y1, z1], [a, y1, z0], c); g.quad([e, y0, z1], [e, y0, z0], [e, y1, z0], [e, y1, z1], c); g.quad([a, y1, z1], [e, y1, z1], [e, y1, z0], [a, y1, z0], c); g.quad([a, y0, z0], [e, y0, z0], [e, y0, z1], [a, y0, z1], c); }; rev(o, u0, u1, 0, -d, S);
  const mul = u1 - u0 > 1.0, c = CREAM, f = 0.07, m = (u0 + u1) / 2, ty = y0 + (y1 - y0) * 0.66, bars = [[u0, u0 + f, y0, y1], [u1 - f, u1, y0, y1], [u0 + f, u1 - f, y0, y0 + f], [u0 + f, u1 - f, y1 - f, y1], [u0 + f, u1 - f, ty - 0.02, ty + 0.02], ...(mul ? [[m - 0.045, m + 0.045, y0 + f, ty - 0.02], [m - 0.045, m + 0.045, ty + 0.02, y1 - f]] : [])]; for (const [p, q, v, w] of bars) o.box(p, v, -d - 0.05, q, w, -d, c, '');
  out.to('glass').frame(T).quad([u0 + 0.05, y0 + 0.05, -d - 0.02], [u1 - 0.05, y0 + 0.05, -d - 0.02], [u1 - 0.05, y1 - 0.05, -d - 0.02], [u0 + 0.05, y1 - 0.05, -d - 0.02], '#e6eff0'); rev(inn.to().frame(T), u0, u1, -d - 0.05, -0.4, c);
}
/** skirting, panelling with a rail, cornice, ceiling beams */
function trimRooms(b) {
  const g = b.to();
  for (const r of ROOMS58) { const pas = r.id === 'npas'; for (const s of sidesOf(r)) { g.frame(s.T); const front = pas && s.axis === 'x' && s.c === r.r[1], gap = front ? [s.u(AX[5] - 1.3), s.u(AX[5] + 1.3)] : null, free = gap ? [[0, gap[0]], [gap[1], s.L]].filter(([p, q]) => q - p > 0.03) : s.free;
      if (!r.beams || /nnap|nhal/.test(r.id)) if (!pas) run(g, [[0, -0.12], [0.025, -0.12], [0.03, -0.07], [0.08, -0.02], [0.08, 0]], 0, s.L, H, CREAM, -1, -1);
      for (const [a, e] of free) { const c = r.wn ? r.wn[1] : r.id === 'nkon' ? OAK : CREAM; g.box(a, 0, 0, e, 0.13, 0.022, c, 'kb'); if (!r.wn) { g.box(a, 0.13, 0, e, 0.15, 0.014, c, 'kb'); continue; } const h = r.wn[0], n = Math.max(1, Math.round((e - a) / 0.13)), w = (e - a) / n; for (let i = 0; i < n; i++) g.box(a + i * w + (i ? 0.004 : 0), 0.13, 0, a + (i + 1) * w - (i < n - 1 ? 0.004 : 0), h - 0.05, 0.013, c, 'kbt'); g.box(a, 0.13, 0, e, h - 0.05, 0.006, c, 'kbt'); g.box(a, h - 0.05, 0, e, h - 0.015, 0.02, c, 'k'); g.box(a, h - 0.015, 0, e, h, 0.04, c, 'k'); } }
    if (r.beams) { const [ax, L] = r.beams, [x0, z0, x1, z1] = r.r; g.frame(); for (const c of L) ax === 'z' ? g.box(c - 0.08, H - 0.2, z0, c + 0.08, H, z1, OAK, 'kft') : g.box(x0, H - 0.2, c - 0.08, x1, H, c + 0.08, OAK, 'lrt'); } }
}
// ------------------------------------------------------------------ garden side of the house
const SHUT = (g, u, y0, y1, w, c = GREEN) => { g.box(u, y0, 0, u + w, y1, 0.035, c, 'k'); g.box(u + 0.05, y0 + 0.06, 0.035, u + w - 0.05, y0 + (y1 - y0) * 0.5 - 0.03, 0.04, P('#54705a'), 'k'); g.box(u + 0.05, y0 + (y1 - y0) * 0.5 + 0.03, 0.035, u + w - 0.05, y1 - 0.06, 0.04, P('#54705a'), 'k'); const n = 7; for (const [a, e] of [[y0 + 0.08, y0 + (y1 - y0) * 0.5 - 0.05], [y0 + (y1 - y0) * 0.5 + 0.05, y1 - 0.08]]) for (let i = 0; i < n; i++) { const y = a + ((e - a) * (i + 0.5)) / n; g.box(u + 0.06, y - 0.03, 0.04, u + w - 0.06, y + 0.022, 0.05, c, 'k'); } };
function gardenSide(O) {
  const set = (O.set ||= { p: [], n: [], w: [], s: [] }), top = 16.4; let sd = 7;
  const skin = (T, u0, u1, holes, storeys) => { const g = O.to().frame(T); let y = 0; const strip = (a, e, lo, hi, hs) => { const cuts = [...new Set([a, e, ...hs.flatMap((h) => [h.a0, h.a1])])].sort((p, q) => p - q), Q = (p, q, s, t) => t - s > 0.004 && g.quad([p, s, 0], [q, s, 0], [q, t, 0], [p, t, 0], RENDER); for (let i = 0; i < cuts.length - 1; i++) { const h = hs.find((k) => k.a0 <= cuts[i] + 1e-6 && k.a1 >= cuts[i + 1] - 1e-6); if (!h) Q(cuts[i], cuts[i + 1], lo, hi); else { Q(cuts[i], cuts[i + 1], lo, h.y0); Q(cuts[i], cuts[i + 1], h.y1, hi); } } }; strip(u0, u1, 0, 4.8, holes); y = 4.8;
    for (const h of [4.4, 4.1, 3.1]) { const W0 = storeys.map((u) => ho(u - 0.55, u + 0.55, y + 0.95, y + 2.85)); strip(u0, u1, y, y + h, W0); for (const w of W0) { const m = (w.a0 + w.a1) / 2, c = STONE; for (const [p, q, z] of [[w.a0, w.a0, 0], [w.a1, w.a1, 1]]) g.quad(...(z ? [[p, w.y0, -0.16], [p, w.y0, 0], [p, w.y1, 0], [p, w.y1, -0.16]] : [[q, w.y0, 0], [q, w.y0, -0.16], [q, w.y1, -0.16], [q, w.y1, 0]]), c); g.quad([w.a0, w.y1, -0.16], [w.a1, w.y1, -0.16], [w.a1, w.y1, 0], [w.a0, w.y1, 0], c); g.quad([w.a0, w.y0, 0], [w.a1, w.y0, 0], [w.a1, w.y0, -0.16], [w.a0, w.y0, -0.16], c); casement(g, w.a0, w.a1, w.y0, w.y1, -0.14, CREAM, { transom: 0.66 }); pane(set, T, m, (w.y0 + w.y1) / 2, 0.55, 0.95, -0.13, sd++ * 3.7, 0.55); g.box(w.a0 - 0.1, w.y0 - 0.09, 0, w.a1 + 0.1, w.y0, 0.1, c, 'k'); SHUT(g, w.a0 - 0.62, w.y0 + 0.01, w.y1, 0.56); SHUT(g, w.a1 + 0.06, w.y0 + 0.01, w.y1, 0.56); } run(g, [[0, 0], [0.05, 0], [0.07, 0.06], [0, 0.1]], u0, u1, y - 0.05, STONE); y += h; } run(g, [[0, 0], [0.08, 0], [0.1, 0.12], [0.22, 0.2], [0.22, 0.28], [0, 0.3]], u0, u1, top - 0.1, STONE); };
  const TA = at(0, 0, ZA, 0), TB = at(XB, 0, 0, -HP); skin(TA, -88, XB, Object.values(GA), [-86.3, -83.3, -80.25]); skin(TB, ZA, 62.8, Object.values(GB), [57.4, 60.9]);
  const g = O.to(); for (const [T, h] of [[TA, GA.elo], [TB, GB.vir], [TB, GB.hal]]) { g.frame(T); g.box(h.a0 - 0.1, h.y0 - 0.08, 0, h.a1 + 0.1, h.y0, 0.1, STONE, 'k'); const w = Math.min(0.55, (h.a1 - h.a0) / 2); SHUT(g, h.a0 - w - 0.05, h.y0 + 0.01, h.y1, w); SHUT(g, h.a1 + 0.05, h.y0 + 0.01, h.y1, w); }
  // stone band along the foot, not across the doors
  for (const [T, L] of [[TA, [[-88, GA.pas.a0 - 0.11], [GA.pas.a1 + 0.11, GA.kon.a0 - 0.11], [GA.kon.a1 + 0.11, XB]]], [TB, [[ZA, 62.8]]]]) for (const [a, e] of L) { g.frame(T); g.box(a, 0, 0, e, 0.42, 0.035, STONE, 'kb'); }
  g.frame(TB).tube([62.65, 0.05, 0.07], [62.65, top, 0.07], 0.045, 0.045, { c: '#b07a4e', s: 'metal' }, 8);
}
// ------------------------------------------------------------------ garden: walls, lawn, paths, beds, veranda
export const LAWN = { c: '#5d7a3c', s: 'plain', m: 'lawn' }, BRICK = { c: '#b06a4a', s: 'plain', m: 'setts' }, SOIL = CO('#4a3828'), EDGE = { c: '#b5714f', s: 'concrete' };
/** beds [x0, z0, x1, z1]; veg beds are raised and made of oak */
export const BEDS = [[-87.7, 57.9, -86.75, 70.7], [-85.55, 69.75, -80.95, 70.7], [-79.05, 69.75, -68.3, 70.7], [-69.3, 62.8, -68.3, 69.75]], GH = [-73.6, 63.9, -70.2, 66.3], RAISED = [[-84.9, 64.6, -83.7, 67.6], [-83.0, 64.6, -81.8, 67.6]], VER = { x0: -84.6, x1: XB, z0: ZA, z1: 57.7 };
function garden(O) {
  const g = O.to().frame(), X0 = -87.7, X1 = -68.3, Z1 = 70.7, flat = (x0, z0, x1, z1, y, c) => g.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c), W1 = { c: '#e3d0a6', s: 'plaster', m: 'render' }, CAP = TERRA;
  surface(-88, ZA, XB, 71, 0, 'kert'); surface(XB, 62.8, -68, 71, 0, 'kert');
  // garden walls with a tiled coping
  const wl = (x0, z0, x1, z1, hide, h = 2.7) => { g.box(x0, 0, z0, x1, h, z1, W1, `bt${hide}`); const alongX = x1 - x0 > z1 - z0, c = CAP; if (alongX) { const m = (z0 + z1) / 2; g.quad([x0, h, z1 + 0.07], [x1, h, z1 + 0.07], [x1, h + 0.14, m], [x0, h + 0.14, m], c); g.quad([x1, h, z0 - 0.07], [x0, h, z0 - 0.07], [x0, h + 0.14, m], [x1, h + 0.14, m], c); g.quad([x0, h, z0 - 0.07], [x1, h, z0 - 0.07], [x1, h, z1 + 0.07], [x0, h, z1 + 0.07], c); } else { const m = (x0 + x1) / 2; g.quad([x1 + 0.07, h, z1], [x1 + 0.07, h, z0], [m, h + 0.14, z0], [m, h + 0.14, z1], c); g.quad([x0 - 0.07, h, z0], [x0 - 0.07, h, z1], [m, h + 0.14, z1], [m, h + 0.14, z0], c); g.quad([x0 - 0.07, h, z0], [x1 + 0.07, h, z0], [x1 + 0.07, h, z1], [x0 - 0.07, h, z1], c); } block(x0, 0, z0, x1, h + 0.1, z1, 'kertfal'); };
  wl(-88, ZA, X0, 71, 'kf'); wl(X0, Z1, X1, 71, 'lr'); wl(X1, 62.8, -68, 71, 'k');
  // brick paths, 12 mm above the soil; the lawn is what is left over, so nothing lies on top of it
  let lawn = [[X0, 59.0, -78.4, Z1], [-78.4, 62.8, X1, Z1]]; const cutOut = ([a, c, e, d]) => { lawn = lawn.flatMap(([p, q, r, t]) => { const A = Math.max(a, p), E = Math.min(e, r), C = Math.max(c, q), D = Math.min(d, t); if (E - A < 1e-4 || D - C < 1e-4) return [[p, q, r, t]]; return [[p, q, r, C], [p, D, r, t], [p, C, A, D], [E, C, r, D]].filter(([x, z, u, v]) => u - x > 1e-4 && v - z > 1e-4); }); };
  const BR = (...q) => { flat(...q, 0.012, BRICK); cutOut(q); }; BR(X0, 55.6, VER.x0, 57.9); BR(VER.x0, VER.z1, XB, 59.0); BR(-86.75, 57.9, -85.55, 70.7); BR(-85.55, 57.9, VER.x0, 59.0); BR(-85.55, 68.45, -69.3, 69.75); BR(-80.65, 59.0, -79.35, 68.45); BR(-80.95, 69.75, -79.05, 70.7); BR(-79.35, 64.6, GH[0], 65.6); BR(...GH); for (const q of BEDS) cutOut(q); for (const q of lawn) flat(...q, -0.004, LAWN);
  // veranda floor: one step of 9 cm in terracotta tiles
  { const { x0, x1, z0, z1 } = VER; g.box(x0, -0.01, z0, x1, 0.02, z1, { c: '#b9724e', s: 'plain', m: 'sakk' }, 'bk'); surface(x0, z0, x1, z1, 0.02, 'tornác'); }
  for (const [a, c, e, d] of BEDS) { flat(a, c, e, d, 0.07, SOIL); const t = 0.09; for (const q of [[a, c, e, c + t], [a, d - t, e, d], [a, c + t, a + t, d - t], [e - t, c + t, e, d - t]]) g.box(q[0], 0, q[1], q[2], 0.12, q[3], EDGE, 'b'); block(a, 0, c, e, 0.5, d, 'ágyás'); }
  for (const [a, c, e, d] of RAISED) { const t = 0.05; g.quad([a + t, 0.38, d - t], [e - t, 0.38, d - t], [e - t, 0.38, c + t], [a + t, 0.38, c + t], SOIL); for (const [p, q, r, s] of [[a, c, e, c + t], [a, d - t, e, d], [a, c + t, a + t, d - t], [e - t, c + t, e, d - t]]) for (let i = 0; i < 3; i++) g.box(p, 0.002 + i * 0.145, q, r, 0.002 + (i + 1) * 0.145 - 0.006, s, i % 2 ? OAK : W('#ad8455'), ''); for (const x of [a, e - 0.07]) for (const z of [c, d - 0.07]) g.box(x - 0.012, 0, z - 0.012, x + 0.082, 0.5, z + 0.082, OAKD, 'b'); block(a, 0, c, e, 0.6, d, 'magaságyás'); }
  veranda(O);
}
/** timber posts, braces, rafters, tiled roof */
function veranda(O) {
  const g = O.to().frame(), { x0, x1, z0, z1 } = VER, T = { c: '#b4623f', s: 'plain', m: 'tiles' }, yb = 3.42, yf = 2.72, o = 0.32, yo = yf - (o * (yb - yf)) / (z1 - z0), xs = [x0 + 0.1, -82.35, -80.35, x1 - 0.1]; const lft = x0 - 0.12;
  xs.forEach((x, i) => { const w = 0.075, z = z1 - 0.12; g.box(x - 0.11, 0.02, z - 0.11, x + 0.11, 0.12, z + 0.11, STONE, 'b'); g.box(x - w, 0.12, z - w, x + w, 2.55, z + w, OAK, 'bt'); g.box(x - w - 0.02, 1.0, z - w - 0.02, x + w + 0.02, 1.06, z + w + 0.02, OAKD); block(x - w, 0, z - w, x + w, 2.6, z + w, 'oszlop'); for (const s of [-1, 1]) { if ((i === 0 && s < 0) || (i === 3 && s > 0)) continue; g.tube([x + s * 0.05, 2.05, z], [x + s * 0.5, 2.56, z], 0.045, 0.045, OAK, 4); } });
  g.box(lft, 2.55, z1 - 0.2, x1, 2.71, z1 - 0.04, OAK, 'r'); g.box(lft, 3.24, z0, x1, 3.36, z0 + 0.09, OAK, 'kr');
  const ze = z1 + o, th = 0.05; for (let i = 0; i <= 8; i++) { const x = lft + 0.06 + ((x1 - lft - 0.12) * i) / 8, w = 0.04; const q = [[yb - 0.02, z0], [yo - 0.02, ze - 0.04], [yo - 0.12, ze - 0.04], [yb - 0.14, z0]]; for (const s of [-1, 1]) { const V = q.map(([y, z]) => [x + s * w, y, z]); g.quad(...(s > 0 ? [V[3], V[2], V[1], V[0]] : V), OAK); } g.quad([x - w, q[3][0], q[3][1]], [x + w, q[3][0], q[3][1]], [x + w, q[2][0], q[2][1]], [x - w, q[2][0], q[2][1]], OAK); g.quad([x - w, q[2][0], q[2][1]], [x + w, q[2][0], q[2][1]], [x + w, q[1][0], q[1][1]], [x - w, q[1][0], q[1][1]], OAK); }
  g.quad([lft, yo + th, ze], [x1, yo + th, ze], [x1, yb + th, z0], [lft, yb + th, z0], T); g.quad([lft, yb - 0.0, z0], [x1, yb, z0], [x1, yo, ze], [lft, yo, ze], W('#c7a473')); g.quad([lft, yo, ze], [x1, yo, ze], [x1, yo + th, ze], [lft, yo + th, ze], TERRA); g.quad([lft, yb, z0], [lft, yo, ze], [lft, yo + th, ze], [lft, yb + th, z0], TERRA); g.tube([lft, yo - 0.02, ze + 0.05], [x1, yo - 0.02, ze + 0.05], 0.05, 0.05, { c: '#b07a4e', s: 'metal' }, 8);
}
