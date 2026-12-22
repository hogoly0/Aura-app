// Sculpted "clay" hair as its OWN mesh on the head (P.hair.mesh):
//   - a thin cap shell that covers the scalp under the hair mask and tucks its edge
//     inside the head (no seam: the head texture paints the scalp the hair colour too)
//   - tapered, curved, lens-section locks laid over the cap in tiers from the crown down,
//     each tier rotated half a lock so they overlap like shingles; tips lift off the surface
//   - optional extra locks (e.g. a cowlick that curls up off the crown)
// Shading: baked vertex colours (darker at lock roots / undersides = cheap AO).
import * as THREE from 'three';
import { smooth, mix, hash3, weldNormals } from './bake.js';

// head surface point for a unit direction — mirrors headGeometry() in critter.js (no ears)
export function headPoint(H, dir, out = new THREE.Vector3()) {
  const p = H.squareness;
  const f = Math.pow(Math.pow(Math.abs(dir.x), p) + Math.pow(Math.abs(dir.y), p) + Math.pow(Math.abs(dir.z), p), 1 / p);
  const vx = dir.x / f, vy = dir.y / f, vz = dir.z / f;
  let x = vx * H.rx, y = vy * H.ry, z = vz * H.rz;
  x *= 1 + H.cheek * smooth(0.3, -0.55, vy);
  x *= 1 - H.crown * smooth(0.0, 1.0, vy);
  if (vy < 0) y *= 1 - H.chinFlat * smooth(0.4, 1.0, -vy);
  z *= 1 + 0.05 * smooth(0, -0.6, vy) * smooth(-0.2, 0.6, vz);
  return out.set(x, y, z);
}
const ellNormal = (H, p, out) => out.set(p.x / (H.rx * H.rx), p.y / (H.ry * H.ry), p.z / (H.rz * H.rz)).normalize();
const dirAt = (e, az, out) => out.set(Math.sin(e) * Math.sin(az), Math.cos(e), Math.sin(e) * Math.cos(az));

// hairline elevation (radians from the crown) for an azimuth (0 = front), from hair.front/side/back (d.y heights)
export function hairlineElev(Hr, az) {
  const a = Math.abs(Math.atan2(Math.sin(az), Math.cos(az))) / Math.PI;
  const h = a < 0.5 ? mix(Hr.front, Hr.side, smooth(Hr.frontW ?? 0, 0.5, a)) : mix(Hr.side, Hr.back, smooth(0.5, 1, a));
  return Math.acos(Math.max(-1, Math.min(1, h)));
}

