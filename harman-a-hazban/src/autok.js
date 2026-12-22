// Hárman a házban – a sorozat járművei. Alap: a threejs-vehicle skill (ugyanaz a rig: setDoor, setHood, setTrunk, setSteer, setLights, roll, setPlate…).
// Tengelyek: +X előre, +Y fel, +Z jobbra, méterben. Minden függvény egy api objektumot ad vissza, a modell az api.root.
import * as THREE from 'three';
import { createVehicle, dent, PRESETS, prim } from '../../.claude/skills/threejs-vehicle/lib/vehicle.js';

const { cbox, hull, cyl, rod, mesh } = prim;
const clamp01 = (t) => Math.min(1, Math.max(0, t)), ease = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, ...o });
const base = PRESETS.coupe70;
const lying = (m, x, y, z) => { m.rotation.z = Math.PI / 2; m.position.set(x, y, z); return m; }; // henger az X tengely mentén
const removeNamed = (root, ...names) => { const L = []; root.traverse((o) => { if (names.includes(o.name)) L.push(o); }); for (const o of L) o.parent?.remove(o); };
const half = (S, y) => lerp(S.ghBaseHalf, S.roofHalf, clamp01((y - S.beltY) / (S.roofY - S.beltY))); // az üveg/oldalfal félszélessége y magasságban
function shadows(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
function texture(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
// Négyszög saját sarokpontokkal: bal alsó, jobb alsó, jobb felső, bal felső (szemből nézve)
function decal(p, map, name, o = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
  const m = mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 0.6, transparent: true, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -2, ...o }), name); m.castShadow = false; return m;
}
// Fekvő, hálóba csomagolt fenyő: a törzse hátrafelé (−X) néz
export function netTree(len = 1.9, r = 0.24, seed = 1) {
  const g = new THREE.Group(); g.name = 'fenyofa'; const green = flat(0x2f5d3a), net = flat(0xd9dcd2);
  const n = 5; for (let i = 0; i < n; i++) { const x = lerp(-len * 0.42, len * 0.36, i / (n - 1)), k = lerp(1, 0.42, i / (n - 1)), h = len * 0.34; const c = cyl(0.03 * k, r * k, h, 8, green, 'lombszint'); c.rotation.z = -Math.PI / 2; c.rotation.x = seed + i; c.position.x = x + h * 0.3; g.add(c); }
  g.add(lying(cyl(0.035, 0.045, 0.24, 7, flat(0x6b4a30), 'torzs'), -len * 0.5, 0, 0));
  for (let i = 0; i < 6; i++) { const t = i / 5, x = lerp(-len * 0.36, len * 0.4, t), R = lerp(r * 0.93, r * 0.36, t); const o = mesh(new THREE.TorusGeometry(R, 0.007, 4, 12), net, 'halo'); o.rotation.y = Math.PI / 2 + (i % 2 ? 0.2 : -0.2); o.position.x = x; g.add(o); }
  return g;
}
function snowCap(x0, x1, y0, y1, zh, t = 0.05) { // hóréteg egy enyhén lejtő felületen (y0 az x0-nál, y1 az x1-nél)
  const p = []; for (const [x, y, s] of [[x0, y0, 1], [x1, y1, -1]]) for (const z of [-zh, zh]) p.push([x, y - 0.004, z], [x + s * 0.07, y + t, z * 0.92]);
  return hull(p, flat(0xf3f7fc, { roughness: 0.95 }), 'ho');
}
// roof: hó a tetőn; hood: hó a motorháztetőn, vele együtt nyílik
function addSnow(api, roof, hood) {
  let hp; api.body.traverse((q) => { if (q.name === 'hood') hp = q; });
  roof.name = 'horeteg'; hood.name = 'horeteg'; shadows(roof); shadows(hood); api.body.add(roof);
  hood.position.sub(hp.position); hp.add(hood);
  api.setSnow = (on) => { roof.visible = hood.visible = !!on; }; api.setSnow(false);
}

