// =============================================================================
//  HOUSE PLAN – single-storey bungalow with garage (from reference plan image)
//  Units: metres. Plan X -> three.js +x (east), plan Y -> three.js +z (south).
//  Origin = outer north-west corner of the house. North = -z.
//  Reference scale used to read the image: 75 px = 1 m, origin px (186,185).
//  All numbers are also documented in docs/WORKING_NUMBERS.md
// =============================================================================

export const H = 2.7;          // floor-to-ceiling
export const T_EXT = 0.35;     // exterior wall thickness
export const T_INT = 0.2;      // interior wall thickness
export const DOOR_H = 2.1;     // interior door head height
export const WIN_SILL = 0.9;   // standard window sill
export const WIN_HEAD = 2.2;   // standard window head

// wall helpers: horizontal (runs along x) centred on z, vertical (runs along z) centred on x
const Hw = (z, x0, x1, t, extra = {}) => ({ rect: [x0, z - t / 2, x1, z + t / 2], ...extra });
const Vw = (x, z0, z1, t, extra = {}) => ({ rect: [x - t / 2, z0, x + t / 2, z1], ...extra });

const PIER = { ext: { c: '#45464a', s: 'concrete' }, plinth: { c: '#36373a', s: 'concrete' } }; // charcoal piers flanking the entrance (front view)

// rear facade design (from the garden reference): the living/dining section steps OUT 0.3 m as a bay,
// framed by charcoal pilasters that stand proud of it; charcoal pilasters also wrap the rear corners.
// These are exterior-only volumes (no room changes); openings in the bay get a deeper reveal (c/t below).
const BAY = { z: -0.3, x0: 4.0, x1: 10.65, base: -0.15 };            // bay face, sits on the terrace
const PIL = { ...PIER, base: -0.15, slab: false };
export const facade = [
  { rect: [3.6, -0.42, BAY.x0, 0.0], ...PIL },                       // pilaster W of the bay
  { rect: [BAY.x1, -0.42, 11.0, 0.0], ...PIL },                      // pilaster E of the bay
  { rect: [-0.12, -0.12, 0.3, 0.3], ...PIER, base: -0.45 },           // NW corner wrap
  { rect: [15.175, -0.12, 15.595, 0.3], ...PIER, base: -0.45 },       // NE corner wrap
  { rect: [BAY.x0, BAY.z, BAY.x1, 0.0], base: BAY.base, slab: false },              // the bay itself (render colour)
];

export const walls = [
  ...facade,
  // ---- exterior shell (0.35) ----
  Hw(0.175, 0, 15.475, T_EXT),            // north
  Vw(0.175, 0, 8.975, T_EXT),             // west
  Hw(8.8, 0, 8.05, T_EXT),                // south (bedrooms)
  Vw(7.875, 8.0, 8.975, T_EXT, PIER),     // porch west pier
  Hw(8.0, 7.7, 11.2, T_EXT),              // front (entrance) wall, recessed
  Vw(11.025, 8.0, 8.975, T_EXT, PIER),    // porch east pier
  Hw(8.8, 10.85, 16.225, T_EXT),          // south (garage)
  Vw(16.05, 3.8, 8.975, T_EXT),           // east (garage)
  Hw(3.975, 15.125, 16.225, T_EXT),       // garage north step (outside)
  Vw(15.3, 0, 4.15, T_EXT),               // east (utility)
  // ---- interior partitions (0.2) ----
  Vw(4.25, 0.175, 4.15, T_INT),           // master | living
  Hw(4.05, 0.175, 4.35, T_INT),           // master S
  Vw(3.05, 3.95, 5.9, T_INT),             // bath E (corridor side)
  Hw(5.8, 0.175, 4.35, T_INT),            // bath S / bedroom3 N
  Vw(4.25, 5.1, 8.8, T_INT),              // bedroom3 | bedroom2
  Hw(5.2, 4.15, 7.9, T_INT),              // bedroom2 N
  Vw(7.8, 5.1, 8.0, T_INT),               // bedroom2 E | entrance hall
  Hw(5.2, 9.25, 11.2, T_INT),             // WC N
  Vw(9.35, 5.1, 8.0, T_INT),              // WC W | entrance hall
  Vw(11.1, 3.95, 8.0, T_INT),             // WC E | garage W
  Hw(4.05, 10.13, 15.3, T_INT),           // kitchen+utility S | garage N
  Vw(13.0, 0.175, 4.15, T_INT),           // kitchen | utility
];

// ---------------------------------------------------------------- rooms
// rects = clear interior (wall faces). floor/wall colours are low-poly flat paints.
export const rooms = [
  { id: 'master', name: 'Master Bedroom', rects: [[0.35, 0.35, 4.15, 3.95]], floor: { c: '#cfa77c', s: 'plank' }, wall: '#efe6d8' },
  { id: 'bath', name: 'Bathroom', rects: [[0.35, 4.15, 2.95, 5.7]], floor: { c: '#d4d6d3', s: 'tile' }, wall: '#f2f2ee', wainscot: { h: 1.2, color: { c: '#e4ebea', s: 'tile' } } },
  { id: 'hallW', name: 'Bedroom Hall', rects: [[3.15, 4.15, 4.15, 5.7]], floor: { c: '#d9bc93', s: 'plank' }, wall: '#f1ebe1' },
  { id: 'bed3', name: 'Bedroom 3', rects: [[0.35, 5.9, 4.15, 8.625]], floor: { c: '#cfa77c', s: 'plank' }, wall: '#e7eef0' },
  { id: 'bed2', name: 'Bedroom 2', rects: [[4.35, 5.3, 7.7, 8.625]], floor: { c: '#cfa77c', s: 'plank' }, wall: '#efe4dc' },
  { id: 'living', name: 'Living + Dining', rects: [[4.35, 0.35, 10.13, 4.15], [4.15, 4.15, 11.0, 5.1]], floor: { c: '#dcc3a0', s: 'plank' }, wall: '#efe9df' },
  { id: 'kitchen', name: 'Kitchen', rects: [[10.13, 0.35, 12.9, 3.95]], floor: { c: '#e6ddcc', s: 'tile' }, wall: '#f5efe2' },
  { id: 'hallS', name: 'Entrance Hall', rects: [[7.9, 5.1, 9.25, 7.825]], floor: { c: '#d9bc93', s: 'plank' }, wall: '#f1ebe1' },
  { id: 'wc', name: 'Shower Room', rects: [[9.45, 5.3, 11.0, 7.825]], floor: { c: '#d4d6d3', s: 'tile' }, wall: '#f2f2ee', wainscot: { h: 1.2, color: { c: '#e4ebea', s: 'tile' } } },
  { id: 'utility', name: 'Laundry', rects: [[13.1, 0.35, 15.125, 3.95]], floor: { c: '#d9d3c7', s: 'tile' }, wall: '#efeee8' },
  { id: 'garage', name: 'Garage', rects: [[11.2, 4.15, 15.875, 8.625]], floor: { c: '#b9b2a8', s: 'concrete' }, wall: '#e4e1da', ceiling: '#e4e1da' },
];

