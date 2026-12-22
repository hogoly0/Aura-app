// Shared kit of the "Gesztenye utca 14." world: materials (room-bounded lamps, brick, tiles, snow), builders, collision.
import * as THREE from '../../../vendor/three.module.js';
import { PartBuilder, makeMaterials, patchSurfaceMaterial } from '../../engine/parts.js';
import { PROPS } from '../../engine/props.js';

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
  vec3 wN = normalize((vec4(normal, 0.0) * viewMatrix).xyz), lit = vec3(0.0), qP = vWPos + wN * 0.04; int room = -1, near = -1;
  for (int i = 0; i < ${MAXR}; i++) { if (i >= uRN) break;
    if (all(greaterThan(qP, uRMin[i])) && all(lessThan(qP, uRMax[i]))) { room = i; break; }
    vec3 e = vec3(0.2, 0.0, 0.2); if (near < 0 && all(greaterThan(qP, uRMin[i] - e)) && all(lessThan(qP, uRMax[i] + e))) near = i; } // reveals, door leaves: the room next to them
  if (room < 0) room = near;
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
  reflectedLight.directDiffuse += lit * diffuseColor.rgb;
}`;
const PATTERN = {
  // running-bond brick, 25 x 7.5 cm with joints; varied per brick
  brick: `{ vec3 an = abs(normalize(vLNrm)); vec2 q = an.x > 0.6 ? vWPos.zy : an.z > 0.6 ? vWPos.xy : vWPos.xz; q /= vec2(0.25, 0.082);
    q.x += 0.5 * mod(floor(q.y), 2.0); vec2 c = floor(q), f = fract(q); vec2 fw = fwidth(q);
    float h = fract(sin(dot(c, vec2(12.98, 78.23))) * 43758.5), j = smoothstep(0.03, 0.03 + fw.x + 0.02, min(f.x, 1.0 - f.x)) * smoothstep(0.08, 0.1 + fw.y, min(f.y, 1.0 - f.y));
    j = mix(j, 0.82, clamp(max(fw.x, fw.y) * 1.2, 0.0, 1.0)); diffuseColor.rgb = mix(vec3(0.42, 0.38, 0.34), diffuseColor.rgb * (0.7 + 0.6 * h), j); }`,
  // beaver-tail roof tiles: rows of rounded tiles, shaded towards the lower edge
  tiles: `{ vec2 q = vec2(vWPos.z / 0.2, vWPos.y / 0.24); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 f = fract(q); float fw = max(fwidth(q.x), fwidth(q.y));
    float h = fract(sin(dot(vec2(floor(q.x), row), vec2(12.98, 78.23))) * 43758.5); float e = f.y - 0.28 * pow(abs(f.x * 2.0 - 1.0), 2.5);
    float s = smoothstep(-0.02, 0.22, e) * smoothstep(0.0, 0.07, min(f.x, 1.0 - f.x)); diffuseColor.rgb *= mix((0.45 + 0.6 * s) * (0.75 + 0.45 * h), 0.85, clamp(fw * 1.3, 0.0, 1.0)); }`,
  // snow: soft blue hollows and glints
  snow: `{ vec2 q = vWPos.xz; float n = sin(q.x * 1.7 + sin(q.y * 1.1) * 1.4) * sin(q.y * 1.9 + sin(q.x * 0.9)); diffuseColor.rgb *= 1.0 + 0.035 * n;
    vec2 g = floor(vWPos.xz * 55.0); float s = fract(sin(dot(g + floor(vWPos.y * 55.0), vec2(127.1, 311.7))) * 43758.5);
    float near = clamp(1.0 - length(vViewPosition) / 14.0, 0.0, 1.0); diffuseColor.rgb += step(0.9965, s) * 0.5 * near; }`,
};
function adapt(mat, kind = '') {
  const base = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    base.call(mat, sh, r); Object.assign(sh.uniforms, LIGHT);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + LAMP_PARS).replace('#include <lights_fragment_end>', LAMP_MAIN);
    sh.vertexShader = sh.vertexShader.replace('vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;', `vec4 wp0 = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwp0 = instanceMatrix * wp0;\n#endif\nvWPos = (modelMatrix * wp0).xyz;`);
    if (PATTERN[kind]) sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', PATTERN[kind] + '\n#include <roughnessmap_fragment>');
  };
  mat.customProgramCacheKey = () => `${key}|room-lamps-1|${kind}`;
  return mat;
}
function family() {
  const m = makeMaterials(), std = (o) => patchSurfaceMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, metalness: 0, ...o }));
  adapt(m.solid); adapt(m.soft); adapt(m.glow);
  m.brick = adapt(std(), 'brick'); m.tiles = adapt(std(), 'tiles'); m.snow = adapt(std({ flatShading: false }), 'snow');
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
export function picture(w, h, draw, px = 512, glow = 0) {
  const g = new THREE.PlaneGeometry(w, h);
  if (typeof document === 'undefined') return new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round((px * h) / w); draw(c.getContext('2d'), c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow }));
}
export { THREE, PartBuilder, PROPS };
