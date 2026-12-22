// Snowy garden, street and neighbours. Street front = +z; a corner plot: the side street (x 12-19) runs back to the forest. No. 12 stands left (-x), the empty plot No. 16 across the side street (+x), No. 15 opposite.
import { THREE, PartBuilder, Batch, M, SNOW, HX, ZB, ZF, block, blockAt, surface, world, picture, PROPS, roofY } from './kit.js';
import { interactive } from './house.js';
import { buildNeighbours, FOOT, PATHS, HOUSES } from './neighbours.js';
import { firTree, mk, obj, act, story } from './furnish.js';
/** living plants (foliage kit), planted by plants.js: { sp, x, y, z, h, r, seed, params } */
export const spots = [];
const plant = (sp, x, z, h, r, o = {}) => spots.push({ sp, x, z, y: snowY(x, z) - 0.08, h, r, seed: 1, ...o });
import { mulberry } from '../../engine/parts.js';

const W = (c) => ({ c, s: 'wood' }), PL = (c) => ({ c, s: 'plaster' }), MT = (c) => ({ c, s: 'metal' }), WHITE = '#f4f8ff', ICE = '#cfe4f0';
export const garden = new Batch(M.world, 'kert');
export const extras = { glows: [], fairy: null, sparks: null, etus: null, torch: null, halos: [] };

// ------------------------------------------------------------------ terrain
const clear = [[-1.0, 8, 0.45, 12.6], [5.7, -2.5, 10.4, 12.9], [-60, 12.7, 60, 21.6], [12.0, -46, 19.4, 14], [-7.8, -6, -5.5, 12.2], [-5.6, -10, 1.8, -5.2], [-1.6, -20.5, -0.8, -9], [-3.6, -13.7, -1.2, -12.9], [-1.2, -17.6, 8, -16.9], [5.9, -23, 6.8, -17], [6.0, -36, 6.7, -22], [2.3, -6.4, 4.5, -5.2], [1.8, -9.6, 10, -8.7], [8.4, -9, 9.6, -2], [-1.6, 5.6, 1.1, 8.4], ...PATHS];
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const POND = [3.6, -13, 3.0, 2.0];
function depth(x, z) { let d = 9; for (const [a, b, c, e] of clear) d = Math.min(d, Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - e))); return sm(0.05, 1.3, d) * sm(0.95, 1.35, Math.hypot((x - POND[0]) / POND[2], (z - POND[1]) / POND[3])); }
export function snowY(x, z) {
  let d = 9; for (const [a, b, c, e] of clear) d = Math.min(d, Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - e)));
  const base = 0.4 * Math.min(1, Math.max(0, (12.6 - z) / 14)) * sm(4.9, 6.2, x) * (1 - sm(11.4, 15, x)) * sm(-10, -4, z);
  const p = Math.hypot((x - POND[0]) / POND[2], (z - POND[1]) / POND[3]), k = sm(0.05, 1.3, d) * sm(0.95, 1.35, p);
  const hill = 2.2 * sm(-26, -44, z) + 1.4 * sm(30, 44, z);
  // banks against the house, the fences and the shed; lumps of several sizes
  const wall = (a, b, c, e) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - e)), dw = Math.min(wall(-HX, ZB, HX, ZF), wall(-8.2, 12.3, 5.5, 12.4), wall(-8.2, -20.6, -8.0, 12.3), wall(11.1, -20.6, 11.3, 12.3), wall(7.3, -19.5, 10.1, -17.3), wall(-8.2, -21.3, 11.3, -21.1), ...(x < -8.3 || x > 25 || z > 21 ? [wall(-43, 12.3, -8.2, 12.4), wall(-43, 22.55, 42, 22.65), ...FOOT.map((q) => wall(...q))] : [])), lump = 0.5 + 0.5 * Math.sin(x * 1.9 + 1.3 * Math.sin(z * 0.8)) * Math.sin(z * 2.3 + 1.1 * Math.sin(x * 1.1));
  const bank = Math.exp(-((dw / 0.62) ** 1.4)) * (0.16 + 0.24 * lump), un = 0.09 * (lump - 0.5) + 0.05 * Math.sin(x * 4.1 + z * 1.3) * Math.sin(z * 3.7 - x * 0.9);
  return SNOW + base + hill + k * (bank + un) + (1 - k) * 0.012 * lump * sm(0.95, 1.2, p) + k * (0.3 + 0.07 * Math.sin(x * 0.9 + Math.sin(z * 0.7)) + 0.05 * Math.sin(z * 1.7 + x * 0.4));
}
const inHouse = (x, z) => x > -HX && x < HX && z > ZB && z < ZF;
function terrain() {
  const line = (a, b, fine0, fine1, mid0, mid1, must) => { const s = new Set(must); for (let v = a; v <= b + 1e-6; v += v >= fine0 && v < fine1 ? 0.25 : v >= mid0 && v < mid1 ? 0.75 : 2) s.add(+v.toFixed(3)); return [...s].sort((p, q) => p - q).filter((v, i, u) => !i || v - u[i - 1] > 0.02); };
  const X = line(-60, 60, -14, 20, -44, 44, [-HX, HX]), Z = line(-46, 46, -24, 24, -24, 30, [ZB, ZF]), pos = [], col = [], c = new THREE.Color(), idx = [];
  for (const z of Z) for (const x of X) { pos.push(x, snowY(x, z), z); const side = x > 13.4 && x < 18.6 && z <= 14.6, road = side || (z > 14.6 && z < 19.7), rut = side ? Math.abs(x - 15) < 0.35 || Math.abs(x - 17) < 0.35 : road && (Math.abs(z - 16.1) < 0.35 || Math.abs(z - 18.1) < 0.35); c.set(rut ? '#b9c4d4' : road ? '#d3dce8' : (z > 12.6 && z < 21.6) || (x > 11.9 && x < 19.5 && z < 13) ? '#e2e9f2' : WHITE); if (x > 5.7 && x < 10.4 && z > -2.5 && z < 13) c.set('#d5e4ef'); col.push(c.r, c.g, c.b); }
  const n = X.length; for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < n - 1; i++) { if (inHouse((X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2)) continue; const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('surf', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3), 1)); { const dp = []; for (const z of Z) for (const x of X) dp.push(depth(x, z)); g.setAttribute('aDeep', new THREE.Float32BufferAttribute(dp, 1)); } g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, M.world.ground); m.receiveShadow = true; garden.objects.push(m);
  surface(-43, -34, 40, 23, (x, z) => (inHouse(x, z) ? -99 : snowY(x, z)), 'snow');
}
const at = (x, z) => snowY(x, z);
const cap = (x0, z0, x1, z1, y, h = 0.07) => garden.to('snow').cbox(x0, y, z0, x1, y + h, z1, WHITE, h * 0.45);

