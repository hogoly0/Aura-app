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

const PIER = { ext: { c: '#6b6c6f', s: 'plain' }, plinth: { c: '#636467', s: 'plain' } }; // charcoal piers flanking the entrance (front view)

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
  Hw(3.75, 0.175, 4.35, T_INT),           // master S
  Vw(3.05, 3.65, 6.2, T_INT),             // bath E (corridor side)
  Hw(6.1, 0.175, 4.35, T_INT),            // bath S / bedroom3 N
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
  { id: 'master', name: 'Master Bedroom', rects: [[0.35, 0.35, 4.15, 3.65]], floor: { c: '#cfa77c', s: 'plank' }, wall: '#efe6d8' },
  { id: 'bath', name: 'Bathroom', rects: [[0.35, 3.85, 2.95, 6.0]], floor: { c: '#d4d6d3', s: 'tile' }, wall: '#f2f2ee', wainscot: { h: 1.2, color: { c: '#e4ebea', s: 'tile' } } },
  { id: 'hallW', name: 'Bedroom Hall', rects: [[3.15, 3.85, 4.15, 6.0]], floor: { c: '#d9bc93', s: 'plank' }, wall: '#f1ebe1' },
  { id: 'bed3', name: 'Bedroom 3', rects: [[0.35, 6.2, 4.15, 8.625]], floor: { c: '#cfa77c', s: 'plank' }, wall: '#e7eef0' },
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
  door('D-master', 'x', 3.75, T_INT, 3.25, 4.05, 'a1', -1),
  door('D-bath', 'z', 3.05, T_INT, 5.1, 5.9, 'a1', -1),
  door('D-bed3', 'x', 6.1, T_INT, 3.25, 4.05, 'a1', +1),
  door('D-bed2', 'z', 7.8, T_INT, 5.4, 6.2, 'a0', -1),
  door('D-wc', 'z', 9.35, T_INT, 6.075, 6.825, 'a1', +1),
  door('D-front', 'x', 8.0, T_EXT, 8.125, 9.025, 'a1', -1, { leaf: '#2f3034', exterior: true, glassStrip: true, casing: [-1] }),
  door('D-garage', 'z', 11.1, T_INT, 4.225, 5.02, 'a1', +1),           // hall -> garage (the end of the living corridor)
  door('D-laundry-gar', 'x', 4.05, T_INT, 13.25, 14.05, 'a0', +1),  // garage -> laundry / mudroom -> kitchen
  door('D-utility', 'z', 13.0, T_INT, 2.7, 3.5, 'a1', +1),
  { id: 'S-patio', type: 'slider', axis: 'x', c: (BAY.z + T_EXT) / 2, t: T_EXT - BAY.z, a0: 7.9, a1: 9.95, sill: 0, head: 2.2, slideSide: 'in', casing: [] },
  { id: 'G-garage', type: 'garage', axis: 'x', c: 8.8, t: T_EXT, a0: 12.05, a1: 15.05, sill: 0, head: 2.3, swing: -1, casing: [] },
  // windows
  win('W-master-N', 'x', 0.175, T_EXT, 1.6, 3.1),
  win('W-master-W', 'z', 0.175, T_EXT, 2.56, 3.02),
  win('W-bath', 'z', 0.175, T_EXT, 4.35, 5.15, 1.3, 2.0),
  win('W-bed3', 'x', 8.8, T_EXT, 0.95, 2.45),
  win('W-bed2', 'x', 8.8, T_EXT, 5.0, 6.5),
  win('W-dining', 'x', (BAY.z + T_EXT) / 2, T_EXT - BAY.z, 5.525, 6.425), // window and patio slider swapped (user)
  win('W-kitchen', 'x', 0.175, T_EXT, 11.0, 12.3, 1.25, 2.2),
  win('W-utility-N', 'x', 0.175, T_EXT, 14.45, 14.95, 1.3, 2.0),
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
const C_GAR = '#8d969b'; // garage cabinets: grey lacquer
export const furniture = [
  // ---------------- Master bedroom  (x 0.35..4.15, z 0.35..3.95)
  { id: 'm-bed', room: 'master', type: 'bed', opts: { w: 1.7, l: 2.15, head: 1.05, blanket: '#8fa9c4' }, wall: ['W', 0.35, 1.68] },
  { id: 'm-ns1', room: 'master', type: 'nightstand', wall: ['W', 0.35, 0.6] },
  { id: 'm-ns2', room: 'master', type: 'nightstand', wall: ['W', 0.35, 2.77] },
  { id: 'm-lamp1', room: 'master', type: 'tableLamp', opts: { h: 0.36 }, on: 'm-ns1' },
  { id: 'm-lamp2', room: 'master', type: 'tableLamp', opts: { h: 0.36 }, on: 'm-ns2' },
  { id: 'm-wardrobe', room: 'master', type: 'cabinetWall', opts: { w: 2.8, d: 0.58, cols: [{ w: 0.95 }, { w: 0.45, k: 'open' }, { w: 0.95 }, { w: 0.45 }] }, wall: ['S', 3.65, 1.75], allowAccess: ['m-bed', 'm-ns2', 'm-lamp2'] },
  { id: 'm-dresser', room: 'master', type: 'dresser', opts: { w: 1.5, d: 0.45 }, wall: ['E', 4.15, 1.7] },
  { id: 'm-mirror', room: 'master', type: 'mirror', opts: { w: 0.9, h: 0.8, y0: 1.15 }, wall: ['E', 4.15, 1.7] },
  { id: 'm-tall1', room: 'master', type: 'cabinetWall', opts: { w: 0.6, d: 0.45, cols: [{ k: 'open' }] }, wall: ['E', 4.15, 0.65] },
  { id: 'm-tall2', room: 'master', type: 'cabinetWall', opts: { w: 0.38, d: 0.45, cols: [{ k: 'drawers' }] }, wall: ['E', 4.15, 2.645] },
  { id: 'm-bridge', room: 'master', type: 'upperCabinets', opts: { w: 1.5, d: 0.45, y0: 2.1, y1: 2.7 }, wall: ['E', 4.15, 1.7] },
  { id: 'm-rug', room: 'master', type: 'rug', opts: { w: 2.4, d: 1.9, color: '#c9b79c', border: '#a88f70' }, at: { x: 2.1, z: 1.75, rot: PI / 2 } },
  { id: 'm-light', room: 'master', type: 'ceilingLamp', at: { x: 2.25, z: 1.9, rot: 0 } },

  // ---------------- Bathroom  (x 0.35..2.95, z 3.85..6.0): tub under the window, double vanity, WC, tiled dado
  { id: 'b-tub', room: 'bath', type: 'bathtub', opts: { w: 1.75, d: 0.8 }, wall: ['W', 0.35, 4.75], allowAccess: ['b-wc'] },
  { id: 'b-vanity', room: 'bath', type: 'vanity', opts: { w: 1.25, d: 0.48, basins: 2 }, wall: ['N', 3.85, 2.21] },
  { id: 'b-mirror', room: 'bath', type: 'mirror', opts: { w: 1.15, h: 0.75, y0: 1.15 }, wall: ['N', 3.85, 2.21] },
  { id: 'b-wc', room: 'bath', type: 'wallToilet', opts: { w: 0.9 }, wall: ['S', 6.0, 1.68] },
  { id: 'b-linen', room: 'bath', type: 'cabinetWall', opts: { w: 0.85, d: 0.35, cols: [{ k: 'open' }, {}] }, wall: ['S', 6.0, 0.78], allowAccess: ['b-tub'] },
  { id: 'b-rail', room: 'bath', type: 'towelRail', wall: ['E', 2.95, 4.72] },
  { id: 'b-plant', room: 'bath', type: 'plant', opts: { r: 0.08, h: 0.3 }, on: 'b-wc', offset: [0.32, -0.27] },
  { id: 'b-mat', room: 'bath', type: 'rug', opts: { w: 1.1, d: 0.6, color: '#d8d2c4', border: '#bdb39f' }, at: { x: 1.9, z: 4.85, rot: 0 } },
  { id: 'b-light', room: 'bath', type: 'ceilingLamp', opts: { r: 0.18 }, at: { x: 1.75, z: 4.95, rot: 0 } },

  // ---------------- Bedroom hall
  { id: 'hw-linen', room: 'hallW', type: 'cabinetWall', opts: { w: 0.5, d: 0.22, cols: [{ k: 'open' }] }, wall: ['W', 3.15, 4.7] },
  { id: 'hw-light', room: 'hallW', type: 'ceilingLamp', opts: { r: 0.14 }, at: { x: 3.65, z: 4.95, rot: 0 } },

  // ---------------- Bedroom 3  (x 0.35..4.15, z 5.9..8.625)
  { id: 'b3-bed', room: 'bed3', type: 'bed', opts: { w: 1.0, l: 2.05, head: 0.9, blanket: '#9db59a' }, wall: ['W', 0.35, 6.72] },
  { id: 'b3-shelf', room: 'bed3', type: 'cabinetWall', opts: { w: 0.8, d: 0.34, cols: [{ k: 'open' }] }, wall: ['W', 0.35, 7.66], allowAccess: ['b3-desk'] },
  { id: 'b3-desk', room: 'bed3', type: 'builtInDesk', opts: { w: 3.15, d: 0.55 }, wall: ['S', 8.625, 1.93] },
  { id: 'b3-chair', room: 'bed3', type: 'officeChair', at: { x: 1.75, z: 7.62, rot: PI } },
  { id: 'b3-lamp', room: 'bed3', type: 'tableLamp', opts: { h: 0.38 }, on: 'b3-desk', offset: [-0.8, 0] },
  { id: 'b3-plant', room: 'bed3', type: 'plant', opts: { r: 0.14, h: 0.45 }, on: 'b3-desk', offset: [1.3, 0] },
  { id: 'b3-wardrobe', room: 'bed3', type: 'cabinetWall', opts: { w: 1.58, d: 0.58, cols: [{ w: 1 }, { w: 0.58 }] }, wall: ['E', 4.15, 7.83], allowAccess: ['b3-desk'] },
  { id: 'b3-rug', room: 'bed3', type: 'rug', opts: { w: 1.6, d: 1.1, color: '#d6c3a5' }, at: { x: 1.9, z: 7.55, rot: 0 } },
  { id: 'b3-light', room: 'bed3', type: 'ceilingLamp', at: { x: 2.25, z: 7.25, rot: 0 } },

  // ---------------- Bedroom 2  (x 4.35..7.7, z 5.3..8.625)
  { id: 'b2-bed', room: 'bed2', type: 'bed', opts: { w: 1.7, l: 2.15, head: 1.05, blanket: '#d9d4cc' }, wall: ['W', 4.35, 7.05] },
  { id: 'b2-ns1', room: 'bed2', type: 'nightstand', wall: ['W', 4.35, 5.97] },
  { id: 'b2-ns2', room: 'bed2', type: 'nightstand', wall: ['W', 4.35, 8.15] },
  { id: 'b2-lamp1', room: 'bed2', type: 'tableLamp', on: 'b2-ns1' },
  { id: 'b2-lamp2', room: 'bed2', type: 'tableLamp', on: 'b2-ns2' },
  { id: 'b2-dresser', room: 'bed2', type: 'dresser', opts: { w: 1.4, d: 0.45 }, wall: ['N', 5.3, 5.55] },
  { id: 'b2-wardrobe', room: 'bed2', type: 'cabinetWall', opts: { w: 2.3, d: 0.58, cols: [{ w: 0.9 }, { w: 0.5, k: 'open' }, { w: 0.9 }] }, wall: ['E', 7.7, 7.47] },
  { id: 'b2-tall', room: 'bed2', type: 'cabinetWall', opts: { w: 0.4, d: 0.45, cols: [{ k: 'open' }] }, wall: ['N', 5.3, 6.45] },
  { id: 'b2-bridge', room: 'bed2', type: 'upperCabinets', opts: { w: 1.4, d: 0.45, y0: 2.1, y1: 2.7 }, wall: ['N', 5.3, 5.55] },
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
  // fitted library along the corridor wall (shallow, so the way through stays wide)
  { id: 'l-library', room: 'living', type: 'cabinetWall', opts: { w: 1.7, d: 0.25, color: '#5c3d29', inner: '#6a4630', cols: [{ k: 'open' }, {}, { k: 'open' }] }, wall: ['S', 5.1, 5.25] },
  { id: 'd-table', room: 'living', type: 'diningTable', opts: { w: 1.6, d: 0.9 }, at: { x: 9.1, z: 2.3, rot: PI / 2 } },
  { id: 'd-ch-w1', room: 'living', type: 'chair', at: { x: 8.38, z: 1.85, rot: PI / 2 } },
  { id: 'd-ch-w2', room: 'living', type: 'chair', at: { x: 8.38, z: 2.75, rot: PI / 2 } },
  { id: 'd-ch-e1', room: 'living', type: 'chair', at: { x: 9.82, z: 1.85, rot: -PI / 2 } },
  { id: 'd-ch-e2', room: 'living', type: 'chair', at: { x: 9.82, z: 2.75, rot: -PI / 2 } },
  { id: 'd-rail', room: 'living', type: 'curtainRail', opts: { w: 2.7 }, at: { x: 8.75, z: 0.39, rot: 0 } },
  { id: 'd-curt-w', room: 'living', type: 'sheerCurtain', opts: { w: 0.45 }, at: { x: 7.62, z: 0.395, rot: 0 } },
  { id: 'd-pendant', room: 'living', type: 'pendant', opts: { drop: 0.85, r: 0.22 }, at: { x: 9.1, z: 2.3, rot: 0 } },

  // ---------------- Kitchen  (x 10.13..12.9, z 0.35..3.95)
  { id: 'k-fridge', room: 'kitchen', type: 'cabinetWall', opts: { w: 0.7, d: 0.66, cols: [{ k: 'fridge' }] }, wall: ['N', 0.35, 10.52] },
  { id: 'k-base-n', room: 'kitchen', type: 'baseCabinets', opts: { w: 1.42, sinkAt: 0.0, doors: 3, dishwasher: 2 }, wall: ['N', 0.35, 11.59] },
  { id: 'k-base-e', room: 'kitchen', type: 'baseCabinets', opts: { w: 2.25, cooktopAt: -0.28, doors: 4, oven: 1, coffeeAt: 0.55 }, wall: ['E', 12.9, 1.475], allowAccess: ['k-base-n'] },
  { id: 'k-upper-e1', room: 'kitchen', type: 'upperCabinets', opts: { w: 0.545, y1: 2.7 }, wall: ['E', 12.9, 0.6225] },
  { id: 'k-hood', room: 'kitchen', type: 'hood', opts: { w: 0.6, d: 0.5, fitted: true }, wall: ['E', 12.9, 1.195] },
  { id: 'k-upper-e2', room: 'kitchen', type: 'upperCabinets', opts: { w: 1.1, y1: 2.7, microwave: true }, wall: ['E', 12.9, 2.046] },
  { id: 'k-island', room: 'kitchen', type: 'island', opts: { w: 1.25, d: 0.72 }, at: { x: 11.2, z: 2.4, rot: -PI / 2 } },
  // the old garage doorway is a pantry wall now: glazed tall shelves, shallow so the way to the laundry stays open
  { id: 'k-pantry', room: 'kitchen', type: 'pantryWall', opts: { w: 1.7, d: 0.3 }, wall: ['S', 3.95, 11.1] },
  { id: 'k-splash-n', room: 'kitchen', type: 'backsplash', opts: { w: 1.42, h: 0.24 }, wall: ['N', 0.35, 11.59], supports: 'k-base-n' },
  { id: 'k-splash-e', room: 'kitchen', type: 'backsplash', opts: { w: 2.2, h: 0.5 }, wall: ['E', 12.9, 1.475], supports: 'k-base-e' },
  { id: 'k-pendant1', room: 'kitchen', type: 'pendant', opts: { drop: 0.75, r: 0.14 }, at: { x: 11.2, z: 2.08, rot: 0 } },
  { id: 'k-pendant2', room: 'kitchen', type: 'pendant', opts: { drop: 0.75, r: 0.14 }, at: { x: 11.2, z: 2.72, rot: 0 } },

  // ---------------- Laundry (x 13.1..15.125, z 0.35..3.95)
  { id: 'u-laundry', room: 'utility', type: 'cabinetWall', opts: { w: 1.25, d: 0.64, cols: [{ k: 'laundry' }, { k: 'laundry', dryer: true }] }, wall: ['N', 0.35, 13.73] },
  { id: 'u-sink', room: 'utility', type: 'utilitySink', wall: ['N', 0.35, 14.74] },
  { id: 'u-shelf', room: 'utility', type: 'cabinetWall', opts: { w: 0.72, d: 0.4, cols: [{ k: 'open' }] }, wall: ['E', 15.125, 1.765] },
  { id: 'u-heater', room: 'utility', type: 'cabinetWall', opts: { w: 0.62, d: 0.6, cols: [{ k: 'louvre' }] }, wall: ['S', 3.95, 14.8] },
  { id: 'u-light', room: 'utility', type: 'ceilingLamp', opts: { r: 0.16 }, at: { x: 14.1, z: 2.15, rot: 0 } },

  // ---------------- Shower room / WC (x 9.45..11.0, z 5.3..7.825)
  { id: 'w-sink', room: 'wc', type: 'vanity', opts: { w: 0.55, d: 0.42 }, wall: ['N', 5.3, 9.85] },
  { id: 'w-mirror', room: 'wc', type: 'mirror', opts: { w: 0.5, h: 0.65, y0: 1.15 }, wall: ['N', 5.3, 9.85] },
  { id: 'w-toilet', room: 'wc', type: 'wallToilet', opts: { w: 0.6 }, wall: ['E', 11.0, 6.53] },
  { id: 'w-shower', room: 'wc', type: 'shower', opts: { w: 1.55, d: 0.8, openSide: 'right' }, wall: ['S', 7.825, 10.225], allowAccess: ['w-toilet'] },
  { id: 'w-rail', room: 'wc', type: 'towelRail', opts: { w: 0.4 }, wall: ['N', 5.3, 10.34] },
  { id: 'w-tall', room: 'wc', type: 'cabinetWall', opts: { w: 0.42, d: 0.25, cols: [{ k: 'open' }] }, wall: ['N', 5.3, 10.785] },
  { id: 'w-light', room: 'wc', type: 'ceilingLamp', opts: { r: 0.14 }, at: { x: 10.2, z: 6.5, rot: 0 } },

  // ---------------- Entrance hall (x 7.9..9.25, z 5.1..7.825)
  { id: 'h-console', room: 'hallS', type: 'console', opts: { w: 0.6, d: 0.22 }, wall: ['W', 7.9, 6.65] },
  { id: 'h-mirror', room: 'hallS', type: 'mirror', opts: { w: 0.6, h: 0.8, y0: 1.1 }, wall: ['W', 7.9, 6.65] },
  { id: 'h-coats', room: 'hallS', type: 'cabinetWall', opts: { w: 0.75, d: 0.36, cols: [{ k: 'coats' }] }, wall: ['E', 9.25, 5.58] },
  { id: 'h-runner', room: 'hallS', type: 'rug', opts: { w: 0.8, d: 1.6, color: '#b46e57', border: '#8f5544' }, at: { x: 8.575, z: 6.2, rot: 0 } },
  { id: 'h-light', room: 'hallS', type: 'ceilingLamp', opts: { r: 0.15 }, at: { x: 8.575, z: 6.45, rot: 0 } },

  // ---------------- Garage (x 11.2..15.875, z 4.15..8.625)
  { id: 'gar-bench', room: 'garage', type: 'workbench', wall: ['E', 15.875, 5.2] },
  { id: 'gar-peg', room: 'garage', type: 'pegboard', wall: ['E', 15.875, 5.2] },
  { id: 'gar-shelf', room: 'garage', type: 'cabinetWall', opts: { w: 2.3, d: 0.45, color: C_GAR, cols: [{ w: 0.9 }, { w: 0.5, k: 'drawers' }, { w: 0.9 }] }, wall: ['W', 11.2, 6.3] },
  { id: 'gar-upper', room: 'garage', type: 'upperCabinets', opts: { w: 1.6, d: 0.35, y0: 1.95, y1: 2.7, color: C_GAR }, wall: ['E', 15.875, 5.2] },
  { id: 'gar-bins', room: 'garage', type: 'bins', wall: ['W', 11.2, 7.95] },
  { id: 'gar-bike', room: 'garage', type: 'bicycle', at: { x: 15.45, z: 7.2, rot: -PI / 2 - 0.08 } },
  { id: 'gar-light1', room: 'garage', type: 'ceilingLamp', opts: { r: 0.2 }, at: { x: 13.5, z: 5.4, rot: 0 } },
];

