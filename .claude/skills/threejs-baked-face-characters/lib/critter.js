// Procedural chibi "vinyl / flocked toy" critter with a baked face.
// Units: 1 unit ≈ 201 px of the reference front view; feet on y=0, faces +Z.
import * as THREE from 'three';
import { bakeTexture, weldNormals, sampler, smooth, mix, mixRGB, hex, segDist, hash3, clamp } from './bake.js';
import { drawFace } from './face.js';
import { buildHairMesh } from './hair.js';
import { fairIsle, fairIsleU, fairIsleHeight, buildHat, buildEarmuffs, buildAntlers, scarfGeometry, festiveMaterial } from './festive.js';
import { buildFedora, strapClamp, buildHeadGear, buildBodyGear, holdProp } from './gear.js';
import { solveGrip } from './grip.js';
import { createDog } from './dog.js';
import { skinGeometry, rigidSkin, blend2, HAND_DEFAULTS, SHOE_DEFAULTS, buildHand, setHandPose, shoeGeometry, shoeMaterial } from './rig.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ── All working numbers live here (see reference/working-numbers.md) ───────
export const CAT_PRESET = {
  name: 'Tabby',
  colors: {
    fur: '#ea823a',      // main orange (ref sample #e88a44 lit, pushed a hair warmer)
    stripe: '#bd5724',   // tabby stripes (ref #ba5a2d in shade)
    cream: '#f3d3ae',    // muzzle / belly / paws / feet (ref #efcfae)
    earInner: '#ec8270', // inner ear pink
    sheen: '#ffb98a',    // velvet rim colour (keep close to fur hue or it turns pink)
    // optional per-part overrides: ear, limb (arms/legs/feet), paw (paw + foot tips), belly, muzzle
  },
  head: { y: 2.0, rx: 0.79, ry: 0.74, rz: 0.75, squareness: 2.1, cheek: 0.08, crown: 0.13, chinFlat: 0.06, tiltX: 0.0 },
  muzzle: { y0: -0.07, drop: 0.33, pow: 1.05, side: [-0.12, -0.3, 0.9] }, // side: cream where z > a + c*(y - b) (diagonal edge, like the ref)
  ears: { x: 0.42, y: 0.32, z: -0.06, h: 0.56, r: 0.33, flat: 0.74, tilt: 0.36, yaw: 0.12, pitch: -0.1, round: 0.75, tipR: 0.1, inner: true, blend: 0.35, earStart: 0.02, innerFrom: 0.05, innerW: 0.64 },
  earType: 'cat',  // cat | bear | bunny | none
  body: { y0: 0.2, y1: 1.55, r: 0.45, zScale: 0.86, taper: 0.12, pow: 0.42, bellyW: 0.25, bellyY: 0.80, bellyH: 0.52 },
  arms: { sx: 0.27, sy: 1.1, ex: 0.5, ey: 0.66, ez: 0.1, r: 0.145, paw: 0.24 },
  legs: { x: 0.2, top: 0.5, r: 0.19 },
  feet: { r: 0.215, h: 0.13, creamY: 0.125, stretch: 0.3, fwd: 0.075, toeOut: 0.08 },
  tail: {
    enabled: true, r: 0.11, tipR: 0.095, bands: 5,
    pts: [[0.0, 0.46, -0.24], [0.08, 0.34, -0.48], [0.33, 0.26, -0.62], [0.58, 0.34, -0.52], [0.68, 0.55, -0.36]],
  },
  stripes: true,
  beak: { enabled: false, y: -0.17, droop: 0.12, h: 0.16, r: 0.13, flat: 0.72, round: 0.9, tipR: 0.05, blend: 0.4, start: 0.006, color: '#f6a13a' },
  faceMask: null, // { color, zCut, lobes: [[cx, cy, rx, ry, mirror], ...] }
  // hair (humans): a raised shell grown out of the head + painted, same mask for both (see hairMask)
  hair: { enabled: false, color: '#4a2f22', front: 0.45, side: 0.0, back: -0.45, edge: 0.05, thick: 0.06, top: 0.6,
    fringe: 0, fringeN: 5, part: 0, partW: 0.1, partH: 0, streak: 0.06 },
  bun: { enabled: false, y: 0.55, z: -0.35, pitch: -1.0, h: 0.42, r: 0.3, flat: 1, blend: 0.4 },
  // clothes (humans): torso/sleeve colour = colors.body / colors.limb, legs = colors.leg, pants below body.beltY,
  // skin above body.collarY (neck), hands = colors.paw, shoes = colors.foot
  hands: HAND_DEFAULTS,  // jointed hands (separate skinned mesh) instead of round paws
  shoes: SHOE_DEFAULTS,  // shoes as their own mesh on the foot bone instead of a lathed foot
  material: { roughness: 0.8, sheen: 0.55, sheenRoughness: 0.45, grain: 0.03 },
  face: {}, // overrides for FACE_DEFAULTS
  texSize: 2048,
};

export function deepMerge(a, b) {
  const o = Array.isArray(a) ? [...a] : { ...a };
  for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] ? deepMerge(a[k], b[k]) : b[k];
  return o;
}

export function furMaterial(map, P) {
  return new THREE.MeshPhysicalMaterial({
    map, roughness: P.material.roughness, metalness: 0,
    sheen: P.material.sheen, sheenRoughness: P.material.sheenRoughness,
    sheenColor: new THREE.Color(P.colors.sheen),
    clearcoat: P.material.clearcoat || 0, clearcoatRoughness: P.material.clearcoatRoughness ?? 0.4,
  });
}

// fabric / flock grain + very light baked occlusion (underside darker)
export function finish(out, p, n, P, ao = 0.10) {
  const g = (hash3(Math.round(p.x * 900), Math.round(p.y * 900), Math.round(p.z * 900)) - 0.5) * 2 * P.material.grain;
  const occ = 1 - ao * smooth(0.1, -0.9, n.y);
  out[0] = clamp(out[0] * (1 + g) * occ, 0, 255);
  out[1] = clamp(out[1] * (1 + g) * occ, 0, 255);
  out[2] = clamp(out[2] * (1 + g) * occ, 0, 255);
}

// soft-edged mask helper: inside when d < w
const band = (d, w, aa = 0.008) => 1 - smooth(w - aa, w + aa, d);

// ── HEAD ───────────────────────────────────────────────────────────────────
// Ear frames (ear-local <-> head-local). Ear-local: y = along the ear, base plane y=0.
function earFrames(P) {
  // Every feature grown out of the head: { m, inv, nInv, hf, flat, blend, kind }.
  // Ears are a mirrored pair; a beak/snout is a single feature whose axis points forward.
  const out = [];
  const mk = (pos, rot, hf, flat, blend, kind, side = 0) => {
    const o = new THREE.Object3D();
    o.position.set(...pos); o.rotation.set(...rot, 'YXZ'); o.updateMatrix();
    const inv = o.matrix.clone().invert();
    const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(o.quaternion); // feature direction in head space
    out.push({ side, m: o.matrix, inv, nInv: new THREE.Matrix3().setFromMatrix4(inv), hf, flat, blend, kind, axis });
  };
  if (P.earType !== 'none') {
    const E = P.ears, hf = earHeightField(E, P.earType);
    for (const side of [-1, 1]) mk([side * E.x, E.y, E.z], [E.pitch, -side * E.yaw, -side * E.tilt], hf, E.flat, E.blend, 'ear', side);
  }
  if (P.bun && P.bun.enabled) {
    const B = P.bun; // hair bun: a dome grown up/back out of the head
    mk([0, B.y, B.z], [B.pitch, B.yaw || 0, 0], earHeightField(B, B.type || 'bear'), B.flat, B.blend, 'bun'); // type 'cat' = pointed tuft / cowlick
  }
  if (P.beak && P.beak.enabled) {
    const B = P.beak; // rotation.x = 90° turns the feature axis (local +y) to face +z
    mk([0, B.y, 0], [Math.PI / 2 + B.droop, 0, 0], earHeightField(B, 'cat'), B.flat, B.blend, 'beak');
  }
  return out;
}

// Height field of an ear: ρ (normalised elliptical radius of the footprint, 0 = axis,
// 1 = base rim) -> height along the ear axis. Built from the lathe profile's
// monotone envelope, so any profile (cat / bear / bunny) can be grown from the head.
function earHeightField(E, type) {
  const prof = earProfile(E, type).slice(1); // drop the 0-radius base point
  const ys = prof.map((v) => v.y), rs = prof.map((v) => v.x);
  for (let i = rs.length - 2; i >= 0; i--) rs[i] = Math.max(rs[i], rs[i + 1]); // envelope
  const R = rs[0];
  return {
    R,
    height(rho) {
      if (rho >= 1) return -1;
      const r = rho * R;
      for (let i = 1; i < rs.length; i++) if (rs[i] <= r) {
        const t = (rs[i - 1] - r) / Math.max(1e-6, rs[i - 1] - rs[i]);
        return mix(ys[i - 1], ys[i], t);
      }
      return ys[ys.length - 1];
    },
    radiusAt(y) { // envelope radius at height y
      if (y <= ys[0]) return R;
      for (let i = 1; i < ys.length; i++) if (ys[i] >= y) return mix(rs[i - 1], rs[i], (y - ys[i - 1]) / (ys[i] - ys[i - 1]));
      return 0;
    },
    top: ys[ys.length - 1],
  };
}


