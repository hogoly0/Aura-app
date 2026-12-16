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
  ears: { x: 0.42, y: 0.32, z: -0.06, h: 0.72, r: 0.38, flat: 0.74, tilt: 0.36, yaw: 0.12, pitch: -0.1, round: 0.75, tipR: 0.1, inner: true },
  earType: 'cat',  // cat | bear | bunny | none
  body: { y0: 0.2, y1: 1.55, r: 0.45, zScale: 0.86, taper: 0.12, pow: 0.42, bellyW: 0.25, bellyY: 0.80, bellyH: 0.52 },
  arms: { sx: 0.27, sy: 1.1, ex: 0.5, ey: 0.66, ez: 0.1, r: 0.145, paw: 0.24 },
  legs: { x: 0.2, top: 0.42, bottom: 0.16, r: 0.19 },
  feet: { x: 0.21, y: 0.105, z: 0.07, rx: 0.215, ry: 0.12, rz: 0.27 },
  tail: {
    enabled: true, r: 0.11, tipR: 0.095, bands: 5,
    pts: [[0.0, 0.46, -0.24], [0.08, 0.34, -0.48], [0.33, 0.26, -0.62], [0.58, 0.34, -0.52], [0.68, 0.55, -0.36]],
  },
  stripes: true,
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
function headGeometry(P) {
  const H = P.head;
  const geo = new THREE.SphereGeometry(1, 192, 128);
  geo.rotateY(-Math.PI / 2); // put the UV seam at the back of the head
  const pos = geo.attributes.position, v = new THREE.Vector3();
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
    pos.setXYZ(i, x, y, z);
  }
  return weldNormals(geo);
}

function headPainter(P, faceArt) {
  const C = { fur: hex(P.colors.fur), stripe: hex(P.colors.stripe), cream: hex(P.colors.muzzle || P.colors.cream) };
  const M = P.muzzle, H = P.head;
  const sampleFace = sampler(faceArt.canvas.getContext('2d').getImageData(0, 0, faceArt.canvas.width, faceArt.canvas.height));
  const fs = [0, 0, 0, 0];
  return (p, n, uv, out) => {
    out[0] = C.fur[0]; out[1] = C.fur[1]; out[2] = C.fur[2];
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
      mixRGB(out, C.stripe, s);
    }
    // cream muzzle / lower face
    const yb = M.y0 - M.drop * Math.pow(Math.min(1, ax / H.rx), M.pow);
    const [za, yb0, zc] = M.side;
    const dz = p.z - (za + zc * (p.y - yb0));
    const cream = M.enabled === false ? 0 : (1 - smooth(yb - 0.012, yb + 0.012, p.y)) * smooth(-0.015, 0.015, dz);
    mixRGB(out, C.cream, cream);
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

function earGeometry(E, type) {
  const prof = earProfile(E, type);
  // sink a 'root' into the head so no base edge is ever visible
  prof[0] = new THREE.Vector2(0.0001, -0.3); prof.splice(1, 0, new THREE.Vector2(E.r * (type === 'bunny' ? 0.5 : 1) * 0.55, -0.28)); prof[2].x = E.r * (type === 'bunny' ? 0.5 : 1);
  const geo = new THREE.LatheGeometry(prof, 64);
  geo.rotateY(Math.PI); // seam to the back
  geo.scale(1, 1, E.flat);
  return weldNormals(geo);
}

function earPainter(P, E, type) {
  const C = { fur: hex(P.colors.ear || P.colors.fur), inner: hex(P.colors.earInner), cream: hex(P.colors.cream) };
  const hMul = type === 'bunny' ? 2.2 : type === 'bear' ? 0.62 : 1;
  const prof = earProfile(E, type);
  const rAt = (y) => { const t = clamp(y / (E.h * hMul)); return prof[Math.min(prof.length - 1, 1 + Math.round(t * 48))].x; };
  return (p, n, uv, out) => {
    out[0] = C.fur[0]; out[1] = C.fur[1]; out[2] = C.fur[2];
    if (P.ears.inner) {
      const r = rAt(p.y);
      const inner = band(Math.abs(p.x), r * 0.6, 0.01) * smooth(0.06 * hMul, 0.12 * hMul, p.y) * (1 - smooth(0.80 * E.h * hMul, 0.86 * E.h * hMul, p.y)) * smooth(0.15, 0.35, n.z);
      mixRGB(out, C.inner, inner);
    }
    finish(out, p, n, P, 0.04);
  };
}

// ── BODY ───────────────────────────────────────────────────────────────────
function bodyGeometry(B) {
  const pts = [];
  const N = 80;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const r = B.r * Math.pow(Math.sin(Math.PI * t), B.pow) * (1 - B.taper * t) + 0.0001;
    pts.push(new THREE.Vector2(r, mix(B.y0, B.y1, t)));
  }
  const geo = new THREE.LatheGeometry(pts, 96);
  geo.rotateY(Math.PI);
  geo.scale(1, 1, B.zScale);
  return weldNormals(geo);
}

