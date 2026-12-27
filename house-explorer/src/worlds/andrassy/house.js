// Andrássy út 63.: the house one can walk through. Gateway, two shops, staircase round an iron lift, two flats on each floor,
// courtyard with galleries (gang). Street = z 0 (+z), courtyard behind z = -12.
import { THREE, Batch, at, loose, block, surface, minus, interactive, bakeRooms, Y, CEIL, HX, ZB, M, doorstep } from './kit.js';
import { archWall, archRing, arcPts, building, casement, console_, dress, frameOf, railing, run, FRAME, BROWN, GREEN, IRON, STRING } from './facade.js';

import { PENT, pentShell } from './pent.js';
import { buildLift } from './lift.js';
import { sashBack, VILLA, villaShell } from './villa.js';
import { HOMES } from './homes.js';
import { ROOMS61, shell61 } from './h61.js';
import { ROOMSAM, shellAM } from './h61m.js';
import { ROOMS64, shell64 } from './h64.js';
import { ROOMS62, shell62 } from './h62.js';
import { ROOMS66, shell66 } from './h66.js';
import { ROOMS59, shell59 } from './h59.js';
import { ROOMS68, shell68 } from './h68.js';
import { ROOMS39, shell39 } from './h39.js';
import { ROOMS70, shell70 } from './h70.js';
import { ROOMS52, shell52 } from './h52.js';
import { ROOMS58, shell58 } from './h58.js';

const XI = 12.2, ZF = -0.6, ZM0 = -6.4, ZM1 = -6.1, ZR = -11.5;             // inner faces
const CR = { c: '#eee6d6', s: 'plain' }, OAK = { c: '#94704c', s: 'leather', m: 'parquet' }, BOARD = { c: '#a77a4f', s: 'plain', m: 'boards' }, CEM = { c: '#cdbd9c', s: 'plain', m: 'cement' }, CHK = { c: '#ffffff', s: 'plain', m: 'checker' }, TER = { c: '#b9ab95', s: 'plain', m: 'terrazzo' }, WHT = { c: '#e9e7df', s: 'plain', m: 'white' }, BRASS = { c: '#b8935a', s: 'metal' }, STONE = { c: '#d2c6ae', s: 'concrete' };
const pl = (c) => ({ c, s: 'plaster' }), wp = (c) => ({ c, s: 'plain', m: 'wallp' }), dm = (c) => ({ c, s: 'plain', m: 'damask' });
const WARM = '#ffdcae', SOFT = '#ffe6c6';
/** lamps: [x, height above the floor, z, strength, colour]; at = [x, z, yaw] */
export const ROOMS = [
  { id: 'gate', name: 'Kapualj', lvls: [0], r: [-1.7, ZB + 0.2, 1.7, -0.3], floor: CHK, wall: pl('#d9c9a6'), lamps: [[0, 3.3, -3.2, 2.6, WARM], [0, 3.3, -8.6, 2.6, WARM]], at: [0, -1.6, 0] },
  { id: 'shop1', name: 'Fasor Antikvárium', lvls: [0], r: [-XI, ZM1, -2.1, ZF], floor: BOARD, wall: pl('#5d6b58'), lamps: [[-9.6, 3.1, -3.3, 4.2, WARM], [-4.7, 3.1, -3.3, 4.2, WARM], [-3.8, 1.35, -3.9, 0.8, WARM]], at: [-7.2, -1.6, 0] },
  { id: 'shop1b', name: 'Antikvárium, olvasószoba', lvls: [0], r: [-XI, ZR, -2.1, ZM0], floor: BOARD, wall: dm('#6e2f2a'), lamps: [[-9.6, 2.9, -9.0, 3.6, WARM], [-4.7, 2.9, -9.0, 3.6, WARM]], at: [-7.0, -7.2, 0] },
  { id: 'shop2', name: 'Hársfa Cukrászda', lvls: [0], r: [2.1, ZM1, XI, ZF], floor: CHK, wall: dm('#d8c9a4'), lamps: [[4.4, 3.1, -3.3, 3.3, SOFT], [9.4, 3.1, -3.3, 3.3, SOFT], [7.0, 1.6, -4.63, 1.0, WARM]], at: [7.2, -1.6, 0] },
  { id: 'shop2b', name: 'Cukrászműhely', lvls: [0], r: [7.0, ZR, XI, ZM0], floor: TER, wall: pl('#e4dfd2'), tiled: 2.1, lamps: [[9.6, 3.3, -9.0, 5.0, '#fff0dc']], at: [9.05, -7.1, 0] },
  { id: 'stair', name: 'Lépcsőház', lvls: [0, 1, 2, 3], r: [2.1, ZR, 6.7, ZM0], y1: CEIL[3], wall: pl('#d6c49c'), lamps: [[4.4, 3.2, -10.95, 2.4, WARM], [4.4, 7.6, -10.95, 2.4, WARM], [4.4, 11.9, -10.95, 2.4, WARM], [4.4, 16.3, -10.95, 2.4, WARM]], at: [2.7, -10.9, -2.3] },
];
const flatA = (l, n, w) => [
  { id: `a${l}hall`, name: `${n}, előszoba`, r: [-3.0, ZR, 1.7, ZM0], floor: CEM, wall: w.hall, lamps: [[-0.6, 3.0, -8.9, 3.6, WARM]], at: [0.9, -10.7, 2.5] }, { id: `a${l}corr`, name: `${n}, folyosó`, r: [-XI, -7.7, -3.2, ZM0], floor: w.f2 || OAK, wall: w.hall, lamps: [[-5.2, 2.9, -7.05, 1.9, WARM], [-9.6, 2.9, -7.05, 1.9, WARM]], hide: true },
  { id: `a${l}salon`, name: `${n}, szalon`, r: [-5.3, ZM1, 1.7, ZF], floor: w.f || OAK, wall: w.salon, lamps: [[-1.8, 2.75, -3.35, 4.6, WARM], [-4.7, 1.5, -5.2, 1.1, '#ffc88a']], at: [-0.6, -5.5, Math.PI + 0.5] }, { id: `a${l}din`, name: `${n}, ${w.din}`, r: [-8.9, ZM1, -5.5, ZF], floor: w.f || OAK, wall: w.dinw, lamps: [[-7.2, 2.4, -3.35, 3.6, WARM]], at: [-6.1, -5.5, Math.PI - 0.4] },
  { id: `a${l}bed`, name: `${n}, hálószoba`, r: [-XI, ZM1, -9.1, ZF], floor: w.f || OAK, wall: w.bed, lamps: [[-10.7, 2.9, -3.35, 2.9, WARM], [-11.8, 1.1, -2.2, 0.8, '#ffc88a']], at: [-9.6, -5.5, Math.PI - 0.4] }, { id: `a${l}kit`, name: `${n}, konyha`, r: [-6.9, ZR, -3.2, -7.9], floor: CEM, wall: pl(w.kit), tiled: 1.5, lamps: [[-5.0, 2.9, -9.7, 3.4, SOFT]], at: [-4.0, -8.4, 0.5] },
  { id: `a${l}bath`, name: `${n}, fürdőszoba`, r: [-10.0, ZR, -7.1, -7.9], floor: TER, wall: pl('#cfd8d2'), tiled: 2.1, lamps: [[-8.5, 2.9, -9.7, 3.2, '#fff0dc']], at: [-8.5, -8.4, 0] }, { id: `a${l}ward`, name: `${n}, gardrób`, r: [-XI, ZR, -10.2, -7.9], floor: w.f2 || OAK, wall: w.bed, lamps: [[-11.2, 2.9, -9.6, 2.0, WARM]], at: [-11.2, -8.4, 0] },
].map((r) => ({ ...r, lvls: [l] }));
const flatB = (l, n, w) => [
  { id: `b${l}hall`, name: `${n}, előszoba`, r: [7.0, ZR, 9.2, ZM0], floor: CEM, wall: w.hall, lamps: [[8.1, 2.9, -8.9, 2.7, WARM]], at: [7.9, -10.6, Math.PI] }, { id: `b${l}liv`, name: `${n}, ${w.din}`, r: [5.5, ZM1, XI, ZF], floor: w.f || OAK, wall: w.salon, lamps: [[8.9, 2.75, -3.35, 4.6, WARM], [11.6, 1.5, -5.4, 1.0, '#ffc88a']], at: [8.2, -5.5, Math.PI] },
  { id: `b${l}bed`, name: `${n}, hálószoba`, r: [2.1, ZM1, 5.3, ZF], floor: w.f || OAK, wall: w.bed, lamps: [[3.7, 2.9, -3.35, 2.9, WARM], [2.5, 1.1, -2.6, 0.8, '#ffc88a']], at: [4.7, -4.2, Math.PI / 2] }, { id: `b${l}kit`, name: `${n}, konyha`, r: [9.4, ZR, XI, -8.9], floor: CEM, wall: pl(w.kit), tiled: 1.5, lamps: [[10.8, 2.9, -10.2, 3.0, SOFT]], at: [9.9, -10.5, -Math.PI / 2] },
  { id: `b${l}bath`, name: `${n}, fürdőszoba`, r: [9.4, -8.7, XI, ZM0], floor: TER, wall: pl('#d8d6c8'), tiled: 2.1, lamps: [[10.8, 2.9, -7.5, 2.8, '#fff0dc']], at: [9.9, -7.9, -Math.PI / 2] },
].map((r) => ({ ...r, lvls: [l] }));
ROOMS.push(...flatA(1, 'I. em. 1.', { salon: dm('#7d3530'), hall: wp('#c9b68c'), dinw: wp('#5f7a68'), din: 'ebédlő', bed: wp('#a9b3b5'), kit: '#e6dcc0' }), ...flatB(1, 'I. em. 2.', { salon: wp('#c7ab78'), hall: pl('#b9a987'), din: 'zongoraszoba', bed: wp('#c4a49a'), kit: '#d5dccb' }),
  ...flatA(2, 'II. em. 1.', { salon: pl('#e9e4d8'), hall: pl('#ddd6c6'), dinw: pl('#c9cdc0'), din: 'dolgozó', bed: pl('#d3c3b2'), kit: '#ece8de', f: OAK }), ...flatB(2, 'II. em. 2.', { salon: pl('#dfe0da'), hall: pl('#8c9b98'), din: 'műterem', bed: pl('#b8c0bd'), kit: '#e2ddd0', f: BOARD }));
