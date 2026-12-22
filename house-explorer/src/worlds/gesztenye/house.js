// Gesztenye utca 14.: the building. Street front = +z, garden = -z; seen from the street, left = -x, right = +x.
import { THREE, PartBuilder, Batch, M, Y, CEIL, SNOW, HX, ZB, ZF, KNEE, SLOPE, roofY, block, surface, minus, world } from './kit.js';

const XI = 5.15, ZBI = -4.85, ZFI = 5.25;                      // inner faces of the outer walls
export const STAIR = { x0: 0.9, x1: 1.9, zTop: 0.25, up: { z: 4.25, n: 18 }, down: { z: 3.63, n: 14 } };
export const upY = (z) => Math.min(3.4, Math.max(0, (4.25 - z) * 0.85));
export const downY = (z) => Math.max(-2.6, Math.min(0, -(z - 0.25) * (2.6 / 3.38)));
export const CHUTE = [-5.15, -4.85, -4.5, -4.2];               // laundry chute shaft
export const HATCH = [3.5, -0.8, 4.7, 0.05];                   // attic hatch
const H_STAIR_G = [0.9, 0.25, 1.9, 3.9], H_STAIR_U = [0.9, 0.25, 1.9, 3.0], H_CHUTE = [-5.12, -4.82, -4.53, -4.23];

const oak = { c: '#b98a5c', s: 'plank' }, dark = { c: '#6e4a30', s: 'wood' }, tile = { c: '#d9d2c2', s: 'tile' }, conc = { c: '#8f8a84', s: 'concrete' }, old = { c: '#8a6a4a', s: 'plank' };
/** rooms: the box is also the reach of the room's lamps. lamp = [x, y, z, strength, colour] */
export const ROOMS = [
  { id: 'laundry', name: 'Mosókonyha', lvl: 'B', r: [-XI, ZBI, XI, 0.1], floor: conc, lamp: [-1.2, -0.75, -2.4, 3.6, '#ffe2b8'], at: [-1, -1.2, 0.9] },
  { id: 'workshop', name: 'Műhely', lvl: 'B', r: [-XI, 0.25, 0.75, ZFI], floor: conc, lamp: [-2.2, -0.75, 2.8, 3.2, '#ffd9a0'], at: [-1.2, 4, 1.2] },
  { id: 'cellarstair', name: 'Pincelépcső', lvl: 'B', r: [0.9, 0.25, 1.9, ZFI], floor: conc, lamp: [1.4, -0.7, 4.4, 1.4, '#ffd9a0'], hide: true, top: -0.05 },
  { id: 'pantry', name: 'Spájz', lvl: 'B', r: [2.05, 0.25, XI, ZFI], floor: conc, lamp: [3.4, -0.75, 2.8, 2.4, '#ffd9a0'], at: [2.6, 4.4, -0.9] },
  { id: 'living', name: 'Nappali', lvl: 'G', r: [-XI, -0.825, -1.55, ZFI], floor: { c: '#94704c', s: 'leather', m: 'parquet' }, wall: '#cfc09c', lamp: [-3.2, 2.5, 1.6, 3.6, '#ffdfb8'], lamp2: [-4.4, 0.5, 2.6, 2.4, '#ff8a3c'], fire: true, at: [-2.0, -0.1, 2.72] },
  { id: 'hall', name: 'Előszoba', lvl: 'G', r: [-1.4, -0.85, 1.9, ZFI], floor: { c: '#cdbd9c', s: 'plain', m: 'cement' }, wall: '#cdbd96', lamp: [-0.3, 2.5, 2.4, 3.2, '#ffe0bd'], at: [-0.5, -0.3, Math.PI], top: 3.38 },
  { id: 'study', name: 'Apa dolgozója', lvl: 'G', r: [2.05, -0.85, XI, ZFI], floor: { c: '#94704c', s: 'leather', m: 'parquet' }, wall: '#5f7462', lamp: [3.6, 2.3, 2.2, 3.4, '#ffdfb8'], at: [2.6, -0.3, Math.PI + 0.5] },
  { id: 'kitchen', name: 'Konyha', lvl: 'G', r: [-XI, ZBI, -1.55, -0.975], floor: { c: '#cdbd9c', s: 'plain', m: 'cement' }, wall: '#e2d9c2', lamp: [-3.1, 2.5, -2.7, 3.6, '#ffe8cc'], at: [-2.2, -1.5, 0.5] },
  { id: 'dining', name: 'Étkező', lvl: 'G', r: [-1.4, ZBI, XI, -1.0], floor: { c: '#94704c', s: 'leather', m: 'parquet' }, wall: '#8a433b', lamp: [1.9, 1.95, -2.95, 4.6, '#ffe0bd'], at: [-0.9, -1.5, -0.9] },
  { id: 'bence', name: 'Bence szobája', lvl: 'U', r: [-XI, 0.4, 0.75, ZFI], floor: { c: '#94704c', s: 'leather', m: 'parquet' }, wall: '#6f8b9f', lamp: [-2.6, 5.4, 2.8, 4.0, '#ffe4c4'], at: [-1.6, 0.9, Math.PI + 0.35] },
  { id: 'stairwell', name: 'Lépcsőház', lvl: 'U', r: [0.9, 0.25, 1.9, 3.0], bottom: 3.12, lamp: [1.4, 5.3, 1.2, 1.4, '#ffe0bd'], wall: '#d8c39b', hide: true },
  { id: 'parents', name: 'Szülői háló', lvl: 'U', r: [2.05, 0.4, XI, ZFI], floor: { c: '#94704c', s: 'leather', m: 'parquet' }, wall: '#c4aca2', lamp: [3.7, 5.4, 2.6, 3.4, '#ffe0bd'], at: [2.8, 0.9, Math.PI + 0.4] },
  { id: 'nook', name: 'Gardrób', lvl: 'U', r: [0.9, 3.15, 2.05, ZFI], floor: oak, wall: '#c9b2a6', lamp: [1.5, 5.3, 4.2, 1.6, '#ffe0bd'], hide: true },
  { id: 'corridor', name: 'Folyosó', lvl: 'U', r: [-XI, -1.0, XI, 0.25], floor: { c: '#96683f', s: 'leather', m: 'parquet' }, wall: '#c9ba96', lamp: [-1.6, 5.5, -0.4, 3.0, '#ffe0bd'], lamp2: [3.6, 5.5, -0.4, 2.0, '#ffe0bd'], at: [1.4, -0.4, Math.PI / 2] },
  { id: 'bath', name: 'Fürdőszoba', lvl: 'U', r: [-XI, ZBI, -1.05, -1.15], floor: tile, wall: '#a9c4bd', lamp: [-3, 5.5, -3, 3.8, '#ffe9cc'], at: [-2.9, -1.7, 0.6] },
  { id: 'kids', name: 'Testvérek szobája', lvl: 'U', r: [-0.9, ZBI, XI, -1.15], floor: oak, wall: '#d9b8a0', lamp: [2, 5.4, -3, 4.6, '#ffe4c4'], at: [1.2, -1.7, -0.5] },
  { id: 'attic', name: 'Padlás', lvl: 'A', r: [-HX, -3.65, HX, 5.35], floor: old, lamp: [0, 9.2, 1.0, 1.0, '#ffb870'], top: 12.4, at: [2.6, -0.4, Math.PI * 0.6] },
  { id: 'niche', name: 'Titkos fülke', lvl: 'A', r: [-HX, -4.95, HX, -3.75], floor: old, lamp: [0.1, 6.9, -4.3, 0, '#ff5038'], lamp2: [0.1, 7.1, -4.0, 1.3, '#ff5038'], fire: true, top: 12.4, at: [0, -2.4, 0] },
];
export const roomById = Object.fromEntries(ROOMS.map((r) => [r.id, r]));
for (const r of ROOMS) { r.y0 = r.bottom ?? Y[r.lvl]; r.y1 = r.top ?? CEIL[r.lvl]; }

