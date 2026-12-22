// Validator: proves the model has no clipping / overlap / z-fighting and that it is usable.
// Works on the output of assemble(). Pure math – runs in node and browser.
import * as THREE from '../../vendor/three.module.js';
import { openingRect } from './structure.js';
import { footprint } from './assemble.js';
import { distToPath, pointInPoly } from './zen.js';

const inRectP = (r, x, z, tol = 1e-4) => x >= r[0] - tol && x <= r[2] + tol && z >= r[1] - tol && z <= r[3] + tol;
const rectOverlap = (a, b, tol = 1e-4) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > tol && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > tol;
const rectPoly = (r) => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];

/** SAT: penetration depth of two convex polygons (0 if separated) */
export function polyPenetration(A, B) {
  let min = Infinity;
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const [x1, z1] = P[i], [x2, z2] = P[(i + 1) % P.length];
    const nx = -(z2 - z1), nz = x2 - x1, L = Math.hypot(nx, nz);
    const ax = nx / L, az = nz / L;
    const pa = A.map(([x, z]) => x * ax + z * az), pb = B.map(([x, z]) => x * ax + z * az);
    const o = Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb));
    if (o <= 0) return 0;
    min = Math.min(min, o);
  }
  return min;
}

function sampleEdges(poly, n = 6) {
  const pts = [];
  for (let i = 0; i < poly.length; i++) {
    const [x1, z1] = poly[i], [x2, z2] = poly[(i + 1) % poly.length];
    for (let k = 0; k < n; k++) pts.push([x1 + ((x2 - x1) * k) / n, z1 + ((z2 - z1) * k) / n]);
  }
  return pts;
}

export function doorZones(o) {
  // returns [{poly, y0, y1, kind}] in plan
  const zones = [];
  const W = o.a1 - o.a0;
  const mk = (v0, v1) => (o.axis === 'x' ? [o.a0, Math.min(v0, v1), o.a1, Math.max(v0, v1)] : [Math.min(v0, v1), o.a0, Math.max(v0, v1), o.a1]);
  const faceP = o.c + o.t / 2, faceN = o.c - o.t / 2;
  if (o.type === 'door') {
    const sw = o.swing > 0 ? mk(faceP, faceP + W) : mk(faceN, faceN - W);
    zones.push({ rect: sw, y0: 0, y1: o.head, kind: 'swing' });
    const ps = o.swing > 0 ? mk(faceN, faceN - 0.5) : mk(faceP, faceP + 0.5);
    zones.push({ rect: ps, y0: 0, y1: 2.0, kind: 'passage', exteriorOk: !!o.exterior });
  } else if (o.type === 'slider') {
    zones.push({ rect: mk(faceP, faceP + 0.6), y0: 0, y1: 2.0, kind: 'passage' });
    zones.push({ rect: mk(faceN, faceN - 0.6), y0: 0, y1: 2.0, kind: 'passage' });
  } else if (o.type === 'garage') {
    const ph = o.head + 0.05;
    zones.push({ rect: o.swing > 0 ? mk(faceP, faceP + ph + 0.05) : mk(faceN, faceN - ph - 0.05), y0: 0, y1: o.head + 0.15, kind: 'sweep' });
    zones.push({ rect: o.swing > 0 ? mk(faceN, faceN - 1.0) : mk(faceP, faceP + 1.0), y0: 0, y1: 2.0, kind: 'passage', exteriorOk: true });
  }
  return zones;
}

