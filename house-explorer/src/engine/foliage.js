// Living plants: every prop with a `foliage` list (props.js) is grown by the foliage kit (vendor/foliage,
// the threejs-foliage skill): procedural species with wind, leaf translucency, baked AO, wind-matched
// shadows and leaf-thinning LOD. Same (species, seed, params) -> same plant, so it is deterministic.
//
//   * plants of one (species, seed, params) are instanced together (one draw per chunk/variant/material),
//   * each placement is scaled to fit its declared h (height) and r (reach): the validated prop box holds,
//   * the lawn is the kit's grassField, planted ONCE from the lawn mask (Poisson clumps, chunked LOD).
import * as THREE from '../../vendor/three.module.js';
import { FoliageKit } from '../../vendor/foliage/index.js';
import { createTerrainTextures } from '../../vendor/foliage/atmosphere.js';
import { SPECIES } from '../../vendor/foliage/index.js';

// niwaki: a garden-size cloud-pruned pine = the kit's bonsai recipe (pads on a moyogi trunk) without its pot
// and stand, dropped so the root flare sits on the ground. Scaled up by the fit (3 m+), the pads read as clouds.
if (!SPECIES.niwakiPine) SPECIES.niwakiPine = { kind: 'exterior', fn: (r, p) => {
  const res = SPECIES.bonsaiChuhin.fn(r, { style: 'moyogi', leafType: 'needles', pads: 8, padScale: 1.3, density: 75, cardScale: 1.05, trunkScale: 0.75, leafColor: new THREE.Color(0.72, 0.9, 0.16), stand: false, ...p });
  const minY = res.soilY; // soil level = lawn level: the flare and the root tips stay under ground
  for (const k of ['leaf', 'bark']) { const b = res[k]; for (let i = 1; i < b.pos.length; i += 3) b.pos[i] -= minY; for (const l of b.leaves) l.by -= minY; }
  return { leaf: res.leaf, bark: res.bark, height: res.height - minY, radius: res.radius };
} };

/** smaller numbers for a finished plant geometry: 32 instead of 56 bytes per corner, looks the same */
function compact(g) {
  if (!g || g.userData.small) return; g.userData.small = true; const A = g.attributes, half = (k) => { const a = A[k]; if (!a) return; const r = new Uint16Array(a.array.length); for (let i = 0; i < r.length; i++) r[i] = THREE.DataUtils.toHalfFloat(a.array[i]); g.setAttribute(k, new THREE.Float16BufferAttribute(r, a.itemSize)); };
  half('uv'); half('color'); half('aWind'); const N = A.normal.array, n = N.length / 3, q = new Int8Array(n * 4); for (let i = 0; i < n; i++) { const l = 127 / (Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1); for (let k = 0; k < 3; k++) q[i * 4 + k] = Math.round(N[i * 3 + k] * l); } g.setAttribute('normal', new THREE.BufferAttribute(q, 4, true));
}