// Hair coverage for a direction d (unit, in head-normalised space: (x/rx, y/ry, z/rz) normalised).
// Hairline height runs front -> side -> back; optional fringe (bangs) and side parting.
// Chunky "clay" locks: N ridges radiating from the crown (wobbling), layered into shingle tiers.
// Returns { ridge 0..1 (1 = middle of a lock), tier 0..1 (sawtooth: 0 at a lock's root, 1 at its tip) }.
const _lk = { ridge: 0, tier: 0 };
export function hairLocks(L, d) {
  const az = Math.atan2(d.x, d.z);
  const el = Math.acos(Math.max(-1, Math.min(1, d.y))); // 0 at the crown, pi at the chin
  const k = L.tiers * el / Math.PI + (L.seed || 0);
  const ti = Math.floor(k), fr = k - ti;
  // each tier's locks are offset by ~half a lock so they overlap like shingles; blend into the next
  // tier's pattern near the boundary so there is no phase jump (= no vertical cliff in the mesh)
  const wob = L.wobble * Math.sin(el * 5 + az * 3);
  const r = (t) => Math.pow(0.5 + 0.5 * Math.cos(az * L.n + t * 2.1 + wob), L.sharp ?? 1.6);
  _lk.ridge = mix(r(ti), r(ti + 1), smooth(0.7, 1.0, fr));
  _lk.tier = fr;
  return _lk;
}
export function hairMask(Hr, d) {
  const az = Math.atan2(d.x, d.z), a = Math.abs(az) / Math.PI; // 0 = front, 1 = back
  let h = a < 0.5 ? mix(Hr.front, Hr.side, smooth(0, 0.5, a)) : mix(Hr.side, Hr.back, smooth(0.5, 1, a));
  // jagged lock tips along the hairline (each lock reaches lower in its middle)
  if (Hr.locks) h -= Hr.locks.jag * Math.pow(0.5 + 0.5 * Math.cos(az * Hr.locks.n + 1.3), 2.2);
  if (Hr.fringe) h -= Hr.fringe * (1 - smooth(0.1, 0.3, a)) * (0.65 + 0.35 * Math.abs(Math.cos(az * Hr.fringeN * 2)));
  if (Hr.partH) h += Hr.partH * Math.exp(-(((az - Hr.part) / Hr.partW) ** 2));
  return smooth(h - Hr.edge, h + Hr.edge, d.y);
}
const _hd = new THREE.Vector3();
const hairDir = (H, x, y, z) => _hd.set(x / H.rx, y / H.ry, z / H.rz).normalize();

export function headGeometry(P) {
  const H = P.head;
  const frames = earFrames(P);
  const res = frames.length ? P.head.res || [384, 288] : [192, 128];
  const geo = new THREE.SphereGeometry(1, res[0], res[1]);
  const lift = new Float32Array(geo.attributes.position.count); // how far each vertex was pulled out into an ear
  geo.rotateY(-Math.PI / 2); // put the UV seam at the back of the head
  const pos = geo.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const p = H.squareness;
    const f = Math.pow(Math.pow(Math.abs(v.x), p) + Math.pow(Math.abs(v.y), p) + Math.pow(Math.abs(v.z), p), 1 / p);
    v.divideScalar(f);
    let x = v.x * H.rx, y = v.y * H.ry, z = v.z * H.rz;
    x *= 1 + H.cheek * smooth(0.3, -0.55, v.y);          // fuller cheeks
    x *= 1 - H.crown * smooth(0.0, 1.0, v.y);            // narrower dome
    if (v.y < 0) y *= 1 - H.chinFlat * smooth(0.4, 1.0, -v.y); // flatter chin
    z *= 1 + 0.05 * smooth(0, -0.6, v.y) * smooth(-0.2, 0.6, v.z); // muzzle pushes forward a touch
    // hair: push the head surface out radially under the hair mask (soft edge = sloped hairline, no seam)
    if (P.hair.enabled && !P.hair.mesh) {
      const d = hairDir(H, x, y, z), m = hairMask(P.hair, d);
      if (m > 0) {
        // thinner toward the nape (taper) so the back doesn't end in a mushroom-cap ledge
        const nape = mix(1, smooth(P.hair.back - 0.05, P.hair.back + 0.6, d.y), P.hair.taper ?? 0.8);
        let lock = 1;
        if (P.hair.locks) { // lumpy locks: thicker in the middle of each lock, thickest at the tip end of each tier
          const L = P.hair.locks, f = hairLocks(L, d);
          lock = 1 + L.amp * (f.ridge - 0.5) + L.step * (smooth(0, 0.8, f.tier) * (1 - smooth(0.8, 1.0, f.tier)) - 0.4); // soft swell toward each lock's tip, eased back at the tier edge
        }
        const k = 1 + (P.hair.thick * m * nape * lock * (1 + P.hair.top * Math.max(0, d.y))) / Math.hypot(x, y, z); x *= k; y *= k; z *= k;
      }
    }
    // grow the ears OUT OF the head surface (one continuous mesh => no seam):
    // every vertex under an ear's footprint is pushed along the ear axis by the
    // ear's height at that footprint radius. ADDITIVE (rides on the curved head,
    // so no cliffs where the head slopes away) and eased to 0 at the rim
    // (tangent fillet, no crease line).
    for (const f of frames) {
      // only the side of the head the feature faces (the footprint "cylinder" runs
      // straight through the head — without this the far side gets pushed too)
      if (v.x * f.axis.x + v.y * f.axis.y + v.z * f.axis.z < 0.15) continue;
      q.set(x, y, z).applyMatrix4(f.inv);
      const rho = Math.hypot(q.x, q.z / f.flat) / f.hf.R;
      if (rho >= 1) continue;
      const l = f.hf.height(rho) * smooth(1, 1 - f.blend, rho);
      if (l <= 0) continue;
      q.y += l;
      lift[i] = Math.max(lift[i], l);
      q.applyMatrix4(f.m); x = q.x; y = q.y; z = q.z;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.setAttribute('lift', new THREE.BufferAttribute(lift, 1));
  return weldNormals(geo);
}

export function headPainter(P, faceArt) {
  const C = { fur: hex(P.colors.fur), stripe: hex(P.colors.stripe), cream: hex(P.colors.muzzle || P.colors.cream) };
  const M = P.muzzle, H = P.head;
  const sampleFace = sampler(faceArt.canvas.getContext('2d').getImageData(0, 0, faceArt.canvas.width, faceArt.canvas.height));
  const fs = [0, 0, 0, 0];
  const frames = earFrames(P);
  const E = P.ears;
  C.ear = hex(P.colors.ear || P.colors.fur); C.inner = hex(P.colors.earInner);
  C.beak = hex((P.beak && P.beak.color) || '#f6a13a');
  C.hair = hex(P.hair.color);
  const FM = P.faceMask; if (FM) C.mask = hex(FM.color || P.colors.muzzle || P.colors.cream);
  const q = new THREE.Vector3(), qn = new THREE.Vector3();
  return (p, n, uv, out, lift) => {
    out[0] = C.fur[0]; out[1] = C.fur[1]; out[2] = C.fur[2];
    // how much this texel belongs to an ear (0 head .. 1 ear) + inner-ear mask
    let ear = 0, inner = 0, beak = 0, bun = 0;
    if (lift > 1e-4) for (const f of frames) { // feature maths only where the head was grown out
      q.copy(p).applyMatrix4(f.inv);
      const hf = f.hf;
      const rho = Math.hypot(q.x, q.z / f.flat) / hf.R;
      if (rho > 1.05) continue;
      if (f.kind === 'beak') { beak = Math.max(beak, smooth(P.beak.start, P.beak.start + 0.012, lift)); continue; }
      if (f.kind === 'bun') { bun = Math.max(bun, smooth(0.0, 0.03, lift)); continue; }
      ear = Math.max(ear, smooth(E.earStart, E.earStart + 0.05, lift)); // lift: baked vertex attribute
      if (E.inner) {
        qn.copy(n).applyMatrix3(f.nInv).normalize();
        const r = hf.radiusAt(lift); // lift = height above the head surface along the ear axis
        const m = band(Math.abs(q.x), r * E.innerW, 0.012) * smooth(E.innerFrom, E.innerFrom + 0.05, lift)
          * (1 - smooth(hf.top * 0.8, hf.top * 0.87, lift)) * smooth(0.15, 0.35, qn.z) * (q.z > 0 ? 1 : 0);
        inner = Math.max(inner, m);
      }
    }
    if (ear > 0) mixRGB(out, C.ear, ear);
    const ax = Math.abs(p.x);
    if (P.stripes) {
      let s = 0;
      // forehead: 3 short fat stripes from the crown toward the brows, fanning slightly
      if (p.y > 0.3 && p.z > -0.3) {
        for (const [x0, len, w] of [[-0.2, 0.2, 0.05], [0, 0.26, 0.055], [0.2, 0.2, 0.05]]) {
          const yb = H.ry * 0.9 - len;
          const [d, t] = segDist(p.x, p.y + (p.z < 0 ? -p.z * 0.7 : 0), x0 * 1.25, H.ry + 0.12, x0, yb);
          s = Math.max(s, band(d, w * mix(1.0, 0.8, t)) * smooth(-0.3, -0.1, p.z));
        }
      }
      // sides of head: two thick horizontal stripes wrapping from the back, tapering forward
      if (ax > 0.3 && n.z < 0.7) {
        for (const [y0, w] of [[0.14, 0.085], [-0.11, 0.08]]) {
          const [d, t] = segDist(p.z, p.y, -0.5, y0 + 0.03, 0.22, y0 - 0.02);
          s = Math.max(s, band(d, w * mix(1.0, 0.5, t)) * smooth(0.3, 0.5, ax));
        }
      }
      // back of head: two vertical stripes
      if (p.z < -0.15) {
        for (const x0 of [-0.16, 0.16]) {
          const [d, t] = segDist(p.x, p.y, x0 * 0.85, H.ry + 0.1, x0, -0.02);
          s = Math.max(s, band(d, mix(0.07, 0.045, t)) * smooth(-0.15, -0.35, p.z));
        }
      }
      mixRGB(out, C.stripe, s * (1 - ear));
    }
    // cream muzzle / lower face
    const yb = M.y0 - M.drop * Math.pow(Math.min(1, ax / H.rx), M.pow);
    const [za, yb0, zc] = M.side;
    const dz = p.z - (za + zc * (p.y - yb0));
    const cream = M.enabled === false ? 0 : (1 - smooth(yb - 0.012, yb + 0.012, p.y)) * smooth(-0.015, 0.015, dz);
    mixRGB(out, C.cream, cream * (1 - ear));
    // face mask (penguin / raccoon style): mirrored lobes around the eyes + a lower lobe, front only
    if (FM) {
      let e = Infinity;
      for (const [cx, cy, rx, ry, mirror] of FM.lobes) for (const sx of mirror ? [-1, 1] : [1])
        e = Math.min(e, Math.hypot((p.x - sx * cx) / rx, (p.y - cy) / ry) - 1);
      const sf = FM.soft ?? 0.03; // edge softness (adult presets use a soft, furry edge)
      mixRGB(out, C.mask, (FM.alpha ?? 1) * smooth(sf, -sf, e) * smooth(FM.zCut - 0.02, FM.zCut + 0.02, p.z) * (1 - ear));
    }
    mixRGB(out, C.inner, inner);
    mixRGB(out, C.beak, beak);
    if (P.hair.enabled && !P.hair.mesh) {
      const d = hairDir(H, p.x, p.y, p.z);
      const m = Math.max((P.hair.mesh ? 0 : hairMask(P.hair, d) * (1 - ear)), bun);
      if (m > 0) {
        // strand streaks along the hair flow + darker near the hairline edge
        const az = Math.atan2(d.x, d.z);
        let st = 1 + P.hair.streak * (Math.sin(az * 46 + d.y * 7) + 0.5 * Math.sin(az * 97 - d.y * 13));
        if (P.hair.locks) { // darker in the grooves between locks and under each tier's ledge (fake AO)
          const f = hairLocks(P.hair.locks, d);
          st *= (1 - (P.hair.locks.groove ?? 0.2) * (1 - f.ridge)) * (0.86 + 0.14 * smooth(0.0, 0.35, f.tier));
        }
        const hc = [C.hair[0] * st, C.hair[1] * st, C.hair[2] * st];
        mixRGB(out, hc, m);
      }
    }
    finish(out, p, n, P, 0.03);
    // baked face art (projected straight down -Z, faded on grazing angles)
    const wFace = smooth(0.12, 0.35, n.z);
    if (wFace > 0) {
      const u = (p.x / faceArt.span + 1) / 2, v = (1 - p.y / faceArt.span) / 2;
      if (u > 0 && u < 1 && v > 0 && v < 1) {
        sampleFace(u, v, fs);
        const a = (fs[3] / 255) * wFace;
        if (a > 0) { out[0] = mix(out[0], fs[0], a); out[1] = mix(out[1], fs[1], a); out[2] = mix(out[2], fs[2], a); }
      }
    }
  };
}

// ── EARS ───────────────────────────────────────────────────────────────────
function earProfile(E, type) {
  const pts = [];
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    let r;
    if (type === 'bear') r = E.r * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.15) / 0.85, 2))) * (t < 0.15 ? 1 : 1);
    else if (type === 'bunny') r = E.r * 0.55 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.98 + 0.02)), 0.55) + 0.0001;
    else {
      // cat: convex soft triangle whose tip is a circle of radius tipR
      const y = t * E.h, yc = E.h - E.tipR;
      r = E.r * Math.pow(1 - t, E.round);
      if (y > yc - E.tipR) r = Math.min(Math.max(r, 0), Math.sqrt(Math.max(0, E.tipR * E.tipR - Math.max(0, y - yc) ** 2)) + Math.max(0, yc - y) * 0.9);
    }
    pts.push(new THREE.Vector2(Math.max(r, 0.0001), t * E.h * (type === 'bunny' ? 2.2 : type === 'bear' ? 0.62 : 1)));
  }
  pts[0].x = 0.0001; pts.unshift(new THREE.Vector2(0.0001, 0));
  pts[pts.length - 1].x = 0.0001;
  return pts;
}