export const batches = { B: new Batch(M.house, 'pince'), G: new Batch(M.house, 'foldszint'), U: new Batch(M.house, 'emelet'), A: new Batch(M.house, 'padlas'), out: new Batch(M.house, 'homlokzat') };
export const interactive = [];

// ------------------------------------------------------------------ walls
const plaster = (c) => ({ c, s: 'plaster' }), CREAM = { c: '#ecdcb6', s: 'plaster', m: 'render' }, LIME = { c: '#d8ccb2', s: 'concrete' }, COPPER = { c: '#b87449', s: 'metal' }, BRICK = '#9a5440', WHITE = plaster('#e9e4d8');
const lightWood = { c: '#efe8da', s: 'plain' }, GREEN = { c: '#3f6b4c', s: 'wood' };
const PAPERED = new Set(['living', 'corridor', 'hall', 'parents', 'dining']);
const wallOf = (id) => (roomById[id].lvl === 'B' ? 'brick' : PAPERED.has(id) ? { c: roomById[id].wall, s: 'plain', m: 'wallp' } : plaster(roomById[id].wall));
/**
 * Wall along axis ('x' = runs in x at z = c, 'z' = runs in z at x = c), from a0 to a1, y0 to y1, thickness t.
 * sides = [colour or 'brick' towards -, towards +]; holes = [{ a0, a1, y0, y1 }]
 */