function lockGeometry(H, L, base) {
  // L: { az0, az1, e0, e1, w, t, lift, tipLift }
  const U = 28, V = 14;
  const pos = [], col = [], idx = [];
  const d = new THREE.Vector3(), c = new THREE.Vector3(), c2 = new THREE.Vector3(), n = new THREE.Vector3();
  const T = new THREE.Vector3(), S = new THREE.Vector3(), N2 = new THREE.Vector3(), hp = new THREE.Vector3();
  const centre = (u, out, nrm) => {
    const e = mix(L.e0, L.e1, u), az = mix(L.az0, L.az1, u);
    headPoint(H, dirAt(e, az, d), hp);
    ellNormal(H, hp, nrm);
    const lift = L.lift + (L.bulge || 0) * Math.sin(Math.PI * Math.min(1, u * 1.2)) + L.tipLift * u * u;
    return out.copy(hp).addScaledVector(nrm, lift);
  };
  for (let i = 0; i <= U; i++) {
    const u = i / U;
    const grow = Math.sqrt(smooth(0, 0.22, u));                 // rounded root
    const w = L.w * grow * Math.pow(1 - Math.pow(u, L.belly ?? 1.8), 0.85) + 0.002; // leaf: stays broad, then rounds into a soft point
    const t = L.t * (0.5 + 0.5 * grow) * Math.pow(1 - Math.pow(u, 2), 0.6) + 0.003;
    centre(u, c, n);
    centre(Math.min(1, u + 0.01), c2, N2); if (u >= 0.99) { centre(u - 0.01, c2, N2); T.subVectors(c, c2); } else T.subVectors(c2, c);
    T.normalize(); S.crossVectors(n, T).normalize(); N2.crossVectors(T, S).normalize();
    const mid = c.clone().addScaledVector(N2, t * 0.5);          // the lock sits ON the surface
    for (let j = 0; j < V; j++) {
      const v = (j / V) * Math.PI * 2, cv = Math.cos(v), sv = Math.sin(v);
      // lens section: full thickness in the middle, thinning to the side edges
      const p = mid.clone().addScaledVector(S, w * cv).addScaledVector(N2, t * 0.5 * sv * (L.edge + (1 - L.edge) * (1 - cv * cv)));
      pos.push(p.x, p.y, p.z);
      // clay AO: dark at the root and on the underside / side edges where locks tuck into each other
      const ao = (0.5 + 0.5 * smooth(0.0, 0.5, u)) * mix(0.55, 1, (sv + 1) / 2) * (1 - 0.25 * cv * cv) * (L.ao ?? 1);
      col.push(base.r * ao, base.g * ao, base.b * ao);
    }
  }
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
    const a = i * V + j, b = i * V + (j + 1) % V, c3 = (i + 1) * V + j, d3 = (i + 1) * V + (j + 1) % V;
    idx.push(a, c3, b, b, c3, d3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function capGeometry(H, Hr, M, base, hairMask) {
  const g = new THREE.SphereGeometry(1, 128, 96);
  const pos = g.attributes.position, col = [], v = new THREE.Vector3(), hp = new THREE.Vector3(), dn = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    headPoint(H, v, hp);
    const m = hairMask(Hr, dn.set(hp.x / H.rx, hp.y / H.ry, hp.z / H.rz).normalize());
    // covered: sit cap.thick above the skin; uncovered: tuck 3% inside the head (hidden)
    hp.multiplyScalar(mix(0.97, 1 + M.cap, smooth(0.0, 0.35, m)));
    pos.setXYZ(i, hp.x, hp.y, hp.z);
    const ao = 0.7; col.push(base.r * ao, base.g * ao, base.b * ao);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.deleteAttribute('uv'); g.computeVertexNormals();
  return g;
}

// ── SHELL MODE (default): ONE mesh whose surface is the UNION (max) of fat petal domes ──
// Each petal is a leaf footprint on the head (root at e0 → tip at e1, azimuth az0 → az1) with an
// elliptical dome section: sqrt(1-(lat/w)^2) gives a near-vertical wall at the footprint edge, so
// every lock ends in a thick rounded clay lip (no paper edges), and where two petals meet the max()
// leaves a sharp crease that is darkened in the vertex colours (the sculpted groove look).
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function petalHeight(L, e, az, R) {
  const den = L.e1 - L.e0, u = (e - L.e0) / den;
  if (u < -0.08 || u > 1) return -1;
  const uu = Math.max(0, u);
  const azc = mix(L.az0, L.az1, uu);
  const lat = Math.abs(wrapA(az - azc)) * Math.max(0.05, Math.sin(e)) * R;
  const grow = u < 0 ? Math.sqrt(Math.max(0, 1 - (u / 0.08) ** 2)) * 0.55 : Math.sqrt(0.3 + 0.7 * smooth(0, 0.25, u));
  const w = L.w * grow * Math.pow(1 - Math.pow(uu, L.belly ?? 2.2), 0.85);
  const soft = L.soft ?? 0.05;
  if (lat >= w + soft * 0.3) return -1;
  const d = Math.min(1, lat / w), sec = Math.sqrt(1 - d * d);
  const t = L.t * (0.55 + 0.45 * grow) * Math.pow(1 - uu * uu, 0.5);
  // soft lip: the whole lock (lift included) rolls over into the head across `soft` at its edge
  // (a hard wall stair-steps on the sphere grid)
  const m = smooth(w + soft * 0.3, w - soft, lat);
  return (L.lift + (L.bulge || 0) * Math.sin(Math.PI * uu) + L.tipLift * uu * uu + t * sec) * m - (1 - m) * 0.06;
}
// Bald holes: bare spots that locks enclose (or almost enclose) get a lower layer of hair. "Outside" = bare cells a disc of radius K cells can
// reach from the chin; what it can't reach and lies above the hairline zone (up) is a hole. The V gaps between tips along the hairline stay.
function fillHoles(HH, up, W, Hn, under, K = 6) {
  const n = W - 1, bare = (x, y) => HH[y * W + ((x % n) + n) % n] < -0.02, free = new Uint8Array(n * Hn), out = new Uint8Array(n * Hn), st = [];
  const row = new Uint8Array(n * Hn); // separable erosion (box of ±K cells)
  for (let y = 0; y < Hn; y++) for (let x = 0; x < n; x++) { let ok = 1; for (let k = -K; k <= K && ok; k++) if (!bare(x + k, y)) ok = 0; row[y * n + x] = ok; }
  for (let y = 0; y < Hn; y++) for (let x = 0; x < n; x++) { let ok = 1; for (let k = -K; k <= K && ok; k++) { const yy = Math.min(Hn - 1, Math.max(0, y + k)); if (!row[yy * n + x]) ok = 0; } free[y * n + x] = ok; }
  const reach = new Uint8Array(n * Hn); for (let x = 0; x < n; x++) { const c = (Hn - 1) * n + x; if (free[c]) { reach[c] = 1; st.push(c); } }
  while (st.length) { const c = st.pop(), x = c % n, y = (c - x) / n; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const yy = y + dy; if (yy < 0 || yy >= Hn) continue; const q = yy * n + ((x + dx + n) % n); if (free[q] && !reach[q]) { reach[q] = 1; st.push(q); } } }
  for (let c = 0; c < n * Hn; c++) if (reach[c]) { const x = c % n, y = (c - x) / n; for (let j = -K; j <= K; j++) { const yy = y + j; if (yy < 0 || yy >= Hn) continue; for (let k = -K; k <= K; k++) out[yy * n + ((x + k + n) % n)] = 1; } }
  for (let y = 0; y < Hn; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (up[i] && !out[y * n + (x % n)] && HH[i] < under) HH[i] = under; }
}
// Back of the head (M.nape = { y, from, thick, n, wave, groove }): one continuous layer of hair down to a soft, even hairline at height y (d.y),
// and every lock is trimmed to that line. Without it the last tier ends in separate spikes with bare scalp between them.
function napeLayer(HH, H2, pos, H, Hr, N, R) {
  const v = new THREE.Vector3(), hp = new THREE.Vector3(), d = new THREE.Vector3(), from = N.from ?? 1.45, T = N.thick ?? 0.1, n = N.n ?? 9;
  for (let i = 0; i < pos.count; i++) {
    headPoint(H, v.fromBufferAttribute(pos, i).normalize(), hp); d.set(hp.x / H.rx, hp.y / H.ry, hp.z / H.rz).normalize();
    const az = Math.atan2(d.x, d.z), a = Math.abs(az), b = smooth(from, from + 0.7, a); if (b <= 0) continue;
    const e = Math.acos(Math.max(-1, Math.min(1, d.y))), strand = Math.abs(Math.cos(az * n * 0.5 + 0.35 * Math.sin(e * 3)));
    const line = mix(hairlineElev(Hr, az), Math.acos(N.y ?? -0.6), b) + (N.wave ?? 0.05) * (strand - 0.5), D = (line - e) * R; // distance above the hair's lower edge
    if (D < 0) { HH[i] = mix(HH[i], -0.2, smooth(0, 0.25, b)); H2[i] = -9; continue; }
    const roll = Math.sqrt(Math.min(1, D / 0.13)), sheet = (T * (1 - (N.groove ?? 0.3) * (1 - Math.sqrt(strand))) + 0.05 * smooth(0.1, 0.9, D)) * roll * smooth(0, 0.3, b) - 0.06 * (1 - smooth(0, 0.3, b));
    const roof = 0.02 + 0.3 * Math.min(1, D / 0.5), h = Math.min(HH[i], mix(9, roof * roll, smooth(0, 0.4, b))); // locks thin out toward the hairline: no spikes, no mushroom ledge
    if (sheet > h) { H2[i] = -9; HH[i] = sheet; } else { H2[i] -= HH[i] - h; HH[i] = h; } // keep the height difference: two locks trimmed to the same height would shade as one big dark groove
  }
}
function shellGeometry(H, Hr, M, base, hairMask, petals) {
  const res = M.res || [480, 360];
  const g = new THREE.SphereGeometry(1, res[0], res[1]);
  const pos = g.attributes.position, col = [], v = new THREE.Vector3(), hp = new THREE.Vector3(), nn = new THREE.Vector3(), dn = new THREE.Vector3();
  const R = (H.rx + H.ry + H.rz) / 3;
  // curls mode (M.curls): round clay bumps on a Fibonacci sphere (kept where the hair mask is) over a puff of thickness `base` (dome profile (1-d^4)^flat, `top` = taller crown)
  const C = M.curls, bumps = [];
  if (C) {
    const N = C.n ?? 260, ga = Math.PI * (3 - Math.sqrt(5));
    for (let k = 0; k < N; k++) {
      const y = 1 - (2 * (k + 0.5)) / N, rr = Math.sqrt(1 - y * y), d = new THREE.Vector3(Math.cos(ga * k) * rr, y, Math.sin(ga * k) * rr);
      const hsh = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1;               // deterministic size jitter
      if (hairMask(Hr, d) > 0.5) bumps.push({ d, r: (C.r ?? 0.2) * (1 + (C.jitter ?? 0.25) * (hsh - 0.5)), k: 1 + (C.top ?? 0) * Math.max(0, d.y) }); // top: taller crown
    }
  }
  const tMax = C ? (C.base ?? 0.1) + (C.bump ?? 0.08) : Math.max(...petals.map((p) => p.t));
  const HH = new Float32Array(pos.count), H2 = new Float32Array(pos.count), up = new Uint8Array(pos.count), W = res[0] + 1; // pass 1: lock heights on the sphere grid
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    headPoint(H, v, hp);
    dn.set(hp.x / H.rx, hp.y / H.ry, hp.z / H.rz).normalize();
    const e = Math.acos(Math.max(-1, Math.min(1, dn.y))), az = Math.atan2(dn.x, dn.z);
    let h1 = -9, h2 = -9;
    if (C) for (const b of bumps) { // dome height of each curl at this direction (angular distance in head radii)
      const dd = Math.acos(Math.max(-1, Math.min(1, dn.dot(b.d)))) / b.r; if (dd >= 1) continue;
      // whole dome (puff + bump) falls to 0 at the curl's rim -> the outer edge rolls over like clay; flat-ish top (pow .3)
      const h = ((C.base ?? 0.1) + (C.bump ?? 0.08)) * b.k * Math.pow(1 - dd ** 4, C.flat ?? 1); // 1-d^4: flat top, finite slope at the rim (pow<1 there = vertical streaky wall)
      if (h > h1) { h2 = h1; h1 = h; } else if (h > h2) h2 = h;
    }
    else for (const L of petals) { const h = petalHeight(L, e, az, R); if (h > h1) { h2 = h1; h1 = h; } else if (h > h2) h2 = h; }
    HH[i] = h1; H2[i] = h2; up[i] = e < 0.85 * hairlineElev(Hr, az) ? 1 : 0;
  }
  // the crown is ONE point: every pole vertex gets the same height, otherwise a tuft crossing the crown splits open (white slit)
  { let a = 0, b = 0; for (let i = 0; i < W; i++) { a += HH[i] / W; b += H2[i] / W; } HH.fill(a, 0, W); H2.fill(b, 0, W); }
  if (!C && M.nape) napeLayer(HH, H2, pos, H, Hr, M.nape, R);
  if (!C) fillHoles(HH, up, W, res[1] + 1, M.under ?? 0.035);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize(); headPoint(H, v, hp);
    const h1 = HH[i], h2 = H2[i];
    let h, ao = 1;
    if (h1 > -0.06) {
      h = (M.cap + Math.max(h1, 0)) * smooth(-0.06, 0.0, h1) + Math.min(h1, 0) * 0.5;
      ao = mix(0.5, 1, smooth(0, tMax * 0.75, h1));                               // deep = darker
      if (h2 > 0) ao *= 1 - (M.crease ?? 0.35) * (1 - smooth(0, 0.035, h1 - h2)); // groove where two locks meet
    } else h = -0.03 * R; // no lock here: tucked inside the head (no painted scalp / cap strip peeking out)                                                             // tucked inside the head
    ellNormal(H, hp, nn);
    hp.addScaledVector(nn, h);
    pos.setXYZ(i, hp.x, hp.y, hp.z);
    col.push(base.r * ao, base.g * ao, base.b * ao);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  return weldNormals(g);
}

