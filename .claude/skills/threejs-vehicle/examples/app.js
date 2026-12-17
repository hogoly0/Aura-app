// Vehicle Skill demo app (studio + desert, rig controls, drive, crash/damage).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createVehicle, dent, detach, stepDebris, PRESETS } from '../lib/vehicle.js';
import { createSnowmobile, SLED_PRESETS } from '../lib/snowmobile.js';
import { setupRenderer, buildStudio, buildDesert, buildSnow, createDust } from '../lib/environments.js';

const Q = new URLSearchParams(location.search);
if (Q.has('clean')) document.body.classList.add('clean');
if (Q.has('nobadge')) document.getElementById('badge').style.display = 'none';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
setupRenderer(renderer);
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 400);
camera.position.set(5.2, 2.4, 5.6);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.6, 0); controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.49;

let env = null, car = null, dust = null, debris = [];
let follow = false;
// Portrait screens (phones) need the camera further out to fit a 4.6 m car.
const portraitK = () => (camera.aspect < 1 ? Math.min(2.2, 1.15 / camera.aspect) : 1);
function fitCam(x, y, z, tx = 0.1, ty = 0.55, tz = 0) {
  const k = portraitK();
  controls.target.set(tx, ty, tz);
  camera.position.set(tx + (x - tx) * k, ty + (y - ty) * k, tz + (z - tz) * k);
}
const sim = { x: 0, z: 0, heading: 0, speed: 0, steer: 0, pitch: 0, pitchV: 0, roll: 0, rollV: 0, driving: false };
const health = { Body: 100, Hood: 100, Bumper: 100 };
const keys = {};
// on-screen drive pad (phones/tablets): press-and-hold buttons feed the same key map
const pad = document.getElementById('pad');
for (const b of pad.querySelectorAll('button')) {
  const set = (v) => (e) => { e.preventDefault(); keys[b.dataset.k] = v; b.classList.toggle('down', v); };
  b.addEventListener('pointerdown', set(true)); b.addEventListener('pointerup', set(false));
  b.addEventListener('pointerleave', set(false)); b.addEventListener('pointercancel', set(false));
}
addEventListener('keydown', (e) => { keys[e.code] = true; });
addEventListener('keyup', (e) => { keys[e.code] = false; });

const anim = { doors: 0, hood: 0, trunk: 0, lift: 0, steer: 0, wing: 0, targets: { doors: 0, hood: 0, trunk: 0, lift: 0, steer: 0, wing: 0 } };
let wingManual = false;

function makeCar(preset) {
  if (car) scene.remove(car.root);
  for (const d of debris) scene.remove(d.obj); debris = [];
  car = SLED_PRESETS[preset] ? createSnowmobile(preset) : createVehicle(preset);
  trailerBtn.classList.toggle('on', !!car.trailer);
  scene.add(car.root);
  Object.assign(health, { Body: 100, Hood: 100, Bumper: 100 });
  sim.x = 0; sim.z = 0; sim.heading = 0; sim.speed = 0;
  placeCar();
}
function setScene(name) {
  if (env) scene.remove(env.group);
  if (dust) scene.remove(dust.points);
  env = name === 'desert' ? buildDesert(scene) : name === 'snow' ? buildSnow(scene) : buildStudio(scene);
  dust = name === 'snow' ? createDust(scene, 900, 0xffffff, 0.8) : createDust(scene);
  env.name = name;
  ride = -1;
}
const groundAt = (x, z) => (env.heightAt ? env.heightAt(x, z) : 0);
function placeCar() {
  const y = groundAt(sim.x, sim.z);
  car.root.rotation.order = 'YZX';
  car.root.position.set(sim.x, y, sim.z);
  car.root.rotation.set(0, sim.heading, 0);
  if (env.heightAt) { // follow the terrain: pitch from the slope ahead, roll from the slope across
    const c = Math.cos(sim.heading), s = Math.sin(sim.heading), d = 1.0;
    const hF = groundAt(sim.x + c * d, sim.z - s * d) - groundAt(sim.x - c * d, sim.z + s * d);
    const hR = groundAt(sim.x + s * d, sim.z + c * d) - groundAt(sim.x - s * d, sim.z - c * d);
    sim.slope = Math.atan2(hF, 2 * d);
    car.root.rotation.z = sim.slope; car.root.rotation.x = -Math.atan2(hR, 2 * d);
  } else sim.slope = 0;
  fitTrailer();
}
const flatGround = () => 0;
function fitTrailer() { if (car.trailer) car.trailer.fitGround(env.heightAt || flatGround); }
// ---------------- ski lift ride-along camera
let ride = -1;
const _rp = new THREE.Vector3(), _rf = new THREE.Vector3();
let rideTram = false, ctrlRoom = false;
function setFov(f) { camera.fov = f; camera.updateProjectionMatrix(); }
function rideCam() {
  if (rideTram) { const v = env.tram.view('cabin', ride % 2); camera.position.copy(v.pos); controls.target.copy(v.target); return; }
  const lift = env.lifts[0];
  const { pos, fwd } = lift.ride(ride, _rp, _rf);
  camera.position.copy(pos);
  controls.target.copy(pos).addScaledVector(fwd, 10).add(new THREE.Vector3(0, -2.2, 0));
}
function tramView(kind) {
  if (env.name !== 'snow') liftView();
  sim.driving = false; follow = false; ride = -1; rideTram = false;
  const v = env.tram.view(kind);
  if (kind === 'overview') { const k = portraitK(); camera.position.copy(v.target).addScaledVector(v.pos.clone().sub(v.target), k); }
  else camera.position.copy(v.pos);
  controls.target.copy(v.target);
  setFov(kind === 'control' ? 62 : 40); ctrlRoom = kind === 'control';
  controls.update();
}

