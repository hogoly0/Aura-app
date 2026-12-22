// The people of "Hárman a házban": light versions of the ready characters (models/characters, made by tools/bake-characters.mjs from vendor/characters/lib),
// standing in the world. Same bones and grips as the originals, so POSES / applyPose of the character skill work on them.
import * as THREE from '../../../vendor/three.module.js';
import '../../../vendor/characters/lib/harman.js';
import { PRESETS } from '../../../vendor/characters/lib/presets.js';
import { POSES, applyPose } from '../../../vendor/characters/lib/poses.js';
import { adapt, blockAt, footing } from './kit.js';
import { airify } from './air.js';

export const SCALE = 0.35; // one factor for everybody: Topi 2.18 m with his hat, Anya 1.79, Bence 1.55
const HELLO = { 'upperArm.R': [-0.25, 0, -2.35], 'lowerArm.R': [-0.3, 0, 0.1], 'upperArm.L': [0, 0, 0.12], 'lowerArm.L': [-0.3, 0, 0], head: [0, 0, 0.1], hands: { R: { curl: 0.05, thumbCurl: 0, spread: 0.16 }, L: { curl: 0.5, thumbCurl: 0.4 } } }; // a wave clear of the big heads
/** who stands where: x, z, floor to look from (f), direction to face (at = a point), pose, expression, when = times of day */
export const PLACES = [
  // the family sets out: by the family car
  { id: 'apa', p: 'harmanApaSilec', x: 5.9, z: 8.3, at: [4.4, 12.4], when: ['day'] },
  { id: 'iker', p: 'harmanIkerBorond', x: 7.5, z: 5.9, at: [5.2, 11], when: ['day'] },
  { id: 'nover', p: 'harmanNoverKabat', x: 4.6, z: 9.7, at: [3.2, 11.4], pose: HELLO, e: 'happy', when: ['day'] },
  { id: 'anya', p: 'harmanAnya', x: 3.1, z: 8.5, at: [2.0, 9.3], pose: 'armsOut', e: 'happy', when: ['day'] },
  { id: 'bence', p: 'harmanBenceTelefon', x: 1.8, z: 9.45, at: [3.3, 9.6], pose: HELLO, e: 'happy', prop: false, when: ['day'] },
  // the night of the break-in
  { id: 'bence-szoba', p: 'harmanBenceTelefon', x: -1.7, z: 3.3, f: 3.4, at: [-0.2, 1.2], e: 'surprised', when: ['eve', 'out'] },
  { id: 'zsiga', p: 'harmanZsiga', x: 4.0, z: 9.6, at: [4.0, 12.6], when: ['eve', 'out'] },
  { id: 'topi', p: 'harmanTopi', x: 5.3, z: 8.3, at: [4.2, 12], when: ['eve', 'out'] },
  { id: 'etus', p: 'harmanEtusLes', x: -0.5, z: 22.9, at: [-0.5, 5], when: ['day', 'eve', 'out'] },
  { id: 'gomboc', p: 'harmanGomboc', x: 0.35, z: 21.9, at: [2.5, 14], when: ['day', 'eve', 'out'] },
];