// ── BODY ───────────────────────────────────────────────────────────────────
// body lathe radius at profile parameter t (0 = bottom, 1 = top); shared by the mesh and limb attachment
export function bodyRadius(B, t) {
  const shape = 1 + (B.chest || 0) * Math.exp(-(((t - 0.72) / 0.14) ** 2)) + (B.shoulders || 0) * Math.exp(-(((t - 0.86) / 0.09) ** 2)) + (B.hips || 0) * Math.exp(-(((t - 0.28) / 0.18) ** 2)) - (B.waist || 0) * Math.exp(-(((t - 0.38) / 0.14) ** 2));
  // powBottom (optional): a separate, lower power for the lower half -> flat-bottomed pelvis (humans)
  let pw = B.powBottom != null ? mix(B.powBottom, B.pow, smooth(0.25, 0.6, t)) : B.pow;
  if (B.powTop != null) pw = mix(pw, B.powTop, smooth(0.55, 0.9, t)); // sloped shoulders: the top domes up to the neckline
  // hem (sweaters): a rolled band that stands proud just above body.beltY
  const hem = B.hem ? 1 + B.hem * Math.exp(-((((B.y0 + t * (B.y1 - B.y0)) - (B.beltY + B.hemH * 0.5)) / (B.hemH * 0.5)) ** 4)) : 1;
  // under (sweaters): below the hem the torso steps IN to the trouser pelvis, so the ribbed band overhangs it
  const under = B.under && B.beltY != null ? mix(B.under, 1, smooth(B.beltY - 0.012, B.beltY + 0.006, B.y0 + t * (B.y1 - B.y0))) : 1;
  const hipIn = B.hipIn != null ? mix(B.hipIn, 1, smooth(0, B.hipInH ?? 0.4, t)) : 1; // bottom narrows onto the trouser lap
  return B.r * Math.pow(Math.max(0, Math.sin(Math.PI * t)), pw) * (1 - B.taper * t) * shape * hem * under * hipIn + 0.0001;
}
export const bodyRadiusAtY = (B, y) => bodyRadius(B, Math.min(1, Math.max(0, (y - B.y0) / (B.y1 - B.y0))));

function bodyGeometry(B) {
  const pts = [];
  const N = 80;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    // chest / waist / shoulders / hips: optional gaussian bumps on the profile (see bodyRadius)
    pts.push(new THREE.Vector2(bodyRadius(B, t), mix(B.y0, B.y1, t)));
  }
  const geo = new THREE.LatheGeometry(pts, 96);
  geo.rotateY(Math.PI);
  geo.scale(1, 1, B.zScale);
  if (B.zBottom != null) { // side profile: front-back depth tapers from zScale (chest) to zBottom (hem) -> flows into the legs
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) - B.y0) / (B.y1 - B.y0);
      p.setZ(i, p.getZ(i) * mix(B.zBottom / B.zScale, 1, smooth(0.0, B.zTop ?? 0.75, t)));
    }
  }
  return weldNormals(geo);
}

function bodyPainter(P) {
  const C = { fur: hex(P.colors.body || P.colors.fur), stripe: hex(P.colors.stripe), cream: hex(P.colors.belly || P.colors.cream),
    pants: hex(P.colors.leg || P.colors.fur), skin: hex(P.colors.fur) };
  const B = P.body;
  return (p, n, uv, out) => {
    out[0] = C.fur[0]; out[1] = C.fur[1]; out[2] = C.fur[2];
    if (B.beltY != null) mixRGB(out, C.pants, 1 - smooth(B.beltY - 0.01, B.beltY + 0.01, p.y));
    if (P.knit && (B.beltY == null || p.y > B.beltY)) { // rib-knit sweater: vertical ribs, stronger in hem/collar bands
      const K = P.knit, az = Math.atan2(p.x, p.z);
      const band = (B.beltY != null && p.y < B.beltY + B.hemH) || (B.collarY != null && p.y > B.collarY - K.collarH) ? 1 : 0;
      const rib = Math.sin(az * (band ? K.bandRibs : K.ribs));
      const kk = 1 + (band ? K.bandAmp : K.amp) * rib - (band ? K.bandDark : 0);
      out[0] *= kk; out[1] *= kk; out[2] *= kk;
      if (B.beltY != null) { const e = Math.abs(p.y - (B.beltY + B.hemH)); const g = 1 - 0.12 * smooth(0.012, 0.0, e); out[0] *= g; out[1] *= g; out[2] *= g; }
      if (K.pattern) { // fair-isle colour-work band(s) round the chest (knit.pattern = { color, color2, cell, at: [fractions hem→collar] })
        const Pt = K.pattern, lo = B.beltY + B.hemH, hi = B.collarY - K.collarH, Hh = fairIsleHeight(Pt);
        for (const f of [].concat(Pt.at ?? 0.6)) {
          const yb = mix(lo, hi, f) - Hh / 2, r = fairIsle(Pt, fairIsleU(Pt, az, B.r), p.y - yb);
          if (r) { const c = hex(r[1]); mixRGB(out, [c[0] * kk, c[1] * kk, c[2] * kk], r[0]); }
        }
      }
    }
    if (B.vneck && p.z > 0) { // shirt / nightgown showing between coat lapels or a robe's shawl collar
      const V = B.vneck, w = V.w * smooth(V.y0, V.y1, p.y) ; mixRGB(out, hex(V.color), p.y > V.y0 ? smooth(w + 0.008, w - 0.008, Math.abs(p.x)) : 0);
    }
    if (B.collarY != null) mixRGB(out, C.skin, smooth(B.collarY - 0.01, B.collarY + 0.01, p.y + (B.collarV || 0) * smooth(0.25, 0.0, Math.abs(p.x)) * (p.z > 0 ? 1 : 0)));
    if (P.stripes && p.z < 0.05) {
      let s = 0;
      // heights relative to the body span (toy body 0.2..1.55 -> 1.05 / 0.8, unchanged)
      for (const [f0, w] of [[0.63, 0.055], [0.444, 0.06]]) {
        const y0 = mix(B.y0, B.y1, f0);
        s = Math.max(s, band(Math.abs(p.y - y0 - 0.03 * (p.x * p.x)), w * mix(1, 0.4, smooth(0.15, 0.38, Math.abs(p.x)))) * smooth(0.05, -0.12, p.z));
      }
      mixRGB(out, C.stripe, s);
    }
    // belly: egg-shaped patch, fuller at the bottom
    const yy = (p.y - B.bellyY) / B.bellyH;
    const w = B.bellyW * (1 + 0.12 * -yy);
    const e = Math.hypot(p.x / w, yy);
    if (B.belly !== false) mixRGB(out, C.cream, (1 - smooth(0.985, 1.015, e)) * smooth(0.0, 0.12, p.z));
    finish(out, p, n, P, 0.06);
  };
}

