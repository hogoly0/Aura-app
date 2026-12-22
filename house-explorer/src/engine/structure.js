// Structure builder: walls, floors, slab, roof, openings.
//
// Core trick: every solid (walls, slab, roof) is RASTERISED onto a compressed
// grid built from all wall/opening edges. Each cell knows its vertical spans
// (full height minus door/window gaps). Faces are emitted ONLY where a cell
// side is exposed (neighbour has no solid at that height). Consequences:
//   * overlapping wall definitions are harmless (union),
//   * T-junctions / corners never double up,
//   * no hidden internal faces -> no coplanar faces -> no z-fighting,
//   * each exposed face is coloured by what it faces (room paint, exterior,
//     window reveal, wall top cut).
import * as THREE from '../../vendor/three.module.js';
import { PartBuilder, SURF, resolveSurface } from './parts.js';

const EPS = 1e-6;
const uniq = (a) => [...new Set(a.map((v) => Math.round(v * 1e5) / 1e5))].sort((x, y) => x - y);
const inRect = (r, x, z) => x > r[0] + EPS && x < r[2] - EPS && z > r[1] + EPS && z < r[3] - EPS;

/** subtract intervals from interval list */
function subtract(spans, cuts) {
  let out = spans.map((s) => [...s]);
  for (const [c0, c1] of cuts) {
    const next = [];
    for (const [a, b] of out) {
      if (c1 <= a + EPS || c0 >= b - EPS) { next.push([a, b]); continue; }
      if (c0 > a + EPS) next.push([a, c0]);
      if (c1 < b - EPS) next.push([c1, b]);
    }
    out = next;
  }
  return out;
}

/** opening rectangle in plan (x0,z0,x1,z1) */
export function openingRect(o) {
  return o.axis === 'x' ? [o.a0, o.c - o.t / 2, o.a1, o.c + o.t / 2] : [o.c - o.t / 2, o.a0, o.c + o.t / 2, o.a1];
}
export function openingGap(o) {
  if (o.type === 'window') return [o.sill, o.head];
  return [0, o.head]; // doors, sliders, garage: keep a threshold slab base..0
}

class FaceSink {
  constructor(defSurf = 'plain') { this.pos = []; this.nor = []; this.col = []; this.sf = []; this.tO = []; this.tK = []; this.framed = false; this.def = SURF[defSurf] ?? 0; }
  // axis-aligned quad: n = 'x+','x-','y+','y-','z+','z-'; fixed coord f; ranges for other two axes
  // fit = true: tiled floors (paving / ceramic) start whole tiles at this quad's corner (y+ quads)
  quad(n, f, r1, r2, color, fit = false) {
    const [hex, surf] = resolveSurface(color, this.def);
    const fr = fit && n[0] === 'y' ? PartBuilder.tileFit(surf, r1[0], r2[0], r1[1], r2[1]) : null;
    if (fr) this.framed = true;
    const c = new THREE.Color(hex);
    const ax = n[0], s = n[1] === '+' ? 1 : -1;
    let v;
    if (ax === 'x') v = [[f, r1[0], r2[0]], [f, r1[1], r2[0]], [f, r1[1], r2[1]], [f, r1[0], r2[1]]]; // r1=y r2=z
    else if (ax === 'y') v = [[r1[0], f, r2[0]], [r1[1], f, r2[0]], [r1[1], f, r2[1]], [r1[0], f, r2[1]]]; // r1=x r2=z
    else v = [[r1[0], r2[0], f], [r1[1], r2[0], f], [r1[1], r2[1], f], [r1[0], r2[1], f]]; // r1=x r2=y
    const nv = ax === 'x' ? [s, 0, 0] : ax === 'y' ? [0, s, 0] : [0, 0, s];
    // ensure CCW seen from normal
    const a = new THREE.Vector3(...v[0]), b = new THREE.Vector3(...v[1]), cc = new THREE.Vector3(...v[2]);
    const cr = b.clone().sub(a).cross(cc.clone().sub(a));
    if (cr.dot(new THREE.Vector3(...nv)) < 0) v.reverse();
    for (const idx of [0, 1, 2, 0, 2, 3]) { this.pos.push(...v[idx]); this.nor.push(...nv); this.col.push(c.r, c.g, c.b); this.sf.push(surf); this.tO.push(fr ? fr[0] : 0, fr ? fr[1] : 0); this.tK.push(fr ? fr[2] - 1 : 0, fr ? fr[3] - 1 : 0); }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('surf', new THREE.Float32BufferAttribute(this.sf, 1));
    if (this.framed) { g.setAttribute('texO', new THREE.Float32BufferAttribute(this.tO, 2)); g.setAttribute('texK', new THREE.Float32BufferAttribute(this.tK, 2)); }
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }
}

