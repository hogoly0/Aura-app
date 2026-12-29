// Andrássy út 63.: renderer, times of day, walking, doors, lift, panel.
import { THREE, M, LIGHT, PANE, Y, STREET, world, footing, hits, canStep, interactive, paneMesh, posterMesh, posterU, setRoom } from './kit.js';
import { airify, lampify, setAir, skyMat, skyU } from './air.js';
import { growFoliage } from '../../engine/foliage.js';
import { loadSurfaceTextures } from '../../engine/parts.js';
import { OrbitControls } from '../../../vendor/addons/OrbitControls.js';
import { makePost } from './post.js';
import { pack, packed, tidy, uploadOnce } from './pack.js';
import { plantGrass } from './grass.js';
import { buildHouse, B, ROOMS, roomById } from './house.js';
import { lift, NAMES, SHORT } from './lift.js';
import { F } from './place.js';
import { furnishPent, GUESTS, TERRACE_LAMPS } from './pentf.js';
import { party } from './party.js';
import { furnishVilla } from './villaf.js';
import { HOMES } from './homes.js';
import { OUT61 } from './h61.js';
import { OUT64 } from './h64.js';
import { OUT62 } from './h62.js';
import { furnish62 } from './h62f.js';
import { OUT66 } from './h66.js';
import { furnish66 } from './h66f.js';
import { OUT59 } from './h59.js';
import { OUT68 } from './h68.js';
import { furnish59 } from './h59f.js';
import { furnish68 } from './h68f.js';
import { lift66 } from './h66l.js';
import { signs66 } from './h66s.js';
import { OUT70 } from './h70.js';
import { furnish70 } from './h70f.js';
import { OUT52 } from './h52.js';
import { OUT58 } from './h58.js';
import { furnish52 } from './h52f.js';
import { furnish58 } from './h58f.js';
import { lift52 } from './h52l.js';
import { signs52 } from './h52s.js';
import { signs39 } from './h39s.js';
import { furnish39 } from './h39f.js';
import { OUT39 } from './h39.js';
import { furnish61 } from './h61f.js';
import { furnish64 } from './h64f.js';
import { ACTS } from './acts.js';
import { furnishActs } from './actsf.js';
import { dimRoom } from './acts-base.js';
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
import { makeValet } from './valet.js';
import { TAXI, makeTaxi } from './taxi.js';
import { makeMap } from './map.js';
import { makeLook } from './look.js';
import { placeQuests, makeQuests } from './quests.js';
import { furnishShops } from './shops.js';
import { furnishFlats1 } from './flats1.js';
import { furnishFlats2 } from './flats2.js';

