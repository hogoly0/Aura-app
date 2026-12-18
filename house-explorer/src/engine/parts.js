// PartBuilder: compose a low-poly prop from primitives, merged into ONE vertex-coloured
// geometry (1 draw call / prop). Every vertex also carries a SURFACE id that the shared
// material turns into procedural detail (wood grain, fabric weave, planks, tile grout,
// plaster, concrete) – "textures instead of triangles", no UVs needed.
import * as THREE from '../../vendor/three.module.js';
import { makeWaterMaterial } from './landscape.js';

export const SURF = { plain: 0, wood: 1, fabric: 2, plank: 3, tile: 4, plaster: 5, concrete: 6, grass: 7, metal: 8, paving: 9 };
// colour -> surface registry (props register their palette); explicit {c, s} objects also work
export const SURF_OF = new Map();
export function registerSurface(color, surf) { SURF_OF.set(String(color).toLowerCase(), SURF[surf] ?? surf); }

const _c = new THREE.Color();
export const resolveSurface = (color, def = 0) => {
  if (color && typeof color === 'object') return [color.c, SURF[color.s] ?? 0];
  return [color, SURF_OF.get(String(color).toLowerCase()) ?? def];
};

function finishGeo(g, color) {
  const [hex, surf] = resolveSurface(color);
  _c.set(hex);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3), sf = new Float32Array(n).fill(surf);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('surf', new THREE.BufferAttribute(sf, 1));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'surf'].includes(k)) g.deleteAttribute(k);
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
  constructor() { this.parts = { solid: [], glow: [], glass: [] }; }

  _push(geo, color, pos, rot, layer = 'solid') {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (pos) {
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot?.[0] || 0, rot?.[1] || 0, rot?.[2] || 0));
      m.compose(new THREE.Vector3(...pos), q, new THREE.Vector3(1, 1, 1));
      g.applyMatrix4(m);
    }
    this.parts[layer].push(finishGeo(g, color));
    return this;
  }
  /** plain box by min/max corners (12 tris) */
  boxMM(x0, y0, z0, x1, y1, z1, color, layer) {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    if (w <= 0 || h <= 0 || d <= 0) throw new Error(`degenerate box ${[x0, y0, z0, x1, y1, z1]}`);
    return this._push(new THREE.BoxGeometry(w, h, d), color, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], null, layer);
  }
  /** chamfered box by min/max corners (44 tris) – soft silhouettes: cushions, mattresses, tops */
  cbox(x0, y0, z0, x1, y1, z1, color, r = 0.02, layer) {
    if (x1 <= x0 || y1 <= y0 || z1 <= z0) throw new Error(`degenerate cbox ${[x0, y0, z0, x1, y1, z1]}`);
    return this._push(chamferBoxGeometry(x0, y0, z0, x1, y1, z1, r), color, null, null, layer);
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

  build(materials, { dropFloorFaces = true } = {}) {
    const group = new THREE.Group();
    let tris = 0;
    for (const layer of ['solid', 'glow', 'glass']) {
      const list = this.parts[layer];
      if (!list.length) continue;
      const geo = mergeSimple(list, dropFloorFaces);
      tris += geo.attributes.position.count / 3;
      const mesh = new THREE.Mesh(geo, materials[layer]);
      mesh.castShadow = layer === 'solid';
      mesh.receiveShadow = layer === 'solid';
      mesh.userData.layer = layer;
      if (layer === 'glass') mesh.renderOrder = 2;
      group.add(mesh);
    }
    group.userData.tris = tris;
    return group;
  }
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
  keep.forEach(([g, t], k) => {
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
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}

// ------------------------------------------------------------------ PBR surface shader
// Texture arrays (layer == SURF id) made by tools/make-textures.mjs, sampled TRIPLANAR in object
// space (no UVs): albedo modulator (0.5 = palette colour), tangent normal, ORM (AO, roughness, metal).
// Until textures are attached (or in node), pbrOn = 0 and the material is plain vertex colour.
export const TEX_METRES = [1, 1.0, 0.5, 2.4, 1.2, 2.0, 2.0, 5.0, 1.0, 1.8]; // = tools/make-textures.mjs
export const SURF_UNIFORMS = {
  tAlb: { value: null }, tNrm: { value: null }, tOrm: { value: null },
  pbrOn: { value: 0 }, texMetres: { value: TEX_METRES }, normalScale: { value: 1.0 },
};
const GLSL_PARS = /* glsl */ `
varying float vSurf; varying vec3 vLPos; varying vec3 vLNrm; varying mat3 vN2V;
uniform highp sampler2DArray tAlb; uniform highp sampler2DArray tNrm; uniform highp sampler2DArray tOrm;
uniform float pbrOn; uniform float texMetres[10]; uniform float normalScale;
vec4 triSample(highp sampler2DArray t, vec3 p, vec3 w, float L){
  return texture(t, vec3(p.zy, L))*w.x + texture(t, vec3(p.xz, L))*w.y + texture(t, vec3(p.xy, L))*w.z;
}`;

export function patchSurfaceMaterial(mat) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, SURF_UNIFORMS);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float surf; varying float vSurf; varying vec3 vLPos; varying vec3 vLNrm; varying mat3 vN2V;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf; vLPos = position; vLNrm = normal; vN2V = normalMatrix;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL_PARS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  float sL = floor(vSurf + 0.5);
  vec3 sN = normalize(vLNrm);
  vec3 sW = pow(abs(sN), vec3(4.0)); sW /= dot(sW, vec3(1.0));
  vec3 sP = vLPos / texMetres[int(sL)];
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
  }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = sOrm.g;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = sOrm.b;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (pbrOn > 0.5) normal = normalize(vN2V * sNrmObj);')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= sOrm.r; reflectedLight.indirectSpecular *= sOrm.r; reflectedLight.directDiffuse *= mix(1.0, sOrm.r, 0.6);');
  };
  mat.customProgramCacheKey = () => 'surf-pbr-v2';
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
    glow: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, emissive: 0xffe2b0, emissiveIntensity: 0.9, roughness: 0.6 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xcfe8f2, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2, depthWrite: false }),
    water: makeWaterMaterial(),
  };
}