// ── LIMBS / TAIL ───────────────────────────────────────────────────────────
function armGeometry(A) {
  const len = Math.hypot(A.ex - A.sx, A.ey - A.sy);
  const geo = new THREE.CapsuleGeometry(A.r, len, 16, 48);
  geo.rotateY(Math.PI);
  // swell the paw end
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    let k = 1 + A.paw * smooth(-len * 0.15, -len * 0.55, y);
    if (A.puff || A.gather) { // knit sleeve: balloons over the forearm, gathered into the ribbed cuff band
      const yp = y - len / 2, cy = -len * (A.cuff ?? 0.93), cH = A.cuffH ?? 0.12;
      const f = Math.min(1, Math.max(0, yp / (cy + cH)));          // 0 at the shoulder .. 1 at the cuff band top
      k *= 1 + (A.puff || 0) * Math.sin(Math.PI * Math.pow(f, 0.6)); // fullest over the forearm
      k *= 1 - (A.gather || 0) * (1 - smooth(cy + cH - 0.015, cy + cH + 0.025, yp));
    }
    if (A.taper) k *= 1 - A.taper * smooth(A.taperFrom ?? 0.15, 1, Math.min(1, Math.max(0, (len / 2 - y) / len))); // sleeve narrows toward the wrist
    pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k);
    if (y < -len * 0.5) pos.setY(i, y - (k - 1) * A.r * 0.5);
    if (A.openEnd && pos.getY(i) < -len / 2) pos.setY(i, -len / 2 + (pos.getY(i) + len / 2) * A.openEnd); // flattened sleeve end (hands come out of it)
  }
  if (A.flipX || A.flipZ) geo.scale(A.flipX || 1, 1, A.flipZ || 1); // flatten into a flipper (thin outward, broad front-back)
  geo.translate(0, -len / 2, 0); // pivot at shoulder
  return { geo: weldNormals(geo), len };
}

function limbPainter(P, creamBelowY, tipColor, baseColor, opts = {}) {
  const C = { fur: hex(baseColor || P.colors.limb || P.colors.fur), cream: hex(tipColor || P.colors.paw || P.colors.cream) };
  return (p, n, uv, out, ex) => {
    out[0] = C.fur[0]; out[1] = C.fur[1]; out[2] = C.fur[2];
    const py = opts.useRest && ex != null ? ex : p.y; // draped trousers: cuff lines follow the pre-drape height
    if (opts.knit && P.knit) { // knit sleeve: ribs, ribbed cuff band just above the hand
      const K = P.knit, az = Math.atan2(p.x, p.z), cy = opts.cuffY ?? creamBelowY, band = p.y < cy + K.cuffH;
      const kk = 1 + (band ? K.bandAmp : K.amp) * Math.sin(az * (band ? K.cuffRibs : K.sleeveRibs)) - (band ? K.bandDark : 0);
      out[0] *= kk; out[1] *= kk; out[2] *= kk;
      const g = 1 - 0.12 * smooth(0.012, 0.0, Math.abs(p.y - (cy + K.cuffH))); out[0] *= g; out[1] *= g; out[2] *= g;
      if (K.pattern && K.pattern.sleeve !== false) { // matching colour-work band just above the cuff
        const r = fairIsle(K.pattern, fairIsleU(K.pattern, az, P.arms.r), p.y - (cy + K.cuffH + (K.pattern.sleeveOff ?? 0.05)));
        if (r) { const c = hex(r[1]); mixRGB(out, [c[0] * kk, c[1] * kk, c[2] * kk], r[0]); }
      }
    }
    if (opts.plaid) { // tartan pyjamas: wide bands + thin overcheck; half-weight where only one direction crosses
      const K = opts.plaid, s = K.cell ?? 0.17, u = (Math.atan2(p.x, p.z) * (K.r ?? 0.2)) / s, v = py / s;
      const t = (x, c, w) => { const d = Math.abs(((x - c) % 1 + 1.5) % 1 - 0.5); return smooth(w + 0.03, w - 0.03, d); };
      const wide = (t(u, 0.5, 0.2) + t(v, 0.5, 0.2)) / 2, thin = Math.max(t(u, 0, 0.035), t(v, 0, 0.035));
      mixRGB(out, hex(K.color2), wide * 0.9); mixRGB(out, hex(K.line), thin * 0.75);
    }
    if (opts.crease && (!opts.legCuff || py > opts.legCuff.y1 + 0.01)) { // pressed trouser crease, front and back
      const az = Math.abs(Math.atan2(p.x, p.z)), d = Math.min(az, Math.PI - az);
      const g = 1 - opts.crease * smooth(0.06, 0.0, d) + 0.5 * opts.crease * smooth(0.12, 0.06, d) * smooth(0.0, 0.06, d);
      out[0] *= g; out[1] *= g; out[2] *= g;
    }
    if (opts.legCuff) { // rolled trouser cuff: crease lines at its top and bottom
      const L = opts.legCuff, e = Math.min(Math.abs(py - L.y0), Math.abs(py - L.y1));
      const g = 1 - 0.14 * smooth(0.014, 0.0, e); out[0] *= g; out[1] *= g; out[2] *= g;
    }
    if (creamBelowY !== null) mixRGB(out, C.cream, 1 - smooth(creamBelowY - 0.012, creamBelowY + 0.012, p.y));
    if (opts.sock) { // knee socks: knit colour below sock.y with a ribbed top band
      const K = opts.sock, sc = hex(K.color), m = 1 - smooth(K.y - 0.006, K.y + 0.006, p.y);
      if (m > 0) {
        const band = p.y > K.y - (K.band ?? 0.08), az = Math.atan2(p.x, p.z);
        const kk = 1 + (band ? 0.1 : 0.035) * Math.sin(az * (band ? 48 : 30)) - (band ? 0.03 : 0);
        mixRGB(out, [sc[0] * kk, sc[1] * kk, sc[2] * kk], m);
        const g = 1 - 0.1 * smooth(0.01, 0.0, Math.abs(p.y - (K.y - (K.band ?? 0.08)))); out[0] *= g; out[1] *= g; out[2] *= g;
      }
    }
    finish(out, p, n, P, 0.08);
  };
}

// Penguin / bird flipper: a flat tapered blade (broad at the root, narrow rounded tip),
// lathed then flattened. Pivot at the root, hangs along -y; curve sweeps the tip backward.
function flipperGeometry(A) {
  const len = Math.hypot(A.ex - A.sx, A.ey - A.sy);
  const tip = A.tip ?? 0.3, N = 60, pts = [];
  for (let i = 0; i <= N; i++) {
    const t = 1 - i / N; // tip (t=1, bottom) -> root (t=0, top)
    let r = A.r * mix(1, tip, Math.pow(t, 0.9));
    if (t > 0.82) r *= Math.sqrt(Math.max(0, 1 - ((t - 0.82) / 0.18) ** 2)); // rounded tip
    pts.push(new THREE.Vector2(Math.max(r, 0.0001), -t * len));
  }
  // dome the root so it buries cleanly in the body
  for (let i = 1; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(A.r * Math.cos(a), 0.0001), A.r * 0.5 * Math.sin(a))); }
  const geo = new THREE.LatheGeometry(pts, 48);
  geo.rotateY(Math.PI);
  geo.scale(A.flipX ?? 0.3, 1, A.flipZ ?? 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, -pos.getY(i) / len);
    pos.setZ(i, pos.getZ(i) - (A.curve ?? 0) * t * t);
  }
  return { geo: weldNormals(geo), len };
}