// exterior props (no room containment, still checked for overlaps)
// FRONT (south, z > 9): entrance path, drive, bushes.  BACK GARDEN (north, z < 0): see `garden` below.
const T = -0.15;   // terrace top (2 steps below the floor)
const D = -0.40;   // pool deck / lounge patio top
const G = -0.45;   // lawn
const P2 = PI / 2;
const BAMBOO = { pot: null, culms: 15, potRadius: 0.45, culmScale: 1.35, green: true, lush: 1, leafScale: 1.35 }; // garden bamboo clump
export const exterior = [
  // ---- front yard
  { id: 'x-tree3', type: 'tree', opts: { r: 1.8, h: 5.4, seed: 2, under: [] }, at: { x: -7.3, z: 12.4, rot: 0 } },
  { id: 'x-tree4', type: 'tree', opts: { r: 1.6, h: 4.8, seed: 1, under: [] }, at: { x: 20.4, z: 12.6, rot: 0 } },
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

  // ---- one enclosure round the whole plot: clipped hedge, bamboo fence behind it; the street side is an anthracite slat fence (same as the gates) with a low
  // hedge on its garden side, open at the walk and the drive. The perimeter bed (garden.beds) runs along its inside without a break.
  { id: 'p-hedge-n', type: 'hedge', opts: { w: 33.3, d: 0.7, h: 1.3 }, at: { x: 6.1, z: -14.6, rot: 0 } },
  { id: 'p-hedge-w', type: 'hedge', opts: { w: 28.84, d: 0.7, h: 1.3 }, at: { x: -10.2, z: 0.18, rot: P2 } },
  { id: 'p-hedge-e', type: 'hedge', opts: { w: 28.84, d: 0.7, h: 1.3 }, at: { x: 22.4, z: 0.18, rot: P2 } },
  { id: 'p-hedge-sw', type: 'hedge', opts: { w: 19.03, d: 0.6, h: 1.1 }, at: { x: -1.035, z: 14.9, rot: 0 } },
  { id: 'p-hedge-se', type: 'hedge', opts: { w: 7.4, d: 0.6, h: 1.1 }, at: { x: 19.05, z: 14.9, rot: 0 } },
  ...Array.from({ length: 17 }, (_, i) => -14.112 + i * 1.776).flatMap((z, i) => [
    { id: `p-fence-w${i}`, type: 'bambooFence', opts: { w: 1.776 }, at: { x: -10.75, z, rot: P2 } }, { id: `p-fence-e${i}`, type: 'bambooFence', opts: { w: 1.776 }, at: { x: 22.95, z, rot: P2 } }]),
  ...Array.from({ length: 18 }, (_, i) => ({ id: `p-fence-n${i}`, type: 'bambooFence', opts: { w: 1.85 }, at: { x: -9.63 + i * 1.85, z: -15.1, rot: 0 } })),
  // street gates (garden.gates) between steel posts; a matching slat panel closes the median between them
  ...[8.575, 10.325, 11.86, 15.24].map((x, i) => ({ id: `p-gatepost${i}`, type: 'gatePost', opts: { h: 1.6 }, at: { x, z: 15.3, rot: 0 } })),
  { id: 'p-gatepanel', type: 'slatFence', opts: { w: 1.36, h: 1.5, mailbox: true }, at: { x: 11.0925, z: 15.3, rot: 0 } },
  ...[[-10.75, 8.575, 10], [15.24, 22.95, 4]].flatMap(([a, b, n], k) => { // the whole street front in the same slats
    const s = (b - a) / n, f = Array.from({ length: n }, (_, i) => ({ id: `p-street${k}-${i}`, type: 'slatFence', opts: { w: s - 0.175, h: 1.5 }, at: { x: a + (i + 0.5) * s, z: 15.3, rot: 0 } }));
    const p = Array.from({ length: n }, (_, i) => ({ id: `p-streetpost${k}-${i}`, type: 'gatePost', opts: { h: 1.6 }, at: { x: a + (k ? i + 1 : i) * s, z: 15.3, rot: 0 } }));
    return [...f, ...p];
  }),
  // a slim tree between the two gates, crown above the leaves
  { id: 'p-tree-gate', type: 'tree', opts: { r: 0.95, h: 4.2, seed: 1, under: [] }, at: { x: 11.07, z: 13.9, rot: 0 } },
  // street trees in the grass verge, both sides (as far as the street can be ridden)
  ...[...[-7, -6, -5, -4, -3, -2, -1, 0, 1].map((i) => [-2.4 + i * 6.6, 18.2]), ...[0, 1, 2, 3, 4, 5, 6].map((i) => [17.6 + i * 6.6, 18.2]), ...Array.from({ length: 16 }, (_, i) => [-47 + i * 7, 26])].map(([x, z], i) => ({ id: `s-tree${i}`, type: 'tree', opts: { r: 1.15, h: 4.4, seed: 1, under: [] }, at: { x, z, rot: i * 1.7 } })),
  // trees stand IN the bed, at the corners and where it swells
  { id: 'p-tree-ne', type: 'tree', opts: { r: 1.6, h: 5.0, seed: 2, under: [] }, at: { x: 17.2, z: -12.5, rot: 0 } },
  { id: 'p-tree-e', type: 'tree', opts: { r: 1.7, h: 5.2, seed: 0, under: [] }, at: { x: 20.9, z: -2.4, rot: 0 } },
  { id: 'p-tree-nw', type: 'tree', opts: { r: 1.6, h: 5.0, seed: 3, under: [] }, at: { x: -8.4, z: -12.5, rot: 0 } },
  { id: 'p-tree-w', type: 'tree', opts: { r: 1.6, h: 5.2, seed: 1, under: [] }, at: { x: -9.15, z: -2.3, rot: 0 } },
  { id: 'p-maple-n', type: 'kitPlant', opts: { species: 'japaneseMaple', r: 1.2, h: 3.0, trunk: 0.3, exterior: true, seed: 2 }, at: { x: -3.6, z: -13.2, rot: 0 } },
  // evergreen screen behind the outdoor kitchen (the bed wraps round the pergola patio)
  ...[-7.2, -5.6, -4.0].map((x, i) => ({ id: `p-screen${i}`, type: 'kitPlant', opts: { species: 'indoorBamboo', r: 0.45, h: 2.6, exterior: true, seed: 5 + i, params: { ...BAMBOO, height: 2.6 } }, at: { x, z: -0.68, rot: 0 } })),
  { id: 'g-lemon', type: 'kitPlant', opts: { species: 'lemonTree', r: 0.38, h: 1.5, seed: 3, params: { pot: 'terracotta', fill: 'mulch' } }, at: { x: 10.4, z: -0.72, rot: 0 }, y: T },
  // ======== JAPANESE SIDE GARDENS (west x -7.3..0, east x 15.5..21.6, z 0..10.5): raked gravel paths with
  // stepping stones link the back garden to the front yard (garden.zen); bamboo fence + hedge on the boundary,
  // cloud-pruned pine, red maple, stone lantern, mossy boulders, bamboo, cloud boxwood, tsukubai by the house
  { id: 'zw-pine', type: 'kitPlant', opts: { species: 'niwakiPine', r: 1.3, h: 3.3, trunk: 0.3, exterior: true, seed: 3 }, at: { x: -5.1, z: 2.3, rot: 0.4 } },
  { id: 'zw-maple', type: 'kitPlant', opts: { species: 'japaneseMaple', r: 1.2, h: 2.8, trunk: 0.25, exterior: true, seed: 5 }, at: { x: -5.0, z: 7.6, rot: 0 } },
  { id: 'zw-lantern', type: 'stoneLantern', at: { x: -4.95, z: 4.6, rot: P2 } },
  { id: 'zw-rock1', type: 'kitPlant', opts: { species: 'mossyBoulder', r: 0.55, h: 0.7, exterior: true, seed: 2 }, at: { x: -5.6, z: 5.6, rot: 0 } },
  { id: 'zw-rock2', type: 'kitPlant', opts: { species: 'rock', r: 0.3, h: 0.35, exterior: true, seed: 4 }, at: { x: -4.75, z: 6.15, rot: 0 } },
  { id: 'zw-rock3', type: 'kitPlant', opts: { species: 'rock', r: 0.3, h: 0.3, exterior: true, seed: 6 }, at: { x: -1.5, z: 6.0, rot: 0 } },
  { id: 'zw-tsukubai', type: 'tsukubai', at: { x: -1.3, z: 5.2, rot: -P2 } },
  ...[[-4.4, 1.45, 0.4], [-4.6, 2.9, 0.35], [-4.4, 8.9, 0.4]].map(([x, z, r], i) => ({ id: `zw-ball${i}`, type: 'kitPlant', opts: { species: 'dwarfBoxwood', r, h: r * 1.5, exterior: true, seed: i + 1 }, at: { x, z, rot: 0 } })),
  ...[[-8.7, 2.0, 3.4], [-8.9, 3.7, 3.0], [-8.6, 5.6, 3.5], [-8.9, 8.9, 3.2]].map(([x, z, h], i) => ({ id: `zw-bamboo${i}`, type: 'kitPlant', opts: { species: 'indoorBamboo', r: 0.55, h, exterior: true, seed: i + 1, params: { ...BAMBOO, height: h } }, at: { x, z, rot: 0 } })),
  // east
  ...[[21.35, 3.0, 3.2], [21.4, 4.7, 3.5], [21.3, 8.6, 3.2]].map(([x, z, h], i) => ({ id: `ze-bamboo${i}`, type: 'kitPlant', opts: { species: 'indoorBamboo', r: 0.55, h, exterior: true, seed: i + 4, params: { ...BAMBOO, height: h } }, at: { x, z, rot: 0 } })),
  { id: 'ze-pine', type: 'kitPlant', opts: { species: 'niwakiPine', r: 1.3, h: 3.4, trunk: 0.3, exterior: true, seed: 5 }, at: { x: 19.6, z: 6.4, rot: -0.6 } },
  { id: 'ze-maple', type: 'kitPlant', opts: { species: 'japaneseMaple', r: 1.1, h: 2.6, trunk: 0.25, exterior: true, seed: 7 }, at: { x: 20.0, z: 1.0, rot: 0 } },
  { id: 'ze-lantern', type: 'stoneLantern', at: { x: 20.15, z: 4.4, rot: -P2 } },
  { id: 'ze-rock1', type: 'kitPlant', opts: { species: 'mossyBoulder', r: 0.45, h: 0.6, exterior: true, seed: 5 }, at: { x: 20.12, z: 5.6, rot: 0 } },
  { id: 'ze-rock2', type: 'kitPlant', opts: { species: 'rock', r: 0.35, h: 0.4, exterior: true, seed: 8 }, at: { x: 16.6, z: 1.6, rot: 0 } },
  { id: 'ze-rock3', type: 'kitPlant', opts: { species: 'rock', r: 0.25, h: 0.28, exterior: true, seed: 9 }, at: { x: 16.65, z: 8.4, rot: 0 } },
  ...[[16.4, 0.4, 0.4], [19.8, 9.4, 0.4]].map(([x, z, r], i) => ({ id: `ze-ball${i}`, type: 'kitPlant', opts: { species: 'dwarfBoxwood', r, h: r * 1.5, exterior: true, seed: i + 4 }, at: { x, z, rot: 0 } })),
];

