// Procedural chibi "vinyl / flocked toy" critter with a baked face.
// Units: 1 unit ≈ 201 px of the reference front view; feet on y=0, faces +Z.
import * as THREE from 'three';
import { bakeTexture, weldNormals, sampler, smooth, mix, mixRGB, hex, segDist, hash3, clamp } from './bake.js';
import { drawFace } from './face.js';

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
  material: { roughness: 0.8, sheen: 0.55, sheenRoughness: 0.45, grain: 0.03 },
  face: {}, // overrides for FACE_DEFAULTS
  texSize: 2048,
};

export function deepMerge(a, b) {
  const o = Array.isArray(a) ? [...a] : { ...a };
  for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] ? deepMerge(a[k], b[k]) : b[k];
  return o;
}

function furMaterial(map, P) {
  return new THREE.MeshPhysicalMaterial({
    map, roughness: P.material.roughness, metalness: 0,
    sheen: P.material.sheen, sheenRoughness: P.material.sheenRoughness,
    sheenColor: new THREE.Color(P.colors.sheen),
    clearcoat: P.material.clearcoat || 0, clearcoatRoughness: P.material.clearcoatRoughness ?? 0.4,
  });
}

// fabric / flock grain + very light baked occlusion (underside darker)
function finish(out, p, n, P, ao = 0.10) {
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
    mk([0, B.y, B.z], [B.pitch, 0, 0], earHeightField(B, 'bear'), B.flat, B.blend, 'bun');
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
export function hairMask(Hr, d) {
  const az = Math.atan2(d.x, d.z), a = Math.abs(az) / Math.PI; // 0 = front, 1 = back
  let h = a < 0.5 ? mix(Hr.front, Hr.side, smooth(0, 0.5, a)) : mix(Hr.side, Hr.back, smooth(0.5, 1, a));
  if (Hr.fringe) h -= Hr.fringe * (1 - smooth(0.1, 0.3, a)) * (0.65 + 0.35 * Math.abs(Math.cos(az * Hr.fringeN * 2)));
  if (Hr.partH) h += Hr.partH * Math.exp(-(((az - Hr.part) / Hr.partW) ** 2));
  return smooth(h - Hr.edge, h + Hr.edge, d.y);
}
const _hd = new THREE.Vector3();
const hairDir = (H, x, y, z) => _hd.set(x / H.rx, y / H.ry, z / H.rz).normalize();

function headGeometry(P) {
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
    if (P.hair.enabled) {
      const d = hairDir(H, x, y, z), m = hairMask(P.hair, d);
      if (m > 0) {
        // thinner toward the nape (taper) so the back doesn't end in a mushroom-cap ledge
        const nape = mix(1, smooth(P.hair.back - 0.05, P.hair.back + 0.6, d.y), P.hair.taper ?? 0.8);
        const k = 1 + (P.hair.thick * m * nape * (1 + P.hair.top * Math.max(0, d.y))) / Math.hypot(x, y, z); x *= k; y *= k; z *= k;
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

function headPainter(P, faceArt) {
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
    if (P.hair.enabled) {
      const d = hairDir(H, p.x, p.y, p.z);
      const m = Math.max(hairMask(P.hair, d) * (1 - ear), bun);
      if (m > 0) {
        // strand streaks along the hair flow + darker near the hairline edge
        const az = Math.atan2(d.x, d.z);
        const st = 1 + P.hair.streak * (Math.sin(az * 46 + d.y * 7) + 0.5 * Math.sin(az * 97 - d.y * 13));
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
  const pw = B.powBottom != null ? mix(B.powBottom, B.pow, smooth(0.25, 0.6, t)) : B.pow;
  return B.r * Math.pow(Math.max(0, Math.sin(Math.PI * t)), pw) * (1 - B.taper * t) * shape + 0.0001;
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
  return weldNormals(geo);
}

function bodyPainter(P) {
  const C = { fur: hex(P.colors.body || P.colors.fur), stripe: hex(P.colors.stripe), cream: hex(P.colors.belly || P.colors.cream),
    pants: hex(P.colors.leg || P.colors.fur), skin: hex(P.colors.fur) };
  const B = P.body;
  return (p, n, uv, out) => {
    out[0] = C.fur[0]; out[1] = C.fur[1]; out[2] = C.fur[2];
    if (B.beltY != null) mixRGB(out, C.pants, 1 - smooth(B.beltY - 0.01, B.beltY + 0.01, p.y));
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
    const k = 1 + A.paw * smooth(-len * 0.15, -len * 0.55, y);
    pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k);
    if (y < -len * 0.5) pos.setY(i, y - (k - 1) * A.r * 0.5);
  }
  if (A.flipX || A.flipZ) geo.scale(A.flipX || 1, 1, A.flipZ || 1); // flatten into a flipper (thin outward, broad front-back)
  geo.translate(0, -len / 2, 0); // pivot at shoulder
  return { geo: weldNormals(geo), len };
}

function limbPainter(P, creamBelowY, tipColor, baseColor) {
  const C = { fur: hex(baseColor || P.colors.limb || P.colors.fur), cream: hex(tipColor || P.colors.paw || P.colors.cream) };
  return (p, n, uv, out) => {
    out[0] = C.fur[0]; out[1] = C.fur[1]; out[2] = C.fur[2];
    if (creamBelowY !== null) mixRGB(out, C.cream, 1 - smooth(creamBelowY - 0.012, creamBelowY + 0.012, p.y));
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

function legGeometry(L, F) {
  // profile (radius, y): flat sole -> rounded foot rim -> ankle -> leg column -> cap (hidden in body)
  const ctrl = [
    [0.0001, 0], [F.r * 0.55, 0], [F.r * 0.86, 0.006], [F.r * 0.98, 0.03], [F.r, F.h * 0.5],
    [F.r * 0.96, F.h * 0.85], [L.r * 1.0, F.h * 1.25], [L.r * 0.97, F.h * 1.7], [L.r, L.top * 0.75],
    [L.r, L.top], [L.r * 0.6, L.top + L.r * 0.5], [0.0001, L.top + L.r * 0.62],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const prof = new THREE.SplineCurve(ctrl).getSpacedPoints(90);
  prof[0].set(0.0001, 0); prof[prof.length - 1].x = 0.0001;
  for (const v of prof) if (v.y < 0) v.y = 0;
  const geo = new THREE.LatheGeometry(prof, 72);
  geo.rotateY(Math.PI);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), z = pos.getZ(i);
    const w = smooth(F.h * 2.0, F.h * 0.55, y); // 1 in the foot, 0 up the leg
    // thighs (humans): the leg swells toward its top so the pair fills the crotch under the torso
    const th = 1 + (L.thigh || 0) * smooth(L.top * 0.45, L.top * 0.95, y);
    pos.setZ(i, z * th * (1 + F.stretch * w * (z > 0 ? 1.25 : 0.6)) + F.fwd * w);
    pos.setX(i, pos.getX(i) * th * (1 + 0.04 * w));
  }
  return weldNormals(geo);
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
 * Build a full character. Returns { root, parts, textures, setExpression, update }.
 * Expensive part is baking (≈0.5–2 s); cache/clone the result for crowds.
 */
export function createCritter(overrides = {}) {
  const P = deepMerge(CAT_PRESET, overrides);
  const T = P.texSize;
  const root = new THREE.Group(); root.name = P.name;
  const parts = {};
  const textures = {};

  // head (+ an alternate blink texture so the face can animate)
  const headGeo = headGeometry(P);
  const bakeHead = (expr) => bakeTexture(headGeo, headPainter(P, drawFace({ ...P.face, expression: expr })), { width: T, height: T / 2, extra: 'lift' });
  textures.head = bakeHead(P.face.expression || 'neutral');
  const head = new THREE.Mesh(headGeo, furMaterial(textures.head, P));
  head.name = 'head';
  const headPivot = new THREE.Group(); headPivot.name = 'headPivot';
  headPivot.position.set(0, P.head.y, 0);
  headPivot.rotation.x = P.head.tiltX;
  headPivot.scale.setScalar(P.head.scale || 1); // adult proportions: smaller head on a taller body
  headPivot.add(head);
  root.add(headPivot);
  parts.head = head; parts.headPivot = headPivot;

  // ears are part of the head mesh (see headGeometry) — nothing to add here

  // body
  const bg = bodyGeometry(P.body);
  textures.body = bakeTexture(bg, bodyPainter(P), { width: 1024, height: 1024 });
  const body = new THREE.Mesh(bg, furMaterial(textures.body, P));
  body.name = 'body'; root.add(body); parts.body = body;

  // arms
  let A = P.arms;
  // flippers hug the body: put the root just inside the body surface at shoulder height and
  // aim the tip at the surface (+ blade half-thickness + gap) at tip height, so the blade
  // follows the body side whatever its profile (no floating gap on tapered/pear bodies)
  if (A.flipper && A.attach !== false) {
    const half = A.r * (A.flipX ?? 0.3);
    const sx = bodyRadiusAtY(P.body, A.sy) - (A.inset ?? 0.02);
    const ex = bodyRadiusAtY(P.body, A.ey) + half + (A.gap ?? 0.01);
    A = { ...A, sx, ex };
  }
  const { geo: ag, len } = A.flipper ? flipperGeometry(A) : armGeometry(A);
  textures.arm = bakeTexture(ag, limbPainter(P, -len * (A.cuff ?? 0.93)), { width: 512, height: 512 });
  const am = furMaterial(textures.arm, P);
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.name = side < 0 ? 'armR' : 'armL';
    pivot.position.set(side * A.sx, A.sy, 0);
    pivot.rotation.z = side * Math.atan2(A.ex - A.sx, A.sy - A.ey);
    pivot.rotation.x = -A.ez;
    pivot.add(new THREE.Mesh(ag, am));
    root.add(pivot); parts[pivot.name] = pivot;
  }

  // legs + feet: ONE lathe per leg that flares into a foot with a flat sole on
  // y=0, then the lower part is stretched forward into a foot. No seam, nothing
  // poking out underneath.
  const lg = legGeometry(P.legs, P.feet);
  textures.leg = bakeTexture(lg, limbPainter(P, P.feet.creamY, P.colors.foot, P.colors.leg), { width: 512, height: 512 });
  const lm = furMaterial(textures.leg, P);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(lg, lm); leg.name = side < 0 ? 'legR' : 'legL';
    leg.position.set(side * P.legs.x, 0, 0); leg.rotation.y = side * P.feet.toeOut;
    root.add(leg); parts[leg.name] = leg;
  }

  // tail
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
    root.add(tail); parts.tail = tail;
  }

  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // ── animation helpers ──
  let blinkTex = null, blinkT = 2 + Math.random() * 2;
  const state = { blinking: false };
  function setExpression(expr) {
    textures.head.dispose();
    textures.head = bakeHead(expr);
    head.material.map = textures.head; head.material.needsUpdate = true;
  }
  function update(t, dt) {
    // idle: breathe, head sway, ear flick, tail swish, blink
    body.scale.set(1 + Math.sin(t * 2.2) * 0.012, 1 + Math.sin(t * 2.2 + 0.4) * 0.018, 1 + Math.sin(t * 2.2) * 0.012);
    headPivot.rotation.z = Math.sin(t * 1.1) * 0.04;
    headPivot.rotation.y = Math.sin(t * 0.7) * 0.08;
    headPivot.position.y = P.head.y + Math.sin(t * 2.2 + 0.4) * 0.012;
    if (parts.tail) parts.tail.rotation.y = Math.sin(t * 1.6) * 0.12;
    blinkT -= dt;
    if (blinkT < 0 && !state.blinking) {
      blinkTex = blinkTex || bakeTexture(headGeo, headPainter(P, drawFace({ ...P.face, expression: 'blink' })), { width: T / 2, height: T / 4, extra: 'lift' });
      head.material.map = blinkTex; state.blinking = true; blinkT = 0.12;
    } else if (blinkT < 0 && state.blinking) {
      head.material.map = textures.head; state.blinking = false; blinkT = 2.5 + Math.random() * 3;
    }
  }
  return { root, parts, textures, params: P, setExpression, update };
}
