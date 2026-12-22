// Shared kit of the "Gesztenye utca 14." world: materials (room-bounded lamps, brick, tiles, snow), builders, collision.
import * as THREE from '../../../vendor/three.module.js';
import { PartBuilder as Parts, makeMaterials, patchSurfaceMaterial } from '../../engine/parts.js';
import { PROPS } from '../../engine/props.js';

// ------------------------------------------------------------------ wood
// Every wooden part knows which way its fibres run: along its longest axis (found from its vertices). The shader cuts
// each part out of a virtual trunk: growth rings, cathedral figure on flat faces, rings on end grain, pores and streaks.
// Colours that are no natural wood (white doors, green shutters) become smooth satin paint.
const _k = (x) => Math.round(x * 2000);
function grainOf(g) { // -> [x, y, z, seed], each -127..127
  const p = g.attributes.position.array, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { const v = p[i + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
  const c = [0, 1, 2].map((k) => (lo[k] + hi[k]) / 2), d = [0, 1, 2].map((k) => hi[k] - lo[k]), sd = Math.abs(Math.sin(c[0] * 12.9 + c[1] * 78.2 + c[2] * 37.7 + d[0] * 9.1) * 43758.5) % 1, seed = Math.round(sd * 254 - 127); let box = true;
  for (let i = 0; box && i < p.length; i += 3) for (let k = 0; k < 3; k++) if (Math.min(p[i + k] - lo[k], hi[k] - p[i + k]) > 0.021) { box = false; break; }
  if (box) { const k = d.indexOf(Math.max(...d)); return [k === 0 ? 127 : 0, k === 1 ? 127 : 0, k === 2 ? 127 : 0, seed]; }
  const seen = new Set(), C = [0, 0, 0, 0, 0, 0]; let n = 0, m = [0, 0, 0]; const pts = []; for (let i = 0; i < p.length; i += 3) { const q = _k(p[i]) * 73856093 ^ _k(p[i + 1]) * 19349663 ^ _k(p[i + 2]) * 83492791; if (seen.has(q)) continue; seen.add(q); pts.push([p[i], p[i + 1], p[i + 2]]); m = m.map((v, k) => v + p[i + k]); n++; } m = m.map((v) => v / n);
  for (const q of pts) { const x = q[0] - m[0], y = q[1] - m[1], z = q[2] - m[2]; C[0] += x * x; C[1] += y * y; C[2] += z * z; C[3] += x * y; C[4] += x * z; C[5] += y * z; }
  let a = [d[0] + 0.01, d[1] + 0.013, d[2] + 0.017]; if (C[3] < 0) a[1] *= -1; if (C[4] < 0) a[2] *= -1; for (let i = 0; i < 24; i++) { const b = [C[0] * a[0] + C[3] * a[1] + C[4] * a[2], C[3] * a[0] + C[1] * a[1] + C[5] * a[2], C[4] * a[0] + C[5] * a[1] + C[2] * a[2]], L = Math.hypot(...b) || 1; a = b.map((v) => v / L); }
  return [...a.map((v) => Math.round(v * 127)), seed];
}
class PartBuilder extends Parts {
  build(mats, o) {
    const g = super.build(mats, o); for (const m of g.children) { const list = this.parts[m.userData.layer]; if (m.userData.layer !== 'solid' || !list.some((q) => q.attributes.surf?.array[0] === 1)) continue; const n = m.geometry.attributes.position.count; if (list.reduce((a, q) => a + q.attributes.position.count, 0) !== n) continue;
      const arr = new Int8Array(n * 4); let i = 0; for (const q of list) { const c = q.attributes.position.count; if (q.attributes.surf?.array[0] === 1) { const v = grainOf(q); for (let k = 0; k < c; k++) arr.set(v, (i + k) * 4); } i += c; } m.geometry.setAttribute('aGrain', new THREE.BufferAttribute(arr, 4, true)); }
    return g;
  }
}
const WOOD = /* glsl */ `
if (sL == 1.0) { vec3 base = diffuse * vColor.rgb; float nat = smoothstep(0.26, 0.33, base.g / max(base.r, 1e-3)) * smoothstep(0.36, 0.5, (base.r - base.b) / max(base.r, 1e-3)) * step(base.g, base.r);
  vec3 g = dot(vGr.xyz, vGr.xyz) > 0.25 ? normalize(vGr.xyz) : vec3(0.0, 1.0, 0.0), uu = normalize(cross(g, abs(g.y) < 0.8 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), vv = cross(g, uu); float sd = vGr.w * 0.5 + 0.5, l = dot(vLPos, g) + sd * 9.0; vec2 q = vec2(dot(vLPos, uu), dot(vLPos, vv)), qq = q;
  // heart of the trunk: beside the part, wandering along the grain
  vec2 h = floor(q / 0.6) * 0.6 + 0.3; q -= h; q += vec2(0.16 * (sd - 0.5), 0.07 + 0.1 * fract(sd * 7.3)); q += vec2(snN(vec3(l * 0.9, sd * 31.0, 1.0)) - 0.5, snN(vec3(l * 1.3, sd * 17.0, 5.0)) - 0.5) * 0.09 + (snN(vec3(qq * 9.0, l * 1.7)) - 0.5) * 0.022;
  float r = length(q) * mix(95.0, 135.0, fract(sd * 3.7)), fw = clamp(fwidth(r) * 1.1, 0.0, 1.0), f = fract(r), ring = smoothstep(0.15, 0.86, f) * (1.0 - smoothstep(0.9, 1.0, f)), yr = snH(vec3(floor(r), sd * 50.0, 2.0)); ring = mix(ring * (0.55 + 0.6 * yr), 0.42, fw);
  float px = length(fwidth(qq)) + 1e-5, fin = clamp(1.4 - px * 500.0, 0.0, 1.0), fib = snN(vec3(qq * 330.0, l * 5.0)), str = snN(vec3(qq * 42.0, l * 1.1)), pore = smoothstep(0.7, 0.86, snN(vec3(qq * 620.0, l * 22.0))) * clamp(1.3 - px * 900.0, 0.0, 1.0);
  vec3 lightW = base * vec3(1.26, 1.24, 1.18), darkW = base * vec3(0.56, 0.47, 0.4); float t = clamp(ring * 0.72 + (str - 0.5) * 0.5 + (fib - 0.5) * 0.34 * fin, 0.0, 1.0); vec3 w = mix(lightW, darkW, t) * (0.88 + 0.24 * fract(sd * 11.3)); w *= 1.0 - 0.34 * pore;
  vec3 paint = base * (0.985 + 0.03 * snN(vec3(qq * 60.0, l * 3.0))); diffuseColor.rgb = mix(paint, w, nat); sOrm = vec4(1.0, mix(0.42, 0.5 + 0.16 * t + 0.12 * pore, nat), 0.0, 1.0); sNrmObj = sN; }
`;

// ------------------------------------------------------------------ levels (metres)
export const Y = { B: -2.6, G: 0, U: 3.4, A: 6.2 };          // floors: basement, ground, upper, attic
export const CEIL = { B: -0.3, G: 3.1, U: 6.0 };
export const SNOW = -0.85;                                    // trodden snow round the house
export const HX = 5.5, ZB = -5.2, ZF = 5.6;                   // outer walls: x +-5.5, back (garden), front (street)
export const KNEE = 6.55, SLOPE = 1.05;                       // roof: underside starts at KNEE on the outer wall
export const roofY = (x) => KNEE + (HX - Math.abs(x)) * SLOPE;

// ------------------------------------------------------------------ lamps that stay in their room
// Every room has a box; a fragment is lit only by the lamps of the box it lies in: no light through walls, no
// shadow maps, any number of rooms. Corners darken towards the box edges (cheap ambient occlusion).
export const MAXR = 22, MAXO = 12;
const v3s = (n) => Array.from({ length: n }, () => new THREE.Vector3());
export const LIGHT = {
  uRN: { value: 0 }, uRMin: { value: v3s(MAXR) }, uRMax: { value: v3s(MAXR) },
  uRA: { value: v3s(MAXR) }, uRAc: { value: v3s(MAXR) }, uRB: { value: v3s(MAXR) }, uRBc: { value: v3s(MAXR) },
  uRAmb: { value: v3s(MAXR) }, uInEnv: { value: 0.3 },
  uON: { value: 0 }, uOP: { value: v3s(MAXO) }, uOC: { value: v3s(MAXO) },
};
// ------------------------------------------------------------------ snow accumulation
// Snow settles on whatever faces up and sees the sky: a height map of the whole scene, rendered once from above
// (main.js, uTop), tells what lies under a roof. Amount 0..1: patches first, then closed cover, then deeper drifts.
export const SNOWU = { uSnowAmt: { value: 0.55 }, uTop: { value: null }, uTopBox: { value: new THREE.Vector4(-32, -34, 1 / 68, 1 / 68) } };
const SNOW_PARS = /* glsl */ `
uniform float uSnowAmt; uniform sampler2D uTop; uniform vec4 uTopBox;
float snH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float snN(vec3 p);
vec3 snBump(vec3 N, vec3 P) { float e = 0.05; vec2 q = vec2(e, 0.0); float a = snN(P * 3.1) + 0.45 * snN(P * 9.0); vec3 g = vec3(snN((P + q.xyy) * 3.1) + 0.45 * snN((P + q.xyy) * 9.0) - a, 0.0, snN((P + q.yyx) * 3.1) + 0.45 * snN((P + q.yyx) * 9.0) - a) / e; return normalize(N - g * 0.03); } // lumpy, wind-packed surface
float snN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(snH(i), snH(i + vec3(1,0,0)), f.x), mix(snH(i + vec3(0,1,0)), snH(i + vec3(1,1,0)), f.x), f.y), mix(mix(snH(i + vec3(0,0,1)), snH(i + vec3(1,0,1)), f.x), mix(snH(i + vec3(0,1,1)), snH(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
const SNOW_MAIN = /* glsl */ `
{ vec3 gN = normalize((vec4(nonPerturbedNormal, 0.0) * viewMatrix).xyz);
  if (uSnowAmt > 0.01 && gN.y > 0.12) { vec2 tu = (vWPos.xz - uTopBox.xy) * uTopBox.zw; float ex = 1.0;
    if (all(greaterThan(tu, vec2(0.0))) && all(lessThan(tu, vec2(1.0)))) { ex = 0.0; float e = 0.0009, y = vWPos.y + 0.13; ex += step(texture2D(uTop, tu).r, y) * 2.0 + step(texture2D(uTop, tu + vec2(e, 0.0)).r, y) + step(texture2D(uTop, tu - vec2(e, 0.0)).r, y) + step(texture2D(uTop, tu + vec2(0.0, e)).r, y) + step(texture2D(uTop, tu - vec2(0.0, e)).r, y); ex /= 6.0; }
    if (ex > 0.0) { float n = snN(vWPos * 2.3) * 0.6 + snN(vWPos * 8.1) * 0.4, t = 1.02 - uSnowAmt * 1.1, c = ex * smoothstep(0.12, 0.5, gN.y) * smoothstep(t, t + 0.18, gN.y * 0.55 + n * 0.45);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.93, 1.0) * (0.94 + 0.06 * n), c); vec3 bumped = snBump(gN, vWPos); roughnessFactor = mix(roughnessFactor, 0.82, c); metalnessFactor *= 1.0 - c; normal = normalize(mix(normal, normalize((viewMatrix * vec4(bumped, 0.0)).xyz), c * 0.95)); } } }