ROOMS.push(...PENT, ...VILLA, ...ROOMS61, ...ROOMSAM, ...ROOMS64, ...ROOMS62, ...ROOMS66, ...ROOMS59, ...ROOMS68, ...ROOMS70, ...ROOMS52, ...ROOMS58, ...ROOMS39);
export const roomById = Object.fromEntries(ROOMS.map((r) => [r.id, r]));
roomById.c3terr = { id: 'c3terr', lvls: [3], r: [-12.2, -4.2, 12.2, -0.2], y1: 19 };
for (const r of [...ROOMS, roomById.c3terr]) { r.lvl ??= r.lvls[0]; r.y0 = Y[r.lvl]; r.y1 ??= CEIL[r.lvl]; }

export const B = { 0: new Batch('foldszint'), 1: new Batch('elso'), 2: new Batch('masodik'), 3: new Batch('penthouse'), v0: new Batch('villa0'), v1: new Batch('villa1'), v2: new Batch('villa2'), out65: new Batch('65'), ...Object.fromEntries(HOMES.flatMap((h) => [...h.keys.map((k) => [k, new Batch('haz-' + k)]), ['out' + h.no, new Batch(h.no)]])), out: new Batch('homlokzat'), yard: new Batch('udvar') };
const openings = [];                                                          // every gap in an inner wall, for skirting and dados
const wallOf = (id) => roomById[id]?.wall || id;

