// Bemutató: a három jármű a Gesztenye utca 14. havas felhajtóján (+X az utca, a ház a +Z oldalon)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { setupRenderer } from '../../.claude/skills/threejs-vehicle/lib/environments.js';
import { prim } from '../../.claude/skills/threejs-vehicle/lib/vehicle.js';
import { JARMUVEK, createTaviranyito } from './autok.js';

const { hull, cyl, rod, mesh } = prim, $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const AUTOK = [
  { id: 'furgon', nev: 'Zsiga és Topi furgonja', alcim: '4. jelenet, 23:47', gomb: 'Elgurul a furgon!', ej: true, cam: [6.6, 2.3, -5.4], cel: [-0.1, 1.15, 0], min: 2.5, max: 13 },
  { id: 'csaladi', nev: 'A család autója', alcim: '2. jelenet, reggel', gomb: 'Indulás síelni', ej: false, cam: [5.8, 2.0, -4.9], cel: [0, 0.8, 0], min: 2.2, max: 13 },
  { id: 'rc', nev: 'Távirányítós autó', alcim: 'A testvérek szobájából, 43 cm', gomb: 'Felderítő kör', ej: true, cam: [0.86, 0.46, -0.66], cel: [0, 0.09, 0.14], min: 0.35, max: 5 },
];
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: /shot/.test(location.search) });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); setupRenderer(renderer); document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 0.03, 200), ctl = new OrbitControls(camera, renderer.domElement);
Object.assign(ctl, { enableDamping: true, enablePan: false, maxPolarAngle: 1.52 });
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
scene.fog = new THREE.Fog(0, 18, 62); scene.background = new THREE.Color();
const flat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.95, envMapIntensity: 0.5, ...o });
const LEJT = 0.05, talaj = (x) => -LEJT * Math.min(7, Math.max(-4, x));
const box = (x0, x1, y0, y1, z0, z1, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); q.castShadow = q.receiveShadow = true; scene.add(q); return q; };
const add = (m) => { m.castShadow = m.receiveShadow = true; scene.add(m); return m; };

