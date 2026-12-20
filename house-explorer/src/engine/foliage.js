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

export function growFoliage(items, { touch = false, lawn = null, lawnArea = null, groundY = 0, grass = true } = {}) {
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
      const params = f.params || {}, seed = f.seed ?? 1;
      const key = `${f.sp}|${seed}|${JSON.stringify(params)}`;
      if (!groups.has(key)) groups.set(key, { sp: f.sp, seed, params, list: [] });
      groups.get(key).list.push({ x: it.x + f.x * c + f.z * s, y: it.y + f.y, z: it.z - f.x * s + f.z * c,
        rot: f.rot !== undefined ? it.rot + f.rot : undefined, f, id: it.id });
    }
  }
  let plants = 0;
  for (const { sp, seed, params, list } of groups.values()) {
    const V = Math.min(3, list.length);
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
    const g = kit.place(sp, out, { seed, params, variants: V, contactShadow: !hedge, tint: hedge ? 0.04 : 0.08, name: `${sp}#${seed}` });
    root.add(g); plants += list.length;
  }

  // ---- bark mulch: beds declare spec.mulch = [x0, z0, x1, z1, y] (local); one mesh with the kit's mulch
  // terrain texture (world-space UVs, 1.2 m per tile) so beds read as real mulched planting, not flat soil
  const mq = [];
  for (const it of items) {
    const M = it.spec.mulch; if (!M) continue;
    const c = Math.cos(it.rot), s = Math.sin(it.rot), W = (lx, lz) => [it.x + lx * c + lz * s, it.z - lx * s + lz * c];
    mq.push([W(M[0], M[1]), W(M[2], M[1]), W(M[2], M[3]), W(M[0], M[3]), it.y + M[4]]);
  }
  if (mq.length) {
    const pos = [], uv = [], nor = [];
    for (const [a, b, cc, d, y] of mq) for (const p of [a, d, cc, a, cc, b]) { pos.push(p[0], y, p[1]); uv.push(p[0] / 1.2, p[1] / 1.2); nor.push(0, 1, 0); }
    // keep the winding facing up
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    const T = createTerrainTextures('mulch', { size: touch ? 256 : 512, repeat: 1, seed: 6 });
    const mulch = new THREE.Mesh(g, T.material({ color: '#c9b39b', side: THREE.DoubleSide }));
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
