// Holding things properly. Three pieces:
//  1. solveGrip(): bends every finger joint until that finger segment TOUCHES the object (contact solve against a cylinder or slab),
//     'wrap'  = power grip round a handle (handle axis = hand Z, i.e. across the fingers, thumb closes over the front)
//     'pinch' = a flat thing held by its thin edge: fingers flat on one face, thumb on the other
//  2. gripMatrix(): where the prop sits in the hand, so it matches the solved fingers exactly
//  3. reach(): two-bone arm IK + wrist orientation: poses say where the hand is and which way palm / fingers point, the prop follows
// Hand-bone space: fingers -Y, thumb +Z, palm faces -s X (s = +1 left, -1 right).
import * as THREE from 'three';
import { handLayout } from './rig.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// contact geometry in hand space; t = thickness, r = handle radius (world units)
function contact(Hd, s, G) {
  const k = Hd.size, pd = -s;
  if (G.kind === 'wrap') { const r = G.r, c = V(pd * (0.012 * k + r), -(0.116 * k + r), 0); return { c, sdf: (p) => Math.hypot(p.x - c.x, p.y - c.y) - r }; }
  const y0 = -0.097 * k, c = V(pd * 0.054 * k, y0 + G.t / 2, 0); // slab: under face on the finger pads, held edge just off the palm
  return { c, sdf: (p) => { const dy = Math.abs(p.y - c.y) - G.t / 2, dx = (c.x - p.x) * pd; return Math.hypot(Math.max(dy, 0), Math.max(dx, 0)) + Math.min(0, Math.max(dy, dx)); } };
}
/** → { index:[q,q,q], …, thumb:[…] } local joint quaternions as arrays */
export function solveGrip(Hd, s, G) {
  const lay = handLayout(Hd, s), k = Hd.size, C = contact(Hd, s, G), out = {}, caps = [];
  const segD = (a, d, len, r, sdf) => { let m = 1e9; for (let i = 1; i <= 8; i++) m = Math.min(m, sdf(a.clone().addScaledVector(d, len * i / 8)) - r); return m; };
  for (const F of lay.fingers.filter((f) => f.name !== 'thumb')) {
    const ax = V(0, 0, 0).crossVectors(F.dir, lay.palmN).normalize(), a = F.root.clone(), q = []; let th = 0;
    for (let j = 0; j < 3; j++) {
      const max = G.kind === 'wrap' ? [1.75, 1.9, 1.5][j] : [1.6, 0.5, 0.35][j]; let b = 0;
      while (b < max && segD(a, F.dir.clone().applyAxisAngle(ax, th + b + 0.02), F.seg[j], F.r[j] * 0.93, C.sdf) > 0) b += 0.02;
      th += b; q.push(new THREE.Quaternion().setFromAxisAngle(ax, b).toArray()); const d = F.dir.clone().applyAxisAngle(ax, th), e = a.clone().addScaledVector(d, F.seg[j]); caps.push([a.clone(), e, F.r[j]]); a.copy(e);
    }
    out[F.name] = q;
  }
  // thumb: aim it across the object, then swing it down until it touches (wrap: the handle or the closed fingers; pinch: the top face)
  const T = lay.fingers.find((f) => f.name === 'thumb'), pd = -s, L = T.seg[0] + T.seg[1] + T.seg[2];
  const line = new THREE.Line3(), tmp = V(0, 0, 0), all = (p) => { let d = C.sdf(p); if (G.kind === 'wrap') for (const [a, b, r] of caps) { line.set(a, b).closestPointToPoint(p, true, tmp); d = Math.min(d, tmp.distanceTo(p) - r); } return d; };
  const dirAt = G.kind === 'wrap' ? (u) => V(pd * (1 - u), -0.25 - u, -0.42 * u).normalize() : (u) => V(pd, 0.55 - 1.5 * u, -0.22).normalize();
  let u = 0; while (u < 1 && segD(T.root, dirAt(u + 0.01), L, T.r[2] * 0.95, all) > 0) u += 0.01;
  const d0 = dirAt(u), q0 = new THREE.Quaternion().setFromUnitVectors(T.dir, d0), th = [q0.toArray()], a = T.root.clone().addScaledVector(d0, T.seg[0]);
  const bendW = V(0, 0, 0).crossVectors(d0, G.kind === 'wrap' ? V(-pd * 0.6, -0.6, -0.6) : V(0, -1, 0)).normalize(), bendL = bendW.clone().applyQuaternion(q0.clone().invert()); let acc = 0; // axis in the thumb's local frame
  for (let j = 1; j < 3; j++) { let b = 0; while (b < 0.75 && segD(a, d0.clone().applyAxisAngle(bendW, acc + b + 0.02), T.seg[j], T.r[j] * 0.95, all) > 0) b += 0.02; acc += b; th.push(new THREE.Quaternion().setFromAxisAngle(bendL, b).toArray()); a.addScaledVector(d0.clone().applyAxisAngle(bendW, acc), T.seg[j]); }
  out.thumb = th; return out;
}
/** prop matrix in hand space. wrap: prop +Y = up the handle (thumb side), prop +X = hook side → palm direction.
 *  pinch: G.edge 'bottom' | 'left' | 'right' = the edge in the hand; G.face 'thumb' | 'fingers' = which side of the hand the front looks to;
 *  G.w, G.h size; G.slide = where along that edge (prop units, + = prop's centre moves toward its own +x / +y from the hand) */
