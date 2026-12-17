// Procedural low-poly AERIAL TRAMWAY (big enclosed cable car) for three.js.
//   Two large glazed cabins (~60 persons) shuttle in counter-motion on two lanes of TRACK ROPES
//   (2 per lane), pulled by a HAUL ROPE loop that turns on a big bull wheel in each station.
//   Cabin: carriage with 2 bogies x 8 rollers riding on the track ropes (pitches with the rope),
//   C-shaped hanger that clears the tower saddles, cabin hanging plumb and swinging with acceleration,
//   panoramic glass band, sliding doors on the platform side, interior floor, poles, handrails,
//   attendant console and passengers, roof equipment + railing, cabin number decals.
//   Lattice towers: two tapering 4-chord legs with zigzag bracing, X-braced ties, a lattice crossarm
//   with saddle shoes + haul-rope sheaves, catwalk with railings, ladder, aircraft warning light.
//   Stations: enclosed halls (plinth, platforms with yellow edges, stairs, window bands, portal with
//   two lane openings, overhanging roof with snow, rope anchor drums, bull wheel, signs); the top
//   station houses the drive (motor + gearbox + cabinets).
//   CONTROL ROOM (valley station annex, first floor): slanted panoramic window up the line, window
//   into the cabin hall, 3-part operator console with sloped button panels (lit RUN / BOARD / DOORS /
//   STOP lamps follow the tram state), live monitors (line diagram with cabin positions, speed graph,
//   status list, weather + wind rose, CCTV), CCTV wall, speed gauge needle, joystick master
//   controller that follows the speed, emergency stop, keyboard, phone, radio, PA microphone, mug,
//   two swivel chairs, server rack with LEDs, filing cabinet, printer, water cooler, extinguisher,
//   wall clock, ceiling lights, outside stair + landing, roof mast with spinning anemometer + beacon.
// Axes: +X forward, +Y up, +Z right, metres. The line is built along local +X, then placed by from/to.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { prim } from './vehicle.js';

const { V, mesh, hull, cbox, cyl, rod } = prim;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => Math.max(0, Math.min(1, t));
const ease = (t) => t * t * (3 - 2 * t);

export const TRAM = {
  lane: 6,                     // track lanes at w = ±lane
  ropeGap: 0.35,               // the two track ropes of a lane at lane ± ropeGap
  cabL: 7.0, cabW: 3.4, cabH: 2.8, roofToRope: 3.6, pf: 1.2, // cabin size, rope → roof, platform height
  towerH: 24, towers: 2, minClear: 6, sagK: 0.016,
  vmax: 9, accel: 0.6, dwell: 10,
  colors: { cab1: 0xc8202a, cab2: 0x1f63b4, trim: 0x1d1f23, steel: 0x8e979f, concrete: 0xb7b9ba, wall: 0xe4dfd2, wallDark: 0x6e4b33,
    roof: 0x3a4048, glass: 0x9fb8cc, rope: 0x2a2b2e, accent: 0xf2b705, floor: 0x55595f },
};

function mats(c) {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, flatShading: true, ...o });
  const glow = (color, k = 1.2) => std(color, { emissive: color, emissiveIntensity: k, roughness: 0.3 });
  return {
    std, glow,
    cab1: std(c.cab1, { roughness: 0.35, metalness: 0.15 }), cab2: std(c.cab2, { roughness: 0.35, metalness: 0.15 }), trim: std(c.trim, { roughness: 0.55 }),
    steel: std(c.steel, { roughness: 0.45, metalness: 0.55 }), concrete: std(c.concrete, { roughness: 0.95 }), wall: std(c.wall, { roughness: 0.9 }),
    wallDark: std(c.wallDark, { roughness: 0.85 }), roof: std(c.roof, { roughness: 0.7 }), rope: std(c.rope, { roughness: 0.7, metalness: 0.4 }),
    accent: std(c.accent, { roughness: 0.5 }), floor: std(c.floor, { roughness: 0.9 }), dark: std(0x111214, { roughness: 0.9 }),
    snow: std(0xf4f7fb, { roughness: 1 }), white: std(0xf2f2ee, { roughness: 0.7 }), metal: std(0xb5bcc2, { roughness: 0.3, metalness: 0.7 }),
    glass: new THREE.MeshStandardMaterial({ color: c.glass, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }),
    lamp: glow(0xfff6e0, 1.4), red: glow(0xff2a1a, 1.6),
    // control room
    deskBody: std(0x2c3036, { roughness: 0.7 }), deskTop: std(0xcfc9bc, { roughness: 0.55 }), panel: std(0x23272d, { roughness: 0.5 }),
    fabric: std(0x24272d, { roughness: 0.95 }), plastic: std(0x3a3e45, { roughness: 0.5 }), rug: std(0x27384a, { roughness: 1 }),
    ceil: std(0xdcdcd6, { roughness: 0.9 }), cabinet: std(0x8a9097, { roughness: 0.5, metalness: 0.3 }), extinguisher: std(0xc4161c, { roughness: 0.35 }),
    bottle: new THREE.MeshStandardMaterial({ color: 0x6fb3e8, roughness: 0.1, transparent: true, opacity: 0.6 }),
  };
}
const noShadow = (m) => { m.castShadow = false; m.traverse?.((o) => { o.castShadow = false; }); return m; };

// Merge every opaque mesh of a static group into one mesh per material (draw calls ÷ 50).
export function bake(group, name) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert(), byMat = new Map(), keep = [], live = [];
  group.traverse((o) => { if (o.userData.live) live.push(o); });
  for (const o of live) { const holder = new THREE.Object3D(); holder.matrixAutoUpdate = false; holder.matrix.multiplyMatrices(inv, o.parent.matrixWorld); o.parent.remove(o); holder.add(o); live[live.indexOf(o)] = holder; }
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material.transparent || o.userData.keep) { keep.push(o); return; }
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    byMat.get(o.material).push(g);
  });
  const out = new THREE.Group(); out.name = name;
  for (const [mat, geos] of byMat) { const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = m.receiveShadow = true; out.add(m); }
  for (const o of keep) { const m = o.clone(); m.matrixAutoUpdate = false; m.matrix.multiplyMatrices(inv, o.matrixWorld); out.add(m); }
  for (const h of live) out.add(h);
  out.position.copy(group.position); out.quaternion.copy(group.quaternion);
  return out;
}

