// Procedural low-poly SKI LIFTS for three.js: a detachable-style quad CHAIRLIFT and a GONDOLA.
// One builder, two carrier types. Everything follows a real lift's anatomy:
//   haul rope loop (up line + down line, sagging between supports) turning round two horizontal
//   bull wheels; tubular towers with crossarms, sheave trains under the rope, ladders and a work
//   platform; a bottom (return) and a top (drive) terminal with platforms, canopies over the bull
//   wheels, an operator hut and, at the top, the drive house; carriers on grips that hang plumb.
//   Chairs: 4-seat bench + backrest, armrests, restraint bar with footrests that lowers on the line
//   and lifts in the stations. Gondola cabins: 8-seat cabins with a window band and sliding doors
//   that open in the stations.
// Axes: +X forward, +Y up, +Z right, metres. The lift line is built along local +X, then placed.
import * as THREE from 'three';
import { prim } from './vehicle.js';
import { bake } from './tramway.js';

const { V, mesh, hull, cbox, cyl, rod } = prim;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => Math.max(0, Math.min(1, t));
const ease = (t) => t * t * (3 - 2 * t);

export const LIFT_PRESETS = {
  chair: { type: 'chair', gauge: 5.2, towerH: 8.5, spanMax: 42, spacing: 14, speed: 2.4, hang: 2.35, seatH: 0.55, sagK: 0.022, seats: 4,
    colors: { steel: 0x8b949c, carrier: 0x3c4148, seat: 0x1f63b4, accent: 0xf2b705, canopy: 0x2c3a46, hut: 0xa8432e, rope: 0x2a2b2e, concrete: 0xb9bcbd } },
  gondola: { type: 'gondola', gauge: 6.0, towerH: 12, spanMax: 60, spacing: 24, speed: 4.2, hang: 3.1, seatH: 0.3, sagK: 0.02,
    colors: { steel: 0x9aa3ab, carrier: 0x50565e, seat: 0xc8202a, accent: 0xefefea, canopy: 0x7a2027, hut: 0x6e4b33, rope: 0x2a2b2e, concrete: 0xb9bcbd, glass: 0x1e2b36 } },
};

function mats(c) {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, flatShading: true, ...o });
  return {
    steel: std(c.steel, { roughness: 0.45, metalness: 0.55 }), carrier: std(c.carrier, { roughness: 0.4, metalness: 0.5 }), seat: std(c.seat, { roughness: 0.8 }),
    accent: std(c.accent, { roughness: 0.5 }), canopy: std(c.canopy, { roughness: 0.55 }), hut: std(c.hut, { roughness: 0.8 }), rope: std(c.rope, { roughness: 0.7, metalness: 0.4 }),
    concrete: std(c.concrete, { roughness: 0.95 }), dark: std(0x111214, { roughness: 0.9 }), rubber: std(0x1b1c1f, { roughness: 0.9 }),
    glass: std(c.glass ?? 0x2a3846, { roughness: 0.15, metalness: 0.3 }), white: std(0xf4f4f0, { roughness: 0.7 }), snow: std(0xf4f7fb, { roughness: 1 }),
    wood: std(0x7a5636, { roughness: 0.9 }),
  };
}