// ---- fények
const hemi = new THREE.HemisphereLight(), nap = new THREE.DirectionalLight(); nap.castShadow = true; nap.shadow.mapSize.set(2048, 2048); nap.shadow.bias = -0.0004; nap.shadow.normalBias = 0.02;
const lampa = new THREE.PointLight(0xffb84d, 0, 22, 1.6); lampa.position.set(5.2, 4.0, 2.2); const szikra = new THREE.PointLight(0x5aa8ff, 0, 5, 1.8); szikra.position.set(-1.6, 0.9, 2.2);
scene.add(hemi, nap, nap.target, lampa, szikra);
// ---- terep: havas kert, jeges felhajtó, utca
{ const g = new THREE.PlaneGeometry(70, 70, 70, 70); g.rotateX(-Math.PI / 2); const p = g.attributes.position; let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), ut = x > 6.9 && x < 13.1, be = Math.abs(z) < 2.1 && x > -8 && x < 8; p.setY(i, talaj(x) + (ut || be ? -0.06 : 0.16 + r() * 0.14)); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, flat(0xf2f6fc)); m.receiveShadow = true; scene.add(m); }
const jeg = flat(0xa9bccb, { roughness: 0.32 });
{ const m = hull([[-7.5, talaj(-4) + 0.0, -1.7], [-7.5, talaj(-4), 1.7], [-4, talaj(-4), -1.7], [-4, talaj(-4), 1.7], [-7.5, 0, -1.7], [-4, 0, 1.7]], jeg, 'jeg'); add(m); }
add(hull([[-4, talaj(-4), -1.7], [-4, talaj(-4), 1.7], [7, talaj(7), -1.7], [7, talaj(7), 1.7], [-4, -0.6, -1.7], [-4, -0.6, 1.7], [7, -0.6, -1.7], [7, -0.6, 1.7]], jeg, 'jeg'));
box(7, 13, -0.6, talaj(7) + 0.001, -34, 34, flat(0x8d98a5, { roughness: 0.7 }));
// ---- a ház: krémszín fal, zöld zsalugáter, vörös cseréptető, füstölgő kémény
const fal = flat(0xeadfc0), zsalu = flat(0x3d6b4a), cserep = flat(0xa63f2c), ho = flat(0xf5f8fd), fa = flat(0x6d4b32), keret = flat(0xf7f3e6), ablak = [], uveg = () => { const m = flat(0x223044, { roughness: 0.2, emissive: 0xffc56b, emissiveIntensity: 0 }); ablak.push(m); return m; };
const hx = -3, hz0 = 3.4, hz1 = 12.4; box(-12, hx, -0.6, 5.7, hz0, hz1, fal); box(-12.1, hx + 0.1, -0.6, 0.6, hz0 - 0.1, hz1 + 0.1, flat(0x8f8778));
add(hull([[-12.5, 5.6, hz0 - 0.5], [hx + 0.5, 5.6, hz0 - 0.5], [-12.5, 5.6, hz1 + 0.5], [hx + 0.5, 5.6, hz1 + 0.5], [-7.5, 9.6, hz0 + 0.2], [-7.5, 9.6, hz1 - 0.2]], cserep, 'teto'));
add(hull([[-7.4, 9.63, hz0 + 0.2], [-7.4, 9.63, hz1 - 0.2], [-4.6, 7.4, hz0 - 0.15], [-4.6, 7.4, hz1 + 0.15], [-7.4, 9.75, hz0 + 0.3], [-7.4, 9.75, hz1 - 0.3], [-4.7, 7.55, hz0], [-4.7, 7.55, hz1]], ho, 'tetoho')); box(-9.6, -8.7, 7, 10.6, 9.6, 10.5, flat(0x9a5a45)); box(-9.7, -8.6, 10.6, 10.75, 9.5, 10.6, ho);
for (const y of [1.5, 4.0]) for (const z of [5.0, 7.9, 10.8]) { if (y < 2 && z === 7.9) continue; box(hx, hx + 0.07, y - 0.08, y + 1.38, z - 0.58, z + 0.58, keret); box(hx + 0.05, hx + 0.09, y, y + 1.3, z - 0.5, z + 0.5, uveg()); box(hx + 0.08, hx + 0.11, y, y + 1.3, z - 0.025, z + 0.025, keret); for (const s of [1, -1]) box(hx, hx + 0.08, y - 0.05, y + 1.35, z + s * 0.86 - 0.26, z + s * 0.86 + 0.26, zsalu); box(hx, hx + 0.2, y - 0.14, y - 0.06, z - 0.65, z + 0.65, ho); }
for (const x of [-5.4, -9.2]) for (const y of [1.5, 4.0]) { box(x - 0.55, x + 0.55, y - 0.08, y + 1.38, hz0 - 0.07, hz0, keret); box(x - 0.47, x + 0.47, y, y + 1.3, hz0 - 0.09, hz0 - 0.05, uveg()); for (const s of [1, -1]) box(x + s * 0.83 - 0.25, x + s * 0.83 + 0.25, y - 0.05, y + 1.35, hz0 - 0.08, hz0, zsalu); }
box(hx, hx + 0.08, 0.6, 2.9, 7.3, 8.5, keret); box(hx + 0.04, hx + 0.12, 0.6, 2.8, 7.4, 8.4, zsalu); box(hx, hx + 1.2, -0.6, 0.55, 7.0, 8.8, flat(0xb9b2a2));
{ const t = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 6, 14), flat(0x2e6b3c)); t.rotation.y = Math.PI / 2; t.position.set(hx + 0.17, 2.1, 7.9); scene.add(t); }
// ---- léckerítés, utcai lámpa, ferde hóember, fenyők, sövény
for (let z = 2.4; z < 13; z += 0.32) box(6.3, 6.34, talaj(6.3), talaj(6.3) + 0.95, z - 0.07, z + 0.07, keret); for (const y of [0.3, 0.7]) box(6.26, 6.3, talaj(6.3) + y, talaj(6.3) + y + 0.08, 2.3, 13, keret);
{ const v = flat(0x20262c); add(rod([5.2, -0.5, 2.75], [5.2, 4.3, 2.75], 0.055, 8, v)); add(rod([5.2, 4.3, 2.75], [5.2, 4.45, 2.2], 0.035, 6, v)); }
const bura = flat(0xffe2a0, { emissive: 0xffb84d, emissiveIntensity: 0 }); { const b = cyl(0.13, 0.2, 0.32, 6, bura); b.position.set(5.2, 4.2, 2.2); scene.add(b); const k = cyl(0.03, 0.26, 0.16, 6, flat(0x20262c)); k.position.set(5.2, 4.43, 2.2); scene.add(k); }
{ const g = new THREE.Group(), gomb = flat(0x22262b); for (const [r, y] of [[0.5, 0.42], [0.36, 1.12], [0.25, 1.62]]) { const b = mesh(new THREE.IcosahedronGeometry(r, 1), ho); b.position.y = y; g.add(b); } for (const y of [1.0, 1.2]) { const b = mesh(new THREE.IcosahedronGeometry(0.035, 0), gomb); b.position.set(0.36, y, 0); g.add(b); }
  for (const s of [1, -1]) { const b = mesh(new THREE.IcosahedronGeometry(0.03, 0), gomb); b.position.set(0.23, 1.68, s * 0.09); g.add(b, rod([0, 1.2, s * 0.3], [0.1, 1.5, s * 0.85], 0.018, 5, fa)); } const n = cyl(0.002, 0.035, 0.26, 7, flat(0xe8792b)); n.rotation.z = -Math.PI / 2; n.position.set(0.36, 1.6, 0); const p = cyl(0.17, 0.19, 0.26, 9, gomb); p.position.y = 1.93; const kr = cyl(0.28, 0.28, 0.03, 10, gomb); kr.position.y = 1.81; g.add(n, p, kr); g.position.set(3.2, talaj(3.2) + 0.12, 4.6); g.rotation.set(0.12, 0.35, 0.05); scene.add(g); }
