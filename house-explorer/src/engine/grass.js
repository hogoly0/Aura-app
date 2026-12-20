// Optimised short lawn grass.
//
// * Real geometry: tufts of 5 blades (1 triangle each), instanced.
// * Planted ONCE: every tuft has a fixed world position, chosen on the CPU from the lawn mask
//   (house, paving, pool deck, hedges, beds, stepping stones are cut out). Nothing is re-placed
//   when you move, so no ring of grass follows the camera.
// * Cheap: the lawn is cut into 5 m chunks (one draw call each, frustum-culled). Tufts in a chunk
//   are stored in a shuffled order with a rank 0..1; far from the camera only the lowest ranks are
//   drawn (instanceCount) and the survivors grow a little, so density falls smoothly with distance
//   while the blades themselves stay put.
// * Wind sway in the vertex shader; blades use the ground's up-normal so they light exactly like
//   the lawn under them (no visible seam), receive shadows, cast none.
import * as THREE from '../../vendor/three.module.js';

const BLADES = 5;

function tuftGeometry(seed = 7) {
  let a = seed;
  const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  const pos = [], tip = [];
  for (let i = 0; i < BLADES; i++) {
    const ang = (i / BLADES) * Math.PI * 2 + rnd() * 0.9, r = 0.015 + rnd() * 0.035;
    const bx = Math.cos(ang) * r, bz = Math.sin(ang) * r;
    const h = 0.065 + rnd() * 0.06, w = 0.009 + rnd() * 0.005;
    const lean = 0.25 + rnd() * 0.35; // tips lean outwards
    const px = -Math.sin(ang) * w, pz = Math.cos(ang) * w; // blade width runs across the radius
    pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, bx + Math.cos(ang) * h * lean, h, bz + Math.sin(ang) * h * lean);
    tip.push(0, 0, 1);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('aTip', new THREE.Float32BufferAttribute(tip, 1));
  return g;
}

/** lawn mask: 1 = grass may grow. box = [x0, z0, x1, z1], res in metres */
export function buildLawnMask({ rects = [], polys = [], box, res = 0.1 }) {
  const [x0, z0, x1, z1] = box;
  const W = Math.ceil((x1 - x0) / res), H = Math.ceil((z1 - z0) / res);
  const data = new Uint8Array(W * H).fill(255);
  const cut = (rx0, rz0, rx1, rz1, test) => {
    const i0 = Math.max(0, Math.floor((rx0 - x0) / res)), i1 = Math.min(W - 1, Math.ceil((rx1 - x0) / res));
    const j0 = Math.max(0, Math.floor((rz0 - z0) / res)), j1 = Math.min(H - 1, Math.ceil((rz1 - z0) / res));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = x0 + (i + 0.5) * res, z = z0 + (j + 0.5) * res;
      if (!test || test(x, z)) data[j * W + i] = 0;
    }
  };
  for (const [a, b, c, d] of rects) cut(a, b, c, d);
  for (const P of polys) {
    const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]);
    cut(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), (x, z) => {
      let inside = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [xi, zi] = P[i], [xj, zj] = P[j];
        if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
      }
      return inside;
    });
  }
  const t = new THREE.DataTexture(data, W, H, THREE.RedFormat, THREE.UnsignedByteType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}

const VERT_PARS = /* glsl */ `
attribute vec4 aInst; attribute float aTip;      // aInst = world x, world z, rank 0..1, seed
uniform float uTime, uGroundY, uNear, uFar, uFarDens;
varying float vTip; varying float vVar;
float gHash(float p) { return fract(sin(p * 12.9898) * 43758.5453); }
float grassDensity(float d) { return mix(1.0, uFarDens, smoothstep(uNear, uFar, d)); }`;

const VERT_BODY = /* glsl */ `
  vec2 wp = aInst.xy;
  float h1 = gHash(aInst.w), h2 = gHash(aInst.w + 17.13), h3 = gHash(aInst.w + 3.71);
  float dens = grassDensity(distance(wp, cameraPosition.xz));
  float keep = 1.0 - smoothstep(dens * 0.8, dens, aInst.z);                 // thin out by rank, smoothly
  float s = keep * pow(dens, -0.35) * (0.7 + 0.6 * h3);
  float a = h1 * 6.2831853, ca = cos(a), sa = sin(a);
  vec3 p = position;
  p.xz = vec2(ca * p.x - sa * p.z, sa * p.x + ca * p.z);
  p *= s;
  float wind = sin(uTime * 1.6 + wp.x * 0.55 + wp.y * 0.35) * 0.6 + sin(uTime * 2.7 + wp.x * 1.7 - wp.y * 1.1) * 0.4;
  p.x += wind * 0.022 * aTip * s; p.z += wind * 0.012 * aTip * s;
  vec3 transformed = vec3(wp.x + p.x, uGroundY + p.y, wp.y + p.z);
  vTip = aTip; vVar = h2;`;

