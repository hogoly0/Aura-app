// Shared kit of the "Andrássy út 63." world: fast geometry builder, one patterned city material, room lamps, picture atlas, collision.
import * as THREE from '../../../vendor/three.module.js';
import { PartBuilder, makeMaterials, patchSurfaceMaterial, resolveSurface, SURF } from '../../engine/parts.js';
import { PROPS } from '../../engine/props.js';
import { HOMES } from './homes.js';
export { THREE, PartBuilder, PROPS };

// ------------------------------------------------------------------ measures (metres)
// x runs along the avenue from the Oktogon (-) to the Kodály körönd (+); our facade is z = 0 and faces +z (odd side).
export const Y = [0, 4.8, 9.0, 13.95], CEIL = [4.4, 8.6, 12.7, 17.0], EAVES = 13.3;   // floors and ceilings of our house
Object.assign(Y, { v0: 0, v1: 4.8, v2: 9.3 }); Object.assign(CEIL, { v0: 4.4, v1: 8.9, v2: 13.1 }); // the villa in no. 65: storeys v0, v1, v2
for (const h of HOMES) h.keys.forEach((k, i) => { Y[k] = h.Y[i]; CEIL[k] = h.CEIL[i]; });
export const HX = 12.6, ZB = -12;                                        // half width of the house, back wall of the front wing
export const ROAD = -0.14, OPP = 45.2;                                   // carriageway level, opposite building line
export const X0 = -150, XK = 215, RK = 42;                               // centre of the Oktogon, centre and radius of the körönd
export const GAPS = [[-68, -56], [34, 46], [134, 146]];                  // Eötvös / Csengery, Vörösmarty, Izabella utca
export const STREET = { per: 24, off: 3, rows: [12.15, 33.05], h: 5.3, x0: -94, x1: 172 }; // the row of lamp posts

// ------------------------------------------------------------------ patterns: painted by the shader, chosen per surface { m }
export const PAT = { parquet: 1, cement: 2, wallp: 3, ashlar: 4, render: 5, brick: 6, tiles: 7, rustic: 8, sgraf: 9, asphalt: 10, setts: 11, slabs: 12, granite: 13, slate: 14, keramit: 15, damask: 16, checker: 17, lawn: 18, runner: 19, metro: 20, boards: 21, terrazzo: 22, white: 23, marble: 24, sprig: 25, gingham: 26, sakk: 27 };
const _k = (x) => Math.round(x * 2000);
/** fibre direction of a wooden part: its longest axis */
function grainOf(p, n) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i += 3) for (let k = 0; k < 3; k++) { const v = p[i + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
  const c = [0, 1, 2].map((k) => (lo[k] + hi[k]) / 2), d = [0, 1, 2].map((k) => hi[k] - lo[k]), sd = Math.abs(Math.sin(c[0] * 12.9 + c[1] * 78.2 + c[2] * 37.7 + d[0] * 9.1) * 43758.5) % 1, seed = Math.round(sd * 254 - 127); let box = true;
  for (let i = 0; box && i < n; i += 3) for (let k = 0; k < 3; k++) if (Math.min(p[i + k] - lo[k], hi[k] - p[i + k]) > 0.021) { box = false; break; }
  if (box) { const k = d.indexOf(Math.max(...d)); return [k === 0 ? 127 : 0, k === 1 ? 127 : 0, k === 2 ? 127 : 0, seed]; }
  let m = [0, 0, 0], q = 0; const C = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < n; i += 3, q++) for (let k = 0; k < 3; k++) m[k] += p[i + k]; m = m.map((v) => v / q);
  for (let i = 0; i < n; i += 3) { const x = p[i] - m[0], y = p[i + 1] - m[1], z = p[i + 2] - m[2]; C[0] += x * x; C[1] += y * y; C[2] += z * z; C[3] += x * y; C[4] += x * z; C[5] += y * z; }
  let a = [d[0] + 0.01, d[1] + 0.013, d[2] + 0.017]; if (C[3] < 0) a[1] *= -1; if (C[4] < 0) a[2] *= -1; for (let i = 0; i < 20; i++) { const b = [C[0] * a[0] + C[3] * a[1] + C[4] * a[2], C[3] * a[0] + C[1] * a[1] + C[5] * a[2], C[4] * a[0] + C[5] * a[1] + C[2] * a[2]], L = Math.hypot(...b) || 1; a = b.map((v) => v / L); }
  return [...a.map((v) => Math.round(v * 127)), seed];
}

