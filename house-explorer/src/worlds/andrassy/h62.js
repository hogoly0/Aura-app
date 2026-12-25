// No. 62., across the road: a freshly restored palace, its big flat shared by five well-off students. Gateway, glass-roofed courtyard with stairs and iron galleries (d0),
// the flat on the first floor (d1): four small rooms, shared kitchen with a stone balcony, bath, corridor. Rooms, walls, windows, stairs are here; everything loose in h62f.js.
import { archWall, building, casement } from './facade.js';
import { HOUSES } from './city.js';
import { at, block, surface, Y, CEIL, OPP } from './kit.js';
import { gate } from './h64.js';
import { pane64, trim64, ho } from './h64k.js';
import { rail, newel, rosette, slope } from './h61k.js';
import { ROOMSREG, OUTREG, shellReg, FL2, LGX } from './h62x.js';

const PI = Math.PI, HP = PI / 2, WARM = '#ffd7a2', SOFT = '#ffe6c6';
export const D1 = Y.d1, D2 = Y.d2, ROOF = 12.9, WX = Array.from({ length: 6 }, (_, k) => -8 - (20 / 6) * (k + 0.5)); // window axes -9.67 -13 -16.33 -19.67 -23 -26.33
export const GZ = 52.76, GX = -14.76, ST = { x0: -21.6, x1: -20.3, zb: 59.26, n: 27, t: 0.25 }, KW = [-15.85, -14.65, D1 + 1.08, D1 + 2.55], CW = [52.95, 53.95, D1 + 0.95, D1 + 2.6];
export const WHITE = { c: '#ebe6da', s: 'plain' }, OLDP = { c: '#e6ddcb', s: 'plaster' }, DADO = { c: '#c3b296', s: 'travertine' }, LIME = { c: '#ddd3c1', s: 'plaster' }, STONE = { c: '#cfc5b3', s: 'concrete' }, DOORB = { c: '#6f4a30', s: 'wood' }, KER = { c: '#cdbd9c', s: 'plain', m: 'cement' }, YARD = { c: '#c9bda8', s: 'plain', m: 'slabs' }, PARK = { c: '#a9825a', s: 'plain', m: 'parquet' }, CEILW = { c: '#efe8da', s: 'plaster' };
const pl = (c) => ({ c, s: 'plaster' }), R = (id, name, lvl, r, o) => ({ id, name, home: 'h62', lvl, lvls: [+lvl[1]], r, modern: false, ...o });
export const ROOMS62 = [
  R('dkap', 'felújított kapualj', 'd0', [-21.6, 45.8, -17.7, 51.0], { floor: KER, wall: OLDP, lamps: [[-19.65, 3.2, 47.4, 1.56, WARM], [-19.65, 3.2, 49.8, 1.39, WARM]], at: [-19.67, 46.8, PI], always: true }),
  R('dudv', 'üvegtetős udvar', 'd0', [-21.6, 51.2, -13.4, 60.3], { lvls: [0, 1, 2], y1: ROOF, floor: YARD, wall: OLDP, lamps: [[-14.2, 2.7, 56.2, 1.6, WARM], [-17.4, 7.3, 53.0, 1.7, WARM], [-17.55, 5.6, 57.6, 2.4, WARM]], day: [[-17.5, 11.6, 56.0, 19, '#f0f1ec']], at: [-19.6, 52.0, PI - 0.35] }),
  R('delo', 'előszoba', 'd1', [-24.6, 49.5, -18.1, 51.0], { floor: PARK, wall: pl('#dacfbb'), lamps: [[-19.4, 2.9, 50.2, 1.39, WARM], [-23.0, 2.9, 50.2, 1.31, WARM]], at: [-19.0, 50.2, HP] }),
  R('dkon', 'közös konyha-nappali', 'd1', [-17.9, 45.8, -11.4, 51.0], { floor: PARK, wall: pl('#dcd4c4'), lamps: [[-16.3, 2.7, 47.7, 1.56, WARM], [-12.6, 2.1, 48.0, 1.56, WARM], [-15.2, 2.5, 50.2, 1.39, SOFT]], at: [-17.4, 50.2, -HP + 0.4] }),
  R('dzso', 'Zsófi szobája', 'd1', [-11.2, 45.8, -8.4, 51.0], { floor: PARK, wall: pl('#d6bfae'), lamps: [[-9.8, 2.9, 48.2, 1.56, WARM], [-8.8, 1.4, 49.0, 0.66, '#ffb870'], [-10.2, 1.4, 46.2, 0.66, WARM]], at: [-10.6, 50.4, 0.35] }),
  R('dcse', 'Noémi szobája', 'd1', [-13.2, 51.2, -10.2, 54.8], { floor: PARK, wall: pl('#b9c4c2'), lamps: [[-11.7, 2.9, 53.0, 1.56, WARM], [-12.9, 1.4, 53.4, 0.66, SOFT]], at: [-12.5, 52.4, PI + 0.6] }),
  R('dfiu', 'Bence és Marci szobája', 'd1', [-24.6, 45.8, -18.1, 49.3], { floor: PARK, wall: pl('#bcc3ae'), lamps: [[-21.4, 2.9, 47.5, 1.64, WARM], [-19.6, 1.5, 46.4, 0.82, '#a9b8ff'], [-22.9, 1.5, 46.3, 0.66, WARM]], at: [-21.4, 48.7, 0.75] }),
  R('dgal', 'Dani galériás szobája', 'd1', [-27.6, 45.8, -24.8, 51.0], { floor: PARK, wall: pl('#7f9592'), lamps: [[-26.2, 2.9, 47.3, 1.89, WARM], [-26.6, 1.9, 50.0, 1.15, '#ffbe78']], at: [-26.0, 48.9, 0.35] }),
  R('dfur', 'fürdő', 'd1', [-24.6, 51.2, -21.8, 54.4], { floor: { c: '#c9bda8', s: 'plain', m: 'marble' }, wall: { c: '#d8d9cf', s: 'plain', m: 'metro' }, lamps: [[-23.2, 3.0, 52.8, 1.80, SOFT], [-24.3, 1.9, 52.8, 0.66, SOFT]], at: [-22.8, 51.9, PI + 0.4] }),
  ...ROOMSREG,
];
export const OUT62 = { dhaz: ['A diákalbérlet kapuja (62.)', -19.67, 42.6, PI, 0], dfol: ['Függőfolyosó az udvar fölött', -17.2, 51.9, PI, 4.8], derk: ['Kőerkély a konyhából', -14.7, 44.95, 0, 4.91], ...OUTREG };
const by = Object.fromEntries(ROOMS62.map((r) => [r.id, r]));

