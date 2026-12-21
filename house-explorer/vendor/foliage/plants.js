// plants.js — geometry primitives + species recipes.
// Techniques: Fractal Tree (recursive branching w/ gnarl, tropism, golden-angle phyllotaxis),
// curved/folded alpha-mask leaf cards, baked Ambient Occlusion (canopy depth + height) in vertex colour,
// volumetric "canopy sphere" normals, per-vertex wind weights for the turbulence shader.
import * as THREE from 'three';
import { RNG, MeshBuilder, transportFrames, hsl, lerp, smooth, clamp01 } from './core.js';
import { LEAF_TYPES, leafUV } from './textures.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0);
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

// =====================================================================================
// Primitives
// =====================================================================================

/**
 * A curved, folded leaf card. Local frame: base at origin, grows along +Z, width on X, face normal +Y.
 * opts: type, len, fold (V-fold height ratio), droop (radians of arc over length), curl (edge roll),
 *       twist (radians), segL, segW, color (THREE.Color), ao (0..1), wind [ampBase, ampTip], flutter, phase,
 *       normalCenter (Vector3, world-in-plant space for spherical normals) + normalBlend.
 */
export function addLeaf(b, M, o) {
  const t = LEAF_TYPES[o.type];
  const len = o.len, aspect = t.aspect, attach = t.attach;
  const segL = o.segL ?? 5, segW = o.segW ?? 2; // segW even => midrib vertex column
  const fold = o.fold ?? 0.15, droop = o.droop ?? 0.4, curl = o.curl ?? 0, twist = o.twist ?? 0;
  const rows = [];
  // integrate the midrib as an arc that bends downward (droop) — reads as a real leaf, not a quad
  let z = -attach * len, y = 0, ang = (o.lift ?? 0);
  const mid = [];
  for (let i = 0; i <= segL; i++) {
    const s = i / segL;
    mid.push([y, z, ang]);
    const step = len / segL;
    ang -= droop / segL * (0.4 + 1.2 * s);
    z += Math.cos(ang) * step; y += Math.sin(ang) * step;
  }
  const local = [];
  for (let i = 0; i <= segL; i++) {
    const s = i / segL, [my, mz, a] = mid[i];
    const row = [];
    for (let j = 0; j <= segW; j++) {
      const u = j / segW, lx = (u - 0.5) * aspect;
      const x = lx * len * (o.wide ?? 1);
      const ax = Math.abs(x);
      const tw = twist * s;
      // fold (V) + edge curl, then twist around the midrib
      let px = x, py = fold * ax * (1 - 0.5 * s) + curl * ax * ax / Math.max(1e-3, len * 0.1);
      const cx = Math.cos(tw), sx = Math.sin(tw);
      [px, py] = [px * cx - py * sx, px * sx + py * cx];
      // rotate profile by midrib pitch
      const ny = my + py * Math.cos(a), nz = mz - py * Math.sin(a);
      row.push(V3(px, ny, nz));
      const [uu, vv] = leafUV(o.type, lx, s);
      local.push({ i, j, uu, vv, s });
    }
    rows.push(row);
  }
  const nm = new THREE.Matrix3().getNormalMatrix(M);
  const base = b.vertexCount;
  const piv = V3(0, 0, 0).applyMatrix4(M);
  const P = V3(), N = V3(), du = V3(), dv = V3();
  const col = o.color || new THREE.Color(1, 1, 1);
  const w0 = o.wind?.[0] ?? 0, w1 = o.wind?.[1] ?? w0;
  for (let i = 0; i <= segL; i++) for (let j = 0; j <= segW; j++) {
    const p = rows[i][j];
    du.subVectors(rows[i][Math.min(segW, j + 1)], rows[i][Math.max(0, j - 1)]);
    dv.subVectors(rows[Math.min(segL, i + 1)][j], rows[Math.max(0, i - 1)][j]);
    N.crossVectors(dv, du).normalize();
    P.copy(p).applyMatrix4(M);
    N.applyMatrix3(nm).normalize();
    if (o.normalCenter) { // volumetric canopy normals
      const sph = V3().subVectors(P, o.normalCenter).normalize();
      if (o.normalUp) sph.lerp(UP, o.normalUp).normalize();
      N.lerp(sph, o.normalBlend ?? 0.7).normalize();
    }
    const s = i / segL;
    const ao = (o.ao ?? 1) * lerp(o.aoBase ?? 0.82, 1, s);
    const c = new THREE.Color(col.r * ao, col.g * ao, col.b * ao);
    const L = local[i * (segW + 1) + j];
    b.vertex(P, N, L.uu, L.vv, c, [lerp(w0, w1, s), (o.flutter ?? 1) * s, o.phase ?? 0]);
  }
  for (let i = 0; i < segL; i++) for (let j = 0; j < segW; j++) {
    const a = base + i * (segW + 1) + j, c = a + segW + 1;
    b.quad(a, a + 1, c + 1, c);
  }
  b.leaves.push({ v0: base, v1: b.vertexCount, bx: piv.x, by: piv.y, bz: piv.z, type: o.type });
}

/**
 * Tube along a polyline. radii[] per point, winds[] per point (sway amplitude), colors per point or single.
 * uvMode 'bark' => wraps bark texture; 'solid' => samples the atlas solid cell (green herbaceous stems).
 */
export function addTube(b, pts, radii, o = {}) {
  if (pts.length < 2) return;
  const radial = o.radial ?? 7;
  const { T, N, B } = transportFrames(pts);
  const base = b.vertexCount;
  let along = 0;
  const avgR = radii.reduce((a, c) => a + c, 0) / radii.length;
  const circ = Math.max(1e-3, Math.PI * 2 * avgR);
  const reps = Math.max(1, Math.round(circ / 0.25));
  const solid = o.uvMode === 'solid';
  const [su0, sv0] = leafUV('solid', -0.3, 0.2), [su1, sv1] = leafUV('solid', 0.3, 0.8);
  for (let i = 0; i < pts.length; i++) {
    if (i) along += pts[i].distanceTo(pts[i - 1]);
    const r = radii[i];
    const col = Array.isArray(o.colors) ? o.colors[i] : (o.color || new THREE.Color(1, 1, 1));
    const ao = o.aos ? o.aos[i] : 1;
    for (let k = 0; k <= radial; k++) {
      const th = (k / radial) * Math.PI * 2;
      const n = V3().addScaledVector(N[i], Math.cos(th)).addScaledVector(B[i], Math.sin(th));
      // subtle bark ridges in geometry (displacement)
      const rr = r * (o.ridges ? 1 + o.ridges * Math.sin(th * 7 + along * 3) : 1);
      const p = V3().copy(pts[i]).addScaledVector(n, rr);
      let u, v;
      if (solid) { u = lerp(su0, su1, k / radial); v = lerp(sv0, sv1, (i / (pts.length - 1))); }
      else { u = (k / radial) * reps; v = along / circ * reps * 0.5; }
      const w = o.winds ? o.winds[i] : 0;
      b.vertex(p, n, u, v, new THREE.Color(col.r * ao, col.g * ao, col.b * ao), [w, 0, o.phase ?? 0]);
    }
  }
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < radial; k++) {
    const a = base + i * (radial + 1) + k, c = a + radial + 1;
    b.quad(a, a + 1, c + 1, c); // CCW seen from outside: faces point outward (bark is single-sided)
  }
  if (o.capEnd ?? !solid) { // bark tubes cap by default; close the top so stems never read as hollow pipes
    const li = pts.length - 1, last = base + li * (radial + 1);
    const col = Array.isArray(o.colors) ? o.colors[li] : (o.color || new THREE.Color(1, 1, 1));
    const ao = o.aos ? o.aos[li] : 1;
    const cu = solid ? lerp(su0, su1, 0.5) : 0, cv = solid ? sv1 : 0;
    const ctr = b.vertex(pts[li].clone().addScaledVector(T[li], radii[li] * 0.3), T[li], cu, cv, new THREE.Color(col.r * ao, col.g * ao, col.b * ao), [o.winds ? o.winds[li] : 0, 0, o.phase ?? 0]);
    for (let k = 0; k < radial; k++) b.tri(last + k, last + k + 1, ctr);
  }
}

/** Lathe of a 2D profile [[r,y],...] around Y. Used for pots, cacti, succulent cores. */
export function addLathe(b, profile, o = {}) {
  const seg = o.segments ?? 32, base = b.vertexCount;
  const rfn = o.radiusFn || (() => 1);
  const [u0, v0] = leafUV('solid', -0.3, 0.2), [u1, v1] = leafUV('solid', 0.3, 0.8);
  for (let i = 0; i < profile.length; i++) {
    const [r, y] = profile[i];
    const pa = profile[Math.max(0, i - 1)], pb = profile[Math.min(profile.length - 1, i + 1)];
    const dr = pb[0] - pa[0], dy = pb[1] - pa[1];
    for (let k = 0; k <= seg; k++) {
      const th = k / seg * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      const rm = r * rfn(th, y, i);
      const n = V3(c * dy, -dr, s * dy).normalize();
      const col = o.colorFn ? o.colorFn(th, y, i) : (o.color || new THREE.Color(1, 1, 1));
      b.vertex(V3(c * rm, y, s * rm), n, lerp(u0, u1, k / seg), lerp(v0, v1, i / (profile.length - 1)), col, o.windFn ? o.windFn(y) : [0, 0, 0]);
    }
  }
  for (let i = 0; i < profile.length - 1; i++) for (let k = 0; k < seg; k++) {
    const a = base + i * (seg + 1) + k, c = a + seg + 1;
    b.quad(a, c, c + 1, a + 1);
  }
  if (o.transform) {
    const m = o.transform, nm = new THREE.Matrix3().getNormalMatrix(m), p = V3(), n = V3();
    for (let v = base; v < b.vertexCount; v++) {
      p.fromArray(b.pos, v * 3).applyMatrix4(m).toArray(b.pos, v * 3);
      n.fromArray(b.nor, v * 3).applyMatrix3(nm).normalize().toArray(b.nor, v * 3);
    }
  }
}

// Leaf orientation: base at p, pointing along dir, face roughly toward 'up' (rolled by roll).
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
export function leafMatrix(p, dir, up = UP, roll = 0, scale = 1) {
  const z = dir.clone().normalize();
  let x = V3().crossVectors(up, z); if (x.lengthSq() < 1e-6) x = V3(1, 0, 0).cross(z);
  x.normalize(); const y = V3().crossVectors(z, x);
  _m.makeBasis(x, y, z);
  if (roll) _m.multiply(new THREE.Matrix4().makeRotationZ(roll));
  _m.setPosition(p);
  return _m.clone().scale(V3(scale, scale, scale));
}

