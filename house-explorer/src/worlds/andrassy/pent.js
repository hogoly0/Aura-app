// Penthouse on the roof of Andrássy út 63.: a set-back glass storey behind the stone balustrade, with a terrace along the avenue.
import { archRing, archWall, CORNICE, dormer, FRAME, run } from './facade.js';
import { at, loose, block, surface, interactive, Y, CEIL, ZB } from './kit.js';

const L = 3, Y3 = Y[L], C3 = CEIL[L], XI = 12.2, XO = 12.6, ZR = -11.5, ZG = -4.35, ZO = -4.2, H = C3 - Y3, XP = 8.85, EV = C3 + 0.544, RT = 20.35, HP = Math.PI / 2;
export const K = { c: '#292624', s: 'plain' }, WHITE = { c: '#e3cb98', s: 'plaster', m: 'render' }, TRIM = { c: '#ddd1b8', s: 'concrete' }, SLATE = { c: '#565d63', s: 'plain', m: 'slate' }, ZINC = { c: '#6f7376', s: 'metal' }, DECK = { c: '#8a7058', s: 'plain', m: 'boards' };
const SCREED = { c: '#8b8783', s: 'concrete' }, OAK = { c: '#a8845c', s: 'plain', m: 'boards' }, STONE = { c: '#cfcbc4', s: 'travertine' };
const pl = (c) => ({ c, s: 'plaster' }), WARM = '#ffd9a8', room = (id, name, r, o) => ({ id, name: `Penthouse, ${name}`, lvls: [L], r, modern: true, ...o });
export const PENT = [
  room('c3party', 'partitér', [-XI, ZR, 1.7, ZG], { glass: true, floor: SCREED, wall: pl('#a89f96'), lamps: [[-10.1, 2.3, -8.75, 3.2, WARM], [-6.1, 2.6, -8.0, 2.6, WARM], [-0.9, 2.5, -8.2, 3.4, WARM], [-4.6, 2.7, -5.4, 2.2, WARM]], at: [0.6, -10.75, 2.2] }),
  room('c3gal', 'galéria', [2.1, -6.1, 6.7, ZG], { glass: true, floor: SCREED, wall: pl('#dedad3'), lamps: [[4.4, 2.6, -5.2, 2.6, WARM]], at: [2.6, -5.2, -Math.PI / 2] }),
  room('c3bed', 'hálószoba', [7.0, -8.2, XI, ZG], { glass: true, floor: OAK, wall: pl('#cbc3b8'), lamps: [[9.0, 2.6, -6.2, 2.6, WARM], [11.9, 1.0, -7.2, 0.9, '#ffc88a'], [11.9, 1.0, -5.0, 0.9, '#ffc88a']], at: [7.5, -6.6, -Math.PI / 2] }),
  room('c3bath', 'fürdőszoba', [7.0, ZR, XI, -8.35], { floor: STONE, wall: STONE, lamps: [[9.4, 2.6, -9.8, 3.4, '#fff0dc']], at: [8.6, -8.9, 0.4] }),
];

