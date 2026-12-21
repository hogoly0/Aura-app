// Example scene for templates/artifact-template.html. The kit is a classic script: everything lives on global VK.
// Build:  python3 scripts/make-artifact.py templates/example-scene.js out.html --title "Garage"
const { THREE, OrbitControls, createVehicle, createSnowmobile, PRESETS, SLED_PRESETS, setupRenderer, buildStudio, buildSnow } = VK;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
setupRenderer(renderer);                       // tone mapping, shadows, sRGB
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 600);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.49;
const fit = (d = 1) => { const k = camera.aspect < 1 ? Math.min(2.2, 1.15 / camera.aspect) : 1; camera.position.set(5.4 * d * k, 2 * d * k, 5.6 * d * k); controls.target.set(0, 0.6, 0); };

let env = buildStudio(scene);                  // or buildDesert(scene) / buildSnow(scene)
const names = [...Object.keys(PRESETS), ...Object.keys(SLED_PRESETS)];
let idx = 0, model = null;
const state = { doors: 0, hood: 0, trunk: 0, steer: 0, lights: false, spin: true, plate: 'ABC-123' };

function make(name) {
  if (model) scene.remove(model.root);
  model = SLED_PRESETS[name] ? createSnowmobile(name) : createVehicle(name);
  scene.add(model.root);
  document.getElementById('title').textContent = name.toUpperCase();
  model.setLights?.(state.lights);
  model.setPlate?.(state.plate);
}
make(names[idx]); fit();

const ui = document.getElementById('ui');
const btn = (label, fn, toggle) => { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { const on = fn(); if (toggle) b.classList.toggle('on', !!on); }; ui.append(b); return b; };
btn('◀', () => make(names[idx = (idx + names.length - 1) % names.length]));
btn('▶', () => make(names[idx = (idx + 1) % names.length]));
btn('Doors', () => (state.doors = state.doors ? 0 : 1), true);
btn('Hood', () => (state.hood = state.hood ? 0 : 1), true);
btn('Trunk', () => (state.trunk = state.trunk ? 0 : 1), true);
btn('Steer', () => (state.steer = state.steer ? 0 : 0.5), true);
btn('Lights', () => { state.lights = !state.lights; model.setLights?.(state.lights); return state.lights; }, true);
btn('Trailer', () => { if (!model.setTrailer) return false; model.setTrailer(!model.trailer); return model.trailer; }, true);
{ // number plate text, front and rear
  const i = document.createElement('input'); i.value = state.plate; i.ariaLabel = 'Number plate text'; i.style.cssText = 'pointer-events:auto;width:7.5em;font:700 16px Arial;text-align:center;border-radius:6px;border:2px solid #15171a';
  i.oninput = () => { if (i.value.length > 10) i.value = i.value.slice(0, 10); state.plate = i.value; model.setPlate?.(state.plate); }; i.onchange = () => { i.value = model.plate ?? i.value; }; ui.append(i);
}
btn('Turntable', () => (state.spin = !state.spin), true);

// smooth the toggles so parts swing instead of snapping
const cur = { doors: 0, hood: 0, trunk: 0, steer: 0 };
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  for (const k in cur) cur[k] += (state[k] - cur[k]) * Math.min(1, dt * 4);
  model.setDoor?.('L', cur.doors); model.setDoor?.('R', cur.doors);
  model.setHood?.(cur.hood); model.setTrunk?.(cur.trunk); model.setSteer?.(cur.steer);
  if (state.spin) model.root.rotation.y += dt * 0.25;
  env.update?.(dt);
  controls.update();
  renderer.render(scene, camera);
});
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
