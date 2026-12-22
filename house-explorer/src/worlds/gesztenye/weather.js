// Weather: snowfall with gusts (flurries), snow blown along the ground, wispy vapour (chimneys, mist over the snow).
import * as THREE from '../../../vendor/three.module.js';
import { SNOW } from './kit.js';
import { AIR } from './air.js';
const U = { t: { value: 0 }, eye: { value: new THREE.Vector3() }, col: { value: new THREE.Color() }, px: { value: 800 }, wind: { value: new THREE.Vector2() }, gust: { value: 0 }, mist: { value: 0.3 }, uAirV: AIR.uAirV };
export const WEATHER = U;
const HOUSE = 'abs(p.x) < 5.95 && p.z > -5.7 && p.z < 6.1 && p.y < 6.1 + (5.95 - abs(p.x)) * 1.05 + 0.4';
export function makeWeather(touch, chimneys) {
  const g = new THREE.Group(); g.name = 'weather';
  const pts = (n, vs, fs) => { const s = new Float32Array(n * 3); for (let i = 0; i < s.length; i++) s[i] = Math.random(); const b = new THREE.BufferGeometry(); b.setAttribute('seed', new THREE.BufferAttribute(s, 3)); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const m = new THREE.Points(b, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: U, vertexShader: vs, fragmentShader: fs })); m.frustumCulled = false; g.add(m); return m; };
  const NF = touch ? 1800 : 4200;
  const flakes = pts(NF, `uniform float t, px, gust; uniform vec3 eye; uniform vec2 wind; attribute vec3 seed; varying float a; void main(){ vec3 b = vec3(26.0, 14.0, 26.0), p = seed * b; float w = 0.7 + 0.6 * seed.y;
    p.y -= t * (0.55 + seed.x * 0.5); p.xz += wind * w; float r = 0.35 + gust * 0.9, q = t * (0.5 + seed.z) + seed.x * 40.0; p += vec3(sin(q), 0.35 * sin(q * 1.7) * gust, cos(q * 0.9)) * r; p = mod(p - eye, b) - b * 0.5 + eye;
    vec4 m = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; if (${HOUSE}) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = clamp(px * 0.028 * (0.6 + seed.y * 0.7) / -m.z, 1.0, 14.0); a = smoothstep(13.0, 7.0, length(p - eye)) * smoothstep(0.3, 1.2, -m.z); }`,
    'uniform vec3 col; varying float a; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(col, a * 0.85 * smoothstep(0.5, 0.15, r)); }');
  // spindrift: fine snow racing low over the ground while a gust lasts
  const drift = pts(touch ? 700 : 1800, `uniform float t, px, gust; uniform vec3 eye; uniform vec2 wind; attribute vec3 seed; varying float a; void main(){ vec3 b = vec3(30.0, 1.0, 30.0), p = seed * b; p.xz += wind * (1.7 + seed.y) + vec2(sin(t + seed.z * 30.0), cos(t * 1.3 + seed.x * 30.0)) * 0.25; p.xz = mod(p.xz - eye.xz, b.xz) - b.xz * 0.5 + eye.xz;
    p.y = ${SNOW.toFixed(2)} + 0.05 + 0.75 * seed.y * seed.y * (0.5 + 0.5 * sin(p.x * 0.7 + t * 1.6) * sin(p.z * 0.5 - t)) + 0.3 * smoothstep(3.0, 9.0, abs(p.z + 9.0)) * 0.3;
    vec4 m = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; if (${HOUSE}) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = clamp(px * 0.02 / -m.z, 1.0, 7.0); a = gust * smoothstep(15.0, 8.0, length(p - eye)) * smoothstep(0.4, 1.4, -m.z) * smoothstep(-0.2, 0.5, sin(p.x * 0.35 + p.z * 0.6 - t * 1.4)); }`,
    'uniform vec3 col; varying float a; void main(){ gl_FragColor = vec4(col, a * 0.5 * smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5))); }');
  // vapour: billboards whose shape is eroded by moving noise; kind 0 = chimney plume, 1 = mist lying on the snow
  const src = [], per = touch ? 9 : 14; for (const [x, y, z, s] of chimneys) for (let i = 0; i < per; i++) src.push([x, y, z, s, i / per, 0]);
  const R = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); }; for (let i = 0; i < (touch ? 16 : 34); i++) src.push([-26 + 54 * R(i, 1), SNOW, -20 + 42 * R(i, 2), 1 + R(i, 3), R(i, 4), 1]);
  const q = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1); q.index = pl.index; q.setAttribute('position', pl.attributes.position); q.setAttribute('aSrc', new THREE.InstancedBufferAttribute(new Float32Array(src.flatMap((s) => s.slice(0, 4))), 4)); q.setAttribute('aSd', new THREE.InstancedBufferAttribute(new Float32Array(src.flatMap((s) => [s[4], s[5]])), 2)); q.instanceCount = src.length;
  const vapour = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: U,
    vertexShader: `uniform float t, gust, mist, uAirV; attribute vec4 aSrc; attribute vec2 aSd; varying vec2 v; varying vec3 p; varying vec3 k; void main(){ v = position.xy; float age, op; vec3 c = aSrc.xyz; vec2 sz;
      if (aSd.y < 0.5) { age = fract(t * 0.075 + aSd.x); float h = age * 5.5 * (1.0 - 0.45 * gust); c.y += h; c.x += age * age * (3.0 + 6.0 * gust) + 0.35 * sin(age * 9.0 + t * 0.4 + aSd.x * 6.0) * age; c.z += 0.4 * age * sin(t * 0.3 + aSd.x * 20.0); sz = vec2(0.5 + 2.6 * age) * aSrc.w; op = smoothstep(0.0, 0.08, age) * pow(1.0 - age, 1.3) * 0.55; }
      else { age = fract(t * 0.018 + aSd.x); c.x += (age - 0.5) * 12.0; c.z += 1.5 * sin(t * 0.07 + aSd.x * 30.0); sz = vec2(7.0, 1.5) * aSrc.w; c.y += 0.45; op = sin(age * 3.14159) * (0.06 + 0.34 * mist); }
      vec3 rt = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])), up = aSd.y < 0.5 ? normalize(vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1])) : vec3(0.0, 1.0, 0.0); p = c + rt * v.x * sz.x + up * v.y * sz.y; k = vec3(op, aSd.x * 17.0, aSd.y); vec4 m = viewMatrix * vec4(p, 1.0); k.x *= smoothstep(0.8, 3.5, -m.z) * exp(-uAirV * length(m.xyz)); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float t; uniform vec3 col; varying vec2 v; varying vec3 p; varying vec3 k; float h(vec2 a){ return fract(sin(dot(a, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 a){ vec2 i = floor(a), f = fract(a); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ if (${HOUSE} && k.z > 0.5) discard; vec2 q = v * (k.z > 0.5 ? vec2(3.4, 1.7) : vec2(2.4)) + k.y; q += vec2(n(q + t * 0.13), n(q + 9.0 - t * 0.11)) * 1.3; float f = n(q * 1.2) * 0.55 + n(q * 2.7 - t * 0.09) * 0.3 + n(q * 5.9) * 0.15, e = 1.0 - smoothstep(0.1, 0.5, length(v));
      float a = smoothstep(0.32, 0.78, f * (0.55 + 0.75 * e)) * e * k.x; if (k.z > 0.5) a *= smoothstep(${(SNOW).toFixed(2)}, ${(SNOW + 0.55).toFixed(2)}, p.y); if (a < 0.004) discard; gl_FragColor = vec4(col * 0.92, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); vapour.frustumCulled = false; g.add(vapour);
  let el = 0, off = new THREE.Vector2(); const st = { group: g, flakes, drift, vapour, NF, storm: false, gust: 0,
    update(dt, eye) { el += dt; const s = Math.sin(el * 0.31) + 0.7 * Math.sin(el * 0.83 + 1) + 0.4 * Math.sin(el * 1.9), natural = Math.max(0, s - 0.75) * 0.7, want = st.storm ? 0.75 + 0.25 * Math.sin(el * 0.9) * Math.sin(el * 0.37) : Math.min(1, natural); st.gust += (want - st.gust) * Math.min(1, dt * 1.2); off.x += dt * (0.12 + 5.2 * st.gust); off.y += dt * (0.03 + 1.5 * st.gust * Math.sin(el * 0.23)); U.t.value = el; U.eye.value.copy(eye); U.wind.value.copy(off); U.gust.value = st.gust; } };
  return st;
}