export const outdoorFloors = [
  { id: 'porch', rect: [8.05, 8.175, 10.85, 8.975], y: 0, color: { c: '#d9c3a0', s: 'paving' }, slab: true },
];

// ---------------------------------------------------------------- openings
// axis: direction the wall RUNS ('x' horizontal, 'z' vertical). c: wall centre line. t: wall thickness.
// a0..a1: clear opening along the wall. Doors: hinge 'a0'|'a1', swing = +1/-1 along the perpendicular axis.
const door = (id, axis, c, t, a0, a1, hinge, swing, extra = {}) => ({ id, type: 'door', axis, c, t, a0, a1, sill: 0, head: DOOR_H, hinge, swing, ...extra });
const win = (id, axis, c, t, a0, a1, sill = WIN_SILL, head = WIN_HEAD, extra = {}) => ({ id, type: 'window', axis, c, t, a0, a1, sill, head, ...extra });

export const openings = [
  // doors
  door('D-master', 'x', 4.05, T_INT, 3.25, 4.05, 'a1', -1),
  door('D-bath', 'z', 3.05, T_INT, 4.8, 5.6, 'a1', -1),
  door('D-bed3', 'x', 5.8, T_INT, 3.25, 4.05, 'a1', +1),
  door('D-bed2', 'z', 7.8, T_INT, 5.4, 6.2, 'a0', -1),
  door('D-wc', 'z', 9.35, T_INT, 6.075, 6.825, 'a1', +1),
  door('D-front', 'x', 8.0, T_EXT, 8.125, 9.025, 'a1', -1, { leaf: '#2f3034', exterior: true, glassStrip: true, casing: [-1] }),
  door('D-garage', 'x', 4.05, T_INT, 11.6, 12.4, 'a1', +1),
  door('D-utility', 'z', 13.0, T_INT, 2.7, 3.5, 'a1', +1),
  { id: 'S-patio', type: 'slider', axis: 'x', c: (BAY.z + T_EXT) / 2, t: T_EXT - BAY.z, a0: 7.9, a1: 9.95, sill: 0, head: 2.2, slideSide: 'in', casing: [] },
  { id: 'G-garage', type: 'garage', axis: 'x', c: 8.8, t: T_EXT, a0: 12.05, a1: 15.05, sill: 0, head: 2.3, swing: -1, casing: [] },
  // windows
  win('W-master-N', 'x', 0.175, T_EXT, 1.6, 3.1),
  win('W-master-W', 'z', 0.175, T_EXT, 2.95, 3.65),
  win('W-bath', 'z', 0.175, T_EXT, 4.85, 5.35, 1.3, 2.0),
  win('W-bed3', 'x', 8.8, T_EXT, 0.95, 2.45),
  win('W-bed2', 'x', 8.8, T_EXT, 5.0, 6.5),
  win('W-dining', 'x', (BAY.z + T_EXT) / 2, T_EXT - BAY.z, 5.525, 6.425), // window and patio slider swapped (user)
  win('W-kitchen', 'x', 0.175, T_EXT, 11.05, 11.95, 1.25, 2.2),
  win('W-utility-N', 'x', 0.175, T_EXT, 14.25, 14.75, 1.3, 2.0),
  win('W-utility-E', 'z', 15.3, T_EXT, 2.2, 2.95, 0.9, 2.0),
];

// ---------------------------------------------------------------- furniture
// place helpers -> { x, z, rot } from "against wall" semantics. FRONT of prop faces into the room.
//   N wall: wall at min z, prop faces +z (rot 0)      S wall: wall at max z, faces -z (rot PI)
//   W wall: wall at min x, prop faces +x (rot PI/2)   E wall: wall at max x, faces -x (rot -PI/2)
const PI = Math.PI;
const C_TERRA = '#c47a52';
const C_JUTE = '#b79a6f';
export const against = (side, face, along, depth) => {
  switch (side) {
    case 'N': return { x: along, z: face + depth / 2, rot: 0 };
    case 'S': return { x: along, z: face - depth / 2, rot: PI };
    case 'W': return { x: face + depth / 2, z: along, rot: PI / 2 };
    case 'E': return { x: face - depth / 2, z: along, rot: -PI / 2 };
  }
  throw new Error(side);
};

