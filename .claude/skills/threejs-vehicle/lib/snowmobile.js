// Procedural low-poly SNOWMOBILE for three.js, rigged like the cars in vehicle.js so the same
// demo app can drive, steer, crash and open it.
//   skis on spindles (steer) + double A-arms + coilovers, a rubber track that runs round a
//   sprocket / rail bend / rear idler with animated lugs, slide rails, bogie wheels and a rear shock,
//   a faceted hood that tilts forward (windshield rides on it), side panels that swing out ("doors"),
//   a rear cargo lid ("trunk"), handlebar with hand guards, seat, tunnel + running boards, engine bay
//   (block, finned heads, tuned pipe, clutch), head and tail lights, a front bumper and a rear flap.
// Axes as in vehicle.js: +X forward, +Y up, +Z right, metres. Ground at y = 0.
import * as THREE from 'three';
import { prim } from './vehicle.js';
import { createSledTrailer } from './sledtrailer.js';

const { V, mesh, hull, cbox, sideExtrude, cyl, rod } = prim;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => Math.max(0, Math.min(1, t));
const ease = (t) => t * t * (3 - 2 * t);

// ---------------------------------------------------------------- presets
const BASE = {
  kind: 'snowmobile', style: 'trail',
  stance: 0.54,            // ski centre |z|
  spindleX: 0.70,          // ski pivot x (acts as the "front axle")
  skiLen: 1.18, skiW: 0.15, // ski length / width
  trackW: 0.38, trackRearX: -1.45, lug: 0.032, beltT: 0.024, lugPitch: 0.076,
  // hood sections: x, top y, bottom edge y, half width (nose -> console)
  hood: [[1.36, 0.36, 0.30, 0.10], [1.24, 0.46, 0.30, 0.24], [1.06, 0.55, 0.34, 0.32], [0.82, 0.65, 0.40, 0.36], [0.56, 0.74, 0.45, 0.38], [0.40, 0.78, 0.48, 0.33], [0.24, 0.74, 0.48, 0.24]],
  hoodChamfer: 0.08, ridge: 0.02,
  wsBaseX: 0.52, wsH: 0.27, wsLean: 0.16, wsHalf: 0.34, // windshield base x, height, lean back, half width at base
  barX: 0.14, barY: 1.0, barHalf: 0.41, riser: 0,
  seatFrontX: 0.20, seatRearX: -1.05, seatTopY: 0.81, seatHalf: 0.205, twoUp: false,
  tunnelY: 0.48, tunnelHalf: 0.26, boardHalf: 0.44,
  cargo: true, rack: false, bumper: 'loop', headlight: 'slits', flap: true,
  colors: { body: 0xc8202a, accent: 0xf2f2f0, trim: 0x17181b, seat: 0x15161a, seatSide: 0x5a5e66, ski: 0x1b1c20,
    metal: 0x9aa1a8, track: 0x1e1f22, lug: 0x2a2b2f, glass: 0x8ea4b8, chrome: 0xc4c9cf, engine: 0x6c7279, spring: 0xd8a21e, lamp: 0xf4f1e6, tail: 0xd0202a },
};
export const SLED_PRESETS = {
  // Sporty trail sled (unbranded): red hood, white accent, black panels.
  sled: { ...BASE },
  // Deep-snow mountain sled: long track with tall lugs, narrow stance, high bars, lime.
  mountain: { ...BASE, style: 'mountain', stance: 0.47, trackRearX: -1.86, lug: 0.065, lugPitch: 0.076, barY: 1.12, riser: 0.12, seatRearX: -1.15,
    hood: [[1.36, 0.38, 0.32, 0.09], [1.24, 0.48, 0.32, 0.22], [1.06, 0.57, 0.36, 0.30], [0.82, 0.66, 0.42, 0.34], [0.56, 0.74, 0.46, 0.36], [0.40, 0.78, 0.49, 0.31], [0.24, 0.74, 0.49, 0.22]],
    wsH: 0.16, wsHalf: 0.3, cargo: false, bumper: 'none',
    colors: { ...BASE.colors, body: 0x9bd22e, accent: 0x15161a, seat: 0x17181b, seatSide: 0x9bd22e, spring: 0xe8e8e8 } },
  // Utility / two-up: wide track, tall screen, passenger backrest + grab handles, rear rack, yellow.
  utility: { ...BASE, style: 'utility', stance: 0.57, trackW: 0.5, trackRearX: -1.72, lug: 0.04, wsH: 0.42, wsLean: 0.2, wsHalf: 0.37,
    seatRearX: -1.12, twoUp: true, cargo: false, rack: true, boardHalf: 0.47, tunnelHalf: 0.31, seatHalf: 0.23,
    colors: { ...BASE.colors, body: 0xf2b705, accent: 0x17181b, seatSide: 0x2b2d31, spring: 0x2b2d31 } },
  // 70s classic: slab hood, round headlight, chrome bumper, tall screen, steel skis, orange + cream.
  classic70: { ...BASE, style: 'classic', stance: 0.42, skiW: 0.12, trackW: 0.4, trackRearX: -1.38, lug: 0.022,
    hood: [[1.32, 0.40, 0.30, 0.20], [1.24, 0.50, 0.30, 0.30], [1.00, 0.56, 0.34, 0.34], [0.70, 0.62, 0.40, 0.35], [0.46, 0.66, 0.46, 0.34], [0.30, 0.66, 0.48, 0.28]],
    hoodChamfer: 0.05, ridge: 0.0, wsBaseX: 0.42, wsH: 0.36, wsLean: 0.1, wsHalf: 0.32, barX: 0.18, barY: 0.93, barHalf: 0.36,
    seatFrontX: 0.24, seatTopY: 0.78, headlight: 'round', bumper: 'chrome', cargo: true,
    colors: { ...BASE.colors, body: 0xe86a1c, accent: 0xefe6cf, seat: 0x2a1f1a, seatSide: 0xefe6cf, ski: 0x9aa1a8, track: 0x232428, spring: 0x9aa1a8 } },
};
// Family / ski-taxi: the two-up utility sled towing the passenger + ski-basket trailer (2 more seats).
SLED_PRESETS.family = { ...SLED_PRESETS.utility, style: 'utility', trailer: true, colors: { ...SLED_PRESETS.utility.colors, body: 0x1f63b4, seatSide: 0x2b2d31 } };

