// index.js — FoliageKit: mass-produce plants for three.js scenes.
//
//   const kit = new FoliageKit();                        // builds atlas, bark, materials once
//   scene.add(kit.create('monstera', { seed: 3 }));      // single hero plant (Group)
//   scene.add(kit.scatter({ species: 'fern', bounds: { x: [-20, 20], z: [-20, 20] }, minDist: 1.2, ground }));
//   // every frame:
//   kit.update(clock.elapsedTime, camera, sunLight);
import * as THREE from 'three';
import { RNG } from './core.js';
import { createLeafAtlas, createBarkTextures } from './textures.js';
import { createMaterials, createSharedUniforms, wireShadows } from './materials.js';
import { SPECIES, buildSpecies } from './plants.js';
import './props.js';
import './landscape.js';
import './vines.js';
import './biophilic.js';
import './bonsai.js';
import { poissonDisk, thomasClusters, Occupancy } from './scatter.js';

export { SPECIES, Occupancy, poissonDisk, thomasClusters };
export * from './plants.js';
export * from './props.js';
export * from './landscape.js';
export * from './vines.js';
export * from './biophilic.js';
export * from './bonsai.js';
export { PREFABS, PREFAB_NAMES } from './prefabs.js';
export { LEAF_TYPES, createLeafAtlas, createBarkTextures } from './textures.js';
export { RNG, fbm2, noise2 } from './core.js';
import { fbm2 } from './core.js';

const MAT_KEYS = ['bark', 'leaf', 'pot', 'glaze'];
const STATIC_KINDS = new Set(['rock', 'debris', 'structure', 'planter', 'vine', 'holiday']);

export class FoliageKit {
  constructor({ atlasSize = 3072, seed = 7, alphaToCoverage = false } = {}) {
    this.uniforms = createSharedUniforms();
    this.atlas = createLeafAtlas({ size: atlasSize, seed });
    this.barkTex = createBarkTextures({ seed });
    this.materials = createMaterials({ atlas: this.atlas, bark: this.barkTex, uniforms: this.uniforms, alphaToCoverage });
    this.cache = new Map();
    this._sun = new THREE.Vector3();
    this._blob = null;
  }

  get speciesNames() { return Object.keys(SPECIES); }
  speciesOf(kind) { return Object.entries(SPECIES).filter(([, s]) => s.kind === kind).map(([n]) => n); }

  /** Cached BufferGeometries per material for (species, seed, params). */
  geometry(species, seed = 1, params = {}, lod = 1) {
    const rawKey = `${species}|${seed}|${JSON.stringify(params)}`, key = `${rawKey}|${lod}`;
    if (this.cache.has(key)) return this.cache.get(key);
    if (!this.rawCache) this.rawCache = new Map();
    if (!this.rawCache.has(rawKey)) this.rawCache.set(rawKey, buildSpecies(species, seed, params));
    const raw = this.rawCache.get(rawKey);
    const g = { height: raw.height, radius: raw.radius };
    for (const k of MAT_KEYS) g[k] = raw[k] ? (k === 'leaf' ? raw[k].thin(lod, seed) : raw[k]).build() : null;
    this.cache.set(key, g);
    return g;
  }

  /** Default LOD table from plant size: [{ dist, keep }]; beyond the last entry the chunk is culled. */
  lodFor(species, height) {
    if (/^grass/.test(species)) return [{ dist: 22, keep: 1 }, { dist: 45, keep: 0.45 }];
    if (height < 1.2) return [{ dist: 25, keep: 1 }, { dist: 60, keep: 0.4 }, { dist: 140, keep: 0.15 }];
    return [{ dist: Math.max(22, height * 3), keep: 1 }, { dist: Math.max(55, height * 8), keep: 0.35 }, { dist: 600, keep: 0.12 }];
  }

  /** One plant as a Group (meshes per material). */
  create(species, { seed = 1, params = {}, position, rotationY = 0, scale = 1, contactShadow = true } = {}) {
    const g = this.geometry(species, seed, params);
    const group = new THREE.Group();
    group.name = `${species}#${seed}`;
    for (const k of MAT_KEYS) {
      if (!g[k]) continue;
      const m = new THREE.Mesh(g[k], this.materials[k]);
      wireShadows(m, this.materials, k); group.add(m);
    }
    if (contactShadow) group.add(this._blobMesh(g.radius * 1.1));
    if (position) group.position.copy(position);
    group.rotation.y = rotationY; group.scale.setScalar(scale);
    group.userData = { species, height: g.height, radius: g.radius };
    return group;
  }