export function polyCurve(p0, dir, len, n, bendFn) {
  const pts = [p0.clone()]; let d = dir.clone().normalize(), p = p0.clone();
  for (let i = 1; i <= n; i++) { d = bendFn ? bendFn(d, i / n) : d; p = p.clone().addScaledVector(d, len / n); pts.push(p); }
  return pts;
}
/** Point at fraction s (0..1) of a polyline's arc length — anchor side growth to a bent stem, never to the vertical axis. */
export function alongCurve(pts, s) {
  const seg = []; let total = 0;
  for (let i = 1; i < pts.length; i++) { const d = pts[i].distanceTo(pts[i - 1]); seg.push(d); total += d; }
  let target = clamp01(s) * total;
  for (let i = 0; i < seg.length; i++) {
    if (target <= seg[i] || i === seg.length - 1) return pts[i].clone().lerp(pts[i + 1], seg[i] ? Math.min(1, target / seg[i]) : 0);
    target -= seg[i];
  }
  return pts[pts.length - 1].clone();
}
export const tintC = (c, r, amt = 0.06) => new THREE.Color(c.r * (1 + r.float(-amt, amt)), c.g * (1 + r.float(-amt, amt)), c.b * (1 + r.float(-amt, amt)));

// =====================================================================================
// Fractal tree
// =====================================================================================
/** Trunk foot, part 1: bends the trunk's OWN radii into a smooth flare that goes under the soil (one tube, so no
 *  ledge where a separate flare would end). Returns new { pts, rads }; pts[0] must be the trunk axis near soil level. */
export function flaredTrunk(pts, rads, R, soilY, width = 0.85) {
  const H = 3.4 * R, P = [], Q = [], at = (y) => { // trunk axis + radius at height y above soil
    let k = 0; while (k < pts.length - 2 && pts[k + 1].y < soilY + y) k++;
    const f = clamp01((soilY + y - pts[k].y) / Math.max(1e-6, pts[k + 1].y - pts[k].y));
    return [pts[k].clone().lerp(pts[k + 1], f), lerp(rads[k], rads[k + 1], f)];
  };
  const [foot, r0] = at(0);
  P.push(V3(foot.x, soilY - 0.8 * R, foot.z)); Q.push(r0 * (1 + width));
  for (let k = 0; k <= 8; k++) { const y = H * Math.pow(k / 8, 1.4), [p, q] = at(y); P.push(p); Q.push(q * (1 + width * Math.pow(1 - y / H, 2.6))); }
  pts.forEach((p, k) => { if (p.y > soilY + H * 1.08) { P.push(p.clone()); Q.push(rads[k]); } });
  return { pts: P, rads: Q };
}
/** Trunk foot, part 2: low surface roots that leave the flare half buried and dive under the soil. */
export function rootFlare(bark, r, ground, R, { roots = 5, color, reach = 3.4, ao = 0.75 } = {}) {
  const a0 = r.float(0, 6.28);
  for (let i = 0; i < roots; i++) {
    let a = a0 + (i + r.float(-0.22, 0.22)) / roots * Math.PI * 2; const L = R * reach * r.float(0.75, 1.15), bend = r.float(-0.16, 0.16), rp = [], rr = [];
    for (let k = 0; k <= 7; k++) {
      const s = k / 7, d = lerp(R * 0.7, L, s); a += bend * s * 0.5;
      const rad = R * lerp(0.5, 0.1, Math.pow(s, 0.8));
      rp.push(V3(ground.x + Math.cos(a) * d, ground.y + lerp(R * 0.38, -rad * 1.25, Math.pow(s, 0.55)), ground.z + Math.sin(a) * d)); rr.push(rad);
    }
    addTube(bark, rp, rr, { radial: 7, color, uvMode: 'bark', aos: rp.map(() => ao) });
  }
}
/**
 * Recursive tree. Returns {bark, leaf, height, radius}.
 * o: height, trunkRadius, depth, children[min,max], spread(rad), lengthRatio, radiusRatio, gnarl,
 *    tropism (+up/-droop), leafType, leafSize, leafDensity, barkColor, leafColor, roots, crownStart, sway
 */
export function fractalTree(r, o) {
  const bark = new MeshBuilder(), leaf = new MeshBuilder();
  const H = o.height, sway = o.sway ?? 0.35;
  const leaves = [];
  const maxD = o.depth;
  const windAt = (p) => sway * Math.pow(Math.max(0, p.y) / H, 2) * H * 0.08;
  const barkC = o.barkColor || new THREE.Color(1, 1, 1);
  const aoAt = (p) => lerp(0.55, 1, smooth(0, H * 0.35, p.y));

  function branch(p0, dir, len, rad, depth, gen) {
    const n = Math.max(3, Math.round(len / (H * 0.06)) + 2);
    const pts = [p0.clone()], rads = [rad];
    let d = dir.clone(), p = p0.clone();
    const phase = r.float();
    for (let i = 1; i <= n; i++) {
      const s = i / n;
      // gnarl (noise), tropism (toward/away from up), slight curl
      d.add(V3(r.gauss(), r.gauss() * 0.5, r.gauss()).multiplyScalar(o.gnarl * (gen ? 1 : 0.5)));
      d.y += (o.tropism ?? 0.05) * (gen ? 1 : 0.3);
      d.normalize();
      p = p.clone().addScaledVector(d, len / n);
      pts.push(p); rads.push(rad * lerp(1, o.taper ?? 0.62, s));
    }
    let tp = pts, tr = rads;
    if (gen === 0 && o.roots) ({ pts: tp, rads: tr } = flaredTrunk(pts, rads, o.trunkRadius, 0));
    if (depth > 0) { const e = rads[n]; tp = [...tp, p.clone().addScaledVector(d, e * 0.6), p.clone().addScaledVector(d, e * 0.95)]; tr = [...tr, e * 0.75, e * 0.05]; } // rounded end, not a sawn-off one
    addTube(bark, tp, tr, {
      radial: Math.max(4, Math.round(10 - gen * 2)), color: tintC(barkC, r, 0.04), uvMode: 'bark',
      winds: tp.map(windAt), aos: tp.map(aoAt), ridges: gen === 0 ? 0.04 : 0, phase,
    });
    if (depth <= 0) {
      // twig leaves along the last portion
      const cnt = Math.round((o.leafDensity ?? 10) * r.float(0.7, 1.3));
      for (let k = 0; k < cnt; k++) {
        const s = lerp(0.25, 1, k / cnt);
        const idx = Math.min(pts.length - 1, Math.floor(s * (pts.length - 1)));
        const lp = pts[idx];
        const az = k * GOLDEN * 2 + r.float(-0.3, 0.3);
        const tdir = V3().subVectors(pts[Math.min(pts.length - 1, idx + 1)], pts[Math.max(0, idx - 1)]).normalize();
        const side = V3().crossVectors(tdir, UP); if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
        side.normalize().applyAxisAngle(tdir, az);
        const ldir = tdir.clone().multiplyScalar(0.45).add(side).add(V3(0, r.float(-0.1, 0.45), 0)).normalize();
        leaves.push({ p: lp.clone(), dir: ldir, size: o.leafSize * r.float(0.75, 1.25), phase });
      }
      return;
    }
    const nc = r.int(o.children[0], o.children[1]);
    let az = r.float(0, Math.PI * 2);
    for (let c = 0; c < nc; c++) {
      const s = gen === 0 ? lerp(o.crownStart ?? 0.45, 0.95, (c + r.float(0.2, 0.8)) / nc) : lerp(0.35, 1.0, (c + 1) / nc);
      const idx = Math.min(pts.length - 1, Math.round(s * (pts.length - 1)));
      az += GOLDEN + r.float(-0.3, 0.3);
      const axis = V3().crossVectors(d, UP); if (axis.lengthSq() < 1e-4) axis.set(1, 0, 0);
      axis.normalize().applyAxisAngle(dir, az);
      const spread = o.spread * r.float(0.8, 1.2);
      const cd = dir.clone().applyAxisAngle(axis, spread).normalize();
      const cl = len * o.lengthRatio * r.float(0.8, 1.15) * (gen === 0 ? lerp(1.1, 0.6, s) : 1);
      const cr = rads[idx] * (o.radiusRatio ?? 0.62);
      // start slightly inside the parent to hide the joint
      const start = pts[idx].clone().addScaledVector(cd, -rads[idx] * 0.5);
      branch(start, cd, cl, cr, depth - 1, gen + 1);
    }
    // leader continues for conifer-like / tall trees
    if (o.leader && gen < 2) branch(pts[pts.length - 1].clone(), d.clone(), len * 0.55, rads[rads.length - 1], depth - 1, gen + 1);
  }

  const trunkLen = H * (o.trunkFrac ?? 0.55);
  branch(V3(0, -0.05, 0), V3(r.float(-0.08, 0.08), 1, r.float(-0.08, 0.08)), trunkLen, o.trunkRadius, maxD, 0);
  // root flare + surface roots
  if (o.roots) rootFlare(bark, r, V3(0, 0, 0), o.trunkRadius, { roots: o.roots, color: barkC });
  // canopy volume for normals + AO
  const ctr = V3(); leaves.forEach((l) => ctr.add(l.p)); ctr.divideScalar(Math.max(1, leaves.length));
  let R = 0; leaves.forEach((l) => { R = Math.max(R, l.p.distanceTo(ctr)); });
  const lc = o.leafColor || new THREE.Color(1, 1, 1);
  for (const l of leaves) {
    const d = l.p.distanceTo(ctr) / Math.max(1e-3, R);
    const ao = lerp(0.38, 1, smooth(0.1, 0.95, d)) * lerp(0.7, 1, clamp01((l.p.y - ctr.y) / R * 0.5 + 0.5));
    const M = leafMatrix(l.p, l.dir, UP, r.float(-0.6, 0.6), 1);
    addLeaf(leaf, M, {
      type: o.leafType, len: l.size, fold: 0.2, droop: r.float(0.2, 0.7), segL: 3, segW: 2,
      color: tintC(lc, r, 0.08), ao, wind: [windAt(l.p), windAt(l.p)], flutter: 1, phase: r.float(),
      normalCenter: ctr, normalBlend: 0.75, normalUp: 0.25,
    });
  }
  return { bark, leaf, height: H, radius: R + 0.5 };
}

// =====================================================================================
// Rosette (ferns, snake plant, banana, monstera, calathea, grass, bird of paradise...)
// =====================================================================================
/**
 * o: count, leafType, len[min,max], petiole[min,max] (0 => sessile), elevation[outer,inner] (rad from horizontal),
 *    droop, fold, twist, spread (base radius), stemColor, leafColor, sway, ao, flutter, curl, stemArc
 */