/** Generic cell-solid extruder. cellSpans(i,j) -> [[y0,y1],...]; colorFn(face) -> color|null */
function extrudeCells(xs, zs, cellSpans, colorFn, sink, opts = {}) {
  const NI = xs.length - 1, NJ = zs.length - 1;
  const spans = [];
  for (let i = 0; i < NI; i++) { spans.push([]); for (let j = 0; j < NJ; j++) spans[i].push(cellSpans(i, j)); }
  const get = (i, j) => (i < 0 || j < 0 || i >= NI || j >= NJ ? [] : spans[i][j]);
  const sides = [['x+', 1, 0], ['x-', -1, 0], ['z+', 0, 1], ['z-', 0, -1]];
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) {
    const S = spans[i][j];
    if (!S.length) continue;
    const xr = [xs[i], xs[i + 1]], zr = [zs[j], zs[j + 1]];
    for (const [n, di, dj] of sides) {
      const N = get(i + di, j + dj);
      const exposed = subtract(S, N);
      for (const [ya, yb] of exposed) {
        if (yb - ya < 1e-4) continue;
        const f = n === 'x+' ? xr[1] : n === 'x-' ? xr[0] : n === 'z+' ? zr[1] : zr[0];
        const neighbourIsSolid = (i + di >= 0 && j + dj >= 0 && i + di < NI && j + dj < NJ) && opts.isSolidCell?.(i + di, j + dj);
        const px = n[0] === 'x' ? f + (n[1] === '+' ? 0.01 : -0.01) : (xr[0] + xr[1]) / 2;
        const pz = n[0] === 'z' ? f + (n[1] === '+' ? 0.01 : -0.01) : (zr[0] + zr[1]) / 2;
        const bands = colorFn({ kind: 'side', n, i, j, px, pz, ya, yb, neighbourIsSolid });
        // bands: [[y0,y1,color],...] or color
        const list = Array.isArray(bands) ? bands : [[ya, yb, bands]];
        for (const [b0, b1, color] of list) {
          if (!color || b1 - b0 < 1e-4) continue;
          if (n[0] === 'x') sink.quad(n, f, [b0, b1], zr, color);
          else sink.quad(n, f, xr, [b0, b1], color);
        }
      }
    }
    for (const [y0, y1] of S) {
      const top = colorFn({ kind: 'top', i, j, y: y1, px: (xr[0] + xr[1]) / 2, pz: (zr[0] + zr[1]) / 2 });
      if (top) sink.quad('y+', y1, xr, zr, top);
      const bot = colorFn({ kind: 'bottom', i, j, y: y0, px: (xr[0] + xr[1]) / 2, pz: (zr[0] + zr[1]) / 2 });
      if (bot) sink.quad('y-', y0, xr, zr, bot);
    }
  }
}

