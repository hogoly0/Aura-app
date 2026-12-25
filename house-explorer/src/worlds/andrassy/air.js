// Own version for the avenue (from ../gesztenye/air.js): clouds, extinction by wavelength, halo of the row of lamps.
// Atmosphere: single-scattering sky (Rayleigh + Mie + ozone, integrated once per time of day on the CPU into a small
// table) and the matching aerial perspective: height fog lit by the sun / moon, with the street lamps glowing in it.
import * as THREE from '../../../vendor/three.module.js';
import { LIGHT, MAXO, ROOMGL, STREET, ROAD } from './kit.js';
const v3 = () => ({ value: new THREE.Vector3() }), CLOCK = { value: 0 };
export const AIR = { uAirR: v3(), uAirM: v3(), uAirB: v3(), uAirS: { value: new THREE.Vector3(0, 1, 0) }, uAirD: { value: new THREE.Vector4(0, 0.02, ROAD, 0.97) }, uAirG: { value: 0 }, uAirF: { value: new THREE.Vector3(0, 0, 0) }, uAirV: { value: 0 }, uAirL: LIGHT.uLampC, // uAirV = thick fog (1 / m): the visibility; // ground fog density, camera indoors, time
  uMist: { value: new THREE.Vector3(0, 0.3, 0) }, uMistC: v3(), uAirT: CLOCK, // vertical fog: density at street level (1 / m), falloff with height (1 / m); its own light
  uAirN: LIGHT.uON, uAirP: LIGHT.uOP, uAirC: LIGHT.uOC };