export function validate(model, { zfight = true, reach = true } = {}) {
  const { plan, items } = model;
  const errors = [], warnings = [], info = {};
  const err = (code, msg) => errors.push(`[${code}] ${msg}`);

  // ---------------- 1. structure sanity
  for (const r of plan.rooms) for (const rc of r.rects) {
    for (const w of plan.walls) if (rectOverlap(rc, w.rect)) err('ROOM-WALL', `${r.id} rect ${rc} overlaps wall ${w.rect}`);
  }
  for (let i = 0; i < plan.rooms.length; i++) for (let j = i + 1; j < plan.rooms.length; j++)
    for (const a of plan.rooms[i].rects) for (const b of plan.rooms[j].rects) if (rectOverlap(a, b)) err('ROOM-ROOM', `${plan.rooms[i].id} overlaps ${plan.rooms[j].id}`);
  const inWall = (x, z) => plan.walls.some((w) => inRectP(w.rect, x, z, 1e-6));
  for (const o of plan.openings) {
    const r = openingRect(o);
    const margin = o.type === 'window' ? 0.0 : 0.07; // casings need 7cm of wall beside the opening
    const ext = o.axis === 'x' ? [r[0] - margin, r[1], r[2] + margin, r[3]] : [r[0], r[1] - margin, r[2], r[3] + margin];
    for (let a = 0; a <= 10; a++) for (let b = 0; b <= 4; b++) {
      const x = ext[0] + ((ext[2] - ext[0]) * a) / 10, z = ext[1] + ((ext[3] - ext[1]) * b) / 4;
      const xx = Math.min(Math.max(x, ext[0] + 1e-3), ext[2] - 1e-3), zz = Math.min(Math.max(z, ext[1] + 1e-3), ext[3] - 1e-3);
      if (!inWall(xx, zz)) { err('OPENING', `${o.id} not fully inside a wall (+${margin}m jamb) at ${xx.toFixed(3)},${zz.toFixed(3)}`); a = 99; break; }
    }
    // casings stand proud of the wall face: their footprint must not enter another wall
    if (o.type === 'door') for (const sgn of (o.casing ?? [-1, 1])) {
      const f = o.c + (sgn * o.t) / 2, f2 = f + sgn * 0.02;
      const cr = o.axis === 'x' ? [o.a0 - 0.07, Math.min(f, f2), o.a1 + 0.07, Math.max(f, f2)] : [Math.min(f, f2), o.a0 - 0.07, Math.max(f, f2), o.a1 + 0.07];
      for (const w of plan.walls) if (rectOverlap(cr, w.rect, 1e-4)) err('CASING', `${o.id} casing clips wall ${w.rect}`);
    }
    if (o.head >= plan.H - 0.1) err('OPENING', `${o.id} head ${o.head} too close to ceiling`);
    if (o.type === 'window' && o.sill >= o.head) err('OPENING', `${o.id} sill>=head`);
  }

  // ---------------- 2. prop geometry: fits declared box, triangle budget
  const bb = new THREE.Box3();
  for (const it of items) {
    const { w, d, h } = it.spec;
    bb.makeEmpty();
    it.obj.children.forEach((m) => { m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox); });
    const tol = 0.002;
    if (bb.min.x < -w / 2 - tol || bb.max.x > w / 2 + tol || bb.min.z < -d / 2 - tol || bb.max.z > d / 2 + tol || bb.min.y < -tol || bb.max.y > h + tol)
      err('PROP-BOUNDS', `${it.id} (${it.it.type}) mesh exceeds declared ${w}x${d}x${h}: min ${bb.min.toArray().map((v) => v.toFixed(3))} max ${bb.max.toArray().map((v) => v.toFixed(3))}`);
    if (it.spec.y0 !== undefined && bb.min.y < it.spec.y0 - tol) err('PROP-BOUNDS', `${it.id} below its mount height`);
    if (it.tris > 500) err('TRIS', `${it.id} (${it.it.type}) has ${it.tris} triangles > 500`);
  }
  info.maxPropTris = Math.max(...items.map((i) => i.tris));
  info.propTris = Object.fromEntries([...new Set(items.map((i) => i.it.type))].map((t) => [t, Math.max(...items.filter((i) => i.it.type === t).map((i) => i.tris))]));

  // ---------------- 3. containment in room
  const roomById = Object.fromEntries(plan.rooms.map((r) => [r.id, r]));
  const inRoom = (room, x, z) => room.rects.some((rc) => inRectP(rc, x, z, 2e-4));
  for (const it of items) {
    if (it.exterior) continue;
    const room = roomById[it.room];
    if (!room) { err('ROOM', `${it.id} unknown room ${it.room}`); continue; }
    for (const [x, z] of sampleEdges(it.poly)) if (!inRoom(room, x, z)) { err('OUTSIDE-ROOM', `${it.id} footprint leaves ${room.id} at ${x.toFixed(3)},${z.toFixed(3)} (clips a wall)`); break; }
  }

  // ---------------- 4. prop-prop overlap (footprint SAT + height range)
  const solid = items.filter((i) => !i.spec.isRug);
  for (let a = 0; a < solid.length; a++) for (let b = a + 1; b < solid.length; b++) {
    const A = solid[a], B = solid[b];
    if (A.it.on === B.id || B.it.on === A.id) continue;
    if (A.it.supports === B.id || B.it.supports === A.id) continue; // posts carrying a roof / canopy
    const yo = Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0);
    if (yo <= 0.002) continue;
    const p = polyPenetration(A.poly, B.poly);
    if (p > 0.002) err('OVERLAP', `${A.id} <-> ${B.id} intersect (${(p * 100).toFixed(1)}cm)`);
  }
  for (const it of items.filter((i) => i.it.on)) {
    const parent = items.find((p) => p.id === it.it.on);
    for (const [x, z] of it.poly) if (!parent.poly || polyPenetration([[x - 1e-4, z - 1e-4], [x + 1e-4, z - 1e-4], [x + 1e-4, z + 1e-4], [x - 1e-4, z + 1e-4]], parent.poly) === 0) { err('ON-TOP', `${it.id} hangs over the edge of ${parent.id}`); break; }
  }
  // rugs must not overlap each other
  const rugs = items.filter((i) => i.spec.isRug);
  const stacked = (A, B) => (A.spec.lift || 0) >= B.spec.h - 1e-4 || (B.spec.lift || 0) >= A.spec.h - 1e-4; // layered rugs: one lies ON the other
  for (let a = 0; a < rugs.length; a++) for (let b = a + 1; b < rugs.length; b++) if (!stacked(rugs[a], rugs[b]) && polyPenetration(rugs[a].poly, rugs[b].poly) > 0) err('OVERLAP', `rugs ${rugs[a].id} & ${rugs[b].id}`);

  // ---------------- 5. door swing / passage zones
  for (const o of plan.openings) {
    if (o.type === 'window') continue;
    for (const z of doorZones(o)) {
      const zp = rectPoly(z.rect);
      for (const it of items) {
        if (it.spec.isRug) continue;
        if (Math.min(it.y1, z.y1) - Math.max(it.y0, z.y0) <= 0.002) continue;
        if (polyPenetration(it.poly, zp) > 0.002) err('DOOR-ZONE', `${it.id} blocks ${z.kind} zone of ${o.id}`);
      }
    }
  }

  // ---------------- 6. windows not blocked by tall furniture
  for (const o of plan.openings.filter((x) => x.type === 'window')) {
    for (const s of [-1, 1]) {
      const f = o.c + (s * o.t) / 2;
      const r = o.axis === 'x' ? [o.a0, Math.min(f, f + s * 0.3), o.a1, Math.max(f, f + s * 0.3)] : [Math.min(f, f + s * 0.3), o.a0, Math.max(f, f + s * 0.3), o.a1];
      for (const it of items) {
        if (it.spec.isRug || it.it.allowWindow) continue;
        if (Math.min(it.y1, o.head) - Math.max(it.y0, o.sill) <= 0.002) continue;
        if (polyPenetration(it.poly, rectPoly(r)) > 0.002) err('WINDOW', `${it.id} blocks window ${o.id} (top ${it.y1.toFixed(2)} > sill ${o.sill})`);
      }
    }
  }

  // ---------------- 7. access strips in front of usable furniture
  for (const it of items) {
    const acc = it.spec.access;
    if (!acc || it.exterior) continue;
    const c = Math.cos(it.rot), s = Math.sin(it.rot);
    const { w, d } = it.spec;
    const loc = [[-w / 2 + 0.02, d / 2 + 0.01], [w / 2 - 0.02, d / 2 + 0.01], [w / 2 - 0.02, d / 2 + acc], [-w / 2 + 0.02, d / 2 + acc]];
    const poly = loc.map(([lx, lz]) => [it.x + lx * c + lz * s, it.z - lx * s + lz * c]);
    const room = roomById[it.room];
    for (const [x, z] of sampleEdges(poly, 4)) if (!plan.rooms.some((r) => r.rects.some((rc) => inRectP(rc, x, z, 2e-4)))) { err('ACCESS', `${it.id} front faces a wall / leaves room (rotation wrong?)`); break; }
    for (const o of items) {
      if (o === it || o.spec.isRug || o.it.on === it.id || it.it.on === o.id) continue;
      if (o.y0 > 1.0) continue; // overhead items don't block access
      if (it.it.allowAccess?.includes(o.id)) continue;
      if (polyPenetration(poly, o.poly) > 0.005) err('ACCESS', `${o.id} blocks the front (${acc}m) of ${it.id}`);
    }
    void room;
  }

  // ---------------- 7c. Japanese garden paths stay walkable: no exterior prop on the gravel / edging
  for (const P of model.zen?.paths || []) for (const it of items) {
    if (!it.exterior && it.room) continue;
    const pts = [...it.poly, [it.x, it.z]];
    for (let i = 0; i < it.poly.length; i++) { const a = it.poly[i], b = it.poly[(i + 1) % it.poly.length]; pts.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); }
    const d = Math.min(...pts.map(([x, z]) => distToPath(x, z, P.S)));
    const inside = P.S.some(([x, z]) => distPointPoly(x, z, it.poly) === 0);
    if (inside || d < P.half + 0.04) err('ZEN-PATH', `${it.id} (${it.it.type}) sits on the ${P.id} path (clearance ${(d - P.half).toFixed(2)} m)`);
  }
  // ---------------- 7d. curved beds: only listed props stand in a bed; the paver edging stays off the gravel
  for (const bed of model.zen?.beds || []) {
    const pats = bed.spec.allow || [], allow = { has: (id) => pats.some((p) => (p.endsWith('*') ? id.startsWith(p.slice(0, -1)) : p === id)) };
    for (const it of model.items) {
      if (!it.exterior || allow.has(it.id)) continue;
      if (pointInPoly(it.x, it.z, bed.poly) || it.poly.some(([x, z]) => pointInPoly(x, z, bed.poly))) err('BED', `${it.id} (${it.it.type}) stands in bed ${bed.id} (add it to allow, or move it)`);
    }
    for (const P of model.zen.paths) {
      const d = Math.min(...bed.edge.map(([x, z]) => distToPath(x, z, P.S)));
      if (d < P.hw + 0.1) err('BED', `bed ${bed.id} edging runs onto the ${P.id} gravel (${(d - P.hw).toFixed(3)} m from its edge)`);
    }
  }
  // ---------------- 7b. door leaves fully open must not enter any wall
  for (const d of model.interactive.filter((x) => x.kind === 'door')) {
    d.setOpen(1); model.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(d.object);
    for (const w of plan.walls) {
      const wb = new THREE.Box3(new THREE.Vector3(w.rect[0] + 1e-3, -1, w.rect[1] + 1e-3), new THREE.Vector3(w.rect[2] - 1e-3, 9, w.rect[3] - 1e-3));
      if (!box.intersectsBox(wb)) continue;
      const ib = box.clone().intersect(wb);
      const or = openingRect(d.opening);
      if (ib.min.x >= or[0] - 1e-4 && ib.max.x <= or[2] + 1e-4 && ib.min.z >= or[1] - 1e-4 && ib.max.z <= or[3] + 1e-4) continue; // inside its own (empty) opening
      err('DOOR-OPEN', `${d.id} leaf/handle hits wall ${w.rect} when open`);
    }
    d.setOpen(0);
  }
  model.root.updateMatrixWorld(true);

  // ---------------- 7e. drive-in level: garage floor, threshold and drive meet in one plane (3 mm), shut and open door
  for (const d of model.interactive.filter((x) => x.kind === 'garage')) {
    const o = d.opening, ray = new THREE.Raycaster(), xm = (o.a0 + o.a1) / 2, s = -o.swing, ys = [];
    const targets = [model.structure.floors, model.structure.walls, model.structure.slab, model.root.getObjectByName('site')];
    for (let k = -4; k <= 4; k++) {
      ray.set(new THREE.Vector3(xm, 1.2, o.c + s * k * 0.075), new THREE.Vector3(0, -1, 0));
      ys.push(ray.intersectObjects(targets, true)[0]?.point.y ?? NaN);
    }
    info.garageLevel = ys.map((y) => +y.toFixed(3));
    if (!(Math.max(...ys) - Math.min(...ys) < 0.003)) err('LEVEL', `${d.id}: floor / threshold / drive are not in one plane: ${info.garageLevel}`);
    for (const f of [0, 0.25, 0.5, 0.75, 1]) {
      d.setOpen(f); model.root.updateMatrixWorld(true);
      const y = new THREE.Box3().setFromObject(d.object, true).min.y;
      if (y < Math.max(...ys) - 1e-3) err('LEVEL', `${d.id} panel cuts ${(-y * 1000).toFixed(0)} mm into the threshold at ${f * 100}% open`);
    }
    d.setOpen(0);
  }
  model.root.updateMatrixWorld(true);

  // ---------------- 7d. garden gates: leaves clear props and site steps, shut and open
  for (const d of model.interactive.filter((x) => x.kind === 'gate')) {
    for (const f of [0, 0.5, 1]) {
      d.setOpen(f); model.root.updateMatrixWorld(true);
      for (const p of d.pivots) {
        const w = p.children[0], n = 12, len = (d.opening.a1 - d.opening.a0) / d.pivots.length - 0.03;
        for (let k = 0; k <= n; k++) {
          const v = w.localToWorld(new THREE.Vector3((k / n) * len, 0.1, 0));
          for (const it of model.items) if (it.exterior && it.y0 < 0.7 && pointInPoly(v.x, v.z, it.poly)) { err('GATE', `${d.id} leaf hits ${it.id} at ${f * 100}% open`); k = n; break; }
        }
      }
    }
    d.setOpen(0);
  }
  model.root.updateMatrixWorld(true);

  // ---------------- 8. reachability (walk grid, agent radius 0.22, all doors open)
  if (reach) info.reach = reachability(model, errors);

  // ---------------- 9. z-fighting (coplanar, same-facing, overlapping triangles)
  if (zfight) info.zfight = zFightCheck(model, errors);

  return { ok: errors.length === 0, errors, warnings, info };
}