for (const [x, z, s] of [[-14, -4, 1.5], [-11, -7.5, 1.2], [-17, 0.5, 1.8], [-7, -9.5, 1], [-20, -8, 1.7], [-15, -12, 1.4], [-19, 16, 1.6], [1, -12, 1.1], [27, -9, 1.5], [25, 14, 1.6], [28, 2, 1.8]]) { for (let i = 0; i < 4; i++) { const c = cyl(0.05, (1.5 - i * 0.3) * s, 1.7 * s, 8, i % 2 ? flat(0x2c5742) : flat(0x34644c)); c.position.set(x, (1.3 + i * 0.95) * s, z); c.rotation.y = i; scene.add(c); c.castShadow = true; } const t = cyl(0.14 * s, 0.2 * s, 1.2 * s, 7, fa); t.position.set(x, 0.5 * s, z); scene.add(t); }
// ---- az elvágott fényfüzér a ház sarkán (Topi műve)
const szikrak = []; { const w = flat(0x1b1f24), A = [-3.4, 3.1, 3.25], B = [-1.6, 0.95, 2.2]; let p = A; for (let i = 1; i <= 10; i++) { const t = i / 10, q = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - Math.sin(t * Math.PI) * 0.35, A[2] + (B[2] - A[2]) * t]; scene.add(rod(p, q, 0.012, 5, w)); const b = mesh(new THREE.IcosahedronGeometry(0.035, 0), flat([0xd23a35, 0xe9b23a, 0x3d8f5a, 0x3b7fc4][i % 4])); b.position.set(q[0], q[1] - 0.05, q[2]); scene.add(b); p = q; }
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.02, 0), new THREE.MeshBasicMaterial({ color: i % 3 ? 0x7cc0ff : 0xffffff })); m.userData = { t: i / 9, a: i * 2.4 }; scene.add(m); szikrak.push(m); } }
// ---- szemben Etus néni sárga háza, 200 égővel (nála soha nincs áramszünet)
const egok = [], etus = [flat(0xffe3a0, { emissive: 0xffc56b, emissiveIntensity: 1 }), flat(0xffe3a0, { emissive: 0xffc56b, emissiveIntensity: 1 })];
{ const sarga = flat(0xe9c04a), y0 = -0.5; box(16.5, 22.5, y0, 3.9, 4, 10.5, sarga); add(hull([[16.1, 3.8, 3.6], [22.9, 3.8, 3.6], [16.1, 3.8, 10.9], [22.9, 3.8, 10.9], [19.5, 6.9, 3.8], [19.5, 6.9, 10.7]], ho, 'teto'));
  for (const y of [0.7, 2.4]) for (const z of [5.4, 9.1]) { box(16.43, 16.5, y - 0.07, y + 1.17, z - 0.52, z + 0.52, keret); box(16.4, 16.46, y, y + 1.1, z - 0.45, z + 0.45, y > 2 ? etus[0] : etus[1]); } box(16.42, 16.5, y0, 1.75, 6.8, 7.7, flat(0x8f3b2e));
  const hely = []; for (let i = 0; i < 80; i++) hely.push([16.05, 3.72, 3.7 + i * 0.09]); for (const z of [3.95, 10.55]) for (let i = 0; i < 30; i++) hely.push([16.4, -0.3 + i * 0.135, z]); for (let i = 0; i < 60; i++) { const t = i / 60; hely.push([16.05 + t * 3.4, 3.8 + t * 3.1, 3.62]); }
  for (const [k, c] of [0xff4038, 0xffc12e, 0x46d86a, 0x4a9bff].entries()) { const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.055, 0), new THREE.MeshBasicMaterial({ color: c }), 50), M4 = new THREE.Matrix4(); for (let i = 0; i < 50; i++) m.setMatrixAt(i, M4.makeTranslation(...hely[i * 4 + k])); m.frustumCulled = false; m.userData.c = new THREE.Color(c); scene.add(m); egok.push(m); } }