// ------------------------------------------------------------------ Geo: triangles straight into typed arrays (compact: 27 bytes per vertex)
const colCache = new Map(), _c = new THREE.Color();
export function paint(col) { // -> [r, g, b (linear, 16 bit), surface id, pattern id]
  const key = typeof col === 'object' ? `${col.c}|${col.s}|${col.m}` : col; let v = colCache.get(key); if (v) return v;
  const [hex, sf] = resolveSurface(col); _c.set(hex); v = [_c.r * 65535, _c.g * 65535, _c.b * 65535, sf, PAT[col.m] || 0]; if (col.m && !PAT[col.m]) throw new Error('unknown pattern ' + col.m); colCache.set(key, v); return v;
}
export const at = (x = 0, y = 0, z = 0, r = 0) => ({ x, y, z, c: Math.cos(r), s: Math.sin(r) });
const ID = at();
/** surfaces whose edges get worn: wood, concrete / stone, metal, travertine. The bits sit above the surface id (id + 32 * bits) */
const WORN = new Set([SURF.wood, SURF.concrete, SURF.metal, SURF.travertine]);
export class Geo {
  constructor(smooth = false) { this.n = 0; this.cap = 0; this.smooth = smooth; this.T = ID; this.grow(1024); }
  grow(need) {
    if (this.n + need <= this.cap) return; const cap = Math.max(Math.ceil(this.cap * (this.cap > 50000 ? 1.3 : 2)), this.n + need), old = this.a; this.cap = cap;
    this.a = { p: new Float32Array(cap * 3), n: new Int8Array(cap * 4), c: new Uint16Array(cap * 3), s: new Uint8Array(cap), g: new Int8Array(cap * 4) }; if (old) for (const k in old) this.a[k].set(old[k]);
  }
  /** set the frame of the following parts: local x right, y up, z out of the wall */
  frame(T) { this.T = T || ID; return this; }
  v(x, y, z, nx, ny, nz, C, g) { const { a, T } = this, i = this.n++; a.p[i * 3] = T.x + x * T.c + z * T.s; a.p[i * 3 + 1] = T.y + y; a.p[i * 3 + 2] = T.z - x * T.s + z * T.c; a.n[i * 4] = Math.round((nx * T.c + nz * T.s) * 127); a.n[i * 4 + 1] = Math.round(ny * 127); a.n[i * 4 + 2] = Math.round((-nx * T.s + nz * T.c) * 127); a.c[i * 3] = C[0]; a.c[i * 3 + 1] = C[1]; a.c[i * 3 + 2] = C[2]; a.s[i] = C[3]; if (C[3] === 1 && g) { a.g[i * 4] = Math.round((g[0] * T.c + g[2] * T.s) * 127); a.g[i * 4 + 1] = Math.round(g[1] * 127); a.g[i * 4 + 2] = Math.round((-g[0] * T.s + g[2] * T.c) * 127); a.g[i * 4 + 3] = g[3]; } else a.g[i * 4] = C[4]; }
  /** quad a b c d, counter-clockwise from outside; e = worn edges (bits: 1 ab, 2 bc, 4 cd, 8 da), see WEAR */
  quad(a, b, c, d, col, g, e = 0) {
    const C = paint(col), ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz); if (L < 1e-9) return this; nx /= L; ny /= L; nz /= L;
    if (C[3] === 1 && !g) g = Math.abs(ny) > 0.7 ? [1, 0, 0, 20] : [0, 1, 0, 20];
    this.grow(6); for (const p of [a, b, c, a, c, d]) this.v(p[0], p[1], p[2], nx, ny, nz, C, g);
    if (e && WORN.has(C[3])) { const s = this.a.s, n = this.n, u = ((e & 2) >> 1 | (e & 1) << 2) * 32, w = ((e & 4) >> 2 | (e & 8) >> 2) * 32; s[n - 6] += u; s[n - 5] += u; s[n - 4] += u; s[n - 3] += w; s[n - 2] += w; s[n - 1] += w; } return this;
  }
  tri(a, b, c, col) { const C = paint(col), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz); if (L < 1e-9) return this; this.grow(3); for (const p of [a, b, c]) this.v(p[0], p[1], p[2], nx / L, ny / L, nz / L, C, [0, 1, 0, 9]); return this; }
  /** box by corners; hide = faces to leave out: l r (-x +x), b t, k f (-z +z) */
  box(x0, y0, z0, x1, y1, z1, col, hide = '') {
    if (x1 <= x0 || y1 <= y0 || z1 <= z0) throw new Error(`degenerate box ${[x0, y0, z0, x1, y1, z1].map((v) => v.toFixed(3))}`);
    let g; if (paint(col)[3] === 1) { const X = x1 - x0, H = y1 - y0, Z = z1 - z0, m = Math.max(X, H, Z); g = [m === X ? 1 : 0, m === H && m !== X ? 1 : 0, m === Z && m !== X && m !== H ? 1 : 0, Math.round(((Math.sin(x0 * 12.9 + y0 * 78.2 + z0 * 37.7) * 43758.5) % 1) * 127)]; }
    const E = (n) => { let e = 0; for (let i = 0; i < 4; i++) if (!hide.includes(n[i])) e |= 1 << i; return e; };
    if (!hide.includes('f')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, g, E('brtl'));
    if (!hide.includes('k')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, g, E('bltr'));
    if (!hide.includes('l')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, g, E('bftk'));
    if (!hide.includes('r')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, g, E('bktf'));
    if (!hide.includes('t')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col, g, E('frkl'));
    if (!hide.includes('b')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col, g, E('krfl'));
    return this;
  }
  /** moulding: profile [[out, y], ...] from bottom to top, drawn from x0 to x1 in front of the wall z = 0; caps close the ends */
  mould(prof, x0, x1, col, z = 0, caps = true) {
    for (let i = 0; i < prof.length - 1; i++) { const [a, b] = prof[i], [c, d] = prof[i + 1]; this.quad([x0, b, z + a], [x1, b, z + a], [x1, d, z + c], [x0, d, z + c], col); }
    if (caps) for (let i = 0; i < prof.length - 1; i++) { const [a, b] = prof[i], [c, d] = prof[i + 1]; if (Math.abs(d - b) < 1e-6) continue; this.quad([x0, b, z], [x0, b, z + a], [x0, d, z + c], [x0, d, z], col); this.quad([x1, b, z + a], [x1, b, z], [x1, d, z], [x1, d, z + c], col); } return this;
  }
  /** surface of revolution round the vertical through (x, z): profile [[r, y], ...] from bottom to top; a0..a1 = part of the circle */
  lathe(prof, x, z, col, seg = 8, a0 = 0, a1 = Math.PI * 2) {
    const C = paint(col), g = [0, 1, 0, 40]; for (let i = 0; i < prof.length - 1; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], L = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / L, ny = -(r1 - r0) / L;
      for (let j = 0; j < seg; j++) { const u = a0 + ((a1 - a0) * j) / seg, w = a0 + ((a1 - a0) * (j + 1)) / seg, P = (r, y, t) => [x + Math.cos(t) * r, y, z - Math.sin(t) * r], q = [[r0, y0, u], [r0, y0, w], [r1, y1, w], [r1, y1, u]], m = (u + w) / 2; this.grow(6);
        for (const k of [0, 1, 2, 0, 2, 3]) { const [r, y, t] = q[k]; if (Math.abs(r) < 1e-6 && (k === 0 || k === 1) && r1 < 1e-6) continue; const e = this.smooth ? t : m, p = P(r, y, t); this.v(p[0], p[1], p[2], Math.cos(e) * nr, ny, -Math.sin(e) * nr, C, g); } } } return this;
  }
  cyl(x, z, r0, r1, y0, y1, col, seg = 8, caps = '') { this.lathe([...(caps.includes('b') ? [[0, y0]] : []), [r0, y0], [r1, y1], ...(caps.includes('t') ? [[0, y1]] : [])], x, z, col, seg); return this; }
  /** round bar between two points */
  tube(p, q, r0, r1, col, seg = 6) {
    const C = paint(col), d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d) || 1; for (let i = 0; i < 3; i++) d[i] /= L; const up = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; let u = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]; const l = Math.hypot(...u); u = u.map((v) => v / l); const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], g = [...d, 30];
    this.grow(seg * 6); for (let j = 0; j < seg; j++) { const N = (t) => [0, 1, 2].map((k) => u[k] * Math.cos(t) + w[k] * Math.sin(t)), a = (j / seg) * 6.28319, b = ((j + 1) / seg) * 6.28319, na = N(a), nb = N(b), nm = N((a + b) / 2), A = [[p, r0, na], [p, r0, nb], [q, r1, nb], [q, r1, na]]; for (const k of [0, 1, 2, 0, 2, 3]) { const [o, r, n] = A[k], e = this.smooth ? n : nm; this.v(o[0] + n[0] * r, o[1] + n[1] * r, o[2] + n[2] * r, e[0], e[1], e[2], C, g); } } return this;
  }
  /** smooth bar through many points */
  path(pts, r, col, seg = 5) { for (let i = 0; i < pts.length - 1; i++) this.tube(pts[i], pts[i + 1], r, r, col, seg); return this; }
  /** take over the parts of an engine PartBuilder layer, moved by matrix m */
  take(list, m) {
    const nm = new THREE.Matrix3().getNormalMatrix(m).elements, e = m.elements; for (const q of list) { const P = q.attributes.position.array, N = q.attributes.normal.array, K = q.attributes.color.array, S = q.attributes.surf?.array, n = P.length / 3; this.grow(n); const { a } = this, i0 = this.n;
      for (let i = 0; i < n; i++) { const o = i0 + i, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2]; for (let k = 0; k < 3; k++) { a.p[o * 3 + k] = e[k] * x + e[4 + k] * y + e[8 + k] * z + e[12 + k]; a.n[o * 4 + k] = Math.max(-127, Math.min(127, Math.round((nm[k] * nx + nm[3 + k] * ny + nm[6 + k] * nz) * 127))); a.c[o * 3 + k] = K[i * 3 + k] * 65535; } a.s[o] = S ? S[i] : 0; if (q.userData.m) a.g[o * 4] = q.userData.m; } if (S && WORN.has(S[0])) { const w = wornOf(P, N, n); if (w) for (let i = 0; i < n; i++) a.s[i0 + i] += 32 * w((i / 3) | 0); }
      if (S && S[0] === 1) { const g = grainOf(a.p.subarray(i0 * 3, (i0 + n) * 3), n * 3); for (let i = 0; i < n; i++) a.g.set(g, (i0 + i) * 4); } this.n += n; }
  }
  build() {
    const g = new THREE.BufferGeometry(), n = this.n, a = this.a, A = (name, arr, size, norm) => g.setAttribute(name, new THREE.BufferAttribute(arr.slice(0, n * size), size, norm));
    A('position', a.p, 3, false); A('normal', a.n, 4, true); A('color', a.c, 3, true); A('surf', a.s, 1, false); A('aGrain', a.g, 4, true); g.computeBoundingBox(); g.computeBoundingSphere(); this.a = null; return g;
  }
}
/**
 * Cushions that really lean: the first one touches the plane z = back (headboard, wall), stands on y = base, the next ones rest on it.
 * lean = angle from upright (rad); flip = the head is at +z. Every row: [x …], width, height, thickness, colour; sewn() = throw pillow with a seam.
 */
export function cushions(b, back, base, { lean = 0.3, flip = false } = {}) {
  let last = null; const S = Math.sin(lean), C = Math.cos(lean), set = (t, y0) => {
    const g = b.parts.soft.at(-1), p = g.attributes.position.array; let y = 9, z = 9; for (let i = 0; i < p.length; i += 3) { y = Math.min(y, p[i + 1]); z = Math.min(z, p[i + 2]); }
    const cy = (y0 ?? base) - 0.012 - y, cz = last ? last.z + ((last.t + t) * 0.47 - (cy - last.y) * S) / C : (flip ? -back : back) - z - 0.004; g.translate(0, cy, cz); if (flip) g.rotateY(Math.PI); return { y: cy, z: cz, t };
  };
  return { get b() { return b; }, set b(v) { b = v; },
    row(xs, w, h, t, col, y0) { let q; for (const x of xs) { b.pillow(x - w / 2, -t / 2, -h / 2, x + w / 2, t / 2, h / 2, col, { seg: [5, 1, 4], puff: 1.5, round: 0, tilt: Math.PI / 2 - lean }); q = set(t, y0); } last = q; return this; },
    sewn(list, y0) { let q; for (const [x, s, t, col, yaw = 0] of list) { b.throwPillow(x, 0, 0, s, t, col, { tilt: -lean, yaw }); q = set(t, y0); } last = q; return this; } };
}
/** worn edges of a part taken from a PartBuilder: boxes keep every edge, of a chamfered box the bevels wear. t = triangle -> bits of its real edges (bit k = opposite corner k), 7 = the whole bevel */
function wornOf(P, N, n) {
  if (n === 132) return (t) => (t < 12 ? 0 : 7); if (n > 36 || n % 6) return null;
  for (let i = 9; i < n * 3; i += 9) { const d = Math.abs(N[0] * N[i] + N[1] * N[i + 1] + N[2] * N[i + 2]); if (d > 0.02 && d < 0.98) return null; }
  for (let i = 0; i < n * 3; i += 18) for (let k = 0; k < 3; k++) if (Math.abs(P[i + 3 + k] - P[i + 9 + k]) > 1e-5 || Math.abs(P[i + 6 + k] - P[i + 15 + k]) > 1e-5) return null;
  return (t) => (t % 2 ? 5 : 6);
}
const LAYERS = ['solid', 'soft', 'glow', 'glass', 'sheer'];
/** everything that is drawn together: one Geo per material */
export class Batch {
  constructor(name, shadow = true) { this.name = name; this.g = {}; this.objects = []; this.shadow = shadow; this.T = at(); }
  to(k = 'solid') { return (this.g[k] ||= new Geo(k === 'soft' || k === 'paint')); }
  /** solid builder in a local frame */
  in(x, y, z, r = 0, k = 'solid') { return this.to(k).frame(at(x, y, z, r)); }
  place(spec, x, y, z, rot = 0, scale = 1) { // engine / fine prop
    const b = new PartBuilder(); spec.build(b); const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(scale, scale, scale)); for (const k of LAYERS) if (b.parts[k].length) this.to(k).take(b.parts[k], m); return spec;
  }
  build() {
    const G = new THREE.Group(); G.name = this.name; G.userData.tris = 0; for (const [k, q] of Object.entries(this.g)) { if (!q.n) continue; G.userData.tris += q.n / 3; const m = new THREE.Mesh(q.build(), M[k]); m.name = k; m.castShadow = this.shadow && (k === 'solid' || k === 'soft' || k === 'paint'); m.receiveShadow = k !== 'glow' && k !== 'glass'; if (k === 'glass' || k === 'sheer') m.renderOrder = 2; m.matrixAutoUpdate = false; G.add(m); }
    if (this.objects.length) G.add(...this.objects); return G;
  }
}
/** a loose, movable object (door leaf, lift cabin) from a building function (solid, glass, glow) */
export function loose(fn) { const b = new Batch('leaf'); fn(b); const g = b.build(); g.traverse((o) => { o.matrixAutoUpdate = true; }); return g; }