/**
 * @param {{ mask: THREE.DataTexture, maskBox: number[], area?: number[], groundY: number, touch?: boolean }} o
 *   area = [x0, z0, x1, z1] where real blades grow (default: maskBox); beyond it the lawn texture carries on.
 * @returns {{ group: THREE.Group, meshes: THREE.Mesh[], triangles: number, update(camPos: THREE.Vector3, time: number): void }}
 */
export function makeGrass({ mask, maskBox, area = maskBox, groundY, touch = false }) {
  const sp = touch ? 0.13 : 0.1, CH = 5;
  const LOD = touch ? { near: 5, far: 16, farDens: 0.14 } : { near: 8, far: 24, farDens: 0.12 };
  const { data, width: MW, height: MH } = mask.image;
  const [mx0, mz0, mx1, mz1] = maskBox, mres = (mx1 - mx0) / MW;
  const lawn = (x, z) => {
    const i = Math.floor((x - mx0) / mres), j = Math.floor((z - mz0) / mres);
    return i >= 0 && j >= 0 && i < MW && j < MH && data[j * MW + i] > 127;
  };
  let seed = 9173;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const uniforms = { uTime: { value: 0 }, uGroundY: { value: groundY + 0.002 }, uNear: { value: LOD.near }, uFar: { value: LOD.far }, uFarDens: { value: LOD.farDens } };
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);') // light like the lawn
      .replace('#include <begin_vertex>', VERT_BODY);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTip; varying float vVar;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec3 gBase = vec3(0.13, 0.25, 0.06), gTip = vec3(0.40, 0.58, 0.17);             // linear
  diffuseColor.rgb = mix(gBase, gTip, vTip) * (0.85 + 0.3 * vVar);`)
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''));
  };
  mat.customProgramCacheKey = () => 'grass-static-v1';

  const group = new THREE.Group(); group.name = 'grass';
  const tuft = tuftGeometry(11), meshes = [], chunks = [];
  const [ax0, az0, ax1, az1] = area;
  let total = 0;
  for (let cz = az0; cz < az1; cz += CH) for (let cx = ax0; cx < ax1; cx += CH) {
    const pts = [];
    const ex = Math.min(cx + CH, ax1), ez = Math.min(cz + CH, az1);
    for (let z = cz + sp / 2; z < ez; z += sp) for (let x = cx + sp / 2; x < ex; x += sp) {
      const px = x + (rnd() - 0.5) * sp * 0.95, pz = z + (rnd() - 0.5) * sp * 0.95;
      if (lawn(px, pz)) pts.push([px, pz]);
    }
    if (pts.length < 20) continue;
    for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; } // shuffle -> rank
    const inst = new Float32Array(pts.length * 4);
    pts.forEach(([x, z], i) => inst.set([x, z, (i + 0.5) / pts.length, rnd() * 1000], i * 4));
    const g = new THREE.InstancedBufferGeometry();
    for (const k of ['position', 'normal', 'aTip']) g.setAttribute(k, tuft.attributes[k]);
    g.setAttribute('aInst', new THREE.InstancedBufferAttribute(inst, 4));
    g.instanceCount = pts.length;
    const c = new THREE.Vector3((cx + ex) / 2, groundY + 0.1, (cz + ez) / 2);
    g.boundingSphere = new THREE.Sphere(c, Math.hypot(ex - cx, ez - cz) / 2 + 0.3);
    g.boundingBox = new THREE.Box3(new THREE.Vector3(cx, groundY, cz), new THREE.Vector3(ex, groundY + 0.3, ez));
    const mesh = new THREE.Mesh(g, mat);
    mesh.receiveShadow = true; mesh.castShadow = false; mesh.userData.layer = 'grass';
    group.add(mesh); meshes.push(mesh);
    chunks.push({ g, n: pts.length, x0: cx, z0: cz, x1: ex, z1: ez });
    total += pts.length;
  }
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  return {
    group, meshes,
    triangles: total * BLADES,
    /** per frame: only the wind clock and how many (already placed) tufts each chunk draws */
    update(cam, time) {
      uniforms.uTime.value = time;
      for (const c of chunks) {
        const dx = Math.max(c.x0 - cam.x, 0, cam.x - c.x1), dz = Math.max(c.z0 - cam.z, 0, cam.z - c.z1);
        const dens = 1 + (LOD.farDens - 1) * smooth(LOD.near, LOD.far, Math.hypot(dx, dz)); // nearest point = densest
        c.g.instanceCount = Math.min(c.n, Math.ceil(dens * c.n) + 8);
      }
    },
  };
}