// ---------------- crash / damage
const fwd = new THREE.Vector3();
function checkCollisions() {
  const S = car.spec;
  for (const ob of env.obstacles) {
    const dx = ob.x - sim.x, dz = ob.z - sim.z;
    const c = Math.cos(sim.heading), s = Math.sin(sim.heading);
    const lx = dx * c - dz * s, lz = dx * s + dz * c; // pole in car-local (x fwd, z right)
    if (Math.abs(lz) < S.halfWidth + ob.r && lx < S.frontX + S.bumperOut + ob.r && lx > S.rearX - ob.r) {
      const impact = Math.abs(sim.speed);
      if (impact < 0.5) { sim.speed = 0; continue; }
      const front = lx > 0;
      // push the car back out of the obstacle
      const pen = front ? (S.frontX + S.bumperOut + ob.r) - lx : lx - (S.rearX - ob.r);
      sim.x -= Math.cos(sim.heading) * pen * Math.sign(sim.speed);
      sim.z += Math.sin(sim.heading) * pen * Math.sign(sim.speed);
      onImpact(impact, front, lz, new THREE.Vector3(ob.x, 0.55, ob.z));
      sim.speed = -sim.speed * 0.15;
    }
  }
}
function onImpact(v, front, lz, worldPoint) {
  const S = car.spec;
  fwd.set(Math.cos(sim.heading), 0, -Math.sin(sim.heading));
  const dir = fwd.clone().multiplyScalar(front ? -1 : 1);
  const depth = Math.min(0.32, v * 0.035);
  const p = worldPoint.clone().addScaledVector(dir, -0.25); p.y = 0.6;
  dent(car.body, p, dir, 0.75, depth);
  health.Body = Math.max(0, Math.round(health.Body - v * 7));
  if (front) {
    health.Hood = Math.max(0, Math.round(health.Hood - v * 2.6));
    health.Bumper = Math.max(0, Math.round(health.Bumper - v * 14));
    if (health.Hood < 85) anim.targets.hood = Math.min(0.18, (100 - health.Hood) / 200); // hood pops ajar
  }
  const part = front ? car.parts.frontBumper : car.parts.rearBumper;
  if (health.Bumper <= 0 && part.parent && part.parent !== scene) {
    debris.push(detach(part, scene, fwd.clone().multiplyScalar(front ? v * 0.25 : -v * 0.25).add(new THREE.Vector3(0, 2.2, 0)), new THREE.Vector3(1.5, 2, 3)));
  }
  if (v > 7) { // wheel on the impact side comes off
    const name = (front ? 'F' : 'R') + (lz > 0 ? 'R' : 'L');
    const w = car.wheels.find((w) => w.name === name);
    if (w && !w.detached && !w.noDetach) {
      w.detached = true;
      const side = new THREE.Vector3(Math.sin(sim.heading), 0, Math.cos(sim.heading)).multiplyScalar(lz > 0 ? 1.4 : -1.4);
      debris.push(detach(w.steer, scene, side.add(fwd.clone().multiplyScalar(v * 0.35)).add(new THREE.Vector3(0, 2.5, 0)), new THREE.Vector3(0, 1.5, 6)));
      sim.limp = { name, front, side: lz > 0 ? 1 : -1 };
    }
  }
  for (let i = 0; i < 8; i++) dust.emit(worldPoint.clone().setY(0.2), 12, 2.5);
}