// ------------------------------------------------------------------ lamps: indoor lamps stay in their room
// A grid (10 cm, four storeys) says which room a wall point belongs to; the lamps of the rooms lie in a small texture.
// beyond the Oktogon (x < FAR) the grid is folded: its columns lie 40 m further east, where the square is
// rows 0-179 = houses on our side (z from -17.4), rows 180-359 = houses across the road (z from 44.8)
const GX = 1472, GR = 180, GZ = GR * 2, GX0 = -56.6, WX0 = GX0 - GX / 10, GZ0 = -17.4, GE = 44.8, FAR = -211.7, SHIFT = 40, RW = 11, MAXROOM = 250; export const MAXO = 10;
const gridData = new Uint8Array(GX * GZ * 8).fill(255), roomData = new Float32Array(RW * MAXROOM * 4);
const grid = new THREE.DataArrayTexture(gridData, GX, GZ, 8); grid.format = THREE.RedFormat; grid.type = THREE.UnsignedByteType; grid.minFilter = grid.magFilter = THREE.NearestFilter; grid.unpackAlignment = 1; grid.needsUpdate = true;
const roomTex = new THREE.DataTexture(roomData, RW, MAXROOM, THREE.RGBAFormat, THREE.FloatType); roomTex.needsUpdate = true;
const v3s = (n) => Array.from({ length: n }, () => new THREE.Vector3());
export const LIGHT = { tGrid: { value: grid }, tRoom: { value: roomTex }, uInEnv: { value: 0.3 }, uON: { value: 0 }, uOP: { value: v3s(MAXO) }, uOC: { value: v3s(MAXO) }, uLampC: { value: new THREE.Vector3() }, uClock: { value: 0 }, uDisco: { value: new THREE.Vector4() }, uDiscoR: { value: -1 } };
export function setRoom(i, rows) { rows.forEach((r, k) => roomData.set([r[0], r[1], r[2], 0], (i * RW + k) * 4)); roomTex.needsUpdate = true; }
/** rooms: { lvl: [storeys], r: [x0, z0, x1, z1] } */
export function bakeRooms(rooms) {
  const d = new Float32Array(GX * GZ * 8).fill(9); rooms.forEach((R, id) => { const [x0, z0, x1, z1] = R.r, west = x1 < GX0, xo = x1 < FAR ? WX0 - SHIFT : west ? WX0 : GX0, E = z0 > 30, zo = E ? GE - GR * 0.1 : GZ0, j0 = E ? GR : 0, j1 = E ? GZ : GR; const c = (v, o, n, k) => Math.max(0, Math.min(n, Math.floor((v - o) * 10) + k)); for (const l of R.lvls) for (let j = Math.max(j0, c(z0, zo, GZ, -3)); j < Math.min(j1, c(z1, zo, GZ, 4)); j++) for (let i = c(x0, xo, GX, -3); i < c(x1, xo, GX, 4); i++) { const x = xo + (i + 0.5) * 0.1, z = zo + (j + 0.5) * 0.1, e = Math.max(x0 - x, x - x1, z0 - z, z - z1, 0), k = ((l + (west ? 4 : 0)) * GZ + j) * GX + i; if (e < 0.21 && e < d[k]) { d[k] = e; gridData[k] = id; } } }); grid.needsUpdate = true;
}
export const ROOMGL = /* glsl */ `int roomAt(vec3 p) { if (p.y > 17.02 || p.y < -0.1) return 255; bool E = p.z > 30.0, west = p.x < ${GX0.toFixed(1)}, far = p.x < ${FAR.toFixed(1)}; if (!far && p.x < ${(FAR + SHIFT - 0.3).toFixed(1)}) return 255; vec3 t = ${HOMES.map((h) => `${h.even ? '' : '!'}E && p.x > ${h.x[0].toFixed(1)} && p.x < ${h.x[1].toFixed(1)} ? vec3(${h.cut.map((v) => v.toFixed(2)).join(', ')}) : `).join('')}vec3(4.6, p.x > 12.6 ? 9.1 : 8.8, 13.3); ivec3 c = ivec3(floor((p.x + (far ? ${SHIFT.toFixed(1)} : 0.0) - (west ? ${WX0.toFixed(1)} : ${GX0.toFixed(1)})) * 10.0), floor((p.z - (E ? ${GE.toFixed(1)} : ${GZ0.toFixed(1)})) * 10.0), p.y < t.x ? 0 : p.y < t.y ? 1 : p.y < t.z ? 2 : 3); if (c.x < 0 || c.y < 0 || c.x >= ${GX} || c.y >= ${GR}) return 255; if (E) c.y += ${GR}; if (west) c.z += 4; return int(texelFetch(tGrid, c, 0).r * 255.0 + 0.5); }
vec3 rowOf(int room, int k) { return texelFetch(tRoom, ivec2(k, room), 0).rgb; }`;
const PARS = /* glsl */ `
uniform highp sampler2DArray tGrid; uniform highp sampler2D tRoom; uniform float uInEnv; uniform int uON; uniform vec3 uOP[${MAXO}]; uniform vec3 uOC[${MAXO}]; uniform vec3 uLampC; uniform float uClock; uniform vec4 uDisco; uniform int uDiscoR;
float snH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float snN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(snH(i), snH(i + vec3(1,0,0)), f.x), mix(snH(i + vec3(0,1,0)), snH(i + vec3(1,1,0)), f.x), f.y), mix(mix(snH(i + vec3(0,0,1)), snH(i + vec3(1,0,1)), f.x), mix(snH(i + vec3(0,1,1)), snH(i + vec3(1,1,1)), f.x), f.y), f.z); }
float snH2(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
vec3 lampAt(vec3 P, vec3 N, vec3 L, vec3 col, float wrap) { vec3 d = L - P; float r2 = dot(d, d), nl = max((dot(N, d) / sqrt(r2 + 1e-4) + wrap) / (1.0 + wrap), 0.0); return col * nl / (1.0 + r2 * 0.32); }
/** the row of street lamps is periodic: only the two nearest of each side are looked at */
vec3 streetLamps(vec3 P, vec3 N, float wrap) { vec3 s = vec3(0.0); if (uLampC.x <= 0.0 || P.z < -16.0 || P.z > 62.0) return s; float k = floor((P.x - ${STREET.off.toFixed(1)}) / ${STREET.per.toFixed(1)});
  for (int i = 0; i < 2; i++) { float x = (k + float(i)) * ${STREET.per.toFixed(1)} + ${STREET.off.toFixed(1)}; if (x < ${STREET.x0.toFixed(1)} || x > ${STREET.x1.toFixed(1)}) continue; for (int j = 0; j < 2; j++) { vec3 L = vec3(x, ${STREET.h.toFixed(2)}, j == 0 ? ${STREET.rows[0].toFixed(2)} : ${STREET.rows[1].toFixed(2)}); vec3 d = L - P; float r2 = dot(d, d), nl = max((dot(N, d) / sqrt(r2 + 1e-4) + wrap) / (1.0 + wrap), 0.0); s += uLampC * nl / (1.0 + r2 * 0.075); } } return s; }
${ROOMGL}`;
const LAMPS = /* glsl */ `
#include <lights_fragment_end>
{ vec3 wN = normalize((vec4(normal, 0.0) * viewMatrix).xyz), lit = vec3(0.0); vec3 gNw = normalize(vLNrmW); int room = roomAt(vWPos + gNw * 0.04);
  if (room < 255) {
    vec3 a = max(vWPos - rowOf(room, 0), 0.0), b = max(rowOf(room, 1) - vWPos, 0.0), m = min(a, b);
    vec3 o = mix(vec3(0.66), vec3(1.0), smoothstep(vec3(0.0), vec3(0.6), m)); o = mix(o, vec3(1.0), smoothstep(0.5, 0.9, abs(wN))); float ao = o.x * o.y * o.z;
    vec3 wV = normalize(cameraPosition - vWPos); float a2 = max(material.roughness * material.roughness, 0.03); a2 *= a2; lit = rowOf(room, 2) * (0.75 + 0.25 * wN.y);
    for (int k = 0; k < 4; k++) { vec3 Lc = rowOf(room, 4 + k * 2); if (Lc.x <= 0.0) continue; vec3 Lp = rowOf(room, 3 + k * 2); lit += lampAt(vWPos, wN, Lp, Lc, 0.3);
      vec3 L0 = Lp - vWPos; float r2 = dot(L0, L0); L0 /= sqrt(r2 + 1e-4); vec3 Hh = normalize(L0 + wV); float nh = max(dot(wN, Hh), 0.0), q = nh * nh * (a2 - 1.0) + 1.0, vh = max(dot(wV, Hh), 0.0), nv = max(dot(wN, wV), 0.05), nl2 = max(dot(wN, L0), 0.0); vec3 Fr = material.specularColor + (1.0 - material.specularColor) * pow(1.0 - vh, 5.0);
      reflectedLight.directSpecular += Lc * Fr * min(a2 / (q * q) * nl2 / (4.0 * mix(nv * nl2, 1.0, 0.35)), 6.0) / (1.0 + r2 * 0.32); }
    if (room == uDiscoR && uDisco.w > 0.0) { vec3 d = vWPos - uDisco.xyz; float r = length(d); d /= r; float la = asin(clamp(d.y, -1.0, 1.0)) / 0.15, rw = floor(la), n = max(5.0, floor(41.9 * cos((rw + 0.5) * 0.15))), lo = (atan(d.z, d.x) / 6.28319 + uClock * 0.02) * n, ce = mod(floor(lo), n), h = snH(vec3(ce, rw, 3.0)); vec2 q = vec2(fract(lo) - 0.5, fract(la) - 0.5);
      lit += mix(vec3(1.0, 0.78, 0.5), vec3(1.0, 0.9, 0.74), step(0.75, h)) * smoothstep(0.17, 0.09, length(q)) * step(0.5, h) * uDisco.w * max(dot(wN, -d), 0.0) / (1.0 + r * r * 0.02); }
    lit *= ao; reflectedLight.indirectDiffuse *= uInEnv * ao; reflectedLight.indirectSpecular *= uInEnv * ao;
  } else {
    if (abs(vWPos.x) < 12.62 && vWPos.z < -11.95 && vWPos.z > -28.0) { float sk = clamp(0.74 + vWPos.y * 0.03, 0.0, 1.0); reflectedLight.indirectDiffuse *= sk; reflectedLight.indirectSpecular *= sk; } // the courtyard sees little sky
    else { float low = smoothstep(-0.2, 2.2, vWPos.y); reflectedLight.indirectDiffuse *= mix(0.86, 1.0, low); }
    lit = streetLamps(vWPos, wN, 0.25); for (int i = 0; i < ${MAXO}; i++) { if (i >= uON) break; vec3 d = uOP[i] - vWPos; float r2 = dot(d, d); lit += uOC[i] * max((dot(wN, d) / sqrt(r2 + 1e-4) + 0.25) / 1.25, 0.0) / (1.0 + r2 * 0.1); }
  }
  reflectedLight.directDiffuse += lit * diffuseColor.rgb;
}`;
// ------------------------------------------------------------------ the pattern shader
const WOOD = /* glsl */ `
if (sL == 1.0) { vec3 base = diffuse * vColor.rgb; float nat = smoothstep(0.26, 0.33, base.g / max(base.r, 1e-3)) * smoothstep(0.36, 0.5, (base.r - base.b) / max(base.r, 1e-3)) * step(base.g, base.r);
  vec3 g = dot(vGr.xyz, vGr.xyz) > 0.25 ? normalize(vGr.xyz) : vec3(0.0, 1.0, 0.0), uu = normalize(cross(g, abs(g.y) < 0.8 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), vv = cross(g, uu); float sd = vGr.w * 0.5 + 0.5, l = dot(vLPos, g) + sd * 9.0; vec2 q = vec2(dot(vLPos, uu), dot(vLPos, vv)), qq = q;
  vec2 h = floor(q / 0.6) * 0.6 + 0.3; q -= h; q += vec2(0.16 * (sd - 0.5), 0.07 + 0.1 * fract(sd * 7.3)); q += vec2(snN(vec3(l * 0.9, sd * 31.0, 1.0)) - 0.5, snN(vec3(l * 1.3, sd * 17.0, 5.0)) - 0.5) * 0.09 + (snN(vec3(qq * 9.0, l * 1.7)) - 0.5) * 0.022;
  float r = length(q) * mix(95.0, 135.0, fract(sd * 3.7)), fw = clamp(length(fP) * 130.0, 0.0, 1.0), f = fract(r), ring = smoothstep(0.15, 0.86, f) * (1.0 - smoothstep(0.9, 1.0, f)), yr = snH(vec3(floor(r), sd * 50.0, 2.0)); ring = mix(ring * (0.55 + 0.6 * yr), 0.42, fw);
  float px = length(fP) + 1e-5, fin = clamp(1.4 - px * 500.0, 0.0, 1.0), fib = snN(vec3(qq * 330.0, l * 5.0)), str = snN(vec3(qq * 42.0, l * 1.1));
  float t = clamp(ring * 0.72 + (str - 0.5) * 0.5 + (fib - 0.5) * 0.34 * fin, 0.0, 1.0); vec3 w = mix(base * vec3(1.26, 1.24, 1.18), base * vec3(0.56, 0.47, 0.4), t) * (0.88 + 0.24 * fract(sd * 11.3));
  vec3 pnt = base * (0.985 + 0.03 * snN(vec3(qq * 60.0, l * 3.0))); diffuseColor.rgb = mix(pnt, w, nat); sOrm = vec4(1.0, mix(0.38, 0.46 + 0.16 * t, nat), 0.0, 1.0); sNrmObj = sN; }
`;
// per pattern: P = world point, uv = metres along the wall / floor, px = size of a pixel in metres, T = tangent of the wall
const P = {
  parquet: `vec2 p = mat2(0.7071, 0.7071, -0.7071, 0.7071) * P.xz / 0.075; float w = px / 0.075, x = floor(p.x), y = floor(p.y), m = mod(x - y, 10.0); vec2 q, id; if (m < 5.0) { q = vec2((p.x - x + m) / 5.0, fract(p.y)); id = vec2(x - m, y); } else { q = vec2((p.y - y + 9.0 - m) / 5.0, fract(p.x)); id = vec2(x, y - 9.0 + m) + 0.37; }
    float h = snH2(id), g = sin((q.y * 5.0 + h * 40.0 + 0.7 * sin(q.x * 9.0 + h * 20.0)) * 4.0) * 0.5 + 0.5, e = smoothstep(0.0, 0.05 + w, min(q.y, 1.0 - q.y)) * smoothstep(0.0, 0.012 + w * 0.2, min(q.x, 1.0 - q.x)), far = clamp(w * 1.4, 0.0, 1.0); C = mix(C * (0.72 + 0.5 * h) * (0.9 + 0.16 * g) * (0.45 + 0.55 * e), C * 0.93, far); ro = 0.36;`,
  cement: `vec2 p = P.xz / 0.2; float w = px / 0.2; vec2 f = fract(p) - 0.5, a = abs(f); float r = length(f), c = length(a - 0.5); vec3 cr = vec3(0.80, 0.74, 0.62), gr = vec3(0.16, 0.2, 0.24), tc = vec3(0.46, 0.17, 0.11), k = cr; float s = w * 0.8 + 0.004;
    k = mix(k, gr, smoothstep(s, -s, abs(c - 0.36) - 0.035)); k = mix(k, tc, smoothstep(s, -s, c - 0.2)); k = mix(k, cr, smoothstep(s, -s, c - 0.09)); k = mix(k, gr, smoothstep(s, -s, max(a.x + a.y * 0.42, a.y + a.x * 0.42) - 0.24)); k = mix(k, tc, smoothstep(s, -s, r - 0.075)); float h = snH2(floor(p)); k *= 0.92 + 0.12 * h; k = mix(k * 0.6, k, smoothstep(0.0, 0.012 + w, 0.5 - max(a.x, a.y))); C = mix(k, vec3(0.5, 0.42, 0.34), clamp(w * 1.5 - 0.1, 0.0, 1.0)); ro = 0.42;`,
  wallp: `vec2 p = vec2(uv.x / 0.16, uv.y / 0.24); float w = px / 0.16, fd = clamp(1.0 - w * 2.0, 0.0, 1.0), st = smoothstep(0.24 - w, 0.24 + w, abs(fract(p.x) - 0.5)); p.y += 0.5 * mod(floor(p.x), 2.0); vec2 q = fract(p) - 0.5; q.y *= 1.5; q.x = abs(q.x);
    float leaf = min(length((q - vec2(0.07, 0.05)) * vec2(1.7, 1.0)) - 0.07, min(length((q - vec2(0.05, -0.12)) * vec2(1.6, 1.0)) - 0.05, length(q - vec2(0.0, 0.2)) - 0.04)); leaf = min(leaf, max(q.x - 0.008, abs(q.y) - 0.24)); C *= mix(0.96, mix(0.9, 1.0, st) * mix(0.72, 1.0, smoothstep(-w, w + 0.01, leaf)), fd);`,
  ashlar: `vec2 q = uv; q.y /= 0.42; float r = floor(q.y), k = fract(sin(r * 91.7) * 4373.1); q.x = q.x / (0.82 + 0.2 * k) + k * 7.0; vec2 c = vec2(floor(q.x), r), f = fract(q); float h = snH2(c); vec2 d = min(f, 1.0 - f) * vec2(0.9, 0.42); float j = smoothstep(0.004, 0.01 + px, min(d.x, d.y)), n = snN(P * 30.0) * 0.5 + snN(P * 7.0) * 0.5; C *= mix(0.6, (0.9 + 0.16 * h) * (0.92 + 0.14 * n), mix(j, 0.9, clamp(px * 30.0, 0.0, 1.0)));`,
  render: `float n = snN(P * vec3(0.7, 0.5, 0.7)) * 0.55 + snN(P * vec3(2.6, 1.7, 2.6)) * 0.3 + snN(P * vec3(11.0, 5.0, 11.0)) * 0.15, run = snN(vec3(uv.x * 5.0, uv.y * 0.35, 3.0)); C *= mix(vec3(0.88, 0.86, 0.82), vec3(1.05), n) * (1.0 - 0.1 * smoothstep(0.55, 0.95, run)) * (1.0 - 0.14 * smoothstep(1.2, -0.1, P.y) * (0.5 + n));`,
  brick: `vec2 q = uv / vec2(0.25, 0.075); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 c = floor(q), f = fract(q); vec2 fw = vec2(px) / vec2(0.25, 0.075); float h = snH2(c), j = smoothstep(0.02, 0.04 + fw.x, min(f.x, 1.0 - f.x)) * smoothstep(0.06, 0.1 + fw.y, min(f.y, 1.0 - f.y)); j = mix(j, 0.84, clamp(fw.y * 1.2, 0.0, 1.0)); C = mix(vec3(0.44, 0.4, 0.35), C * (0.74 + 0.5 * h), j);`,
  tiles: `vec2 q = vec2(uv.x / 0.2, P.y / 0.2); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 f = fract(q); float fw = px / 0.2, h = snH2(vec2(floor(q.x), row)), e = f.y - 0.28 * pow(abs(f.x * 2.0 - 1.0), 2.5), s = smoothstep(-0.02, 0.22, e) * smoothstep(0.0, 0.07, min(f.x, 1.0 - f.x)); C *= mix((0.45 + 0.6 * s) * (0.75 + 0.45 * h), 0.85, clamp(fw * 1.3, 0.0, 1.0));`,
  // rusticated ground floor: courses 42 cm high with deep chamfered joints, stones staggered
  rustic: `vec2 q = uv; q.y /= 0.42; float r = floor(q.y); q.x = q.x / 1.05 + 0.5 * mod(r, 2.0); vec2 f = fract(q), d = min(f, 1.0 - f) * vec2(1.05, 0.42); float e = 0.045, gy = 1.0 - smoothstep(0.012, e, d.y), gx = 1.0 - smoothstep(0.008, e * 0.8, d.x), far = clamp(1.4 - px * 26.0, 0.0, 1.0), n = snN(P * 26.0) * 0.5 + snN(P * 5.0) * 0.5; bump = vec3(0.0, (f.y > 0.5 ? 1.0 : -1.0) * gy * 0.9, 0.0) + T * (f.x > 0.5 ? 1.0 : -1.0) * gx * 0.8 * (1.0 - gy); bump *= far; C *= (0.9 + 0.12 * snH2(vec2(floor(q.x), r))) * (0.9 + 0.16 * n) * mix(1.0, 0.5, max(1.0 - smoothstep(0.0, 0.016 + px, d.y), 1.0 - smoothstep(0.0, 0.01 + px, d.x)) * clamp(1.3 - px * 14.0, 0.25, 1.0)) * (1.0 - 0.18 * smoothstep(0.9, 0.0, P.y));`,
  // sgraffito: light drawing scratched out of dark plaster, mirrored tendrils in panels of 1.2 m
  sgraf: `vec2 p = vec2(uv.x / 1.2, uv.y / 1.2); vec2 f = fract(p); f.x = abs(f.x - 0.5); f -= vec2(0.0, 0.5); float w = px / 1.2, d = 9.0; for (int i = 0; i < 4; i++) { float t = float(i); vec2 c = vec2(0.15 + 0.2 * mod(t, 2.0), -0.36 + 0.24 * t), g = f - c; float r = length(g), an = atan(g.y, g.x); d = min(d, abs(r - 0.012 * (an + 3.14159) - 0.028) - 0.011 - 0.004 * sin(an * 5.0)); d = min(d, length(g - vec2(0.062, 0.05)) - 0.022); } d = min(d, abs(f.x - 0.03 * sin(f.y * 14.0) - 0.02) - 0.008); d = min(d, length((f - vec2(0.0, 0.02)) * vec2(1.0, 0.7)) - 0.055); d = max(d, -(length((f - vec2(0.0, 0.02)) * vec2(1.0, 0.7)) - 0.032)); float fr = min(0.5 - f.x, 0.5 - abs(f.y)); d = min(d, abs(fr - 0.022) - 0.008);
    float k = mix(smoothstep(w + 0.003, -w, d), 0.34, clamp(w * 9.0 - 0.3, 0.0, 1.0)); C = mix(vec3(0.17, 0.085, 0.05), C, k) * (0.92 + 0.14 * snN(P * 4.0));`,
  // carriageway: worn wheel tracks, patches, cracks
  asphalt: `float n = snN(P * 60.0), b = snN(vec3(P.xz * 0.33, 2.0)), z = abs(P.z - 22.6), ln = z < 7.7 ? abs(fract(z / 3.55) - 0.5) : 0.5, tr = smoothstep(0.1, 0.0, abs(ln - 0.24)) * step(z, 7.2); C *= (0.82 + 0.3 * n) * (0.88 + 0.2 * b) * (1.0 + 0.14 * tr); float cr = abs(snN(vec3(P.xz * 0.9, 7.0)) - 0.5); C *= 1.0 - 0.3 * smoothstep(0.012 + px * 0.6, 0.0, cr) * step(0.55, b) * clamp(1.4 - px * 60.0, 0.0, 1.0); ro = 0.92 - 0.14 * tr;`,
  // small basalt cubes (kiskockakő) in segmental arcs
  setts: `vec2 q = P.xz / 0.105; q.y += 3.0 * sin(mod(q.x, 12.0) / 12.0 * 3.14159); float r = floor(q.y); q.x += 0.37 * r; vec2 f = fract(q) - 0.5, c = floor(q); float w = px / 0.105, h = snH2(c), d = max(abs(f.x), abs(f.y)) + 0.18 * length(f); float far = clamp(w * 1.2 - 0.1, 0.0, 1.0); C *= mix((0.7 + 0.55 * h) * mix(1.0, 0.42, smoothstep(0.46 - w, 0.56, d)), 0.82, far) * (0.9 + 0.2 * snN(vec3(P.xz * 0.6, 4.0))); bump = vec3(f.x, 0.0, f.y) * 0.75 * (1.0 - far); ro = 0.62;`,
  slabs: `vec2 q = P.xz / vec2(0.5, 0.5); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q), c = floor(q), d = min(f, 1.0 - f) * 0.5; float h = snH2(c), j = smoothstep(0.003, 0.009 + px, min(d.x, d.y)), n = snN(P * 45.0); C *= mix(0.55, (0.86 + 0.2 * h) * (0.88 + 0.22 * n), mix(j, 0.94, clamp(px * 24.0, 0.0, 1.0))) * (0.88 + 0.2 * snN(vec3(P.xz * 0.5, 9.0)));`,
  granite: `vec2 q = P.xz / vec2(0.9, 0.6); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q), c = floor(q), d = min(f, 1.0 - f) * vec2(0.9, 0.6); float h = snH2(c), j = smoothstep(0.002, 0.007 + px, min(d.x, d.y)), n = snH(floor(P * 160.0)), band = step(4.4, mod(P.x, 4.8)); vec3 k = mix(C, C * 0.45, max(band, step(0.93, h))); C = mix(k * 0.5, k * (0.9 + 0.14 * h) * (0.86 + 0.3 * mix(n, 0.5, clamp(px * 200.0, 0.0, 1.0))), mix(j, 0.94, clamp(px * 24.0, 0.0, 1.0))); ro = 0.55;`,
  slate: `vec2 q = vec2(uv.x / 0.3, P.y / 0.19); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 f = fract(q); float h = snH2(vec2(floor(q.x), row)), s = smoothstep(0.0, 0.16, f.y) * smoothstep(0.0, 0.05, min(f.x, 1.0 - f.x)); C *= mix((0.5 + 0.5 * s) * (0.76 + 0.44 * h), 0.86, clamp(px * 7.0, 0.0, 1.0)); ro = 0.6;`,
  // yellow ceramic paving bricks of the Budapest courtyards (keramit), 20 cm with a cross groove
  keramit: `vec2 q = P.xz / 0.2; vec2 f = fract(q) - 0.5, a = abs(f), c = floor(q); float w = px / 0.2, h = snH2(c), j = smoothstep(0.5, 0.475 - w, max(a.x, a.y)), g = smoothstep(0.012 + w, 0.022 + w * 1.5, min(a.x, a.y)); C *= mix((0.72 + 0.4 * h) * mix(0.45, 1.0, j) * mix(0.7, 1.0, g), 0.84, clamp(w * 1.4 - 0.1, 0.0, 1.0)) * (0.8 + 0.3 * snN(vec3(P.xz * 0.8, 1.0))); ro = 0.5;`,
  damask: `vec2 p = uv / vec2(0.46, 0.62); p.y += 0.5 * mod(floor(p.x), 2.0); vec2 f = fract(p) - 0.5; f.x = abs(f.x); float w = px / 0.46, r = length(f * vec2(1.25, 1.0)), an = atan(f.y, f.x), d = r - 0.3 - 0.07 * cos(an * 6.0); d = max(d, -(r - 0.17 - 0.03 * cos(an * 4.0))); d = min(d, length(f * vec2(1.6, 1.0)) - 0.08); d = min(d, abs(length(f - vec2(0.5, 0.0)) - 0.24 - 0.02 * sin(an * 8.0)) - 0.014); float k = smoothstep(w + 0.004, -w - 0.004, d); C *= mix(1.0, 1.22, k * clamp(1.0 - w * 1.5, 0.0, 1.0)); ro = mix(0.85, 0.5, k);`,
  checker: `vec2 q = P.xz / 0.4; float w = px / 0.4, h = snH2(floor(q)); vec2 f = fract(q), d = min(f, 1.0 - f); float ck = mod(floor(q.x) + floor(q.y), 2.0), v = snN(vec3(P.xz * 6.0 + ck * 9.0, h * 9.0)); v = smoothstep(0.06, 0.0, abs(v - 0.5)) * 0.5; vec3 k = mix(vec3(0.72, 0.69, 0.63) * (1.0 - 0.35 * v), vec3(0.1, 0.09, 0.09) * (1.0 + 2.5 * v), ck); C = mix(k * mix(0.6, 1.0, smoothstep(0.0, 0.008 + w, min(d.x, d.y))), vec3(0.38, 0.36, 0.33), clamp(w * 1.5 - 0.3, 0.0, 1.0)); ro = 0.24;`,
  lawn: `float n = snN(vec3(P.xz * 1.1, 1.0)), m = snN(vec3(P.xz * 34.0, 2.0)), q = snN(vec3(P.xz * 9.0, 5.0)); C *= mix(vec3(0.72, 0.8, 0.62), vec3(1.2, 1.12, 0.92), n) * (0.55 + 0.7 * mix(m, 0.5, clamp(px * 30.0, 0.0, 1.0))) * (0.8 + 0.4 * q); C = mix(vec3(dot(C, vec3(0.2126, 0.7152, 0.0722))), C, 0.8) * mix(0.5, 0.92, smoothstep(5.0, 20.0, distance(cameraPosition, P))); ro = 0.95;`,
  runner: `float e = abs(fract(uv.x * 0.5) - 0.5); vec2 p = vec2(P.x, P.z) / 0.16; vec2 f = abs(fract(p) - 0.5); float d = abs(f.x + f.y - 0.36) - 0.05; C *= mix(1.0, 0.72, smoothstep(0.03, -0.02, d)) * (0.9 + 0.2 * snN(P * 90.0)); ro = 0.95;`,
  // polished slabs, 1.2 x 1.2 m, veins across each slab
  marble: `vec2 q = uv / 1.2, c = floor(q), f = fract(q); float h = snH2(c), k = h < 0.5 ? 1.0 : -1.0, n1 = snN(vec3(uv * 0.9 + h * 17.0, h * 5.0)), n2 = snN(vec3(uv * 2.7 + 3.0, 2.0)), n3 = snN(vec3(uv * 11.0, 4.0)), n4 = snN(vec3(uv * 1.7 + h * 7.0, 6.0)), t = dot(uv, vec2(0.5 * k, 0.8)) * 0.8 + h * 9.0 + (n1 - 0.5) * 1.5 + (n2 - 0.5) * 0.4 + (n3 - 0.5) * 0.05, v = abs(fract(t) - 0.5), v2 = abs(fract(t * 2.3 + n2 * 0.6 + dot(uv, vec2(0.9, -0.3 * k))) - 0.5); vec3 vc = dot(C, vec3(0.333)) < 0.12 ? C * 2.2 + 0.07 : C * vec3(0.62, 0.59, 0.54); C *= 0.94 + 0.1 * n1; C = mix(C, vc, clamp((smoothstep(0.02 + px, 0.0, v) * 0.6 + smoothstep(0.16, 0.0, v) * 0.25) * smoothstep(0.25, 0.7, n4) + smoothstep(0.016 + px * 2.0, 0.0, v2) * 0.25 * smoothstep(0.7, 0.35, n4), 0.0, 1.0)); vec2 d = min(f, 1.0 - f) * 1.2; C *= mix(1.0, mix(0.7, 1.0, smoothstep(0.0012, 0.003 + px, min(d.x, d.y))), clamp(0.006 / px, 0.0, 1.0)); ro = 0.13;`,
  metro: `vec2 q = uv / vec2(0.2, 0.1); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q), d = min(f, 1.0 - f) * vec2(0.2, 0.1); float h = snH2(floor(q)); C *= mix(0.62, 0.94 + 0.1 * h, mix(smoothstep(0.002, 0.005 + px, min(d.x, d.y)), 0.92, clamp(px * 40.0, 0.0, 1.0))); ro = 0.16;`,
  boards: `vec2 q = vec2(P.x / 0.14, P.z); float b = floor(q.x), h = snH2(vec2(b, 3.0)); q.y = q.y / 1.9 + h * 5.0; float bb = floor(q.y), h2 = snH2(vec2(b, bb)), g = snN(vec3(P.x * 60.0, P.z * 2.5, h2 * 30.0)); vec2 f = vec2(fract(q.x), fract(q.y)); float w = px / 0.14, e = smoothstep(0.0, 0.03 + w, min(f.x, 1.0 - f.x)) * smoothstep(0.0, 0.003 + px, min(f.y, 1.0 - f.y)); C *= (0.78 + 0.34 * h2) * (0.82 + 0.32 * g) * mix(0.5, 1.0, mix(e, 0.92, clamp(w * 2.0, 0.0, 1.0))); ro = 0.42;`,
  terrazzo: `vec2 q = P.xz * 38.0; vec2 c = floor(q); float h = snH2(c), d = length(fract(q) - 0.5 - 0.2 * vec2(snH2(c + 3.0) - 0.5, snH2(c + 7.0) - 0.5)); float far = clamp(px * 50.0, 0.0, 1.0); vec3 chip = mix(vec3(0.75, 0.7, 0.62), vec3(0.2, 0.16, 0.14), step(0.5, h)); if (h > 0.86) chip = vec3(0.45, 0.16, 0.1); C = mix(C, chip, smoothstep(0.42, 0.34, d) * (1.0 - far) * 0.75) * (0.94 + 0.1 * snN(P * 3.0)); ro = 0.26;`,
  white: `vec2 q = uv / 0.15; vec2 f = fract(q), d = min(f, 1.0 - f) * 0.15; float h = snH2(floor(q)); C *= mix(0.66, 0.96 + 0.06 * h, mix(smoothstep(0.0012, 0.004 + px, min(d.x, d.y)), 0.95, clamp(px * 50.0, 0.0, 1.0))); ro = 0.14;`,
  // cottage prints: a scattered sprig (roses, on a bluish ground blue flowers), gingham, two-tone tiles. Q = the side of the thing one looks at
  sprig: `vec3 an = abs(normalize(cross(dFdx(P), dFdy(P)) + 1e-9)); vec2 q = (an.y > 0.7 ? P.xz : an.x > an.z ? P.zy : P.xy) / 0.15; float w = px / 0.15; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 id = floor(q), f = fract(q) - 0.5; float h = snH2(id), a = h * 6.28318, h2 = snH2(id + 7.3); f += (vec2(h2, snH2(id + 13.1)) - 0.5) * 0.2; f = mat2(cos(a), -sin(a), sin(a), cos(a)) * f;
    bool bl = C.b > C.r * 1.04; vec3 pk = bl ? vec3(0.13, 0.22, 0.42) : mix(vec3(0.52, 0.12, 0.15), vec3(0.66, 0.3, 0.27), h2), gr = vec3(0.13, 0.2, 0.085); vec2 g = f - vec2(0.0, 0.1); float r = length(g), t = atan(g.y, g.x), fl = r - 0.13 * (0.84 + 0.16 * cos(5.0 * t)), st = max(abs(f.x + 0.05 * sin(f.y * 9.0)) - 0.011, abs(f.y + 0.13) - 0.15), lf = min(length((mat2(0.77, 0.64, -0.64, 0.77) * (f - vec2(0.09, -0.12))) * vec2(1.0, 2.3)) - 0.085, length((mat2(0.77, -0.64, 0.64, 0.77) * (f - vec2(-0.09, -0.17))) * vec2(1.0, 2.3)) - 0.075), s = w * 0.6 + 0.004, fd = clamp(1.25 - w * 3.0, 0.0, 1.0);
    vec3 k = mix(C, gr, 0.75 * smoothstep(s, -s, min(st, lf))); vec3 ro3 = pk * (0.8 + 0.5 * smoothstep(0.0, 0.13, r) - 0.35 * smoothstep(0.02, 0.0, abs(r - 0.055 - 0.02 * sin(t * 2.0)))); k = mix(k, ro3, 0.85 * smoothstep(s, -s, fl)); k = mix(k, C, smoothstep(s, -s, r - 0.022) * 0.7); C = mix(mix(C, pk, 0.1), k, fd);`,
  gingham: `vec3 an = abs(normalize(cross(dFdx(P), dFdy(P)) + 1e-9)); vec2 q = (an.y > 0.7 ? P.xz : an.x > an.z ? P.zy : P.xy) / 0.052; float w = px / 0.052; vec2 f = abs(fract(q) - 0.5), s = smoothstep(vec2(0.25 - w), vec2(0.25 + w), f); float k = mix((s.x + s.y) * 0.5, 0.5, clamp(w * 1.6 - 0.2, 0.0, 1.0)); C = mix(vec3(0.82, 0.77, 0.68), C, k);`,
  sakk: `vec2 q = P.xz / 0.2; float w = px / 0.2, h = snH2(floor(q)); vec2 f = fract(q), d = min(f, 1.0 - f); float ck = mod(floor(q.x) + floor(q.y), 2.0); vec3 k = mix(vec3(0.76, 0.71, 0.61), C, ck) * (0.9 + 0.14 * h) * (0.95 + 0.1 * snN(P * 11.0)); C = mix(k * mix(0.62, 1.0, smoothstep(0.0, 0.012 + w, min(d.x, d.y))), mix(vec3(0.76, 0.71, 0.61), C, 0.5), clamp(w * 1.5 - 0.3, 0.0, 1.0)); ro = 0.3;`,
};
/** edge wear: hands, shoes and weather polish the outer few millimetres. vEd = corner weights of the triangle + bits of its real edges;
 * the distance to an edge comes out in metres. Natural wood gets lighter and smoother, brass and iron shine, stone is rubbed pale; painted wood stays as it is. */