const PARS = /* glsl */ `
uniform vec3 uAirR, uAirM, uAirB, uAirS; uniform vec4 uAirD; uniform float uAirG; uniform vec3 uAirF; uniform float uAirV; uniform vec3 uAirL, uMist, uMistC; uniform float uAirT; uniform int uAirN; uniform vec3 uAirP[${MAXO}]; uniform vec3 uAirC[${MAXO}];
float airHG(float mu) { return 0.0336 / pow(max(1.5776 - 1.52 * mu, 0.01), 1.5); }
float airRay(float mu) { return 0.0597 * (1.0 + mu * mu); }
vec3 airGlow(float mu) { return uAirR * (airRay(mu) + 0.05) + uAirM * mix(0.09, airHG(mu), exp(-uAirV * 28.0)) + uAirB; } // thick fog scatters many times: hardly any glare round the sun
float mN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(12.7, 31.1)), dot(i + vec2(1, 0), vec2(12.7, 31.1)), dot(i + vec2(0, 1), vec2(12.7, 31.1)), dot(i + vec2(1, 1), vec2(12.7, 31.1)))) * 4375.85); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
/** ground mist between eye and point: thick at the paving, gone above the first floor; drifts in banks */
float airMist(vec3 dir, float D) { float h = max(cameraPosition.y - uAirD.z, 0.0) * uMist.y, dy = max(dir.y * D * uMist.y, -h - 0.5); vec2 q = cameraPosition.xz + dir.xz * min(D * 0.6, 60.0); float bank = 0.55 + 0.9 * (mN(q * 0.05 + vec2(uAirT * 0.03, uAirT * 0.012)) * 0.65 + mN(q * 0.17 - vec2(uAirT * 0.05, 0.0)) * 0.35); return uMist.x * bank * D * exp(-h) * (abs(dy) > 1e-3 ? (1.0 - exp(-dy)) / dy : 1.0) * smoothstep(3.0, 30.0, D); }
vec3 airLamps(vec3 dir, float D) { // light of the lamps scattered on the way (closed form of the inverse-square integral)
  vec3 s = vec3(0.0); if (uAirG <= 0.0) return s;
  for (int i = 0; i < ${MAXO}; i++) { if (i >= uAirN) break; vec3 q = cameraPosition - uAirP[i]; float b = dot(q, dir), c = sqrt(max(dot(q, q) - b * b, 0.0) + 0.12); s += uAirC[i] * (atan((D + b) / c) - atan(b / c)) / c; }
  float k = floor((cameraPosition.x + dir.x * 14.0 - ${STREET.off.toFixed(1)}) / ${STREET.per.toFixed(1)} + 0.5);
  for (int i = -2; i <= 2; i++) { float x = (k + float(i)) * ${STREET.per.toFixed(1)} + ${STREET.off.toFixed(1)}; if (x < ${STREET.x0.toFixed(1)} || x > ${STREET.x1.toFixed(1)}) continue; for (int j = 0; j < 2; j++) { vec3 q = cameraPosition - vec3(x, ${STREET.h.toFixed(2)}, j == 0 ? ${STREET.rows[0].toFixed(2)} : ${STREET.rows[1].toFixed(2)}); float b = dot(q, dir), c = sqrt(max(dot(q, q) - b * b, 0.0) + 0.05); s += uAirL * (atan((D + b) / c) - atan(b / c)) / c; } }
  return s * uAirG * (1.0 + uMist.x * 70.0 * exp(-max(dir.y, 0.0) * 7.0));
}`;
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vAirP;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvAirP = (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\nvarying vec3 vAirP;\n${PARS}\n#endif`;
// the fog belongs BEFORE tone mapping and the sRGB curve (three.js adds it after them): only so do things melt into the sky
THREE.ShaderChunk.fog_fragment = '';
THREE.ShaderChunk.tonemapping_fragment = /* glsl */ `#ifdef USE_FOG
{ float D = length(vAirP); if (uAirD.x > 0.0 && D > 0.01) { vec3 dir = vAirP / D; float dy = vAirP.y * uAirD.y, h = max(cameraPosition.y - uAirD.z, 0.0) * uAirD.y;
  float od = uAirD.x * D * exp(-h) * (abs(dy) > 1e-3 ? (1.0 - exp(-dy)) / dy : 1.0), mu = dot(dir, uAirS);
  // clean air scatters blue first: far things lose contrast, turn blue, then melt into the bright haze over the horizon
  vec3 ext = od * mix(vec3(0.62, 1.0, 1.62), vec3(1.0), smoothstep(0.35, 1.5, od)), f = min(1.0 - exp(-ext), vec3(uAirD.w));
  gl_FragColor.rgb = gl_FragColor.rgb * (vec3(1.0) - f) + airGlow(mu) * f; float mi = 1.0 - exp(-airMist(dir, D)); gl_FragColor.rgb = mix(gl_FragColor.rgb, uMistC, mi) + airLamps(dir, D); } }
#endif
` + THREE.ShaderChunk.tonemapping_fragment;
/** leaves and other materials without our lamp code get the light of the street lamps */
export function lampify(root) {
  root.traverse((o) => { for (const m of [].concat(o.material || [])) { if (!m.isMeshStandardMaterial || m.userData.lamp) continue; const base = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { base.call(m, s, r); Object.assign(s.uniforms, { tGrid: LIGHT.tGrid, tRoom: LIGHT.tRoom, uInEnv: LIGHT.uInEnv }); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform highp sampler2DArray tGrid; uniform highp sampler2D tRoom; uniform float uInEnv;\n${ROOMGL}`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#ifdef USE_FOG
{ vec3 P = cameraPosition + vAirP; int room = roomAt(P); if (room < 255) { vec3 L = rowOf(room, 2); for (int k = 0; k < 4; k++) { vec3 q = rowOf(room, 3 + k * 2) - P; L += rowOf(room, 4 + k * 2) * 0.6 / (1.0 + dot(q, q) * 0.32); } reflectedLight.indirectDiffuse *= uInEnv * 0.8; reflectedLight.indirectSpecular *= uInEnv * 0.5; reflectedLight.directDiffuse += L * diffuseColor.rgb; } }
{ vec3 P = cameraPosition + vAirP, L = vec3(0.0); if (roomAt(P) > 254) for (int i = 0; i < ${MAXO}; i++) { if (i >= uAirN) break; vec3 q = uAirP[i] - P; L += uAirC[i] / (1.0 + dot(q, q) * 0.1); } reflectedLight.directDiffuse += L * diffuseColor.rgb * 0.4; }
if (uAirL.x > 0.0) { vec3 P = cameraPosition + vAirP, L = vec3(0.0); float k = floor((P.x - ${STREET.off.toFixed(1)}) / ${STREET.per.toFixed(1)}); for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) { vec3 q = vec3((k + float(i)) * ${STREET.per.toFixed(1)} + ${STREET.off.toFixed(1)}, ${STREET.h.toFixed(2)}, j == 0 ? ${STREET.rows[0].toFixed(2)} : ${STREET.rows[1].toFixed(2)}) - P; L += uAirL / (1.0 + dot(q, q) * 0.09); } reflectedLight.directDiffuse += L * diffuseColor.rgb * 0.26; }
#endif`); }; m.customProgramCacheKey = () => key + '|lamp'; m.userData.lamp = true; } });
}
/** give every fogged material of a scene the atmosphere uniforms (the chunks above are shared by all of them) */
export function airify(root) {
  root.traverse((o) => { for (const m of [].concat(o.material || [])) { if (m.fog !== true || m.userData.air) continue; const base = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { base.call(m, s, r); Object.assign(s.uniforms, AIR); }; m.customProgramCacheKey = () => key + '|air'; m.userData.air = true; } });
}
// ------------------------------------------------------------------ the integral (km)
const RE = 6360, RT = 6420, BR = [5.8e-3, 13.5e-3, 33.1e-3], BM = 5e-3, OZ = [0.65e-3, 1.88e-3, 0.085e-3];
const exitT = (y, mu) => { const b = y * mu; return -b + Math.sqrt(Math.max(0, b * b - y * y + RT * RT)); };
const dens = (h) => [Math.exp(-h / 8), Math.exp(-h / 1.2), Math.max(0, 1 - Math.abs(h - 25) / 15)];
function scatter(d, s) {
  const p = [0, RE + 0.2, 0], L = Math.min(exitT(p[1], d[1]), 400), n = 18, R = [0, 0, 0], M = [0, 0, 0]; let oR = 0, oM = 0, oO = 0, t0 = 0;
  for (let i = 0; i < n; i++) { const t1 = L * ((i + 1) / n) ** 2, t = (t0 + t1) / 2, dt = t1 - t0; t0 = t1; const x = d[0] * t, y = p[1] + d[1] * t, z = d[2] * t, r = Math.hypot(x, y, z), q = dens(r - RE); oR += q[0] * dt; oM += q[1] * dt; oO += q[2] * dt;
    const ms = (x * s[0] + y * s[1] + z * s[2]) / r, Ls = exitT(r, ms); let a = 0, b = 0, c = 0; for (let j = 0; j < 7; j++) { const u = (Ls * (j + 0.5)) / 7, w = dens(Math.max(0, Math.sqrt(r * r + u * u + 2 * r * u * ms) - RE)); a += w[0]; b += w[1]; c += w[2]; } const du = Ls / 7;
    for (let k = 0; k < 3; k++) { const T = Math.exp(-(BR[k] * (oR + a * du) + BM * 1.1 * (oM + b * du) + OZ[k] * (oO + c * du))); R[k] += T * q[0] * dt * BR[k]; M[k] += T * q[1] * dt * BM; } }
  return [R, M];
}
const W = 32, H = 48;
/** table for one light direction: rows = elevation (y = v^2), columns = azimuth away from the light */
export function skyTables(dir) {
  const h = Math.hypot(dir.x, dir.z) || 1, s = [h, dir.y, 0], out = [new Uint16Array(W * H * 4), new Uint16Array(W * H * 4)], half = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const y = Math.max(0.004, ((j + 0.5) / H) ** 2), az = ((i + 0.5) / W) * Math.PI, c = Math.sqrt(1 - Math.min(y, 1) ** 2), r = scatter([Math.cos(az) * c, y, Math.sin(az) * c], s); r.forEach((v, k) => v.forEach((q, e) => (out[k][(j * W + i) * 4 + e] = half(q)))); }
  const tex = out.map((a) => { const t = new THREE.DataTexture(a, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; });
  const hor = [0.3, 1.6, 2.8].map((a) => scatter([Math.cos(a), 0.05, Math.sin(a)], s)), avg = (k) => new THREE.Vector3(...[0, 1, 2].map((e) => (hor[0][k][e] + hor[1][k][e] + hor[2][k][e]) / 3)); return { tex, R: avg(0), M: avg(1) };
}
/** mean fog colour and strength for what the fog chunks do not reach: the sky dome and the ice */
export const HAZE = { uHazeC: v3(), uHazeK: { value: new THREE.Vector2() } };
export const skyU = { ...HAZE, tR: { value: null }, tM: { value: null }, sunI: v3(), top: v3(), hor: v3(), dir: AIR.uAirS, night: { value: 0 }, disc: v3(), uCloud: { value: 0 }, uTime: CLOCK, cLit: v3(), cDark: v3() };
export const skyMat = new THREE.ShaderMaterial({ uniforms: { ...skyU, ...AIR }, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 v; void main(){ v = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
  fragmentShader: `${PARS} uniform sampler2D tR, tM; uniform vec3 sunI, top, hor, dir, disc; uniform float night; uniform vec3 uHazeC; uniform vec2 uHazeK; uniform float uCloud, uTime; uniform vec3 cLit, cDark; varying vec3 v;
    float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + vec2(1, 1), vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
    float cl(vec2 p, int o) { p += 0.55 * vec2(n2(p * 0.8 + 3.1), n2(p * 0.8 + 9.7)); float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { if (i >= o) break; s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return smoothstep(1.0 - uCloud, 1.32 - uCloud, s); }
    float h1(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
    void main(){ vec3 d = normalize(v); float y = max(d.y, 0.0), mu = dot(d, dir); vec2 a = normalize(d.xz + 1e-5), b = normalize(dir.xz + 1e-5); vec2 u = vec2(acos(clamp(dot(a, b), -1.0, 1.0)) / 3.14159265, sqrt(y));
      vec3 c = sunI * (texture2D(tR, u).rgb * (airRay(mu) + 0.05) + texture2D(tM, u).rgb * airHG(mu)) + mix(hor, top, pow(y, 0.5));
      float cd = 0.0; vec3 cc = vec3(0.0); if (uCloud > 0.0 && d.y > 0.015) { vec2 p = d.xz / (d.y + 0.09) * 0.9 + vec2(uTime * 0.0035, uTime * 0.0012); cd = cl(p, 6); if (cd > 0.003) { vec2 st = dir.xz / (dir.y + 0.35) * 0.13; float sh = cl(p + st, 4) * 0.6 + cl(p + st * 2.2, 3) * 0.4, l = exp(-1.9 * sh) * (0.72 + 0.28 * exp(-2.0 * cd)); cc = mix(cDark, cLit, l) + cLit * pow(max(mu, 0.0), 14.0) * (1.0 - cd) * 1.1; } cd *= smoothstep(0.015, 0.16, d.y) * 0.96; }
      if (night > 0.5) { vec3 q = d * 150.0, g = floor(q), f = fract(q) - 0.5; float r = h1(g); c += step(0.9965, r) * smoothstep(0.32, 0.0, length(f)) * (0.4 + r * 0.6) * smoothstep(0.03, 0.3, d.y); c = mix(c, disc * (0.86 + 0.14 * sin(d.x * 60.0) * sin(d.y * 47.0)), smoothstep(0.99915, 0.99935, mu)); }
      else c += disc * smoothstep(0.9993, 0.9997, mu);
      c = mix(c, cc, cd); c = mix(c, uHazeC, uHazeK.x * exp(-y * 2.2)); c = mix(airGlow(mu), c, exp(-uAirV * 35.0 / (y + 0.12))); /* a fog layer 35 m thick hides the sky */ c = mix(c, uMistC, 1.0 - exp(-airMist(d, 260.0))); gl_FragColor = vec4(c + airLamps(d, 60.0) * step(-0.05, d.y), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
const cache = new Map();
/** q: { dir, I (light strength), tint, base [zenith, horizon], disc, haze (1 / m), night } */
export function setAir(q) {
  const d = new THREE.Vector3(...q.dir).normalize(); if (!cache.has(q)) cache.set(q, skyTables(d)); const t = cache.get(q), C = (c, k = 1) => { const x = new THREE.Color(c); return new THREE.Vector3(x.r * k, x.g * k, x.b * k); };
  AIR.uAirS.value.copy(d); skyU.tR.value = t.tex[0]; skyU.tM.value = t.tex[1]; skyU.sunI.value.copy(C(q.tint, q.I)); skyU.top.value.copy(C(q.base[0])); skyU.hor.value.copy(C(q.base[1])); skyU.night.value = q.night; skyU.disc.value.copy(C(q.disc[0], q.disc[1]));
  AIR.uAirR.value.copy(t.R).multiply(skyU.sunI.value); AIR.uAirM.value.copy(t.M).multiply(skyU.sunI.value); AIR.uAirB.value.copy(skyU.hor.value); AIR.uAirD.value.x = q.haze; AIR.uAirG.value = q.lampGlow || 0; const gold = !q.night && q.dir[1] < 0.5, m = q.mist || (q.night ? [0.024, 0.42, '#6a5b5c', 0.72] : gold ? [0.009, 0.3, '#d9a184', 0.62] : [0.0034, 0.22, '#b9c9dc', 0.72]); AIR.uMist.value.set(m[0], m[1], 0); AIR.uMistC.value.copy(C(m[2], m[3])); skyU.uCloud.value = q.cloud[0]; skyU.cLit.value.copy(C(q.cloud[1], q.cloud[3])); skyU.cDark.value.copy(C(q.cloud[2], q.cloud[3]));
}