export function buildStructure(plan, materials) {
  const { H, base, slabBottom } = plan;
  const P = plan.palette;
  const roomAt = (x, z) => plan.rooms.find((r) => r.rects.some((rc) => inRect(rc, x, z)));
  const outdoorAt = (x, z) => (plan.outdoorFloors || []).find((o) => inRect(o.rect, x, z));

  // ---------- grid ----------
  const xsA = [], zsA = [];
  const addR = (r) => { xsA.push(r[0], r[2]); zsA.push(r[1], r[3]); };
  plan.walls.forEach((w) => addR(w.rect));
  plan.openings.forEach((o) => addR(openingRect(o)));
  plan.rooms.forEach((r) => r.rects.forEach(addR));
  (plan.outdoorFloors || []).forEach((o) => addR(o.rect));
  const xs = uniq(xsA), zs = uniq(zsA);
  const cx = (i) => (xs[i] + xs[i + 1]) / 2, cz = (j) => (zs[j] + zs[j + 1]) / 2;

  const wallOf = (i, j) => plan.walls.find((w) => inRect(w.rect, cx(i), cz(j)));
  const openingsOf = (i, j) => plan.openings.filter((o) => inRect(openingRect(o), cx(i), cz(j)));
  const isWall = (i, j) => !!wallOf(i, j);

  // ---------- walls ----------
  const wallSink = new FaceSink('plaster');
  const wallSpans = (i, j) => {
    if (!isWall(i, j)) return [];
    const wb = wallOf(i, j).base ?? base; // per-wall base: facade bays / pilasters can stand on the terrace or lawn
    return subtract([[wb, H]], openingsOf(i, j).map(openingGap));
  };
  const plinthTop = plan.plinthTop ?? 0.35;
  extrudeCells(xs, zs, wallSpans, (f) => {
    const w = wallOf(f.i, f.j);
    if (f.kind === 'top') {
      if (Math.abs(f.y - H) < 1e-4) return P.wallCut;
      const op = openingsOf(f.i, f.j)[0];
      if (op && op.type !== 'window') return op.type === 'door' && op.exterior ? P.thresholdExt : op.type === 'garage' ? { c: '#b9b2a8', s: 'concrete' } : P.threshold;
      return P.sill;
    }
    if (f.kind === 'bottom') return f.y > (w.base ?? base) + 1e-4 ? P.trim : null;
    if (f.neighbourIsSolid) return P.reveal; // facing into an opening of the neighbouring wall cell
    const room = roomAt(f.px, f.pz);
    if (room) {
      const wc = room.wall;
      const lo = room.wainscot ? [room.wainscot.h, room.wainscot.color] : [room.skirting === false || room.outdoor ? -1 : 0.08, P.skirting];
      return [[f.ya, Math.min(f.yb, lo[0]), lo[1]], [Math.max(f.ya, lo[0]), f.yb, wc]].filter((b) => b[1] > b[0]);
    }
    const ext = w.ext || P.exterior;
    const plinth = w.plinth || P.plinth;
    return [[f.ya, Math.min(f.yb, plinthTop), plinth], [Math.max(f.ya, plinthTop), f.yb, ext]].filter((b) => b[1] > b[0]);
  }, wallSink, { isSolidCell: (i, j) => isWall(i, j) });

  const walls = new THREE.Mesh(wallSink.geometry(), materials.solid);
  walls.name = 'walls'; walls.castShadow = true; walls.receiveShadow = true;

  // ---------- floors (quads at y=0, exactly the room rects) ----------
  const floorSink = new FaceSink();
  for (const r of plan.rooms) for (const rc of r.rects) floorSink.quad('y+', 0, [rc[0], rc[2]], [rc[1], rc[3]], r.floor, true);
  for (const o of plan.outdoorFloors || []) floorSink.quad('y+', o.y ?? 0, [o.rect[0], o.rect[2]], [o.rect[1], o.rect[3]], o.color, true);
  const floors = new THREE.Mesh(floorSink.geometry(), materials.solid);
  floors.name = 'floors'; floors.receiveShadow = true;

  // ---------- slab / plinth (sides only) ----------
  const slabSink = new FaceSink('concrete');
  const inFoot = (i, j) => isWall(i, j) || !!roomAt(cx(i), cz(j)) || !!outdoorAt(cx(i), cz(j))?.slab;
  extrudeCells(xs, zs, (i, j) => {
    if (!inFoot(i, j)) return [];
    if (isWall(i, j) && wallOf(i, j).slab === false) return []; // stands on a terrace / site box
    const top = isWall(i, j) ? (wallOf(i, j).base ?? base) : 0;
    return top > slabBottom + 1e-4 ? [[slabBottom, top]] : [];
  }, (f) => {
    if (f.kind !== 'side') return null;
    return P.plinth;
  }, slabSink);
  // NOTE: slab side faces between wall cells (top=base) and room cells (top=0) are exposed in
  // the band base..0 – but those lie *under the floor quad* and inside walls -> invisible.
  const slab = new THREE.Mesh(slabSink.geometry(), materials.solid);
  slab.name = 'slab'; slab.receiveShadow = true;

  // ---------- roof (its underside is the ceiling) ----------
  const roofSink = new FaceSink('plaster');
  const rr = plan.roof;
  const roofRects = rr.rects;
  const rxs = uniq(roofRects.flatMap((r) => [r[0], r[2]]).concat(xs)), rzs = uniq(roofRects.flatMap((r) => [r[1], r[3]]).concat(zs));
  const rcx = (i) => (rxs[i] + rxs[i + 1]) / 2, rcz = (j) => (rzs[j] + rzs[j + 1]) / 2;
  extrudeCells(rxs, rzs, (i, j) => (roofRects.some((r) => inRect(r, rcx(i), rcz(j))) ? [[H, H + rr.thickness]] : []), (f) => {
    if (f.kind === 'side') return rr.fascia;
    if (f.kind === 'top') return rr.top;
    const room = roomAt(f.px, f.pz);
    if (room) return room.ceiling || P.ceiling;
    const ow = plan.walls.find((w) => inRect(w.rect, f.px, f.pz));
    if (ow) return null; // sits on wall top
    return rr.soffit;
  }, roofSink);
  // backing 1.5 cm under the roof skin: the skin is cut into cells, this hides hairline T-junction cracks
  for (const [x0, z0, x1, z1] of roofRects) roofSink.quad('y+', H + rr.thickness - 0.015 - 0.002 * roofRects.findIndex((r) => r[0] === x0), [x0 + 0.01, x1 - 0.01], [z0 + 0.01, z1 - 0.01], rr.top);
  for (const e of rr.extras || []) { // stacked blocks: bottom face sits on the block below -> skip it
    const [x0, z0, x1, z1] = e.rect, y0 = H + e.y0, y1 = H + e.y1;
    roofSink.quad('y+', y1, [x0, x1], [z0, z1], e.top || rr.top);
    roofSink.quad('x+', x1, [y0, y1], [z0, z1], e.color); roofSink.quad('x-', x0, [y0, y1], [z0, z1], e.color);
    roofSink.quad('z+', z1, [x0, x1], [y0, y1], e.color); roofSink.quad('z-', z0, [x0, x1], [y0, y1], e.color);
  }
  const roof = new THREE.Mesh(roofSink.geometry(), materials.solid);
  roof.name = 'roof'; roof.castShadow = true; roof.receiveShadow = true;

  // ---------- openings ----------
  const openingGroup = new THREE.Group(); openingGroup.name = 'openings';
  const interactive = [];
  for (const o of plan.openings) {
    const res = buildOpening(o, plan, materials);
    openingGroup.add(res.group);
    if (res.interactive) interactive.push(res.interactive);
  }

  return { walls, floors, slab, roof, openingGroup, interactive, grid: { xs, zs } };
}