export function rosette(r, o, b = { leaf: new MeshBuilder() }, origin = V3()) {
  const leafB = b.leaf;
  const n = o.count;
  let maxH = 0;
  for (let i = 0; i < n; i++) {
    const s = n > 1 ? i / (n - 1) : 0; // 0 = outer/old leaves, 1 = inner/young
    const az = i * GOLDEN + r.float(-0.25, 0.25);
    const elev = lerp(o.elevation[0], o.elevation[1], s) + r.float(-0.1, 0.1);
    const dir = V3(Math.cos(az) * Math.cos(elev), Math.sin(elev), Math.sin(az) * Math.cos(elev));
    const len = r.range(o.len) * lerp(1, o.innerScale ?? 0.75, s);
    const base = origin.clone().add(V3(Math.cos(az) * (o.spread ?? 0) * r.float(0.3, 1), 0, Math.sin(az) * (o.spread ?? 0) * r.float(0.3, 1)));
    if (o.emergeDepth) base.y -= o.emergeDepth * r.float(0.6, 1); // start inside the pseudostem
    let tip = base.clone(), tdir = dir.clone(), trueTan = null;
    const pl = o.petiole ? r.range(o.petiole) * lerp(1, 0.8, s) : 0;
    const sway = o.sway ?? 0.15;
    if (pl > 0) {
      // petiole arcs up then bends under the weight of the blade
      const arc = o.stemArc ?? 0.5;
      const pts = polyCurve(base, V3(dir.x * 0.4, 1, dir.z * 0.4), pl, 8, (d, t) => d.lerp(V3(dir.x, dir.y - arc * t, dir.z), 0.18).normalize());
      const rads = pts.map((_, k) => (o.stemRadius ?? 0.012) * lerp(1.3, 0.7, k / (pts.length - 1)));
      const sc = o.stemColor || hsl(0.27, 0.45, 0.35);
      addTube(leafB, pts, rads, {
        radial: 5, uvMode: 'solid', color: tintC(sc, r), winds: pts.map((p) => sway * Math.pow(Math.max(0, p.y - origin.y) / (pl + 0.01), 2) * pl),
        aos: pts.map((_, k) => lerp(0.55, 1, k / (pts.length - 1))),
      });
      tip = pts[pts.length - 1]; tdir = V3().subVectors(pts[pts.length - 1], pts[pts.length - 3]).normalize();
      trueTan = tdir.clone();
      tdir.y = Math.min(tdir.y, o.bladeMaxPitch ?? 0.2); tdir.normalize();
      tip = tip.clone().addScaledVector(trueTan, -len * 0.03); // blade base overlaps the petiole end: no gap
    }
    // the blade leaves the petiole along the petiole's own tangent (C1 continuity), then droops
    const lift = trueTan ? Math.asin(THREE.MathUtils.clamp(trueTan.y, -1, 1)) - Math.asin(THREE.MathUtils.clamp(tdir.y, -1, 1)) : 0;
    const M = leafMatrix(tip, tdir, UP, r.float(-0.25, 0.25) + (o.roll ?? 0), 1);
    const hBase = tip.y - origin.y;
    const wTip = sway * Math.max(0.05, hBase + len * 0.5) * 0.6;
    addLeaf(leafB, M, {
      type: o.leafType, len, fold: o.fold ?? 0.15, droop: (o.droop ?? 0.6) * r.float(0.7, 1.3) * lerp(1.2, 0.6, s),
      curl: o.curl ?? 0, twist: (o.twist ?? 0) * r.float(-1, 1), segL: o.segL ?? 6, segW: o.segW ?? 2, lift: lift + (o.lift ?? 0),
      color: tintC(o.leafColor || new THREE.Color(1, 1, 1), r, 0.07), ao: lerp(o.ao ?? 0.6, 1, s * 0.5 + 0.5) * lerp(0.75, 1, 1 - s * 0.3),
      aoBase: o.aoBase ?? 0.65, wind: [sway * Math.max(0, hBase) * 0.6, wTip], flutter: o.flutter ?? 0.6, phase: r.float(),
      normalCenter: o.volumeNormals ? origin.clone().add(V3(0, (o.len[1] || o.len) * 0.3, 0)) : null, normalBlend: 0.45, normalUp: 0.35,
    });
    maxH = Math.max(maxH, tip.y - origin.y + len * 0.6);
  }
  return { ...b, height: maxH, radius: (Array.isArray(o.len) ? o.len[1] : o.len) + (o.petiole ? r.range(o.petiole) * 0.5 : 0) };
}

// =====================================================================================
// Pots (interior)
// =====================================================================================
const POT_STYLES = {
  terracotta: { mat: 'pot', color: [0.045, 0.55, 0.45], profile: (R, H) => [[0, 0], [R * 0.72, 0], [R * 0.74, 0.01], [R * 0.92, H * 0.78], [R * 0.93, H * 0.8], [R * 1.02, H * 0.81], [R * 1.04, H * 0.9], [R * 1.03, H], [R * 0.93, H], [R * 0.9, H * 0.92]] },
  ceramic: { mat: 'glaze', color: [0.08, 0.08, 0.92], profile: (R, H) => [[0, 0], [R * 0.6, 0], [R * 0.66, 0.015], [R * 0.95, H * 0.35], [R * 1.0, H * 0.7], [R * 0.92, H * 0.97], [R * 0.9, H], [R * 0.84, H], [R * 0.84, H * 0.93]] },
  charcoal: { mat: 'glaze', color: [0.6, 0.05, 0.16], profile: (R, H) => [[0, 0], [R * 0.95, 0], [R, 0.02], [R, H * 0.98], [R * 0.98, H], [R * 0.92, H], [R * 0.92, H * 0.94]] },
  concrete: { mat: 'pot', color: [0.1, 0.04, 0.58], profile: (R, H) => [[0, 0], [R * 0.8, 0], [R * 0.82, 0.01], [R, H * 0.98], [R * 0.99, H], [R * 0.9, H], [R * 0.89, H * 0.93]] },
  basket: { mat: 'pot', color: [0.09, 0.45, 0.55], weave: true, profile: (R, H) => [[0, 0], [R * 0.85, 0], [R * 0.88, 0.01], [R * 1.0, H * 0.9], [R * 1.03, H], [R * 0.95, H], [R * 0.93, H * 0.95]] },
  metal: { mat: 'glaze', color: [0.6, 0.04, 0.1], profile: (R, H) => [[0, 0], [R, 0], [R, H], [R * 0.97, H], [R * 0.97, H * 0.94]] },
  brass: { mat: 'glaze', color: [0.11, 0.55, 0.45], profile: (R, H) => [[0, 0], [R * 0.7, 0], [R * 0.75, 0.01], [R, H * 0.55], [R * 0.98, H], [R * 0.94, H], [R * 0.93, H * 0.94]] },
  fiberstone: { mat: 'pot', color: [0.08, 0.06, 0.78], profile: (R, H) => [[0, 0], [R * 0.6, 0], [R * 0.62, 0.01], [R * 0.95, H * 0.5], [R, H], [R * 0.9, H], [R * 0.88, H * 0.94]] },
  bowl: { mat: 'pot', color: [0.07, 0.3, 0.4], profile: (R, H) => [[0, 0], [R * 0.45, 0], [R * 0.5, 0.01], [R * 0.95, H * 0.6], [R * 1.02, H], [R * 0.94, H], [R * 0.9, H * 0.9]] },
  sage: { mat: 'glaze', color: [0.33, 0.18, 0.62], profile: (R, H) => [[0, 0], [R * 0.55, 0], [R * 0.6, 0.015], [R * 0.98, H * 0.45], [R * 0.9, H * 0.85], [R * 0.8, H * 0.95], [R * 0.82, H], [R * 0.75, H], [R * 0.75, H * 0.92]] },
};
export const POT_NAMES = Object.keys(POT_STYLES);

/** Inner (opening) radius of a pot style: where the soil meets the wall. Use it to size anything laid on the soil. */
export function potInnerRadius(style, R, H) { const pr = (POT_STYLES[style] || POT_STYLES.terracotta).profile(R, H); return pr[pr.length - 1][0]; }
export function addPot(builders, r, style, R, H) {
  const st = POT_STYLES[style] || POT_STYLES.terracotta;
  const b = builders[st.mat];
  const base = hsl(st.color[0], st.color[1], st.color[2]);
  // carry the inner wall down past the soil and size the soil to that wall, so there is no see-through ring at the rim
  const soilY = H * 0.9, prof = st.profile(R, H), [rl, yl] = prof[prof.length - 1];
  prof.push([rl, Math.min(yl, soilY) - H * 0.06]);
  addLathe(b, prof, {
    segments: 40,
    radiusFn: st.weave ? (th, y) => 1 + 0.015 * Math.sin(th * 48 + Math.sin(y * 90) * 2) * Math.sign(Math.sin(y * 90)) : () => 1,
    colorFn: (th, y) => {
      const n = 1 + 0.05 * Math.sin(th * 13 + y * 31) + (st.weave ? 0.12 * Math.sign(Math.sin(th * 48) * Math.sin(y * 90)) : 0);
      const ao = lerp(0.75, 1, smooth(0, H * 0.25, y));
      return new THREE.Color(base.r * n * ao, base.g * n * ao, base.b * n * ao);
    },
  });
  // soil disc (slightly domed, dark, with noise) + a few pebbles
  const sr = rl * 1.01;
  const soil = [];
  for (let i = 0; i <= 6; i++) soil.push([sr * (1 - i / 6), soilY + 0.01 * Math.sin(i / 6 * Math.PI) * R]);
  addLathe(builders.pot, soil, { segments: 32, colorFn: (th, y, i) => hsl(0.07, 0.35, 0.1 + 0.035 * Math.sin(th * 23 + i * 3)) });
  for (let i = 0; i < 14; i++) { // perlite / bark chips
    const a = r.float(0, 6.28), rr = Math.sqrt(r.next()) * 0.85 * sr, s = r.float(0.003, 0.007) * (R / 0.15);
    addLathe(builders.pot, [[0, -s], [s * 0.9, -s * 0.5], [s, 0], [s * 0.9, s * 0.4], [0, s * 0.6]], {
      segments: 6, color: r.chance(0.6) ? hsl(0.1, 0.05, r.float(0.6, 0.8)) : hsl(0.07, 0.4, r.float(0.15, 0.25)),
      transform: new THREE.Matrix4().makeTranslation(Math.cos(a) * rr, soilY + 0.005, Math.sin(a) * rr),
    });
  }
  return soilY;
}