const WEAR = /* glsl */ `{ vec3 la = dFdx(vEd.xyz), lb = dFdy(vEd.xyz), pa = dFdx(vWPos), pb = dFdy(vWPos); float A = dot(pa, pa), Bb = dot(pa, pb), D = dot(pb, pb); int ec = int(vEd.w + 0.5);
if (ec > 0) { vec3 gr = sqrt(max((D * la * la - 2.0 * Bb * la * lb + A * lb * lb) / max(A * D - Bb * Bb, 1e-20), 1e-8)), dd = vEd.xyz / gr; float px = sqrt(max(A, D)), ds = min(min((ec & 1) > 0 ? dd.x : 9.0, (ec & 2) > 0 ? dd.y : 9.0), (ec & 4) > 0 ? dd.z : 9.0);
  bool st = sL == 6.0 || sL == 10.0, me = sL == 8.0; float n = snN(vWPos * 7.0) * 0.65 + snN(vWPos * 31.0) * 0.35, f = snN(vWPos * 140.0), w = (st ? 0.02 : me ? 0.006 : 0.008) * (0.35 + 1.5 * n);
  float m = ec == 7 ? 0.8 * smoothstep(0.2, 0.7, n) : smoothstep(w + px, w * 0.25, ds) * clamp(w * 1.6 / px, 0.0, 1.0); m *= mix(1.0, 0.55 + 0.9 * f, clamp(1.3 - px * 160.0, 0.0, 1.0)); m = clamp(m, 0.0, 1.0);
  vec3 c0 = diffuseColor.rgb; float lu = dot(c0, vec3(0.2126, 0.7152, 0.0722));
  if (me) { diffuseColor.rgb = mix(c0, c0 * 1.7 + vec3(0.1, 0.094, 0.08), m * 0.8); sOrm.g = mix(sOrm.g, max(sOrm.g * 0.55, 0.16), m); sOrm.b = mix(sOrm.b, 1.0, m * 0.5); }
  else if (st) { diffuseColor.rgb = mix(c0, c0 * 1.28 + 0.03, m * 0.9); sOrm.g = mix(sOrm.g, sOrm.g * 0.8, m); float gd = smoothstep(w * 4.5, w, ds) * (1.0 - m) * clamp(0.03 / px, 0.0, 1.0); if (ec < 7) diffuseColor.rgb *= 1.0 - 0.14 * gd; }
  else { vec3 bc = diffuse * vColor.rgb; float nat = smoothstep(0.26, 0.33, bc.g / max(bc.r, 1e-3)) * smoothstep(0.36, 0.5, (bc.r - bc.b) / max(bc.r, 1e-3)) * step(bc.g, bc.r); diffuseColor.rgb = mix(c0, mix(c0, bc * 2.0 + 0.02, 0.75), m * nat * 0.8); sOrm.g = mix(sOrm.g, sOrm.g * 0.72, m * nat); } } }`;