// ------------------------------------------------------------------ reachability
export function buildWalkGrid(model, { cell = 0.05, radius = 0.22, includeProps = true, openDoors = true, skip = null } = {}) {
  const { plan, items } = model;
  const xs0 = -11, zs0 = -18, xs1 = 23, zs1 = 25;
  const NX = Math.ceil((xs1 - xs0) / cell), NZ = Math.ceil((zs1 - zs0) / cell);
  const blocked = new Uint8Array(NX * NZ);
  const idx = (i, j) => j * NX + i;
  const mark = (poly, pad) => {
    let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
    poly.forEach(([x, z]) => { minx = Math.min(minx, x); maxx = Math.max(maxx, x); minz = Math.min(minz, z); maxz = Math.max(maxz, z); });
    const i0 = Math.max(0, Math.floor((minx - pad - xs0) / cell)), i1 = Math.min(NX - 1, Math.ceil((maxx + pad - xs0) / cell));
    const j0 = Math.max(0, Math.floor((minz - pad - zs0) / cell)), j1 = Math.min(NZ - 1, Math.ceil((maxz + pad - zs0) / cell));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const x = xs0 + (i + 0.5) * cell, z = zs0 + (j + 0.5) * cell;
      if (distPointPoly(x, z, poly) < pad) blocked[idx(i, j)] = 1;
    }
  };
  // walls minus door-type openings
  const doorOps = plan.openings.filter((o) => o.type !== 'window' && (openDoors || o.type === 'slider'));
  for (const w of plan.walls) {
    // split wall rect by door rects (simple: mark wall, then unmark door cells after)
    mark(rectPoly(w.rect), radius);
  }
  // reopen doorways: cells inside door rect (+ along the passage) are cleared from wall blocking only
  const wallBlocked = blocked.slice();
  blocked.fill(0);
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    if (!wallBlocked[idx(i, j)]) continue;
    const x = xs0 + (i + 0.5) * cell, z = zs0 + (j + 0.5) * cell;
    // inside a doorway "tube": within the opening span shrunk by radius, any depth near the wall
    const inDoor = doorOps.some((o) => {
      const r = openingRect(o);
      const spanOk = o.axis === 'x' ? x > r[0] + radius && x < r[2] - radius && Math.abs(z - o.c) < o.t / 2 + radius + 0.01 : z > r[1] + radius && z < r[3] - radius && Math.abs(x - o.c) < o.t / 2 + radius + 0.01;
      return spanOk;
    });
    if (!inDoor) blocked[idx(i, j)] = 1;
  }
  if (includeProps) for (const it of items) {
    if (it.spec.isRug || it.y0 > 1.2 || it.exterior && it.spec.h < 0.05) continue;
    if (it.it.on || skip?.has(it.it.type)) continue;
    mark(it.poly, radius);
  }
  // pool water is not walkable (the deck and coping are)
  if (model.garden?.pool) mark(rectPoly(model.garden.pool.water), radius);
  // site steps & terrace are walkable (heights small); outside ground walkable
  return { NX, NZ, cell, xs0, zs0, blocked, idx };
}
function distPointPoly(x, z, poly) {
  // 0 if inside
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  if (inside) return 0;
  let m = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [x1, z1] = poly[i], [x2, z2] = poly[(i + 1) % poly.length];
    const dx = x2 - x1, dz = z2 - z1, L = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / L));
    m = Math.min(m, Math.hypot(x - (x1 + t * dx), z - (z1 + t * dz)));
  }
  return m;
}
function reachability(model, errors) {
  const g = buildWalkGrid(model);
  const { NX, NZ, cell, xs0, zs0, blocked, idx } = g;
  const seen = new Uint8Array(NX * NZ);
  // start in front garden (outside, south of the steps)
  const si = Math.floor((9.45 - xs0) / cell), sj = Math.floor((10.5 - zs0) / cell);
  const q = [[si, sj]]; seen[idx(si, sj)] = 1;
  while (q.length) {
    const [i, j] = q.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= NX || b >= NZ) continue;
      const k = idx(a, b);
      if (seen[k] || blocked[k]) continue;
      seen[k] = 1; q.push([a, b]);
    }
  }
  const res = {};
  for (const r of model.plan.rooms) {
    let tot = 0, ok = 0;
    for (const rc of r.rects) for (let x = rc[0] + cell / 2; x < rc[2]; x += cell) for (let z = rc[1] + cell / 2; z < rc[3]; z += cell) {
      const i = Math.floor((x - xs0) / cell), j = Math.floor((z - zs0) / cell);
      if (blocked[idx(i, j)]) continue;
      tot++; if (seen[idx(i, j)]) ok++;
    }
    res[r.id] = { freeCells: tot, reachable: ok };
    if (ok === 0) errors.push(`[REACH] room ${r.id} is not reachable from the front garden`);
    else if (ok < tot * 0.9) errors.push(`[REACH] room ${r.id}: only ${ok}/${tot} free floor cells reachable (pockets cut off by furniture)`);
  }
  return res;
}

