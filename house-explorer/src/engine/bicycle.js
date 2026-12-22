// The city bike: one description of its parts, used twice. As a prop (parked, validated, <= 500 triangles) and
// as a ride (Bike): wheels spin, cranks turn, bars steer. Local +x = forwards, y 0 = ground, origin mid wheelbase.
import * as THREE from '../../vendor/three.module.js';
import { PartBuilder } from './parts.js';

export const R = 0.33, AXLE = 0.54;                         // wheel radius, axle at x = -/+ AXLE (wheelbase 1.08 m)
const HEAD = [0.36, 0.8, 0], BB = [-0.1, 0.3, 0], BLK = '#33353a', STEEL = '#b5b9bd';
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export function wheel(b, o = [0, 0, 0]) {
  const N = 12, P = (i, r = R - 0.015) => { const a = (i / N) * Math.PI * 2; return add(o, [Math.cos(a) * r, Math.sin(a) * r, 0]); };
  for (let i = 0; i < N; i++) b.limb(P(i), P(i + 1), 0.015, 0.015, BLK, 4);
  for (let i = 0; i < 3; i++) b.limb(P(i * 2 + 0.4, 0.3), P(i * 2 + 6.4, 0.3), 0.004, 0.004, STEEL, 3);
}
export function frame(b, fr) {
  const seat = [-0.25, 0.78, 0], top = [-0.22, 0.7, 0];
  b.limb(BB, seat, 0.017, 0.017, fr, 5); b.limb(BB, [0.38, 0.7, 0], 0.02, 0.018, fr, 5); b.limb(top, HEAD, 0.016, 0.016, fr, 5);
  for (const z of [-0.03, 0.03]) { b.limb([-AXLE, R, z], BB, 0.01, 0.011, fr, 3); b.limb([-AXLE, R, z], top, 0.009, 0.009, fr, 3); }
  b.limb(seat, [-0.27, 0.9, 0], 0.012, 0.012, STEEL, 5);
  b.cbox(-0.4, 0.9, -0.07, -0.14, 0.95, 0.07, '#7a4a2c', 0.015);
}
export function bars(b, fr, o = [0, 0, 0]) { // fork, stem, handlebar with grips, bell
  const p = (x, y, z) => add(o, [x, y, z]);
  for (const z of [-0.03, 0.03]) b.limb(p(AXLE, R, z), p(...HEAD), 0.011, 0.014, fr, 3);
  b.limb(p(...HEAD), p(0.33, 0.98, 0), 0.014, 0.014, STEEL, 5);
  for (const s of [-1, 1]) { b.limb(p(0.33, 0.98, 0), p(0.29, 1.01, s * 0.14), 0.011, 0.011, STEEL, 4); b.limb(p(0.29, 1.01, s * 0.14), p(0.25, 1.01, s * 0.245), 0.015, 0.015, BLK, 5); }
  b.gem(0.022, ...p(0.31, 1.035, 0.07), '#c2a167');
}
export function cranks(b, o = BB) {
  for (const s of [-1, 1]) { b.limb(add(o, [0, 0, s * 0.045]), add(o, [s * 0.16, 0, s * 0.055]), 0.009, 0.009, STEEL, 3); const c = add(o, [s * 0.16, 0, s * 0.1]); b.boxMM(c[0] - 0.04, c[1] - 0.01, c[2] - 0.04, c[0] + 0.04, c[1] + 0.01, c[2] + 0.04, BLK); }
}
export function stand(b) { b.limb([-0.12, 0.28, 0.02], [-0.2, 0.01, 0.16], 0.008, 0.008, BLK, 4); }
export function wholeBike(b, color) { frame(b, color); bars(b, color); cranks(b); stand(b); wheel(b, [-AXLE, R, 0]); wheel(b, [AXLE, R, 0]); }