THREE.ShaderChunk.opaque_fragment = 'outgoingLight = clamp(outgoingLight, vec3(0.0), vec3(24.0));\n' + THREE.ShaderChunk.opaque_fragment;
const $ = (id) => document.getElementById(id), TOUCH = matchMedia('(pointer: coarse)').matches, Q = new URLSearchParams(location.search), STILL = Q.has('still'), ONLY = Q.get('only')?.split(','), want = (k) => !ONLY || ONLY.includes(k);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: STILL }); renderer.setPixelRatio(Math.min(devicePixelRatio, TOUCH ? 1.5 : 2)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NeutralToneMapping; $('app').appendChild(renderer.domElement);
await loadSurfaceTextures(renderer).catch((e) => console.warn('textures not loaded', e));
if (TOUCH && document.readyState !== 'complete') await new Promise((r) => { addEventListener('load', r, { once: true }); setTimeout(r, 3000); }); // the page counts as loaded before the long work starts
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(64, innerWidth / innerHeight, 0.05, 420);

// ------------------------------------------------------------------ build (?only=house,flats,city,korond,street,trees or house numbers limits it for quick pictures)
const L = {}, add = (k, b) => { const g = b.build(); if (b.set?.p.length) g.add(paneMesh(b.set)); L[k] = g; scene.add(g); return g; };
const rest = () => TOUCH && new Promise((r) => setTimeout(r, 30)); // phones: a breath between the big steps, so what is no longer needed can go
// phones: storeys the acts (actsf.js) never change are packed as soon as they are furnished, the others after them
const EARLY = new Set(['a0', 'a1', 'a2', 'a3', 'b0', 'b1', 'b2', 'b3', 'd1', 'd2', 'd3', 'f1', 'g0', 'g1', 'n0', 'r0', 'r1', 'r2', 'r3', 'x1']), stowed = new Map(), moves = () => new Set(interactive.flatMap((d) => d.objects || [d.object]).filter(Boolean));
async function stow(keys) { const mv = moves(); for (const k of keys) { const b = F[k]; if (stowed.has(k) || !Object.values(b.g).some((q) => q.n)) continue; const g = add('f' + k, b); stowed.set(k, b.objects.length); g.traverse((o) => { if (mv.has(o)) o.userData.act = {}; }); await pack(g); } }
if (want('house')) { buildHouse(); const grown = []; for (const f of [furnishShops, furnishFlats1, furnishFlats2, furnishPent, furnishVilla, furnish61, furnish62, furnish64, furnish66, furnish59, furnish68, furnish70, furnish52, furnish58, furnish39, furnishActs]) { grown.push(f()?.spots || []); if (TOUCH && f !== furnishActs) { await stow(EARLY); await rest(); } } for (const g of grown) spots.push(...g); /* only now: some lists are shared and still grow */ if (want('street')) placeQuests(); }
if (want('house')) { if (TOUCH) await stow(Object.keys(F)); for (const [k, b] of Object.entries(F)) if (!stowed.has(k)) add('f' + k, b); else if (b.objects.length > stowed.get(k)) L['f' + k].add(...b.objects.slice(stowed.get(k))); for (const [k, b] of Object.entries(B)) add('h' + k, b); await rest(); }
const house = (id) => want('city') || ONLY.includes(id); for (const b of [...buildCity((h) => house(h.id)), ...buildHeroes1(house), ...buildHeroes2(house)]) add(b.name, b);
{ const k = buildKorond((id) => house(id) || want('korond')); for (const b of k.batches) add(b.name, b); spots.push(...k.spots); }
await rest(); let drive = null, MOV = null; let cars = null, lights = null, fleet = null, birds = null, people = null; if (want('street')) { for (const b of buildStreet()) add(b.name, b); spots.push(...lifeSpots); cars = traffic(scene); fleet = makeFleet(scene, [...PARKED, ...cars.ents, TAXI], { touch: TOUCH, moving: (MOV = [...cars.cars]), trams: cars.trams }); people = makePeople(scene, { touch: TOUCH, party, guests: want('house') ? GUESTS : [] }); birds = pigeons(scene); drive = makeDrive({ scene, fleet, traffic: cars, people, moving: MOV, groups: L, camera, touch: TOUCH, shadows: () => { renderer.shadowMap.needsUpdate = true; } }); lights = signalLights(scene, SIGNALS); }
const valet = drive && makeValet({ drive, fleet, people, traffic: cars, camera, touch: TOUCH });
if (want('house')) scene.add(party.mesh());
await rest(); const pictures = posterMesh(renderer); ACTS.renderer = renderer; scene.add(pictures); if (want('house')) scene.add(signs66(renderer), signs52(renderer), signs39(renderer));
for (const d of interactive) { d.set(0); for (const q of d.objects || [d.object]) q.traverse((o) => { o.userData.act = d; }); }
const targets = interactive.flatMap((d) => d.objects || [d.object]);
await rest(); const plants = growFoliage(spots.filter((s) => want('trees') || s.near).map((f, i) => ({ id: `p${i}`, x: f.x, y: f.y, z: f.z, rot: 0, spec: { foliage: [{ ...f, x: 0, y: 0, z: 0 }] } })), { touch: TOUCH, small: true, grass: false, contact: false }); scene.add(plants.root); lampify(plants.root);
// what cannot be seen is not drawn: plants of the house only from near, the far avenue not from the courtyard, furniture only of the storey one stands on
plants.kit.lodBias = TOUCH ? 0.6 : 1; for (const c of plants.kit.lodChunks || []) if (Math.abs(c.center.x) < 13 && c.center.z < 1.5 && c.center.z > -29) c.levels[c.levels.length - 1].dist = TOUCH ? 26 : 34;
for (const c of plants.kit.lodChunks || []) if (HOMES.some((h) => c.center.x > h.x[0] && c.center.x < h.x[1] && (h.even ? c.center.z > 44.4 : c.center.z < 1.5 && c.center.z > -29))) c.levels.forEach((l, i) => { l.dist = Math.min(l.dist, i || c.levels.length < 2 ? (TOUCH ? 12 : 16) : TOUCH ? 6 : 9); });
const away = Object.values(L).filter((g) => { const b = new THREE.Box3().setFromObject(g); return b.min.x > 40 || b.max.x < -40; }), awayPlants = (plants.kit.lodChunks || []).filter((c) => Math.abs(c.center.x) > 40);
const VR = ROOMS.filter((r) => r.villa); let seen = ''; function cull(p) { const far = Math.hypot(p.x, p.z) > (TOUCH ? 32 : 46), out = view !== 'walk', back = !out && !far && Math.abs(p.x) < 12.6 && p.z < -6.7 && p.z > -28 && p.y < 13.4, r = !out && !far && !lift.mv && ROOMS.find((q) => q.lvl >= 0 && p.x > q.r[0] && p.x < q.r[2] && p.z > q.r[1] && p.z < q.r[3] && p.y > q.y0 && p.y < q.y1), one = !out && !far && p.y > 13.4 && p.z < 0 && p.z > -12 && Math.abs(p.x) < 12.6 && r?.id !== 'stair' ? 3 : r && r.id !== 'stair' && r.id !== 'gate' ? r.lvl : -1;
  for (let l = 0; l < 4; l++) if (L['f' + l]) L['f' + l].visible = !far && (one < 0 || one === l); for (const g of away) g.visible = !back; if (back) for (const c of awayPlants) for (const l of c.levels) for (const m of l.meshes) m.visible = false;
  const vil = !out && VR.some((q) => p.x > q.r[0] - 0.4 && p.x < q.r[2] + 0.4 && p.z > q.r[1] - 0.4 && p.z < q.r[3] + 0.4 && p.y > q.y0 && p.y < q.y1), vf = Math.hypot(p.x - 23, p.z) > (TOUCH ? 30 : 44) || one >= 0 || (r && r.id === 'stair') || back; for (const k of ['fv0', 'fv1', 'fv2']) if (L[k]) L[k].visible = !vf; if (vil) for (let l = 0; l < 4; l++) if (L['f' + l]) L['f' + l].visible = false;
  let hs = ''; const inH = out ? null : HOMES.find((h) => p.x > h.x[0] && p.x < h.x[1] && (h.even ? p.z > 45 && p.z < (h.back ?? 61) : p.z < -0.1 && p.z > (h.back ?? -15.6))); for (const h of HOMES) { const v = inH ? inH === h : !vil && one < 0 && !back && Math.hypot(p.x - (h.x[0] + h.x[1]) / 2, p.z - (h.even ? 45 : 0)) < (TOUCH ? 26 : 40); hs += +v; for (const k of h.keys) if (L['f' + k]) L['f' + k].visible = v; }
  if (inH) for (const k of [0, 1, 2, 3, 'v0', 'v1', 'v2']) if (L['f' + k]) L['f' + k].visible = false;
  const s = `${far}${back}${one}${vf}${vil}${hs}`; if (s !== seen) { seen = s; renderer.shadowMap.needsUpdate = true; } }

const grass = Q.has('nograss') ? null : plantGrass(Object.entries(L).filter(([k]) => /street|utca|k.r.nd|korond|^hout58$/i.test(k)).map(([, g]) => g), { touch: TOUCH, pits: spots.filter((s) => s.y < 0.2).map((s) => [s.x, s.z, s.sp === 'shadeTree' ? 0.34 : Math.min(0.3, (s.r || 0.3) * 0.5)]) }); if (grass) scene.add(grass.root);
// contact shadows under the furniture
{ const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, side: THREE.DoubleSide, vertexShader: 'attribute vec2 aLoc; attribute vec2 aHalf; varying vec2 vL; varying vec2 vH; void main(){ vL = aLoc; vH = aHalf; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vL; varying vec2 vH; void main(){ vec2 q = abs(vL) - vH + 0.06; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.06; gl_FragColor = vec4(0.0, 0.0, 0.0, 0.5 * (1.0 - smoothstep(-0.08, 0.16, d))); }' }), rugs = world.items.filter((i) => i.rug);
  for (const l of [0, 1, 2, 3, 'v0', 'v1', 'v2', ...HOMES.flatMap((h) => h.keys)]) { const pos = [], loc = [], half = []; for (const i of world.items) { if (i.lvl !== l || i.rug || i.on || i.y0 > Y[l] + 0.12) continue; const c = Math.cos(i.rot), s = Math.sin(i.rot), hx = i.w / 2 + 0.16, hz = i.d / 2 + 0.16, rg = rugs.some((r) => r.lvl === l && Math.abs(i.x - r.x) < 2.2 && Math.abs(i.z - r.z) < 2.2), y = Y[l] + (rg ? 0.0185 : 0.005); for (const [x, z] of [[-hx, -hz], [-hx, hz], [hx, hz], [-hx, -hz], [hx, hz], [hx, -hz]]) { pos.push(i.x + x * c + z * s, y, i.z - x * s + z * c); loc.push(x, z); half.push(i.w / 2, i.d / 2); } }
    if (!pos.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aLoc', new THREE.Float32BufferAttribute(loc, 2)); g.setAttribute('aHalf', new THREE.Float32BufferAttribute(half, 2)); const m = new THREE.Mesh(g, mat); m.renderOrder = 1; m.raycast = () => {}; (L['f' + l] || scene).add(m); } }

// ------------------------------------------------------------------ memory (phones close a page that asks for too much): what is always drawn lives on the graphics chip only, furniture is packed (pack.js) while its storey is out of sight. Parked bicycles and scooters (elet) stay editable: drive.js takes them out of the street.
if (TOUCH) { renderer.domElement.addEventListener('webglcontextrestored', () => location.reload()); /* the arrays are gone: start again */ for (const [k, g] of Object.entries(L)) if (!/^([hf]|elet)/.test(k) || k === 'hatter') g.traverse((o) => { if (o.isMesh && !o.userData.act) uploadOnce(o.geometry); }); plants.root.traverse((o) => { if (o.isMesh) uploadOnce(o.geometry); }); }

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
/** lamps of one room into the lamp texture; ACTS.light dims or tints them (acts.js) */
function lampRoom(r, i) { const q = T[time]; if (r.id === 'c3party' || r.id === 'vsal') party.rooms[r.id] = { i, r, q }; const rows = [[r.r[0], r.y0 - 0.02, r.r[1]], [r.r[2], r.y1 + 0.02, r.r[3]], [q.amb * 1.05, q.amb, q.amb * 0.92]]; for (let k = 0; k < 4; k++) { const l = r.lamps[k]; if (!l) { rows.push([0, 0, 0], [0, 0, 0]); continue; } const G = ACTS.light[r.id]; col.set(G?.c || l[4]); const s = (G?.k ?? 1) * l[3] * (r.id === 'stair' || r.id === 'gate' || r.id === 'v0' || r.always ? Math.max(q.room, 0.6) : q.room); rows.push([l[0], r.y0 + l[1], l[2]], [col.r * s, col.g * s, col.b * s]); }
  const X = ACTS.extra[r.id], n = 3 + r.lamps.length * 2; if (X && n < 11) { col.set(X.c); rows[n] = X.p; rows[n + 1] = [col.r * X.k * Math.max(q.room, 0.5), col.g * X.k * Math.max(q.room, 0.5), col.b * X.k * Math.max(q.room, 0.5)]; } // fire light
  setRoom(i, rows); dimRoom(i, ACTS.light[r.id]?.k ?? 1); }
party.dims = ACTS.light; party.dim = dimRoom;
ACTS.relight = (id) => { const i = ROOMS.findIndex((r) => r.id === id); if (i >= 0) lampRoom(ROOMS[i], i); }; ACTS.shadows = () => { renderer.shadowMap.needsUpdate = true; };
function setTime(t) {
  time = t; const q = T[t]; setAir(q.air); sun.color.set(q.sun); sun.intensity = q.sunI; envFloor.material.color.set(q.floor); if (!env[t]) env[t] = pmrem.fromScene(envScene, 0, 0.1, 100).texture; scene.environment = env[t]; scene.environmentIntensity = q.env; renderer.toneMappingExposure = q.exp; LIGHT.uInEnv.value = q.inEnv; post?.U.K.value.set(...q.post); PANE.uNight.value = t === 'night' ? 1 : t === 'gold' ? 0.35 : 0; posterU.uGlow.value = t === 'night' ? 1 : 0.15;
  col.set('#ffd3a0'); LIGHT.uLampC.value.set(col.r, col.g, col.b).multiplyScalar(4.4 * q.lamp); M.glow.emissiveIntensity = q.glow; M.night.emissiveIntensity = t === 'night' ? 2 : 0.05;
  ROOMS.forEach(lampRoom);
  party.time(t); if (t !== 'night') LIGHT.uON.value = 0;
  cars?.night(t !== 'day'); if (fleet) { fleet.lights(t === 'night' ? 1 : t === 'gold' ? 0.5 : 0); const d = q.air.dir; fleet.sun = [-d[0] / d[1], 0, -d[2] / d[1]]; fleet.dark = t === 'day' ? 0.42 : t === 'gold' ? 0.3 : 0; people.sun = fleet.sun; people.dark = t === 'day' ? 0.4 : 0; }
  document.querySelectorAll('[data-time]').forEach((b) => b.classList.toggle('on', b.dataset.time === t)); aim(true);
}
let sx = 1e9; function aim(force) { const x = Math.round(camera.position.x / 14) * 14; if (x === sx && !force) return; sx = x; sun.target.position.set(x, 0, 20); sun.position.set(...T[time].air.dir).normalize().multiplyScalar(130).add(sun.target.position); sun.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; }

// ------------------------------------------------------------------ walking
const EYE = 1.6, me = { x: 0, z: 3, yaw: 0, ok: false }; let feet = 0, view = 'walk', still = false;
// the ten outdoor lamps nearest to the eye shine; the last ones fade, so none switches on in sight
const YARD = [[0, 3.4, -18, '#ffcf92', 1.5], [-5.5, 3.2, -12.6, '#ffcf92', 1], [5.5, 3.2, -23.4, '#ffcf92', 1]], LAMPS = [...YARD, ...NIGHT, ...TERRACE_LAMPS]; function nightLamps(p) { if (time !== 'night') return; const near = LAMPS.map((l) => [Math.hypot(l[0] - p.x, l[2] - p.z, Math.abs(l[1] - p.y) > 6 ? 40 : 0), l]).sort((a, b) => a[0] - b[0]), cut = near[10]?.[0] ?? 1e9, n = Math.min(10, near.length); LIGHT.uON.value = n; for (let i = 0; i < n; i++) { const [d, l] = near[i], k = l[4] * Math.min(1, Math.max(0, (cut - d) / Math.min(8, cut * 0.3))); col.set(l[3]); LIGHT.uOP.value[i].set(l[0], l[1], l[2]); LIGHT.uOC.value[i].set(col.r, col.g, col.b).multiplyScalar(k); } }
/** seats: the eye glides into the seat; walking on, or E, gets up where one stood */
function rise() { const q = ACTS.seat; ACTS.seat = null; me.sit = null; me.up = { k: 0, from: camera.position.clone() }; q?.d?.up?.(q.d); }
function sitting(raw, l) { const q = ACTS.seat; if (!q) return false; if (me.sit !== q) { me.sit = q; still = false; me.sk = 0; me.from = camera.position.clone(); me.y0 = camera.rotation.y; me.p0 = camera.rotation.x; me.dy = Math.atan2(Math.sin(q.yaw - me.y0), Math.cos(q.yaw - me.y0)); } if (l > 0.4 && me.sk >= 1) { rise(); return false; } if (me.sk < 1) { me.sk = Math.min(1, me.sk + raw * 1.8); const e = me.sk * me.sk * (3 - 2 * me.sk); camera.position.set(...me.from.toArray().map((v, i) => v + (q.eye[i] - v) * e)); camera.rotation.set(me.p0 + (q.pitch - me.p0) * e, me.y0 + me.dy * e, 0, 'YXZ'); } return true; }
function place(x, z, y, yaw = 0, pitch = 0) { if (ACTS.seat) rise(); me.up = null; taxi?.drop(); if (drive?.on) { drive.park(); me.hx = undefined; rideUi(); } feet = footing(x, z, y, 0.6, 1.2) ?? y; me.x = x; me.z = z; me.yaw = yaw; camera.position.set(x, feet + EYE, z); camera.rotation.set(pitch, yaw, 0, 'YXZ'); }
const OUT = { terr: ['Penthouse, tetőterasz', -1.6, -3.1, 2.0, 13.95], street: ['Andrássy út, a 63. előtt', 0, 4.4, 0], avenue: ['Fasor', -54.4, 13.1, -Math.PI / 2], front: ['A házzal szemben', 2, 27, 0], villa: ['A partivilla kapuja (65.)', 17.95, 3.6, 0], vbal: ['Kőerkély az Andrássy fölött', 28.65, 0.5, Math.PI, 4.91], yard: ['Udvar', 0, -13.6, 0], gang1: ['Körfolyosó, I. emelet', -6.4, -17, -Math.PI / 2, 4.8], gang2: ['Körfolyosó, II. emelet', 6.4, -17, Math.PI / 2, 9], metro: ['Vörösmarty utca, földalatti', 32, 13.4, Math.PI / 2], terror: ['Terror Háza', -42, 29, Math.PI], liszt: ['Régi Zeneakadémia', 48.8, 12.6, -0.8], mukepzo: ['Képzőművészeti Egyetem', 84, 15.4, 0], mav: ['MÁV-székház', 116, 15.4, 0], kolibri: ['Kolibri Színház', 126, 29.9, Math.PI], korond: ['Kodály körönd', 200, 12, -2.2], okt: ['Oktogon', -100, 18, 0.83], ...OUT61, ...OUT64, ...OUT62, ...OUT52, ...OUT58, ...OUT66, ...OUT59, ...OUT68, ...OUT70, ...OUT39 };
let taxi = null, map = null;
function go(id) { still = false; const S = OUT[id], r = roomById[id]; if (S) place(S[1], S[2], S[4] || 0, S[3]); else place(r.at[0], r.at[1], r.y0, r.at[2]); aim(); }
function walk(mx, mz) { let y = canStep(me.x + mx, me.z + mz, feet); if (y !== null) { me.x += mx; me.z += mz; feet = y; return; } y = canStep(me.x + mx, me.z, feet); if (y !== null && mx) { me.x += mx; feet = y; return; } y = canStep(me.x, me.z + mz, feet); if (y !== null && mz) { me.z += mz; feet = y; return; }
  if (hits(me.x, me.z, feet)) for (let a = 0; a < 6.28; a += 0.5) { const q = canStep(me.x + Math.cos(a) * 0.12, me.z + Math.sin(a) * 0.12, feet); if (q !== null) { me.x += Math.cos(a) * 0.12; me.z += Math.sin(a) * 0.12; feet = q; break; } } }
const keys = {}, joy = { id: null, x: 0, y: 0 }, look = { id: null, x: 0, y: 0, m: 0 }, cv = renderer.domElement;
addEventListener('keydown', (e) => { if (e.target.tagName === 'SELECT') return; keys[e.code] = true; if (!e.repeat && e.code === 'KeyC' && drive?.on) drive.toggle(); if (!e.repeat && e.code === 'KeyH' && drive?.on) drive.horn(); if (!e.repeat && e.code === 'KeyE' && ACTS.seat) { const d = pick(new THREE.Vector2()); use(d?.kind === 'act' ? d : null); } else if (!e.repeat && e.code === 'KeyE' && drive?.on) drive.leave(); else if (!e.repeat && e.code === 'KeyE' && view === 'walk') use(pick(new THREE.Vector2())); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); }); addEventListener('keyup', (e) => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
cv.addEventListener('pointerdown', (e) => { document.activeElement?.blur?.(); if (look.id !== null) return; Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0 }); if (view === 'walk') try { cv.setPointerCapture(e.pointerId); } catch { /* optional */ } });
/** turn the head, or the look out of a vehicle */
function turnBy(yaw, pitch) { if (view !== 'walk') return; if (drive?.on) return drive.look(yaw, pitch); if (taxi?.riding) return taxi.look(yaw, pitch); camera.rotation.set(Math.max(-1.4, Math.min(1.4, camera.rotation.x + pitch)), camera.rotation.y + yaw, 0, 'YXZ'); me.yaw = camera.rotation.y; }
const mouse = TOUCH || STILL ? null : makeLook({ cv, walking: () => view === 'walk', turn: turnBy });
cv.addEventListener('pointermove', (e) => { if (e.pointerId !== look.id) return; const dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; look.m += Math.abs(dx) + Math.abs(dy); const k = TOUCH ? 0.0055 : 0.0038; turnBy(-dx * k, -dy * k); });
const up = (e) => { if (e.pointerId !== look.id) return; look.id = null; if (e.type !== 'pointerup' || look.m >= 8) return; use(pick(mouse?.locked ? new THREE.Vector2() : new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2))); if (e.pointerType === 'mouse' && e.button === 0) mouse?.grab(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
const J = $('joy'), jm = (e) => { if (e.pointerId !== joy.id) return; const r = J.getBoundingClientRect(), x = (e.clientX - r.left - 60) / 46, y = (e.clientY - r.top - 60) / 46, l = Math.max(1, Math.hypot(x, y)); joy.x = x / l; joy.y = y / l; $('knob').style.transform = `translate(${joy.x * 34}px, ${joy.y * 34}px)`; }; J.addEventListener('pointerdown', (e) => { joy.id = e.pointerId; J.classList.add('on'); J.setPointerCapture(e.pointerId); jm(e); }); J.addEventListener('pointermove', jm); const ju = (e) => { if (e.pointerId !== joy.id) return; J.classList.remove('on'); joy.id = null; joy.x = joy.y = 0; $('knob').style.transform = ''; }; J.addEventListener('pointerup', ju); J.addEventListener('pointercancel', ju);
const ray = new THREE.Raycaster();
/** a second look 1.5 % to the side: the exact middle of a double door is the gap between its leaves */
function pick(ndc) { if (taxi?.riding) return null; const a = pickAt(ndc) || pickAt(new THREE.Vector2(ndc.x + 0.03, ndc.y)); if (a || view !== 'walk' || !drive || drive.on) return a; ray.setFromCamera(ndc, camera); return drive.pick(ray.ray, feet); }
function pickAt(ndc) { ray.setFromCamera(ndc, camera); ray.far = view === 'walk' ? 6 : 80; const near = [...targets, L.h0, L.h1, L.h2, L.h3, L.hv0, L.hv1, L.hv2, L.hout, L.hyard, ...HOMES.flatMap((h) => h.keys.map((k) => L['h' + k]))].filter(Boolean); for (const h of ray.intersectObjects(near, true)) { if (h.object.material.transparent && !h.object.userData.act) continue; let o = h.object; while (o && !o.userData.act) o = o.parent;
  if (view === 'walk' && h.distance > (o?.userData.act?.reach || 2.8)) { if (o?.userData.act) continue; return null; } // reach: a screen or a table that answers from further away
  return o?.userData.act || null; } return null; }
const VERB = (d) => (d.verb || (d.target > 0.5 ? 'becsukom' : 'kinyitom'));
let hintNow = ''; function hintText(name, verb) { const k = name + verb; if (k === hintNow) return; hintNow = k; const el = (t, s) => Object.assign(document.createElement(t), { textContent: s }), h = $('hint'); h.replaceChildren(el('span', name), el('b', verb)); if (!TOUCH) { const k = el('kbd', ''); k.append(el('i', ' ('), 'E', el('i', ')')); h.append(k); } }
function use(d) { if (quest?.next()) return; if (ACTS.seat && (!d || d === ACTS.seat.d)) return rise(); if (!d || drive?.on || taxi?.riding) return; if (d.kind === 'ride') { drive.start(d.q); still = false; return rideUi(); } const was = quest?.peek(d); d.toggle(); quest?.used(d, was); }
function rideUi() { const o = drive.on; $('drive').style.display = o ? 'flex' : 'none'; $('cross').style.display = o ? 'none' : 'block'; $('camv').style.display = o?.kind === 'car' ? '' : 'none'; if (o) $('hint').style.display = 'none'; } $('out').onclick = () => drive.leave(); $('camv').onclick = () => drive.toggle(); $('horn').addEventListener('pointerdown', () => drive.horn()); $('horn').onclick = (e) => { if (!e.detail) drive.horn(); $('horn').blur(); };
/** at the wheel: joystick up / down = throttle / brake and reverse, sideways = steering */
function driving(raw) { const f = (...k) => (k.some((q) => keys[q]) ? 1 : 0), inp = { thr: f('KeyW', 'ArrowUp') - f('KeyS', 'ArrowDown') - joy.y, turn: f('KeyD', 'ArrowRight') - f('KeyA', 'ArrowLeft') + joy.x * Math.abs(joy.x), hand: !!keys.Space }; let end = null; const n = Math.ceil(raw / 0.04); for (let i = 0; i < n && !end; i++) end = drive.step(raw / n, inp); const q = drive.on; me.x = q.x; me.z = q.z; feet = q.y; Object.assign(me, drive.extent()); $('kmh').textContent = `${Math.round(Math.abs(q.v) * 3.6)} km/h`;
  if (end) { const a = camera.rotation.y, p = drive.exit(); me.hx = undefined; rideUi(); place(p.x, p.z, p.y, p.yaw ?? a); } }
// the lift: the cabin carries whoever stands in it; its buttons also lie on the screen, big enough for a thumb
const LB = [3, 2, 1, 0].map((l) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = SHORT[l]; b.setAttribute('aria-label', NAMES[l]); b.onclick = () => { lift.press(l); b.blur(); }; $('liftb').append(b); return [l, b]; }); { const b = document.createElement('button'); b.type = 'button'; b.className = 'bell'; b.setAttribute('aria-label', 'Vészcsengő'); b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 2a1.6 1.6 0 0 0-1.6 1.6v.5A6.4 6.4 0 0 0 5.6 10v5L4 17v1.200h16V17l-1.600-2v-5a6.400 6.400 0 0 0-4.800-5.900v-.5A1.600 1.600 0 0 0 12 2zm-2.300 17.200a2.300 2.300 0 0 0 4.600 0z"/></svg>'; b.onclick = () => { lift.ring(); b.blur(); }; $('liftb').append(b); }
let liftUi = ''; function lifting(raw) { { const w = view === 'walk' && !drive?.on, dy = lift66.step(raw, me, feet, w); if (w && lift66.in) { feet = lift66.y; if (!still) camera.position.y += dy; } } { const w = view === 'walk' && !drive?.on, dy = lift52.step(raw, me, feet, w); if (w && lift52.in) { feet = lift52.y; if (!still) camera.position.y += dy; } } const inn = view === 'walk' && !drive?.on && lift.inside(me, feet), dy = lift.step(raw, me, feet); if (inn) { feet = lift.y; if (!still) camera.position.y += dy; } const to = lift.mv ? lift.mv.to : lift.want, at = lift.mv ? Y.reduce((q, y, i) => (Math.abs(y - lift.y) < Math.abs(Y[q] - lift.y) ? i : q), 0) : lift.floor, st = inn ? `${to}|${at}|${lift.next}` : ''; if (st === liftUi) return; liftUi = st; $('lift').style.display = inn ? 'block' : 'none'; if (inn) { $('liftn').textContent = NAMES[at]; for (const [l, b] of LB) b.classList.toggle('lit', l === to || l === lift.next); } }
// ------------------------------------------------------------------ orbit view
const orbit = new OrbitControls(camera, cv); orbit.enabled = false; orbit.maxPolarAngle = 1.5; orbit.minDistance = 6; orbit.maxDistance = 140;
function setView(v) { taxi?.drop(); if (drive?.on) { const p = drive.exit(); me.x = p.x; me.z = p.z; feet = p.y; me.hx = undefined; rideUi(); } view = v; orbit.enabled = v !== 'walk'; camera.fov = v === 'walk' ? (innerWidth < innerHeight ? 74 : 64) : 45; if (v === 'walk') place(me.x, me.z, feet, me.yaw); else { camera.position.set(-24, 22, 42); orbit.target.set(0, 5, 0); orbit.update(); } camera.updateProjectionMatrix(); $('cross').style.display = v === 'walk' ? 'block' : 'none'; $('joy').style.display = v === 'walk' && TOUCH ? 'block' : 'none'; document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === v)); aim(true); }
// the menu: a sheet; closed it is inert and out of sight. A tap beside it, "Kész", Esc or pulling it down closes it
function panel(min) { const P = $('panel'); P.classList.toggle('min', min); P.inert = min; P.style.transform = ''; $('scrim').classList.toggle('on', !min); $('tgl').setAttribute('aria-expanded', String(!min)); if (min) document.activeElement?.blur?.(); }
$('tgl').onclick = () => { panel(false); $('done').focus({ preventScroll: true }); }; $('done').onclick = () => panel(true); $('scrim').addEventListener('pointerdown', () => { panel(true); if (!$('log').classList.contains('min')) quest?.toggle(false); }); addEventListener('keydown', (e) => { if (e.code === 'Escape') { panel(true); if ($('log').classList.contains('min') === false) quest?.toggle(false); } if (e.code === 'KeyJ' && !e.repeat && e.target.tagName !== 'SELECT') quest?.toggle(); });
{ const H = $('panel').querySelector('.head'); let y0 = null, d = 0; H.addEventListener('pointerdown', (e) => { if (innerWidth > 560 || e.target.id === 'done') return; y0 = e.clientY; d = 0; H.setPointerCapture(e.pointerId); $('panel').style.transition = 'none'; }); H.addEventListener('pointermove', (e) => { if (y0 === null) return; d = Math.max(0, e.clientY - y0); $('panel').style.transform = `translateY(${d}px)`; }); const end = () => { if (y0 === null) return; y0 = null; $('panel').style.transition = ''; if (d > 70) panel(true); else $('panel').style.transform = ''; }; H.addEventListener('pointerup', end); H.addEventListener('pointercancel', end); }
$('hint').onclick = () => use(pick(new THREE.Vector2()));
document.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => { setView(b.dataset.view); panel(true); })); document.querySelectorAll('[data-time]').forEach((b) => (b.onclick = () => setTime(b.dataset.time)));
{ const grp = (label, list) => { const g = document.createElement('optgroup'); g.label = label; for (const [v, t] of list) g.append(new Option(t, v)); $('room').append(g); }; grp('Utca és udvar', Object.entries(OUT).filter(([k]) => k !== 'vbal' && !OUT61[k] && !OUT64[k] && !OUT62[k] && !OUT66[k] && !OUT59[k] && !OUT68[k] && !OUT70[k] && !OUT52[k] && !OUT58[k] && !OUT39[k]).map(([k, v]) => [k, v[0]])); ['Földszint', 'I. emelet', 'II. emelet', 'Penthouse a tetőn'].forEach((n, l) => grp(n, ROOMS.filter((r) => r.lvl === l && !r.hide).map((r) => [r.id, r.name]))); grp('Partivilla a 65. alatt', [...VR.map((r) => [r.id, r.name.replace('Partivilla, ', '').replace(/^./, (c) => c.toUpperCase())]), ['vbal', OUT.vbal[0]]]); for (const [h, o] of [[HOMES[0], OUT61], [HOMES[1], OUT64], [HOMES[2], OUT62], [HOMES.find((h) => h.id === 'h66'), OUT66], [HOMES.find((h) => h.id === 'h59'), OUT59], [HOMES.find((h) => h.id === 'h68'), OUT68], [HOMES.find((h) => h.id === 'h70'), OUT70], [HOMES.find((h) => h.id === 'h52'), OUT52], [HOMES.find((h) => h.id === 'h58'), OUT58], [HOMES.find((h) => h.id === 'h39'), OUT39]]) { const l = [...ROOMS.filter((r) => r.home === h.id && !r.hide).map((r) => [r.id, r.name]), ...Object.entries(o).map(([k, v]) => [k, v[0]])]; if (l.length) grp(h.label, l); } }
$('room').onchange = (e) => { const v = e.target.value; if (!v) return; if (view !== 'walk') setView('walk'); go(v); e.target.value = ''; panel(true); }; if (TOUCH) { $('help').textContent = 'Húzással nézel körül, a bal alsó karral mész és vezetsz. Koppints az ajtókra, a liftre és mindenre, amihez felirat jelenik meg.'; $('help2').textContent = 'Bármelyik parkoló autó, robogó, bicikli és roller elvihető: menj oda, és koppints rá. A jobb alsó gombokkal dudálsz, váltasz nézetet és szállsz ki. A gyalogosok félreállnak előled, dudaszóra hamarabb.'; $('help3').textContent = 'Parkolóinas a 63., a 65. és a 64. előtt: állj meg az úton az inas pultja előtt, és a sárga gombra leparkol helyetted. A pultnál rá koppintva kéred vissza az autót.'; $('help4').textContent = 'Taxi: koppints a sarokban a térképre, válassz egy helyet, és kérj taxit. Ha megállt melletted, a sárga gombbal szállsz be.'; }
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); post?.size(); });