/** wall along x ('x', at z = c) or along z ('z', at x = c), t thick; sides = surface towards - and +; holes = { a0, a1, y0, y1 } */
function wall(lvl, axis, c, t, a0, a1, y0, y1, sides, holes = [], b = B[lvl]) {
  const g = b.to().frame(), cuts = [...new Set([a0, a1, ...holes.flatMap((h) => [h.a0, h.a1])])].sort((p, q) => p - q), m0 = c - t / 2, m1 = c + t / 2;
  const piece = (p, q, lo, hi) => { if (hi - lo < 0.005 || q - p < 0.005) return; const [n, f] = sides.map(wallOf);
    if (axis === 'x') { if (n) g.quad([q, lo, m0], [p, lo, m0], [p, hi, m0], [q, hi, m0], n); if (f) g.quad([p, lo, m1], [q, lo, m1], [q, hi, m1], [p, hi, m1], f); block(p, lo, m0, q, hi, m1, 'wall'); } else { if (n) g.quad([m0, lo, p], [m0, lo, q], [m0, hi, q], [m0, hi, p], n); if (f) g.quad([m1, lo, q], [m1, lo, p], [m1, hi, p], [m1, hi, q], f); block(m0, lo, p, m1, hi, q, 'wall'); } };
  for (let i = 0; i < cuts.length - 1; i++) { const p = cuts[i], q = cuts[i + 1], h = holes.find((k) => k.a0 <= p + 1e-6 && k.a1 >= q - 1e-6); if (!h) piece(p, q, y0, y1); else { piece(p, q, y0, h.y0); piece(p, q, h.y1, y1); } }
  for (const h of holes) openings.push({ ...h, axis, c, t });
}
/** frame of a wall face: u along the wall, z out of it; side = -1 / +1 */
const faceT = (axis, c, side) => (axis === 'x' ? at(0, 0, c, side > 0 ? 0 : Math.PI) : at(c, 0, 0, side > 0 ? Math.PI / 2 : -Math.PI / 2)), uOf = (axis, side, a) => (axis === 'x' ? (side > 0 ? a : -a) : side > 0 ? -a : a);
/** door casing: lining, architraves on both faces, moulded head */
function casing(lvl, axis, c, t, h, { col = CR, head = true, w = 0.13, b = B[lvl] } = {}) {
  const g = b.to(); for (const s of [-1, 1]) { g.frame(faceT(axis, c + (s * t) / 2, s)); const [p, q] = [uOf(axis, s, h.a0), uOf(axis, s, h.a1)].sort((x, y) => x - y);
    for (const [x0, x1] of [[p - w, p + 0.012], [q - 0.012, q + w]]) { g.box(x0, h.y0, 0, x1, h.y1 + 0.012, 0.03, col, 'kbt'); if (w > 0.06) g.box(x0 + 0.025, h.y0 + 0.2, 0.03, x1 - 0.025, h.y1, 0.042, col, 'kb'); g.box(x0 - 0.01, h.y0, 0, x1 + (x0 < p ? 0 : 0.01), h.y0 + 0.2, 0.045, col, 'kb'); } g.box(p - w, h.y1 - 0.012, 0, q + w, h.y1 + w, 0.03, col, 'k'); if (head) run(g, [[0, 0], [0.04, 0], [0.05, 0.12], [0.1, 0.17], [0.1, 0.21], [0, 0.23]], p - w - 0.04, q + w + 0.04, h.y1 + w, col);
    // the architraves reach 12 mm over the lining: close that edge towards the other side
    { const k = 0.012, K = (a, e, y0, y1) => g.quad([e, y0, 0.0015], [a, y0, 0.0015], [a, y1, 0.0015], [e, y1, 0.0015], col); K(p, p + k, h.y0, h.y1 - k); K(q - k, q, h.y0, h.y1 - k); K(p, q, h.y1 - k, h.y1); }
    const d = -t / 2; g.quad([p, h.y0, 0], [p, h.y0, d], [p, h.y1, d], [p, h.y1, 0], col); g.quad([q, h.y0, d], [q, h.y0, 0], [q, h.y1, 0], [q, h.y1, d], col); g.quad([p, h.y1, d], [q, h.y1, d], [q, h.y1, 0], [p, h.y1, 0], col); }
}
/** leaf panels in a local frame: hinge at x = 0, leaf towards +x (dir 1) or -x (dir -1) */
function leafParts(b, dir, w, H, { col, glass = false, t = 0.045 }) {
  const g = b.to().frame(), X = (a, q) => (dir > 0 ? [a, q] : [-q, -a]), slab = (a, q, y0, y1, z0, z1, c, k = 'solid') => { const [p, r] = X(a, q); b.to(k).frame().box(p, y0, z0, r, y1, z1, c); };
  const st = 0.11, gy = glass ? H * 0.36 : 0; slab(0, st, 0, H, -t / 2, t / 2, col); slab(w - st, w, 0, H, -t / 2, t / 2, col); slab(st, w - st, H - 0.13, H, -t / 2, t / 2, col); slab(st, w - st, 0, 0.2, -t / 2, t / 2, col);
  if (glass) { slab(st, w - st, gy - 0.1, gy, -t / 2, t / 2, col); slab(st, w - st, 0.2, gy - 0.1, -0.012, 0.012, col); slab(st, w - st, gy, H - 0.13, -0.003, 0.003, '#dfeaec', 'glass'); slab(st, w - st, H * 0.72, H * 0.72 + 0.03, -0.012, 0.012, col); }
  else for (const [y0, y1] of [[0.2, H * 0.36], [H * 0.36 + 0.11, H * 0.78], [H * 0.78 + 0.11, H - 0.13]]) { slab(st, w - st, y1, y1 + 0.11 > H - 0.1 ? y1 + 0.001 : y1 + 0.11, -t / 2, t / 2, col); slab(st, w - st, y0, y1, -0.01, 0.01, col); if (w > 0.42) slab(st + 0.05, w - st - 0.05, y0 + 0.05, y1 - 0.05, -0.017, 0.017, col); }
  for (const s of [-1, 1]) { const z = (s * t) / 2, q = X(w - 0.075, w - 0.035); g.box(q[0], 0.92, Math.min(z, z + s * 0.008), q[1], 1.16, Math.max(z, z + s * 0.008), BRASS); const p0 = (w - 0.055) * dir; g.tube([p0, 1.06, z], [p0, 1.06, z + s * 0.05], 0.008, 0.008, BRASS, 6); g.tube([p0, 1.06, z + s * 0.045], [p0 - dir * 0.12, 1.055, z + s * 0.045], 0.0085, 0.0075, BRASS, 6); }
}
/** door in the hole h; to = side (-1 / +1) it opens to; double = two leaves */
export function door(id, lvl, axis, c, t, h, { to = 1, hinge = 0, double = false, col = CR, glass = false, name = 'ajtó', off = 0, thick = 0.045, max = 1.5, gap = 0.004, frame = true, build = leafParts } = {}) {
  if (frame) casing(lvl, axis, c, t, h); const H = h.y1 - h.y0 - 0.018, W = h.a1 - h.a0, zc = c + off, groups = [], add = (a, dir, w) => { const g = loose((b) => build(b, dir, w, H, { col, glass, t: thick })); g.position.set(axis === 'x' ? a : zc, h.y0 + 0.008, axis === 'x' ? zc : a); const base = axis === 'x' ? 0 : -Math.PI / 2; g.rotation.y = base; const sw = (axis === 'x' ? -1 : 1) * to * dir * max; groups.push([g, base, sw]); };
  if (double) { add(h.a0 + gap, 1, W / 2 - gap * 1.6); add(h.a1 - gap, -1, W / 2 - gap * 1.6); } else hinge ? add(h.a1 - gap, -1, W - 2 * gap) : add(h.a0 + gap, 1, W - 2 * gap);
  const k = axis === 'x' ? block(h.a0, h.y0, zc - 0.04, h.a1, h.y1, zc + 0.04, `door:${id}`) : block(zc - 0.04, h.y0, h.a0, zc + 0.04, h.y1, h.a1, `door:${id}`);
  const d = { id, name, kind: 'door', lvl, object: groups[0][0], objects: groups.map((q) => q[0]), open: 0, target: 0, col: k, set(v) { this.open = v; for (const [g, b0, s] of groups) g.rotation.y = b0 + s * v; k.on = v < 0.6; }, toggle() { this.target = this.target > 0.5 ? 0 : 1; } };
  B[lvl].objects.push(...d.objects); interactive.push(d); return d;
}
const ho = (a0, a1, y0, y1) => ({ a0, a1, y0, y1 });
/** box window (two casements) in the outer wall z = c; out = +1 street, -1 courtyard */
function boxWindow(lvl, c, t, h, out) {
  const g = B[lvl].to(), W = h.a1 - h.a0, T = at(0, 0, c + (out * t) / 2, out > 0 ? 0 : Math.PI), u0 = out > 0 ? h.a0 : -h.a1, u1 = u0 + W, I = at(0, 0, c - (out * t) / 2, out > 0 ? Math.PI : 0), v0 = out > 0 ? -h.a1 : h.a0, v1 = v0 + W, o = B.out.to().frame(T), d = 0.16, L = STONE;
  o.quad([u0, h.y0, 0], [u0, h.y0, -d], [u0, h.y1, -d], [u0, h.y1, 0], L); o.quad([u1, h.y0, -d], [u1, h.y0, 0], [u1, h.y1, 0], [u1, h.y1, -d], L); o.quad([u0, h.y1, -d], [u1, h.y1, -d], [u1, h.y1, 0], [u0, h.y1, 0], L); o.quad([u0, h.y0, 0], [u1, h.y0, 0], [u1, h.y0, -d], [u0, h.y0, -d], L);
  casement(o, u0, u1, h.y0, h.y1, -d, FRAME, { f: 0.08 }); sashBack(o, u0, u1, h.y0, h.y1, -d, FRAME, 0.08); B.out.to('glass').frame(T).quad([u0 + 0.05, h.y0 + 0.05, -d + 0.02], [u1 - 0.05, h.y0 + 0.05, -d + 0.02], [u1 - 0.05, h.y1 - 0.05, -d + 0.02], [u0 + 0.05, h.y1 - 0.05, -d + 0.02], '#dfeaec');
  g.frame(I); const e = t - d; g.quad([v0, h.y0, 0], [v0, h.y0, -e], [v0, h.y1, -e], [v0, h.y1, 0], CR); g.quad([v1, h.y0, -e], [v1, h.y0, 0], [v1, h.y1, 0], [v1, h.y1, -e], CR); g.quad([v0, h.y1, -e], [v1, h.y1, -e], [v1, h.y1, 0], [v0, h.y1, 0], CR); g.quad([v0, h.y0, 0], [v1, h.y0, 0], [v1, h.y0, -e], [v0, h.y0, -e], CR); casement(g, v0, v1, h.y0, h.y1, -0.14, CR, { f: 0.075 }); sashBack(g, v0, v1, h.y0, h.y1, -0.14, CR, 0.075); B[lvl].to('glass').frame(I).quad([v0 + 0.05, h.y0 + 0.05, -0.12], [v1 - 0.05, h.y0 + 0.05, -0.12], [v1 - 0.05, h.y1 - 0.05, -0.12], [v0 + 0.05, h.y1 - 0.05, -0.12], '#e6eff0');
}
/** inside of a window: casing and sill in the room */
function windowInside(lvl, c, t, h, out) { const g = B[lvl].to().frame(at(0, 0, c - (out * t) / 2, out > 0 ? Math.PI : 0)), v0 = out > 0 ? -h.a1 : h.a0, v1 = v0 + h.a1 - h.a0, w = 0.12, fl = Y[lvl], bot = h.y0 - fl < 0.2; for (const [a, b] of [[v0 - w, v0], [v1, v1 + w]]) g.box(a, bot ? fl : h.y0, 0, b, h.y1, 0.03, CR, 'kbt'); g.box(v0 - w, h.y1, 0, v1 + w, h.y1 + w, 0.03, CR, 'k'); run(g, [[0, 0], [0.04, 0], [0.09, 0.06], [0.09, 0.1], [0, 0.11]], v0 - w - 0.03, v1 + w + 0.03, h.y1 + w, CR); if (!bot) { g.box(v0 - w - 0.02, h.y0 - 0.035, 0, v1 + w + 0.02, h.y0 + 0.002, 0.14, CR, 'k'); g.box(v0 - w, fl + 0.02, 0, v1 + w, h.y0 - 0.035, 0.018, CR, 'kb'); g.box(v0, fl + 0.14, 0.018, v1, h.y0 - 0.14, 0.03, CR, 'k'); } }

