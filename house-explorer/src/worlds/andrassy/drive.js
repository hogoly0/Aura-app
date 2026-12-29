// Everything parked can be taken: cars (fleet), bicycles, scooters, e-scooters (their static copy is folded away, a movable twin takes its place).
// Heading r: forwards = (cos r, -sin r). A pose is only taken if its whole outline stands free on carrying ground.
import { THREE, ROAD, at, blockAt, footing, hits, Batch, M } from './kit.js';
import { FLEET, PARKED } from './vehicles.js';
import { RIDES } from './life.js';
import { sfx } from './acts.js';

const SPEC = {
  car: { max: 14, rev: 4, acc: 4.2, brake: 9, roll: 1.0, lock: 0.6, lag: 1.9 }, scooter: { max: 12.5, rev: 0.9, acc: 3.6, brake: 7, roll: 1.2, lock: 0.55, lag: 2.6, eye: [-0.42, 1.52], wb: 1.22, L: 1.8, w: 0.6, h: 1.2, hold: 0.06 },
  bike: { max: 7.2, rev: 0.9, acc: 2.2, brake: 5, roll: 0.7, lock: 0.6, lag: 3, eye: [-0.55, 1.58], down: 0.42, wb: 1.06, L: 1.7, w: 0.5, h: 1.1, hold: 0.07 }, kick: { max: 5.6, rev: 0.8, acc: 2.4, brake: 5, roll: 0.9, lock: 0.5, lag: 3, eye: [-0.42, 1.7], down: 0.42, wb: 0.9, L: 1.1, w: 0.42, h: 1.15, hold: 0 },
};
const NAME = { car: 'Autó', scooter: 'Robogó', bike: 'Bicikli', kick: 'Roller' }, VERB = { car: 'beülök', scooter: 'felülök', bike: 'felülök', kick: 'ráállok' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** the movable twin: the builder marks which part it is working on; every part becomes its own mesh */
function twin(R) {
  const b = new Batch('jarmu'), ranges = [], start = {}; let part = 'body';
  b.mark = (name) => { for (const [k, q] of Object.entries(b.g)) { const s = start[k] || 0; if (q.n > s) ranges.push([k, part, s, q.n]); start[k] = q.n; } part = name; }; R.make(b); b.mark('end');
  const root = new THREE.Group(), body = new THREE.Group(), P = { body }; root.add(body); root.rotation.order = 'YZX'; const piv = R.pivots, whole = {};
  for (const k in piv) { P[k] = new THREE.Group(); P[k].position.set(...piv[k].at); } for (const k in piv) (piv[k].on ? P[piv[k].on] : body).add(P[k]); for (const k in piv) if (piv[k].on) P[k].position.sub(P[piv[k].on].position);
  for (const [k, q] of Object.entries(b.g)) if (q.n) whole[k] = q.build();
  for (const k in whole) for (const name of new Set(ranges.filter((r) => r[0] === k).map((r) => r[1]))) {
    const rs = ranges.filter((r) => r[0] === k && r[1] === name), n = rs.reduce((s, r) => s + r[3] - r[2], 0), g = new THREE.BufferGeometry(); for (const [a, A] of Object.entries(whole[k].attributes)) { const out = new A.array.constructor(n * A.itemSize); let o = 0; for (const r of rs) { out.set(A.array.subarray(r[2] * A.itemSize, r[3] * A.itemSize), o); o += (r[3] - r[2]) * A.itemSize; } g.setAttribute(a, new THREE.BufferAttribute(out, A.itemSize, A.normalized)); }
    if (name === 'stand') { P.stand ||= new THREE.Group(); body.add(P.stand); } const v = piv[name]?.at || [0, 0, 0]; g.translate(-v[0], -v[1], -v[2]); g.computeBoundingSphere(); const m = new THREE.Mesh(g, M[k]); m.receiveShadow = true; (P[name] || body).add(m); }
  return { root, P };
}
/** light under the wheels while it moves; the shadow map only knows what stands */
const blobOf = (w, l) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, w).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5, vertexShader: 'varying vec2 v; void main(){ v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, 0.5 * smoothstep(1.0, 0.1, length(v))); }' })); m.renderOrder = 1; m.raycast = () => {}; return m; };

