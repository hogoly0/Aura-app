// core.js — deterministic randomness, noise and a fast append-only mesh builder.
// Everything in the kit is seeded: same seed => same plant, so variants are reproducible.
import * as THREE from 'three';

// ---------------------------------------------------------------- RNG
export function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return next;
}

export class RNG {
  constructor(seed = 1) { this.next = mulberry32(hashSeed(seed)); }
  float(a = 0, b = 1) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.float(a, b + 1)); }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  chance(p) { return this.next() < p; }
  sign() { return this.next() < 0.5 ? -1 : 1; }
  // approx. gaussian, mean 0, sd 1
  gauss() { return (this.next() + this.next() + this.next() + this.next() - 2) * 1.732; }
  range(r) { return Array.isArray(r) ? this.float(r[0], r[1]) : r; }
  fork(salt = 0) { return new RNG(Math.floor(this.next() * 2 ** 31) ^ hashSeed(salt)); }
}

export function hashSeed(s) {
  if (typeof s === 'number') return (s * 2654435761) >>> 0;
  let h = 2166136261;
  for (let i = 0; i < String(s).length; i++) h = Math.imul(h ^ String(s).charCodeAt(i), 16777619);
  return h >>> 0;
}

// ---------------------------------------------------------------- Noise (value noise + fbm)
function hash2(x, y, seed) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const fade = (t) => t * t * (3 - 2 * t);
export function noise2(x, y, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = fade(xf), v = fade(yf);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}
export function fbm2(x, y, oct = 4, seed = 0) {
  let s = 0, amp = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { s += amp * noise2(x * f, y * f, seed + i * 17); n += amp; amp *= 0.5; f *= 2.03; }
  return s / n;
}