// ---------------------------------------------------------------- carriers (built facing +X, grip at origin)
function buildChair(S, M) {
  const g = new THREE.Group(); g.name = 'chair';
  const W = S.seats * 0.52, hz = W / 2, sy = -S.hang, bx = -0.42; // seat height (rel. to rope), backrest x
  g.add(cbox(-0.28, 0.28, -0.13, 0.09, -0.09, 0.09, 0.02, M.carrier, 'grip'));
  g.add(cbox(-0.2, 0.2, 0.03, 0.12, -0.12, 0.12, 0.02, M.dark, 'gripJaw'));
  // hanger: down, back behind the riders, down to the seat frame
  g.add(rod([0, -0.1, 0], [0, -1.45, 0], 0.045, 8, M.carrier, 'hanger'));
  g.add(rod([0, -1.45, 0], [bx, -1.78, 0], 0.045, 8, M.carrier, 'hanger'));
  g.add(rod([bx, -1.78, 0], [bx - 0.02, sy + 0.05, 0], 0.045, 8, M.carrier, 'hanger'));
  g.add(rod([bx - 0.02, sy + 0.02, -hz], [bx - 0.02, sy + 0.02, hz], 0.035, 8, M.carrier, 'seatFrame'));
  g.add(rod([bx - 0.06, -1.95, -hz], [bx - 0.06, -1.95, hz], 0.03, 8, M.carrier, 'backFrame'));
  // seat + backrest pads, split per rider
  for (let i = 0; i < S.seats; i++) {
    const z0 = -hz + i * (W / S.seats) + 0.02, z1 = z0 + W / S.seats - 0.04;
    g.add(hull([[bx + 0.02, sy + 0.02, z0], [bx + 0.02, sy + 0.02, z1], [0.16, sy + 0.05, z0], [0.16, sy + 0.05, z1],
      [bx + 0.02, sy + 0.12, z0], [bx + 0.02, sy + 0.12, z1], [0.16, sy + 0.14, z0], [0.16, sy + 0.14, z1]], M.seat, 'seatPad'));
    g.add(hull([[bx - 0.04, sy + 0.14, z0], [bx - 0.04, sy + 0.14, z1], [bx - 0.12, sy + 0.66, z0], [bx - 0.12, sy + 0.66, z1],
      [bx + 0.04, sy + 0.16, z0], [bx + 0.04, sy + 0.16, z1], [bx - 0.04, sy + 0.66, z0], [bx - 0.04, sy + 0.66, z1]], M.seat, 'backPad'));
  }
  for (const side of [1, -1]) { // armrests
    g.add(rod([bx - 0.02, sy + 0.02, side * (hz + 0.03)], [bx - 0.02, sy + 0.34, side * (hz + 0.03)], 0.022, 6, M.carrier, 'armPost'));
    g.add(rod([bx - 0.02, sy + 0.34, side * (hz + 0.03)], [0.14, sy + 0.3, side * (hz + 0.03)], 0.022, 6, M.carrier, 'armrest'));
  }
  // restraint bar: pivot high behind the riders; down = horizontal in front, footrests below
  const barPiv = new THREE.Group(); barPiv.name = 'restraint'; barPiv.userData.live = true; barPiv.position.set(bx + 0.05, -1.62, 0); g.add(barPiv);
  const L = 0.86, by = 0, fy = sy - 0.42 + 1.62;
  for (const side of [1, -1]) barPiv.add(rod([0, by, side * (hz + 0.06)], [L, by - 0.06, side * (hz + 0.06)], 0.022, 6, M.carrier, 'barArm'));
  barPiv.add(rod([L, by - 0.06, -hz - 0.06], [L, by - 0.06, hz + 0.06], 0.022, 6, M.carrier, 'barFront'));
  for (const z of [-hz * 0.45, hz * 0.45]) {
    barPiv.add(rod([L, by - 0.06, z], [L - 0.05, fy, z], 0.02, 6, M.carrier, 'footPost'));
    barPiv.add(rod([L - 0.05, fy, z - 0.32], [L - 0.05, fy, z + 0.32], 0.02, 6, M.carrier, 'footrest'));
  }
  barPiv.add(cbox(L - 0.04, L + 0.04, by - 0.1, by - 0.02, -0.25, 0.25, 0.01, M.accent, 'barPad'));
  g.userData.setBar = (down) => { barPiv.rotation.z = (1 - ease(clamp01(down))) * 1.45; };
  g.userData.seat = V(-0.1, sy + 0.95, 0.62); // rider's eye (outer seat, clear of the hanger)
  return g;
}
function buildCabin(S, M) {
  const g = new THREE.Group(); g.name = 'cabin';
  const fy = -S.hang, ty = fy + 2.05, hx = 0.95, hz = 0.8;
  g.add(cbox(-0.3, 0.3, -0.13, 0.09, -0.09, 0.09, 0.02, M.carrier, 'grip'));
  g.add(rod([0, -0.1, 0], [0, -0.55, 0], 0.05, 8, M.carrier, 'hanger'));
  g.add(rod([0, -0.55, 0], [0, -0.55, hz * 0.55], 0.05, 8, M.carrier, 'hanger'));
  g.add(rod([0, -0.55, hz * 0.55], [0, ty + 0.12, hz * 0.55], 0.05, 8, M.carrier, 'hanger'));
  g.add(rod([0, ty + 0.12, hz * 0.55], [0, ty + 0.12, 0], 0.05, 8, M.carrier, 'hanger'));
  // body: lower panel, window band, roof (chamfered)
  const c = 0.16;
  g.add(cbox(-hx, hx, fy, fy + 0.95, -hz, hz, c, M.seat, 'cabinLower'));
  g.add(cbox(-hx + 0.03, hx - 0.03, fy + 0.9, ty - 0.3, -hz + 0.03, hz - 0.03, c * 0.8, M.glass, 'cabinGlass'));
  g.add(cbox(-hx, hx, ty - 0.34, ty, -hz, hz, c, M.seat, 'cabinRoof'));
  g.add(cbox(-0.4, 0.4, ty - 0.02, ty + 0.12, -0.3, 0.3, 0.04, M.carrier, 'roofMount'));
  for (const x of [-hx + 0.02, hx - 0.02]) for (const z of [-hz + 0.02, hz - 0.02]) g.add(cbox(x - 0.03, x + 0.03, fy + 0.9, ty - 0.3, z - 0.03, z + 0.03, 0.01, M.seat, 'pillar'));
  g.add(cbox(-hx + 0.05, hx - 0.05, fy + 0.86, fy + 0.92, -hz - 0.006, hz + 0.006, 0.01, M.accent, 'beltLine'));
  // sliding doors on the +Z side (platform side on the up line)
  const doors = [];
  for (const s of [-1, 1]) {
    const d = cbox(s > 0 ? 0 : -0.42, s > 0 ? 0.42 : 0, fy + 0.1, ty - 0.36, hz - 0.01, hz + 0.02, 0.01, M.glass, 'door');
    d.add(cbox(s > 0 ? 0.02 : -0.4, s > 0 ? 0.4 : -0.02, fy + 0.12, fy + 0.85, hz + 0.005, hz + 0.03, 0.008, M.seat, 'doorPanel'));
    d.userData.live = true; g.add(d); doors.push([d, s]);
  }
  g.userData.setBar = (closed) => { const o = (1 - ease(clamp01(closed))) * 0.4; for (const [d, s] of doors) d.position.x = s * o; };
  g.userData.seat = V(0.3, fy + 1.4, 0.3);
  return g;
}

