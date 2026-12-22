// Festive / seasonal outfit pieces for the clay-toy human cast.
//  - fairIsle(): knitted colour-work band (stitch grid: border rows, checker rows, 7×7 snowflakes) for the body + sleeve painters
//  - buildHat(): 'beanie' (ribbed dome + folded ribbed cuff + bumpy pompom) or 'santa' (dome + floppy tapered cone + fluffy trim + pompom)
//  - buildEarmuffs(), buildAntlers(): head-local meshes (add to headPivot like the glasses)
//  - scarfGeometry(): knit ring on the collar + two striped tails down the chest (vertex coloured; skin it to the chest bone)
// All head pieces are vertex-coloured clay with knit ribs/fluff baked into the geometry + colours, so they export to GLB as is.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const lin = (h) => new THREE.Color(h); // linear (vertex colours are linear)

// ── fair-isle colour-work ──
const FLAKE = ['X..X..X', '.X.X.X.', '..XXX..', 'XXX.XXX', '..XXX..', '.X.X.X.', 'X..X..X'];
// rows bottom→top: 0 solid, 2 checker, 4-10 snowflakes (period 10 stitches, small cross between flakes), 12 checker, 14 solid
function fairIsleCell(i, j) {
  if (j === 0 || j === 14) return 2;                       // border rows (colour2)
  if (j === 2 || j === 12) return i % 2 === 0 ? 2 : 0;     // checker rows
  if (j >= 4 && j <= 10) {
    const k = ((i % 10) + 10) % 10, r = j - 4;
    if (k >= 1 && k <= 7) return FLAKE[6 - r][k - 1] === 'X' ? 1 : 0;
    if (r === 3 && (k === 9 || k === 0)) return 1;          // tiny dot between flakes
    return 0;
  }
  return 0;
}
/** colour-work at surface point: u = arc length around (units), v = height above the band bottom (units).
 *  returns [weight, colour] or null. K = { color, color2, cell } */
export function fairIsle(K, u, v) {
  const s = K.cell ?? 0.028, j = Math.floor(v / s);
  if (j < 0 || j > 14) return null;
  const i = Math.floor(u / s), c = fairIsleCell(i, j);
  if (!c) return null;
  const fx = u / s - i - 0.5, fy = v / s - j - 0.5;          // stitch shape: a soft rounded square (reads as a knit "pixel")
  const w = smooth(0.5, 0.36, Math.max(Math.abs(fx), Math.abs(fy) * 0.92));
  return [w, c === 1 ? K.color : (K.color2 ?? K.color)];
}
// u for a garment of radius r at azimuth az (0 = front): a WHOLE number of 10-stitch repeats goes round, a snowflake sits at the front centre.
// Never use az * local radius: the taper then shears the flakes toward the back and they don't meet at the seam.
export const fairIsleU = (K, az, r) => { const s = K.cell ?? 0.028, n = Math.max(1, Math.round((2 * Math.PI * r) / s / 10)) * 10; return ((az / (2 * Math.PI)) * n + 1000 + 4.5) * s; };
export const fairIsleHeight = (K) => 15 * (K.cell ?? 0.028);

// ── shared bits ──
function colorize(g, fn) { // fn(p, n) -> [r,g,b] linear
  const pos = g.attributes.position, nor = g.attributes.normal, col = [], p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { p.fromBufferAttribute(pos, i); n.fromBufferAttribute(nor, i); col.push(...fn(p, n)); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
const shade = (c, k) => [c.r * k, c.g * k, c.b * k];
function clayMat(sheen = 0.5, rough = 0.9) {
  return new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: rough, sheen, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffffff').multiplyScalar(0.35) });
}
function fluffBall(r, c, bump = 0.14, seed = 1) { // bumpy pompom / fur ball
  const g = new THREE.SphereGeometry(r, 48, 32), pos = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const k = Math.sin(9 * v.x + seed) * Math.sin(9 * v.y + 2 * seed) * Math.sin(9 * v.z + 3 * seed) + 0.5 * Math.sin(17 * v.x + 13 * v.y - 5 * v.z + seed);
    pos.setXYZ(i, ...v.multiplyScalar(r * (1 + bump * k)).toArray());
  }
  g.computeVertexNormals(); g.deleteAttribute('uv');
  const C = lin(c);
  return colorize(g, (p) => { const k = 0.82 + 0.18 * smooth(-r, r, p.length() - r * (1 - bump)); return shade(C, k * (0.9 + 0.1 * Math.sign(p.y + r * 0.3))); });
}
// rounded band (capsule cross-section) as a lathe on an ellipse: y0..y1 at radius R (scaled to rx,rz), thickness t
function bandGeometry(rx, rz, y0, y1, t, ribs, C, segs = 128) {
  // simple rounded slab: outer surface bulges by t at the middle, meets radius 1 at top and bottom
  const prof = []; for (let k = 0; k <= 16; k++) { const s = k / 16; prof.push(new THREE.Vector2(1 + t * Math.sin(Math.PI * s) ** 0.5, mix(y0, y1, s))); }
  const g = new THREE.LatheGeometry(prof, segs), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), az = Math.atan2(x, z), rib = 1 + 0.012 * Math.sin(az * ribs);
    pos.setX(i, x * rx * rib); pos.setZ(i, z * rz * rib);
  }
  g.computeVertexNormals(); g.deleteAttribute('uv');
  return colorize(g, (p) => shade(C, 0.86 + 0.14 * Math.sin(Math.atan2(p.x, p.z) * ribs)));
}