// ================================================================ 1. A betörők furgonja – „Fenyőfa házhoz”
export const FURGON = {
  ...base, style: 'hatch', overriders: false, hoodTrim: false, hoodBulge: false, markers: false, whiteWall: false, rimStyle: 'dish', rimRatio: 0.62,
  frontX: 2.36, rearX: -2.52, halfWidth: 0.96, axleFrontX: 1.56, axleRearX: -1.50, wheelR: 0.345, tireW: 0.23, trackHalf: 0.80,
  archR: 0.415, archCY: 0.36, archSegs: 7, archFlare: 0.03, sillY: 0.33, beltY: 1.16, hoodRearY: 1.14, hoodFrontY: 0.98, deckY: 1.16,
  roofY: 2.16, cowlX: 1.22, wsTopX: 0.74, roofRearX: -2.47, rearGlassBaseX: -2.50, doorFrontX: 1.08, doorRearX: 0.08, quarterLen: 0.05,
  ghBaseHalf: 0.915, roofHalf: 0.83, panelT: 0.07, bevel: 0.025, bumperY: 0.36, bumperH: 0.17, bumperOut: 0.07,
  headR: 0.105, headInset: 0.19, grilleInset: 0.36, slatInset: 0.39, grilleChamfer: 0.03, grilleStyle: 'bars', slats: 3, chinH: 0.08, chinDark: true, fogs: false,
  tailCells: [['tail', 0.5, 0.97], ['amber', 0.27, 0.48], ['reverse', 0.04, 0.25]], tips: [-0.55], plate: 'FNY-024',
  colors: { ...base.colors, body: 0x2f5b45, roof: 0xd9d4c4, pillar: 0x2f5b45, mirror: 0x1d1f22, flare: 0x24282a, bumper: 0x2b2e31, trim: 0x24282a, chrome: 0x9aa0a4, rim: 0x8d9296, rimDark: 0x3b3f43, interior: 0x4a4640, seat: 0x6d5a45, glass: 0x8fa6b2 },
};
export function createFurgon(o = {}) {
  const car = createVehicle(FURGON, o), S = car.spec, M = car.materials, { body } = car; car.root.name = 'furgon'; car.nev = 'Furgon';
  // ---- raktér: nincs hátsó ülés, végig deszkapadló, rács a vezetőfülke mögött
  removeNamed(body, 'rearSeat', 'benchBack', 'rearSideTrim');
  const raktér = new THREE.Group(); raktér.name = 'rakter'; body.add(raktér);
  const wood = flat(0x9a7448), wood2 = flat(0x85623b), x0 = S.rearX + 0.05, x1 = S.doorRearX - 0.1, fy = 0.66;
  for (let i = 0; i < 7; i++) { const z = lerp(-0.84, 0.84, i / 7); raktér.add(cbox(x0, x1, fy - 0.03, fy, z + 0.004, z + 0.236, 0.006, i % 2 ? wood : wood2, 'deszka')); }
  for (const y of [0.95, 1.25, 1.55, 1.85]) raktér.add(rod([x1, y, -half(S, y) + 0.06], [x1, y, half(S, y) - 0.06], 0.012, 6, M.dark, 'racs'));
  for (const z of [-0.6, -0.2, 0.2, 0.6]) raktér.add(rod([x1, fy, z], [x1, 2.06, z], 0.012, 6, M.dark, 'racs'));
  for (const x of [-0.6, -1.25, -1.9]) for (const s of [1, -1]) { const p = []; for (const y of [S.beltY, 2.05]) for (const d of [0.054, 0.085]) p.push([x - 0.025, y, s * (half(S, y) - d)], [x + 0.025, y, s * (half(S, y) - d)]); raktér.add(hull(p, M.interior, 'borda')); }
  // ---- rakomány: hálós fenyők, létra, zsák, szerszámosláda, feszítővas, kötél
  const cargo = new THREE.Group(); cargo.name = 'rakomany'; raktér.add(cargo);
  for (const [z, y, s] of [[0.36, fy + 0.24, 1], [0.36, fy + 0.62, 2.2], [0.5, fy + 0.97, 3]]) { const t = netTree(1.75, 0.22, s); t.position.set(-1.35, y, z); cargo.add(t); }
  for (const z of [-0.70, -0.40]) cargo.add(rod([-2.3, fy + 0.34, z], [-0.3, fy + 0.72, z], 0.02, 6, flat(0xb9bec3, { metalness: 0.5, roughness: 0.4 }), 'letra'));
  for (let i = 0; i < 7; i++) { const t = (i + 0.5) / 7, x = lerp(-2.3, -0.3, t), y = lerp(fy + 0.34, fy + 0.72, t); cargo.add(rod([x, y, -0.70], [x, y, -0.40], 0.014, 6, flat(0xb9bec3, { metalness: 0.5, roughness: 0.4 }), 'letrafok')); }
  cargo.add(cbox(-2.28, -1.92, fy, fy + 0.2, -0.32, -0.08, 0.02, flat(0xb8322c), 'szerszamoslada'), rod([-2.2, fy + 0.235, -0.2], [-2.0, fy + 0.235, -0.2], 0.012, 6, M.dark, 'lada-ful'));
  const sack = mesh(new THREE.IcosahedronGeometry(0.24, 1), flat(0xb79a6c), 'zsak'); sack.scale.set(1, 0.9, 0.85); sack.position.set(-1.45, fy + 0.2, -0.3); cargo.add(sack, cyl(0.05, 0.09, 0.12, 8, sack.material, 'zsakszaj')); cargo.children.at(-1).position.set(-1.45, fy + 0.45, -0.3);
  cargo.add(rod([-1.88, fy + 0.02, -0.66], [-1.2, fy + 0.02, -0.52], 0.013, 6, M.dark, 'feszitovas'));
  const rope = mesh(new THREE.TorusGeometry(0.13, 0.028, 6, 16), flat(0xd3b678), 'kotel'); rope.rotation.x = Math.PI / 2; rope.position.set(-0.85, fy + 0.03, -0.3); cargo.add(rope);
  // a laminált tervrajz a műszerfalon, rajta a piros X (Zsiga soha nem hagyja otthon)
  const plan = texture(256, 180, (g, w, h) => { g.fillStyle = '#dce9f7'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b5ea8'; g.lineWidth = 4; g.strokeRect(14, 60, 228, 106); g.beginPath(); g.moveTo(14, 60); g.lineTo(128, 14); g.lineTo(242, 60); for (const y of [95, 130]) { g.moveTo(14, y); g.lineTo(242, y); } for (const x of [90, 166]) { g.moveTo(x, 60); g.lineTo(x, 166); } g.stroke(); g.strokeStyle = '#d3222a'; g.lineWidth = 9; g.beginPath(); g.moveTo(140, 30); g.lineTo(164, 54); g.moveTo(164, 30); g.lineTo(140, 54); g.stroke(); });
  { const x = S.cowlX - 0.16, y = S.beltY + 0.026; body.add(decal([[x - 0.12, y, 0.14], [x - 0.12, y, 0.56], [x + 0.1, y + 0.02, 0.56], [x + 0.1, y + 0.02, 0.14]], plan, 'tervrajz', { side: THREE.DoubleSide, roughness: 0.15 })); }
  // ---- felirat mindkét oldalon: krém festékkel, kissé ferdén, ahogy Topi sablonozta
  const sign = texture(1536, 512, (g, w, h) => {
    g.translate(w / 2, h / 2); g.rotate(-0.018); g.translate(-w / 2, -h / 2); g.fillStyle = '#f3ead0';
    for (const [k, y] of [[70, 60], [100, 150], [132, 250]]) { g.beginPath(); g.moveTo(210, y - 30); g.lineTo(210 + k, y + 120); g.lineTo(210 - k, y + 120); g.fill(); } g.fillRect(188, 370, 44, 62);
    g.textBaseline = 'middle'; g.font = '900 216px Georgia, "DejaVu Serif", serif'; g.fillText('Fenyőfa', 400, 172, 1080); g.font = 'italic 700 170px Georgia, "DejaVu Serif", serif'; g.fillText('házhoz', 620, 372, 640);
    g.fillRect(400, 366, 180, 12); g.fillRect(1290, 366, 170, 12);
  });
  for (const s of [1, -1]) { const y0 = S.beltY + 0.1, y1 = 1.98, z = (y) => s * (half(S, y) + 0.004), a = s > 0 ? -2.33 : -0.1, b = s > 0 ? -0.1 : -2.33; body.add(decal([[a, y0, z(y0)], [b, y0, z(y0)], [b, y1, z(y1)], [a, y1, z(y1)]], sign, 'felirat')); }
  // ---- kétszárnyú hátsó ajtó a csomagtérajtó helyett; a bal ablakon karton
  let tg; body.traverse((q) => { if (q.name === 'trunk') tg = q; }); tg.clear(); tg.visible = false;
  const leaves = [], dy0 = S.bumperY + S.bumperH + 0.05, dy1 = S.roofY - 0.078, hz = (y) => (y <= S.beltY ? S.halfWidth - S.panelT - 0.006 : Math.min(S.halfWidth - S.panelT - 0.006, half(S, y) - 0.004));
  for (const s of [1, -1]) {
    const pv = new THREE.Group(); pv.name = s > 0 ? 'hatsoAjtoJ' : 'hatsoAjtoB'; const hx = S.rearX + 0.03, hzz = s * hz(dy0); pv.position.set(hx, 0, hzz);
    const put = (m) => { m.geometry.translate(-hx, 0, -hzz); pv.add(m); return m; }, Z = (a) => s * a;
    const slab = (ya, yb, za, zb, xa, xb, mat, nm) => { const p = []; for (const y of [ya, yb]) for (const x of [xa, xb]) p.push([x, y, Z(za(y))], [x, y, Z(zb(y))]); return put(hull(p, mat, nm)); };
    const wy0 = 1.36, wy1 = 1.86, in0 = () => 0.004, xo = S.rearX - 0.008, xi = S.rearX + 0.028;
    slab(dy0, wy0, in0, hz, xo, xi, M.body, 'ajtolap'); slab(wy1, dy1, in0, hz, xo, xi, M.body, 'ajtolap');
    slab(wy0, wy1, in0, () => 0.12, xo, xi, M.body, 'ajtolap'); slab(wy0, wy1, (y) => hz(y) - 0.13, hz, xo, xi, M.body, 'ajtolap');
    slab(wy0 - 0.01, wy1 + 0.01, () => 0.11, (y) => hz(y) - 0.12, xo + 0.012, xo + 0.02, s < 0 ? flat(0xb08a58) : M.glass, s < 0 ? 'karton' : 'hatsoUveg');
    if (s < 0) for (const [ya, yb] of [[wy0 + 0.02, wy0 + 0.06], [wy1 - 0.06, wy1 - 0.02]]) slab(ya, yb, () => 0.06, (y) => hz(y) - 0.07, xo - 0.004, xo + 0.002, flat(0xc9c2ae), 'ragasztoszalag');
    slab(0.74, 1.24, () => 0.1, (y) => hz(y) - 0.11, xo - 0.006, xo + 0.004, M.body, 'dombornyomas');
    for (const y of [0.8, 1.28, 1.95]) slab(y - 0.04, y + 0.04, (q) => hz(q) - 0.07, (q) => hz(q) + 0.008, xo - 0.014, xo + 0.004, M.dark, 'zsaner');
    if (s > 0) slab(1.0, 1.035, () => 0.03, () => 0.17, xo - 0.03, xo, M.chrome, 'kilincs');
    body.add(pv); leaves.push([pv, s]);
  }
  body.add(cbox(S.rearX + 0.02, S.rearX + 0.05, dy0 - 0.03, dy0 + 0.0, -0.86, 0.86, 0.005, M.dark, 'kuszob'));
  car.setTrunk = (t) => { car.state.trunk = t; for (const [pv, s] of leaves) pv.rotation.y = s * ease(clamp01(t)) * 1.95; };
  // ---- tetőcsomagtartó, rajta a csali fenyő, letekeredett kötéllel
  const rack = new THREE.Group(); rack.name = 'tetocsomagtarto'; body.add(rack); const ry = S.roofY + 0.1;
  for (const s of [1, -1]) { rack.add(rod([0.45, ry, s * 0.68], [-2.2, ry, s * 0.68], 0.016, 6, M.dark, 'sin')); for (const x of [0.4, -0.85, -2.1]) rack.add(rod([x, S.roofY - 0.02, s * 0.71], [x, ry, s * 0.68], 0.014, 6, M.dark, 'lab')); }
  for (const x of [0.4, -0.23, -0.85, -1.47, -2.1]) rack.add(rod([x, ry, -0.68], [x, ry, 0.68], 0.014, 6, M.dark, 'kereszttarto'));
  const top = netTree(2.6, 0.3, 4); top.name = 'tetofenyo'; top.position.set(-0.85, ry + 0.3, 0.1); rack.add(top);
  for (const [x, r] of [[-1.6, 0.31], [-0.5, 0.21]]) { const k = mesh(new THREE.TorusGeometry(r, 0.014, 5, 14, Math.PI), flat(0xc0392b), 'gumipok'); k.rotation.y = Math.PI / 2; k.position.set(x, ry + 0.3 - (0.31 - r) * 0.2, 0.1); rack.add(k); for (const s of [1, -1]) rack.add(rod([x, ry + 0.3, 0.1 + s * r], [x, ry, 0.1 + s * (r + 0.12)], 0.014, 5, k.material, 'gumipok')); }
  car.setTree = (on) => { top.visible = !!on; rack.traverse((q) => { if (q.name === 'gumipok') q.visible = !!on; }); };
  // ---- viseltes: más színű jobb ajtó, rozsda a küszöbön, horpadt sarok
  const cream = M.body.clone(); cream.color.set(0xcfc6ab); car.doors.R.traverse((q) => { if (q.isMesh && q.material === M.body) q.material = cream; });
  const rust = flat(0x8a4a26, { roughness: 1 });
  for (const s of [1, -1]) for (const [x, w, h] of [[-0.62, 0.32, 0.09], [-0.25, 0.16, 0.06], [-2.18, 0.24, 0.1]]) { const y = S.sillY + 0.13, z = S.halfWidth + 0.0015, q = [[x - w / 2, y - h * 0.4], [x + w / 2, y - h / 2], [x + w * 0.34, y + h * 0.3], [x, y + h / 2], [x - w * 0.42, y + h * 0.25]], p = []; for (const [a, b] of q) p.push([a, b, s * z], [a, b, s * (z - 0.004)]); body.add(hull(p, rust, 'rozsda')); }
  car.root.updateMatrixWorld(true); dent(car.parts.frontBumper, new THREE.Vector3(2.42, 0.46, -0.72), new THREE.Vector3(-1, 0.15, 0.2).normalize(), 0.42, 0.09);
  addSnow(car, snowCap(-2.42, 0.62, S.roofY, S.roofY, 0.74, 0.05), snowCap(1.32, 2.28, 1.13, 1.0, 0.8, 0.045));
  shadows(raktér); shadows(rack); for (const [pv] of leaves) shadows(pv);
  car.meret = { hossz: 5.07, szelesseg: 1.92, magassag: 2.16, magassagFaval: 2.98 };
  return car;
}

// ================================================================ 2. A család autója – síelni indulnak
export const CSALADI = {
  ...base, style: 'hatch', overriders: false, hoodBulge: false, markers: false, whiteWall: false, rimStyle: 'spokes', spokes: 8, rimRatio: 0.66, glassOpacity: 0.42,
  frontX: 2.36, rearX: -2.42, halfWidth: 0.89, axleFrontX: 1.42, axleRearX: -1.36, wheelR: 0.325, tireW: 0.22, trackHalf: 0.75,
  archR: 0.385, archCY: 0.335, archSegs: 8, archFlare: 0.02, sillY: 0.27, beltY: 0.93, hoodRearY: 0.92, hoodFrontY: 0.84, deckY: 0.94,
  roofY: 1.47, cowlX: 0.86, wsTopX: 0.20, roofRearX: -2.10, rearGlassBaseX: -2.30, doorFrontX: 0.76, doorRearX: -0.20, rearDoorX: -1.04,
  ghBaseHalf: 0.825, roofHalf: 0.70, panelT: 0.07, bevel: 0.022, bumperY: 0.31, bumperH: 0.17, bumperOut: 0.07,
  headShape: 'slim', headW: 0.30, grilleInset: 0.38, slatInset: 0.41, grilleChamfer: 0.012, grilleStyle: 'slats', slats: 5, chinH: 0.08, chinDark: true, hoodTrim: true, rubStrip: 0.6,
  tailCells: [['tail', 0.55, 0.98], ['amber', 0.36, 0.53], ['reverse', 0.2, 0.34], ['tail', 0.03, 0.18]], tips: [-0.5], plate: 'SIE-400',
  colors: { ...base.colors, body: 0x8f2430, roof: 0x8f2430, pillar: 0x1d1f22, mirror: 0x8f2430, flare: 0x1f2124, bumper: 0x26292c, trim: 0x1f2124, chrome: 0xb9bfc5, rim: 0xb3b8bd, rimDark: 0x33373b, interior: 0x6b5a49, seat: 0xa88f70, glass: 0x9db3c0 },
};
export function createCsaladi(o = {}) {
  const car = createVehicle(CSALADI, o), S = car.spec, M = car.materials, { body } = car; car.root.name = 'csaladi_auto'; car.nev = 'Családi autó';
  { const p = car.parts.rearBumper.getObjectByName('plate'); p?.parent.remove(p); } // hátul egy rendszám elég: a csomagtérajtón
  const rack = new THREE.Group(); rack.name = 'tetocsomag'; body.add(rack); const ry = S.roofY + 0.07;
  for (const s of [1, -1]) { rack.add(rod([0.0, ry, s * 0.6], [-1.95, ry, s * 0.6], 0.017, 6, M.dark, 'sin')); for (const x of [-0.05, -0.97, -1.9]) rack.add(cbox(x - 0.035, x + 0.035, S.roofY - 0.03, ry, s * 0.6 - 0.02, s * 0.6 + 0.02, 0.006, M.dark, 'lab')); }
  for (const x of [-0.35, -1.45]) rack.add(cbox(x - 0.025, x + 0.025, ry, ry + 0.03, -0.64, 0.64, 0.006, M.chrome, 'kereszttarto'));
  // síbox (jobb oldalt): áramvonalas orr, fedélvonal, zár
  const box = flat(0x2b3036, { roughness: 0.35 }), by = ry + 0.03, bp = [];
  for (const [x, zh, h0, h1] of [[0.18, 0.13, 0.06, 0.12], [-0.12, 0.23, 0.0, 0.25], [-1.55, 0.25, 0.0, 0.3], [-1.86, 0.2, 0.04, 0.24]]) for (const s of [1, -1]) bp.push([x, by + h0, 0.33 + s * zh], [x, by + (h0 + h1) / 2, 0.33 + s * (zh + 0.02)], [x - 0.02, by + h1, 0.33 + s * zh * 0.8]);
  rack.add(hull(bp, box, 'sibox'), cbox(-1.7, -0.1, by + 0.125, by + 0.137, 0.592, 0.606, 0.002, M.chrome, 'fedelvonal'), cbox(-0.86, -0.78, by + 0.09, by + 0.12, 0.59, 0.612, 0.003, M.chrome, 'zar'));
  // két pár síléc + botok (bal oldalt), felhajló orral
  for (const [z, c] of [[-0.14, 0x2f7fd1], [-0.24, 0x2f7fd1], [-0.38, 0xf0a020], [-0.48, 0xf0a020]]) { const m = flat(c, { roughness: 0.4 }); rack.add(cbox(-1.75, 0.02, by + 0.004, by + 0.02, z - 0.036, z + 0.036, 0.004, m, 'silec'));
    rack.add(hull([[0.0, by + 0.004, z - 0.036], [0.0, by + 0.004, z + 0.036], [0.0, by + 0.02, z - 0.036], [0.0, by + 0.02, z + 0.036], [0.19, by + 0.085, z - 0.014], [0.19, by + 0.085, z + 0.014], [0.18, by + 0.097, z - 0.014], [0.18, by + 0.097, z + 0.014]], m, 'silecorr'), cbox(-1.02, -0.74, by + 0.02, by + 0.065, z - 0.028, z + 0.028, 0.008, M.dark, 'kotes')); }
  for (const z of [-0.565, -0.6]) rack.add(rod([-1.5, by + 0.02, z], [-0.25, by + 0.02, z], 0.009, 6, M.chrome, 'sibot'));
  for (const x of [-0.35, -1.45]) rack.add(cbox(x - 0.03, x + 0.03, by + 0.02, by + 0.034, -0.63, -0.09, 0.004, M.dark, 'szorito'));
  // csomagtartó: bőröndök, plüssmaci, termosz – nem maradt hely Bencének
  const lug = new THREE.Group(); lug.name = 'csomagok'; body.add(lug); let fy = 0.52; body.traverse((q) => { if (q.name === 'bootFloor') { q.geometry.computeBoundingBox(); fy = q.geometry.boundingBox.max.y; } });
  const suit = (xa, xb, h, za, zb, c, y = fy) => { lug.add(cbox(xa, xb, y + 0.004, y + h, za, zb, 0.02, flat(c), 'borond')); const xm = (xa + xb) / 2; lug.add(cbox(xa - 0.004, xb + 0.004, y + h * 0.46, y + h * 0.52, za - 0.004, zb + 0.004, 0.002, M.dark, 'cipzar'), cbox(xm - 0.05, xm + 0.05, y + h, y + h + 0.025, (za + zb) / 2 - 0.012, (za + zb) / 2 + 0.012, 0.004, M.dark, 'ful')); };
  suit(-2.18, -1.72, 0.30, -0.40, -0.02, 0x2d6a8f); suit(-2.18, -1.78, 0.36, 0.02, 0.36, 0xd08a2a); suit(-1.68, -1.44, 0.40, -0.4, 0.3, 0x4d7a4a);
  const fur = flat(0xa9733f), bear = new THREE.Group(); bear.name = 'pluss'; const ball = (r, x, y, z, m = fur) => { const b = mesh(new THREE.IcosahedronGeometry(r, 1), m, 'maci'); b.position.set(x, y, z); bear.add(b); };
  ball(0.075, 0, 0.07, 0); ball(0.06, -0.01, 0.18, 0); ball(0.022, 0, 0.235, 0.045); ball(0.022, 0, 0.235, -0.045); ball(0.025, -0.06, 0.17, 0, flat(0xe3c79a)); for (const s of [1, -1]) { ball(0.03, -0.05, 0.02, s * 0.06); ball(0.027, -0.03, 0.1, s * 0.08); } bear.position.set(-2.03, fy + 0.305, -0.21); lug.add(bear);
  // adventi koszorú a hűtőrácson
  const kosz = new THREE.Group(); kosz.name = 'koszoru'; const ring = mesh(new THREE.TorusGeometry(0.1, 0.034, 6, 14), flat(0x2e6b3c), 'koszoru'); ring.rotation.y = Math.PI / 2; kosz.add(ring);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.5, b = mesh(new THREE.IcosahedronGeometry(0.016, 0), flat(0xd23a35), 'bogyo'); b.position.set(0.033, Math.sin(a) * 0.1, Math.cos(a) * 0.1); kosz.add(b); }
  for (const s of [1, -1]) kosz.add(hull([[0.03, -0.1, 0], [0.045, -0.1, 0], [0.03, -0.06, s * 0.07], [0.03, -0.14, s * 0.07], [0.045, -0.1, s * 0.07]], flat(0xd23a35), 'masni')); kosz.position.set(S.frontX + 0.035, 0.715, 0); body.add(kosz);
  // matrica a hátsó ablakon: az ötfős család
  const fam = texture(320, 128, (g) => { g.fillStyle = '#ffffff'; [[34, 100], [92, 88], [150, 66], [204, 54], [256, 46]].forEach(([x, h]) => { g.beginPath(); g.arc(x, 120 - h, h * 0.17, 0, 7); g.fill(); g.beginPath(); g.moveTo(x, 120 - h * 0.8); g.lineTo(x + h * 0.23, 122); g.lineTo(x - h * 0.23, 122); g.fill(); }); });
  { const t = (y) => lerp(S.rearGlassBaseX, S.roofRearX, (y - S.deckY) / (S.roofY - S.deckY)) + 0.004, y0 = 1.02, y1 = 1.12; let tg; body.traverse((q) => { if (q.name === 'trunk') tg = q; }); const d = decal([[t(y0), y0, -0.6], [t(y0), y0, -0.35], [t(y1), y1, -0.35], [t(y1), y1, -0.6]], fam, 'matrica', { side: THREE.DoubleSide }); d.geometry.translate(-tg.position.x, -tg.position.y, 0); tg.add(d); }
  addSnow(car, snowCap(-1.8, -0.05, by + 0.28, by + 0.24, 0.17, 0.035), snowCap(1.0, 2.26, 0.918, 0.855, 0.74, 0.03)); body.getObjectByName('horeteg').position.z = 0.33;
  shadows(rack); shadows(lug); shadows(kosz);
  car.setSkis = (on) => { rack.visible = !!on; };
  car.meret = { hossz: 4.96, szelesseg: 1.78, magassag: 1.47, magassagSiboxszal: 1.89 };
  return car;
}

// ================================================================ 3. A testvérek távirányítós autója (43 cm)
const RC_SCALE = 0.1;
export const RC = {
  ...base, style: 'pickup', overriders: false, hoodTrim: false, hoodBulge: true, markers: false, indicators: false, whiteWall: false, rimStyle: 'spokes', spokes: 5, rimRatio: 0.55, glassOpacity: 1, frontPlate: false,
  frontX: 1.92, rearX: -1.95, halfWidth: 0.86, axleFrontX: 1.24, axleRearX: -1.24, wheelR: 0.54, tireW: 0.46, trackHalf: 0.93,
  archR: 0.62, archCY: 0.62, archSegs: 7, archFlare: 0.05, sillY: 0.66, beltY: 1.30, hoodRearY: 1.29, hoodFrontY: 1.20, deckY: 1.30, bedFloorY: 1.02,
  roofY: 1.80, cowlX: 0.62, wsTopX: 0.12, roofRearX: -0.50, rearGlassBaseX: -0.58, doorFrontX: 0.56, doorRearX: -0.44,
  ghBaseHalf: 0.78, roofHalf: 0.66, bumperY: 0.72, bumperH: 0.13, bumperOut: 0.12, headR: 0.1, chinH: 0.09, chinDark: true, fogs: false, towHooks: true, spotlights: true,
  colors: { ...base.colors, body: 0xf07a1a, roof: 0xf07a1a, pillar: 0x22252a, trim: 0x22252a, flare: 0x22252a, bumper: 0x22252a, mirror: 0x22252a, glass: 0x1f2a33, rim: 0xf2d13c, rimDark: 0x8a7415, chassis: 0x2c3036, interior: 0x22252a, tire: 0x1b1c1f },
};
export function createRc(o = {}) {
  const car = createVehicle(RC, o), S = car.spec, M = car.materials, { body } = car, model = car.root; car.nev = 'Távirányítós autó';
  removeNamed(body, 'plate'); removeNamed(car.chassis, 'plate');
  // villám-matrica az oldalán, a tesók rajszáma a tetőn
  const bolt = texture(512, 200, (g) => { g.fillStyle = '#ffe14a'; g.beginPath(); for (const [x, y] of [[10, 120], [230, 30], [210, 88], [500, 50], [270, 170], [292, 112]]) g.lineTo(x, y); g.fill(); }), num = texture(256, 256, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.fillStyle = '#22252a'; g.font = '900 150px Arial, "Liberation Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('14', 128, 138); });
  for (const s of [1, -1]) { const z = s * (S.halfWidth + 0.016), a = s > 0 ? -0.5 : 0.5, b = -a; const d = decal([[a, 0.86, z], [b, 0.86, z], [b, 1.2, z], [a, 1.2, z]], bolt, 'villam'); body.add(d); }
  body.add(decal([[-0.42, S.roofY + 0.006, -0.23], [-0.42, S.roofY + 0.006, 0.23], [0.04, S.roofY + 0.006, 0.23], [0.04, S.roofY + 0.006, -0.23]], num, 'rajtszam'));
  // plató: akku kék zsugorfóliában, vevőegység, kábelek
  const g = new THREE.Group(); g.name = 'elektronika'; body.add(g); const by = S.bedFloorY + 0.02;
  g.add(cbox(-1.6, -0.85, by, by + 0.26, -0.4, 0.1, 0.03, flat(0x2468c4, { roughness: 0.3 }), 'akku'), cbox(-1.3, -1.12, by - 0.01, by + 0.275, -0.41, 0.11, 0.02, M.dark, 'tepozar'), cbox(-1.35, -0.95, by, by + 0.16, 0.24, 0.52, 0.02, flat(0x30343a), 'vevo'));
  for (const [z, c] of [[-0.02, 0xd22b2b], [0.05, 0x222222]]) g.add(rod([-0.86, by + 0.2, z], [-0.68, by + 0.12, z + 0.2], 0.022, 6, flat(c), 'kabel'));
  // antenna zászlóval (külön csoport: car.setAntenna(hajlás) lengeti)
  const ant = new THREE.Group(); ant.name = 'antenna'; ant.position.set(-1.7, S.beltY, 0.62); ant.add(rod([0, 0, 0], [0, 1.9, 0], 0.016, 6, flat(0xdfe3e6), 'palca'), cyl(0.04, 0.05, 0.12, 8, M.dark, 'talp')); const tip = mesh(new THREE.IcosahedronGeometry(0.045, 1), flat(0xd22b2b), 'gomb'); tip.position.y = 1.92; ant.add(tip, hull([[0, 1.84, 0.006], [0, 1.84, -0.006], [0, 1.5, 0.006], [0, 1.5, -0.006], [-0.5, 1.67, 0.004], [-0.5, 1.67, -0.004]], flat(0xe23b30), 'zaszlo')); body.add(ant);
  car.setAntenna = (a) => { ant.rotation.z = a; };
  // kémkamera a tetőn, ragasztószalaggal rögzítve; piros LED
  const cam = new THREE.Group(); cam.name = 'kemkamera'; cam.position.set(0.02, S.roofY, 0); cam.add(cbox(-0.16, 0.12, 0.02, 0.26, -0.15, 0.15, 0.03, flat(0x2a2d33, { roughness: 0.4 }), 'kamera'), cbox(-0.1, 0.0, -0.01, 0.275, -0.165, 0.165, 0.01, flat(0xb9bdc1, { roughness: 0.5 }), 'ragasztoszalag'));
  const lens = cyl(0.075, 0.085, 0.08, 14, M.dark, 'objektiv'); lens.rotation.z = -Math.PI / 2; lens.position.set(0.15, 0.14, 0); const eye = cyl(0.05, 0.05, 0.02, 14, flat(0x3f6f9e, { roughness: 0.05, metalness: 0.4 }), 'lencse'); eye.rotation.z = -Math.PI / 2; eye.position.set(0.19, 0.14, 0);
  const led = mesh(new THREE.IcosahedronGeometry(0.02, 1), new THREE.MeshStandardMaterial({ color: 0xff2a20, emissive: 0xff2010, emissiveIntensity: 2.5 }), 'led'); led.position.set(0.125, 0.225, 0.1); cam.add(lens, eye, led); body.add(cam); car.kamera = cam; car.led = led;
  shadows(g); shadows(ant); shadows(cam);
  const root = new THREE.Group(); root.name = 'taviranyitos_auto'; model.scale.setScalar(RC_SCALE); root.add(model); car.root = root;
  const roll = car.roll; car.roll = (d) => roll(d / RC_SCALE);
  car.setSnow = () => {}; car.meret = { hossz: 0.43, szelesseg: 0.24, magassag: 0.21, magassagAntennaval: 0.33 };
  return car;
}
// A hozzá való távirányító (18 cm széles)
export function createTaviranyito() {
  const g = new THREE.Group(); g.name = 'taviranyito'; const dark = flat(0x2a2d33, { roughness: 0.5 }), or = flat(0xf07a1a, { roughness: 0.4 });
  const p = []; for (const s of [1, -1]) for (const y of [0, 0.032]) p.push([0.045, y, s * 0.07], [0.02, y, s * 0.09], [-0.055, y, s * 0.085], [-0.07, y, s * 0.06], [0.05, y, s * 0.03]); g.add(hull(p, dark, 'haz'), cbox(-0.02, 0.03, 0.03, 0.036, -0.022, 0.022, 0.002, or, 'elolap'));
  g.sticks = []; for (const s of [1, -1]) { const b = cyl(0.02, 0.023, 0.008, 14, or, 'perem'); b.position.set(-0.012, 0.035, s * 0.053); const k = new THREE.Group(); k.name = s > 0 ? 'karJ' : 'karB'; k.position.set(-0.012, 0.036, s * 0.053); const r = cyl(0.004, 0.004, 0.026, 8, flat(0xb9bdc1), 'szar'); r.position.y = 0.013; const c = cyl(0.01, 0.008, 0.008, 10, dark, 'fej'); c.position.y = 0.028; k.add(r, c); g.add(b, k); g.sticks.push(k); }
  g.add(rod([0.045, 0.02, 0], [0.13, 0.13, 0], 0.0022, 6, flat(0xdfe3e6), 'antenna')); const t = mesh(new THREE.IcosahedronGeometry(0.005, 1), or, 'antennagomb'); t.position.set(0.13, 0.13, 0); g.add(t); const l = mesh(new THREE.IcosahedronGeometry(0.003, 1), new THREE.MeshStandardMaterial({ color: 0x40ff60, emissive: 0x30e050, emissiveIntensity: 2 }), 'led'); l.position.set(0.02, 0.038, 0); g.add(l);
  return shadows(g);
}
export const JARMUVEK = { furgon: createFurgon, csaladi: createCsaladi, rc: createRc };