/** env: { canStand(x, z), groundAt(x, z) }. Heading h: forwards = (cos h, -sin h), i.e. object.rotation.y. */
export class Bike {
  constructor(item, materials, env) {
    Object.assign(this, { x: item.x, z: item.z, h: item.rot, v: 0, steer: 0, lean: 0, spin: 0, riding: false, env, kind: 'bike', state: { target: 0, open: 0 } });
    const color = item.it.opts?.color || '#3f6f6a', part = (fn) => { const b = new PartBuilder(); fn(b); return b.build(materials, { dropFloorFaces: false }); };
    this.object = new THREE.Group(); this.object.name = 'bike';
    this.body = new THREE.Group(); this.object.add(this.body);
    this.stand = part(stand); this.cranks = part((b) => cranks(b, [0, 0, 0])); this.cranks.position.set(...BB);
    this.rear = part((b) => wheel(b)); this.rear.position.set(-AXLE, R, 0);
    this.fork = new THREE.Group(); this.fork.position.set(...HEAD); // turns about the raked head tube
    this.fork.add(part((b) => bars(b, color, HEAD.map((v) => -v))));
    this.front = part((b) => wheel(b)); this.front.position.set(AXLE - HEAD[0], R - HEAD[1], 0); this.fork.add(this.front);
    this.axis = new THREE.Vector3(HEAD[0] - AXLE, HEAD[1] - R, 0).normalize();
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.05, 0.4), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.55; // easy to aim at
    this.body.add(part((b) => frame(b, color)), this.stand, this.cranks, this.rear, this.fork, hit);
    this.y = env.groundAt(this.x, this.z); this.pitch = 0; this.pose(1);
  }
  points(x, z, h) { const c = Math.cos(h), s = Math.sin(h); return [[x + c * AXLE, z - s * AXLE], [x, z], [x - c * AXLE, z + s * AXLE]]; }
  /** a pose is refused if it takes a wheel or the middle from free ground into something, or up a step > 12 cm */
  free(x, z, h) {
    const a = this.points(this.x, this.z, this.h), b = this.points(x, z, h), E = this.env;
    return b.every(([px, pz], i) => (E.canStand(px, pz) || !E.canStand(...a[i])) && Math.abs(E.groundAt(px, pz) - E.groundAt(...a[i])) < 0.12);
  }
  /** throttle -1..1, turn -1 (right) .. 1 (left), sprint; dt <= 0.05 */
  step(dt, { throttle = 0, turn = 0, sprint = false } = {}) {
    const top = sprint ? 7 : 4.5;
    if (throttle > 0) this.v += (this.v < 0 ? 5 : this.v < top * throttle ? 2.2 : -1) * dt;
    else if (throttle < 0) this.v = this.v > 0.05 ? Math.max(0, this.v - 5 * dt) : Math.max(-1.1, this.v - 1.5 * dt);
    else this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), 0.7 * dt);
    const lim = Math.min(0.95, Math.atan((3.2 * 2 * AXLE) / Math.max(0.5, this.v * this.v))); // gentler at speed
    this.steer += (turn * lim - this.steer) * Math.min(1, dt * 6);
    const w = (this.v * Math.tan(this.steer)) / (2 * AXLE), h = this.h + w * dt, m = this.h + w * dt / 2, dx = Math.cos(m) * this.v * dt, dz = -Math.sin(m) * this.v * dt;
    let turned = 0, went = 0;
    if (this.v) {
      const old = [this.x, this.z], tries = [[this.x + dx, this.z + dz, h], [this.x + dx, this.z, h], [this.x, this.z + dz, h], [this.x + dx, this.z + dz, this.h]];
      const k = tries.findIndex((t) => this.free(...t));
      if (k < 0) this.v = 0;
      else { turned = tries[k][2] - this.h; [this.x, this.z, this.h] = tries[k]; if (k) this.v *= Math.exp(-3 * dt); went = Math.sign(this.v) * Math.hypot(this.x - old[0], this.z - old[1]); }
    }
    this.spin -= went / R; this.pedal = (this.pedal || 0) - (throttle > 0 && this.v > 0 ? went / R / 2.4 : 0);
    this.lean += (Math.max(-0.35, Math.min(0.35, Math.atan((this.v * w) / 9.81))) - this.lean) * Math.min(1, dt * 6);
    this.pose(Math.min(1, dt * 12));
    return turned;
  }
  pose(k) {
    const [f, , r] = this.points(this.x, this.z, this.h).map(([x, z]) => this.env.groundAt(x, z));
    this.y += ((f + r) / 2 - this.y) * k; this.pitch += (Math.atan2(f - r, 2 * AXLE) - this.pitch) * k;
    this.object.position.set(this.x, this.y, this.z); this.object.rotation.y = this.h;
    this.body.rotation.set(-this.lean, 0, this.pitch, 'YZX');
    this.fork.quaternion.setFromAxisAngle(this.axis, this.steer);
    this.rear.rotation.z = this.front.rotation.z = this.spin; this.cranks.rotation.z = this.pedal || 0; this.stand.visible = !this.riding;
  }
  eye(out) { return out.set(this.x - Math.cos(this.h) * 0.36, this.y + 1.5, this.z + Math.sin(this.h) * 0.36); }
  mount() { this.riding = true; this.v = 0; this.pose(1); }
  /** parks the bike upright where it is; returns a free spot to stand on next to it */
  dismount() {
    this.riding = false; this.v = this.steer = this.lean = 0; this.pose(1);
    const c = Math.cos(this.h), s = Math.sin(this.h);
    for (const d of [0.6, 0.75, 1, 1.4]) for (const [u, w] of [[0, -d], [0, d], [-0.6 - d, 0], [0.6 + d, 0], [-0.5, -d], [-0.5, d]]) {
      const x = this.x + c * u + s * w, z = this.z - s * u + c * w; // (u forwards, w to the right)
      if (this.env.canStand(x, z) && !this.blocks(x, z) && this.clear(x, z)) return { x, z };
    }
    return { x: this.x, z: this.z };
  }
  clear(x, z) { for (let k = 1; k < 8; k++) if (!this.env.canStand(x + (this.x - x) * k / 8, z + (this.z - z) * k / 8) && this.env.canStand(this.x, this.z)) return false; return true; } // not through a wall
  /** parked bikes are solid */
  blocks(x, z) {
    if (this.riding) return false;
    const c = Math.cos(this.h), s = Math.sin(this.h), u = (x - this.x) * c - (z - this.z) * s, w = (x - this.x) * s + (z - this.z) * c;
    return Math.abs(u) < 0.95 && Math.abs(w) < 0.34;
  }
}
