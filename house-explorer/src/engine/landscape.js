// Landscape: ground with a cut-out for the pool, pool shell (deck ring, coping, tiled liner, floor,
// entry steps, ladder) and an animated water surface. Pure data in, meshes out (runs in node too).
import * as THREE from '../../vendor/three.module.js';
import { PartBuilder, SURF } from './parts.js';

const C = { deck: { c: '#ddd0bb', s: 'paving' }, coping: { c: '#eee6d8', s: 'concrete' }, liner: { c: '#8fcfe2', s: 'tile' }, floor: { c: '#9ad6e6', s: 'tile' }, step: { c: '#f1f3f1', s: 'tile' }, steel: '#c5cace' };

/** big grass ground at y with a rectangular hole (the pool deck covers the hole edge) */
export function buildGround(y, hole, materials, extent = [-110, -110, 126, 118]) {
  const [X0, Z0, X1, Z1] = extent;
  const rects = hole
    ? [[X0, Z0, X1, hole[1]], [X0, hole[3], X1, Z1], [X0, hole[1], hole[0], hole[3]], [hole[2], hole[1], X1, hole[3]]]
    : [extent];
  const pos = [], nor = [], col = [], sf = [];
  const g = new THREE.Color('#8fb85e');
  for (const [x0, z0, x1, z1] of rects) for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) {
    pos.push(x, y, z); nor.push(0, 1, 0); col.push(g.r, g.g, g.b); sf.push(SURF.grass);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('surf', new THREE.Float32BufferAttribute(sf, 1));
  const m = new THREE.Mesh(geo, materials.solid);
  m.name = 'ground'; m.receiveShadow = true;
  return m;
}

/**
 * pool: { water:[x0,z0,x1,z1] inner shell, deck:[x0,z0,x1,z1], top, depth, waterDrop, steps:{side:'n'|'s'|'e'|'w', span:[a,b] along that wall, n, run}, ladder:{x, side:'n'|'s'} }
 * deck top = pool.top; water surface = top - waterDrop; floor = top - depth.
 */
