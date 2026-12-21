// Japanese side gardens: winding raked-gravel paths (kare-sansui style) with cobble edging and stepping
// stones. Node-safe (the validator builds it too): geometry only; the browser swaps the gravel material
// for the raked shader (makeRakedGravel, main.js) using the foliage kit's gravel texture.
//
// plan: garden.zen = [{ id, width, pts: [[x, z], ...] }]  (centre line, world, on the lawn)
//   * the centre line is a centripetal Catmull-Rom spline, sampled every 0.12 m
//   * gravel ribbon: top = lawn + 3 cm, uv = (metres along, metres across)  -> rake lines follow the path
//   * cobble edging both sides (6-sided squashed setts, 0.16 m pitch), stepping stones (rounded slabs)
//     every ~0.58 m, zig-zagging a little about the centre
import * as THREE from '../../vendor/three.module.js';
import { PartBuilder, mulberry } from './parts.js';

const GRAVEL_UP = 0.025, STONE_TOP = 0.055, COBBLE_W = 0.12;

export function samplePath(pts, step = 0.12) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const n = Math.max(8, Math.ceil(curve.getLength() / step));
  return curve.getSpacedPoints(n).map((p) => [p.x, p.z]);
}

/** distance from (x, z) to a sampled polyline */
export function distToPath(x, z, S) {
  let best = Infinity;
  for (let i = 0; i < S.length - 1; i++) {
    const [ax, az] = S[i], [bx, bz] = S[i + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
    const t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

export function buildZen(zenList = [], groundY = 0, materials, bedList = []) {
  const group = new THREE.Group(); group.name = 'zen';
  const paths = [], polys = [], gravelMeshes = [];
  const pb = new PartBuilder();
  // paths first (centre line + frames), so curved beds can follow a path's edge
  const PD = {};
  for (const Z of zenList) {
    const S = samplePath(Z.pts), hw = Z.width / 2;
    const fr = S.map((p, i) => {
      const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)];
      const tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1;
      return { p, t: [tx / l, tz / l], n: [-tz / l, tx / l] };
    });
    PD[Z.id] = { S, hw, fr };
  }
  const beds = buildBeds(bedList, PD, groundY, pb, polys);
  const bedEdge = beds.flatMap((b) => b.edge);
  const nearBed = (x, z) => bedEdge.some(([bx, bz]) => Math.abs(bx - x) < 0.2 && Math.abs(bz - z) < 0.2 && Math.hypot(bx - x, bz - z) < 0.2);
  for (const Z of zenList) {
    const { S, hw, fr } = PD[Z.id], R = mulberry(Z.seed ?? 7);
    const EL = offsetEdge(fr, -1, hw), ER = offsetEdge(fr, 1, hw), CL = offsetEdge(fr, -1, hw + COBBLE_W), CR = offsetEdge(fr, 1, hw + COBBLE_W);
    // ---- gravel ribbon (uv = along, across in metres; 'across' = world direction across the path)
    const pos = [], uv = [], nor = [], acr = [];
    let s = 0;
    const y = groundY + GRAVEL_UP;
    for (let i = 0; i < fr.length - 1; i++) {
      const A = fr[i], B = fr[i + 1], ds = Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1]);
      const v = (j, side) => { const q = (side < 0 ? EL : ER)[j]; return [q[0], y, q[1]]; };
      const quad = [[i, A, -1, s], [i + 1, B, -1, s + ds], [i + 1, B, 1, s + ds], [i, A, -1, s], [i + 1, B, 1, s + ds], [i, A, 1, s]];
      for (const [j, F, side, u] of quad) { pos.push(...v(j, side)); uv.push(u, side * hw); nor.push(0, 1, 0); acr.push(F.n[0], 0, F.n[1]); }
      s += ds;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('across', new THREE.Float32BufferAttribute(acr, 3));
    // keep every triangle facing up
    const P = g.attributes.position.array;
    for (let t = 0; t < P.length; t += 9) {
      const e1x = P[t + 3] - P[t], e1z = P[t + 5] - P[t + 2], e2x = P[t + 6] - P[t], e2z = P[t + 8] - P[t + 2];
      if (e1z * e2x - e1x * e2z < 0) { // swap v1/v2 with all their attributes
        const T = t / 9;
        for (const [arr, n] of [[P, 3], [g.attributes.uv.array, 2], [g.attributes.across.array, 3]]) for (let q = 0; q < n; q++) { const o = T * 3 * n; const tmp = arr[o + n + q]; arr[o + n + q] = arr[o + 2 * n + q]; arr[o + 2 * n + q] = tmp; }
      }
    }
    const gravel = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#e7e3da', roughness: 0.95 }));
    gravel.receiveShadow = true; gravel.name = `gravel:${Z.id}`;
    group.add(gravel); gravelMeshes.push(gravel);
    // ---- cobble edging: squashed 6-sided setts along both edges
    const greys = ['#8e8b86', '#a19d97', '#7f7c78', '#96928b'];
    for (const side of [-1, 1]) {
      let acc = 0;
      for (let i = 1; i < fr.length; i++) {
        acc += Math.hypot(fr[i].p[0] - fr[i - 1].p[0], fr[i].p[1] - fr[i - 1].p[1]);
        if (acc < 0.125) continue;
        acc = 0;
        const F = fr[i], off = hw + COBBLE_W / 2 - 0.01;
        if ((side < 0 ? CL : CR)[i].held || (side < 0 ? CL : CR)[i - 1].held) continue; // inner side of a tight bend: setts would pile up
        const cx = F.p[0] + F.n[0] * off * side, cz = F.p[1] + F.n[1] * off * side;
        if (nearBed(cx, cz)) continue; // a bed's paver edging takes the place of the cobbles here
        const yaw = Math.atan2(F.t[0], F.t[1]);
        const geo = new THREE.IcosahedronGeometry(0.07, 0), sc = 0.85 + R() * 0.3;   // river cobble: 20 tris, half sunk
        geo.scale(0.95 * sc, 0.62, 0.8 * sc); geo.rotateY(yaw + (R() - 0.5) * 1.2);
        pb._push(geo, { c: greys[Math.floor(R() * 4)], s: 'concrete' }, [cx, groundY + 0.006 + R() * 0.01, cz]);
      }
    }
    // ---- stepping stones: flat rounded slabs (superellipse, long side across the path), bevelled top edge,
    //      zig-zagging a little about the centre, ~0.58 m pitch (one easy stride)
    let acc = 0.3, k = 0;
    for (let i = 1; i < fr.length - 1; i++) {
      acc += Math.hypot(fr[i].p[0] - fr[i - 1].p[0], fr[i].p[1] - fr[i - 1].p[1]);
      if (acc < 0.58) continue;
      acc = 0; k++;
      const F = fr[i], lat = (k % 2 ? 0.07 : -0.07) + (R() - 0.5) * 0.06;
      const cx = F.p[0] + F.n[0] * lat, cz = F.p[1] + F.n[1] * lat;
      const A = 0.27 + R() * 0.05, Bh = 0.18 + R() * 0.04, tw = (R() - 0.5) * 0.5, M = 14;
      const ax = [F.n[0] * Math.cos(tw) - F.t[0] * Math.sin(tw), F.n[1] * Math.cos(tw) - F.t[1] * Math.sin(tw)]; // long axis
      const bx = [-ax[1], ax[0]];
      const top = groundY + STONE_TOP, bev = top - 0.014, bot = groundY + 0.005;
      const ring = (inset) => Array.from({ length: M }, (_, j) => {
        const a = (j / M) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
        const e = 0.5, u = Math.sign(c) * Math.abs(c) ** e * (A - inset) * (1 + (j % 3 ? 0 : 0.03)), v = Math.sign(sn) * Math.abs(sn) ** e * (Bh - inset);
        return [cx + ax[0] * u + bx[0] * v, cz + ax[1] * u + bx[1] * v];
      });
      let O = ring(0), I = ring(0.025);
      // keep the fan counter-clockwise seen from above
      const area = O.reduce((s2, p, j) => { const q = O[(j + 1) % M]; return s2 + p[0] * q[1] - q[0] * p[1]; }, 0);
      if (area < 0) { O = O.reverse(); I = I.reverse(); }
      const tri = [];
      for (let j = 0; j < M; j++) {
        const a = O[j], b = O[(j + 1) % M], ia = I[j], ib = I[(j + 1) % M];
        tri.push(cx, top, cz, ib[0], top, ib[1], ia[0], top, ia[1]);                                         // top
        tri.push(ia[0], top, ia[1], ib[0], top, ib[1], b[0], bev, b[1], ia[0], top, ia[1], b[0], bev, b[1], a[0], bev, a[1]); // bevel
        tri.push(a[0], bot, a[1], b[0], bot, b[1], b[0], bev, b[1], a[0], bot, a[1], b[0], bev, b[1], a[0], bev, a[1]);       // side
      }
      pb.tris(tri, { c: ['#85888c', '#7a7d81', '#8f9195'][k % 3], s: 'concrete' });
    }
    // lawn cut-out polygon (ribbon + edging)
    const out = hw + COBBLE_W, left = [], right = [];
    for (const F of fr) { left.push([F.p[0] + F.n[0] * out, F.p[1] + F.n[1] * out]); right.push([F.p[0] - F.n[0] * out, F.p[1] - F.n[1] * out]); }
    // split into short quads so the lawn mask's polygon test stays exact on the curves
    for (let i = 0; i < fr.length - 1; i++) polys.push([left[i], left[i + 1], right[i + 1], right[i]]);
    paths.push({ id: Z.id, S, half: hw + COBBLE_W, hw });
  }
  if (zenList.length || beds.length) { const stones = pb.build(materials); stones.name = 'zen-stones'; group.add(stones); }
  return { group, paths, polys, gravelMeshes, beds };
}

