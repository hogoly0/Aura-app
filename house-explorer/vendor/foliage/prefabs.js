// prefabs.js — one-call compositions ("blueprints"): drop a finished, art-directed vignette into a scene.
//   import { PREFABS } from '../lib/prefabs.js';
//   scene.add(PREFABS.cornerTrio(kit, { position: new THREE.Vector3(2, 0, -1), rotationY: Math.PI / 2 }));
// Every prefab: (kit, { position, rotationY, seed, season, health, snow, ...own options }) -> THREE.Group
// season / health are forwarded to every plant (applySeason in plants.js); snow: true sets kit.snow = 1 (global shader snow).
import * as THREE from 'three';
import { RNG } from './core.js';
import { Occupancy, poissonDisk } from './scatter.js';
import { createGround } from './atmosphere.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
function frame(name, o, kit) {
  const g = new THREE.Group(); g.name = name;
  if (o.snow !== undefined && kit) kit.snow = o.snow === true ? 1 : +o.snow;
  if (o.position) g.position.copy(o.position); g.rotation.y = o.rotationY ?? 0; return g;
}
const seasonal = (o, extra = {}) => ({ ...(o.season && { season: o.season }), ...(o.health && { health: o.health }), ...extra });
const put = (kit, g, name, x, z, o, { y = 0, rot = 0, seed = 1, params = {}, scale = 1 } = {}) => {
  const p = kit.create(name, { seed: (o.seed ?? 1) * 31 + seed, position: V3(x, y, z), rotationY: rot, scale, params: seasonal(o, params) });
  g.add(p); return p;
};
const many = (kit, g, name, pts, o, opts = {}) => g.add(kit.place(name, pts.map(([x, z, s = 1, y = 0]) => ({ x, y, z, scale: s, rot: (x * 7.3 + z * 3.1) % 6.283 })), { seed: o.seed ?? 1, ...opts, params: seasonal(o, opts.params) }));