// ---------------- tags (Body 37% / Hood 78%)
const tagsEl = document.getElementById('tags');
function updateTags() {
  const show = health.Body < 100;
  tagsEl.innerHTML = '';
  if (!show) return;
  const S = car.spec;
  const items = [['Body', new THREE.Vector3(0, S.beltY + 0.1, S.halfWidth)], ['Hood', new THREE.Vector3(S.axleFrontX, S.hoodFrontY + 0.15, 0)]];
  for (const [k, local] of items) {
    const p = car.root.localToWorld(local.clone()).project(camera);
    if (p.z > 1) continue;
    const d = document.createElement('div'); d.className = 'tag';
    d.innerHTML = `${k} <b>${health[k]}%</b>`;
    d.style.left = ((p.x + 1) / 2) * innerWidth + 'px'; d.style.top = ((1 - p.y) / 2) * innerHeight + 'px';
    tagsEl.appendChild(d);
  }
}

// ---------------- simulation step (deterministic, callable from tests)
function step(dt) {
  // animate hinges
  if (sim.driving && !wingManual) anim.targets.wing = Math.abs(sim.speed) > 9 ? 1 : 0; // active aero: wing rises at speed
  for (const k of ['doors', 'hood', 'trunk', 'lift', 'steer', 'wing']) {
    const t = anim.targets[k], r = k === 'steer' ? 4 : 2.2;
    anim[k] += Math.sign(t - anim[k]) * Math.min(Math.abs(t - anim[k]), dt * r);
  }
  car.setDoor('L', anim.doors); car.setDoor('R', anim.doors); car.setHood(anim.hood); car.setTrunk(anim.trunk); car.setBodyLift(anim.lift); car.setSpoiler(anim.wing);

  if (sim.driving) {
    const throttle = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + (sim.auto || 0);
    const steerIn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
    const prev = sim.speed;
    sim.speed += throttle * 9 * dt - 9.8 * Math.sin(sim.slope || 0) * 0.55 * dt;
    if (keys.Space) sim.speed *= Math.pow(0.02, dt);
    sim.speed *= Math.pow(sim.limp ? 0.4 : 0.85, dt);
    sim.speed = Math.max(-6, Math.min(24, sim.speed));
    sim.steer += (steerIn * 0.55 - sim.steer) * Math.min(1, dt * 6);
    const S = car.spec, wb = S.axleFrontX - S.axleRearX;
    sim.heading += (sim.speed / wb) * Math.tan(sim.steer) * dt + (sim.limp ? sim.limp.side * 0.08 * sim.speed * dt : 0);
    sim.x += Math.cos(sim.heading) * sim.speed * dt;
    sim.z -= Math.sin(sim.heading) * sim.speed * dt;
    car.setSteer(sim.steer);
    car.roll(sim.speed * dt);
    // body pitch/roll springs from accel + lateral g
    const accel = (sim.speed - prev) / Math.max(dt, 1e-4);
    const lat = sim.speed * sim.speed * Math.tan(sim.steer) / wb;
    sim.pitchV += (-sim.pitch * 60 - sim.pitchV * 9 - accel * 0.004) * dt; sim.pitch += sim.pitchV * dt;
    sim.rollV += (-sim.roll * 60 - sim.rollV * 9 - lat * 0.004) * dt; sim.roll += sim.rollV * dt;
    car.body.rotation.z = sim.pitch; car.body.rotation.x = sim.roll;
    car.chassis.rotation.z = sim.pitch * 0.5; car.chassis.rotation.x = sim.roll * 0.5;
    checkCollisions();
    placeCar();
    if (sim.limp) { // drop the corner that lost its wheel
      car.root.rotation.z = (sim.limp.front ? -1 : 1) * 0.055; car.root.rotation.x = sim.limp.side * 0.05; car.root.position.y = groundAt(sim.x, sim.z) - 0.06; fitTrailer();
    }
    if (Math.abs(sim.speed) > 3) for (const w of car.wheels) if (!w.front && !w.detached) {
      const wp = w.steer.getWorldPosition(new THREE.Vector3());
      dust.emit(wp.setY(groundAt(wp.x, wp.z) + 0.1), car.spec.kind === 'snowmobile' ? 3 : 1, 0.8);
    }
  } else {
    car.setSteer(anim.steer);
  }
  if (env.update) env.update(dt);
  stepDebris(debris, dt, 0);
  dust.update(dt);
}