`;
const LAMP_PARS = /* glsl */ `
uniform int uRN; uniform vec3 uRMin[${MAXR}]; uniform vec3 uRMax[${MAXR}]; uniform vec3 uRA[${MAXR}]; uniform vec3 uRAc[${MAXR}];
uniform vec3 uRB[${MAXR}]; uniform vec3 uRBc[${MAXR}]; uniform vec3 uRAmb[${MAXR}]; uniform float uInEnv;
uniform int uON; uniform vec3 uOP[${MAXO}]; uniform vec3 uOC[${MAXO}];
vec3 lampAt(vec3 P, vec3 N, vec3 L, vec3 col, float wrap) {
  vec3 d = L - P; float r2 = dot(d, d);
  float nl = max((dot(N, d) / sqrt(r2 + 1e-4) + wrap) / (1.0 + wrap), 0.0);
  return col * nl / (1.0 + r2 * 0.32);
}`;
const LAMP_MAIN = /* glsl */ `
#include <lights_fragment_end>
{
  vec3 wN = normalize((vec4(normal, 0.0) * viewMatrix).xyz), lit = vec3(0.0), qP = vWPos + wN * 0.04; int room = -1, near = -1, front = -1;
  for (int i = 0; i < ${MAXR}; i++) { if (i >= uRN) break;
    if (all(greaterThan(qP, uRMin[i])) && all(lessThan(qP, uRMax[i]))) { room = i; break; }
    vec3 qF = vWPos + wN * 0.2; if (all(greaterThan(qF, uRMin[i])) && all(lessThan(qF, uRMax[i]))) front = i; // door leaves: the room they face
    vec3 e = vec3(0.2, 0.0, 0.2); if (near < 0 && all(greaterThan(qP, uRMin[i] - e)) && all(lessThan(qP, uRMax[i] + e))) near = i; } // reveals, door leaves: the room next to them
  if (room < 0) room = front >= 0 ? front : near;
  if (room >= 0) {
    vec3 a = max(vWPos - uRMin[room], 0.0), b = max(uRMax[room] - vWPos, 0.0), m = min(a, b);
    vec3 o = mix(vec3(0.62), vec3(1.0), smoothstep(vec3(0.0), vec3(0.55), m)); o = mix(o, vec3(1.0), smoothstep(0.5, 0.9, abs(wN)));
    float ao = o.x * o.y * o.z;
    lit = lampAt(vWPos, wN, uRA[room], uRAc[room], 0.35) + lampAt(vWPos, wN, uRB[room], uRBc[room], 0.2) + uRAmb[room] * (0.75 + 0.25 * wN.y);
    lit *= ao; reflectedLight.indirectDiffuse *= uInEnv * ao; reflectedLight.indirectSpecular *= uInEnv * ao;
  } else {
    bool inside = abs(vWPos.x) < 5.3 && vWPos.z > -5.0 && vWPos.z < 5.4 && vWPos.y < 6.3;
    if (inside) { reflectedLight.indirectDiffuse *= uInEnv; reflectedLight.indirectSpecular *= uInEnv; }
    else for (int i = 0; i < ${MAXO}; i++) { if (i >= uON) break; lit += lampAt(vWPos, wN, uOP[i], uOC[i], 0.25); }
  }
  if (room >= 0) { vec3 wV = normalize(cameraPosition - vWPos); float a2 = max(material.roughness * material.roughness, 0.03); a2 *= a2; // highlight of the room lamps (GGX)
    for (int k = 0; k < 2; k++) { vec3 L0 = (k == 0 ? uRA[room] : uRB[room]) - vWPos, Lc = k == 0 ? uRAc[room] : uRBc[room]; float r2 = dot(L0, L0); L0 /= sqrt(r2 + 1e-4); vec3 Hh = normalize(L0 + wV); float nh = max(dot(wN, Hh), 0.0), q = nh * nh * (a2 - 1.0) + 1.0, vh = max(dot(wV, Hh), 0.0), nv = max(dot(wN, wV), 0.05), nl2 = max(dot(wN, L0), 0.0); vec3 Fr = material.specularColor + (1.0 - material.specularColor) * pow(1.0 - vh, 5.0);
      reflectedLight.directSpecular += Lc * Fr * min(a2 / (q * q) * nl2 / (4.0 * mix(nv * nl2, 1.0, 0.35)), 6.0) / (1.0 + r2 * 0.32); } }
  reflectedLight.directDiffuse += lit * diffuseColor.rgb;
}`;
const PATTERN = {
  // herringbone parquet, 7.5 x 37.5 cm blocks laid at 45 degrees
  parquet: `{ vec2 p = mat2(0.7071, 0.7071, -0.7071, 0.7071) * vWPos.xz / 0.075; vec2 fw = fwidth(p); float x = floor(p.x), y = floor(p.y), m = mod(x - y, 10.0); vec2 q, id; if (m < 5.0) { q = vec2((p.x - x + m) / 5.0, fract(p.y)); id = vec2(x - m, y); } else { q = vec2((p.y - y + 9.0 - m) / 5.0, fract(p.x)); id = vec2(x, y - 9.0 + m) + 0.37; }
    float h = fract(sin(dot(id, vec2(12.98, 78.23))) * 43758.5), g = sin((q.y * 5.0 + h * 40.0 + 0.7 * sin(q.x * 9.0 + h * 20.0)) * 4.0) * 0.5 + 0.5, w = max(fw.x, fw.y); float e = smoothstep(0.0, 0.05 + w, min(q.y, 1.0 - q.y)) * smoothstep(0.0, 0.012 + w * 0.2, min(q.x, 1.0 - q.x)); float far = clamp(w * 1.4, 0.0, 1.0);
    diffuseColor.rgb = mix(diffuseColor.rgb * (0.72 + 0.5 * h) * (0.9 + 0.16 * g) * (0.45 + 0.55 * e), diffuseColor.rgb * 0.93, far); }`,
  // encaustic cement tiles (cementlap), 20 cm: star and quarter circles
  cement: `{ vec2 p = vWPos.xz / 0.2; float w = max(fwidth(p.x), fwidth(p.y)); vec2 f = fract(p) - 0.5, a = abs(f); float r = length(f), c = length(a - 0.5); vec3 cr = vec3(0.80, 0.74, 0.62), gr = vec3(0.13, 0.24, 0.22), tc = vec3(0.50, 0.17, 0.10), k = cr; float s = w * 0.8 + 0.004;
    k = mix(k, gr, smoothstep(s, -s, abs(c - 0.36) - 0.035)); k = mix(k, tc, smoothstep(s, -s, c - 0.2)); k = mix(k, cr, smoothstep(s, -s, c - 0.09)); k = mix(k, gr, smoothstep(s, -s, max(a.x + a.y * 0.42, a.y + a.x * 0.42) - 0.24)); k = mix(k, tc, smoothstep(s, -s, r - 0.075));
    float h = fract(sin(dot(floor(p), vec2(12.98, 78.23))) * 43758.5); k *= 0.92 + 0.12 * h; k = mix(k * 0.6, k, smoothstep(0.0, 0.012 + w, 0.5 - max(a.x, a.y))); diffuseColor.rgb = mix(k, vec3(0.47, 0.42, 0.34), clamp(w * 1.5 - 0.1, 0.0, 1.0)); }`,
  // wallpaper: tone-on-tone stripes with a small sprig
  wallp: `{ vec3 an = abs(normalize(vLNrm)); float u = an.x > 0.6 ? vWPos.z : vWPos.x; vec2 p = vec2(u / 0.16, vWPos.y / 0.24); float w = max(fwidth(p.x), fwidth(p.y)), fd = clamp(1.0 - w * 2.0, 0.0, 1.0); float st = smoothstep(0.24 - w, 0.24 + w, abs(fract(p.x) - 0.5)); p.y += 0.5 * mod(floor(p.x), 2.0); vec2 q = fract(p) - 0.5; q.y *= 1.5; q.x = abs(q.x);
    float leaf = min(length((q - vec2(0.07, 0.05)) * vec2(1.7, 1.0) * 1.0 - vec2(0.0)) - 0.07, min(length((q - vec2(0.05, -0.12)) * vec2(1.6, 1.0)) - 0.05, length(q - vec2(0.0, 0.2)) - 0.04)); leaf = min(leaf, max(q.x - 0.008, abs(q.y) - 0.24)); diffuseColor.rgb *= mix(0.96, mix(0.9, 1.0, st) * mix(0.72, 1.0, smoothstep(-w, w + 0.01, leaf)), fd); }`,
  // dressed limestone in courses: blocks of varying length, chiselled margins, tone from block to block
  ashlar: `{ vec3 an = abs(normalize(vLNrm)); vec2 q = an.x > 0.6 ? vWPos.zy : an.z > 0.6 ? vWPos.xy : vWPos.xz; q.y += 0.13; q.y /= 0.215; float r = floor(q.y), k = fract(sin(r * 91.7) * 4373.1); q.x = q.x / (0.42 + 0.16 * k) + k * 7.0; vec2 c = vec2(floor(q.x), r), f = fract(q), fw = fwidth(q); float h = fract(sin(dot(c, vec2(12.98, 78.23))) * 43758.5);
    vec2 d = min(f, 1.0 - f) * vec2(0.48, 0.215); float w = max(fw.x * 0.48, fw.y * 0.215), j = smoothstep(0.004, 0.009 + w, min(d.x, d.y)), m = smoothstep(0.022, 0.028 + w, min(d.x, d.y)), n = snN(vWPos * 38.0) * 0.6 + snN(vWPos * 9.0) * 0.4;
    vec3 st = diffuseColor.rgb * (0.86 + 0.26 * h) * mix(1.06, 0.9 + 0.2 * n, m); st *= 1.0 + 0.1 * (smoothstep(0.86, 0.97, f.y) - smoothstep(0.14, 0.03, f.y)); st = mix(st, st * vec3(1.05, 0.98, 0.88), step(0.7, h)); diffuseColor.rgb = mix(diffuseColor.rgb * 0.52, st, mix(j, 0.85, clamp(w * 40.0, 0.0, 1.0))); }`,
  // lime render: soft clouds of the trowel, a little weather under the eaves and above the plinth
  render: `{ float n = snN(vWPos * vec3(0.7, 0.5, 0.7)) * 0.55 + snN(vWPos * vec3(2.6, 1.7, 2.6)) * 0.3 + snN(vWPos * vec3(11.0, 5.0, 11.0)) * 0.15; diffuseColor.rgb *= mix(vec3(0.89, 0.87, 0.83), vec3(1.05, 1.05, 1.05), n) * (1.0 - 0.12 * smoothstep(0.7, -0.1, vWPos.y) * (0.5 + n)); }`,
  // running-bond brick, 25 x 7.5 cm with joints; varied per brick
  brick: `{ vec3 an = abs(normalize(vLNrm)); vec2 q = an.x > 0.6 ? vWPos.zy : an.z > 0.6 ? vWPos.xy : vWPos.xz; q /= vec2(0.25, 0.082);
    q.x += 0.5 * mod(floor(q.y), 2.0); vec2 c = floor(q), f = fract(q); vec2 fw = fwidth(q);
    float h = fract(sin(dot(c, vec2(12.98, 78.23))) * 43758.5), j = smoothstep(0.03, 0.03 + fw.x + 0.02, min(f.x, 1.0 - f.x)) * smoothstep(0.08, 0.1 + fw.y, min(f.y, 1.0 - f.y));
    j = mix(j, 0.82, clamp(max(fw.x, fw.y) * 1.2, 0.0, 1.0)); diffuseColor.rgb = mix(vec3(0.42, 0.38, 0.34), diffuseColor.rgb * (0.7 + 0.6 * h), j); }`,
  // beaver-tail roof tiles: rows of rounded tiles, shaded towards the lower edge
  tiles: `{ vec3 tn = abs(vLNrm); vec2 q = vec2((tn.z > tn.x ? vWPos.x : vWPos.z) / 0.2, vWPos.y / 0.24); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 f = fract(q); float fw = max(fwidth(q.x), fwidth(q.y));
    float h = fract(sin(dot(vec2(floor(q.x), row), vec2(12.98, 78.23))) * 43758.5); float e = f.y - 0.28 * pow(abs(f.x * 2.0 - 1.0), 2.5);
    float s = smoothstep(-0.02, 0.22, e) * smoothstep(0.0, 0.07, min(f.x, 1.0 - f.x)); diffuseColor.rgb *= mix((0.45 + 0.6 * s) * (0.75 + 0.45 * h), 0.85, clamp(fw * 1.3, 0.0, 1.0)); }`,
  // snow: soft blue hollows and glints
  snow: `{ vec2 q = vWPos.xz; float n = sin(q.x * 1.7 + sin(q.y * 1.1) * 1.4) * sin(q.y * 1.9 + sin(q.x * 0.9)); diffuseColor.rgb *= 1.0 + 0.035 * n;
    vec2 g = floor(vWPos.xz * 55.0); float s = fract(sin(dot(g + floor(vWPos.y * 55.0), vec2(127.1, 311.7))) * 43758.5);
    float near = clamp(1.0 - length(vViewPosition) / 14.0, 0.0, 1.0); diffuseColor.rgb += step(0.9965, s) * 0.5 * near; }`,
};
export function adapt(mat, kind = '') {
  const base = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    base.call(mat, sh, r); Object.assign(sh.uniforms, LIGHT, SNOWU);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + LAMP_PARS + SNOW_PARS).replace('#include <lights_fragment_end>', LAMP_MAIN);
    sh.vertexShader = sh.vertexShader.replace('vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;', `vec4 wp0 = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwp0 = instanceMatrix * wp0;\n#endif\nvWPos = (modelMatrix * wp0).xyz;`);
    const pat = kind === 'ground' || kind === 'pack' ? 'snow' : kind;
    if (!PATTERN[kind] || kind === 'brick' || kind === 'tiles' || kind === 'ashlar' || kind === 'render') { if (pat !== 'snow' && kind !== 'pic') sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', SNOW_MAIN + '#include <lights_physical_fragment>'); }
    if (pat === 'snow') sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', '{ vec3 gN = normalize((vec4(nonPerturbedNormal, 0.0) * viewMatrix).xyz); float near = clamp(1.3 - length(vViewPosition) / 13.0, 0.0, 1.0); normal = normalize(mix(normal, normalize((viewMatrix * vec4(snBump(gN, vWPos), 0.0)).xyz), near)); }\n#include <lights_physical_fragment>');
    if (kind === 'snow') sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', 'if (uSnowAmt * 1.35 < 0.08 + 0.5 * snN(vWPos * 3.0)) discard; // the modelled caps melt away in patches\n#include <roughnessmap_fragment>');
    if (kind === 'ground') sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aDeep; uniform float uSnowAmt;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += aDeep * (uSnowAmt - 0.55) * 0.55;');
    if (kind === '') { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aGrain; varying vec4 vGr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGr = aGrain;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vGr;').replace('#include <roughnessmap_fragment>', WOOD + '#include <roughnessmap_fragment>'); }
    if (PATTERN[pat]) sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', PATTERN[pat] + '\n#include <roughnessmap_fragment>');
  };
  mat.customProgramCacheKey = () => `${key}|room-lamps-4|${kind}`;
  return mat;
}
function family() {
  const m = makeMaterials(), std = (o) => patchSurfaceMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, metalness: 0, ...o }));
  adapt(m.solid); adapt(m.soft); adapt(m.glow);
  m.brick = adapt(std(), 'brick'); m.tiles = adapt(std(), 'tiles'); m.snow = adapt(std({ flatShading: false }), 'snow'); m.pack = adapt(std({ flatShading: false }), 'pack'); for (const k of ['ashlar', 'render']) m[k] = adapt(std(), k); for (const k of ['parquet', 'cement', 'wallp']) m[k] = adapt(std(k === 'wallp' ? {} : { roughness: 0.42 }), k); m.ground = adapt(std({ flatShading: false }), 'ground');
  return m;
}
/** house = cut open by the view modes; world = street, garden and neighbours; fire = glows without mains power */
export const M = { house: family(), world: family() };
M.house.fire = adapt(makeMaterials().glow); M.house.fire.color.set('#737358'); M.house.fire.emissive.set('#ffffff'); M.house.fire.emissiveIntensity = 2;

