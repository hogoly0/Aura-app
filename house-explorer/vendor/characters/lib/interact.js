// Two characters touching each other: hugs, handshakes, high fives … CONTACT is computed, never guessed:
//   snug()      slides B toward A until heads / bodies / hats really touch (depth maps of the posed meshes), minus a little squash
//   touch()     puts a hand flat ON the partner's real surface (raycast on the posed mesh), palm in, fingers along the surface
//   clasp()     palm-to-palm meeting point of two hands
//   the result  has set(w): 0 = standing apart in the start pose … 1 = full contact, so every interaction can be animated or scrubbed
// Usage:  const I = interact('oleles', A, B, { at: [x, z], yaw });  I.root is a Group with both; I.set(easeInOut(t)); INTERACTIONS lists all names.
// A stands at the group's origin looking along +Z. Face to face: B looks back along -Z. Side by side: B stands on A's left (+X).
import * as THREE from 'three';
import { HAND_DEFAULTS, setHandPose } from './rig.js';
import { applyPose, handChains, POSES } from './poses.js';
import { reach } from './grip.js';
import { buildProp } from './gear.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const hdOf = (c) => ({ ...HAND_DEFAULTS, ...(c.params.hands || {}) });
const side = (h) => (h === 'L' ? 1 : -1);
const fresh = (c) => c.root.updateMatrixWorld(true);
const LIMB = /^(arm|hand|prop_|leg|shoe|foot)/;

/** gap between A and B along dir (unit, A → B): smallest distance B can still slide toward A. Cells of a depth map perpendicular to dir. */
export function gap(A, B, dir, cell = 0.07) {
  const d = V(...dir).normalize(), u = V(0, 1, 0).cross(d).normalize(), v = V().crossVectors(d, u), p = V();
  const map = (C, sign) => { const m = new Map(); fresh(C); C.skeleton?.update();
    C.root.traverse((o) => { if (!o.isMesh || LIMB.test(o.name)) return; for (let q = o; q && q !== C.root; q = q.parent) if (/^hand/.test(q.name) || /^prop_/.test(q.name)) return;
      const n = o.geometry.attributes.position.count, st = n > 60000 ? 3 : 1;
      for (let i = 0; i < n; i += st) { o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld); const k = Math.round(p.dot(u) / cell) * 4096 + Math.round(p.dot(v) / cell), w = p.dot(d) * sign; if (!(m.get(k) > w)) m.set(k, w); } });
    return m; };
  const a = map(A, 1), b = map(B, -1); let g = Infinity; for (const [k, w] of a) if (b.has(k)) g = Math.min(g, -b.get(k) - w); return g;
}
export function snug(A, B, dir = [0, 0, 1], press = 0.05) { const g = gap(A, B, dir); if (g < Infinity) B.root.position.addScaledVector(V(...dir).normalize(), -(g + press)); fresh(B); return g; }