export const AXES = [-10.8, -7.2, -3.6, 0, 3.6, 7.2, 10.8];
const WY = (s) => (s === 1 ? [5.5, 8.0] : [9.75, 12.05]), FRENCH = [4.86, 8.0];
export const FRONT = { c: '#e3cb98', s: 'plaster', m: 'render' }, YARDW = { c: '#e0d2ad', s: 'plaster', m: 'render' };
function shell() {
  const T = 0.6, cf = -0.3, cb = -11.75, tb = 0.5, rust = { c: '#d3c8b2', s: 'concrete', m: 'rustic' }, g0 = B[0].to(), o = B.out.to();
  // street wall, ground floor: seven arches
  AXES.forEach((x, k) => { const mid = k === 3, r = mid ? 1.4 : 1.15, ys = mid ? 2.72 : 2.95, a = x - 1.8, e = x + 1.8, ty = Y[1]; archWall(o.frame(at()), a, e, 0, ty, x, r, ys, T, rust, STONE); archRing(o.frame(at()), x, r, ys, 0, STONE, { w: 0.2 });
    const [i0, i1] = k < 3 ? [Math.max(a, -XI), Math.min(e, -2.1)] : k > 3 ? [Math.max(a, 2.1), Math.min(e, XI)] : [-1.7, 1.7], w = wallOf(k < 3 ? 'shop1' : k > 3 ? 'shop2' : 'gate'); archWall(g0.frame(at(0, 0, -T, Math.PI)), -i1, -i0, 0, CEIL[0], -x, r, ys, 0.001, w, w);
    block(a, 0, -T, x - r, ty, 0, 'wall'); block(x + r, 0, -T, e, ty, 0, 'wall'); block(x - r, ys + r * 0.3, -T, x + r, ty, 0, 'wall'); if (!mid) portal(k, x, r, ys); else carriageGate(x, r, ys); });
  // street wall, upper floors
  const splits = [[-XI, -9.0, 'bed'], [-9.0, -5.4, 'din'], [-5.4, 1.9, 'salon'], [1.9, 5.4, 'B'], [5.4, XI, 'L']];
  for (const l of [1, 2]) { const [y0, y1] = WY(l), H = AXES.map((x, k) => (l === 1 && k === 3 ? ho(x - 0.6, x + 0.6, ...FRENCH) : ho(x - 0.65, x + 0.65, y0, y1)));
    for (const [a, e, id] of splits) { const rid = id === 'B' ? `b${l}bed` : id === 'L' ? `b${l}liv` : `a${l}${id}`; wall(l, 'x', cf, T, a, e, Y[l], l === 1 ? Y[2] : 13.3, [rid, null], H.filter((h) => h.a0 > a && h.a1 < e)); }
    const f = B.out.to().frame(at()); AXES.forEach((x, k) => { const h = H[k], top = l === 1 ? Y[2] : 13.35; f.quad([x - 1.8, Y[l], 0], [h.a0, Y[l], 0], [h.a0, top, 0], [x - 1.8, top, 0], FRONT); f.quad([h.a1, Y[l], 0], [x + 1.8, Y[l], 0], [x + 1.8, top, 0], [h.a1, top, 0], FRONT); f.quad([h.a0, Y[l], 0], [h.a1, Y[l], 0], [h.a1, h.y0, 0], [h.a0, h.y0, 0], FRONT); f.quad([h.a0, h.y1, 0], [h.a1, h.y1, 0], [h.a1, top, 0], [h.a0, top, 0], FRONT); });
    H.forEach((h, k) => { if (l === 1 && k === 3) balconyDoor(h); else { boxWindow(l, cf, T, h, 1); } windowInside(l, cf, T, h, 1); }); }
  // carved front, cornice, roof: the same language as the neighbours
  building(B.out, [[-HX, 0], [HX, 0]], { h: [4.8, 4.2, 4.3], ax: 3.6, c: FRONT.c, t: '#ddd1b8', heads: ['alt', 'flat'], cols: true, bal: [[0, 1, 3, 3, 'stone']], parapet: 'full', urns: true, roof: { k: 'terrace' }, back: YARDW, dent: true,
    real: (s, k) => { if (!s) return { r: k === 3 ? 1.4 : 1.15 }; const [y0, y1] = WY(s); return s === 1 && k === 3 ? { w: 1.2, y0: FRENCH[0], y1: FRENCH[1], french: true } : { w: 1.3, y0, y1 }; } });
  surface(-1.62, -0.6, 1.62, 0.8, 4.91, 'erkély'); block(-1.8, 4.8, 0.76, 1.8, 6.0, 1.0, 'rail'); block(-1.8, 4.8, 0, -1.55, 6.0, 1, 'rail'); block(1.55, 4.8, 0, 1.8, 6.0, 1, 'rail');
  // party walls
  for (const l of [0, 1, 2]) { const y1 = l === 2 ? 13.3 : Y[l + 1], S = l ? [[ZR, -7.8, `a${l}ward`], [-7.8, -6.25, `a${l}corr`], [-6.25, ZF, `a${l}bed`]] : [[ZR, -6.25, 'shop1b'], [-6.25, ZF, 'shop1']], R = l ? [[ZR, -8.8, `b${l}kit`], [-8.8, -6.25, `b${l}bath`], [-6.25, ZF, `b${l}liv`]] : [[ZR, -6.25, 'shop2b'], [-6.25, ZF, 'shop2']]; for (const [a, e, id] of S) wall(l, 'z', -12.4, 0.4, a, e, Y[l], y1, [null, id]); for (const [a, e, id] of R) wall(l, 'z', 12.4, 0.4, a, e, Y[l], y1, [id, null]); }
  // courtyard wall
  const back = (l, y1, list) => { for (const [a, e, id, hs = []] of list) { wall(l, 'x', cb, tb, a, e, Y[l], y1, [YARDW, id], hs, B[l]); for (const h of hs) if (!h.door) { boxWindow(l, cb, tb, h, -1); windowInside(l, cb, tb, h, -1); dress(B.yard.to().frame(at(0, 0, ZB, Math.PI)), -(h.a0 + h.a1) / 2, h.a1 - h.a0, h.y0, h.y1, 'key', STONE, { apron: null, rich: 0 }); } } };
  const sd = (l) => ({ ...ho(3.7, 5.1, Y[l], Y[l] + 2.9), door: true }); back(0, Y[1], [[-XI, -1.9, 'shop1b', [ho(-5.75, -4.35, 1.0, 3.2), ho(-3.95 + 0.4, -2.55, 1.0, 3.2)]], [1.9, 6.85, 'stair', [ho(3.7, 5.1, 1.5, 3.3)]], [6.85, XI, 'shop2b']]);
  for (const l of [1, 2]) { back(l, Y[l + 1], [[-XI, -10.1, `a${l}ward`], [-10.1, -7.0, `a${l}bath`], [-7.0, -3.1, `a${l}kit`, [ho(-5.65, -4.45, Y[l] + 1.0, Y[l] + 2.9)]], [-3.1, 1.9, `a${l}hall`, [ho(-1.45, -0.25, Y[l] + 0.95, Y[l] + 2.9)]], [1.9, 6.85, 'stair', [sd(l)]], [6.85, 9.3, `b${l}hall`], [9.3, XI, `b${l}kit`]]); door(`gang${l}`, l, 'x', cb, tb, sd(l), { double: true, glass: true, to: 1, col: BROWN, name: 'folyosóajtó', off: 0.1 }); }
  { const r = 1.4, ys = 2.72, wl = wallOf('gate'); archWall(B.yard.to().frame(at(0, 0, ZB, Math.PI)), -1.9, 1.9, 0, Y[1], 0, r, ys, 0.5, YARDW, STONE); archRing(B.yard.to().frame(at(0, 0, ZB, Math.PI)), 0, r, ys, 0, STONE, { w: 0.18 }); archWall(g0.frame(at(0, 0, ZR, 0)), -1.7, 1.7, 0, CEIL[0], 0, r, ys, 0.001, wl, wl); block(-1.9, 0, ZB, -r, 5, ZR, 'wall'); block(r, 0, ZB, 1.9, 5, ZR, 'wall'); }
}
function balconyDoor(h) { // French window to the balcony: opens into the salon
  casing(1, 'x', -0.3, 0.6, h, { w: 0.02, head: false }); door('erkely', 1, 'x', -0.3, 0.6, h, { double: true, glass: true, to: -1, col: FRAME, name: 'erkélyajtó', off: 0.05, frame: false }); surface(h.a0, -0.62, h.a1, 0.05, 4.86, 'sill'); B[1].to().frame().box(h.a0, 4.79, -0.6, h.a1, 4.85, 0, STONE, 'kf'); }