export function growFoliage(items, { touch = false, small = false, lawn = null, lawnArea = null, groundY = 0, grass = true, contact = true } = {}) {
  const kit = new FoliageKit({ atlasSize: touch ? 1536 : 2304, alphaToCoverage: !touch });
  kit.lodBias = touch ? 0.85 : 1.35;
  kit.wind = { strength: 0.7, direction: new THREE.Vector2(0.8, -0.6), gustFrequency: 0.1 };
  const root = new THREE.Group(); root.name = 'foliage';

  // ---- gather placements (prop-local -> world), grouped by species / seed / params
  const groups = new Map();
  for (const it of items) {
    const F = it.spec.foliage; if (!F?.length) continue;
    const c = Math.cos(it.rot), s = Math.sin(it.rot);
    for (const f of F) {
      const params = f.params || {}, few = small && touch, near = few && !!f.near, s0 = f.seed ?? 1, seed = few ? (Math.abs(Math.floor(s0)) % (near ? 3 : 6)) + 1 : s0; // phones: fewer different plants of a kind, pot plants without far versions
      const key = `${f.sp}|${seed}|${near && Math.round((it.y + f.y) / 2.5)}|${JSON.stringify(params)}`;
      if (!groups.has(key)) groups.set(key, { sp: f.sp, seed, params, near, list: [] });
      groups.get(key).list.push({ x: it.x + f.x * c + f.z * s, y: it.y + f.y, z: it.z - f.x * s + f.z * c,
        rot: f.rot !== undefined ? it.rot + f.rot : undefined, f, id: it.id });
    }
  }
  let plants = 0;
  for (const { sp, seed, params, near, list } of groups.values()) {
    const V = near ? 1 : Math.min(3, list.length);
    const geos = Array.from({ length: V }, (_, v) => kit.geometry(sp, seed * 1000 + v, params));
    const out = list.map((p, i) => {
      const g = geos[i % V], f = p.f;
      // fit: full height first; a crown wider than the reach is squeezed sideways (down to 60 %), only
      // then is the whole plant scaled down
      let scale = f.scale ?? 1, sxz = 1;
      if (f.fit !== false) {
        const reach = f.r * (f.reach ?? 1);
        scale = f.h / g.height;
        if (g.radius * scale > reach) { sxz = reach / (g.radius * scale); if (sxz < 0.6) { scale = reach / (g.radius * 0.6); sxz = 0.6; } }
      }
      return { x: p.x, y: p.y, z: p.z, rot: p.rot, scale, sxz, variant: i % V };
    });
    const hedge = sp === 'hedge';
    const g = kit.place(sp, out, { seed, params, variants: V, ...(near ? { chunk: 6, lod: [{ dist: 30, keep: 1 }] } : {}), contactShadow: contact && !hedge, tint: hedge ? 0.04 : 0.08, name: `${sp}#${seed}` });
    root.add(g); plants += list.length;
    if (small) { for (const q of kit.cache.values()) for (const k of ['leaf', 'bark', 'pot', 'glaze']) compact(q[k]); kit.rawCache?.clear(); } // the raw lists of numbers are far bigger than the plants
  }

  // ---- bark mulch: beds declare spec.mulch = [x0, z0, x1, z1, y] (local); one mesh with the kit's mulch
  // terrain texture (world-space UVs, 1.2 m per tile) so beds read as real mulched planting, not flat soil
  const mq = [];
  for (const it of items) {
    const M = it.spec.mulch; if (!M) continue;
    const c = Math.cos(it.rot), s = Math.sin(it.rot), W = (lx, lz) => [it.x + lx * c + lz * s, it.z - lx * s + lz * c];
    mq.push([W(M[0], M[1]), W(M[2], M[1]), W(M[2], M[3]), W(M[0], M[3]), it.y + M[4]]);
  }
  const mt = items.filter((it) => it.spec.mulchTris);
  if (mq.length || mt.length) {
    const pos = [], uv = [], nor = [];
    for (const [a, b, cc, d, y] of mq) for (const p of [a, d, cc, a, cc, b]) { pos.push(p[0], y, p[1]); uv.push(p[0] / 1.2, p[1] / 1.2); nor.push(0, 1, 0); }
    // curved beds (engine/zen.js planBeds): world triangles (DoubleSide, so winding does not matter)
    for (const it of mt) for (const p of it.spec.mulchTris) { pos.push(p[0], it.y + it.spec.mulchY, p[1]); uv.push(p[0] / 1.2, p[1] / 1.2); nor.push(0, 1, 0); }
    // keep the winding facing up
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    const T = createTerrainTextures('mulch', { size: touch ? 256 : 512, repeat: 1, seed: 6 });
    const mulch = new THREE.Mesh(g, T.material({ color: new THREE.Color(4.2, 2.9, 2.0), side: THREE.DoubleSide }) /* the kit's mulch is near-black; lift it to warm bark brown */);
    mulch.receiveShadow = true; mulch.name = 'mulch';
    root.add(mulch);
  }

  // ---- lawn: the kit's grass clumps, planted once inside the plot wherever the lawn mask is open
  let lawnGroup = null;
  if (grass && lawn) {
    const { data, width: MW, height: MH } = lawn.tex.image;
    const [mx0, mz0, mx1] = lawn.box, res = (mx1 - mx0) / MW;
    const mask = (x, z) => {
      const i = Math.floor((x - mx0) / res), j = Math.floor((z - mz0) / res);
      return i >= 0 && j >= 0 && i < MW && j < MH && data[j * MW + i] > 127 ? 1 : 0;
    };
    const [ax0, az0, ax1, az1] = lawnArea;
    lawnGroup = kit.grassField({ bounds: { x: [ax0, ax1], z: [az0, az1] }, height: { short: 0.75, turfFescue: 0.25 },
      density: touch ? 1.1 : 2.4, mask, ground: () => groundY + 0.002, seed: 5, chunk: 8 });
    lawnGroup.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
    root.add(lawnGroup);
  }

  // leaf / grass meshes: alpha-tested and wind-displaced in the vertex shader -> kept out of GTAO's G-buffer
  const leafMeshes = [];
  root.traverse((o) => { if (o.isMesh && (o.material === kit.materials.leaf)) leafMeshes.push(o); });
  let triangles = 0;
  root.traverse((o) => { if (o.isInstancedMesh && o.material === kit.materials.leaf) triangles += (o.geometry.index.count / 3) * o.count; });

  return {
    kit, root, leafMeshes, plants, triangles,
    update(time, camera, sun) { kit.update(time, camera, sun); },
  };
}

