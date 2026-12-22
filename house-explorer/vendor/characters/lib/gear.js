// Story wardrobe for the "Hárman a házban" family (lib/harman.js) — reusable on any human preset.
// Head-local meshes (ride the head): noseClay, fedora, curlers, headlamp / goggles, binoculars at the eyes.
// Root-space garments (skinned to chest / hips): courier vest, coat collar + lapels, shawl collar, belt, buttons, binoculars on a strap.
// Hand props: phone, blueprint, notebook, gingerbread. All declarative: P.<piece> = { … }.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { smooth, mix, hex, mixRGB, weldNormals } from './bake.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { headPoint } from './hair.js';
import { solveGrip, gripMatrix } from './grip.js';

const V3 = (a) => new THREE.Vector3(...a);
const lin = (c) => new THREE.Color(c);
const paint = (g, fn) => { // fn(p) -> THREE.Color * k ; also normalises attributes so pieces can be merged
  if (g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { const [c, k] = fn(p.fromBufferAttribute(pos, i)); col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
};
const flat = (g, c, k = 1) => { const C = lin(c); return paint(g, () => [C, k]); };
const put = (g, pos, rot) => { if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot))); g.translate(...pos); return g; };
export const gearMat = (o = {}) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.85, sheen: 0.3, sheenRoughness: 0.6, sheenColor: new THREE.Color('#777777'), ...o });
const mesh = (gs, mat, name) => { const m = new THREE.Mesh(mergeGeometries(gs), mat); m.name = name; m.castShadow = m.receiveShadow = true; return m; };

// grid of rings -> geometry that always faces OUT (signed volume decides the winding: no inside-out / see-through tubes)
function rings(R) {
  const n = R.length, m = R[0].length, pos = [], ix = [];
  for (const r of R) for (const p of r) pos.push(p.x, p.y, p.z);
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; ix.push(a, c, b, b, c, d); }
  const c0 = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let vol = 0;
  for (const r of R) for (const p of r) c0.add(p); c0.multiplyScalar(1 / (n * m));
  const at = (o, i) => o.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).sub(c0);
  for (let t = 0; t < ix.length; t += 3) vol += at(a, ix[t]).dot(at(b, ix[t + 1]).cross(at(c, ix[t + 2])));
  if (vol < 0) for (let t = 0; t < ix.length; t += 3) [ix[t + 1], ix[t + 2]] = [ix[t + 2], ix[t + 1]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/** flat clay strip: pts = [{p, n, w}] (centre, outward normal, half width), t = half thickness; ends round off */
function strip(pts, t, N = 60, closed = false) { // closed: a full loop (belt, strap) — ends meet at full width instead of rounding off
  const cv = new THREE.CatmullRomCurve3(pts.map((q) => q.p)), R = [], T = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const u = i / N, f = u * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(f)), fr = f - k;
    const c = cv.getPoint(u); cv.getTangent(u, T); n.lerpVectors(pts[k].n, pts[k + 1].n, fr).addScaledVector(T, -n.dot(T)).normalize();
    const S = new THREE.Vector3().crossVectors(T, n).normalize(), e = closed ? 1 : Math.sqrt(Math.min(1, Math.min(u, 1 - u) / 0.04)), w = mix(pts[k].w, pts[k + 1].w, fr) * e + 0.0005, ring = [];
    for (let j = 0; j < 20; j++) { const a = (j / 20) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a); // superellipse section = a slab with soft edges
      ring.push(c.clone().addScaledVector(S, w * Math.sign(cs) * Math.sqrt(Math.abs(cs))).addScaledVector(n, (t * e + 0.0005) * Math.sign(sn) * Math.sqrt(Math.abs(sn)))); }
    R.push(ring);
  }
  return rings(R);
}
const lerpPts = (list, k) => { const o = []; for (let i = 0; i < list.length - 1; i++) for (let j = 0; j < k; j++) o.push(list[i].map((v, c) => mix(v, list[i + 1][c], j / k))); o.push(list[list.length - 1]); return o; };