const chestY = (C, f) => { const B = C.params.body; return B.beltY + (B.collarY - B.beltY) * f; }; // f: 0 = belt … 1 = collar
/** point + outward normal on C's surface. az in C's own frame (0 front, + = its left, π back). parts: mesh names (default torso garments) */
export function surface(C, az, f, parts = ['body', 'vest', 'scarf', 'shawl', 'lapels', 'binoculars']) {
  fresh(C); const hips = C.bones.hips, y = f <= 1 && f >= 0 ? chestY(C, f) : f, ch = C.bones.chest, base = C.root.localToWorld(V(0, y, 0));
  { const k = THREE.MathUtils.clamp(f, 0, 1), a = hips.getWorldPosition(V()), b = ch.getWorldPosition(V()); const ax = a.lerp(b, k); base.x += (ax.x - C.root.position.x) * 0; } // torso leans are small: the ray still meets the garment
  return ray(C, base, V(Math.sin(az), 0, Math.cos(az)).applyQuaternion(C.root.getWorldQuaternion(new THREE.Quaternion())), parts);
}
/** ray from outside toward centre `c` (world) along -out (world) */
export function ray(C, c, out, parts) {
  const list = parts.map((n) => C.parts[n]).filter(Boolean); for (const m of list) if (m.isSkinnedMesh) { m.boundingSphere = null; m.computeBoundingSphere(); }
  const R = new THREE.Raycaster(c.clone().addScaledVector(out, 4), out.clone().negate(), 0, 4.2), h = R.intersectObjects(list, false)[0];
  if (!h) { console.warn('interact: no surface hit'); return { p: c.clone().addScaledVector(out, 0.4), n: out.clone() }; }
  const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.dot(out) < 0) n.negate(); return { p: h.point, n };
}
/** put C's hand h so that its palm centre sits on point p (world) with the palm facing -n and the fingers along f (world, projected on the surface) */
export function palmTo(C, h, p, n, f, o = {}) {
  const Hd = hdOf(C), k = Hd.size, N = n.clone().normalize(), F = f.clone().addScaledVector(N, -f.dot(N)).normalize(), q = C.root.getWorldQuaternion(new THREE.Quaternion()).invert();
  if (o.follow !== 0) { fresh(C); const D = p.clone().sub(shoulder(C, h)); D.addScaledVector(N, -D.dot(N)); if (D.length() > 0.15) F.lerp(D.normalize(), o.follow ?? 0.5).normalize(); } // fingers partly follow the arm: relaxed wrist
  const w = p.clone().addScaledVector(N, (o.lift ?? 0.05) * k).addScaledVector(F, -(o.heel ?? 0.09) * k); fresh(C); C.root.worldToLocal(w);
  const loc = (v) => v.clone().applyQuaternion(q).toArray();
  reach(C.bones, '.' + h, { wrist: w.toArray(), fingers: loc(F), palm: loc(N.clone().negate()), pole: o.pole ?? [side(h) * 0.8, -0.8, -0.1], stretch: o.stretch ?? 0.3, shrug: o.shrug ?? 0 }, Hd);
  hand(C, h, o.hand ?? { curl: 0.16, thumbCurl: 0.1, spread: 0.08 }); fresh(C);
}
export const hand = (C, h, pose) => { const Hd = hdOf(C), ch = handChains(C.bones, '.' + h); if (ch) setHandPose(ch, Hd, { curl: Hd.curl, thumbCurl: Hd.thumbCurl, spread: Hd.spread, ...pose }); };
export const touch = (C, h, T, az, f, fingers, o = {}) => { const s = surface(T, az, f, o.parts); palmTo(C, h, s.p, s.n, V(...fingers), o); return s; };
export const shoulder = (C, h) => { fresh(C); return C.bones['upperArm.' + h].getWorldPosition(V()); };
export const armLen = (C, h) => (C.bones['lowerArm.' + h].userData.p0 ?? C.bones['lowerArm.' + h].position).length() + C.bones['hand.' + h].position.length() + 0.1 * hdOf(C).size;
/** clear distance between two characters whose hands h1 / h2 must meet: both arms at `bend` of their length */
const spacingFor = (A, h1, B, h2, bend = 0.86) => bend * (armLen(A, h1) + armLen(B, h2));
/** face-to-face hug placement: tries sideways offsets and keeps the one where the bodies end up closest (big heads pass each other) */
export function embrace(A, B, y = 0, press = 0.1) {
  let best = null; for (const x of [0.4, 0.55, 0.7, 0.85]) { place(A, 0, 0, 0); place(B, x, 4, Math.PI, y); snug(A, B, [0, 0, 1], press); const z = B.root.position.z, c = z + 0.45 * x; if (!best || c < best.c) best = { c, x, z }; }
  place(B, best.x, best.z, Math.PI, y); return best;
}
function pose(C, p) { applyPose(C.bones, typeof p === 'string' ? POSES[p] : p, 1, C.params); fresh(C); }
const place = (C, x, z, yaw, y = 0) => { C.root.position.set(x, y, z); C.root.rotation.set(0, yaw, 0); fresh(C); };
const headC = (C) => { fresh(C); return C.parts.head.getWorldPosition(V()); };
const FLAT = { curl: 0.05, thumbCurl: 0, spread: 0.06 }, FIST = { curl: 1, thumbCurl: 1 }, POINT = { curl: 0.95, thumbCurl: 0.8, fingers: { index: 0 } }, SOFT = { curl: 0.4, thumbCurl: 0.3 };
const lean = (pitch, roll, headRoll = 0, headPitch = 0, yaw = 0) => ({ spine: [pitch * 0.5, 0, roll * 0.5], chest: [pitch * 0.5, 0, roll * 0.5], head: [headPitch, yaw, headRoll] });

