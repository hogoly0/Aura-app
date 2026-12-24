// Andrássy út 63.: renderer, times of day, walking, doors, lift, panel.
import { THREE, M, LIGHT, PANE, Y, STREET, world, footing, hits, canStep, interactive, paneMesh, posterMesh, posterU, setRoom } from './kit.js';
import { airify, lampify, setAir, skyMat, skyU } from './air.js';
import { growFoliage } from '../../engine/foliage.js';
import { loadSurfaceTextures } from '../../engine/parts.js';
import { OrbitControls } from '../../../vendor/addons/OrbitControls.js';
import { makePost } from './post.js';
import { buildHouse, B, ROOMS, roomById, LIFT } from './house.js';
import { F } from './place.js';
import { furnishPent, GUESTS, TERRACE_LAMPS } from './pentf.js';
import { party } from './party.js';
import { buildCity } from './city.js';
import { buildHeroes1 } from './heroes1.js';
import { buildHeroes2 } from './heroes2.js';
import { buildKorond } from './korond.js';
import { buildStreet, spots, SIGNALS } from './street.js';
import { PARKED, signalLights, traffic } from './vehicles.js';
import { makeFleet } from './fleet.js';
import { pigeons, lifeSpots, NIGHT } from './life.js';
import { makePeople } from './people.js';
import { makeDrive } from './drive.js';
import { furnishShops } from './shops.js';
import { furnishFlats1 } from './flats1.js';
import { furnishFlats2 } from './flats2.js';