const queue = []; let flushing = false;
function wall(lvl, axis, c, a0, a1, y0, y1, t, sides, holes = [], tag = 'wall') {
  if (!flushing) { queue.push([...arguments]); return; }
  const meets = (p) => queue.some((k) => k[0] === lvl && k[1] === axis && k[2] === c && (k[3] === p || k[4] === p) && k[3] !== a0);
  const e0 = meets(a0) ? -1e9 : a0, e1 = meets(a1) ? 1e9 : a1;
  const B = batches[lvl], cuts = [...new Set([a0, a1, ...holes.flatMap((h) => [h.a0, h.a1])])].sort((p, q) => p - q);
  const piece = (p, q, lo, hi) => {
    if (hi - lo < 0.005 || q - p < 0.005) return;
    sides.forEach((col, k) => {
      const [m0, m1] = k ? [c, c + t / 2] : [c - t / 2, c], b = B.to(col === 'brick' ? 'brick' : col.m || 'solid'), cc = col === 'brick' ? BRICK : col;
      const hide = axis === 'x' ? (p > e0 ? 'l' : '') + (q < e1 ? 'r' : '') + (k ? 'k' : 'f') : (p > e0 ? 'k' : '') + (q < e1 ? 'f' : '') + (k ? 'l' : 'r'); // no faces inside the wall: they draw hairlines in the shadow map
      if (axis === 'x') b.boxOpen(hide, p, lo, m0, q, hi, m1, cc); else b.boxOpen(hide, m0, lo, p, m1, hi, q, cc);
    });
    if (axis === 'x') block(p, lo, c - t / 2, q, hi, c + t / 2, tag); else block(c - t / 2, lo, p, c + t / 2, hi, q, tag);
  };
  for (let i = 0; i < cuts.length - 1; i++) {
    const p = cuts[i], q = cuts[i + 1], h = holes.find((k) => k.a0 <= p + 1e-6 && k.a1 >= q - 1e-6);
    if (!h) piece(p, q, y0, y1); else { piece(p, q, y0, h.y0); piece(p, q, h.y1, y1); }
  }
}
const box = (b, axis, a0, y0, m0, a1, y1, m1, col, layer) => (axis === 'x' ? b.boxMM(a0, y0, m0, a1, y1, m1, col, layer) : b.boxMM(m0, y0, a0, m1, y1, a1, col, layer));
/** architrave round an opening on both faces of a wall, plus the lining of the reveal */
function trim(lvl, axis, c, t, h, col = lightWood, sill = false) {
  const b = batches[lvl].to(), w = 0.08, p = 0.018, e = 0.006;
  for (const s of [-1, 1]) {
    const f = c + (s * t) / 2, m0 = Math.min(f, f + s * p), m1 = Math.max(f, f + s * p);
    box(b, axis, h.a0 - w, h.y0 - (sill ? w : 0), m0, h.a0 + e, h.y1 + w, m1, col); box(b, axis, h.a1 - e, h.y0 - (sill ? w : 0), m0, h.a1 + w, h.y1 + w, m1, col);
    box(b, axis, h.a0 + e, h.y1 - e, m0, h.a1 - e, h.y1 + w, m1, col); if (sill) box(b, axis, h.a0 + e, h.y0 - w, m0, h.a1 - e, h.y0 + e, m1, col);
  }
  const m0 = c - t / 2, m1 = c + t / 2;
  box(b, axis, h.a0, h.y0, m0, h.a0 + e, h.y1, m1, col); box(b, axis, h.a1 - e, h.y0, m0, h.a1, h.y1, m1, col); box(b, axis, h.a0 + e, h.y1 - e, m0, h.a1 - e, h.y1, m1, col);
}
/** window: frame, glazing bars, glass; out = side of the outdoors (-1 / +1); shutters = green louvred leaves */
function windowAt(lvl, axis, c, t, h, out, { bars = [2, 3], shutters = true, frost = false } = {}) {
  trim(lvl, axis, c, t, h, lightWood, true);
  const b = batches[lvl].to(), m = c + out * 0.06, f = 0.05, z0 = m - 0.03, z1 = m + 0.03, W = h.a1 - h.a0, H = h.y1 - h.y0, e = 0.006;
  box(b, axis, h.a0 + e, h.y0 + e, z0, h.a0 + f, h.y1 - e, z1, lightWood); box(b, axis, h.a1 - f, h.y0 + e, z0, h.a1 - e, h.y1 - e, z1, lightWood);
  box(b, axis, h.a0 + f, h.y0 + e, z0, h.a1 - f, h.y0 + f, z1, lightWood); box(b, axis, h.a0 + f, h.y1 - f, z0, h.a1 - f, h.y1 - e, z1, lightWood);
  for (let i = 1; i < bars[0]; i++) { const x = h.a0 + (W * i) / bars[0]; box(b, axis, x - 0.02, h.y0 + f, z0 + 0.01, x + 0.02, h.y1 - f, z1 - 0.01, lightWood); }
  for (let i = 1; i < bars[1]; i++) { const y = h.y0 + (H * i) / bars[1]; box(b, axis, h.a0 + f, y - 0.015, z0 + 0.012, h.a1 - f, y + 0.015, z1 - 0.012, lightWood); }
  if (frost) box(b, axis, h.a0 + f, h.y0 + f, m - 0.004, h.a1 - f, h.y1 - f, m + 0.004, { c: '#dfeaec', s: 'plain' }); else box(b, axis, h.a0 + f, h.y0 + f, m - 0.004, h.a1 - f, h.y1 - f, m + 0.004, '#cfe8f2', 'glass');
  const face = c + (out * t) / 2, inn = c - (out * t) / 2, B = batches[lvl];
  const lay = (d0, d1) => [Math.min(face + out * d0, face + out * d1), Math.max(face + out * d0, face + out * d1)];
  if (h.y0 > SNOW + 0.3) { const [s0, s1] = lay(0, 0.12); box(b, axis, h.a0 - 0.1, h.y0 - 0.14, s0, h.a1 + 0.1, h.y0 - 0.08, s1, { c: '#cbbd9c', s: 'concrete' }); const [n0, n1] = lay(0.02, 0.11); box(B.to('snow'), axis, h.a0 - 0.08, h.y0 - 0.08, n0, h.a1 + 0.08, h.y0 - 0.02, n1, '#f4f8ff'); }
  if (shutters) { // dressed stone head with keystone, moulded sill on two corbels
    const cx = (h.a0 + h.a1) / 2, R = (a0, y0, a1, y1, d0, d1) => { const [p, q] = lay(d0, d1); box(b, axis, a0, y0, p, a1, y1, q, LIME); };
    R(h.a0 - 0.13, h.y1 + 0.08, h.a1 + 0.13, h.y1 + 0.2, 0, 0.045); R(h.a0 - 0.17, h.y1 + 0.2, h.a1 + 0.17, h.y1 + 0.245, 0, 0.1); R(cx - 0.075, h.y1 + 0.05, cx + 0.075, h.y1 + 0.2, 0.045, 0.075);
    for (const x of [h.a0 + 0.05, h.a1 - 0.05]) { R(x - 0.05, h.y0 - 0.25, x + 0.05, h.y0 - 0.14, 0, 0.09); R(x - 0.04, h.y0 - 0.31, x + 0.04, h.y0 - 0.25, 0, 0.05); }
  }
  if (shutters) for (const s of [-1, 1]) {
    const sw = Math.min(0.5, W / 2), a = s < 0 ? h.a0 - 0.1 - sw : h.a1 + 0.1, [p0, p1] = lay(0.012, 0.05), [q0, q1] = lay(0.05, 0.062);
    box(b, axis, a, h.y0 - 0.06, p0, a + sw, h.y1 + 0.06, p1, GREEN);
    const n = Math.round(H / 0.13); for (let i = 0; i < n; i++) { const y = h.y0 + 0.04 + (i * (H - 0.08)) / n; box(b, axis, a + 0.05, y, q0, a + sw - 0.05, y + 0.06, q1, { c: '#4d7d5b', s: 'wood' }); }
  }
  const [i0, i1] = [Math.min(inn, inn - out * 0.12), Math.max(inn, inn - out * 0.12)]; if (H > 0.6) box(b, axis, h.a0 - 0.06, h.y0 - 0.035, i0, h.a1 + 0.06, h.y0, i1, lightWood);
}
/** hinged door leaf; hinge at a0 or a1, swings to side 'to' (-1 / +1); collider follows the state */
function door(id, lvl, axis, c, h, { hinge = 0, to = 1, color = { c: '#e7dfcf', s: 'wood' }, t = 0.045, glass = false, creak = false, name = 'ajtó', wallT = 0.15 } = {}) {
  trim(lvl, axis, c, wallT, h, lightWood);
  const w = h.a1 - h.a0 - 0.02, H = h.y1 - h.y0 - 0.015, b = new PartBuilder(), s = hinge ? -1 : 1, X = (a, q) => [Math.min(s * a, s * q), Math.max(s * a, s * q)];
  const slab = (a, q, y0, y1, z0, z1, col, layer) => { const [p, r] = X(a, q); b.boxMM(p, y0, z0, r, y1, z1, col, layer); };
  if (glass) {
    slab(0, 0.11, 0, H, -t / 2, t / 2, color); slab(w - 0.11, w, 0, H, -t / 2, t / 2, color); slab(0.11, w - 0.11, H - 0.12, H, -t / 2, t / 2, color); slab(0.11, w - 0.11, 0, 0.75, -t / 2, t / 2, color);
    slab(0.11, w - 0.11, 0.75, H - 0.12, -0.004, 0.004, '#cfe8f2', 'glass'); slab(w / 2 - 0.015, w / 2 + 0.015, 0.75, H - 0.12, -0.014, 0.014, color); slab(0.11, w - 0.11, 1.33, 1.36, -0.013, 0.013, color);
  } else {
    slab(0, w, 0, H, -t / 2, t / 2, color);
    for (const sd of [-1, 1]) for (const [y0, y1] of [[0.18, 0.86], [1.02, H - 0.16]]) { const [z0, z1] = sd < 0 ? [-t / 2 - 0.008, -t / 2] : [t / 2, t / 2 + 0.008]; slab(0.12, w - 0.12, y0, y1, z0, z1, color); }
  }
  for (const sd of [-1, 1]) { slab(w - 0.09, w - 0.05, 0.9, 1.08, sd < 0 ? -t / 2 - 0.016 : t / 2 + 0.002, sd < 0 ? -t / 2 - 0.002 : t / 2 + 0.016, '#c2a167'); slab(w - 0.17, w - 0.05, 1.0, 1.02, sd < 0 ? -t / 2 - 0.05 : t / 2 + 0.03, sd < 0 ? -t / 2 - 0.03 : t / 2 + 0.05, '#c2a167'); }
  const mesh = b.build(M.house, { dropFloorFaces: false }), g = new THREE.Group(); g.add(mesh); g.name = id;
  const a = hinge ? h.a1 - 0.01 : h.a0 + 0.01; g.position.set(axis === 'x' ? a : c, h.y0 + 0.008, axis === 'x' ? c : a);
  const base = axis === 'x' ? 0 : -Math.PI / 2; // local +x -> along the wall
  g.rotation.y = base; const swing = (axis === 'x' ? -1 : 1) * to * s * 1.45;
  const col = axis === 'x' ? block(h.a0, h.y0, c - 0.03, h.a1, h.y1, c + 0.03, `door:${id}`) : block(c - 0.03, h.y0, h.a0, c + 0.03, h.y1, h.a1, `door:${id}`);
  const d = { id, name, kind: 'door', lvl, object: g, open: 0, target: 0, creak, col, set(v) { this.open = v; g.rotation.y = base + swing * v; col.on = v < 0.7; }, toggle() { this.target = this.target > 0.5 ? 0 : 1; } };
  batches[lvl].objects.push(g); interactive.push(d); return d;
}

