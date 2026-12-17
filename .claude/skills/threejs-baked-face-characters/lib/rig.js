// Rig + separate accessory meshes: skeleton helpers, skinned hands with jointed
// fingers, and shoes as their own mesh.
//
// Skeleton (all characters; bind pose == the modelled pose):
//   hips ─ spine ─ chest ─ head (─ headPivot group: head mesh, hair mesh)
//                       ├ upperArm.L ─ lowerArm.L ─ hand.L ─ thumb0..2.L, index0..2.L, middle…, ring…, pinky…
//                       └ upperArm.R …
//        ├ upperLeg.L ─ lowerLeg.L ─ foot.L (─ shoe mesh)
//        └ upperLeg.R …
// Arm/hand bones are oriented along the limb (-Y local = down the bone), so
//   lowerArm.rotation.x  bends the elbow forward, hand.rotation.x flexes the wrist,
//   finger bones curl about the axis cross(boneDir, palmNormal) (see curlAxis).
// Fingers are rigid capsule segments whose round ends sit ON the joint centres:
// rotating a joint is a ball-and-socket hinge with no gap and no stretching.
import * as THREE from 'three';
import { smooth, mix } from './bake.js';

/** write skinIndex/skinWeight: fn(p:Vector3) -> [[boneIndex, weight], ...] (≤4, normalised here) */
export function skinGeometry(geo, fn) {
  const pos = geo.attributes.position, n = pos.count;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), p = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(pos, i);
    const ws = fn(p).filter((w) => w[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const s = ws.reduce((a, w) => a + w[1], 0) || 1;
    ws.forEach(([b, w], k) => { si[i * 4 + k] = b; sw[i * 4 + k] = w / s; });
    if (!ws.length) sw[i * 4] = 1;
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  return geo;
}
export const rigidSkin = (geo, b) => skinGeometry(geo, () => [[b, 1]]);

/** two-bone blend along a coordinate: weight of `hi` rises from 0 at c-w to 1 at c+w */
export const blend2 = (lo, hi, v, c, w) => { const t = smooth(c - w, c + w, v); return [[lo, 1 - t], [hi, t]]; };

// ── HANDS ──────────────────────────────────────────────────────────────────
export const HAND_DEFAULTS = {
  enabled: false,
  size: 1,                      // overall scale
  palm: [0.058, 0.062, 0.074],   // palm half-extents: thickness (palm normal), length (down), width (front-back)
  palmY: -0.066,                // palm centre below the wrist bone
  knuckleY: -0.112,            // finger roots below the wrist
  knuckleX: 0.004,              // finger roots shifted toward the BACK of the hand
  spreadZ: 0.108,               // index↔pinky root spacing (front-back)
  seg: [0.042, 0.032, 0.028],    // proximal, middle, distal lengths (middle finger = ×1.06)
  fingerR: [0.0235, 0.0225, 0.021],
  lenK: [1.0, 1.06, 1.0, 0.84], // index, middle, ring, pinky length scale
  radK: [1.0, 1.0, 0.97, 0.88],
  thumb: { base: [-0.022, -0.03, 0.055], dir: [-0.3, -0.75, 0.55], seg: [0.04, 0.033, 0.028], r: [0.029, 0.026, 0.023] },
  // pose (applied on build; change later with setHandPose)
  curl: 0.85, thumbCurl: 0.7, spread: 0.04,
  curlMax: [1.5, 1.65, 1.2],     // radians per joint at curl = 1 (fist)
  sleeveIn: 0.05,               // how far the wrist sits inside the sleeve end
};
export const FINGERS = ['index', 'middle', 'ring', 'pinky'];

// hand layout in hand-bone space; s = +1 left hand (palm faces -X, toward the body), -1 right
export function handLayout(Hd, s) {
  const k = Hd.size, out = { fingers: [], palmN: new THREE.Vector3(-s, 0, 0) };
  FINGERS.forEach((name, f) => {
    const z = mix(Hd.spreadZ / 2, -Hd.spreadZ / 2, f / 3) * k;
    const y = (Hd.knuckleY - 0.008 * Math.sin((f / 3) * Math.PI)) * k; // middle knuckles a touch lower (arc)
    out.fingers.push({ name, root: new THREE.Vector3(s * Hd.knuckleX * k, y, z), dir: new THREE.Vector3(0, -1, 0),
      seg: Hd.seg.map((l) => l * Hd.lenK[f] * k), r: Hd.fingerR.map((r) => r * Hd.radK[f] * k) });
  });
  const T = Hd.thumb;
  out.fingers.push({ name: 'thumb', root: new THREE.Vector3(s * T.base[0] * k, T.base[1] * k, T.base[2] * k),
    dir: new THREE.Vector3(s * T.dir[0], T.dir[1], T.dir[2]).normalize(), seg: T.seg.map((l) => l * k), r: T.r.map((r) => r * k) });
  return out;
}

// capsule between two points (round ends centred ON the points -> gapless ball joints)
function capsuleBetween(a, b, ra, rb) {
  const len = a.distanceTo(b), geo = new THREE.CapsuleGeometry(1, 1, 8, 20);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { // remap the unit capsule: y∈[-1.5,1.5]; ends at ±0.5
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const t = y > 0.5 ? 1 : y < -0.5 ? 0 : y + 0.5, r = mix(ra, rb, t);
    const cap = y > 0.5 ? y - 0.5 : y < -0.5 ? y + 0.5 : 0;
    pos.setXYZ(i, x * r, t * len + cap * r, z * r);
  }
  geo.deleteAttribute('uv');
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  geo.applyQuaternion(q); geo.translate(a.x, a.y, a.z); geo.computeVertexNormals();
  return geo;
}

/**
 * Create the hand bones (children of `handBone`, rest rotation = identity) and the hand
 * geometry in HAND-BONE space, skinned rigidly per segment. boneIndex(bone) -> skeleton index
 * is resolved later, so geometry stores bones in geo.userData.segBones (index into a list).
 */
export function buildHand(Hd, s, handBone, suffix) {
  const lay = handLayout(Hd, s), k = Hd.size;
  const parts = [], segBones = [handBone];
  // palm: a rounded ellipsoid, slightly squarer at the knuckles
  const palm = new THREE.SphereGeometry(1, 28, 20); palm.deleteAttribute('uv');
  const pp = palm.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    let x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i);
    const sq = 1 + 0.12 * smooth(0, -1, y);                    // wider toward the knuckles
    pp.setXYZ(i, x * Hd.palm[0] * k, Hd.palmY * k + y * Hd.palm[1] * k, z * Hd.palm[2] * k * sq);
  }
  palm.computeVertexNormals(); palm.userData.bone = 0; parts.push(palm);
  // wrist stub up into the sleeve
  const wrist = capsuleBetween(new THREE.Vector3(0, 0.07 * k, 0), new THREE.Vector3(0, Hd.palmY * k * 0.5, 0), 0.046 * k, 0.052 * k);
  wrist.userData.bone = 0; parts.push(wrist);
  const chains = {};
  for (const F of lay.fingers) {
    let parent = handBone, at = F.root.clone();
    chains[F.name] = [];
    for (let j = 0; j < 3; j++) {
      const b = new THREE.Bone(); b.name = `${F.name}${j}${suffix}`;
      b.position.copy(j === 0 ? F.root : F.dir.clone().multiplyScalar(F.seg[j - 1]));
      parent.add(b); parent = b; chains[F.name].push(b);
      const end = at.clone().addScaledVector(F.dir, F.seg[j]);
      const g = capsuleBetween(at, end, F.r[j], j < 2 ? F.r[j + 1] : F.r[j] * 0.92);
      segBones.push(b); g.userData.bone = segBones.length - 1; parts.push(g);
      at = end;
    }
    chains[F.name].dir = F.dir; chains[F.name].palmN = lay.palmN;
  }
  return { parts, segBones, chains };
}