THREE.ShaderChunk.opaque_fragment = 'outgoingLight = clamp(outgoingLight, vec3(0.0), vec3(24.0));\n' + THREE.ShaderChunk.opaque_fragment;
const $ = (id) => document.getElementById(id), TOUCH = matchMedia('(pointer: coarse)').matches, Q = new URLSearchParams(location.search), STILL = Q.has('still'), ONLY = Q.get('only')?.split(','), want = (k) => !ONLY || ONLY.includes(k);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: STILL }); renderer.setPixelRatio(Math.min(devicePixelRatio, TOUCH ? 1.5 : 2)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NeutralToneMapping; $('app').appendChild(renderer.domElement);
await loadSurfaceTextures(renderer).catch((e) => console.warn('textures not loaded', e));
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(64, innerWidth / innerHeight, 0.05, 420);

// ------------------------------------------------------------------ build (?only=house,flats,city,korond,street,trees or house numbers limits it for quick pictures)
const L = {}, add = (k, b) => { const g = b.build(); if (b.set?.p.length) g.add(paneMesh(b.set)); L[k] = g; scene.add(g); return g; };
if (want('house')) { buildHouse(); for (const r of [furnishShops(), furnishFlats1(), furnishFlats2(), furnishPent()]) spots.push(...(r?.spots || [])); }
const house = (id) => want('city') || ONLY.includes(id); for (const b of [...buildCity((h) => house(h.id)), ...buildHeroes1(house), ...buildHeroes2(house)]) add(b.name, b);
{ const k = buildKorond((id) => house(id) || want('korond')); for (const b of k.batches) add(b.name, b); spots.push(...k.spots); }
let drive = null, MOV = null; let cars = null, lights = null, fleet = null, birds = null, people = null; if (want('street')) { for (const b of buildStreet()) add(b.name, b); spots.push(...lifeSpots); cars = traffic(scene); fleet = makeFleet(scene, [...PARKED, ...cars.ents], { touch: TOUCH, moving: (MOV = [...cars.cars]), trams: cars.trams }); people = makePeople(scene, { touch: TOUCH, party, guests: want('house') ? GUESTS : [] }); birds = pigeons(scene); drive = makeDrive({ scene, fleet, traffic: cars, people, moving: MOV, groups: L, camera, touch: TOUCH, shadows: () => { renderer.shadowMap.needsUpdate = true; } }); lights = signalLights(scene, SIGNALS); }
if (want('house')) { for (const [k, b] of Object.entries(B)) add('h' + k, b); for (const [k, b] of Object.entries(F)) add('f' + k, b); }
if (want('house')) scene.add(party.mesh());
const pictures = posterMesh(renderer); scene.add(pictures);
for (const d of interactive) { d.set(0); for (const q of d.objects || [d.object]) q.traverse((o) => { o.userData.act = d; }); }
const targets = interactive.flatMap((d) => d.objects || [d.object]);
const plants = growFoliage(spots.filter((s) => want('trees') || s.near).map((f, i) => ({ id: `p${i}`, x: f.x, y: f.y, z: f.z, rot: 0, spec: { foliage: [{ ...f, x: 0, y: 0, z: 0 }] } })), { touch: TOUCH, grass: false, contact: false }); scene.add(plants.root); lampify(plants.root);
// what cannot be seen is not drawn: plants of the house only from near, the far avenue not from the courtyard, furniture only of the storey one stands on
plants.kit.lodBias = TOUCH ? 0.6 : 1; for (const c of plants.kit.lodChunks || []) if (Math.abs(c.center.x) < 13 && c.center.z < 1.5 && c.center.z > -29) c.levels[c.levels.length - 1].dist = TOUCH ? 26 : 34;
const away = Object.values(L).filter((g) => { const b = new THREE.Box3().setFromObject(g); return b.min.x > 40 || b.max.x < -40; }), awayPlants = (plants.kit.lodChunks || []).filter((c) => Math.abs(c.center.x) > 40);
let seen = ''; function cull(p) { const far = Math.hypot(p.x, p.z) > (TOUCH ? 32 : 46), out = view !== 'walk', back = !out && !far && Math.abs(p.x) < 12.6 && p.z < -6.7 && p.z > -28 && p.y < 13.4, r = !out && !far && !ride && ROOMS.find((q) => q.lvl >= 0 && p.x > q.r[0] && p.x < q.r[2] && p.z > q.r[1] && p.z < q.r[3] && p.y > q.y0 && p.y < q.y1), one = !out && !far && p.y > 13.4 && p.z < 0 && p.z > -12 && Math.abs(p.x) < 12.6 && r?.id !== 'stair' ? 3 : r && r.id !== 'stair' && r.id !== 'gate' ? r.lvl : -1;
  for (let l = 0; l < 4; l++) if (L['f' + l]) L['f' + l].visible = !far && (one < 0 || one === l); for (const g of away) g.visible = !back; if (back) for (const c of awayPlants) for (const l of c.levels) for (const m of l.meshes) m.visible = false;
  const s = `${far}${back}${one}`; if (s !== seen) { seen = s; renderer.shadowMap.needsUpdate = true; } }

// contact shadows under the furniture
{ const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, side: THREE.DoubleSide, vertexShader: 'attribute vec2 aLoc; attribute vec2 aHalf; varying vec2 vL; varying vec2 vH; void main(){ vL = aLoc; vH = aHalf; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vL; varying vec2 vH; void main(){ vec2 q = abs(vL) - vH + 0.06; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.06; gl_FragColor = vec4(0.0, 0.0, 0.0, 0.5 * (1.0 - smoothstep(-0.08, 0.16, d))); }' }), rugs = world.items.filter((i) => i.rug);
  for (const l of [0, 1, 2, 3]) { const pos = [], loc = [], half = []; for (const i of world.items) { if (i.lvl !== l || i.rug || i.on || i.y0 > Y[l] + 0.12) continue; const c = Math.cos(i.rot), s = Math.sin(i.rot), hx = i.w / 2 + 0.16, hz = i.d / 2 + 0.16, rg = rugs.some((r) => r.lvl === l && Math.abs(i.x - r.x) < 2.2 && Math.abs(i.z - r.z) < 2.2), y = Y[l] + (rg ? 0.0185 : 0.005); for (const [x, z] of [[-hx, -hz], [-hx, hz], [hx, hz], [-hx, -hz], [hx, hz], [hx, -hz]]) { pos.push(i.x + x * c + z * s, y, i.z - x * s + z * c); loc.push(x, z); half.push(i.w / 2, i.d / 2); } }
    if (!pos.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aLoc', new THREE.Float32BufferAttribute(loc, 2)); g.setAttribute('aHalf', new THREE.Float32BufferAttribute(half, 2)); const m = new THREE.Mesh(g, mat); m.renderOrder = 1; m.raycast = () => {}; (L['f' + l] || scene).add(m); } }

const post = TOUCH || Q.has('nopost') ? null : makePost(renderer, scene, camera); post?.size(); let drawn = renderer.info.render;
// ------------------------------------------------------------------ sky, sun, times of day
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 20), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; sky.raycast = () => {}; scene.add(sky); scene.fog = new THREE.Fog('#888888', 1, 2); airify(scene);
const pmrem = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), skyMat)); const envFloor = new THREE.Mesh(new THREE.CircleGeometry(49, 24), new THREE.MeshBasicMaterial()); envFloor.rotation.x = -Math.PI / 2; envFloor.position.y = -1; envScene.add(envFloor);
const sun = new THREE.DirectionalLight('#fff', 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(TOUCH ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -58, right: 58, top: 58, bottom: -58, near: 1, far: 260 }); sun.shadow.normalBias = 0.05; sun.shadow.bias = -0.0005; sun.shadow.radius = 2.2; scene.add(sun, sun.target);
export const T = {
  day: { air: { dir: [-0.42, 0.72, 0.72], I: 12, tint: '#fff4e2', base: ['#1d3a63', '#48688c'], disc: ['#fff4dd', 30], haze: 0.0021, night: 0, cloud: [0.56, '#ffffff', '#7f92ad', 1.25] }, sun: '#fff0da', sunI: 3.7, floor: '#8a857a', env: 0.92, inEnv: 0.42, exp: 0.98, room: 0.34, amb: 0.2, glow: 0.35, lamp: 0, post: [1, 0.06, 1.05] },
  gold: { air: { dir: [-0.8, 0.27, -0.42], I: 13, tint: '#ffcf98', base: ['#2c3f6b', '#a86f55'], disc: ['#ffd08a', 34], haze: 0.0034, night: 0, cloud: [0.6, '#ffc890', '#7a6480', 1.25] }, sun: '#ffab5e', sunI: 5.2, floor: '#7a6a58', env: 0.85, inEnv: 0.36, exp: 1.12, room: 0.7, amb: 0.17, glow: 1.0, lamp: 0.25, post: [1, 0.1, 1.08] },
  night: { air: { dir: [0.5, 0.6, 0.45], I: 0.12, tint: '#9fb8ff', base: ['#0a1226', '#2a2c40'], disc: ['#dfe8ff', 2.4], haze: 0.0036, night: 1, cloud: [0.5, '#39425c', '#141a2c', 0.8], lampGlow: 0.0065 }, sun: '#8fa8dd', sunI: 0.3, floor: '#1a1a20', env: 0.85, inEnv: 0.2, exp: 1.25, room: 1, amb: 0.12, glow: 1.9, lamp: 1, post: [1, 0.2, 1.0] },
};
let time = 'day'; const env = {}, col = new THREE.Color();
function setTime(t) {
  time = t; const q = T[t]; setAir(q.air); sun.color.set(q.sun); sun.intensity = q.sunI; envFloor.material.color.set(q.floor); if (!env[t]) env[t] = pmrem.fromScene(envScene, 0, 0.1, 100).texture; scene.environment = env[t]; scene.environmentIntensity = q.env; renderer.toneMappingExposure = q.exp; LIGHT.uInEnv.value = q.inEnv; post?.U.K.value.set(...q.post); PANE.uNight.value = t === 'night' ? 1 : t === 'gold' ? 0.35 : 0; posterU.uGlow.value = t === 'night' ? 1 : 0.15;
  col.set('#ffd3a0'); LIGHT.uLampC.value.set(col.r, col.g, col.b).multiplyScalar(4.4 * q.lamp); M.glow.emissiveIntensity = q.glow; M.night.emissiveIntensity = t === 'night' ? 2 : 0.05;
  ROOMS.forEach((r, i) => { if (r.id === 'c3party') party.room = { i, r, q }; const rows = [[r.r[0], r.y0 - 0.02, r.r[1]], [r.r[2], r.y1 + 0.02, r.r[3]], [q.amb * 1.05, q.amb, q.amb * 0.92]]; for (let k = 0; k < 4; k++) { const l = r.lamps[k]; if (!l) { rows.push([0, 0, 0], [0, 0, 0]); continue; } col.set(l[4]); const s = l[3] * (r.id === 'stair' || r.id === 'gate' ? Math.max(q.room, 0.6) : q.room); rows.push([l[0], r.y0 + l[1], l[2]], [col.r * s, col.g * s, col.b * s]); } setRoom(i, rows); });
  party.time(t); if (t !== 'night') LIGHT.uON.value = 0;
  cars?.night(t !== 'day'); if (fleet) { fleet.lights(t === 'night' ? 1 : t === 'gold' ? 0.5 : 0); const d = q.air.dir; fleet.sun = [-d[0] / d[1], 0, -d[2] / d[1]]; fleet.dark = t === 'day' ? 0.42 : t === 'gold' ? 0.3 : 0; people.sun = fleet.sun; people.dark = t === 'day' ? 0.4 : 0; }
  document.querySelectorAll('[data-time]').forEach((b) => b.classList.toggle('on', b.dataset.time === t)); aim(true);
}
let sx = 1e9; function aim(force) { const x = Math.round(camera.position.x / 14) * 14; if (x === sx && !force) return; sx = x; sun.target.position.set(x, 0, 20); sun.position.set(...T[time].air.dir).normalize().multiplyScalar(130).add(sun.target.position); sun.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; }