export function shell62({ B, wall, door, casing, dressRoom, openings }) {
  const O = B.out62, i0 = openings.length, H = HOUSES.find((h) => h.id === '62'), G0 = WX[3], ZI = OPP + 0.6;
  building(O, H.pts, { ...H.S, open: (s, k) => (s === 0 ? k === 3 : s === 1 || s === 2) }, { depth: 15.5 });
  // ---- solid masses: everything of the house that is not a room
  { const h = (x0, z0, x1, z1, y0, y1) => block(x0, y0, z0, x1, y1, z1, 'haz'); h(-28, OPP, -21.6, 60.7, -1, 4.75); h(-13.4, OPP, -8, 60.7, -1, 4.75); h(-17.7, OPP, -13.4, 51.0, -1, 4.75); h(-21.6, 60.3, -13.4, 60.7, -1, 17); h(-28, 51.1, -24.7, 60.7, 4.76, 8.7); h(-24.7, 54.5, -21.7, 60.7, 4.76, 8.7); h(-10.1, 51.1, -8, 60.7, 4.76, 8.7); h(-13.3, 54.9, -10.1, 60.7, 4.76, 8.7); h(-28, OPP, -8, 51.1, 13.1, 17); h(-13.3, 51.1, -8, 60.7, 13.1, 17); }
  // ---- gateway
  { const [x0, z0, x1, z1] = by.dkap.r; block(x0, 0, OPP, G0 - 1.3, 4.75, ZI, 'wall'); block(G0 + 1.3, 0, OPP, x1, 4.75, ZI, 'wall'); block(x0, 3.2, OPP, x1, 4.75, ZI, 'wall'); archWall(B.d0.to().frame(at(0, 0, ZI, 0)), x0, x1, 0, CEIL.d0, G0, 1.3, 2.95, 0.001, OLDP, OLDP); wall('d0', 'z', x0 - 0.1, 0.2, z0, z1, 0, CEIL.d0, [null, 'dkap']); wall('d0', 'z', x1 + 0.1, 0.2, z0, z1, 0, CEIL.d0, ['dkap', null]); }
  gate(O, door, G0, 1.3, 2.95, { id: 'dkapu', name: 'kapu', col: '#5e3d29', b1: '#67442e', b2: '#573722', smart: false });
  // ---- courtyard walls, three storeys, with the arch, the windows and doors of the flat
  const AR = ho(G0 - 1.25, G0 + 1.25, 0, 3.5), FD = ho(-20.0, -19.1, D1, D1 + 2.25), KH = ho(KW[0], KW[1], KW[2], KW[3]), CD = ho(-12.95, -12.1, D1, D1 + 2.1), BD = ho(-24.0, -23.15, D1, D1 + 2.1);
  wall('d0', 'x', 51.1, 0.2, -21.6, -13.4, 0, 4.8, ['dkap', 'dudv'], [AR]); casing('d0', 'x', 51.1, 0.2, AR, { col: STONE, head: false, w: 0.16 });
  wall('d0', 'z', -21.7, 0.2, 51.2, 60.3, 0, D2, [null, 'dudv']); wall('d0', 'x', 60.4, 0.2, -21.6, -13.4, 0, ROOF, ['dudv', null]); wall('d0', 'z', -13.3, 0.2, 51.2, 60.3, 0, D1, ['dudv', null]); wall('d0', 'z', -13.3, 0.2, 51.2, 60.3, 8.7, D2, ['dudv', null]); wall('d0', 'x', 51.1, 0.2, -21.6, -13.4, 8.7, D2, [null, 'dudv']); wall('d0', 'z', -13.3, 0.2, 54.9, 60.3, D1, 8.7, ['dudv', null]);
  // ---- the flat: outer walls
  const T1 = 8.7, WI = WX.map((x, k) => ho(x - 0.65, x + 0.65, k === 1 || k === 2 ? 4.92 : 5.75, 8.05)), W1 = (axis, c, t, a, e, sides, hs) => wall('d1', axis, c, t, a, e, D1, T1, sides, hs);
  for (const [a, e, id] of [[-28, -24.7, 'dgal'], [-24.7, -18, 'dfiu'], [-18, -11.3, 'dkon'], [-11.3, -8, 'dzso']]) W1('x', OPP + 0.3, 0.6, a, e, [null, id], WI.filter((h) => h.a0 > a && h.a1 < e));
  WI.forEach((h, k) => { if (k === 1 || k === 2) { casing('d1', 'x', OPP + 0.3, 0.6, h, { w: 0.09, head: false, col: WHITE }); door(k === 1 ? 'derkely' : 'derkely2', 'd1', 'x', OPP + 0.3, 0.6, h, { double: true, glass: true, to: 1, col: WHITE, gap: 0.0015, name: 'erkélyajtó', off: 0.2, frame: false }); surface(h.a0, OPP - 0.05, h.a1, ZI + 0.02, 4.918, 'sill'); B.d1.to().frame().box(h.a0, 4.79, OPP, h.a1, 4.918, ZI, STONE, 'kf'); } else { pane64(O, B.d1, at(-8, 0, OPP, PI), -8 - h.a1, -8 - h.a0, h.y0, h.y1, 0.6, WHITE, WHITE); trim64(B.d1, at(0, 0, ZI, 0), h.a0, h.a1, h, D1, WHITE, WHITE); } });
  surface(-17.7, 44.4, -11.62, ZI, 4.91, 'erkély'); block(-17.9, 4.7, 44.15, -11.4, 6.0, 44.42, 'rail'); block(-17.9, 4.7, 44.15, -17.65, 6.0, OPP, 'rail'); block(-11.67, 4.7, 44.15, -11.4, 6.0, OPP, 'rail');
  W1('z', -27.8, 0.4, OPP, 51.1, [null, 'dgal']); W1('z', -8.2, 0.4, OPP, 51.1, ['dzso', null]); W1('x', 51.1, 0.2, -28, -24.7, ['dgal', null]); W1('x', 51.1, 0.2, -11.3, -10.1, ['dzso', 'dcse']); W1('x', 51.1, 0.2, -10.1, -8, ['dzso', null]);
  // ---- inner walls
  const dr = (id, axis, c, a, e, sides, a0, a1, o = {}, more = []) => { const h = ho(a0, a1, D1, D1 + (o.h || 2.1)); W1(axis, c, 0.2, a, e, sides, [h, ...more]); door(id, 'd1', axis, c, 0.2, h, { col: WHITE, ...o }); };
  dr('dlakas', 'x', 51.1, -21.7, -18.0, ['delo', 'dudv'], FD.a0, FD.a1, { h: 2.25, to: -1, hinge: 0, col: DOORB, name: 'a lakás ajtaja', off: -0.03 }); dr('dcseajt', 'x', 51.1, -13.3, -11.3, ['dkon', 'dcse'], CD.a0, CD.a1, { to: 1, hinge: 0, name: 'Noémi ajtaja' }); dr('dfurajt', 'x', 51.1, -24.7, -21.7, ['delo', 'dfur'], BD.a0, BD.a1, { to: 1, hinge: 0, name: 'fürdőajtó' });
  W1('x', 51.1, 0.2, -18.0, -13.3, ['dkon', 'dudv'], [KH]); dr('dfiuajt', 'x', 49.4, -24.7, -18, ['dfiu', 'delo'], -21.9, -21.0, { to: -1, hinge: 1, name: 'a fiúk ajtaja' }); dr('dgalajt', 'z', -24.7, 49.4, 51.1, ['dgal', 'delo'], 49.85, 50.7, { to: -1, hinge: 1, name: 'Dani ajtaja' }); W1('z', -24.7, 0.2, OPP, 49.4, ['dgal', 'dfiu']);
  { const h = ho(49.75, 50.85, D1, D1 + 2.5); W1('z', -18, 0.2, 49.4, 51.1, ['delo', 'dkon'], [h]); casing('d1', 'z', -18, 0.2, h, { col: WHITE }); } W1('z', -18, 0.2, OPP, 49.4, ['dfiu', 'dkon']); dr('dzsoajt', 'z', -11.3, OPP, 51.1, ['dkon', 'dzso'], 49.65, 50.5, { to: 1, hinge: 0, name: 'Zsófi ajtaja' });
  W1('z', -13.3, 0.2, 51.1, 54.9, ['dudv', 'dcse'], [ho(CW[0], CW[1], CW[2], CW[3])]); W1('z', -10.1, 0.2, 51.1, 54.9, ['dcse', null]); W1('x', 54.9, 0.2, -13.3, -10.1, ['dcse', null]); W1('z', -24.7, 0.2, 51.1, 54.5, [null, 'dfur']); W1('z', -21.7, 0.2, 51.1, 54.5, ['dfur', null]); W1('x', 54.5, 0.2, -24.7, -21.7, ['dfur', null]);
  const inner = (axis, c, h) => { casing('d1', axis, c, 0.2, h, { col: WHITE, head: false, w: 0.09 }); const T = axis === 'x' ? at(0, 0, c, 0) : at(c, 0, 0, -HP), g = B.d1.to().frame(T); casement(g, h.a0, h.a1, h.y0, h.y1, 0, WHITE, { f: 0.055 }); casement(g.frame({ ...T, c: -T.c, s: -T.s }), -h.a1, -h.a0, h.y0, h.y1, 0, WHITE, { f: 0.055 }); g.frame(T); B.d1.to('glass').frame(T).quad([h.a0 + 0.05, h.y0 + 0.05, 0], [h.a1 - 0.05, h.y0 + 0.05, 0], [h.a1 - 0.05, h.y1 - 0.05, 0], [h.a0 + 0.05, h.y1 - 0.05, 0], '#dfeaec'); g.quad([h.a0, h.y0, 0.1], [h.a1, h.y0, 0.1], [h.a1, h.y0, -0.1], [h.a0, h.y0, -0.1], WHITE); for (const s of [-1, 1]) g.box(h.a0 - 0.12, h.y0 - 0.035, s > 0 ? 0.1 : -0.16, h.a1 + 0.12, h.y0 - 0.001, s > 0 ? 0.16 : -0.1, WHITE); };
  inner('x', 51.1, KH); inner('z', -13.3, ho(CW[0], CW[1], CW[2], CW[3]));
  shellReg({ B, wall, door, casing, dressRoom }); // second floor and attic
  // ---- floors, ceilings, thresholds
  const q4 = (g, [a, b, c, d], y, col, up) => (up ? g.quad([a, y, d], [c, y, d], [c, y, b], [a, y, b], col) : g.quad([a, y, b], [c, y, b], [c, y, d], [a, y, d], col));
  for (const r of ROOMS62) { if (r.raw) continue; q4(B[r.lvl].to().frame(), r.r, r.y0, r.floor, true); surface(...r.r, r.y0, r.id); if (r.id !== 'dudv') q4(B[r.lvl].to().frame(), r.r, r.y1, CEILW, false); }
  for (const h of openings.slice(i0)) { const L = ['d0', 'd1', 'd2'].find((l) => Math.abs(Y[l] - h.y0) < 0.03); if (!L) continue; const m0 = h.c - h.t / 2, m1 = h.c + h.t / 2, q = h.axis === 'x' ? [h.a0, m0, h.a1, m1] : [m0, h.a0, m1, h.a1]; surface(...q, Y[L], 'sill'); q4(B[L].to().frame(), h.axis === 'x' ? [h.a0, m0 - 0.006, h.a1, m1 + 0.006] : [m0 - 0.006, h.a0, m1 + 0.006, h.a1], Y[L] + 0.003, L === 'd0' ? STONE : DOORB, true); }
  for (const r of ROOMS62) if (r.lvl === 'd1' && r.id !== 'dfur') dressRoom(r, WHITE);
  courtyard(B);
}
function courtyard(B) {
  const b = B.d0, g = b.to().frame(), [X0, Z0, X1, Z1] = by.dudv.r, IR = { c: '#46554e', s: 'plain' };
  // marble dado with plinth and cap round gateway and yard; string courses, pilasters and a cornice on the high walls
  { const k = by.dkap.r, strip = (T, a, e) => { const q = b.to().frame(T); q.box(a, 0, 0, e, 0.14, 0.022, { c: '#5d5348', s: 'travertine' }, 'kb'); q.box(a, 0.14, 0, e, 0.9, 0.012, DADO, 'kb'); q.box(a, 0.9, 0, e, 0.945, 0.03, LIME, 'k'); }; strip(at(k[0], 0, 0, HP), -k[3], -k[1]); strip(at(k[2], 0, 0, -HP), k[1], k[3]); strip(at(0, 0, Z0, 0), WX[3] + 1.42, X1); strip(at(0, 0, Z0, 0), X0, WX[3] - 1.42); strip(at(X1, 0, 0, -HP), Z0, Z1); strip(at(0, 0, Z1, PI), -X1, -ST.x1 + 0.0); strip(at(X0, 0, 0, HP), -Z1, -ST.zb); strip(at(0, 0, Z1, PI), -ST.x1, -X0);
    const TBk = at(0, 0, Z1, PI), TLf = at(X0, 0, 0, HP), TRt = at(X1, 0, 0, -HP), TFr = at(0, 0, Z0, 0), band = (T, a, e, y, h, d) => { const q = b.to().frame(T); q.box(a, y, 0, e, y + h, d, LIME, 'k'); q.box(a, y + h * 0.55, d, e, y + h, d + 0.035, LIME, 'k'); };
    for (const y of [D1 - 0.17, D2 - 0.17]) { band(TBk, -GX, y === D2 ? -LGX : -X0, y, 0.2, 0.05); if (y === D1) band(TLf, -Z1, -GZ - 0.02, y, 0.2, 0.05); } for (const [T, a, e] of [[TBk, -X1, -X0], [TLf, -Z1, -Z0], [TRt, Z0, Z1], [TFr, X0, X1]]) band(T, a, e, ROOF - 0.62, 0.24, 0.07);
    for (const [y0, y1] of [[D1 + 0.031, D2 - 0.171], [D2 + 0.031, ROOF - 0.621]]) for (const [T, us] of [[TBk, [15.95, 18.65, 21.3]], [TLf, [-59.9, -56.1, -53.1]]]) for (const u of us) { const q = b.to().frame(T); q.box(u - 0.15, y0, 0, u + 0.15, y1, 0.04, LIME, 'kbt'); q.box(u - 0.19, y0, 0, u + 0.19, y0 + 0.2, 0.06, LIME, 'k'); q.box(u - 0.2, y1 - 0.16, 0, u + 0.2, y1, 0.08, LIME, 'k'); } }
  // galleries on both storeys: slab on iron brackets, stone edge, railing
  for (const y of [D1, D2]) { const up = y === D2, x0 = X0; g.frame();
    for (const [a, c, e, f] of [[x0, Z0, X1, GZ], [GX, GZ, X1, Z1]]) { g.box(a, y - 0.16, c, e, y - 0.004, f, STONE); g.quad([a, y, f], [e, y, f], [e, y, c], [a, y, c], KER); if (!up) surface(a, c, e, f, y, 'gang'); }
    for (const x of [-20.2, -18.2, -16.2]) { g.box(x - 0.03, y - 0.24, Z0, x + 0.03, y - 0.16, GZ - 0.05, IR, 'kt'); g.tube([x, y - 0.95, Z0 + 0.02], [x, y - 0.24, Z0 + 1.1], 0.022, 0.022, IR, 6); } for (const z of [54.4, 56.4, 58.4]) { g.box(GX + 0.05, y - 0.24, z - 0.03, X1, y - 0.16, z + 0.03, IR, 'rt'); g.tube([X1 - 0.02, y - 0.95, z], [X1 - 1.0, y - 0.24, z], 0.022, 0.022, IR, 6); }
    const a = up ? LGX - 0.03 : ST.x1, e1 = up ? Z1 : FL2.z0; rail(b, a, GZ - 0.03, GX + 0.03, GZ - 0.03, y); newel(b, GX + 0.03, GZ - 0.03, y); rail(b, GX + 0.03, GZ - 0.03, GX + 0.03, e1, y); if (up) rosette(b, GX + 0.03, y, Z1, PI); }
  // stairs along the left wall, new limestone
  { const { x0, x1, zb, n, t } = ST, h = D1 / n, zt = zb - (n - 1) * t, xr = x1 - 0.035, yf = (z) => ((zb - z) / t + 0.5) * h; g.frame(); surface(x0, zt, x1, zb, (x, z) => Math.min(D1, Math.max(0, ((zb - z) / t + 1) * h)), 'lépcső');
    for (let i = 0; i < n - 1; i++) { const z1 = zb - i * t, z0 = z1 - t, y = (i + 1) * h; g.box(x0, i ? y - h - 0.01 : 0, z0, x1, y, z1 + 0.02, STONE, 'bkl'); block(x0, 0, z0, x1, y - 0.01, z1, 'lépcső'); if (i) g.quad([x1 - 0.004, 0, z1], [x1 - 0.004, 0, z0], [x1 - 0.004, y - h, z0], [x1 - 0.004, y - h, z1], OLDP); }
    g.quad([x1, 0, zt], [x0, 0, zt], [x0, D1 - 0.16, zt], [x1, D1 - 0.16, zt], OLDP); g.quad([x0, D1 - h - 0.02, zt + 0.003], [x1, D1 - h - 0.02, zt + 0.003], [x1, D1 - 0.15, zt + 0.003], [x0, D1 - 0.15, zt + 0.003], STONE); slope(b, xr, zb - 0.04, zt - 0.0, yf); newel(b, xr, zb - 0.03, h); newel(b, xr, GZ - 0.03, D1); }
  // neighbours: windows with curtains, doors; some lit in the evening
  const win = (T, u, y, w, h, lit, k = 0) => { const q = b.to().frame(T), a = u - w / 2, e = u + w / 2; q.box(a - 0.1, y - 0.1, 0, e + 0.1, y + h + 0.1, 0.03, STONE, 'k'); q.box(a - 0.14, y - 0.12, 0, e + 0.14, y - 0.06, 0.12, STONE, 'k'); q.box(a, y, 0.03, e, y + h, 0.034, { c: '#39434a', s: 'chrome' }, 'k'); (lit ? b.to('night') : b.to()).frame(T).box(a + 0.05, y + 0.05, 0.034, e - 0.05, y + h * (k ? 0.72 : 0.96), 0.037, lit ? '#e9b56a' : { c: k ? '#8f9c95' : '#b7a98d', s: 'fabric' }, 'k'); casement(q, a, e, y, y + h, 0.037, WHITE, { f: 0.06 }); const [z0, z1, t] = [0.034, 0.087, y + h]; q.quad([a, y, z0], [a, y, z1], [a, t, z1], [a, t, z0], WHITE); q.quad([e, y, z1], [e, y, z0], [e, t, z0], [e, t, z1], WHITE); q.quad([a, t, z1], [e, t, z1], [e, t, z0], [a, t, z0], WHITE); q.quad([a, y, z0], [e, y, z0], [e, y, z1], [a, y, z1], WHITE); }, dor = (T, u, y, c, no) => { const q = b.to().frame(T); q.box(u - 0.58, y, 0, u + 0.58, y + 2.4, 0.04, WHITE, 'kb'); q.box(u - 0.45, y + 0.005, 0.04, u + 0.45, y + 2.2, 0.055, c, 'k'); for (const [p, r] of [[0.15, 0.85], [1.0, 1.35], [1.5, 2.08]]) q.box(u - 0.33, y + p, 0.055, u + 0.33, y + r, 0.067, c, 'k'); q.tube([u + 0.37, y + 1.05, 0.055], [u + 0.37, y + 1.05, 0.1], 0.026, 0.02, { c: '#b8935a', s: 'metal' }, 10); q.box(u - 0.06, y + 1.6 + 0.0, 0.067, u + 0.06, y + 1.66, 0.071, { c: '#b8935a', s: 'metal' }, 'k'); void no; };
  const TR = at(X1, 0, 0, -HP), TB = at(0, 0, Z1, PI), TL = at(X0, 0, 0, HP), TF = at(0, 0, Z0, 0);
  dor(TR, 57.6, D1, { c: '#5f3f2c', s: 'wood' }); win(TR, 56.0, D1 + 0.95, 0.9, 1.5, 1); win(TR, 59.2, D1 + 0.95, 0.8, 1.5, 0, 1); dor(TR, 55.0, 0, { c: '#3f5147', s: 'plain' }); win(TR, 57.4, 1.45, 1.2, 1.5, 0, 1);
  win(TB, 19.9, D1 + 0.95, 1.1, 1.7, 0); win(TB, 17.4, D2 + 0.95, 1.1, 1.6, 0, 1); win(TB, 19.9, D2 + 0.95, 1.1, 1.6, 1); win(TL, -58.0, D1 + 0.95, 1.0, 1.6, 1);
  // glass roof: iron trusses under milky panes (the panes themselves glow by day: h62f.js)
  g.frame(); for (let z = Z0 + 0.05; z < Z1; z += 1.8) { g.box(X0, ROOF - 0.3, z - 0.02, X1, ROOF - 0.24, z + 0.02, IR); g.box(X0, ROOF - 0.05, z - 0.025, X1, ROOF - 0.005, z + 0.025, IR, 't'); for (let i = 0; i < 8; i++) { const x = X0 + ((X1 - X0) * i) / 8, w = (X1 - X0) / 8; g.tube([x, ROOF - (i % 2 ? 0.05 : 0.27), z], [x + w, ROOF - (i % 2 ? 0.27 : 0.05), z], 0.012, 0.012, IR, 5); } } for (let i = 0; i <= 12; i++) { const x = X0 + ((X1 - X0) * i) / 12; g.box(x - 0.012, ROOF - 0.035, Z0, x + 0.012, ROOF - 0.006, Z1, IR, 't'); }
}
