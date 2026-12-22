// PartBuilder: compose a low-poly prop from primitives, merged into ONE vertex-coloured
// geometry (1 draw call / prop). Every vertex also carries a SURFACE id that the shared
// material turns into procedural detail (wood grain, fabric weave, planks, tile grout,
// plaster, concrete) – "textures instead of triangles", no UVs needed.
import * as THREE from '../../vendor/three.module.js';
import { makeWaterMaterial } from './landscape.js';

export const SURF = { plain: 0, wood: 1, fabric: 2, plank: 3, tile: 4, plaster: 5, concrete: 6, grass: 7, metal: 8, paving: 9,
  travertine: 10, boucle: 11, paper: 12, leather: 13, jute: 14, chrome: 15, setts: 16, asphalt: 17 };
// colour -> surface registry (props register their palette); explicit {c, s} objects also work
export const SURF_OF = new Map();
export function registerSurface(color, surf) { SURF_OF.set(String(color).toLowerCase(), SURF[surf] ?? surf); }

const _c = new THREE.Color();
export const resolveSurface = (color, def = 0) => {
  if (color && typeof color === 'object') return [color.c, SURF[color.s] ?? 0];
  return [color, SURF_OF.get(String(color).toLowerCase()) ?? def];
};

// TILE ALIGNMENT: tiled surfaces (paving 0.6 m slabs, ceramic 0.3 m tiles) get a texture frame per part:
// texO = grid origin (x, z) and texK = stretch - 1 (x, z), so the grid starts at the slab's own corner and a
// whole number of tiles fits (no cut slivers along paths, terraces and the pool deck). Absent = world grid.
export const TILE_SIZE = { 4: 0.3, 9: 0.6 };
function finishGeo(g, color, frame = null) {
  const [hex, surf] = resolveSurface(color);
  _c.set(hex);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3), sf = new Float32Array(n).fill(surf);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('surf', new THREE.BufferAttribute(sf, 1));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'surf'].includes(k)) g.deleteAttribute(k);
  if (typeof frame === 'function') frame = frame(surf);
  if (frame) {
    const o = new Float32Array(n * 2), k = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { o[i * 2] = frame[0]; o[i * 2 + 1] = frame[1]; k[i * 2] = frame[2] - 1; k[i * 2 + 1] = frame[3] - 1; }
    g.setAttribute('texO', new THREE.BufferAttribute(o, 2)); g.setAttribute('texK', new THREE.BufferAttribute(k, 2));
  }
  return g;
}

/** Box with every edge chamfered by r: 6 faces + 12 bevels + 8 corner tris = 44 triangles. */
export function chamferBoxGeometry(x0, y0, z0, x1, y1, z1, r) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
  const X = (x1 - x0) / 2, Y = (y1 - y0) / 2, Z = (z1 - z0) / 2;
  r = Math.min(r, X * 0.49, Y * 0.49, Z * 0.49);
  const P = (sx, sy, sz, ax) => [cx + sx * (ax === 0 ? X : X - r), cy + sy * (ax === 1 ? Y : Y - r), cz + sz * (ax === 2 ? Z : Z - r)];
  const tris = [];
  const add = (pts) => { // convex polygon, fan-triangulated, wound outward
    const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length, a[2] + p[2] / pts.length], [0, 0, 0]);
    const v = pts.map((p) => new THREE.Vector3(...p));
    const nrm = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]));
    if (nrm.dot(new THREE.Vector3(c[0] - cx, c[1] - cy, c[2] - cz)) < 0) v.reverse();
    for (let i = 1; i < v.length - 1; i++) tris.push(v[0], v[i], v[i + 1]);
  };
  const S = [-1, 1];
  // faces
  for (const s of S) {
    add([P(s, -1, -1, 0), P(s, 1, -1, 0), P(s, 1, 1, 0), P(s, -1, 1, 0)]);
    add([P(-1, s, -1, 1), P(1, s, -1, 1), P(1, s, 1, 1), P(-1, s, 1, 1)]);
    add([P(-1, -1, s, 2), P(1, -1, s, 2), P(1, 1, s, 2), P(-1, 1, s, 2)]);
  }
  // edge bevels
  for (const a of S) for (const b of S) {
    add([P(-1, a, b, 1), P(1, a, b, 1), P(1, a, b, 2), P(-1, a, b, 2)]); // along x
    add([P(a, -1, b, 0), P(a, 1, b, 0), P(a, 1, b, 2), P(a, -1, b, 2)]); // along y
    add([P(a, b, -1, 0), P(a, b, 1, 0), P(a, b, 1, 1), P(a, b, -1, 1)]); // along z
  }
  // corners
  for (const sx of S) for (const sy of S) for (const sz of S) add([P(sx, sy, sz, 0), P(sx, sy, sz, 1), P(sx, sy, sz, 2)]);
  const g = new THREE.BufferGeometry().setFromPoints(tris);
  g.computeVertexNormals(); // non-indexed -> flat normals
  return g;
}