// ------------------------------------------------------------------ walking
const EYE = 1.6, me = { x: 0, z: 3, yaw: 0, ok: false }; let feet = 0, ride = null, view = 'walk', still = false;
// the ten outdoor lamps nearest to the eye shine; the last ones fade, so none switches on in sight
const YARD = [[0, 3.4, -18, '#ffcf92', 1.5], [-5.5, 3.2, -12.6, '#ffcf92', 1], [5.5, 3.2, -23.4, '#ffcf92', 1]], LAMPS = [...YARD, ...NIGHT, ...TERRACE_LAMPS]; function nightLamps(p) { if (time !== 'night') return; const near = LAMPS.map((l) => [Math.hypot(l[0] - p.x, l[2] - p.z, Math.abs(l[1] - p.y) > 6 ? 40 : 0), l]).sort((a, b) => a[0] - b[0]), cut = near[10]?.[0] ?? 1e9, n = Math.min(10, near.length); LIGHT.uON.value = n; for (let i = 0; i < n; i++) { const [d, l] = near[i], k = l[4] * Math.min(1, Math.max(0, (cut - d) / Math.min(8, cut * 0.3))); col.set(l[3]); LIGHT.uOP.value[i].set(l[0], l[1], l[2]); LIGHT.uOC.value[i].set(col.r, col.g, col.b).multiplyScalar(k); } }
function place(x, z, y, yaw = 0, pitch = 0) { if (drive?.on) { drive.park(); me.hx = undefined; rideUi(); } feet = footing(x, z, y, 0.6, 1.2) ?? y; me.x = x; me.z = z; me.yaw = yaw; camera.position.set(x, feet + EYE, z); camera.rotation.set(pitch, yaw, 0, 'YXZ'); }
const OUT = { terr: ['Penthouse, tetőterasz', -1.6, -3.1, 2.0, 13.95], street: ['Andrássy út, a 63. előtt', 0, 4.4, 0], avenue: ['Fasor', -54.4, 13.1, -Math.PI / 2], front: ['A házzal szemben', 2, 27, 0], yard: ['Udvar', 0, -13.6, 0], gang1: ['Körfolyosó, I. emelet', -6.4, -17, -Math.PI / 2, 4.8], gang2: ['Körfolyosó, II. emelet', 6.4, -17, Math.PI / 2, 9], metro: ['Vörösmarty utca, földalatti', 32, 13.4, Math.PI / 2], terror: ['Terror Háza', -42, 29, Math.PI], liszt: ['Régi Zeneakadémia', 48.8, 12.6, -0.8], mukepzo: ['Képzőművészeti Egyetem', 84, 15.4, 0], mav: ['MÁV-székház', 116, 15.4, 0], kolibri: ['Kolibri Színház', 126, 29.9, Math.PI], korond: ['Kodály körönd', 200, 12, -2.2], okt: ['Oktogon', -100, 18, 0.83] };
function go(id) { still = false; const S = OUT[id], r = roomById[id]; if (S) place(S[1], S[2], S[4] || 0, S[3]); else place(r.at[0], r.at[1], r.y0, r.at[2]); aim(); }
function walk(mx, mz) { let y = canStep(me.x + mx, me.z + mz, feet); if (y !== null) { me.x += mx; me.z += mz; feet = y; return; } y = canStep(me.x + mx, me.z, feet); if (y !== null && mx) { me.x += mx; feet = y; return; } y = canStep(me.x, me.z + mz, feet); if (y !== null && mz) { me.z += mz; feet = y; return; }
  if (hits(me.x, me.z, feet)) for (let a = 0; a < 6.28; a += 0.5) { const q = canStep(me.x + Math.cos(a) * 0.12, me.z + Math.sin(a) * 0.12, feet); if (q !== null) { me.x += Math.cos(a) * 0.12; me.z += Math.sin(a) * 0.12; feet = q; break; } } }