function legGeometry(L, F, S, shoeGeo) {
  // profile (radius, y): flat sole -> rounded foot rim -> ankle -> leg column -> cap (hidden in body)
  // with shoes: the leg is a plain trouser tube whose closed bottom ends INSIDE the shoe
  const yb = S && S.enabled ? (L.hemY ?? S.h * 0.55) : 0; // trouser hem height (inside the shoe at the front, just off the floor behind)
  const ctrl = S && S.enabled ? [
    [0.0001, yb], [L.r * 0.9, yb], [L.r * (L.hemFlare ?? 1.02), yb + 0.03], [L.r, yb + 0.2], [L.r, L.top * 0.75],
    [L.r, L.top], [L.r * 0.6, L.top + L.r * 0.5], [0.0001, L.top + L.r * 0.62],
  ].map(([r, y]) => new THREE.Vector2(r, y)) : [
    [0.0001, 0], [F.r * 0.55, 0], [F.r * 0.86, 0.006], [F.r * 0.98, 0.03], [F.r, F.h * 0.5],
    [F.r * 0.96, F.h * 0.85], [L.r * 1.0, F.h * 1.25], [L.r * 0.97, F.h * 1.7], [L.r, L.top * 0.75],
    [L.r, L.top], [L.r * 0.6, L.top + L.r * 0.5], [0.0001, L.top + L.r * 0.62],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const prof = new THREE.SplineCurve(ctrl).getSpacedPoints(90);
  prof[0].set(0.0001, yb); prof[prof.length - 1].x = 0.0001;
  for (const v of prof) if (v.y < yb) v.y = yb;
  const geo = new THREE.LatheGeometry(prof, 72);
  geo.rotateY(Math.PI);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), z = pos.getZ(i);
    const w = S && S.enabled ? 0 : smooth(F.h * 2.0, F.h * 0.55, y); // 1 in the foot, 0 up the leg
    // thighs (humans): the leg swells toward its top so the pair fills the crotch under the torso
    let th = 1 + (L.thigh || 0) * smooth(L.top * 0.45, L.top * 0.95, y);
    if (L.flare) th *= 1 + L.flare * (1 - smooth(0, L.top, y)); // wide-leg trousers: flare toward the hem
    if (L.tuckY != null) th *= mix(1, L.tuck ?? 0.7, smooth(L.tuckY - 0.06, L.tuckY + 0.1, y)); // leg tops slim down inside the sweater
    if (L.cuff) th *= 1 + L.cuff.bump * smooth(L.cuff.y0 - 0.015, L.cuff.y0 + 0.01, y) * (1 - smooth(L.cuff.y1 - 0.01, L.cuff.y1 + 0.015, y)); // rolled cuff
    if (L.hemTilt && S && S.enabled) { // trouser hem rests on the shoe at the front, drops toward the heel at the back
      const k = (1 - smooth(yb, yb + 0.18, y)) * Math.max(0, -z) / L.r;
      pos.setY(i, y - L.hemTilt * k);
    }
    pos.setZ(i, z * th * (1 + F.stretch * w * (z > 0 ? 1.25 : 0.6)) + F.fwd * w);
    pos.setX(i, pos.getX(i) * th * (1 + 0.04 * w));
  }
  const rest = new Float32Array(pos.count); for (let i = 0; i < pos.count; i++) rest[i] = pos.getY(i);
  geo.setAttribute('rest', new THREE.BufferAttribute(rest, 1)); // pre-drape height: cuff lines are painted from this
  if (L.drape && shoeGeo) drapeOnShoe(geo, prof.length, L, yb, shoeGeo);
  return weldNormals(geo);
}

// Seat / lap (trousers), part 1: below the lap (seat.y) each leg's INNER side pulls in by seat.gap so the legs part
// cleanly under the crotch. At seat.y and above the leg is a plain round tube, matching the lap mesh's bottom ring.
function seatDeform(g, side, L) {
  const S = L.seat, pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), xin = -side * x;
    if (xin <= 0) continue;
    const R = Math.hypot(x, z); if (R < 1e-4) continue;
    const w = 1 - smooth(S.y - (S.soft ?? 0.25), S.y, y);
    pos.setX(i, -side * xin * (1 - (S.gap ?? 0.2) * w * smooth(0.25, 0.9, xin / R)));
  }
  for (let i = 0; i < pos.count; i++) { // inside the lap the tube slims a little so it never pokes through when the thigh swings
    const k = 1 - (S.slim ?? 0.1) * smooth(S.y + 0.03, S.y + 0.12, pos.getY(i));
    pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k);
  }
  pos.needsUpdate = true; weldNormals(g);
}

// trouser leg radius at height y (same factors as legGeometry's tube section, without the cuff/drape)
function legRadiusAt(L, y, tuck = true) {
  let th = 1 + (L.thigh || 0) * smooth(L.top * 0.45, L.top * 0.95, y);
  if (L.flare) th *= 1 + L.flare * (1 - smooth(0, L.top, y));
  if (tuck && L.tuckY != null) th *= mix(1, L.tuck ?? 0.7, smooth(L.tuckY - 0.06, L.tuckY + 0.1, y));
  return L.r * th;
}

// Seat / lap (trousers), part 2: ONE mesh over both thighs from the crotch (seat.y) up inside the sweater (seat.top).
// Each height's cross-section is the smooth-union of the two leg circles; the blend radius k grows from 0 at the bottom
// (=> the ring is exactly the two leg tubes, so the join to the legs is seamless) to seat.k above seat.y + seat.kH
// (=> one rounded lap with no groove; the inverted-U crotch forms where k fades out). Radii are found per angle by
// bisection along a ray from the centre (the union is star-shaped because the leg circles overlap at x=0).
function seatGeometry(L) {
  const S = L.seat, y0 = S.y, y1 = S.top ?? L.tuckY, NA = 160, NY = 48, eps = S.eps ?? 0.004;
  const smin = (a, b, k) => { if (k <= 1e-5) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const pos = [], uv = [], ix = [];
  for (let j = 0; j <= NY; j++) {
    const v = j / NY, y = mix(y0, y1, v), r = (legRadiusAt(L, y, false) + eps * smooth(0, 0.3, v) + 0.0015) * mix(1, S.tuck ?? 1, smooth(S.tuckY - 0.06, S.tuckY + 0.05, y)); // tucks up under the sweater hem
    const k = (S.k ?? 0.2) * smooth(0, S.kH ?? 0.18, y - y0);
    const sdf = (x, z) => smin(Math.hypot(x - L.x, z) - r, Math.hypot(x + L.x, z) - r, k);
    for (let i = 0; i <= NA; i++) {
      const a = (i / NA) * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a);
      let lo = 0, hi = 1.2;
      for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (sdf(dx * m, dz * m) < 0) lo = m; else hi = m; }
      pos.push(dx * lo, y, dz * lo * mix(1, S.zTop ?? 1, smooth(0, 0.25, y - y0))); uv.push(i / NA, v); // flatter front-back toward the hem
    }
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) {
    const a = j * (NA + 1) + i, b = a + NA + 1;
    ix.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(ix);
  return weldNormals(geo);
}

// Pleated skirt: a flared open tube from inside the sweater hem (top) to the hem (y), elliptical section whose
// footprint at the top matches the sweater's flat hem (rTop / zTop) and flares to rBot / zBot. Box pleats = a
// triangle wave on the radius that opens up toward the hem; folds darkened in the bake. Double-sided.
function skirtGeometry(K) {
  const NA = 192, NY = 40, pos = [], uv = [], ix = [];
  for (let j = 0; j <= NY; j++) {
    const v = j / NY, y = mix(K.top, K.y, v), e = Math.pow(v, K.bell ?? 0.8);
    for (let i = 0; i <= NA; i++) {
      const a = (i / NA) * Math.PI * 2, ph = (a * K.pleats / (Math.PI * 2)) % 1;
      const tri = 1 - 2 * Math.abs(ph - 0.5);                               // 0 at fold-in, 1 at fold-out
      const aw = Math.atan2(Math.sin(a), Math.cos(a)), lap = K.wrap ? K.wrap * smooth(-0.02, 0.02, aw - (K.wrapAz ?? 0.1)) * smooth(2.4, 0.8, aw) : 0; // coat / robe: one front panel lies over the other
      const r = mix(K.rTop, K.rBot, e) * (1 + K.depth * (tri - 0.5) * smooth(0.05, 0.5, v)) + lap;
      pos.push(Math.sin(a) * r, y, Math.cos(a) * r * mix(K.zTop, K.zBot, e)); uv.push(i / NA, v);
    }
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  return weldNormals(g);
}

// Gravity drape: every lathe column's hem is dropped straight down until it lands — on the shoe where the shoe is
// under it (instep / toe / heel), else almost to the floor. The rolled cuff moves with the hem as one band and
// the offset fades out above it; offsets are smoothed around the leg so the hem line has no steps.
function drapeOnShoe(geo, nPts, L, yb, shoeGeo) {
  const pos = geo.attributes.position, cols = pos.count / nPts;
  const shoe = new THREE.Mesh(shoeGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  shoe.updateMatrixWorld(true);
  const rc = new THREE.Raycaster(), o = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
  const D = L.drape, off = new Float32Array(cols);
  for (let c = 0; c < cols; c++) {
    let best = 0, bx = 0, bz = 0; // the hem ring vertex = widest point near the bottom of the column
    for (let j = 0; j < Math.ceil(nPts * 0.2); j++) {
      const k = c * nPts + j, r = Math.hypot(pos.getX(k), pos.getZ(k));
      if (r > best) { best = r; bx = pos.getX(k); bz = pos.getZ(k); }
    }
    const pull = D.inset ?? 0.92; // sample a touch inside the hem: the fabric lies ON the shoe, not on its very edge
    rc.set(o.set(bx * pull, 2, bz * pull), down);
    const hit = rc.intersectObject(shoe, false)[0];
    off[c] = (hit ? hit.point.y + (D.gap ?? 0.01) : (D.floor ?? 0.025)) - yb;
  }
  const sm = new Float32Array(cols), W = D.smooth ?? 4;
  for (let c = 0; c < cols; c++) { let a = 0, n = 0; for (let d = -W; d <= W; d++) { const w = 1 - Math.abs(d) / (W + 1); a += off[(c + d + cols) % cols] * w; n += w; } sm[c] = a / n; }
  const top = (L.cuff ? L.cuff.y1 : yb + 0.15), fade = D.fade ?? 0.3;
  for (let c = 0; c < cols; c++) for (let j = 0; j < nPts; j++) {
    const k = c * nPts + j, y = pos.getY(k);
    pos.setY(k, y + sm[c] * (1 - smooth(top, top + fade, y)));
  }
}

function tailGeometry(T) {
  const curve = new THREE.CatmullRomCurve3(T.pts.map((a) => new THREE.Vector3(...a)));
  const seg = 120, rad = 32;
  const geo = new THREE.TubeGeometry(curve, seg, 1, rad, false);
  const pos = geo.attributes.position, uv = geo.attributes.uv, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i);
    curve.getPointAt(u, c);
    v.fromBufferAttribute(pos, i).sub(c);
    v.setLength(mix(T.r, T.tipR, u));
    pos.setXYZ(i, c.x + v.x, c.y + v.y, c.z + v.z);
  }
  return { geo: weldNormals(geo), curve };
}