// =====================================================================================
// Special builders
// =====================================================================================
export function grassClump(r, o) {
  const leaf = new MeshBuilder();
  const n = o.blades ?? 24, h = o.height ?? 0.5;
  const c0 = o.color || new THREE.Color(1, 1, 1);
  for (let i = 0; i < n; i++) {
    const a = r.float(0, Math.PI * 2), rr = Math.sqrt(r.next()) * (o.spread ?? 0.12);
    const p = V3(Math.cos(a) * rr, 0, Math.sin(a) * rr);
    const out = V3(Math.cos(a), 0, Math.sin(a));
    const len = h * r.float(0.55, 1.15);
    const dir = out.clone().multiplyScalar(r.float(0.15, 0.6)).add(UP).normalize();
    const M = leafMatrix(p, dir, out.clone().negate().add(V3(0, 0.3, 0)), r.float(-0.3, 0.3), 1);
    addLeaf(leaf, M, {
      type: o.bladeType ?? 'blade', len, wide: o.wide ?? 1, fold: o.fold ?? 0.1, droop: r.float(0.3, 1.3) * (o.droop ?? 1), segL: o.segL ?? 4, segW: 2, twist: r.float(-0.5, 0.5),
      color: tintC(c0, r, 0.12), ao: 1, aoBase: 0.45, wind: [0, len * 0.35 * (o.sway ?? 1)], flutter: 0.3, phase: r.float(),
      normalCenter: V3(0, -h * 0.5, 0), normalBlend: 0.6, normalUp: 0.5,
    });
  }
  // seed heads for ornamental grasses
  // seed heads / flower spikes: plumeType card on a stalk, crossed for volume.
  // o: plumes, plumeType ('needles'), plumeColor, plumeLen (m), plumeHeight [min,max] x height, plumeLean (max), plumeArch (bend)
  if (o.plumes) for (let i = 0; i < o.plumes; i++) {
    const a = r.float(0, 6.28), lean = r.float(0.05, o.plumeLean ?? 0.3), arch = o.plumeArch ?? 0;
    const ph = o.plumeHeight ?? [1.2, 1.6], pl = o.plumeLen ?? 0.22;
    const out = V3(Math.cos(a), 0, Math.sin(a));
    const pts = polyCurve(V3(0, 0, 0), V3(out.x * lean, 1, out.z * lean), h * r.float(ph[0], ph[1]), 6, (d, t) => d.addScaledVector(out, arch * t * 0.25).normalize());
    addTube(leaf, pts, pts.map(() => o.stalkRadius ?? 0.004), { radial: 3, uvMode: 'solid', color: o.stalkColor || hsl(0.12, 0.35, 0.6), winds: pts.map((p) => p.y * 0.3) });
    const tip = pts[pts.length - 1], td = V3().subVectors(tip, pts[pts.length - 2]).normalize();
    for (let k = 0; k < (o.plumeCross ?? 1); k++) addLeaf(leaf, leafMatrix(tip.clone().addScaledVector(td, -pl * 0.55), td, V3(Math.cos(a + 1.5 + k * 1.57), 0, Math.sin(a + 1.5 + k * 1.57)), 0, 1), {
      type: o.plumeType ?? 'needles', len: pl, fold: o.plumeFold ?? 0.6, droop: 0.2 + arch * 0.3, color: o.plumeColor || new THREE.Color(1.25, 1.12, 0.92), wind: [tip.y * 0.3, tip.y * 0.35], flutter: 0.5,
    });
  }
  return { leaf, height: h, radius: (o.spread ?? 0.12) + h * 0.4 };
}

export function pine(r, o) {
  const bark = new MeshBuilder(), leaf = new MeshBuilder();
  const H = o.height;
  const barkC = o.barkColor || hsl(0.05, 0.25, 0.55), jit = o.jitter ?? 0.08;
  const trunk = polyCurve(V3(), V3(r.float(-jit, jit) + (o.lean ?? 0), 1, r.float(-jit, jit)), H, 14, (d) => d.add(V3(r.gauss() * 0.01, 0, r.gauss() * 0.01)).normalize());
  const windAt = (p) => 0.25 * Math.pow(p.y / H, 2) * H * 0.08;
  addTube(bark, trunk, trunk.map((_, i) => H * 0.022 * lerp(1, 0.08, i / 14)), { radial: 9, color: barkC, uvMode: 'bark', winds: trunk.map(windAt), aos: trunk.map((p) => lerp(0.6, 1, p.y / H)), ridges: 0.05 });
  const whorls = o.whorls ?? 20, start = H * (o.start ?? 0.12);
  const ctr = alongCurve(trunk, 0.5);
  for (let w = 0; w < whorls; w++) {
    const s = w / (whorls - 1), y = lerp(start, H * 0.97, s);
    const anchor = alongCurve(trunk, y / H); // whorl centred on the (possibly leaning) trunk
    const blen = lerp(H * (o.spreadRatio ?? 0.32), H * (o.tipRatio ?? 0.04), Math.pow(s, o.coneCurve ?? 0.9)) * r.float(0.85, 1.1);
    const nb = Math.round(lerp(8, 4, s)); const off = r.float(0, 6.28);
    for (let k = 0; k < nb; k++) {
      const a = off + k / nb * Math.PI * 2 + r.float(-0.2, 0.2);
      const dir = V3(Math.cos(a), lerp(-0.15, 0.25, s) + (o.branchUp ?? 0) + r.float(-0.08, 0.08), Math.sin(a)).normalize();
      const pts = polyCurve(anchor, dir, blen, 5, (d, t) => d.add(V3(0, -0.05 * t, 0)).normalize());
      addTube(bark, pts, pts.map((_, i) => H * 0.006 * lerp(1, 0.2, i / 5) * (1 - s * 0.6)), { radial: 4, color: barkC, uvMode: 'bark', winds: pts.map(windAt) });
      // needle sprays: drooping cards along the branch, facing up
      const sprays = Math.max(2, Math.round(blen / (o.sprayStep ?? 0.2)));
      for (let q = 0; q < sprays; q++) {
        const t = lerp(0.15, 1, q / sprays), i0 = Math.min(5, Math.round(t * 5));
        const sp = pts[i0];
        for (const side of [-1, 1]) {
          const sdir = dir.clone().applyAxisAngle(UP, side * r.float(0.5, 1.0)).add(V3(0, r.float(-0.2, 0.05), 0)).normalize();
          const d = sp.distanceTo(ctr) / (H * 0.5);
          addLeaf(leaf, leafMatrix(sp, sdir, UP, r.float(-0.3, 0.3), 1), {
            type: o.needleType ?? 'needles', len: r.float(0.8, 1.2) * lerp(1, 0.6, s) * (o.needleLen ?? H / 10), fold: 0.35, droop: r.float(0.3, 0.8) * (o.needleDroop ?? 1), segL: 3, segW: 2,
            color: tintC(o.needleColor || hsl(0.33, 0.3, 1.0), r, 0.08), ao: lerp(0.45, 1, smooth(0.1, 0.9, d)) * lerp(0.7, 1, s), wind: [windAt(sp), windAt(sp) * 1.3], flutter: 0.4, phase: r.float(),
            normalCenter: anchor.clone().add(V3(0, -blen * 0.3, 0)), normalBlend: 0.6, normalUp: 0.4,
          });
        }
      }
    }
  }
  return { bark, leaf, height: H, radius: H * (o.spreadRatio ?? 0.32), trunk };
}

export function palm(r, o) {
  const bark = new MeshBuilder(), leaf = new MeshBuilder();
  const H = o.height;
  const lv = o.lean ?? 0.35, lean = V3(r.float(-lv, lv), 1, r.float(-lv, lv)).normalize();
  const trunk = polyCurve(V3(), lean, H, 22, (d, t) => d.lerp(UP, 0.06).normalize());
  const barkC = hsl(0.08, 0.18, 0.7);
  const rads = trunk.map((p, i) => H * 0.022 * (1 + 0.6 * Math.pow(1 - i / 22, 5)) * (1 + 0.06 * Math.sin(i * 2.6)));
  const windAt = (p) => 0.35 * Math.pow(p.y / H, 2) * H * 0.06;
  addTube(bark, trunk, rads, { radial: 10, color: barkC, uvMode: 'bark', winds: trunk.map(windAt), aos: trunk.map((p, i) => (i % 2 ? 0.8 : 1) * lerp(0.6, 1, p.y / H)) });
  const top = trunk[trunk.length - 1];
  const nf = o.fronds ?? 14;
  for (let i = 0; i < nf; i++) {
    const s = i / (nf - 1), az = i * GOLDEN * 1.0 + r.float(-0.2, 0.2);
    const elev = lerp(-0.35, 0.9, s) + r.float(-0.1, 0.1);
    const dir = V3(Math.cos(az) * Math.cos(elev), Math.sin(elev), Math.sin(az) * Math.cos(elev));
    const len = (o.frondLen ?? H * 0.44) * r.float(0.86, 1.14) * lerp(1, 0.7, s);
    // short petiole then a long arching frond made of 2 chained cards for a better arch
    addLeaf(leaf, leafMatrix(top, dir, UP, 0, 1), {
      type: 'palm', len, fold: 0.55, droop: lerp(1.6, 0.6, s) * r.float(0.8, 1.2), segL: 10, segW: 4, twist: r.float(-0.3, 0.3),
      color: tintC(hsl(0.25, 0.25, 1.0), r, 0.08), ao: lerp(0.6, 1, s), aoBase: 0.6, wind: [windAt(top), windAt(top) + len * 0.2], flutter: 1.2, phase: r.float(),
    });
  }
  // coconuts
  for (let i = 0; i < (o.coconuts ?? r.int(0, 5)); i++) {
    const a = r.float(0, 6.28), s = H * 0.018;
    addLathe(bark, [[0, -s], [s * 0.8, -s * 0.6], [s, 0], [s * 0.8, s * 0.6], [0, s]], { segments: 10, color: hsl(0.1, 0.5, 0.25), transform: new THREE.Matrix4().makeTranslation(top.x + Math.cos(a) * s * 1.6, top.y - s * 1.5, top.z + Math.sin(a) * s * 1.6) });
  }
  return { bark, leaf, height: H, radius: Math.max(H * 0.2, (o.frondLen ?? H * 0.44) * 1.1) };
}