// ── HEAD ───────────────────────────────────────────────────────────────────
const frontZ = (H, x, y) => H.rz * Math.sqrt(Math.max(0.05, 1 - (x / H.rx) ** 2 - (y / H.ry) ** 2));
/** P.noseClay = { y, r, len, h, droop, color }  — the family's trademark: everyone has a differently shaped clay nose */
function noseClay(P) {
  const N = P.noseClay, H = P.head, r = N.r ?? 0.06, L = N.len ?? r * 1.2, y = N.y ?? -0.16, g = new THREE.SphereGeometry(1, 40, 28), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i), u = Math.max(0, z), k = 1 - (N.point ?? 0) * u; // point: narrows toward the tip
    pos.setXYZ(i, pos.getX(i) * r * k, pos.getY(i) * r * (N.h ?? 0.9) * k - (N.droop ?? 0) * u * u, z * L);
  }
  g.computeVertexNormals(); g.translate(0, y, frontZ(H, 0, y) + r * 0.05);
  const a = lin(P.colors.fur), b = lin(N.color ?? P.colors.fur), z0 = frontZ(H, 0, y), m = new THREE.Color();
  return mesh([paint(g, (p) => [m.lerpColors(a, b, smooth(z0, z0 + L * 0.8, p.z)), 1])], gearMat({ roughness: 0.8 }), 'nose');
}
/** P.hat = { type:'fedora', color, band, pad, brimY, brim, crown, tilt } — sets userData.ellipsoid for the hat-hair clamp */
export function buildFedora(P) {
  const H = P.head, T = P.hat, pad = T.pad ?? 0.13, by = T.brimY ?? 0.2, Rx = H.rx + pad, Rz = H.rz + pad, hC = T.crown ?? 0.72, br = T.brim ?? 0.42, R = [];
  const ringAt = (k, y, f) => { const ring = []; for (let j = 0; j < 96; j++) { const a = (j / 96) * Math.PI * 2, sx = Math.sin(a), cz = Math.cos(a); ring.push(f ? f(sx, cz, k, y) : new THREE.Vector3(sx * Rx * k, y, cz * Rz * k)); } return ring; };
  // brim top (outer → inner), rolled at the sides, snapped down in front; then the crown with a centre dent and front pinch
  const brim = (o) => (sx, cz, k) => { const e = (k - 1) / br; return new THREE.Vector3(sx * Rx * k, by + o + 0.16 * e * e * sx * sx - (cz > 0 ? 0.13 : 0.03) * e * e * cz * cz, cz * Rz * k); };
  R.push(ringAt(0.9, by, brim(-0.03)));
  for (let i = 0; i <= 10; i++) R.push(ringAt(1 + br * (i / 10), by, brim(-0.03)));
  R.push(ringAt(1 + br * 1.02, by, brim(0)));
  for (let i = 10; i >= 0; i--) R.push(ringAt(1 + br * (i / 10), by, brim(0.03)));
  const crown = (sx, cz, k, y) => {
    const t = (y - by) / hC, x = sx * Rx * k, z = cz * Rz * k, pinch = 1 - 0.2 * smooth(0.35, 1, t) * smooth(0.1, 0.9, cz);
    const dent = 0.2 * smooth(0.75, 1, t) * Math.exp(-((x / 0.15) ** 2)) * (1 - 0.35 * smooth(0, -0.6, z));
    return new THREE.Vector3(x * pinch, y - dent + 0.05 * smooth(0.6, 1, t) * cz, z);
  };
  for (let i = 0; i <= 16; i++) R.push(ringAt(mix(1, 0.86, i / 16), by + 0.03 + (hC - 0.12) * (i / 16), crown));
  for (let i = 1; i <= 14; i++) { const a = (i / 14) * Math.PI / 2; R.push(ringAt(0.86 * mix(0.72 + 0.28 * Math.cos(a), Math.cos(a), i / 14) + 0.001, by + hC - 0.09 + 0.12 * Math.sin(a), crown)); }
  const C = lin(T.color), g = paint(rings(R), (p) => [C, 0.92 + 0.12 * smooth(by, by + hC, p.y)]);
  const bandR = []; for (const [k, y] of [[0.98, 0.03], [1.035, 0.035], [1.03, 0.18], [0.97, 0.185]]) bandR.push(ringAt(k * mix(1, 0.965, y / 0.2), by + y));
  const m = mesh([g, flat(rings(bandR), T.band ?? '#5e1f2b')], gearMat({ roughness: 0.9, side: THREE.DoubleSide }), 'hat');
  m.position.set(0, T.y ?? 0, T.z ?? -0.02); m.rotation.x = -(T.tilt ?? 0.1); m.rotation.z = T.roll ?? 0;
  m.userData.ellipsoid = { Rx: Rx * 0.98, Ry: H.ry + 0.16, Rz: Rz * 0.98, brimY: by }; return m;
}
/** P.curlers = { color, hair, r, len, lift, list:[[az, elev, roll], …] } : hair rolled on plastic curlers */
function curlers(P) {
  const K = P.curlers, H = P.head, gs = [], r = K.r ?? 0.125, len = K.len ?? 0.4, d = new THREE.Vector3(), h = new THREE.Vector3();
  const list = K.list ?? [[0, 0.62, 0], [0, 0.12, 0], [Math.PI, 0.42, 0], [Math.PI, 0.92, 0], [Math.PI, 1.4, 0], [1.25, 0.78, 0], [-1.25, 0.78, 0], [1.55, 1.3, 0], [-1.55, 1.3, 0], [2.4, 1.05, 0], [-2.4, 1.05, 0]];
  const hc = lin(K.hair ?? P.hair.color), cc = lin(K.color ?? '#6fb3a8');
  for (const [az, el, roll] of list) {
    headPoint(H, d.set(Math.sin(el) * Math.sin(az), Math.cos(el), Math.sin(el) * Math.cos(az)), h);
    const n = new THREE.Vector3(h.x / H.rx ** 2, h.y / H.ry ** 2, h.z / H.rz ** 2).normalize();
    const X = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az)), Z = new THREE.Vector3().crossVectors(X, n).normalize(); X.crossVectors(n, Z).normalize();
    const M = new THREE.Matrix4().makeBasis(X, n, Z).multiply(new THREE.Matrix4().makeRotationY(roll)).setPosition(h.clone().addScaledVector(n, K.lift ?? 0.2));
    // hair roll: fat, slightly barrelled, with wound grooves
    const roll_ = new THREE.LatheGeometry(Array.from({ length: 33 }, (_, i) => { const t = i / 32 * 2 - 1; return new THREE.Vector2(i === 0 || i === 32 ? r * 0.7 : r * (1.02 - 0.12 * t ** 4 + 0.018 * Math.cos(t * 24)), t * len * 0.36); }), 40);
    roll_.rotateZ(Math.PI / 2); roll_.applyMatrix4(M); gs.push(paint(roll_, () => [hc, 1]));
    for (const s of [-1, 1]) { // the curler's plastic rims poke out at both ends
      const c = new THREE.TorusGeometry(r * 0.72, r * 0.2, 12, 32); c.rotateY(Math.PI / 2); c.translate(s * len * 0.41, 0, 0); c.applyMatrix4(M); gs.push(paint(c, () => [cc, 1]));
      const q = new THREE.CylinderGeometry(r * 0.7, r * 0.7, len * 0.09, 32, 1); q.rotateZ(Math.PI / 2); q.translate(s * len * 0.37, 0, 0); q.applyMatrix4(M); gs.push(paint(q, () => [cc, 0.45]));
    }
  }
  return mesh(gs, gearMat({ roughness: 0.7, side: THREE.DoubleSide }), 'curlers');
}
// elastic strap round the head (headlamp / ski goggles): flattened band on the ellipsoid
function strapGeo(H, pad, y, tilt, hw, color) {
  const pts = Array.from({ length: 73 }, (_, i) => { const a = (i / 72) * Math.PI * 2 + Math.PI, yy = y + tilt * Math.cos(a), k = Math.sqrt(Math.max(0.1, 1 - (yy / (H.ry + pad)) ** 2)); return { p: new THREE.Vector3(Math.sin(a) * (H.rx + pad) * k, yy, Math.cos(a) * (H.rz + pad) * k), n: V3([Math.sin(a), 0.25, Math.cos(a)]).normalize(), w: hw }; });
  return flat(strip(pts, 0.014, 144, true), color);
}
const strapFront = (H, pad, y, tilt) => { const yy = y + tilt; return [yy, (H.rz + pad) * Math.sqrt(Math.max(0.1, 1 - (yy / (H.ry + pad)) ** 2))]; };
/** P.headlamp = { color, strap, pad, y, tilt, on } */
function headlamp(P) {
  const L = P.headlamp, H = P.head, pad = L.pad ?? 0.16, [y, z] = strapFront(H, pad, L.y ?? 0.2, L.tilt ?? 0.08), g = new THREE.Group(); g.name = 'headlamp';
  const box = new THREE.CapsuleGeometry(0.085, 0.13, 8, 24); box.rotateZ(Math.PI / 2); box.scale(1, 1, 0.6);
  const bez = new THREE.CylinderGeometry(0.1, 0.085, 0.09, 40); bez.rotateX(Math.PI / 2);
  g.add(mesh([strapGeo(H, pad, L.y ?? 0.2, L.tilt ?? 0.08, 0.045, L.strap ?? '#2b2f36'), flat(put(box, [0, y, z + 0.035]), L.color ?? '#d9542b'), flat(put(bez, [0, y, z + 0.1]), '#24262b')], gearMat({ roughness: 0.55 }), 'headlampBody'));
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.083, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#fff3cf', emissive: '#ffd98a', emissiveIntensity: L.on === false ? 0 : 1.6, roughness: 0.2 }));
  lens.rotation.x = Math.PI / 2; lens.scale.y = 0.35; lens.position.set(0, y, z + 0.143); lens.name = 'headlampLens'; g.add(lens); return g;
}
/** P.goggles = { frame, lens, strap, pad, y, tilt } : ski goggles pushed up on the forehead / hat */
function goggles(P) {
  const G = P.goggles, H = P.head, pad = G.pad ?? 0.2, y0 = G.y ?? 0.34, g = new THREE.Group(); g.name = 'goggles';
  const shell = (s, off) => { const R = []; for (let i = 0; i <= 10; i++) { const u = i / 10, k = Math.sqrt(Math.max(0, 1 - u ** 4)) + 1e-3, ring = []; // curved oval pad that wraps the ellipsoid
    for (let j = 0; j < 64; j++) { const t = (j / 64) * Math.PI * 2, az = 0.6 * s * k * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.7, yy = y0 + 0.155 * s * k * Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.7, q = Math.sqrt(Math.max(0.05, 1 - (yy / (H.ry + pad)) ** 2)), e = off * u;
      ring.push(new THREE.Vector3(Math.sin(az) * ((H.rx + pad) * q + e), yy, Math.cos(az) * ((H.rz + pad) * q + e))); } R.push(ring); } return rings(R); };
  g.add(mesh([strapGeo(H, pad, y0, 0, 0.05, G.strap ?? '#1c2742'), flat(shell(1, 0.09), G.frame ?? '#ecdcc8')], gearMat({ roughness: 0.6 }), 'gogglesFrame'));
  const l = new THREE.Mesh(shell(0.82, 0.115), new THREE.MeshPhysicalMaterial({ color: G.lens ?? '#d9822b', roughness: 0.12, clearcoat: 1, metalness: 0.35 })); l.name = 'gogglesLens'; g.add(l); return g;
}