// ---------------------------------------------------------------- helpers
function mats(c) {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, flatShading: true, ...o });
  return {
    body: std(c.body, { roughness: 0.38, metalness: 0.12 }), accent: std(c.accent, { roughness: 0.4 }), trim: std(c.trim, { roughness: 0.7 }),
    seat: std(c.seat, { roughness: 0.85 }), seatSide: std(c.seatSide, { roughness: 0.6 }), ski: std(c.ski, { roughness: 0.5 }),
    metal: std(c.metal, { roughness: 0.35, metalness: 0.6 }), track: std(c.track, { roughness: 0.95 }), lug: std(c.lug, { roughness: 0.95 }),
    glass: new THREE.MeshStandardMaterial({ color: c.glass, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.42, side: THREE.DoubleSide }),
    chrome: std(c.chrome, { roughness: 0.25, metalness: 0.8 }), engine: std(c.engine, { roughness: 0.45, metalness: 0.5 }), spring: std(c.spring, { roughness: 0.4, metalness: 0.3 }),
    lamp: std(c.lamp, { emissive: c.lamp, emissiveIntensity: 0.35, roughness: 0.2 }), tail: std(c.tail, { emissive: c.tail, emissiveIntensity: 0.25 }),
    dark: std(0x0d0e10, { roughness: 0.9 }),
  };
}
// coil spring + damper between two points (world-aligned group)
function coilover(a, b, M, r = 0.035) {
  const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length();
  const g = new THREE.Group();
  const helix = new (class extends THREE.Curve { getPoint(t) { const k = t * Math.PI * 2 * 6; return V(r * Math.cos(k), t * L * 0.62, r * Math.sin(k)); } })();
  const sp = mesh(new THREE.TubeGeometry(helix, 60, 0.008, 4, false), M.spring, 'spring'); sp.position.y = L * 0.3; g.add(sp);
  const body = cyl(0.022, 0.022, L * 0.62, 8, M.dark, 'damper'); body.position.y = L * 0.31; g.add(body);
  const shaft = cyl(0.009, 0.009, L * 0.5, 6, M.chrome, 'shaft'); shaft.position.y = L * 0.75; g.add(shaft);
  for (const y of [0, L]) { const eye = cyl(0.02, 0.02, 0.03, 8, M.dark, 'eye'); eye.rotation.x = Math.PI / 2; eye.position.y = y; g.add(eye); }
  g.position.copy(A); g.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return g;
}
// 2D convex hull (monotone chain) of [x, y] points, counter-clockwise
function hull2(P) {
  P = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of P) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of [...P].reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
// raycast onto a mesh built at the origin (identity transforms) -> {point, normal} in its parent space
const _ray = new THREE.Raycaster();
function surf(m, from, dir) {
  m.updateMatrixWorld(true);
  _ray.set(V(...from), V(...dir).normalize());
  const h = _ray.intersectObject(m, false)[0];
  return h ? { p: h.point.clone(), n: h.face.normal.clone().transformDirection(m.matrixWorld) } : null;
}
// flat badge/lamp polygon (local 2D [u, v]) lying on a surface hit, raised by `lift`, thickness t
function onSurface(hit, poly, up, mat, name, lift = 0.004, t = 0.012) {
  const n = hit.n.clone().normalize(), u = up.clone().sub(n.clone().multiplyScalar(up.dot(n))).normalize(), w = n.clone().cross(u);
  const pts = [];
  for (const [a, b] of poly) for (const k of [lift, lift + t]) pts.push(hit.p.clone().addScaledVector(w, a).addScaledVector(u, b).addScaledVector(n, k));
  return hull(pts, mat, name);
}

