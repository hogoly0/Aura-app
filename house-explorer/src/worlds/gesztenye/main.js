// "Hárman a házban" – the walkable location: renderer, times of day, walking, interactions, scenes, sound.
import * as THREE from '../../../vendor/three.module.js';
import { OrbitControls } from '../../../vendor/addons/OrbitControls.js';
import { loadSurfaceTextures } from '../../engine/parts.js';
import { M, LIGHT, Y, SNOW, world, footing, hits, canStep, HX, ZB, ZF } from './kit.js';
import { buildHouse, batches, interactive, ROOMS, roomById, CHUTE } from './house.js';
import { furnish, story } from './furnish.js';
import { buildOutside, garden, extras, snowY, spots } from './outside.js';
import { plantAll } from './plants.js';

THREE.ShaderChunk.opaque_fragment = 'outgoingLight = clamp(outgoingLight, vec3(0.0), vec3(24.0));\n' + THREE.ShaderChunk.opaque_fragment;
const $ = (id) => document.getElementById(id), TOUCH = matchMedia('(pointer: coarse)').matches, STILL = new URLSearchParams(location.search).has('still');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: STILL });
renderer.setPixelRatio(Math.min(devicePixelRatio, TOUCH ? 1.5 : 2)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.localClippingEnabled = true; $('app').appendChild(renderer.domElement);
await loadSurfaceTextures(renderer).catch((e) => console.warn('textures not loaded', e));
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.04, 260);

// ------------------------------------------------------------------ build
buildHouse(); furnish(); buildOutside();
const L = {}; for (const [k, b] of Object.entries(batches)) { L[k] = b.build(); scene.add(L[k]); } L.out.add(garden.build()); // L.out = facade + everything outdoors
const gardenRoot = L.out.children.at(-1), plants = plantAll(spots, { touch: TOUCH }); gardenRoot.add(plants.root);
for (const d of interactive) { d.set(0); d.object.traverse((o) => { o.userData.act = d; }); }
const targets = interactive.map((d) => d.object);

