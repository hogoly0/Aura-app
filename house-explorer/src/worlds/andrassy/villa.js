// The party villa on the piano nobile of Andrássy út 65., the corner house next door: gate, marble stairs, a grand salon two storeys high with
// gallery and floating stairs, dining room, champagne bar, pool, and upstairs library, bedroom suite and cinema.
// Storeys v0 (0 m), v1 (4.8 m), v2 (9.3 m); x 13.0..33.4, z -15.1..-0.6; street in front (z = 0), side street on the right (x = 34).
import { archWall, building, casement, run, FRAME } from './facade.js';
import { HOUSES } from './city.js';
import { at, block, minus, surface, Y, CEIL } from './kit.js';

const HP = Math.PI / 2, PI = Math.PI, W1 = 21.4 / 6, W2 = 26 / 7, GX = 12.6 + 1.5 * W1, DEP = 15.5;
export const V1 = Y.v1, V2 = Y.v2, VC1 = CEIL.v1, VC2 = CEIL.v2;
export const BRS = { c: '#c2a062', s: 'metal' }, IVORY = { c: '#f1ebdf', s: 'plain' }, MARB = { c: '#ece7de', s: 'plain', m: 'marble' }, EMER = { c: '#12352b', s: 'plain', m: 'marble' }, NERO = { c: '#17161a', s: 'plain', m: 'marble' }, GREY = { c: '#b9b2a8', s: 'plain', m: 'marble' }, HERR = { c: '#8a6442', s: 'leather', m: 'parquet' }, INK = { c: '#292624', s: 'plain' };
const pl = (c) => ({ c, s: 'plaster' }), WARM = '#ffd9a8', SOFT = '#ffe4c0', room = (id, name, lvls, r, o) => ({ id, name: `Partivilla, ${name}`, lvls, r, villa: true, ...o });
const XM = 23.35, S1 = [1], S2 = [2];
export const VILLA = [
  { ...room('v0', 'márványlépcső', [0], [16.3, -15.1, 19.6, -0.6], { modern: true, floor: MARB, wall: MARB, lamps: [[18.6, 3.3, -3.4, 3.6, WARM], [18.6, 3.3, -8.0, 3.0, WARM], [18.4, 3.3, -13.2, 3.0, WARM], [17.1, 6.8, -11.0, 2.4, WARM]], at: [18.4, -1.8, 0] }), lvl: 'v0' },
  { ...room('vsal', 'nagyszalon két szinten', [1, 2], [23.45, -11.2, 33.4, -0.6], { floor: MARB, wall: pl('#e9e1d2'), y1: VC2, lamps: [[30.4, 3.1, -3.4, 3.6, WARM], [28.2, 4.6, -7.2, 4.4, WARM], [27.6, 7.0, -4.6, 3.4, SOFT], [27.4, 2.9, -10.6, 2.0, WARM]], at: [25.6, -1.7, -0.9] }), lvl: 'v1' },
  { ...room('vdin', 'ebédlő', S1, [13.0, -5.4, 23.25, -0.6], { floor: HERR, wall: { c: '#23463d', s: 'plain', m: 'damask' }, lamps: [[16.3, 2.5, -3.0, 3.4, WARM], [19.0, 2.5, -3.0, 3.4, WARM], [22.4, 2.4, -3.0, 2.2, WARM]], at: [22.4, -4.3, 1.2] }), lvl: 'v1' },
  { ...room('vhall', 'pezsgőbár', S1, [16.3, -15.1, 23.25, -5.6], { floor: MARB, wall: pl('#cfc4b2'), lamps: [[21.0, 3.0, -7.2, 3.6, WARM], [20.7, 2.5, -12.9, 4.4, WARM], [17.3, 3.0, -13.6, 2.4, WARM]], at: [19.3, -6.3, -0.35] }), lvl: 'v1' },
  { ...room('vkit', 'konyha', S1, [13.0, -10.2, 16.1, -5.6], { modern: true, floor: GREY, wall: pl('#ddd5c6'), lamps: [[14.6, 3.2, -7.0, 3.4, SOFT], [14.6, 3.2, -9.0, 3.0, SOFT]], at: [15.2, -6.2, 0] }), lvl: 'v1' },
  { ...room('vwc', 'vendégmosdó', S1, [13.0, -15.1, 16.1, -10.4], { modern: true, floor: NERO, wall: NERO, lamps: [[14.5, 2.4, -11.6, 3.6, WARM], [14.5, 2.4, -14.0, 3.6, WARM]], at: [15.2, -13.6, 0.4] }), lvl: 'v1' },
  { ...room('vpool', 'fürdő medencével', S1, [23.45, -15.1, 33.4, -11.4], { modern: true, floor: GREY, wall: EMER, lamps: [[25.6, 2.4, -13.4, 4.2, '#9fe3e6'], [29.0, 2.4, -13.4, 4.2, '#9fe3e6'], [32.2, 3.0, -13.0, 3.6, WARM]], at: [31.6, -12.0, 1.2] }), lvl: 'v1' },
  { ...room('vgal', 'könyvtár és galéria', S2, [16.3, -15.1, 23.25, -5.6], { floor: HERR, wall: pl('#2f4640'), lamps: [[19.6, 2.1, -11.9, 4.0, WARM], [19.2, 2.9, -7.4, 3.0, WARM], [22.2, 1.6, -14.4, 1.4, WARM]], at: [20.1, -6.2, -0.5] }), lvl: 'v2' },
  { ...room('vbed', 'hálószoba', S2, [13.0, -5.4, 23.25, -0.6], { floor: HERR, wall: pl('#d9cdbd'), lamps: [[17.2, 2.8, -2.8, 2.8, WARM], [21.6, 2.7, -2.8, 2.4, WARM], [15.9, 0.9, -5.0, 0.9, WARM], [18.5, 0.9, -5.0, 0.9, WARM]], at: [20.4, -3.4, 1.4] }), lvl: 'v2' },
  { ...room('vbath', 'márványfürdő', S2, [13.0, -10.2, 16.1, -5.6], { modern: true, floor: MARB, wall: MARB, lamps: [[14.5, 2.7, -7.0, 1.7, SOFT], [14.5, 2.7, -9.0, 1.7, SOFT]], at: [14.5, -6.3, 0] }), lvl: 'v2' },
  { ...room('vward', 'gardrób', S2, [13.0, -15.1, 16.1, -10.4], { modern: true, floor: HERR, wall: pl('#cfc2ae'), lamps: [[14.6, 2.9, -11.8, 3.0, SOFT], [14.6, 2.9, -13.8, 3.0, SOFT]], at: [14.6, -10.9, 0] }), lvl: 'v2' },
  { ...room('vcin', 'mozi', S2, [23.45, -15.1, 33.4, -11.4], { modern: true, floor: { c: '#3a1f24', s: 'boucle' }, wall: { c: '#4a2229', s: 'fabric' }, lamps: [[24.9, 1.9, -13.2, 1.8, '#c9d8ff'], [28.4, 3.2, -13.2, 2.6, WARM], [31.9, 2.6, -13.2, 2.4, WARM]], at: [30.4, -13.2, HP] }), lvl: 'v2' },
];
const ho = (a0, a1, y0, y1) => ({ a0, a1, y0, y1 });
export const STAIR = { x0: 16.3, x1: 18.0, z0: -4.6, n: 28, t: 0.28 }, FLY = { x0: 23.5, x1: 24.95, z0: -2.94, n: 26, t: 0.26 }, MEZ = -9.7, POOL = [24.3, -14.6, 30.6, -12.3];
export const WINX = Array.from({ length: 6 }, (_, k) => 12.6 + W1 * (k + 0.5)), WINZ = Array.from({ length: 4 }, (_, k) => -W2 * (k + 0.5));