// ------------------------------------------------------------------ loop
// slow device: fewer pixels, step by step, until it runs smoothly
let pr = renderer.getPixelRatio(), fN = -40, fT = 0; const prMin = Math.min(pr, 0.7); function pace(raw) { if (STILL || document.hidden || raw > 0.2) return; if (++fN <= 0) return; fT += raw; if (fN < 45) return; if (fT / fN > 1 / 34 && pr > prMin) { pr = Math.max(prMin, pr * 0.84); renderer.setPixelRatio(pr); post?.size(); fN = -15; } else { if (fT / fN > 1 / 30 && post?.dof) setDof(false); fN = 0; } fT = 0; }
function setDof(v) { if (post) post.dof = v; const b = $('dof'); if (b) { b.classList.toggle('on', v); b.setAttribute('aria-checked', String(v)); } } if (post) { $('dof').hidden = false; $('dof').onclick = () => setDof(!post.dof); setDof(!Q.has('nodof')); }
let quest = null; const clock = new THREE.Timer(); let el = 0, hintT = 0;
function tick() {
  clock.update(); const raw = Math.min(clock.getDelta(), 0.25); el += raw; let moving = false; for (const d of interactive) if (d.kind !== 'lift' && d.kind !== 'act' && Math.abs(d.open - d.target) > 1e-4) { const s = raw * 1.7; d.set(d.open < d.target ? Math.min(d.target, d.open + s) : Math.max(d.target, d.open - s)); moving = true; } if (moving) renderer.shadowMap.needsUpdate = true;
  mouse?.update(raw); lifting(raw); if (view === 'walk') { if (drive?.on) driving(raw); else if (!taxi?.riding) move(raw); } else orbit.update(); aim();
  valet?.update(raw, me, feet); if (view === 'walk') taxi?.update(raw, me, feet); map?.update(raw, me, camera.rotation.y, view === 'walk');
  const p = camera.position; plants.update(el, camera, sun); grass?.update(el, p); cull(p); tidy(raw, () => { renderer.shadowMap.needsUpdate = true; }); pace(raw); sky.position.copy(p); if (cars) { cars.update(raw, el, me); lights(el); birds.update(raw, el, me); nightLamps(p); people.update(raw, el, me, camera, seen.startsWith('falsetrue')); fleet.update(camera, seen.startsWith('falsetrue'), renderer.shadowMap.needsUpdate); }
  if ((hintT -= raw) < 0) { hintT = 0.12; const d = view === 'walk' && !drive?.on ? pick(new THREE.Vector2()) : null, h = $('hint'); h.style.display = !quest?.talking && (d || ACTS.seat) ? 'block' : 'none'; if (ACTS.seat && (d?.kind !== 'act' || d === ACTS.seat.d)) hintText('', 'Felállok'); else if (d) hintText(`${d.name[0].toUpperCase() + d.name.slice(1)}: `, VERB(d)); $('cross').classList.toggle('on', !!d); }
  quest?.update(raw, el, me, feet, camera, renderer.domElement.height); ACTS.step(raw, el, p); party.update(raw, el, p); skyU.uTime.value = el; if (post) drawn = post.render(Q.has('novol') ? null : { sun, mode: time, cars: MOV }, view !== 'walk' ? 0 : drive?.on ? 0.3 : ACTS.seat ? 1.2 : 1, STILL ? 1 : 1 - Math.exp(-raw * 5)); else renderer.render(scene, camera);
}
function move(raw) { let r = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x, w = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y; const l = Math.hypot(r, w); if (sitting(raw, l)) return; if (l > 0.12) { still = false; const v = (keys.ShiftLeft || keys.ShiftRight || (joy.id !== null && l > 0.97) ? 5 : 2.1) * Math.min(1, l) * raw, s = Math.sin(camera.rotation.y), c = Math.cos(camera.rotation.y); r /= l; w /= l; const dx = (r * c - w * s) * v, dz = (-r * s - w * c) * v, n = Math.ceil(v / 0.05); for (let i = 0; i < n; i++) walk(dx / n, dz / n); }
  if (me.up && !still) { const u = me.up, p = camera.position, e = (u.k = Math.min(1, u.k + raw * 2.4)) ** 2 * (3 - 2 * u.k); p.set(u.from.x + (me.x - u.from.x) * e, u.from.y + (feet + EYE - u.from.y) * e, u.from.z + (me.z - u.from.z) * e); if (u.k >= 1) me.up = null; return; } // the way back out of a seat
  if (!still) { const p = camera.position, y = feet + EYE; p.x = me.x; p.z = me.z; p.y = Math.abs(y - p.y) > 1.2 ? y : p.y + (y - p.y) * Math.min(1, raw * 11); } }