export function gripMatrix(Hd, s, G) {
  const C = contact(Hd, s, G), pd = V(-s, 0, 0), m = new THREE.Matrix4();
  if (G.kind === 'wrap') { const y = V(0, 0, 1), x = pd; return m.makeBasis(x, y, V(0, 0, 0).crossVectors(x, y)).setPosition(C.c.x, C.c.y, G.slide ?? 0); }
  const z = V(0, G.face === 'fingers' ? -1 : 1, 0); let x, y, half, along;
  if (G.edge === 'bottom') { y = pd.clone(); x = V(0, 0, 0).crossVectors(y, z); half = G.h / 2; along = x; } else { x = pd.clone().multiplyScalar(G.edge === 'left' ? 1 : -1); y = V(0, 0, 0).crossVectors(z, x); half = G.w / 2; along = y; }
  return m.makeBasis(x, y, z).setPosition(C.c.clone().addScaledVector(pd, half).addScaledVector(along, G.slide ?? 0));
}
/** R = { at:[x,y,z] (from the shoulder, in arm lengths, root axes) | on:{ part, at, r } (a handle on another part), fingers:[…], palm:[…], pole:[…] } */
export function reach(bones, sfx, R, Hd) {
  const s = sfx === '.L' ? 1 : -1, up = bones['upperArm' + sfx], lo = bones['lowerArm' + sfx], hd = bones['hand' + sfx], root = bones.hips.parent;
  up.userData.y0 ??= up.position.y; up.position.y = up.userData.y0 + (R.shrug ?? 0); root.updateWorldMatrix(true, true); // shrug: the shoulder rises with a high reach
  const inv = root.matrixWorld.clone().invert(), S = up.getWorldPosition(V(0, 0, 0)).applyMatrix4(inv), b = hd.position.length();
  lo.userData.p0 ??= lo.position.clone(); lo.position.copy(lo.userData.p0); let a = lo.position.length();
  const Y = V(...R.fingers).normalize().negate(), X = V(...R.palm).multiplyScalar(-s), Z = V(0, 0, 0).crossVectors(X, Y).normalize(); X.crossVectors(Y, Z); const HQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  let T;
  if (R.wrist) T = V(...R.wrist); else if (R.on) { const part = root.getObjectByName(R.on.part); T = part.localToWorld(V(...R.on.at)).applyMatrix4(inv).sub(contact(Hd, s, { kind: 'wrap', r: R.on.r }).c.applyQuaternion(HQ)); } else T = V(...R.at).multiplyScalar(a + b).add(S);
  { const need = T.distanceTo(S) / 0.985 - (a + b); if (need > 0 && R.stretch) { const k = Math.min(need, R.stretch * (a + b)); lo.position.multiplyScalar((a + k) / a); a += k; } } // cartoon stretch, hidden in the elbow
  const D = T.clone().sub(S), d = clamp(D.length(), Math.abs(a - b) + 0.02, (a + b) * 0.995); D.normalize();
  const pole = V(...(R.pole ?? [-s * -0.35, -1, -0.2])); pole.addScaledVector(D, -pole.dot(D)).normalize();
  const cs = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), E = S.clone().addScaledVector(D, a * cs).addScaledVector(pole, a * Math.sqrt(1 - cs * cs)), W = S.clone().addScaledVector(D, d);
  const hinge = V(0, 0, 0).crossVectors(D, pole).normalize(), aim = (from, to) => { const y = from.clone().sub(to).normalize(), z = V(0, 0, 0).crossVectors(hinge, y).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(y, z), y, z)); };
  const rq = root.getWorldQuaternion(new THREE.Quaternion()), set = (bone, q) => { bone.quaternion.copy(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(rq).multiply(q)); bone.updateWorldMatrix(false, true); };
  set(up, aim(S, E)); set(lo, aim(E, W)); set(hd, HQ);
  const bend = Math.acos(clamp(W.clone().sub(E).normalize().dot(Y.clone().negate()), -1, 1)) * 57.3, short = T.distanceTo(W); // keep bend < ~50° (else the wrist sticks out of the cuff) and short = 0 (else the hand misses its target)
  if (bend > 50 || short > 0.03) console.warn(`reach${sfx}: wrist bend ${bend.toFixed(0)}°, short by ${short.toFixed(2)}`);
}