const keys = {}, joy = { id: null, x: 0, y: 0 }, look = { id: null, x: 0, y: 0, m: 0 }, cv = renderer.domElement;
addEventListener('keydown', (e) => { if (e.target.tagName === 'SELECT') return; keys[e.code] = true; if (!e.repeat && e.code === 'KeyC' && drive?.on) drive.toggle(); if (!e.repeat && e.code === 'KeyE' && drive?.on) drive.leave(); else if (!e.repeat && e.code === 'KeyE' && view === 'walk') use(pick(new THREE.Vector2())); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); }); addEventListener('keyup', (e) => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
cv.addEventListener('pointerdown', (e) => { document.activeElement?.blur?.(); if (look.id !== null) return; Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0 }); if (view === 'walk') try { cv.setPointerCapture(e.pointerId); } catch { /* optional */ } });
cv.addEventListener('pointermove', (e) => { if (e.pointerId !== look.id) return; const dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; look.m += Math.abs(dx) + Math.abs(dy); if (view !== 'walk') return; const k = TOUCH ? 0.0055 : 0.0038; if (drive?.on) return drive.look(-dx * k, -dy * k); camera.rotation.set(Math.max(-1.4, Math.min(1.4, camera.rotation.x - dy * k)), camera.rotation.y - dx * k, 0, 'YXZ'); me.yaw = camera.rotation.y; });
const up = (e) => { if (e.pointerId !== look.id) return; look.id = null; if (e.type === 'pointerup' && look.m < 8) use(pick(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2))); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
const J = $('joy'), jm = (e) => { if (e.pointerId !== joy.id) return; const r = J.getBoundingClientRect(), x = (e.clientX - r.left - 60) / 46, y = (e.clientY - r.top - 60) / 46, l = Math.max(1, Math.hypot(x, y)); joy.x = x / l; joy.y = y / l; $('knob').style.transform = `translate(${joy.x * 34}px, ${joy.y * 34}px)`; }; J.addEventListener('pointerdown', (e) => { joy.id = e.pointerId; J.setPointerCapture(e.pointerId); jm(e); }); J.addEventListener('pointermove', jm); const ju = (e) => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; $('knob').style.transform = ''; }; J.addEventListener('pointerup', ju); J.addEventListener('pointercancel', ju);
const ray = new THREE.Raycaster();
/** a second look 1.5 % to the side: the exact middle of a double door is the gap between its leaves */
function pick(ndc) { const a = pickAt(ndc) || pickAt(new THREE.Vector2(ndc.x + 0.03, ndc.y)); if (a || view !== 'walk' || !drive || drive.on) return a; ray.setFromCamera(ndc, camera); return drive.pick(ray.ray, feet); }
function pickAt(ndc) { ray.setFromCamera(ndc, camera); ray.far = view === 'walk' ? 2.8 : 80; const near = [...targets, L.h0, L.h1, L.h2, L.h3, L.hout, L.hyard].filter(Boolean); for (const h of ray.intersectObjects(near, true)) { if (h.object.material.transparent && !h.object.userData.act) continue; let o = h.object; while (o && !o.userData.act) o = o.parent; return o?.userData.act || null; } return null; }
const VERB = (d) => (d.kind === 'lift' ? ['fel az I. emeletre', 'fel a II. emeletre', 'fel a penthouse-ba', 'le a földszintre'][d.floor] : d.verb || (d.target > 0.5 ? 'becsukom' : 'kinyitom'));
function use(d) { if (!d || ride || drive?.on) return; if (d.kind === 'ride') { drive.start(d.q); still = false; return rideUi(); } if (d.kind === 'lift' && view === 'walk') return liftRide(d); d.toggle(); }
function rideUi() { const o = drive.on; $('drive').style.display = o ? 'flex' : 'none'; $('cross').style.display = o ? 'none' : 'block'; $('camv').style.display = o?.kind === 'car' ? '' : 'none'; if (o) $('hint').style.display = 'none'; } $('out').onclick = () => drive.leave(); $('camv').onclick = () => drive.toggle();
/** at the wheel: joystick up / down = throttle / brake and reverse, sideways = steering */
function driving(raw) { const f = (...k) => (k.some((q) => keys[q]) ? 1 : 0), inp = { thr: f('KeyW', 'ArrowUp') - f('KeyS', 'ArrowDown') - joy.y, turn: f('KeyD', 'ArrowRight') - f('KeyA', 'ArrowLeft') + joy.x * Math.abs(joy.x), hand: !!keys.Space }; let end = null; const n = Math.ceil(raw / 0.04); for (let i = 0; i < n && !end; i++) end = drive.step(raw / n, inp); const q = drive.on; me.x = q.x; me.z = q.z; feet = q.y; Object.assign(me, drive.extent()); $('kmh').textContent = `${Math.round(Math.abs(q.v) * 3.6)} km/h`;
  if (end) { const a = camera.rotation.y, p = drive.exit(); me.hx = undefined; rideUi(); place(p.x, p.z, p.y, a); } }