setTime(Q.get('t') || 'day'); setView('walk'); go('street');
if (people && want('house')) { const inRoom = () => { const p = camera.position; return ROOMS.find((r) => p.x > r.r[0] && p.x < r.r[2] && p.z > r.r[1] && p.z < r.r[3] && p.y > r.y0 && p.y < r.y1); }; quest = makeQuests({ scene, people, drive, spots: OUT, roomNow: () => (view === 'walk' && !still ? inRoom() : null), setTime, time: () => time, touch: TOUCH, place: (...a) => { if (view !== 'walk') setView('walk'); still = false; place(...a); aim(); }, onOpen: () => { panel(true); $('scrim').classList.add('on'); }, onClose: () => $('scrim').classList.remove('on') }); }
if (drive) taxi = makeTaxi({ scene, fleet, drive, camera, moving: MOV, traffic: cars, touch: TOUCH, place: (...a) => { still = false; place(...a); aim(); } });
{ const door = (id) => (quest?.doors[id] ? quest.doors[id][0] : null); map = makeMap({ taxi, quest, doorOf: (id) => (id === '63' ? 0 : door(id)), onOpen: () => { panel(true); $('scrim').classList.add('on'); }, onClose: () => $('scrim').classList.remove('on') }); if (taxi) taxi.houses = (x, z) => { const p = map.PLACES.find((q) => q.own && q.even === z > 22 && x > q.b[0] && x < q.b[1]); return p ? p.x : null; }; }
/** look(eye, target): free camera for pictures */
const lookAt = (p, a) => { still = true; view = 'walk'; camera.position.set(...p); camera.rotation.order = 'YXZ'; camera.lookAt(...a); aim(); };
window.__world = { packed, mouse, post, grass, plants, ready: true, party, acts: ACTS, drive, setTime, setView, go, place, look: lookAt, use, interactive, me, world, camera, orbit, renderer, scene, L, T, ROOMS, traffic: cars, birds, fleet, people, get feet() { return feet; }, lift, get riding() { return lift.busy; }, doors(v = 1) { for (const d of interactive) if (d.kind === 'door') { d.target = v; d.set(v); } renderer.shadowMap.needsUpdate = true; }, frame: tick, pick: () => pick(new THREE.Vector2()), info: () => (post ? drawn : renderer.info.render) };
window.__world.quest = quest; window.__world.valet = valet; window.__world.taxi = taxi; window.__world.map = map; window.__world.lift66 = lift66; window.__world.lift52 = lift52;
$('load').remove(); if (!STILL) { const t = $('tip'), off = () => { t.remove(); for (const k of ['keydown', 'pointerdown']) removeEventListener(k, off, true); }; t.innerHTML = TOUCH ? '<b>Séta</b>Húzd a képet a körülnézéshez, a karral mész.' : `<b>Séta</b>${mouse?.on ? 'Kattints a képre, és az egérrel nézel körül' : 'Húzással nézel körül'}, WASD visz, E használ.`; t.hidden = false; setTimeout(off, 7000); for (const k of ['keydown', 'pointerdown']) addEventListener(k, off, true); } renderer.setAnimationLoop(tick);