// ---------------------------------------------------------------- builder
export function createSnowmobile(presetOrSpec = 'sled', overrides = {}) {
  const base = typeof presetOrSpec === 'string' ? SLED_PRESETS[presetOrSpec] : presetOrSpec;
  const S = { ...base, ...overrides, colors: { ...base.colors, ...(overrides.colors || {}) } };
  const M = mats(S.colors);
  const root = new THREE.Group(); root.name = 'snowmobile';
  const chassis = new THREE.Group(); chassis.name = 'chassis'; root.add(chassis);
  const body = new THREE.Group(); body.name = 'body'; root.add(body);
  const parts = {}, lights = { head: [], tail: [] }, wheels = [];
  const ST = S.stance, SX = S.spindleX;

  // ---- spec fields the demo app reads (collisions, tags, steering geometry)
  const skiTipX = SX + S.skiLen * 0.5;
  Object.assign(S, {
    frontX: Math.max(skiTipX, S.hood[0][0] + 0.06), rearX: S.trackRearX - 0.26, bumperOut: 0.02,
    halfWidth: ST + S.skiW / 2, axleFrontX: SX, axleRearX: (S.trackRearX - 0.15) / 2,
    beltY: S.seatTopY - 0.15, hoodFrontY: S.hood[1][1], wheelR: 0.13,
  });

  // ================= TRACK + rear suspension (chassis)
  const lift = S.lug + S.beltT; // the loop sits on its lugs
  const circles = [[0.05, 0.28 + lift, 0.11], [-0.15, 0.10 + lift, 0.10], [S.trackRearX, 0.11 + lift, 0.12]]; // sprocket, rail bend, rear idler
  const ring = [];
  for (const [cx, cy, r] of circles) for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; ring.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  const loop0 = hull2(ring);
  // resample the loop by arc length
  const segL = loop0.map((p, i) => Math.hypot(loop0[(i + 1) % loop0.length][0] - p[0], loop0[(i + 1) % loop0.length][1] - p[1]));
  const loopLen = segL.reduce((a, b) => a + b, 0);
  const at = (s) => { // point + outward normal at arc length s
    s = ((s % loopLen) + loopLen) % loopLen;
    for (let i = 0; i < loop0.length; i++) {
      if (s <= segL[i] || i === loop0.length - 1) {
        const a = loop0[i], b = loop0[(i + 1) % loop0.length], t = segL[i] ? s / segL[i] : 0;
        const tx = (b[0] - a[0]) / (segL[i] || 1), ty = (b[1] - a[1]) / (segL[i] || 1);
        return { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), nx: ty, ny: -tx, tx, ty }; // CCW loop: outward = (ty, -tx)
      }
      s -= segL[i];
    }
  };
  const track = new THREE.Group(); track.name = 'track'; chassis.add(track);
  { // belt: closed ribbon with thickness
    const N = 160, hw = S.trackW / 2, pos = [], idx = [];
    for (let i = 0; i < N; i++) {
      const q = at((i / N) * loopLen), ox = q.x + q.nx * S.beltT, oy = q.y + q.ny * S.beltT;
      pos.push(q.x, q.y, -hw, q.x, q.y, hw, ox, oy, -hw, ox, oy, hw); // inner L, inner R, outer L, outer R
    }
    for (let i = 0; i < N; i++) {
      const a = i * 4, b = ((i + 1) % N) * 4;
      idx.push(a + 2, b + 2, a + 3, a + 3, b + 2, b + 3); // outer face
      idx.push(a, a + 1, b, a + 1, b + 1, b);             // inner face
      idx.push(a, b, a + 2, a + 2, b, b + 2);             // left edge
      idx.push(a + 1, a + 3, b + 1, a + 3, b + 3, b + 1); // right edge
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, M.track.clone()); m.material.side = THREE.DoubleSide; m.castShadow = m.receiveShadow = true; m.name = 'belt'; track.add(m);
  }
  // lugs: one InstancedMesh, re-laid along the loop as the track rolls
  const nLug = Math.floor(loopLen / S.lugPitch), lugGeo = new THREE.BoxGeometry(0.028, S.lug, S.trackW * 0.94);
  const lugs = new THREE.InstancedMesh(lugGeo, M.lug, nLug); lugs.castShadow = true; lugs.name = 'lugs'; track.add(lugs);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
  const layLugs = (off) => {
    for (let k = 0; k < nLug; k++) {
      const q = at(k * (loopLen / nLug) + off), d = S.beltT + S.lug / 2;
      _e.set(0, 0, Math.atan2(q.ny, q.nx) - Math.PI / 2); _q.setFromEuler(_e);
      _m.compose(V(q.x + q.nx * d, q.y + q.ny * d, 0), _q, V(1, 1, 1)); lugs.setMatrixAt(k, _m);
    }
    lugs.instanceMatrix.needsUpdate = true;
  };
  layLugs(0);
  // sprocket / idler / bogie wheels (spin with the track) + slide rails + rear shock
  const spinners = [];
  const wheelAt = (cx, cy, r, z, mat, name) => { const w = cyl(r, r, 0.05, 14, mat, name); w.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.position.set(cx, cy, z); g.add(w); const hub = cyl(r * 0.35, r * 0.35, 0.055, 8, M.metal, 'hub'); hub.rotation.x = Math.PI / 2; g.add(hub); track.add(g); spinners.push({ g, r }); return g; };
  const rz = S.trackW / 2 - 0.07;
  for (const z of [-rz, rz]) {
    wheelAt(circles[0][0], circles[0][1], circles[0][2] - 0.012, z, M.trim, 'sprocket');
    wheelAt(circles[2][0], circles[2][1], circles[2][2] - 0.008, z, M.trim, 'idler');
    for (let i = 1; i <= 2; i++) wheelAt(lerp(circles[1][0], circles[2][0], i / 3), lift + 0.07, 0.055, z, M.trim, 'bogie');
    track.add(cbox(circles[2][0], circles[1][0] + 0.02, lift + 0.012, lift + 0.07, z - 0.02, z + 0.02, 0.008, M.metal, 'slideRail'));
    track.add(rod([circles[1][0] - 0.1, lift + 0.07, z], [circles[0][0] - 0.12, S.tunnelY - 0.04, z], 0.016, 6, M.metal, 'torqueArm'));
    track.add(rod([circles[2][0] + 0.32, lift + 0.07, z], [circles[2][0] + 0.12, S.tunnelY - 0.06, z], 0.016, 6, M.metal, 'torqueArm'));
  }
  track.add(coilover([lerp(circles[1][0], circles[2][0], 0.55), lift + 0.08, 0], [lerp(circles[1][0], circles[2][0], 0.3), S.tunnelY - 0.05, 0], M, 0.04));
  track.add(rod([circles[0][0], circles[0][1], -S.trackW / 2 - 0.03], [circles[0][0], circles[0][1], S.trackW / 2 + 0.03], 0.02, 8, M.metal, 'driveAxle'));

  // ================= FRONT: belly pan, A-arms, coilovers, spindles + skis
  chassis.add(hull([[1.30, 0.32, -0.09], [1.30, 0.32, 0.09], [1.18, 0.15, -0.25], [1.18, 0.15, 0.25], [0.30, 0.11, -0.30], [0.30, 0.11, 0.30], [0.05, 0.18, -0.27], [0.05, 0.18, 0.27],
    [1.18, 0.27, -0.27], [1.18, 0.27, 0.27], [0.05, 0.30, -0.27], [0.05, 0.30, 0.27]], M.trim, 'bellyPan'));
  for (const side of [1, -1]) {
    const tag = side > 0 ? 'R' : 'L';
    const sp = new THREE.Group(); sp.name = 'spindle' + tag; sp.position.set(SX, 0, side * ST); chassis.add(sp);
    // ski: side profile extruded across its width, keel underneath, saddle + spindle tube on top
    const L = S.skiLen, r0 = -L * 0.5, tipS = L * 0.5;
    const prof = [[r0, 0], [tipS - 0.22, 0], [tipS - 0.1, 0.05], [tipS, 0.16], [tipS - 0.03, 0.185], [tipS - 0.13, 0.075], [tipS - 0.24, 0.032], [r0 + 0.03, 0.032], [r0, 0.02]];
    sp.add(sideExtrude(prof, -S.skiW / 2, S.skiW / 2, 0.006, M.ski, 'ski'));
    sp.add(cbox(r0 + 0.08, tipS - 0.25, -0.016, 0.002, -0.012, 0.012, 0.004, M.metal, 'keel'));
    sp.add(cbox(-0.12, 0.12, 0.03, 0.09, -0.04, 0.04, 0.012, M.trim, 'saddle'));
    sp.add(rod([0, 0.08, 0], [0, 0.31, 0], 0.028, 8, M.metal, 'spindleTube'));
    sp.add(rod([0, 0.13, 0], [-0.12, 0.13, -side * 0.06], 0.012, 6, M.metal, 'steerArm'));
    if (S.style !== 'classic') sp.add(rod([tipS - 0.06, 0.15, -S.skiW / 2 + 0.01], [tipS - 0.06, 0.15, S.skiW / 2 - 0.01], 0.012, 6, M.trim, 'skiLoop'));
    // A-arms (fixed): two V's from the bulkhead to the spindle tube
    const zi = side * 0.17, zo = side * (ST - 0.03);
    for (const [yi, yo] of [[0.2, 0.12], [0.33, 0.28]]) {
      chassis.add(rod([SX - 0.14, yi, zi], [SX, yo, zo], 0.014, 6, M.metal, 'aArm'));
      chassis.add(rod([SX + 0.12, yi, zi], [SX, yo, zo], 0.014, 6, M.metal, 'aArm'));
    }
    chassis.add(coilover([SX - 0.02, 0.15, side * (ST - 0.1)], [SX - 0.06, 0.52, side * 0.2], M));
    chassis.add(rod([SX - 0.12, 0.13, side * 0.12], [SX - 0.12, 0.13, side * (ST - 0.06)], 0.01, 6, M.metal, 'tieRod'));
    wheels.push({ name: 'F' + tag, steer: sp, spin: new THREE.Group(), front: true, side, restY: 0, ax: SX });
    // rear "wheels": only spray emitters, never detach
    const em = new THREE.Object3D(); em.position.set(S.trackRearX, 0.08, side * S.trackW * 0.4); chassis.add(em);
    wheels.push({ name: 'R' + tag, steer: em, spin: new THREE.Group(), front: false, side, restY: 0, ax: S.trackRearX, noDetach: true });
  }

  // engine bay (seen with the hood up / body lifted)
  chassis.add(cbox(0.48, 0.86, 0.24, 0.50, -0.17, 0.17, 0.03, M.engine, 'engineBlock'));
  for (const z of [-0.08, 0.08]) for (let i = 0; i < 5; i++) chassis.add(cbox(0.52 + i * 0.07, 0.56 + i * 0.07, 0.50, 0.58, z - 0.06, z + 0.06, 0.006, M.engine, 'fin'));
  {
    const pipe = new THREE.CatmullRomCurve3([V(0.84, 0.44, 0.1), V(1.06, 0.42, 0.14), V(1.14, 0.3, 0.02), V(1.02, 0.2, -0.14), V(0.6, 0.18, -0.2), V(0.25, 0.2, -0.18)]);
    chassis.add(mesh(new THREE.TubeGeometry(pipe, 40, 0.05, 8, false), M.chrome, 'tunedPipe'));
    const clutch = cyl(0.12, 0.12, 0.07, 14, M.metal, 'clutch'); clutch.rotation.x = Math.PI / 2; clutch.position.set(0.42, 0.34, -0.24); chassis.add(clutch);
    chassis.add(cbox(0.92, 1.12, 0.28, 0.42, -0.14, 0.14, 0.02, M.trim, 'airbox'));
  }

  // ================= TUNNEL, running boards, rear bumper, flap (chassis: crash parts live in body for detach)
  const TY = S.tunnelY, TH = S.tunnelHalf, tunRear = S.trackRearX - 0.2;
  chassis.add(cbox(tunRear, 0.3, TY - 0.035, TY, -TH, TH, 0.01, M.metal, 'tunnelTop'));
  for (const side of [1, -1]) {
    chassis.add(cbox(tunRear, 0.3, 0.26, TY, side > 0 ? TH - 0.02 : -TH, side > 0 ? TH : -TH + 0.02, 0.005, M.trim, 'tunnelSide'));
    chassis.add(cbox(tunRear + 0.05, S.seatRearX + 0.1, TY - 0.08, TY - 0.03, side > 0 ? TH : -TH - 0.004, side > 0 ? TH + 0.004 : -TH, 0.004, M.body, 'tunnelStripe'));
    chassis.add(cbox(S.seatRearX + 0.05, 0.12, 0.25, 0.28, side > 0 ? TH : -S.boardHalf, side > 0 ? S.boardHalf : -TH, 0.008, M.metal, 'runningBoard'));
    for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) {
      const x = lerp(S.seatRearX + 0.12, 0.05, i / 8), z = side * lerp(TH + 0.05, S.boardHalf - 0.05, j);
      chassis.add(cbox(x - 0.025, x + 0.025, 0.279, 0.283, z - 0.02, z + 0.02, 0.004, M.dark, 'boardHole'));
    }
    chassis.add(rod([0.12, 0.28, side * S.boardHalf], [0.24, 0.46, side * (TH + 0.04)], 0.014, 6, M.metal, 'toeBrace'));
  }
  for (let i = 0; i < 6; i++) { const x = lerp(tunRear + 0.06, S.seatRearX - 0.05, i / 5); chassis.add(cbox(x - 0.008, x + 0.008, TY, TY + 0.006, -TH + 0.04, TH - 0.04, 0.002, M.dark, 'coolerRib')); }

  // ================= BODY: hood (tilts forward), windshield, side panels, seat, cargo, bars
  // hood shell from sections
  const hoodPivot = new THREE.Group(); hoodPivot.name = 'hood'; const hp = [S.hood[0][0], S.hood[0][2] + 0.02]; hoodPivot.position.set(hp[0], hp[1], 0); body.add(hoodPivot);
  const hoodIn = new THREE.Group(); hoodIn.position.set(-hp[0], -hp[1], 0); hoodPivot.add(hoodIn);
  const C = S.hoodChamfer, hpts = [];
  for (const [x, yt, yb, h] of S.hood) for (const sd of [-1, 1]) hpts.push([x, yb, sd * h * 0.94], [x, yt - C, sd * h], [x, yt, sd * Math.max(0.03, h - C * 1.3)]);
  for (const [x, yt] of S.hood) hpts.push([x, yt + S.ridge, 0]);
  const hoodShell = hull(hpts, M.body, 'hoodShell'); hoodIn.add(hoodShell);
  const hoodAt = (x) => { // interpolated section at x
    const H = S.hood; let i = 0; while (i < H.length - 2 && x < H[i + 1][0]) i++;
    const t = clamp01((H[i][0] - x) / (H[i][0] - H[i + 1][0])); return H[i].map((v, k) => lerp(v, H[i + 1][k], t));
  };
  // accent stripe: raycast strips onto the hood sides
  for (const side of [1, -1]) {
    const pts = [];
    for (const x of [1.0, 0.78, 0.56]) { const [, yt, yb, h] = hoodAt(x); const hit = surf(hoodShell, [x, lerp(yb, yt, 0.6), side * 2], [0, 0, -side]); if (hit) pts.push(hit.p.clone().addScaledVector(hit.n, 0.003), hit.p.clone().addScaledVector(hit.n, 0.008).add(V(0, 0.045, 0))); }
    if (S.style !== 'classic' && pts.length >= 4) hoodIn.add(hull(pts.map((p) => [p.x, p.y, p.z]), M.accent, 'hoodStripe'));
  }
  // headlights: raycast onto the nose
  if (S.headlight === 'round') {
    const x = S.hood[0][0] + 0.2, hit = surf(hoodShell, [x, lerp(S.hood[1][2], S.hood[1][1], 0.55), 0], [1, 0, 0]) || surf(hoodShell, [2, 0.45, 0], [-1, 0, 0]);
    const hit2 = surf(hoodShell, [2, lerp(S.hood[1][2], S.hood[1][1], 0.6), 0], [-1, 0, 0]);
    if (hit2) {
      const ring = []; for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; ring.push([Math.cos(a) * 0.1, Math.sin(a) * 0.1]); }
      hoodIn.add(onSurface(hit2, ring.map(([a, b]) => [a * 1.25, b * 1.25]), V(0, 1, 0), M.chrome, 'lampBezel', 0.002, 0.02));
      const lens = onSurface(hit2, ring, V(0, 1, 0), M.lamp, 'headlight', 0.01, 0.02); hoodIn.add(lens); lights.head.push(lens);
    }
  } else for (const side of [1, -1]) {
    const x = lerp(S.hood[0][0], S.hood[2][0], 0.55), [, yt, yb] = hoodAt(x);
    const hit = surf(hoodShell, [x + 0.4, lerp(yb, yt, 0.55), side * 0.16], [-1, -0.15, side * 0.35]);
    if (!hit) continue;
    const slit = [[-0.1 * side, 0.025], [0.09 * side, 0.045], [0.11 * side, 0.015], [0.02 * side, -0.03], [-0.1 * side, -0.02]];
    hoodIn.add(onSurface(hit, slit.map(([a, b]) => [a * 1.2, b * 1.5]), V(0, 1, 0), M.dark, 'lampBezel', 0.002, 0.012));
    const lens = onSurface(hit, slit, V(0, 1, 0), M.lamp, 'headlight', 0.008, 0.012); hoodIn.add(lens); lights.head.push(lens);
  }
  // windshield on the hood (curved grid) + trim band
  {
    const bx = S.wsBaseX, [, byt] = hoodAt(bx), H = S.wsH, nu = 9, nv = 4, pos = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu * 2 - 1, v = j / nv, half = lerp(S.wsHalf, S.wsHalf * 0.82, v);
      const x = bx - S.wsLean * v - 0.08 * u * u * (0.4 + v), y = byt - 0.01 + H * v + (S.style === 'classic' ? 0 : -0.05 * Math.abs(u) * v);
      pos.push(x, y, u * half);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const ws = new THREE.Mesh(g, M.glass); ws.name = 'windshield'; ws.castShadow = true; hoodIn.add(ws);
    const band = []; for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1; band.push([bx - 0.08 * u * u * 0.4 + 0.012, byt - 0.012, u * S.wsHalf]); }
    for (let i = 0; i < nu; i++) hoodIn.add(hull([band[i], band[i + 1], [band[i][0] - 0.03, band[i][1] + 0.045, band[i][2]], [band[i + 1][0] - 0.03, band[i + 1][1] + 0.045, band[i + 1][2]], [band[i][0] - 0.02, band[i][1], band[i][2]], [band[i + 1][0] - 0.02, band[i + 1][1], band[i + 1][2]]], M.trim, 'wsTrim'));
  }
  // side panels ("doors"): hinge along their top edge, swing outward
  const doors = {};
  for (const side of [1, -1]) {
    const tag = side > 0 ? 'R' : 'L';
    const xs = [0.98, 0.76, 0.5, 0.26].map((x) => [x, ...hoodAt(x)]);
    const yTop = Math.min(...xs.map((s) => s[3])) - 0.005;
    const piv = new THREE.Group(); piv.name = 'sidePanel' + tag; piv.position.set(0.62, yTop, side * hoodAt(0.62)[3]); body.add(piv);
    const inner = new THREE.Group(); inner.position.set(-0.62, -yTop, -side * hoodAt(0.62)[3]); piv.add(inner);
    const pts = [];
    for (const [x, , yb, h] of xs) for (const [y, dz] of [[0.2, -0.05], [Math.min(yb + 0.01, yTop + 0.06), 0]]) pts.push([x, y, side * (h + dz - 0.004)], [x, y, side * (h + dz - 0.03)]);
    const panel = hull(pts, M.trim, 'sidePanel'); inner.add(panel);
    for (let i = 0; i < 4; i++) { // vent slots
      const x = 0.78 - i * 0.075, h = hoodAt(x)[3];
      inner.add(cbox(x - 0.02, x + 0.02, 0.27, 0.38, side > 0 ? h - 0.03 : -h - 0.006, side > 0 ? h + 0.006 : -h + 0.03, 0.006, M.dark, 'vent'));
    }
    doors[tag] = piv;
  }
  // console between the windshield and the seat (fixed, carries the bar post)
  body.add(hull([[0.36, TY, -0.22], [0.36, TY, 0.22], [0.36, 0.76, -0.2], [0.36, 0.76, 0.2], [0.14, TY, -0.2], [0.14, TY, 0.2], [0.14, 0.72, -0.17], [0.14, 0.72, 0.17]], M.trim, 'console'));
  // seat
  {
    const f = S.seatFrontX, r = S.seatRearX, y0 = TY, yt = S.seatTopY, h = S.seatHalf;
    // cushion: crowned top, rounded edges, slight taper to the front
    body.add(hull([[f, y0, -h * 0.75], [f, y0, h * 0.75], [f - 0.03, yt - 0.07, -h * 0.72], [f - 0.03, yt - 0.07, h * 0.72], [f - 0.14, yt - 0.005, -h * 0.7], [f - 0.14, yt - 0.005, h * 0.7], [f - 0.14, yt + 0.015, 0],
      [r + 0.12, yt, -h * 0.82], [r + 0.12, yt, h * 0.82], [r + 0.12, yt + 0.02, 0], [r + 0.02, yt - 0.03, -h * 0.85], [r + 0.02, yt - 0.03, h * 0.85], [r, y0, -h], [r, y0, h],
      [lerp(f, r, 0.5), yt - 0.05, -h], [lerp(f, r, 0.5), yt - 0.05, h], [lerp(f, r, 0.5), y0, -h], [lerp(f, r, 0.5), y0, h]], M.seat, 'seat'));
    // seat base: a thin coloured strip along the bottom of each side
    for (const side of [1, -1]) body.add(cbox(r + 0.01, f - 0.04, y0, y0 + 0.07, side > 0 ? h - 0.02 : -h - 0.006, side > 0 ? h + 0.006 : -h + 0.02, 0.006, M.seatSide, 'seatBase'));
    if (S.twoUp) { // passenger backrest + grab handles
      body.add(cbox(r - 0.06, r + 0.05, yt - 0.04, yt + 0.32, -h * 0.85, h * 0.85, 0.035, M.seat, 'backrest'));
      // passenger grab handles: a loop on each side of the seat at the passenger's hips
      const gx = lerp(f, r, 0.68), gw = 0.15, gy0 = yt - 0.13, gy1 = yt + 0.03;
      for (const side of [1, -1]) {
        const z0 = side * (h - 0.01), z1 = side * (h + 0.065);
        const loop = new THREE.CatmullRomCurve3([V(gx - gw, gy0, z0), V(gx - gw, gy0 + 0.05, side * (h + 0.04)), V(gx - gw * 0.75, gy1 - 0.02, z1), V(gx, gy1, z1),
          V(gx + gw * 0.75, gy1 - 0.02, z1), V(gx + gw, gy0 + 0.05, side * (h + 0.04)), V(gx + gw, gy0, z0)]);
        body.add(mesh(new THREE.TubeGeometry(loop, 24, 0.017, 7, false), M.trim, 'grabHandle'));
        const grip = new THREE.CatmullRomCurve3([V(gx - gw * 0.55, gy1 - 0.01, z1), V(gx, gy1 + 0.005, z1), V(gx + gw * 0.55, gy1 - 0.01, z1)]);
        body.add(mesh(new THREE.TubeGeometry(grip, 10, 0.024, 8, false), M.dark, 'grabHandleGrip'));
        for (const x of [gx - gw, gx + gw]) body.add(cbox(x - 0.035, x + 0.035, gy0 - 0.03, gy0 + 0.03, side > 0 ? h - 0.015 : -h - 0.005, side > 0 ? h + 0.005 : -h + 0.015, 0.006, M.metal, 'handleMount'));
      }
    }
  }
  // rear cargo box (trunk) or rack, tail light
  const trunkPivot = new THREE.Group(); trunkPivot.name = 'trunk';
  const cx0 = S.seatRearX - 0.02, cx1 = S.trackRearX + 0.02, ctop = TY + 0.17;
  if (S.cargo) {
    body.add(cbox(cx1, cx0, TY, ctop - 0.02, -TH + 0.02, TH - 0.02, 0.02, M.trim, 'cargoBox'));
    trunkPivot.position.set(cx0, ctop - 0.02, 0); body.add(trunkPivot);
    const lid = cbox(cx1 - cx0, 0, 0, 0.045, -TH + 0.01, TH - 0.01, 0.02, M.body, 'cargoLid'); trunkPivot.add(lid);
    const tl = cbox(cx1 - cx0 - 0.012, cx1 - cx0 + 0.02, 0.006, 0.034, -0.14, 0.14, 0.006, M.tail, 'tailLight'); trunkPivot.add(tl); lights.tail.push(tl);
  } else {
    trunkPivot.position.set(cx0, TY, 0); body.add(trunkPivot);
    const tl = cbox(tunRear + 0.02, tunRear + 0.05, TY - 0.07, TY - 0.03, -0.12, 0.12, 0.006, M.tail, 'tailLight'); body.add(tl); lights.tail.push(tl);
    if (S.rack) { // tubular rear rack on the tunnel
      const rx0 = S.seatRearX - 0.08, rx1 = tunRear + 0.06, ry = TY + 0.16, rzz = TH - 0.02;
      for (const side of [1, -1]) {
        trunkPivot.add(rod([rx0 - cx0, ry - TY, side * rzz], [rx1 - cx0, ry - TY, side * rzz], 0.014, 6, M.trim, 'rackRail'));
        for (const x of [rx0, rx1]) trunkPivot.add(rod([x - cx0, 0, side * rzz], [x - cx0, ry - TY, side * rzz], 0.014, 6, M.trim, 'rackLeg'));
      }
      for (let i = 0; i <= 4; i++) { const x = lerp(rx0, rx1, i / 4) - cx0; trunkPivot.add(rod([x, ry - TY, -rzz], [x, ry - TY, rzz], 0.011, 6, M.trim, 'rackBar')); }
    }
  }
  // handlebar (steers): pivot on the post, inner group in body coordinates
  const bx = S.barX, by = S.barY, post0 = [0.3, 0.72];
  const barPiv = new THREE.Group(); barPiv.name = 'bars'; barPiv.position.set(post0[0], post0[1], 0); body.add(barPiv);
  const barIn = new THREE.Group(); barIn.position.set(-post0[0], -post0[1], 0); barPiv.add(barIn);
  barIn.add(rod([post0[0], post0[1], 0], [bx + 0.03, by - 0.04 - S.riser, 0], 0.024, 8, M.trim, 'steerPost'));
  if (S.riser) barIn.add(rod([bx + 0.03, by - 0.06 - S.riser, 0], [bx, by - 0.01, 0], 0.02, 8, M.metal, 'riser'));
  barIn.add(rod([bx, by, -S.barHalf * 0.55], [bx, by, S.barHalf * 0.55], 0.012, 8, M.metal, 'bar'));
  for (const side of [1, -1]) {
    barIn.add(rod([bx, by, side * S.barHalf * 0.55], [bx - 0.02, by + 0.03, side * S.barHalf], 0.012, 8, M.metal, 'barEnd'));
    barIn.add(rod([bx - 0.005, by + 0.012, side * (S.barHalf - 0.1)], [bx - 0.02, by + 0.03, side * S.barHalf], 0.019, 8, M.trim, 'grip'));
    if (S.style !== 'classic') barIn.add(hull([[bx + 0.11, by - 0.04, side * (S.barHalf - 0.15)], [bx + 0.11, by + 0.1, side * (S.barHalf - 0.14)], [bx + 0.04, by - 0.03, side * (S.barHalf + 0.03)], [bx + 0.05, by + 0.12, side * (S.barHalf + 0.03)],
      [bx + 0.09, by - 0.04, side * (S.barHalf - 0.15)], [bx + 0.09, by + 0.1, side * (S.barHalf - 0.14)]], S.style === 'mountain' ? M.body : M.trim, 'handGuard'));
    barIn.add(rod([bx + 0.04, by - 0.005, side * (S.barHalf - 0.2)], [bx + 0.07, by - 0.02, side * (S.barHalf - 0.08)], 0.006, 5, M.metal, side > 0 ? 'throttle' : 'brakeLever'));
  }
  barIn.add(cbox(bx - 0.02, bx + 0.08, by + 0.01, by + 0.08, -0.08, 0.08, 0.015, M.trim, 'gaugePod'));
  barIn.add(cbox(bx - 0.022, bx + 0.02, by + 0.03, by + 0.075, -0.06, 0.06, 0.006, M.dark, 'gauge'));

  // ================= crash parts: front bumper, rear bumper + flap (detachable groups in body)
  const fb = new THREE.Group(); fb.name = 'frontBumper'; body.add(fb);
  const nx = S.hood[0][0], ny = S.hood[0][2];
  if (S.bumper !== 'none') {
    const bm = S.bumper === 'chrome' ? M.chrome : M.trim, bz = S.hood[1][3] * 0.85;
    fb.add(rod([nx + 0.05, ny - 0.02, -bz * 0.6], [nx + 0.05, ny - 0.02, bz * 0.6], 0.018, 8, bm, 'bumperBar'));
    for (const side of [1, -1]) fb.add(rod([nx + 0.05, ny - 0.02, side * bz * 0.6], [nx - 0.16, ny - 0.07, side * bz], 0.018, 8, bm, 'bumperBar'));
  } else fb.add(cbox(nx - 0.05, nx + 0.03, ny - 0.07, ny - 0.02, -0.08, 0.08, 0.01, M.trim, 'noseGuard'));
  const rb = new THREE.Group(); rb.name = 'rearBumper'; body.add(rb);
  rb.add(rod([tunRear - 0.04, TY + 0.02, -TH + 0.03], [tunRear - 0.04, TY + 0.02, TH - 0.03], 0.016, 8, M.trim, 'grabBar'));
  for (const side of [1, -1]) rb.add(rod([tunRear - 0.04, TY + 0.02, side * (TH - 0.03)], [tunRear + 0.1, TY - 0.01, side * (TH - 0.005)], 0.016, 8, M.trim, 'grabBar'));
  if (S.flap) rb.add(cbox(tunRear - 0.03, tunRear - 0.012, 0.1, TY - 0.04, -S.trackW / 2 - 0.02, S.trackW / 2 + 0.02, 0.006, M.dark, 'snowFlap'));
  rb.add(cbox(tunRear - 0.036, tunRear - 0.03, 0.2, 0.24, -0.1, 0.1, 0.003, M.tail, 'reflector'));
  parts.frontBumper = fb; parts.rearBumper = rb; parts.hood = hoodPivot; parts.trunk = trunkPivot;

  // ================= optional trailer (2 passenger seats + ski basket), built on first use
  let trailer = null;
  const ensureTrailer = () => {
    if (trailer) return trailer;
    trailer = createSledTrailer(S, { body: S.colors.trim, accent: S.colors.body, seat: S.colors.seat, metal: S.colors.metal });
    root.add(trailer.pivot); chassis.add(trailer.hitch);
    for (const l of trailer.tail) lights.tail.push(l);
    return trailer;
  };
  if (S.trailer) ensureTrailer();

  // ================= API (same surface as createVehicle)
  const state = { steer: 0, hood: 0, trunk: 0, roll: 0, lift: 0, doorL: 0, doorR: 0 };
  const steeringWheel = barPiv;
  const api = {
    root, body, chassis, parts, wheels, doors, lights, spec: S, materials: M, coilovers: [], steeringWheel,
    setSteer(a) { state.steer = a; for (const w of wheels) if (w.front && !w.detached) w.steer.rotation.y = a; barPiv.rotation.y = a * 0.75; },
    setDoor(tag, t) { state['door' + tag] = t; const s = tag === 'R' ? 1 : -1; doors[tag].rotation.x = s * -ease(clamp01(t)) * 1.25; },
    setHood(t) { state.hood = t; hoodPivot.rotation.z = -ease(clamp01(t)) * 1.05; },
    setTrunk(t) { state.trunk = t; trunkPivot.rotation.z = -ease(clamp01(t)) * (S.cargo ? 1.4 : 0); if (trailer) trailer.setGate(t); },
    // hitch / unhitch the passenger + ski trailer
    setTrailer(on) { if (on) ensureTrailer(); if (trailer) { trailer.pivot.visible = trailer.hitch.visible = !!on; trailer.reset(); } state.trailer = !!on; },
    get trailer() { return trailer && trailer.pivot.visible ? trailer : null; },
    setSpoiler() {},
    roll(dist) { // track runs backwards along the ground as the sled moves forward
      state.roll += dist; layLugs(-state.roll);
      for (const s of spinners) s.g.rotation.z = -state.roll / s.r;
      if (trailer && trailer.pivot.visible) trailer.follow(dist, root.rotation.y);
    },
    setBodyLift(t) { state.lift = t; body.position.y = ease(clamp01(t)) * 1.1; },
    setLights(on) { for (const m of lights.head) m.material.emissiveIntensity = on ? 2.4 : 0.35; for (const m of lights.tail) m.material.emissiveIntensity = on ? 1.6 : 0.25; },
    setSuspension() {},
    state,
  };
  api.setLights(false);
  return api;
}