// the lift comes to the floor, takes the visitor in and carries them one storey up (from the top: down to the ground)
function liftRide(d) { const to = (d.floor + 1) % Y.length; ride = { t: 0, from: d.floor, to, p: camera.position.clone(), c0: LIFT.cab.position.y, a: interactive.find((q) => q.id === `lift${d.floor}`), b: interactive.find((q) => q.id === `lift${to}`) }; }
function rideStep(dt) { const r = ride, yA = Y[r.from], yB = Y[r.to], zi = LIFT.z + 0.1, zo = -10.85, call = Math.abs(r.c0 - yA) / 2.2, go2 = Math.abs(yB - yA) / 1.3, s = (a, l) => { const u = Math.min(1, Math.max(0, (r.t - a) / l)); return u * u * (3 - 2 * u); }; r.t += dt; const t1 = call + 0.1, t2 = t1 + 0.7, t3 = t2 + 1.0, t4 = t3 + 0.6, t5 = t4 + go2, t6 = t5 + 0.7, t7 = t6 + 1.0;
  const cy = r.t < t4 ? r.c0 + (yA - r.c0) * s(0, Math.max(call, 0.01)) : yA + (yB - yA) * s(t4, go2); LIFT.cab.position.y = cy; r.a.set(s(t1, 0.7) - s(t3, 0.6)); if (r.b !== r.a) r.b.set(s(t5, 0.7) - s(t7, 0.5)); const inn = s(t2, 1.0), outt = s(t6, 1.0), base = r.t < t4 ? yA : cy; camera.position.set(r.p.x + (LIFT.x - r.p.x) * Math.max(inn, s(0, 0.6)), base + EYE, outt > 0 ? zi + (zo - zi) * outt : r.p.z + (zi - r.p.z) * inn); const yaw = r.t < t3 ? Math.PI : Math.PI * (1 - s(t3, 1.2)); if (r.t > 0.3) camera.rotation.set(0, yaw, 0, 'YXZ');
  if (r.t > t7 + 0.5) { LIFT.floor = r.to; ride = null; place(LIFT.x, zo, yB, 0); } }