/** offset of a sampled path; on the inside of a tight bend an offset point would run backwards and fold
 *  over itself (coplanar overlap = flicker), so it is held at the last point that moved forward */
function offsetEdge(fr, side, off) {
  const E = [];
  for (let i = 0; i < fr.length; i++) {
    const F = fr[i], q = [F.p[0] + F.n[0] * off * side, F.p[1] + F.n[1] * off * side];
    if (i && ((q[0] - E[i - 1][0]) * F.t[0] + (q[1] - E[i - 1][1]) * F.t[1]) < 0.01) { E.push(E[i - 1]); E[i].held = true; } else E.push(q);
  }
  return E;
}

export function pointInPoly(x, z, P) {
  let inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, zi] = P[i], [xj, zj] = P[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// ======================================================================= curved planting beds
// garden.beds = [{ id, wall: [[x, z], [x, z]],           straight side against the house (mulch runs to it)
//                  curve: [[x, z], ...]                  free outline (Catmull-Rom) between the two wall ends
//                  | follow: { path, side, z0, z1 },      or: hug a zen path's edge (side -1/+1 = path normal)
//                  palette: { back, mid, front }, seed, allow: [ids of props standing in the bed] }]
// Built here: the paver edging (térkő: 20x10x7 cm setts laid along the curve, 4 cm proud) and the outline.
// planBeds() (after the props exist) adds planting + bark + mulch as the foliage of a pseudo item.
const PAVER = { l: 0.2, w: 0.1, h: 0.07, top: 0.04 };
function buildBeds(bedList, PD, groundY, pb, polys) {
  const out = [];
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  for (const B of bedList) {
    const [A, W] = B.wall;
    let ctrl;
    if (B.follow) {
      const P = PD[B.follow.path]; if (!P) throw new Error(`bed ${B.id}: no zen path ${B.follow.path}`);
      const E = offsetEdge(P.fr, B.follow.side, P.hw + PAVER.w + 0.03);
      ctrl = E.filter((q) => !q.held && q[1] >= B.follow.z0 && q[1] <= B.follow.z1);
    } else ctrl = B.curve.map((p) => [...p]);
    // run the outline from the wall end nearest the curve's start to the other end
    const [s0, s1] = d2(ctrl[0], A) < d2(ctrl[0], W) ? [A, W] : [W, A];
    const edge = samplePath([s0, ...ctrl, s1], 0.06);
    const poly = edge.map((p) => [...p]); // closed by the straight wall side (s1 -> s0)
    const R = mulberry((B.seed ?? 3) * 31 + 5), greys = ['#8d8b87', '#9a9893', '#83817d', '#a3a09a'];
    let acc = 0, k = 0;
    for (let i = 1; i < edge.length; i++) {
      acc += Math.hypot(edge[i][0] - edge[i - 1][0], edge[i][1] - edge[i - 1][1]);
      if (acc < PAVER.l + 0.008) continue;
      acc = 0; k++;
      // paver centred on the middle of the last 0.2 m of edge, laid outward of the mulch
      const j = Math.max(0, i - 2), a = edge[Math.max(0, i - 4)], b = edge[i];
      let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      let nx = -tz, nz = tx;
      const [px, pz] = edge[j];
      if (pointInPoly(px + nx * 0.05, pz + nz * 0.05, poly)) { nx = -nx; nz = -nz; }
      const cx = px + nx * (PAVER.w / 2 + 0.004), cz = pz + nz * (PAVER.w / 2 + 0.004);
      if (Math.min(d2([cx, cz], s0), d2([cx, cz], s1)) < 0.14 ** 2) continue; // stop short of the house wall
      const top = groundY + PAVER.top + (k % 2 ? 0.002 : -0.002);
      pb._push(new THREE.BoxGeometry(PAVER.l, PAVER.h, PAVER.w), { c: greys[Math.floor(R() * 4)], s: 'concrete' },
        [cx, top - PAVER.h / 2, cz], [0, Math.atan2(-tz, tx) + (R() - 0.5) * 0.04, 0]);
      const hl = PAVER.l / 2 + 0.01, hw2 = PAVER.w / 2 + 0.01;
      polys.push([[cx - tx * hl - nx * hw2, cz - tz * hl - nz * hw2], [cx + tx * hl - nx * hw2, cz + tz * hl - nz * hw2], [cx + tx * hl + nx * hw2, cz + tz * hl + nz * hw2], [cx - tx * hl + nx * hw2, cz - tz * hl + nz * hw2]]);
    }
    polys.push(poly);
    out.push({ id: B.id, spec: B, poly, edge, wall: [s0, s1] });
  }
  return out;
}

const BED_PALETTE = {
  back: ['globeArborvitae', 'dwarfBoxwood', 'japaneseHolly'],
  mid: ['hydrangeaMophead', 'dwarfAbelia', 'azalea', 'agapanthus'],
  front: ['liriope', 'dianthus', 'salvia', 'alyssum', 'whitePetunia'],
};
const LAYER = { back: { r: 0.42, h: 0.95 }, mid: { r: 0.3, h: 0.6 }, front: { r: 0.17, h: 0.3 } };

/** planting for the curved beds: shrubs along the wall, a mid layer, drifts of flowers / grasses along the
 *  pavers, bark pieces on the mulch. Avoids the props standing in a bed (tsukubai, rocks...). Returns
 *  pseudo items { spec: { foliage, mulchTris } } for growFoliage. */
export function planBeds(beds, items, groundY) {
  const res = [];
  for (const bed of beds) {
    const B = bed.spec, pal = { ...BED_PALETTE, ...(B.palette || {}) }, R = mulberry((B.seed ?? 3) * 97 + 11);
    const P = bed.poly, xs = P.map((p) => p[0]), zs = P.map((p) => p[1]);
    const [w0, w1] = bed.wall;
    const dWall = (x, z) => { const dx = w1[0] - w0[0], dz = w1[1] - w0[1], L = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - w0[0]) * dx + (z - w0[1]) * dz) / L)); return Math.hypot(x - w0[0] - dx * t, z - w0[1] - dz * t); };
    const dEdge = (x, z) => distToPath(x, z, bed.edge);
    const blockers = items.filter((it) => it.exterior && (pointInPoly(it.x, it.z, P) || it.poly.some(([x, z]) => pointInPoly(x, z, P))))
      .map((it) => ({ x: it.x, z: it.z, r: Math.max(...it.poly.map(([x, z]) => Math.hypot(x - it.x, z - it.z))) * 0.85 }));
    const cand = [];
    for (let x = Math.min(...xs); x < Math.max(...xs); x += 0.16) for (let z = Math.min(...zs); z < Math.max(...zs); z += 0.16) {
      const px = x + (R() - 0.5) * 0.12, pz = z + (R() - 0.5) * 0.12;
      if (pointInPoly(px, pz, P)) cand.push([px, pz, R()]);
    }
    cand.sort((a, b) => a[2] - b[2]);
    const placed = [], foliage = [];
    const hash = (x, z, n) => { const h = Math.sin(Math.floor(x / 1.3) * 12.9898 + Math.floor(z / 1.3) * 78.233 + (B.seed ?? 3)) * 43758.5453; return Math.floor((h - Math.floor(h)) * n); };
    for (const layer of ['back', 'mid', 'front']) {
      const { r, h } = LAYER[layer], list = pal[layer]; if (!list?.length) continue;
      for (const [x, z] of cand) {
        const de = dEdge(x, z), dw = dWall(x, z);
        if (de < r * 0.75 + 0.04 || dw < r * 0.85) continue;
        if (layer === 'back' && !(dw < r + 0.45 && de > 0.45)) continue;
        if (layer === 'mid' && de < 0.36) continue;
        if (layer === 'front' && de > 0.5) continue;
        if (placed.some((q) => Math.hypot(q.x - x, q.z - z) < (q.r + r) * (layer === 'front' ? 0.9 : 0.8))) continue;
        if (blockers.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + r * 0.6)) continue;
        const sp = list[hash(x, z, list.length)], k = 0.85 + R() * 0.3;
        placed.push({ x, z, r }); foliage.push({ sp, x, y: 0.02, z, h: h * k, r: r * k, seed: 1 + Math.floor(R() * 3) });
      }
    }
    for (const [x, z] of cand.filter((c, i) => i % 9 === 0)) if (dEdge(x, z) > 0.18) foliage.push({ sp: 'barkPieces', x, y: 0.021, z, fit: false, seed: 1 + Math.floor(R() * 4), scale: 0.45 });
    // mulch: the outline triangulated (the straight wall side closes it)
    const tri = THREE.ShapeUtils.triangulateShape(P.map(([x, z]) => new THREE.Vector2(x, z)), []);
    const mulchTris = tri.flatMap((t) => t.map((i) => P[i]));
    res.push({ id: bed.id, x: 0, y: groundY, z: 0, rot: 0, exterior: true, spec: { foliage, mulchTris, mulchY: 0.02 }, plants: placed.length });
  }
  return res;
}