// ---------------------------------------------------------------- tower (local: +X along the line)
function buildTower(S, M, H, slopeDeg) {
  const g = new THREE.Group(); g.name = 'tower';
  const half = S.gauge / 2, arm = half + 0.55;
  g.add(cbox(-0.7, 0.7, -0.4, 0.15, -0.7, 0.7, 0.05, M.concrete, 'footing'));
  { const m = cyl(0.24, 0.34, H, 10, M.steel, 'tube'); m.position.y = H / 2; g.add(m); }
  g.add(cbox(-0.45, 0.45, 0.1, 0.25, -0.45, 0.45, 0.03, M.steel, 'baseFlange'));
  // crossarm + work platform
  g.add(cbox(-0.2, 0.2, H - 0.05, H + 0.3, -arm, arm, 0.04, M.steel, 'crossarm'));
  g.add(cbox(-0.55, -0.22, H + 0.28, H + 0.32, -arm, arm, 0.01, M.dark, 'catwalk'));
  for (const z of [-arm, arm]) g.add(rod([-0.55, H + 0.3, z], [-0.55, H + 1.25, z], 0.02, 5, M.accent, 'rail'));
  g.add(rod([-0.55, H + 1.25, -arm], [-0.55, H + 1.25, arm], 0.02, 5, M.accent, 'rail'));
  // lifting gantry on top
  g.add(rod([0, H + 0.3, -0.25], [0, H + 1.7, 0], 0.03, 6, M.steel, 'gantry'));
  g.add(rod([0, H + 0.3, 0.25], [0, H + 1.7, 0], 0.03, 6, M.steel, 'gantry'));
  g.add(rod([0, H + 1.7, -arm * 0.9], [0, H + 1.7, arm * 0.9], 0.035, 6, M.steel, 'gantryBeam'));
  // ladder up the downhill face
  for (const z of [-0.18, 0.18]) g.add(rod([-0.34, 0.4, z], [-0.27, H - 0.05, z], 0.015, 4, M.steel, 'ladderRail'));
  for (let y = 0.7; y < H - 0.2; y += 0.35) g.add(rod([lerp(-0.34, -0.27, y / H), y, -0.18], [lerp(-0.34, -0.27, y / H), y, 0.18], 0.01, 4, M.steel, 'rung'));
  // sheave trains (6 wheels) under each rope, tilted with the slope
  for (const z of [-half, half]) {
    const tr = new THREE.Group(); tr.position.set(0, H + 0.55, z); tr.rotation.z = slopeDeg; g.add(tr);
    g.add(rod([0, H + 0.3, z], [0, H + 0.5, z], 0.05, 6, M.steel, 'sheaveHanger'));
    tr.add(cbox(-1.25, 1.25, -0.08, 0.04, -0.09, 0.09, 0.02, M.steel, 'sheaveBeam'));
    for (let i = 0; i < 6; i++) {
      const x = -1.05 + i * 0.42, w = cyl(0.16, 0.16, 0.07, 12, M.rubber, 'sheave'); w.rotation.x = Math.PI / 2; w.position.set(x, 0.17, 0); tr.add(w);
      const hub = cyl(0.06, 0.06, 0.1, 6, M.accent, 'sheaveHub'); hub.rotation.x = Math.PI / 2; hub.position.set(x, 0.17, 0); tr.add(hub);
    }
  }
  return g;
}