  /**
   * Low level: instance a species at explicit placements.
   * placements: [{ x, y, z, rot, scale, tint: THREE.Color? , variant? }]
   */
  place(species, placements, { variants = 4, seed = 1, params = {}, chunk = 24, contactShadow = true, castShadow = true, tint = 0.08, name, lod = true, lean = /hedge|wallIvy|topiary/.test(species) || STATIC_KINDS.has(SPECIES[species]?.kind) || SPECIES[species]?.static ? 0 : 0.045 } = {}) {
    const root = new THREE.Group(); root.name = name || `${species}-field`;
    if (!placements.length) return root;
    const r = new RNG(`${species}:place:${seed}`);
    const geos = []; for (let v = 0; v < variants; v++) geos.push(this.geometry(species, seed * 1000 + v, params));
    const levels = lod === false ? [{ dist: Infinity, keep: 1 }] : (Array.isArray(lod) ? lod : this.lodFor(species, geos[0].height));
    const buckets = new Map();
    for (const p of placements) {
      const v = p.variant ?? r.int(0, variants - 1);
      const key = `${Math.floor(p.x / chunk)},${Math.floor(p.z / chunk)}|${v}`;
      if (!buckets.has(key)) buckets.set(key, { v, list: [] });
      buckets.get(key).list.push(p);
    }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
    const tilt = new THREE.Quaternion();
    for (const { v, list } of buckets.values()) {
      const g = geos[v];
      const meshes = [], chunkInfo = { center: new THREE.Vector3(), levels: [], blob: null };
      list.forEach((p) => chunkInfo.center.add(P.set(p.x, p.y ?? 0, p.z))); chunkInfo.center.divideScalar(list.length);
      levels.forEach((lv, li) => {
        const gl = li === 0 && lv.keep === 1 ? g : this.geometry(species, seed * 1000 + v, params, lv.keep);
        const lm = [];
        for (const k of MAT_KEYS) {
          if (!gl[k] || !gl[k].index.count) continue;
          const im = new THREE.InstancedMesh(gl[k], this.materials[k], list.length);
          wireShadows(im, this.materials, k); im.castShadow = castShadow && (li === 0 || (li === 1 && geos[0].height > 3)); im.visible = li === 0; lm.push(im); meshes.push(im);
        }
        chunkInfo.levels.push({ dist: lv.dist, meshes: lm });
      });
      list.forEach((p, i) => {
        Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rot ?? r.float(0, Math.PI * 2));
        if (p.tilt) { tilt.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.tilt); Q.premultiply(tilt); }
        if (lean) { tilt.setFromAxisAngle(new THREE.Vector3(r.float(-1, 1), 0, r.float(-1, 1)).normalize(), r.float(0, lean)); Q.premultiply(tilt); } // nothing grows perfectly plumb
        const s = p.scale ?? 1;
        const sx = s * (p.sxz ?? 1); M.compose(P.set(p.x, p.y ?? 0, p.z), Q, S.set(sx, s, sx)); // sxz: crown squeezed sideways (house-explorer)
        if (p.tint) C.copy(p.tint);
        else { const l = 1 + r.float(-tint, tint), h = r.float(-tint, tint) * 0.6; C.setRGB(l * (1 + h), l, l * (1 - h)); }
        for (const im of meshes) { im.setMatrixAt(i, M); im.setColorAt(i, C); }
      });
      for (const im of meshes) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); root.add(im); }
      if (contactShadow) {
        const blob = new THREE.InstancedMesh(this._blobGeo(), this._blobMat(), list.length);
        list.forEach((p, i) => { const s = (p.scale ?? 1) * g.radius * 1.15; M.compose(P.set(p.x, (p.y ?? 0) + 0.015, p.z), Q.identity(), S.set(s, 1, s)); blob.setMatrixAt(i, M); });
        blob.computeBoundingSphere(); blob.renderOrder = -1; root.add(blob); chunkInfo.blob = blob;
      }
      if (levels.length > 1 || isFinite(levels[0].dist)) (this.lodChunks ||= []).push(chunkInfo);
    }
    root.userData.count = placements.length;
    return root;
  }

  /**
   * High level: generate placements then instance them.
   * points: explicit [[x,z],...] OR generated by Poisson (minDist) / clusters ({ cluster: {parentDist,sizes,sigma,stretch} }).
   * ground(x,z) -> y; mask(x,z) -> 0..1 density; occupancy: shared Occupancy for multi-species layering.
   */
  scatter({ species, points, bounds, minDist = 1, cluster = null, mask = null, ground = () => 0, groundNormal = null, alignToSlope = 0,
    scale = [0.8, 1.2], scaleFn = null, seed = 1, occupancy = null, footprint = null, softness = 0.85, limit = Infinity, ...rest }) {
    const r = new RNG(`${species}:scatter:${seed}`);
    let pts = points;
    if (!pts) pts = cluster ? thomasClusters({ bounds, seed, mask, ...cluster }) : poissonDisk({ bounds, minDist, seed, mask });
    const out = [];
    const fp = footprint ?? minDist * 0.5;
    for (const [x, z] of pts) {
      if (out.length >= limit) break;
      if (bounds && (x < bounds.x[0] || x > bounds.x[1] || z < bounds.z[0] || z > bounds.z[1])) continue;
      if (cluster && mask && r.next() > mask(x, z)) continue;
      const s = (scaleFn ? scaleFn(x, z, r) : 1) * r.float(scale[0], scale[1]);
      if (occupancy) { if (!occupancy.free(x, z, fp * s, softness)) continue; occupancy.add(x, z, fp * s); }
      let tilt = null;
      if (groundNormal && alignToSlope > 0) tilt = new THREE.Vector3(0, 1, 0).lerp(groundNormal(x, z), alignToSlope).normalize();
      out.push({ x, y: ground(x, z), z, scale: s, rot: r.float(0, Math.PI * 2), tilt });
    }
    const g = this.place(species, out, { seed, ...rest });
    g.userData.placements = out;
    return g;
  }

  /**
   * Cover an area with grass. height: 'short' | 'mid' | 'tall' (or mix: { short: 0.6, mid: 0.3, tall: 0.1 }).
   * density multiplies the default clump count. mask(x,z) 0..1 thins it (paths, beds, under trees).
   */
  grassField({ bounds, height = 'mid', density = 1, mask = null, ground = () => 0, seed = 1, chunk = 14, ...rest }) {
    // keys: 'short'|'mid'|'tall' or any grass/turf species name (turfBermuda, turfStAugustine, turfFescue, turfZoysia, sedge...)
    const SPACING = new Proxy({ short: 0.32, mid: 0.42, tall: 0.6 }, { get: (t, k) => t[k] ?? (SPECIES[k]?.kind === 'turf' ? 0.3 : 0.45) });
    const mix = typeof height === 'string' ? { [height]: 1 } : height;
    const group = new THREE.Group(); group.name = 'grassField';
    // one Poisson pass, then assign heights through a low-frequency noise so heights form natural patches
    const minDist = Math.min(...Object.keys(mix).map((k) => SPACING[k])) / Math.sqrt(density);
    const pts = poissonDisk({ bounds, minDist, seed, mask });
    const keys = Object.keys(mix), total = keys.reduce((a, k) => a + mix[k], 0);
    const buckets = Object.fromEntries(keys.map((k) => [k, []]));
    const r = new RNG(`grass:${seed}`);
    for (const [x, z] of pts) {
      let u = (fbm2(x * 0.15, z * 0.15, 3, seed) - 0.2) / 0.6 * 0.8 + r.next() * 0.2, acc = 0, pick = keys[keys.length - 1];
      for (const k of keys) { acc += mix[k] / total; if (u <= acc) { pick = k; break; } }
      // sparser placement for taller grass keeps triangle counts sane
      if (r.next() > (SPACING[keys[0]] / SPACING[pick]) ** 2 * 1.4) continue;
      buckets[pick].push({ x, y: ground(x, z), z, scale: r.float(0.75, 1.25), rot: r.float(0, 6.283) });
    }
    for (const k of keys) {
      const name = { short: 'grassShort', mid: 'grassMid', tall: 'grassTall' }[k] || k;
      group.add(this.place(name, buckets[k], { seed, chunk, variants: 2, contactShadow: false, castShadow: k === 'tall', tint: 0.12, ...rest }));
    }
    group.userData.count = pts.length;
    return group;
  }

  /**
   * Bring an exported GLB (examples/export.html) back to life: swap its plain materials for the kit's animated
   * ones (wind, translucency, mip-safe alpha, wind-matched shadows). The atlas layout is deterministic, so the
   * GLB's UVs match this kit's atlas. Usage: kit.adoptGLTF((await new GLTFLoader().loadAsync(url)).scene)
   */
  adoptGLTF(root) {
    root.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry, w = g.getAttribute('_awind') || g.getAttribute('_AWIND');
      if (w) { g.setAttribute('aWind', w); g.deleteAttribute(w === g.getAttribute('_awind') ? '_awind' : '_AWIND'); }
      else if (!g.getAttribute('aWind')) g.setAttribute('aWind', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
      const k = (o.material?.name || '').replace('foliage_', '');
      if (this.materials[k] && this.materials[k].isMaterial) { o.material = this.materials[k]; wireShadows(o, this.materials, k); }
    });
    return root;
  }

  /** Per-frame: time drives wind; camera+sun drive leaf translucency. */
  update(time, camera, sun = null) {
    this.uniforms.uTime.value = time;
    if (sun) {
      this._sun.copy(sun.position).sub(sun.target ? sun.target.position : new THREE.Vector3()).normalize();
      this.uniforms.uSunColor.value.copy(sun.color).multiplyScalar(Math.min(2.5, sun.intensity * 0.35));
    } else if (!this._sunSet) this._sun.set(0.4, 0.8, 0.3).normalize();
    if (camera) this.uniforms.uSunDirView.value.copy(this._sun).transformDirection(camera.matrixWorldInverse);
    if (camera && this.lodChunks) { // chunk LOD switch + distance cull
      const cp = camera.getWorldPosition(this._cp || (this._cp = new THREE.Vector3())), bias = this.lodBias ?? 1;
      for (const c of this.lodChunks) {
        const d = c.center.distanceTo(cp) / bias;
        let pick = c.levels.findIndex((l) => d < l.dist);
        c.levels.forEach((l, i) => { for (const m of l.meshes) m.visible = i === pick; });
        if (c.blob) c.blob.visible = pick === 0 || pick === 1;
      }
    }
  }

  /** Snow cover 0..1 on every kit plant (shader-level, free). Pair with season: 'winter' and a 'snow' terrain. */
  set snow(v) { this.uniforms.uSnow.value = v; }
  get snow() { return this.uniforms.uSnow.value; }
  set wind({ strength, direction, gustFrequency } = {}) {
    if (strength !== undefined) this.uniforms.uWindStrength.value = strength;
    if (direction) this.uniforms.uWindDir.value.copy(direction).normalize();
    if (gustFrequency !== undefined) this.uniforms.uGustFreq.value = gustFrequency;
  }

  // soft contact shadow under each plant (cheap AO grounding)
  _blobGeo() { return this._bg || (this._bg = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)); }
  _blobMat() {
    if (this._bm) return this._bm;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(0.45, 'rgba(0,0,0,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    return (this._bm = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  }
  _blobMesh(radius) { const m = new THREE.Mesh(this._blobGeo(), this._blobMat()); m.name = 'contactShadow'; m.scale.set(radius, 1, radius); m.position.y = 0.012; m.renderOrder = -1; return m; }

  dispose() {
    for (const g of this.cache.values()) for (const k of MAT_KEYS) g[k]?.dispose();
    this.cache.clear();
    for (const m of Object.values(this.materials)) if (m.dispose) m.dispose();
    this.atlas.map.dispose(); this.atlas.normalMap.dispose(); this.barkTex.map.dispose(); this.barkTex.normalMap.dispose();
  }
}
