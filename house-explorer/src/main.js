import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/addons/OrbitControls.js';
import { PointerLockControls } from '../vendor/addons/PointerLockControls.js';
import * as planModule from './house/plan.js';
import { assemble } from './engine/assemble.js';
import { validate, buildWalkGrid } from './engine/validate.js';
import { openingRect } from './engine/structure.js';
import { PartBuilder, SURF } from './engine/parts.js';
import { EffectComposer } from '../vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from '../vendor/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from '../vendor/jsm/postprocessing/OutputPass.js';

const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
app.appendChild(renderer.domElement);
const AO = !new URLSearchParams(location.search).has('noao');

const scene = new THREE.Scene();
const SKY = new THREE.Color('#8ec5f5'), NIGHT = new THREE.Color('#1b2540');
scene.background = SKY.clone();
scene.fog = new THREE.Fog(SKY.clone(), 45, 120);

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.05, 300);

// ---------------------------------------------------------------- post: ground-truth AO (soft contact shadows
// under furniture and in wall corners – the single biggest "not cheap" upgrade for flat-shaded low-poly)
let composer = null;
if (AO) {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, innerWidth, innerHeight);
  gtao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.5, thickness: 1.0, scale: 1.15, samples: 16 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
  gtao.blendIntensity = 0.9;
  composer.addPass(gtao);
  composer.addPass(new OutputPass());
}

// ---------------------------------------------------------------- house
const model = assemble(planModule);
scene.add(model.root);
const { structure } = model;
const CENTER = new THREE.Vector3(8.1, 0, 4.5);

// ground + low-poly clouds
const groundGeo = new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2).toNonIndexed();
{
  const n = groundGeo.attributes.position.count, gc = new THREE.Color('#8fb85e');
  groundGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [gc.r, gc.g, gc.b][i % 3]), 3));
  groundGeo.setAttribute('surf', new THREE.BufferAttribute(new Float32Array(n).fill(SURF.grass), 1));
  groundGeo.deleteAttribute('uv');
}
const ground = new THREE.Mesh(groundGeo, model.materials.solid);
ground.position.set(8, planModule.GROUND_Y, 4); ground.receiveShadow = true;
scene.add(ground);
{
  const pb = new PartBuilder();
  for (const [x, y, z, s] of [[-10, 14, -25, 2.2], [24, 16, -30, 2.6], [5, 18, -40, 3], [34, 13, 10, 2]]) {
    pb.ico(s, x, y, z, '#ffffff', 1); pb.ico(s * 0.75, x + s * 1.2, y - s * 0.2, z, '#ffffff', 1); pb.ico(s * 0.7, x - s * 1.1, y - s * 0.25, z + 0.3, '#f4f6f8', 1);
  }
  const clouds = pb.build(model.materials); clouds.traverse((m) => { m.castShadow = false; }); scene.add(clouds);
}

// ---------------------------------------------------------------- lights
const hemi = new THREE.HemisphereLight('#eef5ff', '#d8cbb4', 1.5);
const amb = new THREE.AmbientLight('#fff6ea', 0.35);
scene.add(hemi, amb);
const sun = new THREE.DirectionalLight('#fff4e0', 2.2);
sun.position.set(CENTER.x + 8, 26, CENTER.z + 14);
sun.target.position.copy(CENTER);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);
// warm room lights at every ceiling lamp / pendant
const roomLights = [];
for (const it of model.items) {
  if (!['ceilingLamp', 'pendant', 'wallLamp'].includes(it.it.type)) continue;
  const l = new THREE.PointLight('#ffd9a0', 0, 7, 1.6);
  l.position.set(it.x, it.it.type === 'pendant' ? it.y0 - 0.05 : it.it.type === 'wallLamp' ? 2.0 : 2.45, it.z);
  scene.add(l); roomLights.push(l);
}

// ---------------------------------------------------------------- labels
const labelsEl = document.getElementById('labels');
const labels = model.plan.rooms.map((r) => {
  const big = r.rects.reduce((a, b) => ((b[2] - b[0]) * (b[3] - b[1]) > (a[2] - a[0]) * (a[3] - a[1]) ? b : a));
  const el = document.createElement('div'); el.className = 'label'; el.textContent = r.name; labelsEl.appendChild(el);
  const area = r.rects.reduce((s, rc) => s + (rc[2] - rc[0]) * (rc[3] - rc[1]), 0);
  el.title = `${area.toFixed(1)} m²`;
  return { el, pos: new THREE.Vector3((big[0] + big[2]) / 2, 0.2, (big[1] + big[3]) / 2), room: r };
});
let showLabels = true;