export class PartBuilder {
  constructor() { this.parts = { solid: [], soft: [], glow: [], glass: [], leaf: [], sheer: [] }; }

  /** fixed tile grid for the following parts: origin (ox, oz) and stretch (kx, kz); texFrame(null) = auto */
  texFrame(ox, oz, kx = 1, kz = 1) { this.tex = ox === null ? null : [ox, oz, kx, kz]; return this; }
  /** grid that fits whole tiles of a surface into [x0, x1] x [z0, z1] */
  static tileFit(surf, x0, z0, x1, z1) {
    const t = TILE_SIZE[SURF[surf] ?? surf]; if (!t) return null;
    const nx = Math.max(1, Math.round((x1 - x0) / t)), nz = Math.max(1, Math.round((z1 - z0) / t));
    return [x0, z0, (x1 - x0) / (nx * t), (z1 - z0) / (nz * t)];
  }
  _autoFrame(x0, z0, x1, z1) { return this.tex || ((surf) => PartBuilder.tileFit(surf, x0, z0, x1, z1)); }
  _push(geo, color, pos, rot, layer = 'solid', frame = this.tex) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (pos) {
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot?.[0] || 0, rot?.[1] || 0, rot?.[2] || 0));
      m.compose(new THREE.Vector3(...pos), q, new THREE.Vector3(1, 1, 1));
      g.applyMatrix4(m);
    }
    if (layer === 'soft' || layer === 'sheer') smoothNormals(g);
    this.parts[layer].push(finishGeo(g, color, frame));
    return this;
  }
  /**
   * Upholstered pillow / cushion in [x0..x1]x[y0..y1]x[z0..z1]: a segmented box DISPLACED into a puffy
   * shape (edges pinched, centre domed, corners rounded) with smooth normals -> 'soft' layer.
   * seg = [sx, sy, sz] (default 3,1,2 -> 44 tris).
   */
  pillow(x0, y0, z0, x1, y1, z1, color, { puff = 0.35, seg = [3, 1, 2], round = 0.35, tilt = 0 } = {}) {
    const a = (x1 - x0) / 2, b = (y1 - y0) / 2, c = (z1 - z0) / 2;
    const g = new THREE.BoxGeometry(2, 2, 2, seg[0], seg[1], seg[2]).toNonIndexed();
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i), w = p.getZ(i);
      const dome = (1 - u * u) * (1 - w * w);                         // 1 at the centre, 0 on the rim
      const corner = 1 - round * Math.pow(Math.abs(u * w), 1.5) * 0.35; // rounded plan corners
      const pinch = 1 - puff * (1 - dome) * 0.55;                      // thinner towards the seams
      p.setXYZ(i, (x0 + x1) / 2 + u * a * corner * (1 - 0.06 * v * v), (y0 + y1) / 2 + v * b * pinch, (z0 + z1) / 2 + w * c * corner * (1 - 0.06 * v * v));
    }
    if (tilt) { // lean about the pillow's own x axis (backrests)
      const c0 = new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      g.applyMatrix4(new THREE.Matrix4().makeTranslation(c0.x, c0.y, c0.z).multiply(new THREE.Matrix4().makeRotationX(tilt)).multiply(new THREE.Matrix4().makeTranslation(-c0.x, -c0.y, -c0.z)));
    }
    smoothNormals(g);
    this.parts.soft.push(finishGeo(g, color));
    return this;
  }
  /**
   * Sewn throw pillow (s x s, thickness t): two puffed fabric sheets meeting at a thin seam, plump centre,
   * slightly pointed corners; smooth-shaded. Centre (cx, cy, cz); tilt leans it back (about x), yaw turns it.
   * n x n grid per sheet -> 4 n^2 tris (n = 4: 64).
   */
  throwPillow(cx, cy, cz, s, t, color, { tilt = 0, yaw = 0, n = 4 } = {}) {
    const pos = [];
    const P = (u, v, side) => {
      const ear = 1 + 0.07 * u * u * v * v;                                   // corners pull out a little
      const x = (u * s / 2) * (1 - 0.06 * (1 - v * v)) * ear, y = (v * s / 2) * (1 - 0.06 * (1 - u * u)) * ear;
      const z = side * (t / 2) * Math.pow(Math.max(0, 1 - u * u), 0.55) * Math.pow(Math.max(0, 1 - v * v), 0.55);
      return [x, y, z];
    };
    for (const side of [1, -1]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u0 = -1 + (2 * i) / n, u1 = -1 + (2 * (i + 1)) / n, v0 = -1 + (2 * j) / n, v1 = -1 + (2 * (j + 1)) / n;
      const a = P(u0, v0, side), b = P(u1, v0, side), c = P(u1, v1, side), d = P(u0, v1, side);
      if (side > 0) pos.push(...a, ...b, ...c, ...a, ...c, ...d); else pos.push(...a, ...c, ...b, ...a, ...d, ...c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.applyMatrix4(new THREE.Matrix4().makeRotationX(tilt));
    g.applyMatrix4(new THREE.Matrix4().makeRotationY(yaw));
    g.applyMatrix4(new THREE.Matrix4().makeTranslation(cx, cy, cz));
    smoothNormals(g);
    this.parts.soft.push(finishGeo(g, color));
    return this;
  }
  /** raw triangle soup [x,y,z,...] (wound counter-clockwise seen from outside) into a layer */
  tris(positions, color, layer = 'solid') {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.computeVertexNormals();
    return this._push(g, color, null, null, layer);
  }
  /** surface of revolution around the y axis at (x, z): profile [[r, y], ...] bottom -> top */
  lathe(profile, x, z, color, seg = 8, layer = 'solid') {
    const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), seg);
    return this._push(g, color, [x, 0, z], null, layer);
  }
  /** plain box by min/max corners (12 tris) */
  boxMM(x0, y0, z0, x1, y1, z1, color, layer) {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    if (w <= 0 || h <= 0 || d <= 0) throw new Error(`degenerate box ${[x0, y0, z0, x1, y1, z1]}`);
    return this._push(new THREE.BoxGeometry(w, h, d), color, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], null, layer, this._autoFrame(x0, z0, x1, z1));
  }
  /** box without the faces nobody can see: hide = any of 'l' 'r' (-x, +x), 'b' 't' (bottom, top), 'k' 'f' (back -z, front +z) */
  boxOpen(hide, x0, y0, z0, x1, y1, z1, color, layer) {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), idx = g.index.array, keep = [];
    'rltbfk'.split('').forEach((f, i) => { if (!hide.includes(f)) keep.push(...idx.slice(i * 6, i * 6 + 6)); });
    g.setIndex(keep); g.clearGroups();
    return this._push(g, color, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], null, layer, this._autoFrame(x0, z0, x1, z1));
  }
  /** chamfered box by min/max corners (44 tris) – soft silhouettes: cushions, mattresses, tops */
  cbox(x0, y0, z0, x1, y1, z1, color, r = 0.02, layer) {
    if (x1 <= x0 || y1 <= y0 || z1 <= z0) throw new Error(`degenerate cbox ${[x0, y0, z0, x1, y1, z1]}`);
    return this._push(chamferBoxGeometry(x0, y0, z0, x1, y1, z1, r), color, null, null, layer, this._autoFrame(x0, z0, x1, z1));
  }
  box(w, h, d, x, y, z, color, rot, layer) { return this._push(new THREE.BoxGeometry(w, h, d), color, [x, y, z], rot, layer); }
  /** vertical cylinder y0..y1 – keep seg at 6 (handles, legs) or 8 (pillars, pots) */
  cyl(rTop, rBot, y0, y1, x, z, color, seg = 8, layer) {
    return this._push(new THREE.CylinderGeometry(rTop, rBot, y1 - y0, seg, 1), color, [x, (y0 + y1) / 2, z], null, layer);
  }
  cylRot(r, len, pos, rot, color, seg = 8, layer) { return this._push(new THREE.CylinderGeometry(r, r, len, seg, 1), color, pos, rot, layer); }
  ico(r, x, y, z, color, detail = 0, layer) { return this._push(new THREE.IcosahedronGeometry(r, detail), color, [x, y, z], null, layer); }
  /** 8-triangle blossom / gem */
  gem(r, x, y, z, color, layer) { return this._push(new THREE.OctahedronGeometry(r, 0), color, [x, y, z], [0, 0.4, 0], layer); }
  cone(r, y0, y1, x, z, color, seg = 8, layer) { return this._push(new THREE.ConeGeometry(r, y1 - y0, seg, 1), color, [x, (y0 + y1) / 2, z], null, layer); }

  /** tapered limb from p0 to p1 (open-ended, 2*seg tris) – branches of fractal trees */
  limb(p0, p1, r0, r1, color, seg = 6, layer) {
    const a = new THREE.Vector3(...p0), d = new THREE.Vector3(...p1).sub(a), len = d.length();
    const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, true).toNonIndexed();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    g.applyMatrix4(new THREE.Matrix4().compose(a.addScaledVector(d, 0.5), q, new THREE.Vector3(1, 1, 1)));
    this.parts[layer || 'solid'].push(finishGeo(g, color));
    return this;
  }
  /**
   * Alpha-masked foliage cluster: n textured cards scattered in an ellipsoid (2 tris each).
   * Normals point away from the cluster centre ("spherical normals"), so the cards light like
   * one soft leafy volume instead of n flat planes. Cards stay inside centre ± (rx, ry, rz).
   */
  leaves(cx, cy, cz, rx, ry, rz, n, color, seed = 1, size = null) {
    const rnd = mulberry(seed * 9301 + n * 17 + Math.round(cx * 100 + cz * 37));
    const col = new THREE.Color(resolveSurfaceColor(color));
    const s = size ?? Math.min(rx, ry, rz) * 0.9;
    const off = Math.max(0, 1 - (s * 0.72) / Math.min(rx, ry, rz)); // keep card corners inside the ellipsoid box
    const pos = [], nor = [], uv = [], cl = [];
    const c = new THREE.Vector3(cx, cy, cz);
    for (let i = 0; i < n; i++) {
      // fibonacci sphere + jitter -> even coverage
      const t = (i + 0.5) / n, phi = Math.acos(1 - 2 * t), th = i * 2.39996 + rnd() * 0.8;
      const dir = new THREE.Vector3(Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th));
      const k = off * (0.55 + 0.45 * rnd());
      const ctr = new THREE.Vector3(cx + dir.x * rx * k, cy + dir.y * ry * k, cz + dir.z * rz * k);
      // card faces roughly outward, randomly spun
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().lerp(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5), 0.45).normalize());
      q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rnd() * Math.PI * 2));
      const h = s * (0.42 + 0.16 * rnd());
      const corner = (u, v) => new THREE.Vector3(u * h, v * h, 0).applyQuaternion(q).add(ctr);
      const quad = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
      const tint = 0.86 + 0.28 * rnd();
      for (const [u, v] of quad) {
        const p = corner(u, v);
        pos.push(p.x, p.y, p.z);
        const nn = p.clone().sub(c); nn.x /= rx; nn.y /= ry; nn.z /= rz; nn.normalize();
        nor.push(nn.x, nn.y, nn.z);
        uv.push((u + 1) / 2, (v + 1) / 2);
        cl.push(col.r * tint, col.g * tint, col.b * tint);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
    this.parts.leaf.push(g);
    return this;
  }

  build(materials, { dropFloorFaces = true } = {}) {
    const group = new THREE.Group();
    let tris = 0;
    if (this.parts.leaf.length) {
      const geo = mergeAttrs(this.parts.leaf, ['position', 'normal', 'uv', 'color']);
      tris += geo.attributes.position.count / 3;
      const mesh = new THREE.Mesh(geo, materials.leaf);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.layer = 'leaf';
      group.add(mesh);
    }
    for (const layer of ['solid', 'soft', 'glow', 'glass', 'sheer']) {
      const list = this.parts[layer];
      if (!list.length) continue;
      const geo = mergeSimple(list, dropFloorFaces);
      tris += geo.attributes.position.count / 3;
      const mesh = new THREE.Mesh(geo, materials[layer]);
      mesh.castShadow = layer === 'solid' || layer === 'soft';
      mesh.receiveShadow = layer === 'solid' || layer === 'soft' || layer === 'sheer';
      mesh.userData.layer = layer;
      if (layer === 'glass' || layer === 'sheer') mesh.renderOrder = 2;
      group.add(mesh);
    }
    group.userData.tris = tris;
    return group;
  }
}