// ---------------------------------------------------------------- openings
// Local frame of an opening: u = along wall (a0 -> a1), v = perpendicular (+c axis), y = up.
function frameFor(o) {
  const U = o.axis === 'x' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
  const V = o.axis === 'x' ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
  const toWorld = (u, y, v) => (o.axis === 'x' ? new THREE.Vector3(o.a0 + u, y, o.c + v) : new THREE.Vector3(o.c + v, y, o.a0 + u));
  return { U, V, toWorld };
}
// box in opening-local coords (u0..u1, y0..y1, v0..v1) -> world MM box on the PartBuilder
function oBox(pb, o, u0, y0, v0, u1, y1, v1, color, layer) {
  if (o.axis === 'x') pb.boxMM(o.a0 + u0, y0, o.c + v0, o.a0 + u1, y1, o.c + v1, color, layer);
  else pb.boxMM(o.c + v0, y0, o.a0 + u0, o.c + v1, y1, o.a0 + u1, color, layer);
}

export function buildOpening(o, plan, materials) {
  const P = plan.palette;
  const W = o.a1 - o.a0, t = o.t;
  const group = new THREE.Group(); group.name = `opening:${o.id}`;
  const pb = new PartBuilder();

  if (o.type === 'window') {
    // set back in a render reveal (10 cm from the facade), anthracite outer frame + one sash per light,
    // mullion between, and a projecting light stone sill outside (the reference facade)
    const fw = 0.065, fd = 0.075, sw = 0.045, h0 = o.sill, h1 = o.head, frame = o.frame || P.windowFrame;
    const { toWorld } = frameFor(o);
    const outside = (sg) => { const q = toWorld(W / 2, 1, sg * (t / 2 + 0.15)); return !(plan.rooms || []).some((r) => r.rects.some((rc) => q.x > rc[0] && q.x < rc[2] && q.z > rc[1] && q.z < rc[3])); };
    const es = outside(1) ? 1 : outside(-1) ? -1 : 0;           // exterior side (0: interior window, centred)
    const vc = es ? es * (t / 2 - 0.1 - fd / 2) : 0, v0 = vc - fd / 2, v1 = vc + fd / 2;
    oBox(pb, o, 0, h0, v0, fw, h1, v1, frame);
    oBox(pb, o, W - fw, h0, v0, W, h1, v1, frame);
    oBox(pb, o, fw, h0, v0, W - fw, h0 + fw, v1, frame);
    oBox(pb, o, fw, h1 - fw, v0, W - fw, h1, v1, frame);
    const nMull = W > 1.9 ? 2 : W > 0.95 ? 1 : 0, mw = 0.03;
    const cuts = [fw]; for (let k = 1; k <= nMull; k++) { const u = (W * k) / (nMull + 1); oBox(pb, o, u - mw, h0 + fw, v0 + 0.005, u + mw, h1 - fw, v1 - 0.005, frame); cuts.push(u - mw, u + mw); }
    cuts.push(W - fw);
    // sashes: a slimmer frame inside each light, 1 cm proud on the outside so the casement reads
    const sv0 = vc - 0.022, sv1 = vc + 0.022 + (es ? es * 0.01 : 0);
    const [sa, sb] = [Math.min(sv0, sv1), Math.max(sv0, sv1)];
    for (let k = 0; k < cuts.length; k += 2) {
      const ua = cuts[k], ub = cuts[k + 1], ya = h0 + fw, yb = h1 - fw;
      oBox(pb, o, ua, ya, sa, ua + sw, yb, sb, frame); oBox(pb, o, ub - sw, ya, sa, ub, yb, sb, frame);
      oBox(pb, o, ua + sw, ya, sa, ub - sw, ya + sw, sb, frame); oBox(pb, o, ua + sw, yb - sw, sa, ub - sw, yb, sb, frame);
      oBox(pb, o, ua + sw - 0.01, ya + sw - 0.01, vc - 0.004, ub - sw + 0.01, yb - sw + 0.01, vc + 0.004, '#bfe3f5', 'glass'); // edges buried in the sash
    }
    if (es) { // stone sill: 4 cm past the facade and 4 cm into each jamb, 1.2 cm above the reveal floor
      const va = es > 0 ? v1 : es * (t / 2 + 0.045), vb = es > 0 ? t / 2 + 0.045 : v0;
      oBox(pb, o, -0.04, h0 - 0.045, Math.min(va, vb), W + 0.04, h0 + 0.012, Math.max(va, vb), { c: '#d6d2ca', s: 'concrete' });
    }
    group.add(pb.build(materials));
    return { group };
  }

  // casings (architraves) on both wall faces – only for interior side(s)
  const cw = 0.07, cd = 0.02;
  const casingSides = o.casing ?? [-1, 1];
  for (const s of casingSides) {
    const f = (s * t) / 2; // wall face
    const va = s > 0 ? f : f - cd, vb = s > 0 ? f + cd : f;
    oBox(pb, o, -cw, 0, va, 0, o.head, vb, P.casing);
    oBox(pb, o, W, 0, va, W + cw, o.head, vb, P.casing);
    oBox(pb, o, -cw, o.head, va, W + cw, o.head + cw, vb, P.casing);
  }
  group.add(pb.build(materials));

  if (o.type === 'door') {
    // hinge at u=0 (a0) or u=W (a1); swing toward v-sign o.swing
    const s = o.swing; // +1 / -1 (perpendicular direction leaf opens to)
    const hingeU = o.hinge === 'a0' ? 0 : W;
    const dirU = o.hinge === 'a0' ? 1 : -1; // from hinge to free edge
    const { U, V, toWorld } = frameFor(o);
    const pivot = new THREE.Group();
    pivot.position.copy(toWorld(hingeU, 0, (s * t) / 2 - s * 0.005)); // 5mm inside the swing face
    // orient pivot so local +x = dirU*U
    const ux = U.clone().multiplyScalar(dirU);
    const theta = Math.atan2(-ux.z, ux.x);
    pivot.rotation.y = theta;
    const localZ = new THREE.Vector3(Math.sin(theta), 0, Math.cos(theta));
    const zs = Math.sign(localZ.dot(V.clone().multiplyScalar(s))); // +1 if local +z points to swing side
    const leafT = 0.04, gap = 0.007; // gap > pivot inset (5mm) so the open leaf stays clear of the wall face
    const lw = W - 2 * gap, lh = o.head - gap - 0.008;
    const lp = new PartBuilder();
    const zA = -zs * leafT, zB = 0; // leaf is behind the pivot plane (inside the opening)
    const z0 = Math.min(zA, zB), z1 = Math.max(zA, zB);
    const col = o.leaf || P.doorLeaf;
    lp.boxMM(gap, 0.008, z0, gap + lw, 0.008 + lh, z1, col);
    if (o.glassStrip) { // decorative dark glass strip (front door)
      const zz = zs > 0 ? z1 : z0;
      lp.boxMM(gap + lw * 0.62, 0.5, zz - (zs > 0 ? 0 : 0.003), gap + lw * 0.72, 1.85, zz + (zs > 0 ? 0.003 : 0), '#2a3238');
    }
    // lever handles on both faces near the free edge
    const hu = gap + lw - 0.07;
    const hcol = P.handle;
    lp.boxMM(hu - 0.02, 0.98, z1, hu + 0.02, 1.06, z1 + 0.05, hcol);
    lp.boxMM(hu - 0.13, 1.0, z1 + 0.05, hu + 0.02, 1.04, z1 + 0.07, hcol);
    lp.boxMM(hu - 0.02, 0.98, z0 - 0.05, hu + 0.02, 1.06, z0, hcol);
    lp.boxMM(hu - 0.13, 1.0, z0 - 0.07, hu + 0.02, 1.04, z0 - 0.05, hcol);
    const leaf = lp.build(materials);
    pivot.add(leaf);
    group.add(pivot);
    const openAngle = -zs * (o.maxAngle ?? 90) * (Math.PI / 180);
    const state = { open: 0, target: 0 };
    const inter = {
      id: o.id, kind: 'door', opening: o, object: leaf, pivot, state,
      setOpen(f) { state.open = f; pivot.rotation.y = theta + openAngle * f; },
      toggle() { state.target = state.target > 0.5 ? 0 : 1; },
      update(dt) { if (Math.abs(state.target - state.open) > 1e-3) { const step = Math.sign(state.target - state.open) * Math.min(Math.abs(state.target - state.open), dt * 1.6); this.setOpen(state.open + step); } },
    };
    inter.setOpen(0);
    return { group, interactive: inter };
  }

  if (o.type === 'slider') {
    // two framed glass panels on separate tracks; inner one slides over the fixed one
    const ph = o.head - 0.01, pw = W / 2 + 0.04, ft = 0.04;
    const mk = () => {
      const p = new PartBuilder();
      const fr = o.frame || P.windowFrame;
      p.boxMM(0, 0.005, -ft / 2, 0.06, ph, ft / 2, fr);
      p.boxMM(pw - 0.06, 0.005, -ft / 2, pw, ph, ft / 2, fr);
      p.boxMM(0.06, 0.005, -ft / 2, pw - 0.06, 0.08, ft / 2, fr);
      p.boxMM(0.06, ph - 0.06, -ft / 2, pw - 0.06, ph, ft / 2, fr);
      p.boxMM(0.05, 0.07, -0.004, pw - 0.05, ph - 0.05, 0.004, '#bfe3f5', 'glass');
      return p.build(materials);
    };
    const { toWorld } = frameFor(o);
    const fixed = mk(), moving = mk();
    const rotY = o.axis === 'x' ? 0 : -Math.PI / 2; // local x -> along wall
    const place = (obj, u, v) => { obj.position.copy(toWorld(u, 0, v)); obj.rotation.y = rotY; };
    const vOut = -0.045, vIn = 0.045; // two tracks
    place(fixed, W - pw, o.slideSide === 'in' ? vOut : vIn);
    const vMove = o.slideSide === 'in' ? vIn : vOut;
    place(moving, 0, vMove);
    group.add(fixed, moving);
    const state = { open: 0, target: 0 };
    const inter = {
      id: o.id, kind: 'slider', opening: o, object: moving, state,
      setOpen(f) { state.open = f; place(moving, (W - pw - 0.06) * f, vMove); },
      toggle() { state.target = state.target > 0.5 ? 0 : 1; },
      update(dt) { if (Math.abs(state.target - state.open) > 1e-3) { const step = Math.sign(state.target - state.open) * Math.min(Math.abs(state.target - state.open), dt * 1.2); this.setOpen(state.open + step); } },
    };
    return { group, interactive: inter };
  }

  if (o.type === 'garage') {
    // tilt-up panel hinged at the top inside face; swings into the garage, ends horizontal under ceiling
    const s = o.swing; // inside direction
    const { toWorld, U } = frameFor(o);
    const pivot = new THREE.Group();
    pivot.position.copy(toWorld(-0.05, o.head + 0.05, (s * t) / 2 + s * 0.03));
    pivot.rotation.y = o.axis === 'x' ? 0 : -Math.PI / 2;
    const p = new PartBuilder();
    const pw = W + 0.1, ph = o.head + 0.05, th = 0.05;
    p.boxMM(0, -ph, -th / 2, pw, 0, th / 2, o.leaf || P.garageDoor);
    for (let k = 1; k < 5; k++) p.boxMM(0.02, -ph * (k / 5) - 0.012, s > 0 ? -th / 2 - 0.006 : th / 2, pw - 0.02, -ph * (k / 5) + 0.012, s > 0 ? -th / 2 : th / 2 + 0.006, '#2b2d31');
    const panel = p.build(materials);
    pivot.add(panel); group.add(pivot);
    const state = { open: 0, target: 0 };
    // rotate around local x axis so that the bottom edge goes inward (+s along v)
    const sign = o.axis === 'x' ? -s : -s;
    const inter = {
      id: o.id, kind: 'garage', opening: o, object: panel, pivot, state,
      setOpen(f) { state.open = f; pivot.rotation.x = 0; pivot.rotation.set(0, pivot.rotation.y, 0); pivot.rotateX(sign * (Math.PI / 2) * f); },
      toggle() { state.target = state.target > 0.5 ? 0 : 1; },
      update(dt) { if (Math.abs(state.target - state.open) > 1e-3) { const step = Math.sign(state.target - state.open) * Math.min(Math.abs(state.target - state.open), dt * 0.6); this.setOpen(state.open + step); } },
    };
    inter.setOpen(0);
    return { group, interactive: inter };
  }
  return { group };
}