// ── TAILS (pigtails / ponytail): a clay rope hanging from a point on the head ──
// Tube along a Catmull-Rom curve (head-local). Section = T.n strand lobes (|cos| bumps, twisting down the length)
// so it reads as sculpted locks; radius swells from a pinched root (under the tie) to a fat belly, then a soft point.
// The tie is a torus at the root. All vertex-coloured, merged into the hair mesh.
function tailGeometry(T, base) {
  const pts = T.pts.map((q) => new THREE.Vector3(...q));
  const curve = new THREE.CatmullRomCurve3(pts), SEG = 72, RAD = 48;
  const fr = curve.computeFrenetFrames(SEG, false), pos = [], col = [], idx = [], c = new THREE.Vector3();
  const tu = T.tie ? (T.tie.u ?? 0.08) : -1, G = T.gather ?? 0.5;
  // hair fans in from the scalp (rootK) to the pinch under the tie (G), then flares out into the tail
  const gatherAt = (u) => (!T.tie ? 1 : u < tu ? mix(T.rootK ?? 0.95, G, smooth(0, tu, u)) : mix(G, 1, smooth(tu + 0.01, tu + (T.flare ?? 0.22), u)));
  const profAt = (u) => T.r * (0.55 + 0.45 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.15 + u * 1.1)), 0.6)) * Math.pow(Math.max(0, 1 - Math.pow(u, T.tip ?? 3)), 0.55) + 0.003;
  for (let i = 0; i <= SEG; i++) {
    const u = i / SEG; curve.getPointAt(u, c);
    const N = fr.normals[i], B = fr.binormals[i];
    const prof = profAt(u) * gatherAt(u) * (i === 0 || i === SEG ? 0 : Math.sqrt(smooth(0, 0.05, u))); // closed, rounded root (an open end shows the hollow inside)
    for (let j = 0; j <= RAD; j++) {
      const a = (j / RAD) * Math.PI * 2;
      const lobe = Math.abs(Math.cos((T.n ?? 4) * 0.5 * a + (T.twist ?? 1.5) * u * Math.PI));
      const rr = Math.max(prof * (1 - (T.groove ?? 0.14) * (1 - Math.pow(lobe, 0.5))), 0);
      pos.push(c.x + rr * (Math.cos(a) * N.x + Math.sin(a) * B.x), c.y + rr * (Math.cos(a) * N.y + Math.sin(a) * B.y), c.z + rr * (Math.cos(a) * N.z + Math.sin(a) * B.z));
      const ao = mix(0.62, 1, Math.pow(lobe, 0.7));
      col.push(base.r * ao, base.g * ao, base.b * ao);
    }
  }
  for (let i = 0; i < SEG; i++) for (let j = 0; j < RAD; j++) {
    const a = i * (RAD + 1) + j, b = a + RAD + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); // outward-facing (T × radial) — the other order renders inside-out = see-through
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const out = [weldNormals(g)];
  if (T.tie) { // hair tie: a fat torus around the pinched root
    const tg = new THREE.TorusGeometry(profAt(tu) * G * (1 - (T.groove ?? 0.14) * 0.5) + (T.tie.t ?? 0.03) * 0.55, T.tie.t ?? 0.03, 20, 64); tg.deleteAttribute('uv'); // snug on the gathered hair
    const t0 = curve.getTangentAt(tu), p0 = curve.getPointAt(tu);
    tg.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), t0)).setPosition(p0));
    const tc = new THREE.Color(T.tie.color), cc = [];
    for (let i = 0; i < tg.attributes.position.count; i++) cc.push(tc.r, tc.g, tc.b);
    tg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    out.push(tg);
  }
  return out;
}