export const garden = {
  pool: { water: [0.6, -11.0, 8.6, -7.0], deck: [-0.32, -12.52, 13.12, -6.08], top: D, depth: 1.45, waterDrop: 0.14,
    steps: { side: 'e', span: [-10.95, -7.05], n: 3, run: 0.45 }, ladder: { x: 1.8, side: 'n' } },
  // ONE garden, three continuous beds (engine/zen.js: paver edging, brown mulch + bark, layered planting):
  //   bed-perimeter rings the plot along the hedge and swells round the trees; bed-house-w / -e hug the house
  //   and take their outline from the gravel paths. Outlines and paths run UNDER paving where they meet it.
  beds: [
    { id: 'bed-perimeter', seed: 1, step: 0.24, spacing: 1.12, drift: 2.4, bark: 7, allow: ['p-*', 'x-tree*', 'zw-bamboo*', 'ze-bamboo*', 'ze-ball1', 'g-*'],
      wall: [[8.3, 14.64], [-9.87, 14.64], [-9.87, -14.27], [22.07, -14.27], [22.07, 14.64], [15.5, 14.64]],
      size: { back: { r: 0.5, h: 1.1 }, mid: { r: 0.34, h: 0.65 }, front: { r: 0.2, h: 0.34 } },
      palette: { back: ['hydrangeaMophead', 'dwarfAbelia', 'azalea', 'fountainGrass'], mid: ['agapanthus', 'salvia', 'whiteGaura', 'fountainGrass'], front: ['liriope', 'alyssum', 'dianthus', 'sedge'] },
      zones: [ // the Japanese side gardens keep their calm greens
        { rect: [-11, -1.2, 0, 11], back: ['azalea', 'japaneseHolly', 'dwarfBoxwood'], mid: ['understoryFern', 'hosta', 'dwarfBoxwood'], front: ['sedge', 'liriope', 'understoryFern'] },
        { rect: [16, -0.5, 23, 11], back: ['azalea', 'japaneseHolly', 'dwarfBoxwood'], mid: ['understoryFern', 'hosta', 'dwarfBoxwood'], front: ['sedge', 'liriope', 'understoryFern'] },
      ],
      curve: [[8.1, 14.1], [6.6, 13.72], [4.2, 13.8], [1.6, 13.6], [-1.2, 13.7], [-3.6, 13.0], [-5.2, 11.9], [-6.4, 10.5], [-7.6, 8.8], [-7.3, 7.0], [-7.6, 5.2], [-7.1, 3.4],
        [-7.3, 1.8], [-6.4, 0.55], [-4.8, 0.1], [-3.3, -0.35], [-2.8, -1.5], [-3.6, -2.2], [-6.0, -2.3], [-8.0, -2.8], [-8.2, -5.0], [-8.2, -8.4], [-7.6, -9.7], [-6.2, -10.5], [-4.2, -11.4],
        [-2.2, -12.2], [-0.4, -12.7], [1.0, -12.3], [4.0, -12.2], [8.0, -12.2], [11.8, -12.2], [13.2, -12.4], [14.4, -11.6], [15.8, -10.6], [17.6, -10.2], [19.3, -9.2], [20.3, -7.6], [20.5, -5.8],
        [19.9, -4.2], [19.45, -2.4], [19.7, -0.6], [20.5, 1.0], [20.7, 2.6], [20.6, 4.2], [20.9, 6.0], [20.6, 7.8], [20.3, 9.4], [19.2, 11.0], [18.5, 12.6], [17.2, 13.5], [15.7, 13.9], [14.6, 14.2]] },
    { id: 'bed-house-w', seed: 3, allow: ['x-wlamp1', 'zw-tsukubai', 'zw-rock3'],
      wall: [[8.3, 8.96], [0.02, 8.96], [0.02, 0.02], [3.75, 0.02]],
      palette: { back: ['japaneseHolly', 'dwarfBoxwood', 'azalea'], mid: ['azalea', 'understoryFern', 'hosta', 'nandina'], front: ['liriope', 'sedge', 'alyssum', 'understoryFern'] },
      zones: [{ rect: [0.1, 8.9, 9, 11], back: ['globeArborvitae', 'dwarfBoxwood', 'japaneseHolly'], mid: ['hydrangeaMophead', 'dwarfAbelia', 'azalea', 'agapanthus'], front: ['liriope', 'dianthus', 'salvia', 'alyssum'] },
        { rect: [0.1, -2, 4, 0.1], back: ['hydrangeaMophead'], mid: ['hydrangeaMophead', 'dwarfAbelia'], front: ['liriope', 'alyssum'] }],
      curve: [[8.32, 9.7], [7.2, 10.45], [5.4, 10.7], [3.7, 10.25], [2.0, 10.6], [0.4, 10.4], [-0.7, 9.6], { follow: 'zen-w', side: -1, z0: 8.4, z1: 0.8 }, [-0.55, -0.35], [0.3, -1.05], [1.6, -1.45], [2.9, -1.2], [3.9, -1.0]] },
    { id: 'bed-house-e', seed: 4, allow: ['ze-rock2', 'ze-rock3', 'ze-ball0', 'g-top2'],
      wall: [[11.4, 0.02], [15.4, 0.02], [15.4, 3.85], [16.17, 3.85], [16.17, 8.95], [15.0, 8.95]],
      palette: { back: ['dwarfBoxwood', 'japaneseHolly', 'azalea'], mid: ['azalea', 'hosta', 'understoryFern'], front: ['liriope', 'sedge', 'alyssum'] },
      zones: [{ rect: [11, -2, 15.6, 0.1], back: ['hydrangeaMophead'], mid: ['hydrangeaMophead', 'dwarfAbelia'], front: ['liriope', 'alyssum'] }],
      curve: [[11.4, -1.0], [12.8, -1.35], [14.4, -1.2], [15.9, -0.6], { follow: 'zen-e', side: 1, z0: 0.9, z1: 8.6 }, [16.6, 9.5], [15.8, 10.0], [14.8, 9.8]] },
    // planted median between the walk and the drive, house to street
    { id: 'bed-median', seed: 2, allow: ['x-wlamp2', 'p-*'], wall: [[10.6, 8.96], [12.05, 8.96]], drift: 1.8,
      palette: { back: ['globeArborvitae'], mid: ['dwarfFountainGrass', 'salvia', 'agapanthus'], front: ['liriope', 'alyssum', 'dianthus'] },
      curve: [[10.55, 9.5], [10.1, 9.9], [10.05, 11.5], [10.05, 13.5], [10.1, 14.5], [10.7, 14.95], [11.4, 14.95], [12.05, 14.5], [12.1, 13.5], [12.1, 11.5], [12.1, 9.8]] },
  ],
  // street side: garden gate on the walk, double gate on the drive, both swing into the plot
  gates: [
    { id: 'gate-walk', a0: 8.665, a1: 10.235, z: 15.3, h: 1.44 },
    { id: 'gate-drive', a0: 11.95, a1: 15.15, z: 15.3, h: 1.44, leaves: 2 },
  ],
  // gravel paths, 1.5 m wide: terrace -> Japanese side garden -> front (the west one meets the walk, the east one
  // the drive). Both ends lie under paving, so nothing stops in the lawn.
  zen: [
    { id: 'zen-w', width: 1.5, seed: 3, pts: [[4.1, -2.1], [2.6, -2.35], [0.6, -2.75], [-0.9, -2.3], [-1.65, -1.0], [-1.6, 0.6], [-2.3, 2.5], [-3.5, 4.4], [-3.2, 6.3], [-2.2, 8.0], [-2.3, 9.8], [-1.2, 11.5], [0.8, 12.3], [3.4, 12.1], [6.2, 12.45], [9.1, 12.3]] },
    { id: 'zen-e', width: 1.5, seed: 5, pts: [[11.1, -2.1], [12.6, -2.4], [14.6, -2.85], [16.4, -2.45], [17.6, -1.2], [17.9, 0.8], [18.8, 2.6], [18.8, 4.7], [17.75, 6.4], [18.2, 8.2], [17.9, 10.0], [17.0, 11.5], [15.9, 12.65], [14.5, 12.85]] },
  ],
};