const _ax = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
/** pose one hand: curl 0 (flat) .. 1 (fist); thumbCurl; spread (radians fan) */
export function setHandPose(chains, Hd, { curl = Hd.curl, thumbCurl = Hd.thumbCurl, spread = Hd.spread, fingers = {} } = {}) {
  FINGERS.forEach((name, f) => {
    const ch = chains[name], cu = fingers?.[name] ?? curl; // per-finger override, e.g. { index: 0 } to point
    _ax.crossVectors(ch.dir, ch.palmN).normalize();
    ch.forEach((b, j) => {
      b.quaternion.setFromAxisAngle(_ax, Hd.curlMax[j] * cu * (1 + 0.08 * f * (j === 0 ? 1 : 0))); // outer fingers curl a touch more
      if (j === 0) { _q2.setFromAxisAngle(ch.palmN, spread * (1.5 - f)); b.quaternion.premultiply(_q2); }
    });
  });
  const th = chains.thumb;
  _ax.crossVectors(th.dir, th.palmN).normalize();
  th.forEach((b, j) => {
    b.quaternion.setFromAxisAngle(_ax, [0.35, 0.8, 0.9][j] * thumbCurl);
    if (j === 0) { _q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.sign(th.palmN.x) * (Hd.thumbOppose ?? 0.9) * thumbCurl); b.quaternion.premultiply(_q); }
  });
}