// ── hats ──
/** P.hat = { type:'beanie'|'santa', color, cuff, pom, pad, brimY, tilt, z, ribs, flop } — head-local */
export function buildHat(P) {
  const H = P.head, T = P.hat, pad = T.pad ?? 0.16, brimY = T.brimY ?? 0.2;
  const Rx = H.rx + pad, Ry = H.ry + pad * 1.15, Rz = H.rz + pad, C = lin(T.color), ribs = T.ribs ?? 64, gs = [];
  // dome: ellipsoid cap above brimY, knit ribs as a small radial ripple + rib shading
  const th = Math.acos(Math.max(-0.95, Math.min(0.95, brimY / Ry)));
  const dome = new THREE.SphereGeometry(1, 128, 48, 0, Math.PI * 2, 0, th), dp = dome.attributes.position;
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i), y = dp.getY(i), z = dp.getZ(i), az = Math.atan2(x, z);
    const rib = T.type === 'santa' ? 1 : 1 + 0.01 * Math.sin(az * ribs) * smooth(0.98, 0.6, y);
    dp.setXYZ(i, x * Rx * rib, y * Ry, z * Rz * rib);
  }
  dome.computeVertexNormals(); dome.deleteAttribute('uv');
  gs.push(colorize(dome, (p) => shade(C, T.type === 'santa' ? 0.96 : 0.88 + 0.12 * Math.sin(Math.atan2(p.x, p.z) * ribs))));
  let top = new THREE.Vector3(0, Ry * 1.0, 0);
  const at = (y) => Math.sqrt(Math.max(0.2, 1 - (y / Ry) ** 2));      // dome radius factor at height y (cuff hugs the dome, no bowl flare)
  if (T.type === 'santa') { // floppy cone: tube from the crown, bends back and flops to one side; radius tapers to a point
    const fl = T.flop ?? 1;
    const curve = new THREE.CatmullRomCurve3([[0, Ry * 0.55, -0.02], [0, Ry * 1.05, -0.12], [0.12 * fl, Ry * 1.32, -0.32], [0.42 * fl, Ry * 1.25, -0.5], [0.62 * fl, Ry * 0.92, -0.52]].map((a) => new THREE.Vector3(...a)));
    const SEG = 64, RS = 32, R0 = Math.min(Rx, Rz) * 0.78, tg = new THREE.TubeGeometry(curve, SEG, 1, RS, false), tp = tg.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let k = 0; k < tp.count; k++) {
      const i = Math.floor(k / (RS + 1)), u = i / SEG; curve.getPointAt(u, c);
      v.fromBufferAttribute(tp, k).sub(c).multiplyScalar(R0 * Math.pow(1 - u, 1.15) + 0.015);
      tp.setXYZ(k, c.x + v.x, c.y + v.y, c.z + v.z);
    }
    tg.computeVertexNormals(); tg.deleteAttribute('uv'); gs.push(colorize(tg, () => shade(C, 0.95)));
    top = curve.getPointAt(1);
    // fluffy fur trim
    const trim = bandGeometry(Rx * at(brimY + 0.03) + 0.01, Rz * at(brimY + 0.03) + 0.01, brimY - 0.06, brimY + 0.11, 0.09, 0, lin(T.cuff ?? '#f3ece0'));
    const tpp = trim.attributes.position, vv = new THREE.Vector3();
    for (let i = 0; i < tpp.count; i++) { vv.fromBufferAttribute(tpp, i); const az = Math.atan2(vv.x, vv.z), k = 1 + 0.025 * Math.sin(az * 23 + vv.y * 40) * Math.sin(az * 11); tpp.setX(i, vv.x * k); tpp.setZ(i, vv.z * k); }
    trim.computeVertexNormals(); gs.push(trim);
    const pom = fluffBall(T.pomR ?? 0.13, T.pom ?? T.cuff ?? '#f3ece0', 0.12, 2); pom.translate(top.x, top.y, top.z); gs.push(pom);
  } else { // beanie: folded ribbed cuff + pompom on top
    const cy = brimY + (T.cuffH ?? 0.17) * 0.4;
    gs.push(bandGeometry(Rx * at(cy) + 0.008, Rz * at(cy) + 0.008, brimY - 0.05, brimY + (T.cuffH ?? 0.17), T.cuffT ?? 0.06, ribs * 1.2, lin(T.cuff ?? T.color)));
    if (T.pom) { const pom = fluffBall(T.pomR ?? 0.15, T.pom, 0.13, 1); pom.translate(0, Ry * 0.98 + (T.pomR ?? 0.15) * 0.75, 0); gs.push(pom); }
  }
  const m = new THREE.Mesh(mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g))), clayMat(0.5));
  m.position.set(0, T.y ?? 0, T.z ?? -0.02); m.rotation.x = -(T.tilt ?? 0.18); m.rotation.z = T.roll ?? 0;
  m.userData.ellipsoid = { Rx, Ry, Rz, brimY }; m.name = 'hat'; m.castShadow = true; return m;
}