// site works (simple boxes, top heights relative to floor 0, ground at -0.45)
export const GROUND_Y = -0.45;
const SETTS = { c: '#bdb6aa', s: 'setts' }, SETTS_D = { c: '#96918a', s: 'setts' }; // térkő: light pavement, darker drive
export const site = [
  { id: 'terrace', rect: [3.6, -3.8, 11.6, 0], top: T, color: { c: '#d8c8ae', s: 'paving' } },
  { id: 'terrace-step-w', rect: [3.3, -3.0, 3.6, -1.2], top: -0.3, color: { c: '#d9cbb3', s: 'concrete' } },   // down to the gravel paths
  { id: 'terrace-step-e', rect: [11.6, -3.0, 11.9, -1.2], top: -0.3, color: { c: '#d9cbb3', s: 'concrete' } },
  { id: 'terrace-step', rect: [7.4, -4.1, 9.8, -3.8], top: -0.3, color: { c: '#d9cbb3', s: 'concrete' } },
  { id: 'lounge-patio', rect: [-8.5, -9.9, -2.6, -1.2], top: D, color: { c: '#d6c8b2', s: 'paving' } },
  // paved links: terrace step -> pool deck -> pergola patio is one connected surface
  { id: 'link-pool', rect: [7.4, -6.08, 9.8, -4.1], top: D, color: { c: '#d6c8b2', s: 'paving' } },
  { id: 'link-lounge', rect: [-2.6, -9.1, -0.32, -7.3], top: D, color: { c: '#d6c8b2', s: 'paving' } },
  { id: 'step1', rect: [8.2, 8.975, 10.7, 9.275], top: -0.15, color: { c: '#d9cbb3', s: 'concrete' } },
  { id: 'step2', rect: [8.2, 9.275, 10.7, 9.575], top: -0.3, color: { c: '#d9cbb3', s: 'concrete' } },
  { id: 'path', rect: [8.7, 9.575, 10.2, 15.6], top: D, color: { c: '#cdbfa6', s: 'paving' } },
  // drive: level with the garage floor at the door, 12 % ramp, then flat where the gate leaves swing
  { id: 'drive-top', rect: [11.95, 8.975, 15.15, 9.3], top: 0, color: SETTS_D },
  { id: 'drive-ramp', rect: [11.95, 9.3, 15.15, 12.6], topN: 0, top: D, color: SETTS_D },
  { id: 'drive', rect: [11.95, 12.6, 15.15, 15.6], top: D, color: SETTS_D },
  // street, Hungarian residential: sett pavement between edging stones, mown verge with trees, light concrete
  // kerb, asphalt; the drive crosses the verge in setts. Runs out of sight both ways.
  { id: 'pav-edge1', rect: [-70, 15.6, 86, 15.66], top: -0.394, color: { c: '#b5b1a9', s: 'concrete' } },
  { id: 'pavement', rect: [-70, 15.66, 86, 17.14], top: -0.4, color: SETTS },
  { id: 'pav-edge2', rect: [-70, 17.14, 86, 17.2], top: -0.394, color: { c: '#b5b1a9', s: 'concrete' } },
  { id: 'apron', rect: [11.65, 17.2, 15.45, 19.2], top: -0.4, color: SETTS_D },
  { id: 'kerb', rect: [-70, 19.2, 86, 19.35], top: -0.365, color: { c: '#c6c2ba', s: 'concrete' } },
  { id: 'road', rect: [-70, 19.35, 86, 24.85], top: -0.44, color: { c: '#77787a', s: 'asphalt' } },
  { id: 'kerb2', rect: [-70, 24.85, 86, 25.0], top: -0.365, color: { c: '#c6c2ba', s: 'concrete' } },
  { id: 'pavement2', rect: [-70, 27, 86, 28.5], top: -0.4, color: SETTS },
];