export function villaShell({ B, wall, door, casing, carriageGate, dressRoom, openings }) {
  const O = B.out65, i0 = openings.length, H = HOUSES.find((h) => h.id === '65');
  const real = (s, k, i) => (i === 0 ? (s === 0 ? k === 1 : s < 3) : (s === 1 && k < 4) || (s === 2 && k < 3));
  building(O, H.pts, { ...H.S, open: real }, { depth: DEP });
  carriageGate(GX, 1.3, 2.95, 'out65', 'villakapu');
  // ---- ground floor: foyer between two solid masses (the shops of the house stay closed)
  { const g = B.v0.to(), [x0, z0, x1, z1] = VILLA[0].r; archWall(g.frame(at(0, 0, -0.6, PI)), -x1, -x0, 0, CEIL.v0, -GX, 1.3, 2.95, 0.001, MARB, MARB); block(12.6, -1, -DEP, x0, 4.75, 0, 'haz'); block(x1, -1, -DEP, 34, 4.75, 0, 'haz'); block(x0, -1, -DEP, x1, 4.75, z0, 'haz'); block(x0, 0, -0.6, GX - 1.3, 4.75, 0, 'wall'); block(GX + 1.3, 0, -0.6, x1, 4.75, 0, 'wall'); block(x0, 3.35, -0.6, x1, 4.75, 0, 'wall');
    wall('v0', 'z', x0 - 0.2, 0.4, z0, z1, 0, V1, [null, 'v0']); wall('v0', 'z', x1 + 0.2, 0.4, z0, z1, 0, V1, ['v0', null]); wall('v0', 'x', z0 - 0.2, 0.4, x0, x1, 0, V1, [null, 'v0']); }
  // ---- outer walls and windows
  const win = (l, k) => (l === 1 ? (k > 2 ? ho(WINX[k] - 0.65, WINX[k] + 0.65, 4.92, 8.15) : ho(WINX[k] - 0.65, WINX[k] + 0.65, 5.75, 8.15)) : ho(WINX[k] - 0.65, WINX[k] + 0.65, 10.25, 12.55)), sid = (l, k) => ho(WINZ[k] - 0.65, WINZ[k] + 0.65, ...(l === 1 ? [5.75, 8.15] : [10.25, 12.55]));
  for (const l of [1, 2]) { const L = `v${l}`, y0 = Y[L], y1 = l === 1 ? V2 : 13.45, F = [0, 1, 2, 3, 4, 5].map((k) => win(l, k)), R = (l === 1 ? [0, 1, 2, 3] : [0, 1, 2]).map((k) => sid(l, k)), N = l === 1 ? ['vdin', 'vkit', 'vwc', 'vhall', 'vpool'] : ['vbed', 'vbath', 'vward', 'vgal', 'vcin'];
    wall(L, 'x', -0.3, 0.6, 12.6, XM, y0, y1, [N[0], null], F.slice(0, 3)); wall(L, 'x', -0.3, 0.6, XM, 34, y0, y1, ['vsal', null], F.slice(3));
    wall(L, 'z', 33.7, 0.6, -11.3, 0, y0, y1, ['vsal', null], R.slice(0, 3)); wall(L, 'z', 33.7, 0.6, -DEP, -11.3, y0, y1, [N[4], null], R.slice(3));
    for (const [a, e, id] of [[-DEP, -10.3, N[2]], [-10.3, -5.5, N[1]], [-5.5, 0, N[0]]]) wall(L, 'z', 12.8, 0.4, a, e, y0, y1, [null, id]);
    for (const [a, e, id] of [[12.6, 16.2, N[2]], [16.2, XM, N[3]], [XM, 34, N[4]]]) wall(L, 'x', -15.3, 0.4, a, e, y0, y1, [null, id]);
    F.forEach((h, k) => { if (l === 1 && k > 2) { casing(L, 'x', -0.3, 0.6, h, { w: 0.02, head: false }); door(`villaerkely${k}`, L, 'x', -0.3, 0.6, h, { double: true, glass: true, to: -1, col: FRAME, name: 'erkélyajtó', off: 0.05, frame: false }); surface(h.a0, -0.62, h.a1, 0.05, 4.86, 'sill'); B[L].to().frame().box(h.a0, 4.79, -0.6, h.a1, 4.85, 0, MARB, 'kf'); } else pane2(O, B[L], at(0, 0, 0, 0), h.a0, h.a1, h.y0, h.y1, 0.6); trimIn(B[L], at(0, 0, -0.6, PI), -h.a1, -h.a0, h, y0, VILLA.find((r) => r.id === (k > 2 ? 'vsal' : N[0]))); });
    R.forEach((h, k) => { pane2(O, B[L], at(34, 0, 0, HP), -h.a1, -h.a0, h.y0, h.y1, 0.6); trimIn(B[L], at(33.4, 0, 0, -HP), h.a0, h.a1, h, y0, VILLA.find((r) => r.id === (k > 2 ? N[4] : 'vsal'))); }); }
  surface(23.55, -0.6, 33.75, 1.32, 4.91, 'erkély'); block(23.3, 4.7, 1.3, 34, 6.0, 1.55, 'rail'); block(23.3, 4.7, 0, 23.66, 6.0, 1.5, 'rail'); block(33.64, 4.7, 0, 34, 6.0, 1.5, 'rail');
  // ---- inner walls; D = wall with cased openings, doors where an id is given
  const DARK = { c: '#4a2f20', s: 'wood' }, D = (L, axis, c, a, e, sides, hs = []) => { const y0 = Y[L], y1 = L === 'v1' ? V2 : 13.45, H2 = hs.map((q) => ho(q.a0, q.a1, y0 + (q.lift || 0), y0 + q.h)); wall(L, axis, c, 0.2, a, e, y0, y1, sides, H2); hs.forEach((q, i) => { casing(L, axis, c, 0.2, H2[i], { col: q.col || IVORY, w: q.w ?? 0.13, head: q.head ?? !q.modern }); if (q.id) door(q.id, L, axis, c, 0.2, H2[i], { col: DARK, frame: false, ...q }); }); };
  const O2 = (a0, a1, h, o = {}) => ({ a0, a1, h, ...o }), MD = { modern: true, w: 0.05, col: BRS };
  D('v1', 'x', -5.5, 12.6, 16.2, ['vkit', 'vdin'], [O2(13.6, 14.5, 2.4, { id: 'vk1', to: -1, name: 'konyhaajtó', glass: true })]); D('v1', 'x', -5.5, 16.2, XM, ['vhall', 'vdin'], [O2(19.4, 21.4, 3.0)]);
  D('v1', 'z', 16.2, -15.1, -10.3, ['vwc', 'vhall'], [O2(-13.6, -12.7, 2.4, { id: 'vk2', to: -1, name: 'mosdóajtó', hinge: 1 })]); D('v1', 'z', 16.2, -10.3, -5.5, ['vkit', 'vhall'], [O2(-6.9, -6.0, 2.4, { id: 'vk3', to: -1, hinge: 1, name: 'konyhaajtó', glass: true })]); D('v1', 'x', -10.3, 12.6, 16.2, ['vwc', 'vkit']);
  D('v1', 'z', XM, -15.1, -11.3, ['vhall', 'vpool']); D('v1', 'z', XM, -11.3, -5.5, ['vhall', 'vsal'], [O2(-10.9, -8.0, 3.0)]); D('v1', 'z', XM, -5.5, -0.6, ['vdin', 'vsal'], [O2(-2.75, -1.0, 3.1)]);
  D('v1', 'x', -11.3, XM, 34, ['vpool', 'vsal'], [O2(25.4, 30.6, 3.0, { ...MD, lift: 0.12 }), O2(31.3, 32.4, 2.5, { ...MD, id: 'vk4', glass: true, to: -1, hinge: 1, name: 'a fürdő ajtaja' })]);
  D('v2', 'x', -5.5, 12.6, 16.2, ['vbath', 'vbed'], [O2(14.0, 14.9, 2.4, { id: 'vf1', to: 1, name: 'fürdőszoba ajtaja' })]); D('v2', 'x', -5.5, 16.2, XM, ['vgal', 'vbed'], [O2(19.6, 20.6, 2.5, { id: 'vf2', to: 1, hinge: 1, name: 'hálószoba ajtaja' })]);
  D('v2', 'z', 16.2, -15.1, -10.3, ['vward', 'vgal'], [O2(-13.6, -12.7, 2.4, { id: 'vf3', to: -1, name: 'gardrób ajtaja', hinge: 1 })]); D('v2', 'z', 16.2, -10.3, -5.5, ['vbath', 'vgal']); D('v2', 'x', -10.3, 12.6, 16.2, ['vward', 'vbath'], [O2(14.1, 15.0, 2.4, { id: 'vf4', to: -1, name: 'gardrób ajtaja' })]);
  D('v2', 'z', XM, -15.1, -11.3, ['vgal', 'vcin']); D('v2', 'z', XM, -11.3, -5.5, ['vgal', 'vsal'], [O2(-11.19, -5.603, 3.1, { w: 0.02, head: false })]); D('v2', 'z', XM, -5.5, -0.6, ['vbed', 'vsal']);
  D('v2', 'x', -11.3, XM, 34, ['vcin', 'vsal'], [O2(29.0, 30.0, 2.4, { id: 'vf5', to: 1, hinge: 0, name: 'mozi ajtaja' })]);
  // the glass wall between salon and pool
  { const g = B.v1.to(), y0 = V1 + 0.12, y1 = V1 + 3.0; for (let i = 0; i < 4; i++) { const a = 25.4 + i * 1.3; bars4(g.frame(), a, a + 1.3, y0, y1, -11.32, 0.035); B.v1.to('glass').frame().box(a + 0.03, y0 + 0.03, -11.302, a + 1.27, y1 - 0.03, -11.294, '#dfeaec'); } g.frame().quad([25.4, y0, -11.2], [30.6, y0, -11.2], [30.6, y0, -11.4], [25.4, y0, -11.4], NERO); block(25.4, V1, -11.4, 30.6, V1 + 3, -11.2, 'üvegfal'); }

  // ---- floors, ceilings, thresholds
  const zt = STAIR.z0 - (STAIR.n - 1) * STAIR.t, well = [STAIR.x0 - 1, zt, STAIR.x1, -7.2], q4 = (g, [a, b, c, d], y, col, up) => (up ? g.quad([a, y, d], [c, y, d], [c, y, b], [a, y, b], col) : g.quad([a, y, b], [c, y, b], [c, y, d], [a, y, d], col));
  for (const r of VILLA) { const g = B[r.lvl].to().frame(), up = r.id === 'v0' ? [well] : [], dn = r.id === 'vhall' ? [well] : r.id === 'vpool' ? [POOL] : []; for (const q of minus(r.r, dn)) { q4(g, q, r.y0, r.floor, true); surface(...q, r.y0, r.id); } for (const q of minus(r.r, up)) q4(g, q, r.y1, r.id === 'vcin' ? INK : r.id === 'vpool' ? NERO : pl('#f3eee4'), false); }
  for (const h of openings.slice(i0)) { const L = ['v0', 'v1', 'v2'].find((l) => Math.abs(Y[l] - h.y0) < 0.03); if (!L) continue; const m0 = h.c - h.t / 2, m1 = h.c + h.t / 2, q = h.axis === 'x' ? [h.a0, m0, h.a1, m1] : [m0, h.a0, m1, h.a1]; surface(...q, Y[L], 'sill'); q4(B[L].to().frame(), q, Y[L] + 0.003, MARB, true); }
  for (const r of VILLA) if (r.id !== 'v0') dressRoom(r);

  // ---- marble stairs from the gate
  { const { x0, x1, z0, n, t } = STAIR, h = V1 / n, g = B.v0.to().frame(), gl = B.v0.to('glow').frame(), RUN = { c: '#5c1f2a', s: 'plain', m: 'runner' }; surface(x0, zt, x1, z0, (x, z) => Math.min(V1, Math.max(0, ((z0 - z) / t + 1) * h)), 'lépcső');
    for (let i = 0; i < n - 1; i++) { const a = z0 - i * t, y = (i + 1) * h; g.box(x0, i ? y - h - 0.02 : 0, a - t, x1, y, a, MARB, 'kbl'); g.box(x0 + 0.3, y, a - t, x1 - 0.3, y + 0.008, a + 0.008, RUN, 'kb'); g.box(x0 + 0.3, y - h + 0.008, a, x1 - 0.3, y, a + 0.008, RUN, 'kbt'); g.box(x0 + 0.27, y + 0.008, a - t + 0.012, x1 - 0.27, y + 0.02, a - t + 0.024, BRS); gl.box(x0 + 0.02, y - 0.035, a, x0 + 0.27, y - 0.025, a + 0.004, '#ffcf8e', 'k'); gl.box(x1 - 0.27, y - 0.035, a, x1 - 0.04, y - 0.025, a + 0.004, '#ffcf8e', 'k'); block(x0, 0, a - t, x1, y - 0.01, a, 'lépcső'); }
    // closed side and back below the steps
    for (let i = 0; i < n - 1; i++) { const a = z0 - i * t, y = (i + 1) * h; if (i) { const u = y - h - 0.02; g.quad([x1, 0, a], [x1, 0, a - t], [x1, u, a - t], [x1, u, a], EMER); } } g.quad([x1, 0, zt], [x0, 0, zt], [x0, V1 - h, zt], [x1, V1 - h, zt], EMER);
    // edges of the opening
    const b = B.v1.to().frame(), Q = (p, q) => b.quad([p[0], CEIL.v0, p[1]], [q[0], CEIL.v0, q[1]], [q[0], V1, q[1]], [p[0], V1, p[1]], MARB); Q([x1, -7.2], [x0, -7.2]); Q([x1, zt], [x1, -7.2]); Q([x0, zt], [x1, zt]);
    // brass bead along the ceiling below and a band at half height, where the light of the lower storey ends (kit.js: cut 4.6)
    for (const [y, e] of [[CEIL.v0, 0.03], [4.575, 0.05]]) { b.box(x1 - 0.014, y, zt, x1, y + e, -7.214, BRS, 'rkf'); b.box(x0, y, -7.214, x1, y + e, -7.2, BRS, 'flr'); }
    slope(B.v0, x1 - 0.03, z0 - 0.05, zt, (z) => ((z0 - z) / t + 0.5) * h); newel(B.v0, x1 - 0.02, z0 - 0.06, h, 1.09, 0.045); newel(B.v1, x1 + 0.015, zt, V1, 1.13, 0.055, -0.3); rail(B.v1, x1 + 0.03, zt, x1 + 0.03, -7.17, V1); rail(B.v1, x0, -7.17, x1 + 0.03, -7.17, V1); newel(B.v1, x1 + 0.03, -7.17, V1); rosette(B.v1, x0, V1, -7.17, HP); }
  // ---- floating stairs in the salon: marble treads on a brass spine, glass on both sides
  { const { x0, x1, z0, n, t } = FLY, h = (V2 - V1) / n, g = B.v1.to().frame(), gl = B.v1.to('glow').frame(), xm = (x0 + x1) / 2, ze = z0 - n * t; surface(x0, ze - 0.02, x1, z0, (x, z) => Math.min(V2, V1 + Math.max(0, ((z0 - z) / t + 1) * h)), 'lépcső');
    for (let i = 0; i < n - 1; i++) { const a = z0 - i * t, y = V1 + (i + 1) * h; g.box(x0, y - 0.07, a - t - 0.03, x1, y, a, MARB); gl.box(x0 + 0.1, y - 0.074, a - 0.05, x1 - 0.1, y - 0.0705, a - 0.03, '#ffcf8e', 't'); block(x0, i < 11 ? V1 : y - 0.35, a - t, x1, y, a, 'lépcső'); }
    const P = (u, dy) => [u, V1 + dy, 0], s = (V2 - V1 - h) / (n * t - t), yb = (z) => V1 + (z0 - z) * s - 0.06; for (const [p, q] of [[xm - 0.09, xm + 0.09]]) { const a = z0 - 0.02, e = ze, d = 0.26, A = [[p, yb(a) - d, a], [q, yb(a) - d, a], [q, yb(e) - d, e], [p, yb(e) - d, e]], C = [[p, yb(a), a], [q, yb(a), a], [q, yb(e), e], [p, yb(e), e]]; g.quad(A[0], A[3], A[2], A[1], BRS); g.quad(A[1], A[2], C[2], C[1], BRS); g.quad(A[3], A[0], C[0], C[3], BRS); g.quad(A[0], A[1], C[1], C[0], BRS); g.quad(...C, BRS); } void P; g.box(xm - 0.2, V1, z0 - 0.45, xm + 0.2, V1 + 0.02, z0 - 0.02, BRS, 'b');
    newel(B.v1, x1 - 0.045, z0 - 0.06, V1 + h, 1.09, 0.045); newel(B.v1, x0 + 0.045, z0 - 0.06, V1 + h, 1.09, 0.045); newel(B.v2, x1, z0 - n * t - 0.02, V2, 1.13, 0.055, -0.3); newel(B.v1, x0 + 0.02, -5.6, V1 + ((z0 + 5.6) / t + 0.5) * h, 1.0, 0.04, -0.12); slope(B.v1, x1 - 0.02, z0 - 0.03, MEZ, (z) => V1 + ((z0 - z) / t + 0.5) * h); slope(B.v1, x0 + 0.02, z0 - 0.03, -5.6, (z) => V1 + ((z0 - z) / t + 0.5) * h); }
  // ---- the gallery bridge along the back of the salon; brass strip where the floor of the library ends over the salon
  { B.v2.to().frame().box(23.45, V2 - 0.04, MEZ, 23.462, V2 + 0.003, -5.603, BRS, 'lk'); const g = B.v2.to().frame(), z0 = -11.2, z1 = MEZ; g.quad([23.45, V2, z1], [33.4, V2, z1], [33.4, V2, z0], [23.45, V2, z0], HERR); g.quad([23.45, 8.95, z0], [33.4, 8.95, z0], [33.4, 8.95, z1], [23.45, 8.95, z1], pl('#f3eee4')); g.quad([23.45, 8.95, z1], [33.4, 8.95, z1], [33.4, V2, z1], [23.45, V2, z1], IVORY); run(B.v2.to().frame(at(0, 0, z1)), [[0, 0], [0.03, 0], [0.05, 0.05], [0, 0.07]], 23.45, 33.4, 9.0, BRS); B.v2.to('glow').frame().box(23.6, 8.944, z0 + 0.1, 33.3, 8.9495, z0 + 0.13, '#ffcf8e', 't'); surface(23.45, z0, 33.4, z1, V2, 'galéria');
    rail(B.v2, FLY.x1, z1 - 0.03, 33.4, z1 - 0.03, V2); rosette(B.v2, 33.4, V2, z1 - 0.03, -HP); rail(B.v2, 23.35, z1 - 0.02, 23.35, -5.6, V2); newel(B.v2, 23.35, z1 - 0.02, V2); rosette(B.v2, 23.35, V2, -5.6, PI); }
  // ---- the pool: 6.3 x 2.3 m, 1.1 m deep
  { const [x0, z0, x1, z1] = POOL, g0 = B.v1.to().frame(), g = B.v1.to('glow').frame(), yb = V1 - 1.1, T = { c: '#17707f', s: 'plain', m: 'white' }, gl = B.v1.to('glow').frame(); g.quad([x0, yb, z1], [x1, yb, z1], [x1, yb, z0], [x0, yb, z0], T); g.quad([x0, yb, z0], [x1, yb, z0], [x1, V1, z0], [x0, V1, z0], T); g.quad([x1, yb, z1], [x0, yb, z1], [x0, V1, z1], [x1, V1, z1], T); g.quad([x0, yb, z1], [x0, yb, z0], [x0, V1, z0], [x0, V1, z1], T); g.quad([x1, yb, z0], [x1, yb, z1], [x1, V1, z1], [x1, V1, z0], T);
    for (const [a, b, c, d] of [[x0 - 0.3, z0 - 0.3, x1 + 0.3, z0 + 0.03], [x0 - 0.3, z1 - 0.03, x1 + 0.3, z1 + 0.3], [x0 - 0.3, z0 + 0.03, x0 + 0.03, z1 - 0.03], [x1 - 0.03, z0 + 0.03, x1 + 0.3, z1 - 0.03]]) g0.box(a, V1 + 0.002, b, c, V1 + 0.03, d, MARB, 'b');
    for (const x of [x0 + 0.9, x0 + 2.4, x0 + 3.9, x0 + 5.4]) for (const s of [z0 + 0.005, z1 - 0.013]) gl.box(x - 0.11, yb + 0.45, s, x + 0.11, yb + 0.6, s + 0.008, '#c9fbff'); for (let i = 0; i < 4; i++) g.box(x1 - 0.32 * (i + 1), yb, z0, x1 - 0.32 * i, V1 - 0.27 * (i + 1), z1, T, 'bkfr'); block(x0 + 0.03, V1 - 1.2, z0 + 0.03, x1 - 0.03, V1 + 0.42, z1 - 0.03, 'víz'); }
}
/** four bars of a frame */
function bars4(g, x0, x1, y0, y1, z, w) { g.box(x0, y0, z, x0 + w, y1, z + 0.05, INK); g.box(x1 - w, y0, z, x1, y1, z + 0.05, INK); g.box(x0 + w, y0, z, x1 - w, y0 + w, z + 0.05, INK, 'lr'); g.box(x0 + w, y1 - w, z, x1 - w, y1, z + 0.05, INK, 'lr'); }
/** the far side of a casement() drawn at depth z, seen through the other pane of a double window */
export function sashBack(g, a, b, y0, y1, z, c, f) { const q = (p, e, lo, hi) => g.quad([e, lo, z], [p, lo, z], [p, hi, z], [e, hi, z], c), m = (a + b) / 2, t = y0 + (y1 - y0) * 0.7; q(a, a + f, y0, y1); q(b - f, b, y0, y1); q(a + f, b - f, y0, y0 + f); q(a + f, b - f, y1 - f, y1); for (const [p, e] of [[a + f, m - 0.045], [m + 0.045, b - f]]) q(p, e, t - 0.04, t + 0.04); q(m - 0.045, m + 0.045, y0 + f, y1 - f); }
/** double casement window in a wall t thick; T = facade plane, u0..u1 along it */
function pane2(out, inn, T, u0, u1, y0, y1, t) {
  const yaw = Math.atan2(T.s, T.c);
  const d = 0.16, S = { c: '#d2c6ae', s: 'concrete' }, reveal = (g, a, b, e, c) => { g.quad([a, y0, 0], [a, y0, -e], [a, y1, -e], [a, y1, 0], c); g.quad([b, y0, -e], [b, y0, 0], [b, y1, 0], [b, y1, -e], c); g.quad([a, y1, -e], [b, y1, -e], [b, y1, 0], [a, y1, 0], c); g.quad([a, y0, 0], [b, y0, 0], [b, y0, -e], [a, y0, -e], c); };
  const o = out.to().frame(T); reveal(o, u0, u1, d, S); casement(o, u0, u1, y0, y1, -d, FRAME, { f: 0.08 }); sashBack(o, u0, u1, y0, y1, -d, FRAME, 0.08); out.to('glass').frame(T).quad([u0 + 0.05, y0 + 0.05, -d + 0.02], [u1 - 0.05, y0 + 0.05, -d + 0.02], [u1 - 0.05, y1 - 0.05, -d + 0.02], [u0 + 0.05, y1 - 0.05, -d + 0.02], '#dfeaec');
  const I = at(T.x - t * T.s, 0, T.z - t * T.c, yaw + PI), g = inn.to().frame(I), v0 = -u1, v1 = -u0; reveal(g, v0, v1, t - d, IVORY); casement(g, v0, v1, y0, y1, -0.14, IVORY, { f: 0.07 }); sashBack(g, v0, v1, y0, y1, -0.14, IVORY, 0.07); inn.to('glass').frame(I).quad([v0 + 0.05, y0 + 0.05, -0.12], [v1 - 0.05, y0 + 0.05, -0.12], [v1 - 0.05, y1 - 0.05, -0.12], [v0 + 0.05, y1 - 0.05, -0.12], '#e6eff0');
}
/** casing on the room side: ivory with a brass bead; marble sill */
function trimIn(b, T, v0, v1, h, fl, r) {
  const c = r.modern ? BRS : IVORY, w = r.modern ? 0.05 : 0.14, g = b.to().frame(T), bot = h.y0 - fl < 0.2; for (const [a, e] of [[v0 - w, v0], [v1, v1 + w]]) g.box(a, bot ? fl : h.y0, 0, e, h.y1, 0.0315, c, 'kbt'); g.box(v0 - w, h.y1, 0, v1 + w, h.y1 + w, 0.0315, c, 'k');
  if (!r.modern) { for (const [a, e] of [[v0 - 0.0315, v0 - 0.015], [v1 + 0.015, v1 + 0.0315]]) g.box(a, bot ? fl : h.y0, 0.03, e, h.y1 + 0.03, 0.036, BRS, 'kb'); g.box(v0 - 0.015, h.y1 + 0.015, 0.03, v1 + 0.015, h.y1 + 0.03, 0.036, BRS, 'klr'); run(g, [[0, 0], [0.04, 0], [0.09, 0.06], [0.09, 0.1], [0, 0.11]], v0 - w - 0.03, v1 + w + 0.03, h.y1 + w, IVORY); }
  if (!bot) { g.box(v0 - w - 0.02, h.y0 - 0.04, 0, v1 + w + 0.02, h.y0 + 0.002, 0.16, MARB, 'k'); if (!r.modern) { g.box(v0 - w, fl + 0.02, 0, v1 + w, h.y0 - 0.04, 0.018, IVORY, 'kb'); g.box(v0, fl + 0.16, 0.018, v1, h.y0 - 0.16, 0.03, IVORY, 'k'); } }
}
/** glass balustrade between two points on a floor: panes in a brass shoe, brass handrail */
function rail(b, x0, z0, x1, z1, y, H = 1.05) {
  const [T, L] = [at(x0, y, z0, Math.atan2(-(z1 - z0), x1 - x0)), Math.hypot(x1 - x0, z1 - z0)], g = b.to().frame(T), gl = b.to('glass').frame(T), n = Math.max(1, Math.round(L / 1.25)), w = L / n; g.box(0, 0.002, -0.025, L, 0.07, 0.025, BRS, 'b'); g.box(0, H, -0.028, L, H + 0.035, 0.028, BRS); for (let i = 0; i < n; i++) { gl.box(i * w + 0.008, 0.07, -0.007, (i + 1) * w - 0.008, H - 0.001, 0.007, '#dfeaec'); if (i) g.box(i * w - 0.007, 0.07, -0.01, i * w + 0.007, H, 0.01, BRS, 'tb'); }
  block(Math.min(x0, x1) - 0.03, y - 0.1, Math.min(z0, z1) - 0.03, Math.max(x0, x1) + 0.03, y + 1.1, Math.max(z0, z1) + 0.03, 'korlát');
}
/** handrail of one flight in the section of the level rails (56 x 35 mm), upright ends: it runs into the newels without a gap */
function bar(g, p, q) { const w = 0.028, h = 0.0175, A = (o, i, j) => [o[0] + i * w, o[1] + j * h, o[2]], F = (a, b, c, d) => g.quad(a, b, c, d, BRS), [a, b, c, d] = [A(p, -1, -1), A(p, 1, -1), A(p, 1, 1), A(p, -1, 1)], [e, f, k, l] = [A(q, -1, -1), A(q, 1, -1), A(q, 1, 1), A(q, -1, 1)]; F(d, c, k, l); F(b, a, e, f); F(b, f, k, c); F(e, a, d, l); F(a, b, c, d); F(f, e, l, k); }
/** newel where handrails meet or end: square brass post with a cap; y = floor, h = height of the rails' top */
function newel(b, x, z, y, h = 1.085, w = 0.055, y0 = 0) { const g = b.to().frame(); g.box(x - w, y + y0, z - w, x + w, y + h + 0.03, z + w, BRS, 'b'); g.box(x - w - 0.012, y + h + 0.03, z - w - 0.012, x + w + 0.012, y + h + 0.048, z + w + 0.012, BRS); g.box(x - w - 0.01, y + y0 + 0.002, z - w - 0.01, x + w + 0.01, y + y0 + 0.05, z + w + 0.01, BRS, 'b'); }
/** plate where a handrail runs into a wall; T = frame on the wall */
const rosette = (b, x, y, z, yaw) => b.to().frame(at(x, y, z, yaw)).box(-0.05, 1.02, 0, 0.05, 1.12, 0.012, BRS, 'k');
/** balustrade of a flight that rises towards -z: x = plane, yf(z) = height of the steps */
function slope(b, x, za, ze, yf) {
  const g = b.to().frame(), gl = b.to('glass').frame(), n = Math.max(1, Math.round((za - ze) / 1.1)), H = 0.98, P = (i, dy) => { const z = za + ((ze - za) * i) / n; return [x, yf(z) + dy, z]; };
  for (let i = 0; i < n; i++) { const e = 0.012, a = P(i + e, 0.02), c = P(i + 1 - e, 0.02), d = P(i + 1 - e, H), f = P(i + e, H); gl.quad(a, c, d, f, '#dfeaec'); gl.quad(c, a, f, d, '#dfeaec'); } bar(g, P(0, H + 0.0175), P(n, H + 0.0175)); for (let i = 1; i < n; i++) { const p = P(i, -0.02), q = P(i, H + 0.004); g.tube(p, q, 0.012, 0.012, BRS, 6); }
  for (let i = 0; i < n * 2; i++) { const p = P(i / 2, 0), q = P((i + 1) / 2, 0); block(x - 0.02, p[1] - 0.1, q[2], x + 0.02, q[1] + 1, p[2], 'korlát'); }
}