export function vineTrails(r, o, leafB, origin, rimR) {
  const n = o.trails ?? 7;
  for (let i = 0; i < n; i++) {
    const a = o.arc ? lerp(o.arc[0], o.arc[1], (i + r.float(0.2, 0.8)) / n) : i / n * Math.PI * 2 + r.float(-0.3, 0.3);
    const out = V3(Math.cos(a), 0, Math.sin(a));
    const L = r.float(o.length[0], o.length[1]);
    const pts = [origin.clone().addScaledVector(out, rimR * 0.4)];
    let d = out.clone().add(V3(0, 0.9, 0)).normalize(), p = pts[0].clone();
    const steps = Math.max(8, Math.round(L / 0.04));
    for (let k = 1; k <= steps; k++) {
      const hang = p.distanceTo(origin) > rimR * 1.05 || p.y < origin.y - 0.02;
      d.lerp(hang ? V3(out.x * 0.15, -1, out.z * 0.15) : out, 0.12).add(V3(r.gauss() * 0.05, 0, r.gauss() * 0.05)).normalize();
      p = p.clone().addScaledVector(d, L / steps); pts.push(p);
    }
    const wind = pts.map((q) => Math.min(0.08, (origin.y - q.y) * 0.1 + 0.01));
    addTube(leafB, pts, pts.map(() => o.stemRadius ?? 0.0035), { radial: 4, uvMode: 'solid', color: o.stemColor || hsl(0.25, 0.5, 0.45), winds: wind });
    for (let k = 2; k < pts.length; k += (o.leafStep ?? 2)) {
      const q = pts[k], sd = (k / 3) % 2 ? 1 : -1;
      const tang = V3().subVectors(pts[k], pts[k - 1]).normalize();
      const side = V3().crossVectors(tang, UP); if (side.lengthSq() < 1e-4) side.copy(out).cross(UP);
      side.normalize().multiplyScalar(sd);
      const ld = side.clone().add(out.clone().multiplyScalar(0.8)).add(V3(0, 0.5, 0)).normalize();
      const size = r.float(0.07, 0.11) * lerp(1, 0.7, k / pts.length) * (o.leafScale ?? 1);
      addLeaf(leafB, leafMatrix(q, ld, UP, r.float(-0.5, 0.5), 1), {
        type: o.leafType ?? 'pothos', len: size, fold: 0.12, droop: 0.35, segL: 3, segW: 2,
        color: tintC(o.leafColor || new THREE.Color(1, 1, 1), r, 0.08), ao: 0.95, wind: [wind[k], wind[k] + 0.02], flutter: 0.8, phase: r.float(),
      });
      if (o.flowerType && r.chance(o.flowerChance ?? 0.3)) addLeaf(leafB, leafMatrix(q, ld.clone().add(V3(0, 0.6, 0)).normalize(), UP, r.float(-1, 1), 1), {
        type: o.flowerType, len: (o.flowerSize ?? 0.1) * r.float(0.8, 1.2), fold: 0, droop: 0.1, segL: 1, segW: 2,
        color: o.flowerColor || new THREE.Color(1, 1, 1), ao: 1, wind: [wind[k], wind[k] + 0.02], flutter: 0.6, phase: r.float(),
      });
    }
  }
}

function succulent(r, o, leafB, origin) {
  const n = o.count ?? 28, R = o.size ?? 0.09;
  const body = hsl(0.4 + r.float(-0.05, 0.05), 0.3, 0.42), tip = hsl(0.97, 0.5, 0.5);
  for (let i = 0; i < n; i++) {
    const s = i / n, az = i * GOLDEN;
    const len = R * lerp(1, 0.35, s), wid = len * 0.45, th = len * 0.18;
    const elev = lerp(0.12, 1.25, Math.pow(s, 0.8));
    const M = new THREE.Matrix4().makeTranslation(origin.x, origin.y + s * R * 0.25, origin.z)
      .multiply(new THREE.Matrix4().makeRotationY(-az)).multiply(new THREE.Matrix4().makeRotationZ(elev));
    // thick spoon-shaped leaf: lofted ellipse cross-sections
    const prof = [];
    for (let k = 0; k <= 7; k++) { const t = k / 7; prof.push([Math.max(0.0005, Math.sin(Math.PI * Math.pow(t, 0.7)) * (t < 0.95 ? 1 : 0.3)), t]); }
    const base = leafB.vertexCount;
    addLathe(leafB, prof.map(([w, t]) => [w, t]), {
      segments: 10,
      radiusFn: () => 1,
      colorFn: (a, y) => { const c = body.clone().lerp(tip, smooth(0.6, 1, y)); const ao = lerp(0.55, 1, s * 0.6 + y * 0.4); return new THREE.Color(c.r * ao, c.g * ao, c.b * ao); },
    });
    // squash: x->width, z->thickness, y->length, then orient along +X of rosette
    const fm = M.clone().multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2)).multiply(new THREE.Matrix4().makeBasis(V3(wid, 0, 0), V3(0, len, 0), V3(0, 0, th)));
    const nm = new THREE.Matrix3().getNormalMatrix(fm), p = V3(), nn = V3();
    for (let v = base; v < leafB.vertexCount; v++) {
      p.fromArray(leafB.pos, v * 3).applyMatrix4(fm).toArray(leafB.pos, v * 3);
      nn.fromArray(leafB.nor, v * 3).applyMatrix3(nm).normalize().toArray(leafB.nor, v * 3);
    }
  }
}

function cactus(r, o, leafB, origin) {
  const H = o.height ?? 0.35, R = o.radius ?? 0.06, ribs = o.ribs ?? 12;
  const col = hsl(0.31, 0.42, 0.24);
  const arm = (M, h, rad) => {
    const prof = [];
    for (let k = 0; k <= 14; k++) { const t = k / 14; prof.push([rad * (t < 0.85 ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.85) / 0.15, 2))) ), t * h]); }
    const base = leafB.vertexCount;
    addLathe(leafB, prof, {
      segments: ribs * 4,
      radiusFn: (th) => 1 - 0.12 * Math.pow(Math.abs(Math.sin(th * ribs / 2)), 1.5),
      colorFn: (th, y) => { const crest = 1 - Math.abs(Math.sin(th * ribs / 2)); const ao = lerp(0.6, 1, crest) * lerp(0.7, 1, y / h); return new THREE.Color(col.r * ao, col.g * ao * 1.05, col.b * ao); },
    });
    const nm = new THREE.Matrix3().getNormalMatrix(M), p = V3(), n = V3();
    for (let v = base; v < leafB.vertexCount; v++) {
      p.fromArray(leafB.pos, v * 3).applyMatrix4(M).toArray(leafB.pos, v * 3);
      n.fromArray(leafB.nor, v * 3).applyMatrix3(nm).normalize().toArray(leafB.nor, v * 3);
    }
    // areoles + spines on rib crests
    const sp = hsl(0.12, 0.3, 0.85);
    for (let k = 0; k < ribs; k++) for (let y = 0.08; y < 0.9; y += 0.09) {
      const th = (k + 0.0) / ribs * Math.PI * 2 + Math.PI / ribs * 0; const c = Math.cos(th), s = Math.sin(th);
      const p0 = V3(c * rad * 1.0, y * h, s * rad * 1.0).applyMatrix4(M);
      const nn = V3(c, 0.3, s).transformDirection(M);
      for (let q = 0; q < 3; q++) {
        const d = nn.clone().add(V3(r.gauss() * 0.4, r.gauss() * 0.4, r.gauss() * 0.4)).normalize();
        const a = leafB.vertex(p0, nn, ...leafUV('solid', 0, 0.5), sp, [0, 0, 0]);
        const side = V3().crossVectors(d, UP).normalize().multiplyScalar(0.0015);
        const b1 = leafB.vertex(p0.clone().add(side), nn, ...leafUV('solid', 0, 0.5), sp, [0, 0, 0]);
        const t = leafB.vertex(p0.clone().addScaledVector(d, rad * 0.25), nn, ...leafUV('solid', 0, 0.5), sp, [0, 0, 0]);
        leafB.tri(a, b1, t);
      }
    }
  };
  arm(new THREE.Matrix4().makeTranslation(origin.x, origin.y, origin.z), H, R);
  if (o.arms) for (let i = 0; i < o.arms; i++) {
    // saguaro-style elbow: short outward stub, then an upright arm
    const a = r.float(0, 6.28) + i * 2.5, y = H * r.float(0.3, 0.55), out = V3(Math.cos(a), 0, Math.sin(a));
    const ar = R * 0.62, stub = R * 1.5;
    const axis = V3(-Math.sin(a), 0, Math.cos(a));
    const M1 = new THREE.Matrix4().makeTranslation(origin.x + out.x * R * 0.3, origin.y + y, origin.z + out.z * R * 0.3)
      .multiply(new THREE.Matrix4().makeRotationAxis(axis, -1.25));
    arm(M1, stub, ar);
    const tip = V3(0, stub * 0.85, 0).applyMatrix4(M1);
    arm(new THREE.Matrix4().makeTranslation(tip.x, tip.y - ar * 0.5, tip.z), H * r.float(0.3, 0.45), ar);
  }
}

// Cards standing in a clump (lavender, grasses at distance, flowers)
export function cardClump(r, o) {
  const leaf = new MeshBuilder(); const n = o.count ?? 7;
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN * 2 + r.float(-0.3, 0.3), rr = (o.spread ?? 0.1) * Math.sqrt(r.next());
    const p = V3(Math.cos(a) * rr, 0, Math.sin(a) * rr), out = V3(Math.cos(a), 0, Math.sin(a));
    const dir = out.clone().multiplyScalar(r.float(0.1, 0.45)).add(UP).normalize();
    const len = o.size * r.float(0.8, 1.15), roll0 = r.float(-0.3, 0.3);
    for (let k = 0; k < (o.cross ?? 1); k++) addLeaf(leaf, leafMatrix(p, dir, out, roll0 + k * Math.PI / (o.cross ?? 1), 1), {
      type: o.type, len, fold: 0.05, droop: o.droop ?? 0.15, segL: 3, segW: 2, color: tintC(o.color || new THREE.Color(1, 1, 1), r, 0.05),
      ao: 1, aoBase: 0.55, wind: [0, len * 0.25], flutter: 0.4, phase: r.float(), normalCenter: V3(0, -len * 0.3, 0), normalBlend: 0.5, normalUp: 0.5,
    });
  }
  return { leaf, height: o.size, radius: (o.spread ?? 0.1) + o.size * 0.35 };
}

/**
 * Shaped foliage volume (topiary / hedges / cypress): cluster cards spread on a shape's surface, facing outward.
 * shape: 'box' {w,h,d} | 'sphere' {radius} | 'column' {radius,height} | 'cone' {radius,height}
 */