// ---------------------------------------------------------------- terminal (local: +X up the line; bull wheel at origin + hb)
function buildTerminal(S, M, top, floorY) {
  const g = new THREE.Group(); g.name = top ? 'topTerminal' : 'bottomTerminal';
  const r = S.gauge / 2, hb = S.hang + S.seatH, dir = top ? -1 : 1; // dir: towards the line
  const pl0 = top ? -2.2 : -r - 2.2, pl1 = top ? r + 2.2 : 2.2;
  // platform + steps
  g.add(cbox(Math.min(pl0, pl1) - 6 * (top ? 0 : 0) - (top ? 0 : 2), Math.max(pl0, pl1) + (top ? 2 : 0), -6, 0.25, -r - 2.4, r + 2.4, 0.04, M.concrete, 'platform'));
  // loading / unloading strip on the up-line side (+Z)
  g.add(cbox(-1.4, 1.4, 0.25, 0.27, r - 1.3, r + 1.3, 0.005, top ? M.accent : M.seat, 'loadZone'));
  { const lx = top ? 0.6 : -0.9; g.add(cbox(lx - 0.06, lx + 0.06, 0.25, 0.275, r - 1.4, r + 1.4, 0.003, M.white, 'loadLine')); }
  // bull wheel on a column
  const bw = new THREE.Group(); bw.name = 'bullWheel'; bw.position.y = hb; bw.userData.live = true; g.add(bw);
  const rim = mesh(new THREE.TorusGeometry(r, 0.09, 6, 40), M.rubber, 'bullRim'); rim.rotation.x = Math.PI / 2; bw.add(rim);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; bw.add(rod([0, 0, 0], [Math.cos(a) * r, 0, Math.sin(a) * r], 0.07, 6, M.steel, 'spoke')); }
  bw.add(cyl(0.45, 0.45, 0.5, 10, M.steel, 'hub'));
  { const m = cyl(0.45, 0.6, hb - 0.3, 10, M.steel, 'column'); m.position.y = (hb - 0.3) / 2; g.add(m); }
  // canopy over the bull wheel, on four legs
  const cx0 = -r - 1.4, cx1 = r + 1.4, cz = r + 1.2, cy = hb + 0.7;
  g.add(hull([[cx0, cy, -cz], [cx0, cy, cz], [cx1, cy, -cz], [cx1, cy, cz], [cx0 + 0.4, cy + 1.0, -cz + 0.6], [cx0 + 0.4, cy + 1.0, cz - 0.6], [cx1 - 0.4, cy + 1.0, -cz + 0.6], [cx1 - 0.4, cy + 1.0, cz - 0.6]], M.canopy, 'canopy'));
  g.add(cbox(cx0 - 0.05, cx1 + 0.05, cy - 0.05, cy + 0.12, -cz - 0.05, cz + 0.05, 0.02, M.accent, 'canopyBand'));
  g.add(hull([[cx0 + 0.4, cy + 1.0, -cz + 0.6], [cx0 + 0.4, cy + 1.0, cz - 0.6], [cx1 - 0.4, cy + 1.0, -cz + 0.6], [cx1 - 0.4, cy + 1.0, cz - 0.6], [cx0 + 0.5, cy + 1.12, -cz + 0.7], [cx0 + 0.5, cy + 1.12, cz - 0.7], [cx1 - 0.5, cy + 1.12, -cz + 0.7], [cx1 - 0.5, cy + 1.12, cz - 0.7]], M.snow, 'roofSnow'));
  for (const x of [cx0 + 0.3, cx1 - 0.3]) for (const z of [-cz + 0.3, cz - 0.3]) g.add(rod([x, 0.25, z], [x, cy, z], 0.1, 6, M.steel, 'canopyLeg'));
  // operator hut beside the up line (+Z), drive house on the top terminal
  const hx = top ? 0.5 : -1.2, hz = r + 3.6;
  g.add(cbox(hx - 1.2, hx + 1.2, 0.25, 2.7, hz - 1.0, hz + 1.0, 0.03, M.hut, 'hut'));
  g.add(cbox(hx - 1.22, hx + 1.22, 1.35, 2.15, hz - 1.02, hz + 1.02, 0.01, M.glass, 'hutWindows'));
  g.add(cbox(hx - 1.45, hx + 1.45, 2.7, 2.9, hz - 1.25, hz + 1.25, 0.03, M.white, 'hutRoof'));
  g.add(cbox(hx - 1.4, hx + 1.4, 2.9, 3.05, hz - 1.2, hz + 1.2, 0.05, M.snow, 'hutSnow'));
  if (top) {
    g.add(cbox(r + 1.0, r + 5.5, 0.25, cy + 1.0, -cz, cz, 0.08, M.canopy, 'driveHouse'));
    g.add(cbox(r + 0.95, r + 5.55, cy + 0.2, cy + 0.55, -cz - 0.01, cz + 0.01, 0.01, M.glass, 'driveWindows'));
    g.add(cbox(r + 0.8, r + 5.7, cy + 1.0, cy + 1.2, -cz - 0.2, cz + 0.2, 0.04, M.snow, 'driveSnow'));
  }
  // safety net under the loading zone edge
  g.add(cbox(dir * (r + 0.5), dir * (r + 0.55), 0.25, 1.2, r - 1.6, r + 1.6, 0.005, M.accent, 'gate'));
  g.position.y = floorY;
  const out = bake(g, g.name); // static shell merged per material; the bull wheel stays live
  out.userData.bullWheel = bw;
  return out;
}