/** P.earmuffs = { color, band, pad, y } */
export function buildEarmuffs(P, hair) {
  const H = P.head, E = P.earmuffs, pad = E.pad ?? 0.12, gs = [], y = E.y ?? -0.04;
  const band = new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, k) => { const a = Math.PI * (k / 16); return new THREE.Vector3(Math.cos(a) * (H.rx + pad), y + Math.sin(a) * (H.ry + (E.top ?? pad * 1.05) - y), -0.04); }));
  let tr = 0.035;
  if (E.fit && hair) { // band lies ON the hair: outermost hair point per angle in the band's plane, bridged over the gaps between locks
    const N = 48, R = new Array(N + 1).fill(0), pos = hair.geometry.attributes.position; tr = E.bandR ?? 0.04;
    for (let i = 0; i < pos.count; i++) { if (Math.abs(pos.getZ(i) + 0.04) > 0.1) continue; const x = pos.getX(i), yy = pos.getY(i) - y, a = Math.atan2(yy, x); if (a < 0) continue; const k = Math.round((a / Math.PI) * N); R[k] = Math.max(R[k], Math.hypot(x, yy)); }
    const at = (A, k) => A[Math.min(N, Math.max(0, k))], M = R.map((_, k) => Math.max(...[-3, -2, -1, 0, 1, 2, 3].map((d) => at(R, k + d)))), Q = M.map((_, k) => Math.max(M[k], [-3, -2, -1, 0, 1, 2, 3].reduce((s, d) => s + at(M, k + d), 0) / 7));
    band.points = Q.map((r, k) => { const a = (k / N) * Math.PI, e = r + tr * 0.35; return new THREE.Vector3(k === 0 || k === N ? Math.cos(a) * (H.rx + pad) : Math.cos(a) * Math.max(e, 0.01), y + Math.sin(a) * e, -0.04); });
  }
  const bg = new THREE.TubeGeometry(band, 96, tr, 16, false); if (E.fit) { bg.translate(0, 0, 0.04); bg.scale(1, 1, 1.9); bg.translate(0, 0, -0.04); bg.computeVertexNormals(); } bg.deleteAttribute('uv'); gs.push(colorize(bg, () => shade(lin(E.band ?? '#2b2523'), 1)));
  for (const s of [-1, 1]) { const m = fluffBall(E.r ?? 0.17, E.color, 0.07, s + 3); m.scale(E.fur ? 0.75 : 0.62, 1, 0.95); m.translate(s * (H.rx + pad * 0.8 + 0.02), y, -0.04); gs.push(m);
    if (E.fur) { // furry: soft pointed tufts all over the muff, combed a little downward (E.fur = tuft length)
      const R = E.r ?? 0.17, N = E.tufts ?? 420, up = new THREE.Vector3(0, 1, 0), C = lin(E.color);
      for (let i = 0; i < N; i++) { const h = 1 - 2 * (i + 0.5) / N, a = i * 2.39996, q = Math.sqrt(1 - h * h), n = new THREE.Vector3(q * Math.cos(a), h, q * Math.sin(a)), j = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1; if (s * n.x < 0.05) continue; // nothing on the hair side
        const L = E.fur * (0.75 + 0.5 * j), t = new THREE.ConeGeometry(R * 0.24, L, 6, 1, true); t.deleteAttribute('uv'); t.translate(0, L * 0.4, 0); t.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, n.clone().add(new THREE.Vector3((j - 0.5) * 0.5, -0.45, (j * 7 % 1 - 0.5) * 0.5)).normalize()));
        t.translate(s * (H.rx + pad * 0.8 + 0.02) + n.x * R * 0.72, y + n.y * R * 0.97, -0.04 + n.z * R * 0.92); gs.push(colorize(t, () => shade(C, 0.88 + 0.16 * j))); } } } // muffs sit OUTSIDE the hair volume (pad)
  const mesh = new THREE.Mesh(mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g))), clayMat(0.6));
  mesh.name = 'earmuffs'; mesh.castShadow = true; return mesh;
}