export function shapedVolume(r, o) {
  const leaf = new MeshBuilder(), bark = new MeshBuilder();
  const type = o.leafType ?? 'smallSpray', card = o.cardSize ?? 0.35;
  o = { phase0: r.float(0, 6.28), ...o };
  const sample = () => {
    switch (o.shape) {
      case 'box': {
        const { w, h, d } = o, f = r.next() * (2 * (w * h + d * h) + w * d), u = r.next(), v = r.next();
        let p, n;
        if (f < w * h) { p = V3((u - 0.5) * w, v * h, d / 2); n = V3(0, 0, 1); }
        else if (f < 2 * w * h) { p = V3((u - 0.5) * w, v * h, -d / 2); n = V3(0, 0, -1); }
        else if (f < 2 * w * h + d * h) { p = V3(w / 2, v * h, (u - 0.5) * d); n = V3(1, 0, 0); }
        else if (f < 2 * (w * h + d * h)) { p = V3(-w / 2, v * h, (u - 0.5) * d); n = V3(-1, 0, 0); }
        else { p = V3((u - 0.5) * w, h, (v - 0.5) * d); n = V3(0, 1, 0); }
        return { p, n, ctr: V3(0, h * 0.5, 0) };
      }
      case 'sphere': { const sq = o.squash ?? 1, n = V3(r.gauss(), r.gauss(), r.gauss()).normalize(); if (n.y < -0.6) { n.y = -0.6 + (n.y + 0.6) * 0.6; n.normalize(); } return { p: V3(n.x * o.radius, (n.y + 1) * o.radius * sq + (o.lift ?? 0), n.z * o.radius), n, ctr: V3(0, o.radius * sq + (o.lift ?? 0), 0) }; }
      case 'dome': { // mounded perennial / spreading shrub: half-ellipsoid radius x height, slightly lumpy
        const n = V3(r.gauss(), Math.abs(r.gauss()) + 0.05, r.gauss()).normalize(), lump = 1 + (o.lumpy ?? 0.12) * Math.sin(n.x * 7 + n.z * 5 + o.phase0);
        return { p: V3(n.x * o.radius * lump, n.y * o.height * lump, n.z * o.radius * lump), n: V3(n.x / o.radius, n.y / o.height, n.z / o.radius).normalize(), ctr: V3(0, o.height * 0.25, 0) };
      }
      case 'cone': case 'column': default: {
        const t = Math.pow(r.next(), 0.8), a = r.float(0, 6.28);
        const rad = o.shape === 'cone' ? o.radius * (1 - t) : o.radius * Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.9)) * (1 - t * 0.35);
        const n = V3(Math.cos(a), o.shape === 'cone' ? o.radius / o.height : 0.25 * (t - 0.4), Math.sin(a)).normalize();
        return { p: V3(Math.cos(a) * rad, t * o.height, Math.sin(a) * rad), n, ctr: V3(0, t * o.height, 0) };
      }
    }
  };
  const H = o.shape === 'sphere' ? o.radius * 2 * (o.squash ?? 1) + (o.lift ?? 0) : o.h ?? o.height;
  const count = o.cards ?? 160, extra = o.shape === 'box' ? 0 : Math.round(count * (o.fill ?? 0.3));
  for (let i = 0; i < count + extra; i++) {
    const { p, n, ctr } = sample();
    let inner = r.float(0, 1);
    p.addScaledVector(n, -inner * card * 0.6); // some cards deeper => volume, AO
    // interior fill (extra cards on top of the shell) so the crown never reads as an empty shell from below
    if (i >= count) { p.sub(ctr).multiplyScalar(r.float(0.15, 0.7)).add(ctr); inner = 1.4; }
    const dir = n.clone().add(V3(r.gauss() * 0.4, 0.35 + r.float(0, 0.3), r.gauss() * 0.4)).normalize();
    const base = p.clone().addScaledVector(dir, -card * 0.45);
    addLeaf(leaf, leafMatrix(base, dir, UP, r.float(-1, 1), 1), {
      type, len: card * r.float(0.8, 1.2), fold: 0.25, droop: r.float(0.2, 0.6), segL: 2, segW: 2,
      color: tintC(o.leafColor || new THREE.Color(1, 1, 1), r, 0.08), ao: Math.max(0.3, lerp(1, 0.45, inner)) * lerp(0.7, 1, p.y / H),
      wind: [0.02 * p.y / H, 0.03], flutter: 0.4, phase: r.float(), normalCenter: ctr, normalBlend: 0.85, normalUp: 0.15,
    });
  }
  // blooms / berries on the outer surface, biased to the top (o.flowers: {type,count,size,color,top 0..1})
  for (const f of [].concat(o.flowers || [])) {
    for (let i = 0; i < f.count; i++) {
      let s = sample(); for (let t = 0; t < 8 && r.next() > lerp(1, clamp01(s.n.y * 0.5 + 0.5), f.top ?? 0.6); t++) s = sample();
      const sz = f.size * r.float(0.8, 1.2), dir = s.n.clone().multiplyScalar(0.7).add(V3(r.gauss() * 0.2, 0.7, r.gauss() * 0.2)).normalize();
      const base = s.p.clone().addScaledVector(s.n, card * (f.out ?? 0.12)).addScaledVector(dir, -sz * 0.45);
      addLeaf(leaf, leafMatrix(base, dir, UP, r.float(-1, 1), 1), {
        type: f.type, len: sz, fold: 0.05, droop: r.float(0.1, 0.3), segL: 2, segW: 2, color: tintC(f.color || new THREE.Color(1, 1, 1), r, 0.05), ao: 1, aoBase: 0.9,
        wind: [0.02 * s.p.y / H, 0.035], flutter: 0.4, phase: r.float(), normalCenter: s.ctr, normalBlend: 0.6, normalUp: 0.3,
      });
    }
  }
  if (o.trunk) {
    const tall = o.shape === 'cone' || o.shape === 'column';
    if (tall) { // conifer-style leader up the core + scaffold branches into the foliage, so the inside is woody, not hollow
      const Ht = o.height * 0.85, tr = o.trunkRadius ?? Math.max(0.035, o.radius * 0.06);
      const pts = polyCurve(V3(), UP, Ht, 8, (d) => d.add(V3(r.gauss() * 0.02, 0, r.gauss() * 0.02)).normalize());
      addTube(bark, pts, pts.map((_, i) => tr * lerp(1, 0.25, i / 8)), { radial: 7, uvMode: 'bark', color: hsl(0.08, 0.2, 0.7) });
      const nb = Math.round(o.height * 5);
      for (let i = 0; i < nb; i++) {
        const t = lerp(0.03, 0.7, (i + r.next()) / nb), a = i * GOLDEN * 2, y = t * o.height;
        const reach = (o.shape === 'cone' ? o.radius * (1 - t) : o.radius * Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.9)) * (1 - t * 0.35)) * r.float(0.45, 0.7);
        const bp = polyCurve(V3(0, y, 0), V3(Math.cos(a), r.float(0.15, 0.5), Math.sin(a)).normalize(), reach, 3, (d) => d.add(V3(0, -0.05, 0)).normalize());
        addTube(bark, bp, bp.map((_, k) => tr * lerp(1, 0.25, t) * lerp(0.55, 0.15, k / 3)), { radial: 4, uvMode: 'bark', color: hsl(0.08, 0.2, 0.6) });
      }
    } else {
      const pts = polyCurve(V3(), UP, o.trunk + (o.lift ?? 0) * 0.5, 3, (d) => d);
      addTube(bark, pts, pts.map(() => o.trunkRadius ?? 0.04), { radial: 6, uvMode: 'bark', color: hsl(0.08, 0.2, 0.7) });
    }
  }
  return { leaf, bark, height: H + (o.trunk ?? 0), radius: Math.max(o.w ?? 0, o.d ?? 0, (o.radius ?? 0) * 2) * 0.6 + 0.1 };
}

/** Climbing plant covering a vertical wall patch (local XY plane, facing +Z). */
export function wallClimber(r, o) {
  const leaf = new MeshBuilder(); const W = o.width ?? 2, H = o.height ?? 2.5;
  const stems = o.stems ?? 4;
  for (let s = 0; s < stems; s++) { // woody runners
    const x0 = r.float(-W / 2, W / 2) * 0.6;
    const pts = polyCurve(V3(x0, 0, 0.03), V3(r.float(-0.3, 0.3), 1, 0), H * r.float(0.7, 1), 10, (d) => d.add(V3(r.gauss() * 0.15, 0, 0)).normalize());
    pts.forEach((q) => { q.z = 0.03; });
    addTube(leaf, pts, pts.map((_, i) => 0.012 * lerp(1, 0.4, i / 10)), { radial: 4, uvMode: 'solid', color: hsl(0.08, 0.3, 0.3) });
  }
  const n = o.cards ?? Math.round(W * H * 85);
  for (let i = 0; i < n; i++) {
    // denser at the bottom, ragged top edge (noise), tapered sides
    const y = H * Math.pow(r.next(), 1.25), edge = W / 2 * (1 - 0.35 * Math.pow(y / H, 2)) * (0.85 + 0.3 * r.next());
    const x = r.float(-edge, edge);
    const depth = r.next();
    const p = V3(x, y, 0.02 + depth * 0.12);
    const dir = V3(r.gauss() * 0.4, 0.6 + r.float(-0.4, 0.4), 0.55 + depth * 0.4).normalize();
    addLeaf(leaf, leafMatrix(p, dir, V3(0, 0, 1), r.float(-0.8, 0.8), 1), {
      type: o.leafType ?? 'ivySpray', len: (o.cardSize ?? 0.32) * r.float(0.7, 1.2), fold: 0.15, droop: r.float(0.3, 0.8), segL: 2, segW: 2,
      color: tintC(new THREE.Color(1.35, 1.3, 1.15), r, 0.1), ao: lerp(0.6, 1, depth) * lerp(0.8, 1, y / H),
      wind: [0.01 * depth, 0.03], flutter: 0.6, phase: r.float(), normalCenter: V3(x, y, -0.6), normalBlend: 0.6,
    });
  }
  return { leaf, height: H, radius: 0.3 };
}

// =====================================================================================
// Species registry. Each recipe(rng, params) -> { leaf?, bark?, pot?, glaze?, height, radius }
// Params are merged over defaults; every species is endlessly variable through seed + params.
// =====================================================================================
export const HOOKS = {};
export const potted = (fn, potDefaults) => (r, p) => {
  const builders = { leaf: new MeshBuilder(), bark: new MeshBuilder(), pot: new MeshBuilder(), glaze: new MeshBuilder() };
  let soilY = 0;
  const potStyle = p.pot === undefined ? potDefaults.style : p.pot;
  const R = p.potRadius ?? potDefaults.R, H = p.potHeight ?? potDefaults.H;
  // optional plant stand under the pot (props.js registers HOOKS.stand) and top dressing (HOOKS.dressing)
  const y0 = potStyle && p.stand && HOOKS.stand ? HOOKS.stand(builders, r, p.stand, R, p.standHeight ?? 0.35) : 0;
  if (potStyle) {
    const t = { leaf: new MeshBuilder(), bark: new MeshBuilder(), pot: new MeshBuilder(), glaze: new MeshBuilder() };
    const style = potStyle === 'random' ? r.pick(POT_NAMES) : potStyle;
    soilY = addPot(t, r, style, R, H);
    if (p.fill && HOOKS.dressing) HOOKS.dressing(t, r, p.fill, potInnerRadius(style, R, H), soilY);
    const m = new THREE.Matrix4().makeTranslation(0, y0, 0); for (const k of Object.keys(t)) builders[k].append(t[k], m);
    soilY += y0;
  }
  const res = fn(r, p, builders, V3(0, soilY, 0), R);
  return { ...builders, height: soilY + (res?.height ?? 0.5), radius: Math.max(R, res?.radius ?? 0.3) };
};