// ------------------------------------------------------------------ the shell
const ho = (a0, a1, y0, y1) => ({ a0, a1, y0, y1 });
function shell() {
  const T = 0.35, cx = HX - T / 2, cb = ZB + T / 2, cf = ZF - T / 2, gw = (a, b) => ho(a, b, 0.8, 2.45), uw = (a, b) => ho(a, b, 4.25, 5.65);
  // windows per facade: [level, axis, centre, hole, outdoors, options]
  const W = [
    ['G', 'x', cf, gw(-4.2, -2.4), 1, { bars: [3, 3] }], ['G', 'x', cf, gw(2.75, 4.35), 1], ['U', 'x', cf, uw(-4.0, -2.6), 1], ['U', 'x', cf, uw(-0.75, 0.25), 1], ['U', 'x', cf, uw(2.85, 4.25), 1],
    ['G', 'x', cb, ho(-4.2, -3.2, 1.1, 2.3), -1], ['G', 'x', cb, gw(-0.2, 1.4), -1], ['G', 'x', cb, gw(2.8, 4.2), -1], ['U', 'x', cb, ho(-3.3, -2.5, 4.6, 5.6), -1, { frost: true, bars: [2, 1] }], ['U', 'x', cb, uw(0.4, 1.8), -1], ['U', 'x', cb, uw(3.0, 4.4), -1],
    ['B', 'x', cb, ho(2.9, 3.9, -0.8, -0.38), -1, { bars: [2, 1], shutters: false }],
    ['G', 'z', -cx, ho(-3.0, -1.9, 1.15, 2.35), -1], ['G', 'z', cx, gw(1.5, 2.9), 1], ['G', 'z', cx, gw(-3.6, -2.2), 1], ['U', 'z', -cx, uw(1.4, 2.6), -1], ['U', 'z', cx, uw(1.6, 2.8), 1], ['U', 'z', cx, uw(-3.6, -2.4), 1],
  ];
  const holes = (lvl, axis, c) => W.filter((w) => w[0] === lvl && w[1] === axis && w[2] === c).map((w) => w[3]);
  const front = ho(-0.8, 0.25, 0, 2.2), back = ho(-2.75, -1.85, 0, 2.15);
  // front / back walls run between the side walls; inner colour changes from room to room
  const runs = {
    G: { f: [['living', -XI, -1.475], ['hall', -1.475, 1.975], ['study', 1.975, XI]], b: [['kitchen', -XI, -1.475], ['dining', -1.475, XI]], l: [['kitchen', ZBI, -0.9], ['living', -0.9, ZFI]], r: [['dining', ZBI, -0.925], ['study', -0.925, ZFI]] },
    U: { f: [['bence', -XI, 0.825], ['parents', 0.825, XI]], b: [['bath', -XI, -0.975], ['kids', -0.975, XI]], l: [['bath', ZBI, -1.075], ['corridor', -1.075, 0.325], ['bence', 0.325, ZFI]], r: [['kids', ZBI, -1.075], ['corridor', -1.075, 0.325], ['parents', 0.325, ZFI]] },
    B: { f: [['laundry', -XI, XI]], b: [['laundry', -XI, XI]], l: [['laundry', ZBI, ZFI]], r: [['laundry', ZBI, ZFI]] },
  };
  for (const [lvl, y0, y1] of [['B', -2.6, 0], ['G', 0, 3.4], ['U', 3.4, KNEE]]) {
    const ext = lvl === 'B' ? { c: '#8d8478', s: 'concrete' } : CREAM;
    const clip = (hs, a, b) => hs.filter((h) => h.a0 >= a && h.a1 <= b);
    for (const [id, a, b] of runs[lvl].f) wall(lvl, 'x', cf, a, b, y0, y1, T, [wallOf(id), ext], clip([...holes(lvl, 'x', cf), ...(lvl === 'G' ? [front] : [])], a, b));
    for (const [id, a, b] of runs[lvl].b) wall(lvl, 'x', cb, a, b, y0, y1, T, [ext, wallOf(id)], clip([...holes(lvl, 'x', cb), ...(lvl === 'G' ? [back] : [])], a, b));
    for (const [id, a, b] of runs[lvl].l) wall(lvl, 'z', -cx, a, b, y0, y1, T, [ext, wallOf(id)], clip(holes(lvl, 'z', -cx), a, b));
    for (const [id, a, b] of runs[lvl].r) wall(lvl, 'z', cx, a, b, y0, y1, T, [wallOf(id), ext], clip(holes(lvl, 'z', cx), a, b));
    for (const sx of [-1, 1]) for (const [z0, z1] of [[ZB, ZBI], [ZFI, ZF]]) batches[lvl].to(ext.m || 'solid').boxMM(sx < 0 ? -HX : XI, y0, z0, sx < 0 ? -XI : HX, y1, z1, ext); // corners
  }
  for (const [lvl, axis, c, h, out, o] of W) windowAt(lvl, axis, c, T, h, out, o);
  // stone plinth, string course and corner stones
  const o = batches.out.to(), st = LIME;
  const ring = (y0, y1, p, col, gaps = [], o = batches.out.to()) => { const f = (z0, z1, g) => { let a = -HX - p; for (const [u, v] of g) { o.boxMM(a, y0, z0, u, y1, z1, col); a = v; } o.boxMM(a, y0, z0, HX + p, y1, z1, col); };
    f(ZF, ZF + p, gaps[0] || []); f(ZB - p, ZB, gaps[1] || []); o.boxMM(-HX - p, y0, ZB, -HX, y1, ZF, col); o.boxMM(HX, y0, ZB, HX + p, y1, ZF, col); };
  ring(SNOW - 0.4, -0.16, 0.07, { c: '#cbbd9f', s: 'concrete' }, [[], [[2.8, 4.0]]], batches.out.to('ashlar')); ring(-0.16, -0.1, 0.1, st, [[[-1.3, 0.75]], [[2.8, 4.0]]]);
  ring(3.17, 3.32, 0.045, st); ring(3.32, 3.38, 0.09, st);
  const qz = batches.out.to(); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { let i = 0; for (const [a, c] of [[-0.08, 3.15], [3.4, KNEE - 0.42]]) { const n = Math.round((c - a) / 0.32), dh = (c - a) / n; for (let k = 0; k < n; k++, i++) { const l = i % 2 ? 0.28 : 0.42, l2 = i % 2 ? 0.42 : 0.28, X = sx * HX, Z = sz > 0 ? ZF : ZB, p = 0.03, y = a + k * dh; qz.boxMM(Math.min(X + sx * p, X - sx * l), y + 0.008, Math.min(Z, Z + sz * p), Math.max(X + sx * p, X - sx * l), y + dh - 0.008, Math.max(Z, Z + sz * p), LIME); qz.boxMM(Math.min(X, X + sx * p), y + 0.008, Math.min(Z, Z - sz * l2), Math.max(X, X + sx * p), y + dh - 0.008, Math.max(Z, Z - sz * l2), LIME); } } }
  for (const s of [-1, 1]) { // moulded cornice with modillions under the eaves; copper downpipes
    const bx = (p0, y0, p1, y1, z0, z1, c = LIME) => qz.boxMM(Math.min(s * (HX + p0), s * (HX + p1)), y0, z0, Math.max(s * (HX + p0), s * (HX + p1)), y1, z1, c); bx(0, KNEE - 0.4, 0.05, KNEE - 0.3, ZB, ZF); bx(0, KNEE - 0.3, 0.1, KNEE - 0.22, ZB, ZF); for (let z = ZB + 0.2; z < ZF - 0.1; z += 0.41) bx(0.0, KNEE - 0.22, 0.17, KNEE - 0.13, z, z + 0.1);
    for (const z of [ZB + 0.62, ZF - 0.62]) { const X = s * (HX + 0.1), y = KNEE - 0.55; qz.limb([s * (HX + 0.5), KNEE - 0.53, z], [s * (HX + 0.42), KNEE - 0.7, z], 0.045, 0.045, COPPER, 10); qz.limb([s * (HX + 0.42), KNEE - 0.7, z], [X, y - 0.55, z], 0.045, 0.045, COPPER, 10); qz.limb([X, y - 0.55, z], [X, -0.35, z], 0.045, 0.045, COPPER, 10); qz.limb([X, -0.35, z], [X + s * 0.14, -0.56, z], 0.045, 0.05, COPPER, 10); for (const q of [0.6, 2.7, 4.9]) qz.cyl(0.056, 0.056, q, q + 0.05, X, z, COPPER, 10); } }
  // front door and back door
  door('front', 'G', 'x', cf + 0.05, front, { hinge: 1, to: -1, color: { c: '#7a2e24', s: 'wood' }, t: 0.06, name: 'bejárati ajtó', wallT: 0.35 });
  door('back', 'G', 'x', cb - 0.05, back, { hinge: 1, to: 1, glass: true, name: 'konyhaajtó', wallT: 0.35 });
}