/** Long loose hair as ONE sheet (M.curtain): a thick wavy slab wrapped round the back of the head, rows = [[y, halfWidth, depth], …] head-local, soft scalloped hem */
function curtainGeometry(K, base) {
  const rows = new THREE.CatmullRomCurve3(K.rows.map((r) => new THREE.Vector3(r[1], r[0], r[2]))), NV = 96, NS = 96, pos = [], col = [], idx = [], q = new THREE.Vector3(), n = K.n ?? 7, W = 2 * NS;
  for (let i = 0; i <= NV; i++) {
    const v = i / NV; rows.getPoint(v, q); const end = Math.sqrt(Math.max(0, 1 - Math.pow(v, 14)));
    for (let j = 0; j < W; j++) { // loop: outer face s -1→1, inner face back
      const out = j < NS, s = out ? -1 + (2 * j) / NS : 1 - (2 * (j - NS)) / NS, th = s * (K.th ?? 1.5), ph = s * n * Math.PI * 0.5 + 0.9 * Math.sin(v * 5 + s * 1.4) + 0.5 * Math.sin(s * 5);
      const strand = Math.pow(Math.abs(Math.cos(ph)), 0.55), t = (K.t ?? 0.13) * Math.sqrt(Math.max(0, 1 - s ** 6)) * end * (out ? mix(0.45, 1, smooth(0, 0.35, v)) * (1 - (K.groove ?? 0.2) * (1 - strand) * smooth(0.1, 0.55, v)) : 0);
      const wv = (K.wave ?? 0.03) * Math.sin(v * 9 + s * 2.2) * smooth(0.3, 0.8, v), hem = (K.hem ?? 0.12) * (strand - 1 - 0.5 * s * s) * smooth(0.6, 1, v);
      pos.push((q.x + wv + t) * Math.sin(th), q.y - hem, (K.z ?? -0.04) - (q.z + wv + t) * Math.cos(th));
      const ao = (out ? mix(1, mix(0.6, 1, strand), smooth(0.05, 0.5, v)) : 0.45); col.push(base.r * ao, base.g * ao, base.b * ao);
    }
  }
  for (let i = 0; i < NV; i++) for (let j = 0; j < W; j++) { const a = i * W + j, b = i * W + ((j + 1) % W), c = a + W, d = b + W; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  { const p = g.attributes.position, m = g.attributes.normal, k = Math.round(NV * 0.4) * W + NS / 2; if (p.getX(k) * m.getX(k) + (p.getZ(k) + 0.04) * m.getZ(k) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); } }
  return g;
}