export const SPECIES = {
  // ------------------------------ exterior
  oak: { kind: 'exterior', fn: (r, p) => fractalTree(r, { height: 9, trunkRadius: 0.28, depth: 4, children: [3, 4], spread: 0.75, lengthRatio: 0.62, gnarl: 0.09, tropism: 0.03, leafType: 'broadSpray', leafSize: 1.05, leafDensity: 4, crownStart: 0.45, trunkFrac: 0.42, roots: 5, barkColor: hsl(0.08, 0.2, 0.75), leafColor: hsl(0.25, 0.2, 1.0), ...p }) },
  jungleTree: { kind: 'exterior', fn: (r, p) => fractalTree(r, { height: 16, trunkRadius: 0.42, depth: 4, children: [3, 4], spread: 0.9, lengthRatio: 0.55, gnarl: 0.06, tropism: 0.08, leafType: 'laurelSpray', leafSize: 1.5, leafDensity: 4, crownStart: 0.75, trunkFrac: 0.62, roots: 7, barkColor: hsl(0.1, 0.12, 0.85), leafColor: hsl(0.28, 0.2, 1.05), ...p }) },
  maple: { kind: 'exterior', fn: (r, p) => fractalTree(r, { height: 7, trunkRadius: 0.2, depth: 4, children: [2, 3], spread: 0.6, lengthRatio: 0.7, gnarl: 0.07, tropism: 0.06, leafType: 'mapleSpray', leafSize: 0.85, leafDensity: 4, crownStart: 0.35, trunkFrac: 0.4, roots: 3, barkColor: hsl(0.06, 0.12, 0.7), leafColor: hsl(0.2, 0.15, 1.0), ...p }) },
  pine: { kind: 'exterior', fn: (r, p) => pine(r, { height: 11, ...p }) },
  palm: { kind: 'exterior', fn: (r, p) => palm(r, { height: 7, ...p }) },
  bush: { kind: 'exterior', fn: (r, p) => fractalTree(r, { height: 1.4, trunkRadius: 0.035, depth: 3, children: [3, 5], spread: 0.95, lengthRatio: 0.72, gnarl: 0.15, tropism: 0.05, leafType: 'laurelSpray', leafSize: 0.42, leafDensity: 3, crownStart: 0.05, trunkFrac: 0.4, sway: 0.4, barkColor: hsl(0.08, 0.2, 0.6), ...p }) },
  boxwood: { kind: 'exterior', fn: (r, p) => fractalTree(r, { height: 0.9, trunkRadius: 0.025, depth: 3, children: [4, 5], spread: 1.0, lengthRatio: 0.75, gnarl: 0.2, tropism: 0.02, leafType: 'smallSpray', leafSize: 0.3, leafDensity: 4, crownStart: 0.02, trunkFrac: 0.3, sway: 0.2, leafColor: hsl(0.3, 0.3, 0.9), ...p }) },
  floweringBush: {
    kind: 'exterior', fn: (r, p) => {
      const a = fractalTree(r, { height: 1.6, trunkRadius: 0.035, depth: 3, children: [3, 4], spread: 0.9, lengthRatio: 0.72, gnarl: 0.14, tropism: 0.06, leafType: 'broadSpray', leafSize: 0.45, leafDensity: 3, crownStart: 0.05, trunkFrac: 0.35, ...p });
      const b2 = fractalTree(r.fork(9), { height: 1.6, trunkRadius: 0.02, depth: 3, children: [3, 4], spread: 0.9, lengthRatio: 0.72, gnarl: 0.14, tropism: 0.06, leafType: 'blossom', leafSize: 0.3, leafDensity: 2, crownStart: 0.05, trunkFrac: 0.35, ...p });
      a.leaf.append(b2.leaf); return a;
    },
  },
  fern: { kind: 'exterior', fn: (r, p) => rosette(r, { count: 14, leafType: 'fern', len: [0.7, 1.1], elevation: [0.35, 1.25], droop: 1.3, fold: 0.25, twist: 0.3, segL: 7, sway: 0.25, ao: 0.5, volumeNormals: true, ...p }) },
  // general grass in three heights — use kit.grassField() to cover large areas
  grassShort: { kind: 'grass', fn: (r, p) => grassClump(r, { blades: 40, height: 0.085, spread: 0.2, segL: 2, droop: 0.4, color: hsl(0.24, 0.3, 1.0), ...p }) },
  grassMid: { kind: 'grass', fn: (r, p) => grassClump(r, { blades: 30, height: 0.42, spread: 0.15, segL: 3, color: hsl(0.22, 0.2, 1.0), ...p }) },
  grassTall: { kind: 'grass', fn: (r, p) => grassClump(r, { blades: 36, height: 1.05, spread: 0.18, segL: 5, droop: 1.2, plumes: 3, sway: 1.3, color: hsl(0.17, 0.3, 1.0), ...p }) },
  grass: { kind: 'exterior', fn: (r, p) => grassClump(r, { blades: 26, height: 0.45, spread: 0.12, color: hsl(0.22, 0.2, 1.0), ...p }) },
  ornamentalGrass: { kind: 'exterior', fn: (r, p) => grassClump(r, { blades: 60, height: 0.9, spread: 0.16, plumes: 9, color: hsl(0.18, 0.25, 1.0), ...p }) },
  banana: { kind: 'exterior', fn: (r, p) => {
    const b = { leaf: new MeshBuilder(), bark: new MeshBuilder() };
    const h = p.height ?? 2.6;
    const st = polyCurve(V3(), UP, h * 0.4, 8, (d) => d);
    // pseudostem: swollen base, tapers toward the crown where the petioles emerge; capped
    addTube(b.leaf, st, st.map((_, i) => 0.095 * lerp(1.15, 0.55, Math.pow(i / 8, 1.3))), { radial: 10, capEnd: true, uvMode: 'solid', color: hsl(0.2, 0.38, 0.42), aos: st.map((_, i) => lerp(0.55, 1, i / 8)), winds: st.map((q) => 0.03 * q.y) });
    const res = rosette(r, { count: 10, leafType: 'banana', len: [1.4, 2.0], petiole: [0.45, 0.75], emergeDepth: 0.22, spread: 0.025, stemRadius: 0.026, stemArc: 0.45, stemColor: hsl(0.18, 0.42, 0.58), elevation: [0.2, 1.2], droop: 1.3, bladeMaxPitch: 0.55, twist: 0.25, fold: 0.18, segL: 8, segW: 4, sway: 0.25, ...p }, b, st[st.length - 1]);
    return { ...res, height: h * 0.4 + res.height };
  } },
  ivyCover: { kind: 'exterior', fn: (r, p) => {
    const leaf = new MeshBuilder(); const n = p.count ?? 60, R = p.radius ?? 0.6;
    for (let i = 0; i < n; i++) {
      const a = r.float(0, 6.28), rr = Math.sqrt(r.next()) * R;
      const q = V3(Math.cos(a) * rr, r.float(0.02, 0.12) * (1 - rr / R), Math.sin(a) * rr);
      addLeaf(leaf, leafMatrix(q, V3(Math.cos(a), r.float(0.1, 0.6), Math.sin(a)), UP, r.float(-0.5, 0.5), 1), {
        type: p.leafType ?? 'ivy', len: r.float(0.07, 0.12), fold: 0.1, droop: 0.3, segL: 2, segW: 2,
        color: tintC(new THREE.Color(1, 1, 1), r, 0.1), ao: lerp(0.6, 1, 1 - rr / R * 0.3), wind: [0.005, 0.01], flutter: 0.4, phase: r.float(),
      });
    }
    return { leaf, height: 0.15, radius: R };
  } },
  hosta: { kind: 'exterior', fn: (r, p) => rosette(r, { count: 13, leafType: 'broad', len: [0.26, 0.36], petiole: [0.18, 0.3], stemRadius: 0.006, stemArc: 0.4, elevation: [0.4, 1.1], droop: 0.5, fold: 0.3, segL: 5, segW: 4, sway: 0.1, leafColor: hsl(0.32, 0.2, 0.95), ...p }) },
  wildflowers: { kind: 'exterior', fn: (r, p) => {
    const g = grassClump(r, { blades: 12, height: 0.35, spread: 0.1, color: hsl(0.22, 0.2, 1.0) });
    for (let i = 0; i < (p.flowers ?? 6); i++) {
      const a = r.float(0, 6.28), lean = r.float(0, 0.3), h = r.float(0.35, 0.65);
      const pts = polyCurve(V3(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05), V3(Math.cos(a) * lean, 1, Math.sin(a) * lean), h, 6, (d) => d.add(V3(0, 0.02, 0)).normalize());
      addTube(g.leaf, pts, pts.map(() => 0.004), { radial: 3, uvMode: 'solid', color: hsl(0.27, 0.45, 0.4), winds: pts.map((q) => q.y * 0.25) });
      const tip = pts[pts.length - 1];
      for (let k = 0; k < 2; k++) addLeaf(g.leaf, leafMatrix(tip.clone().add(V3(0, -0.05, 0)), V3(0, 1, 0), V3(Math.cos(a + k * 1.57), 0, Math.sin(a + k * 1.57)), 0, 1), {
        type: 'blossom', len: 0.12, fold: 0, droop: 0, segL: 1, segW: 2, color: new THREE.Color(1, 1, 1), wind: [tip.y * 0.25, tip.y * 0.25], flutter: 0.3,
      });
    }
    return g;
  } },
  // ------------------------------ garden / landscape design
  lavender: { kind: 'garden', fn: (r, p) => cardClump(r, { type: 'lavender', count: 9, size: 0.6, spread: 0.12, ...p }) },
  hydrangea: { kind: 'garden', fn: (r, p) => {
    const a = fractalTree(r, { height: 1.1, trunkRadius: 0.02, depth: 2, children: [4, 6], spread: 0.95, lengthRatio: 0.75, gnarl: 0.12, tropism: 0.06, leafType: 'broadSpray', leafSize: 0.42, leafDensity: 3, crownStart: 0.02, trunkFrac: 0.35, sway: 0.15, ...p });
    const b = fractalTree(r.fork(5), { height: 1.15, trunkRadius: 0.01, depth: 2, children: [4, 6], spread: 0.85, lengthRatio: 0.75, gnarl: 0.12, tropism: 0.08, leafType: 'hydrangea', leafSize: 0.4, leafDensity: 1, crownStart: 0.02, trunkFrac: 0.35, sway: 0.15, leafColor: p.bloomColor, ...p });
    a.leaf.append(b.leaf); return a;
  } },
  roseBush: { kind: 'garden', fn: (r, p) => fractalTree(r, { height: 1.2, trunkRadius: 0.018, depth: 3, children: [3, 4], spread: 0.7, lengthRatio: 0.72, gnarl: 0.1, tropism: 0.1, leafType: 'rose', leafSize: 0.42, leafDensity: 2, crownStart: 0.05, trunkFrac: 0.35, sway: 0.2, leafColor: p.bloomColor, ...p }) },
  hedge: { kind: 'garden', fn: (r, p) => shapedVolume(r, { shape: 'box', w: 2.0, h: 1.1, d: 0.7, cards: 520, cardSize: 0.34, leafType: 'smallSpray', ...p }) },
  topiaryBall: { kind: 'garden', fn: (r, p) => shapedVolume(r, { shape: 'sphere', radius: 0.45, cards: 190, cardSize: 0.28, leafType: 'smallSpray', lift: 0.2, trunk: 0.32, trunkRadius: 0.028, ...p }) }, // ball on a short clear stem so it never hovers
  cypress: { kind: 'garden', fn: (r, p) => shapedVolume(r, { shape: 'column', radius: 0.55, height: 5.5, cards: 520, cardSize: 0.5, leafType: 'needles', leafColor: hsl(0.36, 0.25, 0.85), trunk: 0.3, ...p }) },
  wallIvy: { kind: 'garden', fn: (r, p) => wallClimber(r, { width: 2.2, height: 2.6, ...p }) },
  japaneseMaple: { kind: 'garden', fn: (r, p) => fractalTree(r, { height: 3.2, trunkRadius: 0.09, depth: 4, children: [2, 3], spread: 0.85, lengthRatio: 0.7, gnarl: 0.1, tropism: -0.01, leafType: 'mapleRed', leafSize: 0.55, leafDensity: 4, crownStart: 0.25, trunkFrac: 0.3, sway: 0.3, roots: 5, barkColor: hsl(0.02, 0.2, 0.6), ...p }) },
  // ------------------------------ interior (potted)
  monstera: { kind: 'interior', fn: potted((r, p, b, o) => rosette(r, { count: 8, leafType: 'monstera', len: [0.34, 0.48], petiole: [0.45, 0.8], stemRadius: 0.008, stemArc: 0.75, elevation: [0.45, 1.25], droop: 0.35, fold: 0.12, segL: 6, segW: 4, sway: 0.06, flutter: 0.3, spread: 0.05, ...p }, b, o), { style: 'terracotta', R: 0.17, H: 0.3 }) },
  fiddleLeafFig: { kind: 'interior', fn: potted((r, p, b, o) => {
    const H = p.height ?? 1.3; const pts = polyCurve(o, V3(r.float(-0.05, 0.05), 1, 0.02), H, 12, (d) => d.add(V3(r.gauss() * 0.02, 0, r.gauss() * 0.02)).normalize());
    addTube(b.bark, pts, pts.map((_, i) => 0.018 * lerp(1, 0.5, i / 12)), { radial: 7, uvMode: 'bark', color: hsl(0.08, 0.15, 0.8), winds: pts.map((q) => (q.y - o.y) * 0.01) });
    const n = p.leaves ?? 22;
    for (let i = 0; i < n; i++) {
      const s = lerp(0.3, 1, i / n), idx = Math.round(s * 12), q = pts[idx], az = i * GOLDEN;
      const d = V3(Math.cos(az), lerp(0.15, 0.9, s), Math.sin(az)).normalize();
      addLeaf(b.leaf, leafMatrix(q, d, UP, r.float(-0.2, 0.2), 1), { type: 'fiddle', len: r.float(0.22, 0.32) * lerp(1, 0.75, s), fold: 0.15, droop: 0.4, segL: 5, segW: 4, curl: 0.04, color: tintC(new THREE.Color(1, 1, 1), r), ao: lerp(0.65, 1, s), wind: [0.01, 0.03], flutter: 0.25, phase: r.float() });
    }
    return { height: H + 0.15, radius: 0.35 };
  }, { style: 'basket', R: 0.18, H: 0.32 }) },
  snakePlant: { kind: 'interior', fn: potted((r, p, b, o) => rosette(r, { count: 11, leafType: 'snake', len: [0.45, 0.8], elevation: [1.25, 1.5], droop: 0.08, fold: 0.35, twist: 0.25, segL: 6, segW: 2, sway: 0.02, flutter: 0.05, spread: 0.07, innerScale: 1.0, ...p }, b, o), { style: 'concrete', R: 0.12, H: 0.24 }) },
  pothos: { kind: 'interior', fn: potted((r, p, b, o, R) => {
    rosette(r, { count: 14, leafType: 'pothos', len: [0.09, 0.13], petiole: [0.06, 0.14], stemRadius: 0.003, elevation: [0.4, 1.0], droop: 0.3, segL: 3, sway: 0.03 }, b, o);
    vineTrails(r, { trails: p.trails ?? 9, length: p.trailLength ?? [0.35, 0.8] }, b.leaf, o, R);
    return { height: 0.15, radius: R + 0.3 };
  }, { style: 'ceramic', R: 0.11, H: 0.16 }) },
  bostonFern: { kind: 'interior', fn: potted((r, p, b, o) => rosette(r, { count: 22, leafType: 'fern', len: [0.45, 0.65], elevation: [0.1, 1.2], droop: 1.8, fold: 0.3, twist: 0.3, segL: 7, sway: 0.04, volumeNormals: true, ao: 0.5, ...p }, b, o), { style: 'sage', R: 0.15, H: 0.26 }) },
  calathea: { kind: 'interior', fn: potted((r, p, b, o) => rosette(r, { count: 10, leafType: 'calathea', len: [0.2, 0.28], petiole: [0.2, 0.32], stemRadius: 0.004, stemArc: 0.25, elevation: [0.7, 1.3], droop: 0.3, fold: 0.15, segL: 5, segW: 2, curl: 0.04, sway: 0.03, stemColor: hsl(0.95, 0.3, 0.35), ...p }, b, o), { style: 'charcoal', R: 0.12, H: 0.2 }) },
  birdOfParadise: { kind: 'interior', fn: potted((r, p, b, o) => rosette(r, { count: 9, leafType: 'banana', len: [0.4, 0.55], petiole: [0.55, 0.9], stemRadius: 0.009, stemArc: 0.2, elevation: [0.9, 1.45], droop: 0.35, fold: 0.15, segL: 6, segW: 4, sway: 0.04, bladeMaxPitch: 0.8, ...p }, b, o), { style: 'concrete', R: 0.2, H: 0.36 }) },
  succulent: { kind: 'interior', fn: potted((r, p, b, o) => { succulent(r, p, b.leaf, o); return { height: 0.08, radius: 0.12 }; }, { style: 'ceramic', R: 0.07, H: 0.08 }) },
  cactus: { kind: 'interior', fn: potted((r, p, b, o) => { cactus(r, { arms: r.int(0, 2), ...p }, b.leaf, o); return { height: p.height ?? 0.35, radius: 0.12 }; }, { style: 'terracotta', R: 0.08, H: 0.12 }) },
  ficusTree: { kind: 'interior', fn: potted((r, p, b, o) => {
    const t = fractalTree(r, { height: 1.5, trunkRadius: 0.025, depth: 3, children: [3, 4], spread: 0.65, lengthRatio: 0.65, gnarl: 0.08, tropism: 0.06, leafType: 'smallSpray', leafSize: 0.26, leafDensity: 4, crownStart: 0.55, trunkFrac: 0.55, sway: 0.05, ...p });
    const m = new THREE.Matrix4().makeTranslation(o.x, o.y, o.z);
    b.bark.append(t.bark, m); b.leaf.append(t.leaf, m); return t;
  }, { style: 'ceramic', R: 0.16, H: 0.28 }) },
};