// ---------------------------------------------------------------- lift
// opts: { preset: 'chair' | 'gondola', from: [x, z], to: [x, z], ground: (x, z) => y, towers?: n }
export function createSkiLift(opts) {
  const S = { ...LIFT_PRESETS[opts.preset || 'chair'], ...opts };
  S.colors = { ...LIFT_PRESETS[opts.preset || 'chair'].colors, ...(opts.colors || {}) };
  const M = mats(S.colors), G = S.ground || (() => 0);
  const root = new THREE.Group(); root.name = 'skiLift-' + S.type;
  const [x0, z0] = S.from, [x1, z1] = S.to;
  const len = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0);
  root.position.set(x0, 0, z0); root.rotation.y = yaw;
  const toW = (u, w) => [x0 + Math.cos(yaw) * u + Math.sin(yaw) * w, z0 - Math.sin(yaw) * u + Math.cos(yaw) * w]; // local (u along, w lateral) -> world xz
  const gl = (u, w = 0) => G(...toW(u, w));
  const r = S.gauge / 2, hb = S.hang + S.seatH;
  const floor0 = gl(0), floor1 = gl(len);

  // support points along the line: stations + towers (rope heights)
  const nT = S.towers ?? Math.max(1, Math.ceil(len / S.spanMax) - 1);
  const sup = [[0, floor0 + hb]];
  for (let i = 1; i <= nT; i++) { const u = (len * i) / (nT + 1); sup.push([u, gl(u) + S.towerH + 0.72]); }
  sup.push([len, floor1 + hb]);
  const ropeY = (u) => { // rope height along the line, parabolic sag in each span
    let i = 0; while (i < sup.length - 2 && u > sup[i + 1][0]) i++;
    const [ua, ya] = sup[i], [ub, yb] = sup[i + 1], t = clamp01((u - ua) / (ub - ua));
    return lerp(ya, yb, t) - 4 * S.sagK * (ub - ua) * t * (1 - t);
  };
  // loop: up line (w = +r) -> top wheel -> down line (w = -r) -> bottom wheel; param s in metres
  const L = 2 * len + 2 * Math.PI * r;
  const pose = (s) => {
    s = ((s % L) + L) % L;
    if (s < len) return { u: s, w: r, y: ropeY(s), du: 1, dw: 0 };
    s -= len;
    if (s < Math.PI * r) { const a = s / r; return { u: len + r * Math.sin(a), w: r * Math.cos(a), y: floor1 + hb, du: Math.cos(a), dw: -Math.sin(a) }; }
    s -= Math.PI * r;
    if (s < len) { const u = len - s; return { u, w: -r, y: ropeY(u), du: -1, dw: 0 }; }
    s -= len; const a = s / r;
    return { u: -r * Math.sin(a), w: -r * Math.cos(a), y: floor0 + hb, du: -Math.cos(a), dw: Math.sin(a) };
  };

  // rope (closed tube)
  {
    const pts = [];
    for (let s = 0; s < L; s += 1.5) { const p = pose(s); pts.push(V(p.u, p.y + 0.03, p.w)); }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    root.add(mesh(new THREE.TubeGeometry(curve, Math.ceil(L), 0.03, 4, true), M.rope, 'haulRope'));
  }
  // towers
  for (let i = 1; i < sup.length - 1; i++) {
    const [u] = sup[i], slope = Math.atan2(sup[i + 1][1] - sup[i - 1][1], sup[i + 1][0] - sup[i - 1][0]);
    const t = bake(buildTower(S, M, S.towerH, slope), 'tower'); t.position.set(u, gl(u), 0); root.add(t);
  }
  // terminals
  const t0 = buildTerminal(S, M, false, floor0); root.add(t0);
  const t1 = buildTerminal(S, M, true, floor1); t1.position.x = len; root.add(t1);

  // carriers
  const n = Math.max(2, Math.round(L / S.spacing)), carriers = [];
  for (let i = 0; i < n; i++) { const raw = S.type === 'gondola' ? buildCabin(S, M) : buildChair(S, M); const c = bake(raw, raw.name); c.userData = raw.userData; root.add(c); carriers.push(c); }
  let s0 = 0, running = true;
  const place = () => {
    for (let i = 0; i < n; i++) {
      const s = s0 + (i * L) / n, p = pose(s), c = carriers[i];
      c.position.set(p.u, p.y, p.w);
      c.rotation.y = Math.atan2(-p.dw, p.du);
      // restraint down / doors shut once clear of the terminals
      const dStation = Math.min(p.u + r, len + r - p.u);
      c.userData.setBar(clamp01((dStation - 7) / 6));
    }
    t0.userData.bullWheel.rotation.y = s0 / r; t1.userData.bullWheel.rotation.y = s0 / r;
  };
  place();
  return {
    root, carriers, spec: S, length: len, loop: L,
    update(dt) { if (running) { s0 += S.speed * dt; place(); } },
    setRunning(on) { running = on; },
    setOffset(s) { s0 = s; place(); },
    // world-space seat position + forward direction of carrier i (for a ride-along camera)
    ride(i, out = new THREE.Vector3(), fwd = new THREE.Vector3()) {
      const c = carriers[((i % n) + n) % n]; c.updateMatrixWorld(true);
      out.copy(c.userData.seat).applyMatrix4(c.matrixWorld);
      fwd.set(1, 0, 0).transformDirection(c.matrixWorld);
      return { pos: out, fwd };
    },
  };
}