// ------------------------------------------------------------------ orbit view
const orbit = new OrbitControls(camera, cv); orbit.enabled = false; orbit.maxPolarAngle = 1.5; orbit.minDistance = 6; orbit.maxDistance = 140;
function setView(v) { if (drive?.on) { const p = drive.exit(); me.x = p.x; me.z = p.z; feet = p.y; me.hx = undefined; rideUi(); } view = v; orbit.enabled = v !== 'walk'; camera.fov = v === 'walk' ? (innerWidth < innerHeight ? 74 : 64) : 45; if (v === 'walk') place(me.x, me.z, feet, me.yaw); else { camera.position.set(-24, 22, 42); orbit.target.set(0, 5, 0); orbit.update(); } camera.updateProjectionMatrix(); $('cross').style.display = v === 'walk' ? 'block' : 'none'; $('joy').style.display = v === 'walk' && TOUCH ? 'block' : 'none'; document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === v)); if (TOUCH && v === 'walk') panel(true); aim(true); }
function panel(min) { $('panel').classList.toggle('min', min); $('tgl').textContent = min ? 'Menü' : 'Kevesebb'; $('tgl').setAttribute('aria-expanded', String(!min)); } $('tgl').onclick = () => panel(!$('panel').classList.contains('min')); $('hint').onclick = () => use(pick(new THREE.Vector2()));
document.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => setView(b.dataset.view))); document.querySelectorAll('[data-time]').forEach((b) => (b.onclick = () => setTime(b.dataset.time)));
{ const grp = (label, list) => { const g = document.createElement('optgroup'); g.label = label; for (const [v, t] of list) g.append(new Option(t, v)); $('room').append(g); }; grp('Utca és udvar', Object.entries(OUT).map(([k, v]) => [k, v[0]])); ['Földszint', 'I. emelet', 'II. emelet', 'Penthouse a tetőn'].forEach((n, l) => grp(n, ROOMS.filter((r) => r.lvl === l && !r.hide).map((r) => [r.id, r.name]))); }
$('room').onchange = (e) => { const v = e.target.value; if (!v) return; if (view !== 'walk') setView('walk'); go(v); e.target.value = ''; e.target.blur(); }; if (TOUCH) $('help').textContent = 'Húzással nézel körül, a bal alsó karral mész és vezetsz. Koppints az ajtókra, a liftre és a parkoló járművekre.';
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); post?.size(); });