/** timber portal of our shops, with real glass; the middle one of each shop has the door */
const PORT = { 1: { c: '#23402f', s: 'wood' }, 2: { c: '#5a2530', s: 'wood' } };
function portal(k, x, r, ys) {
  const c = PORT[k < 3 ? 1 : 2], z = -0.42, g = B.out.to().frame(at(x, 0, z)), G = B.out.to('glass').frame(at(x, 0, z)), D = k === 1 || k === 5, W = r - 0.005, th = 0.1, Q = '#dfeaec', q = (a, y0, e, y1) => G.quad([a, y0, 0.05], [e, y0, 0.05], [e, y1, 0.05], [a, y1, 0.05], Q), dH = 2.36;
  g.box(-W, 0, 0, -W + 0.1, ys + 0.05, th, c); g.box(W - 0.1, 0, 0, W, ys + 0.05, th, c); g.box(-W + 0.1, ys - 0.5, -0.02, W - 0.1, ys + 0.05, th + 0.03, c); run(g, [[0, 0], [0.05, 0], [0.1, 0.06], [0.1, 0.1], [0, 0.12]], -W, W, ys + 0.03, c, 0, 0, th);
  if (!D) { g.box(-W + 0.1, 0, 0, W - 0.1, 0.55, th, c); for (const s of [-1, 1]) g.box(s * 0.55 - 0.42, 0.12, th, s * 0.55 + 0.42, 0.46, th + 0.02, c, 'k'); g.box(-0.03, 0.55, 0.02, 0.03, ys - 0.5, 0.08, c); q(-W + 0.1, 0.55, -0.03, ys - 0.5); q(0.03, 0.55, W - 0.1, ys - 0.5); block(x - r, 0, z, x + r, 4, z + 0.1, 'kirakat'); }
  else { for (const s of [-1, 1]) { const a = s < 0 ? -0.72 : 0.66; g.box(a, 0, 0, a + 0.06, ys - 0.5, th, c); const p = s < 0 ? [-W + 0.1, -0.72] : [0.72, W - 0.1]; if (p[1] - p[0] > 0.03) g.box(p[0], 0, 0.02, p[1], 0.55, 0.08, c); q(p[0], 0.55, p[1], ys - 0.5); block(x + (s < 0 ? -r : 0.68), 0, z, x + (s < 0 ? -0.68 : r), 4, z + 0.1, 'kirakat'); } if (ys - 0.5 - dH > 0.02) g.box(-0.66, dH, 0, 0.66, ys - 0.5, th, c);
    door(k === 1 ? 'antik' : 'cukraszda', 'out', 'x', z + 0.05, 0.1, ho(x - 0.66, x + 0.66, 0, dH), { double: true, glass: true, to: -1, col: c, name: k === 1 ? 'antikvárium ajtaja' : 'cukrászda ajtaja', frame: false }); surface(x - r, -0.62, x + r, 0.05, 0, 'sill'); doorstep(B.out, x, r); }
  const A = arcPts(0, r - 0.03, ys + 0.14, 8); for (let i = 1; i < 8; i++) g.tube([0, ys + 0.14, 0.05], [A[i][0], A[i][1] - 0.14, 0.05], 0.018, 0.018, c, 5); for (let i = 0; i < 8; i++) { g.tube([A[i][0], A[i][1] - 0.13, 0.05], [A[i + 1][0], A[i + 1][1] - 0.13, 0.05], 0.035, 0.035, c, 5); G.tri([0, ys + 0.13, 0.05], [A[i + 1][0], A[i + 1][1] - 0.14, 0.05], [A[i][0], A[i][1] - 0.14, 0.05], Q); }
}
function carriageGate(x, r, ys, b = 'out', id = 'kapu') {
  const z = -0.4, T = at(x, 0, z), g = B[b].to().frame(T), H = ys - 0.1; g.box(-r, H, 0, r, ys + 0.06, 0.16, BROWN); const A = arcPts(0, r - 0.02, ys, 10); for (let i = 1; i < 10; i++) g.tube([0, ys + 0.06, 0.06], [A[i][0], A[i][1], 0.06], 0.014, 0.014, IRON, 5); for (const q of [0.45, 0.72]) for (let i = 0; i < 10; i++) g.tube([A[i][0] * q, ys + 0.05 + (A[i][1] - ys) * q, 0.06], [A[i + 1][0] * q, ys + 0.05 + (A[i + 1][1] - ys) * q, 0.06], 0.012, 0.012, IRON, 5); g.tube([0, ys, 0.06], [0, ys + 0.12, 0.06], 0.12, 0.09, IRON, 8);
  const leaf = (b, dir, w, h) => { const G = b.to().frame(), S = (a, q, y0, y1, z0, z1, c = BROWN) => G.box(dir > 0 ? a : -q, y0, z0, dir > 0 ? q : -a, y1, z1, c); S(0, w, 0, h, -0.035, 0.035); for (const s of [-1, 1]) { const f = (d0, d1) => (s > 0 ? [0.035 + d0, 0.035 + d1] : [-0.035 - d1, -0.035 - d0]); for (const [y0, y1] of [[0.14, 0.85], [0.98, 1.95], [2.06, h - 0.1]]) { S(0.12, w - 0.1, y0, y1, ...f(0, 0.02)); S(0.2, w - 0.18, y0 + 0.08, y1 - 0.08, ...f(0.02, 0.045)); } } const hx = dir * (w - 0.05); for (const s of [-1, 1]) { G.box(hx - 0.022, 1.0, s > 0 ? 0.035 : -0.045, hx + 0.022, 1.26, s > 0 ? 0.045 : -0.035, BRASS); G.tube([hx, 1.14, s * 0.045], [hx, 1.14, s * 0.1], 0.012, 0.012, BRASS, 6); G.tube([hx, 1.14, s * 0.095], [hx - dir * 0.13, 1.13, s * 0.095], 0.011, 0.009, BRASS, 6); }
    if (dir < 0) { const px = -(w * 0.5); G.lathe([[0.001, 1.52], [0.05, 1.53], [0.06, 1.58], [0.03, 1.66]], px, 0.1, BRASS, 8); const R = []; for (let i = 0; i <= 10; i++) { const t = (i / 10) * 6.283; R.push([px + Math.cos(t) * 0.075, 1.46 + Math.sin(t) * 0.09, 0.115]); } G.path(R, 0.012, BRASS, 5); } };
  door(id, b, 'x', z + 0.08, 0.1, ho(x - r + 0.005, x + r - 0.005, 0, H), { double: true, to: -1, name: 'kapu', frame: false, build: leaf, thick: 0.1, max: 1.52 }); surface(x - r, -0.62, x + r, 0.05, 0, 'sill'); doorstep(B[b], x, r); if (id === 'kapu') surface(-1.4, ZB - 0.02, 1.4, ZR + 0.02, 0, 'sill');
}