const URL0 = new URL('../../../models/characters/', import.meta.url).href;
const material = (map, dbl) => {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 1, metalness: 1, side: dbl ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = (s) => { // per-vertex roughness / metal and the soft velvet edge the originals get from their sheen
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aRM; attribute vec3 aSh; varying vec2 vRM; varying vec3 vSh; varying vec3 vWPos;').replace('#include <project_vertex>', '#include <project_vertex>\nvRM = aRM; vSh = aSh; vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRM; varying vec3 vSh; varying vec3 vWPos;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;')
      .replace('#include <opaque_fragment>', '{ float rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.5); outgoingLight += vSh * rim * (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / (diffuseColor.rgb + 0.12); }\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'cast'; return adapt(m, 'pic');
};
async function texture(file, touch) {
  const blob = await (await fetch(URL0 + file)).blob(), o = { imageOrientation: 'flipY', colorSpaceConversion: 'none' }; let b = await createImageBitmap(blob, o);
  if (touch) { const h = await createImageBitmap(blob, { ...o, resizeWidth: b.width >> 1, resizeHeight: b.height >> 1, resizeQuality: 'medium' }); b.close(); b = h; }
  const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const files = new Map();
/** the shared part of a character: header, geometries, materials */
const load = (name, touch) => { if (!files.has(name)) files.set(name, read(name, touch)); return files.get(name); };
async function read(name, touch) {
  const buf = await (await fetch(`${URL0}${name}.bin`)).arrayBuffer(), n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n, geo = {};
  for (const [k, p] of Object.entries(H.parts)) {
    const g = new THREE.BufferGeometry(), q = new Uint16Array(buf, base + p.pos, p.n * 3), pos = new Float32Array(p.n * 3), c = new Uint8Array(buf, base + p.col, p.n * 3), m = new Uint8Array(buf, base + p.mat, p.n * 6), col = new Float32Array(p.n * 3), rm = new Uint8Array(p.n * 2), sh = new Uint8Array(p.n * 3);
    for (let i = 0; i < pos.length; i++) { const a = i % 3; pos[i] = H.lo[a] + (q[i] / 65535) * (H.hi[a] - H.lo[a]); col[i] = (c[i] / 255) ** 2; } for (let i = 0; i < p.n; i++) { rm.set(m.subarray(i * 6, i * 6 + 2), i * 2); sh.set(m.subarray(i * 6 + 2, i * 6 + 5), i * 3); }
    const at = (nm, arr, s, norm) => g.setAttribute(nm, new THREE.BufferAttribute(arr, s, norm)); at('position', pos, 3); at('normal', new Int8Array(buf, base + p.nor, p.n * 3), 3, true); at('uv', new Uint16Array(buf, base + p.uv, p.n * 2), 2, true); at('color', col, 3); at('skinIndex', new Uint8Array(buf, base + p.si, p.n * 4), 4); at('skinWeight', new Uint8Array(buf, base + p.sw, p.n * 4), 4, true); at('aRM', rm, 2, true); at('aSh', sh, 3, true);
    g.setIndex(new THREE.BufferAttribute(p.idx % 4 === 0 && p.n > 65535 ? new Uint32Array(buf, base + p.idx, p.i) : new Uint16Array(buf, base + p.idx, p.i), 1)); geo[k] = g;
  }
  const [face, blink, cloth] = await Promise.all(['base', 'blink', 'cloth'].map((f) => texture(`${name}-${f}.webp`, touch)));
  return { H, geo, faces: { base: face, blink }, cloth, touch };
}
/** → { root, bones, params, setPose(name, w, t), setExpression(name), setProp(on), update(t, dt) } – root is in metres already */
export async function makeCharacter(name, touch = false) {
  const F = await load(name, touch), { H, geo } = F, P = PRESETS[name], bones = {}, nodes = [];
  for (const t of H.tree) { const o = t.b ? new THREE.Bone() : new THREE.Group(); o.name = t.n; o.position.fromArray(t.t); o.quaternion.fromArray(t.q); o.scale.fromArray(t.s); if (t.grip) o.userData.grip = t.grip; if (t.b) bones[t.n] = o; if (t.p >= 0) nodes[t.p].add(o); nodes.push(o); }
  const root = nodes[0]; root.updateMatrixWorld(true); const skeleton = new THREE.Skeleton(nodes, H.tree.map((t) => new THREE.Matrix4().fromArray(t.i))), mesh = {}, faceMat = material(F.faces.base, false);
  for (const k in geo) { const m = new THREE.SkinnedMesh(geo[k], k === 'head' ? faceMat : (F['m_' + k] ??= material(k === 'cloth' || k === 'propT' ? F.cloth : null, H.parts[k].dbl))); m.name = `skin_${k}`; m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, H.box[1][1] / 2, 0), H.box[1][1] * 0.75); root.add(m); m.bind(skeleton, new THREE.Matrix4()); mesh[k] = m; }
  root.scale.setScalar(SCALE); const head = bones.head, chest = bones.chest, tail = [0, 1, 2].map((i) => bones['tail' + i]).filter(Boolean); let face = 'base', wait = 2 + Math.random() * 3, shut = 0, hr = head.rotation.clone(), cy = chest.position.y, grips = null, still = false;
  const C = { root, bones, skeleton, H, params: P, mesh, setPose(pose = P.idlePose, w = 1, t = 0) { if (H.dog) return; const p = typeof pose === 'string' ? POSES[pose] : pose; root.updateMatrixWorld(true); applyPose(bones, p || {}, w, P, t); hr = head.rotation.clone(); still = pose === 'les'; },
    async setExpression(e = 'base') { face = e; F.faces[e] ??= await texture(`${name}-${e}.webp`, F.touch); if (face === e) faceMat.map = F.faces[e]; },
    setProp(on) { for (const k of ['propT', 'propP']) if (mesh[k]) mesh[k].visible = on; grips ??= Object.values(bones).filter((b) => b.userData.grip).map((b) => [b, b.userData.grip]); for (const [b, g] of grips) b.userData.grip = on ? g : undefined; },
    update(t, dt) {
      if (H.dog) { head.rotation.set(hr.x + 0.03 * Math.sin(t * 5), hr.y, hr.z + 0.06 * Math.sin(t * 1.3)); tail.forEach((b, i) => { b.rotation.z = 0.35 * Math.sin(t * 11 - i * 0.6); }); }
      else if (!still) { chest.position.y = cy + 0.008 * Math.sin(t * 2.2); head.rotation.set(hr.x, hr.y + 0.08 * Math.sin(t * 0.7), hr.z + 0.04 * Math.sin(t * 1.1)); } // breathing would pull aunt Etus's hands off the binoculars
      if ((wait -= dt) < 0) { shut = 0.12; wait = 2.5 + Math.random() * 3; } if (shut > 0) { shut -= dt; faceMat.map = shut > 0 ? F.faces.blink : F.faces[face] || F.faces.base; }
    } };
  return C;
}
// contact shadow: a tight dark print under every sole (paw) plus a barely visible soft one under the body, lying on the slope of the snow
const spot = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), shade = (k, e) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 v; void main(){ v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 v; void main(){ float r = 1.0 - length(v); gl_FragColor = vec4(0.03, 0.04, 0.08, ${k.toFixed(2)} * smoothstep(0.0, ${e.toFixed(2)}, r)); }` });
const SOLE = shade(0.42, 0.45), SOFT = shade(0.1, 1);
function contact(c, group, slope) {
  const g = new THREE.Group(), v = new THREE.Vector3(), put = (m, x, z, w, d) => { const o = new THREE.Mesh(spot, m); o.position.set(x, 0.006, z); o.scale.set(w, 1, d); g.add(o); }; group.updateMatrixWorld(true); let n = 0, X = 0, Z = 0;
  for (const [k, w, d, f] of [['foot.L', 0.085, 0.145, 0.035], ['foot.R', 0.085, 0.145, 0.035], ...['legF.L', 'legF.R', 'legB.L', 'legB.R'].map((q) => [q, 0.055, 0.06, 0.01])]) if (c.bones[k]) { group.worldToLocal(c.bones[k].getWorldPosition(v)); put(SOLE, v.x, v.z + f, w, d); n++; X += v.x; Z += v.z; }
  put(SOFT, X / n, Z / n + 0.02, 0.3, c.bones['legF.L'] ? 0.36 : 0.26); g.quaternion.copy(slope); return g;
}
/** everybody on PLACES; loads one after the other in the background. → { ready, actors, setTime(t), hide(bool), update(t, dt, camera) } */
export function makeCast(scene, { touch = false, onChange = () => {} } = {}) {
  let time = 'eve', self = false; const actors = {}, show = (a) => { const on = a.when.includes(time) && !(self && a.id.startsWith('bence')); a.group.visible = on; a.col.on = on; };
  const K = { actors, setTime(t) { time = t; Object.values(actors).forEach(show); }, hideBence(v) { if (v === self) return; self = v; Object.values(actors).forEach(show); onChange(); }, // the scenes are seen through his eyes
    update(t, dt, camera) { for (const a of Object.values(actors)) if (a.group.visible && a.group.position.distanceTo(camera.position) < 26) a.c.update(t + a.phase, dt); } };
  K.ready = (async () => {
    for (const s of PLACES) try {
      const c = await makeCharacter(s.p, touch), y = footing(s.x, s.z, s.f ?? -0.8, 1.2, 1.2) ?? s.f ?? -0.85, g = new THREE.Group(); if (s.prop === false) c.setProp(false); c.setPose(s.pose); if (s.e) await c.setExpression(s.e);
      g.add(c.root); g.position.set(s.x, y, s.z); g.rotation.y = Math.atan2(s.at[0] - s.x, s.at[1] - s.z); g.name = `cast:${s.id}`;
      const h = (dx, dz) => footing(s.x + dx, s.z + dz, y, 0.3, 0.3) ?? y, up = new THREE.Vector3(h(-0.2, 0) - h(0.2, 0), 0.4, h(0, -0.2) - h(0, 0.2)).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), -g.rotation.y); g.add(contact(c, g, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up)));
      const a = { ...s, c, group: g, phase: Math.random() * 9, col: blockAt(s.x, s.z, 0.5, 0.5, 0, y, y + 1.6, `cast:${s.id}`) }; actors[s.id] = a; airify(g); scene.add(g); show(a); onChange();
    } catch (e) { console.warn('character not loaded', s.id, e); }
  })();
  return K;
}