function chaseCam(dt) {
  const k = portraitK(), back = new THREE.Vector3(-Math.cos(sim.heading) * 7.5 * k, 3.0 * k, Math.sin(sim.heading) * 7.5 * k);
  const gy = groundAt(sim.x, sim.z);
  const want = new THREE.Vector3(sim.x, Math.max(gy, groundAt(sim.x + back.x, sim.z + back.z)), sim.z).add(back).add(new THREE.Vector3(Math.sin(sim.heading) * 3, 0, Math.cos(sim.heading) * 3));
  camera.position.lerp(want, 1 - Math.pow(0.02, dt));
  controls.target.lerp(new THREE.Vector3(sim.x, gy + 0.7, sim.z), 1 - Math.pow(0.001, dt));
}

// ---------------- UI
const bar = document.getElementById('bar');
const btn = (label, fn, toggle) => { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { const on = fn(); if (toggle) b.classList.toggle('on', !!on); }; bar.appendChild(b); return b; };
btn('Doors', () => (anim.targets.doors = anim.targets.doors ? 0 : 1), true);
btn('Hood', () => (anim.targets.hood = anim.targets.hood > 0.5 ? 0 : 1), true);
btn('Trunk', () => (anim.targets.trunk = anim.targets.trunk ? 0 : 1), true);
btn('Steer', () => (anim.targets.steer = anim.targets.steer ? 0 : 0.5), true);
btn('Wing', () => { wingManual = true; return (anim.targets.wing = anim.targets.wing ? 0 : 1); }, true);
btn('Chassis', () => (anim.targets.lift = anim.targets.lift ? 0 : 1), true);
const trailerBtn = btn('Trailer', () => { if (!car.setTrailer) return false; const on = !car.trailer; car.setTrailer(on); car.setTrunk(anim.trunk); car.setLights(lightsOn); return on; }, true);
let lightsOn = false; btn('Lights', () => { lightsOn = !lightsOn; car.setLights(lightsOn); return lightsOn; }, true);
const presets = [...Object.keys(PRESETS), ...Object.keys(SLED_PRESETS)]; let pi = 0;
btn('Next car', () => { pi = (pi + 1) % presets.length; makeCar(presets[pi]); document.getElementById('sub').textContent = presets[pi].toUpperCase(); });
btn('Studio', () => { setScene('studio'); sim.driving = false; follow = false; makeCar(presets[pi]); fitCam(5.4, 1.9, 5.2); });
btn('Desert · Drive', () => { setScene('desert'); makeCar(presets[pi]); sim.driving = true; follow = true; sim.x = -2; placeCar(); });
btn('Snow · Drive', () => { setScene('snow'); if (!SLED_PRESETS[presets[pi]]) pi = presets.indexOf('sled'); makeCar(presets[pi]); document.getElementById('sub').textContent = presets[pi].toUpperCase(); sim.driving = true; follow = true; sim.x = -4; placeCar(); });
btn('Ski lift', () => liftView());
btn('Ride lift', () => { // off → chairlift → tram cabin → off
  if (env.name !== 'snow') liftView();
  if (ride < 0) { ride = 1; rideTram = false; setFov(60); } else if (!rideTram) { rideTram = true; ride = 0; } else { ride = -1; rideTram = false; liftView(); }
  return ride >= 0;
}, true);
btn('Tram', () => tramView('overview'));
btn('Control room', () => { if (ctrlRoom) { liftView(); return false; } tramView('control'); return true; }, true);
btn('Crash test', () => crashDemo());
function liftView() {
  if (env.name !== 'snow') { setScene('snow'); makeCar(SLED_PRESETS[presets[pi]] ? presets[pi] : 'sled'); sim.x = 2; sim.z = 9; sim.heading = 0.6; placeCar(); }
  sim.driving = false; follow = false; ride = -1; rideTram = false; ctrlRoom = false; setFov(Q.has('fov') ? +Q.get('fov') : 35);
  const k = portraitK(); controls.target.set(14, 6, 17); camera.position.set(14 - 18 * k, 6 + 6 * k, 17 + 22 * k);
}