// ------------------------------------------------------------------ builders: one PartBuilder per material and storey
export class Batch {
  constructor(mats, name) { this.mats = mats; this.name = name; this.pb = {}; this.objects = []; }
  /** builder whose 'solid' parts get material m (solid | brick | tiles | snow | fire) */
  to(m = 'solid') { return (this.pb[m] ||= new PartBuilder()); }
  prop(type, opts, x, y, z, rot = 0) { // engine prop, placed; returns its spec
    const spec = typeof type === 'string' ? PROPS[type](opts || {}) : type, b = new PartBuilder(); spec.build(b);
    this.place(b, x, y, z, rot); return spec;
  }
  place(b, x, y, z, rot = 0, scale = 1, rx = 0, rz = 0, mat = 'solid') { // bake a builder's parts into this batch
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, rot, rz, 'YXZ')), new THREE.Vector3(scale, scale, scale));
    for (const [layer, list] of Object.entries(b.parts)) for (const g of list) {
      g.deleteAttribute('texO'); g.deleteAttribute('texK'); g.applyMatrix4(m); this.to(layer === 'solid' ? mat : 'solid').parts[layer].push(g);
    }
  }
  build() {
    const g = new THREE.Group(); g.name = this.name; g.userData.tris = 0;
    for (const [m, b] of Object.entries(this.pb)) {
      const o = b.build({ ...this.mats, solid: this.mats[m] }, { dropFloorFaces: false }); g.userData.tris += o.userData.tris; g.add(o);
    }
    if (this.objects.length) g.add(...this.objects); return g;
  }
}