// ------------------------------------------------------------------ z-fighting
export function zFightCheck(model, errors, { extraStates = true } = {}) {
  const tris = [];
  const collect = () => {
    model.root.updateMatrixWorld(true);
    const out = [];
    model.root.traverse((m) => {
      if (!m.isMesh || !m.visible || m.userData.layer === 'leaf') return; // alpha-tested foliage cards cross by design
      const pos = m.geometry.attributes.position;
      const idx = m.geometry.index;
      const n = idx ? idx.count : pos.count;
      const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      const owner = ownerName(m);
      for (let t = 0; t < n; t += 3) {
        for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(pos, idx ? idx.getX(t + k) : t + k).applyMatrix4(m.matrixWorld);
        const nrm = new THREE.Vector3().subVectors(v[1], v[0]).cross(new THREE.Vector3().subVectors(v[2], v[0]));
        const area = nrm.length() / 2;
        if (area < 1e-7) continue;
        nrm.normalize();
        if (nrm.y < -0.99 && v[0].y <= 0.0011) continue; // bottoms resting on floor/ground: never visible
        out.push({ p: v.map((x) => x.clone()), n: nrm, d: nrm.dot(v[0]), owner, double: m.material.side === THREE.DoubleSide });
      }
    });
    return out;
  };
  tris.push(...collect());
  const groups = new Map();
  const q = (x, s) => Math.round(x / s);
  for (const t of tris) {
    const key = `${q(t.n.x, 1e-3)},${q(t.n.y, 1e-3)},${q(t.n.z, 1e-3)},${q(t.d, 5e-4)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
    if (t.double) { // double-sided faces also fight with opposite-facing faces
      const k2 = `${q(-t.n.x, 1e-3)},${q(-t.n.y, 1e-3)},${q(-t.n.z, 1e-3)},${q(-t.d, 5e-4)}`;
      if (!groups.has(k2)) groups.set(k2, []);
      groups.get(k2).push(t);
    }
  }
  let pairs = 0;
  const found = new Map();
  for (const [, list] of groups) {
    if (list.length < 2) continue;
    const n = list[0].n;
    const ax = Math.abs(n.x) > Math.abs(n.y) ? (Math.abs(n.x) > Math.abs(n.z) ? 0 : 2) : Math.abs(n.y) > Math.abs(n.z) ? 1 : 2;
    const pr = (v) => (ax === 0 ? [v.y, v.z] : ax === 1 ? [v.x, v.z] : [v.x, v.y]);
    const P2 = list.map((t) => t.p.map(pr));
    const bbs = P2.map((p) => [Math.min(p[0][0], p[1][0], p[2][0]), Math.min(p[0][1], p[1][1], p[2][1]), Math.max(p[0][0], p[1][0], p[2][0]), Math.max(p[0][1], p[1][1], p[2][1])]);
    for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
      const A = bbs[a], B = bbs[b];
      if (A[2] <= B[0] + 1e-5 || B[2] <= A[0] + 1e-5 || A[3] <= B[1] + 1e-5 || B[3] <= A[1] + 1e-5) continue;
      pairs++;
      const ar = clipArea(P2[a], P2[b]);
      if (ar > 2e-5) {
        const key = [list[a].owner, list[b].owner].sort().join(' & ');
        const f = found.get(key) || { ar: 0, at: list[a].p[0] };
        f.ar += ar; found.set(key, f);
      }
    }
  }
  for (const [k, f] of found) errors.push(`[ZFIGHT] coplanar overlapping faces: ${k} (${(f.ar * 1e4).toFixed(1)} cm² near ${[f.at.x, f.at.y, f.at.z].map((v) => v.toFixed(2)).join(', ')})`);
  return { triangles: tris.length, candidatePairs: pairs, conflicts: found.size };
}
function ownerName(m) {
  let o = m;
  while (o && !(o.name && (o.name.startsWith('prop:') || o.name.startsWith('opening:') || ['walls', 'floors', 'slab', 'roof', 'site', 'pool', 'ground'].includes(o.name)))) o = o.parent;
  return o ? o.name : m.name || m.uuid;
}
// convex polygon clip (Sutherland–Hodgman) area of triangle intersection
function clipArea(subject, clip) {
  const ccw = (p) => { const a = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]); return a < 0 ? [p[0], p[2], p[1]] : p; };
  let out = ccw(subject);
  const c = ccw(clip);
  for (let i = 0; i < 3 && out.length; i++) {
    const A = c[i], B = c[(i + 1) % 3];
    const inside = (p) => (B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0]) >= -1e-12;
    const inter = (p, q2) => {
      const a1 = B[1] - A[1], b1 = A[0] - B[0], c1 = a1 * A[0] + b1 * A[1];
      const a2 = q2[1] - p[1], b2 = p[0] - q2[0], c2 = a2 * p[0] + b2 * p[1];
      const det = a1 * b2 - a2 * b1;
      return [(b2 * c1 - b1 * c2) / det, (a1 * c2 - a2 * c1) / det];
    };
    const inp = out; out = [];
    for (let k = 0; k < inp.length; k++) {
      const P = inp[k], Q = inp[(k + 1) % inp.length];
      if (inside(Q)) { if (!inside(P)) out.push(inter(P, Q)); out.push(Q); }
      else if (inside(P)) out.push(inter(P, Q));
    }
  }
  let ar = 0;
  for (let k = 0; k < out.length; k++) { const p = out[k], q2 = out[(k + 1) % out.length]; ar += p[0] * q2[1] - q2[0] * p[1]; }
  return Math.abs(ar) / 2;
}