// binoculars, local: barrels along +z (objective end), eyepieces at z=0, centred on x=0
function binocularGeo(B) {
  const k = B.size ?? 1, gs = [], c = B.color ?? '#4a5234';
  for (const s of [-1, 1]) {
    const pr = [[0.001, 0], [0.05, 0], [0.062, 0.02], [0.062, 0.07], [0.052, 0.085], [0.075, 0.13], [0.1, 0.22], [0.1, 0.34], [0.112, 0.35], [0.112, 0.4], [0.095, 0.4], [0.09, 0.385], [0.001, 0.38]].map(([r, z]) => new THREE.Vector2(r, z));
    const b = new THREE.LatheGeometry(pr, 40); b.rotateX(Math.PI / 2); b.translate(s * 0.125, 0, 0);
    const C = lin(c), D = lin('#1d1e1c'), G = lin('#7fa6c9');
    gs.push(paint(b, (p) => { const r = Math.hypot(p.x - s * 0.125, p.y); return p.z > 0.375 && r < 0.092 ? [G, 1] : p.z < 0.084 || p.z > 0.345 ? [D, 1] : [C, 1]; }));
  }
  const br = new THREE.CapsuleGeometry(0.035, 0.16, 8, 20); br.rotateX(Math.PI / 2); br.translate(0, 0.01, 0.19); gs.push(flat(br, '#1d1e1c'));
  const w = new THREE.CylinderGeometry(0.03, 0.03, 0.05, 24); w.rotateX(Math.PI / 2); w.translate(0, 0.045, 0.1); gs.push(flat(w, '#8a8f7a'));
  for (const g of gs) g.scale(k, k, k); return gs;
}