/** Build the hair mesh for preset P (needs P.hair.mesh). hairMask is passed in from critter.js. */
export function buildHairMesh(P, hairMask, mergeGeometries) {
  const H = P.head, Hr = P.hair, M = Hr.mesh;
  const base = new THREE.Color(Hr.color); // linear (vertex colours are linear)
  const shell = M.mode !== 'locks';
  const geos = shell ? [] : [capGeometry(H, Hr, M, base, hairMask)], petals = [];
  const addLock = (L) => (shell ? petals.push(L) : geos.push(lockGeometry(H, L, base)));
  let k = 0;
  for (const tier of M.tiers) {
    for (let i = 0; i < tier.n; i++) {
      k++;
      const r1 = hash3(k, 7, 3) - 0.5, r2 = hash3(k, 11, 5) - 0.5, r3 = hash3(k, 13, 9) - 0.5;
      const az = (i + 0.5 + tier.az + r1 * M.jitter) / tier.n * Math.PI * 2;
      if (tier.skipFront && Math.abs(wrapA(az)) < tier.skipFront) continue; // receding / bald front: no locks within ±skipFront of the face
      const E = hairlineElev(Hr, az);
      const e0 = tier.from * E, e1 = tier.to * E * (1 + r2 * M.jitter * 0.25);
      const ringC = Math.sin(mix(e0, e1, 0.55)) * 2 * Math.PI * (H.rx + H.rz) * 0.5; // circumference at the lock's middle
      addLock({
        az0: az, az1: az + (M.twist + r3 * 0.2) * (i % 2 ? 1 : -1) * 0.5,
        e0, e1, w: tier.width * ringC / tier.n * 0.5, t: tier.thick, lift: tier.lift, tipLift: tier.tipLift,
        bulge: tier.bulge ?? M.bulge ?? 0, belly: M.belly, edge: M.edge ?? 0.5,
      });
    }
  }
  for (const L of M.extra || []) addLock({ edge: M.edge ?? 0.5, belly: M.belly, ...L });
  let geo = shell ? shellGeometry(H, Hr, M, base, hairMask, petals) : mergeGeometries(geos);
  if (P.hairClamp) { // "hat hair": a hat flattens the shell (not the tails) to just inside its dome; fringe below the brim stays
    const pos = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); if (P.hairClamp(v)) pos.setXYZ(i, v.x, v.y, v.z); }
    geo.computeVertexNormals();
  }
  if (M.curtain) geo = mergeGeometries([geo, curtainGeometry(M.curtain, base)]);
  if (M.tails) geo = mergeGeometries([geo, ...M.tails.flatMap((T) => tailGeometry(T, base))]);
  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: Hr.roughness ?? 0.78, sheen: Hr.sheen ?? 0.35, sheenRoughness: 0.5,
    sheenColor: new THREE.Color(Hr.sheenColor || Hr.color).multiplyScalar(1.6),
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'hair'; mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}