export function makeDrive({ scene, fleet, traffic, people, moving, groups, camera, shadows, touch }) {
  let valet = null; // set by valet.js
  const list = [...PARKED.map((e) => ({ kind: 'car', e, x: e.x, z: e.z, r: e.r, y: ROAD, L: FLEET[e.k].L, w: FLEET[e.k].w, h: FLEET[e.k].h, boxes: [e.box] })), ...RIDES.map((q) => ({ ...q, L: SPEC[q.kind].L, w: SPEC[q.kind].w, h: SPEC[q.kind].h }))];
  for (const q of list) q.act = { kind: 'ride', id: 'jarmu', q, name: q.e?.taxi ? 'taxi' : NAME[q.kind].toLowerCase(), verb: VERB[q.kind], open: 0, target: 0 };
  const left = []; traffic.obst = left; if (people) { people.aside.left = left; people.aside.wheel = () => on; traffic.folk = people.aside.folk; } let on = null, yaw = 0, tilt = 0, idle = 9, cy = 0, first = true; const S = () => SPEC[on.kind], lamp = { g: { position: new THREE.Vector3() }, kind: 'car', L: 4, w: 2, r: 0, brake: 0 };
  /** outline in steps of 40 cm; two wheels: a line of three discs */
  const outline = (q, x, z, r) => { const c = Math.cos(r), s = Math.sin(r), P = (u, v) => [x + u * c + v * s, z - u * s + v * c]; if (q.kind !== 'car') return [-0.42, 0, 0.42].map((k) => [...P(k * q.L, 0), 0.17]); const a = q.L / 2 - 0.06, b = q.w / 2 - 0.06, n = Math.ceil(q.L / 0.45), o = []; for (let i = 0; i <= n; i++) for (const k of [-1, 1]) o.push([...P(-a + (2 * a * i) / n, k * b), 0.06]); for (const k of [-1, 1]) for (const v of [-0.4, 0, 0.4]) o.push([...P(k * a, v * b * 1.3), 0.06]); return o; };
  const inside = (px, pz, x, z, r, l, w, m) => { const dx = px - x, dz = pz - z, c = Math.cos(r), s = Math.sin(r); return Math.abs(dx * c - dz * s) < l / 2 + m && Math.abs(dx * s + dz * c) < w / 2 + m; };
  function blocked(q, x, z, r) {
    let n = 0; const pts = outline(q, x, z, r); for (const [px, pz, rad] of pts) { const y = footing(px, pz, q.y, 0.24, 0.3); if (y === null || y < ROAD - 0.1 && q.kind === 'car' || hits(px, pz, y, rad)) n++; }
    for (const c of traffic.cars) { const p = c.g.position; if (Math.hypot(p.x - x, p.z - z) > c.L / 2 + 4) continue; for (const [a, b, h] of c.sec || [[p.x, p.z, c.r]]) { const l = c.sec ? 5.9 : c.L; for (const [px, pz, rad] of pts) if (inside(px, pz, a, b, h, l, c.w - 0.1, rad)) n++; if (q.kind === 'car') for (const u of [-1, 1]) for (const v of [-1, 1]) { const C = Math.cos(h), D = Math.sin(h), X = a + u * l / 2 * C + v * c.w / 2 * D, Z = b - u * l / 2 * D + v * c.w / 2 * C; if (inside(X, Z, x, z, r, q.L, q.w, 0)) n++; } } }
    return people ? n + people.aside.nudge(q, x, z, r)[0] : n; // people who can, make way (aside.js)
  }
  /** nothing that stands still is in the way (outline grown by m) and there is ground under it */
  function free(q, x, z, r, m = 0) { for (const [px, pz, rad] of outline(q, x, z, r)) { const y = footing(px, pz, q.y, 0.24, 0.3); if (y === null || y < ROAD - 0.1 || hits(px, pz, y, rad + m)) return false; } return true; }
  function level(q, k = 1) { // height, pitch and roll from the ground under the wheels
    const c = Math.cos(q.r), s = Math.sin(q.r), wb = (q.kind === 'car' ? q.L * 0.6 : SPEC[q.kind].wb) / 2, t = q.kind === 'car' ? q.w * 0.42 : 0, G = (u, v) => footing(q.x + u * c + v * s, q.z - u * s + v * c, q.y, 0.3, 0.4) ?? q.y, f = (G(wb, t) + G(wb, -t)) / 2, b = (G(-wb, t) + G(-wb, -t)) / 2, R = t ? (G(wb, t) + G(-wb, t)) / 2 : 0, l = t ? (G(wb, -t) + G(-wb, -t)) / 2 : 0;
    q.y += ((f + b) / 2 - q.y) * k; q.pitch = (q.pitch || 0) + (Math.atan2(f - b, 2 * wb) - (q.pitch || 0)) * k; q.roll = (q.roll || 0) + ((t ? Math.atan2(R - l, 2 * t) : 0) - (q.roll || 0)) * k;
  }
  function pose(q) {
    if (q.e) { const e = q.e; e.x = q.x; e.z = q.z; e.r = q.r; e.y = q.y - ROAD; e.steer = q.steer || 0; const c = Math.cos(q.r), s = Math.sin(q.r), p = Math.sin(q.pitch), P = Math.cos(q.pitch), w = -Math.sin(q.roll || 0), W = Math.cos(q.roll || 0), X = [c * P, p, -s * P], Z = [s * W, -w, c * W], Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]]; e.basis = Math.abs(p) + Math.abs(w) > 1e-3 ? [X, Y, Z] : null; return; }
    const T = q.twin; T.root.position.set(q.x, q.y, q.z); T.root.rotation.set(q.lean || 0, q.r, q.pitch); if (T.P.fork) T.P.fork.rotation.y = q.steer || 0; for (const [k, R] of [['w0', q.pivots.w0?.at[1]], ['w1', q.pivots.w1?.at[1]], ['crank', 1.1]]) if (T.P[k]) T.P[k].rotation.z = -q.spin / R; if (T.P.stand) T.P.stand.visible = on !== q; if (q.blob) { q.blob.visible = on === q; q.blob.position.set(q.x, q.y + 0.012, q.z); q.blob.rotation.y = q.r; }
  }
  const cast = (q, v) => { if (q.e) fleet.cast(q.e, v); else q.twin.root.traverse((o) => { if (o.isMesh) o.castShadow = v; }); shadows(); };
  function start(q) {
    if (on || q.valet) return; valet?.forget(q); q.vip = null; on = q; for (const b of q.boxes) if (b) b.on = false; const i = left.indexOf(q); if (i >= 0) left.splice(i, 1); if (!q.e && !q.twin) { q.twin = twin(q); q.blob = blobOf(q.w + 0.25, q.L + 0.3); scene.add(q.twin.root, q.blob); for (const [name, k, a, n] of q.ranges) { const m = groups[name]?.children.find((o) => o.name === k); if (!m) continue; const A = m.geometry.attributes.position; A.array.fill(0, a * 3, n * 3); A.addUpdateRange(a * 3, (n - a) * 3); A.needsUpdate = true; } }
    Object.assign(q, { v: 0, steer: 0, spin: q.spin || 0, lean: 0, brake: 0, leaving: false }); q.pitch ??= 0; if (q.e) { q.e.move = true; q.e.on = true; } moving.push(lamp); lamp.L = q.L; lamp.w = q.w; lamp.hw = q.kind === 'car' ? 0.64 : 0; yaw = tilt = 0; idle = 9; cy = q.r; first = true; level(q); cast(q, false); pose(q); aimCam(0, true);
  }
  /** it stays where it is and becomes part of the street again */
  function park() { const q = on; if (!q) return null; on = null; moving.splice(moving.indexOf(lamp), 1); return settle(q); }
  function settle(q) { q.v = 0; q.steer = 0; if (q.e) { q.e.move = false; q.e.on = false; q.e.brake = 0; q.e.cab = false; } else q.lean = -SPEC[q.kind].hold; q.boxes = [blockAt(q.x, q.z, q.L, q.w, q.r, q.y, q.y + Math.min(q.h, 1.4), 'jármű')]; level(q); pose(q); cast(q, true); const c = Math.abs(Math.cos(q.r)), s = Math.abs(Math.sin(q.r)); q.hx = (c * q.L + s * q.w) / 2; q.hz = (s * q.L + c * q.w) / 2; if (!left.includes(q)) left.push(q); return q; }
  /** somebody else drives it (valet.js): hold, carry it along pose by pose, settle */
  function hold(q, l) { for (const b of q.boxes) if (b) b.on = false; Object.assign(q, { v: 0, spin: q.spin || 0, lean: 0 }); q.pitch ??= 0; q.e.move = true; Object.assign(l, { L: q.L, w: q.w, hw: 0.64, kind: 'car' }); moving.push(l); if (!left.includes(q)) left.push(q); cast(q, false); carry(q, l, q.x, q.z, q.r, 0, 0, 1); }
  function carry(q, l, x, z, r, steer, ds, brake) { Object.assign(q, { x, z, r, steer }); level(q, 0.35); q.e.spin += ds; q.e.brake = brake; q.e.on = fleet.lit; pose(q); l.g.position.set(x, q.y, z); l.r = r; l.brake = brake; const c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r)); q.hx = (c * q.L + s * q.w) / 2; q.hz = (s * q.L + c * q.w) / 2; }
  function drop(q, l) { const i = moving.indexOf(l); if (i >= 0) moving.splice(i, 1); settle(q); }
  /** a free place beside it: the driver's side first */
  function exit() { const q = park(), v = q.vip && valet?.receive(q); q.vip = null; if (v) return v; const c = Math.cos(q.r), s = Math.sin(q.r); for (const m of [0.42, 0.6, 0.9]) for (const [u, v] of [[0, -1], [0, 1], [-0.3, -1], [0.3, -1], [-0.3, 1], [0.3, 1], [-0.5, 0], [0.5, 0]]) { const a = u * q.L + (v ? 0 : Math.sign(u) * m), b = v * (q.w / 2 + m), x = q.x + a * c + b * s, z = q.z - a * s + b * c, y = footing(x, z, q.y, 0.3, 0.4); if (y !== null && !hits(x, z, y)) return { x, z, y }; } return { x: q.x, z: q.z, y: q.y + 0.01 }; }
  function step(dt, { thr, turn, hand }) {
    const q = on, s = S(); if (q.leaving) { thr = 0; hand = true; } idle += dt; const go = thr * q.v >= -0.01, top = thr < 0 ? s.rev : s.max, v0 = q.v;
    if (hand) q.v -= Math.sign(q.v) * Math.min(Math.abs(q.v), s.brake * dt); else if (Math.abs(thr) < 0.08) q.v -= Math.sign(q.v) * Math.min(Math.abs(q.v), (s.roll + Math.abs(q.v) * 0.08) * dt); else if (go) { const w = top * Math.min(1, Math.abs(thr)); if (Math.abs(q.v) < w) q.v += Math.sign(thr) * s.acc * (1 - 0.75 * Math.abs(q.v) / top) * dt; else q.v -= Math.sign(q.v) * Math.min(Math.abs(q.v) - w, s.roll * 2 * dt); } else q.v -= Math.sign(q.v) * Math.min(Math.abs(q.v), s.brake * Math.abs(thr) * dt);
    q.brake = (hand || !go) && Math.abs(v0) > 0.1 || Math.abs(q.v) < 0.05 ? 1 : 0; const want = -clamp(turn, -1, 1) * s.lock / (1 + (q.v * q.v) / 42), dS = s.lag * s.lock * dt * 1.6; q.steer += clamp(want - q.steer, -dS, dS);
    const wb = q.kind === 'car' ? q.L * 0.6 : s.wb, D = q.v * dt, n = Math.max(1, Math.ceil(Math.abs(D) / 0.08)); if (D) { let was = blocked(q, q.x, q.z, q.r); for (let i = 0; i < n; i++) { const d = D / n, r = q.r + (d * Math.tan(q.steer)) / wb, bx = q.x - Math.cos(q.r) * wb / 2 + Math.cos(q.r) * d, bz = q.z + Math.sin(q.r) * wb / 2 - Math.sin(q.r) * d, x = bx + Math.cos(r) * wb / 2, z = bz - Math.sin(r) * wb / 2, b = blocked(q, x, z, r); if (b > was) { q.v *= Math.abs(q.v) > 2 ? -0.12 : 0; break; } was = Math.min(was, b); q.x = x; q.z = z; q.r = r; q.spin += d; level(q, 0.35); if (people?.aside.nudge(q, x, z, r, true)[1] && Math.abs(q.v) > 2.5) { q.v = Math.sign(q.v) * 2.5; break; } } } // never faster than a run against somebody
    if (q.kind !== 'car') { const l = clamp((q.v * q.v * Math.tan(q.steer)) / wb / 9.81, -0.5, 0.5); q.lean += (-l - q.lean) * Math.min(1, dt * 6); } else { q.e.spin += D; q.e.brake = q.brake; q.e.on = fleet.lit; } pose(q);
    lamp.g.position.set(q.x, q.y, q.z); lamp.r = q.r; lamp.brake = q.brake; aimCam(dt); const end = q.leaving && Math.abs(q.v) < 0.25; if (end && q.vip && !valet?.accept(q)) { q.leaving = false; q.vip = null; return null; } return end ? 'out' : null;
  }
  const _a = new THREE.Vector3(), _d = new THREE.Vector3(); let view = 0; const inCab = () => on.kind !== 'car' || view === 1;
  function aimCam(dt, snap) {
    const q = on; if (idle > 1.6 && Math.abs(q.v) > 0.6 && dt) { yaw *= Math.exp(-dt * 2.2); tilt *= Math.exp(-dt * 2.2); } const cab = inCab(); if (q.e) q.e.cab = cab; camera.rotation.order = 'YXZ';
    if (cab) { const c = Math.cos(q.r), s = Math.sin(q.r), E = q.e ? fleet.seat(q.e) : [...S().eye, 0], dy = E[1] * Math.cos(q.lean || 0), sz = E[2] + E[1] * Math.sin(q.lean || 0) * 0.7; camera.position.set(q.x + E[0] * c + sz * s, q.y + dy + E[0] * Math.sin(q.pitch), q.z - E[0] * s + sz * c); camera.rotation.set(clamp(tilt - (q.e ? 0.06 : S().down || 0.24), -1.3, 1.2) + q.pitch * 0.7, q.r - Math.PI / 2 + yaw, -(q.lean || 0) * 0.35); return; }
    const df = Math.atan2(Math.sin(q.r - cy), Math.cos(q.r - cy)); cy = snap ? q.r : cy + df * Math.min(1, dt * 4.5); const a = cy + yaw, far = q.L / 2 + 3.7, up = q.h + 0.95 - tilt * 3.2, tx = q.x, tz = q.z, dx = -Math.cos(a), dz = Math.sin(a); let D = far; for (let d = q.L / 2 + 0.3; d < far; d += 0.25) { const b = hits(tx + dx * d, tz + dz * d, q.y + 0.9, 0.25); if (b && b.y1 > 2.6 && Math.max(b.x1 - b.x0, b.z1 - b.z0) > 1.5) { D = Math.max(1.2, d - 0.3); break; } }
    _a.set(tx + dx * D, q.y + Math.max(0.5, up), tz + dz * D); if (snap || first) camera.position.copy(_a); else camera.position.lerp(_a, Math.min(1, dt * 14)); first = false; _d.set(tx - dx * 1.2, q.y + q.h * 0.72, tz - dz * 1.2); camera.lookAt(_d);
  }
  /** what the visitor looks at: ray against the boxes of the vehicles, or the one right in front */
  const inv = new THREE.Vector3(), o = new THREE.Vector3(); function pick(ray, feet) {
    const man = valet?.pick(ray, feet); if (man) return man;
    let best = null, bd = 3.3; for (const q of list) { if (q.valet) continue; const dx = ray.origin.x - q.x, dz = ray.origin.z - q.z; if (Math.abs(dx) > 7 || Math.abs(dz) > 7 || Math.abs(feet - q.y) > 0.5) continue; const c = Math.cos(q.r), s = Math.sin(q.r); o.set(dx * c - dz * s, ray.origin.y - q.y, dx * s + dz * c); const D = ray.direction; inv.set(D.x * c - D.z * s, D.y, D.x * s + D.z * c); const m = q.kind === 'car' ? 0 : 0.12, B = [[-q.L / 2 - m, q.L / 2 + m], [0, q.h + m], [-q.w / 2 - m, q.w / 2 + m]]; let t0 = 0, t1 = 9; [o.x, o.y, o.z].forEach((p, i) => { const d = inv.getComponent(i); if (Math.abs(d) < 1e-6) { if (p < B[i][0] || p > B[i][1]) t1 = -1; return; } const a = (B[i][0] - p) / d, b = (B[i][1] - p) / d; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); }); if (t0 <= t1 && t0 < bd) { bd = t0; best = q; }
      else if (!best) { const ex = Math.max(Math.abs(o.x) - q.L / 2, 0), ez = Math.max(Math.abs(o.z) - q.w / 2, 0), l = Math.hypot(o.x, o.z) || 1; if (Math.hypot(ex, ez) < 0.95 && -(o.x * inv.x + o.z * inv.z) / l > 0.75) best = q; } } return best?.act || null; }
  let hoot = 0; const horn = () => { const t = performance.now(); if (!on || t - hoot < 350) return 0; hoot = t; try { if (on.kind === 'car') { sfx.tone(415, 0.42, 0.13, 'sawtooth'); sfx.tone(523, 0.42, 0.11, 'sawtooth'); } else if (on.kind === 'scooter') sfx.tone(620, 0.3, 0.12, 'square'); else for (const d of [0, 0.14]) { sfx.tone(2350, 0.5, 0.16, 'sine', d); sfx.tone(3140, 0.35, 0.08, 'sine', d); } } catch { /* silent */ } return people?.aside.honk(on) ?? 0; }; // bicycles and kick scooters have a bell
  return { list, left, free, hold, carry, drop, horn, set valet(v) { valet = v; }, get on() { return on; }, start, park, exit, step, pick, look(dx, dy) { idle = 0; yaw += dx; tilt = clamp(tilt + dy, inCab() ? -1.1 : -0.75, inCab() ? 1.1 : 0.45); }, toggle() { view = 1 - view; first = true; }, get cab() { return !!on && inCab(); }, leave() { if (on) on.leaving = true; }, blocked, touch, extent() { const q = on, c = Math.abs(Math.cos(q.r)), s = Math.abs(Math.sin(q.r)); return { hx: (c * q.L + s * q.w) / 2, hz: (s * q.L + c * q.w) / 2 }; } };
}
