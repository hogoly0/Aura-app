// garden.js — tasteful "random-looking" planting around a house.
// Encodes landscape-design rules as placement code:
//   1. Layering by height: tall at the back of a bed (wall/fence), low at the front (lawn/path edge).
//   2. Drifts: one species per elongated cluster (Thomas process), stretched along the bed contour.
//   3. Odd-number groupings (3/5/7) for mid-layer clusters.
//   4. Matrix planting: a unifying low groundcover/grass "matrix", accents scattered through it (Oudolf's fruitcake).
//   5. Rhythm/repetition: edging and backbone plants repeat at near-regular intervals along an edge.
//   6. Focal points: an odd number of specimen trees on rule-of-thirds points, framing house corners.
//   7. Symmetry only at the entrance (paired cypress/pots) — asymmetric everywhere else.
//   8. Negative space: lawn and paths stay clear; soft clearance with noise so edges aren't ruler-straight.
//   9. Soft edges: front-row plants may spill slightly over the bed edge; tall grass blends lawn into beds.
//  10. Restricted palette: 2–3 bloom hues per style, one hue per drift.
import * as THREE from 'three';
import { RNG, fbm2, clamp01, lerp } from './core.js';
import { Occupancy, poissonDisk, thomasClusters } from './scatter.js';

// ------------------------------------------------------------------ styles (restricted palettes)
export const GARDEN_STYLES = {
  modern: {
    specimen: ['japaneseMaple'], backbone: ['hedge', 'cypress'], rhythm: 'topiaryBall', mid: ['ornamentalGrass', 'boxwood', 'lavender'],
    edging: ['lavender', 'grassMid'], matrix: ['grassMid', 'ornamentalGrass'], entrance: 'cypress', climber: 'wallIvy',
    blooms: ['#b9a6ff', '#ffffff'], lawn: { short: 1 }, wildCorner: false, bedMaterial: 'gravel',
  },
  cottage: {
    specimen: ['maple', 'oak'], backbone: ['hedge', 'floweringBush'], rhythm: 'boxwood', mid: ['hydrangea', 'roseBush', 'floweringBush'],
    edging: ['lavender', 'hosta', 'wildflowers'], matrix: ['fern', 'grassMid', 'wildflowers'], entrance: 'topiaryBall', climber: 'wallIvy',
    blooms: ['#f4a7c0', '#c7b8ff', '#ffffff', '#9fc4ff'], lawn: { short: 1 }, wildCorner: true, bedMaterial: 'mulch',
  },
  mediterranean: {
    specimen: ['palm', 'oak'], backbone: ['cypress', 'bush'], rhythm: 'topiaryBall', mid: ['roseBush', 'lavender', 'bush'],
    edging: ['lavender'], matrix: ['ornamentalGrass', 'grassMid'], entrance: 'cypress', climber: 'wallIvy',
    blooms: ['#f0b3d0', '#ffffff'], lawn: { short: 0.8, mid: 0.2 }, wildCorner: true, bedMaterial: 'gravel',
  },
  tropical: {
    specimen: ['palm', 'jungleTree'], backbone: ['banana', 'bush'], rhythm: 'banana', mid: ['banana', 'fern', 'bush'],
    edging: ['hosta', 'fern'], matrix: ['fern', 'ivyCover'], entrance: 'palm', climber: 'wallIvy',
    blooms: ['#ffb38a', '#ff8fb1'], lawn: { short: 0.7, mid: 0.3 }, wildCorner: false, bedMaterial: 'mulch',
  },
  japanese: {
    specimen: ['japaneseMaple', 'pine'], backbone: ['topiaryBall', 'boxwood'], rhythm: 'topiaryBall', mid: ['fern', 'hosta'],
    edging: ['ivyCover', 'hosta'], matrix: ['fern', 'ivyCover'], entrance: 'topiaryBall', climber: null,
    blooms: ['#ffffff'], lawn: { short: 1 }, wildCorner: false, bedMaterial: 'gravel',
  },
};