const PATTERNS = `if (sL != 1.0 && vGr.x > 0.003) { int id = int(vGr.x * 127.0 + 0.5); vec3 P = vWPos, gn = normalize(vLNrmW), T = abs(gn.y) > 0.7 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(gn.z, 0.0, -gn.x)); vec2 uv = abs(gn.y) > 0.7 ? P.xz : vec2(dot(P, T), P.y); float px = max(length(fP) * 0.6, 1e-5), ro = sOrm.g; vec3 C = diffuseColor.rgb, bump = vec3(0.0);
${Object.entries(P).map(([k, s], i) => `${i ? 'else ' : ''}if (id == ${PAT[k]}) { ${s} }`).join('\n')}
diffuseColor.rgb = C; sOrm.g = ro; sNrmObj = normalize(sNrmObj + bump); }`;
/** prints on props: every part that fn draws into the PartBuilder b gets the pattern m (not on wood) */
export function print(b, m, fn) { const n0 = Object.fromEntries(Object.entries(b.parts).map(([k, v]) => [k, v.length])); fn(b); for (const [k, v] of Object.entries(b.parts)) for (const g of v.slice(n0[k] || 0)) g.userData.m = PAT[m]; }
/** a hundred years of city air: soot where rain never washes, pale streaks where it runs, dust on ledges */
const AGE = /* glsl */ `if ((sL == 6.0 || sL == 5.0 || vGr.x > 0.003) && vWPos.y > 0.25 && (vWPos.z < 0.02 || vWPos.z > 45.18) && roomAt(vWPos + normalize(vLNrmW) * 0.04) > 254) { vec3 N0 = normalize(vLNrmW); float u = N0.y > 0.5 || N0.y < -0.5 ? 0.0 : dot(vWPos, normalize(vec3(N0.z + 1e-4, 0.0, -N0.x))), st = snN(vec3(u * 3.6, vWPos.y * 0.16, 5.0)) * 0.6 + snN(vec3(u * 13.0, vWPos.y * 0.4, 8.0)) * 0.4, bl = snN(vWPos * 0.42);
  float soot = smoothstep(0.42, 0.82, st) * 0.17 + smoothstep(0.45, 0.85, bl) * 0.12 + 0.3 * smoothstep(0.35, 0.95, -N0.y) + 0.2 * smoothstep(1.3, 0.2, vWPos.y); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.6, 0.57), soot * 1.5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.29, 0.26), 0.42 * smoothstep(0.7, 0.95, N0.y)); }`;
