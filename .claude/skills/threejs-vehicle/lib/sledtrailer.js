// Snowmobile PASSENGER + SKI TRAILER (a "cutter" sled) for lib/snowmobile.js.
//   A-frame drawbar on a hitch ball (yaws freely), a moulded tub on two runner skis with keels,
//   a forward-facing 2-seat bench with backrests, grab bars and a footwell, and at the back a
//   tubular wire-mesh SKI BASKET: a slotted rack holding 4 pairs of skis upright (leaning back),
//   two pairs of poles, and a rear drop gate (opens with setTrunk). Tail lamps on the gate.
// Local frame = trailer frame: origin on the ground under the hitch ball, +X towards the sled,
// the trailer extends along -X. The pivot is a child of the sled root and yaws about +Y.
import * as THREE from 'three';
import { prim } from './vehicle.js';

const { V, hull, cbox, sideExtrude, cyl, rod } = prim;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.max(0, Math.min(1, t));

export const TRAILER = {
  hitchY: 0.30, barLen: 0.95,          // ball height; drawbar from the ball to the tub nose
  tubLen: 2.9, tubHalf: 0.5, floorY: 0.27, rimY: 0.5, // tub x from -barLen to -(barLen + tubLen)
  runnerZ: 0.42, runnerW: 0.11,
  seatX0: -1.78, seatX1: -2.28, seatY: 0.66, backTopY: 1.18, seatHalf: 0.46, // 2 seats side by side
  basketX0: -2.46, basketX1: -3.76, basketTopY: 0.98,
  skiLen: 1.58, skiLean: 0.32, pivotL: 2.3, // follower length for the trailer kinematics
  skiColors: [0xd8262e, 0xf2f2f0, 0x1f63b4, 0xf2b705],
};

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, flatShading: true, ...o });

// one ski standing up the +Y axis, base facing -X, topsheet facing +X (binding side)
function ski(len, color, M) {
  const g = new THREE.Group(); g.name = 'ski';
  const top = std(color, { roughness: 0.4 });
  const w = 0.085, t = 0.022;
  g.add(cbox(-t / 2, t / 2, 0, len - 0.16, -w / 2, w / 2, 0.004, top, 'skiBody'));
  // shovel: bends back (-X) over the last 16 cm
  g.add(hull([[-t / 2, len - 0.17, -w / 2], [t / 2, len - 0.17, -w / 2], [-t / 2, len - 0.17, w / 2], [t / 2, len - 0.17, w / 2],
    [-0.07, len - 0.02, -w / 2 + 0.008], [-0.05, len, -w / 2 + 0.008], [-0.07, len - 0.02, w / 2 - 0.008], [-0.05, len, w / 2 - 0.008]], top, 'skiTip'));
  g.add(cbox(-t / 2 - 0.003, -t / 2, 0, len - 0.16, -w / 2, w / 2, 0.001, M.dark, 'skiBase'));
  // binding (toe + heel piece) around the middle
  const by = len * 0.42;
  g.add(cbox(t / 2, t / 2 + 0.05, by + 0.12, by + 0.2, -0.035, 0.035, 0.01, M.binding, 'toePiece'));
  g.add(cbox(t / 2, t / 2 + 0.06, by - 0.2, by - 0.1, -0.035, 0.035, 0.01, M.binding, 'heelPiece'));
  g.add(cbox(t / 2, t / 2 + 0.012, by - 0.1, by + 0.12, -0.03, 0.03, 0.004, M.metal, 'plate'));
  return g;
}