/** smooth normals of ONE non-indexed part: average face normals of coincident vertices (area weighted) */
export function smoothNormals(g) {
  const p = g.attributes.position.array, acc = new Map(), fn = [];
  const key = (i) => `${Math.round(p[i * 3] * 1e4)},${Math.round(p[i * 3 + 1] * 1e4)},${Math.round(p[i * 3 + 2] * 1e4)}`;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), Cc = new THREE.Vector3();
  for (let t = 0; t < p.length / 9; t++) {
    A.fromArray(p, t * 9); B.fromArray(p, t * 9 + 3); Cc.fromArray(p, t * 9 + 6);
    const n = B.clone().sub(A).cross(Cc.clone().sub(A)); fn.push(n);
    for (let k = 0; k < 3; k++) { const K = key(t * 3 + k); const v = acc.get(K) || new THREE.Vector3(); v.add(n); acc.set(K, v); }
  }
  const nor = new Float32Array(p.length);
  for (let i = 0; i < p.length / 3; i++) {
    const v = acc.get(key(i)).clone().normalize(), f = fn[Math.floor(i / 3)].clone().normalize();
    if (v.dot(f) < 0.35) v.copy(f); // keep hard creases (e.g. the back of a fluted panel)
    nor.set([v.x, v.y, v.z], i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return g;
}

/** concatenate non-indexed geometries that share the given attributes */
export function mergeAttrs(list, names) {
  const out = new THREE.BufferGeometry();
  for (const nm of names) {
    const size = list[0].attributes[nm].itemSize;
    const arr = new Float32Array(list.reduce((a, g) => a + g.attributes[nm].array.length, 0));
    let o = 0;
    for (const g of list) { arr.set(g.attributes[nm].array, o); o += g.attributes[nm].array.length; }
    out.setAttribute(nm, new THREE.BufferAttribute(arr, size));
  }
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}
export function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const resolveSurfaceColor = (c) => (typeof c === 'object' && c ? c.c : c);

/**
 * Procedural leaf-cluster sprite (256², RGBA): ~46 pointed leaves fanning out from the centre,
 * grey-scale (tinted by vertex colour) with a darker midrib and edge; alpha = leaf mask.
 * Pure JS so it also builds in node (validator).
 */
export const LEAF_ALPHA_TEST = 0.42;
export function makeLeafTexture(N = 256) {
  const data = new Uint8Array(N * N * 4);
  const rnd = mulberry(4242);
  const leaves = [];
  for (let i = 0; i < 80; i++) {
    const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 0.34;
    const len = 0.13 + rnd() * 0.07;
    const ang = a + (rnd() - 0.5) * 1.2; // mostly radial
    leaves.push({ x: 0.5 + Math.cos(a) * rr, y: 0.5 + Math.sin(a) * rr, c: Math.cos(ang), s: Math.sin(ang), len, wid: len * (0.34 + rnd() * 0.12), lum: 0.7 + rnd() * 0.3 });
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const px = (i + 0.5) / N, py = (j + 0.5) / N;
    let best = null;
    for (const L of leaves) { // later leaves lie on top
      const dx = px - L.x, dy = py - L.y;
      const u = (dx * L.c + dy * L.s) / L.len, v = (-dx * L.s + dy * L.c) / L.wid;
      if (u < -1 || u > 1) continue;
      const half = 1 - u * u; // pointed both ends
      if (Math.abs(v) > half) continue;
      best = { L, u, v: v / half };
    }
    const k = (j * N + i) * 4;
    if (!best) { data[k] = data[k + 1] = data[k + 2] = 200; data[k + 3] = 0; continue; } // leaf-grey, so no dark/light halo bleeds in
    const { L, u, v } = best;
    let lum = L.lum * (0.82 + 0.18 * (1 - Math.abs(v))) * (0.9 + 0.1 * u);
    if (Math.abs(v) < 0.07) lum *= 0.8; // midrib
    if (Math.abs(v) > 0.86) lum *= 0.78; // rim
    const g = Math.min(255, lum * 255);
    data[k] = g; data[k + 1] = g; data[k + 2] = g; data[k + 3] = 255;
  }
  // coverage-preserving mip chain: box-filter, then rescale alpha so the share of texels that pass the
  // alpha test stays the same at every level -> canopies keep their density in the distance
  const TEST = LEAF_ALPHA_TEST * 255;
  const cover = (d) => { let c = 0; for (let k = 3; k < d.length; k += 4) c += d[k] > TEST; return c / (d.length / 4); };
  const cov0 = cover(data);
  const mips = [{ data, width: N, height: N }];
  let prev = data, n = N;
  while (n > 1) {
    const m = n >> 1, out = new Uint8Array(m * m * 4), alpha = new Float32Array(m * m);
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const o = (j * m + i) * 4;
      let wsum = 0; const acc = [0, 0, 0, 0];
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const k = ((j * 2 + dy) * n + i * 2 + dx) * 4, w = prev[k + 3] + 0.01; // colour weighted by coverage
        acc[0] += prev[k] * w; acc[1] += prev[k + 1] * w; acc[2] += prev[k + 2] * w; acc[3] += prev[k + 3]; wsum += w;
      }
      out[o] = acc[0] / wsum; out[o + 1] = acc[1] / wsum; out[o + 2] = acc[2] / wsum; alpha[j * m + i] = acc[3] / 4;
    }
    let lo = 0.5, hi = 8;
    for (let it = 0; it < 18; it++) {
      const sc = (lo + hi) / 2; let c = 0;
      for (let k = 0; k < alpha.length; k++) c += alpha[k] * sc > TEST;
      if (c / alpha.length < cov0) lo = sc; else hi = sc;
    }
    for (let k = 0; k < alpha.length; k++) out[k * 4 + 3] = Math.min(255, alpha[k] * hi);
    mips.push({ data: out, width: m, height: m });
    prev = out; n = m;
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.mipmaps = mips;
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

/** merge non-indexed geometries; optionally delete faces that point down and rest on y=0 (never visible) */
export function mergeSimple(list, dropFloorFaces = false) {
  const keep = [];
  for (const g of list) {
    const p = g.attributes.position.array, nn = g.attributes.normal.array;
    for (let t = 0; t < p.length / 9; t++) {
      if (dropFloorFaces) {
        const ny = (nn[t * 9 + 1] + nn[t * 9 + 4] + nn[t * 9 + 7]) / 3;
        if (ny < -0.99 && p[t * 9 + 1] < 0.002 && p[t * 9 + 4] < 0.002 && p[t * 9 + 7] < 0.002) continue;
      }
      keep.push([g, t]);
    }
  }
  const n = keep.length * 3;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), sf = new Float32Array(n);
  const framed = list.some((g) => g.attributes.texO), tO = framed ? new Float32Array(n * 2) : null, tK = framed ? new Float32Array(n * 2) : null;
  keep.forEach(([g, t], k) => {
    if (framed && g.attributes.texO) { tO.set(g.attributes.texO.array.subarray(t * 6, t * 6 + 6), k * 6); tK.set(g.attributes.texK.array.subarray(t * 6, t * 6 + 6), k * 6); }
    pos.set(g.attributes.position.array.subarray(t * 9, t * 9 + 9), k * 9);
    nor.set(g.attributes.normal.array.subarray(t * 9, t * 9 + 9), k * 9);
    col.set(g.attributes.color.array.subarray(t * 9, t * 9 + 9), k * 9);
    sf.set(g.attributes.surf.array.subarray(t * 3, t * 3 + 3), k * 3);
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setAttribute('surf', new THREE.BufferAttribute(sf, 1));
  if (framed) { out.setAttribute('texO', new THREE.BufferAttribute(tO, 2)); out.setAttribute('texK', new THREE.BufferAttribute(tK, 2)); }
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}

// ------------------------------------------------------------------ PBR surface shader
// Texture arrays (layer == SURF id) made by tools/make-textures.mjs, sampled TRIPLANAR in object
// space (no UVs): albedo modulator (0.5 = palette colour), tangent normal, ORM (AO, roughness, metal).
// Until textures are attached (or in node), pbrOn = 0 and the material is plain vertex colour.
export const TEX_METRES = [1, 1.0, 0.5, 2.4, 1.2, 2.0, 2.0, 5.0, 1.0, 1.8, 1.2, 0.22, 0.5, 0.45, 0.6, 1.0, 1.2, 2.0]; // = tools/make-textures.mjs
export const SURF_UNIFORMS = {
  tAlb: { value: null }, tNrm: { value: null }, tOrm: { value: null },
  pbrOn: { value: 0 }, texMetres: { value: TEX_METRES }, normalScale: { value: 1.0 },
  // pool caustics: world-space water rect (x0, z0, x1, z1), water level, strength (0 at night), time
  uCaust: { value: new THREE.Vector4(0, 0, 0, 0) }, uWaterY: { value: -1e9 }, uCaustK: { value: 0 }, uTime: { value: 0 },
};
const GLSL_PARS = /* glsl */ `
varying float vSurf; varying vec4 vTexF; varying vec3 vLPos; varying vec3 vLNrm; varying mat3 vN2V;
uniform highp sampler2DArray tAlb; uniform highp sampler2DArray tNrm; uniform highp sampler2DArray tOrm;
uniform float pbrOn; uniform float texMetres[18]; uniform float normalScale;
varying vec3 vWPos; uniform vec4 uCaust; uniform float uWaterY; uniform float uCaustK; uniform float uTime;
// tileable procedural water caustic (iterated trig warp), 0..1
float caustic(vec2 uv, float t) {
  vec2 p = mod(uv * 6.28318, 6.28318) - 250.0, i = p; float c = 1.0, inten = 0.005;
  for (int n = 0; n < 4; n++) {
    float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 4.0; c = 1.17 - pow(c, 1.4);
  return clamp(pow(abs(c), 8.0), 0.0, 1.0);
}
vec4 triSample(highp sampler2DArray t, vec3 p, vec3 w, float L){
  return texture(t, vec3(p.zy, L))*w.x + texture(t, vec3(p.xz, L))*w.y + texture(t, vec3(p.xy, L))*w.z;
}`;

export function patchSurfaceMaterial(mat) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, SURF_UNIFORMS);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float surf; attribute vec2 texO; attribute vec2 texK; varying vec4 vTexF; varying float vSurf; varying vec3 vLPos; varying vec3 vLNrm; varying mat3 vN2V; varying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf; vTexF = vec4(texO, texK); vLPos = position; vLNrm = normal; vN2V = normalMatrix; vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL_PARS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  float sL = floor(vSurf + 0.5);
  vec3 sN = normalize(vLNrm);
  // projection weights from the TRUE face normal (smooth-shaded cushions would otherwise smear the top
  // projection down their sides); the smooth normal still drives lighting + the normal-map blend
  vec3 sFN = normalize(cross(dFdx(vLPos), dFdy(vLPos)));
  vec3 sW = pow(abs(sFN), vec3(4.0)); sW /= dot(sW, vec3(1.0));
  vec3 sP = vec3((vLPos.x - vTexF.x) / (1.0 + vTexF.z), vLPos.y, (vLPos.z - vTexF.y) / (1.0 + vTexF.w)) / texMetres[int(sL)];
  vec4 sOrm = vec4(1.0, roughness, metalness, 1.0);
  vec3 sNrmObj = sN;
  if (pbrOn > 0.5) {
    float alb = triSample(tAlb, sP, sW, sL).r;
    diffuseColor.rgb *= alb * 2.0;
    sOrm = triSample(tOrm, sP, sW, sL);
    vec3 tX = texture(tNrm, vec3(sP.zy, sL)).xyz * 2.0 - 1.0;
    vec3 tY = texture(tNrm, vec3(sP.xz, sL)).xyz * 2.0 - 1.0;
    vec3 tZ = texture(tNrm, vec3(sP.xy, sL)).xyz * 2.0 - 1.0;
    tX.xy *= normalScale; tY.xy *= normalScale; tZ.xy *= normalScale;
    tX = vec3(tX.xy + sN.zy, abs(tX.z) * sN.x);   // whiteout blend per projection
    tY = vec3(tY.xy + sN.xz, abs(tY.z) * sN.y);
    tZ = vec3(tZ.xy + sN.xy, abs(tZ.z) * sN.z);
    sNrmObj = normalize(tX.zyx * sW.x + tY.xzy * sW.y + tZ.xyz * sW.z);
  }
  // light focused by the rippling surface onto everything under water (pool liner, floor, steps)
  if (uCaustK > 0.0 && vWPos.y < uWaterY - 0.01 && vWPos.x > uCaust.x && vWPos.x < uCaust.z && vWPos.z > uCaust.y && vWPos.z < uCaust.w) {
    float cst = caustic(vWPos.xz * 0.42 + vWPos.y * 0.12, uTime * 0.55);
    float fade = clamp(1.0 - (uWaterY - vWPos.y) * 0.25, 0.55, 1.0);
    diffuseColor.rgb *= 1.0 + cst * uCaustK * fade;
  }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = sOrm.g;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = sOrm.b;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (pbrOn > 0.5) normal = normalize(vN2V * sNrmObj);')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
reflectedLight.indirectDiffuse *= sOrm.r; reflectedLight.indirectSpecular *= sOrm.r; reflectedLight.directDiffuse *= mix(1.0, sOrm.r, 0.6);
  // sheen shader: fibres of fabric / bouclé / jute catch light at grazing angles (soft velvet rim)
  if (sL == 2.0 || sL == 11.0 || sL == 14.0) {
    float sheenNV = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
    float sheenK = pow(sheenNV, 3.0) * (sL == 11.0 ? 0.55 : 0.35);
    vec3 sheenCol = mix(vec3(1.0), diffuseColor.rgb, 0.4);
    reflectedLight.directDiffuse += reflectedLight.directDiffuse * sheenK * 1.6;
    reflectedLight.indirectDiffuse += sheenCol * sheenK * (reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(0.05)));
  }`);
  };
  mat.customProgramCacheKey = () => 'surf-pbr-v5';
  return mat;
}

/** Browser only: load the three PBR strips into texture arrays and switch the shader on. */
export async function loadSurfaceTextures(renderer, base = './textures/') {
  const load = async (name) => {
    const blob = await (await fetch(base + name + '.png')).blob();
    const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height;
    const ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.drawImage(bmp, 0, 0);
    const data = new Uint8Array(ctx.getImageData(0, 0, bmp.width, bmp.height).data.buffer);
    const layers = bmp.height / bmp.width;
    const t = new THREE.DataArrayTexture(data, bmp.width, bmp.width, layers);
    t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
    return t;
  };
  const [a, n, o] = await Promise.all(['albedo', 'normal', 'orm'].map(load));
  SURF_UNIFORMS.tAlb.value = a; SURF_UNIFORMS.tNrm.value = n; SURF_UNIFORMS.tOrm.value = o;
  SURF_UNIFORMS.pbrOn.value = 1;
}

/** shared materials – created once */
export function makeMaterials() {
  return {
    solid: patchSurfaceMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8, metalness: 0 })),
    // smooth-shaded variant for upholstery / cushions / fluting (normals smoothed per part, see PartBuilder 'soft')
    soft: patchSurfaceMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 })),
    glow: makeGlowMaterial(),
    sheer: makeSheerMaterial(),
    glass: new THREE.MeshStandardMaterial({ color: 0xcfe8f2, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2, depthWrite: false }),
    water: makeWaterMaterial(),
    leaf: makeLeafMaterial(),
  };
}
/** emissive parts (bulbs, LED strips, paper lanterns): PBR surface + emission tinted by the albedo */
function makeGlowMaterial() {
  const mat = patchSurfaceMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffe2b0, emissiveIntensity: 0.9, roughness: 0.6 }));
  const base = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    base(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= clamp(diffuseColor.rgb * 1.15, 0.0, 1.0);');
  };
  mat.customProgramCacheKey = () => 'surf-pbr-v5-glow';
  return mat;
}
/** sheer curtain voile: translucent, double sided, glows a little when the light is behind it */
function makeSheerMaterial() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.62, side: THREE.DoubleSide, roughness: 1, metalness: 0, depthWrite: false });
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
  // light filtered THROUGH the voile: diffuse transmission from the back side + a little haze
  reflectedLight.indirectDiffuse *= 1.35;
  totalEmissiveRadiance += diffuseColor.rgb * 0.08;`)
      // pleats: cloth seen edge-on (fold flanks) is denser than cloth facing you -> the folds read
      .replace('#include <opaque_fragment>', `float sheerNV = abs(dot(normalize(normal), normalize(vViewPosition)));
  diffuseColor.a = mix(0.9, 0.42, sheerNV);
  #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'sheer-v2';
  return mat;
}
function makeLeafMaterial() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: makeLeafTexture(), alphaTest: LEAF_ALPHA_TEST, side: THREE.DoubleSide, roughness: 0.72, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    // keep the spherical normals on BOTH faces of a card (no back-face flip) -> soft volumetric canopy;
    // a little light scattered through the leaves keeps shaded clusters green instead of black
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse += diffuseColor.rgb * 0.06;');
  };
  mat.customProgramCacheKey = () => 'leaf-v1';
  return mat;
}