function bodyPainter(P) {
  const C = { fur: hex(P.colors.fur), stripe: hex(P.colors.stripe), cream: hex(P.colors.belly || P.colors.cream) };
  const B = P.body;
  return (p, n, uv, out) => {
    out[0] = C.fur[0]; out[1] = C.fur[1]; out[2] = C.fur[2];
    if (P.stripes && p.z < 0.05) {
      let s = 0;
      for (const [y0, w] of [[1.05, 0.055], [0.8, 0.06]]) {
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
  geo.translate(0, -len / 2, 0); // pivot at shoulder
  return { geo: weldNormals(geo), len };
}

function limbPainter(P, creamBelowY) {
  const C = { fur: hex(P.colors.limb || P.colors.fur), cream: hex(P.colors.paw || P.colors.cream) };
  return (p, n, uv, out) => {
    out[0] = C.fur[0]; out[1] = C.fur[1]; out[2] = C.fur[2];
    if (creamBelowY !== null) mixRGB(out, C.cream, 1 - smooth(creamBelowY - 0.012, creamBelowY + 0.012, p.y));
    finish(out, p, n, P, 0.08);
  };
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
  const bakeHead = (expr) => bakeTexture(headGeo, headPainter(P, drawFace({ ...P.face, expression: expr })), { width: T, height: T / 2 });
  textures.head = bakeHead(P.face.expression || 'neutral');
  const head = new THREE.Mesh(headGeo, furMaterial(textures.head, P));
  head.name = 'head';
  const headPivot = new THREE.Group(); headPivot.name = 'headPivot';
  headPivot.position.set(0, P.head.y, 0);
  headPivot.rotation.x = P.head.tiltX;
  headPivot.add(head);
  root.add(headPivot);
  parts.head = head; parts.headPivot = headPivot;

  // ears
  if (P.earType !== 'none') {
    const E = P.ears;
    const eg = earGeometry(E, P.earType);
    const et = bakeTexture(eg, earPainter(P, E, P.earType), { width: 512, height: 512 });
    textures.ear = et;
    const em = furMaterial(et, P);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(eg, em);
      ear.name = side < 0 ? 'earR' : 'earL';
      ear.position.set(side * E.x, E.y, E.z);
      ear.rotation.set(E.pitch, -side * E.yaw, -side * E.tilt, 'YXZ');
      headPivot.add(ear);
      parts[ear.name] = ear;
    }
  }

  // body
  const bg = bodyGeometry(P.body);
  textures.body = bakeTexture(bg, bodyPainter(P), { width: 1024, height: 1024 });
  const body = new THREE.Mesh(bg, furMaterial(textures.body, P));
  body.name = 'body'; root.add(body); parts.body = body;

  // arms
  const A = P.arms;
  const { geo: ag, len } = armGeometry(A);
  textures.arm = bakeTexture(ag, limbPainter(P, -len * 0.93), { width: 512, height: 512 });
  const am = furMaterial(textures.arm, P);
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.name = side < 0 ? 'armR' : 'armL';
    pivot.position.set(side * A.sx, A.sy, 0);
    pivot.rotation.z = side * Math.atan2(A.ex - A.sx, A.sy - A.ey);
    pivot.rotation.x = -A.ez;
    pivot.add(new THREE.Mesh(ag, am));
    root.add(pivot); parts[pivot.name] = pivot;
  }

  // legs + feet
  const L = P.legs, F = P.feet;
  const lg = weldNormals(new THREE.CapsuleGeometry(L.r, L.top - L.bottom, 12, 40).rotateY(Math.PI));
  textures.leg = bakeTexture(lg, limbPainter(P, null), { width: 256, height: 256 });
  const fg = weldNormals(new THREE.SphereGeometry(1, 64, 32).rotateY(-Math.PI / 2).scale(F.rx, F.ry, F.rz));
  // flatten the sole
  { const pos = fg.attributes.position; for (let i = 0; i < pos.count; i++) if (pos.getY(i) < -F.ry * 0.35) pos.setY(i, mix(pos.getY(i), -F.ry * 0.35 - (pos.getY(i) + F.ry * 0.35) * 0.25 - F.ry * 0.0, 0.85)); weldNormals(fg); }
  textures.foot = bakeTexture(fg, limbPainter(P, 10), { width: 512, height: 256 });
  const lm = furMaterial(textures.leg, P), fm = furMaterial(textures.foot, P);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(lg, lm); leg.position.set(side * L.x, (L.top + L.bottom) / 2, 0); leg.name = side < 0 ? 'legR' : 'legL';
    const foot = new THREE.Mesh(fg, fm); foot.position.set(side * F.x, F.y, F.z); foot.name = side < 0 ? 'footR' : 'footL';
    foot.rotation.y = side * 0.08;
    root.add(leg, foot); parts[leg.name] = leg; parts[foot.name] = foot;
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
    if (parts.earL) parts.earL.rotation.z = -P.ears.tilt + Math.max(0, Math.sin(t * 3.1) - 0.93) * 2.0;
    blinkT -= dt;
    if (blinkT < 0 && !state.blinking) {
      blinkTex = blinkTex || bakeTexture(headGeo, headPainter(P, drawFace({ ...P.face, expression: 'blink' })), { width: T / 2, height: T / 4 });
      head.material.map = blinkTex; state.blinking = true; blinkT = 0.12;
    } else if (blinkT < 0 && state.blinking) {
      head.material.map = textures.head; state.blinking = false; blinkT = 2.5 + Math.random() * 3;
    }
  }
  return { root, parts, textures, params: P, setExpression, update };
}