function crashDemo() {
  follow = false;
  setScene('desert'); makeCar(presets[pi]);
  sim.driving = true; sim.x = -14; sim.z = -0.45; sim.heading = 0; sim.speed = 14; sim.auto = 0.6; sim.limp = null;
  placeCar();
  controls.target.set(8, 0.6, 0); camera.position.set(8 + 6.5 * portraitK(), 0.6 + 2 * portraitK(), 8.5 * portraitK());
  setTimeout(() => (sim.auto = 0), 1400);
}

// ---------------- boot from query (used by screenshot script)
setScene(Q.get('scene') || 'studio');
pi = Math.max(0, presets.indexOf(Q.get('preset') || 'coupe70'));
makeCar(presets[pi]);
if (Q.get('sub')) document.getElementById('sub').textContent = Q.get('sub');
if (!Q.has('cam')) fitCam(5.4, 1.9, 5.2);
if (Q.has('cam')) { const c = Q.get('cam').split(',').map(Number); camera.position.set(c[0], c[1], c[2]); if (c.length > 3) controls.target.set(c[3], c[4], c[5]); }
if (Q.has('fov')) { camera.fov = +Q.get('fov'); camera.updateProjectionMatrix(); }
for (const k of ['doors', 'hood', 'trunk', 'lift', 'steer', 'wing']) if (Q.has(k)) anim[k] = anim.targets[k] = +Q.get(k);
if (Q.has('trailer') && car.setTrailer) { car.setTrailer(Q.get('trailer') !== '0'); car.setTrunk(anim.trunk); }
if (Q.has('lights')) { lightsOn = true; car.setLights(true); }
if (Q.has('drive')) { sim.driving = true; }
if (Q.has('sx')) { sim.x = +Q.get('sx'); sim.z = +(Q.get('sz') || 0); sim.heading = +(Q.get('sh') || 0); placeCar(); }
if (Q.has('liftview')) liftView();
if (Q.has('liftT') && env.lifts) for (const l of env.lifts) l.setOffset?.(+Q.get('liftT'));
if (Q.has('tramT') && env.tram) env.tram.setTime(+Q.get('tramT'));
if (Q.has('tramview')) { tramView(Q.get('tramview') || 'overview'); if (Q.has('fov')) setFov(+Q.get('fov')); }
if (Q.has('ride')) ride = +Q.get('ride');
if (Q.has('ridetram')) { rideTram = true; ride = +Q.get('ridetram'); }
if (Q.has('camG')) { // camera given as x, height-above-terrain, z (+ target the same way)
  const c = Q.get('camG').split(',').map(Number);
  camera.position.set(c[0], groundAt(c[0], c[2]) + c[1], c[2]); controls.target.set(c[3], groundAt(c[3], c[5]) + c[4], c[5]);
}

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 1 / 30);
  if (!window.__manual) step(dt);
  pad.classList.toggle('on', sim.driving && (matchMedia('(pointer: coarse)').matches || Q.has('pad')));
  if (ride >= 0 && env.lifts) rideCam();
  else if (sim.driving && (follow || Q.has('follow'))) chaseCam(dt);
  controls.update();
  if (env.sunOffset) { env.key.target.position.copy(controls.target); env.key.position.copy(controls.target).add(env.sunOffset); } // shadows follow the view
  renderer.render(scene, camera);
  updateTags();
  requestAnimationFrame(frame);
}
frame();
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// test hooks
window.app = {
  THREE, scene, camera, controls, get car() { return car; }, sim, anim, health, crashDemo, setScene, makeCar,
  get env() { return env; }, liftView, tramView, setRide(i) { ride = i; if (i >= 0) rideCam(); },
  simulate(seconds, dt = 1 / 60) { window.__manual = true; for (let t = 0; t < seconds; t += dt) step(dt); if (ride >= 0) rideCam(); controls.update(); if (env.sunOffset) { env.key.target.position.copy(controls.target); env.key.position.copy(controls.target).add(env.sunOffset); } renderer.render(scene, camera); updateTags(); },
  setCam(p, t) { camera.position.set(...p); controls.target.set(...t); controls.update(); },
};
window.__ready = true;