// ---- hóesés és füst
const HN = 700, hg = new THREE.BufferGeometry(), hp = new Float32Array(HN * 3); for (let i = 0; i < HN; i++) hp.set([Math.random() * 34 - 17, Math.random() * 11, Math.random() * 34 - 17], i * 3); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); const hoeses = new THREE.Points(hg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.055, transparent: true, opacity: 0.85, depthWrite: false })); hoeses.frustumCulled = false; scene.add(hoeses);
const fust = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), new THREE.MeshStandardMaterial({ color: 0xcfd6df, transparent: true, flatShading: true, depthWrite: false })); m.userData.t = i / 6; scene.add(m); return m; });

// ---- járművek (csak akkor épülnek meg, amikor először kellenek)
const all = { ajto: 0, csomag: 0, motor: 0, lampa: 0, ho: 0, ej: 0 }, most = { ajto: 0, csomag: 0, motor: 0 }, kesz = {}; let idx = 0, auto = null, A = null, jatek = null, fek = 0;
const taviranyito = createTaviranyito(); taviranyito.position.set(-0.08, talaj(-0.08) + 0.002, 0.46); taviranyito.rotation.set(0, 0.5, -LEJT); scene.add(taviranyito);
function epit(a) { if (kesz[a.id]) return kesz[a.id]; const api = JARMUVEK[a.id](), h = new THREE.Group(); h.add(api.root); scene.add(h); api.tarto = h; api.reflektor = [];
  if (a.id !== 'rc') for (const s of [1, -1]) { const l = new THREE.SpotLight(0xffe7b8, 0, 16, 0.42, 0.6, 1.4); l.position.set(api.spec.frontX + 0.06, 0.8, s * 0.62); l.target.position.set(9, 0.1, s * 0.9); api.root.add(l, l.target); api.reflektor.push(l); }
  return (kesz[a.id] = api); }
const kov = new THREE.Vector3(); function kovet(x, y, z) { const d = new THREE.Vector3(x, y, z).sub(kov); camera.position.add(d); ctl.target.add(d); kov.add(d); }
function helyere() { kovet(0, 0, 0); jatek = null; $('jelenet').disabled = false; auto.tarto.position.set(0, 0, 0); auto.tarto.rotation.set(0, 0, -LEJT); auto.setSteer(0); auto.setAntenna?.(0); if (A.id === 'rc') auto.tarto.position.y = 0.002; }
function feny() { const e = all.ej; scene.background.set(e ? 0x16233f : 0xb9d6ee); scene.fog.color.copy(scene.background); hemi.color.set(e ? 0x6d8fc9 : 0xdcecff); hemi.groundColor.set(e ? 0x2a3550 : 0xc9cfd6); hemi.intensity = e ? 0.62 : 1.3; scene.environmentIntensity = e ? 0.16 : 0.45;
  nap.color.set(e ? 0xa9c6ff : 0xffe6c2); nap.intensity = e ? 1.3 : 3; nap.position.set(...(e ? [9, 13, -9] : [12, 10, -7])); lampa.intensity = e ? 75 : 0; bura.emissiveIntensity = e ? 2.5 : 0; ablak.forEach((m, i) => { m.emissiveIntensity = 0; m.color.set(e ? 0x101a2b : 0x5d7892); }); }