/**
 * Raked gravel (kare-sansui) for the zen path ribbons: a canvas of small white / cream pebbles (0.5 m tile,
 * 3-9 mm stones, each with a lit top and a shaded rim, also used as the bump map) plus a few broad rake
 * lines that follow the path (every 0.25 m across it, anti-aliased, fading out with distance so they
 * never shimmer). uv = (metres along, metres across) from engine/zen.js.
 */
export function makeRakedGravel({ touch = false } = {}) {
  const N = touch ? 512 : 1024, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), px = N / 0.5;                // pixels per metre
  g.fillStyle = '#b9b3a8'; g.fillRect(0, 0, N, N);
  let seed = 7; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const tones = ['#f7f5f0', '#efebe3', '#e6e1d7', '#fbfaf7', '#ddd7cc', '#f2eee6', '#d2ccc1'];
  const count = 9000;
  for (let k = 0; k < count; k++) {
    const r = (0.0028 + R() * R() * 0.0055) * px, x = R() * N, y = R() * N, a = R() * Math.PI, e = 0.65 + R() * 0.35;
    for (const [ox, oy] of [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N]]) {   // wrap at the tile edges
      if (x + ox < -r * 2 || x + ox > N + r * 2 || y + oy < -r * 2 || y + oy > N + r * 2) continue;
      g.save(); g.translate(x + ox, y + oy); g.rotate(a);
      g.fillStyle = 'rgba(70,64,58,0.7)'; g.beginPath(); g.ellipse(r * 0.18, r * 0.22, r * 1.05, r * e * 1.05, 0, 0, 6.283); g.fill(); // contact shade
      const gr = g.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
      const t = tones[Math.floor(R() * tones.length)];
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, t); gr.addColorStop(1, '#b9b2a6');
      g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, r, r * e, 0, 0, 6.283); g.fill();
      g.restore();
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(2, 2); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const bump = new THREE.CanvasTexture(c); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(2, 2); bump.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.2, roughness: 0.92, metalness: 0, color: '#ffffff' });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 across;\nvarying vec3 vAcrossV;\nvarying vec2 vRk;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAcrossV = normalize((modelViewMatrix * vec4(across, 0.0)).xyz);\nvRk = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAcrossV;\nvarying vec2 vRk;')
      .replace('#include <map_fragment>', `#include <map_fragment>
float rkQ = vRk.y / 0.25 + 0.5;                     // rake lines every 0.25 m across the path
float rkD = (fract(rkQ) - 0.5) * 0.25;              // metres from the nearest groove centre
float rkW = fwidth(vRk.y);
float rkG = 1.0 - smoothstep(0.012, 0.03 + rkW, abs(rkD));   // groove (~4-6 cm wide)
float rkFade = (1.0 - smoothstep(0.03, 0.09, rkW)) * (1.0 - smoothstep(0.66, 0.74, abs(vRk.y)));
diffuseColor.rgb *= 1.0 - 0.16 * rkG * rkFade;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + vAcrossV * sign(rkD) * rkG * 0.35 * rkFade);');
  };
  m.customProgramCacheKey = () => 'raked-gravel-v2';
  return m;
}
