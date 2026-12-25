// Real short grass on the lawns of the avenue and the körönd: instanced tufts, planted once on the very triangles that are painted as lawn
// (so they follow every slope), left out where a kerb, path, grate, bench foot or trunk covers it. Blades thin out with the distance in the shader.
import { THREE, PAT, XK, adapt, world } from './kit.js';
import { patchSurfaceMaterial } from '../../engine/parts.js';
const CELL = 6, OX = 0, OZ = -2, G = 0.1; // chunks of 6 m, laid so that the strips of the avenue fall into one row each; cover grid 10 cm
const key = (i, j) => (i + 8192) * 16384 + (j + 8192);
/** one tuft: n blades leaning outwards; seg = 2 bends the blade, 1 = a single triangle for the distance. aB = side, height, turn, blade number */
function tuft(n, seg) {
  const b = []; for (let k = 0; k < n; k++) { const a = k * 2.39996 + 0.4, r = 0.008 + 0.022 * Math.sqrt((k + 0.5) / n), V = (s, h) => b.push([r * Math.cos(a), r * Math.sin(a), s, h, a, k / n]); if (seg === 1) { V(-1, 0); V(1, 0); V(0, 1); } else { V(-1, 0); V(1, 0); V(0.72, 0.55); V(-1, 0); V(0.72, 0.55); V(-0.72, 0.55); V(-0.72, 0.55); V(0.72, 0.55); V(0, 1); } }
  const m = b.length, p = new Float32Array(m * 3), q = new Float32Array(m * 4), nn = new Float32Array(m * 3), c = new Float32Array(m * 3).fill(1); b.forEach((v, i) => { p.set([v[0], 0, v[1]], i * 3); q.set(v.slice(2), i * 4); nn[i * 3 + 1] = 1; });
  return { position: new THREE.BufferAttribute(p, 3), normal: new THREE.BufferAttribute(nn, 3), color: new THREE.BufferAttribute(c, 3), surf: new THREE.BufferAttribute(new Float32Array(m), 1), aB: new THREE.BufferAttribute(q, 4) };
}
const U = { uGT: { value: 0 }, uGR: { value: 24 }, uGE: { value: new THREE.Vector3() } };
function material(col) {
  const m = adapt(patchSurfaceMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })), 'grass'), base = m.onBeforeCompile, k = m.customProgramCacheKey(), c = new THREE.Color(col);
  m.onBeforeCompile = (s, r) => { base.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aB; attribute vec3 aP; attribute vec4 aR; uniform float uGT, uGR; uniform vec3 uGE; varying vec4 vGrass;
float gH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float gN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gH(i), gH(i + vec3(1,0,0)), f.x), mix(gH(i + vec3(0,1,0)), gH(i + vec3(1,1,0)), f.x), f.y) * (1.0 - f.z) + f.z * mix(mix(gH(i + vec3(0,0,1)), gH(i + vec3(1,0,1)), f.x), mix(gH(i + vec3(0,1,1)), gH(i + vec3(1,1,1)), f.x), f.y); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{ float d = distance(uGE, aP), dens = 1.0 - smoothstep(0.3, 1.0, d / uGR); dens *= dens; float keep = clamp((dens - aR.x) * 7.0, 0.0, 1.0), h1 = fract(aB.w * 7.31 + aR.x * 13.7), a = aB.z + aR.y * 6.28318, c = cos(aR.y * 6.28318), s = sin(aR.y * 6.28318);
  float n = gN(vec3(aP.xz * 1.1, 1.0)), q = gN(vec3(aP.xz * 9.0, 5.0)), H = (0.044 + 0.042 * aR.z) * (0.65 + 0.6 * h1) * (0.75 + 0.5 * n) * keep, w = (0.003 + 0.0016 * h1) * (1.0 + d * 0.13) * keep;
  vec2 o = mat2(c, -s, s, c) * position.xz, dir = vec2(cos(a), sin(a)); float t = aB.y, lean = H * (0.25 + 0.75 * h1) * t * t;
  float gust = 0.55 + 0.45 * sin(aP.x * 0.35 + uGT * 0.9 + 1.3 * sin(aP.z * 0.3)), sway = t * t * H * (0.32 * gust * sin(uGT * 2.3 + aP.x * 1.7 + aP.z * 1.1) + 0.1 * sin(uGT * 6.1 + aR.x * 40.0));
  vec2 f = aP.xz - uGE.xz; float fl = length(f), foot = smoothstep(0.42, 0.1, fl) * step(uGE.y - aP.y, 2.1) * t; // it gives way under the feet
  transformed = aP + vec3(o.x, 0.0, o.y) + vec3(-dir.y, 0.0, dir.x) * aB.x * w + vec3(dir.x, 0.0, dir.y) * lean + vec3(sway, 0.0, sway * 0.4) + vec3(f.x, 0.0, f.y) / max(fl, 0.05) * foot * 0.045; transformed.y += H * t * (1.0 - 0.25 * h1 * t) * (1.0 - 0.7 * foot) - 0.004;
  vGrass = vec4(n, q, t, aR.w * 0.75 + 0.25 * h1); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vGrass;').replace('#include <roughnessmap_fragment>', `diffuseColor.rgb = vec3(${c.r.toFixed(5)}, ${c.g.toFixed(5)}, ${c.b.toFixed(5)}) * mix(vec3(0.72, 0.8, 0.62), vec3(1.2, 1.12, 0.92), vGrass.x) * (0.8 + 0.4 * vGrass.y) * mix(0.5, 1.3, vGrass.z) * mix(vec3(0.88, 0.96, 0.85), vec3(1.2, 1.05, 0.95), vGrass.w);
diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), diffuseColor.rgb, 0.8);
sOrm = vec4(1.0, 0.8, 0.0, 1.0); sNrmObj = vec3(0.0, 1.0, 0.0);
#include <roughnessmap_fragment>`); };
  m.customProgramCacheKey = () => `${k}|grass-1`; return m;
}
/** groups: built meshes that hold the lawns and all that lies on them; pits: [x, z, half width] kept free */
export function plantGrass(groups, { touch = false, pits = [] } = {}) {
  const TR = [], occ = new Set(), meshes = []; let col = null; const far = (x) => x > XK + 47;
  for (const g of groups) g?.traverse((o) => { if (o.isMesh && (o.name === 'solid' || o.name === 'soft') && o.geometry.attributes.aGrain) meshes.push(o); });
  for (const o of meshes) { const p = o.geometry.attributes.position.array, s = o.geometry.attributes.surf.array, g = o.geometry.attributes.aGrain.array, C = o.geometry.attributes.color.array; for (let i = 0, n = s.length; i < n; i += 3) { if (g[i * 4] !== PAT.lawn || s[i] & 31) continue; const a = i * 3, x0 = Math.min(p[a], p[a + 3], p[a + 6]), x1 = Math.max(p[a], p[a + 3], p[a + 6]), z0 = Math.min(p[a + 2], p[a + 5], p[a + 8]), z1 = Math.max(p[a + 2], p[a + 5], p[a + 8]), A = ((p[a + 5] - p[a + 2]) * (p[a + 6] - p[a]) - (p[a + 3] - p[a]) * (p[a + 8] - p[a + 2])) / 2; if (A < 1e-4 || far(x0)) continue; if (!col) col = [C[a] / 65535, C[a + 1] / 65535, C[a + 2] / 65535]; TR.push([p.subarray(a, a + 9), A]); for (let u = Math.floor(x0); u <= Math.floor(x1); u++) for (let v = Math.floor(z0); v <= Math.floor(z1); v++) occ.add(key(u, v)); } }
  const root = new THREE.Group(); root.name = 'fű'; root.userData.n = 0; if (!TR.length) return { root, update() {} };
  // what covers the lawn: everything that has a footprint between the soil and a hand above it
  const cov = new Set(), put = (x0, z0, x1, z1) => { for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) cov.add(key(i, j)); };
  for (const o of meshes) { const p = o.geometry.attributes.position.array, s = o.geometry.attributes.surf.array, g = o.geometry.attributes.aGrain.array; for (let i = 0, n = s.length; i < n; i += 3) { const a = i * 3; if (p[a + 1] > 0.3 || p[a + 1] < -0.3 || !occ.has(key(Math.floor(p[a]), Math.floor(p[a + 2]))) && !occ.has(key(Math.floor(p[a + 3]), Math.floor(p[a + 5]))) && !occ.has(key(Math.floor(p[a + 6]), Math.floor(p[a + 8])))) continue; if (g[i * 4] === PAT.lawn && !(s[i] & 31)) continue; const y1 = Math.max(p[a + 1], p[a + 4], p[a + 7]), y0 = Math.min(p[a + 1], p[a + 4], p[a + 7]); if (y1 < 0.022 || y0 > 0.12) continue;
    const X = [p[a], p[a + 3], p[a + 6]], Z = [p[a + 2], p[a + 5], p[a + 8]], x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z); if (x1 - x0 > 60 || z1 - z0 > 60) continue; if (x1 - x0 < 0.35 || z1 - z0 < 0.35) { if (Math.min(x1 - x0, z1 - z0) < 0.35 && (Math.max(x1 - x0, z1 - z0) < 0.35 || x1 - x0 < 0.02 || z1 - z0 < 0.02)) { put(x0, z0, x1, z1); continue; } }
    const D = (X[1] - X[0]) * (Z[2] - Z[0]) - (X[2] - X[0]) * (Z[1] - Z[0]); if (Math.abs(D) < 1e-5) continue; const e = 0.06; for (let i2 = Math.floor(x0 / G); i2 <= Math.floor(x1 / G); i2++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) { const x = (i2 + 0.5) * G, z = (j + 0.5) * G, u = ((x - X[0]) * (Z[2] - Z[0]) - (X[2] - X[0]) * (z - Z[0])) / D, v = ((X[1] - X[0]) * (z - Z[0]) - (x - X[0]) * (Z[1] - Z[0])) / D, k = e * Math.max(x1 - x0, z1 - z0) / Math.abs(D); if (u > -k && v > -k && u + v < 1 + k) cov.add(key(i2, j)); } } }
  for (const [x, z, w] of pits) put(x - w, z - w, x + w, z + w); for (const b of world.boxes) if (b.y0 < 0.25 && b.y1 > 0.05 && b.tag !== 'korlát' && occ.has(key(Math.floor((b.x0 + b.x1) / 2), Math.floor((b.z0 + b.z1) / 2))) && b.x1 - b.x0 < 3 && b.z1 - b.z0 < 3 && b.tag !== 'pad') put(b.x0, b.z0, b.x1, b.z1);
  const D = touch ? 62 : 128, cells = new Map(); let seed = 7, run = 0.5; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (const [p, A] of TR) { run += A * D; const n = Math.floor(run); run -= n; const o1 = rnd(), o2 = rnd(); for (let i = 0; i < n; i++) { let u = (o1 + i * 0.7548776662) % 1, v = (o2 + i * 0.5698402910) % 1; if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v, x = p[0] * w + p[3] * u + p[6] * v + (rnd() - 0.5) * 0.13, z = p[2] * w + p[5] * u + p[8] * v + (rnd() - 0.5) * 0.13; if (far(x) || cov.has(key(Math.floor(x / G), Math.floor(z / G)))) continue; const y = p[1] * w + p[4] * u + p[7] * v, k = key(Math.floor((x - OX) / CELL), Math.floor((z - OZ) / CELL)); cells.has(k) || cells.set(k, []); cells.get(k).push([rnd(), x, y, z]); } }
  const near = tuft(touch ? 6 : 7, 2), dist = tuft(touch ? 6 : 7, 1), mat = material(new THREE.Color(...col)), R = touch ? 13 : 24, chunks = []; U.uGR.value = R;
  for (const L of cells.values()) { L.sort((a, b) => a[0] - b[0]); const n = L.length, P = new Float32Array(n * 3), Q = new Uint8Array(n * 4), box = new THREE.Box3(); L.forEach((q, i) => { P.set([q[1], q[2], q[3]], i * 3); Q.set([q[0] * 255, rnd() * 255, rnd() * 255, rnd() * 255], i * 4); box.expandByPoint(new THREE.Vector3(q[1], q[2], q[3])); }); box.expandByScalar(0.1); const aP = new THREE.InstancedBufferAttribute(P, 3), aR = new THREE.InstancedBufferAttribute(Q, 4, true);
    const geo = [near, dist].map((t) => { const g = new THREE.InstancedBufferGeometry(); for (const k in t) g.setAttribute(k, t[k]); g.setAttribute('aP', aP); g.setAttribute('aR', aR); g.instanceCount = n; g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); return g; });
    const m = new THREE.Mesh(geo[1], mat); m.receiveShadow = true; m.castShadow = false; m.matrixAutoUpdate = false; m.raycast = () => {}; m.visible = false; root.add(m); chunks.push({ m, geo, box, n }); root.userData.n += n; }
  return { root, update(t, eye) { U.uGT.value = t; U.uGE.value.copy(eye); for (const c of chunks) { const d = c.box.distanceToPoint(eye); if (!(c.m.visible = d < R)) continue; const e = Math.min(1, Math.max(0, (d / R - 0.3) / 0.7)), q = (1 - e * e * (3 - 2 * e)) ** 2, k = Math.min(c.n, Math.ceil(c.n * q)); if (!k) { c.m.visible = false; continue; } c.m.geometry = c.geo[d < (touch ? 2.5 : 5) ? 0 : 1]; c.m.geometry.instanceCount = k; } } };
}