// item: { id, room, type, opts, at:{x,z,rot} | wall:[side, face, along], on?: parentId }
export const furniture = [
  // ---------------- Master bedroom  (x 0.35..4.15, z 0.35..3.95)
  { id: 'm-bed', room: 'master', type: 'bed', opts: { w: 1.7, l: 2.15, head: 1.05, blanket: '#8fa9c4' }, wall: ['W', 0.35, 1.9] },
  { id: 'm-ns1', room: 'master', type: 'nightstand', wall: ['W', 0.35, 0.8] },
  { id: 'm-ns2', room: 'master', type: 'nightstand', wall: ['W', 0.35, 3.0] },
  { id: 'm-lamp1', room: 'master', type: 'tableLamp', opts: { h: 0.36 }, on: 'm-ns1' },
  { id: 'm-lamp2', room: 'master', type: 'tableLamp', opts: { h: 0.36 }, on: 'm-ns2' },
  { id: 'm-wardrobe', room: 'master', type: 'wardrobe', opts: { w: 2.0, d: 0.58 }, wall: ['S', 3.95, 1.75] },
  { id: 'm-dresser', room: 'master', type: 'dresser', opts: { w: 1.5, d: 0.45 }, wall: ['E', 4.15, 1.7] },
  { id: 'm-mirror', room: 'master', type: 'mirror', opts: { w: 0.9, h: 0.8, y0: 1.15 }, wall: ['E', 4.15, 1.7] },
  { id: 'm-plant', room: 'master', type: 'plant', opts: { r: 0.2, h: 1.1 }, at: { x: 3.9, z: 0.62, rot: 0 } },
  { id: 'm-rug', room: 'master', type: 'rug', opts: { w: 2.4, d: 1.9, color: '#c9b79c', border: '#a88f70' }, at: { x: 2.1, z: 2.0, rot: PI / 2 } },
  { id: 'm-light', room: 'master', type: 'ceilingLamp', at: { x: 2.25, z: 2.15, rot: 0 } },

  // ---------------- Bathroom  (x 0.35..2.95, z 4.15..5.7)
  { id: 'b-tub', room: 'bath', type: 'bathtub', opts: { w: 1.54, d: 0.75 }, wall: ['W', 0.35, 4.925], allowAccess: ['b-wc'] },
  { id: 'b-wc', room: 'bath', type: 'toilet', wall: ['N', 4.15, 1.4] },
  { id: 'b-vanity', room: 'bath', type: 'vanity', opts: { w: 0.7 }, wall: ['N', 4.15, 2.15] },
  { id: 'b-mirror', room: 'bath', type: 'mirror', opts: { w: 0.6, h: 0.7, y0: 1.15 }, wall: ['N', 4.15, 2.15] },
  { id: 'b-rail', room: 'bath', type: 'towelRail', wall: ['S', 5.7, 2.0] },
  { id: 'b-mat', room: 'bath', type: 'rug', opts: { w: 0.8, d: 0.5, color: '#9fc2c9' }, at: { x: 1.55, z: 5.25, rot: 0 } },
  { id: 'b-light', room: 'bath', type: 'ceilingLamp', opts: { r: 0.16 }, at: { x: 1.65, z: 4.95, rot: 0 } },

  // ---------------- Bedroom hall
  { id: 'hw-light', room: 'hallW', type: 'ceilingLamp', opts: { r: 0.14 }, at: { x: 3.65, z: 4.95, rot: 0 } },

  // ---------------- Bedroom 3  (x 0.35..4.15, z 5.9..8.625)
  { id: 'b3-bed', room: 'bed3', type: 'bed', opts: { w: 1.0, l: 2.05, head: 0.9, blanket: '#9db59a' }, wall: ['W', 0.35, 6.55] },
  { id: 'b3-shelf', room: 'bed3', type: 'bookcase', opts: { w: 0.9, d: 0.4, h: 1.1 }, wall: ['W', 0.35, 7.6] },
  { id: 'b3-plant', room: 'bed3', type: 'plant', opts: { r: 0.14, h: 0.45 }, on: 'b3-shelf' },
  { id: 'b3-desk', room: 'bed3', type: 'desk', opts: { w: 1.2, d: 0.6 }, wall: ['S', 8.625, 1.75] },
  { id: 'b3-chair', room: 'bed3', type: 'officeChair', at: { x: 1.75, z: 7.62, rot: PI } },
  { id: 'b3-lamp', room: 'bed3', type: 'tableLamp', opts: { h: 0.38 }, on: 'b3-desk', offset: [-0.4, 0.15] },
  { id: 'b3-wardrobe', room: 'bed3', type: 'wardrobe', opts: { w: 1.0, d: 0.58, h: 2.0 }, wall: ['E', 4.15, 7.3] },
  { id: 'b3-rug', room: 'bed3', type: 'rug', opts: { w: 1.6, d: 1.1, color: '#d6c3a5' }, at: { x: 1.9, z: 7.55, rot: 0 } },
  { id: 'b3-light', room: 'bed3', type: 'ceilingLamp', at: { x: 2.25, z: 7.25, rot: 0 } },

  // ---------------- Bedroom 2  (x 4.35..7.7, z 5.3..8.625)
  { id: 'b2-bed', room: 'bed2', type: 'bed', opts: { w: 1.7, l: 2.15, head: 1.05, blanket: '#d9d4cc' }, wall: ['W', 4.35, 7.05] },
  { id: 'b2-ns1', room: 'bed2', type: 'nightstand', wall: ['W', 4.35, 5.97] },
  { id: 'b2-ns2', room: 'bed2', type: 'nightstand', wall: ['W', 4.35, 8.15] },
  { id: 'b2-lamp1', room: 'bed2', type: 'tableLamp', on: 'b2-ns1' },
  { id: 'b2-lamp2', room: 'bed2', type: 'tableLamp', on: 'b2-ns2' },
  { id: 'b2-dresser', room: 'bed2', type: 'dresser', opts: { w: 1.4, d: 0.45 }, wall: ['N', 5.3, 5.55] },
  { id: 'b2-wardrobe', room: 'bed2', type: 'wardrobe', opts: { w: 1.8, d: 0.58 }, wall: ['E', 7.7, 7.45] },
  { id: 'b2-rug', room: 'bed2', type: 'roundRug', opts: { r: 1.0, color: '#cbc3b8' }, at: { x: 6.1, z: 7.2, rot: 0 } },
  { id: 'b2-plant', room: 'bed2', type: 'kitPlant', opts: { species: 'snakePlant', r: 0.19, h: 0.85, params: { pot: 'ceramic', fill: 'pebbles' } }, at: { x: 4.58, z: 5.53, rot: 0 } },
  { id: 'b2-light', room: 'bed2', type: 'ceilingLamp', at: { x: 6.0, z: 6.95, rot: 0 } },

  // ---------------- Living + dining (rect A x 4.35..10.13 z 0.35..4.15, rect B x 4.15..11.0 z 4.15..5.1)
  // Japandi living: fluted walnut TV wall + built-in shelving (W wall), bouclé sectional with chaise, travertine table,
  // mid-century lounge chair, layered jute + wool rugs, paper-lantern cluster, olive tree, sheer curtains, chrome lamp
  { id: 'l-fluted', room: 'living', type: 'flutedPanel', opts: { w: 3.0 }, wall: ['W', 4.35, 1.85] },
  { id: 'l-shelf', room: 'living', type: 'builtInShelf', opts: { w: 0.8 }, wall: ['W', 4.35, 3.75] },
  { id: 'l-console', room: 'living', type: 'mediaConsole', opts: { w: 1.8 }, wall: ['W', 4.42, 1.9] },
  { id: 'l-tv', room: 'living', type: 'tv', opts: { w: 1.3, h: 0.75, y0: 1.0 }, wall: ['W', 4.42, 1.9] },
  { id: 'l-sofa', room: 'living', type: 'sectional', opts: { w: 2.3, armLeft: true }, at: { x: 7.0, z: 2.1, rot: -PI / 2 } },
  { id: 'l-chaise', room: 'living', type: 'chaise', opts: { w: 0.9, d: 1.6 }, at: { x: 6.69, z: 3.7, rot: -PI / 2 } , allowAccess: ['l-chair'] }, // the chaise is entered from its side
  { id: 'l-table', room: 'living', type: 'travertineTable', opts: { w: 1.1, d: 0.6 }, at: { x: 5.6, z: 1.85, rot: PI / 2 } },
  { id: 'l-chair', room: 'living', type: 'loungeChair', at: { x: 5.45, z: 3.35, rot: PI }, allowAccess: ['l-table'] },
  { id: 'l-lamp', room: 'living', type: 'mushroomLamp', at: { x: 5.3, z: 0.64, rot: 0 } },
  { id: 'l-olive', room: 'living', type: 'oliveTree', opts: { r: 0.3, h: 1.85 }, at: { x: 4.74, z: 0.72, rot: 0 } },
  { id: 'l-rug', room: 'living', type: 'rug', opts: { w: 2.5, d: 3.0, color: C_JUTE, surf: 'jute' }, at: { x: 5.85, z: 2.05, rot: 0 } },
  { id: 'l-rug2', room: 'living', type: 'rug', opts: { w: 1.6, d: 1.9, color: '#e8e1d4', border: '#d6ccba', surf: 'boucle', lift: 0.012 }, at: { x: 5.75, z: 1.9, rot: 0 } },
  { id: 'l-light', room: 'living', type: 'paperLanterns', at: { x: 5.75, z: 1.95, rot: PI / 2 } },
  { id: 'l-rail', room: 'living', type: 'curtainRail', opts: { w: 2.0 }, at: { x: 5.975, z: 0.39, rot: 0 } },
  { id: 'l-curt-w', room: 'living', type: 'sheerCurtain', opts: { w: 0.45, folds: 6 }, at: { x: 5.25, z: 0.395, rot: 0 } },
  { id: 'l-curt-e', room: 'living', type: 'sheerCurtain', opts: { w: 0.45, folds: 6 }, at: { x: 6.7, z: 0.395, rot: 0 } },
  { id: 'd-table', room: 'living', type: 'diningTable', opts: { w: 1.6, d: 0.9 }, at: { x: 9.1, z: 2.3, rot: PI / 2 } },
  { id: 'd-ch-w1', room: 'living', type: 'chair', at: { x: 8.38, z: 1.85, rot: PI / 2 } },
  { id: 'd-ch-w2', room: 'living', type: 'chair', at: { x: 8.38, z: 2.75, rot: PI / 2 } },
  { id: 'd-ch-e1', room: 'living', type: 'chair', at: { x: 9.82, z: 1.85, rot: -PI / 2 } },
  { id: 'd-ch-e2', room: 'living', type: 'chair', at: { x: 9.82, z: 2.75, rot: -PI / 2 } },
  { id: 'd-rail', room: 'living', type: 'curtainRail', opts: { w: 2.7 }, at: { x: 8.75, z: 0.39, rot: 0 } },
  { id: 'd-curt-w', room: 'living', type: 'sheerCurtain', opts: { w: 0.45 }, at: { x: 7.62, z: 0.395, rot: 0 } },
  { id: 'd-pendant', room: 'living', type: 'pendant', opts: { drop: 0.85, r: 0.22 }, at: { x: 9.1, z: 2.3, rot: 0 } },
  { id: 'g-plant', room: 'living', type: 'plant', opts: { r: 0.22, h: 1.2 }, at: { x: 10.7, z: 4.7, rot: 0 } },

  // ---------------- Kitchen  (x 10.13..12.9, z 0.35..3.95)
  { id: 'k-fridge', room: 'kitchen', type: 'fridge', wall: ['N', 0.35, 10.55] },
  { id: 'k-base-n', room: 'kitchen', type: 'baseCabinets', opts: { w: 1.4, sinkAt: -0.1 }, wall: ['N', 0.35, 11.6] },
  { id: 'k-base-e', room: 'kitchen', type: 'baseCabinets', opts: { w: 2.25, cooktopAt: -0.05, doors: 4 }, wall: ['E', 12.9, 1.475], allowAccess: ['k-base-n'] },
  { id: 'k-upper-e1', room: 'kitchen', type: 'upperCabinets', opts: { w: 0.75 }, wall: ['E', 12.9, 0.725] },
  { id: 'k-hood', room: 'kitchen', type: 'hood', opts: { w: 0.6, d: 0.5 }, wall: ['E', 12.9, 1.425] },
  { id: 'k-upper-e2', room: 'kitchen', type: 'upperCabinets', opts: { w: 0.85 }, wall: ['E', 12.9, 2.175] },
  { id: 'k-island', room: 'kitchen', type: 'island', opts: { w: 1.4, d: 0.7 }, at: { x: 11.35, z: 2.55, rot: -PI / 2 } },
  { id: 'k-pendant1', room: 'kitchen', type: 'pendant', opts: { drop: 0.75, r: 0.14 }, at: { x: 11.35, z: 2.15, rot: 0 } },
  { id: 'k-pendant2', room: 'kitchen', type: 'pendant', opts: { drop: 0.75, r: 0.14 }, at: { x: 11.35, z: 2.95, rot: 0 } },

  // ---------------- Laundry (x 13.1..15.125, z 0.35..3.95)
  { id: 'u-washer', room: 'utility', type: 'washer', wall: ['N', 0.35, 13.45] },
  { id: 'u-dryer', room: 'utility', type: 'washer', opts: { dryer: true }, wall: ['N', 0.35, 14.05] },
  { id: 'u-sink', room: 'utility', type: 'utilitySink', wall: ['N', 0.35, 14.7] },
  { id: 'u-shelf', room: 'utility', type: 'shelving', opts: { w: 0.8, d: 0.4, h: 1.8 }, wall: ['E', 15.125, 1.8] },
  { id: 'u-heater', room: 'utility', type: 'waterHeater', at: { x: 14.85, z: 3.65, rot: 0 } },
  { id: 'u-light', room: 'utility', type: 'ceilingLamp', opts: { r: 0.16 }, at: { x: 14.1, z: 2.15, rot: 0 } },

  // ---------------- Shower room / WC (x 9.45..11.0, z 5.3..7.825)
  { id: 'w-sink', room: 'wc', type: 'vanity', opts: { w: 0.55, d: 0.42 }, wall: ['N', 5.3, 9.85] },
  { id: 'w-mirror', room: 'wc', type: 'mirror', opts: { w: 0.5, h: 0.65, y0: 1.15 }, wall: ['N', 5.3, 9.85] },
  { id: 'w-toilet', room: 'wc', type: 'toilet', wall: ['E', 11.0, 6.45] },
  { id: 'w-shower', room: 'wc', type: 'shower', opts: { w: 1.55, d: 0.8, openSide: 'right' }, wall: ['S', 7.825, 10.225], allowAccess: ['w-toilet'] },
  { id: 'w-rail', room: 'wc', type: 'towelRail', opts: { w: 0.4 }, wall: ['N', 5.3, 10.6] },
  { id: 'w-light', room: 'wc', type: 'ceilingLamp', opts: { r: 0.14 }, at: { x: 10.2, z: 6.5, rot: 0 } },

  // ---------------- Entrance hall (x 7.9..9.25, z 5.1..7.825)
  { id: 'h-console', room: 'hallS', type: 'console', opts: { w: 0.6, d: 0.22 }, wall: ['W', 7.9, 6.65] },
  { id: 'h-mirror', room: 'hallS', type: 'mirror', opts: { w: 0.6, h: 0.8, y0: 1.1 }, wall: ['W', 7.9, 6.65] },
  { id: 'h-runner', room: 'hallS', type: 'rug', opts: { w: 0.8, d: 1.6, color: '#b46e57', border: '#8f5544' }, at: { x: 8.575, z: 6.2, rot: 0 } },
  { id: 'h-light', room: 'hallS', type: 'ceilingLamp', opts: { r: 0.15 }, at: { x: 8.575, z: 6.45, rot: 0 } },

  // ---------------- Garage (x 11.2..15.875, z 4.15..8.625)
  { id: 'gar-bench', room: 'garage', type: 'workbench', wall: ['E', 15.875, 5.2] },
  { id: 'gar-peg', room: 'garage', type: 'pegboard', wall: ['E', 15.875, 5.2] },
  { id: 'gar-shelf', room: 'garage', type: 'shelving', opts: { w: 1.8, d: 0.45, h: 1.9 }, wall: ['N', 4.15, 13.75] },
  { id: 'gar-bins', room: 'garage', type: 'bins', wall: ['W', 11.2, 7.0] },
  { id: 'gar-light1', room: 'garage', type: 'ceilingLamp', opts: { r: 0.2 }, at: { x: 13.5, z: 5.4, rot: 0 } },
];