export function createSledTrailer(sledSpec, colors = {}, opts = {}) {
  const T = { ...TRAILER, ...opts };
  const c = { body: 0x2b2d31, accent: 0xc8202a, seat: 0x15161a, metal: 0x9aa1a8, ...colors };
  const M = {
    body: std(c.body, { roughness: 0.45, metalness: 0.1 }), accent: std(c.accent, { roughness: 0.4 }), seat: std(c.seat, { roughness: 0.85 }),
    metal: std(c.metal, { roughness: 0.35, metalness: 0.6 }), dark: std(0x0d0e10, { roughness: 0.9 }), binding: std(0x2a2b2f, { roughness: 0.5 }),
    tail: std(0xd0202a, { emissive: 0xd0202a, emissiveIntensity: 0.25 }), pole: std(0xb8bec4, { roughness: 0.3, metalness: 0.7 }),
  };
  const pivot = new THREE.Group(); pivot.name = 'trailer';
  const hitchX = sledSpec.trackRearX - 0.32; // behind the tunnel's grab bar
  pivot.position.set(hitchX, 0, 0);
  pivot.rotation.order = 'YZX'; // yaw about the hitch, then pitch to the terrain
  const tail = [];

  // ---- coupler + A-frame drawbar
  const HY = T.hitchY, X0 = -T.barLen, X1 = -(T.barLen + T.tubLen), H = T.tubHalf, FY = T.floorY, RY = T.rimY;
  pivot.add(cbox(-0.12, 0.05, HY - 0.03, HY + 0.05, -0.05, 0.05, 0.015, M.metal, 'coupler'));
  { const m = cyl(0.04, 0.04, 0.05, 8, M.dark, 'couplerLatch'); m.position.set(-0.04, HY + 0.07, 0); pivot.add(m); }
  // A-frame: the two tubes run from the coupler INTO the raked tub nose and bolt to a mounting beam on it
  const nx = X0 + 0.02, bY = FY + 0.11, bZ = H - 0.14, endX = nx - 0.2; // end point sits inside the nose wall
  for (const s of [1, -1]) pivot.add(rod([-0.1, HY, s * 0.03], [endX, bY, s * bZ], 0.024, 8, M.body, 'drawbar'));
  const mid = 0.55, mx = lerp(-0.1, endX, mid), my = lerp(HY, bY, mid);
  pivot.add(rod([mx, my, -bZ * mid], [mx, my, bZ * mid], 0.017, 6, M.body, 'drawbarBrace'));
  pivot.add(cbox(nx - 0.24, nx - 0.08, FY + 0.05, FY + 0.17, -bZ - 0.08, bZ + 0.08, 0.02, M.metal, 'drawbarMount'));
  for (const s of [1, -1]) for (const dz of [-0.04, 0.04]) {
    const b = cyl(0.014, 0.014, 0.03, 6, M.dark, 'bolt'); b.rotation.z = Math.PI / 2; b.position.set(nx - 0.07, bY + (dz > 0 ? 0.03 : -0.03), s * bZ + dz); pivot.add(b);
  }
  // coupler gusset where the tubes meet + two sagging safety chains to the sled's hitch plate
  pivot.add(hull([[-0.1, HY - 0.03, -0.05], [-0.1, HY - 0.03, 0.05], [-0.1, HY + 0.03, -0.05], [-0.1, HY + 0.03, 0.05], [-0.34, HY - 0.02, -0.13], [-0.34, HY - 0.02, 0.13], [-0.34, HY + 0.01, -0.13], [-0.34, HY + 0.01, 0.13]], M.body, 'couplerGusset'));
  for (const s of [1, -1]) {
    const c = new THREE.CatmullRomCurve3([V(-0.12, HY - 0.035, s * 0.06), V(-0.03, HY - 0.13, s * 0.07), V(0.08, HY - 0.12, s * 0.065), V(0.14, HY - 0.05, s * 0.06)]);
    pivot.add(new THREE.Mesh(new THREE.TubeGeometry(c, 14, 0.007, 4, false), M.metal)).children.at(-1).name = 'safetyChain';
  }

  // ---- runners: two long skis with upturned noses, keels, stanchions
  for (const s of [1, -1]) {
    const z = s * T.runnerZ, a = X1 - 0.1, b = X0 + 0.2;
    const prof = [[a, 0], [b - 0.25, 0], [b - 0.1, 0.05], [b, 0.17], [b - 0.03, 0.195], [b - 0.14, 0.075], [b - 0.27, 0.03], [a + 0.03, 0.03], [a, 0.018]];
    pivot.add(sideExtrude(prof, z - T.runnerW / 2, z + T.runnerW / 2, 0.006, M.dark, 'runner'));
    pivot.add(cbox(a + 0.1, b - 0.3, -0.014, 0.002, z - 0.01, z + 0.01, 0.003, M.metal, 'keel'));
    for (const x of [X0 - 0.25, lerp(X0, X1, 0.5), X1 + 0.25]) {
      pivot.add(rod([x - 0.08, 0.03, z], [x, FY + 0.02, z * 0.92], 0.018, 6, M.metal, 'stanchion'));
      pivot.add(rod([x + 0.08, 0.03, z], [x, FY + 0.02, z * 0.92], 0.018, 6, M.metal, 'stanchion'));
    }
  }

  // ---- tub: floor + flared sides, raked nose (body colour), accent stripe along the rim
  const nose = X0 + 0.02;
  // hollow tub: floor pan, two side walls, raked nose wall, rear wall; the space under the basket is boxed in
  const W = 0.035;
  pivot.add(hull([[nose - 0.22, FY - 0.02, -H + 0.06], [nose - 0.22, FY - 0.02, H - 0.06], [X1, FY - 0.02, -H + 0.04], [X1, FY - 0.02, H - 0.04],
    [nose - 0.2, FY + 0.06, -H + 0.04], [nose - 0.2, FY + 0.06, H - 0.04], [X1, FY + 0.06, -H], [X1, FY + 0.06, H]], M.body, 'tubFloor'));
  for (const s of [1, -1]) pivot.add(hull([[nose - 0.18, RY, s * H], [nose - 0.18, RY, s * (H - W)], [X1, RY, s * H], [X1, RY, s * (H - W)],
    [nose - 0.22, FY, s * (H - 0.04)], [nose - 0.22, FY, s * (H - 0.04 - W)], [X1, FY, s * (H - 0.02)], [X1, FY, s * (H - 0.02 - W)]], M.body, 'tubSide'));
  pivot.add(hull([[nose, RY, -H + 0.08], [nose, RY, H - 0.08], [nose - 0.05, RY, -H + 0.08], [nose - 0.05, RY, H - 0.08],
    [nose - 0.22, FY, -H + 0.06], [nose - 0.22, FY, H - 0.06], [nose - 0.27, FY + 0.04, -H + 0.06], [nose - 0.27, FY + 0.04, H - 0.06],
    [nose - 0.18, RY, -H], [nose - 0.18, RY, H]], M.body, 'tubNose'));
  pivot.add(cbox(X1, X1 + W, FY, RY, -H, H, 0.008, M.body, 'tubRear'));
  pivot.add(cbox(T.basketX0 - W, T.basketX0, FY, RY - 0.02, -H + W, H - W, 0.006, M.body, 'basketBulkhead'));
  for (const s of [1, -1]) {
    pivot.add(cbox(X1 + 0.02, nose - 0.2, RY - 0.12, RY - 0.06, s > 0 ? H - 0.006 : -H - 0.004, s > 0 ? H + 0.004 : -H + 0.006, 0.004, M.accent, 'tubStripe'));
    pivot.add(rod([nose - 0.18, RY + 0.01, s * H], [X1, RY + 0.01, s * H], 0.02, 6, M.metal, 'rimRail'));
  }
  pivot.add(rod([nose, RY + 0.01, -H + 0.08], [nose, RY + 0.01, H - 0.08], 0.02, 6, M.metal, 'rimRail'));

  // ---- two forward-facing seats: cushions, backrests, front grab bar, side handles, footwell mat
  const sx0 = T.seatX0, sx1 = T.seatX1, sy = T.seatY;
  pivot.add(cbox(sx1 - 0.02, sx0 + 0.02, FY + 0.06, sy - 0.08, -T.seatHalf, T.seatHalf, 0.02, M.body, 'seatBox'));
  for (const s of [1, -1]) {
    const z0 = s > 0 ? 0.02 : -T.seatHalf + 0.02, z1 = s > 0 ? T.seatHalf - 0.02 : -0.02;
    pivot.add(hull([[sx0, sy - 0.08, z0], [sx0, sy - 0.08, z1], [sx1, sy - 0.08, z0], [sx1, sy - 0.08, z1],
      [sx0 + 0.02, sy - 0.01, z0 + 0.02], [sx0 + 0.02, sy - 0.01, z1 - 0.02], [sx1 + 0.04, sy + 0.02, z0 + 0.02], [sx1 + 0.04, sy + 0.02, z1 - 0.02]], M.seat, 'seatCushion'));
    pivot.add(hull([[sx1 - 0.02, sy, z0], [sx1 - 0.02, sy, z1], [sx1 + 0.08, sy + 0.02, z0], [sx1 + 0.08, sy + 0.02, z1],
      [sx1 - 0.14, T.backTopY, z0 + 0.03], [sx1 - 0.14, T.backTopY, z1 - 0.03], [sx1 - 0.05, T.backTopY, z0 + 0.03], [sx1 - 0.05, T.backTopY, z1 - 0.03]], M.seat, 'backrest'));
    pivot.add(rod([sx0 + 0.02, sy + 0.02, s * (T.seatHalf + 0.02)], [sx0 + 0.02, sy + 0.24, s * (T.seatHalf + 0.02)], 0.016, 6, M.metal, 'sideHandle'));
    pivot.add(rod([sx0 + 0.02, sy + 0.24, s * (T.seatHalf + 0.02)], [sx1 - 0.02, sy + 0.24, s * (T.seatHalf + 0.02)], 0.016, 6, M.metal, 'sideHandle'));
    pivot.add(rod([sx1 - 0.02, sy + 0.24, s * (T.seatHalf + 0.02)], [sx1 - 0.02, sy, s * (T.seatHalf + 0.02)], 0.016, 6, M.metal, 'sideHandle'));
  }
  pivot.add(cbox(sx1 - 0.13, sx1 - 0.08, sy + 0.04, T.backTopY - 0.05, -T.seatHalf + 0.01, T.seatHalf - 0.01, 0.01, M.body, 'backShell'));
  // front grab bar the passengers hold, on two posts from the tub nose
  const gx = nose - 0.16;
  for (const s of [1, -1]) pivot.add(rod([gx, RY, s * 0.32], [gx - 0.06, 0.86, s * 0.32], 0.02, 6, M.metal, 'grabPost'));
  pivot.add(rod([gx - 0.06, 0.86, -0.36], [gx - 0.06, 0.86, 0.36], 0.02, 8, M.metal, 'grabBar'));
  for (const s of [1, -1]) { const gr = cyl(0.028, 0.028, 0.12, 8, M.dark, 'grip'); gr.rotation.x = Math.PI / 2; gr.position.set(gx - 0.06, 0.86, s * 0.3); pivot.add(gr); }
  pivot.add(cbox(sx0 + 0.02, nose - 0.22, FY + 0.06, FY + 0.075, -H + 0.08, H - 0.08, 0.004, M.seat, 'footMat'));
  // footwell (~0.7 m seat edge -> footrest): angled footrest bar + heel stops for the passengers
  const fx = nose - 0.3;
  pivot.add(rod([fx, FY + 0.2, -H + 0.08], [fx, FY + 0.2, H - 0.08], 0.022, 6, M.metal, 'footrest'));
  for (const z of [-0.3, 0.3]) pivot.add(hull([[fx - 0.02, FY + 0.075, z - 0.17], [fx - 0.02, FY + 0.075, z + 0.17], [fx + 0.06, FY + 0.075, z - 0.17], [fx + 0.06, FY + 0.075, z + 0.17],
    [fx + 0.02, FY + 0.19, z - 0.17], [fx + 0.02, FY + 0.19, z + 0.17]], M.dark, 'footPlate'));

  // ---- ski basket: tubular frame + mesh bars, slotted ski rack, poles, rear drop gate
  const bx0 = T.basketX0, bx1 = T.basketX1, by0 = RY - 0.02, by1 = T.basketTopY, bh = H - 0.02;
  const basket = new THREE.Group(); basket.name = 'skiBasket'; pivot.add(basket);
  basket.add(cbox(bx1, bx0, RY - 0.04, RY - 0.01, -bh, bh, 0.006, M.metal, 'basketFloor'));
  for (const x of [bx0, bx1]) for (const s of [1, -1]) basket.add(rod([x, by0, s * bh], [x, by1, s * bh], 0.02, 6, M.body, 'basketPost'));
  for (const y of [by1, lerp(by0, by1, 0.5)]) {
    for (const s of [1, -1]) basket.add(rod([bx0, y, s * bh], [bx1, y, s * bh], 0.016, 6, M.body, 'basketRail'));
    basket.add(rod([bx0, y, -bh], [bx0, y, bh], 0.016, 6, M.body, 'basketRail'));
  }
  // side mesh (vertical wires)
  for (const s of [1, -1]) for (let x = bx1 + 0.1; x < bx0 - 0.05; x += 0.11) basket.add(rod([x, by0, s * bh], [x, by1, s * bh], 0.006, 4, M.metal, 'mesh'));
  for (let z = -bh + 0.1; z < bh - 0.05; z += 0.11) basket.add(rod([bx0, by0, z], [bx0, by1, z], 0.006, 4, M.metal, 'mesh'));
  // slotted rack bar (fork per pair) near the front wall, tilted ski rest bar near the back
  const slotX = lerp(bx0, bx1, 0.42);
  basket.add(cbox(slotX - 0.05, slotX + 0.05, RY + 0.06, RY + 0.14, -bh + 0.03, bh - 0.03, 0.01, M.dark, 'skiSlotBar'));
  const pairs = [-0.33, -0.11, 0.11, 0.33];
  pairs.forEach((z, i) => {
    for (const d of [-0.028, 0.028]) {
      const sk = ski(T.skiLen, T.skiColors[i % T.skiColors.length], M);
      sk.position.set(slotX + 0.02, RY - 0.005, z + d * 1.6);
      sk.rotation.order = 'ZYX'; // yaw the ski first (mirror), then lean the pair back (-X)
      sk.rotation.set(0, d > 0 ? Math.PI : 0, T.skiLean);
      basket.add(sk);
    }
    basket.add(cbox(slotX - 0.06, slotX + 0.06, RY + 0.14, RY + 0.17, z - 0.012, z + 0.012, 0.004, M.accent, 'slotFork'));
  });
  // poles leaning in the rear corners
  for (const s of [1, -1]) for (const dz of [-0.03, 0.03]) {
    const z = s * (bh - 0.08) + dz, x = bx1 + 0.12;
    basket.add(rod([x, RY, z], [x + 0.18, RY + 1.2, z], 0.009, 5, M.pole, 'pole'));
    { const m = cyl(0.022, 0.018, 0.14, 6, M.dark, 'poleGrip'); m.position.set(x + 0.185, RY + 1.24, z); basket.add(m); }
    const bas = cyl(0.04, 0.04, 0.008, 8, M.dark, 'basket'); bas.position.set(x + 0.015, RY + 0.08, z); basket.add(bas);
  }
  // rear drop gate (hinged at the bottom), with tail lamps + reflector stripe
  const gate = new THREE.Group(); gate.name = 'basketGate'; gate.position.set(bx1, by0, 0); basket.add(gate);
  gate.add(rod([0, 0, -bh], [0, 0, bh], 0.016, 6, M.body, 'gateRail'));
  gate.add(rod([0, by1 - by0, -bh], [0, by1 - by0, bh], 0.016, 6, M.body, 'gateRail'));
  for (let z = -bh + 0.1; z < bh - 0.05; z += 0.11) gate.add(rod([0, 0, z], [0, by1 - by0, z], 0.006, 4, M.metal, 'mesh'));
  gate.add(cbox(-0.03, 0.0, 0.02, 0.1, -bh + 0.02, bh - 0.02, 0.006, M.dark, 'lampBar'));
  for (const s of [1, -1]) { const l = cbox(-0.04, -0.02, 0.03, 0.09, s * (bh - 0.16), s * (bh - 0.03), 0.006, M.tail.clone(), 'tailLamp'); gate.add(l); tail.push(l); }
  pivot.add(cbox(X1 - 0.03, X1 + 0.01, FY + 0.02, RY - 0.03, -0.12, 0.12, 0.004, M.tail, 'reflector'));

  // ---- hitch plate on the sled (added to the sled chassis by the caller)
  const hitch = new THREE.Group(); hitch.name = 'hitch';
  const tr = sledSpec.trackRearX - 0.2;
  hitch.add(cbox(hitchX - 0.02, tr + 0.04, HY - 0.04, HY - 0.01, -0.07, 0.07, 0.008, M.metal, 'hitchPlate'));
  hitch.add(rod([tr + 0.02, HY - 0.03, 0], [tr + 0.02, sledSpec.tunnelY - 0.02, 0], 0.02, 6, M.metal, 'hitchPost'));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), M.metal); ball.position.set(hitchX, HY + 0.02, 0); hitch.add(ball);

  // ---- follower kinematics: the pivot yaws so the trailer tracks behind the hitch
  let yaw = 0, lastH = null;
  return {
    pivot, hitch, tail, spec: T, hitchX, rearX: hitchX + X1,
    get yaw() { return yaw; },
    // dist: metres the sled moved (signed); heading: the sled's current yaw (root.rotation.y)
    follow(dist, heading) {
      const dh = lastH === null ? 0 : heading - lastH; lastH = heading;
      yaw += -dh - (dist / T.pivotL) * Math.sin(yaw);
      yaw = Math.max(-1.25, Math.min(1.25, yaw));
      pivot.rotation.y = yaw;
    },
    reset() { yaw = 0; lastH = null; pivot.rotation.y = 0; pivot.rotation.z = 0; },
    // pitch the trailer about the hitch so its runners rest on terrain: heightAt(x, z) in world space
    fitGround(heightAt) {
      const p = new THREE.Vector3();
      for (let it = 0; it < 3; it++) {
        pivot.updateMatrixWorld(true);
        p.set(-(T.barLen + T.tubLen * 0.6), 0, 0); pivot.localToWorld(p);
        pivot.rotation.z += Math.atan2(p.y - heightAt(p.x, p.z), T.barLen + T.tubLen * 0.6);
        pivot.rotation.z = Math.max(-0.5, Math.min(0.5, pivot.rotation.z));
      }
    },
    setGate(t) { gate.rotation.z = ease(clamp01(t)) * 1.45; }, // drops backwards (-X) about the floor hinge
  };
}