// Each entry: solve(A, B, G) poses both; expr = suggested expressions [A, B]; cam = [azimuth, elevation] of a good camera; hu = Hungarian label
export const INTERACTIONS = {
  oleles: { hu: 'Ölelés', cast: ['harmanAnya', 'harmanBence'], expr: ['happy', 'happy'], cam: [-1.05, 0.1], solve(A, B) { // front hug: bodies offset sideways so the big heads pass each other cheek to cheek
    pose(A, lean(0.02, 0.1, 0.24, 0.06)); pose(B, lean(0.02, 0.1, 0.24, -0.1)); embrace(A, B);
    // outer arms go round the partner's far back; one high, one low on each side so the four arms weave instead of colliding
    touch(A, 'L', B, -2.2, 0.72, [-1, 0.1, 0.2], { pole: [1, 0.1, 0.1] }); touch(A, 'R', B, 2.2, 0.35, [1, 0.05, 0.3], { pole: [-1, -0.5, 0] });
    touch(B, 'R', A, 2.2, 0.3, [-1, 0.05, -0.3], { pole: [-1, -0.5, 0] }); touch(B, 'L', A, -2.2, 0.62, [1, 0.1, -0.2], { pole: [1, 0.1, 0.1] }); } },
  felemeles: { hu: 'Medveölelés (felemeli)', cast: ['harmanTopiZokni', 'harmanBence'], expr: ['happy', 'surprised'], cam: [-1.0, 0.08], solve(A, B) {
    pose(A, lean(-0.12, 0.08, 0.2, 0.02)); pose(B, { ...lean(-0.05, 0.08, 0.22, -0.05), 'lowerLeg.L': [0.55, 0, 0], 'lowerLeg.R': [0.3, 0, 0] }); embrace(A, B, 0.95);
    touch(A, 'L', B, -2.6, 0.45, [-1, 0.1, 0.1], { pole: [1, -0.4, 0] }); touch(A, 'R', B, 2.5, 0.15, [1, 0.05, 0.1], { pole: [-1, -0.5, 0] });
    for (const h of ['L', 'R']) { const s = side(h), S = shoulder(B, h); palmTo(B, h, S.clone().add(V(-s * 0.62, 0.38, -0.25)), V(0, 0, 1), V(-s * 0.5, 1, 0), { hand: { curl: 0.05, thumbCurl: 0, spread: 0.16 } }); } } }, // arms flung out: caught by surprise
  valloleles: { hu: 'Egymás vállát átkarolva', cast: ['harmanNover', 'harmanBence'], expr: ['happy', 'happy'], cam: [0, 0.04], solve(A, B) { // side by side, both look at the camera
    pose(A, lean(0, -0.07, 0.12)); pose(B, lean(0, 0.07, -0.12)); place(A, 0, 0, 0.12); place(B, 4, 0.42, -0.22); snug(A, B, [1, 0, 0], 0.12);
    touch(A, 'L', B, -2.6, 0.8, [1, 0.05, 0], { pole: [0.6, -0.2, -1] }); touch(B, 'R', A, 2.5, 0.45, [-1, 0.05, 0], { pole: [-0.6, -0.4, -1] });
    palmTo(A, 'R', shoulder(A, 'R').add(V(-0.5, 0.42, 0.42)), V(0, 0, -1), V(-0.15, 1, 0), { hand: { curl: 1, thumbCurl: 0.8, fingers: { index: 0, middle: 0 }, spread: 0.2 } }); } }, // V sign
  kezfogas: { hu: 'Kézfogás', cast: ['harmanEtus', 'harmanBence'], strip: true, expr: ['neutral', 'happy'], cam: [-1.35, 0.08], solve(A, B) {
    pose(A, lean(0.06, 0, 0, 0.02)); pose(B, lean(0.06, 0, 0, -0.02)); clasp(A, 'R', B, 'R', 0.42, { bend: 1.02, fingersUp: 0.1, hand: { curl: 0.42, thumbCurl: 0.45, spread: 0 } }); } },
  pacsi: { hu: 'Pacsi', cast: ['harmanIker', 'harmanBence'], expr: ['happy', 'happy'], cam: [-1.2, 0.05], solve(A, B) {
    pose(A, { ...lean(0.03, 0.04, 0, -0.08), 'upperArm.L': [0.2, 0, 0.3], 'lowerArm.L': [-1, 0, 0], hands: { L: FIST } }); pose(B, { ...lean(0.03, 0.04, 0, -0.08), 'upperArm.L': [0.2, 0, 0.3], 'lowerArm.L': [-1, 0, 0], hands: { L: FIST } });
    clasp(A, 'R', B, 'R', 1.4, { bend: 0.92, press: true, hand: { curl: 0.03, thumbCurl: 0, spread: 0.12 } }); } },
  okolpacsi: { hu: 'Ökölpacsi', cast: ['harmanNover', 'harmanIker'], expr: ['wink', 'happy'], cam: [-1.3, 0.06], solve(A, B) {
    pose(A, lean(0.04, 0, 0.06)); pose(B, lean(0.04, 0, 0.06)); clasp(A, 'R', B, 'R', 0.62, { bend: 0.95, knuckles: true, hand: FIST }); } },
  kezenfogva: { hu: 'Kézen fogva', cast: ['harmanEtus', 'harmanBence'], strip: true, expr: ['happy', 'neutral'], cam: [0.1, 0.05], solve(A, B) {
    pose(A, lean(0, 0, -0.08, 0, 0.25)); pose(B, lean(0, 0, 0.08, 0, -0.25)); place(A, 0, 0, 0.12); place(B, 4, 0, -0.12); snug(A, B, [1, 0, 0], -0.22);
    const a = shoulder(A, 'L'), b = shoulder(B, 'R'), m = a.clone().add(b).multiplyScalar(0.5); m.y = Math.min(a.y, b.y) - 0.78 * Math.min(armLen(A, 'L'), armLen(B, 'R')); m.z += 0.12;
    const g = { curl: 0.55, thumbCurl: 0.5, spread: 0 }; palmTo(A, 'L', m, V(0, 0, -1), V(0.25, -1, 0), { hand: g, pole: [0.4, 0, -1], lift: 0.035 }); palmTo(B, 'R', m, V(0, 0, 1), V(-0.25, -1, 0), { hand: g, pole: [-0.4, 0, -1], lift: 0.035 }); } },
  atadas: { hu: 'Átadás (mézeskalács)', cast: ['harmanAnya', 'harmanBence'], expr: ['happy', 'surprised'], cam: [-1.3, 0.12], solve(A, B, G) { // both hold the tin by its sides: giver's palms behind, receiver's in front
    pose(A, lean(0.1, 0, 0, 0.12)); pose(B, lean(0.04, 0, 0, 0.06)); place(A, 0, 0, 0); place(B, 0, 4, Math.PI); snug(A, B, [0, 0, 1], -0.62);
    const t = buildProp({ type: 'tin' }), [w, , d] = t.userData.size, zA = surface(A, 0, 0.45).p.z, zB = surface(B, 0, 0.45).p.z; t.position.set(0, (chestY(A, 0.18) + chestY(B, 0.42)) / 2, (zA + zB) / 2 + 0.02); G.add(t);
    for (const h of ['L', 'R']) { const s = side(h); palmTo(A, h, t.position.clone().add(V(s * w / 2, -0.02, -d * 0.24)), V(s, 0, 0), V(0, -0.15, 1), { hand: { curl: 0.12, thumbCurl: 0.1, spread: 0.03 }, pole: [s, -0.7, -0.3] });
      palmTo(B, h, t.position.clone().add(V(-s * w / 2, -0.02, d * 0.24)), V(-s, 0, 0), V(0, -0.15, -1), { hand: { curl: 0.12, thumbCurl: 0.1, spread: 0.03 }, pole: [s, -0.7, -0.3] }); } } },
  sugas: { hu: 'Súgás a fülébe', cast: ['harmanZsiga', 'harmanTopiZokni'], strip: true, expr: ['smirk', 'neutral'], cam: [0.12, 0.06], solve(A, B) { // B bends down sideways; A cups a hand beside his mouth
    pose(A, lean(0, -0.12, -0.06, -0.12, 0.55)); pose(B, lean(0.05, 0.42, 0.16, 0.05, -0.12)); place(A, 0, 0.35, 0.35); place(B, 5, 0, -0.1); snug(A, B, [1, 0, 0], 0.02);
    const m = headC(A), q = A.parts.head.getWorldQuaternion(new THREE.Quaternion()), H = A.params.head, f = V(0, 0, 1).applyQuaternion(q), r = V(-1, 0, 0).applyQuaternion(q);
    palmTo(A, 'R', m.addScaledVector(V(0, -1, 0), H.ry * 0.62).addScaledVector(f, H.rz * 1.12).addScaledVector(r, 0.2), r.clone().addScaledVector(f, 0.35), V(0, 1, 0).addScaledVector(f, 0.3), { lift: 0, hand: { curl: 0.18, thumbCurl: 0.1, spread: 0 }, stretch: 0.35 });
    touch(A, 'L', B, -0.9, 0.3, [0.5, 1, 0], { parts: ['vest', 'body'] }); } },
  vallveregetes: { hu: 'Vállveregetés, magyarázat', cast: ['harmanApa', 'harmanBence'], expr: ['neutral', 'smirk'], cam: [-0.5, 0.08], solve(A, B) {
    pose(A, lean(0.05, -0.06, -0.06, 0.1, 0.35)); pose(B, lean(0, 0, 0.08, -0.1, -0.35)); place(A, 0, 0, 0.55); place(B, 4, 0.55, -0.75); snug(A, B, [1, 0, 0.14], -0.12);
    const s = ray(B, shoulder(B, 'R'), V(-0.25, 1, 0.1).normalize(), ['arm.R', 'body', 'crewneck']); palmTo(A, 'L', s.p, s.n, V(1, 0, 0.1), { pole: [0.6, -1, 0.2] });
    palmTo(A, 'R', shoulder(A, 'R').add(V(-0.12, 0.22, 0.62)), V(-1, 0, 0.2), V(0, 1, 0.12), { follow: 0, hand: POINT }); } }, // the explaining finger
  hajborzolas: { hu: 'Hajborzolás', cast: ['harmanApa', 'harmanBence'], expr: ['happy', 'wink'], cam: [0.1, 0.08], solve(A, B) {
    pose(A, lean(0.02, 0.08, 0.14, 0.08, 0.3)); pose(B, lean(0.08, -0.1, -0.14, 0.14, -0.1)); place(A, 0, 0, 0.1); place(B, 4, 0.55, -0.1); snug(A, B, [1, 0, 0], -0.12); // half a step in front of him; the arm comes up between the heads
    const c = headC(B), s = ray(B, c, V(-0.3, 1, 0.42).normalize(), ['hair', 'head']); palmTo(A, 'L', s.p, s.n, V(1, 0, 0.25), { hand: { curl: 0.25, thumbCurl: 0.1, spread: 0.24 }, stretch: 0.6, shrug: 0.15, lift: 0.09, follow: 0.2, pole: [-0.2, -0.2, 1] });
    hand(A, 'R', SOFT); } },
  leszidas: { hu: 'Leszidás', cast: ['harmanEtus', 'harmanTopiZokni'], strip: true, expr: ['stern', 'sad'], cam: [-1.4, 0.06], solve(A, B) {
    pose(A, lean(0.12, 0, 0, -0.26)); pose(B, { ...lean(0.14, 0, 0, 0.3), hands: { L: SOFT, R: SOFT }, 'upperArm.L': [0.1, 0, 0.16], 'upperArm.R': [0.1, 0, -0.16] }); place(A, 0, 0, 0); place(B, 0.1, 5, Math.PI - 0.1); snug(A, B, [0, 0, 1], -0.7);
    palmTo(A, 'R', shoulder(A, 'R').add(V(0.1, 0.3, 0.72)), V(-1, 0, 0), V(0, 1, 0.35), { follow: 0, hand: POINT }); const s = side('L'); touch(A, 'L', A, 1.35, 0.06, [-0.4, -1, 0.5], { hand: FIST, pole: [s, 0, -0.6] }); } }, // other fist on her hip
  elkapas: { hu: 'Elkapás hátulról', cast: ['harmanTopiZokni', 'harmanBence'], expr: ['stern', 'surprised'], cam: [-0.35, 0.05], solve(A, B) { // a big hand lands on each shoulder from behind
    pose(A, lean(0.1, 0, 0, 0.16)); pose(B, { ...lean(-0.05, 0, 0.04, -0.05), hands: { L: { curl: 0.05, spread: 0.16, thumbCurl: 0 }, R: { curl: 0.05, spread: 0.16, thumbCurl: 0 } }, 'upperArm.L': [-0.3, 0, 0.6], 'upperArm.R': [-0.3, 0, -0.6], 'lowerArm.L': [-1.2, 0, 0], 'lowerArm.R': [-1.2, 0, 0] });
    place(A, 0, 0, 0); place(B, 0, 4, 0.0); snug(A, B, [0, 0, 1], 0.02);
    for (const h of ['L', 'R']) { const s = side(h), q = ray(B, shoulder(B, h), V(s * 0.45, 1, -0.1).normalize(), ['arm.' + h, 'body']); palmTo(A, h, q.p, q.n, V(-s * 0.1, -0.2, 1), { hand: { curl: 0.45, thumbCurl: 0.3, spread: 0.08 }, pole: [s, -0.4, 0] }); } } },
  hattalhattal: { hu: 'Háttal egymásnak', cast: ['harmanBence', 'harmanIker'], expr: ['smirk', 'happy'], cam: [-1.57, 0.05], solve(A, B) { // twins, arms folded, heads turned to the viewer
    pose(A, lean(-0.06, 0, 0, 0, 0.85)); pose(B, lean(-0.06, 0, 0, 0, -0.85)); place(A, 0, 0, Math.PI); place(B, 0, 4, 0); snug(A, B, [0, 0, 1], 0.05);
    for (const C of [A, B]) folded(C); } },
  vigasztalas: { hu: 'Vigasztalás', cast: ['harmanAnya', 'harmanTopiZokni'], expr: ['sad', 'sad'], cam: [0.0, 0.06], solve(A, B) {
    pose(A, lean(0.02, -0.08, -0.1, -0.05, 0.4)); pose(B, { ...lean(0.16, 0.12, 0.12, 0.24, -0.15), hands: { L: SOFT, R: SOFT } }); place(A, 0, 0.1, 0.35); place(B, 5, 0, -0.15); snug(A, B, [1, 0, 0], 0.03);
    touch(A, 'L', B, -2.3, 0.3, [1, 0.35, 0], { pole: [0.5, -0.4, -1], stretch: 0.4 }); touch(A, 'R', B, -0.75, 0.34, [1, 0.4, 0], { stretch: 0.45, pole: [-0.6, -1, 0.3] }); } },
  kutyaoleles: { hu: 'Gombóc ölben', cast: ['harmanTopiZokni', 'harmanGomboc'], expr: ['happy', 'happy'], cam: [0.0, 0.05], solve(A, B) { // the dog lies across his forearms, head to his left
    pose(A, lean(-0.06, 0, -0.1, 0.16, 0.2)); const y = chestY(A, 0.1) - 0.32; place(A, 0, 0, 0); place(B, -0.1, 4, Math.PI / 2 - 0.12, y); for (const n of ['legF.L', 'legF.R']) B.bones[n].rotation.x = -0.7; for (const n of ['legB.L', 'legB.R']) B.bones[n].rotation.x = 0.7; B.bones.head.rotation.y = -0.75; fresh(B); snug(A, B, [0, 0, 1], 0.1);
    for (const h of ['L', 'R']) { const s = side(h), c = B.root.localToWorld(V(0, B.params.dog.y, s * 0.36)), q = ray(B, c, V(0, -0.75, 0.66).normalize(), ['vest', 'body']); palmTo(A, h, q.p, q.n, V(-s, 0.15, 0.1), { hand: { curl: 0.25, thumbCurl: 0.1, spread: 0.08 }, pole: [s, -0.6, 0.1], stretch: 0.45 }); } } },
};
/** arms folded across C's own chest: each hand rests on the opposite upper arm */
export function folded(C) {
  const r = C.root.getWorldQuaternion(new THREE.Quaternion()), D = (x, y, z) => V(x, y, z).applyQuaternion(r);
  for (const [h, f, up] of [['L', 0.42, 0.06], ['R', 0.32, 0.0]]) { const s = side(h), q = surface(C, -s * 0.62, f, ['body', 'vest']); palmTo(C, h, q.p.addScaledVector(q.n, up + 0.05), q.n, D(-s, 0.12, -0.1), { pole: [s, -0.6, 0.5], stretch: 0.1, hand: { curl: 0.3, thumbCurl: 0.2 } }); }
}
/** two hands meet between face-to-face characters. f = height on the torso of the SHORTER one (0 belt … 1 collar, > 1 above) */
export function clasp(A, h1, B, h2, f, o = {}) {
  place(A, 0, 0, 0); place(B, 0, 6, Math.PI); snug(A, B, [0, 0, 1], 0);
  const min = B.root.position.z + 0.12, want = spacingFor(A, h1, B, h2, o.bend) + 0.1; const s = shoulder(A, h1); B.root.position.z = Math.max(min, want);
  const xs = s.x; B.root.position.x = xs - (shoulder(B, h2).x - B.root.position.x) + xs * -0.6; fresh(B); // right hand to right hand: shift B so both arms point nearly straight ahead
  const a = shoulder(A, h1), b = shoulder(B, h2), la = armLen(A, h1), lb = armLen(B, h2), T = a.y < b.y ? A : B, m = a.clone().lerp(b, la / (la + lb)); m.y = T.root.position.y + T.params.body.beltY + (T.params.body.collarY - T.params.body.beltY) * f;
  const sA = side(h1);
  if (o.press) { palmTo(A, h1, m, V(0, 0, -1), V(0, 1, 0.12), { follow: 0, hand: o.hand, lift: 0.05 }); palmTo(B, h2, m, V(0, 0, 1), V(0, 1, -0.12), { follow: 0, hand: o.hand, lift: 0.05 }); } // high five: palms forward
  else if (o.knuckles) { const k = 0.115; palmTo(A, h1, m, V(0, 1, 0), V(0, 0, 1), { follow: 0, hand: o.hand, lift: 0, heel: k }); palmTo(B, h2, m, V(0, 1, 0), V(0, 0, -1), { follow: 0, hand: o.hand, lift: 0, heel: k }); } // fists, palms down
  else { palmTo(A, h1, m, V(sA, 0, 0), V(0, o.fingersUp ?? 0, 1), { follow: 0, hand: o.hand, lift: 0.045 }); palmTo(B, h2, m, V(-sA, 0, 0), V(0, o.fingersUp ?? 0, -1), { follow: 0, hand: o.hand, lift: 0.045 }); } // shake: palm to palm, thumbs up
}