// ── SHOES ──────────────────────────────────────────────────────────────────
export const SHOE_DEFAULTS = {
  enabled: false,
  w: 0.13, front: 0.3, back: 0.13, h: 0.21, z: 0.04, // half-width, toe/heel reach from the ankle, top height, centre z
  sole: 0.055, lip: 0.012, toeLift: 0.035, squareness: 2.4, toeRound: 0.55,
  color: '#262120', soleColor: '#3b3532', roughness: 0.55, clearcoat: 0.25, sheen: 0.15,
};
// shoe in LEG space (sole on y=0, centred on the leg axis, toe toward +z)
export function shoeGeometry(S) {
  const g = new THREE.SphereGeometry(1, 96, 64); g.deleteAttribute('uv');
  const pos = g.attributes.position, col = [], v = new THREE.Vector3();
  const up = new THREE.Color(S.color), so = new THREE.Color(S.soleColor);
  const H = S.h - S.sole * 0.4;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const p = S.squareness, f = Math.pow(Math.pow(Math.abs(v.x), p) + Math.pow(Math.abs(v.y), p) + Math.pow(Math.abs(v.z), p), 1 / p);
    v.divideScalar(f);
    const zz = v.z > 0 ? v.z * S.front : v.z * S.back;
    const tz = smooth(-S.back, S.front, zz);                       // 0 heel .. 1 toe
    // upper: a dome that is tall at the ankle and drops toward a rounded toe box
    const top = mix(H, H * 0.62, smooth(0.35, 1.0, tz) * S.toeRound + 0.0);
    let y = v.y > 0 ? S.sole * 0.7 + v.y * (top - S.sole * 0.7) : S.sole * 0.7 + v.y * S.sole * 0.7;
    // sole band: the lower part bulges out by `lip`
    const soleBand = 1 - smooth(S.sole * 0.95, S.sole * 1.25, y);
    const wx = S.w * (1 + 0.1 * smooth(0.4, 0.9, tz)) * (1 + S.lip / S.w * soleBand);
    let x = v.x * wx, z = zz * (1 + 0.04 * soleBand) + S.z;
    y = Math.max(0, y) + S.toeLift * Math.pow(smooth(0.6, 1.0, tz), 2) * (y < S.sole * 1.3 ? 1 : 0.6);
    pos.setXYZ(i, x, y, z);
    const c = soleBand > 0.5 ? so : up;
    const ao = (0.85 + 0.15 * smooth(0, S.sole * 1.5, y)) * (1 - (S.groove ?? 0.5) * (1 - smooth(0, 0.008, Math.abs(y - S.sole * 1.1)))); // welt groove above the sole
    col.push(c.r * ao, c.g * ao, c.b * ao);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
export function shoeMaterial(S) {
  return new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: S.roughness, clearcoat: S.clearcoat, clearcoatRoughness: 0.5,
    sheen: S.sheen, sheenRoughness: 0.6, sheenColor: new THREE.Color('#8a8580') });
}
