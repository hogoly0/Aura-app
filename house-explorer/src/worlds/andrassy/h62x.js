// No. 62., second floor and attic: the antique collector's flat. Rooms, walls, windows, doors, the second flight of the courtyard stairs, the gallery in front of the flat,
// the spiral stair behind the bookcase and the stargazer's dome. Everything loose in h62xf.js (rooms), h62xp.js (riddle) and h62xo.js (observatory).
import { casement } from './facade.js';
import { at, block, blockAt, surface, Y, OPP } from './kit.js';
import { pane64, trim64, ho } from './h64k.js';
import { rail, newel, slope as _s } from './h61k.js';
void _s;
const PI = Math.PI, HP = PI / 2, TAU = PI * 2, WARM = '#ffd7a2', SOFT = '#ffe6c6', DAYL = '#eef0ea';
export const E1 = Y.d1, E2 = Y.d2, E3 = Y.d3, TOP = 12.9, AX = Array.from({ length: 6 }, (_, k) => -8 - (20 / 6) * (k + 0.5));
export const IVO = { c: '#e9e2d2', s: 'plain' }, WALN = { c: '#5f3f2a', s: 'wood' }, WALD = { c: '#4a3020', s: 'wood' }, BRAS = { c: '#b8935a', s: 'metal' }, STO = { c: '#cfc5b3', s: 'concrete' }, KERX = { c: '#cdbd9c', s: 'plain', m: 'cement' }, OLDW = { c: '#e6ddcb', s: 'plaster' }, IRO = { c: '#46554e', s: 'plain' }, OAKR = { c: '#a87a4a', s: 'wood' }, PARQ = { c: '#96683f', s: 'plain', m: 'parquet' }, NIGHT = { c: '#8a94b6', s: 'plaster' }, BOARDS = { c: '#7d5a3a', s: 'plain', m: 'boards' };
const pl = (c) => ({ c, s: 'plaster' }), CE = pl('#efe8da'), R = (id, name, lvl, r, o) => ({ id, name, home: 'h62', lvl, lvls: [+lvl[1]], r, modern: false, ...o });
/** courtyard side: the flight along the back wall, the new gallery on the left */
export const FL2 = { x0: -14.76, x1: -20.5, z0: 59.0, z1: 60.3, n: 25 }, LGX = -20.5, YZ0 = 51.2, YZ1 = 60.3, YX0 = -21.6, YGZ = 52.76;
/** spiral stair: axis, radius, first and last angle, treads; hole in the floor above */
export const SP = { x: -26.35, z: 59.05, r: 1.16, a0: (-70 * PI) / 180, a1: (240 * PI) / 180, n: 22, hx: -25.1, hz: 57.8 };
/** dome: axis, radius of the drum, springing line, rise, plane that cuts it off towards the alcove, ceiling of the alcove, half width of the slit */
export const DM = { x: -24.7, z: 54.1, r: 2.7, y: 14.7, h: 2.22, cut: 2.1, ceil: 16.14, s: 0.48, ta: 0.72, tb: 1.86 };
export const ROOMSREG = [
  R('drel', 'Régiséggyűjtő: óraszoba', 'd2', [-21.6, 45.8, -17.9, 51.0], { floor: { c: '#c9bda8', s: 'plain', m: 'marble' }, wall: pl('#7f8f84'), lamps: [[-19.75, 2.75, 48.4, 2.1, WARM], [-21.2, 1.9, 46.6, 0.7, WARM], [-18.3, 1.9, 50.4, 0.7, WARM]], day: [[-19.7, 2.0, 46.6, 3.4, DAYL]], at: [-19.0, 50.3, 0.2] }),
  R('drkt', 'Régiséggyűjtő: könyvtár', 'd2', [-27.6, 45.8, -21.8, 55.5], { floor: PARQ, wall: pl('#5f6e62'), lamps: [[-24.7, 2.7, 47.2, 2.2, WARM], [-26.25, 2.75, 52.0, 2.2, WARM], [-23.15, 2.75, 52.0, 2.2, WARM]], day: [[-24.7, 2.1, 47.0, 4.4, DAYL]], at: [-22.6, 48.2, HP - 0.1] }),
  R('drsz', 'Régiséggyűjtő: dolgozószoba', 'd2', [-24.6, 55.7, -21.8, 60.3], { floor: PARQ, wall: pl('#4f6272'), lamps: [[-23.2, 2.7, 58.0, 1.9, WARM], [-22.4, 1.35, 57.2, 0.8, '#ffc98a']], day: [[-22.4, 1.9, 57.6, 1.6, DAYL]], at: [-23.15, 56.2, PI] }),
  R('drtr', 'Titkos páncélszoba', 'd2', [-27.6, 55.7, -24.8, 60.3], { floor: { c: '#b9ab95', s: 'plain', m: 'terrazzo' }, wall: { c: '#c9a78c', s: 'plain', m: 'brick' }, lamps: [[-25.6, 2.5, 56.7, 1.5, '#ffc98a'], [-26.4, 2.2, 59.0, 0.9, '#ffb870']], at: [-26.3, 56.7, -HP], raw: true }),
  R('drsa', 'Régiséggyűjtő: szalon', 'd2', [-17.7, 45.8, -11.4, 51.0], { floor: PARQ, wall: pl('#9a5f52'), lamps: [[-14.6, 2.7, 48.4, 2.7, WARM], [-17.2, 1.7, 50.4, 0.8, WARM], [-11.9, 1.7, 46.4, 0.8, WARM]], day: [[-14.65, 2.1, 46.9, 4.6, DAYL]], at: [-17.0, 48.9, -HP] }),
  R('drko', 'Régiséggyűjtő: ebédlőkonyha', 'd2', [-11.2, 45.8, -8.4, 51.0], { floor: { c: '#ffffff', s: 'plain', m: 'checker' }, wall: pl('#cdbf9c'), lamps: [[-9.8, 2.5, 47.4, 1.7, WARM], [-9.8, 2.7, 49.9, 1.3, SOFT]], day: [[-9.7, 2.0, 46.8, 2.2, DAYL]], at: [-10.55, 49.6, -0.55] }),
  R('drfo', 'Régiséggyűjtő: képes folyosó', 'd2', [-13.2, 51.2, -12.0, 54.2], { floor: PARQ, wall: pl('#7f8f84'), lamps: [[-12.6, 2.7, 52.7, 1.3, WARM]], at: [-12.6, 51.7, PI] }),
  R('drfu', 'Régiséggyűjtő: fürdőszoba', 'd2', [-11.8, 51.2, -8.4, 54.2], { floor: { c: '#c9bda8', s: 'plain', m: 'marble' }, wall: pl('#9fb0a8'), lamps: [[-10.1, 2.8, 52.7, 1.8, SOFT], [-8.8, 1.9, 53.4, 0.6, SOFT]], at: [-11.3, 53.2, -HP + 0.3] }),
  R('drha', 'Régiséggyűjtő: hálószoba', 'd2', [-13.2, 54.4, -8.4, 60.3], { floor: PARQ, wall: pl('#7d86a0'), lamps: [[-10.8, 2.7, 57.4, 2.1, WARM], [-8.8, 1.2, 56.1, 0.7, '#ffc98a'], [-8.8, 1.2, 58.7, 0.7, '#ffc98a']], day: [[-12.6, 1.9, 57.2, 2.2, DAYL]], at: [-12.4, 55.2, PI + 0.62] }),
  R('drcs', 'Csillagda a padláson', 'd3', [-27.6, 51.2, -21.8, 60.3], { floor: BOARDS, wall: NIGHT, lamps: [[-24.7, 2.7, 54.1, 1.6, '#ffcf96'], [-23.6, 1.9, 57.4, 1.4, WARM], [-26.7, 1.3, 54.4, 0.8, '#ffb870'], [-22.3, 1.3, 59.6, 0.6, '#ffb870']], at: [-24.7, 56.9, 0], raw: true }),
];
export const OUTREG = { dfo2: ['Függőfolyosó a régiséggyűjtő ajtajánál (62.)', -17.2, 51.95, HP, 9.2] };
const by = Object.fromEntries(ROOMSREG.map((r) => [r.id, r]));
/** court window with two casements in a 20 cm wall */
const court = (B, casing, axis, c, h, col = IVO) => { casing('d2', axis, c, 0.2, h, { col, head: false, w: 0.09 }); const T = axis === 'x' ? at(0, 0, c, 0) : at(c, 0, 0, -HP), g = B.d2.to().frame(T); casement(g, h.a0, h.a1, h.y0, h.y1, 0, col, { f: 0.055 }); casement(g.frame({ ...T, c: -T.c, s: -T.s }), -h.a1, -h.a0, h.y0, h.y1, 0, col, { f: 0.055 }); g.frame(T); B.d2.to('glass').frame(T).quad([h.a0 + 0.05, h.y0 + 0.05, 0], [h.a1 - 0.05, h.y0 + 0.05, 0], [h.a1 - 0.05, h.y1 - 0.05, 0], [h.a0 + 0.05, h.y1 - 0.05, 0], '#dfeaec'); g.quad([h.a0, h.y0, 0.1], [h.a1, h.y0, 0.1], [h.a1, h.y0, -0.1], [h.a0, h.y0, -0.1], col); for (const s of [-1, 1]) g.box(h.a0 - 0.12, h.y0 - 0.035, s > 0 ? 0.1 : -0.16, h.a1 + 0.12, h.y0 - 0.001, s > 0 ? 0.16 : -0.1, col); };
/** the measures other files need: openings of the flat */
export const HOLE = { front: ho(-19.5, -18.45, E2, E2 + 2.35), lib: ho(48.6, 49.9, E2, E2 + 2.45), sal: ho(48.6, 49.9, E2, E2 + 2.45), kit: ho(49.55, 50.45, E2, E2 + 2.15), pas: ho(-13.05, -12.15, E2, E2 + 2.15), bed: ho(-13.05, -12.15, E2, E2 + 2.15), bath: ho(53.05, 53.9, E2, E2 + 2.1), std: ho(-23.7, -22.75, E2, E2 + 2.15), sec: ho(-26.75, -25.65, E2, E2 + 2.36), w1: ho(54.0, 55.1, E2 + 0.95, E2 + 2.6), w2: ho(57.05, 58.15, E2 + 0.95, E2 + 2.6), w3: ho(52.0, 52.9, E2 + 0.95, E2 + 2.6), w4: ho(55.5, 56.5, E2 + 0.95, E2 + 2.6), w5: ho(57.9, 58.9, E2 + 0.95, E2 + 2.6) };

