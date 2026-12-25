// No. 64., ground floor west of the gateway: the escape flat of a vanished stage magician. Rooms, walls and doors (storey b0). The game is in h64sg.js, furniture in h64sa/sb/sc.js.
import { block, OPP } from './kit.js';
import { ho } from './h64k.js';
const DAM = (c) => ({ c, s: 'plain', m: 'damask' }), W1 = '#ffd9a6', W2 = '#ffe2ba', PARQ = { c: '#8a6442', s: 'leather', m: 'parquet' };
const R = (id, name, r, o) => ({ id, name, home: 'h64', lvl: 'b0', lvls: [0], r, ...o });
/** snake of rooms from the back of the gateway to the street side; every place in the list stands clear of the doors */
export const ROOMS64S = [
  R('osel', 'szabadulólakás, előszoba', [-2.6, 55.5, 0.6, 60.3], { floor: { c: '#ffffff', s: 'plain', m: 'checker' }, wall: DAM('#3b5a4c'), lamps: [[-1.0, 3.0, 57.9, 2.6, W1], [-1.0, 2.0, 56.6, 1.0, W2]], day: [[-1.0, 3.2, 57.9, 2.4, '#ffe9cc']], at: [-0.35, 58.75, Math.PI / 2 - 0.75] }),
  R('ossz', 'szabadulólakás, szalon', [-7.6, 55.5, -2.76, 60.3], { floor: PARQ, wall: DAM('#3c5f6c'), lamps: [[-5.2, 3.0, 57.9, 3.2, W1], [-3.4, 1.8, 59.2, 1.0, W2], [-7.0, 0.7, 57.0, 1.0, '#ff9a4a']], day: [[-5.0, 3.2, 57.9, 2.6, '#ffe9cc']], at: [-3.7, 57.2, Math.PI / 2 + 0.25] }),
  R('osdo', 'szabadulólakás, dolgozószoba', [-7.6, 50.6, -3.48, 55.34], { floor: PARQ, wall: DAM('#a78a5c'), lamps: [[-5.5, 3.1, 53.0, 2.5, W1], [-6.7, 2.1, 52.3, 0.9, W2]], day: [[-5.4, 3.2, 53.0, 1.4, '#ffe9cc']], at: [-4.75, 54.3, 0.45] }),
  R('oset', 'szabadulólakás, étkezőkonyha', [-3.32, 50.6, 0.6, 55.34], { floor: { c: '#c7a884', s: 'plain', m: 'cement' }, wall: { c: '#b7bfa6', s: 'plaster', m: 'render' }, lamps: [[-1.45, 2.4, 53.1, 1.9, W1], [0.0, 1.9, 52.9, 0.8, W2]], at: [-2.6, 53.7, -0.9] }),
  R('osol', 'szabadulólakás, színházi öltöző', [-2.92, 45.8, 0.6, 50.44], { floor: PARQ, wall: DAM('#8e4a55'), lamps: [[-1.1, 3.0, 48.0, 2.3, W1], [0.2, 1.7, 47.3, 0.9, W2]], day: [[-1.1, 3.2, 48.2, 1.8, '#ffe9cc']], at: [-1.9, 49.1, -0.7] }),
  R('oske', 'szabadulólakás, rejtett télikert', [-7.6, 45.8, -3.08, 50.44], { floor: { c: '#b9ab95', s: 'plain', m: 'slabs' }, wall: { c: '#b9b5a0', s: 'plaster', m: 'render' }, modern: true, lamps: [[-5.3, 2.7, 48.1, 1.7, W1], [-6.9, 1.9, 46.6, 0.9, W2]], day: [[-5.3, 4.0, 47.0, 3.0, '#eef4f2'], [-5.3, 4.0, 49.3, 3.0, '#eef4f2']], at: [-3.8, 48.5, Math.PI / 2 - 0.1] }),
];
export const FLAT = [-7.6, 45.8, 0.6, 60.3], HOLE = { in: ho(58.5, 59.4, 0, 2.35), szalon: ho(56.3, 57.2, 0, 2.35), dolg: ho(-6.35, -5.05, 0, 2.45), etk: ho(52.4, 53.3, 0, 2.3), olt: ho(-1.6, -0.7, 0, 2.3), kert: ho(47.6, 48.6, 0, 2.1) };
/** the doors, filled by the shell: in = from the gateway, then the four puzzle doors; the fifth is a wardrobe (h64sc.js) */
export const DOORS = {};
/** gateway wall x 0.6 … 1.0 with the way in, outer walls and partitions */
export function shell64s({ wall, casing, door, Y1 }) {
  const L = 'b0', [x0, z0, x1, z1] = FLAT, H = 4.6, T = 0.16, G = { c: '#26392f', s: 'wood' }, D = { c: '#6b4329', s: 'wood' }, C = { c: '#d6ccb8', s: 'plain' };
  block(-8, -1, OPP, x0, 4.75, OPP + 15.5, 'haz'); block(x0, -1, OPP, x1, 4.75, z0 - 0.2, 'haz'); block(x0, -1, z1 + 0.2, x1, 4.75, OPP + 15.5, 'haz');
  for (const [a, e, id, h] of [[z0, 50.52, 'osol', []], [50.52, 55.42, 'oset', []], [55.42, z1, 'osel', [HOLE.in]]]) wall(L, 'z', 0.8, 0.4, a, e, 0, Y1, [id, 'okap'], h);
  for (const [a, e, id] of [[z0, 50.52, 'oske'], [50.52, 55.42, 'osdo'], [55.42, z1, 'ossz']]) wall(L, 'z', x0 - 0.1, 0.2, a, e, 0, H, [null, id]);
  wall(L, 'x', z0 - 0.1, 0.2, x0, -3.0, 0, H, [null, 'oske']); wall(L, 'x', z0 - 0.1, 0.2, -3.0, x1, 0, H, [null, 'osol']); wall(L, 'x', z1 + 0.1, 0.2, x0, -2.68, 0, H, ['ossz', null]); wall(L, 'x', z1 + 0.1, 0.2, -2.68, x1, 0, H, ['osel', null]);
  wall(L, 'z', -2.68, T, 55.42, z1, 0, H, ['ossz', 'osel'], [HOLE.szalon]); wall(L, 'z', -3.4, T, 50.52, 55.42, 0, H, ['osdo', 'oset'], [HOLE.etk]); wall(L, 'z', -3.0, T, z0, 50.52, 0, H, ['oske', 'osol'], [HOLE.kert]);
  wall(L, 'x', 55.42, T, x0, -3.4, 0, H, ['osdo', 'ossz'], [HOLE.dolg]); wall(L, 'x', 55.42, T, -3.4, -2.68, 0, H, ['oset', 'ossz']); wall(L, 'x', 55.42, T, -2.68, x1, 0, H, ['oset', 'osel']);
  wall(L, 'x', 50.52, T, x0, -3.4, 0, H, ['oske', 'osdo']); wall(L, 'x', 50.52, T, -3.4, -3.0, 0, H, ['oske', 'oset']); wall(L, 'x', 50.52, T, -3.0, x1, 0, H, ['osol', 'oset'], [HOLE.olt]);
  casing(L, 'z', 0.8, 0.4, HOLE.in, { col: G, head: true }); DOORS.in = door('osajto', L, 'z', 0.8, 0.4, HOLE.in, { to: -1, hinge: 1, col: G, frame: false, off: -0.17, name: 'Szabadulólakás, bejárat' });
  DOORS.szalon = door('oszalonajto', L, 'z', -2.68, T, HOLE.szalon, { to: -1, hinge: 0, col: C, name: 'szalonajtó' });
  DOORS.dolg = door('odolgozoajto', L, 'x', 55.42, T, HOLE.dolg, { to: -1, double: true, col: D, name: 'a dolgozószoba ajtaja', frame: false }); casing(L, 'x', 55.42, T, HOLE.dolg, { col: D });
  DOORS.etk = door('oetkezoajto', L, 'z', -3.4, T, HOLE.etk, { to: 1, hinge: 0, col: D, frame: false, name: 'étkezőajtó' }); casing(L, 'z', -3.4, T, HOLE.etk, { col: D });
  DOORS.olt = door('ooltozoajto', L, 'x', 50.52, T, HOLE.olt, { to: -1, hinge: 1, col: C, name: 'öltözőajtó' }); casing(L, 'z', -3.0, T, HOLE.kert, { col: D, head: false, w: 0.08 });
}