// ------------------------------------------------------------------ round the house
function entrance() {
  const b = garden.to(), st = { c: '#d3c7ad', s: 'concrete' }, oak = W('#8a5c38'), brass = MT('#c2a167');
  b.boxMM(-1.3, SNOW - 0.2, ZF + 0.07, 0.75, -0.03, 6.8, st); for (let i = 1; i < 5; i++) b.boxMM(-1.3, SNOW - 0.2, 6.8 + (i - 1) * 0.3, 0.75, -0.03 - i * 0.165, 6.8 + i * 0.3, st);
  surface(-1.3, ZF, 0.75, 6.8, -0.03, 'porch'); surface(-1.3, 6.8, 0.75, 8.2, (x, z) => Math.max(-0.03 - ((z - 6.8) / 1.35) * 0.82, SNOW), 'porch-steps');
  for (const x of [-1.25, 0.7]) { b.cbox(x - 0.11, -0.03, 6.57, x + 0.11, 0.2, 6.79, st, 0.015); b.cbox(x - 0.075, 0.2, 6.605, x + 0.075, 2.36, 6.755, oak, 0.012); b.cbox(x - 0.1, 2.24, 6.58, x + 0.1, 2.32, 6.78, oak, 0.01); b.limb([x, 1.95, 6.62], [x, 2.44, 6.12], 0.045, 0.045, oak, 4); block(x - 0.06, -0.03, 6.62, x + 0.06, 2.5, 6.74, 'post'); for (let i = 0; i < 3; i++) b.boxMM(x - 0.02, -0.03 - i * 0.2, 7.0 + i * 0.4, x + 0.02, 0.85 - i * 0.25, 7.04 + i * 0.4, MT('#3a3d40')); b.limb([x, 0.92, 6.74], [x, 0.28, 7.9], 0.02, 0.02, MT('#3a3d40'), 5); block(x - 0.04, -0.9, 6.7, x + 0.04, 0.8, 7.9, 'rail'); }
  b.boxMM(-1.42, 2.36, 6.6, 0.87, 2.5, 6.76, oak); for (const x of [-1.3, 0.75]) b.boxMM(x - 0.05, 2.4, ZF, x + 0.05, 2.5, 6.6, oak); b.box(2.6, 0.045, 1.55, -0.275, 2.645, 6.35, W('#9a6a42'), [0.12, 0, 0]); garden.to('tiles').box(2.6, 0.075, 1.55, -0.275, 2.703, 6.343, '#a63d2a', [0.12, 0, 0]); b.box(2.64, 0.09, 0.07, -0.275, 2.575, 7.14, MT('#b87449'), [0.12, 0, 0]); const s = new PartBuilder(); s.cbox(-1.22, 0, -0.74, 1.22, 0.14, 0.74, WHITE, 0.05); garden.place(s, -0.275, 2.745, 6.35, 0, 1, 0.12, 0, 'snow');
  // wreath, house number, porch lamp
  const w = new THREE.TorusGeometry(0.19, 0.055, 6, 14); w.translate(-0.275, 1.55, ZF - 0.07); b._push(w, '#2f5a3a'); for (let i = 0; i < 6; i++) b.ico(0.028, -0.275 + Math.cos(i * 1.05) * 0.19, 1.55 + Math.sin(i * 1.05) * 0.19, ZF - 0.02, '#c23a2e', 0);
  const no = picture(0.34, 0.26, (c, a, h) => { c.fillStyle = '#26456b'; c.fillRect(0, 0, a, h); c.strokeStyle = '#fff'; c.lineWidth = 8; c.strokeRect(10, 10, a - 20, h - 20); c.fillStyle = '#fff'; c.font = `bold ${h * 0.68}px sans-serif`; c.textAlign = 'center'; c.fillText('14', a / 2, h * 0.75); }, 256, 0.12); no.position.set(0.72, 1.95, ZF + 0.012); garden.objects.push(no);
  // brass lantern, door mat, two clipped box cones in stone pots
  b.cbox(-1.12, 1.98, ZF, -1.04, 2.1, ZF + 0.025, brass, 0.006); b.limb([-1.08, 2.05, ZF + 0.02], [-1.08, 2.08, ZF + 0.15], 0.01, 0.01, brass, 5); b.cone(0.085, 1.98, 2.07, -1.08, ZF + 0.15, brass, 6); b.cyl(0.058, 0.044, 1.76, 1.98, -1.08, ZF + 0.15, '#ffcf8a', 6, 'glow'); b.cyl(0.05, 0.035, 1.72, 1.76, -1.08, ZF + 0.15, brass, 6); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.limb([-1.08 + Math.cos(a) * 0.05, 1.75, ZF + 0.15 + Math.sin(a) * 0.05], [-1.08 + Math.cos(a) * 0.065, 1.985, ZF + 0.15 + Math.sin(a) * 0.065], 0.005, 0.005, brass, 4); }
  b.boxMM(-0.68, -0.03, 5.8, 0.13, -0.012, 6.28, { c: '#6a5236', s: 'jute' }); for (const x of [-1.72, 1.17]) { const z = 7.75, y = at(x, z) - 0.05; b.cbox(x - 0.2, y, z - 0.2, x + 0.2, y + 0.08, z + 0.2, st, 0.012); b.cyl(0.25, 0.17, y + 0.08, y + 0.5, x, z, st, 14); b.cyl(0.29, 0.29, y + 0.5, y + 0.57, x, z, st, 14); b.cyl(0.24, 0.24, y + 0.57, y + 0.575, x, z, { c: '#3a2a20', s: 'plain' }, 12); spots.push({ sp: 'globeArborvitae', x, y: y + 0.5, z, h: 0.95, r: 0.3, seed: 2 }); block(x - 0.27, SNOW - 0.2, z - 0.27, x + 0.27, SNOW + 1.2, z + 0.27, 'pot'); }
}
function terrace() {
  const b = garden.to(), x0 = -5.4, x1 = 1.6, z0 = -8.4, y = -0.12;
  for (let i = 0; i < 20; i++) { const a = z0 + (i * 3.15) / 20; b.boxMM(x0, y - 0.05, a + 0.006, x1, y, a + 0.151, W(i % 3 ? '#8f7355' : '#856a4e')); } b.boxMM(x0, SNOW - 0.2, z0, x1, y - 0.05, z0 + 0.05, W('#6f573e')); b.boxMM(x0, SNOW - 0.2, z0 + 0.05, x0 + 0.05, y - 0.05, ZB - 0.06, W('#6f573e')); b.boxMM(x1 - 0.05, SNOW - 0.2, z0 + 0.05, x1, y - 0.05, ZB - 0.06, W('#6f573e'));
  surface(x0, z0, x1, ZB + 0.02, y, 'terrace'); surface(-3.4, -9.5, -1.1, z0, (x, z) => Math.max(y - ((z0 - z) / 1.1) * 0.73, at(x, z)), 'terrace-steps'); for (let i = 1; i < 4; i++) b.boxMM(-3.4, SNOW - 0.2, z0 - i * 0.3, -1.1, y - i * 0.18, z0 - (i - 1) * 0.3, W('#7d6348'));
  cap(-5.35, -8.35, -3.6, -5.35, y, 0.12); cap(0.1, -8.35, 1.55, -5.35, y, 0.12);
  // frozen garden furniture under snow
  const pt = PROPS.patioTable({ w: 1.5, d: 0.85 }), T = [-4.35, -6.7]; garden.prop(pt, null, T[0], y, T[1], Math.PI / 2); blockAt(T[0], T[1], 1.5, 0.85, Math.PI / 2, y, y + 0.75, 'ptable'); cap(T[0] - 0.4, T[1] - 0.72, T[0] + 0.4, T[1] + 0.72, y + pt.h, 0.16);
  for (const [x, z, r] of [[-3.55, -7.0, -1.7], [-3.6, -6.3, -1.45], [-5.05, -6.7, 1.6]]) { garden.prop('patioChair', {}, x, y, z, r); cap(x - 0.22, z - 0.2, x + 0.22, z + 0.2, y + 0.46, 0.1); blockAt(x, z, 0.5, 0.5, 0, y, y + 0.85, 'pchair'); }
  for (const x of [x0 + 0.08, -1.0, x1 - 0.08]) { if (x > -2 && x < 0) continue; b.boxMM(x - 0.05, y, z0 + 0.05, x + 0.05, 2.3, z0 + 0.15, W('#6f573e')); block(x - 0.05, y, z0 + 0.05, x + 0.05, 2.3, z0 + 0.15, 'post'); }
}
/** fairy lights: terrace, then along the drive side of the house to the drive, where Topi cut them */
function fairy() {
  const b = new PartBuilder(), line = (p, q, n, sag) => { let o = p; for (let i = 1; i <= n; i++) { const t = i / n, c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t]; garden.to().limb(o, c, 0.006, 0.006, '#1f2a22', 3); b.ico(0.03, c[0], c[1] - 0.04, c[2], ['#ffd27a', '#ffb45a', '#ffe2a8'][i % 3], 0, 'glow'); o = c; } };
  line([-5.32, 2.25, -8.3], [1.52, 2.25, -8.3], 22, 0.3); line([1.52, 2.25, -8.3], [5.62, 2.9, -5.25], 14, 0.25); line([5.62, 2.9, -5.25], [5.62, 2.9, 5.4], 30, 0.12); line([5.62, 2.9, 5.4], [6.1, 0.35, 7.0], 9, 0.1);
  extras.fairy = b.build(M.world); garden.objects.push(extras.fairy);
  extras.chimneys = [[-4.25, 12.9, 2.6, 1]];
  extras.sparkAt = new THREE.Vector3(6.1, 0.3, 7.0);
}
function fences() {
  const b = garden.to(), wh = { c: '#e9e4d8', s: 'plain' }, run = (x0, z0, x1, z1, h, step, col, tag) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / step), ax = x1 !== x0;
    for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = at(x, z) - 0.15, big = i % 12 === 0, w = big ? 0.05 : 0.035, hh = h + 0.15 + (big ? 0.1 : 0.03 * Math.sin(i * 5.1)); ax ? b.boxOpen('b', x - w, y, z - 0.012 - (big ? 0.03 : 0), x + w, y + hh, z + 0.012, col) : b.boxOpen('b', x - 0.012 - (big ? 0.03 : 0), y, z - w, x + 0.012, y + hh, z + w, col); if (big) garden.to('snow').cone(0.08, y + hh - 0.01, y + hh + 0.09, x, z, WHITE, 6); }
    for (const k of [0.25, 0.72]) b.limb([x0, at(x0, z0) + h * k, z0 - (ax ? 0.03 : 0)], [x1, at(x1, z1) + h * k, z1 - (ax ? 0.03 : 0)], 0.028, 0.028, col, 4);
    block(Math.min(x0, x1) - 0.04, SNOW - 0.5, Math.min(z0, z1) - 0.04, Math.max(x0, x1) + 0.04, 1.2, Math.max(z0, z1) + 0.04, tag); };
  manor(-8.1, 12.35, -1.0, 12.35); manor(0.5, 12.35, 5.45, 12.35); run(-8.1, -20.6, -8.1, 12.3, 1.35, 0.19, W('#7d6348'), 'fence'); manor(11.2, -20.6, 11.2, 10.82); driveGate(); corner();
  // squeaky gate
  const g = obj((q) => { for (let i = 0; i < 9; i++) q.boxMM(0.03 + i * 0.148, 0.06, -0.014, 0.155 + i * 0.148, 1.05 + 0.14 * Math.sin(((i + 0.5) / 9) * Math.PI), 0.014, OAK(i)); for (const y of [0.22, 0.66]) q.boxMM(0.0, y, -0.04, 1.38, y + 0.08, -0.014, OAK(4)); for (const y of [0.26, 0.7]) q.boxMM(0, y - 0.01, 0.014, 0.42, y + 0.025, 0.02, MT('#26282b')); q.boxMM(1.28, 0.7, 0.012, 1.36, 0.74, 0.05, MT('#3a3d40')); }, -0.95, SNOW + 0.03, 12.35), c = block(-0.95, SNOW, 12.3, 0.45, 0.2, 12.4, 'gate'); garden.objects.push(g); g.traverse((o) => { if (o.isMesh) o.material = M.world.solid; });
  interactive.push({ id: 'gate', name: 'kertkapu', kind: 'door', lvl: 'out', object: g, open: 0, target: 0, creak: true, set(v) { this.open = v; g.rotation.y = v * 1.5; c.on = v < 0.7; }, toggle() { this.target = this.target > 0.5 ? 0 : 1; } });
  // letter box, snowman, bins, ladder, garden tap
  b.boxMM(1.08, SNOW - 0.2, 12.5, 1.14, SNOW + 0.95, 12.56, W('#6f573e')); b.cbox(0.92, SNOW + 0.95, 12.42, 1.3, SNOW + 1.22, 12.66, '#a8322c', 0.03); b.boxMM(1.0, SNOW + 1.12, 12.66, 1.22, SNOW + 1.135, 12.664, '#26282b'); cap(0.93, 12.43, 1.29, 12.65, SNOW + 1.21, 0.07);
  const s = new PartBuilder(); for (const [y, r] of [[0.42, 0.5], [1.08, 0.36], [1.6, 0.25]]) s.ico(r, 0, y, 0, WHITE, 2); garden.place(s, -4.4, at(-4.4, 9.7) - 0.1, 9.7, 0.5, 1, 0, 0.14, 'pack');
  const d = new PartBuilder(); d.cone(0.045, 0, 0.3, 0, 0, '#e07a2a', 6); const dg = d.parts.solid[0]; dg.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2)); dg.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 1.6, 0.22)); for (const x of [-0.09, 0.09]) d.ico(0.03, x, 1.68, 0.22, '#1f1a18', 0); for (let i = 0; i < 3; i++) d.ico(0.03, 0, 0.92 + i * 0.16, 0.34 + (i === 1 ? 0.02 : 0), '#1f1a18', 0); d.limb([0.3, 1.15, 0], [0.8, 1.5, 0.1], 0.02, 0.012, W('#5a3d28'), 4); d.limb([-0.3, 1.15, 0], [-0.75, 1.0, 0.2], 0.02, 0.012, W('#5a3d28'), 4); const sc = new THREE.TorusGeometry(0.25, 0.06, 6, 12); sc.rotateX(Math.PI / 2); sc.translate(0, 1.37, 0); d._push(sc, '#c23a2e'); d.cyl(0.17, 0.2, 1.8, 2.05, 0, -0.02, '#26282b', 10); d.cyl(0.28, 0.28, 1.78, 1.81, 0, -0.02, '#26282b', 10); garden.place(d, -4.4, at(-4.4, 9.7) - 0.1, 9.7, 0.5, 1, 0, 0.14); blockAt(-4.45, 9.7, 0.8, 0.8, 0, SNOW, 1, 'snowman');
  for (const [z, c2] of [[1.6, '#3b5c3f'], [2.35, '#3b4c6a'], [3.1, '#8a6a2a']]) { b.cbox(-7.75, SNOW, z - 0.3, -7.15, SNOW + 1.0, z + 0.3, c2, 0.04); b.cbox(-7.78, SNOW + 1.0, z - 0.32, -7.1, SNOW + 1.08, z + 0.32, c2, 0.02); cap(-7.76, z - 0.3, -7.12, z + 0.3, SNOW + 1.08, 0.1); block(-7.78, SNOW, z - 0.32, -7.1, SNOW + 1.1, z + 0.32, 'bin'); }
  for (const z of [-1.0, -0.55]) b.limb([-6.25, SNOW, z], [-5.56, 2.6, z], 0.03, 0.03, W('#b98a5c'), 5); for (let i = 1; i < 11; i++) { const t = i / 11; b.limb([-6.25 + 0.69 * t, SNOW + 3.45 * t, -1.0], [-6.25 + 0.69 * t, SNOW + 3.45 * t, -0.55], 0.018, 0.018, W('#b98a5c'), 5); }
  b.boxMM(-5.62, -0.25, 6 - 1.4, -5.55, -0.18, 4.67, MT('#8a7a5a')); b.limb([-5.6, -0.2, 4.63], [-5.72, -0.2, 4.63], 0.018, 0.018, MT('#c2a167'), 6); b.limb([-5.72, -0.2, 4.63], [-5.74, -0.32, 4.63], 0.016, 0.016, MT('#c2a167'), 6); b.boxMM(-5.7, -0.17, 4.6, -5.64, -0.15, 4.66, '#c23a2e'); for (const q of [0, 0.03]) garden.to('snow').cone(0.02, -0.55, -0.32, -5.74 + q * 0.2, 4.63 + q, ICE, 5);
}
function backGarden() {
  const b = garden.to(), S = garden.to('snow');
  // frozen pond with stones
  const R = mulberry(4); // the ice itself is a planar reflector: extras.ice, built in main.js
  extras.ice = [[POND[0], POND[1], POND[2] * 1.12, POND[3] * 1.12], [6.4, 14.6, 1.9, 0.75, 0.1], [0.4, 16.2, 2.3, 0.6, -0.05], [-9, 18, 2.6, 0.7, 0.08], [15.2, 11.2, 0.8, 2.2, 0.1], [17.0, 3.5, 0.7, 2.6, -0.06], [14.9, -6, 0.75, 2.1, 0.05], [21.5, 16.4, 2.4, 0.8, 0.05]]; for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, g = new THREE.IcosahedronGeometry(0.24 + 0.12 * R(), 0); g.scale(1.2, 0.7, 1); g.translate(POND[0] + Math.cos(a) * (POND[2] + 0.12), SNOW + 0.1, POND[1] + Math.sin(a) * (POND[3] + 0.12)); b._push(g, { c: '#8d8a86', s: 'concrete' }); if (i % 2) { const s = new THREE.IcosahedronGeometry(0.2, 0); s.scale(1.2, 0.4, 1); s.translate(POND[0] + Math.cos(a) * (POND[2] + 0.12), SNOW + 0.26, POND[1] + Math.sin(a) * (POND[3] + 0.12)); S._push(s, WHITE); } }
  // old walnut with the tree house
  const tx = -5.0, tz = -14.2, y0 = SNOW, bark = W('#5f5146'), rnd = mulberry(12); b.limb([tx, y0 - 0.2, tz], [tx, y0 + 0.5, tz], 0.55, 0.38, bark, 9); b.limb([tx, y0 + 0.5, tz], [tx, y0 + 5.3, tz], 0.38, 0.28, bark, 9); block(tx - 0.33, y0, tz - 0.33, tx + 0.33, 5, tz + 0.33, 'walnut');
  const grow = (p, dir, r, len, k) => { const q = p.clone().addScaledVector(dir, len); b.limb(p.toArray(), q.toArray(), r, r * 0.68, bark, k > 3 ? 7 : k > 1 ? 5 : 3); if (k > 2 && dir.y < 0.75) S.limb([p.x, p.y + r * 0.75, p.z], [q.x, q.y + r * 0.6, q.z], r * 0.55, r * 0.4, WHITE, 5); if (!k) return; const n = k > 3 ? 3 : 2; for (let i = 0; i < n; i++) { const d = dir.clone().add(new THREE.Vector3(rnd() - 0.5, (rnd() - 0.32) * 0.7, rnd() - 0.5).multiplyScalar(1.5)).normalize(); grow(q, d, r * 0.68, len * (0.68 + 0.2 * rnd()), k - 1); } };
  for (const a of [0.4, 1.7, 2.9, 4.1, 5.3]) grow(new THREE.Vector3(tx, y0 + 4.85 + 0.35 * rnd(), tz), new THREE.Vector3(Math.cos(a), 0.75 + 0.3 * rnd(), Math.sin(a)).normalize(), 0.2, 1.75, 4);
  const ty = y0 + 2.6, w = W('#9a7650'), P = [tx - 0.1, tz - 0.1, tx + 2.6, tz + 2.5]; // platform reaches towards the house
  for (let i = 0; i < 13; i++) { const a = P[0] + (i * 2.7) / 13; b.boxMM(a + 0.005, ty - 0.06, P[1], a + 0.203, ty, P[3], W(i % 2 ? '#94714b' : '#a07c55')); }
  for (const [x, z] of [[P[2] - 0.1, P[1] + 0.1], [P[2] - 0.1, P[3] - 0.1], [P[0] + 0.1, P[3] - 0.1]]) { b.limb([x, y0 - 0.2, z], [x, ty - 0.06, z], 0.07, 0.07, W('#6f573e'), 6); block(x - 0.07, y0, z - 0.07, x + 0.07, ty - 0.1, z + 0.07, 'post'); }
  const q = [P[0] + 0.75, P[1] + 0.35, P[2] - 0.12, P[3] - 0.45], hh = 1.75; // hut with a door to -x and a window to the house
  const wl = (x0, z0, x1, z1, y1 = ty, y2 = ty + hh) => { b.boxMM(x0, y1, z0, x1, y2, z1, w); if (y1 < ty + 0.5) block(x0, y1, z0, x1, y2, z1, 'hut'); };
  wl(q[0], q[1], q[2], q[1] + 0.05); wl(q[2] - 0.05, q[1] + 0.05, q[2], q[3]); wl(q[0], q[3] - 0.05, q[0] + 0.5, q[3]); wl(q[2] - 0.45, q[3] - 0.05, q[2] - 0.05, q[3]); wl(q[0] + 0.5, q[3] - 0.05, q[2] - 0.45, q[3], ty, ty + 0.75); wl(q[0] + 0.5, q[3] - 0.05, q[2] - 0.45, q[3], ty + 1.45); wl(q[0], q[1] + 0.05, q[0] + 0.05, q[1] + 0.55); wl(q[0], q[3] - 0.5, q[0] + 0.05, q[3] - 0.05); wl(q[0], q[1] + 0.55, q[0] + 0.05, q[3] - 0.5, ty + 1.62);
  const cx = (q[0] + q[2]) / 2, cz = (q[1] + q[3]) / 2; for (const s of [-1, 1]) { b.box(1.3, 0.05, 2.1, cx + s * 0.5, ty + hh + 0.27, cz, W('#7d5f42'), [0, 0, -s * 0.5]); S.box(1.22, 0.12, 2.04, cx + s * 0.5, ty + hh + 0.37, cz, WHITE, [0, 0, -s * 0.5]); }
  b.boxMM(q[0] + 0.7, ty, q[1] + 0.1, q[0] + 1.3, ty + 0.35, q[1] + 0.5, W('#b08d5e')); extras.glows.push([cx, ty + 1.2, cz, '#ffb45a', 0.7]); const sg = picture(0.7, 0.24, (c, a, h) => { c.fillStyle = '#b08d5e'; c.fillRect(0, 0, a, h); c.fillStyle = '#3a2a1c'; c.font = `bold ${h * 0.5}px sans-serif`; c.textAlign = 'center'; c.fillText('FŐHADISZÁLLÁS', a / 2, h * 0.68); }, 384); sg.position.set(cx, ty + 1.6, q[3] + 0.006); garden.objects.push(sg);
  // rungs up to the west edge of the platform
  const lz = P[3] - 0.45, lx = P[0]; for (const z of [lz - 0.24, lz + 0.24]) b.limb([lx - 1.15, y0, z], [lx, ty + 0.05, z], 0.035, 0.035, w, 5); for (let i = 1; i < 10; i++) { const t = i / 10; b.limb([lx - 1.15 * (1 - t), y0 + 2.6 * t, lz - 0.24], [lx - 1.15 * (1 - t), y0 + 2.6 * t, lz + 0.24], 0.022, 0.022, w, 5); }
  surface(P[0], P[1], P[2], P[3], ty, 'treehouse'); surface(lx - 1.2, lz - 0.32, lx + 0.02, lz + 0.32, (x, z) => Math.max(at(x, z), y0 + ((x - lx + 1.15) / 1.15) * 2.6), 'tree-ladder');
  for (const [x0, z0, x1, z1] of [[P[0], P[1], P[2], P[1] + 0.03], [P[2] - 0.03, P[1], P[2], P[3]], [P[0], P[3] - 0.03, P[2], P[3]]]) { block(x0, ty, z0, x1, ty + 0.9, z1, 'rail'); b.boxMM(x0, ty + 0.8, z0, x1, ty + 0.86, z1, w); }
  // shed
  const sx = 8.7, sz = -18.4, sy = at(7, -17.2); const H = 1.95; for (let i = 0; i < 14; i++) { const a = sx - 1.3 + (i * 2.6) / 14, c = W(i % 2 ? '#7a5a42' : '#856449'); b.boxMM(a + 0.004, sy, sz + 1.0, a + 0.182, sy + H, sz + 1.05, c); b.boxMM(a + 0.004, sy, sz - 1.05, a + 0.182, sy + H, sz - 1.0, c); } for (const s of [-1, 1]) b.boxMM(sx + s * 1.3 - 0.03, sy - 0.2, sz - 1.0, sx + s * 1.3 + 0.03, sy + H, sz + 1.0, W('#7a5a42'));
  b.box(3.0, 0.07, 2.7, sx, sy + H + 0.12, sz, W('#5a4634'), [0.1, 0, 0]); S.box(2.9, 0.2, 2.6, sx, sy + H + 0.26, sz, WHITE, [0.1, 0, 0]); b.boxMM(sx - 0.45, sy, sz + 1.05, sx + 0.35, sy + 1.75, sz + 1.09, W('#5f7a5f')); b.boxMM(sx + 0.2, sy + 0.85, sz + 1.09, sx + 0.27, sy + 0.95, sz + 1.12, '#c2a167'); block(sx - 1.33, SNOW - 0.2, sz - 1.05, sx + 1.33, 2, sz + 1.05, 'shed');
  b.limb([sx + 0.8, sy, sz + 1.35], [sx + 0.95, sy + 1.5, sz + 1.1], 0.018, 0.018, w, 5); b.box(0.42, 0.45, 0.03, sx + 0.8, sy + 0.18, sz + 1.36, '#3f6fa0', [-0.2, 0, -0.1]);
}
/** instanced trees: thuja hedge (with a child-sized hole), pine forest */
function trees() {
  const R = mulberry(9), hp = { w: 2.05, d: 0.85, h: 2.55, cards: 1300, cardSize: 0.4 }, b = garden.to(), core = '#1d3526';
  const hedge = (x0, x1) => { const n = Math.max(1, Math.round((x1 - x0) / 2)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) spots.push({ sp: 'hedge', x: x0 + (i + 0.5) * w, y: SNOW - 0.05, z: -21.2, h: hp.h, r: 1, rot: 0, fit: false, seed: 3, params: hp }); b.boxMM(x0 + 0.1, SNOW - 0.2, -21.45, x1 - 0.1, SNOW + 2.3, -20.95, core); block(x0 - 0.05, SNOW - 0.3, -21.6, x1 + 0.05, 2, -20.85, 'hedge'); };
  hedge(-8.1, 5.9); hedge(6.8, 11.2); b.boxMM(5.95, 0.72, -21.4, 6.75, 1.35, -21.0, core); spots.push({ sp: 'globeArborvitae', x: 6.35, y: 0.62, z: -21.2, h: 1.0, r: 0.6, seed: 2 }); // the child-sized hole stays open below
  const list = [], ok = (x, z, d) => !list.some((t) => Math.hypot(t[0] - x, t[1] - z) < d);
  for (let i = 0; i < 900 && list.length < 78; i++) { const x = -34 + 68 * R(), z = -24 - 20 * R() ** 1.3; if (Math.abs(x - 6.35) < 1.7 || Math.abs(x - 15.8) < 3.7 || !ok(x, z, 2.7)) continue; list.push([x, z, 6.5 + 5 * R()]); }
  for (const [x, z, h] of [[-23.6, 9.2, 6.5], [-26, -8, 9], [-12.5, -17, 8], [-23, -18, 10], [31, 10, 7], [33, -5, 9], [28, -15, 8], [24, -11.5, 9], [21.6, -19, 8]]) list.push([x, z, h]);
  for (const [x, z, h] of list) { spots.push({ sp: 'pine', x, y: at(x, z) - 0.15, z, h, r: h * 0.3, seed: 1 + Math.floor(R() * 2), params: { whorls: 16, sprayStep: 0.32 } }); block(x - 0.22, -2, z - 0.22, x + 0.22, 5, z + 0.22, 'tree'); }
  { const x = -6.7, z = 8.9; spots.push({ sp: 'pine', x, y: at(x, z) - 0.15, z, h: 10.5, r: 2.2, seed: 2, params: { whorls: 26, sprayStep: 0.22, start: 0.2 } }); block(x - 0.22, -2, z - 0.22, x + 0.22, 5, z + 0.22, 'tree'); } // the tall tree beside the snowman
  // tall old trees round our house and round aunt Etus's; between the fences, on the side street and along the hedge
  for (const [x, z, h] of [[-10.3, 2.6, 11.5], [-10.2, -2.4, 12.5], [-10.4, -6.8, 11], [-7.1, -18.6, 12], [3.7, -19.3, 11], [12.6, -12.4, 12], [12.7, -6.6, 13], [12.6, -0.6, 11.5], [12.7, 5.0, 12.5], [-6.7, 28.6, 12], [-7.0, 32.6, 13], [-3.2, 34.0, 12.5], [1.4, 34.4, 13.5], [5.2, 33.4, 12], [6.0, 29.4, 11]]) { spots.push({ sp: 'pine', x, y: at(x, z) - 0.15, z, h, r: 2.1, seed: 1 + (Math.round(h * 2) % 2), params: { whorls: 16, sprayStep: 0.32 } }); block(x - 0.24, -2, z - 0.24, x + 0.24, 5, z + 0.24, 'tree'); }
  // far tree line: simple instanced firs in the haze
  const far = []; for (let i = 0; i < 44; i++) far.push([-56 + i * 2.55 + R(), 37 + 6 * R(), 0.8 + 0.5 * R(), R() * 6]); for (let i = 0; i < 26; i++) { const s2 = i % 2 ? 1 : -1; far.push([s2 * (37 + 18 * R()), -22 - 20 * R(), 0.8 + 0.5 * R(), R() * 6]); }
  const fb = new PartBuilder(); firTree(fb, 8.5, 1.9, { tiers: 8, col: '#284f36', snow: WHITE, seed: 2, y0: 0.9 }); for (const c of fb.build(M.world, { dropFloorFaces: false }).children) { const m = new THREE.InstancedMesh(c.geometry, c.material, far.length), mt = new THREE.Matrix4(); far.forEach(([x, z, s2, a2], i) => m.setMatrixAt(i, mt.compose(new THREE.Vector3(x, at(x, z) - 0.12, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a2), new THREE.Vector3(s2, s2, s2)))); m.computeBoundingSphere(); garden.objects.push(m); }
}
// ------------------------------------------------------------------ street and neighbours
function house(b, S, w, d, h, rise, wall, roof, wins, door) { // simple gabled house, front = +z, ridge along z or x
  b.boxMM(-w / 2, -1, -d / 2, w / 2, h, d / 2, wall); b.boxMM(-w / 2 - 0.05, -1, -d / 2 - 0.05, w / 2 + 0.05, 0.35, d / 2 + 0.05, { c: '#8d8478', s: 'concrete' });
  const a = Math.atan2(rise, d / 2), L = Math.hypot(rise, d / 2) + 0.45; for (const s of [-1, 1]) { const cz = s * ((d / 2 + 0.38) / 2), cy = h + rise / 2 - 0.16; b.box(w + 0.9, 0.14, L, 0, cy, cz, roof, [s * a, 0, 0]); S.box(w + 0.8, 0.2, L - 0.35, 0, cy + 0.2, cz - s * 0.1, WHITE, [s * a, 0, 0]); }
  b.tris([-w / 2, h, d / 2, -w / 2, h + rise, 0, -w / 2, h, -d / 2, w / 2, h, d / 2, w / 2, h, -d / 2, w / 2, h + rise, 0], wall);
  for (const [x, y, ww, hh, lit, side = 'z'] of wins) { const z = d / 2, fr = { c: '#efe8da', s: 'plain' }; if (side === 'z') { b.boxMM(x - ww / 2 - 0.08, y - 0.08, z, x + ww / 2 + 0.08, y + hh + 0.08, z + 0.04, fr); b.boxMM(x - ww / 2, y, z + 0.04, x + ww / 2, y + hh, z + 0.045, lit || '#1d2733', lit ? 'glow' : 'solid'); b.boxMM(x - 0.02, y, z + 0.045, x + 0.02, y + hh, z + 0.06, fr); b.boxMM(x - ww / 2, y + hh * 0.55, z + 0.045, x + ww / 2, y + hh * 0.55 + 0.035, z + 0.058, fr); S.boxMM(x - ww / 2 - 0.1, y - 0.1, z + 0.04, x + ww / 2 + 0.1, y - 0.03, z + 0.16, WHITE); } }
  if (door) { b.boxMM(door - 0.55, 0.1, d / 2, door + 0.55, 2.35, d / 2 + 0.05, { c: '#efe8da', s: 'plain' }); b.boxMM(door - 0.45, 0.1, d / 2 + 0.05, door + 0.45, 2.25, d / 2 + 0.08, W('#5f7a5f')); b.boxMM(door - 0.8, -0.6, d / 2, door + 0.8, 0.1, d / 2 + 1.0, { c: '#a89c88', s: 'concrete' }); }
}
function neighbours() {
  buildNeighbours(); // the houses; here: what the story needs on and around them
  // No. 15, aunt Etus: two hundred flashing bulbs along eaves, corners, windows and door
  const E = { x: -0.5, z: 28.2, w: 8, d: 6.4 };
  const fz = E.z - E.d / 2 - 0.09, pts = [], seg = (p, q, n) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; pts.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - 0.05 * Math.sin(t * Math.PI * 6) ** 2, p[2] + (q[2] - p[2]) * t]); } }, X = (x) => E.x + x, Yh = (y) => (y > 2.9 ? y : SNOW + y);
  seg([X(-4.4), Yh(4.35), fz - 0.45], [X(4.4), Yh(4.35), fz - 0.45], 52); seg([X(-4.02), Yh(0.4), fz], [X(-4.02), Yh(4.3), fz], 18); seg([X(4.02), Yh(0.4), fz], [X(4.02), Yh(4.3), fz], 18); seg([X(-4.35), Yh(4.9), fz + 0.2], [X(-4.35), Yh(7.2), fz + 3.0], 14); seg([X(4.35), Yh(4.9), fz + 0.2], [X(4.35), Yh(7.2), fz + 3.0], 14);
  for (const x of [-1.7, 1.7]) { seg([X(x - 0.72), Yh(3.0), fz], [X(x - 0.72), Yh(4.35), fz], 6); seg([X(x + 0.72), Yh(3.0), fz], [X(x + 0.72), Yh(4.35), fz], 6); } seg([X(-0.68), 0.05, fz], [X(-0.68), 2.4, fz], 10); seg([X(0.68), 0.05, fz], [X(0.68), 2.4, fz], 10); seg([X(-6), Yh(0.95), 22.55], [X(-0.9), Yh(0.95), 22.55], 20); seg([X(0.9), Yh(0.95), 22.55], [X(6), Yh(0.95), 22.55], 20);
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.085, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), pts.length), mt = new THREE.Matrix4(); pts.forEach((p, i) => { im.setMatrixAt(i, mt.makeTranslation(...p)); im.setColorAt(i, new THREE.Color('#fff')); }); garden.objects.push(im); extras.etus = im; extras.etusCount = pts.length;
  const q = garden.to(); for (const [x0, x1] of [[-6.2, -0.9], [0.9, 6.2]]) { for (let x = x0; x <= x1; x += 0.16) q.boxOpen('b', X(x) - 0.035, SNOW - 0.1, 22.58, X(x) + 0.035, SNOW + 0.8, 22.6, W('#9a6a42')); q.boxMM(X(x0), SNOW + 0.6, 22.6, X(x1), SNOW + 0.66, 22.63, W('#8a5c38')); }
  const gl = obj((k) => k.ico(0.05, 0, 0, 0, '#ffffff', 0, 'glow'), X(-1.45), Yh(3.75), fz - 0.06); garden.objects.push(gl); extras.glint = gl;
  // No. 12, the Halmos family: modern, grey, dark (somebody walks about in there with a torch)
  const tm = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; void main(){ float r = length(v); gl_FragColor = vec4(vec3(1.0, 0.85, 0.55) * pow(max(1.0 - r, 0.0), 1.6) * 0.9, 1.0); }' })); tm.position.set(-20, 4.95, 5.36); garden.objects.push(tm); extras.torch = tm;
  // No. 16: empty plot, for sale, half a snow fort
  const f = garden.to(), F = garden.to('snow'); for (const x of [21.7, 23.7]) f.boxMM(x - 0.05, SNOW - 0.2, 11.3, x + 0.05, 1.3, 11.4, W('#7d6348')); const sale = picture(2.2, 1.1, (c, w, k) => { c.fillStyle = '#f2ead8'; c.fillRect(0, 0, w, k); c.fillStyle = '#b5322a'; c.fillRect(0, 0, w, k * 0.6); c.fillStyle = '#fff'; c.font = `bold ${k * 0.42}px sans-serif`; c.textAlign = 'center'; c.fillText('ELADÓ', w / 2, k * 0.45); c.fillStyle = '#26282b'; c.font = `${k * 0.17}px sans-serif`; c.fillText('építési telek · Gesztenye u. 16.', w / 2, k * 0.82); }, 512, 0.1); sale.position.set(22.7, 0.75, 11.42); garden.objects.push(sale); f.boxMM(21.55, 0.18, 11.38, 23.85, 1.33, 11.41, W('#7d6348')); cap(21.5, 11.3, 23.9, 11.48, 1.32, 0.09);
  for (let i = 0; i < 15; i++) { const a = 0.5 + i * 0.28, x = 26 + Math.cos(a) * 2.3, z = 3.5 + Math.sin(a) * 2.3, rows = i < 5 ? 3 : i < 10 ? 2 : 1; for (let r = 0; r < rows; r++) { const k = new PartBuilder(); k.cbox(-0.31, 0, -0.2, 0.31, 0.36, 0.2, WHITE, 0.06); garden.place(k, x + (r % 2) * 0.05, at(x, z) - 0.06 + r * 0.35, z, -a - Math.PI / 2 + (r % 2) * 0.06, 1, 0, 0, 'pack'); } if (rows > 1) blockAt(x, z, 0.6, 0.4, 0, SNOW - 0.2, 0.3, 'fort'); }
  // chapel at the end of the street
  const c = new PartBuilder(), cs = new PartBuilder(), cw = PL('#e8e2d2'), rf = { c: '#5f4a44', s: 'plain' }; house(c, cs, 4.6, 7, 3.4, 0.01, cw, rf, []); c.boxMM(-2.3, 3.4, -3.5, 2.3, 3.5, 3.5, cw); for (const s2 of [-1, 1]) { c.box(3.3, 0.14, 7.6, s2 * 1.2, 4.75, 0, rf, [0, 0, -s2 * 0.85]); cs.box(3.1, 0.2, 7.5, s2 * 1.22, 4.93, 0, WHITE, [0, 0, -s2 * 0.85]); } c.tris([-2.3, 3.4, 3.5, 2.3, 3.4, 3.5, 0, 6.0, 3.5], cw);
  c.boxMM(-1.1, -1, 3.0, 1.1, 7.6, 5.0, cw); c.boxMM(-1.2, 7.6, 2.9, 1.2, 7.75, 5.1, { c: '#a89c88', s: 'concrete' }); c.cone(1.55, 7.75, 10.8, 0, 4.0, rf, 4); const sp = c.parts.solid.at(-1); sp.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, -4)); sp.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 4)); sp.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, 4)); c.boxMM(-0.03, 10.7, 3.97, 0.03, 11.6, 4.03, '#c2a167'); c.boxMM(-0.22, 11.25, 3.97, 0.22, 11.31, 4.03, '#c2a167'); c.boxMM(-0.55, 0, 5.0, 0.55, 2.1, 5.05, W('#5f3f2a')); c.boxMM(-0.4, 5.9, 5.0, 0.4, 7.0, 5.03, '#2b2622'); c.cyl(0.12, 0.28, 6.1, 6.55, 0, 5.12, '#c2a167', 8); for (const z of [-1.6, 0.6]) for (const s2 of [-1, 1]) c.boxMM(s2 > 0 ? 2.3 : -2.33, 1.3, z - 0.3, s2 > 0 ? 2.33 : -2.3, 2.7, z + 0.3, '#ffcf8a', 'glow');
  garden.place(c, -45, SNOW, 17, Math.PI / 2); garden.place(cs, -45, SNOW, 17, Math.PI / 2, 1, 0, 0, 'snow');
  // gas-lamp style street lights
  extras.street = [[-29, 13.35], [-11.5, 13.35], [3.4, 13.35], [20.2, 13.1], [-20, 21.1], [10.5, 21.1], [19.3, -3.5], [12.3, -16]]; for (const [x, z] of extras.street) { const y = at(x, z), k = '#23302b'; q.cyl(0.09, 0.14, y - 0.1, y + 0.5, x, z, k, 8); q.cyl(0.045, 0.06, y + 0.5, y + 3.3, x, z, k, 8); q.boxMM(x - 0.3, y + 2.95, z - 0.015, x + 0.3, y + 2.98, z + 0.015, k); q.cyl(0.19, 0.1, y + 3.35, y + 3.75, x, z, '#ffce70', 6, 'glow'); q.cone(0.27, y + 3.75, y + 3.98, x, z, k, 6); garden.to('snow').cone(0.2, y + 3.9, y + 4.05, x, z, WHITE, 6); extras.halos.push([x, y + 3.55, z, '#ffb040', 2.6]); block(x - 0.1, -2, z - 0.1, x + 0.1, 3, z + 0.1, 'lamp'); }
}
function van() {
  const x = 8.0, z = 9.3, y = at(x, z) + 0.02, tilt = Math.atan2(at(x, z - 1.5) - at(x, z + 1.5), 3), b = new PartBuilder(), s = new PartBuilder(), gr = '#3f6b4c', dk = '#1b1f24';
  b.cbox(-0.97, 0.35, -2.4, 0.97, 2.2, 1.1, gr, 0.07); b.cbox(-0.96, 0.35, 1.1, 0.96, 1.15, 2.45, gr, 0.06); b.tris([-0.92, 1.12, 2.0, 0.92, 1.12, 2.0, 0.88, 2.12, 1.1, -0.92, 1.12, 2.0, 0.88, 2.12, 1.1, -0.88, 2.12, 1.1], { c: dk, s: 'chrome' }); for (const k of [-1, 1]) b.tris(k < 0 ? [-0.94, 1.12, 1.1, -0.93, 1.12, 1.98, -0.89, 2.12, 1.1] : [0.94, 1.12, 1.1, 0.89, 2.12, 1.1, 0.93, 1.12, 1.98], { c: dk, s: 'chrome' });
  for (const k of [-1, 1]) for (const wz of [-1.55, 1.6]) { b.cylRot(0.36, 0.24, [k * 0.86, 0.36, wz], [0, 0, Math.PI / 2], '#1b1c1e', 14); b.cylRot(0.2, 0.25, [k * 0.865, 0.36, wz], [0, 0, Math.PI / 2], MT('#9aa0a4'), 10); }
  b.boxMM(-0.97, 0.3, 2.42, 0.97, 0.52, 2.52, '#2b2e33'); for (const k of [-0.7, 0.7]) { b.cylRot(0.12, 0.04, [k, 0.82, 2.46], [Math.PI / 2, 0, 0], '#f2ead0', 12); b.boxMM(k - 0.09, 0.75, -2.44, k + 0.09, 1.05, -2.4, '#a8322c'); } b.boxMM(-0.25, 0.36, 2.52, 0.25, 0.48, 2.53, '#f2f2ee');
  s.cbox(-0.93, 2.19, -2.35, 0.93, 2.34, 1.05, WHITE, 0.06); for (const r of [-0.6, 0.6]) b.limb([r, 2.4, -2.3], [r, 2.4, 1.0], 0.02, 0.02, '#b5b9bd', 4); // roof rack with a tree
  garden.place(b, x, y, z, 0, 1, tilt); garden.place(s, x, y, z, 0, 1, tilt, 0, 'snow'); const t = new PartBuilder(); firTree(t, 2.6, 0.55, { tiers: 6, seed: 4 }); const g = new PartBuilder(); garden.place(t, x, y + 2.75, z + 0.9, 0, 1, -Math.PI / 2 + tilt); blockAt(x, z, 2.0, 4.95, 0, SNOW - 0.3, 1.8, 'van');
  const side = (c, w, h) => { c.fillStyle = '#f2ead8'; c.fillRect(0, 0, w, h); c.fillStyle = '#3f6b4c'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(h * 0.45, h * (0.1 + i * 0.2)); c.lineTo(h * (0.17 - i * 0.03 + 0.05), h * (0.45 + i * 0.2)); c.lineTo(h * (0.73 + i * 0.03 - 0.05), h * (0.45 + i * 0.2)); c.fill(); } c.fillStyle = '#b5322a'; c.font = `bold ${h * 0.34}px serif`; c.fillText('Fenyőfa', h * 0.95, h * 0.46); c.fillStyle = '#3f6b4c'; c.fillText('házhoz', h * 0.95, h * 0.82); };
  for (const k of [-1, 1]) { const p = picture(2.5, 0.95, side, 768, 0.05), h = new THREE.Group(); h.add(p); p.position.set(k * 0.982, 1.45, -0.7); p.rotation.y = (k * Math.PI) / 2; h.position.set(x, y, z); h.rotation.x = tilt; garden.objects.push(h); }
  // the laminated plan on the bonnet, red X in the attic, grandfather's signature in the corner
  const bp = picture(0.92, 0.66, blueprint, 1024, 0.16), h = new THREE.Group(); h.add(bp); bp.position.set(0, 1.163, 2.17); bp.rotation.set(-Math.PI / 2, 0, 0); bp.scale.setScalar(0.82); h.position.set(x, y, z); h.rotation.x = tilt; garden.objects.push(h); extras.plan = new THREE.Vector3(x, y + 1.17, z + 2.17);
  // two sets of footprints from the van to the kitchen door
  const f = garden.to(), path = [[7, 7.2], [6.4, 5], [6.4, -1], [7.2, -6], [5.5, -9.1], [1, -9.6], [-2.2, -9.2]]; let n = 0; for (let i = 0; i < path.length - 1; i++) { const [a, c] = path[i], [d, e] = path[i + 1], L = Math.hypot(d - a, e - c); for (let q = 0; q < L; q += 0.55) { const u = q / L, k = n++ % 2 ? 0.14 : -0.14, dx = (d - a) / L, dz = (e - c) / L, X = a + (d - a) * u - dz * k, Z = c + (e - c) * u + dx * k; if (Z > -9.55 && Z < -8.4 && X < -1.1) continue; for (const [o, big] of [[0, 1.25], [0.5, 0.9]]) f.box(0.11 * big, 0.012, 0.3 * big, X + o * dz * 0.9, at(X + o * dz * 0.9, Z - o * dx * 0.9) + 0.006, Z - o * dx * 0.9, '#a9bcd2', [0, Math.atan2(dx, dz), 0]); } }
}
const OAK = (i) => W(['#8c5c36', '#936239', '#855632', '#97683f'][((i * 7) % 11) % 4]);
/** pillar: natural stone foot, rendered shaft in the colour of the house, coping stone */
function pillar(x, z) { const b = garden.to(), g0 = at(x, z), y = g0 - 0.35; garden.to('ashlar').boxMM(x - 0.21, y, z - 0.21, x + 0.21, g0 + 0.42, z + 0.21, { c: '#cbbd9f', s: 'concrete' }); b.boxMM(x - 0.18, g0 + 0.42, z - 0.18, x + 0.18, g0 + 1.38, z + 0.18, PL('#ead9b0')); b.cbox(x - 0.24, g0 + 1.38, z - 0.24, x + 0.24, g0 + 1.46, z + 0.24, { c: '#c4b698', s: 'concrete' }, 0.02); b.cbox(x - 0.16, g0 + 1.46, z - 0.16, x + 0.16, g0 + 1.52, z + 0.16, { c: '#c4b698', s: 'concrete' }, 0.025); block(x - 0.2, g0 - 0.5, z - 0.2, x + 0.2, 1.2, z + 0.2, 'pillar'); }
/** Hungarian garden fence of a well-kept street: stone plinth, rendered pillars, arched bays of glazed oak boards */
function manor(x0, z0, x1, z1) {
  const b = garden.to(), ax = x1 !== x0, L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.6)), at2 = (t) => (ax ? [x0 + (x1 - x0) * t, z0] : [x0, z0 + (z1 - z0) * t]), bx = (u0, y0, w0, u1, y1, w1, c) => (ax ? b.boxMM(x0 + u0, y0, z0 + w0, x0 + u1, y1, z0 + w1, c) : b.boxMM(x0 + w0, y0, z0 + u0, x0 + w1, y1, z0 + u1, c));
  for (let i = 0; i <= n; i++) pillar(...at2(i / n));
  for (let i = 0; i < n; i++) { const a = (L * i) / n + 0.18, c = (L * (i + 1)) / n - 0.18, g0 = at(...at2((i + 0.5) / n)), k = Math.floor((c - a - 0.04) / 0.142), g = (c - a - k * 0.12) / (k + 1), y = g0 + 0.42; { const B = garden.to('ashlar'), k = { c: '#cbbd9f', s: 'concrete' }; ax ? B.boxMM(x0 + a, g0 - 0.6, z0 - 0.13, x0 + c, g0 + 0.33, z0 + 0.13, k) : B.boxMM(x0 - 0.13, g0 - 0.6, z0 + a, x0 + 0.13, g0 + 0.33, z0 + c, k); } bx(a, g0 + 0.33, -0.16, c, g0 + 0.38, 0.16, { c: '#c4b698', s: 'concrete' });
    for (const h of [0.14, 0.52]) bx(a, y + h, -0.05, c, y + h + 0.075, -0.014, OAK(2)); for (let j = 0; j < k; j++) { const u = a + g + j * (0.12 + g), t = (j + 0.5) / k; bx(u, y, -0.014, u + 0.12, y + 0.68 + 0.15 * Math.sin(t * Math.PI), 0.014, OAK(j + i)); } }
  if (ax) block(x0, SNOW - 0.5, z0 - 0.16, x1, 1.2, z0 + 0.16, 'fence'); else block(x0 - 0.16, SNOW - 0.5, z0, x0 + 0.16, 1.2, z1, 'fence');
}
/** the double drive gate, both leaves standing open along the drive */
function driveGate() {
  const b = garden.to(); for (const [x, s2] of [[5.72, 1], [9.86, -1]]) { const n = 16, L = 2.3; for (let i = 0; i < n; i++) { const z = 12.1 - i * (L / n); b.boxMM(x - 0.014, SNOW + 0.16, z - L / n + 0.018, x + 0.014, SNOW + 1.08 + 0.26 * Math.sin((((i + 0.5) / n) * Math.PI) / 2), z, OAK(i)); } for (const y of [0.32, 0.88]) { b.boxMM(x + (s2 > 0 ? 0.014 : -0.055), SNOW + y, 12.1 - L, x + (s2 > 0 ? 0.055 : -0.014), SNOW + y + 0.08, 12.1, OAK(1)); b.boxMM(x - s2 * 0.017 - 0.004, SNOW + y + 0.02, 11.5, x - s2 * 0.017 + 0.004, SNOW + y + 0.06, 12.13, MT('#26282b')); } block(x - 0.06, SNOW - 0.3, 12.1 - L, x + 0.06, 1, 12.15, 'gate-leaf'); }
}
/** drift planting: long tapering sweeps of one species that slide into one another, tall at the back, low in front.
 *  line = [[x, z], ...] centre line, w = greatest width, d = plant spacing */