export function buildPool(pool, materials) {
  const group = new THREE.Group(); group.name = 'pool';
  const [px0, pz0, px1, pz1] = pool.water, [dx0, dz0, dx1, dz1] = pool.deck;
  const top = pool.top, floorY = top - pool.depth, base = top - 0.35, lt = 0.05, cw = 0.35, over = 0.03;
  const pb = new PartBuilder();
  // deck ring as a 9-patch round the coping (bottom hidden below ground): every piece fits whole slabs
  // (PartBuilder auto tile frame), so joints line up with the coping AND the outer deck edge
  const xs = [dx0, px0 - cw + over, px1 + cw - over, dx1], zs = [dz0, pz0 - cw + over, pz1 + cw - over, dz1];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    if (i === 1 && j === 1) continue; // the pool
    if (xs[i + 1] - xs[i] > 0.01 && zs[j + 1] - zs[j] > 0.01) pb.boxMM(xs[i], base, zs[j], xs[i + 1], top, zs[j + 1], C.deck);
  }
  // coping band (slightly raised, overhangs the water by 3 cm)
  const ct = top + 0.025;
  pb.cbox(px0 - cw + over, top, pz0 - cw + over, px1 + cw - over, ct, pz0 + over, C.coping, 0.008);
  pb.cbox(px0 - cw + over, top, pz1 - over, px1 + cw - over, ct, pz1 + cw - over, C.coping, 0.008);
  pb.cbox(px0 - cw + over, top, pz0 + over, px0 + over, ct, pz1 - over, C.coping, 0.008);
  pb.cbox(px1 - over, top, pz0 + over, px1 + cw - over, ct, pz1 - over, C.coping, 0.008);
  // structural walls under the coping (fill between deck ring and liner)
  pb.boxMM(px0 - cw + over, floorY - 0.1, pz0 - cw + over, px1 + cw - over, top, pz0, C.deck);
  pb.boxMM(px0 - cw + over, floorY - 0.1, pz1, px1 + cw - over, top, pz1 + cw - over, C.deck);
  pb.boxMM(px0 - cw + over, floorY - 0.1, pz0, px0, top, pz1, C.deck);
  pb.boxMM(px1, floorY - 0.1, pz0, px1 + cw - over, top, pz1, C.deck);
  // tiled liner + floor
  pb.boxMM(px0, floorY, pz0, px1, top - 0.002, pz0 + lt, C.liner);
  pb.boxMM(px0, floorY, pz1 - lt, px1, top - 0.002, pz1, C.liner);
  pb.boxMM(px0, floorY, pz0 + lt, px0 + lt, top - 0.002, pz1 - lt, C.liner);
  pb.boxMM(px1 - lt, floorY, pz0 + lt, px1, top - 0.002, pz1 - lt, C.liner);
  pb.boxMM(px0 + lt, floorY - 0.1, pz0 + lt, px1 - lt, floorY, pz1 - lt, C.floor);
  // entry steps: full-width treads descending from one short end (non-overlapping boxes -> no z-fight)
  if (pool.steps) {
    const n = pool.steps.n ?? 3, run = pool.steps.run ?? 0.4, rise = (pool.depth - 0.35) / (n + 1);
    const [s0, s1] = pool.steps.span; // range ALONG the wall the steps are built against
    const side = pool.steps.side;
    for (let k = 0; k < n; k++) {
      const yTop = top - 0.35 - rise * k;
      if (side === 'e' || side === 'w') {
        const a = side === 'e' ? px1 - lt - run * (k + 1) : px0 + lt + run * k;
        pb.boxMM(a, floorY, s0, a + run, yTop, s1, C.step);
      } else { // 'n' / 's': treads run in z, span is an x range
        const a = side === 's' ? pz1 - lt - run * (k + 1) : pz0 + lt + run * k;
        pb.boxMM(s0, floorY, a, s1, yTop, a + run, C.step);
      }
    }
  }
  // ladder: two bent rails over the coping + rungs
  if (pool.ladder) {
    const { x, side = 'n' } = pool.ladder, s = side === 'n' ? 1 : -1;
    const wallZ = side === 'n' ? pz0 + lt : pz1 - lt;
    const zi = wallZ + s * 0.14, zo = wallZ - s * (lt + cw), r = 0.022, yh = ct + 0.55;
    for (const lx of [x - 0.25, x + 0.25]) {
      pb.cyl(r, r, floorY + 0.55, yh, lx, zi, C.steel, 6);
      pb.cylRot(r * 0.8, Math.abs(zi - zo), [lx, yh, (zi + zo) / 2], [Math.PI / 2, 0, 0], C.steel, 6);
      pb.cyl(r, r, ct, yh, lx, zo, C.steel, 6);
    }
    for (let k = 0; k < 3; k++) pb.cylRot(0.018, 0.5 - 2 * r, [x, top - 0.45 - k * 0.27, zi], [0, 0, Math.PI / 2], C.steel, 6);
  }
  const shell = pb.build(materials, { dropFloorFaces: false });
  shell.name = 'pool-shell';
  group.add(shell);
  // water surface
  const wy = top - pool.waterDrop;
  const geo = new THREE.PlaneGeometry(px1 - px0 - 2 * lt, pz1 - pz0 - 2 * lt).rotateX(-Math.PI / 2);
  geo.translate((px0 + px1) / 2, wy, (pz0 + pz1) / 2);
  const water = new THREE.Mesh(geo, materials.water);
  water.name = 'water'; water.renderOrder = 3; water.receiveShadow = true;
  group.add(water);
  group.userData = { water, wy };
  return group;
}

/** ripple-normal water: physically light (env reflections + sun glints), cheap (no extra passes) */
export function makeWaterMaterial() {
  const mat = new THREE.MeshStandardMaterial({ color: '#2fa6d2', transparent: true, opacity: 0.6, roughness: 0.04, metalness: 0.0, depthWrite: false });
  const uTime = { value: 0 };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWPos; uniform float uTime;
float wHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wHash(i), wHash(i + vec2(1, 0)), f.x), mix(wHash(i + vec2(0, 1)), wHash(i + vec2(1, 1)), f.x), f.y); }
// three noise octaves, each advected along its own flow direction (flow-map style distortion)
float wHeight(vec2 p, float t) {
  vec2 warp = vec2(wNoise(p * 0.6 + t * 0.07), wNoise(p * 0.6 - t * 0.05 + 7.3)) - 0.5;
  p += warp * 0.9;
  return wNoise(p * 1.6 + vec2(t * 0.32, t * 0.11)) * 0.55 + wNoise(p * 3.7 - vec2(t * 0.21, -t * 0.37)) * 0.3 + wNoise(p * 8.9 + vec2(-t * 0.5, t * 0.24)) * 0.15;
}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec2 p = vWPos.xz; float e = 0.06, t = uTime;
    float h0 = wHeight(p, t), hx = wHeight(p + vec2(e, 0.0), t), hz = wHeight(p + vec2(0.0, e), t);
    vec3 wn = normalize(vec3(-(hx - h0) / e * 0.09, 1.0, -(hz - h0) / e * 0.09));
    normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }`)
      // Fresnel: clear when looking straight down, mirror-like at grazing angles
      .replace('#include <opaque_fragment>', `float fres = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 3.0);
  diffuseColor.a = mix(0.42, 0.9, fres);
  #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'water-v2';
  mat.userData.uTime = uTime;
  return mat;
}