// ------------------------------------------------------------------ inner walls, floors, stairs
function inside() {
  const dh = (a, b, y) => ho(a, b, y, y + 2.1), t = 0.15, w = (lvl, axis, c, a0, a1, y0, y1, s, h = []) => wall(lvl, axis, c, a0, a1, y0, y1, t, s.map((k) => (k === 'brick' ? k : roomById[k] ? wallOf(k) : k)), h);
  const B0 = Y.B, B1 = CEIL.B, G1 = CEIL.G, U0 = Y.U, U1 = CEIL.U;
  // basement
  const wd = dh(-3.5, -2.65, B0), dW = dh(4.1, 4.95, B0), arch = (h, y) => ({ ...h, y1: y });
  w('B', 'x', 0.175, -XI, 0.825, B0, B1, ['brick', 'brick'], [wd]); w('B', 'x', 0.175, 0.825, 1.975, B0, -0.02, ['brick', 'brick']); w('B', 'x', 0.175, 1.975, XI, B0, B1, ['brick', 'brick']);
  w('B', 'z', 0.825, 0.25, ZFI, B0, B1, ['brick', 'brick'], [arch(dW, B0 + 2.0)]); w('B', 'z', 1.975, 0.25, ZFI, B0, B1, ['brick', 'brick'], [arch(dW, B0 + 2.0)]);
  door('laundry', 'B', 'x', 0.175, wd, { to: -1, color: { c: '#8a7350', s: 'wood' }, name: 'mosókonyha ajtaja' });
  door('pantry', 'B', 'z', 1.975, arch(dW, B0 + 2.0), { to: 1, hinge: 1, color: { c: '#8a7350', s: 'wood' }, name: 'spájzajtó' });
  // ground floor
  const aL = ho(1.5, 3.1, 0, 2.35), aK = ho(-3.4, -2.4, 0, 2.2), aLK = dh(-2.9, -2.0, 0), aD = ho(-0.95, 0.35, 0, 2.35), dS = dh(-0.75, 0.05, 0), dC = dh(1.0, 1.8, 0);
  w('G', 'z', -1.475, -0.9, ZFI, 0, G1, ['living', 'hall'], [aL]); w('G', 'z', -1.475, ZBI, -0.9, 0, G1, ['kitchen', 'dining'], [aK]);
  w('G', 'x', -0.9, -XI, -1.55, 0, G1, ['kitchen', 'living'], [aLK]); w('G', 'x', -0.925, -1.4, 1.975, 0, G1, ['dining', 'hall'], [aD]); w('G', 'x', -0.925, 1.975, XI, 0, G1, ['dining', 'study']);
  w('G', 'z', 1.975, -0.85, ZFI, 0, G1, ['hall', 'study'], [dS]); w('G', 'x', 0.175, 0.85, 1.9, 0, G1, ['hall', 'hall'], [dC]);
  trim('G', 'z', -1.475, t, aL); trim('G', 'z', -1.475, t, aK); trim('G', 'x', -0.925, t, aD);
  door('living-kitchen', 'G', 'x', -0.9, aLK, { to: 1, hinge: 1, name: 'konyhaajtó (belső)' }); door('study', 'G', 'z', 1.975, dS, { to: 1, name: 'dolgozó ajtaja' }); door('cellar', 'G', 'x', 0.175, dC, { to: -1, name: 'pinceajtó' });
  // upper floor
  const dB = dh(-2.65, -1.8, U0), dP = dh(2.45, 3.3, U0), dBa = dh(-3.35, -2.55, U0), dK = dh(0.8, 1.65, U0);
  w('U', 'x', 0.325, -XI, 0.9, U0, U1, ['corridor', 'bence'], [dB]); w('U', 'x', 0.325, 1.9, XI, U0, U1, ['corridor', 'parents'], [dP]);
  w('U', 'x', -1.075, -XI, -0.975, U0, U1, ['bath', 'corridor'], [dBa]); w('U', 'x', -1.075, -0.975, XI, U0, U1, ['kids', 'corridor'], [dK]);
  w('U', 'z', -0.975, ZBI, -1.15, U0, U1, ['bath', 'kids']); w('U', 'z', 0.825, 0.4, ZFI, U0, U1, ['bence', 'stairwell']); w('U', 'z', 1.975, 0.4, 3.0, U0, U1, ['stairwell', 'parents']); w('U', 'x', 3.075, 0.9, 2.05, U0, U1, ['stairwell', 'parents']);
  door('bence', 'U', 'x', 0.325, dB, { to: 1, name: 'Bence ajtaja' }); door('parents', 'U', 'x', 0.325, dP, { to: 1, hinge: 1, name: 'szülői háló ajtaja' }); door('bath', 'U', 'x', -1.075, dBa, { to: -1, hinge: 1, name: 'fürdőszoba ajtaja' }); door('kids', 'U', 'x', -1.075, dK, { to: -1, name: 'testvérek ajtaja' });
  // slabs (ceiling below, structure above) and the room floors on them
  for (const [lvl, y0, y1, hs, col] of [['B', -0.3, -0.02, [H_STAIR_G, H_CHUTE], { c: '#b8b0a4', s: 'concrete' }], ['G', 3.1, 3.38, [H_STAIR_U, H_CHUTE], WHITE], ['U', 6.0, 6.18, [HATCH], WHITE]])
    for (const [a, b, c, d] of minus([-XI, ZBI, XI, ZFI], hs)) batches[lvl].to().boxMM(a, y0, b, c, y1, d, col);
  batches.B.to().boxMM(-HX, -2.9, ZB, HX, -2.62, ZF, conc);
  const doorSills = { B: [[-3.5, 0.1, -2.65, 0.25], [0.75, 4.1, 0.9, 4.95], [1.9, 4.1, 2.05, 4.95]], G: [[-1.55, 1.5, -1.4, 3.1], [-1.55, -3.4, -1.4, -2.4], [-2.9, -0.975, -2.0, -0.825], [-0.95, -1.0, 0.35, -0.85], [1.9, -0.75, 2.05, 0.05], [1.0, 0.1, 1.8, 0.25], [-0.8, ZFI, 0.25, ZF], [-2.75, ZB, -1.85, ZBI]],
    U: [[-2.65, 0.25, -1.8, 0.4], [2.45, 0.25, 3.3, 0.4], [-3.35, -1.15, -2.55, -1.0], [0.8, -1.15, 1.65, -1.0]] };
  const hs = { B: [], G: [H_STAIR_G, H_CHUTE], U: [H_STAIR_U, H_CHUTE], A: [HATCH] };
  for (const r of ROOMS) { if (!r.floor) continue;
    let rc = r.r; if (r.id === 'cellarstair') rc = [0.9, 3.63, 1.9, ZFI];
    for (const [a, b, c, d] of minus(rc, hs[r.lvl])) { batches[r.lvl].to(r.floor.m || 'solid').boxMM(a, Y[r.lvl] - 0.02, b, c, Y[r.lvl], d, r.floor); surface(r.lvl === 'A' ? Math.max(a, -4.15) : a, b, r.lvl === 'A' ? Math.min(c, 4.15) : c, d, Y[r.lvl], r.id); }
  }
  for (const [lvl, list] of Object.entries(doorSills)) for (const [a, b, c, d] of list) { batches[lvl].to().boxMM(a, Y[lvl] - 0.02, b, c, Y[lvl], d, dark); surface(a, b, c, d, Y[lvl], 'sill'); }
  flushing = true; for (const q of queue) wall(...q); stairs(); skirting(); mouldings();
}
function skirting() { // baseboards along the walls of the living storeys (skips openings)
  const col = { c: '#e9e1d0', s: 'plain' };
  for (const r of ROOMS) { if (r.lvl !== 'G' && r.lvl !== 'U' || r.id === 'stairwell' || r.id === 'nook') continue;
    const [x0, z0, x1, z1] = r.r, y = Y[r.lvl], b = batches[r.lvl].to(), q = 0.014, h = 0.11;
    const free = (x, z) => world.boxes.some((k) => k.tag === 'wall' && x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1 && k.y0 < y + 0.05 && k.y1 > y + 0.05);
    const run = (n0, n1, at, put) => { let a = null; const n = Math.round((n1 - n0) / 0.05); for (let i = 0; i <= n; i++) { const p = n0 + ((n1 - n0) * i) / n, ok = i < n && free(...at(p + 0.025)); if (ok && a === null) a = p; if (!ok && a !== null) { if (p - a > 0.12) put(a + 0.03, p - 0.03); a = null; } } };
    run(x0, x1, (p) => [p, z0 - 0.04], (a, c) => b.boxMM(a, y, z0, c, y + h, z0 + q, col)); run(x0, x1, (p) => [p, z1 + 0.04], (a, c) => b.boxMM(a, y, z1 - q, c, y + h, z1, col));
    run(z0, z1, (p) => [x0 - 0.04, p], (a, c) => b.boxMM(x0, y, a, x0 + q, y + h, c, col)); run(z0, z1, (p) => [x1 + 0.04, p], (a, c) => b.boxMM(x1 - q, y, a, x1, y + h, c, col));
  }
}
/** cornice under the ceilings and panelled wainscot; WAIN = how far furniture keeps off the wall */
export const WAIN = { hall: 0.95, corridor: 0.95, dining: 0.72, living: 0.72 };
function mouldings() {
  for (const r of ROOMS) { if (!['living', 'hall', 'study', 'dining', 'corridor', 'parents', 'bence'].includes(r.id)) continue; const [x0, z0, x1, z1] = r.r, y = Y[r.lvl], top = CEIL[r.lvl], b = batches[r.lvl].to(), wh = { c: '#f1eadb', s: 'plain' }, pn = { c: r.id === 'living' ? '#7a5336' : r.id === 'dining' ? '#6b4329' : '#e6dcc6', s: r.id === 'living' || r.id === 'dining' ? 'wood' : 'plain' };
    const free = (x, z, h) => world.boxes.some((k) => k.tag === 'wall' && x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1 && k.y0 < h && k.y1 > h);
    const each = (h, put) => { const go = (n0, n1, at, side) => { let a = null; const n = Math.round((n1 - n0) / 0.05); for (let i = 0; i <= n; i++) { const p = n0 + ((n1 - n0) * i) / n, ok = i < n && h.every((q) => free(...at(p + 0.025), q)); if (ok && a === null) a = p; if (!ok && a !== null) { if (p - a > 0.15) put(side, a, p); a = null; } } }; go(x0, x1, (p) => [p, z0 - 0.04], 'N'); go(x0, x1, (p) => [p, z1 + 0.04], 'S'); go(z0, z1, (p) => [x0 - 0.04, p], 'W'); go(z0, z1, (p) => [x1 + 0.04, p], 'E'); };
    const bar = (side, a, c, h0, h1, t0, t1, col) => { if (c - a < 0.01) return; side === 'N' ? b.boxMM(a, h0, z0 + t0, c, h1, z0 + t1, col) : side === 'S' ? b.boxMM(a, h0, z1 - t1, c, h1, z1 - t0, col) : side === 'W' ? b.boxMM(x0 + t0, h0, a, x0 + t1, h1, c, col) : b.boxMM(x1 - t1, h0, a, x1 - t0, h1, c, col); };
    each([top - 0.05], (sd, a, c) => { bar(sd, a, c, top - 0.05, top, 0, 0.1, wh); bar(sd, a, c, top - 0.09, top - 0.05, 0, 0.055, wh); bar(sd, a, c, top - 0.125, top - 0.09, 0, 0.022, wh); });
    const H = WAIN[r.id]; if (H) each([y + 0.05, y + H - 0.02], (sd, a, c) => { a += 0.085; c -= 0.085; if (c - a < 0.12) return; bar(sd, a, c, y + 0.11, y + H - 0.03, 0, 0.012, pn); bar(sd, a, c, y + H - 0.03, y + H, 0, 0.034, pn); bar(sd, a, c, y + 0.11, y + 0.19, 0.012, 0.02, pn); bar(sd, a, c, y + H - 0.11, y + H - 0.03, 0.012, 0.02, pn); const n = Math.max(1, Math.round((c - a) / 0.55)), w = (c - a) / n; for (let i = 0; i <= n; i++) { const p = a + i * w; bar(sd, Math.max(a, p - 0.035), Math.min(c, p + 0.035), y + 0.19, y + H - 0.11, 0.012, 0.02, pn); } if (w > 0.25) for (let i = 0; i < n; i++) bar(sd, a + i * w + 0.075, a + (i + 1) * w - 0.075, y + 0.23, y + H - 0.15, 0.012, 0.018, pn); });
  }
}
function stairs() {
  const { x0, x1 } = STAIR, g = batches.G.to(), c = batches.B.to(), tr = { c: '#8a5a36', s: 'wood' }, ri = { c: '#e4dac6', s: 'plain' };
  const n = 18, rise = 3.4 / n, go = 4.0 / (n - 1);
  for (let i = 1; i < n; i++) { // step i: top at i * rise; the 7th creaks (slightly lifted, worn)
    const zf = 4.25 - (i - 1) * go, y = i * rise, lo = Math.max(0, y - 0.32);
    g.boxMM(x0, lo, zf - go, x1, y - 0.035, zf, ri); g.boxMM(x0, y - 0.035, zf - go, x1, y, zf + 0.025, i === 7 ? { c: '#5f3a22', s: 'wood' } : tr);
    if (y > 0.45) g.boxMM(x0 - 0.05, 0, zf - go, x0, y - 0.035, zf, { c: '#d9ceb6', s: 'plain' }); // panelling under the string
    g.boxMM(x0 + 0.3, y, zf - go + 0.01, x1 - 0.3, y + 0.008, zf + 0.026, { c: '#8f2f2c', s: 'jute' }); // runner
    if (y < 2.9) { g.boxMM(x0 - 0.035, y, zf - go / 2 - 0.015, x0 - 0.005, y + 0.86, zf - go / 2 + 0.015, ri); }
    block(x0 - 0.06, 0, zf - go, x0, Math.min(3.1, y + 0.9), zf, 'rail');
  }
  g.limb([x0 - 0.02, 1.08, 4.2], [x0 - 0.02, 3.1, 4.2 - (2.02 / rise) * go], 0.03, 0.03, dark, 6);
  g.boxMM(x0 - 0.08, 0, 4.2, x0 + 0.04, 1.2, 4.32, dark); g.ico(0.075, x0 - 0.02, 1.27, 4.26, dark, 1);
  surface(x0, 0.25, x1, 4.25, (x, z) => upY(z), 'stair-up');
  const m = 14, r2 = 2.6 / m, g2 = 3.38 / (m - 1);
  for (let i = 1; i < m; i++) { const z = 0.25 + (i - 1) * g2, y = -i * r2; c.boxMM(x0, y - 0.22, z, x1, y, z + g2 + 0.02, { c: '#7d7268', s: 'concrete' }); }
  surface(x0, 0.25, x1, 3.63, (x, z) => downY(z), 'stair-down');
}