function drift(sp, line, w, d, h, r, o = {}, solid = false) {
  const c = new THREE.CatmullRomCurve3(line.map(([x, z]) => new THREE.Vector3(x, 0, z))), L = c.getLength(), R = mulberry(Math.round(Math.abs(line[0][0] * 13 + line[0][1] * 7 + h * 100)) + 3), n = Math.max(2, Math.round(L / (d * 0.87)));
  for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPointAt(t), T = c.getTangentAt(t), wide = w * Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.9)) ** 0.7, m = Math.max(1, Math.round(wide / d)); for (let j = 0; j < m; j++) { const u = ((j + 0.5 + (i % 2 ? 0.25 : -0.25)) / m - 0.5) * wide + (R() - 0.5) * d * 0.35, v = (R() - 0.5) * d * 0.4, x = p.x - T.z * u + T.x * v, z = p.z + T.x * u + T.z * v; plant(sp, x, z, h * (0.85 + 0.3 * R()), r, { seed: 1 + (o.seed || 0), ...o }); if (solid) blockAt(x, z, r * 1.1, r * 1.1, 0, SNOW, SNOW + h, 'shrub'); } }
}
function driftBeds() {
  const dry = { params: { season: 'winter', health: 'dead' } }, G = (l, w, h = 0.95, d = 0.5) => drift('fountainGrass', l, w, d, h, 0.5, dry), low = (l, w) => drift('dwarfFountainGrass', l, w, 0.36, 0.5, 0.34, dry), sedge = (l, w) => drift('sedge', l, w, 0.32, 0.34, 0.28, dry), hyd = (l, w) => drift('ornamentalGrass', l, w, 0.42, 0.75, 0.35, dry), red = (l, w) => drift('bush', l, w, 0.7, 1.25, 0.5, { params: { season: 'winter', barkColor: new THREE.Color(1.5, 0.16, 0.1), health: 'dead' } }, true), holly = (l, w) => drift('dwarfHolly', l, w, 0.75, 0.7, 0.45, {}, true), nand = (l, w) => drift('nandina', l, w, 0.6, 0.95, 0.4, {}, true);
  // along the side street: tall layer at the fence, middle, low edge towards the lawn
  G([[10.5, -5.4], [10.35, -7.2], [10.55, -9.4]], 0.7); red([[10.55, -9.0], [10.35, -10.8], [10.55, -13]], 0.8); G([[10.5, -12.7], [10.3, -14.4], [10.55, -16.4]], 0.75);
  nand([[9.7, -6.6], [9.45, -8.2], [9.75, -10.2]], 0.7); hyd([[9.7, -9.8], [9.4, -11.4], [9.75, -13]], 0.9); holly([[9.75, -12.8], [9.45, -14.2], [9.7, -15.8]], 0.7);
  low([[9.0, -5.8], [8.7, -7.6]], 0.7); sedge([[9.0, -9.9], [8.65, -11.4], [8.95, -13]], 0.8); low([[8.95, -12.8], [8.6, -14.4], [8.9, -16]], 0.7);
  // round the pond: a crescent open towards the house
  G([[0.0, -13.2], [0.5, -15.0], [2.3, -16.1], [4.0, -16.2]], 0.8, 1.05); red([[4.4, -16.2], [6.0, -15.9], [7.1, -14.9]], 0.7); G([[7.3, -14.7], [7.75, -13.0], [7.3, -11.3]], 0.75); sedge([[1.0, -14.6], [2.2, -15.35], [4.2, -15.5]], 0.45); low([[6.0, -15.1], [6.95, -13.9], [7.0, -12.6]], 0.5); hyd([[7.0, -11.6], [6.2, -10.7], [4.9, -10.35]], 0.6);
  // behind the front fence
  G([[-7.4, 11.75], [-6.0, 11.55], [-4.6, 11.75]], 0.6, 0.85); hyd([[-5.4, 11.2], [-4.2, 11.35], [-3.0, 11.6]], 0.6); low([[-3.6, 11.75], [-2.6, 11.5], [-1.6, 11.7]], 0.6); sedge([[-7.0, 10.95], [-6.0, 10.8], [-5.2, 10.9]], 0.45); low([[1.0, 11.75], [2.0, 11.5], [3.3, 11.75]], 0.6); hyd([[2.9, 11.3], [4.0, 11.4], [5.1, 11.75]], 0.5);
  // foot of the thuja hedge
  holly([[-7.4, -20.1], [-5.6, -19.8], [-3.8, -20.2]], 0.8); G([[-4.2, -20.0], [-2.4, -19.6], [-0.4, -20.1]], 0.8); nand([[-0.8, -20.1], [0.9, -19.7], [2.6, -20.2]], 0.7); low([[2.2, -20.0], [3.6, -19.7], [5.2, -20.2]], 0.7);
}
/** the corner: street-name post, side street towards the forest */
function corner() {
  const b = garden.to(), g0 = SNOW, st = { c: '#9b9080', s: 'concrete' }, cp = { c: '#c4b698', s: 'concrete' }; // rendered wall round the corner, stone foot, coping; the plates sit on it
  for (const [x0, z0, x1, z1] of [[10.0, 12.17, 11.38, 12.53], [11.02, 11.0, 11.38, 12.17]]) { garden.to('ashlar').boxMM(x0 - 0.02, g0 - 0.5, z0 - 0.02, x1 + 0.02, g0 + 0.42, z1 + 0.02, { c: '#cbbd9f', s: 'concrete' }); b.boxMM(x0, g0 + 0.42, z0, x1, g0 + 1.46, z1, PL('#ead9b0')); b.cbox(x0 - 0.06, g0 + 1.46, z0 - 0.06, x1 + 0.06, g0 + 1.54, z1 + 0.06, cp, 0.02); block(x0, SNOW - 0.5, z0, x1, 1.2, z1, 'corner-wall'); }
  const plate = (t, w, h) => picture(w, h, (c, W0, H0) => { c.fillStyle = '#f6f2e6'; c.fillRect(0, 0, W0, H0); c.strokeStyle = '#1f3f6b'; c.lineWidth = H0 * 0.045; c.strokeRect(H0 * 0.07, H0 * 0.07, W0 - H0 * 0.14, H0 * 0.86); c.fillStyle = '#16294a'; c.textAlign = 'center'; c.textBaseline = 'middle'; let f = H0 * 0.52; do { c.font = `bold ${f}px sans-serif`; f -= 2; } while (c.measureText(t).width > W0 - H0 * 0.6); c.fillText(t, W0 / 2, H0 * 0.53); }, 1024, 0.12);
  const p = plate('Gesztenye utca', 1.1, 0.27), q = plate('Erdő köz', 0.9, 0.27); p.position.set(10.69, g0 + 1.02, 12.546); q.position.set(11.396, g0 + 1.02, 11.74); q.rotation.y = Math.PI / 2; garden.objects.push(p, q); b.boxMM(10.13, g0 + 0.875, 12.53, 11.25, g0 + 1.165, 12.543, MT('#1f3f6b')); b.boxMM(11.38, g0 + 0.875, 11.28, 11.393, g0 + 1.165, 12.2, MT('#1f3f6b'));
}
/** shrubs, winter trees and dry grasses (the evergreens are planted in trees()) */
function planting() {
  const berry = (x, z, h, r, s) => plant('yauponHolly', x, z, h, r, { seed: s }), ball = (x, z, h, s) => plant('boxwoodLarge', x, z, h, h * 0.62, { seed: s }), bare = (x, z, h, r, s) => { plant('shadeTree', x, z, h, r, { seed: s, params: { season: 'winter' } }); block(x - 0.18, -2, z - 0.18, x + 0.18, 3, z + 0.18, 'tree'); };
  for (const [x, h, s] of [[-4.9, 0.95, 1], [-3.7, 0.75, 2], [-2.5, 0.9, 3], [1.75, 0.85, 1], [2.9, 0.7, 2], [4.2, 0.95, 3]]) { ball(x, 6.45, h, s); blockAt(x, 6.45, h * 0.8, h * 0.8, 0, SNOW, SNOW + h, 'shrub'); }
  berry(-7.1, 10.9, 1.7, 0.8, 4); berry(10.4, -4.2, 1.9, 0.75, 4); berry(2.9, -8.2, 1.2, 0.6, 5); berry(-7.2, -9.2, 1.7, 0.75, 4); for (const [x, z] of [[-7.1, 10.9], [10.4, -4.2], [2.9, -8.2], [-7.2, -9.2]]) blockAt(x, z, 0.8, 0.8, 0, SNOW, SNOW + 1.2, 'shrub');
  driftBeds();
  bare(23.4, -3.5, 7.5, 4.4, 2); bare(5.8, 25.6, 6.5, 3.4, 3); bare(-9.9, 26.5, 7.5, 4.2, 2); bare(-10.4, -11, 7, 4, 3);
}
const POLES = [-36, -18.6, 4.8, 21.7, 36], PZ = 14.05, PH = 9.0;
/** service drops: from the nearest pole to a bracket under the eaves of every house, ours included: [pole end, house end] */
const drops = () => [{ x: 0, front: ZF + 0.05, w: 2 * HX, y: roofY(HX - 0.35) - 0.6 }, ...HOUSES.map((h) => ({ ...h, y: Math.min(h.eave, 8.9) - 0.75 }))].map((h) => {
  const f = h.face ?? 1, ends = [-1, 1].map((s) => h.x + s * (h.w / 2 - 0.36)); let best = null; for (const p of POLES) for (const e of ends) if (!best || Math.abs(p - e) < best[2]) best = [p, e, Math.abs(p - e)];
  return [[best[0], SNOW + PH - 0.75, PZ + (f > 0 ? -0.16 : 0.16)], [best[1], h.y, h.front + f * 0.32], f]; });