export function shellReg({ B, wall, door, casing, dressRoom }) {
  const O = B.out62, ZI = OPP + 0.6, h = HOLE, W = (axis, c, t, a, e, sides, hs) => wall('d2', axis, c, t, a, e, E2, TOP, sides, hs);
  // ---- facade with its six windows
  const WI = AX.map((x) => ho(x - 0.65, x + 0.65, E2 + 0.95, 12.35));
  for (const [a, e, id] of [[-28, -21.7, 'drkt'], [-21.7, -17.8, 'drel'], [-17.8, -11.3, 'drsa'], [-11.3, -8, 'drko']]) W('x', OPP + 0.3, 0.6, a, e, [null, id], WI.filter((q) => q.a0 > a && q.a1 < e));
  for (const q of WI) { pane64(O, B.d2, at(-8, 0, OPP, PI), -8 - q.a1, -8 - q.a0, q.y0, q.y1, 0.6, IVO, IVO); trim64(B.d2, at(0, 0, ZI, 0), q.a0, q.a1, q, E2, IVO, IVO); }
  // ---- party walls, inner walls
  W('z', -27.8, 0.4, OPP, 55.6, [null, 'drkt']); W('z', -27.8, 0.4, 55.6, 60.7, [null, 'drtr']); W('z', -8.2, 0.4, OPP, 51.1, ['drko', null]); W('z', -8.2, 0.4, 51.1, 54.3, ['drfu', null]); W('z', -8.2, 0.4, 54.3, 60.7, ['drha', null]);
  const dr = (id, axis, c, a, e, sides, q, o = {}) => { W(axis, c, 0.2, a, e, sides, [q]); door(id, 'd2', axis, c, 0.2, q, { col: IVO, ...o }); };
  dr('drajto', 'x', 51.1, -21.7, -17.8, ['drel', 'dudv'], h.front, { to: -1, hinge: 1, col: WALN, name: 'a régiséggyűjtő ajtaja', off: -0.03 });
  W('x', 51.1, 0.2, -17.8, -13.3, ['drsa', 'dudv']); dr('drfoly', 'x', 51.1, -13.3, -11.3, ['drsa', 'drfo'], h.pas, { to: -1, hinge: 0, name: 'ajtó a képes folyosóra' }); W('x', 51.1, 0.2, -11.3, -8, ['drko', 'drfu']);
  dr('drkonyv', 'z', -21.7, OPP, 51.1, ['drkt', 'drel'], h.lib, { to: -1, double: true, glass: true, name: 'a könyvtár ajtaja' }); dr('drszalon', 'z', -17.8, OPP, 51.1, ['drel', 'drsa'], h.sal, { to: 1, double: true, glass: true, name: 'a szalon ajtaja' }); dr('drkony', 'z', -11.3, OPP, 51.1, ['drsa', 'drko'], h.kit, { to: 1, hinge: 1, name: 'konyhaajtó' });
  W('z', -11.9, 0.2, 51.1, 54.3, ['drfo', 'drfu'], [h.bath]); door('drfurdo', 'd2', 'z', -11.9, 0.2, h.bath, { col: IVO, to: 1, hinge: 1, name: 'fürdőajtó' }); W('x', 54.3, 0.2, -13.3, -11.9, ['drfo', 'drha'], [h.bed]); door('drhalo', 'd2', 'x', 54.3, 0.2, h.bed, { col: IVO, to: 1, hinge: 0, name: 'a hálószoba ajtaja' }); W('x', 54.3, 0.2, -11.9, -8, ['drfu', 'drha']);
  W('x', 55.6, 0.2, -28, -24.7, ['drkt', 'drtr'], [h.sec]); W('x', 55.6, 0.2, -24.7, -21.7, ['drkt', 'drsz'], [h.std]); door('drdolg', 'd2', 'x', 55.6, 0.2, h.std, { col: WALN, to: 1, hinge: 1, name: 'a dolgozószoba ajtaja' });
  W('z', -24.7, 0.2, 55.6, 60.4, ['drtr', 'drsz']); W('x', 60.4, 0.2, -28, -24.7, ['drtr', null]); W('x', 60.4, 0.2, -24.7, -21.7, ['drsz', null]); W('x', 60.4, 0.2, -13.3, -8, ['drha', null]);
  W('z', -21.7, 0.2, 51.1, 55.6, ['drkt', 'dudv'], [h.w1]); W('z', -21.7, 0.2, 55.6, 60.4, ['drsz', 'dudv'], [h.w2]); W('z', -13.3, 0.2, 51.1, 54.3, ['dudv', 'drfo'], [h.w3]); W('z', -13.3, 0.2, 54.3, 60.4, ['dudv', 'drha'], [h.w4, h.w5]);
  for (const k of ['w1', 'w2', 'w3', 'w4', 'w5']) court(B, casing, 'z', k < 'w3' ? -21.7 : -13.3, h[k]);
  casing('d2', 'x', 55.6, 0.2, h.sec, { col: WALD, head: false, w: 0.06 });
  // beam where the old bearing wall stood
  { const g = B.d2.to().frame(); g.box(-27.6, TOP - 0.34, 50.92, -21.8, TOP - 0.0005, 51.28, IVO, 'lrt'); g.box(-27.6, TOP - 0.36, 50.9, -21.8, TOP - 0.31, 51.3, IVO, 'lr'); }
  for (const r of ROOMSREG) if (r.lvl === 'd2' && r.id !== 'drtr') dressRoom(r, IVO);
  gallery(B); spiral(B); attic(B, wall, casing);
}
/** handrail of a flight along x: same section as the one along z */
function slopeX(b, z, xa, xe, yf, H = 0.98) {
  const g = b.to().frame(), P = (x, dy) => [x, yf(x) + dy, z], L = Math.abs(xe - xa), n = Math.round(L / 0.112), s = Math.sign(xe - xa), w = 0.025, h = 0.02, p = P(Math.max(xa, xe), H + 0.02), q = P(Math.min(xa, xe), H + 0.02), A = (o, i, j) => [o[0], o[1] + j * h, o[2] + i * w];
  const [a, c, d, e] = [A(p, -1, -1), A(p, 1, -1), A(p, 1, 1), A(p, -1, 1)], [f, k, l, m] = [A(q, -1, -1), A(q, 1, -1), A(q, 1, 1), A(q, -1, 1)], Q = (...v) => g.quad(...v, OAKR, [0, 0, 1, 20]); Q(m, l, d, e); Q(k, f, a, c); Q(k, c, d, l); Q(a, f, m, e); Q(c, a, e, d); Q(f, k, l, m);
  g.tube(P(xa, 0.1), P(xe, 0.1), 0.009, 0.009, IRO, 6); for (let i = 1; i < n; i++) { const x = xa + (s * L * i) / n; g.box(x - 0.006, yf(x) + 0.1, z - 0.006, x + 0.006, yf(x) + H, z + 0.006, IRO, 'tb'); }
  const N = Math.round(L / 0.5); for (let i = 0; i < N; i++) { const u = xa + (s * L * i) / N, v = xa + (s * L * (i + 1)) / N; block(Math.min(u, v), Math.min(yf(u), yf(v)) - 0.1, z - 0.02, Math.max(u, v), Math.max(yf(u), yf(v)) + 0.95, z + 0.02, 'korlát'); }
}
function gallery(B) {
  const b = B.d0, g = b.to().frame(), { x0, x1, z0, z1, n } = FL2, H = (E2 - E1) / n, t = (x0 - x1) / (n - 1), yf = (x) => E1 + ((x0 - x) / t + 0.5) * H;
  surface(x1, z0, x0, z1, (x) => Math.min(E2, Math.max(E1, E1 + ((x0 - x) / t + 1) * H)), 'lépcső');
  // limestone steps on a sloping slab; the string on the open side
  for (let i = 0; i < n - 1; i++) { const a = x0 - i * t, e = a - t, y = E1 + (i + 1) * H; g.box(e, y - H - 0.01, z0, a + 0.02, y, z1, STO, 'lf'); block(e, y - 0.42, z0, a, y - 0.01, z1, 'lépcső'); }
  { const A = x0, E = x1, y0 = E1 - 0.16, ye = E2 - 2 * H - 0.05, k = x0 - (0.05 + H - 0.16) * (t / H), zs = z0 + 0.004, bot = (p, a, q, e) => g.quad([p, a, z0], [p, a, z1], [q, e, z1], [q, e, z0], OLDW); bot(A, y0, k, y0); bot(k, y0, E, ye); // soffit just below the lowest corners of the steps, level where it meets the gallery
    g.quad([E, ye, z0], [E, ye, z1], [E, E2 - 0.16, z1], [E, E2 - 0.16, z0], OLDW); g.quad([E + 0.003, E2 - H - 0.01, z1], [E + 0.003, E2 - H - 0.01, z0], [E + 0.003, E2 - 0.15, z0], [E + 0.003, E2 - 0.15, z1], STO); g.quad([A, y0, zs], [k, y0, zs], [E, ye, zs], [E, E2 - H, zs], OLDW); g.tri([A, y0, zs], [E, E2 - H, zs], [A, E1, zs], OLDW); }
  slopeX(b, z0 + 0.035, x0 - 0.03, x1 + 0.0, yf); newel(b, x0 + 0.03, z0 + 0.035, E1); newel(b, x1 - 0.03, z0 + 0.035, E2);
  // new gallery along the left wall
  g.box(YX0, E2 - 0.16, YGZ, LGX, E2 - 0.004, YZ1, STO, 'l'); g.quad([YX0, E2, YZ1], [LGX, E2, YZ1], [LGX, E2, YGZ], [YX0, E2, YGZ], KERX); surface(YX0, YGZ, LGX, YZ1, E2, 'gang'); surface(YX0, YZ0, -13.4, YGZ, E2, 'gang'); surface(-14.76, YGZ, -13.4, YZ1, E2, 'gang');
  for (const z of [54.4, 56.4, 58.4]) { g.box(YX0, E2 - 0.24, z - 0.03, LGX - 0.05, E2 - 0.16, z + 0.03, IRO, 'lt'); g.tube([YX0 + 0.02, E2 - 0.9, z], [LGX - 0.35, E2 - 0.24, z], 0.022, 0.022, IRO, 6); }
  rail(b, LGX - 0.03, YGZ - 0.03, LGX - 0.03, z0 + 0.035, E2); newel(b, LGX - 0.03, YGZ - 0.03, E2);
}
// ------------------------------------------------------------------ the spiral stair in the vault
export const spY = (i) => E2 + (i * (E3 - E2)) / SP.n;
function spiral(B) {
  const b = B.d2, g = b.to().frame(), { x: cx, z: cz, r, a0, a1, n, hx, hz } = SP, m = n - 1, da = (a1 - a0) / m, P = (a, q, y) => [cx + Math.cos(a) * q, y, cz + Math.sin(a) * q], [X0, Z0, X1, Z1] = by.drtr.r, WD = { c: '#8a5f3a', s: 'wood' };
  // floor and ceiling of the vault, the ceiling with the hole
  g.quad([X0, E2, Z1], [X1, E2, Z1], [X1, E2, Z0], [X0, E2, Z0], by.drtr.floor); surface(X0, Z0, X1, Z1, E2, 'drtr');
  for (const [a, c, e, f] of [[X0, Z0, X1, hz], [hx, hz, X1, Z1]]) g.quad([a, TOP, c], [e, TOP, c], [e, TOP, f], [a, TOP, f], CE);
  g.quad([X0, TOP, hz], [hx, TOP, hz], [hx, E3, hz], [X0, E3, hz], WD); g.quad([hx, TOP, hz], [hx, TOP, Z1], [hx, E3, Z1], [hx, E3, hz], WD); g.quad([X0, TOP, Z1], [X0, TOP, hz], [X0, E3, hz], [X0, E3, Z1], by.drtr.wall); g.quad([hx, TOP, Z1], [X0, TOP, Z1], [X0, E3, Z1], [hx, E3, Z1], by.drtr.wall);
  // iron pole, wedge treads of oak on iron, brass ball
  g.lathe([[0.13, E2 + 0.001], [0.13, E2 + 0.03], [0.06, E2 + 0.05], [0.045, E2 + 0.08], [0.045, E3 + 1.08], [0.06, E3 + 1.09], [0.06, E3 + 1.11], [0.001, E3 + 1.12]], cx, cz, IRO, 14); block(cx - 0.06, E2, cz - 0.06, cx + 0.06, E3 + 1.1, cz + 0.06, 'orsó');
  const wedge = (A, E, y, c, th = 0.045, R1 = r) => { const p = [P(A, 0.04, y), P(E, 0.04, y), P(E, R1, y), P((A + E) / 2, R1, y), P(A, R1, y)], d = ([x, , z]) => [x, y - th, z], q = p.map(d); g.quad(p[0], p[1], p[2], p[3], c); g.quad(p[0], p[3], p[4], p[4], c); g.quad(q[1], q[0], q[3], q[2], c); g.quad(q[3], q[0], q[4], q[4], c); g.quad(p[4], q[4], q[0], p[0], c); g.quad(p[1], q[1], q[2], p[2], c); g.quad(p[2], q[2], q[3], p[3], c); g.quad(p[3], q[3], q[4], p[4], c); };
  for (let i = 0; i < m; i++) { const A = a0 + i * da, y = spY(i + 1), am = A + da / 2; wedge(A - 0.03, A + da, y, WD); g.tube(P(A, 0.05, y - 0.06), P(A, r - 0.02, y - 0.06), 0.012, 0.01, IRO, 5);
    if (y - 0.3 < E2 + 1.75) blockAt(cx + Math.cos(am) * 0.66, cz + Math.sin(am) * 0.66, 0.94, 0.17, -am, E2, y - 0.03, 'lépcső'); else blockAt(cx + Math.cos(am) * 0.66, cz + Math.sin(am) * 0.66, 0.94, 0.17, -am, y - 0.2, y - 0.03, 'lépcső');
    const open = i >= m - 2; if (!open) { g.tube(P(A + 0.02, r - 0.015, y), P(A + 0.02, r - 0.015, y + 0.95), 0.009, 0.009, IRO, 6); g.tube(P(A + 0.02 + da / 2, r - 0.015, y), P(A + 0.02 + da / 2, r - 0.015, y + 1.03), 0.009, 0.009, IRO, 6); if (i < m - 3) for (let k = 0; k < 2; k++) g.tube(P(A + 0.02 + (k * da) / 2, r - 0.015, y + 0.95 + (k * 0.186) / 2), P(A + 0.02 + ((k + 1) * da) / 2, r - 0.015, y + 0.95 + ((k + 1) * 0.186) / 2), 0.02, 0.02, OAKR, 8); blockAt(cx + Math.cos(am) * (r + 0.01), cz + Math.sin(am) * (r + 0.01), 0.03, da * r, -am, y - 0.1, y + 1, 'korlát'); } }
  surface(cx - r, cz - r, cx + r, cz + r, (x, z) => { let a = Math.atan2(z - cz, x - cx); while (a < a0 - 0.0001) a += TAU; return spY(Math.min(m, Math.floor((a - a0) / da) + 1)); }, 'csigalépcső', (x, z) => { const q = Math.hypot(x - cx, z - cz); let a = Math.atan2(z - cz, x - cx); while (a < a0) a += TAU; return q < r && q > 0.05 && a <= a1; });
  // landing: the wedge between the last tread and the edge of the floor
  const top = B.d3.to().frame(), W = (a) => { const q = (hz - cz) / Math.sin(a); return [cx + Math.cos(a) * q, hz]; }, [lx] = W(a1), aE = (292 * PI) / 180, [ex] = W(aE); top.quad([lx, E3, hz], [cx, E3, cz], [ex, E3, hz], [ex, E3, hz], WD); top.quad([cx, E3 - 0.05, cz], [lx, E3 - 0.05, hz], [ex, E3 - 0.05, hz], [ex, E3 - 0.05, hz], WD); top.quad([cx, E3 - 0.05, cz], [ex, E3 - 0.05, hz], [ex, E3, hz], [cx, E3, cz], WD); top.quad([lx, E3 - 0.05, hz], [cx, E3 - 0.05, cz], [cx, E3, cz], [lx, E3, hz], WD);
  surface(lx, hz - 0.01, ex, cz, E3, 'pihenő', (x, z) => { let a = Math.atan2(z - cz, x - cx); while (a < a1 - 0.2) a += TAU; return a >= a1 - 0.001 && a <= aE; });
  // guard round the hole
  rail(B.d3, ex, hz - 0.04, hx + 0.04, hz - 0.04, E3); newel(B.d3, ex, hz - 0.04, E3); newel(B.d3, hx + 0.04, hz - 0.04, E3); rail(B.d3, hx + 0.04, hz - 0.04, hx + 0.04, Z1, E3); rail(B.d3, X0, hz - 0.04, lx - 0.06, hz - 0.04, E3); newel(B.d3, lx - 0.06, hz - 0.04, E3);
  { const L = Math.hypot(ex - cx, hz - cz), k = Math.atan2(-(hz - cz), ex - cx), T = at(cx, E3, cz, k), q = B.d3.to().frame(T); q.box(0.04, 1.02, -0.025, L, 1.06, 0.025, OAKR); for (let i = 1; i < 10; i++) q.box((L * i) / 10 - 0.006, 0, -0.006, (L * i) / 10 + 0.006, 1.02, 0.006, IRO, 'tb'); blockAt((cx + ex) / 2, (cz + hz) / 2, L, 0.04, k, E3 - 0.1, E3 + 1.1, 'korlát'); }
}
// ------------------------------------------------------------------ attic: alcove with the stair, the dome with its drum
export const domeK = (x) => Math.sqrt(Math.max(0, 1 - (x / DM.r) ** 2));
/** point of the shell: x across, t = angle from the horizontal on the alcove side over the crown */
export const domeP = (x, t, e = 0) => { const k = domeK(x); return [DM.x + x, DM.y + (DM.h + e) * k * Math.sin(t), DM.z + (DM.r + e) * k * Math.cos(t)]; };
function attic(B, wall) {
  const b = B.d3, g = b.to().frame(), r = by.drcs, [X0, Z0, X1, Z1] = r.r, { hx, hz } = SP, F = r.floor, zc = DM.z + DM.cut, IN = { c: '#45517f', s: 'plaster' }, PALE = pl('#d9d2c2');
  for (const [a, c, e, f] of [[X0, Z0, X1, hz], [hx, hz, X1, Z1]]) { g.quad([a, E3, f], [e, E3, f], [e, E3, c], [a, E3, c], F); surface(a, c, e, f, E3, 'drcs'); }
  const W = (axis, c, a, e, s) => wall('d3', axis, c, 0.2, a, e, E3, DM.ceil, s); W('z', -27.7, zc, 60.5, [null, 'drcs']); W('z', -21.7, zc, 60.5, ['drcs', null]); W('x', 60.4, -27.8, -21.6, ['drcs', null]);
  g.quad([X0, DM.ceil, zc], [X1, DM.ceil, zc], [X1, DM.ceil, Z1], [X0, DM.ceil, Z1], PALE);
  // drum: 1.4 m of wainscot, gilt ring
  const N = 26, lim = Math.asin(DM.cut / DM.r), A0 = lim, A1 = -PI - lim, P = (a, q, y) => [DM.x + Math.cos(a) * q, y, DM.z + Math.sin(a) * q], GOLD = { c: '#c29a55', s: 'metal' };
  for (let i = 0; i < N; i++) { const a = A0 + ((A1 - A0) * i) / N, e = A0 + ((A1 - A0) * (i + 1)) / N, am = (a + e) / 2, sg = DM.r * Math.abs(e - a); const Q = (R0, y0, y1, c) => g.quad(P(e, R0, y0), P(a, R0, y0), P(a, R0, y1), P(e, R0, y1), c); Q(DM.r, E3, DM.y, WALN); Q(DM.r - 0.02, E3, E3 + 0.14, WALD); g.quad(P(e, DM.r, E3 + 0.14), P(e, DM.r - 0.02, E3 + 0.14), P(a, DM.r - 0.02, E3 + 0.14), P(a, DM.r, E3 + 0.14), WALD);
    { const u = Math.min(0.06, sg * 0.14), v = u / DM.r, a2 = a - v, e2 = e + v; g.quad(P(e2, DM.r - 0.014, E3 + 0.26), P(a2, DM.r - 0.014, E3 + 0.26), P(a2, DM.r - 0.014, DM.y - 0.18), P(e2, DM.r - 0.014, DM.y - 0.18), { c: '#6d4a32', s: 'wood' }); for (const y of [E3 + 0.26, DM.y - 0.18]) g.tube(P(a2, DM.r - 0.012, y), P(e2, DM.r - 0.012, y), 0.007, 0.007, GOLD, 4); for (const x of [a2, e2]) g.tube(P(x, DM.r - 0.012, E3 + 0.26), P(x, DM.r - 0.012, DM.y - 0.18), 0.007, 0.007, GOLD, 4); }
    g.quad(P(e, DM.r - 0.05, DM.y - 0.07), P(a, DM.r - 0.05, DM.y - 0.07), P(a, DM.r - 0.05, DM.y + 0.02), P(e, DM.r - 0.05, DM.y + 0.02), GOLD); g.quad(P(e, DM.r - 0.05, DM.y + 0.02), P(a, DM.r - 0.05, DM.y + 0.02), P(a, DM.r + 0.01, DM.y + 0.02), P(e, DM.r + 0.01, DM.y + 0.02), GOLD); g.quad(P(a, DM.r - 0.05, DM.y - 0.07), P(e, DM.r - 0.05, DM.y - 0.07), P(e, DM.r, DM.y - 0.07), P(a, DM.r, DM.y - 0.07), GOLD);
    blockAt(DM.x + Math.cos(am) * (DM.r + 0.08), DM.z + Math.sin(am) * (DM.r + 0.08), 0.16, sg + 0.06, -am, E3 - 0.1, 17, 'dob'); }
  // shell in slices across x; the slit stays open between ta and tb
  const s = b.to('soft').frame(), xs = [DM.s, 0.75, 1.0, 1.2, 1.4, 1.54, 1.63, 1.68, Math.sqrt(DM.r ** 2 - DM.cut ** 2), 1.9, 2.15, 2.38, 2.56, 2.66, DM.r]; const T0 = (x) => { const k = DM.r * domeK(x); return k <= DM.cut ? 0 : Math.acos(DM.cut / k); };
  const strip = (xa, xe, ta, te, n) => { for (let j = 0; j < n; j++) { const f = (x, q) => { const [a, e] = [ta(x), te(x)]; return domeP(x, a + ((e - a) * q) / n); }; s.quad(f(xe, j), f(xa, j), f(xa, j + 1), f(xe, j + 1), IN); } };
  for (let i = 0; i < xs.length - 1; i++) { strip(xs[i], xs[i + 1], T0, () => PI, 18); strip(-xs[i + 1], -xs[i], T0, () => PI, 18); } for (let i = 0; i < 4; i++) { const a = -DM.s + (DM.s * i) / 2, e = a + DM.s / 2; strip(a, e, T0, () => DM.ta, 1); strip(a, e, () => DM.tb, () => PI, 12); }
  // gilt ribs, frame of the slit
  for (const sx of [-1, 1]) { for (const x of [DM.s + 0.03, 1.25, 2.0]) for (let j = 0; j < 20; j++) { const a = T0(x), p = domeP(sx * x, a + ((PI - a) * j) / 20, -0.012), q = domeP(sx * x, a + ((PI - a) * (j + 1)) / 20, -0.012); g.tube(p, q, x < 0.6 ? 0.024 : 0.014, x < 0.6 ? 0.024 : 0.014, GOLD, 6); } } for (const t of [DM.ta, DM.tb]) g.tube(domeP(-DM.s, t, -0.012), domeP(DM.s, t, -0.012), 0.024, 0.024, GOLD, 6);
  // wall towards the alcove with the opening that follows the shell, gilt moulding
  { const M = 28, pts = []; const half = Math.sqrt(DM.r ** 2 - DM.cut ** 2); for (let i = 0; i <= M; i++) { const x = -half * Math.cos((PI * i) / M), y = DM.y + DM.h * Math.sqrt(Math.max(0, 1 - (x * x + DM.cut ** 2) / DM.r ** 2)); pts.push([DM.x + x, y]); } const za = zc + 0.004, c = PALE; g.quad([X0, E3, za], [DM.x - half, E3, za], [DM.x - half, DM.ceil, za], [X0, DM.ceil, za], c); g.quad([DM.x + half, E3, za], [X1, E3, za], [X1, DM.ceil, za], [DM.x + half, DM.ceil, za], c);
    for (let i = 0; i < M; i++) { const [a, y] = pts[i], [e, v] = pts[i + 1]; g.quad([a, y, za], [e, v, za], [e, DM.ceil, za], [a, DM.ceil, za], c); g.tube([a, y, za], [e, v, za], 0.03, 0.03, GOLD, 6); } for (const sx of [-1, 1]) { g.box(DM.x + sx * half - 0.04, E3, zc - 0.02, DM.x + sx * half + 0.04, DM.y, zc + 0.05, WALN, 'b'); block(sx < 0 ? X0 : DM.x + half - 0.02, E3 - 0.1, zc - 0.12, sx < 0 ? DM.x - half + 0.02 : X1, 17, zc, 'dob'); } }
  // copper dome on the roof
  { const o = B.out62.to().frame(), COP = { c: '#6f9a86', s: 'plain' }, y0 = 21.42, RR = 2.75, u = 24, K = (a, q, y) => [DM.x + Math.cos(a) * q, y, DM.z + 1.6 + Math.sin(a) * q]; for (let i = 0; i < u; i++) { const a = (TAU * i) / u, e = (TAU * (i + 1)) / u; o.quad(K(e, RR, y0), K(a, RR, y0), K(a, RR, y0 + 0.9), K(e, RR, y0 + 0.9), OLDW); o.quad(K(a, RR + 0.1, y0 + 0.9), K(e, RR + 0.1, y0 + 0.9), K(e, RR - 0.01, y0 + 0.9), K(a, RR - 0.01, y0 + 0.9), STO); o.quad(K(e, RR + 0.1, y0 + 0.9), K(a, RR + 0.1, y0 + 0.9), K(a, RR + 0.1, y0 + 1.02), K(e, RR + 0.1, y0 + 1.02), STO); o.quad(K(e, RR + 0.1, y0 + 1.02), K(a, RR + 0.1, y0 + 1.02), K(a, RR - 0.1, y0 + 1.02), K(e, RR - 0.1, y0 + 1.02), STO); for (let j = 0; j < 7; j++) { const p = (HP * j) / 7, q = (HP * (j + 1)) / 7, R0 = RR - 0.05; o.quad(K(e, R0 * Math.cos(p), y0 + 1.02 + R0 * 0.92 * Math.sin(p)), K(a, R0 * Math.cos(p), y0 + 1.02 + R0 * 0.92 * Math.sin(p)), K(a, R0 * Math.cos(q), y0 + 1.02 + R0 * 0.92 * Math.sin(q)), K(e, R0 * Math.cos(q), y0 + 1.02 + R0 * 0.92 * Math.sin(q)), COP); } }
    o.lathe([[0.1, y0 + 3.48], [0.16, y0 + 3.56], [0.05, y0 + 3.66], [0.02, y0 + 4.1], [0.001, y0 + 4.2]], DM.x, DM.z + 1.6, { c: '#c29a55', s: 'metal' }, 10); }
}