const ho = (a0, a1, y0, y1) => ({ a0, a1, y0, y1 });
export function pentShell({ B, wall, door, casing }) {
  const b = B[L], g = b.to(), G = () => b.to('glass').frame();
  const opening = (id, axis, c, t, h, o) => { casing(L, axis, c, t, h, { col: K, head: false, w: 0.05 }); if (id) door(id, L, axis, c, t, h, { frame: false, col: { c: '#3a2c22', s: 'wood' }, ...o }); };
  // ---- walls (a window over the courtyard behind the sofas)
  const win = ho(-2.7, -0.4, Y3 + 0.95, Y3 + 2.45);
  for (const [a, e, id, hs] of [[-XO, 1.9, 'c3party', [win]], [1.9, 6.85, 'stair', []], [6.85, XO, 'c3bath', []]]) wall(L, 'x', -11.75, 0.5, a, e, Y3, C3, [WHITE, id], hs);
  wall(L, 'z', -12.4, 0.4, ZB, ZO, Y3, C3, [WHITE, 'c3party']); wall(L, 'z', 12.4, 0.4, ZB, -8.275, Y3, C3, ['c3bath', WHITE]); wall(L, 'z', 12.4, 0.4, -8.275, ZO, Y3, C3, ['c3bed', WHITE]);
  const entry = ho(-11.3, -10.3, Y3, Y3 + 2.35), pass = ho(-5.95, -4.55, Y3, Y3 + 2.6), bedD = ho(-5.8, -4.9, Y3, Y3 + 2.3), bathD = ho(7.5, 8.35, Y3, Y3 + 2.3);
  wall(L, 'z', 1.9, 0.4, ZR, -6.25, Y3, C3, ['c3party', 'stair'], [entry]); wall(L, 'z', 1.9, 0.4, -6.25, ZO, Y3, C3, ['c3party', 'c3gal'], [pass]);
  wall(L, 'x', -6.25, 0.3, 1.9, 6.85, Y3, C3, ['stair', 'c3gal']);
  wall(L, 'z', 6.85, 0.3, ZR, -8.275, Y3, C3, ['stair', 'c3bath']); wall(L, 'z', 6.85, 0.3, -8.275, -6.25, Y3, C3, ['stair', 'c3bed']); wall(L, 'z', 6.85, 0.3, -6.25, ZO, Y3, C3, ['c3gal', 'c3bed'], [bedD]);
  wall(L, 'x', -8.275, 0.15, 6.85, XI, Y3, C3, ['c3bath', 'c3bed'], [bathD]);
  opening('c3door', 'z', 1.9, 0.4, entry, { to: -1, name: 'penthouse bejárata', off: -0.12 }); opening(null, 'z', 1.9, 0.4, pass);
  opening('c3d1', 'z', 6.85, 0.3, bedD, { to: 1, hinge: 1, name: 'hálószoba ajtaja', off: 0.09 }); opening('c3d2', 'x', -8.275, 0.15, bathD, { to: -1, name: 'fürdőszoba ajtaja' });
  { const { a0, a1, y0, y1 } = win, z0 = -12, z1 = ZR, R = WHITE; g.frame(); g.quad([a0, y0, z1], [a1, y0, z1], [a1, y0, z0], [a0, y0, z0], R); g.quad([a0, y1, z0], [a1, y1, z0], [a1, y1, z1], [a0, y1, z1], R); g.quad([a0, y0, z1], [a0, y0, z0], [a0, y1, z0], [a0, y1, z1], R); g.quad([a1, y0, z0], [a1, y0, z1], [a1, y1, z1], [a1, y1, z0], R);
    frame(g, a0, a1, y0, y1, -11.9, 0.06); G().box(a0 + 0.05, y0 + 0.05, -11.88, a1 - 0.05, y1 - 0.05, -11.87, '#dfeaec'); block(a0, y0, -12, a1, y1, ZR, 'ablak'); }

  // ---- the glass front: fixed panes and sliding leaves in black metal
  g.frame(); const z = (ZG + ZO) / 2 - 0.02, slides = [[-6.9, -2.9], [9.2, 10.72]];
  for (const [x0, x1] of [[-XI, 1.7], [2.1, 6.7], [7.0, XI]]) { g.box(x0, Y3 + 0.002, ZG, x1, Y3 + 0.02, ZO, K, 'b'); g.box(x0, C3 - 0.14, ZG, x1, C3 - 0.001, ZO, K, 't'); surface(x0, ZG - 0.01, x1, ZO + 0.01, Y3 + 0.02, 'sill'); }
  for (const [x0, x1] of [[-XI, -10.6], [-10.6, -9.0], [-9.0, -6.9], [-2.9, -0.65], [-0.65, 1.7], [2.1, 4.4], [4.4, 6.7], [7.0, 9.2], [10.72, XI]]) { frame(g, x0, x1, Y3 + 0.02, C3 - 0.14, z, 0.045); G().box(x0 + 0.04, Y3 + 0.06, z + 0.018, x1 - 0.04, C3 - 0.18, z + 0.026, '#dfeaec'); block(x0, Y3, ZG, x1, C3, ZO, 'üvegfal'); }
  for (const x of [-6.9, -2.9, 9.2, 10.72]) g.frame().box(x - 0.03, Y3 + 0.02, z, x + 0.03, C3 - 0.14, z + 0.05, K, 'tb');
  const leaf = (w, dir) => loose((q) => { const h = C3 - 0.15 - Y3 - 0.025, s = q.to(); frame(s, 0, w, 0, h, 0, 0.055, 0.04); q.to('glass').frame().box(0.05, 0.05, 0.016, w - 0.05, h - 0.05, 0.024, '#dfeaec'); const hx = dir > 0 ? 0.075 : w - 0.075; for (const zz of [-0.03, 0.045]) s.tube([hx, 0.75, zz], [hx, 1.45, zz], 0.011, 0.011, { c: '#c9ccd0', s: 'chrome' }, 7); });
  const slider = (id, name, x0, x1, two) => { const zf = ZO + 0.012, w = two ? (x1 - x0) / 2 + 0.02 : x1 - x0 + 0.05, P = two ? [[x0 - 0.02, -1, w], [x1 + 0.02 - w, 1, w]] : [[x0 - 0.025, 1, w]], obj = P.map(([x, d, ww]) => { const o = leaf(ww, d); o.position.set(x, Y3 + 0.025, zf); return o; }), k = block(x0, Y3, ZG, x1, C3, ZO + 0.07, `door:${id}`);
    const d = { id, name, kind: 'door', lvl: L, object: obj[0], objects: obj, open: 0, target: 0, col: k, set(v) { this.open = v; const e = v * v * (3 - 2 * v); obj.forEach((o, i) => { o.position.x = P[i][0] + P[i][1] * e * (P[i][2] - 0.12); }); k.on = v < 0.6; }, toggle() { this.target = this.target > 0.5 ? 0 : 1; } }; b.objects.push(...obj); interactive.push(d); };
  slider('terasz1', 'teraszajtó', ...slides[0], true); slider('terasz2', 'teraszajtó', ...slides[1], false);

  // ---- roof: a slate mansard as high as the neighbours' over the glass storey, and at both ends a pavilion flush with the facade, with an arch to the avenue and one to the terrace
  const o = B.out.to(), set = B.out.set, CO = CORNICE.map(([p, q]) => [p * 0.8, q * 0.8]), WOOD = { c: '#9a7a58', s: 'plain', m: 'boards' }, ZE = -3.0, ZB1 = -10.4, ZF1 = -4.6, brick = { c: '#9a5f48', s: 'plain', m: 'brick' };
  o.frame().quad([-XP, C3, ZE], [-XP, C3, ZO], [XP, C3, ZO], [XP, C3, ZE], WOOD); run(o.frame(at(0, 0, ZE)), CO, -XP, XP, C3, TRIM, -1, -1); for (let i = 0; i < 28; i++) { const u = -XP + 0.6 + (i * (2 * XP - 1.2)) / 27; o.box(u - 0.07, C3 + 0.08, 0.04, u + 0.07, C3 + 0.24, 0.36, TRIM, 'kt'); }
  o.frame(); o.quad([-XO, EV, ZE], [XO, EV, ZE], [XO, RT, ZF1], [-XO, RT, ZF1], SLATE); o.quad([XO, EV, ZB], [-XO, EV, ZB], [-XO, RT, ZB1], [XO, RT, ZB1], SLATE); o.quad([-XO, RT, ZF1], [XO, RT, ZF1], [XO, RT, ZB1], [-XO, RT, ZB1], ZINC); o.box(-XO, RT - 0.05, ZF1 - 0.02, XO, RT + 0.07, ZF1 + 0.07, ZINC); o.quad([XO, C3, ZB], [-XO, C3, ZB], [-XO, EV, ZB], [XO, EV, ZB], WHITE); run(o.frame(at(0, 0, ZB, Math.PI)), [[0, 0], [0.1, 0.05], [0.16, 0.16], [0, 0.18]], -XO, XO, EV - 0.16, TRIM);
  o.frame(); for (const s of [-1, 1]) { const x = s * XO, P = [[x, C3, ZE], [x, EV, ZE], [x, RT, ZF1], [x, RT, ZB1], [x, EV, ZB], [x, C3, ZB]]; for (let i = 1; i < 5; i++) o.tri(...(s > 0 ? [P[0], P[i + 1], P[i]] : [P[0], P[i], P[i + 1]]), WHITE); for (const [a, e] of [[1.7, 2.1], [6.7, 7.0]]) if (s > 0) g.frame().quad([a, Y3, ZO], [e, Y3, ZO], [e, C3, ZO], [a, C3, ZO], K); }
  for (const x of [-7.2, -3.6, 0, 3.6, 7.2]) dormer(o.frame(at(0, 0, ZE)), set, at(0, 0, ZE), x, EV, 0, 1.6, TRIM, SLATE, FRAME);
  b.to('night').frame().box(-XP, C3 - 0.02, ZE - 0.12, XP, C3 - 0.001, ZE - 0.08, '#ffdcae', 't');
  for (const [x, zz] of [[-9.4, -7.2], [-3.4, -7.6], [9.8, -7.4]]) { o.frame().box(x - 0.5, RT, zz - 0.3, x + 0.5, RT + 1.2, zz + 0.3, brick, 'b'); o.box(x - 0.56, RT + 1.2, zz - 0.36, x + 0.56, RT + 1.32, zz + 0.36, { c: '#cfc6b4', s: 'concrete' }); }
  o.box(3.3, RT, -10.1, 5.5, RT + 0.22, -7.7, K, 'bt'); B.out.to('glow').frame().box(3.3, RT + 0.18, -10.1, 5.5, RT + 0.225, -7.7, '#aebfc4', 'b');
  for (const s of [-1, 1]) { const u0 = s < 0 ? -XO : XP, u1 = s < 0 ? -XP : XO, F = at(0, 0, -0.2), S = s < 0 ? at(-XP, 0, 0, HP) : at(XP, 0, 0, -HP), v = (z0) => (s < 0 ? -z0 : z0), m = [[-0.2, ZO].map(v).sort((p, q) => p - q), v(-2.35)], xi = s * (XP + 0.3);
    archWall(o.frame(F), u0, u1, Y3, C3, s * 10.8, 1.1, 15.65, 0.4, WHITE, WHITE, WHITE); archRing(o.frame(F), s * 10.8, 1.1, 15.65, Y3 + 0.92, TRIM, { w: 0.2 }); for (const e of [u0, u1 - 0.36]) { o.frame(F).box(e, Y3 + 0.92, 0, e + 0.36, C3 - 0.28, 0.06, TRIM, 'kb'); o.box(e - (e === u0 && s < 0 ? 0 : 0.03), C3 - 0.28, 0, e + (e !== u0 && s > 0 ? 0.36 : 0.39), C3 - 0.12, 0.1, TRIM, 'k'); }
    archWall(o.frame(S), ...m[0], Y3, C3, m[1], 1.2, 15.5, 0.3, WHITE, WHITE, WHITE); archRing(o.frame(S), m[1], 1.2, 15.5, Y3, TRIM, { w: 0.18 });
    for (const [fr, p, q, c, r, d] of [[F, u0, u1, s * 10.8, 1.1, 0.4], [S, ...m[0], m[1], 1.2, 0.3]]) for (const [i, j] of [[p, c - r], [c + r, q]]) o.frame(fr).quad([j, Y3, -d], [i, Y3, -d], [i, C3, -d], [j, C3, -d], WHITE);
    block(u0, Y3, -0.6, u1, C3, -0.2, 'wall'); for (const [p, q] of [[-1.15, -0.2], [ZO, -3.55]]) block(s * XP, Y3, p, xi, C3, q, 'wall');
    const x0 = s < 0 ? -XO : XI, x1 = s < 0 ? -XI : XO; g.frame().box(x0, Y3 - 0.6, ZO, x1, C3, -0.4, WHITE, 'bkf'); block(x0, Y3, ZO, x1, C3, 0, 'wall'); o.frame().quad([u0, C3, -0.2], [u0, C3, ZO], [u1, C3, ZO], [u1, C3, -0.2], WOOD);
    // cornice round the free corner, steep slate hip, round-headed dormer
    run(o.frame(F), CO, u0, u1, C3, TRIM, s > 0 ? 1 : 0, s < 0 ? 1 : 0); const [w0, w1] = [v(-0.2), v(ZE)].sort((p, q) => p - q); run(o.frame(S), CO, w0, w1, C3, TRIM, s < 0 ? 1 : -1, s < 0 ? -1 : 1); for (let i = 0; i < 6; i++) { const u = u0 + 0.35 + i * 0.61; o.frame(F).box(u - 0.07, C3 + 0.08, 0.04, u + 0.07, C3 + 0.24, 0.36, TRIM, 'kt'); }
    const T2 = RT + 0.45, zt = -1.75, ze = -5.2, xt = s * (XP + 1.0), X = (q) => s * q, Q = (p) => o.frame().quad(...(s > 0 ? p : p.slice().reverse()), SLATE); Q([[X(XP), EV, -0.2], [X(XO), EV, -0.2], [X(XO), T2, zt], [xt, T2, zt]]); Q([[X(XP), EV, ze], [X(XP), EV, -0.2], [xt, T2, zt], [xt, T2, ze]]); Q([[X(XO), EV, ze], [X(XP), EV, ze], [xt, T2, ze], [X(XO), T2, ze]]);
    const top = [[xt, T2, zt], [X(XO), T2, zt], [X(XO), T2, ze], [xt, T2, ze]]; o.quad(...(s > 0 ? top : top.slice().reverse()), ZINC); Q([[X(XO), EV, -0.2], [X(XO), EV, ze], [X(XO), T2, ze], [X(XO), T2, zt]]); const [t0, t1] = [xt, X(XO)].sort((p, q) => p - q); o.box(t0 - (s > 0 ? 0.05 : 0), T2 - 0.05, zt - 0.02, t1 + (s < 0 ? 0.05 : 0), T2 + 0.08, zt + 0.07, ZINC); o.box(xt - (s > 0 ? 0.07 : 0), T2 - 0.05, ze, xt + (s < 0 ? 0.07 : 0), T2 + 0.08, zt - 0.02, ZINC); o.lathe([[0.1, T2 + 0.05], [0.05, T2 + 0.16], [0.09, T2 + 0.28], [0.04, T2 + 0.42], [0.001, T2 + 0.85]], xt, zt, ZINC, 8);
    dormer(o.frame(F), set, F, s * 10.95, EV, 0, 1.55, TRIM, SLATE, FRAME); }

  // ---- terrace: deck, glass rail behind the old balustrade
  g.frame().quad([-XI, Y3 + 0.004, -0.2], [XI, Y3 + 0.004, -0.2], [XI, Y3 + 0.004, ZO], [-XI, Y3 + 0.004, ZO], DECK); surface(-XI, ZO, XI, -0.2, Y3 + 0.004, 'terasz'); block(-XO, Y3 - 0.6, -0.36, XO, Y3 + 1.2, 0.3, 'korlát');
  for (const [a, e, n] of [[-XP, XP, 10], [-11.9, -9.7, 1], [9.7, 11.9, 1]]) { const W = (e - a - 0.06) / n; for (let i = 0; i <= n; i++) { const x = a + 0.03 + i * W; g.frame().box(x - 0.02, Y3 + 0.004, -0.3, x + 0.02, Y3 + 1.1, -0.26, K, 'b'); if (i) G().box(x - W + 0.03, Y3 + 0.1, -0.284, x - 0.03, Y3 + 1.08, -0.276, '#dfeaec'); } g.frame().box(a, Y3 + 1.1, -0.305, e, Y3 + 1.13, -0.255, K); }
}
/** four bars round an opening; z = back, d = depth */
function frame(g, x0, x1, y0, y1, z, w, d = 0.044) { g.frame(); g.box(x0, y0, z, x0 + w, y1, z + d, K); g.box(x1 - w, y0, z, x1, y1, z + d, K); g.box(x0 + w, y0, z, x1 - w, y0 + w, z + d, K, 'lr'); g.box(x0 + w, y1 - w, z, x1 - w, y1, z + d, K, 'lr'); }
export { Y3, C3, H, XI, ZO, at };