const NOWEAR = typeof location !== 'undefined' && /[?&]nowear/.test(location.search);
export function adapt(mat, kind = '') {
  const base = mat.onBeforeCompile, key = mat.customProgramCacheKey(), grain = kind === '';
  mat.onBeforeCompile = (sh, r) => {
    base.call(mat, sh, r); Object.assign(sh.uniforms, LIGHT);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vLNrmW;${grain ? ' attribute vec4 aGrain; varying vec4 vGr, vEd;' : ''}`).replace('varying mat3 vN2V;', '').replace('vN2V = normalMatrix;', '').replace('vSurf = surf;', grain ? 'vSurf = mod(surf, 32.0); { int k = gl_VertexID % 3; vEd = vec4(k == 0 ? 1.0 : 0.0, k == 1 ? 1.0 : 0.0, k == 2 ? 1.0 : 0.0, floor(surf / 32.0)); }' : 'vSurf = mod(surf, 32.0);').replace('#include <begin_vertex>', `#include <begin_vertex>\n${grain ? 'vGr = aGrain; ' : ''}vec3 nw = normal;\n#ifdef USE_INSTANCING\nnw = mat3(instanceMatrix) * nw;\n#endif\nvLNrmW = mat3(modelMatrix) * nw;`)
      .replace('vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;', `vec4 wp0 = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwp0 = instanceMatrix * wp0;\n#endif\nvWPos = (modelMatrix * wp0).xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vLNrmW;${grain ? ' varying vec4 vGr, vEd;' : ''}\n${PARS}`).replace('varying mat3 vN2V;', 'uniform mat3 normalMatrix;\n#define vN2V normalMatrix\n').replace('#include <lights_fragment_end>', LAMPS);
    if (grain) sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `vec3 fP = fwidth(vWPos);\n${WOOD}\n${PATTERNS}\n${AGE}\n${NOWEAR ? '' : WEAR}\n#include <roughnessmap_fragment>`);
  };
  mat.customProgramCacheKey = () => `${key}|andrassy-2|${kind}`; return mat;
}
// ------------------------------------------------------------------ panes of the neighbours: a room painted behind the glass (interior mapping)
export const PANE = { uNight: { value: 0 } };
function paneMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: '#0b0f12', roughness: 0.08, metalness: 0, emissive: '#ffffff', envMapIntensity: 1.5 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, PANE); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aWin; attribute vec2 aSize; varying vec2 vWinP; flat varying vec2 vWinS; varying vec2 vSize; varying vec3 vP2, vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWinP = aWin.xy; vWinS = aWin.zw; vSize = aSize; vP2 = position; vN2 = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; varying vec2 vWinP; flat varying vec2 vWinS; varying vec2 vSize; varying vec3 vP2, vN2; float h1(float x) { return fract(sin(x * 91.17) * 43758.5); }')
      .replace('#include <emissivemap_fragment>', `{ vec3 N = normalize(vN2), U = normalize(vec3(N.z, 0.0, -N.x)), D = normalize(vP2 - cameraPosition); vec3 d = vec3(dot(D, U), D.y, max(-dot(D, N), 0.02)); vec4 vWin = vec4(vWinP, vWinS); vec2 p = vWin.xy; float sd = vWin.z, dep = 3.2; vec2 half2 = vSize + vec2(0.9, 0.45);
        // nearest of the room's walls along the ray
        float tx = ((d.x > 0.0 ? half2.x : -half2.x) - p.x) / (d.x > 0.0 ? max(d.x, 1e-4) : min(d.x, -1e-4)), ty = ((d.y > 0.0 ? half2.y : -half2.y - 0.3) - p.y) / (d.y > 0.0 ? max(d.y, 1e-4) : min(d.y, -1e-4)), tz = dep / d.z, t = min(tz, min(tx, ty)); vec3 q = vec3(p, 0.0) + d * t;
        vec3 wall = mix(vec3(0.62, 0.52, 0.38), vec3(0.42, 0.5, 0.47), h1(sd)); wall = mix(wall, vec3(0.58, 0.36, 0.3), step(0.75, h1(sd + 1.0))); vec3 c = t == ty ? (d.y > 0.0 ? vec3(0.8, 0.77, 0.7) : vec3(0.26, 0.16, 0.09)) : wall; if (t == tz) { vec2 a = abs(q.xy - vec2((h1(sd + 2.0) - 0.5) * 0.9, 0.05)) - vec2(0.42, 0.32); float fr = max(a.x, a.y); c = mix(c, vec3(0.2, 0.13, 0.06), smoothstep(0.02, 0.0, fr)); c = mix(c, vec3(0.3, 0.34, 0.3), smoothstep(-0.04, -0.06, fr)); c = mix(c, vec3(0.24, 0.13, 0.07), step(q.y, -vSize.y * 0.55) * step(abs(q.x + 0.3), 1.0)); }
        float lit = step(h1(sd + 5.0), vWin.w) * uNight; vec3 lp = vec3(0.0, half2.y - 0.5, 1.6) - q; float L = 1.0 / (0.7 + dot(lp, lp) * 0.28); vec3 lc = mix(vec3(1.0, 0.72, 0.42), vec3(1.0, 0.86, 0.66), h1(sd + 7.0)); c *= lit * lc * L * 1.7 + (1.0 - uNight) * exp(-q.z * 0.5) * 0.3 + 0.008;
        // curtains and blinds right behind the glass
        float cw = mix(0.18, 0.62, h1(sd + 3.0)), k = abs(p.x) / vSize.x, cur = smoothstep(1.0 - cw - 0.02, 1.0 - cw, k + 0.03 * p.y); float pl = 0.72 + 0.28 * sin(p.x * 46.0 + sin(p.y * 2.0)); vec3 cc = mix(vec3(0.85, 0.8, 0.7), vec3(0.5, 0.26, 0.2), step(0.7, h1(sd + 4.0))); vec3 cl = cc * pl * (lit * lc * 0.55 + (1.0 - uNight) * 0.34 + 0.012); if (vWin.w < 0.95) c = mix(c, cl, cur * 0.93);
        float bl = step(0.8, h1(sd + 6.0)) * step(vSize.y * (1.0 - 1.3 * h1(sd + 8.0)), p.y) * step(vWin.w, 0.95); c = mix(c, vec3(0.75, 0.7, 0.6) * (lit * lc * 0.6 + (1.0 - uNight) * 0.4 + 0.01), bl); totalEmissiveRadiance = c; }`); };
  m.customProgramCacheKey = () => 'andrassy-pane-1'; return m;
}
export const panes = { p: [], n: [], w: [], s: [] };
/** window pane in frame T: centre (u, y), half size, depth z; lit = share of evenings with light on (1 = shop) */
export function pane(set, T, u, y, hw, hh, z, seed, lit) {
  const nx = T.s, nz = T.c; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const x = u + a * hw; set.p.push(T.x + x * T.c + z * T.s, T.y + y + b * hh, T.z - x * T.s + z * T.c); set.n.push(nx, 0, nz); set.w.push(a * hw, b * hh, seed, lit); set.s.push(hw, hh); }
}
export function paneMesh(set) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(set.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(set.n, 3)); g.setAttribute('aWin', new THREE.Float32BufferAttribute(set.w, 4)); g.setAttribute('aSize', new THREE.Float32BufferAttribute(set.s, 2)); const m = new THREE.Mesh(g, M.pane); m.receiveShadow = true; m.matrixAutoUpdate = false; return m; }
function mats() { const m = makeMaterials(); adapt(m.solid); adapt(m.soft); adapt(m.glow); m.pane = paneMaterial(); m.paint = adapt(patchSurfaceMaterial(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.04 })), 'car'); m.night = adapt(makeMaterials().glow); return m; }
export const M = mats();
M.solid.shadowSide = M.soft.shadowSide = THREE.DoubleSide; // single wall skins must stop the sun
M.glass.color.set('#bcd3da'); M.glass.opacity = 0.16;