// contact shadows under the furniture, one mesh per storey
{ const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, side: THREE.DoubleSide, clipping: true,
    vertexShader: '#include <clipping_planes_pars_vertex>\nattribute vec2 aLoc; attribute vec2 aHalf; varying vec2 vL; varying vec2 vH; void main(){ vL = aLoc; vH = aHalf; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
    fragmentShader: '#include <clipping_planes_pars_fragment>\nvarying vec2 vL; varying vec2 vH; void main(){\n#include <clipping_planes_fragment>\n vec2 q = abs(vL) - vH + 0.06; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.06; gl_FragColor = vec4(0.0, 0.0, 0.0, 0.55 * (1.0 - smoothstep(-0.08, 0.16, d))); }' });
  story.contactMat = mat; const rugs = world.items.filter((i) => i.rug);
  for (const lvl of 'BGUA') { const pos = [], loc = [], half = []; for (const i of world.items) { if (i.lvl !== lvl || i.rug || i.on || i.y0 > Y[lvl] + 0.05 || i.id.startsWith('curt')) continue; const c = Math.cos(i.rot), s = Math.sin(i.rot), hx = i.w / 2 + 0.16, hz = i.d / 2 + 0.16, rg = rugs.some((r) => r.lvl === lvl && Math.abs(i.x - r.x) < 2 && Math.abs(i.z - r.z) < 2), y = Y[lvl] + (rg ? 0.016 : 0.004);
      for (const [x, z] of [[-hx, -hz], [-hx, hz], [hx, hz], [-hx, -hz], [hx, hz], [hx, -hz]]) { pos.push(i.x + x * c + z * s, y, i.z - x * s + z * c); loc.push(x, z); half.push(i.w / 2, i.d / 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aLoc', new THREE.Float32BufferAttribute(loc, 2)); g.setAttribute('aHalf', new THREE.Float32BufferAttribute(half, 2)); const m = new THREE.Mesh(g, mat); m.renderOrder = 1; L[lvl].add(m); } }

// ------------------------------------------------------------------ sky, moon, snowfall
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, dir: { value: new THREE.Vector3(0, 1, 0) }, night: { value: 0 } };
const skyMat = new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 v; void main(){ v = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
  fragmentShader: `uniform vec3 top, hor, sunC, dir; uniform float night; varying vec3 v;
    float h1(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
    void main(){ vec3 d = normalize(v); float h = max(d.y, 0.0); vec3 c = mix(hor, top, pow(h, 0.55)); float s = max(dot(d, dir), 0.0);
      c += sunC * (pow(s, 24.0) * 0.22 + pow(s, 200.0) * 0.35);
      if (night > 0.5) { vec3 g = floor(d * 150.0), f = fract(d * 150.0) - 0.5; float r = h1(g); c += step(0.9965, r) * smoothstep(0.32, 0.0, length(f)) * (0.4 + r * 0.6) * smoothstep(0.03, 0.3, d.y); c = mix(c, vec3(0.95, 0.95, 0.86) * (0.86 + 0.14 * sin(d.x * 60.0) * sin(d.y * 47.0)), smoothstep(0.99915, 0.99935, s)); }
      else c += sunC * smoothstep(0.9993, 0.9997, s) * 4.0;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 40, 20), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(), envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), skyMat); envScene.add(envSky);
const envFloor = new THREE.Mesh(new THREE.CircleGeometry(49, 24), new THREE.MeshBasicMaterial()); envFloor.rotation.x = -Math.PI / 2; envFloor.position.y = -1; envScene.add(envFloor);
const sun = new THREE.DirectionalLight('#fff', 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(TOUCH ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 130 }); sun.shadow.normalBias = 0.05; sun.shadow.bias = -0.0004; sun.shadow.radius = 2.5; sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
const N = TOUCH ? 1500 : 3500, flakes = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, eye: { value: new THREE.Vector3() }, col: { value: new THREE.Color() }, px: { value: innerHeight * renderer.getPixelRatio() } },
  vertexShader: `uniform float t, px; uniform vec3 eye; attribute vec3 seed; varying float a; void main(){ vec3 b = vec3(26.0, 14.0, 26.0); vec3 p = seed * b; p.y -= t * (0.55 + seed.x * 0.5); p.x += sin(t * 0.6 + seed.z * 40.0) * 0.4 + t * 0.12; p.z += cos(t * 0.5 + seed.x * 40.0) * 0.35; p = mod(p - eye, b) - b * 0.5 + eye;
    bool inside = abs(p.x) < 5.95 && p.z > -5.7 && p.z < 6.1 && p.y < 6.1 + (5.95 - abs(p.x)) * 1.05 + 0.4; vec4 m = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; if (inside) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = clamp(px * 0.028 * (0.6 + seed.y * 0.7) / -m.z, 1.0, 14.0); a = smoothstep(13.0, 7.0, length(p - eye)) * smoothstep(0.3, 1.2, -m.z); }`,
  fragmentShader: 'uniform vec3 col; varying float a; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(col, a * 0.85 * smoothstep(0.5, 0.15, r)); }' }));
{ const s = new Float32Array(N * 3); for (let i = 0; i < s.length; i++) s[i] = Math.random(); flakes.geometry.setAttribute('seed', new THREE.BufferAttribute(s, 3)); flakes.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); flakes.frustumCulled = false; scene.add(flakes); }
// soft halos round lamps
const haloTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(0.25, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const halo = ([x, y, z, c, s], parent = gardenRoot) => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); h.position.set(x, y, z); h.scale.setScalar(s); parent.add(h); return h; };
const streetHalos = extras.halos.map((h) => halo(h)), etusHalo = halo([-0.5, 2.4, 23.6, '#ff9a6a', 15]), sparkHalo = halo([extras.sparkAt.x, extras.sparkAt.y, extras.sparkAt.z, '#5aa0ff', 1.6]);
const sparks = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(90), 3)), new THREE.PointsMaterial({ color: '#9fd0ff', size: 0.035, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sparks.frustumCulled = false; gardenRoot.add(sparks); const sp = Array.from({ length: 30 }, () => ({ l: Math.random(), v: new THREE.Vector3(), p: new THREE.Vector3(0, -99, 0) }));
// head lamp: a cone from the eyes (no shadow map: what is behind a wall cannot be seen anyway)
const head = new THREE.SpotLight('#fff0d2', 0, 15, 0.5, 0.65, 1.3); scene.add(head, head.target);

// ------------------------------------------------------------------ times of day
const T = {
  day: { top: '#5e9ad8', hor: '#f0dcc4', sunC: '#ffe2b4', dir: [0.62, 0.42, 0.66], sunK: 3.1, sunCol: '#ffe3bd', env: 0.85, inEnv: 0.5, floor: '#dfe9f5', fog: '#dfe3e8', far: 130, exp: 0.95, night: 0, snow: '#ffffff' },
  eve: { top: '#0a1430', hor: '#26375e', sunC: '#8fa8e0', dir: [-0.42, 0.5, 0.75], sunK: 0.62, sunCol: '#9db8f2', env: 0.95, inEnv: 0.35, floor: '#33456b', fog: '#1d2b4b', far: 95, exp: 1.12, night: 1, snow: '#cddcf5' },
}; T.out = T.eve;
let time = 'eve', power = true, view = 'walk'; const col = new THREE.Color(), env = {};
function setTime(t) {
  time = t; power = t !== 'out'; const q = T[t]; skyU.top.value.set(q.top); skyU.hor.value.set(q.hor); skyU.sunC.value.set(q.sunC); skyU.dir.value.set(...q.dir).normalize(); skyU.night.value = q.night;
  sun.position.set(...q.dir).normalize().multiplyScalar(60); sun.color.set(q.sunCol); sun.intensity = q.sunK; envFloor.material.color.set(q.floor); const k = q === T.day ? 'd' : 'n';
  if (!env[k]) env[k] = pmrem.fromScene(envScene, 0, 0.1, 100).texture; scene.environment = env[k]; scene.environmentIntensity = q.env; scene.fog = new THREE.Fog(q.fog, 18, q.far); renderer.toneMappingExposure = q.exp; flakes.material.uniforms.col.value.set(q.snow);
  document.querySelectorAll('[data-time]').forEach((b) => b.classList.toggle('on', b.dataset.time === t)); applyLights(); renderer.shadowMap.needsUpdate = true;
}
const plan = ['day', 'eve', 'out'];
function applyLights() {
  const day = time === 'day', cut = view !== 'walk' && view !== 'out', dark = !power && !cut, k = day && !cut ? 0.3 : 1; LIGHT.uRN.value = ROOMS.length;
  ROOMS.forEach((r, i) => {
    const [x0, z0, x1, z1] = r.r, [lx, ly0, lz, s, c] = r.lamp, ly = r.lvl === 'B' ? ly0 + 0 : ly0, U = LIGHT; U.uRMin.value[i].set(x0, r.y0 - 0.02, z0); U.uRMax.value[i].set(x1, r.y1 + 0.02, z1); U.uRA.value[i].set(lx, ly, lz);
    col.set(c); let a = s * (r.lvl === 'B' ? 1 : k); if (r.id === 'attic' && day) a = s; U.uRAc.value[i].set(col.r * a, col.g * a, col.b * a);
    const b = r.lamp2; if (b) { col.set(b[4]); U.uRB.value[i].set(b[0], b[1], b[2]); U.uRBc.value[i].set(col.r * b[3], col.g * b[3], col.b * b[3]); if (!r.fire && day && !cut) U.uRBc.value[i].multiplyScalar(k); } else U.uRBc.value[i].set(0, 0, 0);
    U.uRAmb.value[i].set(...(cut ? [0.3, 0.27, 0.23] : day ? (r.lvl === 'B' ? [0.07, 0.06, 0.05] : r.lvl === 'A' ? [0.12, 0.1, 0.08] : [0.3, 0.3, 0.31]) : [0.085, 0.066, 0.05]));
    if (dark) { // no mains: the front rooms get the flashing glare of No. 15, the rest is blue moonlight
      const front = { living: 1.5, hall: 0.5, study: 1.5, bence: 1.6, parents: 1.4 }[r.id] || 0; U.uRA.value[i].set((x0 + x1) / 2, r.y0 + 1.7, z1 + 1.2); U.uRAc.value[i].set(1.0 * front, 0.5 * front, 0.28 * front); U.uRAmb.value[i].set(0.035, 0.055, 0.11); if (r.lvl === 'B' || r.lvl === 'A') U.uRAmb.value[i].multiplyScalar(0.7);
      if (r.id === 'corridor') { U.uRA.value[i].set(-3.6, 4.4, -0.8); U.uRAc.value[i].set(0.12, 0.42, 1.5); U.uRB.value[i].set(4.0, 5.8, -0.4); U.uRBc.value[i].set(2.4, 0.22, 0.12); }
      if (r.id === 'bath') { U.uRA.value[i].set(-4.6, 4.5, -3.8); U.uRAc.value[i].set(0.2, 0.65, 2.2); }
      if (r.id === 'attic') { U.uRB.value[i].set(0, 7.0, -3.5); U.uRBc.value[i].set(0.9, 0.1, 0.05); }
      if (r.id === 'laundry') { U.uRA.value[i].set(-4.7, -1.0, -4.0); U.uRAc.value[i].set(0.12, 0.35, 1.0); }
    } });
  baseA = LIGHT.uRAc.value.map((v) => v.clone()); baseB = LIGHT.uRBc.value.map((v) => v.clone()); LIGHT.uInEnv.value = cut ? 0.9 : T[time].inEnv * (dark ? 0.6 : 1);
  const o = [], add = (x, y, z, c, s) => { col.set(c); o.push([x, y, z, col.r * s, col.g * s, col.b * s]); };
  if (!day) { extras.street.forEach(([x, z]) => add(x, snowY(x, z) + 3.3, z, '#ffb24a', 5.5)); add(-0.5, 2.6, 21.5, '#ff8a5a', 5.2); }
  if (power && !day) { add(-1.08, 1.85, 6.0, '#ffc070', 2.6); add(-2, 2.0, -7.6, '#ffc070', 2.2); } else if (time === 'out') add(extras.sparkAt.x, extras.sparkAt.y + 0.3, extras.sparkAt.z, '#4a90ff', 3);
  LIGHT.uON.value = o.length; o.forEach((q, i) => { LIGHT.uOP.value[i].set(q[0], q[1], q[2]); LIGHT.uOC.value[i].set(q[3], q[4], q[5]); }); baseO = LIGHT.uOC.value.map((v) => v.clone());
  M.house.glow.emissiveIntensity = dark ? 0 : day ? 0.7 : 1.5; M.world.glow.emissiveIntensity = day ? 0.12 : 1.5; extras.fairy.visible = power; streetHalos.forEach((h) => (h.visible = !day)); etusHalo.visible = !day; extras.torch.visible = !day; extras.glint.visible = !day; sparks.visible = sparkHalo.visible = time === 'out' && !power;
}
let baseA = [], baseB = [], baseO = [];

// ------------------------------------------------------------------ views: walk, outside, section, single storeys
const orbit = new OrbitControls(camera, renderer.domElement); orbit.enableDamping = true; orbit.maxPolarAngle = 1.52; orbit.minDistance = 4; orbit.maxDistance = 60;
const planes = { y: new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), z: new THREE.Plane(new THREE.Vector3(0, 0, -1), 2.42) };
const earth = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: '#7a5f4a', roughness: 1 }), bx = (x0, y0, z0, x1, y1, z1) => { const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); earth.add(b); }; bx(-44, -20, -4, -HX - 0.01, SNOW - 0.12, 2.4); bx(HX + 0.01, -20, -4, 44, SNOW - 0.12, 2.4); bx(-HX - 0.01, -20, -4, HX + 0.01, -2.91, 2.4); scene.add(earth); }
function mats(fn) { const s = new Set([story.contactMat]); for (const g of Object.values(L)) g.traverse((o) => { if (o.material) s.add(o.material); }); s.forEach(fn); }
const houseMats = new Set(), allMats = new Set(); for (const [k, g] of Object.entries(L)) g.traverse((o) => { if (o.material) { allMats.add(o.material); if (k !== 'out') houseMats.add(o.material); } });
function setView(v) {
  view = v; const lv = { B: -0.36, G: 2.75, U: 5.7, A: 8.6 }[v]; allMats.forEach((m) => { m.clippingPlanes = v === 'cut' ? [planes.z] : lv !== undefined && houseMats.has(m) ? [planes.y] : null; if (houseMats.has(m) && !m.transparent) { const sd = v === 'cut' || lv !== undefined ? THREE.DoubleSide : THREE.FrontSide; if (m.userData.side0 === undefined) m.userData.side0 = m.side; const want = Math.max(sd, m.userData.side0); if (m.side !== want) { m.side = want; m.needsUpdate = true; } } }); if (lv !== undefined) planes.y.constant = lv;
  const order = 'BGUA'; for (const k of order) L[k].visible = lv === undefined || order.indexOf(k) <= order.indexOf(v); earth.visible = v === 'cut'; const walk = v === 'walk';
  orbit.enabled = !walk; $('cross').style.display = walk ? 'block' : 'none'; $('joy').style.display = walk && TOUCH ? 'block' : 'none'; document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === v)); if (walk && TOUCH) panel(true);
  const tall = innerWidth < innerHeight ? 1.7 : 1; camera.fov = walk ? (tall > 1 ? 74 : 64) : 42;
  if (v === 'cut') { camera.position.set(3 * tall, 6.5, 2.4 + 19 * tall); orbit.target.set(0, 4.2, 0); } else if (v === 'out') { camera.position.set(12, 4.2, 22); orbit.target.set(0, 3.2, 1); if (tall > 1) camera.position.multiplyScalar(1.2); } else if (!walk) { camera.position.set(3, lv + 13 * tall, 9.5 * tall); orbit.target.set(0, lv - 2.6, 0.3); }
  else if (feet === null || !me.ok) go('hall'); else place(me.x, me.z, feet, me.yaw);
  camera.updateProjectionMatrix(); if (!walk) orbit.update(); cap(''); applyLights();
}
// ------------------------------------------------------------------ walking
const EYE = 1.58, me = { x: 0, z: 0, yaw: 0, ok: false }; let feet = null, ride = null;
function place(x, z, y, yaw = 0, pitch = 0) { feet = footing(x, z, y, 0.6, 1.2) ?? y; me.ok = true; me.x = x; me.z = z; me.yaw = yaw; camera.position.set(x, feet + EYE, z); camera.rotation.set(pitch, yaw, 0, 'YXZ'); }
function go(id) { still = false; cap(''); const S = { garden: [0.6, -15.6, SNOW, Math.PI + 0.1], street: [1.6, 15.5, SNOW, 0.12], tree: [-5.1 + 0.4, -12.3, SNOW + 2.6, Math.PI], etus: [1.6, 17.2, SNOW, Math.PI - 0.25], forest: [6.4, -27, SNOW, Math.PI] }[id]; if (S) place(...S); else { const r = roomById[id]; place(r.at[0], r.at[1], Y[r.lvl], r.at[2]); } }
function walk(mx, mz) { // one small step, sliding along obstacles
  let y = canStep(me.x + mx, me.z + mz, feet); if (y !== null) { me.x += mx; me.z += mz; feet = y; return true; }
  y = canStep(me.x + mx, me.z, feet); if (y !== null && mx) { me.x += mx; feet = y; return true; } y = canStep(me.x, me.z + mz, feet); if (y !== null && mz) { me.z += mz; feet = y; return true; }
  if (hits(me.x, me.z, feet)) for (let a = 0; a < 6.28; a += 0.5) { const q = canStep(me.x + Math.cos(a) * 0.12, me.z + Math.sin(a) * 0.12, feet); if (q !== null) { me.x += Math.cos(a) * 0.12; me.z += Math.sin(a) * 0.12; feet = q; break; } } // a door closed on us
  return false;
}
const keys = {}, joy = { id: null, x: 0, y: 0 }, look = { id: null, x: 0, y: 0, m: 0 };
addEventListener('keydown', (e) => { if (e.target.tagName === 'SELECT') return; keys[e.code] = true; if (e.repeat) return; if (e.code === 'KeyE' && view === 'walk') use(pick(new THREE.Vector2())); if (e.code === 'KeyF') toggleLamp(); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); });
addEventListener('keyup', (e) => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const cv = renderer.domElement;
cv.addEventListener('pointerdown', (e) => { document.activeElement?.blur?.(); wakeSound(); if (look.id !== null) return; Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0 }); if (view === 'walk') try { cv.setPointerCapture(e.pointerId); } catch { /* optional */ } });
cv.addEventListener('pointermove', (e) => { if (e.pointerId !== look.id) return; const dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; look.m += Math.abs(dx) + Math.abs(dy); if (view !== 'walk' || ride) return; const k = TOUCH ? 0.0055 : 0.0038; camera.rotation.set(Math.max(-1.4, Math.min(1.4, camera.rotation.x - dy * k)), camera.rotation.y - dx * k, 0, 'YXZ'); me.yaw = camera.rotation.y; });
const up = (e) => { if (e.pointerId !== look.id) return; look.id = null; if (e.type === 'pointerup' && look.m < 8) use(pick(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2))); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
const J = $('joy'); const jm = (e) => { if (e.pointerId !== joy.id) return; const r = J.getBoundingClientRect(); let x = (e.clientX - r.left - 60) / 46, y = (e.clientY - r.top - 60) / 46; const l = Math.max(1, Math.hypot(x, y)); joy.x = x / l; joy.y = y / l; $('knob').style.transform = `translate(${joy.x * 34}px, ${joy.y * 34}px)`; };
J.addEventListener('pointerdown', (e) => { wakeSound(); joy.id = e.pointerId; J.setPointerCapture(e.pointerId); jm(e); }); J.addEventListener('pointermove', jm); const ju = (e) => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; $('knob').style.transform = ''; }; J.addEventListener('pointerup', ju); J.addEventListener('pointercancel', ju);
const ray = new THREE.Raycaster();
function pick(ndc) {
  ray.setFromCamera(ndc, camera); ray.far = view === 'walk' ? 2.7 : 90; const list = view === 'walk' || view === 'out' ? [...targets, ...Object.values(L).slice(0, 4)] : targets.filter((o) => { let p = o; while (p) { if (!p.visible) return false; p = p.parent; } return true; });
  for (const h of ray.intersectObjects(list, true)) { if (h.object.isSprite || h.object.isPoints || h.object.material === story.contactMat) continue; const c = h.object.material.clippingPlanes; if (c?.some((p) => p.distanceToPoint(h.point) < 0)) continue; if (h.object.material.transparent && !h.object.userData.act) continue; let o = h.object; while (o && !o.userData.act) o = o.parent; return o?.userData.act || null; } return null;
}
const VERB = (d) => d.kind === 'chute' ? 'lecsúszom a pincébe' : d.kind === 'hatch' ? (d.target > 0.5 ? 'felcsukom' : 'lehúzom') : d.kind === 'door' ? (d.target > 0.5 ? 'becsukom' : 'kinyitom') : d.kind === 'slide' ? (d.target > 0.5 ? 'visszatolom' : 'félretolom') : d.id === 'fuse' ? (power ? 'lekapcsolom az áramot' : 'visszakapcsolom az áramot') : d.verb;
function use(d) { if (!d || ride) return; d.toggle(); if (d.kind === 'door' || d.kind === 'hatch' || d.kind === 'slide') sound(d.creak ? 'gate' : 'door'); if (d.kind === 'chute' && view === 'walk') slide(d); }
function slide(d) { ride = { t: 0, d, from: camera.position.clone() }; sound('slide'); cap(''); }
function rideStep(dt) { // through the hatch, down the shaft, onto the laundry
  const r = ride, [x0, z0, x1, z1] = CHUTE, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; r.t += dt; const P = [[0, r.from], [0.7, new THREE.Vector3(cx, 4.5, z1 + 0.25)], [1.1, new THREE.Vector3(cx, 4.2, cz)], [2.0, new THREE.Vector3(cx, -0.6, cz)], [2.35, new THREE.Vector3(-4.35, -1.35, -3.7)], [2.8, new THREE.Vector3(-3.0, Y.B + EYE, -2.6)]];
  let i = 0; while (i < P.length - 2 && r.t > P[i + 1][0]) i++; const u = Math.min(1, (r.t - P[i][0]) / (P[i + 1][0] - P[i][0])), e = i === 2 ? u * u : u * u * (3 - 2 * u); camera.position.lerpVectors(P[i][1], P[i + 1][1], e); const down = r.t > 0.7 && r.t < 2.1; camera.rotation.set(down ? -1.1 : camera.rotation.x * 0.9, i < 2 ? 0 : camera.rotation.y, down ? Math.sin(r.t * 17) * 0.07 : 0, 'YXZ');
  if (r.t >= 2.8) { r.d.target = 0; ride = null; place(-3.0, -2.6, Y.B, -0.9); sound('thud'); }
}
story.power = () => { power = !power; if (time === 'eve' && !power) { time = 'out'; } else if (time === 'out' && power) time = 'eve'; document.querySelectorAll('[data-time]').forEach((b) => b.classList.toggle('on', b.dataset.time === time)); sound('click'); applyLights(); };
story.squeak = () => sound('squeak'); story.knock = () => { sound('thud'); cap('', 'Zárva van. Odabent ketyeg valami.'); };

// ------------------------------------------------------------------ the eight scenes of part 1 (texts: the series doc)
const SC = [
  { n: '1. Horog', t: 'out', c: [-1.5, 5.1, -0.5], a: [2.4, 4.7, 0.5], q: 'Hárman vagyunk a házban. Pedig én egyedül maradtam itthon.', open: [] },
  { n: '2. Reggel', t: 'day', c: [13.4, 1.5, 18.6], a: [3.4, 2.6, 4], q: 'Reggel még tökéletes volt a terv. Három nap csend, tele hűtő, nulla tanulás.', open: ['gate'] },
  { n: '3. Áramszünet', t: 'out', c: [-3.9, 1.5, 0.35], a: [-3.0, 1.55, 6], q: 'Aztán 23:47-kor elment az áram. Csak nálunk.', open: [] },
  { n: '4. Furgon', t: 'out', c: [-0.1, 5.2, 5.66], a: [7.4, 0.4, 10], q: 'Kinéztem. A felhajtón egy furgon állt: „Fenyőfa házhoz”.', open: [] },
  { n: '5. Tervrajz', t: 'out', c: [8.0, 1.45, 12.35], a: [8.0, 0.3, 11.5], q: 'Minden szoba rajta volt, és egyetlen piros X. A padláson.', open: [], lamp: true },
  { n: '6. Hívás', t: 'out', c: [-1.7, 4.9, 2.6], a: [-3.5, 4.35, 5.2], q: 'Hívtam a 112-t. Négy százalék. „Gesztenye utca tizen…” Nulla százalék.', open: [] },
  { n: '7. Betörés', t: 'out', c: [-2.45, 1.45, -1.3], a: [-2.3, 0.75, -5], q: 'Lent lenyomódott a kilincs. Valaki rálépett egy gumicsirkére.', open: ['back'], lamp: true },
  { n: '8. Döntés', t: 'out', c: [-4.85, 5.1, 0.05], a: [2.6, 4.45, -0.65], q: 'A: felmászok a padlásra. B: lecsúszok a szennyesledobón a pincébe.', open: ['bath', 'hatch'] },
];
function playScene(i) { const s = SC[i]; setView('walk'); setTime(s.t); interactive.forEach((d) => { if (d.kind === 'thing' || d.kind === 'chute') return; d.target = s.open.includes(d.id) ? 1 : 0; d.set(d.target); }); renderer.shadowMap.needsUpdate = true; lampOn = !!s.lamp; $('lamp').classList.toggle('on', lampOn); const [x, y, z] = s.c; feet = footing(x, z, y - EYE, 0.8, 1.6) ?? y - EYE; Object.assign(me, { x, z, ok: true }); camera.position.set(x, y, z); camera.rotation.order = 'YXZ'; camera.lookAt(...s.a); me.yaw = camera.rotation.y; still = true; cap(s.n, s.q); }
let still = false, capT = 0; function cap(b, t = '') { const c = $('cap'); c.textContent = ''; if (b) { const h = document.createElement('b'); h.textContent = b; c.append(h); } c.append(t); capT = b ? 1e9 : 3; }

// ------------------------------------------------------------------ sound (synthesised; off until switched on)
let ac = null, sndOn = false, wind, lastTick = 0, lastStep = -1; const wakeSound = () => { if (sndOn && ac?.state === 'suspended') ac.resume(); };
function tone(f0, f1, len, type = 'sine', vol = 0.2, at = 0) { if (!sndOn) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.05); }
function sound(k) { ({ door: () => { tone(140, 90, 0.18, 'triangle', 0.15); }, gate: () => { tone(620, 940, 0.5, 'sawtooth', 0.035); tone(900, 560, 0.45, 'sawtooth', 0.03, 0.5); }, squeak: () => { tone(900, 2100, 0.22, 'square', 0.05); tone(2000, 700, 0.55, 'square', 0.05, 0.24); }, creak: () => { tone(210, 330, 0.28, 'sawtooth', 0.09); tone(320, 180, 0.3, 'sawtooth', 0.07, 0.26); }, thud: () => tone(120, 40, 0.3, 'sine', 0.4), click: () => { tone(1800, 400, 0.05, 'square', 0.12); tone(60, 58, 0.6, 'triangle', 0.1, 0.05); }, slide: () => { tone(180, 70, 1.6, 'triangle', 0.14, 0.7); }, tick: () => tone(2400, 1500, 0.035, 'square', 0.05), bell: () => { for (const [f, v] of [[392, 0.12], [784, 0.06], [1180, 0.03]]) tone(f, f * 0.995, 3.2, 'sine', v); } })[k]?.(); }
function toggleSound() { sndOn = !sndOn; $('snd').classList.toggle('on', sndOn); if (sndOn && !ac) { ac = new AudioContext(); const n = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(); wind = ac.createGain(); s.buffer = n; s.loop = true; f.type = 'bandpass'; f.frequency.value = 340; f.Q.value = 0.7; wind.gain.value = 0; s.connect(f).connect(wind).connect(ac.destination); s.start(); } if (sndOn) { ac.resume(); setTimeout(() => sound('bell'), 200); } else ac?.suspend(); }
let lampOn = false; const toggleLamp = () => { lampOn = !lampOn; $('lamp').classList.toggle('on', lampOn); };

// ------------------------------------------------------------------ panel
function panel(min) { $('panel').classList.toggle('min', min); $('tgl').textContent = min ? 'Menü' : 'Kevesebb'; $('tgl').setAttribute('aria-expanded', String(!min)); }
$('tgl').onclick = () => panel(!$('panel').classList.contains('min')); $('lamp').onclick = toggleLamp; $('snd').onclick = toggleSound; $('hint').onclick = () => use(pick(new THREE.Vector2()));
document.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => setView(b.dataset.view))); document.querySelectorAll('[data-time]').forEach((b) => (b.onclick = () => setTime(b.dataset.time)));
{ const names = { A: 'Padlás', U: 'Emelet', G: 'Földszint', B: 'Pince' }, grp = (label, list) => { const g = document.createElement('optgroup'); g.label = label; for (const [v, t] of list) g.append(new Option(t, v)); $('room').append(g); }; for (const k of 'AUGB') grp(names[k], ROOMS.filter((r) => r.lvl === k && !r.hide).map((r) => [r.id, r.name])); grp('Odakint', [['street', 'Utca'], ['garden', 'Hátsó kert'], ['tree', 'Faház'], ['etus', 'Etus néni háza előtt'], ['forest', 'Erdő']]); SC.forEach((s, i) => $('scene').append(new Option(s.n, i))); }
$('room').onchange = (e) => { const v = e.target.value; if (!v) return; setView('walk'); still = false; go(v); e.target.value = ''; e.target.blur(); if (v === 'niche') { const c = interactive.find((d) => d.id === 'cupboard'); c.target = 1; } };
$('scene').onchange = (e) => { if (e.target.value === '') return; playScene(+e.target.value); e.target.value = ''; e.target.blur(); };
if (TOUCH) $('help').textContent = 'Húzással nézel körül, a bal alsó karral mész. Koppints ajtóra, padláslétrára, szennyesledobóra vagy a biztosítéktáblára.';
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); flakes.material.uniforms.px.value = innerHeight * renderer.getPixelRatio(); });

// ------------------------------------------------------------------ loop
const f = new THREE.Vector3(), clock = new THREE.Timer(); let el = 0, hintT = 0;
function tick() {
  clock.update(); const raw = Math.min(clock.getDelta(), 0.25); el += raw; let moving = false;
  for (const d of interactive) if (Math.abs(d.open - d.target) > 1e-4) { const s = raw * (d.kind === 'chute' ? 2.5 : 1.8), n = d.open < d.target ? Math.min(d.target, d.open + s) : Math.max(d.target, d.open - s); d.set(n); moving = true; } if (moving) renderer.shadowMap.needsUpdate = true;
  if (view === 'walk') { if (ride) rideStep(raw); else move(raw); } else orbit.update();
  plants.update(el, camera, sun); sky.position.copy(camera.position); flakes.material.uniforms.t.value = el; flakes.material.uniforms.eye.value.copy(camera.position);
  // flicker: fire, chest, sparks, No. 15
  const fk = 0.82 + 0.12 * Math.sin(el * 9.1) + 0.09 * Math.sin(el * 23.7 + 1), et = 0.82 + 0.18 * Math.sign(Math.sin(el * 3.2)) * Math.min(1, Math.abs(Math.sin(el * 3.2)) * 4), ci = Math.floor(el * 1.02) % 3;
  ROOMS.forEach((r, i) => { if (r.fire) LIGHT.uRBc.value[i].copy(baseB[i]).multiplyScalar(r.id === 'niche' ? 0.75 + 0.35 * Math.max(0, Math.sin(el * Math.PI * 2)) : fk); if (!power) { if (['living', 'hall', 'study', 'bence', 'parents'].includes(r.id)) { const b = baseA[i], v = LIGHT.uRAc.value[i]; v.copy(b).multiplyScalar(et); if (ci === 1) v.set(v.x, v.y * 0.8, v.z * 1.9); } } });
  story.flames.scale.y = 0.85 + 0.25 * fk; if (time !== 'day') { LIGHT.uOC.value[extras.street.length].copy(baseO[extras.street.length]).multiplyScalar(et); etusHalo.material.opacity = 0.5 * et; }
  if (extras.etus && Math.floor(el * 4) !== extras.etusPhase) { extras.etusPhase = Math.floor(el * 4); const P = time === 'day' ? ['#6a2a22', '#6a5a2a', '#2a5a3a', '#2a3f6a'] : ['#ff4a34', '#ffd24a', '#4aff8a', '#4a9aff']; for (let i = 0; i < extras.etusCount; i++) { col.set(P[i % 4]); col.multiplyScalar(time === 'day' ? 1 : (i + extras.etusPhase) % 4 < 2 ? 1.25 : 0.25); extras.etus.setColorAt(i, col); } extras.etus.instanceColor.needsUpdate = true; }
  extras.torch.position.x = -20.5 + 2.4 * Math.sin(el * 0.43) * Math.sin(el * 0.19 + 1); extras.torch.material.visible = true; extras.torch.scale.setScalar(0.8 + 0.3 * Math.sin(el * 0.9)); extras.glint.scale.setScalar(0.3 + 1.2 * Math.max(0, Math.sin(el * 0.8)) ** 12);
  if (sparks.visible) { const p = sparks.geometry.attributes.position, burst = Math.sin(el * 2.1) + Math.sin(el * 5.3) > 0.6; sp.forEach((s, i) => { s.l -= raw * 1.6; if (s.l < 0) { if (burst) { s.l = 0.4 + Math.random() * 0.6; s.p.copy(extras.sparkAt); s.v.set((Math.random() - 0.5) * 2, Math.random() * 2.2, (Math.random() - 0.5) * 2); } else s.p.y = -99; } else { s.v.y -= 6 * raw; s.p.addScaledVector(s.v, raw); } p.setXYZ(i, s.p.x, s.p.y, s.p.z); }); p.needsUpdate = true; const k = burst ? 0.5 + Math.random() : 0.06; sparkHalo.material.opacity = Math.min(1, k); LIGHT.uOC.value[LIGHT.uON.value - 1].copy(baseO[LIGHT.uON.value - 1]).multiplyScalar(k); }
  head.intensity = lampOn && view === 'walk' ? 26 : 0; if (lampOn) { camera.getWorldDirection(f); head.position.copy(camera.position); head.target.position.copy(camera.position).addScaledVector(f, 4); }
  if ((hintT -= raw) < 0) { hintT = 0.12; const d = view === 'walk' && !ride ? pick(new THREE.Vector2()) : null, h = $('hint'); h.style.display = d ? 'block' : 'none'; if (d) { const n = d.name[0].toUpperCase() + d.name.slice(1); h.textContent = `${n}: ${VERB(d)}${TOUCH ? '' : ' (E)'}`; } }
  if (capT < 1e8 && (capT -= raw) < 0) { capT = 1e9; $('cap').textContent = ''; }
  if (sndOn) { const out = feet !== null && !(Math.abs(me.x) < HX && me.z > ZB && me.z < ZF); wind.gain.value += ((out ? 0.09 : feet > 6 ? 0.045 : 0.018) * (0.8 + 0.3 * Math.sin(el * 0.5)) - wind.gain.value) * raw; const s = Math.floor(el); if (s !== lastTick) { lastTick = s; if (camera.position.distanceTo(new THREE.Vector3(...story.chest)) < 6 && feet > 5) sound('tick'); if (s % 60 === 0) sound('bell'); } }
  renderer.render(scene, camera);
}
function move(raw) {
  let r = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x, w = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y; const l = Math.hypot(r, w);
  if (l > 0.12) { if (still) { still = false; cap(''); } const v = (keys.ShiftLeft || keys.ShiftRight || (joy.id !== null && l > 0.97) ? 3.6 : 2.0) * Math.min(1, l) * raw, s = Math.sin(camera.rotation.y), c = Math.cos(camera.rotation.y); r /= l; w /= l; const dx = (r * c - w * s) * v, dz = (-r * s - w * c) * v, n = Math.ceil(v / 0.05); for (let i = 0; i < n; i++) walk(dx / n, dz / n);
    const st = me.x > 0.9 && me.x < 1.9 && feet > 0.1 && feet < 3.35 && me.z > 0.25 ? Math.floor((4.25 - me.z) / (4 / 17)) + 1 : -1; if (st === 7 && lastStep !== 7) sound('creak'); lastStep = st; }
  if (!still) { const p = camera.position, y = feet + EYE; p.x = me.x; p.z = me.z; p.y = Math.abs(y - p.y) > 1.2 ? y : p.y + (y - p.y) * Math.min(1, raw * 11); }
}
setTime('eve'); go('hall'); setView('walk'); go('street'); renderer.shadowMap.needsUpdate = true;
window.__world = { setView, setTime, go, playScene, interactive, me, story, world, get feet() { return feet; }, get power() { return power; }, use, place, camera, orbit, renderer, setStill(v) { still = v; }, frame: tick, pick: () => pick(new THREE.Vector2()), info: () => renderer.info.render, ready: true };
$('load').remove(); renderer.setAnimationLoop(tick);