/** P.antlers = { color, band, pad, bells } — reindeer headband */
export function buildAntlers(P) {
  const H = P.head, A = P.antlers, pad = A.pad ?? 0.14, gs = [], C = lin(A.color ?? '#7a5236');
  const R = (a) => new THREE.Vector3(Math.cos(a) * (H.rx + pad * 0.6), 0.02 + Math.sin(a) * (H.ry + pad), 0.0);
  const bg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, k) => R(Math.PI * (k / 16)))), 64, 0.03, 10, false); bg.deleteAttribute('uv');
  gs.push(colorize(bg, () => shade(lin(A.band ?? '#5e1f2b'), 1)));
  const tube = (pts, r0, r1) => {
    const cv = new THREE.CatmullRomCurve3(pts.map((a) => new THREE.Vector3(...a))), SEG = 24, RS = 12, g = new THREE.TubeGeometry(cv, SEG, 1, RS, false), p = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let k = 0; k < p.count; k++) { const u = Math.floor(k / (RS + 1)) / SEG; cv.getPointAt(u, c); v.fromBufferAttribute(p, k).sub(c).multiplyScalar(mix(r0, r1, u)); p.setXYZ(k, c.x + v.x, c.y + v.y, c.z + v.z); }
    g.computeVertexNormals(); g.deleteAttribute('uv'); gs.push(colorize(g, () => shade(C, 1)));
    const tip = new THREE.SphereGeometry(r1, 12, 8); tip.translate(...cv.getPointAt(1).toArray()); tip.deleteAttribute('uv'); gs.push(colorize(tip, () => shade(C, 1)));
  };
  for (const s of [-1, 1]) {
    const b = R(Math.PI / 2 - s * 0.62), x = b.x, y = b.y;
    tube([[x, y - 0.03, 0], [x + s * 0.05, y + 0.18, 0], [x + s * 0.16, y + 0.36, -0.02], [x + s * 0.2, y + 0.52, -0.02]], 0.05, 0.03);     // main beam
    tube([[x + s * 0.06, y + 0.2, 0], [x - s * 0.04, y + 0.32, 0.01], [x - s * 0.06, y + 0.42, 0.01]], 0.03, 0.022);                        // inner tine
    tube([[x + s * 0.15, y + 0.34, -0.02], [x + s * 0.27, y + 0.38, -0.02], [x + s * 0.33, y + 0.45, -0.02]], 0.028, 0.02);                 // outer tine
    if (A.bells) { const bl = fluffBall(0.045, A.bells, 0.02, s); bl.translate(x + s * 0.02, y + 0.02, 0.05); gs.push(bl); }
  }
  const m = new THREE.Mesh(mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g))), clayMat(0.3, 0.75));
  m.name = 'antlers'; m.castShadow = true; return m;
}