// ------------------------------------------------------------------ 2D signed-distance helpers
const sdBox = (x, z, b) => { // b: {x,z,w,d} centre + size; >0 outside
  const dx = Math.abs(x - b.x) - b.w / 2, dz = Math.abs(z - b.z) - b.d / 2;
  return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0);
};
const sdSegment = (x, z, a, b) => {
  const px = x - a[0], pz = z - a[1], bx = b[0] - a[0], bz = b[1] - a[1];
  const h = clamp01((px * bx + pz * bz) / (bx * bx + bz * bz || 1));
  return Math.hypot(px - bx * h, pz - bz * h);
};
const sdPolyline = (x, z, pts) => { let d = Infinity; for (let i = 1; i < pts.length; i++) d = Math.min(d, sdSegment(x, z, pts[i - 1], pts[i])); return d; };

/**
 * Plan + instance a garden. Returns { group, layout, splatFn, placements }.
 * opts.plot  {w, d}   — garden extents centred at origin (x: -w/2..w/2, z: -d/2..d/2)
 * opts.house {x, z, w, d, door: 'south'|'north'|'east'|'west', climberWalls?: ['west', ...]}
 * opts.paths [{ points: [[x,z],...], width }]
 * opts.style  name of GARDEN_STYLES or a custom style object
 * opts.ground (x,z)->y, opts.seed, opts.density (0.5..2)
 */