// ------------------------------------------------------------------ inner walls, floors, ceilings
function inside() {
  const D = (l, axis, c, t, a, e, H, sides, a0, a1, y1, o = null) => { const h = ho(a, e, Y[l], Y[l] + H); wall(l, axis, c, t, a0, a1, Y[l], y1, sides, [h]); if (o) door(o.id, l, axis, c, t, h, o); else casing(l, axis, c, t, h); }, top = (l) => Y[l + 1];
  // ground floor
  wall(0, 'z', -1.9, 0.4, ZR, -6.25, 0, Y[1], ['shop1b', 'gate']); wall(0, 'z', -1.9, 0.4, -6.25, ZF, 0, Y[1], ['shop1', 'gate']); wall(0, 'z', 1.9, 0.4, ZM0, ZF, 0, Y[1], ['gate', 'shop2']);
  D(0, 'z', 1.9, 0.4, -11.35, -10.2, 2.6, ['gate', 'stair'], ZR, ZM0, Y[1], { id: 'lepcso', double: true, glass: true, to: 1, col: BROWN, name: 'lépcsőház ajtaja', off: 0.1 });
  D(0, 'x', -6.25, 0.3, -8.7, -5.6, 3.1, ['shop1b', 'shop1'], -XI, -2.1, Y[1]); wall(0, 'x', -6.25, 0.3, 2.1, 6.85, 0, Y[1], ['stair', 'shop2']); D(0, 'x', -6.25, 0.3, 8.6, 9.5, 2.2, ['shop2b', 'shop2'], 6.85, XI, Y[1], { id: 'muhely', to: -1, glass: true, name: 'műhelyajtó' }); wall(0, 'z', 6.85, 0.3, ZR, ZM0, 0, Y[1], ['stair', 'shop2b']);
  for (const l of [1, 2]) {
    const T = top(l), a = (k) => `a${l}${k}`, b = (k) => `b${l}${k}`, fl = l === 1 ? 'I. emelet 1.' : 'II. emelet 1.', fr = l === 1 ? 'I. emelet 2.' : 'II. emelet 2.', dk = { c: '#5b3822', s: 'wood' };
    D(l, 'z', 1.9, 0.4, -11.3, -10.3, 2.35, [a('hall'), 'stair'], ZR, ZM0, T, { id: a('door'), to: -1, hinge: 0, col: dk, name: `${fl} lakásajtó`, off: -0.12 }); D(l, 'z', 6.85, 0.3, -11.3, -10.3, 2.35, ['stair', b('hall')], ZR, ZM0, T, { id: b('door'), to: 1, hinge: 0, col: dk, name: `${fr} lakásajtó`, off: 0.08 });
    wall(l, 'z', 1.9, 0.4, ZM0, ZF, Y[l], T, [a('salon'), b('bed')]); wall(l, 'x', -6.25, 0.3, 1.9, 6.85, Y[l], T, ['stair', b('bed')].map((q, i) => (i ? null : q)));
    { const g = B[l].to().frame(at(0, 0, ZM1)); g.quad([2.1, Y[l], 0], [5.4, Y[l], 0], [5.4, T, 0], [2.1, T, 0], wallOf(b('bed'))); g.quad([5.4, Y[l], 0], [6.85, Y[l], 0], [6.85, T, 0], [5.4, T, 0], wallOf(b('liv'))); }
    // middle wall, flat A: hall | corridor
    { const h1 = ho(-1.25, 0.15, Y[l], Y[l] + 2.6), h2 = ho(-7.65, -6.75, Y[l], Y[l] + 2.3), h3 = ho(-11.1, -10.2, Y[l], Y[l] + 2.3); wall(l, 'x', -6.25, 0.3, -3.1, 1.9, Y[l], T, [a('hall'), a('salon')], [h1]); wall(l, 'x', -6.25, 0.3, -5.4, -3.1, Y[l], T, [a('corr'), a('salon')]); wall(l, 'x', -6.25, 0.3, -9.0, -5.4, Y[l], T, [a('corr'), a('din')], [h2]); wall(l, 'x', -6.25, 0.3, -XI, -9.0, Y[l], T, [a('corr'), a('bed')], [h3]);
      door(a('d1'), l, 'x', -6.25, 0.3, h1, { double: true, glass: true, to: -1, name: 'szalon ajtaja', off: -0.1 }); door(a('d2'), l, 'x', -6.25, 0.3, h2, { to: 1, hinge: 1, name: `${l === 1 ? 'ebédlő' : 'dolgozó'} ajtaja`, off: 0.1 }); door(a('d3'), l, 'x', -6.25, 0.3, h3, { to: 1, name: 'hálószoba ajtaja', off: 0.1 }); }
    D(l, 'z', -5.4, 0.2, -3.0, -1.7, 2.6, [a('din'), a('salon')], ZM1, ZF, T, { id: a('d4'), double: true, to: -1, name: 'szárnyas ajtó' }); D(l, 'z', -9.0, 0.2, -3.0, -1.7, 2.6, [a('bed'), a('din')], ZM1, ZF, T, { id: a('d5'), double: true, to: 1, name: 'szárnyas ajtó' });
    wall(l, 'z', -3.1, 0.2, ZR, -7.8, Y[l], T, [a('kit'), a('hall')]); D(l, 'z', -3.1, 0.2, -7.5, -6.6, 2.3, [a('corr'), a('hall')], -7.8, ZM0, T, { id: a('d6'), to: 1, hinge: 1, name: 'folyosó ajtaja', glass: true });
    { const h1 = ho(-4.4, -3.5, Y[l], Y[l] + 2.2), h2 = ho(-8.95, -8.15, Y[l], Y[l] + 2.2), h3 = ho(-11.6, -10.8, Y[l], Y[l] + 2.2); wall(l, 'x', -7.8, 0.2, -7.0, -3.1, Y[l], T, [a('kit'), a('corr')], [h1]); wall(l, 'x', -7.8, 0.2, -10.1, -7.0, Y[l], T, [a('bath'), a('corr')], [h2]); wall(l, 'x', -7.8, 0.2, -XI, -10.1, Y[l], T, [a('ward'), a('corr')], [h3]);
      door(a('d7'), l, 'x', -7.8, 0.2, h1, { to: -1, hinge: 1, name: 'konyhaajtó', glass: true }); door(a('d8'), l, 'x', -7.8, 0.2, h2, { to: -1, name: 'fürdőszoba ajtaja' }); door(a('d9'), l, 'x', -7.8, 0.2, h3, { to: -1, name: 'gardrób ajtaja' }); }
    wall(l, 'z', -7.0, 0.2, ZR, -7.8, Y[l], T, [a('bath'), a('kit')]); wall(l, 'z', -10.1, 0.2, ZR, -7.8, Y[l], T, [a('ward'), a('bath')]);
    // flat B
    { const h1 = ho(7.45, 8.75, Y[l], Y[l] + 2.6); wall(l, 'x', -6.25, 0.3, 6.85, 9.3, Y[l], T, [b('hall'), b('liv')], [h1]); wall(l, 'x', -6.25, 0.3, 9.3, XI, Y[l], T, [b('bath'), b('liv')]); door(b('d1'), l, 'x', -6.25, 0.3, h1, { double: true, glass: true, to: -1, name: `${l === 1 ? 'zongoraszoba' : 'műterem'} ajtaja`, off: -0.1 }); }
    D(l, 'z', 5.4, 0.2, -5.2, -4.3, 2.3, [b('bed'), b('liv')], ZM1, ZF, T, { id: b('d2'), to: -1, hinge: 0, name: 'hálószoba ajtaja' }); D(l, 'z', 9.3, 0.2, -11.05, -10.15, 2.2, [b('hall'), b('kit')], ZR, -8.8, T, { id: b('d3'), to: 1, name: 'konyhaajtó', glass: true }); D(l, 'z', 9.3, 0.2, -8.35, -7.55, 2.2, [b('hall'), b('bath')], -8.8, ZM0, T, { id: b('d4'), to: 1, hinge: 1, name: 'fürdőszoba ajtaja' }); wall(l, 'x', -8.8, 0.2, 9.3, XI, Y[l], T, [b('kit'), b('bath')]);
  }
  pentShell({ B, wall, door, casing, wallOf });
  // floors, ceilings, sills, cornices, skirting
  for (const r of ROOMS) { if (r.id === 'stair' || r.villa || r.home) continue; const [x0, z0, x1, z1] = r.id === 'gate' ? [-1.7, ZB, 1.7, -0.6] : r.r, g = B[r.lvl].to().frame(), y = r.y0; g.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], r.floor); g.quad([x0, r.y1, z0], [x1, r.y1, z0], [x1, r.y1, z1], [x0, r.y1, z1], pl(r.modern ? '#f1efeb' : '#eee9de')); surface(x0, z0, x1, z1, y, r.id); }
  for (const h of openings) { const l = Y.findIndex((y) => Math.abs(y - h.y0) < 0.03); if (l < 0) continue; const m0 = h.c - h.t / 2, m1 = h.c + h.t / 2, q = h.axis === 'x' ? [h.a0, m0, h.a1, m1] : [m0, h.a0, m1, h.a1]; surface(q[0], q[1], q[2], q[3], Y[l], 'sill'); B[l].to().frame().quad([q[0], Y[l] + 0.004, q[3]], [q[2], Y[l] + 0.004, q[3]], [q[2], Y[l] + 0.004, q[1]], [q[0], Y[l] + 0.004, q[1]], h.t > 0.35 ? STONE : { c: '#7a5233', s: 'wood' }); }
  for (const r of ROOMS) if (!r.villa && !r.home) dressRoom(r);
}
/** the four walls of a room as [frame, length, free intervals (no doors), all openings] */
export function sidesOf(r) {
  const [x0, z0, x1, z1] = r.r, S = [[at(x0, 0, z0, 0), x1 - x0, 'x', z0, (a) => a - x0], [at(x1, 0, z0, -Math.PI / 2), z1 - z0, 'z', x1, (a) => a - z0], [at(x1, 0, z1, Math.PI), x1 - x0, 'x', z1, (a) => x1 - a], [at(x0, 0, z1, Math.PI / 2), z1 - z0, 'z', x0, (a) => z1 - a]];
  return S.map(([T, L, axis, c, u]) => { const gaps = openings.filter((h) => h.axis === axis && Math.abs(Math.abs(h.c - c) - h.t / 2) < 0.02 && h.y0 < r.y0 + 0.3 && h.y0 > r.y0 - 0.3).map((h) => [u(h.a0), u(h.a1)].sort((p, q) => p - q)).filter(([p, q]) => q > 0 && p < L).map(([p, q]) => [p - 0.14, q + 0.14]).sort((p, q) => p[0] - q[0]); const free = []; let a = 0; for (const [p, q] of gaps) { if (p - a > 0.05) free.push([a, p]); a = Math.max(a, q); } if (L - a > 0.05) free.push([a, L]); const wins = openings.filter((h) => h.axis === axis && Math.abs(Math.abs(h.c - c) - h.t / 2) < 0.02 && h.y0 > r.y0 + 0.3 && h.y0 < r.y1).map((h) => { const [p, q] = [u(h.a0), u(h.a1)].sort((m, n) => m - n); return [p - 0.13, q + 0.13, h.y0 - 0.04]; }); return { T, L, free, wins, u, axis, c }; });
}
function dressRoom(r, sk = { c: '#292624', s: 'plain' }) {
  const g = B[r.lvl].to(), y = r.y0, fancy = !r.tiled && r.id !== 'stair', H = r.y1; if (r.id === 'stair') return;
  if (r.id === 'gate') { gateway(r); return; }
  if (r.modern) { sidesOf(r).forEach((s, i) => { if (i === 2 && r.glass) return; g.frame(s.T); if (!r.tiled) for (const [p, q] of s.free) if (q - p > 0.05) g.box(p, y, 0, q, y + 0.06, 0.0135, sk, 'kb'); }); return; }
  const arches = r.id === 'shop1' || r.id === 'shop2';
  sidesOf(r).forEach((s, i) => { g.frame(s.T); if (fancy || r.id === 'shop2b') run(g, [[0, -0.24], [0.03, -0.24], [0.05, -0.17], [0.15, -0.08], [0.22, -0.06], [0.22, 0]], 0, s.L, H, CR, -1, -1);
    const front = arches && i === 2; for (const [a, e] of s.free) { const f = front ? AXES.map((x) => s.u(x)).filter((u) => u > 0 && u < s.L).sort((p, q) => p - q) : []; let segs = [[a, e]]; for (const u of f) segs = segs.flatMap(([p, q]) => (u > p && u < q ? [[p, u - 1.15], [u + 1.15, q]] : [[p, q]])); for (const [p, q] of segs) { if (q - p < 0.03) continue;
      if (r.tiled) { let cut = [[p, q, r.tiled]]; for (const w of s.wins) cut = cut.flatMap(([a1, b1, h]) => (w[0] < b1 && w[1] > a1 ? [[a1, w[0], h], [Math.max(a1, w[0]), Math.min(b1, w[1]), Math.min(h, w[2] - y)], [w[1], b1, h]] : [[a1, b1, h]])).filter(([a1, b1]) => b1 - a1 > 0.02); for (const [a1, b1, h] of cut) { g.box(a1, y, 0, b1, y + h, 0.0133, WHT, 'kb'); if (h === r.tiled) g.box(a1, y + h, 0, b1, y + h + 0.03, 0.0213, { c: '#3b5a52', s: 'chrome' }, 'kb'); } } else { g.box(p, y, 0, q, y + 0.16, 0.0233, CR, 'kb'); g.box(p, y + 0.16, 0, q, y + 0.185, 0.0153, CR, 'kb'); } } } });
  if (fancy && !/corr|ward/.test(r.id)) { const [x0, z0, x1, z1] = r.r; for (const l of r.lamps.slice(0, /shop/.test(r.id) ? 2 : 1)) B[r.lvl].to('soft').frame().lathe([[0.001, H - 0.055], [0.07, H - 0.06], [0.1, H - 0.03], [0.2, H - 0.045], [0.26, H - 0.02], [0.4, H - 0.03], [0.44, H - 0.001]], l[0], l[2], CR, 24); if (x1 - x0 > 3 && z1 - z0 > 3) for (const T of [[at(0, 0, z0 + 0.5, 0), x0 + 0.5, x1 - 0.5], [at(0, 0, z1 - 0.53, 0), x0 + 0.5, x1 - 0.5]]) g.frame(T[0]).box(T[1], H - 0.015, 0, T[2], H, 0.03, CR, 't'); if (x1 - x0 > 3 && z1 - z0 > 3) for (const x of [x0 + 0.5, x1 - 0.53]) g.frame().box(x, H - 0.015, z0 + 0.53, x + 0.03, H, z1 - 0.53, CR, 't'); }
}
function gateway(r) { // pilasters, panelled dado of artificial marble, letter boxes come from furnish.js
  const g = B[0].to(), mar = { c: '#8d6a58', s: 'travertine' }; for (const s of sidesOf(r)) { if (s.axis === 'x') continue; g.frame(s.T); for (const [a, e] of s.free) { const p = Math.max(a, 0.55), q = Math.min(e, s.L - 0.65); if (q - p < 0.2) continue; const lo = p, hi = q; g.box(lo, 0, 0, hi, 0.16, 0.03, { c: '#4a3a34', s: 'travertine' }, 'kb'); g.box(lo, 0.16, 0, hi, 1.28, 0.015, mar, 'kb'); g.box(lo, 1.28, 0, hi, 1.36, 0.04, { c: '#d9cdb8', s: 'travertine' }, 'k'); }
    for (const u of [2.9, 5.9, 8.9]) { if (!s.free.some(([a, e]) => u - 0.25 > a && u + 0.25 < e)) continue; g.box(u - 0.2, 0, 0, u + 0.2, 0.3, 0.1, STONE, 'kb'); g.box(u - 0.17, 0.3, 0, u + 0.17, 3.7, 0.07, STONE, 'kbt'); g.box(u - 0.22, 3.7, 0, u + 0.22, 3.86, 0.13, STONE, 'k'); } run(g, [[0, -0.28], [0.05, -0.28], [0.08, -0.16], [0.2, -0.06], [0.2, 0]], 0.6, s.L - 0.5, 4.4, STONE); }
  for (const z of [-3.2, -6.1, -9.0]) { g.frame().box(-1.7, 4.1, z - 0.17, 1.7, 4.4, z + 0.17, STONE, 'tlr'); }
}