// exterior props (no room containment, still checked for overlaps)
// FRONT (south, z > 9): entrance path, drive, bushes.  BACK GARDEN (north, z < 0): see `garden` below.
const T = -0.15;   // terrace top (2 steps below the floor)
const D = -0.40;   // pool deck / lounge patio top
const G = -0.45;   // lawn
const P2 = PI / 2;
export const exterior = [
  // ---- front yard
  { id: 'x-tree3', type: 'tree', opts: { r: 1.8, h: 5.4, seed: 2 }, at: { x: -3.2, z: 12.5, rot: 0 } },
  // foundation beds along the front facade (steel edge, bark mulch, globes + agapanthus + liriope edge)
  { id: 'x-wlamp1', type: 'wallLamp', at: { x: 7.875, z: 9.035, rot: 0 } },
  { id: 'x-wlamp2', type: 'wallLamp', at: { x: 11.025, z: 9.035, rot: 0 } },

  // ---- back terrace (x 3.6..11.6, z -3.8..0): 6-seat dining under the sky, topiaries framing it
  { id: 'g-dtable', type: 'patioTable', opts: {}, at: { x: 6.0, z: -2.0, rot: 0 }, y: T },
  ...[5.4, 6.0, 6.6].flatMap((x, i) => [
    { id: `g-dch-n${i}`, type: 'patioChair', at: { x, z: -2.76, rot: 0 }, y: T },
    { id: `g-dch-s${i}`, type: 'patioChair', at: { x, z: -1.24, rot: PI }, y: T },
  ]),
  { id: 'g-top1', type: 'topiary', at: { x: 4.25, z: -0.75, rot: 0 }, y: T },
  { id: 'g-top2', type: 'topiary', at: { x: 11.3, z: -0.75, rot: 0 }, y: T },
  { id: 'g-top3', type: 'topiary', opts: { r: 0.24, h: 0.95 }, at: { x: 3.95, z: -3.45, rot: 0 }, y: T },
  { id: 'g-top4', type: 'topiary', opts: { r: 0.24, h: 0.95 }, at: { x: 11.25, z: -3.45, rot: 0 }, y: T },
  // foundation planting along the north wall
  ...[[0.9, 0.42], [2.0, 0.4], [3.05, 0.36], [12.3, 0.4], [13.45, 0.42], [14.6, 0.38]].map(([x, r], i) => ({ id: `g-wbush${i}`, type: 'bush', opts: { r, species: 'hydrangeaMophead', seed: i }, at: { x, z: -0.62, rot: 0 } })),

  // ======== BACK GARDEN LAYOUT = reference image (viewed from the garden: pergola + lounge on the RIGHT = west,
  // loungers on the LEFT = east, pool centred in front of the terrace, stepping-stone path curving round the east corner)

  // ---- pool deck (x -0.4..13.0, z -12.2..-6.0): water 8 x 4 m, lounger terrace on its east end
  ...[[-11.75, 'a'], [-10.25, 'b'], [-8.35, 'c'], [-6.85, 'd']].map(([z, k]) => ({ id: `g-loung-${k}`, type: 'lounger', at: { x: 11.2, z, rot: -P2 }, y: D })),
  { id: 'g-umb1-pole', type: 'umbrellaPole', at: { x: 12.55, z: -11.0, rot: 0 }, y: D, supports: 'g-umb1' },
  { id: 'g-umb1', type: 'umbrellaCanopy', at: { x: 12.55, z: -11.0, rot: 0 }, y: D },
  { id: 'g-umb2-pole', type: 'umbrellaPole', at: { x: 12.55, z: -7.6, rot: 0 }, y: D, supports: 'g-umb2' },
  { id: 'g-umb2', type: 'umbrellaCanopy', at: { x: 12.55, z: -7.6, rot: 0 }, y: D },
  { id: 'g-pot-deck', type: 'plant', opts: { r: 0.26, h: 0.8, pot: C_TERRA }, at: { x: 12.6, z: -11.85, rot: 0 }, y: D },

  // ---- pergola + outdoor kitchen (west of the house, kitchen on its house side facing the garden)
  ...[[-8.05, -1.45], [-3.15, -1.45], [-8.05, -5.35], [-3.15, -5.35]].map(([x, z], i) => ({ id: `g-perg-post${i}`, type: 'pergolaPost', opts: { vine: i >= 2 ? i : false }, at: { x, z, rot: 0 }, y: D, supports: 'g-pergola' })),
  { id: 'g-pergola', type: 'pergolaRoof', opts: { w: 5.2, d: 4.2 }, at: { x: -5.6, z: -3.4, rot: P2 * 0 }, y: D },
  { id: 'g-kitchen', type: 'outdoorKitchen', opts: { w: 3.0, d: 0.75 }, at: { x: -5.6, z: -1.96, rot: PI }, y: D },
  { id: 'g-top5', type: 'topiary', at: { x: -2.95, z: -6.0, rot: 0 }, y: D },
  // ---- lounge in front of the pergola: sofa (west) facing east, armchair (east), loveseat (north) facing the house
  { id: 'g-sofa', type: 'outdoorSofa', at: { x: -7.75, z: -7.6, rot: P2 }, y: D },
  { id: 'g-ctable', type: 'outdoorTable', at: { x: -5.6, z: -7.6, rot: P2 }, y: D },
  { id: 'g-ctable-plant', type: 'plant', opts: { r: 0.12, h: 0.32 }, on: 'g-ctable', offset: [0.3, 0] },
  { id: 'g-arm1', type: 'outdoorArmchair', at: { x: -3.6, z: -7.6, rot: -P2 }, y: D },
  { id: 'g-sofa2', type: 'outdoorSofa', opts: { w: 1.6, seats: 2 }, at: { x: -5.6, z: -9.25, rot: 0 }, y: D },
  { id: 'g-splant1', type: 'stonePlanter', opts: { w: 1.0, d: 0.5 }, at: { x: -3.3, z: -9.45, rot: 0 }, y: D },
  { id: 'g-splant2', type: 'stonePlanter', opts: { w: 1.0, d: 0.5, flowers: ['#b58bd6', '#ffffff', '#e9a3b8'] }, at: { x: -7.95, z: -9.45, rot: 0 }, y: D },

  // ---- soft landscape: hedges round the plot, borders along the east hedge + north hedge, trees in the corners
  { id: 'g-hedge-n', type: 'hedge', opts: { w: 31.4, d: 0.7, h: 1.3 }, at: { x: 5.15, z: -14.6, rot: 0 } },
  { id: 'g-hedge-w', type: 'hedge', opts: { w: 13.2, d: 0.7, h: 1.3 }, at: { x: -10.2, z: -7.6, rot: P2 } },
  { id: 'g-hedge-e', type: 'hedge', opts: { w: 13.2, d: 0.7, h: 1.3 }, at: { x: 20.8, z: -7.6, rot: P2 } },
  { id: 'g-hedge-wb', type: 'hedge', opts: { w: 8.3, d: 0.7, h: 1.3 }, at: { x: -6.2, z: 0.6, rot: 0 } },
  { id: 'g-bed-e1', type: 'flowerBed', opts: { w: 5.0, d: 1.3, seed: 4 }, at: { x: 19.4, z: -6.9, rot: P2 } },
  { id: 'g-bed-e2', type: 'flowerBed', opts: { w: 4.4, d: 1.3, seed: 7 }, at: { x: 19.4, z: -11.8, rot: P2 } },
  { id: 'g-bed-n', type: 'flowerBed', opts: { w: 7.0, d: 1.2, seed: 11 }, at: { x: 13.5, z: -13.65, rot: 0 } },
  { id: 'g-bed-lav', type: 'flowerBed', opts: { w: 5.6, d: 1.3, seed: 2, flowers: ['#b58bd6', '#8c76c8', '#ffffff', '#e9a3b8', '#b58bd6'] }, at: { x: -9.15, z: -5.4, rot: P2 } },
  { id: 'g-tree1', type: 'tree', opts: { r: 1.7, h: 5.2, seed: 0 }, at: { x: 19.3, z: -1.6, rot: 0 } },
  { id: 'g-tree2', type: 'tree', opts: { r: 1.7, h: 5.4, seed: 1 }, at: { x: -9.5, z: -1.2, rot: 0 } },
  { id: 'g-tree3', type: 'tree', opts: { r: 1.6, h: 5.0, seed: 2 }, at: { x: 16.4, z: -12.3, rot: 0 } },
  { id: 'g-tree4', type: 'tree', opts: { r: 1.6, h: 5.0, seed: 3 }, at: { x: -8.6, z: -12.6, rot: 0 } },
  ...[[14.3, -5.2, 0.55], [14.0, -6.45, 0.45], [-6.8, -13.4, 0.5], [-4.4, -13.5, 0.45], [2.0, -13.5, 0.5], [8.6, -13.5, 0.45], [19.6, -3.6, 0.45]].map(([x, z, r], i) => ({ id: `g-bush${i}`, type: 'bush', opts: { r, seed: i }, at: { x, z, rot: 0 } })),
  // ---- life: specimen maple, ornamental grasses along the north strip, a lemon tree on the terrace
  { id: 'g-maple', type: 'kitPlant', opts: { species: 'japaneseMaple', r: 1.2, h: 3.0, trunk: 0.3, exterior: true, seed: 2 }, at: { x: 1.1, z: -3.4, rot: 0 } },
  ...[[5.3, -13.4, 4], [-1.4, -13.4, 5], [11.6, -5.1, 6]].map(([x, z, sd], i) => ({ id: `g-fgrass${i}`, type: 'kitPlant', opts: { species: 'fountainGrass', r: 0.45, h: 0.95, exterior: true, seed: sd }, at: { x, z, rot: 0 } })),
  { id: 'g-lemon', type: 'kitPlant', opts: { species: 'lemonTree', r: 0.38, h: 1.5, seed: 3, params: { pot: 'terracotta', fill: 'mulch' } }, at: { x: 4.3, z: -2.1, rot: 0 }, y: T },
  // stepping stones: terrace -> pool deck (2 columns), deck -> lounge, and a path from the terrace round the east corner
  ...[-4.5, -5.05, -5.6].flatMap((z, i) => [8.2, 9.0].map((x, j) => ({ id: `g-st-a${i}${j}`, type: 'stepStone', at: { x, z, rot: 0 }, y: G }))),
  ...[-8.3, -8.9].flatMap((z, i) => [-2.0, -1.2].map((x, j) => ({ id: `g-st-c${i}${j}`, type: 'stepStone', at: { x, z, rot: P2 }, y: G }))),
  ...[[12.15, -2.45, 0.3], [13.05, -2.9, 0.5], [13.95, -3.15, 0.2], [14.9, -3.2, 0.0], [15.85, -2.95, -0.3], [16.75, -2.4, -0.6]].map(([x, z, r], i) => ({ id: `g-st-b${i}`, type: 'stepStone', at: { x, z, rot: r }, y: G })),
  // ======== JAPANESE SIDE GARDENS (west x -7.3..0, east x 15.5..21.6, z 0..10.5): raked gravel paths with
  // stepping stones link the back garden to the front yard (garden.zen); bamboo fence + hedge on the boundary,
  // cloud-pruned pine, red maple, stone lantern, mossy boulders, bamboo, cloud boxwood, tsukubai by the house
  ...[1.9, 3.7, 5.5, 7.3, 9.1].map((z, i) => ({ id: `zw-fence${i}`, type: 'bambooFence', at: { x: -7.3, z, rot: P2 } })),
  { id: 'zw-hedge', type: 'hedge', opts: { w: 9.0, d: 0.6, h: 1.1 }, at: { x: -6.75, z: 5.5, rot: P2 } },
  { id: 'zw-hedge-f', type: 'hedge', opts: { w: 2.7, d: 0.6, h: 0.9 }, at: { x: -5.95, z: 10.4, rot: 0 } },
  { id: 'zw-pine', type: 'kitPlant', opts: { species: 'niwakiPine', r: 1.3, h: 3.3, trunk: 0.3, exterior: true, seed: 3 }, at: { x: -5.1, z: 2.3, rot: 0.4 } },
  { id: 'zw-maple', type: 'kitPlant', opts: { species: 'japaneseMaple', r: 1.2, h: 2.8, trunk: 0.25, exterior: true, seed: 5 }, at: { x: -5.0, z: 7.6, rot: 0 } },
  { id: 'zw-lantern', type: 'stoneLantern', at: { x: -4.95, z: 4.6, rot: P2 } },
  { id: 'zw-rock1', type: 'kitPlant', opts: { species: 'mossyBoulder', r: 0.55, h: 0.7, exterior: true, seed: 2 }, at: { x: -5.6, z: 5.6, rot: 0 } },
  { id: 'zw-rock2', type: 'kitPlant', opts: { species: 'rock', r: 0.3, h: 0.35, exterior: true, seed: 4 }, at: { x: -4.75, z: 6.15, rot: 0 } },
  { id: 'zw-rock3', type: 'kitPlant', opts: { species: 'rock', r: 0.3, h: 0.3, exterior: true, seed: 6 }, at: { x: -1.5, z: 6.0, rot: 0 } },
  { id: 'zw-bamboo1', type: 'kitPlant', opts: { species: 'indoorBamboo', r: 0.45, h: 3.2, exterior: true, seed: 1, params: { pot: null, height: 3.2, culms: 16, potRadius: 0.45 } }, at: { x: -6.0, z: 3.6, rot: 0 } },
  { id: 'zw-bamboo2', type: 'kitPlant', opts: { species: 'indoorBamboo', r: 0.45, h: 3.0, exterior: true, seed: 2, params: { pot: null, height: 3.0, culms: 14, potRadius: 0.45 } }, at: { x: -6.0, z: 9.0, rot: 0 } },
  { id: 'zw-tsukubai', type: 'tsukubai', at: { x: -1.3, z: 5.2, rot: -P2 } },
  ...[[-4.4, 1.45, 0.4], [-4.6, 2.9, 0.35], [-4.4, 8.9, 0.4]].map(([x, z, r], i) => ({ id: `zw-ball${i}`, type: 'kitPlant', opts: { species: 'dwarfBoxwood', r, h: r * 1.5, exterior: true, seed: i + 1 }, at: { x, z, rot: 0 } })),
  // east
  ...[0.1, 1.9, 3.7, 5.5, 7.3, 9.1].map((z, i) => ({ id: `ze-fence${i}`, type: 'bambooFence', at: { x: 21.55, z, rot: P2 } })),
  { id: 'ze-hedge', type: 'hedge', opts: { w: 10.9, d: 0.6, h: 1.1 }, at: { x: 20.95, z: 4.5, rot: P2 } },
  { id: 'ze-hedge-f', type: 'hedge', opts: { w: 2.5, d: 0.6, h: 0.9 }, at: { x: 20.25, z: 10.4, rot: 0 } },
  { id: 'ze-pine', type: 'kitPlant', opts: { species: 'niwakiPine', r: 1.3, h: 3.4, trunk: 0.3, exterior: true, seed: 5 }, at: { x: 19.6, z: 6.4, rot: -0.6 } },
  { id: 'ze-maple', type: 'kitPlant', opts: { species: 'japaneseMaple', r: 1.1, h: 2.6, trunk: 0.25, exterior: true, seed: 7 }, at: { x: 20.0, z: 1.0, rot: 0 } },
  { id: 'ze-lantern', type: 'stoneLantern', at: { x: 20.15, z: 4.4, rot: -P2 } },
  { id: 'ze-rock1', type: 'kitPlant', opts: { species: 'mossyBoulder', r: 0.45, h: 0.6, exterior: true, seed: 5 }, at: { x: 20.12, z: 5.6, rot: 0 } },
  { id: 'ze-rock2', type: 'kitPlant', opts: { species: 'rock', r: 0.35, h: 0.4, exterior: true, seed: 8 }, at: { x: 16.6, z: 1.6, rot: 0 } },
  { id: 'ze-rock3', type: 'kitPlant', opts: { species: 'rock', r: 0.25, h: 0.28, exterior: true, seed: 9 }, at: { x: 16.65, z: 8.4, rot: 0 } },
  { id: 'ze-bamboo1', type: 'kitPlant', opts: { species: 'indoorBamboo', r: 0.35, h: 3.0, exterior: true, seed: 3, params: { pot: null, height: 3.0, culms: 14, potRadius: 0.35 } }, at: { x: 20.28, z: 3.0, rot: 0 } },
  { id: 'ze-bamboo2', type: 'kitPlant', opts: { species: 'indoorBamboo', r: 0.45, h: 3.2, exterior: true, seed: 4, params: { pot: null, height: 3.2, culms: 16, potRadius: 0.45 } }, at: { x: 20.2, z: 8.4, rot: 0 } },
  ...[[16.4, 0.4, 0.4], [19.8, 9.4, 0.4], [16.45, 9.55, 0.32]].map(([x, z, r], i) => ({ id: `ze-ball${i}`, type: 'kitPlant', opts: { species: 'dwarfBoxwood', r, h: r * 1.5, exterior: true, seed: i + 4 }, at: { x, z, rot: 0 } })),
];