export const palette = {
  exterior: '#ece5d5', plinth: { c: '#636467', s: 'plain' }, wallCut: '#4a4744', skirting: '#f4f1ea', trim: '#f5f2ec', reveal: '#f0ece4', sill: '#f7f5f0',
  threshold: '#c8a77c', thresholdExt: '#8d8f93', casing: '#f7f5f0', windowFrame: '#45474b', doorLeaf: '#f4f1ea',
  handle: '#3a3b3f', garageDoor: '#3d3e42', ceiling: '#fbfaf6',
};

export const roof = {
  thickness: 0.45, fascia: '#6b6c6f', top: { c: '#5a5b5f', s: 'concrete' }, soffit: '#66676a',
  // raised parapet blocks from the front-view design (drawn on top of the slab)
  extras: [
    // raised clerestory volume: light render box with a thin charcoal cap (reference design)
    { rect: [3.9, 0.9, 10.9, 4.9], y0: 0.45, y1: 1.1, color: '#efe5d3', top: '#efe5d3' },
    { rect: [3.8, 0.8, 11.0, 5.0], y0: 1.1, y1: 1.22, color: '#6b6c6f', top: { c: '#5a5b5f', s: 'concrete' } },
  ],
  // footprint + 0.25 overhang (porch included -> covered entrance)
  rects: [[-0.37, -0.37, 15.845, 4.15], [-0.25, 3.55, 16.475, 9.225], [3.35, -0.67, 11.25, 0.5]],
};

export const plan = { H, base: -0.02, slabBottom: GROUND_Y, plinthTop: 0.12, walls, rooms, outdoorFloors, openings, palette, roof };