/** elastic strap squashes the hair under it: returns a hairClamp (see critter.js) for headlamp / goggles straps */
export function strapClamp(P, S) {
  const H = P.head, pad = S.pad ?? 0.16, y0 = S.y ?? 0.2, tl = S.tilt ?? 0.08;
  return (v) => {
    const a = Math.atan2(v.x, v.z), d = Math.abs(v.y - (y0 + tl * Math.cos(a))), w = smooth(0.17, 0.06, d); if (w <= 0) return false;
    const s = Math.hypot(v.x / (H.rx + pad), v.y / (H.ry + pad), v.z / (H.rz + pad)), lim = 0.985; if (s <= lim) return false;
    v.multiplyScalar(mix(1, lim / s, w)); return true; };
}
/** P.headphones = { color, cushion, pad, y, r } : over-ear headphones, band just in front of the crown, cups outside the hair */
function headphones(P) {
  const E = P.headphones, H = P.head, pad = E.pad ?? 0.2, y = E.y ?? -0.02, r = E.r ?? 0.17, gs = [];
  const pts = Array.from({ length: 33 }, (_, k) => { const a = Math.PI * (k / 32); return { p: new THREE.Vector3(Math.cos(a) * (H.rx + pad), y + Math.sin(a) * (H.ry + (E.top ?? pad) - y), 0.03), n: new THREE.Vector3(Math.cos(a), Math.sin(a), 0), w: 0.055 }; });
  gs.push(flat(strip(pts, 0.024, 90), E.color), flat(strip(pts.slice(7, 26).map((q) => ({ p: q.p.clone().addScaledVector(q.n, -0.03), n: q.n, w: 0.045 })), 0.02, 60), E.cushion ?? '#2b2f36'));
  for (const s of [-1, 1]) {
    const cup = (R, t, x, c) => { const g = new THREE.SphereGeometry(1, 40, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, Math.sign(p.getX(i)) * Math.abs(p.getX(i)) ** 0.45); g.scale(t, R, R * 0.92); g.computeVertexNormals(); g.translate(s * x, y, 0.03); gs.push(flat(g, c)); };
    cup(r, 0.05, H.rx + pad - 0.045, E.cushion ?? '#2b2f36'); cup(r * 0.93, 0.05, H.rx + pad + 0.035, E.color); cup(r * 0.5, 0.02, H.rx + pad + 0.085, E.cushion ?? '#2b2f36');
  }
  return mesh(gs, gearMat({ roughness: 0.45, clearcoat: 0.4 }), 'headphones');
}
/** every head piece for P, head-local */
export function buildHeadGear(P) {
  const out = [];
  if (P.noseClay) out.push(noseClay(P));
  if (P.curlers) out.push(curlers(P));
  if (P.headlamp && P.headlamp.enabled !== false) out.push(headlamp(P));
  if (P.goggles) out.push(goggles(P));
  if (P.headphones) out.push(headphones(P));
  if (P.binoculars && P.binoculars.at === 'eyes') { const m = mesh(binocularGeo(P.binoculars), gearMat({ roughness: 0.6 }), 'binoculars'); m.position.set(0, P.face.eyeY ?? 0, frontZ(P.head, 0.125, P.face.eyeY ?? 0) + (P.binoculars.z ?? 0.02)); out.push(m); }
  return out;
}