function nez(a) { const k = Math.max(1, 0.98 / Math.min(1.35, innerWidth / innerHeight)) ** 1.12, c = new THREE.Vector3(...a.cel); camera.position.set(...a.cam).sub(c).multiplyScalar(k).add(c); ctl.target.copy(c); kov.set(0, 0, 0); ctl.minDistance = a.min; ctl.maxDistance = a.max * k; const r = a.id === 'rc' ? 1.6 : 9; Object.assign(nap.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: 45 }); nap.shadow.camera.updateProjectionMatrix(); ctl.update(); }
function valt(i) { idx = (i + AUTOK.length) % AUTOK.length; A = AUTOK[idx]; if (auto) auto.tarto.visible = false; auto = epit(A); auto.tarto.visible = true; taviranyito.visible = A.id === 'rc'; Object.assign(all, { ajto: 0, csomag: 0, motor: 0, lampa: A.id === 'csaladi' || A.id === 'rc' ? 1 : 0, ho: A.id === 'furgon' ? 1 : 0, ej: A.ej ? 1 : 0 }); Object.assign(most, { ajto: 0, csomag: 0, motor: 0 });
  $('nev').textContent = A.nev; $('alcim').textContent = A.alcim; $('jelenet').textContent = A.gomb; helyere(); nez(A); feny(); szinkron(); }
const IKON = { ajto: ['Ajtók', '<path d="M6 21V4l9-1v18M15 5h3v16M4 21h16M11.500 12v1"/>'], csomag: ['Csomagtér', '<path d="M4 10h16v10H4zM3 6l17-3M9 14h6"/>'], motor: ['Motor', '<path d="M3 17h18v3H3zM4 15L18 5l2 3"/>'], lampa: ['Lámpa', '<path d="M12 5c-5 0-8 3-8 7s3 7 8 7zM16 7h5M16 12h5M16 17h5"/>'], ej: ['Éjszaka', '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/>'] };
$('gombok').innerHTML = Object.entries(IKON).map(([k, [n, s]]) => `<button class="g" data-k="${k}" aria-pressed="false"><i><svg viewBox="0 0 24 24">${s}</svg></i>${n}</button>`).join('');
$('gombok').addEventListener('click', (e) => { const k = e.target.closest('.g')?.dataset.k; if (!k) return; all[k] = all[k] ? 0 : 1; if (k === 'ej') feny(); szinkron(); });
function szinkron() { for (const b of document.querySelectorAll('.g')) b.setAttribute('aria-pressed', !!all[b.dataset.k]); auto.setLights(!!all.lampa); auto.setSnow(!!all.ho); for (const l of auto.reflektor) l.intensity = all.lampa ? (all.ej ? 45 : 5) : 0; }
$('elozo').onclick = () => valt(idx - 1); $('kovetkezo').onclick = () => valt(idx + 1);
addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') valt(idx - 1); if (e.key === 'ArrowRight') valt(idx + 1); });
$('jelenet').onclick = () => { if (jatek) return; jatek = { t: 0, v: 0, x: 0 }; $('jelenet').disabled = true; if (A.id === 'furgon') all.csomag = 1; else { all.ajto = all.csomag = all.motor = 0; } if (A.id === 'csaladi') all.lampa = 1; szinkron(); };
// ---- jelenetek: furgon = féktelenül csúszik az utcáig; családi = kikanyarodik; rc = kör és vissza
function leptet(dt) { const j = jatek, h = auto.tarto; j.t += dt;
  if (A.id === 'furgon') { const F = 9.4; if (j.x < F) { j.v += (0.35 + j.t * 0.55) * dt; const d = Math.min(j.v * dt, F - j.x); j.x += d; auto.roll(d * 0.6); if (j.x >= F) { j.all = j.t; } } const k = Math.min(1, Math.max(0, (j.x - 4) / 5)); h.rotation.y = -k * k * 0.75; h.position.set(j.x, talaj(j.x), 0); const l = j.x > 5 ? Math.max(0, 1 - (j.x - 5) / 3) : 1; h.rotation.z = -LEJT * l; if (j.all) { const s = j.t - j.all; h.rotation.z += Math.exp(-s * 3) * Math.sin(s * 14) * 0.035; } else most.csomag = 0.8 + Math.sin(j.t * 6) * 0.12 * Math.min(1, j.v); if (j.all && j.t - j.all > 2.4) { all.csomag = 0; helyere(); szinkron(); } }
  else if (A.id === 'csaladi') { j.v = Math.min(5, j.v + 1.7 * dt); const d = j.v * dt; j.a ??= 0; j.z ??= 0; const st = j.x > 5.2 && j.a < Math.PI / 2 ? 0.52 : 0; j.st = (j.st || 0) + (st - (j.st || 0)) * Math.min(1, dt * 7); auto.setSteer(j.st); j.a = Math.min(Math.PI / 2, j.a + Math.tan(j.st) * d / 2.78); j.x += Math.cos(j.a) * d; j.z += -Math.sin(j.a) * d; h.position.set(j.x, talaj(j.x), j.z); const l = Math.max(0, Math.min(1, (8 - j.x) / 3)); h.rotation.set(0, j.a, -LEJT * l); auto.roll(d); if (j.z < -22) helyere(); }
  else { const T = 6.4, R = 0.52, p = Math.min(1, j.t / T), e = p * p * (3 - 2 * p), a = e * Math.PI * 2, d = R * (a - (j.a || 0)); j.a = a; const x = Math.sin(a) * R, z = (1 - Math.cos(a)) * R; h.position.set(x, talaj(x) + 0.002, z); h.rotation.set(0, -a, -LEJT * Math.cos(a)); auto.setSteer(p < 1 ? -0.42 : 0); auto.roll(d); auto.setAntenna(Math.sin(j.t * 9) * 0.07 + (p < 0.5 ? 0.1 : -0.06)); taviranyito.sticks[0].rotation.z = -0.4 * (p < 1); taviranyito.sticks[1].rotation.x = 0.35 * (p < 1); if (p >= 1) { taviranyito.sticks.forEach((s) => s.rotation.set(0, 0, 0)); helyere(); } } }