// ------------------------------------------------------------------ chute, attic hatch, roof
function chute() {
  const [x0, z0, x1, z1] = CHUTE, st = { c: '#aab0b4', s: 'metal' }, t = 0.025;
  for (const [lvl, y0, y1, hole] of [['B', -1.0, -0.02], ['G', -0.02, 3.38], ['U', 3.38, 6.0, [3.95, 4.7]]]) {
    const inW = lvl === 'B' ? null : wallOf(lvl === 'G' ? 'kitchen' : 'bath');
    const b = batches[lvl].to(), piece = (a, y, c, d, y2, e, col) => b.boxMM(a, y, c, d, y2, e, col);
    piece(x0 + 0.001, y0, z0 + 0.001, x0 + t, y1, z1, st); piece(x0 + t, y0, z0 + 0.001, x1, y1, z0 + t, st); piece(x1 - t, y0, z0 + t, x1, y1, z1, st);
    if (inW) piece(x1, y0 + 0.02, z0, x1 + 0.03, y1, z1 + 0.03, inW);
    const f = (a, y, d, y2) => { piece(a, y, z1 - t, d, y2, z1, st); if (inW) piece(a, y, z1, d, y2, z1 + 0.03, inW); };
    if (hole) { f(x0 + t, y0, x1 - t, hole[0]); f(x0 + t, hole[1], x1 - t, y1); } else f(x0 + t, y0, x1 - t, y1);
    if (lvl !== 'B') block(x0, y0, z0, x1 + 0.03, y1, z1 + 0.03, 'chute');
  }
  const b = new PartBuilder(); b.boxMM(-0.29, 0, 0, 0.29, 0.75, 0.03, st); b.boxMM(-0.1, 0.62, 0.03, 0.1, 0.645, 0.06, '#c2a167'); b.boxMM(-0.25, 0.04, 0.03, 0.25, 0.56, 0.036, { c: '#bfc5c8', s: 'metal' });
  const g = new THREE.Group(); g.add(b.build(M.house, { dropFloorFaces: false })); g.position.set((x0 + x1) / 2, 3.95, z1 + 0.032); batches.U.objects.push(g);
  interactive.push({ id: 'chute', name: 'szennyesledobó', kind: 'chute', lvl: 'U', object: g, open: 0, target: 0, set(v) { this.open = v; g.rotation.x = v * 1.2; }, toggle() { this.target = 1; } });
}
function hatch() {
  const [x0, z0, x1, z1] = HATCH, c = batches.U.to(), zc = (z0 + z1) / 2;
  for (const [a, b, d, e] of [[x0 - 0.07, z0 - 0.07, x1 + 0.07, z0], [x0 - 0.07, z1, x1 + 0.07, z1 + 0.07], [x0 - 0.07, z0, x0, z1], [x1, z0, x1 + 0.07, z1]]) c.boxMM(a, 5.97, b, d, 6.0, e, lightWood);
  const lid = new PartBuilder(); lid.boxMM(0, 0, -0.415, x1 - x0 - 0.02, 0.04, 0.415, { c: '#efe8da', s: 'wood' }); lid.boxMM(0.95, -0.02, -0.06, 1.05, 0, 0.06, '#c2a167'); lid.limb([1.0, -0.02, 0], [1.0, -0.5, 0], 0.005, 0.005, '#e9e2d0', 4); lid.ico(0.03, 1.0, -0.52, 0, '#8f2f2c', 0);
  const g = new THREE.Group(); g.add(lid.build(M.house, { dropFloorFaces: false })); g.position.set(x0 + 0.01, 6.0, zc);
  // ladder: foot at x 4.85 on the corridor floor, top at x 3.5 on the attic floor
  const lb = new PartBuilder(), A = [4.85, 3.4], Q = [3.45, 6.25], col = { c: '#b98a5c', s: 'wood' };
  for (const z of [-0.26, 0.26]) lb.limb([A[0], A[1], z], [Q[0], Q[1], z], 0.032, 0.032, col, 4);
  for (let i = 1; i < 11; i++) { const k = i / 11, x = A[0] + (Q[0] - A[0]) * k, y = A[1] + (Q[1] - A[1]) * k; lb.boxMM(x - 0.06, y - 0.014, -0.26, x + 0.06, y + 0.014, 0.26, col); }
  const L = new THREE.Group(); L.add(lb.build(M.house, { dropFloorFaces: false })); L.position.z = zc; batches.U.objects.push(g, L);
  const ramp = surface(3.5, zc - 0.36, 4.85, zc + 0.36, (x) => 3.4 + ((4.85 - x) / 1.35) * 2.8, 'ladder'), lidS = surface(x0, z0, x1, z1, Y.A, 'hatch-lid');
  const d = { id: 'hatch', name: 'padláslétra', kind: 'hatch', lvl: 'U', object: g, extra: L, open: 0, target: 0,
    set(v) { this.open = v; g.rotation.z = -v * 1.45; L.visible = v > 0.3; L.scale.y = 1; const k = Math.min(1, Math.max(0, (v - 0.3) / 0.7)); L.position.set((1 - k) * -1.2, (1 - k) * 2.4, zc); ramp.on = v > 0.9; lidS.on = !ramp.on; }, toggle() { this.target = this.target > 0.5 ? 0 : 1; } };
  d.set(0); interactive.push(d);
}
function roof() {
  const T = batches.A.to('tiles'), S = batches.A.to('snow'), b = batches.A.to(), RED = '#a63d2a', beam = { c: '#6a4a30', s: 'wood' }, ov = 0.45, zf = ZF + 0.5, zb = ZB - 0.5, ridge = roofY(0);
  // slope slab between two distances from the wall line (u: 0 = wall, HX = ridge), lifted by [lo, hi] normal to y
  const slab = (B, s, u0, u1, z0, z1, lo, hi, col) => {
    const P = (u, y) => [s * (HX - u), KNEE + u * SLOPE + y], pts = [P(u0, lo), P(u1, lo), P(u1, hi), P(u0, hi)], g = new THREE.BufferGeometry(), v = [];
    const q = (a, b2, c, d) => v.push(...a, ...b2, ...c, ...a, ...c, ...d), at = (p, z) => [p[0], p[1], z];
    const faces = [[0, 1], [1, 2], [2, 3], [3, 0]]; for (const [i, j] of faces) { const a = at(pts[i], z0), c = at(pts[j], z0), d = at(pts[j], z1), e = at(pts[i], z1); s > 0 ? q(a, e, d, c) : q(a, c, d, e); }
    const f = pts.map((p) => at(p, z1)), k = pts.map((p) => at(p, z0)); if (s > 0) { q(f[0], f[3], f[2], f[1]); q(k[0], k[1], k[2], k[3]); } else { q(f[0], f[1], f[2], f[3]); q(k[0], k[3], k[2], k[1]); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
    // wound outwards? flip if the centroid test fails
    const p = g.attributes.position, nn = g.attributes.normal, ctr = [s * (HX - (u0 + u1) / 2), KNEE + ((u0 + u1) / 2) * SLOPE + (lo + hi) / 2, (z0 + z1) / 2];
    for (let i = 0; i < p.count; i += 3) { const dx = p.getX(i) - ctr[0], dy = p.getY(i) - ctr[1], dz = p.getZ(i) - ctr[2]; if (dx * nn.getX(i) + dy * nn.getY(i) + dz * nn.getZ(i) < 0) { const t = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, ...t); } }
    g.computeVertexNormals(); B._push(g, col);
  };
  for (const s of [-1, 1]) {
    slab(b, s, -ov, HX, zb, zf, 0.0, 0.05, { c: '#8a6a4a', s: 'plank' }); slab(T, s, -ov, HX, zb, zf, 0.05, 0.2, RED);
    // snow: thick towards the ridge, with a ragged lower edge that leaves tiles bare
    const n = 40; for (let i = 0; i < n; i++) { const z0 = zb + ((zf - zb) * i) / n, z1 = zb + ((zf - zb) * (i + 1)) / n, r = 0.5 + 0.28 * Math.sin(i * 0.55 + s) + 0.2 * Math.sin(i * 1.27 + s * 2); slab(S, s, 0.15 + r * 0.9, HX, z0, z1, 0.2, 0.34, '#f4f8ff'); }
    for (let z = ZB + 0.55; z < ZF; z += 1.04) slab(b, s, 0.02, HX - 0.06, z - 0.05, z + 0.05, -0.16, 0, beam); // rafters
    b.boxMM(s > 0 ? HX + ov : -HX - ov - 0.12, KNEE - ov * SLOPE - 0.06, zb, s > 0 ? HX + ov + 0.12 : -HX - ov, KNEE - ov * SLOPE + 0.05, zf, COPPER); // gutter
    for (const z of [zb, zf - 0.04]) slab(b, s, -ov, HX, z, z + 0.04, -0.14, 0.0, { c: '#efe3c4', s: 'wood' }); // barge boards
    for (let i = 0; i < 24; i++) { const z = zb + 0.2 + i * 0.49, L = 0.12 + 0.3 * Math.abs(Math.sin(i * 7.1 + s)); batches.A.to().cone(0.022, 0, L, 0, 0, '#dff0fb', 5); const l = batches.A.to().parts.solid, g = l[l.length - 1]; g.applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI)); g.applyMatrix4(new THREE.Matrix4().makeTranslation(s * (HX + ov + 0.06), KNEE - ov * SLOPE - 0.06, z)); }
  }
  for (let z = ZB + 1.59; z < ZF; z += 2.08) { const y = 9.6, x = HX - (y - KNEE) / SLOPE; b.boxMM(-x, y, z - 0.05, x, y + 0.16, z + 0.05, beam); } // collar beams
  b.boxMM(-0.08, ridge - 0.3, ZB, 0.08, ridge - 0.12, ZF, beam);
  // gables: triangle with a round window (front) or plain (back); inside boarded
  const gable = (z0, z1, hole, col, b2) => { if (col === CREAM) b2 = batches.A.to('render');
    const s = new THREE.Shape([[-HX, KNEE], [HX, KNEE], [0, ridge]].map(([x, y]) => new THREE.Vector2(x, y)));
    if (hole) { const h = new THREE.Path(); h.absarc(0, 8.2, 0.55, 0, Math.PI * 2, true); s.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, z0); b2._push(g, col);
  };
  const gc = CREAM, inn = { c: '#8a6a4a', s: 'plank' };
  gable(ZF - 0.2, ZF, true, gc, b); gable(ZF - 0.24, ZF - 0.2, true, inn, b); gable(ZB, ZB + 0.2, false, gc, b); gable(ZB + 0.2, ZB + 0.24, false, inn, b);
  const ring = new THREE.TorusGeometry(0.6, 0.075, 8, 28); ring.translate(0, 8.2, ZF); b._push(ring, LIME); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; b.box(0.16, 0.24, 0.1, Math.cos(a) * 0.62, 8.2 + Math.sin(a) * 0.62, ZF + 0.04, LIME, [0, 0, a - Math.PI / 2]); } b.boxMM(-0.55, 8.18, ZF - 0.12, 0.55, 8.22, ZF - 0.08, lightWood); b.boxMM(-0.02, 7.65, ZF - 0.12, 0.02, 8.75, ZF - 0.08, lightWood);
  const gl = new THREE.CylinderGeometry(0.55, 0.55, 0.01, 24); gl.rotateX(Math.PI / 2); gl.translate(0, 8.2, ZF - 0.1); b._push(gl, '#cfe8f2', null, null, 'glass');
  for (const q of [-1, 1]) b.boxMM(Math.min(q * 5.15, q * 5.12), Y.A, ZB + 0.24, Math.max(q * 5.15, q * 5.12), 6.72, ZF - 0.24, inn); // boarded knee walls
  for (const [z0, z1] of [[ZF - 0.362, ZF - 0.24], [ZB + 0.24, ZB + 0.362]]) b.boxMM(-5.12, Y.A, z0, 5.12, KNEE + 0.02, z1, inn); // boards over the wall heads
  // attic back partition with the hidden opening (x -0.45..0.45)
  const pw = (x0, x1) => { const n = Math.ceil((x1 - x0) / 0.35); for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, c = x0 + ((x1 - x0) * (i + 1)) / n; b.boxMM(a + 0.004, Y.A, -3.73, c - 0.004, roofY(Math.max(Math.abs(a), Math.abs(c))), -3.67, { c: i % 2 ? '#7d5f42' : '#86674a', s: 'wood' }); } block(x0, Y.A, -3.75, x1, 12, -3.65, 'wall'); };
  { const e = HX - 0.05, sh = new THREE.Shape([[-e, Y.A], [-0.45, Y.A], [-0.45, Y.A + 1.95], [0.45, Y.A + 1.95], [0.45, Y.A], [e, Y.A], [e, roofY(e) + 0.02], [0, ridge + 0.02], [-e, roofY(e) + 0.02]].map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: false }); g.translate(0, 0, -3.742); b._push(g, { c: '#7d5f42', s: 'wood' }); } // backing: no light over the board tops
  pw(-HX + 0.05, -0.45); pw(0.45, HX - 0.05); b.boxMM(-0.45, Y.A + 1.95, -3.73, 0.45, roofY(0.45), -3.67, { c: '#7d5f42', s: 'wood' });
  block(-HX, Y.A, ZF - 0.26, HX, 13, ZF, 'wall'); block(-HX, Y.A, ZB, HX, 13, ZB + 0.26, 'wall');
  // brick chimney above the fireplace (left wall)
  const k = batches.A.to('brick'), cz = 2.6; k.boxMM(-4.6, Y.A, cz - 0.4, -3.9, 12.6, cz + 0.4, BRICK); b.boxMM(-4.7, 12.6, cz - 0.5, -3.8, 12.75, cz + 0.5, { c: '#8d8478', s: 'concrete' }); S.boxMM(-4.68, 12.75, cz - 0.48, -3.82, 12.86, cz + 0.48, '#f4f8ff'); block(-4.6, Y.A, cz - 0.4, -3.9, 9, cz + 0.4, 'chimney');
  b.cyl(0.13, 0.15, 12.86, 13.15, -4.25, cz, '#6b4436', 8);
}

export function buildHouse() { shell(); inside(); chute(); hatch(); roof(); }
export { door };