// ── BODY ───────────────────────────────────────────────────────────────────
/** garments: returns [{ geo, name, mat | painter+size, bone:'chest'|'hips'|'torso' }]; S = { r(y), zf(y) } = torso surface */
export function buildBodyGear(P, S) {
  const B = P.body, out = [], pt = (az, y, off = 0) => new THREE.Vector3(Math.sin(az) * (S.r(y) + off), y, Math.cos(az) * (S.r(y) + off) * S.zf(y)); // off grows with the ellipse
  const nr = (az, y) => { const e = 0.02, a = pt(az, y - e), b = pt(az, y + e), T = b.sub(a), X = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az) * S.zf(y)); return X.cross(T).normalize().multiplyScalar(-1).multiplyScalar(-1); };
  const outward = (az, y) => { const n = nr(az, y), o = new THREE.Vector3(Math.sin(az), 0.2, Math.cos(az)); return n.dot(o) < 0 ? n.negate() : n; };
  const surf = (az, y, w, off) => { const n = outward(az, y); return { p: pt(az, y).addScaledVector(n, off), n, w }; };

  if (P.vest) { // courier vest: open-armed shell over the sweater, V neck, reflective bands, lettering on the back
    const V = P.vest, y0 = V.y0 ?? B.beltY + 0.12, y1 = V.y1 ?? B.crew.y - 0.03, off = V.off ?? 0.035, NA = 192, NY = 72, pos = [], uv = [], ix = [];
    const topAt = (az) => { const a = Math.abs(Math.atan2(Math.sin(az), Math.cos(az))); return y1 - (V.vDepth ?? 0.42) * (y1 - y0) * Math.pow(Math.max(0, 1 - a / (V.vWidth ?? 0.62)), 0.9); };
    for (let j = 0; j <= NY + 4; j++) for (let i = 0; i <= NA; i++) {
      const az = -Math.PI + (i / NA) * Math.PI * 2, yt = topAt(az), v = Math.min(1, Math.max(0, (j - 2) / NY)), y = mix(y0, yt, v), e = j < 2 ? j / 2 : j > NY + 2 ? (NY + 4 - j) / 2 : 1; // rolled rims at both ends
      const qv = V.quilt ? (V.puff ?? 0.04) * Math.abs(Math.sin(v * Math.PI * V.quilt)) ** 0.6 : 0; // quilt: n stuffed baffles (ski jacket)
      const q = surf(az, y, 0, mix(-0.02, off + qv, Math.sqrt(e))).p; pos.push(q.x, q.y, q.z); uv.push(i / NA, j / (NY + 4));
    }
    for (let j = 0; j < NY + 4; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); weldNormals(g);
    const c = hex(V.color), st = hex(V.stripe ?? '#dfe3e0'), dk = hex(V.trim ?? '#b34a0c'), ink = hex(V.ink ?? '#2a2f3a');
    let txt = null; if (V.text) { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const k = cv.getContext('2d'); k.fillStyle = '#fff'; k.font = '900 210px Arial, "Liberation Sans", sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(V.text, 512, 140, 980); txt = k.getImageData(0, 0, 1024, 256).data; }
    const H = y1 - y0, bands = V.bands ?? [0.2, 0.42], bw = V.bandW ?? 0.075;
    const painter = (p, n, u, o) => {
      o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; const az = Math.atan2(p.x, p.z), f = (p.y - y0) / H;
      if (V.quilt) { const v = Math.abs(Math.sin(Math.min(1, (p.y - y0) / (topAt(az) - y0)) * Math.PI * V.quilt)), k = 1 - 0.3 * smooth(0.3, 0, v); o[0] *= k; o[1] *= k; o[2] *= k; }
      for (const b of bands) { const d = Math.abs(p.y - (y0 + b * H)); mixRGB(o, dk, smooth(bw * 0.5 + 0.022, bw * 0.5 + 0.016, d) * 0.6); const s = smooth(bw * 0.5 + 0.004, bw * 0.5 - 0.004, d), sh = 1 + 0.04 * Math.sin(az * 220) * Math.sin(p.y * 260); mixRGB(o, [st[0] * sh, st[1] * sh, st[2] * sh], s); }
      const ax = Math.abs(p.x); if (p.z > 0) { mixRGB(o, ink, 0.85 * smooth(0.016, 0.01, ax)); mixRGB(o, dk, 0.5 * smooth(0.05, 0.046, ax) * smooth(0.036, 0.04, ax)); } // zip + placket stitching
      if (V.strap !== false && (p.z > 0 || !V.text)) { const sx = S.r(y0 + H * 0.5) * 0.52, d = Math.abs(ax - sx); if (f > bands[bands.length - 1]) mixRGB(o, st, smooth(bw * 0.5, bw * 0.5 - 0.008, d)); } // braces over the shoulders
      const ed = topAt(az) - p.y; mixRGB(o, dk, 0.8 * smooth(0.035, 0.028, ed)); mixRGB(o, dk, 0.8 * smooth(0.03, 0.024, p.y - y0));
      if (txt && p.z < 0) { const w = V.textW ?? S.r(y0 + H * 0.5) * 0.92, x = -p.x / w * 0.5 + 0.5, yy = 0.5 - (p.y - (y0 + H * (V.textY ?? 0.62))) / (w * 0.5); if (x > 0 && x < 1 && yy > 0 && yy < 1) { const a = txt[((yy * 256 | 0) * 1024 + (x * 1024 | 0)) * 4 + 3] / 255; mixRGB(o, ink, a); } }
    };
    out.push({ geo: g, name: 'vest', painter, size: [2048, 1024], bone: 'torso', side: THREE.DoubleSide });
  }
  if (P.lapels) { // coat: notched lapels crossing toward the belt + a popped (stand-up) collar open at the front — no hood
    const L = P.lapels, yT = B.crew.y - 0.02, yB = L.y ?? B.beltY + 0.3, gs = [], C = L.color, off = L.off ?? 0.03, a0 = L.az ?? 0.62;
    for (const s of [1, -1]) {
      const k = s > 0 ? 0.012 : 0, seg = lerpPts([[a0, yT - 0.0, 0.05], [a0 * 0.92, mix(yT, yB, 0.22), 0.13], [a0 * 0.62, mix(yT, yB, 0.55), 0.115], [L.cross ?? 0.03, yB, L.cross != null ? 0.05 : 0.02]], 5);
      gs.push(flat(strip(seg.map(([a, y, w]) => surf(s * a, y, w * (L.w ?? 1), off + k)), 0.016), C, 1.15));
    }
    const R0 = S.r(yT) + 0.05, h = L.collarH ?? 0.3, N = 72, R = [];
    for (let i = 0; i <= N; i++) { // collar wall: section = thin slab from the neckline up and outward; lower toward the front points
      const u = i / N, a = mix(a0 * 0.85, Math.PI * 2 - a0 * 0.85, u), e = Math.sqrt(Math.min(1, Math.min(u, 1 - u) / 0.03)) + 0.002, hh = h * (0.72 + 0.28 * Math.sin(Math.PI * u)), ring = [];
      const X = new THREE.Vector3(Math.sin(a), 0, Math.cos(a) * 0.9);
      for (let j = 0; j < 16; j++) { const t = (j / 16) * Math.PI * 2, v = 0.5 + 0.5 * Math.sin(t) * e, th = 0.02 * Math.cos(t) * e; ring.push(X.clone().multiplyScalar(R0 + th + (L.flare ?? 0.12) * v * v).setY(yT - 0.07 + hh * v)); }
      R.push(ring);
    }
    if (L.collarH !== 0) gs.push(flat(rings(R), C, 1.15)); out.push({ geo: mergeGeometries(gs), name: 'lapels', mat: gearMat({ sheenColor: new THREE.Color(P.colors.sheen), side: THREE.DoubleSide }), bone: 'chest' });
  }
  if (P.shawl) { // robe: one padded roll round the neck and down to the belt on both sides, crossing at the front
    const L = P.shawl, yT = B.crew.y + (L.up ?? 0.02), yB = B.beltY + 0.1, gs = [], w = L.w ?? 0.085, C = lin(L.color);
    for (const s of [1, -1]) {
      const pts = [[Math.PI + 0.25, yT, 0.85], [2.2, yT, 0.9], [1.3, yT - 0.02, 1], [0.75, mix(yT, yB, 0.14), 1.1], [0.42, mix(yT, yB, 0.42), 1.15], [0.16 - s * 0.05, mix(yT, yB, 0.75), 1.05], [-s * 0.1 + 0.0, yB, 0.9]];
      const seg = lerpPts(pts, 5); gs.push(paint(strip(seg.map(([a, y, k], i) => surf(s * a, y, w * k, 0.03 + (s > 0 ? 0.02 * i / seg.length : 0))), L.t ?? 0.042, 100), (p) => [C, 0.93 + 0.07 * Math.sin(p.y * 46) * Math.sin(p.x * 46)]));
    }
    out.push({ geo: mergeGeometries(gs), name: 'shawl', mat: gearMat({ sheen: 0.6, sheenColor: new THREE.Color(L.color) }), bone: 'chest' });
  }
  if (P.belt) { // hides the torso/skirt join so coat or robe reads as one long garment
    const K = P.belt, y = K.y ?? B.beltY + 0.05, hw = K.w ?? 0.06, gs = [], pts = Array.from({ length: 73 }, (_, i) => surf(Math.PI + (i / 72) * Math.PI * 2, y, hw, K.off ?? 0.025));
    gs.push(flat(strip(pts, 0.02, 144, true), K.color)); const f = surf(K.az ?? 0, y, 0, 0.05).p;
    if (K.buckle) { const b = new THREE.TorusGeometry(hw * 1.15, 0.018, 12, 4); b.rotateZ(Math.PI / 4); b.scale(1.15, 1, 1); gs.push(flat(put(b, f.toArray()), K.buckle)); }
    if (K.bow) {
      for (const s of [1, -1]) {
        const lp = new THREE.TorusGeometry(0.085, 0.032, 12, 32); lp.scale(1.35, 0.8, 1.2); gs.push(flat(put(lp, [f.x + s * 0.12, f.y + 0.01, f.z + 0.01], [0, s * 0.3, s * 0.25]), K.color));
        gs.push(flat(strip([0, 1, 2, 3].map((i) => ({ p: new THREE.Vector3(f.x + s * (0.03 + i * 0.03), f.y - i * 0.13, f.z + 0.02 + i * 0.012), n: V3([0, 0, 1]), w: 0.045 })), 0.014), K.color, 0.95));
      }
      gs.push(flat(put(new THREE.SphereGeometry(0.05, 20, 14), [f.x, f.y, f.z + 0.03]), K.color));
    }
    out.push({ geo: mergeGeometries(gs), name: 'belt', mat: gearMat(), bone: 'hips' });
  }
  if (P.buttons) { const U = P.buttons, gs = []; for (const y of U.ys) for (const x of U.xs ?? [0]) { const q = surf(x, y, 0, 0.02), b = new THREE.SphereGeometry(U.r ?? 0.035, 24, 14); b.scale(1, 1, 0.5); gs.push(flat(put(b, q.p.toArray()), U.color)); } out.push({ geo: mergeGeometries(gs), name: 'buttons', mat: gearMat({ roughness: 0.35 }), bone: 'chest' }); }
  if (P.binoculars && P.binoculars.at !== 'eyes') { // hanging on the chest, eyepieces up, on a strap round the neck
    const K = P.binoculars, k = K.size ?? 1, y = K.y ?? B.beltY + (B.crew.y - B.beltY) * 0.58, f = surf(0, y, 0, 0.13 * k).p, gs = binocularGeo(K).map((g) => put(g, f.toArray(), [Math.PI / 2 + 0.1, 0, 0]));
    const yT = B.crew.y + 0.04;
    for (const s of [1, -1]) { const e = new THREE.Vector3(f.x + s * 0.17 * k, y - 0.1 * k, f.z - 0.01), a = [[Math.PI + 0.2, yT], [2.3, yT], [1.5, yT - 0.01], [0.95, yT - 0.09], [0.6, yT - 0.25]].map(([az, yy]) => { const q = surf(s * az, yy, 0.02, K.strapOff ?? 0.085); return q; }); a.push({ p: e, n: V3([0, 0, 1]), w: 0.018 }); gs.push(flat(strip(a, 0.01, 90), K.strap ?? '#2a2622')); }
    out.push({ geo: mergeGeometries(gs), name: 'binoculars', mat: gearMat({ roughness: 0.6 }), bone: 'chest' });
  }
  return out;
}