export const garden = {
  pool: { water: [0.6, -11.0, 8.6, -7.0], deck: [-0.32, -12.52, 13.12, -6.08], top: D, depth: 1.45, waterDrop: 0.14,
    steps: { side: 'e', span: [-10.95, -7.05], n: 3, run: 0.45 }, ladder: { x: 1.8, side: 'n' } },
  // curved planting beds around the house (engine/zen.js): paver edging (térkő), brown mulch + bark,
  // shrubs at the wall, a mid layer, flower / grass drifts along the edge
  beds: [
    { id: 'bed-front', seed: 1, wall: [[0.05, 8.995], [8.15, 8.995]], allow: ['x-wlamp1'],
      curve: [[-0.35, 9.1], [-0.55, 9.75], [0.4, 10.4], [2.0, 10.6], [3.7, 10.25], [5.4, 10.7], [7.1, 10.5], [8.1, 9.8]] },
    { id: 'bed-garage', seed: 2, wall: [[10.78, 8.995], [11.88, 8.995]], allow: ['x-wlamp2'],
      palette: { back: ['globeArborvitae'], mid: ['liriope'], front: ['alyssum', 'dianthus'] },
      curve: [[10.78, 9.7], [11.1, 10.2], [11.6, 10.15], [11.88, 9.6]] },
    { id: 'bed-west', seed: 3, wall: [[-0.02, 1.7], [-0.02, 8.75]], allow: ['zw-tsukubai', 'zw-rock3'],
      follow: { path: 'zen-w', side: -1, z0: 2.0, z1: 8.3 },
      palette: { back: ['japaneseHolly', 'dwarfBoxwood', 'azalea'], mid: ['azalea', 'understoryFern', 'hosta', 'nandina'], front: ['liriope', 'sedge', 'alyssum', 'understoryFern'] } },
    { id: 'bed-east', seed: 4, wall: [[16.245, 4.0], [16.245, 8.75]], allow: ['ze-rock3'],
      follow: { path: 'zen-e', side: 1, z0: 4.3, z1: 8.4 },
      palette: { back: ['dwarfBoxwood', 'japaneseHolly'], mid: ['azalea', 'hosta', 'understoryFern'], front: ['liriope', 'sedge', 'alyssum'] } },
  ],
  // Japanese side gardens: gravel path centre lines (back garden -> front yard), 1.5 m wide
  zen: [
    { id: 'zen-w', width: 1.5, seed: 3, pts: [[-1.15, -1.0], [-1.0, 0.9], [-2.2, 2.6], [-3.5, 4.4], [-3.2, 6.3], [-2.1, 8.0], [-2.6, 9.7], [-3.4, 11.2]] },
    { id: 'zen-e', width: 1.5, seed: 5, pts: [[17.6, -1.0], [17.9, 0.8], [18.8, 2.6], [18.8, 4.7], [17.75, 6.4], [18.2, 8.2], [17.8, 10.0], [17.3, 11.4]] },
  ],
};