// ---------------------------------------------------------------- controls
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true; orbit.maxPolarAngle = Math.PI * 0.47; orbit.minDistance = 3; orbit.maxDistance = 60;
const fps = new PointerLockControls(camera, document.body);
let mode = 'dollhouse';
let night = false;
const EYE = 1.6;
const walkGrid = buildWalkGrid(model, { radius: 0.22 });

const ceilingFixtures = model.items.filter((i) => ['ceilingLamp', 'pendant'].includes(i.it.type)).map((i) => i.obj);
function setRoof(v) { structure.roof.visible = v; ceilingFixtures.forEach((o) => (o.visible = v)); }
function applyLights() {
  const inside = mode === 'walk';
  roomLights.forEach((l) => (l.intensity = night ? 3.2 : inside ? 1.4 : 0));
  hemi.intensity = night ? 0.18 : inside ? 1.9 : 1.5;
}
function setMode(m, opts = {}) {
  mode = m;
  document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === m));
  document.getElementById('cross').style.display = m === 'walk' ? 'block' : 'none';
  orbit.enabled = m !== 'walk';
  if (m === 'dollhouse') {
    setRoof(false);
    camera.position.set(CENTER.x + 9, 17, CENTER.z + 15); orbit.target.copy(CENTER);
  } else if (m === 'exterior') {
    setRoof(true);
    camera.position.set(9.6, 1.4, 24); orbit.target.set(8.6, 1.3, 4);
  } else if (m === 'walk') {
    setRoof(true);
    const r = opts.room ? model.plan.rooms.find((x) => x.id === opts.room) : model.plan.rooms.find((x) => x.id === 'hallS');
    const p = spawnIn(r);
    camera.position.set(p.x, EYE, p.z);
    camera.rotation.set(0, opts.yaw ?? 0, 0, 'YXZ');
  }
  applyLights();
  camera.updateProjectionMatrix(); orbit.update();
}
function spawnIn(room) {
  // free walk-grid cell closest to the room's biggest-rect centre
  const big = room.rects.reduce((a, b) => ((b[2] - b[0]) * (b[3] - b[1]) > (a[2] - a[0]) * (a[3] - a[1]) ? b : a));
  const cx = (big[0] + big[2]) / 2, cz = (big[1] + big[3]) / 2;
  let best = null, bd = Infinity;
  for (let x = big[0]; x < big[2]; x += 0.05) for (let z = big[1]; z < big[3]; z += 0.05) {
    if (!canStand(x, z)) continue;
    const d = Math.hypot(x - cx, z - cz);
    if (d < bd) { bd = d; best = { x, z }; }
  }
  return best || { x: cx, z: cz };
}
function canStand(x, z) {
  const { xs0, zs0, cell, NX, NZ, blocked, idx } = walkGrid;
  const i = Math.floor((x - xs0) / cell), j = Math.floor((z - zs0) / cell);
  if (i < 0 || j < 0 || i >= NX || j >= NZ) return false;
  if (blocked[idx(i, j)]) return false;
  // closed doors block their opening
  for (const d of model.interactive) {
    if (d.state.open > 0.85) continue;
    const r = openingRect(d.opening), pad = 0.22;
    if (x > r[0] - pad && x < r[2] + pad && z > r[1] - pad && z < r[3] + pad) {
      if (d.opening.axis === 'x' ? x > r[0] && x < r[2] : z > r[1] && z < r[3]) return false;
    }
  }
  return true;
}

// ---------------------------------------------------------------- interaction
const ray = new THREE.Raycaster();
const pickables = model.interactive.map((d) => { d.object.traverse((o) => { o.userData.door = d; }); return d.object; });
function pick(ndc) {
  ray.setFromCamera(ndc, camera);
  ray.far = mode === 'walk' ? 2.6 : 200;
  const hits = ray.intersectObjects([...pickables, structure.walls], true);
  if (!hits.length) return null;
  let o = hits[0].object;
  while (o && !o.userData.door) o = o.parent;
  return o ? o.userData.door : null;
}
renderer.domElement.addEventListener('click', (e) => {
  if (mode === 'walk') {
    if (!fps.isLocked) { fps.lock(); return; }
    pick(new THREE.Vector2(0, 0))?.toggle();
    return;
  }
  const r = renderer.domElement.getBoundingClientRect();
  pick(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1))?.toggle();
});
const keys = {};
addEventListener('keydown', (e) => { keys[e.code] = true; if (e.code === 'KeyE' && mode === 'walk') pick(new THREE.Vector2(0, 0))?.toggle(); });
addEventListener('keyup', (e) => { keys[e.code] = false; });

// ---------------------------------------------------------------- UI
document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
let allOpen = false;
document.getElementById('doors').addEventListener('click', (e) => {
  allOpen = !allOpen; model.interactive.forEach((d) => (d.state.target = allOpen ? 1 : 0));
  e.target.textContent = allOpen ? 'Close all doors' : 'Open all doors';
});