// ── HAND PROPS ── P.props = [{ type, hand:'L'|'R', scale, grip:{…overrides} }]. GRIPS says how each thing is held (lib/grip.js):
// handles are wrapped by the whole fist; flat things are pinched at their thin edge, front turned to whoever should see it.
export const GRIPS = {
  crowbar: { kind: 'wrap', r: 0.052 },
  phone: { kind: 'pinch', w: 0.2, h: 0.4, t: 0.03, edge: 'right', face: 'thumb', slide: 0.07 },          // screen to the holder
  notebook: { kind: 'pinch', w: 0.36, h: 0.48, t: 0.05, edge: 'left', face: 'thumb', slide: 0.04 },      // page to the holder
  blueprint: { kind: 'pinch', w: 1.05, h: 0.7, t: 0.014, edge: 'bottom', face: 'fingers', slide: -0.3 }, // drawing to the audience
  suitcase: { kind: 'wrap', r: 0.04 },                                                                   // hangs from the fist, arm straight down
  skis: { kind: 'wrap', r: 0.075 },                                                                      // a strapped pair carried upright
  gingerbread: { kind: 'pinch', w: 0.3, h: 0.27, t: 0.06, edge: 'bottom', face: 'fingers', slide: 0 },
};
/** attach prop D to its hand bone and store the solved finger pose on the bone (survives applyPose and cloning) */
export function holdProp(D, handBone, Hd) {
  const s = D.hand === 'L' ? 1 : -1, sc = D.scale ?? 1, G = { ...GRIPS[D.type], ...D.grip }; for (const k of ['r', 'w', 'h', 't', 'slide']) if (G[k] != null) G[k] *= sc;
  const m = buildProp(D); gripMatrix(Hd, s, G).decompose(m.position, m.quaternion, new THREE.Vector3()); m.scale.setScalar(sc);
  handBone.add(m); handBone.userData.grip = solveGrip(Hd, s, G); return m;
}
const canvasTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const slab = (w, h, d, front, side, o = {}, back = side) => { const S = new THREE.MeshStandardMaterial({ color: side, roughness: 0.5 }), F = new THREE.MeshPhysicalMaterial({ map: front, roughness: 0.35, ...o }), K = back.isTexture ? new THREE.MeshPhysicalMaterial({ map: back, roughness: 0.6 }) : S; return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [S, S, S, S, F, K]); };
export function blueprintTexture() {
  return canvasTex(1536, 1024, (g, w, h) => { // section of Gesztenye utca 14: cellar, ground floor, upper floor, attic + the red X
    g.fillStyle = '#1f4e8c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 2; for (let x = 0; x < w; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = '#eef4ff'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeRect(28, 28, w - 56, h - 56);
    const L = 300, R = 1240, F = [360, 560, 760, 930]; g.beginPath(); g.moveTo(L - 60, 370); g.lineTo(770, 100); g.lineTo(R + 60, 370); g.stroke(); g.strokeRect(L, 360, R - L, 570);
    g.lineWidth = 7; for (const y of F.slice(1, 3)) { g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke(); }
    for (const [x, a, b] of [[560, 360, 560], [930, 360, 560], [620, 560, 760], [900, 560, 760], [700, 760, 930]]) { g.beginPath(); g.moveTo(x, a); g.lineTo(x, b); g.stroke(); }
    g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 7; i++) { const x = 660 + i * 30, y = 760 - i * 28; g.moveTo(x, y); g.lineTo(x + 30, y); g.lineTo(x + 30, y - 28); } g.stroke();
    g.setLineDash([14, 10]); g.strokeRect(470, 380, 46, 540); g.setLineDash([]);
    g.strokeStyle = '#e0262b'; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.moveTo(850, 215); g.lineTo(960, 325); g.moveTo(960, 215); g.lineTo(850, 325); g.stroke();
    g.strokeStyle = '#eef4ff'; g.lineWidth = 5; g.beginPath(); g.moveTo(1290, 960); g.bezierCurveTo(1320, 880, 1340, 980, 1360, 930); g.bezierCurveTo(1380, 890, 1390, 980, 1420, 935); g.lineTo(1470, 945); g.stroke();
  });
}
export function buildProp(D) {
  let m;
  if (D.type === 'phone') m = slab(0.2, 0.4, 0.03, canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#0c0f16'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 9; g.strokeRect(58, 170, 130, 66); g.fillStyle = '#fff'; g.fillRect(190, 188, 12, 30); g.fillStyle = '#ff3b30'; g.fillRect(68, 180, 14, 46); g.font = '800 88px Arial'; g.textAlign = 'center'; g.fillText('4%', 128, 350); }), '#c9d2de', { emissive: '#9fc4ff', emissiveIntensity: 0.12 }, canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#c9d2de'; g.fillRect(0, 0, w, h); g.fillStyle = '#8d99aa'; g.beginPath(); g.roundRect(24, 24, 96, 150, 30); g.fill(); for (const y of [64, 132]) { g.fillStyle = '#0a0c10'; g.beginPath(); g.arc(72, y, 26, 0, 7); g.fill(); g.fillStyle = '#6f8fc0'; g.beginPath(); g.arc(64, y - 8, 7, 0, 7); g.fill(); } }));
  else if (D.type === 'blueprint') m = slab(1.05, 0.7, 0.014, blueprintTexture(), '#dfeaf5', { clearcoat: 1, clearcoatRoughness: 0.08 });
  else if (D.type === 'notebook') m = slab(0.36, 0.48, 0.05, canvasTex(384, 512, (g, w, h) => { g.fillStyle = '#f7f3e6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a9c3dd'; g.lineWidth = 2; for (let i = 24; i < 512; i += 24) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } g.strokeStyle = '#27355e'; g.lineWidth = 5; for (let r = 0; r < 8; r++) { g.beginPath(); for (let x = 40; x < 330 - (r % 3) * 60; x += 8) g.lineTo(x, 74 + r * 50 + Math.sin(x * 0.4 + r) * 9 * Math.sin(x * 0.07)); g.stroke(); } }), '#7a2230');
  else if (D.type === 'gingerbread') {
    const s = new THREE.Shape(); const N = 120; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, k = 0.12 + 0.05 * Math.max(0, Math.cos(a * 5)) ** 0.8; const x = Math.sin(a) * k, y = Math.cos(a) * k; i ? s.lineTo(x, y) : s.moveTo(x, y); }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 4 }); g.translate(0, 0, -0.015);
    m = mesh([flat(g, '#a5622d'), ...[1, -1].map((z) => flat(put(new THREE.TorusGeometry(0.075, 0.009, 8, 40), [0, 0, z * 0.03]), '#fbf3e4'))], gearMat(), 'gingerbread');
  }
  else if (D.type === 'crowbar') { // held in the middle; hook at the top
    // steel bar: tight gooseneck with a flat claw at the top, a slightly kicked flat chisel at the bottom (round open hook = walking stick)
    const c = new THREE.CatmullRomCurve3([[-0.09, -0.62, 0], [-0.03, -0.5, 0], [0, -0.38, 0], [0, 0, 0], [0, 0.5, 0], [0.02, 0.6, 0], [0.09, 0.655, 0], [0.165, 0.61, 0], [0.2, 0.5, 0]].map(V3)), N = 110, R = 6, geo = new THREE.TubeGeometry(c, N, 0.042, R, false), P = geo.attributes.position, q = new THREE.Vector3();
    for (let i = 0; i <= N; i++) { const u = i / N, o = c.getPointAt(u), t = c.getTangentAt(u), e = Math.max(0, 1 - u / 0.16, 1 - (1 - u) / 0.14), nrm = new THREE.Vector3(-t.y, t.x, 0);
      for (let k = 0; k <= R; k++) { q.fromBufferAttribute(P, i * (R + 1) + k).sub(o); const n = q.dot(nrm), z = q.z; q.copy(o).addScaledVector(nrm, n * (1 - 0.8 * e)); q.z += z * (1 + 0.75 * e); P.setXYZ(i * (R + 1) + k, q.x, q.y, q.z); } } // ends flatten + widen
    const n = geo.index.array.length, ix = Array.from(geo.index.array).slice(0, n); for (const b of [0, N * (R + 1)]) for (let k = 1; k < R - 1; k++) ix.push(b, b + k, b + k + 1, b, b + k + 1, b + k); geo.setIndex(ix); geo.computeVertexNormals(); // closed ends
    m = mesh([flat(geo, '#56606c'), flat(new THREE.CylinderGeometry(0.052, 0.052, 0.42, 20), '#8e2a2a')], gearMat({ metalness: 0.45, roughness: 0.4 }), 'crowbar');
  }
  else if (D.type === 'suitcase') { // local: handle along Y through the origin, the case hangs along +z (right hand) / -z (left hand)
    const d = D.hand === 'L' ? -1 : 1, W = 1.05, Hh = 0.72, T = 0.3, c = D.color ?? '#8e4a2a', gs = [], b = new RoundedBoxGeometry(T, W, Hh, 5, 0.07); gs.push(flat(put(b, [0, 0, d * (Hh / 2 + 0.15)]), c));
    for (const y of [-0.3, 0.3]) gs.push(flat(put(new RoundedBoxGeometry(T + 0.025, 0.09, Hh + 0.025, 3, 0.03), [0, y, d * (Hh / 2 + 0.15)]), '#3a2419'));
    gs.push(flat(new THREE.CapsuleGeometry(0.04, 0.3, 6, 16), '#3a2419')); for (const y of [-0.17, 0.17]) gs.push(flat(put(new THREE.CapsuleGeometry(0.03, 0.14, 6, 12), [0, y, d * 0.08], [Math.PI / 2, 0, 0]), '#c9a24a'));
    m = mesh(gs, gearMat({ roughness: 0.6 }), 'suitcase');
  }
  else if (D.type === 'skis') { // two skis base to base + a strap where the hand goes; tips up
    const gs = []; for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.035, 3.7, 0.17, 1, 60, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = Math.max(0, (y - 1.45) / 0.4); p.setX(i, p.getX(i) + s * (0.024 + 0.13 * t * t)); p.setZ(i, p.getZ(i) * (1 - 0.75 * t ** 3) * (1 + 0.12 * (y / 1.85) ** 2)); } g.computeVertexNormals(); g.translate(0, 0.45, 0); gs.push(flat(g, D.color ?? '#c23a34'));
      gs.push(flat(put(new RoundedBoxGeometry(0.09, 0.55, 0.13, 3, 0.03), [s * 0.085, 0.62, 0]), '#24262b')); }
    gs.push(flat(new THREE.CylinderGeometry(0.075, 0.075, 0.4, 24).scale(1, 1, 1.25), '#24262b')); m = mesh(gs, gearMat({ roughness: 0.4, clearcoat: 0.5 }), 'skis');
  }
  else if (D.type === 'tin') { // a tin of gingerbread with a ribbon: carried between two palms (lib/interact.js 'atadas')
    const w = 0.62, h = 0.3, d = 0.46, gs = [flat(put(new RoundedBoxGeometry(w, h, d, 5, 0.05), [0, 0, 0]), '#a3242b'), flat(put(new RoundedBoxGeometry(w + 0.03, 0.08, d + 0.03, 4, 0.03), [0, h / 2, 0]), '#ecdcc8'), flat(put(new THREE.BoxGeometry(0.08, h + 0.095, d + 0.04), [0, 0.01, 0]), '#c98a24'), flat(put(new THREE.BoxGeometry(w + 0.04, h + 0.095, 0.08), [0, 0.01, 0]), '#c98a24')];
    for (const s of [-1, 1]) { const b = new THREE.TorusGeometry(0.07, 0.024, 10, 28); b.scale(1.3, 0.8, 1); gs.push(flat(put(b, [s * 0.085, 0.25, 0], [0.3, 0, s * 0.35]), '#c98a24')); } gs.push(flat(put(new THREE.SphereGeometry(0.04, 16, 12), [0, 0.23, 0]), '#c98a24'));
    m = mesh(gs, gearMat({ roughness: 0.5, clearcoat: 0.3 }), 'tin'); m.userData.size = [w, h, d];
  }
  m.name = 'prop_' + D.type; m.castShadow = true; return m;
}