/** Build raw builders for a species. */
export function buildSpecies(name, seed = 1, params = {}) {
  const sp = SPECIES[name];
  if (!sp) throw new Error(`Unknown species "${name}". Available: ${Object.keys(SPECIES).join(', ')}`);
  const res = sp.fn(new RNG(`${name}:${seed}`), params);
  if (params.season || params.health) applySeason(res, sp, params, new RNG(`${name}:${seed}:season`));
  return res;
}

// =====================================================================================
// Seasons & health. params: season 'spring'|'summer'|'autumn'|'winter', health 'healthy'|'dry'|'dead'.
// Snow is shader-level and global: kit.snow = 0..1.
// Deciduous plants (SPECIES[x].habit === 'deciduous') colour then drop their leaves; herbaceous ones
// (grass, turf, perennials) go straw-coloured; evergreens stay green.
// =====================================================================================
export const FLOWER_TYPES = new Set(['blossom', 'lavender', 'hydrangea', 'rose', 'umbel', 'tinyFlowers', 'starCluster', 'trumpet', 'vinca', 'dianthus', 'salvia', 'bloom']);
// tints are applied to the desaturated texel (patchWarmTint), so these read as absolute hues
const AUTUMN = [[2.7, 1.9, 0.3], [2.9, 1.25, 0.25], [2.7, 0.5, 0.3], [1.9, 0.95, 0.45], [2.5, 1.75, 0.35]];
const STRAW = [2.3, 1.75, 0.95], BROWN = [1.8, 1.0, 0.55];
function recolor(b, l, mul, amt = 1) { for (let v = l.v0; v < l.v1; v++) for (let c = 0; c < 3; c++) b.col[v * 3 + c] *= lerp(1, mul[c], amt); }
export function applySeason(res, sp, p, r) {
  const b = res.leaf; if (!b || !b.leaves.length) return res;
  const habit = sp.habit || (['grass', 'turf'].includes(sp.kind) ? 'herbaceous' : 'evergreen');
  const season = p.season || 'summer';
  let drop = null;
  if (season === 'autumn') {
    for (const l of b.leaves) {
      if (FLOWER_TYPES.has(l.type)) continue;
      if (habit === 'deciduous') recolor(b, l, r.pick(AUTUMN), r.float(0.6, 1));
      else if (habit === 'herbaceous') recolor(b, l, STRAW, r.float(0.3, 0.8));
      else recolor(b, l, [1.08, 1.0, 0.85]);
    }
    drop = (l) => FLOWER_TYPES.has(l.type) ? r.chance(0.75) : (habit === 'deciduous' && r.chance(p.leafFall ?? 0.25));
  } else if (season === 'winter') {
    for (const l of b.leaves) if (habit === 'herbaceous' && !FLOWER_TYPES.has(l.type)) recolor(b, l, STRAW, r.float(0.8, 1));
    drop = (l) => FLOWER_TYPES.has(l.type) || habit === 'deciduous' || (habit === 'herbaceous' && r.chance(0.35));
  } else if (season === 'spring' && habit === 'deciduous') {
    for (const l of b.leaves) if (!FLOWER_TYPES.has(l.type)) recolor(b, l, [1.15, 1.18, 0.7]); // fresh lime flush
  }
  if (p.health === 'dry' || p.health === 'dead') {
    const k = p.health === 'dead' ? 1 : 0.45;
    for (const l of b.leaves) if (r.chance(k)) recolor(b, l, BROWN, r.float(0.6, 1)); else if (p.health === 'dry') recolor(b, l, [1.15, 1.0, 0.7], 0.6);
    const prev = drop; drop = (l) => (prev && prev(l)) || r.chance(p.health === 'dead' ? 0.5 : 0.18);
  }
  if (drop) res.leaf = b.dropLeaves(drop);
  return res;
}