// ------------------------------------------------------------------ loop
// slow device: fewer pixels, step by step, until it runs smoothly
let pr = renderer.getPixelRatio(), fN = -40, fT = 0; const prMin = Math.min(pr, 0.7); function pace(raw) { if (STILL || document.hidden || raw > 0.2) return; if (++fN <= 0) return; fT += raw; if (fN < 45) return; if (fT / fN > 1 / 34 && pr > prMin) { pr = Math.max(prMin, pr * 0.84); renderer.setPixelRatio(pr); post?.size(); fN = -15; } else fN = 0; fT = 0; }
const clock = new THREE.Timer(); let el = 0, hintT = 0;
function tick() {
  clock.update(); const raw = Math.min(clock.getDelta(), 0.25); el += raw; let moving = false; for (const d of interactive) if (d.kind !== 'lift' && Math.abs(d.open - d.target) > 1e-4) { const s = raw * 1.7; d.set(d.open < d.target ? Math.min(d.target, d.open + s) : Math.max(d.target, d.open - s)); moving = true; } if (moving) renderer.shadowMap.needsUpdate = true;
  if (view === 'walk') { if (ride) rideStep(raw); else if (drive?.on) driving(raw); else move(raw); } else orbit.update(); aim();
  const p = camera.position; plants.update(el, camera, sun); cull(p); pace(raw); sky.position.copy(p); if (cars) { cars.update(raw, el, me); lights(el); birds.update(raw, el, me); nightLamps(p); people.update(raw, el, me, camera, seen.includes('falsetrue')); fleet.update(camera, seen.includes('falsetrue'), renderer.shadowMap.needsUpdate); }
  if ((hintT -= raw) < 0) { hintT = 0.12; const d = view === 'walk' && !ride && !drive?.on ? pick(new THREE.Vector2()) : null, h = $('hint'); h.style.display = d ? 'block' : 'none'; if (d) h.textContent = `${d.name[0].toUpperCase() + d.name.slice(1)}: ${VERB(d)}${TOUCH ? '' : ' (E)'}`; }
  party.update(raw, el, p); skyU.uTime.value = el; if (post) drawn = post.render(Q.has('novol') ? null : { sun, mode: time, cars: MOV }); else renderer.render(scene, camera);
}
function move(raw) { let r = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x, w = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y; const l = Math.hypot(r, w); if (l > 0.12) { still = false; const v = (keys.ShiftLeft || keys.ShiftRight || (joy.id !== null && l > 0.97) ? 5 : 2.1) * Math.min(1, l) * raw, s = Math.sin(camera.rotation.y), c = Math.cos(camera.rotation.y); r /= l; w /= l; const dx = (r * c - w * s) * v, dz = (-r * s - w * c) * v, n = Math.ceil(v / 0.05); for (let i = 0; i < n; i++) walk(dx / n, dz / n); }
  if (!still) { const p = camera.position, y = feet + EYE; p.x = me.x; p.z = me.z; p.y = Math.abs(y - p.y) > 1.2 ? y : p.y + (y - p.y) * Math.min(1, raw * 11); } }
setTime(Q.get('t') || 'day'); setView('walk'); go('street');
/** look(eye, target): free camera for pictures */
const lookAt = (p, a) => { still = true; view = 'walk'; camera.position.set(...p); camera.rotation.order = 'YXZ'; camera.lookAt(...a); aim(); };
window.__world = { ready: true, party, drive, setTime, setView, go, place, look: lookAt, use, interactive, me, world, camera, orbit, renderer, scene, L, T, ROOMS, traffic: cars, birds, fleet, people, get feet() { return feet; }, get riding() { return !!ride; }, doors(v = 1) { for (const d of interactive) if (d.kind === 'door') { d.target = v; d.set(v); } renderer.shadowMap.needsUpdate = true; }, frame: tick, pick: () => pick(new THREE.Vector2()), info: () => (post ? drawn : renderer.info.render) };
$('load').remove(); renderer.setAnimationLoop(tick);