// ---------------------------------------------------------------- Color helpers
const _c = new THREE.Color();
export function hsl(h, s, l) { return _c.setHSL(((h % 1) + 1) % 1, clamp01(s), clamp01(l)).clone(); }
export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- MeshBuilder
// Append-only geometry builder. Much faster than merging thousands of BufferGeometries.
// Every vertex carries: position, normal, uv, color (tint * baked AO), wind (x = bend weight
// 0 at root -> 1 at tips, y = flutter weight, z = per-leaf phase).
export class MeshBuilder {
  constructor() {
    this.pos = []; this.nor = []; this.uv = []; this.col = []; this.wind = []; this.idx = [];
    this.leaves = []; // [{v0, v1, bx, by, bz}] leaf-card vertex ranges, used for LOD thinning
  }
  get vertexCount() { return this.pos.length / 3; }
  vertex(p, n, u, v, c, w) {
    this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.uv.push(u, v);
    this.col.push(c.r, c.g, c.b); this.wind.push(w[0], w[1], w[2]);
    return this.pos.length / 3 - 1;
  }
  tri(a, b, c) { this.idx.push(a, b, c); }
  quad(a, b, c, d) { this.idx.push(a, b, c, a, c, d); }
  append(other, matrix) {
    const base = this.vertexCount;
    const nm = matrix ? new THREE.Matrix3().getNormalMatrix(matrix) : null;
    const p = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < other.pos.length; i += 3) {
      p.set(other.pos[i], other.pos[i + 1], other.pos[i + 2]);
      n.set(other.nor[i], other.nor[i + 1], other.nor[i + 2]);
      if (matrix) { p.applyMatrix4(matrix); n.applyMatrix3(nm).normalize(); }
      this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z);
    }
    // plain loops: push(...big) overflows the call stack beyond ~100k elements (large trees)
    for (const v of other.uv) this.uv.push(v);
    for (const v of other.col) this.col.push(v);
    for (const v of other.wind) this.wind.push(v);
    for (const i of other.idx) this.idx.push(i + base);
    const bp = new THREE.Vector3();
    for (const l of other.leaves) {
      bp.set(l.bx, l.by, l.bz); if (matrix) bp.applyMatrix4(matrix);
      this.leaves.push({ v0: l.v0 + base, v1: l.v1 + base, bx: bp.x, by: bp.y, bz: bp.z, type: l.type });
    }
    return this;
  }
  /**
   * LOD by leaf thinning: keep ~'keep' of the leaf cards, scale survivors up around their base so the
   * silhouette and coverage hold at distance. Non-leaf geometry (stems, pots) is kept as is.
   */
  thin(keep, seed = 1) {
    if (keep >= 1 || !this.leaves.length) return this;
    const rnd = mulberry32(seed), n = this.vertexCount;
    const map = new Int32Array(n).fill(0); // 0 keep as is, -1 drop
    const scale = new Float32Array(n).fill(1), piv = new Float32Array(n * 3);
    const s = Math.min(2.2, 1 / Math.sqrt(keep));
    for (const l of this.leaves) {
      const drop = rnd() > keep;
      for (let v = l.v0; v < l.v1; v++) { if (drop) map[v] = -1; else { scale[v] = s; piv[v * 3] = l.bx; piv[v * 3 + 1] = l.by; piv[v * 3 + 2] = l.bz; } }
    }
    const out = new MeshBuilder(), remap = new Int32Array(n).fill(-1);
    for (let v = 0; v < n; v++) {
      if (map[v] < 0) continue;
      remap[v] = out.vertexCount;
      const k = scale[v];
      for (let c = 0; c < 3; c++) out.pos.push(k === 1 ? this.pos[v * 3 + c] : piv[v * 3 + c] + (this.pos[v * 3 + c] - piv[v * 3 + c]) * k);
      out.nor.push(this.nor[v * 3], this.nor[v * 3 + 1], this.nor[v * 3 + 2]); out.uv.push(this.uv[v * 2], this.uv[v * 2 + 1]);
      out.col.push(this.col[v * 3], this.col[v * 3 + 1], this.col[v * 3 + 2]); out.wind.push(this.wind[v * 3], this.wind[v * 3 + 1], this.wind[v * 3 + 2]);
    }
    for (let i = 0; i < this.idx.length; i += 3) {
      const a = remap[this.idx[i]], b = remap[this.idx[i + 1]], c = remap[this.idx[i + 2]];
      if (a >= 0 && b >= 0 && c >= 0) out.idx.push(a, b, c);
    }
    return out;
  }
  /** New builder without the leaf cards for which drop(leaf) is true (seasons: bare winter trees, spent flowers). */
  dropLeaves(drop) {
    const n = this.vertexCount, keep = new Uint8Array(n).fill(1), kept = [];
    for (const l of this.leaves) { if (drop(l)) for (let v = l.v0; v < l.v1; v++) keep[v] = 0; else kept.push(l); }
    const out = new MeshBuilder(), remap = new Int32Array(n).fill(-1);
    for (let v = 0; v < n; v++) {
      if (!keep[v]) continue; remap[v] = out.vertexCount;
      for (let c = 0; c < 3; c++) { out.pos.push(this.pos[v * 3 + c]); out.nor.push(this.nor[v * 3 + c]); out.col.push(this.col[v * 3 + c]); out.wind.push(this.wind[v * 3 + c]); }
      out.uv.push(this.uv[v * 2], this.uv[v * 2 + 1]);
    }
    for (let i = 0; i < this.idx.length; i += 3) {
      const a = remap[this.idx[i]], b = remap[this.idx[i + 1]], c = remap[this.idx[i + 2]];
      if (a >= 0 && b >= 0 && c >= 0) out.idx.push(a, b, c);
    }
    for (const l of kept) out.leaves.push({ ...l, v0: remap[l.v0], v1: remap[l.v1 - 1] + 1 });
    return out;
  }
  build() {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aWind', new THREE.Float32BufferAttribute(this.wind, 3));
    g.setIndex(this.vertexCount > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

// Parallel-transport frames along a polyline (for tubes that don't twist).
export function transportFrames(points) {
  const n = points.length, T = [], N = [], B = [];
  for (let i = 0; i < n; i++) {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)];
    T.push(new THREE.Vector3().subVectors(b, a).normalize());
  }
  const t0 = T[0];
  const ref = Math.abs(t0.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  N.push(new THREE.Vector3().crossVectors(t0, ref).normalize());
  B.push(new THREE.Vector3().crossVectors(t0, N[0]));
  for (let i = 1; i < n; i++) {
    const axis = new THREE.Vector3().crossVectors(T[i - 1], T[i]);
    const nn = N[i - 1].clone();
    if (axis.lengthSq() > 1e-10) {
      axis.normalize();
      const ang = Math.acos(THREE.MathUtils.clamp(T[i - 1].dot(T[i]), -1, 1));
      nn.applyAxisAngle(axis, ang);
    }
    N.push(nn); B.push(new THREE.Vector3().crossVectors(T[i], nn));
  }
  return { T, N, B };
}