/** overhead line: ribbed concrete poles, four wires on porcelain insulators, one cable to each house */
function powerLine() {
  const b = garden.to(), S = garden.to('snow'), w = new PartBuilder(), co = { c: '#a9a69d', s: 'concrete' }, st = MT('#59605f'), por = { c: '#e9e4d6', s: 'plain' }, off = [-0.62, -0.24, 0.24, 0.62], top = SNOW + PH;
  const wire = (p, q, sag, r, col, n) => { let o = p; for (let i = 1; i <= n; i++) { const t = i / n, c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t]; w.limb(o, c, r, r, col, 3); o = c; } };
  for (const x of POLES) {
    const y = at(x, PZ) - 0.3; for (const s of [-1, 1]) b.limb([x, y, PZ + s * 0.17], [x, top, PZ + s * 0.075], 0.085, 0.06, co, 4); // two legs, tied by ribs
    for (let k = 0; k < 13; k++) { const t = (k + 0.6) / 13.2, z = 0.17 + (0.075 - 0.17) * t, yy = y + (top - y) * t; b.boxMM(x - 0.045, yy - 0.05, PZ - z, x + 0.045, yy + 0.05, PZ + z, co); }
    b.boxMM(x - 0.07, top - 0.02, PZ - 0.15, x + 0.07, top + 0.05, PZ + 0.15, co); S.boxMM(x - 0.07, top + 0.05, PZ - 0.15, x + 0.07, top + 0.12, PZ + 0.15, WHITE);
    b.boxMM(x + 0.06, top - 0.36, PZ - 0.72, x + 0.12, top - 0.28, PZ + 0.72, st); for (const o of off) { b.cyl(0.012, 0.012, top - 0.28, top - 0.2, x + 0.09, PZ + o, st, 5); b.cyl(0.028, 0.045, top - 0.22, top - 0.1, x + 0.09, PZ + o, por, 7); }
    b.boxMM(x - 0.075, SNOW + 1.7, PZ + 0.17, x + 0.075, SNOW + 1.9, PZ + 0.18, { c: '#e8c23a', s: 'plain' }); block(x - 0.17, -2, PZ - 0.26, x + 0.17, 5, PZ + 0.26, 'pole');
  }
  const run = [-62, ...POLES, 62]; for (let i = 0; i < run.length - 1; i++) for (const o of off) wire([run[i] + 0.09, top - 0.12, PZ + o], [run[i + 1] + 0.09, top - 0.12, PZ + o], 0.32, 0.011, '#3c4244', 9);
  for (const [p, q, f] of drops()) { wire(p, q, 0.28, 0.016, '#1b1d1f', 10); b.boxMM(q[0] - 0.02, q[1] - 0.02, Math.min(q[2], q[2] - f * 0.34), q[0] + 0.02, q[1] + 0.02, Math.max(q[2], q[2] - f * 0.34), st); b.cyl(0.025, 0.035, q[1] - 0.05, q[1] + 0.06, q[0], q[2], por, 7); b.limb([q[0], q[1], q[2] - f * 0.1], [q[0], q[1] - 0.3, q[2] - f * 0.27], 0.014, 0.014, '#1b1d1f', 4); }
  extras.wires = w.build(M.world, { dropFloorFaces: false }); garden.objects.push(extras.wires);
}
/** the verge between the carriageway and the fences: an avenue of bare chestnuts with snowy shrubs between them */
function avenue() {
  const lamps = [[-29, 13.35], [-11.5, 13.35], [3.4, 13.35], [20.2, 13.1], [-20, 21.1], [10.5, 21.1]], R = mulberry(21), gates = [...PATHS.map((p) => [p[0] - 0.5, p[2] + 0.5, p[1] < 15]), [-30, -25, true], [37, 42.5, false], [-1.6, 1.8, true], [5.4, 19.8, true], [-2, 1, false], [13, 19, false]]; // stay clear: gates, drives, the crossing
  const segD = (x, z, [a, , c], [p, , q]) => { const t = Math.max(0, Math.min(1, ((x - a) * (p - a) + (z - c) * (q - c)) / ((p - a) ** 2 + (q - c) ** 2))); return Math.hypot(x - a - t * (p - a), z - c - t * (q - c)); };
  const free = (x, near, w) => !POLES.some((p) => near && Math.abs(p - x) < w + 0.5) && !gates.some((g) => g[2] === near && x + w > g[0] && x - w < g[1]) && !lamps.some((l) => (l[1] < 15) === near && Math.abs(l[0] - x) < w + 0.7);
  for (const near of [true, false]) {
    const z = near ? 14.05 : 20.35, trees = near ? [-39.5, -32, -22.6, -14.6, -7.4, 24.6, 31.4, 38.6] : [-41, -31.5, -23.6, -15.2, -7.2, 6.4, 22.6, 29.6];
    for (const x of trees) { if (!free(x, near, 0.4) || drops().some(([a, b]) => segD(x, z, a, b) < 1.7)) continue; const h = 5.9 + 1.0 * R(); // pruned below the wires
      plant('shadeTree', x, z, h, 2.6 + 0.4 * R(), { seed: 2 + Math.floor(R() * 2), params: { season: 'winter' } }); block(x - 0.18, -2, z - 0.18, x + 0.18, 3, z + 0.18, 'tree'); }
    for (let x = -43; x < 43; x += 0.72 + 0.4 * R()) { const k = R(), zz = z + (R() - 0.5) * 0.5, r = 0.4 + 0.2 * R(); if (Math.sin(x * 0.55 + (near ? 0 : 2)) < -0.8 || !free(x, near, r + 0.15) || trees.some((t) => Math.abs(t - x) < r + 0.35)) continue; // groups, not a hedge
      const sp = k < 0.45 ? 'boxwoodLarge' : k < 0.7 ? 'dwarfHolly' : 'yauponHolly', h = sp === 'yauponHolly' ? 1.15 + 0.3 * R() : 0.6 + 0.3 * R(); plant(sp, x, zz, h, r, { seed: 1 + Math.floor(R() * 3) }); blockAt(x, zz, r * 1.2, r * 1.2, 0, SNOW, SNOW + h, 'shrub'); }
  }
}
export function blueprint(c, w, h) {
  c.fillStyle = '#1f4a80'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = 1; for (let i = 0; i < 40; i++) { c.beginPath(); c.moveTo((i * w) / 40, 0); c.lineTo((i * w) / 40, h); c.moveTo(0, (i * w) / 40); c.lineTo(w, (i * w) / 40); c.stroke(); }
  c.strokeStyle = '#eaf2ff'; c.fillStyle = '#eaf2ff'; c.lineWidth = 4; c.textAlign = 'center'; const x0 = w * 0.16, x1 = w * 0.84, lv = [[0.8, 0.93, 'PINCE'], [0.62, 0.8, 'FÖLDSZINT'], [0.46, 0.62, 'EMELET']];
  for (const [a, b, t] of lv) { c.strokeRect(x0, h * a, x1 - x0, h * (b - a)); c.font = `${h * 0.032}px sans-serif`; c.fillText(t, w * 0.08, h * ((a + b) / 2)); } const rooms = [['Műhely', 'Spájz'], ['Nappali', 'Előszoba', 'Dolgozó'], ['Bence', 'Folyosó', 'Szülők']]; rooms.forEach((r, k) => { const [a, b] = lv[k]; r.forEach((t, i) => { const p = x0 + ((x1 - x0) * i) / r.length, q = x0 + ((x1 - x0) * (i + 1)) / r.length; c.lineWidth = 2; if (i) { c.beginPath(); c.moveTo(p, h * a); c.lineTo(p, h * b); c.stroke(); } c.font = `${h * 0.034}px sans-serif`; c.fillText(t, (p + q) / 2, h * ((a + b) / 2) + 8); }); });
  c.lineWidth = 4; c.beginPath(); c.moveTo(x0 - 30, h * 0.46); c.lineTo(w / 2, h * 0.1); c.lineTo(x1 + 30, h * 0.46); c.closePath(); c.stroke(); c.font = `${h * 0.032}px sans-serif`; c.fillText('PADLÁS', w * 0.5, h * 0.44);
  c.strokeStyle = '#ff3b2f'; c.lineWidth = 16; c.beginPath(); c.moveTo(w * 0.46, h * 0.25); c.lineTo(w * 0.54, h * 0.36); c.moveTo(w * 0.54, h * 0.25); c.lineTo(w * 0.46, h * 0.36); c.stroke(); c.font = `bold ${h * 0.036}px sans-serif`; c.textAlign = 'left'; c.fillText('Gesztenye utca 14.', w * 0.03, h * 0.07); c.font = `italic ${h * 0.04}px cursive`; c.fillText('Nagyapa', w * 0.85, h * 0.985); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
}
export function buildOutside() { terrain(); entrance(); terrace(); fairy(); fences(); backGarden(); trees(); planting(); avenue(); powerLine(); neighbours(); van(); }
