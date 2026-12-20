// scatter.js — Poisson Disk Sampling (Bridson), clustered Thomas process, shared occupancy grid.
import { RNG } from './core.js';

/** Spatial hash of placed discs so different species/passes never overlap (largest first, then fill gaps). */
export class Occupancy {
  constructor(cell = 1) { this.cell = cell; this.map = new Map(); this.maxR = 0; }
  key(i, j) { return i * 73856093 ^ j * 19349663; }
  add(x, z, r) {
    const i = Math.floor(x / this.cell), j = Math.floor(z / this.cell), k = this.key(i, j);
    if (!this.map.has(k)) this.map.set(k, []);
    this.map.get(k).push([x, z, r]); this.maxR = Math.max(this.maxR, r);
  }
  /** true if a disc (x,z,r) is free. 'softness' < 1 lets plants overlap slightly (natural interlocking). */
  free(x, z, r, softness = 0.85) {
    const reach = Math.ceil((r + this.maxR) / this.cell);
    const ci = Math.floor(x / this.cell), cj = Math.floor(z / this.cell);
    for (let i = ci - reach; i <= ci + reach; i++) for (let j = cj - reach; j <= cj + reach; j++) {
      const arr = this.map.get(this.key(i, j)); if (!arr) continue;
      for (const [px, pz, pr] of arr) { const d = Math.hypot(px - x, pz - z); if (d < (r + pr) * softness) return false; }
    }
    return true;
  }
}

/**
 * Bridson Poisson-disk sampling in a rectangle, optional density mask (0..1) and variable radius.
 * @returns [[x,z], ...]
 */
export function poissonDisk({ bounds, minDist, seed = 1, maxTries = 30, mask = null, radiusFn = null, limit = Infinity }) {
  const r = new RNG(seed);
  const [x0, x1] = bounds.x, [z0, z1] = bounds.z;
  const cs = minDist / Math.SQRT2, gw = Math.ceil((x1 - x0) / cs), gh = Math.ceil((z1 - z0) / cs);
  const grid = new Int32Array(gw * gh).fill(-1);
  const pts = [], active = [];
  const rad = (x, z) => (radiusFn ? radiusFn(x, z) : minDist);
  const fits = (x, z) => {
    if (x < x0 || x >= x1 || z < z0 || z >= z1) return false;
    const gi = Math.floor((x - x0) / cs), gj = Math.floor((z - z0) / cs), md = rad(x, z), reach = Math.ceil(md / cs) + 1;
    for (let i = Math.max(0, gi - reach); i <= Math.min(gw - 1, gi + reach); i++)
      for (let j = Math.max(0, gj - reach); j <= Math.min(gh - 1, gj + reach); j++) {
        const k = grid[j * gw + i]; if (k < 0) continue;
        const [px, pz] = pts[k]; if (Math.hypot(px - x, pz - z) < Math.min(md, rad(px, pz))) return false;
      }
    return true;
  };
  const push = (x, z) => { pts.push([x, z]); active.push(pts.length - 1); grid[Math.floor((z - z0) / cs) * gw + Math.floor((x - x0) / cs)] = pts.length - 1; };
  push(r.float(x0, x1), r.float(z0, z1));
  while (active.length && pts.length < limit * 4) {
    const ai = Math.floor(r.next() * active.length), [px, pz] = pts[active[ai]];
    const md = rad(px, pz); let ok = false;
    for (let t = 0; t < maxTries; t++) {
      const a = r.float(0, Math.PI * 2), d = r.float(md, md * 2);
      const x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d;
      if (fits(x, z)) { push(x, z); ok = true; break; }
    }
    if (!ok) active.splice(ai, 1);
  }
  // apply mask stochastically (keeps the blue-noise spacing, modulates density)
  const out = mask ? pts.filter(([x, z]) => r.next() < mask(x, z)) : pts;
  return out.length > limit ? out.slice(0, limit) : out;
}

/**
 * Thomas cluster process (Neyman–Scott): parents by Poisson disk, children gaussian around them.
 * Natural "drifts" and odd-numbered groups. sizes: children per cluster [min,max]; sigma: spread.
 * stretch: elongate clusters along angle 'dirFn(x,z)' (drifts following a bed contour).
 */
export function thomasClusters({ bounds, parentDist, sizes = [3, 7], sigma = 0.6, seed = 1, mask = null, oddOnly = true, stretch = 1, dirFn = null }) {
  const r = new RNG(seed + 991);
  const parents = poissonDisk({ bounds, minDist: parentDist, seed, mask });
  const out = [];
  for (const [px, pz] of parents) {
    let n = r.int(sizes[0], sizes[1]); if (oddOnly && n % 2 === 0) n += 1; // odd groups read as natural
    const ang = dirFn ? dirFn(px, pz) : r.float(0, Math.PI);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    for (let i = 0; i < n; i++) {
      const u = r.gauss() * sigma * stretch, v = r.gauss() * sigma / Math.max(1, stretch * 0.6);
      out.push([px + u * ca - v * sa, pz + u * sa + v * ca, out.length]);
    }
  }
  return out;
}