// ------------------------------------------------------------------ collision: boxes that block, surfaces that carry
export const world = { boxes: [], surfaces: [], items: [] };
export const RADIUS = 0.22;
export function block(x0, y0, z0, x1, y1, z1, tag = '') { const b = { x0, y0, z0, x1, y1, z1, tag, on: true }; world.boxes.push(b); return b; }
/** oriented footprint (furniture): centre, size, rotation */
export function blockAt(x, z, w, d, rot, y0, y1, tag) {
  const c = Math.abs(Math.cos(rot)), s = Math.abs(Math.sin(rot));
  if (c < 0.02 || s < 0.02) { const W = c > 0.5 ? w : d, D = c > 0.5 ? d : w; return block(x - W / 2, y0, z - D / 2, x + W / 2, y1, z + D / 2, tag); }
  const b = block(0, y0, 0, 0, y1, 0, tag); Object.assign(b, { obb: [x, z, w / 2, d / 2, Math.cos(rot), Math.sin(rot)] });
  const R = Math.hypot(w, d) / 2; Object.assign(b, { x0: x - R, x1: x + R, z0: z - R, z1: z + R }); return b;
}
/** walkable rectangle; y = number or function (x, z) */
export function surface(x0, z0, x1, z1, y, tag = '') { const s = { x0, z0, x1, z1, y: typeof y === 'function' ? y : () => y, tag, on: true }; world.surfaces.push(s); return s; }
/** height to stand on from feet height f, or null */
export function footing(x, z, f, up = 0.42, down = 0.75) {
  let best = null;
  for (const s of world.surfaces) { if (!s.on || x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue; const y = s.y(x, z); if (y <= f + up && y >= f - down && (best === null || y > best)) best = y; }
  return best;
}
export function hits(x, z, f, r = RADIUS) {
  for (const b of world.boxes) {
    if (!b.on || b.y1 <= f + 0.4 || b.y0 >= f + 1.6 || x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r) continue;
    let dx, dz;
    if (b.obb) { const [cx, cz, hw, hd, c, s] = b.obb, u = (x - cx) * c - (z - cz) * s, v = (x - cx) * s + (z - cz) * c; dx = Math.max(Math.abs(u) - hw, 0); dz = Math.max(Math.abs(v) - hd, 0); }
    else { dx = Math.max(b.x0 - x, x - b.x1, 0); dz = Math.max(b.z0 - z, z - b.z1, 0); }
    if (dx * dx + dz * dz < r * r) return b;
  }
  return null;
}
/** feet height at (x, z) coming from feet height f; null = cannot go there */
export function canStep(x, z, f) { const y = footing(x, z, f); return y === null || hits(x, z, y) ? null : y; }

/** rectangle minus holes -> rectangles */
export function minus([x0, z0, x1, z1], holes) {
  const xs = [x0, x1], zs = [z0, z1];
  for (const h of holes) { for (const x of [h[0], h[2]]) if (x > x0 && x < x1) xs.push(x); for (const z of [h[1], h[3]]) if (z > z0 && z < z1) zs.push(z); }
  const u = (a) => [...new Set(a)].sort((p, q) => p - q), X = u(xs), Z = u(zs), out = [];
  for (let j = 0; j < Z.length - 1; j++) { let run = null;
    for (let i = 0; i < X.length - 1; i++) { const cx = (X[i] + X[i + 1]) / 2, cz = (Z[j] + Z[j + 1]) / 2, inHole = holes.some((h) => cx > h[0] && cx < h[2] && cz > h[1] && cz < h[3]);
      if (inHole) run = null; else if (run) run[2] = X[i + 1]; else out.push(run = [X[i], Z[j], X[i + 1], Z[j + 1]]); } }
  return out;
}

// ------------------------------------------------------------------ canvas pictures (signs, blueprint, photos)
export function picture(w, h, draw, px = 512, glow = 0, rough = 0.6) {
  const g = new THREE.PlaneGeometry(w, h); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3)); g.setAttribute('surf', new THREE.Float32BufferAttribute(new Float32Array(4), 1));
  if (typeof document === 'undefined') return new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round((px * h) / w); draw(c.getContext('2d'), c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(g, adapt(patchSurfaceMaterial(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: rough, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow * 0.4 })), 'pic'));
}
export { THREE, PartBuilder, PROPS };
