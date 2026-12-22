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
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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
  palm: [0.05, 0.062, 0.074],    // palm half-extents: thickness (palm normal), length (down), width (front-back)
  palmY: -0.066,                // palm centre below the wrist bone
  knuckleY: -0.112,            // finger roots below the wrist
  knuckleX: 0.018,              // finger roots shifted toward the BACK of the hand
  spreadZ: 0.132,               // index↔pinky root spacing (front-back)
  seg: [0.042, 0.032, 0.028],    // proximal, middle, distal lengths (middle finger = ×1.06)
  fingerR: [0.0205, 0.0195, 0.018],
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

// ── seamless hand: ONE surface = smooth union (SDF smin) of palm, wrist and finger capsules, meshed with
// surface nets, skinned by distance to each segment (soft weights at the joints / knuckles). Fingers grow out
// of the palm with a soft web instead of intersecting it (no crease lines), and still bend on their bones.
const sdEll = (p, c, r) => {
  const x = (p.x - c.x) / r[0], y = (p.y - c.y) / r[1], z = (p.z - c.z) / r[2];
  const k0 = Math.hypot(x, y, z), k1 = Math.hypot(x / r[0], y / r[1], z / r[2]);
  return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
const sdCap = (p, a, b, ra, rb) => {
  const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, px = p.x - a.x, py = p.y - a.y, pz = p.z - a.z;
  const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t);
};
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

function handPrims(Hd, lay, k) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), prims = [];
  prims.push({ d: (p) => sdEll(p, V(0, Hd.palmY * k, 0), Hd.palm.map((r) => r * k)), bone: 0, g: -1 });
  const wr = Hd.wristR ?? [0.046, 0.05]; // wrist: a slimmer neck between the sleeve cuff and the palm
  prims.push({ d: ((a, b) => (p) => sdCap(p, a, b, wr[0] * k, wr[1] * k))(V(0, (Hd.wristUp ?? 0.07) * k, 0), V(0, Hd.palmY * k * 0.5, 0)), bone: 0, g: -1 });
  let bi = 0, gi = 0;
  for (const F of lay.fingers) {
    gi++;
    let at = F.root.clone();
    // a short "metacarpal" capsule from inside the palm to the knuckle, on the hand bone (smooth knuckle root)
    const inPalm = at.clone().addScaledVector(F.dir, -(F.name === 'thumb' ? 0.02 : 0.04) * k);
    prims.push({ d: ((a, b, r) => (p) => sdCap(p, a, b, r, r))(inPalm, at.clone(), F.r[0] * 1.12), bone: 0, g: gi });
    for (let j = 0; j < 3; j++) {
      const end = at.clone().addScaledVector(F.dir, F.seg[j]);
      const ra = F.r[j], rb = j < 2 ? F.r[j + 1] : F.r[j] * 0.92;
      bi++; prims.push({ d: ((a, b) => (p) => sdCap(p, a, b, ra, rb))(at.clone(), end), bone: bi, g: gi });
      at = end;
    }
  }
  return prims;
}

function surfaceNets(f, min, max, h) {
  const nx = Math.ceil((max.x - min.x) / h) + 1, ny = Math.ceil((max.y - min.y) / h) + 1, nz = Math.ceil((max.z - min.z) / h) + 1;
  const val = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), p = new THREE.Vector3();
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
    val[id(i, j, k)] = f(p.set(min.x + i * h, min.y + j * h, min.z + k * h));
  const cell = new Int32Array(nx * ny * nz).fill(-1), pos = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const cv = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let neg = 0;
    for (let c = 0; c < 8; c++) { cv[c] = val[id(i + C[c][0], j + C[c][1], k + C[c][2])]; if (cv[c] < 0) neg++; }
    if (neg === 0 || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) {
      if ((cv[a] < 0) === (cv[b] < 0)) continue;
      const t = cv[a] / (cv[a] - cv[b]);
      sx += C[a][0] + (C[b][0] - C[a][0]) * t; sy += C[a][1] + (C[b][1] - C[a][1]) * t; sz += C[a][2] + (C[b][2] - C[a][2]) * t; n++;
    }
    cell[id(i, j, k)] = pos.length / 3;
    pos.push(min.x + (i + sx / n) * h, min.y + (j + sy / n) * h, min.z + (k + sz / n) * h);
  }
  const idx = [];
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v0 = val[id(i, j, k)] < 0;
    if (v0 !== (val[id(i + 1, j, k)] < 0)) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], !v0);
    if (v0 !== (val[id(i, j + 1, k)] < 0)) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], !v0);
    if (v0 !== (val[id(i, j, k + 1)] < 0)) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], !v0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return g;
}

