// Penthouse on the roof of Andrássy út 63.: a set-back glass storey behind the stone balustrade, with a terrace along the avenue.
import { at, loose, block, surface, interactive, Y, CEIL, ZB } from './kit.js';

const L = 3, Y3 = Y[L], C3 = CEIL[L], XI = 12.2, XO = 12.6, ZR = -11.5, ZG = -4.35, ZO = -4.2, TOP = C3 + 0.38, H = C3 - Y3;
export const K = { c: '#292624', s: 'plain' }, WHITE = { c: '#e9e6e0', s: 'plaster' }, DECK = { c: '#8a7058', s: 'plain', m: 'boards' };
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
  g.frame(); const z = (ZG + ZO) / 2 - 0.02, slides = [[-7.6, -3.0], [8.6, 10.2]];
  for (const [x0, x1] of [[-XI, 1.7], [2.1, 6.7], [7.0, XI]]) { g.box(x0, Y3 + 0.002, ZG, x1, Y3 + 0.02, ZO, K, 'b'); g.box(x0, C3 - 0.14, ZG, x1, C3 - 0.001, ZO, K, 't'); surface(x0, ZG - 0.01, x1, ZO + 0.01, Y3 + 0.02, 'sill'); }
  for (const [x0, x1] of [[-XI, -9.9], [-9.9, -7.6], [-3.0, -0.65], [-0.65, 1.7], [2.1, 4.4], [4.4, 6.7], [7.0, 8.6], [10.2, XI]]) { frame(g, x0, x1, Y3 + 0.02, C3 - 0.14, z, 0.045); G().box(x0 + 0.04, Y3 + 0.06, z + 0.018, x1 - 0.04, C3 - 0.18, z + 0.026, '#dfeaec'); block(x0, Y3, ZG, x1, C3, ZO, 'üvegfal'); }
  for (const x of [-7.6, -3.0, 8.6, 10.2]) g.frame().box(x - 0.03, Y3 + 0.02, z, x + 0.03, C3 - 0.14, z + 0.05, K, 'tb');
  const leaf = (w, dir) => loose((q) => { const h = C3 - 0.15 - Y3 - 0.025, s = q.to(); frame(s, 0, w, 0, h, 0, 0.055, 0.04); q.to('glass').frame().box(0.05, 0.05, 0.016, w - 0.05, h - 0.05, 0.024, '#dfeaec'); const hx = dir > 0 ? 0.075 : w - 0.075; for (const zz of [-0.03, 0.045]) s.tube([hx, 0.75, zz], [hx, 1.45, zz], 0.011, 0.011, { c: '#c9ccd0', s: 'chrome' }, 7); });
  const slider = (id, name, x0, x1, two) => { const zf = ZO + 0.012, w = two ? (x1 - x0) / 2 + 0.02 : x1 - x0 + 0.05, P = two ? [[x0 - 0.02, -1, w], [x1 + 0.02 - w, 1, w]] : [[x0 - 0.025, 1, w]], obj = P.map(([x, d, ww]) => { const o = leaf(ww, d); o.position.set(x, Y3 + 0.025, zf); return o; }), k = block(x0, Y3, ZG, x1, C3, ZO + 0.07, `door:${id}`);
    const d = { id, name, kind: 'door', lvl: L, object: obj[0], objects: obj, open: 0, target: 0, col: k, set(v) { this.open = v; const e = v * v * (3 - 2 * v); obj.forEach((o, i) => { o.position.x = P[i][0] + P[i][1] * e * (P[i][2] - 0.12); }); k.on = v < 0.6; }, toggle() { this.target = this.target > 0.5 ? 0 : 1; } }; b.objects.push(...obj); interactive.push(d); };
  slider('terasz1', 'teraszajtó', ...slides[0], true); slider('terasz2', 'teraszajtó', ...slides[1], false);

  // ---- roof slab with a deep eave, light line under its edge, a glass roof over the stairs, flues of the flats below
  const RF = { c: '#8d8c88', s: 'concrete' }, ZE = -3.0; g.frame().box(-XO, C3, ZB, XO, TOP, ZE, K, 'bt'); g.quad([-XO, C3, ZE], [-XO, C3, ZO], [XO, C3, ZO], [XO, C3, ZE], { c: '#9a7a58', s: 'plain', m: 'boards' });
  g.quad([-XO, TOP, ZE], [XO, TOP, ZE], [XO, TOP, ZB], [-XO, TOP, ZB], RF); for (const s of [-1, 1]) g.quad(...(s < 0 ? [[-XO, Y3, ZO], [-XI, Y3, ZO], [-XI, C3, ZO], [-XO, C3, ZO]] : [[XI, Y3, ZO], [XO, Y3, ZO], [XO, C3, ZO], [XI, C3, ZO]]), WHITE); for (const [a, e] of [[1.7, 2.1], [6.7, 7.0]]) g.quad([a, Y3, ZO], [e, Y3, ZO], [e, C3, ZO], [a, C3, ZO], K);
  b.to('night').frame().box(-XI, C3 - 0.02, ZE - 0.12, XI, C3 - 0.001, ZE - 0.08, '#ffdcae', 't');
  for (const [x, zz] of [[-9.4, -7.2], [-3.4, -7.6], [9.8, -7.4]]) { g.frame().box(x - 0.5, TOP, zz - 0.3, x + 0.5, TOP + 1.2, zz + 0.3, { c: '#9a5f48', s: 'plain', m: 'brick' }, 'b'); g.box(x - 0.56, TOP + 1.2, zz - 0.36, x + 0.56, TOP + 1.32, zz + 0.36, { c: '#cfc6b4', s: 'concrete' }); }
  g.box(3.3, TOP, -10.1, 5.5, TOP + 0.22, -7.7, K, 'bt'); b.to('glow').frame().box(3.3, TOP + 0.18, -10.1, 5.5, TOP + 0.225, -7.7, '#aebfc4', 'b'); for (const x of [-6.6, 7.6]) { g.frame().box(x - 0.5, TOP, -10.6, x + 0.5, TOP + 0.8, -10.1, { c: '#d9dcdc', s: 'metal' }, 'b'); g.box(x - 0.38, TOP + 0.12, -10.1, x + 0.1, TOP + 0.68, -10.085, K, 'k'); }

  // ---- terrace: deck, glass rail behind the old balustrade, party walls towards the neighbours
  g.frame().quad([-XI, Y3 + 0.004, -0.2], [XI, Y3 + 0.004, -0.2], [XI, Y3 + 0.004, ZO], [-XI, Y3 + 0.004, ZO], DECK); surface(-XI, ZO, XI, -0.2, Y3 + 0.004, 'terasz'); block(-XO, Y3 - 0.6, -0.36, XO, Y3 + 1.2, 0.3, 'korlát');
  for (const s of [-1, 1]) { const x0 = s < 0 ? -XO : XI, x1 = s < 0 ? -XI : XO; g.box(x0, Y3 - 0.6, ZO, x1, Y3 + 2.2, -0.2, WHITE, 'bk'); g.box(x0 - (s > 0 ? 0.03 : 0), Y3 + 2.2, ZO + 0.001, x1 + (s < 0 ? 0.03 : 0), Y3 + 2.25, -0.17, K); block(x0, Y3, ZO, x1, Y3 + 3, 0, 'wall'); }
  for (let i = 0; i <= 14; i++) { const x = -XI + 0.03 + (i * (2 * XI - 0.06)) / 14; g.box(x - 0.02, Y3 + 0.004, -0.3, x + 0.02, Y3 + 1.1, -0.26, K, 'b'); if (i) G().box(x - (2 * XI - 0.06) / 14 + 0.03, Y3 + 0.1, -0.284, x - 0.03, Y3 + 1.08, -0.276, '#dfeaec'); g.frame(); } g.box(-XI, Y3 + 1.1, -0.305, XI, Y3 + 1.13, -0.255, K);
}
/** four bars round an opening; z = back, d = depth */
function frame(g, x0, x1, y0, y1, z, w, d = 0.044) { g.frame(); g.box(x0, y0, z, x0 + w, y1, z + d, K); g.box(x1 - w, y0, z, x1, y1, z + d, K); g.box(x0 + w, y0, z, x1 - w, y0 + w, z + d, K, 'lr'); g.box(x0 + w, y1 - w, z, x1 - w, y1, z + d, K, 'lr'); }
export { Y3, C3, H, XI, ZO, at };