// ------------------------------------------------------------------ staircase round the lift
const SX = [2.1, 3.4, 5.4, 6.7], SZ = [-11.5, -10.2, -7.7, -6.4];
function stairs() {
  const g = B[0].to(), ST = { c: '#cfc4ad', s: 'travertine' }, R = { c: '#7a2b28', s: 'plain', m: 'runner' };
  // floors of the landings
  surface(SX[0], SZ[0], SX[3], SZ[3], 0, 'stair'); g.frame().quad([SX[0], 0, SZ[3]], [SX[3], 0, SZ[3]], [SX[3], 0, SZ[0]], [SX[0], 0, SZ[0]], CHK); for (const l of [1, 2, 3]) { const y = Y[l]; g.box(SX[0], y - 0.3, SZ[0], SX[3], y - 0.001, SZ[1], ST, 'klrt'); g.quad([SX[0], y, SZ[1]], [SX[3], y, SZ[1]], [SX[3], y, SZ[0]], [SX[0], y, SZ[0]], CEM); surface(SX[0], SZ[0], SX[3], SZ[1], y, 'landing'); }
  for (const l of [0, 1, 2]) {
    const y0 = Y[l], r = (Y[l + 1] - y0) / 28, step = (x0, z0, x1, z1, y, i) => { g.frame().box(x0, y - r - 0.16, z0, x1, y - 0.04, z1, ST); g.box(x0, y - 0.04, z0, x1, y, z1, ST, 'b'); void i; };
    const gA = (SZ[2] - SZ[1]) / 9, gF = (SX[2] - SX[1]) / 7, y1 = y0 + 10 * r, y2 = y0 + 18 * r, wl = B[0].to(), n = 0.025;
    for (let i = 1; i <= 9; i++) { step(SX[0], SZ[1] + (i - 1) * gA - n, SX[1], SZ[1] + i * gA, y0 + i * r, i); step(SX[2], SZ[2] - i * gA, SX[3], SZ[2] - (i - 1) * gA + n, y2 + i * r, i); } for (let i = 1; i <= 7; i++) step(SX[1] + (i - 1) * gF - n, SZ[2], SX[1] + i * gF, SZ[3], y1 + i * r, i);
    for (const [x0, x1, y] of [[SX[0], SX[1], y1], [SX[2], SX[3], y2]]) { g.box(x0, y - 0.28, SZ[2] - (x0 < 3 ? n : 0), x1, y, SZ[3], ST); surface(x0, SZ[2], x1, SZ[3], y, 'corner'); }
    surface(SX[0], SZ[1], SX[1], SZ[2], (x, z) => y0 + r * Math.min(10, Math.max(0, (z - SZ[1]) / gA + 0.6)), 'flight'); surface(SX[1], SZ[2], SX[2], SZ[3], (x) => y1 + r * Math.min(8, Math.max(0, (x - SX[1]) / gF + 0.6)), 'flight'); surface(SX[2], SZ[1], SX[3], SZ[2], (x, z) => y2 + r * Math.min(10, Math.max(0, (SZ[2] - z) / gA + 0.6)), 'flight');
    // railing along the well: bars on every step, brass-capped handrail
    const rail = (a, b) => { g.frame().tube([a[0], a[1] + 0.92, a[2]], [b[0], b[1] + 0.92, b[2]], 0.026, 0.026, { c: '#5a3520', s: 'wood' }, 8); for (const [x, y, z] of [a, b]) g.box(x - 0.032, y + 0.885, z - 0.032, x + 0.032, y + 0.955, z + 0.032, BRASS); g.tube([a[0], a[1] + 0.86, a[2]], [b[0], b[1] + 0.86, b[2]], 0.01, 0.01, IRON, 4); g.tube([a[0], a[1] + 0.12, a[2]], [b[0], b[1] + 0.12, b[2]], 0.01, 0.01, IRON, 4); const N = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.125); for (let i = 0; i <= N; i++) { const k = i / N, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k; g.box(x - 0.007, y - 0.05, z - 0.007, x + 0.007, y + 0.87, z + 0.007, IRON, 'tb'); if (i % 2) { const pts = []; for (let q = 0; q <= 6; q++) { const t = (q / 6) * 6.283; pts.push([x + (a[0] === b[0] ? 0 : Math.cos(t) * 0.05), y + 0.5 + Math.sin(t) * 0.09, z + (a[0] === b[0] ? Math.cos(t) * 0.05 : 0)]); } g.path(pts, 0.006, IRON, 3); } }
      for (let i = 0; i < 6; i++) { const k0 = i / 6, k1 = (i + 1) / 6, ya = a[1] + (b[1] - a[1]) * (k0 + k1) / 2, X = [a[0] + (b[0] - a[0]) * k0, a[0] + (b[0] - a[0]) * k1], Z = [a[2] + (b[2] - a[2]) * k0, a[2] + (b[2] - a[2]) * k1]; block(Math.min(...X) - 0.02, ya - 0.3, Math.min(...Z) - 0.02, Math.max(...X) + 0.02, ya + 0.95, Math.max(...Z) + 0.02, 'rail'); } };
    rail([SX[1] - 0.05, y0 + r * 0.6, SZ[1]], [SX[1] - 0.05, y1, SZ[2] + 0.05]); rail([SX[1] - 0.05, y1 + r * 0.3, SZ[2] + 0.05], [SX[2] + 0.05, y2, SZ[2] + 0.05]); rail([SX[2] + 0.05, y2 + r * 0.6, SZ[2] + 0.05], [SX[2] + 0.05, Y[l + 1], SZ[1]]);
    // dado along the outer walls, following the steps
    const dado = (T, u0, u1, ya, yb) => { wl.frame(T); const c = { c: '#7d4a3c', s: 'travertine' }; wl.quad([u0, ya - 0.05, 0.008], [u1, yb - 0.05, 0.008], [u1, yb + 1.15, 0.008], [u0, ya + 1.15, 0.008], c); wl.quad([u0, ya + 1.15, 0.03], [u1, yb + 1.15, 0.03], [u1, yb + 1.22, 0.03], [u0, ya + 1.22, 0.03], ST); wl.quad([u0, ya + 1.22, 0.03], [u1, yb + 1.22, 0.03], [u1, yb + 1.22, 0], [u0, ya + 1.22, 0], ST); };
    const L = at(SX[0], 0, 0, Math.PI / 2), F = at(0, 0, SZ[3], Math.PI), Q = at(SX[3], 0, 0, -Math.PI / 2); dado(L, -SZ[2], -SZ[1], y1, y0 + r * 0.5); dado(L, -SZ[3], -SZ[2], y1, y1); dado(F, -SX[1], -SX[0], y1, y1); dado(F, -SX[2], -SX[1], y2, y1); dado(F, -SX[3], -SX[2], y2, y2); dado(Q, SZ[2], SZ[3], y2, y2); dado(Q, SZ[1], SZ[2], Y[l + 1], y2);
    if (l === 0) { g.frame().box(SX[1], 0, SZ[2] - 0.0, SX[2], y1 - 0.2, SZ[2] + 0.12, wallOf('stair'), 'bk'); g.box(SX[1], 0, SZ[2] - 0.02, SX[2], y1 - 0.2, SZ[2], wallOf('stair'), 'bf'); g.tri([SX[1] - 0.004, 0, SZ[2]], [SX[1] - 0.004, 0, SZ[1]], [SX[1] - 0.004, y1 - 0.1, SZ[2]], wallOf('stair')); block(SX[0], 0, SZ[1] + 1.9, SX[1], y1 - 0.5, SZ[3], 'under'); block(SX[1], 0, SZ[2] - 0.05, SX[2], y1, SZ[3], 'under'); for (let i = 1; i <= 6; i++) block(SX[0], 0, SZ[1] + i * 0.28, SX[1] - 0.02, i * r - 0.3, SZ[1] + (i + 1) * 0.28, 'under'); }
  }
  // railing at the top floor where the flight would go on, laylight over the well
  { railing(g.frame(at(SX[0], Y[3], SZ[1] + 0.02)), 0, SX[1] - SX[0], 0, { h: 0.95 }); block(SX[0], Y[3] - 0.2, SZ[1], SX[1], Y[3] + 1, SZ[1] + 0.05, 'rail'); const H = CEIL[3]; g.frame().quad([SX[0], H, SZ[0]], [SX[3], H, SZ[0]], [SX[3], H, SZ[3]], [SX[0], H, SZ[3]], pl('#eee9de')); const q = B[0].to('glow').frame(); q.box(3.5, H - 0.03, -9.9, 5.3, H - 0.015, -7.9, '#cfd9d4', 't'); for (let i = 0; i <= 6; i++) g.box(3.45 + i * 0.3, H - 0.06, -9.95, 3.49 + i * 0.3, H, -7.85, IRON, 't'); for (let i = 0; i <= 5; i++) g.box(3.45, H - 0.06, -9.95 + i * 0.41, 5.34, H, -9.91 + i * 0.41, IRON, 't'); }
  buildLift(B[0], SX, SZ);
}