/**
 * Create the hand bones (children of `handBone`, rest rotation = identity) and ONE seamless hand geometry
 * in HAND-BONE space. skinIndex values index into the returned segBones (remap to the skeleton in critter.js).
 */
export function buildHand(Hd, s, handBone, suffix) {
  const lay = handLayout(Hd, s), k = Hd.size;
  const segBones = [handBone], chains = {};
  for (const F of lay.fingers) {
    let parent = handBone; chains[F.name] = [];
    for (let j = 0; j < 3; j++) {
      const b = new THREE.Bone(); b.name = `${F.name}${j}${suffix}`;
      b.position.copy(j === 0 ? F.root : F.dir.clone().multiplyScalar(F.seg[j - 1]));
      parent.add(b); parent = b; chains[F.name].push(b); segBones.push(b);
    }
    chains[F.name].dir = F.dir; chains[F.name].palmN = lay.palmN;
  }
  const prims = handPrims(Hd, lay, k), K = (Hd.blend ?? 0.014) * k;
  // palm+wrist blend smoothly; each finger's own pieces blend softly; fingers meet EACH OTHER with a hard min
  // (a smooth blend between fingers webs them into a mitten and a curled fist melts into a lump); then every
  // finger is smooth-blended into the palm -> seamless knuckle roots, but separate, grooved fingers
  const groups = new Map(); for (const P of prims) { if (!groups.has(P.g)) groups.set(P.g, []); groups.get(P.g).push(P); }
  const f = (p) => {
    let palm = 1e9, fing = 1e9;
    for (const [g, list] of groups) {
      let d = 1e9; for (const P of list) d = smin(d, P.d(p), g < 0 ? K : K * 0.35);
      if (g < 0) palm = d; else fing = Math.min(fing, d);
    }
    return smin(palm, fing, K);
  };
  const h = (Hd.voxel ?? 0.0035) * k, pad = 0.05 * k;
  const geo = surfaceNets(f, new THREE.Vector3(-0.1 * k, -0.26 * k, -0.14 * k).subScalar(pad * 0),
    new THREE.Vector3(0.1 * k, 0.15 * k, 0.16 * k), h);
  // normals from the SDF gradient (smooth), skin weights from per-primitive distance (soft at the joints)
  const pos = geo.attributes.position, n = pos.count, nor = new Float32Array(n * 3), p = new THREE.Vector3(), q = new THREE.Vector3();
  const e = h * 0.5, sig = (Hd.skinSoft ?? 0.006) * k;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(pos, i);
    const gx = f(q.copy(p).setX(p.x + e)) - f(q.copy(p).setX(p.x - e));
    const gy = f(q.copy(p).setY(p.y + e)) - f(q.copy(p).setY(p.y - e));
    const gz = f(q.copy(p).setZ(p.z + e)) - f(q.copy(p).setZ(p.z - e));
    const l = Math.hypot(gx, gy, gz) || 1; nor[i * 3] = gx / l; nor[i * 3 + 1] = gy / l; nor[i * 3 + 2] = gz / l;
    const per = new Map();
    for (const P of prims) { const d = P.d(p); per.set(P.bone, Math.min(per.get(P.bone) ?? 1e9, d)); }
    const dmin = Math.min(...per.values());
    const ws = [...per].map(([b, d]) => [b, Math.exp(-(d - dmin) / sig)]).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = ws.reduce((a, w) => a + w[1], 0);
    ws.forEach(([b, w], c) => { si[i * 4 + c] = b; sw[i * 4 + c] = w / sum; });
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  // fix winding against the SDF normal
  const ix = geo.index.array, A = new THREE.Vector3(), B = new THREE.Vector3(), Cc = new THREE.Vector3(), N = new THREE.Vector3();
  for (let t = 0; t < ix.length; t += 3) {
    A.fromBufferAttribute(pos, ix[t]); B.fromBufferAttribute(pos, ix[t + 1]); Cc.fromBufferAttribute(pos, ix[t + 2]);
    N.subVectors(B, A).cross(Cc.clone().sub(A));
    const nx = nor[ix[t] * 3] + nor[ix[t + 1] * 3] + nor[ix[t + 2] * 3], ny = nor[ix[t] * 3 + 1] + nor[ix[t + 1] * 3 + 1] + nor[ix[t + 2] * 3 + 1], nz = nor[ix[t] * 3 + 2] + nor[ix[t + 1] * 3 + 2] + nor[ix[t + 2] * 3 + 2];
    if (N.x * nx + N.y * ny + N.z * nz < 0) { const tmp = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = tmp; }
  }
  return { geo, segBones, chains };
}

