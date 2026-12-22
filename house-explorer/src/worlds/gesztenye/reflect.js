// Planar reflections: the pond and the ice sheets of the street share one plane (one extra render), plus the mirrors.
import * as THREE from '../../../vendor/three.module.js';
import { Reflector } from '../../../vendor/addons/Reflector.js';
import { HAZE } from './air.js';
import { SNOW, SNOWU, LIGHT, MAXO } from './kit.js';
const VERT = `uniform mat4 textureMatrix; attribute float aR; varying vec4 vUv; varying vec3 vP; varying float vR; void main(){ vUv = textureMatrix * vec4(position, 1.0); vR = aR; vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`;
const FRAG = `uniform sampler2D tDiffuse; uniform vec3 uIce, color; uniform float uOn, uSnowAmt; uniform vec3 uHazeC; uniform vec2 uHazeK; uniform int uON; uniform vec3 uOP[${MAXO}]; uniform vec3 uOC[${MAXO}]; varying vec4 vUv; varying vec3 vP; varying float vR;
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float crack(vec2 p){ vec2 g = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), q = g + o; float d = length(o + vec2(h2(q), h2(q + 7.3)) - f); if (d < a) { b = a; a = d; } else b = min(b, d); } return b - a; }
void main(){ vec2 p = vP.xz; float big = vn(p * 0.9) * 0.6 + vn(p * 2.7) * 0.4, a = 1.0 - smoothstep(0.72, 0.98, vR + (big - 0.5) * 0.35); if (a < 0.01) discard;
  vec3 V = normalize(cameraPosition - vP); float F = 0.1 + 0.9 * pow(1.0 - max(V.y, 0.0), 3.0);
  vec2 w = vec2(vn(p * 6.0) - 0.5, vn(p * 6.0 + 31.0) - 0.5) * 0.022 + (big - 0.5) * 0.012; vec4 u = vUv; u.xy += w * u.w;
  vec2 k = u.xy / u.w; vec3 R = (texture2D(tDiffuse, k).rgb * 2.0 + texture2D(tDiffuse, k + vec2(0.0035, 0.002)).rgb + texture2D(tDiffuse, k - vec2(0.0035, -0.004)).rgb) * 0.25;
  float cr = 1.0 - smoothstep(0.0, 0.035, crack(p * 0.75 + big * 0.5)); vec3 lit = uIce; for (int i = 0; i < ${MAXO}; i++) { if (i >= uON) break; vec3 d = uOP[i] - vP; lit += uOC[i] * 0.5 / (1.0 + dot(d, d) * 0.32); }
  vec3 c = lit * mix(vec3(0.10, 0.2, 0.27), vec3(0.42, 0.56, 0.64), big) + lit * cr * 0.35; c = mix(c, R, F * uOn + (1.0 - uOn) * 0.0);
  float s = smoothstep(1.12 - uSnowAmt, 1.32 - uSnowAmt, vn(p * 0.6 + 9.0) * 0.75 + vn(p * 3.1) * 0.35); c = mix(c, lit * vec3(0.82, 0.88, 0.96), s * 0.92);
  c = mix(uHazeC, c, exp(-length(cameraPosition - vP) * uHazeK.y)); gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** blobs: [x, z, rx, rz, rot] all on the snow level */
export function makeIce(blobs, touch, hide = []) {
  const pos = [], aR = [], idx = []; for (const [x, z, rx, rz, rot = 0] of blobs) { const n = 40, rings = 4, o = pos.length / 3; pos.push(x, -z, 0); aR.push(0); for (let r = 1; r <= rings; r++) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, u = Math.cos(a) * rx * (r / rings), v = Math.sin(a) * rz * (r / rings), c = Math.cos(rot), s = Math.sin(rot); pos.push(x + u * c - v * s, -(z + u * s + v * c), 0); aR.push(r / rings); }
    const id = (r, i) => (r ? o + 1 + (r - 1) * n + (i % n) : o); for (let i = 0; i < n; i++) { idx.push(o, id(1, i + 1), id(1, i)); for (let r = 1; r < rings; r++) idx.push(id(r, i), id(r, i + 1), id(r + 1, i), id(r, i + 1), id(r + 1, i + 1), id(r + 1, i)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 1)); g.setIndex(idx); g.computeVertexNormals();
  const res = touch ? 512 : 1024, m = new Reflector(g, { textureWidth: res, textureHeight: Math.round(res * 0.7), clipBias: 0.002, multisample: 0, shader: { name: 'Ice', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uIce: { value: new THREE.Vector3() }, uOn: { value: 1 } }, vertexShader: VERT, fragmentShader: FRAG } });
  Object.assign(m.material.uniforms, { ...HAZE, uSnowAmt: SNOWU.uSnowAmt, uON: LIGHT.uON, uOP: LIGHT.uOP, uOC: LIGHT.uOC }); m.material.transparent = true; m.material.depthWrite = false; m.material.side = THREE.DoubleSide; m.material.polygonOffset = true; m.material.polygonOffsetFactor = m.material.polygonOffsetUnits = -2;
  m.rotation.x = -Math.PI / 2; m.position.y = SNOW + 0.018; const draw = m.onBeforeRender; let n = 0;
  m.onBeforeRender = (r, s, c) => { if (!m.userData.on || (touch && n++ % 2)) return; const v = hide.map((o) => o.visible); hide.forEach((o) => (o.visible = false)); draw.call(m, r, s, c); hide.forEach((o, i) => (o.visible = v[i])); };
  m.userData.on = true; return m;
}
export function makeMirror(w, h, touch) { return new Reflector(new THREE.PlaneGeometry(w, h), { textureWidth: Math.round((touch ? 512 : 1024) * Math.min(1, w / h)), textureHeight: Math.round((touch ? 512 : 1024) * Math.min(1, h / w)), color: 0xd9dde0, clipBias: 0.003, multisample: touch ? 0 : 4 }); }