export const PREFABS = {
  /** Interior corner: tall fig in a basket, snake plant on a wooden stand, trailing pothos on a metal stand (~1.4 x 1.4 m). */
  cornerTrio(kit, o = {}) {
    const g = frame('cornerTrio', o, kit);
    put(kit, g, 'fiddleLeafFig', 0.35, 0.35, o, { rot: 0.4, params: { pot: 'basket' } });
    put(kit, g, 'snakePlant', 1.05, 0.3, o, { rot: 1.2, seed: 2, params: { pot: 'charcoal', stand: 'wood', standHeight: 0.3 } });
    put(kit, g, 'pothos', 0.3, 1.05, o, { rot: 2.1, seed: 3, params: { pot: 'ceramic', stand: 'metal', standHeight: 0.55, trailLength: [0.4, 0.75] } });
    put(kit, g, 'succulent', 0.85, 0.85, o, { seed: 4, params: { pot: 'bowl', potRadius: 0.1, potHeight: 0.07, fill: 'pebbles' } });
    return g;
  },
  /** Interior shelf / sideboard cluster of small pots (place on a surface: position.y = surface height). */
  shelfCluster(kit, o = {}) {
    const g = frame('shelfCluster', o, kit);
    put(kit, g, 'succulent', 0, 0, o, { params: { pot: 'ceramic', fill: 'pebbles' } });
    put(kit, g, 'cactus', 0.22, 0.05, o, { seed: 2, params: { height: 0.22, pot: 'terracotta', fill: 'pebbles' } });
    put(kit, g, 'pothos', -0.28, 0.02, o, { seed: 3, params: { pot: 'sage', potRadius: 0.09, potHeight: 0.12, trailLength: [0.25, 0.5] } });
    return g;
  },
  /** Southern foundation bed along a house wall (wall on -Z side, bed runs along X). length m, depth m. */
  foundationBed(kit, o = {}) {
    const g = frame('foundationBed', o, kit), L = o.length ?? 8, D = o.depth ?? 1.6;
    const n = Math.max(3, Math.round(L / 1.6));
    many(kit, g, o.backShrub ?? 'japaneseHolly', Array.from({ length: n }, (_, i) => [-L / 2 + (i + 0.5) * L / n, -D * 0.25, 1.1]), o, { variants: 2 });
    put(kit, g, o.cornerAccent ?? 'pyramidalHolly', -L / 2 - 0.2, -D * 0.2, o, { scale: 0.75 }); put(kit, g, o.cornerAccent ?? 'pyramidalHolly', L / 2 + 0.2, -D * 0.2, o, { seed: 2, scale: 0.75 });
    const m = n * 2 - 1;
    many(kit, g, o.midShrub ?? 'dwarfBoxwood', Array.from({ length: m }, (_, i) => [-L / 2 + (i + 0.5) * L / m, D * 0.15, 1.1]), o, { variants: 2 });
    const e = Math.round(L / 0.35);
    many(kit, g, o.edging ?? 'liriope', Array.from({ length: e }, (_, i) => [-L / 2 + (i + 0.5) * L / e, D * 0.42]), o, { variants: 2 });
    many(kit, g, 'barkPieces', Array.from({ length: Math.round(L / 1.2) }, (_, i) => [-L / 2 + (i + 0.5) * L / Math.round(L / 1.2), 0]), o, { variants: 2, contactShadow: false });
    return g;
  },
  /** Forest clearing ~ radius m: ring of trees, understorey, mossy rocks, debris; grass in the open centre. Returns group (+ .userData.ground). */
  forestClearing(kit, o = {}) {
    const g = frame('forestClearing', o, kit), R = o.radius ?? 14, seed = o.seed ?? 1, rng = new RNG(`clearing:${seed}`);
    const ground = createGround({ size: R * 2.6, segments: 120, layers: o.snow ? ['snow', 'snow', 'needles'] : ['moss', 'litter', 'needles'], tile: 5, heightFn: (x, z) => 0.03 + 0.25 * (0.5 + 0.5 * Math.sin(x * 0.2) * Math.cos(z * 0.17)) * Math.min(1, Math.hypot(x, z) / R), // always >= 3 cm: never crosses a host floor at y = 0 (z-fighting)
      splatFn: (x, z) => { const d = Math.hypot(x, z) / R; return [Math.max(0, 1 - d * 1.3), d, Math.max(0, d - 0.8)]; } });
    if (o.ground !== false) { g.add(ground.mesh); g.userData.ground = ground; }
    const h = ground.heightAt, occ = new Occupancy(2), bounds = { x: [-R * 1.25, R * 1.25], z: [-R * 1.25, R * 1.25] };
    const ring = (lo, hi) => (x, z) => { const d = Math.hypot(x, z) / R; return d > lo && d < hi ? 1 : 0; };
    const trees = o.trees ?? ['oak', 'maple', 'pine', 'shadeTree'];
    trees.forEach((sp, i) => g.add(kit.scatter({ species: sp, bounds, minDist: 4.5, mask: ring(0.75, 1.25), ground: h, occupancy: occ, footprint: 2.2, seed: seed + i, limit: o.treeCount ?? 6, params: seasonal(o) })));
    g.add(kit.scatter({ species: 'mossyBoulder', bounds, minDist: 4, mask: ring(0.45, 1.0), ground: h, occupancy: occ, footprint: 1, seed: seed + 11, limit: 5, scale: [0.6, 1.3] }));
    g.add(kit.scatter({ species: 'rockFormation', points: [[R * 0.7 * Math.cos(rng.float(0, 6.28)), R * 0.7 * Math.sin(rng.float(0, 6.28))]], ground: h, seed: seed + 12 }));
    for (const [sp, md, lo, hi] of [['understoryFern', 1.2, 0.55, 1.2], ['fern', 1.8, 0.65, 1.25], ['hosta', 2.5, 0.55, 0.9], ['bush', 3, 0.7, 1.2]])
      g.add(kit.scatter({ species: sp, bounds, cluster: { parentDist: 4, sizes: [3, 7], sigma: 0.8 }, mask: ring(lo, hi), ground: h, occupancy: occ, footprint: md * 0.4, seed: seed + sp.length, params: seasonal(o) }));
    g.add(kit.scatter({ species: 'forestFloor', bounds, minDist: 1.7, mask: ring(0.5, 1.3), ground: h, seed: seed + 21, contactShadow: false, castShadow: false, params: seasonal(o) }));
    g.add(kit.scatter({ species: 'mushrooms', bounds, minDist: 3, mask: ring(0.6, 1.1), ground: h, seed: seed + 22, limit: 12 }));
    g.add(kit.grassField({ bounds: { x: [-R * 0.8, R * 0.8], z: [-R * 0.8, R * 0.8] }, height: { short: 0.4, mid: 0.45, tall: 0.15 }, mask: (x, z) => Math.max(0, 1 - Math.hypot(x, z) / (R * 0.7)), ground: h, seed, params: seasonal(o) }));
    g.add(kit.scatter({ species: 'wildflowers', bounds: { x: [-R * 0.6, R * 0.6], z: [-R * 0.6, R * 0.6] }, cluster: { parentDist: 3, sizes: [3, 7], sigma: 0.6 }, mask: (x, z) => Math.max(0, 1 - Math.hypot(x, z) / (R * 0.55)), ground: h, seed: seed + 30, params: seasonal(o) }));
    return g;
  },
  /** Urban courtyard ~ size m square: brick paving, corten raised beds of grasses + shade tree, pergola with climbers, planters. */
  urbanCourtyard(kit, o = {}) {
    const g = frame('urbanCourtyard', o, kit), S = o.size ?? 12;
    for (let x = -S / 2 + 2; x < S / 2; x += 4) put(kit, g, 'brickPath', x, 0, o, { params: { length: S, width: 4 } });
    const beds = [[-S * 0.3, -S * 0.3], [S * 0.3, -S * 0.3], [-S * 0.3, S * 0.3]];
    beds.forEach(([x, z], i) => {
      put(kit, g, 'raisedBedCorten', x, z, o, { seed: i, params: { width: 3, depth: 1.4, height: 0.6 } });
      many(kit, g, i % 2 ? 'fountainGrass' : 'dwarfFountainGrass', Array.from({ length: 7 }, (_, k) => [x - 1.2 + k * 0.4, z + ((k % 2) - 0.5) * 0.5, 1, 0.56]), o);
      many(kit, g, 'liriope', Array.from({ length: 8 }, (_, k) => [x - 1.3 + k * 0.37, z + 0.55, 1, 0.56]), o);
      if (i === 0) put(kit, g, 'shadeTree', x, z, o, { y: 0.56, params: { height: 7, form: 2 } });
    });
    const px = S * 0.28, pz = S * 0.28;
    put(kit, g, 'pergola', px, pz, o);
    put(kit, g, 'climber', px - 1.8, pz - 1.6, o, { rot: 0, params: { width: 1.2, height: 2.4 } });
    put(kit, g, 'climber', px + 1.8, pz - 1.6, o, { seed: 2, params: { width: 1.2, height: 2.4 } });
    for (const [x, z] of [[-1.2, S / 2 - 0.6], [1.2, S / 2 - 0.6]]) { put(kit, g, 'topiaryBall', x, z, o, { y: 0.44 }); put(kit, g, 'planter', x, z, o, { params: { style: 'charcoal', radius: 0.4, height: 0.5 } }); }
    return g;
  },
  /** Balcony / patio set: window box with trailers, hanging basket, potted palm + citrus-like shrub on stands. */
  balcony(kit, o = {}) {
    const g = frame('balcony', o, kit);
    put(kit, g, 'fenceSlat', 0, -0.36, o, { params: { length: 4.2, height: 1.05, color: '#ecebe6' } }); // balcony railing
    put(kit, g, 'trailingWindowBox', 0, -0.2, o, { params: { mountHeight: 0.9, width: 1.2 } });
    put(kit, g, 'trailingBasket', 1.4, 0.4, o, { seed: 2, params: { hangHeight: 1.6 } });
    put(kit, g, 'pygmyPalm', -1.2, 0.5, o, { scale: 0.7, y: 0.4 });
    put(kit, g, 'planter', -1.2, 0.5, o, { params: { style: 'fiberstone', radius: 0.28, height: 0.45, fill: 'mulch' } });
    put(kit, g, 'gardenia', 0.6, 0.7, o, { scale: 0.55, y: 0.38, seed: 3 });
    put(kit, g, 'planter', 0.6, 0.7, o, { seed: 3, params: { style: 'brass', radius: 0.26, height: 0.42 } });
    return g;
  },
  /** Biophilic lounge (~4 x 3 m interior): living wall backdrop, multi-stem olive, kentia, rubber plant + ZZ group,
   *  bamboo screen, olive standards flanking a moss-wall panel. */
  biophilicLounge(kit, o = {}) {
    const g = frame('biophilicLounge', o, kit);
    put(kit, g, 'livingWall', 0, -1.4, o, { params: { width: 2.2, height: 1.9 } });
    put(kit, g, 'oliveTree', -1.7, -0.9, o, { rot: 0.6, seed: 2 });
    put(kit, g, 'kentiaPalm', 1.75, -0.95, o, { rot: 1.1, seed: 3 });
    put(kit, g, 'rubberPlant', -0.75, -0.85, o, { seed: 5, params: { pot: 'basket' } });
    put(kit, g, 'zzPlant', 0.7, -0.95, o, { seed: 6, params: { stand: 'wood', standHeight: 0.25 } });
    put(kit, g, 'indoorBamboo', 2.6, 0.7, o, { rot: Math.PI / 2, seed: 4 });
    put(kit, g, 'parlorPalm', 1.4, 0.9, o, { seed: 7, params: { pot: 'sage' } });
    put(kit, g, 'mossWall', -2.7, 0.35, o, { rot: Math.PI / 2, params: { width: 1.2, height: 0.8 } }); // side wall, facing into the room (+X)
    for (const z of [-0.55, 1.25]) put(kit, g, 'oliveStandard', -2.45, z, o, { seed: z > 0 ? 9 : 8, scale: 0.85 });
    return g;
  },
  /** Woodland path segment: boardwalk / stepping stones through ferns, rocks and debris along +Z. */
  woodlandPath(kit, o = {}) {
    const g = frame('woodlandPath', o, kit), L = o.length ?? 10, seed = o.seed ?? 1;
    put(kit, g, o.path ?? 'flagstonePath', 0, 0, o, { params: { length: L } });
    const side = (x, z) => (Math.abs(x) > 0.9 && Math.abs(x) < 3.5 ? 1 : 0);
    const bounds = { x: [-3.5, 3.5], z: [-L / 2, L / 2] }, occ = new Occupancy(1);
    for (const [sp, md] of [['mossyBoulder', 2.6], ['understoryFern', 0.7], ['fern', 1.1], ['hosta', 1.0], ['foxtailFern', 1.3], ['dwarfHolly', 2.2]]) g.add(kit.scatter({ species: sp, bounds, minDist: md, mask: side, occupancy: occ, footprint: md * 0.45, seed: seed + md * 10, scale: sp === 'mossyBoulder' ? [0.3, 0.6] : [0.8, 1.2], params: seasonal(o) }));
    g.add(kit.scatter({ species: 'forestFloor', bounds, minDist: 1.4, mask: (x) => (Math.abs(x) > 0.7 ? 1 : 0), seed: seed + 5, contactShadow: false, castShadow: false, params: seasonal(o) }));
    return g;
  },
};
export const PREFAB_NAMES = Object.keys(PREFABS);