// ── scarf ──
/** P.scarf = { color, stripe, y, a, b, tailX, len, len2 } ; frontZ(y) = front surface z of the sweater at height y */
export function scarfGeometry(P, radiusAt, frontZ) {
  const S = P.scarf, B = P.body, y0 = S.y ?? (B.crew ? B.crew.y + 0.03 : B.collarY), gs = [];
  const C = lin(S.color), C2 = lin(S.stripe ?? '#f3ece0');
  const r0 = radiusAt(y0) + 0.07, a = S.a ?? 0.1, b = S.b ?? 0.1, zs = B.zScale;
  // loop(s): chunky knit wraps resting on the collar; cross-section = flattened ellipse (a thick, b tall), knit ribs across.
  // Winding (p0, p1, p0+1): faces point OUT — the other order is inside-out = see-through (only the far inner wall shows).
  const loop = (yc, r, a, b, phase, k0) => {
    const US = 128, VS = 24, pos = [], col = [], idx = [];
    for (let i = 0; i <= US; i++) {
      const t = (i / US) * Math.PI * 2, cx = Math.sin(t) * r, cz = Math.cos(t) * r * zs * 1.06, nx = Math.sin(t), nz = Math.cos(t);
      const tw = 0.025 * Math.sin(t + phase);                                     // wraps tilt a little = wound, not stacked rings
      for (let j = 0; j <= VS; j++) {
        const v = (j / VS) * Math.PI * 2, bulge = 1 + 0.07 * Math.sin(t * 6 + phase);
        const ox = Math.cos(v) * a * bulge, oy = Math.sin(v) * b * bulge;
        pos.push(cx + nx * ox, yc + tw + oy, cz + nz * ox);
        col.push(...shade(C, k0 * (0.88 + 0.12 * Math.sin(t * 90) * (Math.cos(v) > 0 ? 1 : 0.5))));
      }
    }
    for (let i = 0; i < US; i++) for (let j = 0; j < VS; j++) { const p0 = i * (VS + 1) + j, p1 = p0 + VS + 1; idx.push(p0, p1, p0 + 1, p0 + 1, p1, p1 + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    gs.push(g);
  };
  loop(y0 - 0.02, r0, a, b, 0, 0.92);                    // lower wrap, on the collar
  loop(y0 + b * 1.1, r0 - a * 0.35, a * 0.95, b * 0.9, 2.1, 1); // upper wrap, a bit tighter, tucks under the chin
  // tails: flat knit strips hanging down the front, following the sweater surface, stripes + fringe near the end
  const tail = (x0, len, w, dz, swing) => {
    const N = 48, M = 12, tp = [], tc = [], ti = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, y = y0 - 0.02 - u * len, x = x0 + swing * u * u, z = frontZ(y, x) + 0.035 + (S.off ?? 0) + dz + 0.03 * Math.sin(u * 3);
      const stripe = u > 0.72 && ((u * len / 0.05) | 0) % 2 === 0 && u < 0.92;
      for (let j = 0; j <= M; j++) {
        const v = (j / M) * Math.PI * 2, ox = Math.cos(v) * w * 0.5, oz = Math.sin(v) * 0.022;
        tp.push(x + ox, y, z + oz);
        const k = 0.9 + 0.1 * Math.sin((x + ox) * 220);
        tc.push(...shade(stripe ? C2 : C, k));
      }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p0 = i * (M + 1) + j, p1 = p0 + M + 1; ti.push(p0, p1, p0 + 1, p0 + 1, p1, p1 + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3)); g.setIndex(ti); g.computeVertexNormals();
    gs.push(g);
    // fringe: short tassels below the end
    const yE = y0 - 0.02 - len, xE = x0 + swing, zE = frontZ(yE, xE) + 0.035 + (S.off ?? 0) + dz;
    for (let k = 0; k < 5; k++) { const fx = xE + (k / 4 - 0.5) * w * 0.85, f = new THREE.CapsuleGeometry(0.011, 0.06, 4, 8); f.translate(fx, yE - 0.04, zE); f.deleteAttribute('uv'); gs.push(colorize(f, () => shade(C, 0.95))); }
  };
  tail(S.tailX ?? 0.16, S.len ?? 0.78, S.w ?? 0.2, 0.0, 0.03);
  tail((S.tailX ?? 0.16) + 0.12, (S.len2 ?? 0.58), S.w ?? 0.2, 0.035, 0.07);
  // knot: a fat bump where the tails leave the loop
  const knot = new THREE.SphereGeometry(0.11, 24, 16); knot.scale(1.1, 0.9, 0.7); knot.translate((S.tailX ?? 0.17) + 0.05, y0 - 0.03, frontZ(y0 - 0.03, 0.2) + 0.07); knot.deleteAttribute('uv');
  gs.push(colorize(knot, (p, n) => shade(C, 0.95)));
  return mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g)));
}
export const festiveMaterial = clayMat;