const _ax = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
/** pose one hand: curl 0 (flat) .. 1 (fist); thumbCurl; spread (radians fan) */
export function setHandPose(chains, Hd, { curl = Hd.curl, thumbCurl = Hd.thumbCurl, spread = Hd.spread, fingers = {} } = {}) {
  const grip = chains.index[0].parent?.userData.grip; // holding something: the solved contact pose (lib/grip.js) wins over curl values
  if (grip) { for (const n in grip) grip[n].forEach((q, j) => chains[n][j].quaternion.fromArray(q)); return; }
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
  const g = new THREE.SphereGeometry(1, S.strap || S.knit ? 256 : 96, S.strap || S.knit ? 160 : 64); g.deleteAttribute('uv');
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
    let c = soleBand > 0.5 ? so : up;
    if (S.strap && soleBand <= 0.5) { // Mary Jane: an opening over the instep (sock shows) crossed by one strap
      const top = y / Math.max(1e-4, mix(H, H * 0.62, smooth(0.35, 1.0, tz) * S.toeRound));
      const zr = z - S.z, st = S.strap;
      if (top > (st.open ?? 0.72) && zr > -S.back * 0.25 && zr < S.front * (st.reach ?? 0.42)) c = new THREE.Color(st.sock);
      if (Math.abs(zr - (st.z ?? 0.04)) < (st.w ?? 0.03) && top > 0.45) c = new THREE.Color(st.color || S.color).multiplyScalar(0.8);
    }
    if (S.knit) { // sock foot: stripes along the foot, contrast toe + heel
      const K = S.knit, zr = z - S.z; c = up; if (K.stripe && Math.sin((zr + y * 0.6) * (K.freq ?? 48)) > 0.1) c = new THREE.Color(K.stripe);
      if (K.dots) { const q = 0.095, i = Math.round(x / q), k = Math.round((zr + y) / q); if (Math.hypot(x / q - i, (zr + y) / q - k) < 0.27) c = new THREE.Color(K.dots); }
      if (K.toe && (zr > S.front * 0.6 || (zr < -S.back * 0.45 && y < S.h * 0.55))) c = new THREE.Color(K.toe);
    }
    const ao = (0.85 + 0.15 * smooth(0, S.sole * 1.5, y)) * (1 - (S.groove ?? 0.5) * (1 - smooth(0, 0.008, Math.abs(y - S.sole * 1.1)))); // welt groove above the sole
    col.push(c.r * ao, c.g * ao, c.b * ao);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  if (S.knit && S.knit.shaft) { // sock shaft up the ankle (shows between the foot and a cropped trouser hem): ribbed, same stripes
    const K = S.knit, r = K.shaftR ?? 0.13, t = new THREE.CylinderGeometry(r, r * 0.95, K.shaft - S.h * 0.4, 64, 48, true); t.translate(0, (K.shaft + S.h * 0.4) / 2, 0); t.deleteAttribute('uv');
    const p = t.attributes.position, cc = [], c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), az = Math.atan2(p.getX(i), p.getZ(i)); c.copy(up); if (K.stripe && Math.sin(y * (K.freq ?? 48)) > 0.1) c.set(K.stripe);
      if (K.dots) { const q = 0.095, i2 = Math.round(az * r / q), k = Math.round(y / q); if (Math.hypot(az * r / q - i2, y / q - k) < 0.27) c.set(K.dots); } const a = 0.94 + 0.06 * Math.sin(az * 32); cc.push(c.r * a, c.g * a, c.b * a); }
    t.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); return mergeGeometries([g, t]);
  }
  return g;
}
export function shoeMaterial(S) {
  return new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: S.roughness, clearcoat: S.clearcoat, clearcoatRoughness: 0.5,
    sheen: S.sheen, sheenRoughness: 0.6, sheenColor: new THREE.Color('#8a8580') });
}