function meret() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; const lent = innerWidth < 900 ? Math.min(0.13, 90 / innerHeight) : 0.06; camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * lent * 0.6, innerWidth, innerHeight); }
let W0 = 0; addEventListener('resize', () => { meret(); if (Math.abs(innerWidth - W0) > 60) nez(A); W0 = innerWidth; }); W0 = innerWidth;
let ido = 0; function kocka(dt, rajz = true) { ido += dt; for (const k in most) if (!(k === 'csomag' && jatek && A.id === 'furgon' && !jatek.all && jatek.v > 0.3)) most[k] += Math.sign(all[k] - most[k]) * Math.min(Math.abs(all[k] - most[k]), dt * 1.6); auto.setDoor('L', most.ajto); auto.setDoor('R', most.ajto); auto.setTrunk(most.csomag); auto.setHood(most.motor); if (jatek) { leptet(dt); if (jatek) { const q = auto.tarto.position, f = A.id === 'rc' ? 0.7 : 1; kovet(q.x * f, q.y * f, q.z * f); } }
  const c = calm ? 0 : 1; for (let i = 0; i < HN; i++) { hp[i * 3 + 1] -= dt * c * (0.5 + (i % 7) * 0.09); hp[i * 3] += Math.sin(ido + i) * 0.003 * c; if (hp[i * 3 + 1] < -0.4) hp[i * 3 + 1] = 11; } hg.attributes.position.needsUpdate = true; hoeses.visible = !!all.ej;
  for (const m of fust) { m.userData.t = (m.userData.t + dt * 0.09 * c) % 1; const t = m.userData.t; m.position.set(-9.1 + t * 1.4, 10.9 + t * 3.4, 10 + t); m.scale.setScalar(0.5 + t * 1.6); m.material.opacity = 0.5 * (1 - t); }
  const vill = all.ej ? (Math.sin(ido * 31) + Math.sin(ido * 17.3) > 0.7 ? 1 : 0.12) : 0; szikra.intensity = (calm ? all.ej * 2 : vill * 9) * (A.id === 'rc' ? 0.15 : 1); egok.forEach((m, i) => { const on = all.ej && (calm || Math.sin(ido * 3 + i * 1.57) > -0.35); m.material.color.copy(m.userData.c).multiplyScalar(on ? 1.6 : 0.3); }); for (const m of etus) m.emissiveIntensity = all.ej ? 1.6 : 0.1; for (const m of szikrak) { m.visible = !!all.ej; m.userData.t = (m.userData.t + dt * 1.7 * c) % 1; const t = m.userData.t, a = m.userData.a; m.position.set(-1.6 + Math.cos(a) * t * 0.45, 0.95 + t * 0.5 - t * t * 1.3, 2.2 + Math.sin(a) * t * 0.45); m.scale.setScalar(1.3 - t); }
  if (auto.led) auto.led.material.emissiveIntensity = Math.sin(ido * 5) > 0 ? 3 : 0.3; ctl.update(); if (rajz) renderer.render(scene, camera); }
let el = performance.now(); function hurok(n) { const dt = Math.min(0.05, (n - el) / 1000); el = n; if (!window.__all) kocka(dt); requestAnimationFrame(hurok); }
meret(); const kezd = AUTOK.findIndex((a) => '#' + a.id === location.hash); valt(Math.max(0, kezd)); requestAnimationFrame(hurok);
window.__demo = { valt, all, szinkron, feny, kocka, camera, ctl, jatek: () => jatek, get auto() { return auto; } };