const snap = (C) => { const o = { p: C.root.position.clone(), q: C.root.quaternion.clone(), b: {} }; for (const n in C.bones) o.b[n] = [C.bones[n].quaternion.clone(), C.bones[n].position.clone()]; return o; };
const ease = (t) => t * t * (3 - 2 * t), part = (w, a, b) => ease(Math.min(1, Math.max(0, (w - a) / (b - a))));
/** solve interaction `name` for two characters from createCritter(). Returns { root, set(w), def }. */
export function interact(name, A, B, o = {}) {
  const def = INTERACTIONS[name]; if (!def) throw new Error('unknown interaction ' + name);
  const G = new THREE.Group(); G.name = 'interaction_' + name; G.add(A.root, B.root); const items = G.children.length;
  pose(A, o.startA ?? {}); if (B.params.species !== 'dog') pose(B, o.startB ?? {}); const s0 = [snap(A), snap(B)];
  def.solve(A, B, G); const s1 = [snap(A), snap(B)], props = G.children.slice(items);
  const mid = s1[0].p.clone().add(s1[1].p).multiplyScalar(0.5); mid.y = 0;
  // start: same facing, one step further apart
  const away = s1[1].p.clone().sub(s1[0].p).setY(0).normalize().multiplyScalar(o.step ?? 0.9);
  s0[0].p = s1[0].p.clone().sub(away).setY(0); s0[1].p = s1[1].p.clone().add(away).setY(0); s0[0].q = s1[0].q; s0[1].q = s1[1].q;
  const set = (w) => { [A, B].forEach((C, i) => { const a = s0[i], b = s1[i], wb = part(w, 0, 0.6), wa = part(w, 0.25, 1), wt = part(w, 0.15, 0.85); // walk in → lean → arms close last
      C.root.position.lerpVectors(a.p, b.p, wb); C.root.position.y = THREE.MathUtils.lerp(a.p.y, b.p.y, part(w, 0.7, 1)); C.root.quaternion.slerpQuaternions(a.q, b.q, wb);
      for (const n in C.bones) { const k = /^(spine|chest|head|hips|upperLeg|lowerLeg|foot|leg|ear|tail)/.test(n) ? wt : wa; C.bones[n].quaternion.slerpQuaternions(a.b[n][0], b.b[n][0], k); C.bones[n].position.lerpVectors(a.b[n][1], b.b[n][1], k); } }); };
  set(1); if (o.center !== false) for (const c of [A.root, B.root, ...props]) c.position.sub(mid); for (const s of [s0[0], s0[1], s1[0], s1[1]]) if (o.center !== false) s.p.sub(mid);
  if (o.at) G.position.set(o.at[0], 0, o.at[1]); if (o.yaw) G.rotation.y = o.yaw; G.updateMatrixWorld(true);
  return { root: G, set, def, A, B };
}