// ------------------------------------------------------------------ atlas: every sign, painting, menu and book cover in one texture
export const atlas = { size: 4096, cells: [], p: [], n: [], at: [], e: [] };
/** draw(ctx, w, h) into a cell px wide; quad w x h metres, centred at local (u, y), z in front of frame T; glow = shines by itself at night */
export function poster(T, u, y, z, w, h, px, draw, { glow = 0, tilt = 0, key = null } = {}) {
  let c = key && atlas.cells.find((q) => q.key === key); if (!c) { c = { w: px, h: Math.round((px * h) / w), draw, key }; atlas.cells.push(c); }
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const x = u + (a * w) / 2, q = (b * h) / 2, yy = y + q * ct, zz = z - q * st; atlas.p.push(T.x + x * T.c + zz * T.s, T.y + yy, T.z - x * T.s + zz * T.c); atlas.n.push(T.s * ct, st, T.c * ct); atlas.at.push(c, a, b); atlas.e.push(glow); }
}
/** the posters drawn by fn become a mesh of their own on a moving parent (local coordinates); mat = wraps the material */
export function posterPart(parent, mat, fn) { const a = atlas.e.length; fn(); (atlas.parts ||= []).push({ a, b: atlas.e.length, parent, mat }); }
export const posterU = { uGlow: { value: 1 } };
export function posterMesh(renderer) {
  const S = atlas.size; let X = 0, Yt = 0, row = 0; // shelves, tallest cells first
  for (const c of [...atlas.cells].sort((a, b) => b.h - a.h)) { if (X + c.w + 4 > S) { X = 0; Yt += row; row = 0; } c.x = X + 2; c.y = Yt + 2; X += c.w + 4; row = Math.max(row, c.h + 4); } const Hc = Math.ceil((Yt + row) / 256) * 256, uv = []; if (Hc > 4096) console.error('atlas is full', Hc); atlas.height = Hc;
  for (let i = 0; i < atlas.at.length; i += 3) { const c = atlas.at[i]; uv.push((c.x + (atlas.at[i + 1] < 0 ? 0.5 : c.w - 0.5)) / S, 1 - (c.y + (atlas.at[i + 2] < 0 ? c.h - 0.5 : 0.5)) / Hc); }
  const PH = globalThis.matchMedia?.('(pointer: coarse)').matches, KS = PH ? 0.7 : 1, cv = document.createElement('canvas'); cv.width = Math.round(S * KS); cv.height = Math.round(Hc * KS); const x = cv.getContext('2d'); x.scale(cv.width / S, cv.height / Hc);
  for (const c of atlas.cells) { x.save(); x.beginPath(); x.rect(c.x - 2, c.y - 2, c.w + 4, c.h + 4); x.clip(); x.translate(c.x, c.y); c.draw(x, c.w, c.h); x.restore(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (PH) t.onUpdate = () => { cv.width = cv.height = 1; }; const n = atlas.p.length / 3, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(atlas.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(atlas.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aEmit', new THREE.Float32BufferAttribute(atlas.e, 1)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('surf', new THREE.BufferAttribute(new Float32Array(n), 1));
  const m = adapt(patchSurfaceMaterial(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })), 'pic'), base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { base.call(m, s, r); Object.assign(s.uniforms, posterU); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aEmit; varying float vEm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEm = aEmit;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vEm; uniform float uGlow;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vEm * uGlow;'); }; m.customProgramCacheKey = () => key + '|emit';
  for (const q of atlas.parts || []) { const G = new THREE.BufferGeometry(); for (const k in g.attributes) { const A = g.attributes[k], c = A.itemSize; G.setAttribute(k, new THREE.BufferAttribute(A.array.slice(q.a * c, q.b * c), c)); } const K = new THREE.Mesh(G, q.mat(m)); K.receiveShadow = true; q.parent.add(K); g.attributes.position.array.fill(0, q.a * 3, q.b * 3); }
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.name = 'atlas'; return mesh;
}

// ------------------------------------------------------------------ collision: boxes that block, surfaces that carry (hashed, 4 m cells)
export const world = { boxes: [], surfaces: [], items: [] };
export const RADIUS = 0.22; const CELL = 4, hb = new Map(), hs = new Map();
const enter = (map, o) => { for (let i = Math.floor((o.x0 - 0.3) / CELL); i <= Math.floor((o.x1 + 0.3) / CELL); i++) for (let j = Math.floor((o.z0 - 0.3) / CELL); j <= Math.floor((o.z1 + 0.3) / CELL); j++) { const k = i * 4096 + j; map.has(k) ? map.get(k).push(o) : map.set(k, [o]); } };
const near = (map, x, z) => map.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || [];
export function block(x0, y0, z0, x1, y1, z1, tag = '') { const b = { x0: Math.min(x0, x1), y0, z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1, z1: Math.max(z0, z1), tag, on: true }; world.boxes.push(b); enter(hb, b); return b; }
export function blockAt(x, z, w, d, rot, y0, y1, tag) {
  const c = Math.abs(Math.cos(rot)), s = Math.abs(Math.sin(rot)); if (c < 0.02 || s < 0.02) { const W = c > 0.5 ? w : d, D = c > 0.5 ? d : w; return block(x - W / 2, y0, z - D / 2, x + W / 2, y1, z + D / 2, tag); }
  const R = Math.hypot(w, d) / 2, b = { x0: x - R, x1: x + R, z0: z - R, z1: z + R, y0, y1, tag, on: true, obb: [x, z, w / 2, d / 2, Math.cos(rot), Math.sin(rot)] }; world.boxes.push(b); enter(hb, b); return b;
}
export function surface(x0, z0, x1, z1, y, tag = '', test = null) { const s = { x0, z0, x1, z1, y: typeof y === 'function' ? y : () => y, tag, on: true, test }; world.surfaces.push(s); enter(hs, s); return s; }
export function footing(x, z, f, up = 0.42, down = 0.75) { let best = null; for (const s of near(hs, x, z)) { if (!s.on || x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1 || (s.test && !s.test(x, z))) continue; const y = s.y(x, z); if (y <= f + up && y >= f - down && (best === null || y > best)) best = y; } return best; }
export function hits(x, z, f, r = RADIUS) {
  for (const b of near(hb, x, z)) { if (!b.on || b.y1 <= f + 0.4 || b.y0 >= f + 1.7 || x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r) continue; let dx, dz;
    if (b.obb) { const [cx, cz, hw, hd, c, s] = b.obb, u = (x - cx) * c - (z - cz) * s, v = (x - cx) * s + (z - cz) * c; dx = Math.max(Math.abs(u) - hw, 0); dz = Math.max(Math.abs(v) - hd, 0); } else { dx = Math.max(b.x0 - x, x - b.x1, 0); dz = Math.max(b.z0 - z, z - b.z1, 0); } if (dx * dx + dz * dz < r * r) return b; } return null;
}
export function canStep(x, z, f) { const y = footing(x, z, f); return y === null || hits(x, z, y) ? null : y; }
/** rectangle minus holes -> rectangles */
export function minus([x0, z0, x1, z1], holes) {
  const xs = [x0, x1], zs = [z0, z1]; for (const h of holes) { for (const x of [h[0], h[2]]) if (x > x0 && x < x1) xs.push(x); for (const z of [h[1], h[3]]) if (z > z0 && z < z1) zs.push(z); }
  const u = (a) => [...new Set(a)].sort((p, q) => p - q), X = u(xs), Z = u(zs), out = []; for (let j = 0; j < Z.length - 1; j++) { let run = null; for (let i = 0; i < X.length - 1; i++) { const cx = (X[i] + X[i + 1]) / 2, cz = (Z[j] + Z[j + 1]) / 2, inH = holes.some((h) => cx > h[0] && cx < h[2] && cz > h[1] && cz < h[3]); if (inH) run = null; else if (run) run[2] = X[i + 1]; else out.push(run = [X[i], Z[j], X[i + 1], Z[j + 1]]); } } return out;
}
export const interactive = [];

/** street door: the paving of the pavement runs in to the door, there a worn stone threshold (0.2-0.6 m behind the facade) separates it from the floor inside.
 *  x, r = middle and half width of the opening; side -1 = our side (facade z = 0), 1 = across (facade z = OPP). Floors inside must end at 0.6 m. */
export function doorstep(b, x, r, side = -1, from = 0.2, to = 0.6) {
  const g = b.to().frame(), Z = (v) => (side < 0 ? -v : OPP + v), quad = (v0, v1, y, c) => { const a = Math.min(Z(v0), Z(v1)), e = Math.max(Z(v0), Z(v1)); g.quad([x - r, y, e], [x + r, y, e], [x + r, y, a], [x - r, y, a], c); };
  quad(0, from, 0, { c: '#a9a69f', s: 'plain', m: 'slabs' }); g.box(x - r, -0.02, Math.min(Z(from), Z(to)), x + r, 0.005, Math.max(Z(from), Z(to)), { c: '#b8b0a0', s: 'concrete' }, 'blr');
}