export function planGarden(kit, opts) {
  const style = typeof opts.style === 'object' ? opts.style : GARDEN_STYLES[opts.style || 'cottage'];
  const { plot, house } = opts;
  // smooth path polylines (Catmull-Rom) so walks curve gently instead of kinking
  const paths = (opts.paths || []).map((p) => {
    if (p.points.length < 3 || p.smooth === false) return p;
    const c = new THREE.CatmullRomCurve3(p.points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    return { ...p, points: c.getSpacedPoints(p.points.length * 12).map((v) => [v.x, v.z]) };
  });
  const seed = opts.seed ?? 1, density = opts.density ?? 1, ground = opts.ground || (() => 0);
  const r = new RNG(`garden:${seed}`);
  const bounds = { x: [-plot.w / 2, plot.w / 2], z: [-plot.d / 2, plot.d / 2] };
  const occ = new Occupancy(1.5);
  const group = new THREE.Group(); group.name = 'garden';
  const placements = {};
  const add = (sp, list, o = {}) => { if (!list.length) return; (placements[sp] ||= []).push(...list); };

  // --- layout fields -----------------------------------------------------------------------
  const FOUND = opts.foundationDepth ?? 1.8, BORDER = opts.borderDepth ?? 2.6;
  const wob = (x, z, s) => (fbm2(x * 0.25 + s, z * 0.25 - s, 3, seed) - 0.5) * 2; // organic edge wobble
  const dHouse = (x, z) => sdBox(x, z, house);
  const dPath = (x, z) => paths.reduce((m, p) => Math.min(m, sdPolyline(x, z, p.points) - p.width / 2), Infinity);
  const dEdge = (x, z) => Math.min(x - bounds.x[0], bounds.x[1] - x, z - bounds.z[0], bounds.z[1] - z);
  // bed depth coordinate t: 0 = back (wall/fence) ... 1 = front edge. null => not in a bed.
  const bedT = (x, z) => {
    if (dPath(x, z) < 0.25) return null;
    const dh = dHouse(x, z);
    if (dh < 0) return null;
    const fd = FOUND + wob(x, z, 1) * 0.55;
    if (dh < fd) return { t: dh / fd, kind: 'foundation', depth: fd };
    const de = dEdge(x, z), bd = BORDER + wob(x, z, 7) * 0.9;
    if (de < bd && dh > 1.2) return { t: de / bd, kind: 'border', depth: bd };
    // island beds (on rule-of-thirds points of the lawn), elliptical with wobble
    for (const isl of islands) {
      const u = (x - isl.x) / isl.rx, v = (z - isl.z) / isl.rz, q = Math.hypot(u, v) + wob(x, z, 3) * 0.15;
      if (q < 1) return { t: q, kind: 'island', depth: isl.rx, centre: true };
    }
    return null;
  };
  const inBed = (x, z) => bedT(x, z) !== null;
  const isLawn = (x, z) => !inBed(x, z) && dPath(x, z) > 0.05 && dHouse(x, z) > 0.2;

  // islands: 0..2 on third-points that are lawn & away from house/paths
  const islands = [];
  const thirds = [[1 / 3, 1 / 3], [2 / 3, 1 / 3], [1 / 3, 2 / 3], [2 / 3, 2 / 3]].map(([a, b]) => [lerp(bounds.x[0], bounds.x[1], a), lerp(bounds.z[0], bounds.z[1], b)]);
  const thirdsFree = thirds.filter(([x, z]) => dHouse(x, z) > 4 && dPath(x, z) > 2.5 && dEdge(x, z) > BORDER + 2);
  for (const [x, z] of r.chance(0.5) ? thirdsFree.slice(0, 1) : thirdsFree.slice(0, 2)) {
    islands.push({ x, z, rx: r.float(1.6, 2.4), rz: r.float(1.1, 1.6) });
  }

  // tangent of a bed edge (for drifts aligned with the contour)
  const contourDir = (x, z) => {
    const e = 0.3, f = (a, b) => { const t = bedT(a, b); return t ? t.t : 1.2; };
    const gx = f(x + e, z) - f(x - e, z), gz = f(x, z + e) - f(x, z - e);
    return Math.atan2(gz, gx) + Math.PI / 2;
  };
  const bloomTint = () => new THREE.Color(r.pick(style.blooms));

  // --- 6/7. focal specimen trees + entrance symmetry --------------------------------------
  const corners = [[house.x - house.w / 2, house.z - house.d / 2], [house.x + house.w / 2, house.z - house.d / 2], [house.x - house.w / 2, house.z + house.d / 2], [house.x + house.w / 2, house.z + house.d / 2]];
  const focalCands = [...corners.map(([cx, cz]) => [cx + Math.sign(cx - house.x) * r.float(3.5, 5), cz + Math.sign(cz - house.z) * r.float(3, 4.5)]), ...thirds];
  const nSpec = opts.specimens ?? (plot.w * plot.d > 600 ? 3 : 1); // odd number
  let placedSpec = 0;
  for (const [x, z] of focalCands.sort(() => r.next() - 0.5)) {
    if (placedSpec >= nSpec) break;
    if (Math.abs(x) > plot.w / 2 - 2 || Math.abs(z) > plot.d / 2 - 2 || dPath(x, z) < 2.5 || dHouse(x, z) < 3) continue;
    if (!occ.free(x, z, 3.2, 1)) continue;
    const sp = style.specimen[placedSpec % style.specimen.length];
    occ.add(x, z, 2.2); add(sp, [{ x, y: ground(x, z), z, scale: r.float(0.85, 1.1), rot: r.float(0, 6.28) }]);
    placedSpec++;
  }
  const door = doorPoint(house);
  if (style.entrance) {
    const [dx, dz, nx, nz] = door, tx = -nz, tz = nx; // flanking pair
    for (const sd of [-1, 1]) {
      const x = dx + tx * sd * 1.3 + nx * 0.7, z = dz + tz * sd * 1.3 + nz * 0.7;
      occ.add(x, z, 0.5); add(style.entrance, [{ x, y: ground(x, z), z, scale: 0.9, rot: 0 }]);
    }
  }

  // --- 1/5. backbone at bed backs + rhythmic edging ------------------------------------------
  const along = (step, test, jitter = 0.25) => { // walk bed edges by sampling a grid, keep points matching 'test'
    const out = [];
    const pts = poissonDisk({ bounds, minDist: step, seed: seed + 31 });
    for (const [x, z] of pts) { const b = bedT(x, z); if (b && test(b, x, z)) out.push([x + r.float(-jitter, jitter), z + r.float(-jitter, jitter), b]); }
    return out;
  };
  // hedge segments along the plot boundary (back of border beds), with gaps
  if (style.backbone.includes('hedge')) {
    const hedges = [];
    for (const [x, z, b] of along(2.4, (b) => b.kind === 'border' && b.t < 0.28)) {
      if (r.chance(0.25)) continue; // gaps keep it from reading as a wall
      if (!occ.free(x, z, 0.9, 0.9)) continue;
      occ.add(x, z, 1.0);
      const ang = contourDir(x, z);
      hedges.push({ x, y: ground(x, z), z, scale: r.float(0.9, 1.05), rot: -ang });
    }
    add('hedge', hedges);
  }
  const back = style.backbone.filter((s) => s !== 'hedge');
  for (const [x, z, b] of along(3.2, (b) => b.t < 0.35)) {
    if (!back.length || !occ.free(x, z, 0.9)) continue;
    occ.add(x, z, 0.9); add(back[Math.floor(fbm2(x * 0.1, z * 0.1, 2, seed) * back.length * 1.5) % back.length], [{ x, y: ground(x, z), z, scale: r.float(0.8, 1.15) }]);
  }
  // rhythm: same plant repeated along the front of foundation beds
  if (style.rhythm) {
    for (const [x, z, b] of along(2.6 / Math.sqrt(density), (b) => b.kind === 'foundation' && b.t > 0.7 && b.t < 0.95, 0.1)) {
      if (!occ.free(x, z, 0.5)) continue;
      occ.add(x, z, 0.55); add(style.rhythm, [{ x, y: ground(x, z), z, scale: r.float(0.85, 1.0) }]);
    }
  }

  // --- 2/3/10. mid-layer drifts (one species + one bloom hue per drift, odd counts) -----------
  const drifts = thomasClusters({ bounds, parentDist: 2.3 / Math.sqrt(density), sizes: [5, 9], sigma: 0.6, stretch: 2.2, seed: seed + 5, dirFn: contourDir,
    mask: (x, z) => { const b = bedT(x, z); return b && b.t > 0.2 && b.t < 0.8 ? 1 : 0; } });
  const driftInfo = new Map();
  for (const [x, z] of drifts) {
    const b = bedT(x, z); if (!b || b.t < 0.15 || b.t > 0.85) continue;
    const key = Math.round(x / 3.2) + ',' + Math.round(z / 3.2);
    if (!driftInfo.has(key)) driftInfo.set(key, { sp: r.pick(style.mid), tint: bloomTint() });
    const { sp, tint } = driftInfo.get(key);
    if (!occ.free(x, z, 0.38, 0.7)) continue;
    occ.add(x, z, 0.4);
    add(sp, [{ x, y: ground(x, z), z, scale: r.float(0.9, 1.3) * lerp(1.2, 0.85, b.t), tint: /hydrangea|rose|wildflowers|flowering/.test(sp) ? tint : undefined }]);
  }

  // --- 9. front edging that may spill a little past the bed edge -----------------------------
  for (const [x, z, b] of along(0.6 / Math.sqrt(density), (b) => b.t > 0.74, 0.15)) {
    if (!occ.free(x, z, 0.28, 0.8)) continue;
    const sp = style.edging[Math.floor((fbm2(x * 0.18, z * 0.18, 2, seed + 2)) * style.edging.length * 1.4) % style.edging.length];
    occ.add(x, z, 0.3); add(sp, [{ x, y: ground(x, z), z, scale: r.float(0.9, 1.25), tint: sp === 'wildflowers' ? bloomTint() : undefined }]);
  }

  // --- 4. matrix: fill remaining bed gaps with the unifying low layer ------------------------
  for (const [x, z] of poissonDisk({ bounds, minDist: 0.42 / Math.sqrt(density), seed: seed + 9, mask: (x, z) => (inBed(x, z) ? 1 : 0) })) {
    if (!occ.free(x, z, 0.2, 0.6)) continue;
    occ.add(x, z, 0.2);
    const sp = style.matrix[Math.floor(fbm2(x * 0.3, z * 0.3, 2, seed + 4) * style.matrix.length * 1.4) % style.matrix.length];
    add(sp, [{ x, y: ground(x, z), z, scale: r.float(0.8, 1.2), tint: sp === 'wildflowers' ? bloomTint() : undefined }]);
  }

  // --- climbers on house walls ---------------------------------------------------------------
  if (style.climber) for (const wall of house.climberWalls ?? ['west']) {
    const [x, z, nx, nz, len] = wallInfo(house, wall);
    const n = Math.max(1, Math.round(len / 4));
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) / n - 0.5, tx = -nz, tz = nx;
      const px = x + tx * s * len * 0.8 + nx * 0.02, pz = z + tz * s * len * 0.8 + nz * 0.02;
      add(style.climber, [{ x: px, y: ground(px, pz), z: pz, scale: r.float(0.9, 1.2), rot: Math.atan2(nx, nz) }]);
    }
  }

  // --- instancing -------------------------------------------------------------------------------
  for (const [sp, list] of Object.entries(placements)) {
    group.add(kit.place(sp, list, { seed, variants: list.length > 6 ? 4 : Math.max(1, list.length), contactShadow: !/grass|ivyCover|wallIvy/.test(sp), name: `garden-${sp}` }));
  }
  // --- 8/9. lawn: short grass with mid/tall transition near beds (and a wild corner) ------------
  if (opts.grass !== false) {
    const lawnMask = (x, z) => (isLawn(x, z) ? 1 : 0);
    const nearBed = (x, z) => { const b = bedT(x + 0.6, z) || bedT(x - 0.6, z) || bedT(x, z + 0.6) || bedT(x, z - 0.6); return !!b; };
    group.add(kit.grassField({ bounds, height: style.lawn, density: 1.1, ground, seed: seed + 11, mask: (x, z) => lawnMask(x, z) * (nearBed(x, z) && style.wildCorner ? 0.35 : 1) }));
    if (style.wildCorner) {
      group.add(kit.grassField({ bounds, height: 'mid', density: 0.8, ground, seed: seed + 12, mask: (x, z) => lawnMask(x, z) * (nearBed(x, z) ? 1 : 0) }));
      const cx = bounds.x[1] - 3, cz = bounds.z[0] + 3;
      group.add(kit.grassField({ bounds, height: { mid: 0.4, tall: 0.6 }, ground, seed: seed + 13, mask: (x, z) => lawnMask(x, z) * clamp01(1.4 - Math.hypot(x - cx, z - cz) / 5) }));
    }
  }

  // ground splat weights for createGround: [lawn, bedMaterial, path]
  const splatFn = (x, z) => {
    const dp = dPath(x, z);
    if (dp < 0) return [0, 0, 1];
    if (inBed(x, z)) return [0.05, 1, 0];
    return [1, 0, clamp01(0.15 - dp) * 4];
  };
  return { group, placements, splatFn, paths, layout: { bedT, inBed, isLawn, dPath, dHouse, islands, door }, groundLayers: ['lawn', style.bedMaterial === 'gravel' ? 'gravel' : 'mulch', 'stone'] };
}

function doorPoint(h) {
  const side = h.door || 'south';
  if (side === 'south') return [h.x, h.z + h.d / 2, 0, 1];
  if (side === 'north') return [h.x, h.z - h.d / 2, 0, -1];
  if (side === 'east') return [h.x + h.w / 2, h.z, 1, 0];
  return [h.x - h.w / 2, h.z, -1, 0];
}
function wallInfo(h, side) {
  if (side === 'south') return [h.x, h.z + h.d / 2, 0, 1, h.w];
  if (side === 'north') return [h.x, h.z - h.d / 2, 0, -1, h.w];
  if (side === 'east') return [h.x + h.w / 2, h.z, 1, 0, h.d];
  return [h.x - h.w / 2, h.z, -1, 0, h.d];
}