// ------------------------------------------------------------------ courtyard with galleries
export const YARD = { x: 7, z0: ZB, z1: -24, w: 1.25 };
function yard() {
  const { x, z1, w } = YARD, b = B.yard, g = b.to(), K = { c: '#b3965f', s: 'plain', m: 'keramit' }, SL = { c: '#bdb3a0', s: 'concrete' }; g.frame().quad([-x, 0, ZB], [x, 0, ZB], [x, 0, z1], [-x, 0, z1], K); surface(-x, z1, x, ZB, 0, 'udvar');
  building(b, [[-x, ZB], [-x, z1], [x, z1], [x, ZB]], { h: [4.8, 4.2, 4.3], ax: 2.8, c: YARDW.c, ground: 'rect', bm: 'render', base: '#cfc0a0', heads: ['key', 'key'], gang: true, quoin: false, dent: false, openL: true, openR: true, roof: { k: 'pitch', c: '#a4553c', h: 2.6, run: 4 } }, { depth: 5.6 });
  block(-x - 0.6, 0, z1, -x, 14, ZB, 'wall'); block(x, 0, z1, x + 0.6, 14, ZB, 'wall'); block(-x, 0, z1 - 0.6, x, 14, z1, 'wall'); block(-13, 0, ZB - 0.02, -1.4, 4.6, ZB, 'wall');
  for (const l of [1, 2]) { const y = Y[l]; for (const q of minus([-x, z1, x, ZB], [[-x + w, z1 + w, x - w, ZB - w]])) { g.frame().box(q[0], y - 0.14, q[1], q[2], y - 0.004, q[3] - (q[3] === ZB ? 0.003 : 0), SL, 't'); g.quad([q[0], y - 0.004, q[3]], [q[2], y - 0.004, q[3]], [q[2], y - 0.004, q[1]], [q[0], y - 0.004, q[1]], TER); surface(...q, y - 0.004, 'gang'); }
    const sides = [[at(-x + w, y, ZB - w, 0), 2 * (x - w)], [at(x - w, y, z1 + w, Math.PI), 2 * (x - w)], [at(-x + w, y, z1 + w, -Math.PI / 2), ZB - z1 - 2 * w], [at(x - w, y, ZB - w, Math.PI / 2), ZB - z1 - 2 * w]]; for (const [T, L] of sides) { railing(g.frame(T), 0, L, 0, { h: 1.0, step: 0.125 }); run(g.frame(at(T.x, y, T.z, Math.atan2(T.s, T.c) + Math.PI)), [[-0.03, -0.13], [-0.03, -0.16], [0.02, -0.16], [0.05, -0.1], [0.05, -0.02], [0, -0.004]], -L, 0, 0, SL, -1, -1); }
    const e = 0.05; block(-x + w - e, y - 0.3, ZB - w - e, x - w + e, y + 1.05, ZB - w, 'rail'); block(-x + w - e, y - 0.3, z1 + w, x - w + e, y + 1.05, z1 + w + e, 'rail'); block(-x + w, y - 0.3, z1 + w, -x + w + e, y + 1.05, ZB - w, 'rail'); block(x - w - e, y - 0.3, z1 + w, x - w, y + 1.05, ZB - w, 'rail');
    const con = (T, u) => console_(g.frame(T), u, y - 0.66, 0.16, w - 0.25, 0.52, SL); for (let i = 0; i <= 5; i++) { const u = -x + 1.4 + (i * (2 * x - 2.8)) / 5; if (Math.abs(u) > 1.75 || l === 2) con(at(0, 0, ZB, Math.PI), u); con(at(0, 0, z1, 0), u); } for (let i = 0; i < 4; i++) { const u = 1.9 + i * 2.75; con(at(-x, 0, ZB, Math.PI / 2), u); con(at(x, 0, z1, -Math.PI / 2), u); } }
  for (const [px, pz] of [[-x + 0.12, ZB - 0.12], [x - 0.12, z1 + 0.12]]) g.frame().tube([px, 0.1, pz], [px, 13.3, pz], 0.055, 0.055, { c: '#7d8f86', s: 'metal' }, 6);
}
export function buildHouse() { shell(); inside(); stairs(); yard(); const Q = { B, wall, door, casing, carriageGate, dressRoom, openings, wallOf }; villaShell(Q); shell61(Q); shellAM(Q); shell64(Q); shell62(Q); shell66(Q); shell59(Q); shell68(Q); shell70(Q); shell52(Q); shell58(Q); shell39(Q); bakeRooms(ROOMS); }
export { openings, casing, M, THREE, GREEN };
