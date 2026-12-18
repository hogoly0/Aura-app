// PartBuilder: compose a low-poly prop from primitives, merged into ONE vertex-coloured
// geometry (1 draw call / prop). Every vertex also carries a SURFACE id that the shared
// material turns into procedural detail (wood grain, fabric weave, planks, tile grout,
// plaster, concrete) – "textures instead of triangles", no UVs needed.
import * as THREE from '../../vendor/three.module.js';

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

// ------------------------------------------------------------------ procedural surface shader
const GLSL_PATTERNS = /* glsl */ `
varying float vSurf; varying vec3 vLPos; varying vec3 vLNrm;
float h31(vec3 p){ p = fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float vnoise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float lineAA(float x, float w){ float fw = max(fwidth(x), 1e-4); return 1.0 - smoothstep(w - fw, w + fw, min(fract(x), 1.0 - fract(x))); }
vec2 planeUV(vec3 p, vec3 n){ vec3 a = abs(n); return a.y > 0.6 ? p.xz : (a.x > a.z ? p.zy : p.xy); }
vec3 surfaceDetail(vec3 col){
  int s = int(vSurf + 0.5); vec3 p = vLPos; vec3 n = normalize(vLNrm);
  float fade = 1.0 - smoothstep(0.0, 0.08, length(fwidth(p)));   // kill detail when it would alias
  if (s == 1) { // wood grain (runs along local x on tops/fronts)
    float g = sin((p.y*3.0 + p.z*3.0 + vnoise(p*vec3(1.5,9.0,9.0))*2.2) * 22.0);
    float f = 1.0 + fade*(0.045*g + 0.07*(vnoise(p*vec3(0.8,6.0,6.0))-0.5));
    return col*f;
  }
  if (s == 2) { // fabric: soft mottling + fine weave
    float f = 1.0 + 0.06*(vnoise(p*7.0)-0.5) + fade*0.035*(vnoise(p*90.0)-0.5);
    return col*f;
  }
  if (s == 3) { // floor planks 0.16 x 1.2m, staggered, per-plank tint + grooves + grain
    float row = floor(p.z/0.16); float off = h21(vec2(row,3.1))*1.2;
    float colI = floor((p.x+off)/1.2);
    float tint = (h21(vec2(row,colI))-0.5)*0.16;
    float groove = max(lineAA(p.z/0.16, 0.012), lineAA((p.x+off)/1.2, 0.0025));
    float grain = sin((p.z*40.0 + vnoise(vec3(p.x*1.2,p.z*30.0,row))*3.0)*6.283)*0.03*fade;
    return col*(1.0+tint+grain)*(1.0 - 0.28*groove*fade);
  }
  if (s == 4 || s == 9) { // tiles (0.3) / paving (0.6) with grout
    float sz = s == 4 ? 0.3 : 0.6; vec2 uv = planeUV(p, n)/sz;
    float grout = max(lineAA(uv.x, 0.025), lineAA(uv.y, 0.025));
    float tint = (h21(floor(uv))-0.5)*0.06;
    return mix(col*(1.0+tint), col*0.82, grout*fade);
  }
  if (s == 5) return col*(1.0 + 0.04*(vnoise(p*2.5)-0.5) + 0.025*fade*(vnoise(p*25.0)-0.5)); // plaster
  if (s == 6) return col*(1.0 + 0.08*(vnoise(p*3.0)-0.5) + 0.05*fade*(h31(floor(p*90.0))-0.5)); // concrete
  if (s == 7) return col*(1.0 + 0.16*(vnoise(p*0.6)-0.5) + 0.08*(vnoise(p*4.0)-0.5)); // grass
  if (s == 8) return col*(1.0 + 0.05*n.y); // metal: slight top sheen
  return col;
}`;

export function patchSurfaceMaterial(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float surf; varying float vSurf; varying vec3 vLPos; varying vec3 vLNrm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf; vLPos = position; vLNrm = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL_PATTERNS}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = surfaceDetail(diffuseColor.rgb);');
  };
  mat.customProgramCacheKey = () => 'surf-v1';
  return mat;
}

/** shared materials – created once */
export function makeMaterials() {
  return {
    solid: patchSurfaceMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.82, metalness: 0 })),
    glow: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, emissive: 0xffe2b0, emissiveIntensity: 0.9, roughness: 0.6 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xcfe8f2, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2, depthWrite: false }),
  };
}