// site works (simple boxes, top heights relative to floor 0, ground at -0.45)
export const GROUND_Y = -0.45;
export const site = [
  { id: 'terrace', rect: [3.6, -3.8, 11.6, 0], top: T, color: { c: '#d8c8ae', s: 'paving' } },
  { id: 'terrace-step', rect: [7.4, -4.1, 9.8, -3.8], top: -0.3, color: { c: '#d9cbb3', s: 'concrete' } },
  { id: 'lounge-patio', rect: [-8.5, -9.9, -2.6, -1.2], top: D, color: { c: '#d6c8b2', s: 'paving' } },
  { id: 'step1', rect: [8.2, 8.975, 10.7, 9.275], top: -0.15, color: { c: '#d9cbb3', s: 'concrete' } },
  { id: 'step2', rect: [8.2, 9.275, 10.7, 9.575], top: -0.3, color: { c: '#d9cbb3', s: 'concrete' } },
  { id: 'path', rect: [8.7, 9.575, 10.2, 16], top: -0.43, color: { c: '#cdbfa6', s: 'paving' } },
  { id: 'drive', rect: [11.95, 8.975, 15.15, 16], top: -0.43, color: { c: '#bdb3a6', s: 'concrete' } },
];

export const palette = {
  exterior: '#ece5d5', plinth: { c: '#636467', s: 'plain' }, wallCut: '#4a4744', skirting: '#f4f1ea', trim: '#f5f2ec', reveal: '#f0ece4', sill: '#f7f5f0',
  threshold: '#c8a77c', thresholdExt: '#8d8f93', casing: '#f7f5f0', windowFrame: '#2f3034', doorLeaf: '#f4f1ea',
  handle: '#3a3b3f', garageDoor: '#3d3e42', ceiling: '#fbfaf6',
};

export const roof = {
  thickness: 0.45, fascia: '#6b6c6f', top: { c: '#5a5b5f', s: 'concrete' }, soffit: '#66676a',
  // raised parapet blocks from the front-view design (drawn on top of the slab)
  extras: [
    // raised clerestory volume: light render box with a thin charcoal cap (reference design)
    { rect: [3.9, 0.9, 10.9, 4.9], y0: 0.45, y1: 1.1, color: '#efe5d3', top: '#efe5d3' },
    { rect: [3.8, 0.8, 11.0, 5.0], y0: 1.1, y1: 1.22, color: '#45464a', top: { c: '#5a5b5f', s: 'concrete' } },
  ],
  // footprint + 0.25 overhang (porch included -> covered entrance)
  rects: [[-0.37, -0.37, 15.845, 4.15], [-0.25, 3.55, 16.475, 9.225], [3.35, -0.67, 11.25, 0.5]],
};

export const plan = { H, base: -0.02, slabBottom: GROUND_Y, plinthTop: 0.12, walls, rooms, outdoorFloors, openings, palette, roof };