function tailPainter(P, T) {
  const C = { fur: hex(P.colors.fur), stripe: hex(P.colors.stripe) };
  return (p, n, uv, out) => {
    out[0] = C.fur[0]; out[1] = C.fur[1]; out[2] = C.fur[2];
    if (P.stripes) {
      const f = uv.x * T.bands + 0.25; // uv.x runs along the tube
      const d = Math.abs(f - Math.round(f));
      mixRGB(out, C.stripe, band(d, 0.2, 0.03) * smooth(0.06, 0.14, uv.x));
    }
    finish(out, p, n, P, 0.06);
  };
}

/**
 * Build a full character. Returns { root, parts, bones, skeleton, textures, setExpression, setHandPose, update }.
 * Rigged: one THREE.Skeleton shared by the skinned body / arms / legs / hands; head (+hair) and
 * shoes ride rigidly on their bones. Bind pose == the modelled pose. See lib/rig.js for the bone tree.
 * Expensive part is baking (≈0.5–2 s); cache/clone the result for crowds.
 */
export function createCritter(overrides = {}) {
  if (overrides.species === 'dog') return createDog(overrides); // four-legged rig (lib/dog.js), same return shape
  const P = deepMerge(CAT_PRESET, overrides);
  const T = P.texSize;
  const root = new THREE.Group(); root.name = P.name;
  const parts = {}, textures = {}, bones = {}, boneList = [];
  const bone = (name, parent, x = 0, y = 0, z = 0) => {
    const b = new THREE.Bone(); b.name = name; b.position.set(x, y, z);
    parent.add(b); bones[name] = b; boneList.push(b); return b;
  };
  const B = P.body, Lg = P.legs, Sh = P.shoes, Hd = P.hands;

  // ── skeleton (positions in root space are noted on the right) ──
  const hipsY = Math.max(Lg.top, B.y0 + 0.05);
  const spineY = mix(B.y0, B.y1, 0.45), chestY = mix(B.y0, B.y1, 0.72), neckY = B.y1 - 0.03;
  const hips = bone('hips', root, 0, hipsY, 0);                         // (0, hipsY)
  const spine = bone('spine', hips, 0, spineY - hipsY, 0);              // (0, spineY)
  const chest = bone('chest', spine, 0, chestY - spineY, 0);            // (0, chestY)
  const headB = bone('head', chest, 0, neckY - chestY, 0);              // (0, neckY)

  // head (+ an alternate blink texture so the face can animate)
  const headGeo = headGeometry(P);
  const bakeHead = (expr) => bakeTexture(headGeo, headPainter(P, drawFace({ ...P.face, expression: expr })), { width: T, height: T / 2, extra: 'lift' });
  textures.head = bakeHead(P.face.expression || 'neutral');
  const head = new THREE.Mesh(headGeo, furMaterial(textures.head, P));
  head.name = 'headMesh';
  const headPivot = new THREE.Group(); headPivot.name = 'headPivot';
  headPivot.position.set(0, P.head.y - neckY, 0);
  headPivot.rotation.x = P.head.tiltX;
  headPivot.scale.setScalar(P.head.scale || 1); // adult proportions: smaller head on a taller body
  headPivot.add(head);
  headB.add(headPivot);
  parts.head = head; parts.headPivot = headPivot;
  // hair: its own mesh on the head (P.hair.mesh), sculpted locks over a thin cap
  let hatMesh = null;
  if (P.hat && P.hat.enabled) { // build the hat first so the hair shell can be squashed under it
    hatMesh = P.hat.type === 'fedora' ? buildFedora(P) : buildHat(P); hatMesh.updateMatrix();
    const inv = hatMesh.matrix.clone().invert(), fwd = hatMesh.matrix, q = new THREE.Vector3(), E = hatMesh.userData.ellipsoid;
    P.hairClamp = (v) => { // v head-local → hat-local; above the brim pull it inside the dome (s ≤ .96)
      q.copy(v).applyMatrix4(inv); if (q.y < E.brimY - 0.04) return false;
      const s = Math.hypot(q.x / E.Rx, q.y / E.Ry, q.z / E.Rz), lim = 0.96 - 0.06 * smooth(E.brimY + 0.06, E.brimY - 0.04, q.y);
      if (s <= lim) return false; q.multiplyScalar(lim / s); v.copy(q.applyMatrix4(fwd)); return true; };
  }
  else if (P.headlamp || P.goggles) P.hairClamp = strapClamp(P, P.headlamp || { tilt: 0, y: 0.34, pad: 0.2, ...P.goggles });
  if (P.hair.enabled && P.hair.mesh) { const hm = buildHairMesh(P, hairMask, mergeGeometries); headPivot.add(hm); parts.hair = hm; }
  // glasses (head-local, rides the head): two torus rims centred on the painted eyes, a bridge arc and short temples that
  // run back into the head; rims turn outward to follow the face (P.glasses = { r, t, z, color, tilt, bridgeY })
  if (P.glasses && P.glasses.enabled) {
    const G = P.glasses, F = P.face, H = P.head, gs = [];
    const frontZ = (x, y) => H.rz * Math.sqrt(Math.max(0.05, 1 - (x / H.rx) ** 2 - (y / H.ry) ** 2));
    for (const side of [-1, 1]) {
      const cx = side * F.eyeX, cy = F.eyeY, cz = frontZ(cx, cy) + (G.z ?? 0.05);
      const rim = new THREE.TorusGeometry(G.r, G.t, 16, 64);
      rim.scale(1, G.ry ?? 0.9, 1);
      rim.rotateY(side * (G.tilt ?? 0.35)); rim.translate(cx, cy, cz); gs.push(rim);
      const ox = cx + side * G.r * Math.cos(G.tilt ?? 0.35), oz = cz - G.r * Math.sin(G.tilt ?? 0.35);
      const tp = new THREE.CatmullRomCurve3([new THREE.Vector3(ox, cy + 0.02, oz), new THREE.Vector3(side * H.rx * 0.93, cy + 0.04, frontZ(H.rx * 0.8, cy) * 0.5), new THREE.Vector3(side * H.rx * 0.9, cy + 0.04, -0.05)]);
      gs.push(new THREE.TubeGeometry(tp, 24, G.t * 0.7, 8, false));
    }
    const bz = frontZ(0, F.eyeY + (G.bridgeY ?? 0.05)) + (G.z ?? 0.05) + 0.01;
    const bc = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-(F.eyeX - G.r * 0.95), F.eyeY + 0.03, bz - 0.02),
      new THREE.Vector3(0, F.eyeY + (G.bridgeY ?? 0.05) + 0.03, bz + 0.01), new THREE.Vector3(F.eyeX - G.r * 0.95, F.eyeY + 0.03, bz - 0.02));
    gs.push(new THREE.TubeGeometry(bc, 16, G.t * 0.8, 8, false));
    gs.forEach((g) => { g.deleteAttribute('uv'); });
    const gm = new THREE.Mesh(mergeGeometries(gs.map((g) => g.toNonIndexed())), new THREE.MeshPhysicalMaterial({ color: G.color || '#5a3a28', roughness: G.roughness ?? 0.35, clearcoat: 0.6, metalness: G.metal ?? 0 }));
    gm.name = 'glasses'; gm.castShadow = true; headPivot.add(gm); parts.glasses = gm;
  }
  // festive head pieces (lib/festive.js): hat (beanie | santa), earmuffs, reindeer antlers — head-local, ride the head
  if (hatMesh) { headPivot.add(hatMesh); parts.hat = hatMesh; }
  if (P.earmuffs && P.earmuffs.enabled) { const em = buildEarmuffs(P, parts.hair); headPivot.add(em); parts.earmuffs = em; }
  if (P.antlers && P.antlers.enabled) { const an = buildAntlers(P); headPivot.add(an); parts.antlers = an; }
  for (const m of buildHeadGear(P)) { headPivot.add(m); parts[m.name] = m; } // story gear (lib/gear.js): clay nose, curlers, headlamp, goggles
  // moustache: one chunky clay tube along the face under the nose — fat on each side, a small dip at the centre, soft
  // tapered tips that droop; flattened against the face (P.moustache = { y, w, r, droop, flat, color })
  if (P.moustache && P.moustache.enabled) {
    const Mo = P.moustache, H = P.head;
    const surf = (x, y) => H.rz * Math.sqrt(Math.max(0.05, 1 - (x / H.rx) ** 2 - (y / H.ry) ** 2));
    const pts = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8 * 2 - 1, x = t * Mo.w, y = Mo.y + 0.025 * (1 - t * t) - (Mo.droop ?? 0.05) * t * t * t * t; // droop < 0 = tips curl up; taper > 1 = needle-sharp tips
      pts.push(new THREE.Vector3(x, y, surf(x, y) + (Mo.r ?? 0.05) * 0.25 + (Mo.z ?? 0)));
    }
    const curve = new THREE.CatmullRomCurve3(pts), TS = 64, RS = 20;
    const g = new THREE.TubeGeometry(curve, TS, 1, RS, false); g.deleteAttribute('uv');
    const pos = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let k = 0; k < pos.count; k++) {
      const i = Math.floor(k / (RS + 1)), u = i / TS; curve.getPointAt(u, c);
      const rad = (Mo.r ?? 0.05) * Math.pow(Math.max(0, Math.sin(Math.PI * u)), Mo.taper ?? 0.55) * (1 - 0.3 * Math.exp(-(((u - 0.5) / 0.07) ** 2)));
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(rad); v.z *= Mo.flat ?? 0.65;
      pos.setXYZ(k, c.x + v.x, c.y + v.y, c.z + v.z);
    }
    g.computeVertexNormals();
    const mm = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: Mo.color, roughness: 0.85, sheen: 0.4, sheenColor: new THREE.Color(Mo.color) }));
    mm.name = 'moustache'; mm.castShadow = true; headPivot.add(mm); parts.moustache = mm;
  }

  // arms (flippers hug the body: root just inside the surface at shoulder height, tip aimed at
  // the surface + blade half-thickness + gap at tip height — no floating gap on pear bodies)
  let A = P.arms;
  if (A.flipper && A.attach !== false) {
    const half = A.r * (A.flipX ?? 0.3);
    A = { ...A, sx: bodyRadiusAtY(B, A.sy) - (A.inset ?? 0.02), ex: bodyRadiusAtY(B, A.ey) + half + (A.gap ?? 0.01) };
  }
  if (Hd.enabled) A = { ...A, paw: 0, openEnd: A.openEnd ?? 0.35 };
  const { geo: ag, len } = A.flipper ? flipperGeometry(A) : armGeometry(A);
  textures.arm = bakeTexture(ag, limbPainter(P, Hd.enabled ? null : -len * (A.cuff ?? 0.93), null, null, { knit: true, cuffY: -len * (A.cuff ?? 0.93) }), { width: 512, height: 512 });
  const am = furMaterial(textures.arm, P);
  const armSides = [];
  for (const side of [-1, 1]) {
    const sfx = side < 0 ? '.R' : '.L';
    const up = bone('upperArm' + sfx, chest, side * A.sx, A.sy - chestY, 0);
    up.rotation.set(-A.ez, 0, side * Math.atan2(A.ex - A.sx, A.sy - A.ey));
    const lo = bone('lowerArm' + sfx, up, 0, -len * 0.5, 0);
    const hand = bone('hand' + sfx, lo, 0, -len * 0.5 - A.r * (A.openEnd ?? 1) + (Hd.enabled ? Hd.sleeveIn : 0), 0);
    armSides.push({ side, sfx, up, lo, hand });
  }
  // legs (+ feet, or shoes on the foot bone)
  const kneeY = Lg.top * 0.5, ankleY = Sh.enabled ? Sh.h * 0.62 : P.feet.h * 0.9;
  const legSides = [];
  for (const side of [-1, 1]) {
    const sfx = side < 0 ? '.R' : '.L';
    const ul = bone('upperLeg' + sfx, hips, side * Lg.x, Lg.top - hipsY, 0); ul.rotation.y = side * P.feet.toeOut;
    const ll = bone('lowerLeg' + sfx, ul, 0, kneeY - Lg.top, 0);
    const ft = bone('foot' + sfx, ll, 0, ankleY - kneeY, 0);
    legSides.push({ side, sfx, ul, ll, ft });
  }
  // hand + finger bones (created before the skeleton so they are part of it)
  const hands = {};
  if (Hd.enabled && !A.flipper) for (const s of armSides) hands[s.sfx] = buildHand(Hd, s.side, s.hand, s.sfx);
  for (const k in hands) for (const b of hands[k].segBones) if (!boneList.includes(b)) { bones[b.name] = b; boneList.push(b); }

  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(boneList); // inverses from the current (= bind) pose
  const idx = (b) => boneList.indexOf(b);
  const toRoot = (b) => b.matrixWorld.clone().premultiply(root.matrixWorld.clone().invert());
  const skinned = (geo, mat, name) => {
    const m = new THREE.SkinnedMesh(geo, mat); m.name = name; m.frustumCulled = false;
    root.add(m); m.bind(skeleton, new THREE.Matrix4()); parts[name] = m; return m;
  };

  // body: hips -> spine -> chest blend up the torso
  const bg = bodyGeometry(B);
  textures.body = bakeTexture(bg, bodyPainter(P), { width: 1024, height: 1024 });
  skinGeometry(bg, (p) => {
    const a = smooth(hipsY - 0.1, spineY, p.y), c = smooth(spineY, chestY + 0.05, p.y);
    return [[idx(hips), 1 - a], [idx(spine), a * (1 - c)], [idx(chest), c]];
  });
  const body = skinned(bg, furMaterial(textures.body, P), 'body');
  // neck: a skin cylinder from inside the sweater up into the head, blended chest -> head bone so it bends with the head
  if (P.neck && P.neck.enabled) {
    const N = P.neck, y0 = N.y0, y1 = P.head.y - P.head.ry * 0.55;
    const ng = new THREE.CylinderGeometry(N.r * (N.topK ?? 0.95), N.r, y1 - y0, 48, 8, true);
    ng.scale(1, 1, N.zK ?? 0.9); ng.translate(0, (y0 + y1) / 2, N.z ?? 0); ng.deleteAttribute('uv');
    skinGeometry(ng, (p) => blend2(idx(chest), idx(headB), p.y, neckY + 0.02, 0.05));
    const nm = new THREE.MeshPhysicalMaterial({ color: P.colors.fur, roughness: P.material.roughness,
      sheen: P.material.sheen, sheenRoughness: P.material.sheenRoughness, sheenColor: new THREE.Color(P.colors.sheen) });
    skinned(ng, nm, 'neck');
  }
  // crewneck: a separate ribbed ring sitting on the sweater at the neckline (rides the chest)
  if (B.crew) {
    const C = B.crew, rr = bodyRadiusAtY(B, C.y) + C.tube * (C.out ?? 0.2);
    const cg = new THREE.TorusGeometry(rr, C.tube, 24, 96); cg.rotateX(Math.PI / 2); cg.scale(1, C.h ?? 1.3, B.zScale * (1 + (C.zOpen ?? 0.04)));
    cg.translate(0, C.y, 0);
    const base = hex(C.color || P.colors.body || P.colors.fur), K = P.knit || { bandRibs: 140, bandAmp: 0.12 };
    textures.crew = bakeTexture(cg, (p, n, uv, out) => {
      const kk = (1 + K.bandAmp * 1.2 * Math.sin(Math.atan2(p.x, p.z) * (C.ribs ?? 110))) * (1 - (C.dark ?? 0.05));
      out[0] = base[0] * kk; out[1] = base[1] * kk; out[2] = base[2] * kk; finish(out, p, n, P, 0.12);
    }, { width: 1024, height: 128 });
    skinGeometry(cg, () => [[idx(chest), 1]]);
    skinned(cg, furMaterial(textures.crew, P), 'crewneck');
  }
  // scarf (lib/festive.js): knit loop on the collar + two striped tails down the front; rides the chest like the crewneck
  if (P.scarf && P.scarf.enabled) {
    const frontZ = (y, x) => { // front surface of the sweater (same depth taper as bodyGeometry)
      const t = (y - B.y0) / (B.y1 - B.y0), r = bodyRadiusAtY(B, y);
      const zf = B.zBottom != null ? B.zScale * mix(B.zBottom / B.zScale, 1, smooth(0.0, B.zTop ?? 0.75, t)) : B.zScale;
      return Math.sqrt(Math.max(0.0001, r * r - x * x)) * zf;
    };
    const sg = scarfGeometry(P, (y) => bodyRadiusAtY(B, y), frontZ);
    skinGeometry(sg, () => [[idx(chest), 1]]);
    skinned(sg, festiveMaterial(0.5), 'scarf');
  }

  // story garments (lib/gear.js): vest, lapels + collar, shawl, belt, buttons, binoculars
  const surfZ = (y) => { const t = (y - B.y0) / (B.y1 - B.y0); return B.zBottom != null ? mix(B.zBottom, B.zScale, smooth(0.0, B.zTop ?? 0.75, t)) : B.zScale; };
  for (const G of buildBodyGear(P, { r: (y) => bodyRadiusAtY(B, y), zf: surfZ })) {
    skinGeometry(G.geo, (p) => {
      if (G.bone === 'chest') return [[idx(chest), 1]]; if (G.bone === 'hips') return [[idx(hips), 1]];
      const a = smooth(hipsY - 0.1, spineY, p.y), c = smooth(spineY, chestY + 0.05, p.y); return [[idx(hips), 1 - a], [idx(spine), a * (1 - c)], [idx(chest), c]]; });
    let mt = G.mat; if (G.painter) { textures[G.name] = bakeTexture(G.geo, G.painter, { width: G.size[0], height: G.size[1] }); mt = furMaterial(textures[G.name], P); mt.sheen = 0.1; mt.side = G.side ?? THREE.FrontSide; }
    skinned(G.geo, mt, G.name);
  }
  for (const D of P.props || []) { const m = holdProp(D, bones['hand.' + D.hand], Hd); parts[m.name] = m; }

  for (const s of armSides) {
    const g = ag.clone(); // arm space: shoulder at 0, hanging along -y
    skinGeometry(g, (p) => blend2(idx(s.up), idx(s.lo), -p.y, len * 0.5, len * 0.18));
    g.applyMatrix4(toRoot(s.up));
    skinned(g, am, 'arm' + s.sfx);
    if (hands[s.sfx]) {
      const H = hands[s.sfx];
      const hg = H.geo, si = hg.attributes.skinIndex; // local segment indices -> skeleton indices
      for (let i = 0; i < si.array.length; i++) si.array[i] = idx(H.segBones[si.array[i]]);
      { // the wrist stub inside the sleeve follows the FOREARM, so a bent wrist can't push it out through the cuff
        const wa = hg.attributes.skinWeight, y = hg.attributes.position, k = Hd.size, lo = idx(s.lo);
        for (let i = 0; i < y.count; i++) { const t = THREE.MathUtils.smoothstep(y.getY(i), -0.012 * k, 0.03 * k); if (!t) continue;
          const top = 0.03 * k; if (y.getY(i) > top) y.setY(i, top + (y.getY(i) - top) * 0.25); // …and stays short: a long stub pierces the sleeve at a sharply bent elbow
          let m = 3; for (let j = 0; j < 4; j++) { wa.array[i * 4 + j] *= 1 - t; if (wa.array[i * 4 + j] < wa.array[i * 4 + m]) m = j; }
          si.array[i * 4 + m] = lo; wa.array[i * 4 + m] = t; }
      }
      hg.applyMatrix4(toRoot(s.hand));
      const hmMat = new THREE.MeshPhysicalMaterial({ color: P.colors.paw || P.colors.fur, roughness: P.material.roughness,
        sheen: P.material.sheen, sheenRoughness: P.material.sheenRoughness, sheenColor: new THREE.Color(P.colors.sheen) });
      skinned(hg, hmMat, 'hand' + s.sfx);
    }
  }

  // legs: ONE lathe per leg (flares into a foot with a flat sole on y=0 unless shoes are on)
  const shoeGeo = Sh.enabled ? shoeGeometry(Sh) : null, shoeMat = Sh.enabled ? shoeMaterial(Sh) : null;
  const lg = legGeometry(Lg, P.feet, Sh, shoeGeo);
  textures.leg = bakeTexture(lg, limbPainter(P, Sh.enabled ? null : P.feet.creamY, P.colors.foot, P.colors.leg, { legCuff: Lg.cuff, crease: Lg.crease || 0, useRest: true, sock: Lg.sock, plaid: Lg.plaid }), { width: 512, height: 512, extra: 'rest' });
  const lm = furMaterial(textures.leg, P);
  for (const s of legSides) {
    const g = lg.clone(); // leg space: sole at y=0 on the leg axis
    if (Lg.seat) seatDeform(g, s.side, Lg);
    skinGeometry(g, (p) => {
      const w = blend2(idx(s.ul), idx(s.ll), -p.y, -kneeY, 0.12);
      if (Sh.enabled) return w;
      const f = 1 - smooth(ankleY - 0.04, ankleY + 0.08, p.y); // the foot part of the lathe rides the foot bone
      return [[w[0][0], w[0][1] * (1 - f)], [w[1][0], w[1][1] * (1 - f)], [idx(s.ft), f]];
    });
    g.applyMatrix4(new THREE.Matrix4().makeRotationY(s.side * P.feet.toeOut).setPosition(s.side * Lg.x, 0, 0));
    skinned(g, lm, 'leg' + s.sfx);
    if (shoeGeo) { // shoe: rigid child of the foot bone, positioned so its sole is on the floor in bind pose
      const own = s.side > 0 ? Sh.left : Sh.right; // odd socks: per-foot colour overrides (same shape)
      const shoe = new THREE.Mesh(own ? shoeGeometry({ ...Sh, ...own }) : shoeGeo, shoeMat); shoe.name = 'shoe' + s.sfx;
      shoe.position.set(0, -ankleY, 0); s.ft.add(shoe); parts[shoe.name] = shoe;
    }
  }

  // lap: one seamless mesh over both thighs; rides the hips at the top, each thigh bone toward its bottom ring
  if (Lg.seat && Sh.enabled) {
    const sg = seatGeometry(Lg), Ls = legSides.find((q) => q.side > 0), Rs = legSides.find((q) => q.side < 0);
    const lp = limbPainter(P, null, P.colors.foot, P.colors.leg, { crease: Lg.crease || 0, plaid: Lg.plaid });
    textures.seat = bakeTexture(sg, (p, n, uv, out) => { // crease painted in leg space of the nearer leg, fading out across the lap
      const sx = p.x >= 0 ? 1 : -1, q = { x: p.x - sx * Lg.x, y: p.y, z: p.z };
      if (Lg.plaid) { const t = -sx * P.feet.toeOut, x = q.x; q.x = x * Math.cos(t) + q.z * Math.sin(t); q.z = q.z * Math.cos(t) - x * Math.sin(t); } // undo toe-out so the tartan lines meet the legs'
      lp(q, n, uv, out);
    }, { width: 1024, height: 256 });
    skinGeometry(sg, (p) => {
      const leg = 1 - smooth(Lg.seat.y + 0.02, Lg.seat.y + (Lg.seat.ride ?? 0.22), p.y); // bottom follows the thighs
      const t = smooth(-0.05, 0.05, p.x);
      return [[idx(hips), 1 - leg], [idx(Ls.ul), leg * t], [idx(Rs.ul), leg * (1 - t)]];
    });
    skinned(sg, lm, 'lap').material = furMaterial(textures.seat, P);
  }

  // skirt: rides the hips at the waist; its lower half leans toward the nearer thigh so walking strides push it
  if (P.skirt && P.skirt.enabled) {
    const K = P.skirt, kg = skirtGeometry(K), Ls = legSides.find((q) => q.side > 0), Rs = legSides.find((q) => q.side < 0);
    const kc = hex(K.color);
    textures.skirt = bakeTexture(kg, (p, n, uv, out) => {
      const ph = (uv.x * K.pleats) % 1, tri = 1 - 2 * Math.abs(ph - 0.5);
      const fold = 1 - (K.fold ?? 0.22) * smooth(0.25, 0.0, tri) * smooth(0.0, 0.4, uv.y);     // shadow in each inner fold
      const hem = 1 - 0.12 * smooth(0.012, 0.0, Math.abs(uv.y - 0.93)) - 0.06 * smooth(0.9, 1.0, uv.y); // stitched hem line
      const sheen = 1 + 0.05 * smooth(0.7, 1.0, tri);
      out[0] = kc[0] * fold * hem * sheen; out[1] = kc[1] * fold * hem * sheen; out[2] = kc[2] * fold * hem * sheen;
      if (K.wrap) { const a = Math.atan2(p.x, p.z) - (K.wrapAz ?? 0.1), g = 1 - 0.45 * smooth(0.025, 0.0, Math.abs(a)); out[0] *= g; out[1] *= g; out[2] *= g; }
      finish(out, p, n, P, 0.05);
    }, { width: 1024, height: 256 });
    skinGeometry(kg, (p) => {
      const v = (K.top - p.y) / (K.top - K.y), leg = (K.ride ?? 0.5) * smooth(0.15, 1, v), t = smooth(-0.08, 0.08, p.x);
      return [[idx(hips), 1 - leg], [idx(Ls.ul), leg * t], [idx(Rs.ul), leg * (1 - t)]];
    });
    const km = furMaterial(textures.skirt, P); km.side = THREE.DoubleSide;
    skinned(kg, km, 'skirt');
  }

  // tail (rides the hips)
  if (P.tail.enabled) {
    const { geo: tg, curve } = tailGeometry(P.tail);
    textures.tail = bakeTexture(tg, tailPainter(P, P.tail), { width: 1024, height: 256 });
    const tm = furMaterial(textures.tail, P);
    const tail = new THREE.Group(); tail.name = 'tail';
    tail.add(new THREE.Mesh(tg, tm));
    const tip = new THREE.Mesh(new THREE.SphereGeometry(P.tail.tipR, 32, 16), new THREE.MeshPhysicalMaterial().copy(tm));
    tip.material.map = null; tip.material.color.set(P.colors.fur);
    tip.position.copy(curve.getPointAt(1));
    tail.add(tip);
    tail.position.y = -hipsY; hips.add(tail); parts.tail = tail;
  }

  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // fingers: apply the preset's hand pose (the bind pose is flat; e.g. curl 0.85 = loose fist)
  if (P.binoculars && P.binoculars.at === 'eyes') for (const k in hands) bones['hand' + k].userData.grip = solveGrip(Hd, k === '.L' ? 1 : -1, { kind: 'wrap', r: 0.085 * (P.binoculars.size ?? 1) }); // hands close round the barrels (pose 'les')
  const poseHand = (sfx, pose) => { if (hands[sfx]) setHandPose(hands[sfx].chains, Hd, pose); };
  for (const k in hands) poseHand(k, {});

  // ── animation helpers ──
  let blinkTex = null, blinkT = 2 + Math.random() * 2;
  const state = { blinking: false };
  function setExpression(expr) {
    textures.head.dispose();
    textures.head = bakeHead(expr);
    head.material.map = textures.head; head.material.needsUpdate = true;
  }
  const rest = { chestY: chest.position.y, pivotY: headPivot.position.y };
  function update(t, dt) {
    // idle: breathe (chest rises, shoulders follow), head sway, tail swish, blink
    chest.position.y = rest.chestY + Math.sin(t * 2.2) * 0.008;
    headB.rotation.z = Math.sin(t * 1.1) * 0.04;
    headB.rotation.y = Math.sin(t * 0.7) * 0.08;
    headPivot.position.y = rest.pivotY + Math.sin(t * 2.2 + 0.4) * 0.006;
    if (parts.tail) parts.tail.rotation.y = Math.sin(t * 1.6) * 0.12;
    blinkT -= dt;
    if (blinkT < 0 && !state.blinking) {
      blinkTex = blinkTex || bakeTexture(headGeo, headPainter(P, drawFace({ ...P.face, expression: 'blink' })), { width: T / 2, height: T / 4, extra: 'lift' });
      head.material.map = blinkTex; state.blinking = true; blinkT = 0.12;
    } else if (blinkT < 0 && state.blinking) {
      head.material.map = textures.head; state.blinking = false; blinkT = 2.5 + Math.random() * 3;
    }
  }
  return { root, parts, bones, skeleton, textures, params: P, setExpression, setHandPose: poseHand, update };
}