function setNight(v) {
  night = v;
  document.getElementById('night').classList.toggle('on', v);
  scene.background.copy(v ? NIGHT : SKY); scene.fog.color.copy(v ? NIGHT : SKY);
  sun.intensity = v ? 0.0 : 2.2; amb.intensity = v ? 0.05 : 0.35;
  applyLights();
  model.materials.glow.emissiveIntensity = v ? 1.6 : 0.6;
}
document.getElementById('night').addEventListener('click', () => setNight(!night));
document.getElementById('labelsBtn').addEventListener('click', (e) => { showLabels = !showLabels; e.target.classList.toggle('on', showLabels); });
const sel = document.getElementById('room');
model.plan.rooms.forEach((r) => { const o = document.createElement('option'); o.value = r.id; o.textContent = r.name; sel.appendChild(o); });
sel.addEventListener('change', () => { if (sel.value) setMode('walk', { room: sel.value }); sel.value = ''; });

// ---------------------------------------------------------------- validation badge
const res = validate(model, { zfight: true, reach: true });
const st = document.getElementById('status');
st.textContent = res.ok ? `✓ validated: ${model.items.length} props, 0 clipping / overlap / z-fight issues` : `✗ ${res.errors.length} issues – see console`;
st.classList.toggle('bad', !res.ok);
if (!res.ok) console.warn(res.errors);

// ---------------------------------------------------------------- loop
const clock = new THREE.Timer();
const hint = document.getElementById('hint');
function tick() {
  clock.update();
  const dt = Math.min(clock.getDelta(), 0.05);
  model.interactive.forEach((d) => d.update(dt));
  if (mode === 'walk') {
    const sp = (keys.ShiftLeft ? 2.6 : 1.5) * dt;
    const f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize();
    const r = new THREE.Vector3(-f.z, 0, f.x);
    const mv = new THREE.Vector3();
    if (keys.KeyW || keys.ArrowUp) mv.add(f); if (keys.KeyS || keys.ArrowDown) mv.sub(f);
    if (keys.KeyD || keys.ArrowRight) mv.add(r); if (keys.KeyA || keys.ArrowLeft) mv.sub(r);
    if (mv.lengthSq()) {
      mv.normalize().multiplyScalar(sp);
      const p = camera.position;
      if (canStand(p.x + mv.x, p.z)) p.x += mv.x; // slide along walls
      if (canStand(p.x, p.z + mv.z)) p.z += mv.z;
    }
    const d = pick(new THREE.Vector2(0, 0));
    hint.style.display = d ? 'block' : 'none';
    if (d) hint.textContent = `E / click: ${d.state.target > 0.5 ? 'close' : 'open'} ${d.kind === 'garage' ? 'garage door' : d.kind === 'slider' ? 'patio door' : 'door'}`;
  } else { hint.style.display = 'none'; orbit.update(); }
  // labels
  const lw = innerWidth, lh = innerHeight;
  for (const L of labels) {
    const v = L.pos.clone().project(camera);
    const vis = showLabels && mode === 'dollhouse' && v.z < 1;
    L.el.style.display = vis ? 'block' : 'none';
    if (vis) { L.el.style.left = `${((v.x + 1) / 2) * lw}px`; L.el.style.top = `${((1 - v.y) / 2) * lh}px`; }
  }
  if (composer) composer.render(); else renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer?.setSize(innerWidth, innerHeight); });
setMode('dollhouse');
tick();

// ---------------------------------------------------------------- automation API (screenshots / tests)
window.__house = {
  model, validation: res, setMode, setNight,
  setCam(p, t) { camera.position.set(...p); if (mode === 'walk') camera.lookAt(...t); else { orbit.target.set(...t); orbit.update(); } },
  openAll(v = 1) { model.interactive.forEach((d) => { d.state.target = v; d.setOpen(v); }); },
  open(id, v = 1) { const d = model.interactive.find((x) => x.id === id); d.state.target = v; d.setOpen(v); },
  labels(v) { showLabels = v; },
  setYaw(y) { camera.rotation.set(0, y, 0, 'YXZ'); },
  pos() { return { x: camera.position.x, y: camera.position.y, z: camera.position.z }; },
  project(obj) { const b = new THREE.Box3().setFromObject(obj); const v = b.getCenter(new THREE.Vector3()).project(camera); const r = renderer.domElement.getBoundingClientRect(); return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height }; },
  info() { return { drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles, props: model.items.length }; },
  ui(v) { document.getElementById('panel').style.display = v ? '' : 'none'; },
  ready: true,
};