// Canvas-backed screen (unlit, crisp)
function makeScreen(w, h, px = 320) {
  const cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round((px * h) / w);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  m.userData.keep = true; m.castShadow = false;
  return { mesh: m, ctx: cv.getContext('2d'), tex, W: cv.width, H: cv.height, cv };
}
function sign(text, w, h, bg = '#1d1f23', fg = '#f2f2ee') {
  const s = makeScreen(w, h, 512), c = s.ctx;
  c.fillStyle = bg; c.fillRect(0, 0, s.W, s.H); c.fillStyle = fg;
  c.font = `bold ${Math.round(s.H * 0.55)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, s.W / 2, s.H / 2 + 2);
  s.tex.needsUpdate = true; s.mesh.material.toneMapped = true;
  return s.mesh;
}

// ---------------------------------------------------------------- lattice tower (frame: x along the line, base at y = 0)
function buildTower(T, M, H, slope, num) {
  const g = new THREE.Group(); g.name = 'tower';
  const s = M.steel;
  const legZ = (y) => lerp(4.6, 3.05, y / H), half = (y) => lerp(0.9, 0.45, y / H);
  const corner = (y, sx, sz, side) => [sx * half(y), y, side * legZ(y) + sz * half(y)];
  const N = Math.ceil(H / 2.2), faces = [[[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]], [[-1, 1], [1, 1]]];
  for (const side of [1, -1]) {
    g.add(cbox(-1.4, 1.4, -1.5, 0.35, side * 4.6 - 1.4, side * 4.6 + 1.4, 0.08, M.concrete, 'footing'));
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.add(rod(corner(0, sx, sz, side), corner(H, sx, sz, side), 0.075, 6, s, 'chord'));
    for (let i = 0; i < N; i++) {
      const y0 = (H * i) / N, y1 = (H * (i + 1)) / N;
      for (const [a, b] of faces) {
        const [p, q] = i % 2 ? [a, b] : [b, a];
        g.add(rod(corner(y0, p[0], p[1], side), corner(y1, q[0], q[1], side), 0.035, 4, s, 'brace'));
        g.add(rod(corner(y1, a[0], a[1], side), corner(y1, b[0], b[1], side), 0.03, 4, s, 'strut'));
      }
    }
  }
  // ties between the legs (inner chords), X-braced
  const lv = [0.25, 0.5, 0.75].map((k) => k * H);
  for (const y of lv) for (const sx of [1, -1]) g.add(rod(corner(y, sx, -1, 1), corner(y, sx, 1, -1), 0.05, 5, s, 'tie'));
  for (let k = 0; k < lv.length - 1; k++) for (const sx of [1, -1]) {
    g.add(rod(corner(lv[k], sx, -1, 1), corner(lv[k + 1], sx, 1, -1), 0.035, 4, s, 'xBrace'));
    g.add(rod(corner(lv[k], sx, 1, -1), corner(lv[k + 1], sx, -1, 1), 0.035, 4, s, 'xBrace'));
  }
  // lattice crossarm
  const ZE = T.lane + 0.55, y0 = H, y1 = H + 1.0;
  for (const x of [-0.55, 0.55]) for (const y of [y0, y1]) g.add(rod([x, y, -ZE], [x, y, ZE], 0.07, 6, s, 'armChord'));
  const nA = 12;
  for (let i = 0; i <= nA; i++) {
    const z = lerp(-ZE, ZE, i / nA), z2 = lerp(-ZE, ZE, (i + 1) / nA);
    for (const x of [-0.55, 0.55]) {
      g.add(rod([x, y0, z], [x, y1, z], 0.035, 4, s, 'armPost'));
      if (i < nA) g.add(rod([x, i % 2 ? y0 : y1, z], [x, i % 2 ? y1 : y0, z2], 0.03, 4, s, 'armBrace'));
    }
    g.add(rod([-0.55, y1, z], [0.55, y1, z], 0.03, 4, s, 'armTie'));
  }
  // catwalk + railing on the arm's downhill face, ladder up the -z leg
  g.add(cbox(-1.25, -0.6, y1 - 0.02, y1 + 0.03, -ZE, ZE, 0.01, M.dark, 'catwalk'));
  for (let i = 0; i <= 8; i++) { const z = lerp(-ZE, ZE, i / 8); g.add(rod([-1.25, y1, z], [-1.25, y1 + 1.05, z], 0.02, 4, M.accent, 'railPost')); }
  g.add(rod([-1.25, y1 + 1.05, -ZE], [-1.25, y1 + 1.05, ZE], 0.025, 5, M.accent, 'rail'));
  for (const sz of [-0.3, 0.3]) g.add(rod([-half(0) - 0.25, 0.4, -legZ(0) + sz], [-half(H) - 0.25, H, -legZ(H) + sz], 0.02, 4, s, 'ladderRail'));
  for (let y = 0.8; y < H; y += 0.4) { const t = y / H; g.add(rod([lerp(-half(0), -half(H), t) - 0.25, y, lerp(-legZ(0), -legZ(H), t) - 0.3], [lerp(-half(0), -half(H), t) - 0.25, y, lerp(-legZ(0), -legZ(H), t) + 0.3], 0.012, 4, s, 'rung')); }
  // saddles for the track ropes + sheaves for the haul rope, tilted with the rope
  for (const lane of [T.lane, -T.lane]) {
    const tr = new THREE.Group(); tr.position.set(0, y1, lane); tr.rotation.z = slope; g.add(tr);
    for (const dz of [-T.ropeGap, T.ropeGap]) {
      tr.add(hull([[-2.0, 0.0, dz - 0.13], [2.0, 0.0, dz - 0.13], [-2.0, 0.0, dz + 0.13], [2.0, 0.0, dz + 0.13], [-1.9, 0.14, dz - 0.12], [1.9, 0.14, dz - 0.12], [-1.9, 0.14, dz + 0.12], [1.9, 0.14, dz + 0.12],
        [0, 0.24, dz - 0.12], [0, 0.24, dz + 0.12]], M.dark, 'saddle'));
    }
    for (const x of [-1.1, -0.35, 0.35, 1.1]) { const w = cyl(0.12, 0.12, 0.08, 10, M.dark, 'sheave'); w.rotation.x = Math.PI / 2; w.position.set(x, 0.0, 0); tr.add(w); }
  }
  // warning light + number plate
  const beacon = mesh(new THREE.SphereGeometry(0.16, 8, 6), M.red, 'beacon'); beacon.position.set(0, y1 + 0.2, 0); g.add(beacon);
  const plate = sign(String(num), 0.9, 0.9, '#f2b705', '#111'); plate.position.set(-half(5) - 0.02, 5, legZ(5)); plate.rotation.y = -Math.PI / 2; g.add(plate);
  return g;
}

// ---------------------------------------------------------------- cabin (origin on the lane's rope centreline)
function buildCabin(T, M, body, num, out) {
  const g = new THREE.Group(); g.name = 'cabin' + num;
  const carriage = new THREE.Group(); carriage.name = 'carriage';
  for (const bx of [-1.6, 1.6]) {
    carriage.add(cbox(bx - 0.78, bx + 0.78, 0.08, 0.42, -0.52, 0.52, 0.05, M.trim, 'bogie'));
    for (const rz of [-T.ropeGap, T.ropeGap]) for (const dx of [-0.5, -0.17, 0.17, 0.5]) {
      const w = cyl(0.16, 0.16, 0.09, 12, M.dark, 'roller'); w.rotation.x = Math.PI / 2; w.position.set(bx + dx, 0.2, rz); carriage.add(w);
    }
  }
  carriage.add(cbox(-2.5, 2.5, 0.42, 0.68, -0.3, 0.3, 0.05, body, 'carriageBeam'));
  carriage.add(cbox(-0.45, 0.45, -0.18, 0.42, -0.12, 0.12, 0.03, M.metal, 'haulClamp'));
  // swing group: hanger + cabin, pivot at the carriage beam
  const swing = new THREE.Group(); swing.position.set(0, 0.55, 0);
  const pin = cyl(0.16, 0.16, 1.5, 10, M.metal, 'pivotPin'); pin.rotation.z = Math.PI / 2; swing.add(pin);
  const oz = out * 1.0;
  for (const ax of [-0.6, 0.6]) {
    swing.add(rod([ax, 0, 0], [ax, 0, oz], 0.1, 8, M.trim, 'hanger'));
    swing.add(rod([ax, 0, oz], [ax, -3.25, oz], 0.1, 8, M.trim, 'hanger'));
    swing.add(rod([ax, -3.25, oz], [ax * 0.6, -3.75, 0], 0.1, 8, M.trim, 'hanger'));
  }
  swing.add(rod([-0.6, -1.6, oz], [0.6, -1.6, oz], 0.07, 6, M.trim, 'hangerTie'));
  const yR = -0.55 - T.roofToRope, yF = yR - T.cabH, L = T.cabL / 2, W = T.cabW / 2, sill = yF + 1.05, top = yR - 0.45, inner = -out;
  // shell: floor, lower walls (door gap on the inner side), roof
  swing.add(cbox(-L, L, yF, yF + 0.2, -W, W, 0.18, body, 'floorPan'));
  swing.add(cbox(-2.6, 2.6, yF - 0.28, yF, -1.1, 1.1, 0.05, M.trim, 'underfloorBox'));
  swing.add(cbox(-L, L, yF, sill, out > 0 ? W - 0.08 : -W, out > 0 ? W : -W + 0.08, 0.04, body, 'lowerOuter'));
  for (const [a, b] of [[-L, -0.95], [0.95, L]]) swing.add(cbox(a, b, yF, sill, inner > 0 ? W - 0.08 : -W, inner > 0 ? W : -W + 0.08, 0.04, body, 'lowerInner'));
  for (const x of [-L, L - 0.08]) swing.add(cbox(x, x + 0.08, yF, sill, -W, W, 0.04, body, 'lowerEnd'));
  swing.add(cbox(-L, L, top, yR, -W, W, 0.24, body, 'roof'));
  for (const z of [-W - 0.015, W + 0.005]) swing.add(cbox(-L + 0.05, L - 0.05, sill - 0.2, sill - 0.1, z, z + 0.01, 0.002, M.accent, 'beltStripe'));
  for (const x of [-L - 0.015, L + 0.005]) swing.add(cbox(x, x + 0.01, sill - 0.2, sill - 0.1, -W + 0.05, W - 0.05, 0.002, M.accent, 'beltStripe'));
  // glass band: outer side, inner side (split by the door), both panoramic ends
  const glass = (x0, x1, z0, z1) => noShadow(cbox(x0, x1, sill, top, z0, z1, 0.02, M.glass, 'glass'));
  swing.add(glass(-L + 0.1, L - 0.1, out > 0 ? W - 0.05 : -W, out > 0 ? W : -W + 0.05));
  for (const [a, b] of [[-L + 0.1, -0.95], [0.95, L - 0.1]]) swing.add(glass(a, b, inner > 0 ? W - 0.05 : -W, inner > 0 ? W : -W + 0.05));
  for (const x of [-L, L - 0.05]) swing.add(glass(x, x + 0.05, -W + 0.1, W - 0.1));
  for (const x of [-L + 0.06, -1.25, 1.25, L - 0.06]) for (const z of [-W + 0.04, W - 0.04]) swing.add(cbox(x - 0.07, x + 0.07, sill, top, z - 0.05, z + 0.05, 0.01, M.trim, 'pillar'));
  for (const x of [-L + 0.04, L - 0.04]) for (const z of [-0.55, 0.55]) swing.add(cbox(x - 0.05, x + 0.05, sill, top, z - 0.05, z + 0.05, 0.01, M.trim, 'endPillar'));
  // doors (2 leaves) on the platform side, sliding outside the wall
  const dz = inner * (W + 0.05), leaves = [];
  for (const s of [-1, 1]) {
    const d = new THREE.Group(); d.name = 'doorLeaf'; d.userData.live = true; swing.add(d);
    const x0 = s < 0 ? -0.92 : 0, x1 = s < 0 ? 0 : 0.92;
    d.add(cbox(x0, x1, yF + 0.2, sill, dz - 0.03, dz + 0.03, 0.02, body, 'doorLower'));
    d.add(noShadow(cbox(x0 + 0.05, x1 - 0.05, sill, top - 0.02, dz - 0.02, dz + 0.02, 0.01, M.glass, 'doorGlass')));
    d.add(cbox(x0, x1, top - 0.06, top, dz - 0.035, dz + 0.035, 0.01, M.trim, 'doorFrame'));
    for (const x of [x0 + 0.03, x1 - 0.03]) d.add(cbox(x - 0.03, x + 0.03, sill, top, dz - 0.035, dz + 0.035, 0.005, M.trim, 'doorFrame'));
    leaves.push([d, s]);
  }
  // roof: equipment box, hanger mount, railing, hatch
  swing.add(cbox(-1.5, 1.5, yR, yR + 0.25, -0.95, 0.95, 0.06, M.trim, 'roofBox'));
  swing.add(cbox(-0.9, 0.9, yR + 0.25, -3.75 + 0.12, -0.45, 0.45, 0.05, M.trim, 'hangerMount'));
  for (const x of [-3.1, -1.0, 1.0, 3.1]) for (const z of [-1.45, 1.45]) swing.add(rod([x, yR, z], [x, yR + 0.95, z], 0.025, 4, M.metal, 'roofRailPost'));
  for (const z of [-1.45, 1.45]) swing.add(rod([-3.1, yR + 0.95, z], [3.1, yR + 0.95, z], 0.025, 4, M.metal, 'roofRail'));
  for (const x of [-3.1, 3.1]) swing.add(rod([x, yR + 0.95, -1.45], [x, yR + 0.95, 1.45], 0.025, 4, M.metal, 'roofRail'));
  swing.add(cbox(2.0, 2.8, yR, yR + 0.06, -0.4, 0.4, 0.02, M.dark, 'roofHatch'));
  // interior: floor, poles, handrails, attendant console, passengers
  swing.add(cbox(-L + 0.1, L - 0.1, yF + 0.2, yF + 0.22, -W + 0.1, W - 0.1, 0.005, M.floor, 'cabinFloor'));
  for (const x of [-1.6, 1.6]) swing.add(rod([x, yF + 0.2, 0], [x, top, 0], 0.03, 6, M.metal, 'pole'));
  for (const z of [-W + 0.15, W - 0.15]) swing.add(rod([-L + 0.2, sill + 0.1, z], [L - 0.2, sill + 0.1, z], 0.025, 5, M.metal, 'handrail'));
  swing.add(cbox(L - 0.55, L - 0.12, yF + 0.2, yF + 1.15, -0.5, 0.5, 0.03, M.panel, 'attendantConsole'));
  const scr = cbox(L - 0.5, L - 0.2, yF + 1.12, yF + 1.17, -0.3, 0.3, 0.005, M.std(0x3fd0c9, { emissive: 0x3fd0c9, emissiveIntensity: 0.9 }), 'consoleScreen'); swing.add(scr);
  const people = [[-1.6, -0.9, 0xd8262e], [-1.0, -0.15, 0x2f6fb5], [-0.2, -1.0, 0xf2b705], [0.6, -0.35, 0x3c8d4f], [1.3, -1.1, 0x8e44ad], [1.9, -0.2, 0xe86a1c]]; // standing clear of the rider's eye line (z ≈ 0.75)
  for (const [x, z, c] of people) {
    const pm = M.std(c, { roughness: 0.8 });
    const b = mesh(new THREE.CapsuleGeometry(0.2, 0.75, 3, 8), pm, 'passenger'); b.position.set(x, yF + 0.22 + 0.58, z); swing.add(b);
    const h = mesh(new THREE.SphereGeometry(0.13, 8, 6), M.std(0xe0b48c), 'head'); h.position.set(x, yF + 0.22 + 1.32, z); swing.add(h);
    const hat = mesh(new THREE.SphereGeometry(0.135, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), M.std(c === 0xf2b705 ? 0x1d1f23 : 0xf2f2ee), 'beanie'); hat.position.copy(h.position).y += 0.02; swing.add(hat);
  }
  // number decals
  for (const z of [-W - 0.012, W + 0.012]) {
    const d = sign(String(num), 0.55, 0.55, '#f2f2ee', '#1d1f23'); d.position.set(2.5, yF + 0.6, z); d.rotation.y = z > 0 ? 0 : Math.PI; swing.add(d);
  }
  const cB = bake(carriage, 'carriage'), sB = bake(swing, 'cabinBody'); g.add(cB, sB);
  return {
    group: g, carriage: cB, swing: sB,
    setDoors(t) { const o = ease(clamp01(t)) * 0.9; for (const [d, s] of leaves) d.position.x = s * o; },
  };
}

// ---------------------------------------------------------------- station hall (frame: x towards the line, dock at x = 0, floor y = 0)
function buildStation(T, M, top, yr, name) {
  const g = new THREE.Group(); g.name = top ? 'summitStation' : 'valleyStation';
  const shell = new THREE.Group(), dyn = new THREE.Group(); g.add(dyn);
  const XB = -11.5, XF = 6, ZS = 11.5, RH = 11.2, pf = T.pf, ln = T.lane;
  shell.add(cbox(XB - 0.3, XF + 0.3, -10, 0, -ZS - 0.3, ZS + 0.3, 0.05, M.concrete, 'plinth'));
  shell.add(cbox(XB, XF, 0, 0.06, -ZS, ZS, 0.01, M.floor, 'hallFloor'));
  // platforms: centre (between the lanes) + two outer walkways, yellow edges, stairs, railings
  shell.add(cbox(-4.6, 4.6, 0, pf, -(ln - 1.85), ln - 1.85, 0.03, M.concrete, 'platform'));
  for (const s of [1, -1]) {
    shell.add(cbox(-4.6, 4.6, pf, pf + 0.012, s > 0 ? ln - 2.15 : -(ln - 1.85), s > 0 ? ln - 1.85 : -(ln - 2.15), 0.004, M.accent, 'edgeLine'));
    const z0 = s * (ln + 1.85), z1 = s * (ZS - 0.6);
    shell.add(cbox(-4.6, 4.6, 0, pf, Math.min(z0, z1), Math.max(z0, z1), 0.03, M.concrete, 'walkway'));
    shell.add(cbox(-4.6, 4.6, pf, pf + 0.012, s > 0 ? ln + 1.85 : -(ln + 2.15), s > 0 ? ln + 2.15 : -(ln + 1.85), 0.004, M.accent, 'edgeLine'));
    for (let i = 0; i <= 6; i++) { const x = lerp(-4.5, 4.5, i / 6); shell.add(rod([x, pf, s * (ZS - 0.7)], [x, pf + 1.1, s * (ZS - 0.7)], 0.025, 4, M.metal, 'railPost')); }
    shell.add(rod([-4.5, pf + 1.1, s * (ZS - 0.7)], [4.5, pf + 1.1, s * (ZS - 0.7)], 0.03, 5, M.metal, 'rail'));
  }
  for (let i = 0; i < 6; i++) shell.add(cbox(-4.6 - (i + 1) * 0.45, -4.6 - i * 0.45, 0, pf - i * 0.2, -2.2, 2.2, 0.01, M.concrete, 'step'));
  for (const z of [-1.5, -0.5, 0.5, 1.5]) shell.add(cbox(-4.5, -4.25, pf, pf + 1.0, z - 0.06, z + 0.06, 0.02, M.metal, 'gatePost'));
  for (const z of [-1.0, 0, 1.0]) { const arm = cbox(-4.45, -4.35, pf + 0.8, pf + 0.84, z - 0.42, z + 0.42, 0.005, M.red, 'gateArm'); shell.add(arm); }
  // walls: back wall with entrance, side walls with a window band, mullions
  shell.add(cbox(XB, XB + 0.4, 0, RH, -ZS, ZS, 0.03, M.wall, 'backWall'));
  shell.add(cbox(XB - 0.06, XB, 0, 3.0, -1.4, 1.4, 0.01, M.dark, 'entranceDoor'));
  shell.add(cbox(XB - 2.2, XB, 3.2, 3.4, -2.2, 2.2, 0.03, M.roof, 'entranceCanopy'));
  const bandY0 = 3.0, bandY1 = 7.2;
  const glassL = new THREE.Group(); g.add(glassL);
  for (const s of [1, -1]) {
    const z0 = s > 0 ? ZS - 0.4 : -ZS, z1 = s > 0 ? ZS : -ZS + 0.4;
    shell.add(cbox(XB, XF, 0, bandY0, z0, z1, 0.03, M.wall, 'sideWallLow'));
    shell.add(cbox(XB, XF, bandY1, RH, z0, z1, 0.03, M.wall, 'sideWallHigh'));
    for (let x = XB + 0.4; x <= XF; x += 2.1) shell.add(cbox(x - 0.12, x + 0.12, bandY0, bandY1, z0, z1, 0.01, M.trim, 'mullion'));
    shell.add(cbox(XB, XF, bandY0 - 0.12, bandY0, z0 - 0.05, z1 + 0.05, 0.01, M.trim, 'sill'));
    glassL.add(noShadow(cbox(XB + 0.4, XF, bandY0, bandY1, s * (ZS - 0.2) - 0.03, s * (ZS - 0.2) + 0.03, 0.005, M.glass, 'windowBand')));
    shell.add(cbox(XB, XF, 1.2, 1.5, z0 - 0.02, z1 + 0.02, 0.01, M.wallDark, 'woodBand'));
  }
  // front facade: piers between / outside the lane openings, lintel, sign
  const lintel = 9.4;
  shell.add(cbox(XF - 0.5, XF, 0, RH, -(ln - 2.4), ln - 2.4, 0.03, M.wall, 'centrePier'));
  for (const s of [1, -1]) shell.add(cbox(XF - 0.5, XF, 0, RH, s > 0 ? ln + 3.6 : -ZS, s > 0 ? ZS : -(ln + 3.6), 0.03, M.wall, 'outerPier'));
  shell.add(cbox(XF - 0.5, XF, lintel, RH, -ZS, ZS, 0.03, M.wall, 'lintel'));
  shell.add(cbox(XF - 0.55, XF + 0.05, lintel - 0.2, lintel, -ZS, ZS, 0.01, M.trim, 'lintelTrim'));
  const sg = sign(name, 7.0, 1.0); sg.position.set(XF + 0.02, lintel + 0.9, 0); sg.rotation.y = Math.PI / 2; g.add(sg);
  // roof (overhangs the portal) + snow + ceiling lights
  shell.add(cbox(XB - 0.6, XF + 3.5, RH, RH + 0.5, -ZS - 0.6, ZS + 0.6, 0.12, M.roof, 'roof'));
  shell.add(cbox(XB - 0.4, XF + 3.3, RH + 0.5, RH + 0.78, -ZS - 0.4, ZS + 0.4, 0.12, M.snow, 'roofSnow'));
  for (const z of [-ln - 2, -2.5, 2.5, ln + 2]) shell.add(cbox(XB + 1, XF - 1, RH - 0.12, RH - 0.02, z - 0.15, z + 0.15, 0.01, M.lamp, 'hallLight'));
  for (const x of [XB + 0.5, -2.5, XF - 0.3]) for (const z of [-ZS + 0.3, ZS - 0.3]) shell.add(cbox(x - 0.25, x + 0.25, 0, RH, z - 0.25, z + 0.25, 0.02, M.concrete, 'column'));
  // rope anchor drums + anchor blocks at the back wall
  for (const lane of [ln, -ln]) {
    shell.add(cbox(XB + 0.4, XB + 1.9, 0, yr - 0.7, lane - 1.1, lane + 1.1, 0.05, M.concrete, 'anchorBlock'));
    for (const dz of [-T.ropeGap, T.ropeGap]) { const d = cyl(0.42, 0.42, 1.3, 14, M.steel, 'anchorDrum'); d.position.set(XB + 1.3, yr, lane + dz); shell.add(d); }
  }
  // bull wheel (haul rope return / drive)
  const bwX = -4.8, bwY = yr - 0.15;
  { const col = cyl(0.45, 0.6, bwY - 0.4, 10, M.steel, 'bullColumn'); col.position.set(bwX, (bwY - 0.4) / 2, 0); shell.add(col); }
  const bw = new THREE.Group(); bw.name = 'bullWheel'; bw.position.set(bwX, bwY, 0); dyn.add(bw);
  const rim = mesh(new THREE.TorusGeometry(ln, 0.2, 6, 56), M.dark, 'bullRim'); rim.rotation.x = Math.PI / 2; bw.add(rim);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; bw.add(rod([0, 0, 0], [Math.cos(a) * ln, 0, Math.sin(a) * ln], 0.09, 6, M.steel, 'spoke')); }
  bw.add(cyl(0.6, 0.6, 0.6, 12, M.accent, 'hub'));
  if (top) { // drive: gearbox + motor + cabinets
    shell.add(cbox(bwX - 1.4, bwX + 1.4, bwY - 2.6, bwY - 0.45, -1.3, 1.3, 0.08, M.std(0x3d5a4a), 'gearbox'));
    const mot = cyl(0.8, 0.8, 2.6, 14, M.std(0x2f4f8f, { roughness: 0.4 }), 'motor'); mot.rotation.z = Math.PI / 2; mot.position.set(bwX - 3.2, bwY - 1.6, 0); shell.add(mot);
    shell.add(rod([bwX - 1.9, bwY - 1.6, 0], [bwX - 1.4, bwY - 1.6, 0], 0.18, 10, M.metal, 'shaft'));
    shell.add(cbox(bwX - 4.7, bwX - 1.6, 0, bwY - 2.4, -1.0, 1.0, 0.05, M.concrete, 'motorBed'));
    for (let i = 0; i < 6; i++) {
      const z = lerp(-ZS + 1.5, -ln - 2.8, i / 5);
      shell.add(cbox(XB + 0.4, XB + 1.0, 0, 2.2, z - 0.35, z + 0.33, 0.02, M.cabinet, 'cabinet'));
      shell.add(cbox(XB + 1.0, XB + 1.02, 1.6, 1.7, z - 0.2, z - 0.1, 0.004, M.std(0x3fd06a, { emissive: 0x3fd06a, emissiveIntensity: 1.2 }), 'led'));
    }
  }
  g.add(bake(shell, 'stationShell'));
  return { group: g, bullWheel: bw, XB, XF, ZS, RH };
}

// ---------------------------------------------------------------- control room annex (valley station, +z side)
function buildControlRoom(T, M, st, state) {
  const g = new THREE.Group(); g.name = 'controlRoom';
  const shell = new THREE.Group(), live = new THREE.Group(); g.add(live);
  const Z0 = st.ZS, Z1 = Z0 + 6, X0 = -6, X1 = 6, F = 4.43, CY = 7.6;
  // ground floor: ticket office
  shell.add(cbox(X0, X1, -6, 0, Z0, Z1 + 0.4, 0.05, M.concrete, 'annexPlinth'));
  shell.add(cbox(X0, X1, 0, 1.0, Z1 - 0.4, Z1, 0.02, M.wallDark, 'officeWallLow'));
  shell.add(cbox(X0, X1, 2.6, 4.2, Z1 - 0.4, Z1, 0.02, M.wallDark, 'officeWallHigh'));
  for (let x = X0; x <= X1; x += 2) shell.add(cbox(x - 0.15, x + 0.15, 1.0, 2.6, Z1 - 0.4, Z1, 0.01, M.wallDark, 'pier'));
  g.add(noShadow(cbox(X0, X1, 1.0, 2.6, Z1 - 0.22, Z1 - 0.18, 0.005, M.glass, 'officeGlass')));
  shell.add(cbox(-3.6, -2.4, 0, 2.3, Z1, Z1 + 0.04, 0.01, M.dark, 'officeDoor'));
  for (const x of [X0, X1 - 0.4]) shell.add(cbox(x, x + 0.4, 0, 4.2, Z0, Z1, 0.02, M.wallDark, 'officeEnd'));
  const tk = sign('TICKETS', 2.4, 0.5, '#f2b705', '#111'); tk.position.set(0.5, 3.1, Z1 + 0.03); g.add(tk);
  // slab + control room shell
  shell.add(cbox(X0 - 0.2, X1 + 0.6, 4.2, 4.4, Z0, Z1 + 0.4, 0.03, M.concrete, 'slab'));
  shell.add(cbox(X0 + 0.4, X1, 4.4, F, Z0 + 0.1, Z1 - 0.4, 0.005, M.floor, 'roomFloor'));
  shell.add(cbox(X0, X1, 4.4, 5.3, Z1 - 0.4, Z1, 0.02, M.wall, 'outerWallLow'));
  shell.add(cbox(X0, X1, 7.0, CY, Z1 - 0.4, Z1, 0.02, M.wall, 'outerWallHigh'));
  for (const x of [X0 + 0.2, -2, 2, X1 - 0.2]) shell.add(cbox(x - 0.12, x + 0.12, 5.3, 7.0, Z1 - 0.4, Z1, 0.01, M.trim, 'mullion'));
  g.add(noShadow(cbox(X0, X1, 5.3, 7.0, Z1 - 0.22, Z1 - 0.18, 0.005, M.glass, 'sideWindow')));
  shell.add(cbox(X0, X0 + 0.4, 4.4, CY, Z0, Z1, 0.02, M.wall, 'backWall'));
  shell.add(cbox(X0 - 0.03, X0 + 0.43, 4.4, 6.6, Z1 - 1.5, Z1 - 0.55, 0.01, M.wallDark, 'door'));
  shell.add(cbox(X0 + 0.43, X0 + 0.47, 5.5, 5.58, Z1 - 1.4, Z1 - 1.25, 0.005, M.metal, 'doorHandle'));
  // slanted panoramic front window (leans out like a tower cab)
  shell.add(cbox(X1 - 0.4, X1, 4.4, 5.0, Z0, Z1, 0.02, M.wall, 'frontWallLow'));
  g.add(noShadow(hull([[X1 - 0.05, 5.0, Z0 + 0.1], [X1, 5.0, Z0 + 0.1], [X1 - 0.05, 5.0, Z1 - 0.4], [X1, 5.0, Z1 - 0.4],
    [X1 + 0.55, CY, Z0 + 0.1], [X1 + 0.6, CY, Z0 + 0.1], [X1 + 0.55, CY, Z1 - 0.4], [X1 + 0.6, CY, Z1 - 0.4]], M.glass, 'frontGlass')));
  for (const z of [Z0 + 0.1, Z0 + 2.0, Z0 + 4.0, Z1 - 0.4]) shell.add(rod([X1 - 0.02, 5.0, z], [X1 + 0.58, CY, z], 0.06, 6, M.trim, 'frontMullion'));
  shell.add(cbox(X1 - 0.6, X1 + 0.1, 4.95, 5.05, Z0 + 0.1, Z1 - 0.4, 0.01, M.trim, 'windowLedge'));
  // roof, ceiling with light panels, roof mast
  shell.add(cbox(X0 - 0.4, X1 + 1.1, CY, CY + 0.35, Z0 - 0.2, Z1 + 0.5, 0.06, M.roof, 'annexRoof'));
  shell.add(cbox(X0 - 0.3, X1 + 1.0, CY + 0.35, CY + 0.55, Z0 - 0.1, Z1 + 0.4, 0.06, M.snow, 'annexSnow'));
  shell.add(cbox(X0 + 0.4, X1 + 0.5, CY - 0.15, CY, Z0 + 0.1, Z1 - 0.4, 0.005, M.ceil, 'ceiling'));
  for (const x of [-3.5, 0, 3.5]) shell.add(cbox(x - 0.6, x + 0.6, CY - 0.18, CY - 0.15, Z0 + 1.5, Z0 + 4.5, 0.005, M.lamp, 'ceilingLight'));
  shell.add(cbox(1.0, 2.2, CY - 0.6, CY - 0.15, Z1 - 0.65, Z1 - 0.4, 0.03, M.white, 'acUnit'));
  shell.add(rod([-4, CY + 0.35, Z1 - 1.2], [-4, CY + 3.6, Z1 - 1.2], 0.05, 6, M.metal, 'mast'));
  shell.add(rod([-4.6, CY + 2.6, Z1 - 1.2], [-3.4, CY + 2.6, Z1 - 1.2], 0.03, 5, M.metal, 'mastArm'));
  const anemo = new THREE.Group(); anemo.position.set(-3.4, CY + 2.75, Z1 - 1.2); live.add(anemo);
  anemo.add(cyl(0.03, 0.03, 0.3, 6, M.metal, 'anemoShaft'));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2, c = [Math.cos(a) * 0.32, 0.15, Math.sin(a) * 0.32];
    anemo.add(rod([0, 0.15, 0], c, 0.012, 4, M.metal, 'anemoArm'));
    const cup = mesh(new THREE.SphereGeometry(0.07, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), M.white, 'cup'); cup.position.set(...c); cup.rotation.z = Math.PI / 2; cup.rotation.y = -a; anemo.add(cup);
  }
  const vane = new THREE.Group(); vane.position.set(-4.6, CY + 2.75, Z1 - 1.2); live.add(vane);
  vane.add(rod([-0.35, 0, 0], [0.3, 0, 0], 0.015, 4, M.metal, 'vaneRod'));
  vane.add(cbox(-0.42, -0.25, -0.12, 0.12, -0.01, 0.01, 0.003, M.accent, 'vaneFin'));
  const beacon = mesh(new THREE.SphereGeometry(0.12, 8, 6), M.red.clone(), 'beacon'); beacon.position.set(-4, CY + 3.7, Z1 - 1.2); live.add(beacon);
  // outside stair + landing up to the control room door
  shell.add(cbox(X0 - 1.8, X0, 4.2, 4.4, Z1 - 2.0, Z1 + 1.4, 0.02, M.steel, 'landing'));
  for (const z of [Z1 - 1.9, Z1 + 1.3]) shell.add(rod([X0 - 1.75, 0, z], [X0 - 1.75, 4.2, z], 0.08, 6, M.steel, 'landingPost'));
  const nS = 20;
  for (let i = 0; i < nS; i++) { const x = X0 - 1.8 - (i + 1) * 0.28; shell.add(cbox(x, x + 0.3, 4.4 - (i + 1) * 0.22 - 0.06, 4.4 - (i + 1) * 0.22 + 0.02 + 0.02, Z1 + 0.1, Z1 + 1.4, 0.005, M.steel, 'stairTread')); }
  shell.add(rod([X0 - 1.8, 4.3, Z1 + 0.12], [X0 - 1.8 - nS * 0.28, 0.0, Z1 + 0.12], 0.06, 5, M.steel, 'stringer'));
  shell.add(rod([X0 - 1.8, 4.3, Z1 + 1.38], [X0 - 1.8 - nS * 0.28, 0.0, Z1 + 1.38], 0.06, 5, M.steel, 'stringer'));
  shell.add(rod([X0 - 1.8, 5.4, Z1 + 1.42], [X0 - 1.8 - nS * 0.28, 1.1, Z1 + 1.42], 0.03, 5, M.accent, 'handrail'));
  for (let i = 0; i <= 4; i++) { const t = i / 4, x = X0 - 1.8 - t * nS * 0.28, y = lerp(4.4, 0.2, t); shell.add(rod([x, y, Z1 + 1.42], [x, y + 1.1, Z1 + 1.42], 0.025, 4, M.accent, 'handrailPost')); }
  shell.add(rod([X0 - 1.8, 5.5, Z1 + 1.42], [X0 - 1.8, 5.5, Z1 - 1.95], 0.03, 5, M.accent, 'landingRail'));

  // ======== interior ========
  shell.add(cbox(1.6, 5.4, F, F + 0.012, Z0 + 0.6, Z1 - 0.8, 0.004, M.rug, 'rug'));
  const desks = [];
  const deskSeg = (cx, cz, ry, L) => {
    const d = new THREE.Group(); d.position.set(cx, F, cz); d.rotation.y = ry; shell.add(d); desks.push(d);
    d.add(cbox(-0.42, 0.42, 0, 0.72, -L / 2, L / 2, 0.02, M.deskBody, 'deskBody'));
    d.add(cbox(-0.58, 0.45, 0.72, 0.765, -L / 2, L / 2, 0.015, M.deskTop, 'deskTop'));
    d.add(rod([-0.58, 0.742, -L / 2], [-0.58, 0.742, L / 2], 0.024, 6, M.dark, 'deskEdge'));
    d.add(hull([[0, 0.765, -L / 2 + 0.02], [0, 0.765, L / 2 - 0.02], [0.45, 0.765, -L / 2 + 0.02], [0.45, 0.765, L / 2 - 0.02],
      [0.45, 0.98, -L / 2 + 0.02], [0.45, 0.98, L / 2 - 0.02], [0.4, 0.98, -L / 2 + 0.02], [0.4, 0.98, L / 2 - 0.02], [0, 0.8, -L / 2 + 0.02], [0, 0.8, L / 2 - 0.02]], M.panel, 'consoleWedge'));
    d.add(cbox(0.45, 0.66, 0.765, 1.02, -L / 2, L / 2, 0.01, M.deskBody, 'monitorShelf'));
    const panel = new THREE.Group(); panel.position.set(0.0, 0.8, 0); panel.rotation.z = Math.atan2(0.18, 0.4); d.add(panel);
    return { d, panel, L };
  };
  const C = deskSeg(4.6, Z0 + 2.95, 0, 2.6), Lw = deskSeg(4.25, Z0 + 1.15, 0.567, 1.3), Rw = deskSeg(4.25, Z0 + 4.75, -0.567, 1.3);
  // monitors
  const screens = {};
  const monitor = (seg, z, key, w = 0.6, h = 0.36, px = 320) => {
    const m = new THREE.Group(); m.position.set(0.56, 1.02, z); seg.d.add(m);
    m.add(cbox(-0.08, 0.08, 0, 0.02, -0.12, 0.12, 0.01, M.plastic, 'monitorFoot'));
    m.add(rod([0.02, 0.02, 0], [0.02, 0.16, 0], 0.022, 6, M.plastic, 'monitorPost'));
    const head = new THREE.Group(); head.position.set(0, 0.16 + h / 2 + 0.02, 0); head.rotation.z = 0.08; m.add(head);
    head.add(cbox(-0.025, 0.03, -h / 2 - 0.025, h / 2 + 0.025, -w / 2 - 0.025, w / 2 + 0.025, 0.01, M.dark, 'bezel'));
    let s = screens[key];
    if (!s) { s = screens[key] = makeScreen(w, h, px); }
    const pl = new THREE.Mesh(s.mesh.geometry, s.mesh.material); pl.userData.keep = true; pl.rotation.y = -Math.PI / 2; pl.position.set(-0.03, 0, 0); head.add(pl);
    return pl;
  };
  monitor(C, -0.85, 'line'); monitor(C, 0, 'speed'); monitor(C, 0.85, 'status');
  monitor(Lw, -0.2, 'cctv'); monitor(Rw, 0.2, 'weather');
  // sloped-panel controls
  const btnMat = (c) => M.std(c, { emissive: c, emissiveIntensity: 0.15, roughness: 0.3 });
  const lamps = {};
  const button = (panel, t, z, color, key, r = 0.024) => {
    const b = cyl(r, r, 0.022, 10, btnMat(color), 'button'); b.position.set(t, 0.012, z); b.userData.keep = true; panel.add(b);
    if (key) { lamps[key] = lamps[key] || []; lamps[key].push(b); }
    return b;
  };
  // centre panel: toggles | lit pushbuttons | knobs + gauge
  for (let i = 0; i < 6; i++) for (let r = 0; r < 2; r++) {
    const z = -1.15 + i * 0.09, t = 0.12 + r * 0.16;
    C.panel.add(cbox(t - 0.025, t + 0.025, 0, 0.012, z - 0.018, z + 0.018, 0.003, M.metal, 'toggleBase'));
    const lev = rod([t, 0.01, z], [t + (i % 2 ? 0.035 : -0.035), 0.06, z], 0.006, 4, M.metal, 'toggle'); C.panel.add(lev);
  }
  [['RUN', 0x2fd05a], ['BOARD', 0xf2b705], ['DOORS', 0x3b8cff], ['STOP', 0xff2a1a], ['RESET', 0xf2f2ee], ['FAULT', 0xff6a1a]].forEach(([k, c], i) => {
    const z = -0.42 + i * 0.13;
    C.panel.add(cbox(0.06, 0.18, 0, 0.008, z - 0.05, z + 0.05, 0.003, M.dark, 'bezel'));
    button(C.panel, 0.12, z, c, k, 0.03);
    C.panel.add(cbox(0.21, 0.25, 0.0, 0.004, z - 0.045, z + 0.045, 0.002, M.white, 'label'));
  });
  for (let i = 0; i < 6; i++) button(C.panel, 0.32, -0.42 + i * 0.13, [0x2fd05a, 0x2fd05a, 0xf2b705, 0x3b8cff, 0xff2a1a, 0x2fd05a][i], 'aux' + i, 0.015);
  for (let i = 0; i < 3; i++) {
    const z = 0.5 + i * 0.16;
    const k = cyl(0.035, 0.04, 0.04, 12, M.dark, 'knob'); k.position.set(0.12, 0.02, z); C.panel.add(k);
    C.panel.add(cbox(0.12, 0.16, 0.035, 0.045, z - 0.004, z + 0.004, 0.001, M.white, 'knobPointer'));
  }
  // round speed gauge with live needle
  const gauge = new THREE.Group(); gauge.position.set(0.3, 0.012, 0.85); C.panel.add(gauge);
  const face = cyl(0.11, 0.11, 0.012, 20, M.white, 'gaugeFace'); gauge.add(face);
  { const rim = mesh(new THREE.TorusGeometry(0.11, 0.012, 5, 20), M.dark, 'gaugeRim'); rim.rotation.x = Math.PI / 2; gauge.add(rim); }
  for (let i = 0; i <= 9; i++) { const a = lerp(-2.3, 2.3, i / 9); gauge.add(cbox(-0.004, 0.004, 0.006, 0.012, -0.004, 0.004, 0.001, M.dark, 'tick')).children.at(-1).position.set(Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09); }
  const needle = new THREE.Group(); needle.position.y = 0.012; needle.userData.live = true; gauge.add(needle);
  const nd = cbox(0, 0.085, 0, 0.004, -0.004, 0.004, 0.001, M.red, 'needle'); nd.userData.keep = true; needle.add(nd);
  // left wing: key switch, small buttons, radio-handset ; right wing: buttons, intercom
  for (let i = 0; i < 4; i++) for (let r = 0; r < 2; r++) button(Lw.panel, 0.12 + r * 0.16, -0.45 + i * 0.13, [0xf2f2ee, 0x2fd05a, 0xf2b705, 0x3b8cff][i]);
  { const k = cyl(0.04, 0.04, 0.03, 10, M.metal, 'keySwitch'); k.position.set(0.2, 0.02, 0.35); Lw.panel.add(k); Lw.panel.add(cbox(0.19, 0.21, 0.03, 0.08, 0.33, 0.37, 0.003, M.accent, 'key')); }
  for (let i = 0; i < 5; i++) button(Rw.panel, 0.14, -0.45 + i * 0.12, [0x2fd05a, 0x2fd05a, 0xf2f2ee, 0xf2b705, 0xff2a1a][i]);
  Rw.panel.add(cbox(0.24, 0.38, 0, 0.02, -0.3, 0.3, 0.005, M.dark, 'intercomGrille'));
  // emergency stop on the desktop (yellow box, red mushroom)
  const es = new THREE.Group(); es.position.set(-0.3, 0.765, -0.95); C.d.add(es);
  es.add(cbox(-0.07, 0.07, 0, 0.07, -0.07, 0.07, 0.01, M.accent, 'eStopBox'));
  es.add(cyl(0.025, 0.025, 0.04, 8, M.dark, 'eStopStem')).children.at(-1).position.y = 0.09;
  const mush = mesh(new THREE.SphereGeometry(0.055, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.red, 'eStop'); mush.position.y = 0.105; es.add(mush);
  // joystick master controller (live)
  const js = new THREE.Group(); js.position.set(-0.3, 0.765, 0.95); C.d.add(js);
  js.add(cbox(-0.09, 0.09, 0, 0.05, -0.08, 0.08, 0.015, M.dark, 'joyBase'));
  js.add(cbox(-0.07, 0.07, 0.05, 0.056, -0.06, 0.06, 0.005, M.metal, 'joyGate'));
  const lever = new THREE.Group(); lever.position.y = 0.055; lever.userData.live = true; js.add(lever);
  const lv = rod([0, 0, 0], [0, 0.16, 0], 0.012, 6, M.metal, 'joyLever'); lv.userData.keep = true; lever.add(lv);
  const knob = mesh(new THREE.SphereGeometry(0.03, 10, 8), M.dark, 'joyKnob'); knob.position.y = 0.17; knob.userData.keep = true; lever.add(knob);
  const trig = cbox(-0.012, 0.012, 0.16, 0.19, -0.035, -0.02, 0.003, M.red, 'joyButton'); trig.userData.keep = true; lever.add(trig);
  // keyboard, mouse, phone, mug, clipboard, PA mic
  C.d.add(cbox(-0.48, -0.28, 0.765, 0.788, -0.3, 0.3, 0.008, M.dark, 'keyboard'));
  for (let r = 0; r < 4; r++) C.d.add(cbox(-0.465 + r * 0.045, -0.43 + r * 0.045, 0.788, 0.795, -0.28, 0.28, 0.002, M.plastic, 'keyRow'));
  C.d.add(hull([[-0.42, 0.765, 0.42], [-0.34, 0.765, 0.42], [-0.42, 0.765, 0.48], [-0.34, 0.765, 0.48], [-0.4, 0.79, 0.43], [-0.36, 0.79, 0.43], [-0.4, 0.79, 0.47], [-0.36, 0.79, 0.47]], M.dark, 'mouse'));
  Rw.d.add(cbox(-0.45, -0.25, 0.765, 0.82, -0.12, 0.12, 0.02, M.dark, 'phone'));
  Rw.d.add(rod([-0.42, 0.84, -0.1], [-0.42, 0.84, 0.1], 0.025, 6, M.plastic, 'handset'));
  Rw.d.add(cbox(-0.2, 0.05, 0.765, 0.88, 0.3, 0.58, 0.02, M.plastic, 'radio'));
  Rw.d.add(rod([-0.05, 0.88, 0.52], [-0.05, 1.18, 0.52], 0.008, 4, M.dark, 'radioAntenna'));
  Rw.d.add(cbox(-0.21, -0.2, 0.8, 0.85, 0.34, 0.5, 0.003, M.std(0x7fffb0, { emissive: 0x7fffb0, emissiveIntensity: 1 }), 'radioDisplay'));
  const mug = cyl(0.04, 0.035, 0.1, 10, M.white, 'mug'); mug.position.set(-0.4, 0.815, -0.4); Lw.d.add(mug);
  const hdl = mesh(new THREE.TorusGeometry(0.028, 0.008, 5, 10), M.white, 'mugHandle'); hdl.position.set(-0.4, 0.82, -0.35); Lw.d.add(hdl);
  Lw.d.add(cbox(-0.5, -0.24, 0.765, 0.772, 0.05, 0.38, 0.002, M.white, 'clipboard'));
  Lw.d.add(cbox(-0.48, -0.26, 0.772, 0.774, 0.08, 0.35, 0.001, M.std(0xe8e4d8), 'paper'));
  { const curve = new THREE.CatmullRomCurve3([V(0.1, 0.77, -0.55), V(0.05, 0.95, -0.55), V(-0.1, 1.05, -0.6), V(-0.2, 1.02, -0.62)]);
    C.d.add(mesh(new THREE.TubeGeometry(curve, 16, 0.008, 5, false), M.metal, 'micNeck'));
    C.d.add(cyl(0.05, 0.05, 0.02, 10, M.dark, 'micBase')).children.at(-1).position.set(0.1, 0.775, -0.55);
    const head = cyl(0.016, 0.02, 0.06, 8, M.dark, 'micHead'); head.position.set(-0.22, 1.01, -0.62); head.rotation.z = 1.2; C.d.add(head); }
  // swivel chairs
  const chair = (x, z, ry) => {
    const c = new THREE.Group(); c.position.set(x, F, z); c.rotation.y = ry; shell.add(c);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, e = [Math.cos(a) * 0.32, 0.07, Math.sin(a) * 0.32]; c.add(rod([0, 0.1, 0], e, 0.02, 5, M.dark, 'chairLeg')); const w = mesh(new THREE.SphereGeometry(0.035, 6, 4), M.dark, 'caster'); w.position.set(e[0], 0.035, e[2]); c.add(w); }
    c.add(cyl(0.025, 0.035, 0.36, 8, M.metal, 'gasLift')).children.at(-1).position.y = 0.28;
    c.add(cbox(-0.26, 0.24, 0.45, 0.56, -0.26, 0.26, 0.05, M.fabric, 'seat'));
    c.add(hull([[-0.3, 0.58, -0.24], [-0.3, 0.58, 0.24], [-0.22, 0.58, -0.24], [-0.22, 0.58, 0.24], [-0.38, 1.18, -0.22], [-0.38, 1.18, 0.22], [-0.3, 1.18, -0.22], [-0.3, 1.18, 0.22]], M.fabric, 'backrest'));
    c.add(cbox(-0.42, -0.33, 1.2, 1.36, -0.14, 0.14, 0.03, M.fabric, 'headrest'));
    c.add(rod([-0.3, 0.56, 0], [-0.36, 1.2, 0], 0.02, 5, M.dark, 'backSpine'));
    for (const s of [1, -1]) { c.add(rod([-0.1, 0.56, s * 0.27], [-0.1, 0.78, s * 0.27], 0.018, 5, M.dark, 'armPost')); c.add(cbox(-0.22, 0.1, 0.78, 0.81, s * 0.27 - 0.04, s * 0.27 + 0.04, 0.012, M.dark, 'armPad')); }
  };
  chair(3.05, Z0 + 2.95, 0.12); chair(2.55, Z0 + 5.0, 0.8);
  // CCTV wall on the back wall (shares the live canvases)
  const wallScreens = [['cctv', 'line', 'cctv'], ['weather', 'cctv', 'speed']];
  wallScreens.forEach((row, r) => row.forEach((key, i) => {
    const z = Z0 + 1.2 + i * 1.2, y = F + 1.55 + r * 0.72;
    shell.add(cbox(X0 + 0.4, X0 + 0.48, y - 0.34, y + 0.34, z - 0.57, z + 0.57, 0.01, M.dark, 'wallBezel'));
    const s = screens[key], pl = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.62), s.mesh.material); pl.userData.keep = true;
    pl.rotation.y = Math.PI / 2; pl.position.set(X0 + 0.49, y, z); shell.add(pl);
  }));
  // wall clock (live)
  const clock = makeScreen(0.42, 0.42, 128); clock.mesh.rotation.y = Math.PI / 2; clock.mesh.position.set(X0 + 0.42, F + 2.72, Z0 + 4.4); shell.add(clock.mesh);
  // server rack with LEDs, filing cabinet, printer table, water cooler, extinguisher
  shell.add(cbox(X0 + 0.45, X0 + 1.15, F, F + 2.0, Z0 + 0.15, Z0 + 0.8, 0.02, M.dark, 'serverRack'));
  const leds = [];
  for (let r = 0; r < 9; r++) for (let k = 0; k < 4; k++) {
    const led = cbox(X0 + 1.15, X0 + 1.165, F + 0.3 + r * 0.18, F + 0.33 + r * 0.18, Z0 + 0.25 + k * 0.12, Z0 + 0.28 + k * 0.12, 0.002, M.std(0x2fd05a, { emissive: 0x2fd05a, emissiveIntensity: 1.5 }), 'led');
    led.userData.keep = true; shell.add(led); leds.push(led);
  }
  for (let r = 0; r < 9; r++) shell.add(cbox(X0 + 1.15, X0 + 1.16, F + 0.24 + r * 0.18, F + 0.26 + r * 0.18, Z0 + 0.2, Z0 + 0.75, 0.002, M.plastic, 'rackUnit'));
  shell.add(cbox(-4.7, -4.1, F, F + 1.3, Z1 - 1.0, Z1 - 0.45, 0.02, M.cabinet, 'filingCabinet'));
  for (let i = 0; i < 4; i++) { shell.add(cbox(-4.1, -4.08, F + 0.15 + i * 0.3, F + 0.17 + i * 0.3, Z1 - 0.95, Z1 - 0.5, 0.002, M.dark, 'drawerLine')); shell.add(cbox(-4.08, -4.04, F + 0.28 + i * 0.3, F + 0.31 + i * 0.3, Z1 - 0.8, Z1 - 0.65, 0.004, M.metal, 'drawerHandle')); }
  shell.add(cbox(-3.4, -2.2, F + 0.72, F + 0.76, Z1 - 1.0, Z1 - 0.45, 0.01, M.deskTop, 'sideTable'));
  for (const x of [-3.35, -2.25]) for (const z of [Z1 - 0.95, Z1 - 0.5]) shell.add(rod([x, F, z], [x, F + 0.72, z], 0.02, 5, M.metal, 'tableLeg'));
  shell.add(cbox(-3.2, -2.5, F + 0.76, F + 1.0, Z1 - 0.95, Z1 - 0.5, 0.03, M.white, 'printer'));
  shell.add(cbox(-3.1, -2.6, F + 1.0, F + 1.01, Z1 - 0.9, Z1 - 0.6, 0.002, M.std(0xf6f4ee), 'paperTray'));
  shell.add(cbox(-1.0, -0.6, F, F + 1.0, Z1 - 0.85, Z1 - 0.45, 0.02, M.white, 'waterCooler'));
  shell.add(cyl(0.15, 0.15, 0.42, 12, M.bottle, 'bottle')).children.at(-1).position.set(-0.8, F + 1.21, Z1 - 0.65);
  shell.add(cyl(0.08, 0.08, 0.5, 10, M.extinguisher, 'extinguisher')).children.at(-1).position.set(X0 + 0.6, F + 0.25, Z1 - 1.85);
  shell.add(cbox(X0 + 0.55, X0 + 0.65, F + 0.5, F + 0.56, Z1 - 1.9, Z1 - 1.8, 0.005, M.dark, 'extinguisherHead'));
  shell.add(cbox(X0 + 0.4, X0 + 0.45, F + 1.0, F + 1.5, Z1 - 2.7, Z1 - 2.2, 0.005, M.std(0x3c8d4f), 'firstAidSign'));
  const room = bake(shell, 'controlRoomShell'); g.add(room);
  // interior light (no shadows) + hall light
  const pl = new THREE.PointLight(0xfff2dc, 9, 12, 2); pl.position.set(1.0, CY - 0.4, Z0 + 3); g.add(pl);

  // ---- live screen drawing
  const hist = [];
  const draw = {
    line(s) {
      const c = s.ctx, W = s.W, H = s.H;
      c.fillStyle = '#0b1420'; c.fillRect(0, 0, W, H);
      c.strokeStyle = '#16263a'; c.lineWidth = 1; for (let x = 0; x < W; x += 20) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
      const P = state.profile, X = (u) => 10 + ((u - P.u0) / (P.u1 - P.u0)) * (W - 20), Y = (y) => H - 18 - ((y - P.y0) / (P.y1 - P.y0)) * (H - 46);
      c.fillStyle = '#1f3346'; c.beginPath(); c.moveTo(X(P.u0), H); for (const [u, y] of P.ground) c.lineTo(X(u), Y(y)); c.lineTo(X(P.u1), H); c.fill();
      c.strokeStyle = '#9fb8cc'; c.lineWidth = 1.5; c.beginPath(); P.rope.forEach(([u, y], i) => (i ? c.lineTo(X(u), Y(y)) : c.moveTo(X(u), Y(y)))); c.stroke();
      c.fillStyle = '#5c6b7a'; for (const [u, y0, y1] of P.towers) c.fillRect(X(u) - 2, Y(y1), 4, Y(y0) - Y(y1));
      for (const u of [P.u0 + 10, P.u1 - 10]) { c.fillStyle = '#c9ced4'; c.fillRect(X(u) - 9, Y(state.ropeY(u)) - 4, 18, 22); }
      state.cabs.forEach((u, i) => { c.fillStyle = i ? '#3b8cff' : '#ff4a3a'; const x = X(u), y = Y(state.ropeY(u)); c.fillRect(x - 7, y + 3, 14, 11); c.fillStyle = '#fff'; c.font = 'bold 11px sans-serif'; c.fillText(String(i + 1), x - 3, y + 13); });
      c.fillStyle = '#e8eaed'; c.font = 'bold 15px sans-serif'; c.fillText('LINE', 10, 18);
      c.font = '13px sans-serif'; c.fillStyle = '#9fb8cc';
      c.fillText(`CAB 1 ${Math.round((state.cabs[0] / state.len) * 100)}%  ${state.dir > 0 ? '▲' : '▼'}   CAB 2 ${Math.round((state.cabs[1] / state.len) * 100)}%  ${state.dir > 0 ? '▼' : '▲'}`, 60, 18);
    },
    speed(s) {
      const c = s.ctx, W = s.W, H = s.H;
      c.fillStyle = '#0b1420'; c.fillRect(0, 0, W, H);
      c.strokeStyle = '#1f3346'; for (let i = 1; i < 4; i++) { const y = 26 + ((H - 40) * i) / 4; c.beginPath(); c.moveTo(8, y); c.lineTo(W - 8, y); c.stroke(); }
      c.strokeStyle = '#2fd05a'; c.lineWidth = 2; c.beginPath();
      hist.forEach((v, i) => { const x = 8 + (i / 239) * (W - 16), y = H - 14 - (v / T.vmax) * (H - 46); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
      c.fillStyle = '#e8eaed'; c.font = 'bold 15px sans-serif'; c.fillText('SPEED', 10, 18);
      c.font = 'bold 26px sans-serif'; c.fillStyle = '#2fd05a'; c.fillText(`${state.v.toFixed(1)} m/s`, W - 140, 24);
    },
    status(s) {
      const c = s.ctx, W = s.W, H = s.H;
      c.fillStyle = '#0b1420'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#e8eaed'; c.font = 'bold 15px sans-serif'; c.fillText('SYSTEM', 10, 18);
      const st = state.phase === 'run' ? 'RUNNING' : state.doors > 0.05 ? 'BOARDING' : 'READY';
      c.fillStyle = state.phase === 'run' ? '#2fd05a' : '#f2b705'; c.fillText(st, W - 110, 18);
      const rows = [['MAIN DRIVE', true, `${Math.round(320 * (state.v / T.vmax) + 20)} kW`], ['SERVICE BRAKE', true, state.v < 0.01 ? 'APPLIED' : 'OPEN'], ['EMERG. BRAKE', true, 'ARMED'],
        ['TRACK ROPE TENSION', true, '1840 kN'], ['HAUL ROPE', true, `${(412 + state.v * 6).toFixed(0)} kN`], ['DOORS CAB 1/2', state.doors < 0.05, state.doors > 0.05 ? 'OPEN' : 'CLOSED'],
        ['WIND', state.wind < 16, `${state.wind.toFixed(1)} m/s`]];
      c.font = '12px sans-serif';
      rows.forEach(([k, ok, v], i) => { const y = 40 + i * 21; c.fillStyle = ok ? '#2fd05a' : '#f2b705'; c.beginPath(); c.arc(16, y - 4, 5, 0, 7); c.fill(); c.fillStyle = '#c9d3dc'; c.fillText(k, 28, y); c.fillStyle = '#e8eaed'; c.fillText(v, W - 92, y); });
    },
    weather(s) {
      const c = s.ctx, W = s.W, H = s.H;
      c.fillStyle = '#0b1420'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#e8eaed'; c.font = 'bold 15px sans-serif'; c.fillText('WEATHER · SUMMIT', 10, 18);
      const cx = 70, cy = H / 2 + 12, r = 52; c.strokeStyle = '#3a5a78'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
      c.fillStyle = '#9fb8cc'; c.font = '11px sans-serif'; c.fillText('N', cx - 4, cy - r - 4);
      const a = state.windDir; c.strokeStyle = '#f2b705'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx - Math.sin(a) * r * 0.8, cy + Math.cos(a) * r * 0.8); c.lineTo(cx + Math.sin(a) * r * 0.8, cy - Math.cos(a) * r * 0.8); c.stroke();
      c.fillStyle = '#e8eaed'; c.font = 'bold 30px sans-serif'; c.fillText(`${state.wind.toFixed(1)}`, 150, 70); c.font = '13px sans-serif'; c.fillText('m/s wind  (limit 20)', 150, 88);
      c.fillStyle = '#1f3346'; c.fillRect(150, 100, 150, 10); c.fillStyle = state.wind < 14 ? '#2fd05a' : '#f2b705'; c.fillRect(150, 100, (150 * state.wind) / 20, 10);
      c.fillStyle = '#e8eaed'; c.font = 'bold 22px sans-serif'; c.fillText('−7 °C', 150, 140); c.font = '12px sans-serif'; c.fillStyle = '#9fb8cc'; c.fillText('visibility 8 km · fresh snow 12 cm', 150, 160);
    },
    cctv(s) {
      const c = s.ctx, W = s.W, H = s.H, w = W / 2, h = H / 2;
      const tiles = [['CAM 1 PLATFORM', state.cabs[0] < 3 || state.cabs[1] < 3], ['CAM 2 PORTAL', state.cabs[0] < 40 || state.cabs[1] < 40], ['CAM 3 TOWER 1', false], ['CAM 4 SUMMIT', state.cabs[0] > state.len - 3 || state.cabs[1] > state.len - 3]];
      tiles.forEach(([label, cab], i) => {
        const x = (i % 2) * w, y = Math.floor(i / 2) * h;
        const gr = c.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#5e6c78'); gr.addColorStop(1, '#c8ccd0'); c.fillStyle = gr; c.fillRect(x, y, w, h);
        c.fillStyle = '#8d949b'; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + w * 0.35, y + h * 0.45); c.lineTo(x + w * 0.65, y + h * 0.45); c.lineTo(x + w, y + h); c.fill();
        if (cab) { c.fillStyle = i % 2 ? '#3b8cff' : '#c8202a'; c.fillRect(x + w * 0.3, y + h * 0.3, w * 0.4, h * 0.3); c.fillStyle = '#9fb8cc'; c.fillRect(x + w * 0.32, y + h * 0.33, w * 0.36, h * 0.1); }
        c.fillStyle = 'rgba(255,255,255,0.06)'; for (let k = 0; k < 6; k++) c.fillRect(x, y + ((state.t * 40 + k * 23) % h), w, 2);
        c.fillStyle = '#fff'; c.font = '10px monospace'; c.fillText(label, x + 4, y + 12); c.fillText(state.clock, x + w - 56, y + h - 5);
        c.strokeStyle = '#000'; c.strokeRect(x, y, w, h);
      });
    },
  };
  const drawClock = () => {
    const c = clock.ctx, W = clock.W, R = W / 2 - 4; c.clearRect(0, 0, W, W);
    c.fillStyle = '#f2f2ee'; c.beginPath(); c.arc(W / 2, W / 2, R, 0, 7); c.fill(); c.strokeStyle = '#1d1f23'; c.lineWidth = 6; c.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.lineWidth = 3; c.beginPath(); c.moveTo(W / 2 + Math.sin(a) * R * 0.78, W / 2 - Math.cos(a) * R * 0.78); c.lineTo(W / 2 + Math.sin(a) * R * 0.9, W / 2 - Math.cos(a) * R * 0.9); c.stroke(); }
    const sec = state.secs, hand = (a, l, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(W / 2, W / 2); c.lineTo(W / 2 + Math.sin(a) * l, W / 2 - Math.cos(a) * l); c.stroke(); };
    hand(((sec / 3600) % 12) / 12 * Math.PI * 2, R * 0.5, 6, '#1d1f23'); hand(((sec / 60) % 60) / 60 * Math.PI * 2, R * 0.75, 4, '#1d1f23'); hand((sec % 60) / 60 * Math.PI * 2, R * 0.85, 2, '#c8202a');
    clock.tex.needsUpdate = true;
  };
  let acc = 0, blink = 0;
  return {
    group: g, Z0, F,
    // eye behind the operator chair, looking out of the slanted window up the line
    view: { pos: V(0.9, F + 1.75, Z0 + 2.95), target: V(5.6, F + 1.15, Z0 + 2.6) },
    update(dt) {
      hist.push(state.v); if (hist.length > 240) hist.shift();
      anemo.rotation.y -= dt * (2 + state.wind * 0.6); vane.rotation.y = state.windDir;
      blink += dt; beacon.material.emissiveIntensity = Math.sin(blink * 4) > 0.3 ? 2.2 : 0.1;
      needle.rotation.y = lerp(2.3, -2.3, state.v / T.vmax); // sweeps clockwise from the left stop
      lever.rotation.z = -state.dir * (state.v / T.vmax) * 0.45;
      const set = (k, on) => { for (const b of lamps[k] || []) b.material.emissiveIntensity = on ? 2.2 : 0.12; };
      set('RUN', state.phase === 'run'); set('BOARD', state.phase !== 'run'); set('DOORS', state.doors > 0.05); set('STOP', state.v < 0.01); set('RESET', false); set('FAULT', false);
      for (let i = 0; i < 6; i++) set('aux' + i, (Math.floor(state.t * 0.5) + i) % 3 !== 0);
      acc += dt; if (acc < 0.25) return; acc = 0;
          leds.forEach((l, i) => { l.material.emissiveIntensity = Math.sin(state.t * 7 + i * 1.7) > -0.6 ? 1.5 : 0.05; });
      for (const [k, s] of Object.entries(screens)) { draw[k](s); s.tex.needsUpdate = true; }
      drawClock();
    },
  };
}

// ---------------------------------------------------------------- tramway
// opts: { from: [x, z], to: [x, z], ground: (x, z) => y, towers?, ... }
export function createTramway(opts) {
  const T = { ...TRAM, ...opts, colors: { ...TRAM.colors, ...(opts.colors || {}) } };
  const M = mats(T.colors), G = T.ground || (() => 0);
  const root = new THREE.Group(); root.name = 'aerialTramway';
  const [x0, z0] = T.from, [x1, z1] = T.to;
  const len = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0);
  root.position.set(x0, 0, z0); root.rotation.y = yaw;
  const toW = (u, w) => [x0 + Math.cos(yaw) * u + Math.sin(yaw) * w, z0 - Math.sin(yaw) * u + Math.cos(yaw) * w];
  const gl = (u, w = 0) => G(...toW(u, w));
  const floor0 = gl(0), floor1 = gl(len), yr = T.pf + T.cabH + T.roofToRope - 0.2; // rope above the station floor (cabin floor = platform)
  const Y0 = floor0 + yr, Y1 = floor1 + yr, PO = 6, AN = -10;

  // supports: anchors, portals, towers (heights raised until every span clears the snow)
  const nT = T.towers, tU = [], tH = [];
  for (let i = 1; i <= nT; i++) { tU.push(PO + ((len - 2 * PO) * i) / (nT + 1)); tH.push(T.towerH); }
  const sups = () => [[AN, Y0], [PO, Y0], ...tU.map((u, i) => [u, gl(u) + tH[i] + 1.28]), [len - PO, Y1], [len - AN, Y1]];
  let S = sups();
  const ropeY = (u) => {
    let i = 0; while (i < S.length - 2 && u > S[i + 1][0]) i++;
    const [ua, ya] = S[i], [ub, yb] = S[i + 1], t = clamp01((u - ua) / (ub - ua));
    const sag = i === 0 || i === S.length - 2 ? 0 : 4 * T.sagK * (ub - ua) * t * (1 - t);
    return lerp(ya, yb, t) - sag;
  };
  const cabBottom = T.roofToRope + T.cabH + 0.3;
  for (let it = 0; it < 16; it++) {
    let ok = true;
    for (let k = 1; k < S.length - 2; k++) {
      let worst = Infinity;
      for (let u = Math.max(S[k][0], PO + 30); u <= Math.min(S[k + 1][0], len - PO - 20); u += 2) worst = Math.min(worst, ropeY(u) - cabBottom - Math.max(gl(u, T.lane), gl(u, -T.lane)));
      if (worst < T.minClear) { ok = false; const d = (T.minClear - worst) * 0.7 + 0.5; for (const i of [k - 2, k - 1]) if (i >= 0 && i < nT) tH[i] += d; } // S[i + 2] is tower i
    }
    S = sups(); if (ok) break;
  }

  // ropes: 4 track ropes + 2 haul-rope lines
  const ropeTube = (w, dy, u0, u1, r) => {
    const pts = []; for (let u = u0; u <= u1 + 0.01; u += 2) pts.push(V(u, ropeY(u) + dy, w));
    return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, r, 5, false), M.rope, 'rope');
  };
  for (const lane of [T.lane, -T.lane]) {
    for (const dz of [-T.ropeGap, T.ropeGap]) root.add(ropeTube(lane + dz, 0.03, AN + 1.3, len - AN - 1.3, 0.045));
    root.add(ropeTube(lane, -0.15, -4.8, len + 4.8, 0.03));
  }
  // towers
  for (let i = 0; i < nT; i++) {
    const u = tU[i], sl = Math.atan2(ropeY(u + 3) - ropeY(u - 3), 6);
    const t = bake(buildTower(T, M, tH[i], sl, i + 1), 'tower' + (i + 1)); t.position.set(u, gl(u), 0); root.add(t);
  }
  // stations (+ control room in the valley station)
  const st0 = buildStation(T, M, false, yr, 'VALLEY STATION'); st0.group.position.set(0, floor0, 0); root.add(st0.group);
  const st1 = buildStation(T, M, true, yr, 'SUMMIT STATION'); st1.group.position.set(len, floor1, 0); st1.group.rotation.y = Math.PI; root.add(st1.group);
  const hallLight = new THREE.PointLight(0xfff2dc, 260, 30, 2); hallLight.position.set(-2, 9.5, 0); st0.group.add(hallLight);

  // state shared with the control room screens
  const state = { t: 0, secs: 9 * 3600 + 42 * 60, clock: '', len, s: 0, v: 0, dir: 1, phase: 'board', timer: 0, doors: 0, cabs: [0, len], wind: 6, windDir: 0.8, ropeY,
    profile: { u0: AN, u1: len - AN, y0: Math.min(floor0, floor1) - 5, y1: Math.max(...S.map((s) => s[1])) + 8, ground: [], rope: [], towers: [] } };
  for (let u = AN; u <= len - AN; u += (len - 2 * AN) / 80) { state.profile.ground.push([u, gl(u)]); state.profile.rope.push([u, ropeY(u)]); }
  tU.forEach((u, i) => state.profile.towers.push([u, gl(u), gl(u) + tH[i]]));
  const ctrl = buildControlRoom(T, M, st0, state); st0.group.add(ctrl.group);

  // cabins
  const cabs = [buildCabin(T, M, M.cab1, 1, 1), buildCabin(T, M, M.cab2, 2, -1)];
  for (const c of cabs) root.add(c.group);
  const swing = [{ a: 0, w: 0 }, { a: 0, w: 0 }];
  let lastV = 0;
  const place = (dt) => {
    const acc = dt > 0 ? (state.v * state.dir - lastV) / dt : 0; lastV = state.v * state.dir;
    state.cabs = [state.s, len - state.s];
    cabs.forEach((c, i) => {
      const u = state.cabs[i], lane = i ? -T.lane : T.lane;
      c.group.position.set(u, ropeY(u), lane);
      c.carriage.rotation.z = Math.atan2(ropeY(u + 0.6) - ropeY(u - 0.6), 1.2);
      const ax = i ? -acc : acc, sw = swing[i];                   // pendulum: lags behind acceleration
      if (dt > 0) { sw.w += (-(9.81 / 5) * sw.a - ax / 5 - sw.w * 0.9) * dt; sw.a += sw.w * dt; }
      c.swing.rotation.z = sw.a;
      c.setDoors(state.doors);
    });
    st0.bullWheel.rotation.y = -state.s / T.lane; st1.bullWheel.rotation.y = state.s / T.lane;
  };
  place(0);

  const api = {
    root, cabins: cabs, spec: T, length: len, controlRoom: ctrl, state,
    update(dt) {
      state.t += dt; state.secs += dt;
      const ss = Math.floor(state.secs), hh = String(Math.floor(ss / 3600) % 24).padStart(2, '0'), mm = String(Math.floor(ss / 60) % 60).padStart(2, '0'), sc = String(ss % 60).padStart(2, '0');
      state.clock = `${hh}:${mm}:${sc}`;
      state.wind = 6 + Math.sin(state.t * 0.31) * 2.2 + Math.sin(state.t * 1.7) * 0.8; state.windDir = 0.8 + Math.sin(state.t * 0.07) * 0.4;
      if (state.phase === 'board') {
        state.timer += dt;
        state.doors = state.timer < 1 ? 0 : state.timer < T.dwell - 2 ? Math.min(1, state.doors + dt * 0.8) : Math.max(0, state.doors - dt * 0.8);
        if (state.timer >= T.dwell && state.doors <= 0) { state.phase = 'run'; state.timer = 0; }
      } else {
        const rem = state.dir > 0 ? len - state.s : state.s;
        const vStop = Math.sqrt(2 * T.accel * Math.max(rem - 0.3, 0));
        state.v = Math.min(state.v + T.accel * dt, T.vmax, Math.max(vStop, 0.35));
        state.s += state.dir * state.v * dt;
        if ((state.dir > 0 && state.s >= len) || (state.dir < 0 && state.s <= 0)) {
          state.s = state.dir > 0 ? len : 0; state.v = 0; state.dir = -state.dir; state.phase = 'board'; state.timer = 0;
        }
      }
      place(dt);
      ctrl.update(dt);
    },
    setTime(seconds) { for (let t = 0; t < seconds; t += 1 / 30) api.update(1 / 30); },
    // world-space camera poses: control room, rider in cabin i, overview of the valley station
    view(kind = 'control', i = 0) {
      root.updateMatrixWorld(true);
      if (kind === 'control') return { pos: st0.group.localToWorld(ctrl.view.pos.clone()), target: st0.group.localToWorld(ctrl.view.target.clone()) };
      if (kind === 'cabin') {
        const c = cabs[i].swing, f = (i ? -1 : 1) * state.dir;
        return { pos: c.localToWorld(V(-2.9 * f, -0.55 - T.roofToRope - T.cabH + 1.85, 0.75)), target: c.localToWorld(V(6 * f, -0.55 - T.roofToRope - T.cabH + 0.4, 0.4)) };
      }
      return { pos: root.localToWorld(V(34, floor0 + 16, -34)), target: root.localToWorld(V(4, floor0 + 6, 0)) };
    },
  };
  return api;
}
