// Procedural low-poly vehicle builder for three.js
// ------------------------------------------------------------
// Builds a rigged, part-separated car from a numeric SPEC:
//   body panels (fenders, doors, quarters, roof, pillars, glass), hood & trunk
//   on hinges, opening doors with window frames, interior (seats, dash, wheel),
//   chassis (frame rails, coilovers, engine, axles, exhaust), steerable /
//   spinning wheels, lights, and a damage API (dents + detachable parts).
//
// Axis convention: +X = forward, +Y = up, +Z = right side. Units = metres.
// Every number lives in SPEC (see ../reference/numbers.md for the tuned set).

import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

// ---------------------------------------------------------------- presets
export const PRESETS = {
  // Hero car from the reference video: 70s two-door coupe, dark slate.
  coupe70: {
    overriders: true, hoodTrim: true, slats: 6,
    length: 4.64, halfWidth: 0.93,
    frontX: 2.30, rearX: -2.32,
    axleFrontX: 1.36, axleRearX: -1.36,
    wheelR: 0.345, tireW: 0.27, trackHalf: 0.775,
    archR: 0.415, archCY: 0.35, archSegs: 6, archFlare: 0.042,
    sillY: 0.25, beltY: 0.88, hoodRearY: 0.875, hoodFrontY: 0.80, deckY: 0.905,
    roofY: 1.35, cowlX: 0.80, wsTopX: 0.10, roofRearX: -0.92, rearGlassBaseX: -1.50,
    doorFrontX: 0.72, doorRearX: -0.56,
    ghBaseHalf: 0.855, roofHalf: 0.70,
    panelT: 0.075, bevel: 0.022,
    bumperH: 0.15, bumperY: 0.29, bumperOut: 0.07,
    colors: {
      body: 0x34475b, trim: 0xe4e7ea, chrome: 0xc5cad0, glass: 0xa9c1d4,
      tire: 0x1c1e21, rim: 0xbfc4ca, rimDark: 0x6d737b, interior: 0x555b64,
      seat: 0x6a717a, dark: 0x16181b, grille: 0x22262b, chassis: 0x3b4047,
      spring: 0xe07b4f, tail: 0xc7272c, amber: 0xf08a1c, lamp: 0xf6f2df,
      engine: 0x55606b,
    },
  },
};
// Variants are just overrides — the geometry adapts.
PRESETS.muscle = { ...PRESETS.coupe70, roofY: 1.30, wsTopX: 0.0, roofRearX: -0.80, rearGlassBaseX: -1.62,
  hoodFrontY: 0.78, wheelR: 0.36, tireW: 0.31,
  colors: { ...PRESETS.coupe70.colors, body: 0x8e1f24 } };
PRESETS.sedanBlue = { ...PRESETS.coupe70, roofY: 1.40, roofRearX: -1.05, wsTopX: 0.16,
  colors: { ...PRESETS.coupe70.colors, body: 0x4d73a8 } };
PRESETS.sand = { ...PRESETS.coupe70, colors: { ...PRESETS.coupe70.colors, body: 0xc9b28a, trim: 0xf1ede4 } };

// Small retro hatchback (Mini-style proportions: wheels pushed to the corners,
// upright screen, contrast roof, black pillars "floating roof", bonnet stripes).
PRESETS.mini = {
  ...PRESETS.coupe70, style: 'hatch', drive: 'fwd', tailFrame: true, plateOn: 'panel', tips: [-0.055, 0.055], grilleStyle: 'bars', slats: 4, meshCell: 0.04, spotlights: true, chinH: 0.09, chinDark: true, fogs: false, hoodTrim: false,
  frontX: 1.74, rearX: -1.76, halfWidth: 0.86,
  axleFrontX: 1.22, axleRearX: -1.23,
  wheelR: 0.31, tireW: 0.22, trackHalf: 0.72,
  archR: 0.365, archCY: 0.305, archSegs: 6, archFlare: 0.05,
  sillY: 0.22, beltY: 0.86, hoodRearY: 0.85, hoodFrontY: 0.78, deckY: 0.88,
  roofY: 1.38, cowlX: 0.70, wsTopX: 0.22, roofRearX: -1.50, rearGlassBaseX: -1.69,
  doorFrontX: 0.62, doorRearX: -0.52,
  ghBaseHalf: 0.80, roofHalf: 0.68,
  bumperY: 0.25, bumperH: 0.14, bumperOut: 0.05,
  grilleInset: 0.37, slatInset: 0.40, headR: 0.115, headInset: 0.20, grilleChamfer: 0.06,
  hoodBulge: false, quarterLen: 0.55,
  colors: { ...PRESETS.coupe70.colors, body: 0x1f4a36, roof: 0x16181b, pillar: 0x16181b, flare: 0x1d1f22,
    bumper: 0xd2d6db, mirror: 0x16181b, stripe: 0xefefea, rim: 0xd4d7db },
};
// Full-size 70s pickup: tall cab, separate bed with ribbed floor, drop-down tailgate.
PRESETS.pickup = {
  ...PRESETS.coupe70, style: 'pickup', tips: [0.5], slats: 5, overriders: false, towHooks: true, chinH: 0.1, chinDark: true,
  frontX: 2.45, rearX: -2.62, halfWidth: 0.97,
  axleFrontX: 1.55, axleRearX: -1.62,
  wheelR: 0.39, tireW: 0.30, trackHalf: 0.80,
  archR: 0.47, archCY: 0.41, archSegs: 6, archFlare: 0.05,
  sillY: 0.36, beltY: 1.04, hoodRearY: 1.03, hoodFrontY: 0.99, deckY: 1.04,
  roofY: 1.66, cowlX: 0.84, wsTopX: 0.26, roofRearX: -0.56, rearGlassBaseX: -0.60,
  doorFrontX: 0.76, doorRearX: -0.40,
  ghBaseHalf: 0.92, roofHalf: 0.80,
  bumperY: 0.42, bumperH: 0.17, bumperOut: 0.08,
  headR: 0.1, headInset: 0.22, bedFloorY: 0.72,
  colors: { ...PRESETS.coupe70.colors, body: 0xa9432e, roof: 0xece8df, bumper: 0xc9ced4 },
};
// Full-size luxury SUV (modern Range Rover-style proportions, unbadged: 5.05 L x 2.0 W x 1.87 H, 3.0 wb).
// Slab sides suit it. Floating black roof, slim lamps, wide grille, clamshell bonnet, 4 doors, side vent.
PRESETS.suv = {
  ...PRESETS.coupe70, style: 'hatch', drive: 'awd', glassOpacity: 0.68, tailCells: [['tail', 0.72, 0.97], ['tailDark', 0.3, 0.7], ['tail', 0.2, 0.28], ['reverse', 0.04, 0.18]], tips: [-0.62, 0.62], grilleStyle: 'mesh', meshCell: 0.042, spotlights: false, overriders: false, hoodTrim: false,
  frontX: 2.50, rearX: -2.55, halfWidth: 1.0,
  axleFrontX: 1.50, axleRearX: -1.50,
  wheelR: 0.42, tireW: 0.31, trackHalf: 0.84,
  rimRatio: 0.72, whiteWall: false, rimStyle: 'spokes', spokes: 10,
  archR: 0.49, archCY: 0.44, archSegs: 9, archFlare: 0,
  sillY: 0.42, beltY: 1.23, hoodRearY: 1.22, hoodFrontY: 1.16, deckY: 1.27,
  roofY: 1.88, cowlX: 0.98, wsTopX: 0.20, roofRearX: -2.33, rearGlassBaseX: -2.47,
  doorFrontX: 0.88, doorRearX: -0.12, rearDoorX: -1.0,
  ghBaseHalf: 0.95, roofHalf: 0.86,
  panelT: 0.075, bevel: 0.03,
  bumperY: 0.40, bumperH: 0.42, bumperOut: 0.05, bumperIntake: true,
  headShape: 'slim', headW: 0.33, grilleInset: 0.43, slatInset: 0.46, grilleChamfer: 0.03,
  hoodBulge: false, markers: false, indicators: false, sideVent: true, tailBand: true,
  colors: { ...PRESETS.coupe70.colors, body: 0xe6e6e2, roof: 0x141518, pillar: 0x141518, mirror: 0x141518,
    flare: 0x2a2d31, bumper: 0xe6e6e2, grille: 0x1a1c1f, chrome: 0x7d8288, glass: 0x3e4a55,
    rim: 0x9aa0a6, rimDark: 0x2a2d31, tire: 0x17181b, interior: 0x5b4a3c, seat: 0xb8a58c },
};
// Performance luxury SUV (Range Rover Sport SV-style, unbadged: 4.95 L x 2.0 W x 1.80 H, 3.0 wb).
// Lower and faster than 'suv': roof drops to a raked tailgate, rising waist, 23" wheels,
// big bumper intakes, bonnet vents, quad tips + diffuser, bronze calipers, satin paint.
PRESETS.sportSV = {
  ...PRESETS.suv, tailLampH: 0.1, tailLampW: 0.44, tailWrap: 0.2, tailSig: 'bar', fogs: true, meshCell: 0.038, frontPlateY: 0.585,
  frontX: 2.33, rearX: -2.50, halfWidth: 1.0,
  axleFrontX: 1.50, axleRearX: -1.50,
  wheelR: 0.43, tireW: 0.32, trackHalf: 0.85, rimRatio: 0.8, spokes: 10,
  archR: 0.49, archCY: 0.44,
  sillY: 0.40, beltY: 1.13, hoodRearY: 1.13, hoodFrontY: 1.02, deckY: 1.20,
  roofY: 1.80, roofDrop: 0.08, roofSpoiler: 0.14, cowlX: 1.00, wsTopX: 0.16, roofRearX: -1.94, rearGlassBaseX: -2.28,
  doorFrontX: 0.88, doorRearX: -0.14, rearDoorX: -1.0,
  ghBaseHalf: 0.87, roofHalf: 0.77,
  bumperY: 0.30, bumperH: 0.42, bumperOut: 0.06, bumperIntake: false,
  intakes: true, diffuser: true, quadTips: true, hoodVents: true, skirt: 0.06, splitterLen: 0.12,
  headW: 0.24, headWrap: 0.17, headRise: 0.02, headH: 0.1, grilleInset: 0.53, slatInset: 0.56,
  // Curved shell (same loft as the spyder, closed glasshouse on top): rounded nose and tail in plan,
  // clamshell bonnet, rising waist, shoulder roll-over. Matched to a side photo of the real car.
  loft: {
    wMax: [[2.33, 0.80], [2.29, 0.89], [2.20, 0.95], [2.02, 0.985], [1.6, 1.0], [1.0, 0.99], [0, 0.975], [-1.0, 0.99], [-1.6, 1.0], [-2.10, 0.985], [-2.30, 0.96], [-2.42, 0.92], [-2.50, 0.85]],
    yShoulder: [[2.33, 0.98], [2.29, 1.04], [2.20, 1.085], [1.95, 1.11], [1.0, 1.13], [0.9, 1.135], [0, 1.15], [-1.0, 1.17], [-2.0, 1.20], [-2.30, 1.20], [-2.44, 1.185], [-2.50, 1.155]],
    yCentre: [[2.33, 0.995], [2.29, 1.05], [2.20, 1.095], [1.95, 1.12], [1.5, 1.13], [1.0, 1.14], [-2.2, 1.22], [-2.32, 1.215], [-2.44, 1.195], [-2.50, 1.165]],
    yWaist: [[2.33, 0.64], [2.12, 0.73], [1.5, 0.80], [0, 0.80], [-1.5, 0.84], [-2.3, 0.82], [-2.5, 0.76]],
    wInner: [[2.33, 0.62], [2.2, 0.74], [1.5, 0.84], [1.0, 0.86], [0.0, 0.86], [-2.3, 0.84], [-2.5, 0.70]],
    noseLen: 0.20, tailLen: 0.30, bottomNose: 0.27, bottomTail: 0.34, bottomNoseX: 2.0, // full-depth front bumper from the arch forward
  },
  colors: { ...PRESETS.suv.colors, body: 0x9a5536, bumper: 0x9a5536, roof: 0x121316, pillar: 0x121316, mirror: 0x121316,
    flare: 0x1c1e21, grille: 0x141518, rim: 0x6a6f76, rimDark: 0x1c1e21, caliper: 0xd8dde2,
    chrome: 0x6b7077, interior: 0x1e2024, seat: 0x8a5a3c },
};
// Mid-engine hybrid hypercar spyder (918-style proportions: 4.64 L x 1.94 W x 1.17 H, 2.73 wb).
// Open top, roll hoops + fairings, top-exit pipes, retractable wing, teardrop lamps, no grille.
PRESETS.spyder = {
  ...PRESETS.coupe70, style: 'spyder', engine: 'mid', tailLampH: 0.05, tailLampW: 0.42, overriders: false, hoodTrim: false, frontPlateY: 0.335,
  frontX: 2.30, rearX: -2.34, halfWidth: 0.97,
  axleFrontX: 1.37, axleRearX: -1.36,
  wheelR: 0.36, tireW: 0.30, trackHalf: 0.83,
  rimRatio: 0.74, whiteWall: false, rimStyle: 'spokes', spokes: 10,
  archR: 0.40, archCY: 0.36, archSegs: 9, archFlare: 0,
  sillY: 0.17, beltY: 0.82, hoodRearY: 0.80, hoodFrontY: 0.60, deckY: 0.88,
  roofY: 1.10, cowlX: 0.90, wsTopX: 0.34, roofRearX: -0.5, rearGlassBaseX: -0.95,
  doorFrontX: 0.66, doorRearX: -0.62, // v5: cockpit moved forward 0.32 (short bonnet, as in a top-front photo)
  ghBaseHalf: 0.86, roofHalf: 0.62, // screen narrows to ~72 % at the top (918 glass is a tall trapezoid)
  panelT: 0.07, bevel: 0.03,
  bumperY: 0.17, bumperH: 0.17, bumperOut: 0.04,
  grille: false, headShape: 'tear', headR: 0.085, headInset: 0.27,
  hoodHalf: 0.62, fenderCrown: 0.075, hoodBulge: false,
  intakes: true, intakeC: 0.40, intakeCH: 0.06, intakeSideH: 0.10, diffuser: true, wing: true, topPipes: true,
  markers: false, indicators: false, sideIntake: true, tailMesh: true, skirt: 0.1,
  wsBow: 0.22, wsBowTop: 0.05, wsBulge: 0.03, wsSag: 0.05, // straight header, base corners wrap far back (photo from above) // wrap-around windshield (918-style)
  // Lofted (curved) shell: tables of [x, value] read through a monotone cubic.
  loft: {
    wMax:   [[2.30, 0.74], [2.22, 0.86], [2.06, 0.935], [1.70, 0.985], [1.12, 0.985], [0.80, 0.94], [0.0, 0.905], [-0.62, 0.93], [-0.98, 0.985], [-1.76, 0.985], [-2.12, 0.94], [-2.34, 0.86]],
    yShoulder: [[2.30, 0.52], [2.18, 0.67], [1.95, 0.79], [1.55, 0.87], [1.15, 0.86], [0.85, 0.81], [0.0, 0.77], [-0.60, 0.80], [-1.0, 0.89], [-1.38, 0.95], [-1.80, 0.94], [-2.15, 0.90], [-2.34, 0.85]],
    yCentre: [[2.30, 0.43], [2.10, 0.50], [1.70, 0.565], [1.25, 0.64], [0.96, 0.73], [0.6, 0.79], [0.3, 0.80], [-0.66, 0.86], [-0.98, 0.885], [-1.5, 0.905], [-2.12, 0.885], [-2.34, 0.84]],
    yWaist: [[2.30, 0.29], [2.0, 0.36], [1.4, 0.47], [0.5, 0.50], [-0.6, 0.53], [-1.4, 0.58], [-2.34, 0.52]],
    wInner: [[2.30, 0.40], [2.0, 0.46], [1.4, 0.53], [0.67, 0.56], [0.66, 0.80], [-0.62, 0.80], [-0.63, 0.64], [-2.34, 0.60]],
    noseLen: 0.22, tailLen: 0.22, bottomNose: 0.13, bottomTail: 0.15,
  },
  colors: { ...PRESETS.coupe70.colors, body: 0xb9bec4, pillar: 0x1b1d21, flare: 0x1b1d21, bumper: 0xb9bec4,
    mirror: 0x1b1d21, glass: 0x6f8494, rim: 0xa3a9b0, rimDark: 0x24272b, tire: 0x17181b, caliper: 0xa6e01e,
    interior: 0x2c2f34, seat: 0x3b3f46, tail: 0xd0202a, chrome: 0x8d939a },
};
// ---- Five more icons (all unbadged: shape and colour carry the resemblance) ----
// BMW E30 M3-style: boxy 80s sports saloon, box flares in body colour, twin kidneys, quad lamps, boot spoiler.
PRESETS.e30 = {
  ...PRESETS.coupe70, style: 'notch', tailStyle: 'eighties', plateOn: 'panel', tips: [0.36, 0.45], overriders: false, chinH: 0.1, hoodTrim: true,
  frontX: 2.17, rearX: -2.19, halfWidth: 0.85,
  axleFrontX: 1.28, axleRearX: -1.28,
  wheelR: 0.31, tireW: 0.225, trackHalf: 0.72, rimRatio: 0.7, whiteWall: false, rimStyle: 'spokes', spokes: 10,
  archR: 0.36, archCY: 0.31, archSegs: 8, archFlare: 0.045,
  sillY: 0.25, beltY: 0.86, hoodRearY: 0.85, hoodFrontY: 0.76, deckY: 0.88,
  roofY: 1.36, cowlX: 0.80, wsTopX: 0.16, roofRearX: -0.78, rearGlassBaseX: -1.28,
  doorFrontX: 0.70, doorRearX: -0.40,
  ghBaseHalf: 0.79, roofHalf: 0.66,
  bumperY: 0.24, bumperH: 0.16, bumperOut: 0.06,
  grille: 'kidney', headShape: 'quad', headR: 0.072, headInset: 0.1,
  hoodBulge: false, bootSpoiler: true, markers: false,
  colors: { ...PRESETS.coupe70.colors, body: 0xedede8, flare: 0xedede8, bumper: 0x2b2d31, pillar: 0x18191c, mirror: 0x18191c,
    rim: 0xc5c9cd, rimDark: 0x2a2c30, chrome: 0x9aa0a6, grille: 0x141518, interior: 0x2a2c30, seat: 0x3c3f46, glass: 0x9fb4c2 },
};
// Mercedes G-Class-style: upright box, flat glass, black flares, round lamps, wing-top indicators, spare wheel, rub strip.
PRESETS.gclass = {
  ...PRESETS.coupe70, style: 'hatch', drive: 'awd', glassOpacity: 0.68, tailCells: [['tail', 0.34, 0.97], ['amber', 0.19, 0.32], ['reverse', 0.04, 0.17]], tips: [-0.6], grilleStyle: 'bars', slats: 3, lampRing: true, chinH: 0.08, chinDark: true, overriders: false, hoodTrim: false,
  frontX: 2.30, rearX: -2.30, halfWidth: 0.95,
  axleFrontX: 1.45, axleRearX: -1.45,
  wheelR: 0.41, tireW: 0.29, trackHalf: 0.80, rimRatio: 0.68, whiteWall: false, rimStyle: 'spokes', spokes: 10,
  archR: 0.48, archCY: 0.43, archSegs: 6, archFlare: 0.07,
  sillY: 0.50, beltY: 1.30, hoodRearY: 1.29, hoodFrontY: 1.22, deckY: 1.30,
  roofY: 1.96, cowlX: 0.98, wsTopX: 0.80, roofRearX: -2.22, rearGlassBaseX: -2.26,
  doorFrontX: 0.90, doorRearX: -0.18, rearDoorX: -1.0,
  ghBaseHalf: 0.90, roofHalf: 0.87,
  bumperY: 0.44, bumperH: 0.24, bumperOut: 0.09,
  grilleInset: 0.33, slatInset: 0.36, grilleChamfer: 0.01, headR: 0.11, headInset: 0.17, hoodHalf: 0.74,
  hoodBulge: false, markers: false, indicators: false, fenderIndicators: true, spareWheel: true, rubStrip: 1.0,
  colors: { ...PRESETS.coupe70.colors, body: 0xa9aeb2, flare: 0x1b1c1f, bumper: 0x1b1c1f, pillar: 0x1b1c1f, mirror: 0x1b1c1f,
    grille: 0x16171a, chrome: 0xb5bbc1, rim: 0xb0b6bc, rimDark: 0x232528, glass: 0x33404b, interior: 0x2a2421, seat: 0x6b4430 },
};
// Tesla Model 3-style: smooth fastback saloon, no grille, slim lamps, glass roof, low intake (curved body).
PRESETS.model3 = {
  ...PRESETS.coupe70, style: 'notch', drive: 'awd', ev: true, tailLampH: 0.13, tailLampW: 0.34, tailWrap: 0.3, tailSig: 'c', overriders: false, hoodTrim: false, mouthH: 0.09, pocketH: 0.17, fogs: false, frontPlateY: 0.42,
  frontX: 2.36, rearX: -2.36, halfWidth: 0.925,
  axleFrontX: 1.42, axleRearX: -1.455,
  wheelR: 0.335, tireW: 0.235, trackHalf: 0.80, rimRatio: 0.74, whiteWall: false, rimStyle: 'spokes', spokes: 10,
  archR: 0.385, archCY: 0.33, archSegs: 9, archFlare: 0,
  sillY: 0.26, beltY: 0.95, hoodRearY: 0.93, hoodFrontY: 0.80, deckY: 0.98,
  roofY: 1.43, roofDrop: 0.04, cowlX: 0.95, wsTopX: -0.05, roofRearX: -0.75, rearGlassBaseX: -1.62,
  doorFrontX: 0.84, doorRearX: -0.20, rearDoorX: -1.05, quarterLen: 0.14,
  ghBaseHalf: 0.80, roofHalf: 0.66,
  bumperY: 0.20, bumperH: 0.30, bumperOut: 0.03,
  grille: false, headShape: 'slim', headW: 0.26, headWrap: 0.34, headH: 0.10, headRise: 0.06, lowIntake: true,
  hoodBulge: false, markers: false, indicators: false,
  autoLoft: { noseLen: 0.34, tailLen: 0.3, noseW: 0.78, tailW: 0.84, noseDrop: 0.12, tailDrop: 0.06, crown: -0.01 },
  colors: { ...PRESETS.coupe70.colors, body: 0xa3141c, roof: 0x55687a, pillar: 0x131417, mirror: 0xa3141c, bumper: 0xa3141c,
    rim: 0x5a5f66, rimDark: 0x1c1e21, glass: 0x6f8494, chrome: 0x2a2d31, interior: 0x15161a, seat: 0xe8e8e4, tail: 0xd01822 },
};
// Ford Focus-style (current hatch, ST-ish): curved hatch, slim swept lamps, grille + low intake, roof spoiler.
PRESETS.focus = {
  ...PRESETS.coupe70, style: 'hatch', drive: 'fwd', glassOpacity: 0.68, tailLampH: 0.15, tailLampW: 0.26, tailWrap: 0.34, tailSig: 'c', tips: [-0.42, 0.42], overriders: false, hoodTrim: false, grilleStyle: 'mesh', meshCell: 0.034, mouthH: 0.1, pocketH: 0.16,
  frontX: 2.20, rearX: -2.18, halfWidth: 0.91,
  axleFrontX: 1.38, axleRearX: -1.32,
  wheelR: 0.33, tireW: 0.235, trackHalf: 0.79, rimRatio: 0.74, whiteWall: false, rimStyle: 'spokes', spokes: 10,
  archR: 0.38, archCY: 0.325, archSegs: 9, archFlare: 0,
  sillY: 0.28, beltY: 0.97, hoodRearY: 0.95, hoodFrontY: 0.84, deckY: 1.00,
  roofY: 1.47, roofDrop: 0.07, roofSpoiler: 0.12, cowlX: 0.92, wsTopX: 0.02, roofRearX: -1.52, rearGlassBaseX: -2.02, quarterLen: 0.3,
  doorFrontX: 0.84, doorRearX: -0.22, rearDoorX: -1.0,
  ghBaseHalf: 0.80, roofHalf: 0.68,
  bumperY: 0.22, bumperH: 0.30, bumperOut: 0.04,
  grilleInset: 0.55, slatInset: 0.58, grilleChamfer: 0.06, grilleDrop: 0.08, headShape: 'slim', headW: 0.24, headWrap: 0.34, headH: 0.12, headRise: 0.05, lowIntake: true,
  hoodBulge: false, markers: false, indicators: false,
  autoLoft: { noseLen: 0.3, tailLen: 0.26, noseW: 0.8, tailW: 0.86, noseDrop: 0.09, tailDrop: 0.08 },
  colors: { ...PRESETS.coupe70.colors, body: 0x1d4f91, pillar: 0x141518, mirror: 0x141518, bumper: 0x1d4f91, grille: 0x121315,
    chrome: 0x2d3035, rim: 0x3a3e44, rimDark: 0x1c1e21, caliper: 0xc8202a, glass: 0x2e3a45, interior: 0x1c1d21, seat: 0x2c2e33 },
};
// Kia Sportage-style (current): compact SUV, full-width black grille, boomerang lights, black arch cladding, black roof.
PRESETS.sportage = {
  ...PRESETS.coupe70, style: 'hatch', drive: 'awd', glassOpacity: 0.68, tailLampH: 0.13, tailLampW: 0.28, tailWrap: 0.28, tailBar: true, valanceH: 0.16, overriders: false, hoodTrim: false, grilleStyle: 'mesh', meshCell: 0.05, mouthH: 0.12, pocketH: 0.18, skidPlate: true,
  frontX: 2.24, rearX: -2.27, halfWidth: 0.93,
  axleFrontX: 1.37, axleRearX: -1.38,
  wheelR: 0.37, tireW: 0.25, trackHalf: 0.80, rimRatio: 0.72, whiteWall: false, rimStyle: 'spokes', spokes: 10,
  archR: 0.43, archCY: 0.38, archSegs: 9, archFlare: 0.06,
  sillY: 0.38, beltY: 1.10, hoodRearY: 1.08, hoodFrontY: 0.98, deckY: 1.13,
  roofY: 1.64, roofDrop: 0.07, roofSpoiler: 0.13, cowlX: 0.90, wsTopX: 0.05, roofRearX: -1.68, rearGlassBaseX: -2.10, quarterLen: 0.36,
  doorFrontX: 0.82, doorRearX: -0.20, rearDoorX: -0.98,
  ghBaseHalf: 0.83, roofHalf: 0.72,
  bumperY: 0.30, bumperH: 0.34, bumperOut: 0.04,
  grilleInset: 0.40, slatInset: 0.43, grilleChamfer: 0.03, headShape: 'boomerang', headW: 0.26, lowIntake: true, skirt: 0.08,
  hoodBulge: false, markers: false, indicators: false,
  autoLoft: { noseLen: 0.28, tailLen: 0.26, noseW: 0.84, tailW: 0.86, noseDrop: 0.06, tailDrop: 0.07 },
  colors: { ...PRESETS.coupe70.colors, body: 0x55624f, roof: 0x141518, pillar: 0x141518, mirror: 0x141518, bumper: 0x55624f,
    flare: 0x1b1c1f, grille: 0x111214, chrome: 0x3a3d42, rim: 0x8f959b, rimDark: 0x232528, glass: 0x2f3a44, interior: 0x1d1e22, seat: 0x3a3c42 },
};

// ---------------------------------------------------------------- helpers
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => Math.max(0, Math.min(1, t));

function makeMats(c, glassOpacity = 0.4) {
  const glassCol = new THREE.Color(c.glass); if (glassOpacity < 1) glassCol.multiplyScalar(0.5); // tint, not milk
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.08, flatShading: true, ...o });
  // car paint: base coat + clear coat, so it picks up the studio soft boxes / sky (scene.environment)
  const paint = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, metalness: 0.1, clearcoat: 0.7, clearcoatRoughness: 0.18, flatShading: true, ...o });
  return {
    body: paint(c.body),
    trim: std(c.trim, { roughness: 0.5 }),
    chrome: std(c.chrome, { roughness: 0.3, metalness: 0.6 }),
    glass: std(glassCol, { roughness: 0.06, metalness: 0.25, transparent: glassOpacity < 1, opacity: glassOpacity, depthWrite: glassOpacity >= 1, envMapIntensity: 1.5 }),
    tire: std(c.tire, { roughness: 0.9 }),
    rim: std(c.rim, { roughness: 0.4, metalness: 0.35 }),
    rimDark: std(c.rimDark),
    interior: std(c.interior, { roughness: 0.85 }),
    seat: std(c.seat, { roughness: 0.9 }),
    dark: std(c.dark, { roughness: 0.9 }),
    grille: std(c.grille, { roughness: 0.7 }),
    chassis: std(c.chassis, { roughness: 0.75, metalness: 0.2 }),
    spring: std(c.spring, { roughness: 0.5, metalness: 0.3 }),
    engine: std(c.engine, { roughness: 0.6, metalness: 0.3 }),
    tail: std(c.tail, { emissive: c.tail, emissiveIntensity: 0.25 }),
    tailDark: std(new THREE.Color(c.tail).multiplyScalar(0.42), { roughness: 0.15, envMapIntensity: 1.3 }), // unlit smoked lens around the LED lines
    reverse: std(0xe9ecef, { roughness: 0.15, emissive: 0xffffff, emissiveIntensity: 0.08 }),
    plate: std(0xdfe1dc, { roughness: 0.5 }),
    reflector: std(0xb9c0c8, { roughness: 0.22, metalness: 0.75 }),
    lampSmoke: std(0x2c3138, { roughness: 0.08, metalness: 0.2, envMapIntensity: 1.4 }), // unlit part of a modern headlamp
    meshBar: std(0x4a4f56, { roughness: 0.35, metalness: 0.5, side: THREE.DoubleSide }),
    skid: std(0xa4a9af, { roughness: 0.4, metalness: 0.35 }),
    amber: std(c.amber, { emissive: c.amber, emissiveIntensity: 0.25 }),
    lamp: std(c.lamp, { emissive: c.lamp, emissiveIntensity: 0.35, roughness: 0.2 }),
    // optional accents – default to body/trim so older presets are unchanged
    roof: paint(c.roof ?? c.body, c.roof ? { clearcoat: 0.45 } : {}),
    pillar: std(c.pillar ?? c.body, { roughness: 0.45, metalness: 0.15 }),
    flare: std(c.flare ?? c.trim, { roughness: 0.55 }),
    bumper: std(c.bumper ?? c.trim, { roughness: 0.45, metalness: c.bumper ? 0.4 : 0.08 }),
    mirror: std(c.mirror ?? c.chrome, { roughness: 0.35, metalness: 0.4 }),
    stripe: std(c.stripe ?? c.trim, { roughness: 0.5 }),
    caliper: std(c.caliper ?? c.rimDark, { roughness: 0.4, emissive: c.caliper ?? 0, emissiveIntensity: c.caliper ? 0.12 : 0 }),
    disc: std(0x5d6168, { roughness: 0.35, metalness: 0.6 }),
  };
}

function mesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  if (name) m.name = name;
  return m;
}
// Convex hull of points -> instant low-poly solid. The workhorse.
function hull(pts, mat, name) {
  return mesh(new ConvexGeometry(pts.map((p) => (p.isVector3 ? p : V(...p)))), mat, name);
}
// Box with every corner cut by c (24 pts -> chamfered box). Reads "low-poly but crafted".
function cbox(x0, x1, y0, y1, z0, z1, c, mat, name) {
  const pts = [];
  for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) {
    const sx = x === x0 ? 1 : -1, sy = y === y0 ? 1 : -1, sz = z === z0 ? 1 : -1;
    pts.push(V(x + sx * c, y, z), V(x, y + sy * c, z), V(x, y, z + sz * c));
  }
  return hull(pts, mat, name);
}
// Thin raised strip along the body side between two (x,y) points – shoulder crease / trim line.
function crease(x0, y0, x1, y1, side, zOut, mat, h = 0.018, out = 0.012) {
  const zi = side * (zOut - 0.02), zo = side * (zOut + out);
  return hull([[x0, y0 - h / 2, zi], [x0, y0 + h / 2, zi], [x1, y1 - h / 2, zi], [x1, y1 + h / 2, zi],
    [x0 + Math.sign(x1 - x0) * 0.01, y0 - h / 2 + 0.004, zo], [x0 + Math.sign(x1 - x0) * 0.01, y0 + h / 2 - 0.004, zo],
    [x1 - Math.sign(x1 - x0) * 0.01, y1 - h / 2 + 0.004, zo], [x1 - Math.sign(x1 - x0) * 0.01, y1 + h / 2 - 0.004, zo]], mat, 'crease');
}
// Prism along X whose YZ section is a rectangle with corners cut by c (c may exceed the depth –
// unlike cbox, whose chamfer must stay < every box dimension or the hull bulges).
function octPrism(x0, x1, y0, y1, z0, z1, c, mat, name) {
  const sec = [[y0 + c, z0], [y0, z0 + c], [y0, z1 - c], [y0 + c, z1], [y1 - c, z1], [y1, z1 - c], [y1, z0 + c], [y1 - c, z0]];
  const pts = [];
  for (const x of [x0, x1]) for (const [y, z] of sec) pts.push(V(x, y, z));
  return hull(pts, mat, name);
}
// Side-profile polygon (XY) extruded across Z with a 1-segment bevel (chamfer).
function sideExtrude(profile, zIn, zOut, bevel, mat, name) {
  const shape = new THREE.Shape(profile.map(([x, y]) => new THREE.Vector2(x, y)));
  const depth = Math.max(0.001, Math.abs(zOut - zIn) - 2 * bevel);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1 });
  g.translate(0, 0, Math.min(zIn, zOut) + bevel);
  return mesh(g, mat, name);
}
// Top-view polygon (x,z) extruded along Y.
function topExtrude(poly, y0, y1, bevel, mat, name) {
  const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  const depth = Math.max(0.001, y1 - y0 - 2 * bevel);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0 + bevel, 0);
  return mesh(g, mat, name);
}
// Flat polygon lying on a (possibly tilted) side plane: z = zOf(y).
function sidePlanePoly(pts, zOf, mat, name) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, zOf(p.getY(i)));
  g.computeVertexNormals();
  const m = mesh(g, mat, name);
  m.material = mat; m.castShadow = false;
  return m;
}
// Quad from 4 3D points (both sides rendered via material clone w/ DoubleSide).
function quad(a, b, c, d, mat, name) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  g.computeVertexNormals();
  return mesh(g, mat, name);
}
// Diamond mesh (grille, intake) in the plane x = const, as one flat mesh facing +X or -X. c trims the corners.
function lattice(x, y0, y1, z0, z1, cell, w, mat, name, c = 0, dir = 1) {
  const pos = [], k = 0.62, put = (a, b) => { // a, b = [z, y]; k = slope of the diagonals
    const dz = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dz, dy); if (L < 0.012) return;
    const nz = -dy / L * w / 2, ny = dz / L * w / 2, P = [[a[0] + nz, a[1] + ny], [a[0] - nz, a[1] - ny], [b[0] - nz, b[1] - ny], [b[0] + nz, b[1] + ny]];
    for (const i of dir > 0 === dz > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) pos.push(x, P[i][1], P[i][0]);
  };
  const inset = (z) => c * Math.max(0, 1 - Math.min(z - z0, z1 - z) / Math.max(c, 1e-6)); // chamfered corners
  for (const sg of [1, -1]) for (let o = z0 - (y1 - y0) / k; o < z1 + (y1 - y0) / k; o += cell) {
    let seg = null, n = 60; // walk the diagonal and keep the run that lies inside the outline
    for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n), z = o + sg * (y - (sg > 0 ? y0 : y1)) / k * 1; const ok = z >= z0 && z <= z1 && y >= y0 + inset(z) && y <= y1 - inset(z); if (ok) { seg ??= [[z, y], null]; seg[1] = [z, y]; } else if (seg?.[1]) { put(...seg); seg = null; } }
    if (seg?.[1]) put(...seg);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const m = mesh(g, mat, name); m.castShadow = false; return m;
}
function cyl(rT, rB, h, seg, mat, name) { return mesh(new THREE.CylinderGeometry(rT, rB, h, seg), mat, name); }
// Cylinder spanning two points – no rotation maths to get wrong.
function rod(a, b, r, seg, mat, name) {
  const A = V(...a), Bv = V(...b), d = Bv.clone().sub(A);
  const m = cyl(r, r, d.length(), seg, mat, name);
  m.position.copy(A).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}


// ---------------------------------------------------------------- loft (curved bodies)
// Monotone cubic through [[x, v], ...] (no overshoot, so a sharp step in a table stays a step).
export function tabFn(tab) {
  const t = [...tab].sort((a, b) => a[0] - b[0]), n = t.length;
  const d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((t[i + 1][1] - t[i][1]) / (t[i + 1][0] - t[i][0]));
  for (let i = 0; i < n; i++) {
    if (i === 0) m.push(d[0] ?? 0); else if (i === n - 1) m.push(d[n - 2]);
    else m.push(d[i - 1] * d[i] <= 0 ? 0 : Math.sign(d[i]) * Math.min((Math.abs(d[i - 1]) + Math.abs(d[i])) / 2, 3 * Math.abs(d[i - 1]), 3 * Math.abs(d[i])));
  }
  return (x) => {
    if (x <= t[0][0]) return t[0][1];
    if (x >= t[n - 1][0]) return t[n - 1][1];
    let i = 0; while (x > t[i + 1][0]) i++;
    const h = t[i + 1][0] - t[i][0], u = (x - t[i][0]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * t[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * t[i + 1][1] + (u3 - u2) * h * m[i + 1];
  };
}
// Loft tables from a spec's basic planes: the quick way to give ANY modern car a curved body.
// opts: noseLen/tailLen (rounded ends), noseW/tailW (plan width at the tips, × halfWidth),
// noseDrop/tailDrop (how far the tips fall below hood/deck), crown (hood centre above the fenders; < 0 = fender humps), waistW.
export function autoLoft(S, o = {}) {
  const W = S.halfWidth, f = S.frontX, r = S.rearX, nl = o.noseLen ?? 0.28, tl = o.tailLen ?? 0.28;
  const nW = o.noseW ?? 0.8, tW = o.tailW ?? 0.82, nd = o.noseDrop ?? 0.07, td = o.tailDrop ?? 0.07, cr = o.crown ?? 0.012;
  const hF = S.hoodFrontY, hR = S.hoodRearY, bY = S.beltY, dY = S.deckY, gx = S.rearGlassBaseX, cx = S.cowlX;
  const uniq = (t) => { const o2 = [...t].sort((a, b) => b[0] - a[0]), out = []; for (const p of o2) if (!out.length || out[out.length - 1][0] - p[0] > 0.02) out.push(p); return out; };
  const k = (a, w) => W * (a + (1 - a) * w);
  const yS = uniq([[f, hF - nd], [f - nl * 0.35, hF - nd * 0.3], [f - nl, hF], [cx, hR], [0, bY], [gx, dY], [r + tl, dY], [r + tl * 0.35, dY - td * 0.3], [r, dY - td]]);
  return {
    wMax: uniq([[f, W * nW], [f - nl * 0.2, k(nW, 0.55)], [f - nl * 0.55, k(nW, 0.85)], [f - nl * 1.3, W], [0, W * (o.waistW ?? 0.985)], [r + tl * 1.3, W], [r + tl * 0.55, k(tW, 0.85)], [r + tl * 0.2, k(tW, 0.55)], [r, W * tW]]),
    yShoulder: yS,
    yCentre: yS.map(([x, v]) => [x, v + cr]),
    yWaist: uniq([[f, lerp(S.bumperY, hF - nd, 0.45)], [S.axleFrontX, lerp(S.sillY, hF, 0.55)], [0, lerp(S.sillY, bY, 0.58)], [S.axleRearX, lerp(S.sillY, dY, 0.58)], [r, lerp(S.bumperY, dY - td, 0.5)]]),
    wInner: uniq([[f, W * (nW - 0.2)], [f - nl, W * 0.8], [cx, S.ghBaseHalf - 0.01], [gx, S.ghBaseHalf - 0.01], [r + tl, W * 0.8], [r, W * (tW - 0.2)]]),
    noseLen: nl, tailLen: tl, bottomNose: S.bumperY, bottomTail: S.bumperY + 0.03, tipScale: o.tipScale ?? 0.86, tipLen: o.tipLen ?? 0.07,
  };
}
// Skin between cross-sections. prof(x) -> [[z, y], ...] half-section (outer side first, centreline last).
// Uses profile points i0..i1, on each side in `sides` (+1 right, -1 left). Rendered double-sided.
// Catmull-Rom refinement of a section: SUB points per control segment, so smooth normals do not
// zig-zag across long thin triangles (control index j becomes j * SUB).
const SUB = 3;
function refineProf(P) {
  const out = [], n = P.length;
  for (let j = 0; j < n - 1; j++) {
    const p0 = P[Math.max(0, j - 1)], p1 = P[j], p2 = P[j + 1], p3 = P[Math.min(n - 1, j + 2)];
    for (let k = 0; k < SUB; k++) {
      const t = k / SUB, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
    }
  }
  out.push([...P[n - 1]]);
  return out;
}
// clip = [yLo, yHi]: clamp the refined section in y (splits a tail into a bumper and a tailgate along one line).
const clipProf = (P, clip) => clip ? P.map(([z, y]) => [z, Math.min(clip[1], Math.max(clip[0], y))]) : P;
// prof0 is the UNCUT section; archAt(x) (optional) gives the wheel-arch height there. The arch is a real cut
// through the finished surface, and the normals are those of the uncut surface: no ripples above the wheels.
function loftGeo(xs, prof0, i0, i1, sides, clip, archAt) {
  const raw = (x) => refineProf(prof0(x)), H = 0.003;
  i0 *= SUB; i1 *= SUB;
  const rows = xs.map((x, k) => {
    const P = raw(x), F = raw(x + (k === xs.length - 1 ? 0 : H)), K = raw(x - (k === 0 ? 0 : H)), n = P.length;
    let pts = P.map(([z, y], j) => {
      const j0 = Math.max(0, j - 1), j1 = Math.min(n - 1, j + 1);
      const tz = P[j1][0] - P[j0][0], ty = P[j1][1] - P[j0][1];
      const d = (c) => { const f = (F[j][c] - P[j][c]) / H, q = (P[j][c] - K[j][c]) / H; if (k === 0) return f; if (k === xs.length - 1) return q; return Math.abs(f) > 6 || Math.abs(q) > 6 ? (Math.abs(f) < Math.abs(q) ? f : q) : (f + q) / 2; };
      const dz = d(0), dy = d(1);
      // tangents A = (1, dy, dz) along x and B = (0, ty, tz) up the section; the outward normal is B x A
      const N = [ty * dz - tz * dy, tz, -ty], L = Math.hypot(...N) || 1;
      return [z, y, -N[0] / L, -N[1] / L, -N[2] / L];
    });
    const cutAt = (y0, keepAbove) => {
      let j = 0; while (j < n - 1 && pts[j + 1][1] < y0) j++;
      if (keepAbove) { if (pts[0][1] >= y0) return; } else return;
      const a = pts[j], b = pts[Math.min(n - 1, j + 1)], t = clamp01((y0 - a[1]) / Math.max(1e-6, b[1] - a[1])), c = a.map((v, i) => lerp(v, b[i], t));
      for (let i = 0; i <= j; i++) pts[i] = c;
    };
    const arch = archAt && archAt(x);
    if (arch != null) cutAt(arch, true);
    if (clip) pts = pts.map(([z, y, ...N]) => [z, Math.min(clip[1], Math.max(clip[0], y)), ...N]);
    return pts;
  });
  const pos = [], nor = [], idx = [], m = i1 - i0 + 1;
  for (const sd of sides) {
    const base = pos.length / 3;
    rows.forEach((r, k) => { for (let j = i0; j <= i1; j++) { const p = r[j]; pos.push(xs[k], p[1], sd * p[0]); nor.push(p[2], p[3], sd * p[4]); } });
    for (let k = 0; k < xs.length - 1; k++) for (let j = 0; j < m - 1; j++) {
      const a = base + k * m + j, b = a + 1, e = a + m, c = e + 1;
      if (sd > 0) idx.push(a, c, b, a, e, c); else idx.push(a, b, c, a, c, e); // front faces point outward
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
// Flat end cap closing a full (mirrored) section at x.
function loftCap(x, P0, dir = 1, clip) {
  const P = clipProf(refineProf(P0), clip).filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-4);
  const outline = [...P.map(([z, y]) => [z, y]), ...[...P].reverse().map(([z, y]) => [-z, y])];
  const g = new THREE.ShapeGeometry(new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(z, y))));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getX(i), y = p.getY(i); p.setXYZ(i, x, y, z); }
  const idx = g.index.array; // (z,y,0)->(x,y,z) mirrors the winding; face +x for dir 1
  if (dir > 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  g.computeVertexNormals();
  return g;
}

// Polygonal wheel arch: returns points walking the bottom edge in `dir` (+1 = toward +X).
function archPts(S, cx, dir) {
  const pts = [];
  for (let i = 0; i <= S.archSegs; i++) {
    const t = i / S.archSegs;
    const a = dir > 0 ? Math.PI * (1 - t) : Math.PI * t;
    pts.push([cx + S.archR * Math.cos(a), S.archCY + S.archR * Math.sin(a)]);
  }
  return [[dir > 0 ? cx - S.archR : cx + S.archR, S.sillY], ...pts, [dir > 0 ? cx + S.archR : cx - S.archR, S.sillY]];
}

// ---------------------------------------------------------------- builder
export function createVehicle(presetOrSpec = 'coupe70', overrides = {}) {
  const base = typeof presetOrSpec === 'string' ? PRESETS[presetOrSpec] : presetOrSpec;
  const S = { ...base, ...overrides, colors: { ...base.colors, ...(overrides.colors || {}) } };
  S.style = S.style || 'notch';          // 'notch' (trunk) | 'hatch' (tailgate w/ glass) | 'pickup' (cab + bed)
  S.grilleInset ??= 0.12; S.slatInset ??= 0.33; S.headR ??= 0.095; S.headInset ??= 0.21; S.grilleChamfer ??= 0.01;
  S.hoodBulge ??= true; S.drive ??= 'rwd';
  // 'spyder' extras (all optional on other styles too)
  S.grille ??= true; S.headShape ??= 'round'; S.engine ??= 'front'; S.rimRatio ??= 0.6; S.whiteWall ??= true;
  S.rimStyle ??= 'dish'; S.spokes ??= 10; S.fenderCrown ??= 0; S.wing ??= false; S.intakes ??= false; S.diffuser ??= false; S.topPipes ??= false;
  if (S.autoLoft && !S.loft) S.loft = autoLoft(S, S.autoLoft); // curved body from the basic planes
  S.markers ??= true; S.indicators ??= true; S.sideIntake ??= false; S.tailMesh ??= false; S.skirt ??= 0;
  S.glassOpacity ??= 0.4;                // 1 = opaque; dark privacy glass reads best around 0.7
  const M = makeMats(S.colors, S.glassOpacity);
  const isNotch = S.style === 'notch', isHatch = S.style === 'hatch', isPickup = S.style === 'pickup', isSpyder = S.style === 'spyder';
  const hasLid = isNotch || isSpyder; // rear lid hinged at its front edge (trunk lid / engine cover)
  const W = S.halfWidth, T = S.panelT, B = S.bevel;
  const roofAt = (x) => S.roofY - (S.roofDrop ?? 0) * clamp01((S.wsTopX - x) / (S.wsTopX - S.roofRearX)); // roof can fall toward the rear
  const roofR = roofAt(S.roofRearX);
  const ghHalf = (y) => lerp(S.ghBaseHalf, S.roofHalf, clamp01((y - S.beltY) / (S.roofY - S.beltY)));
  const aLineX = (y) => lerp(S.cowlX, S.wsTopX, (y - S.beltY) / (S.roofY - S.beltY)); // windshield/A-pillar front edge

  // Free side space between the nose/tail and the outer edge of each arch flare.
  // Anything that wraps onto the sides (bumper ends, markers, lamps) must fit in here,
  // or it pokes into the fender on short-overhang cars (Mini).
  const archOuterF = S.axleFrontX + S.archR + S.archFlare + 0.03;
  const archOuterR = S.axleRearX - S.archR - S.archFlare - 0.03;
  const roomF = S.frontX - archOuterF, roomR = archOuterR - S.rearX;
  // Top edge of the rear quarter panels (belt at the door -> deck at the tail).
  const qTopX0 = S.doorRearX - 0.008, qTopX1 = S.rearX + 0.04;
  const quarterTopY = (x) => lerp(S.beltY, S.deckY, clamp01((x - qTopX0) / (qTopX1 - qTopX0)));
  const hoodHalf = S.hoodHalf ?? (W - T - 0.006);
  const hoodX0 = S.cowlX + 0.065, hoodX1 = S.frontX - 0.015;
  const hoodLine = (x) => lerp(S.hoodRearY, S.hoodFrontY, (x - hoodX0) / (hoodX1 - hoodX0));

  // ============ Lofted shell (curved bodies, S.loft) ============
  // Cross-section at x, outer bottom -> centreline: 0 bottom edge (follows the arches), 1 waist (widest),
  // 2 lower shoulder, 3 shoulder crown, 4 crown round-over, 5 inner edge (hood/deck/cockpit), 6-7 centre.
  // Panels take index ranges: sides 0..5, hood / deck / lid 5..7, nose / tail 0..7 + a cap.
  const LO = S.loft ? (() => {
    const L = S.loft;
    const wMax = tabFn(L.wMax), yS = tabFn(L.yShoulder), yC = tabFn(L.yCentre), yW = tabFn(L.yWaist), wI = tabFn(L.wInner);
    const noseX = S.frontX - L.noseLen, tailX = S.rearX + L.tailLen;
    const archAt = (x) => { for (const a of [S.axleFrontX, S.axleRearX]) { const dx = x - a; if (Math.abs(dx) < S.archR) return S.archCY + Math.sqrt(S.archR * S.archR - dx * dx); } return null; };
    const cache = new Map(), ribbonMats = {};
    const prof = (x) => {
      const key = x.toFixed(5); if (cache.has(key)) return cache.get(key);
      const wm = wMax(x), ys = yS(x), yc = yC(x);
      const cock = isSpyder ? x < S.doorFrontX && x > S.doorRearX : x < S.cowlX + 0.06 && x > S.rearGlassBaseX; // no centre panel here (cockpit / glasshouse)
      const bnx = Math.min(noseX, L.bottomNoseX ?? noseX); // the bumper's lower edge can start dropping before the nose tip
      const yBot = (x > bnx ? lerp(S.sillY, L.bottomNose, ((x - bnx) / (S.frontX - bnx)) ** 0.7) : x < tailX ? lerp(S.sillY, L.bottomTail, (tailX - x) / L.tailLen) : S.sillY);
      const P = [[wm - 0.06, yBot]];
      P.push([wm, Math.max(yW(x), yBot + 0.012)]);
      P.push([wm - 0.022, Math.max(ys - 0.10, P[1][1] + 0.012)]);
      P.push([wm - 0.065, Math.max(ys, P[2][1] + 0.01)]);
      const wi = wI(x), yi = cock ? P[3][1] - 0.03 : lerp(yc, P[3][1], 0.5);
      P.push([lerp(wi, wm - 0.065, 0.45), lerp(yi, P[3][1], 0.75)]);
      P.push([wi, yi]);
      P.push([wi * 0.5, yc + 0.004], [0, yc + 0.008]);
      if (L.tipScale && L.tipScale < 1) { // round the very ends: the last few cm shrink toward the section centre
        const tip = L.tipLen ?? 0.07, u = Math.max(0, (x - (S.frontX - tip)) / tip, ((S.rearX + tip) - x) / tip);
        if (u > 0) { const sc = lerp(1, L.tipScale, Math.min(1, u) ** 1.5), ym = (P[0][1] + P[7][1]) / 2; for (const p of P) { p[0] *= sc; p[1] = ym + (p[1] - ym) * sc; } }
      }
      cache.set(key, P); return P;
    };
    // stations: even grid + dense samples around each arch (+ both sides of each arch edge)
    const grid = [];
    for (let x = S.rearX; x <= S.frontX + 1e-6; x += 0.06) grid.push(x);
    for (const a of [S.axleFrontX, S.axleRearX]) {
      for (let i = 1; i < 18; i++) grid.push(a + S.archR * Math.cos(Math.PI * i / 18));
      for (const e of [-1, 1]) grid.push(a + e * (S.archR - 0.0008), a + e * (S.archR + 0.0008));
    }
    grid.sort((a, b) => a - b);
    const xsIn = (a, b) => [a, ...grid.filter((x) => x > a + 0.004 && x < b - 0.004), b];
    // smooth-shaded, double-sided paint for the shell (other body parts stay faceted)
    const skinMat = M.body.clone(); skinMat.flatShading = false; skinMat.side = THREE.DoubleSide; skinMat.shadowSide = THREE.BackSide;
    M.skin = skinMat;
    // skins cast shadows but do not receive them: thin smooth shells otherwise show fine stripes (shadow acne)
    const skin = (a, b, i0, i1, sides, mat, name, clip) => { const m = mesh(loftGeo(xsIn(a, b), prof, i0, i1, sides, clip, archAt), mat === M.body ? skinMat : mat, name); m.receiveShadow = false; return m; };
    // Opening panel (bonnet, boot lid, engine cover) cut from the centre of the shell: a real 6 mm gap to the wings,
    // 14 mm thick with painted edges and a dark inner skin. Returned meshes are already moved by (ox, oy).
    const LIDGAP = 0.006, LIDTH = 0.014, LIDM = 2 * SUB + 1;
    const lid = (a, b, ox, oy, name) => {
      const g = loftGeo(xsIn(a, b), prof, 5, 7, [1, -1], null, archAt), P = g.attributes.position, N = g.attributes.normal, rows = P.count / 2 / LIDM;
      for (let s = 0; s < 2; s++) for (let k = 0; k < rows; k++) { // pull the outer column in along the surface
        const i = (s * rows + k) * LIDM, d = Math.hypot(P.getY(i + 1) - P.getY(i), P.getZ(i + 1) - P.getZ(i)), t = Math.min(0.8, LIDGAP / Math.max(d, 1e-4));
        P.setXYZ(i, P.getX(i), lerp(P.getY(i), P.getY(i + 1), t), lerp(P.getZ(i), P.getZ(i + 1), t));
      }
      const low = (i) => [P.getX(i) - N.getX(i) * LIDTH, P.getY(i) - N.getY(i) * LIDTH, P.getZ(i) - N.getZ(i) * LIDTH], up = (i) => [P.getX(i), P.getY(i), P.getZ(i)];
      const ip = []; for (let i = 0; i < P.count; i++) ip.push(...low(i));
      const ig = new THREE.BufferGeometry(); ig.setAttribute('position', new THREE.Float32BufferAttribute(ip, 3));
      const src = g.index.array, rev = []; for (let i = 0; i < src.length; i += 3) rev.push(src[i], src[i + 2], src[i + 1]); ig.setIndex(rev); ig.computeVertexNormals();
      const rim = []; const wall = (i, j) => rim.push(...up(i), ...low(i), ...low(j), ...up(i), ...low(j), ...up(j));
      for (let s = 0; s < 2; s++) { for (let k = 0; k < rows - 1; k++) wall((s * rows + k) * LIDM, (s * rows + k + 1) * LIDM); for (const k of [0, rows - 1]) for (let j = 0; j < LIDM - 1; j++) wall((s * rows + k) * LIDM + j, (s * rows + k) * LIDM + j + 1); }
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rim, 3)); rg.computeVertexNormals();
      return [mesh(g, skinMat, name), mesh(rg, skinMat, name + 'Rim'), mesh(ig, M.interior, name + 'Inner')].map((m) => { m.geometry.translate(ox, oy, 0); m.receiveShadow = false; return m; });
    };
    // Dark drain channel fixed to the body under the edge of a lid: the gap reads as a clean shut line from any angle.
    const gutter = (a, b, front, rear, name) => {
      const pos = [], mat = (ribbonMats.gutter ??= (() => { const k = M.dark.clone(); k.side = THREE.DoubleSide; return k; })()), D = 0.024, IN = 0.045;
      const g = loftGeo(xsIn(a, b), prof, 5, 7, [1, -1], null, archAt), P = g.attributes.position, N = g.attributes.normal, rows = P.count / 2 / LIDM;
      const pt = (i, d) => new THREE.Vector3(P.getX(i) - N.getX(i) * d, P.getY(i) - N.getY(i) * d, P.getZ(i) - N.getZ(i) * d);
      const strip = (L) => { for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < 2; j++) { const [p, q, r, t] = [L[i][j], L[i][j + 1], L[i + 1][j + 1], L[i + 1][j]]; pos.push(...p, ...q, ...r, ...p, ...r, ...t); } };
      for (let s = 0; s < 2; s++) {
        const L = []; for (let k = 0; k < rows; k++) { const i = (s * rows + k) * LIDM, e = pt(i, 0.001), dn = pt(i, D), dir = pt(i + 1, D).sub(dn).normalize(); L.push([e, dn, dn.clone().addScaledVector(dir, IN)]); } strip(L);
        for (const [on, k, sx] of [[front, rows - 1, -1], [rear, 0, 1]]) if (on) { const E = []; for (let j = 0; j < LIDM; j++) { const i = (s * rows + k) * LIDM + j, e = pt(i, 0.001), dn = pt(i, D), k2 = (s * rows + k + sx) * LIDM + j, dir = pt(k2, D).sub(dn).normalize(); E.push([e, dn, dn.clone().addScaledVector(dir, IN)]); } strip(E); }
      }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.computeVertexNormals();
      const m = mesh(q, mat, name); m.castShadow = false; m.receiveShadow = false; return m;
    };
    // height of the top surface at (x, z): keeps things under the bonnet below the skin
    const topAt = (x, z) => { const P = refineProf(prof(x)), a = Math.abs(z); for (let j = P.length - 1; j > 3 * SUB; j--) if (a >= P[j][0] && a <= P[j - 1][0]) return lerp(P[j][1], P[j - 1][1], (a - P[j][0]) / Math.max(1e-6, P[j - 1][0] - P[j][0])); return P[3 * SUB][1]; };
    // z of the side surface at (x, y) – to put handles, seams and vents ON the curved skin
    const zAt = (x, y) => { const P = refineProf(prof(x)); for (let j = 0; j < 3 * SUB; j++) { const [z0, y0] = P[j], [z1, y1] = P[j + 1]; if (y >= y0 && y <= y1) return lerp(z0, z1, (y - y0) / Math.max(1e-6, y1 - y0)); } return y < P[0][1] ? P[0][0] : P[3 * SUB][0]; };
    // Ribbon that lies ON the car's end: across the flat cap from |z| = zi to the edge, then round the corner along
    // the skin for `wrap` metres. yLo/yHi take t = 0 (inner end) .. 1 (outer tip). Lamps built this way cannot
    // float off the nose or poke through the wing.
    const ribbon = (end, side, zi, wrap, yLo, yHi, off, mat, name) => {
      const xe = end > 0 ? S.frontX : S.rearX, pts = [], ym = (yLo(0) + yHi(0)) / 2, ze = zAt(xe, ym), n1 = 6, n2 = 12, L1 = Math.max(0.01, ze - zi), L = L1 + wrap;
      for (let i = 0; i <= n1; i++) { const t = (i / n1) * L1 / L; pts.push([t, () => xe + end * off, (y) => Math.min(lerp(zi, ze, i / n1), zAt(xe, y)) + (i === n1 ? off * 0.7 : 0)]); }
      for (let i = 1; i <= n2; i++) { const d = wrap * i / n2, t = (L1 + d) / L, x = xe - end * d; pts.push([t, () => x + end * off * 0.5 * (1 - i / n2), (y) => zAt(x, y) + off]); }
      const pos = [], idx = [], m = 4;
      for (const [t, X, Z] of pts) for (let j = 0; j < m; j++) { const y = lerp(yLo(t), yHi(t), j / (m - 1)); pos.push(X(), y, side * Z(y)); }
      for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; idx.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      ribbonMats[name] ??= (() => { const k = mat.clone(); k.side = THREE.DoubleSide; k.flatShading = false; return k; })();
      const r = mesh(g, ribbonMats[name], name); r.castShadow = false; r.receiveShadow = false; return r;
    };
    return { prof, wMax, yS, yC, noseX, tailX, skin, lid, gutter, topAt, zAt, ribbon, cap: (x, name, dir, clip) => { const m = mesh(loftCap(x, prof(x), dir, clip), skinMat, name); m.receiveShadow = false; return m; } };
  })() : null;
  // lofted hatch: the tail section splits at tgCut into the rear bumper (below) and the tailgate (above)
  const tgCut = LO && S.style === 'hatch' ? (() => { const P = LO.prof(S.rearX); return Math.min(Math.max(S.bumperY + S.bumperH + 0.02, P[0][1] + 0.16), P[2][1] - 0.12); })() : 0;
  const tgDeco = tgCut ? new THREE.Group() : null; if (tgDeco) tgDeco.name = 'tailgateDeco';
  const root = new THREE.Group(); root.name = 'vehicle';
  const chassis = new THREE.Group(); chassis.name = 'chassis';
  const body = new THREE.Group(); body.name = 'body';
  root.add(chassis, body);
  const parts = {}; // name -> Object3D (detachable / damageable)
  const lights = { head: [], tail: [] };

  // ============ BODY: lower panels ============
  for (const side of [1, -1]) {
    const zo = side * W, zi = side * (W - T);
    const tag = side > 0 ? 'R' : 'L';
    // Front fender: from door front edge to nose, front arch cut out.
    if (LO) {
      body.add(LO.skin(S.doorFrontX + 0.008, LO.noseX, 0, 5, [side], M.body, 'fender' + tag));
      body.add(LO.skin(LO.tailX, S.doorRearX - 0.008, 0, 5, [side], M.body, 'quarter' + tag));
      // carbon skirt hugging the lofted sill
      const sx0 = S.axleRearX + S.archR + 0.03, sx1 = S.axleFrontX - S.archR - 0.03, wz = LO.wMax(0) - 0.06;
      if (S.archFlare > 0) for (const cx of [S.axleFrontX, S.axleRearX]) { // black arch cladding hugging the curved skin
        const n = 10, R0 = S.archR, R1 = S.archR + S.archFlare;
        const at = (x, y) => LO.zAt(x, y);
        for (let i = 0; i < n; i++) {
          const pts = [];
          for (const a of [Math.PI * i / n, Math.PI * (i + 1) / n]) for (const rr of [R0, R1]) { const x = cx + rr * Math.cos(a), y = S.archCY + rr * Math.sin(a), z = at(x, y); pts.push(V(x, y, side * (z + 0.014)), V(x, y, side * (z - 0.03))); }
          body.add(hull(pts, M.flare, 'flare' + tag));
        }
        for (const e of [1, -1]) { const xa = cx + e * R0, xb = cx + e * R1, pts = []; for (const x of [xa, xb]) for (const y of [S.sillY, S.archCY]) { const z = at(x, y); pts.push(V(x, y, side * (z + 0.014)), V(x, y, side * (z - 0.03))); } body.add(hull(pts, M.flare, 'flareLeg' + tag)); }
      }
      if (S.rearDoorX != null) { // shut lines that follow the curved skin + rear handle
        for (const [xs, nm] of [[S.rearDoorX, 'rearDoorSeam'], [S.doorRearX - 0.004, 'bSeam']]) {
          const P = LO.prof(xs);
          for (let j = 0; j < 3; j++) { const ya = Math.max(P[j][1], S.sillY + 0.06), yb = Math.min(P[j + 1][1], S.beltY - 0.01); if (yb > ya) body.add(rod([xs, ya, side * (LO.zAt(xs, ya) + 0.002)], [xs, yb, side * (LO.zAt(xs, yb) + 0.002)], 0.005, 4, M.dark, nm + tag)); }
        }
        const hy = S.beltY - 0.1, hx = S.doorRearX - 0.2;
        body.add(cbox(hx - 0.08, hx + 0.08, hy - 0.012, hy + 0.012, side * (LO.zAt(hx, hy) - 0.01), side * (LO.zAt(hx, hy) + 0.01), 0.004, M.chrome, 'rearHandle' + tag));
      }
      if (S.skirt > 0) body.add(cbox(sx0, sx1, S.sillY - 0.025, S.sillY + 0.05, side > 0 ? wz - 0.05 : -wz - 0.02, side > 0 ? wz + 0.02 : -wz + 0.05, 0.012, M.flare, 'skirt' + tag));
      if (S.sideIntake && isSpyder) { // deep scoop on the rear quarter, just behind the door
        const ix0 = S.doorRearX - 0.04, ix1 = S.axleRearX + S.archR + 0.03, iy0 = S.sillY + 0.12, iy1 = S.beltY - 0.04;
        const zo = (x) => side * (LO.wMax(x) + 0.004), zi = (x) => side * (LO.wMax(x) - 0.07);
        body.add(hull([[ix0, iy1, zo(ix0)], [ix0 - 0.08, iy0, zo(ix0)], [ix1, iy0 + 0.03, zo(ix1)], [ix1 + 0.06, iy1 - 0.05, zo(ix1)],
          [ix0 - 0.02, iy1 - 0.02, zi(ix0)], [ix0 - 0.09, iy0 + 0.02, zi(ix0)], [ix1 + 0.02, iy0 + 0.04, zi(ix1)], [ix1 + 0.07, iy1 - 0.07, zi(ix1)]], M.dark, 'sideIntake' + tag));
      }
    }
    const fx0 = S.doorFrontX + 0.008;
    if (!LO) {
    const fender = [[fx0, S.sillY + 0.03], ...archPts(S, S.axleFrontX, 1),
      [S.frontX - 0.05, S.sillY + 0.09], [S.frontX, S.bumperY + 0.2], [S.frontX, S.hoodFrontY - 0.03],
      [S.frontX - 0.05, S.hoodFrontY], [fx0, S.hoodRearY]];
    body.add(sideExtrude(fender, zi, zo, B, M.body, 'fender' + tag));
    body.add(crease(fx0 + 0.01, S.hoodRearY - 0.03, S.frontX - 0.04, S.hoodFrontY - 0.03, side, W, M.body));
    // Rear quarter: door rear edge to tail, rear arch cut out.
    const qx0 = S.doorRearX - 0.008;
    const quarter = [[qx0, S.sillY + 0.03], ...archPts(S, S.axleRearX, -1),
      [S.rearX + 0.05, S.sillY + 0.09], [S.rearX, S.bumperY + 0.2], [S.rearX, S.deckY - 0.03],
      [S.rearX + 0.04, S.deckY], [qx0, S.beltY]];
    body.add(sideExtrude(quarter, zi, zo, B, M.body, 'quarter' + tag));
    body.add(crease(qx0 - 0.01, S.beltY - 0.03, S.rearX + 0.03, S.deckY - 0.03, side, W, M.body));
    // Arch flares (white polygonal band hugging each arch).
    if (S.archFlare > 0.001) for (const [cx, nm] of [[S.axleFrontX, 'F'], [S.axleRearX, 'R']]) {
      const outer = [], inner = [];
      for (let i = 0; i <= S.archSegs; i++) {
        const a = Math.PI * (i / S.archSegs);
        outer.push([cx + (S.archR + S.archFlare) * Math.cos(a), S.archCY + (S.archR + S.archFlare) * Math.sin(a)]);
        inner.push([cx + S.archR * Math.cos(a), S.archCY + S.archR * Math.sin(a)]);
      }
      // feet: flare runs down to the sill and kicks outward a touch
      outer[0][1] = inner[0][1] = S.sillY + 0.03; outer[S.archSegs][1] = inner[S.archSegs][1] = S.sillY + 0.03;
      outer[0][0] += 0.03; outer[S.archSegs][0] -= 0.03;
      const ring = [...outer, ...inner.reverse()];
      body.add(sideExtrude(ring, side * (W - 0.03), side * (W + 0.022), 0.008, M.flare, 'flare' + nm + tag));
    }
    // Rocker + white stripe between arches.
    const rx0 = S.axleRearX + S.archR + 0.02, rx1 = S.axleFrontX - S.archR - 0.02;
    body.add(cbox(rx0, rx1, S.sillY - 0.01, S.sillY + 0.06, side > 0 ? W - 0.09 : -W, side > 0 ? W : -W + 0.09, 0.015, M.body, 'rocker' + tag));
    if (S.skirt > 0) body.add(cbox(rx0 - 0.03, rx1 + 0.03, S.sillY - 0.02, S.sillY + S.skirt, side > 0 ? W - 0.03 : -W - 0.018, side > 0 ? W + 0.018 : -W + 0.03, 0.012, M.flare, 'skirt' + tag));
    else body.add(cbox(rx0 - 0.02, rx1 + 0.02, S.sillY + 0.025, S.sillY + 0.05, side > 0 ? W - 0.01 : -W - 0.012, side > 0 ? W + 0.012 : -W + 0.01, 0.004, M.flare, 'stripe' + tag));
    if (S.rubStrip) for (const [a, b] of [[S.doorFrontX + 0.012, S.frontX - 0.12], [S.rearX + 0.12, S.doorRearX - 0.012]]) // black rub strip (doors carry their own)
      body.add(cbox(a, b, S.rubStrip - 0.028, S.rubStrip + 0.028, side > 0 ? W - 0.01 : -W - 0.016, side > 0 ? W + 0.016 : -W + 0.01, 0.008, M.flare, 'rubStrip' + tag));
    if (S.rearDoorX != null) { // fixed rear door: shut line + handle (4-door look; it does not open)
      const rd = S.rearDoorX;
      body.add(cbox(rd - 0.005, rd + 0.005, S.sillY + 0.07, S.beltY - 0.005, side > 0 ? W - 0.02 : -W - 0.003, side > 0 ? W + 0.003 : -W + 0.02, 0.002, M.dark, 'rearDoorSeam' + tag));
      body.add(cbox(S.doorRearX - 0.012, S.doorRearX + 0.0, S.sillY + 0.07, S.beltY - 0.005, side > 0 ? W - 0.02 : -W - 0.003, side > 0 ? W + 0.003 : -W + 0.02, 0.002, M.dark, 'bSeam' + tag));
      body.add(cbox(S.doorRearX - 0.28, S.doorRearX - 0.12, S.beltY - 0.08, S.beltY - 0.055, side * (W - 0.005), side * (W + 0.012), 0.004, M.chrome, 'rearHandle' + tag));
    }
    if (S.sideIntake) { // dark scoop on the rear quarter, just behind the door, angled back
      const ix0 = S.doorRearX - 0.05, ix1 = Math.max(S.doorRearX - 0.36, S.axleRearX + S.archR + 0.06), iy0 = S.sillY + 0.2, iy1 = S.beltY - 0.07;
      body.add(hull([[ix0, iy1, side * (W + 0.006)], [ix0 - 0.06, iy0, side * (W + 0.006)], [ix1, iy0 + 0.02, side * (W + 0.006)], [ix1 + 0.1, iy1 - 0.03, side * (W + 0.006)],
        [ix0 - 0.02, iy1 - 0.02, side * (W - 0.05)], [ix0 - 0.07, iy0 + 0.02, side * (W - 0.05)], [ix1 + 0.03, iy0 + 0.03, side * (W - 0.05)], [ix1 + 0.11, iy1 - 0.05, side * (W - 0.05)]], M.dark, 'sideIntake' + tag));
    }
    } // !LO
    // Wheelhouse liners (dark, stop see-through into the bay).
    for (const cx of [S.axleFrontX, S.axleRearX]) {
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI * (i / 8), r = S.archR + 0.01;
        { const lx = cx + r * Math.cos(a), ly = S.archCY + r * Math.sin(a); for (const z of [0.56, LO ? LO.zAt(lx, ly) - 0.001 : W - T + 0.01]) pts.push(V(lx, LO ? Math.min(ly, LO.topAt(lx, z) - 0.02) : ly, side * z)); }
      }
      for (const z of [side * 0.56, side * (LO ? LO.zAt(cx, S.sillY + 0.05) - 0.001 : W - T + 0.01)]) pts.push(V(cx - S.archR, S.sillY + 0.05, z), V(cx + S.archR, S.sillY + 0.05, z));
      const g = new ConvexGeometry(pts);
      const liner = mesh(g, M.dark.clone(), 'liner');
      liner.material.side = THREE.BackSide; // see the inside of the dome
      body.add(liner);
    }
    // Dark door jambs behind the shut lines, so a gap reads as a shadow and never shows the seats
    for (const [xa, xb] of [[S.doorFrontX - 0.002, S.doorFrontX + 0.04], [S.doorRearX - 0.04, S.doorRearX + 0.002]]) {
      const n = LO ? 5 : 1, y0 = S.sillY + 0.02, y1 = S.beltY - 0.05;
      for (let i = 0; i < n; i++) {
        const pts = [];
        for (const y of [lerp(y0, y1, i / n), lerp(y0, y1, (i + 1) / n)]) for (const x of [xa, xb]) { const z = (LO ? LO.zAt(x, y) : W) - 0.022; pts.push(V(x, y, side * z), V(x, y, side * (z - 0.045))); }
        body.add(hull(pts, M.dark, 'jamb' + tag));
      }
    }
    // Side markers: amber front, red rear.
    // side markers sit between the bumper wrap and the arch; dropped if there is no room
    const mLen = 0.12;
    const fWrap = Math.max(0.07, Math.min(0.26, roomF - 0.02)), rWrap = Math.max(0.07, Math.min(0.26, roomR - 0.02));
    const mfx1 = S.frontX - Math.max(0.1, fWrap * 0.4), mfx0 = Math.max(S.frontX - 0.22, archOuterF + 0.01);
    if (S.markers && mfx1 - mfx0 >= 0.05) body.add(cbox(mfx0, Math.min(mfx1, mfx0 + mLen), S.bumperY + 0.16, S.bumperY + 0.21, side * (W - 0.01), side * (W + 0.012), 0.005, M.amber, 'markerF' + tag));
    const mrx0 = S.rearX + Math.max(0.1, rWrap * 0.4), mrx1 = Math.min(S.rearX + 0.22, archOuterR - 0.01);
    if (S.markers && mrx1 - mrx0 >= 0.05) body.add(cbox(Math.max(mrx0, mrx1 - mLen), mrx1, S.bumperY + 0.16, S.bumperY + 0.21, side * (W - 0.01), side * (W + 0.012), 0.005, M.tail, 'markerR' + tag));
  }

  // Raised fender tops: fill between a narrow hood and the fender skin, with a crown over the wheel.
  if (!LO && hoodHalf < W - T - 0.01) for (const side of [1, -1]) {
    const pts = [], n = 10, xa = S.doorFrontX + 0.01, xb = S.frontX - 0.035;
    for (let i = 0; i <= n; i++) {
      const x = lerp(xa, xb, i / n), u = (x - S.axleFrontX) / 0.8;
      const cr = S.fenderCrown * Math.max(0, 1 - u * u), y = hoodLine(x);
      pts.push(V(x, y + cr * 0.55, side * (hoodHalf + 0.008)), V(x, y + cr, side * (W - 0.05)), V(x, y + cr - 0.06, side * W), V(x, y - 0.07, side * (hoodHalf + 0.008)), V(x, y - 0.07, side * W));
    }
    body.add(hull(pts, M.body, 'fenderTop' + (side > 0 ? 'R' : 'L')));
  }

  // ---- number plates: front and rear share ONE canvas texture, so setPlate(text) changes both at once
  const plateTex = typeof document === 'undefined' ? null : (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const drawPlate = (text) => {
    S.plate = String(text ?? '').toUpperCase().slice(0, 10);
    if (!plateTex) return S.plate;
    const c = plateTex.image, g = c.getContext('2d');
    g.fillStyle = '#eceee9'; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#15171a'; g.lineWidth = 5; g.strokeRect(7, 7, 498, 114);
    g.fillStyle = '#15171a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let px = 98; do { g.font = `700 ${px}px "DIN Alternate", "Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif`; px -= 4; } while (px > 24 && g.measureText(S.plate).width > 462);
    g.fillText(S.plate, 256, 69);
    plateTex.needsUpdate = true; return S.plate;
  };
  drawPlate(S.plate ?? 'ABC-123');
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: plateTex, roughness: 0.5 });
  // Frame, face, text plane, two lamps. dir -1 faces the rear, +1 the front (no lamps there).
  const numberPlate = (x, y, w = 0.44, h = 0.115, dir = -1) => {
    const g = new THREE.Group(); g.name = 'plate';
    g.add(cbox(-0.01, 0.012, -h / 2 - 0.012, h / 2 + 0.012, -w / 2 - 0.012, w / 2 + 0.012, 0.004, M.dark, 'plateFrame'));
    g.add(cbox(-0.015, 0, -h / 2, h / 2, -w / 2, w / 2, 0.003, M.plate, 'plateFace'));
    const t = mesh(new THREE.PlaneGeometry(w - 0.006, h - 0.006), plateMat, 'plateText'); t.rotation.y = -Math.PI / 2; t.position.x = -0.0165; t.castShadow = false; g.add(t);
    if (dir < 0) for (const z of [-w * 0.27, w * 0.27]) g.add(cbox(-0.026, 0.01, h / 2 + 0.014, h / 2 + 0.026, z - 0.03, z + 0.03, 0.003, M.chrome, 'plateLamp'));
    g.position.set(x, y, 0); if (dir > 0) g.rotation.y = Math.PI;
    return g;
  };

  // Nose / grille / headlights
  const parts_indicators = [];
  const nose = new THREE.Group(); nose.name = 'nose'; body.add(nose);
  const noseTop = LO ? LO.prof(S.frontX)[3][1] : S.hoodFrontY; // the lofted cap ends below the hood line
  const gy0 = S.bumperY + S.bumperH + (S.grilleDrop ? -S.grilleDrop : 0.005), gy1 = Math.min(S.hoodFrontY - 0.035, LO ? noseTop - 0.012 : 9);
  if (!LO) nose.add(cbox(S.frontX - 0.12, S.frontX - 0.01, S.sillY + 0.05, S.hoodFrontY - 0.02, -(W - T + 0.005), W - T + 0.005, 0.02, M.body, 'noseBody'));
  const gc = Math.min(S.grilleChamfer, (gy1 - gy0) / 2 - 0.01);
  const GW = LO ? Math.min(W - S.grilleInset, LO.zAt(S.frontX, gy0) - 0.05, LO.zAt(S.frontX, gy1) - 0.05) : W - S.grilleInset; // grille half-width, kept inside a curved nose
  const SW = GW - (S.slatInset - S.grilleInset);
  const kidney = S.grille === 'kidney';
  if (kidney) { // black panel across the nose + twin kidney grilles in the middle
    nose.add(octPrism(S.frontX - 0.03, S.frontX + 0.004, gy0, gy1, -(W - 0.05), W - 0.05, 0.012, M.grille, 'grillePanel'));
    for (const zs of [1, -1]) {
      const za = zs * 0.03, zb = zs * 0.2, z0 = Math.min(za, zb), z1 = Math.max(za, zb);
      nose.add(octPrism(S.frontX - 0.02, S.frontX + 0.016, gy0 - 0.005, gy1 + 0.035, z0, z1, 0.045, M.chrome, 'kidneySurround'));
      nose.add(octPrism(S.frontX - 0.01, S.frontX + 0.02, gy0 + 0.012, gy1 + 0.018, z0 + 0.015, z1 - 0.015, 0.035, M.dark, 'kidney'));
      for (let i = 1; i < 4; i++) { const z = lerp(z0 + 0.015, z1 - 0.015, i / 4); nose.add(cbox(S.frontX + 0.012, S.frontX + 0.024, gy0 + 0.02, gy1 + 0.01, z - 0.005, z + 0.005, 0.002, M.chrome, 'kidneyBar')); }
    }
  } else if (S.grille) nose.add(octPrism(S.frontX - 0.03, S.frontX + 0.005, gy0, gy1, -GW, GW, gc, M.grille, 'grille'));
  if (S.grille && !kidney && gc > 0.03) nose.add(octPrism(S.frontX - 0.04, S.frontX - 0.002, gy0 - 0.022, gy1 + 0.022, -GW - 0.022, GW + 0.022, gc + 0.01, M.chrome, 'grilleSurround'));
  // grille fill: 'slats' (thin chrome bars, centre divider), 'bars' (few thick bars over mesh), 'mesh' (diamond mesh, thin frame)
  if (S.grille && !kidney) {
    const gs = S.grilleStyle ?? 'slats', X = S.frontX + 0.006, round = S.headShape === 'round' && GW > W - 0.3; // lamps sit inside the grille opening
    const zf = round ? W - S.headInset - S.headR - 0.045 : GW - 0.02, h = gy1 - gy0;
    if (gs !== 'slats') nose.add(lattice(X + 0.001, gy0 + 0.018, gy1 - 0.018, -zf, zf, S.meshCell ?? 0.05, 0.007, M.meshBar, 'grilleMesh', gc));
    if (gs === 'mesh') { // slim bright line under the bonnet edge
      nose.add(cbox(X - 0.01, X + 0.01, gy1 - 0.016, gy1 - 0.004, -(GW - gc - 0.01), GW - gc - 0.01, 0.003, M.chrome, 'grilleTrim'));
      nose.add(cbox(X - 0.01, X + 0.008, gy0 + 0.004, gy0 + 0.014, -(GW - gc - 0.01), GW - gc - 0.01, 0.003, M.chrome, 'grilleTrim'));
    } else {
      const n = S.slats ?? (gs === 'bars' ? 3 : 6), t = gs === 'bars' ? 0.02 : 0.006;
      for (let i = 0; i < n; i++) { const y = lerp(gy0 + h * 0.14, gy1 - h * 0.14, n > 1 ? i / (n - 1) : 0.5); nose.add(cbox(X - 0.012, X + 0.014, y - t, y + t, -zf, zf, 0.004, gs === 'bars' ? M.reflector : M.chrome, 'slat')); }
      if (gs === 'slats' && GW > 0.45) nose.add(cbox(X - 0.01, X + 0.02, gy0 + 0.02, gy1 - 0.02, -0.013, 0.013, 0.005, M.chrome, 'grilleDivider'));
      if (round) { // chrome frame round the whole panel, and uprights that box the slats off from the lamps
        for (const y of [gy0 + 0.004, gy1 - 0.004]) nose.add(cbox(X - 0.012, X + 0.016, y - 0.009, y + 0.009, -GW, GW, 0.004, M.chrome, 'grilleFrame'));
        for (const sd of [1, -1]) { nose.add(cbox(X - 0.012, X + 0.016, gy0, gy1, sd * GW - 0.009, sd * GW + 0.009, 0.004, M.chrome, 'grilleFrame')); nose.add(cbox(X - 0.012, X + 0.018, gy0 + 0.02, gy1 - 0.02, sd * zf - 0.008, sd * zf + 0.008, 0.004, M.chrome, 'grilleUpright')); }
      }
    }
  }
  // Round lamp: bright bezel, dark gap, reflector bowl, domed ribbed lens. ring = daytime ring (modern look).
  const roundLamp = (parent, x, y, z, r, o = {}) => {
    const put = (m, dx) => { m.rotation.z = -Math.PI / 2; m.position.set(x + dx, y, z); parent.add(m); return m; };
    const seg = 20;
    put(cyl(r + (o.rim ?? 0.016), r + (o.rim ?? 0.016) + 0.006, 0.05, seg, o.bezel ?? M.chrome, 'bezel'), 0.0);
    put(cyl(r + 0.004, r + 0.004, 0.05, seg, M.dark, 'bezelGap'), 0.003);
    put(cyl(r * 0.94, r * 0.99, 0.05, seg, M.reflector, 'reflector'), 0.006);
    const lens = put(cyl(r * 0.52, r * 0.84, 0.03, seg, M.lamp, 'headlight'), 0.044);
    if (r > 0.05) for (const k of o.ring ? [0] : [-0.45, 0, 0.45]) { const hh = r * 0.8 * Math.sqrt(1 - k * k); parent.add(cbox(x + 0.052, x + 0.0625, y - hh * 0.72, y + hh * 0.72, z + k * r - 0.003, z + k * r + 0.003, 0.001, M.reflector, 'lensRib')); }
    if (o.ring) { const t = mesh(new THREE.TorusGeometry(r * 0.93, 0.0085, 6, 24), M.lamp, 'drlRing'); t.rotation.y = Math.PI / 2; t.position.set(x + 0.034, y, z); parent.add(t); }
    lights.head.push(lens); return lens;
  };
  if (S.fenderIndicators) for (const side of [1, -1]) // amber indicators sitting ON the front wing tops (G-wagon)
    nose.add(cbox(S.frontX - 0.15, S.frontX - 0.03, S.hoodFrontY - 0.005, S.hoodFrontY + 0.05, side > 0 ? W - 0.13 : -W + 0.03, side > 0 ? W - 0.03 : -W + 0.13, 0.012, M.amber, 'wingIndicator'));
  if (LO && S.headShape === 'tear') for (const side of [1, -1]) {
    // 918-style: tall teardrop lamp lying on the front slope of each fender hump, 4 LED dots
    // sit the lamp on the hump crown (between the inner edge 5 and the crown 3, nearer the crown) and tilt it
    // with BOTH the fore-aft and the sideways slope there, so neither edge sinks into the curved skin
    const lx = S.frontX - 0.13, P = LO.prof(lx), P2 = LO.prof(lx + 0.06), f = 0.62;
    const lz = side * lerp(P[5][0], P[3][0], f), ly = lerp(P[5][1], P[3][1], f) + 0.02;
    const ly2 = lerp(P2[5][1], P2[3][1], f) + 0.02, tilt = Math.atan2(ly - ly2, 0.06); // fore-aft slope of the hump
    const roll = Math.atan2(P[3][1] - P[5][1], P[3][0] - P[5][0]); // sideways slope (+: rising outward)
    const lg = new THREE.Group(); lg.position.set(lx, ly, lz); lg.rotation.set(side * -roll, 0, -tilt);
    const bezel = cyl(0.11, 0.11, 0.03, 14, M.dark, 'bezel'); bezel.scale.set(1.6, 1, 0.62);
    const lens = cyl(0.093, 0.093, 0.035, 14, M.lamp, 'headlight'); lens.scale.set(1.6, 1, 0.6); lens.position.y = 0.006;
    lg.add(bezel, lens);
    for (let k = 0; k < 4; k++) { const dot = mesh(new THREE.IcosahedronGeometry(0.018, 0), M.lamp, 'led'); dot.position.set((k < 2 ? 1 : -1) * 0.04, 0.025, (k % 2 ? 1 : -1) * 0.028); lg.add(dot); }
    nose.add(lg); lights.head.push(lens);
  }
  for (const side of [1, -1]) {
    if (LO && S.headShape === 'tear') continue;
    if (S.headShape === 'tear') {
      // low wide teardrop lamp high on the nose, dark bezel, tilted outward-down
      const hr = S.headR, hz = side * (W - S.headInset), hy = S.hoodFrontY - 0.045 - hr * 0.7;
      const bezel = cyl(hr + 0.02, hr + 0.02, 0.05, 14, M.dark, 'bezel'); bezel.rotation.z = Math.PI / 2; bezel.scale.set(0.75, 1, 1.75);
      const lens = cyl(hr, hr, 0.05, 14, M.lamp, 'headlight'); lens.rotation.z = Math.PI / 2; lens.scale.set(0.7, 1, 1.7);
      const lg = new THREE.Group(); lg.position.set(S.frontX - 0.005, hy, hz); lg.rotation.x = side * -0.18;
      bezel.position.x = 0; lens.position.x = 0.018; lg.add(bezel, lens);
      for (let k = 0; k < 4; k++) { // 4-point LED cluster
        const dot = mesh(new THREE.IcosahedronGeometry(0.018, 0), M.lamp, 'led');
        dot.position.set(0.045, (k < 2 ? 1 : -1) * hr * 0.28, (k % 2 ? 1 : -1) * hr * 0.55); lg.add(dot);
      }
      nose.add(lg); lights.head.push(lens);
    } else if (LO && (S.headShape === 'slim' || S.headShape === 'boomerang')) {
      // lofted cars: housing, lens and DRL are ribbons on the nose skin (see LO.ribbon)
      const boom = S.headShape === 'boomerang', hh = S.headH ?? 0.11, top = noseTop - 0.02, ze = LO.zAt(S.frontX, top - hh / 2);
      const zi = ze - (boom ? 0.12 : S.headW ?? 0.3), wr = S.headWrap ?? 0.24, rise = S.headRise ?? 0.035;
      const hi = (t) => top + rise * t * t, lo = (t) => lerp(top - hh, hi(t) - 0.025, t ** 1.5);
      const sub = (a, b) => [(t) => lerp(lo(t), hi(t), a), (t) => lerp(lo(t), hi(t), b)];
      nose.add(LO.ribbon(1, side, zi, wr, lo, hi, 0.004, M.dark, 'lampHousing'));
      nose.add(LO.ribbon(1, side, zi + 0.01, wr * 0.93, ...sub(0.1, 0.92), 0.007, M.lampSmoke, 'lampLens'));
      const drl = LO.ribbon(1, side, zi + 0.012, wr * 0.86, ...(S.drl === 'top' ? sub(0.76, 0.9) : sub(0.1, 0.22)), 0.011, M.lamp, 'drl');
      nose.add(drl); lights.head.push(drl);
      { // projector modules: bright cells in reflector frames, on the flat part of the lamp
        const n = S.lampCells ?? 3, za = zi + 0.028, zb = Math.max(za + 0.05, ze - 0.035), cw = (zb - za) / n, yc = lerp(top - hh, top, S.drl === 'top' ? 0.36 : 0.6), ch = hh * 0.2;
        for (let k = 0; k < n; k++) {
          const c0 = side * (za + k * cw + 0.006), c1 = side * (za + (k + 1) * cw - 0.006), z0 = Math.min(c0, c1), z1 = Math.max(c0, c1), x = S.frontX;
          nose.add(cbox(x, x + 0.013, yc - ch - 0.006, yc + ch + 0.006, z0, z1, 0.004, M.reflector, 'lampCell'));
          const m = cbox(x + 0.004, x + 0.018, yc - ch, yc + ch, z0 + 0.007, z1 - 0.007, 0.004, M.lamp, 'headlight'); nose.add(m); lights.head.push(m);
        }
      }
      if (boom) { const z = zi + 0.012, x = S.frontX + 0.012; nose.add(rod([x, top - 0.015, z * side], [x, gy0 + 0.03, (z - 0.09) * side], 0.012, 5, M.lamp, 'drlDown')); } // hook: from the lamp's inner end down across the grille
    } else if (S.headShape === 'slim' || S.headShape === 'boomerang') {
      // modern slim lamp: thin horizontal lens in a dark housing, flush with the grille top, wrapping onto the side
      const hw = S.headW ?? 0.32, hy = gy1 - 0.065;
      const NW = W, SW = W - 0.035; // the housing's rear edge stays inside the wing
      const z0 = side * (NW - 0.05), z1 = side * (NW - 0.05 - hw);
      nose.add(hull([[S.frontX - 0.04, hy - 0.05, z0], [S.frontX - 0.04, hy + 0.05, z0], [S.frontX + 0.012, hy - 0.05, z1], [S.frontX + 0.012, hy + 0.05, z1],
        [S.frontX + 0.006, hy - 0.05, z0 - side * 0.03], [S.frontX + 0.006, hy + 0.05, z0 - side * 0.03], [S.frontX - 0.16, hy - 0.03, side * SW], [S.frontX - 0.16, hy + 0.045, side * SW]], M.dark, 'lampHousing'));
      const zz0 = Math.min(z0, z1) + 0.024, zz1 = Math.max(z0, z1) - 0.024, X = S.frontX + 0.006, n = S.lampCells ?? 4, cw = (zz1 - zz0) / n;
      nose.add(cbox(X, X + 0.008, hy - 0.04, hy + 0.04, zz0 - 0.008, zz1 + 0.008, 0.003, M.lampSmoke, 'lampLens'));
      for (let k = 0; k < n; k++) {
        nose.add(cbox(X, X + 0.012, hy - 0.012, hy + 0.034, zz0 + k * cw + 0.003, zz0 + (k + 1) * cw - 0.003, 0.003, M.reflector, 'lampCell'));
        const m = cbox(X + 0.004, X + 0.017, hy - 0.006, hy + 0.028, zz0 + k * cw + 0.009, zz0 + (k + 1) * cw - 0.009, 0.004, M.lamp, 'headlight'); nose.add(m); lights.head.push(m);
      }
      const drl = cbox(X, X + 0.016, hy - 0.036, hy - 0.022, zz0, zz1, 0.003, M.lamp, 'drl'), zo = side > 0 ? zz1 : zz0; // L-shaped daytime light
      const drl2 = cbox(X, X + 0.016, hy - 0.036, hy + 0.034, zo - 0.006, zo + 0.006, 0.003, M.lamp, 'drl');
      nose.add(drl, drl2); lights.head.push(drl, drl2);
      if (S.headShape === 'boomerang') { // boomerang daytime light: runs along the lamp top, then down the nose corner
        const zo = z0 - side * 0.035, a = [S.frontX + 0.016, hy + 0.045, z1 + side * 0.02], b = [S.frontX + 0.016, hy + 0.045, zo], c = [S.frontX + 0.01, hy - 0.2, zo - side * 0.05];
        nose.add(rod(a, b, 0.011, 5, M.lamp, 'drlTop'), rod(b, c, 0.011, 5, M.lamp, 'drlDown'));
      }
    } else if (S.headShape === 'quad') { // two round lamps per side
      const hr = Math.min(S.headR, (gy1 - gy0) / 2 - 0.01), hy = (gy0 + gy1) / 2;
      for (let k = 0; k < 2; k++) {
        const hz = side * (W - S.headInset - k * hr * 2.35);
        roundLamp(nose, S.frontX + 0.002, hy, hz, hr, { rim: 0.01 });
      }
    } else {
    const hz = side * (W - S.headInset), hy = (gy0 + gy1) / 2 + 0.005, hr = Math.min(S.headR, (gy1 - gy0) / 2 - 0.005);
    roundLamp(nose, S.frontX + 0.0, hy, hz, hr, { rim: 0.02, ring: S.lampRing });
    }
    const ix = S.frontX + S.bumperOut;
    parts_indicators.push(cbox(ix - 0.01, ix + 0.012, S.bumperY + 0.05, S.bumperY + 0.1, side * (W - 0.36), side * (W - 0.24), 0.004, M.amber, 'indicator'));
  }

  // Bumpers (top-view polygons that wrap the corners).
  const bumper = (front) => {
    const s = front ? 1 : -1, x0 = front ? S.frontX : S.rearX;
    if (LO) { // the lofted nose / tail section is the detachable "bumper"
      const g = new THREE.Group(); g.name = front ? 'frontBumper' : 'rearBumper';
      const a = front ? LO.noseX : S.rearX, b = front ? S.frontX : LO.tailX;
      const clip = !front && tgCut ? [-1, tgCut] : undefined; // lofted hatch: the tail above the cut is the tailgate
      g.add(LO.skin(a, b, 0, 7, [1, -1], M.body, front ? 'nose' : 'tailSkin', clip), LO.cap(x0, front ? 'noseCap' : 'tailCap', front ? 1 : -1, clip));
      const P = LO.prof(x0), yb = P[0][1], wz = P[1][0];
      g.add(cbox(Math.min(a, b) + 0.02, Math.max(a, b) - 0.02, yb, yb + 0.02, -(wz - 0.06), wz - 0.06, 0.006, M.dark, 'underTray'));
      if (front && S.lowIntake) { // wide mouth with mesh, corner pockets that wrap the bumper, lip, plate
        const fz = LO.zAt(x0, yb + 0.12), mz = fz * 0.6, mh = S.mouthH ?? 0.13, my = yb + 0.035;
        g.add(octPrism(x0 - 0.028, x0 + 0.003, my, my + mh, -mz, mz, 0.04, M.dark, 'lowIntake'));
        g.add(lattice(x0 + 0.0045, my + 0.012, my + mh - 0.012, -mz + 0.015, mz - 0.015, 0.05, 0.006, M.meshBar, 'intakeMesh', 0.035));
        g.add(cbox(x0 - 0.02, x0 + 0.012, yb - 0.004, yb + 0.022, -mz - 0.04, mz + 0.04, 0.006, S.skidPlate ? M.skid : M.dark, 'lip'));
        const ph = S.pocketH ?? 0.13, py = my + 0.02;
        for (const sd of [1, -1]) {
          g.add(LO.ribbon(1, sd, mz + 0.045, 0.13, (t) => py + ph * 0.25 * t * t, (t) => py + ph * (0.72 + 0.35 * t), 0.004, M.dark, 'pocket'));
          const fog = LO.ribbon(1, sd, mz + 0.06, 0.07, (t) => py + ph * (0.3 + 0.3 * t), (t) => py + ph * (0.3 + 0.3 * t) + 0.016, 0.009, S.fogs === false ? M.chrome : M.lamp, 'fog');
          g.add(fog); if (S.fogs !== false) lights.head.push(fog);
        }
      }
      if (front && S.frontPlate !== false) g.add(numberPlate(x0 + 0.006, S.frontPlateY ?? yb + (S.lowIntake ? 0.035 + (S.mouthH ?? 0.13) + 0.02 : 0.16), 0.42, 0.1, 1));
      if (front && S.intakes) {
        const xf = x0 + 0.004, y0 = yb + 0.05, y1 = Math.max(yb + 0.17, S.bumperY + S.bumperH * 0.55);
        const cw = S.intakeC ?? 0.26, sh = S.intakeSideH ?? 0.03; // centre half-width; extra height of the corner intakes
        g.add(octPrism(xf - 0.03, xf, y0, y1 - 0.02 + (S.intakeCH ?? 0), -cw, cw, 0.03, M.dark, 'intakeC'));
        for (const zs of [1, -1]) g.add(octPrism(xf - 0.03, xf + 0.002, y0 - 0.01, y1 + sh, Math.min(zs * (cw + 0.07), zs * (wz - 0.07)), Math.max(zs * (cw + 0.07), zs * (wz - 0.07)), 0.05, M.dark, 'intakeS'));
        // mesh in the centre, blades in the corners
        g.add(lattice(xf + 0.0015, y0 + 0.012, y1 - 0.032 + (S.intakeCH ?? 0), -cw + 0.012, cw - 0.012, 0.045, 0.006, M.meshBar, 'intakeMesh', 0.028));
        for (const zs of [1, -1]) for (let i = 0; i < 3; i++) { const y = lerp(y0 + 0.03, y1 + sh - 0.04, i / 2), za = zs * (cw + 0.085), zb = zs * (wz - 0.085); g.add(cbox(xf - 0.005, xf + 0.01, y - 0.006, y + 0.006, Math.min(za, zb), Math.max(za, zb), 0.003, i === 2 && S.fogs ? M.lamp : M.meshBar, i === 2 && S.fogs ? 'fog' : 'blade')); }
        g.add(cbox(x0 - (S.splitterLen ?? 0.3), x0 + 0.03, yb - 0.025, yb - 0.003, -(P[0][0] - 0.03), P[0][0] - 0.03, 0.008, M.pillar, 'splitter'));
      }
      if (!front && S.diffuser) { // dark valance set INTO the bumper face; short fins that stay inside it
        const vz = Math.min(wz - 0.14, LO.zAt(x0 + 0.02, yb + 0.1) - 0.1), vy1 = yb + 0.19;
        g.add(octPrism(x0 - 0.012, x0 + 0.04, yb + 0.005, vy1, -vz, vz, 0.04, M.pillar, 'diffuser'));
        for (let i = 0; i < 5; i++) { const z = lerp(-0.2, 0.2, i / 4); g.add(cbox(x0 - 0.03, x0 + 0.02, yb + 0.012, yb + 0.085, z - 0.007, z + 0.007, 0.003, M.dark, 'fin')); }
      }
      if (!front && S.quadTips) for (const zs of [1, -1]) for (const off of [0, 0.115]) { // tips flush in the valance
        const ty = yb + 0.105, tz = zs * (Math.min(wz - 0.14, LO.zAt(x0 + 0.02, yb + 0.1) - 0.1) - 0.09 - off), tx = x0 - 0.022;
        g.add(rod([tx, ty, tz], [x0 + 0.06, ty, tz], 0.042, 14, M.chrome, 'tip'));
        const hole = mesh(new THREE.CircleGeometry(0.032, 14), M.dark, 'tipHole'); hole.position.set(tx - 0.001, ty, tz); hole.rotation.y = -Math.PI / 2; g.add(hole);
      }
      return g;
    }
    const ext = S.bumperOut, wrap = Math.max(0.07, Math.min(0.26, (front ? roomF : roomR) - 0.02));
    const poly = [
      // the chamfer passes OUTSIDE the fender's own corner (x0, W), or the wing shows through the bumper
      [x0 - s * wrap, -W - 0.02], [x0 - s * 0.035, -W - 0.028], [x0 + s * (ext * 0.55 + 0.004), -W + 0.012],
      [x0 + s * ext, -W + 0.1], [x0 + s * ext, W - 0.1], [x0 + s * (ext * 0.55 + 0.004), W - 0.012],
      [x0 - s * 0.035, W + 0.028], [x0 - s * wrap, W + 0.02], [x0 - s * wrap, W - 0.03], [x0 - s * 0.03, W - 0.06],
      [x0 - s * 0.03, -W + 0.06], [x0 - s * wrap, -W + 0.03],
    ];
    if (!front) poly.reverse();
    const g = new THREE.Group(); g.name = front ? 'frontBumper' : 'rearBumper';
    g.add(topExtrude(poly, S.bumperY, S.bumperY + S.bumperH, 0.02, M.bumper, 'bumperBar'));
    // dark lower valance under the bar
    g.add(cbox(x0 - s * 0.12 - 0.04, x0 - s * 0.12 + 0.04, S.sillY + 0.02, S.bumperY + 0.01, -W + 0.15, W - 0.15, 0.01, M.dark, 'valance'));
    const xf = x0 + s * (ext + 0.004), y0 = S.bumperY + 0.03, y1 = S.bumperY + S.bumperH - 0.025;
    if (front) {
      const deep = S.bumperH > 0.3, xb = x0 + ext, ph = Math.min(0.11, S.bumperH - 0.03), py = deep ? S.bumperY + S.bumperH - 0.11 : S.bumperY + S.bumperH / 2;
      const light = new THREE.Color(S.colors.bumper ?? S.colors.trim).getHSL({}).l > 0.35;
      if (S.frontPlate !== false) g.add(numberPlate(xb + 0.006, py, 0.42, ph, 1));
      if (!deep) {
        const sy = S.bumperY + S.bumperH * 0.5;
        for (const sd of [1, -1]) {
          if (S.indicators === false || !light) g.add(cbox(xb - 0.01, xb + 0.007, sy - 0.012, sy + 0.012, sd > 0 ? 0.25 : -(W - 0.11), sd > 0 ? W - 0.11 : -0.25, 0.004, light ? M.dark : M.chrome, 'bumperStrip'));
          if (S.overriders) g.add(hull([[xb - 0.02, S.bumperY - 0.02, sd * 0.32 - 0.035], [xb - 0.02, S.bumperY - 0.02, sd * 0.32 + 0.035], [xb - 0.02, S.bumperY + S.bumperH + 0.045, sd * 0.32 - 0.035], [xb - 0.02, S.bumperY + S.bumperH + 0.045, sd * 0.32 + 0.035],
            [xb + 0.045, S.bumperY + 0.015, sd * 0.32 - 0.022], [xb + 0.045, S.bumperY + 0.015, sd * 0.32 + 0.022], [xb + 0.035, S.bumperY + S.bumperH + 0.02, sd * 0.32 - 0.022], [xb + 0.035, S.bumperY + S.bumperH + 0.02, sd * 0.32 + 0.022]], M.bumper, 'overrider'));
        }
      }
      if (S.chinH) { // air dam under the bumper: body-colour panel, mesh mouth, round or slot fog lamps
        const y1 = S.bumperY + 0.012, y0c = S.bumperY - S.chinH, xc = x0 + ext * 0.35, wz = W - 0.06, mat = S.chinDark ? M.dark : M.body, cz = wz - 0.3, ym = (y0c + y1) / 2 - 0.004;
        const cp = []; for (const y of [y0c, y1]) { const b = y === y0c ? 0.03 : 0; for (const sd of [1, -1]) cp.push([xc - b, y, sd * (wz - 0.1)], [xc - 0.09 - b, y, sd * wz], [xc - 0.2, y, sd * wz]); }
        g.add(hull(cp, mat, 'chin'));
        g.add(octPrism(xc - 0.03, xc + 0.003, y0c + 0.02, y1 - 0.022, -cz, cz, 0.02, M.dark, 'chinMouth'), lattice(xc + 0.0045, y0c + 0.026, y1 - 0.028, -cz + 0.01, cz - 0.01, 0.045, 0.006, M.meshBar, 'intakeMesh', 0.015));
        const fr = Math.min(0.05, S.chinH * 0.36);
        for (const sd of [1, -1]) if (S.fogs !== false) roundLamp(g, xc - 0.012, ym, sd * (cz + 0.09), fr, { rim: 0.006, bezel: M.dark });
        g.add(cbox(xc - 0.1, xc + 0.02, y0c - 0.012, y0c + 0.008, -(wz - 0.1), wz - 0.1, 0.005, M.dark, 'lip'));
      }
      if (S.spotlights) for (const sd of [1, -1]) { // rally-style driving lamps standing on the bumper
        const r = 0.062, z = sd * 0.235, y = S.bumperY + S.bumperH + r + 0.012; g.add(cbox(xb - 0.05, xb - 0.02, y - r - 0.02, y, z - 0.014, z + 0.014, 0.004, M.dark, 'lampStay')); roundLamp(g, xb - 0.005, y, z, r, { rim: 0.008 });
      }
      if (S.towHooks) for (const sd of [1, -1]) { const t = mesh(new THREE.TorusGeometry(0.035, 0.011, 6, 12), M.tail, 'towHook'); t.position.set(xb + 0.01, S.bumperY - 0.015, sd * 0.42); g.add(t); }
    }
    if (front && S.bumperIntake) { // wide dark lower intake + skid plate (SUV)
      const iw = W - 0.42, ix = x0 + ext + 0.004;
      g.add(lattice(ix + 0.0015, S.bumperY + 0.082, S.bumperY + 0.188, -iw + 0.1, iw - 0.1, 0.05, 0.006, M.meshBar, 'intakeMesh', 0.03));
      for (const sd of [1, -1]) { // corner vent with a slim fog light
        const za = sd * (W - 0.33), zb = sd * (W - 0.115), a = Math.min(za, zb), b = Math.max(za, zb);
        g.add(octPrism(ix - 0.03, ix, S.bumperY + 0.09, S.bumperY + 0.26, a, b, 0.03, M.dark, 'cornerVent'));
        for (const y of [0.13, 0.17]) g.add(cbox(ix - 0.01, ix + 0.007, S.bumperY + y - 0.005, S.bumperY + y + 0.005, a + 0.025, b - 0.025, 0.002, M.meshBar, 'blade'));
        const fog = cbox(ix - 0.01, ix + 0.009, S.bumperY + 0.208, S.bumperY + 0.226, a + 0.03, b - 0.03, 0.004, M.lamp, 'fog'); g.add(fog); lights.head.push(fog);
      }
      g.add(octPrism(xf - 0.03, xf, S.bumperY + 0.07, S.bumperY + 0.2, -(W - 0.42), W - 0.42, 0.04, M.dark, 'bumperIntake'));
      g.add(cbox(xf - 0.03, xf + 0.004, S.bumperY + 0.015, S.bumperY + 0.055, -(W - 0.3), W - 0.3, 0.008, M.skid, 'skidPlate'));
    }
    if (front && S.intakes) {
      // central + two side intakes (dark recesses with a bar) and a low splitter
      g.add(octPrism(Math.min(xf, xf - s * 0.03), Math.max(xf, xf - s * 0.03), y0, y1, -0.34, 0.34, 0.03, M.dark, 'intakeC'));
      for (const zs of [1, -1]) g.add(octPrism(Math.min(xf, xf - s * 0.03), Math.max(xf, xf - s * 0.03), y0 - 0.01, y1 + 0.03, Math.min(zs * 0.42, zs * (W - 0.24)), Math.max(zs * 0.42, zs * (W - 0.24)), 0.045, M.dark, 'intakeS'));
      g.add(cbox(x0 - 0.25, x0 + ext + 0.05, S.bumperY - 0.03, S.bumperY + 0.0, -(W - 0.08), W - 0.08, 0.008, M.pillar, 'splitter'));
    }
    if (!front && S.quadTips) for (const zs of [1, -1]) for (const off of [0, 0.13]) { // quad exhaust tips in the bumper
      const ty = S.bumperY + 0.1, tz = zs * (W - 0.3 - off), tx = x0 - ext - 0.025;
      g.add(rod([tx, ty, tz], [x0 + 0.12, ty, tz], 0.048, 12, M.chrome, 'tip'));
      const hole = mesh(new THREE.CircleGeometry(0.036, 12), M.dark, 'tipHole'); hole.position.set(tx - 0.001, ty, tz); hole.rotation.y = -Math.PI / 2; g.add(hole);
    }
    if (!front && S.diffuser) {
      const dx0 = x0 - ext - 0.01, dx1 = x0 + 0.32, dy1 = S.bumperY + 0.07, dz = W - 0.22;
      g.add(cbox(dx0, dx1, S.sillY - 0.02, dy1, -dz, dz, 0.01, M.pillar, 'diffuser'));
      for (let i = 0; i < 6; i++) { const z = lerp(-dz + 0.08, dz - 0.08, i / 5); g.add(hull([[dx0 - 0.005, S.sillY - 0.03, z - 0.008], [dx0 - 0.005, S.sillY - 0.03, z + 0.008], [dx0 - 0.005, dy1 - 0.01, z - 0.008], [dx0 - 0.005, dy1 - 0.01, z + 0.008], [dx1, S.sillY + 0.03, z - 0.008], [dx1, S.sillY + 0.03, z + 0.008]], M.dark, 'fin')); }
    }
    return g;
  };
  parts.frontBumper = bumper(true); parts.rearBumper = bumper(false);
  if (S.indicators) for (const m of parts_indicators) parts.frontBumper.add(m);
  body.add(parts.frontBumper, parts.rearBumper);
  // where the plate lives: 'bumper' (70s cars, SUV) or 'panel' (between the lamps: saloons, hatches)
  const plateOn = S.plateOn ?? (LO && !isSpyder && !S.quadTips ? 'panel' : 'bumper');
  if (plateOn === 'bumper') {
    const ph = Math.min(S.bumperH - 0.045, 0.115), py = S.quadTips ? LO.prof(S.rearX)[0][1] + 0.19 + ph / 2 + 0.02 : isSpyder ? S.bumperY + S.bumperH - 0.02 : S.bumperY + S.bumperH / 2;
    parts.rearBumper.add(numberPlate(LO ? S.rearX - 0.004 : S.rearX - S.bumperOut - 0.004, py, 0.42, ph));
  }
  if (!LO) { // rubbing strip along the rear bumper, split by the plate, and low corner reflectors on deep bumpers
    const bx = S.rearX - S.bumperOut, by = S.bumperY + S.bumperH * (S.bumperH > 0.3 ? 0.78 : 0.5), zi = plateOn === 'bumper' && S.bumperH <= 0.3 ? 0.27 : 0.0;
    for (const sd of [1, -1]) {
      parts.rearBumper.add(cbox(bx - 0.007, bx + 0.01, by - 0.013, by + 0.013, sd > 0 ? zi : -(W - 0.11), sd > 0 ? W - 0.11 : -zi, 0.004, S.colors.bumper != null && S.bumperH <= 0.3 && new THREE.Color(S.colors.bumper).getHSL({}).l < 0.3 ? M.chrome : M.dark, 'bumperStrip'));
      if (S.bumperH > 0.3) {
        parts.rearBumper.add(cbox(bx - 0.007, bx + 0.01, S.bumperY + 0.085, S.bumperY + 0.115, sd > 0 ? W - 0.36 : -(W - 0.12), sd > 0 ? W - 0.12 : -(W - 0.36), 0.004, M.tail, 'reflector'));
        parts.rearBumper.add(octPrism(bx - 0.006, bx + 0.02, S.bumperY + 0.018, S.bumperY + 0.07, sd > 0 ? 0 : -(W - 0.12), sd > 0 ? W - 0.12 : 0, 0.012, M.flare, 'lowerValance'));
      }
    }
  }

  // Tail panel + lamps
  const tail = new THREE.Group(); tail.name = 'tail'; body.add(tail); const tailGrp = tail;
  const bedFloorY = S.bedFloorY ?? S.wheelR + 0.3;
  const tailTop = hasLid ? S.deckY - 0.02 : isHatch ? S.bumperY + S.bumperH + 0.04 : bedFloorY - 0.02;
  if (!LO) tail.add(cbox(S.rearX - 0.01, S.rearX + 0.12, S.sillY + 0.05, tailTop, -(W - T + 0.005), W - T + 0.005, 0.02, M.body, 'tailBody'));
  const ty0 = S.bumperY + S.bumperH + 0.035, ty1 = S.deckY - 0.10;
  // One multi-chamber lamp on a flat tail: dark housing, optional bright frame, then coloured cells with real gaps.
  // cells: [material key, u0, u1, v0, v1] in fractions of the lamp (u: 0 = inner end .. 1 = outer end, v: 0 = bottom).
  const cellLamp = (side, zi, zo, y0, y1, cells, frame) => {
    const x = S.rearX, box = (xa, xb, a, b, c, d, ch, mat, nm) => cbox(xa, xb, c, d, Math.min(side * a, side * b), Math.max(side * a, side * b), ch, mat, nm);
    if (frame) tail.add(box(x - 0.03, x, zi - 0.014, zo + 0.014, y0 - 0.014, y1 + 0.014, 0.006, frame, 'lampFrame'));
    tail.add(box(x - 0.036, x, zi, zo, y0, y1, 0.005, M.dark, 'lampHousing'));
    for (const [k, u0, u1, v0, v1] of cells) {
      const g = 0.005, c = box(x - 0.05, x - 0.02, lerp(zi, zo, u0) + g, lerp(zi, zo, u1) - g, lerp(y0, y1, v0) + g, lerp(y0, y1, v1) - g, 0.007, M[k], k === 'tail' ? 'tailLamp' : 'tailCell');
      tail.add(c); if (k === 'tail') lights.tail.push(c);
    }
  };
  if (isNotch && !LO) {
    if (S.tailStyle === 'eighties') { // body-colour panel, wide chambered lamps, recessed plate between them
      const lw = 0.36, zo = W - 0.075, zi = zo - lw;
      for (const side of [1, -1]) cellLamp(side, zi, zo, ty0 + 0.02, ty1 + 0.015, [
        ['amber', 0.52, 1, 0.66, 1], ['tail', 0.52, 1, 0, 0.64], ['reverse', 0, 0.5, 0.66, 1], ['tail', 0, 0.5, 0.34, 0.64], ['tailDark', 0, 0.5, 0, 0.32]]);
      tail.add(octPrism(S.rearX - 0.014, S.rearX, ty0 + 0.015, ty1 + 0.02, -(zi - 0.02), zi - 0.02, 0.02, M.dark, 'plateRecess'));
      tail.add(numberPlate(S.rearX - 0.016, (ty0 + ty1) / 2 + 0.005, 0.5, 0.12));
      tail.add(cbox(S.rearX - 0.026, S.rearX - 0.008, ty1 + 0.022, ty1 + 0.036, -(zi - 0.04), zi - 0.04, 0.004, M.chrome, 'bootHandle'));
    } else { // 70s: bright frame round a finned dark panel, three upright chambers per side, round badge-free lock
      tail.add(cbox(S.rearX - 0.022, S.rearX, ty0 - 0.012, ty1 + 0.012, -(W - 0.055), W - 0.055, 0.006, M.chrome, 'tailChromeBand'));
      const zo = W - 0.075, zi = zo - 0.37;
      tail.add(cbox(S.rearX - 0.03, S.rearX, ty0, ty1, -zi, zi, 0.005, M.grille, 'tailPanel'));
      for (const side of [1, -1]) cellLamp(side, zi, zo, ty0, ty1, [['reverse', 0, 0.2, 0, 1], ['tail', 0.2, 0.47, 0, 1], ['tail', 0.47, 0.735, 0, 1], ['tail', 0.735, 1, 0, 1]]);
      const nf = 6; for (let i = 0; i < nf; i++) { const y = lerp(ty0 + 0.025, ty1 - 0.025, i / (nf - 1)); tail.add(cbox(S.rearX - 0.04, S.rearX - 0.02, y - 0.005, y + 0.005, -zi + 0.012, zi - 0.012, 0.002, M.chrome, 'rib')); }
      const lock = cyl(0.035, 0.04, 0.03, 12, M.chrome, 'bootLock'); lock.rotation.z = Math.PI / 2; lock.position.set(S.rearX - 0.042, (ty0 + ty1) / 2, 0); tail.add(lock);
    }
  } else if (isSpyder || LO) {
    const tail = tgDeco || tailGrp; // lofted hatch: lamps + band ride on the tailgate
    // smoked lens lying ON the skin and wrapping the corner, with bright LED lines inside it
    const lyTop = isSpyder ? Math.min(S.deckY - 0.04, LO.prof(S.rearX)[3][1] - 0.012) : LO.prof(S.rearX)[2][1] + 0.012;
    const W = isSpyder ? LO.wMax(S.rearX + 0.03) - 0.02 : LO.zAt(S.rearX + 0.01, lyTop - 0.02) - 0.01; // tail width at lamp height
    const hh = S.tailLampH ?? 0.11, zi = W - (S.tailLampW ?? 0.36), wr = isSpyder ? 0.16 : S.tailWrap ?? 0.26, sig = S.tailSig ?? 'double';
    const hi = (t) => lyTop + 0.004 * t, lo = (t) => lyTop - hh + hh * 0.55 * t ** 2.5, sub = (a, b) => [(t) => lerp(lo(t), hi(t), a), (t) => lerp(lo(t), hi(t), b)];
    for (const side of [1, -1]) {
      const add = (m, lit) => { tail.add(m); if (lit) lights.tail.push(m); };
      if (hh < 0.07) { add(LO.ribbon(-1, side, zi, wr, lo, hi, 0.006, M.tail, 'tailLamp'), true); continue; }
      add(LO.ribbon(-1, side, zi, wr, lo, hi, 0.004, M.dark, 'tailHousing'));
      add(LO.ribbon(-1, side, zi + 0.012, wr * 0.93, ...sub(0.1, 0.9), 0.007, M.tailDark, 'tailLens'));
      add(LO.ribbon(-1, side, zi + 0.012, wr * 0.9, ...sub(0.66, 0.84), 0.011, M.tail, 'tailLamp'), true);
      if (sig !== 'bar') add(LO.ribbon(-1, side, zi + 0.012, wr * 0.55, ...sub(0.16, 0.3), 0.011, M.tail, 'tailLampLow'), true);
      const x = S.rearX - 0.013, ya = lerp(lo(0), hi(0), 0.18), yb = lerp(lo(0), hi(0), 0.82);
      const box = (z0, z1, y0, y1, mat, nm) => cbox(x, x + 0.012, y0, y1, Math.min(side * z0, side * z1), Math.max(side * z0, side * z1), 0.003, mat, nm);
      if (sig === 'c') add(box(zi + 0.012, zi + 0.03, ya, yb, M.tail, 'tailLampC'), true); // closes the two lines into a C
      add(box(zi + 0.05, zi + 0.14, lerp(ya, yb, 0.3), lerp(ya, yb, 0.62), M.reverse, 'reverseLamp'));
    }
    const y0 = lyTop - (hh < 0.07 ? hh - 0.005 : hh * 0.42);
    if (S.tailBar || hh < 0.07 || S.quadTips) tail.add(cbox(S.rearX - 0.012, S.rearX + 0.01, y0, lyTop - 0.004, -zi, zi, 0.004, M.pillar, 'tailBand'));
    if (S.tailBar) { const m = cbox(S.rearX - 0.017, S.rearX, lyTop - hh * 0.32, lyTop - hh * 0.18, -zi, zi, 0.003, M.tail, 'tailBar'); tail.add(m); lights.tail.push(m); }
    if (plateOn === 'panel') { // recess with the plate, on the boot lid / tailgate
      const py1 = lyTop - (S.tailBar ? hh * 0.5 : hh * 0.35), py0 = Math.max(py1 - 0.19, (tgCut || S.bumperY + S.bumperH) + 0.015), pc = (py0 + py1) / 2 - 0.006;
      tail.add(octPrism(S.rearX - 0.006, S.rearX + 0.02, py0, py1, -0.31, 0.31, 0.03, M.dark, 'plateRecess'));
      tail.add(numberPlate(S.rearX - 0.007, pc, 0.44, Math.min(0.11, py1 - py0 - 0.06)));
    }
    if (!S.diffuser) { // lower bumper: dark valance, reflectors
      const P = LO.prof(S.rearX), yb = P[0][1], vz = LO.zAt(S.rearX, yb + 0.1) - 0.09, vh = S.valanceH ?? 0.12;
      parts.rearBumper.add(octPrism(S.rearX - 0.007, S.rearX + 0.03, yb + 0.004, yb + vh, -vz, vz, 0.035, M.flare.color.getHSL({}).l < 0.2 ? M.flare : M.dark, 'valanceLower'));
      for (const sd of [1, -1]) parts.rearBumper.add(cbox(S.rearX - 0.01, S.rearX + 0.01, yb + vh + 0.03, yb + vh + 0.048, sd > 0 ? vz - 0.2 : -vz + 0.01, sd > 0 ? vz - 0.01 : -vz + 0.2, 0.004, M.tail, 'reflector'));
      for (const z of [-0.16, 0, 0.16]) parts.rearBumper.add(cbox(S.rearX - 0.02, S.rearX + 0.01, yb + 0.01, yb + vh * 0.7, z - 0.008, z + 0.008, 0.003, M.dark, 'fin'));
    }
    if (S.tailMesh) { // black mesh panel across the tail with horizontal louvres
      const my0 = S.bumperY + S.bumperH + 0.03, my1 = S.deckY - 0.12, mz = W - 0.16;
      tail.add(octPrism(S.rearX - 0.014, S.rearX + 0.02, my0, my1, -mz, mz, 0.05, M.dark, 'tailMesh'));
      for (let i = 1; i < 7; i++) { const y = lerp(my0, my1, i / 7); tail.add(cbox(S.rearX - 0.022, S.rearX, y - 0.007, y + 0.007, -mz + 0.05, mz - 0.05, 0.003, M.flare, 'louvre')); }
    }
  } else {
    // upright corner lamps (hatch / pickup / SUV): dark housing wrapping the corner, stacked chambers with gaps
    const yT = S.deckY - 0.05, wx0 = Math.min(0.09, roomR - 0.03), wx1 = Math.min(0.06, roomR - 0.04);
    const lamp = (side, v0, v1, off, mat, nm) => {
      const pts = [];
      for (const v of [v0, v1]) { const y = lerp(ty0, yT, v), wx = lerp(wx0, wx1, v) - (off > 0 ? 0.008 : 0);
        pts.push([S.rearX - 0.022 - off, y, side * (W - T - 0.004 + (off > 0 ? 0.008 : 0))], [S.rearX - 0.022 - off, y, side * (W - 0.012)], [S.rearX - 0.008, y, side * (W + 0.005 + off)], [S.rearX + wx, y, side * (W + 0.005 + off)], [S.rearX + 0.02, y, side * (W - T)]); }
      const m = hull(pts, mat, nm); tail.add(m); return m;
    };
    const cells = S.tailCells ?? [['tail', 0.46, 0.97], ['amber', 0.25, 0.44], ['reverse', 0.04, 0.23]];
    for (const side of [1, -1]) {
      lamp(side, -0.02, 1.02, 0, S.tailFrame ? M.chrome : M.dark, 'lampHousing');
      for (const [k, v0, v1] of cells) { const m = lamp(side, v0, v1, 0.008, M[k], k === 'tail' ? 'tailLamp' : 'tailCell'); if (k === 'tail') lights.tail.push(m); }
    }
  }

  // ============ Interior tub ============
  const interior = new THREE.Group(); interior.name = 'interior'; body.add(interior);
  const IW = LO ? LO.wMax(0) - 0.075 : W - T - 0.005; // lofted sides tuck in at the sill
  const cabRearX = isPickup ? S.roofRearX - 0.06 : isSpyder ? S.doorRearX + 0.02 : S.rearGlassBaseX + 0.1;
  // full width only between the wheel arches; a narrow centre strip runs past them (else trim shows in the arch)
  const arR = S.axleRearX + S.archR + 0.03, arF = S.axleFrontX - S.archR - 0.03, IN = 0.54;
  interior.add(cbox(Math.max(cabRearX, arR), Math.min(S.cowlX + 0.05, arF), S.sillY + 0.008, S.sillY + 0.07, -(IW - 0.03), IW - 0.03, 0.01, M.interior, 'floor'));
  if (cabRearX < arR) interior.add(cbox(cabRearX, arR + 0.02, S.sillY - 0.02, S.sillY + 0.07, -IN, IN, 0.01, M.interior, 'floorRear'));
  interior.add(cbox(Math.max(-0.9, cabRearX + 0.05), 0.7, S.sillY + 0.05, S.sillY + 0.2, -0.09, 0.09, 0.03, M.interior, 'tunnel'));
  // engine-bay floor + firewall
  interior.add(cbox(S.cowlX - 0.02, S.frontX - 0.1, S.sillY + 0.08, S.sillY + 0.13, -IW, IW, 0.01, M.dark, 'bayFloor'));
  if (LO) { // curved car: the top edge follows the skin 2 cm below it (a flat-topped wall comes out in front of the screen)
    const x0 = S.cowlX - 0.04, x1 = S.cowlX + 0.06, n = 16, top = (z) => Math.min(S.hoodRearY - 0.02, Math.min(LO.topAt(x0, z), LO.topAt(x1, z)) - 0.022);
    for (let i = 0; i < n; i++) { const pts = []; for (const z of [lerp(-IW, IW, i / n), lerp(-IW, IW, (i + 1) / n)]) for (const x of [x0, x1]) pts.push(V(x, S.sillY + 0.07, z), V(x, top(z), z)); interior.add(hull(pts, M.dark, 'firewall')); }
  } else interior.add(cbox(S.cowlX - 0.04, S.cowlX + 0.06, S.sillY + 0.07, S.hoodRearY - 0.02, -IW, IW, 0.01, M.dark, 'firewall'));
  // dashboard
  // dash: on a spyder whose screen sits ahead of the door opening, it must end at the opening, or its wide top
  // pokes through the fender humps beside the windshield (seen as black flaps at the glass corners)
  const dF = isSpyder ? Math.min(S.cowlX - 0.05, S.doorFrontX + 0.03) : S.cowlX - 0.05, dW = isSpyder ? Math.min(IW, LO ? LO.zAt(dF, S.beltY - 0.05) - 0.06 : IW) : IW;
  const dT = isSpyder ? dW : Math.min(dW, S.ghBaseHalf - 0.055); // the part above the belt stays inside the side glass
  interior.add(hull([
    [dF, S.beltY - 0.18, -dW], [dF, S.beltY - 0.18, dW],
    [dF, S.beltY + 0.02, -dT], [dF, S.beltY + 0.02, dT],
    [dF - 0.25, S.beltY + 0.0, -dT], [dF - 0.25, S.beltY + 0.0, dT],
    [dF - 0.31, S.beltY - 0.12, -dW], [dF - 0.31, S.beltY - 0.12, dW],
  ], M.interior, 'dash'));
  // line of the roof, then the rear glass: nothing inside may rise above it
  const topLine = (x) => (x >= S.roofRearX ? roofAt(x) : lerp(roofR, S.deckY, clamp01((S.roofRearX - x) / (S.roofRearX - S.rearGlassBaseX))));
  const seat = (x, z, w, bench) => {
    const g = new THREE.Group(); g.name = bench ? 'rearSeat' : 'seat';
    const cy0 = S.sillY + 0.07, cy1 = S.sillY + 0.27, bh = bench ? Math.min(0.5, topLine(x - 0.38) - 0.09 - cy1) : 0.5;
    g.add(cbox(x - 0.22, x + 0.26, cy0, cy1, z - w / 2, z + w / 2, 0.04, M.seat, 'cushion'));
    g.add(hull([
      [x - 0.30, cy1 - 0.02, z - w / 2], [x - 0.30, cy1 - 0.02, z + w / 2], [x - 0.16, cy1 - 0.02, z - w / 2], [x - 0.16, cy1 - 0.02, z + w / 2],
      [x - 0.38, cy1 + bh - 0.02, z - w / 2 + 0.03], [x - 0.38, cy1 + bh - 0.02, z + w / 2 - 0.03], [x - 0.26, cy1 + bh, z - w / 2 + 0.03], [x - 0.26, cy1 + bh, z + w / 2 - 0.03],
    ], M.seat, 'backrest'));
    if (!bench) g.add(cbox(x - 0.39, x - 0.29, cy1 + 0.5, cy1 + 0.66, z - 0.13, z + 0.13, 0.025, M.seat, 'headrest'));
    return g;
  };
  // Inner side panels: short convex segments that follow a curved body and step up over the wheelhouse dome.
  const zInner = (x, y) => (LO ? Math.min(IW, LO.zAt(x, y) - 0.045) : W - T - 0.005);
  const sideTrim = (xa, xb, yLo, yHi, parent, name) => {
    const r = S.archR + 0.03, cx = S.axleRearX, n = Math.max(2, Math.ceil((xb - xa) / 0.08));
    const low = (x) => { const dx = Math.abs(x - cx); return dx < r ? Math.max(yLo, S.archCY + Math.sqrt(r * r - dx * dx) - 0.012) : yLo; };
    for (const side of [1, -1]) for (let i = 0; i < n; i++) {
      const pts = [];
      for (const x of [lerp(xa, xb, i / n), lerp(xa, xb, (i + 1) / n)]) for (const y of [Math.min(low(x), yHi - 0.02), yHi]) { const z = zInner(x, y) + 0.005; pts.push([x, y, side * z], [x, y, side * (z - 0.03)]); }
      parent.add(hull(pts, M.interior, name));
    }
  };
  // rear passenger side panels, so the painted skin never shows inside the cabin
  if (!isPickup && !isSpyder) sideTrim(isHatch ? S.doorRearX - 0.80 : S.rearGlassBaseX + 0.04, S.doorRearX - 0.03, S.sillY + 0.06, S.beltY - 0.02, interior, 'rearSideTrim');
  // steering wheel position first: seats are placed relative to it on low cars
  const lowScreen = S.roofY - S.beltY < 0.4;
  const swY = S.beltY + (lowScreen ? -0.02 : 0.04);
  const swX = lowScreen ? Math.min(S.cowlX - 0.42, aLineX(swY + 0.16) - 0.22) : Math.min(S.cowlX - 0.42, aLineX(S.beltY + 0.2) - 0.24);
  const seatX = lowScreen ? Math.min((S.doorFrontX + S.doorRearX) / 2 - 0.05, swX - 0.12) : (S.doorFrontX + S.doorRearX) / 2 - 0.05;
  interior.add(seat(seatX, -0.37, 0.5, false), seat(seatX, 0.37, 0.5, false));
  const rearSeatX = S.doorRearX - 0.42, rearBackX = rearSeatX - 0.38;
  if (!isPickup && !isSpyder) interior.add(seat(rearSeatX, 0, rearSeatX - 0.40 < arR ? Math.min(2 * IW - 0.1, 1.1) : 2 * IW - 0.16, true));
  if (isNotch) {
    interior.add(cbox(S.rearGlassBaseX - 0.02, S.rearGlassBaseX + 0.35, S.deckY - 0.04, S.deckY, -Math.min(IW, ghHalf(S.deckY) - 0.052), Math.min(IW, ghHalf(S.deckY) - 0.052), 0.01, M.interior, 'parcelShelf'));
    // trunk tub: floor + bulkhead so the boot reads as a real space
    interior.add(cbox(S.rearX + 0.1, S.rearGlassBaseX + 0.02, S.wheelR + 0.26, S.wheelR + 0.3, -IW, IW, 0.01, M.dark, 'trunkFloor'));
    interior.add(cbox(S.rearGlassBaseX - 0.02, S.rearGlassBaseX + 0.03, S.wheelR + 0.26, S.deckY - 0.02, -IW, IW, 0.005, M.dark, 'trunkBulkhead'));
  } else if (isSpyder) {
    // bulkhead behind the seats, fixed deck up to the engine cover, two roll hoops
    const cb = cabRearX, lidX = S.rearGlassBaseX;
    interior.add(cbox(cb - 0.06, cb, S.sillY + 0.05, S.beltY, -IW, IW, 0.01, M.interior, 'bulkhead'));
    const dpts = [];
    for (const x of [cb - 0.06, lidX - 0.035]) for (const z of [-(W - T + 0.004), W - T + 0.004]) dpts.push(V(x, quarterTopY(x), z), V(x, quarterTopY(x) - 0.06, z));
    if (LO) body.add(LO.skin(lidX - 0.024, S.doorRearX - 0.008, 5, 7, [1, -1], M.body, 'rearDeck'));
    else body.add(hull(dpts, M.body, 'rearDeck'));
    for (const zc of [-0.37, 0.37]) {
      const b0 = cb - 0.03, b1 = lidX - 0.04, t0 = cb - 0.08, t1 = cb - 0.22, yt = S.roofY + 0.03;
      body.add(hull([[b0, quarterTopY(b0), zc - 0.21], [b0, quarterTopY(b0), zc + 0.21], [b1, quarterTopY(b1), zc - 0.2], [b1, quarterTopY(b1), zc + 0.2],
        [t0, yt - 0.04, zc - 0.14], [t0, yt - 0.04, zc + 0.14], [t1, yt, zc - 0.14], [t1, yt, zc + 0.14], [b1 + 0.01, yt - 0.06, zc - 0.14], [b1 + 0.01, yt - 0.06, zc + 0.14]], M.body, 'rollHoop'));
      body.add(cbox(t1 - 0.02, t0 + 0.01, yt - 0.012, yt + 0.008, zc - 0.1, zc + 0.1, 0.006, M.pillar, 'hoopCap'));
    }
    interior.add(cbox(S.rearX + 0.2, lidX, S.sillY + 0.06, S.sillY + 0.1, -IW, IW, 0.01, M.dark, 'engineBayFloor'));
  } else if (isHatch) {
    // trimmed load space: carpet floor, side trims following the body, arch humps, load lip + scuff plate,
    // bench back filler, floor rails and tie-down rings (seen through the open tailgate)
    const boot = new THREE.Group(); boot.name = 'boot'; interior.add(boot);
    const carpet = M.interior.clone(); carpet.color.lerp(new THREE.Color(0x6a655d), 0.35); carpet.roughness = 1;
    const sillTop = LO ? tgCut : S.bumperY + S.bumperH + 0.04;
    const bx0 = S.rearX + (LO ? 0.12 : 0.04), bx1 = rearBackX + 0.02;
    const fy = Math.min(S.wheelR + 0.24, sillTop - 0.09);
    const zw = (x, y) => LO ? Math.min(IW, LO.zAt(x, y) - 0.045) : W - T - 0.005; // inside of the body side
    const yTop = LO ? Math.min(S.beltY - 0.03, LO.prof(S.rearX + 0.1)[2][1] - 0.02) : S.beltY - 0.03;
    const fw = Math.min(zw(bx0 - 0.03, fy - 0.03), zw(bx1, fy)) - 0.02;
    const ax0 = S.axleRearX - S.archR - 0.03, ax1 = arR; // the wheelhouse span: floor and trims stop there, the hump covers it
    boot.add(cbox(bx0, bx1, fy - 0.045, fy, -IN, IN, 0.008, carpet, 'bootFloor'));
    for (const side of [1, -1]) for (const [a, b] of [[bx0, Math.min(bx1, ax0)], [Math.max(bx0, ax1), bx1]]) if (b - a > 0.04)
      boot.add(cbox(a, b, fy - 0.045, fy, Math.min(side * (IN - 0.02), side * fw), Math.max(side * (IN - 0.02), side * fw), 0.008, carpet, 'bootFloorSide'));
    sideTrim(bx0, bx1, fy - 0.04, yTop, boot, 'bootTrim');
    // same dome as the wheelhouse liner, one centimetre bigger and front-faced: seen from the boot, invisible from the arch
    for (const side of [1, -1]) {
      // open shell (arc + inner wall, no outer cap): a closed hull would show its trim colour in the wheel arch
      const r = S.archR + 0.022, y0 = fy - 0.045, HI = Math.min(IN, S.trackHalf - 0.27 - 0.115), // inner wall clears the coilover
        L = [[S.axleRearX + r, y0]], pos = [], put = (...v) => { for (const p of side < 0 ? v : [v[0], v[2], v[1]]) pos.push(p[0], p[1], side * p[2]); };
      for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10, y = S.archCY + r * Math.sin(a); if (y > y0) L.push([S.axleRearX + r * Math.cos(a), y]); }
      L.push([S.axleRearX - r, y0]);
      for (let i = 0; i < L.length - 1; i++) {
        const [xa, ya] = L[i], [xb, yb] = L[i + 1], A = [xa, ya, HI], B = [xb, yb, HI], C = [xb, yb, zw(xb, yb) + 0.02], D = [xa, ya, zw(xa, ya) + 0.02];
        put(A, C, B); put(A, D, C); put([S.axleRearX, y0, HI], A, B);
      }
      const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.computeVertexNormals();
      const hump = mesh(hg, M.interior, 'archHump'); hump.castShadow = false; boot.add(hump);
    }
    // load lip: inner rear wall up to the sill + a brushed scuff plate on top
    boot.add(cbox(bx0 - 0.03, bx0 + 0.025, fy - 0.045, sillTop - 0.012, -fw, fw, 0.006, M.interior, 'loadLip'));
    boot.add(cbox(bx0 - (LO ? 0.05 : 0.02), bx0 + 0.055, sillTop - 0.022, sillTop - 0.002, -(fw - 0.04), fw - 0.04, 0.006, M.chrome, 'scuffPlate'));
    // bench back filler down to the load floor
    boot.add(cbox(bx1 - 0.03, bx1 + 0.06, fy - 0.045, S.sillY + 0.28, -fw, fw, 0.008, M.interior, 'benchBack'));
    // floor rails + tie-down rings
    for (const zr of [-0.28, 0.28]) boot.add(cbox(bx0 + 0.06, bx1 - 0.06, fy, fy + 0.012, zr - 0.012, zr + 0.012, 0.004, M.chrome, 'floorRail'));
    for (const x of [bx0 + 0.12, bx1 - 0.12]) for (const zs of [1, -1]) {
      const ring = mesh(new THREE.TorusGeometry(0.024, 0.006, 6, 12), M.chrome, 'tieDown'); ring.rotation.x = Math.PI / 2; ring.position.set(x, fy + 0.006, zs * (fw - 0.09)); boot.add(ring);
    }
    // small boot lamp high on the left trim
    boot.add(cbox(lerp(bx0, bx1, 0.4) - 0.04, lerp(bx0, bx1, 0.4) + 0.04, yTop - 0.07, yTop - 0.04, -zw(lerp(bx0, bx1, 0.4), yTop - 0.05) + 0.03, -zw(lerp(bx0, bx1, 0.4), yTop - 0.05) + 0.045, 0.004, M.lamp, 'bootLamp'));
  } else {
    // pickup: cab back wall, bed floor, wheel tubs, bed-rail caps
    const cb = S.roofRearX - 0.08;
    interior.add(cbox(cb - 0.06, cb, S.sillY + 0.05, S.beltY + 0.01, -(W - T + 0.004), W - T + 0.004, 0.012, M.body, 'cabBack'));
    interior.add(cbox(S.rearX + 0.06, cb - 0.05, bedFloorY - 0.05, bedFloorY, -IW, IW, 0.01, M.interior, 'bedFloor'));
    for (let i = 0; i < 6; i++) { const z = lerp(-IW + 0.15, IW - 0.15, i / 5); interior.add(cbox(S.rearX + 0.12, cb - 0.1, bedFloorY, bedFloorY + 0.012, z - 0.025, z + 0.025, 0.004, M.chassis, 'bedRib')); }
    for (const side of [1, -1]) {
      interior.add(cbox(S.axleRearX - S.archR - 0.03, S.axleRearX + S.archR + 0.03, bedFloorY - 0.02, S.archCY + S.archR + 0.04, side * 0.5, side * (W - T + 0.004), 0.04, M.body, 'wheelTub'));
      interior.add(cbox(S.rearX + 0.02, cb, S.deckY - 0.005, S.deckY + 0.025, side * (W - T - 0.01), side * (W + 0.01), 0.008, M.body, 'bedRail'));
    }
  }
  // steering wheel
  const steeringWheel = new THREE.Group(); steeringWheel.name = 'steeringWheel';
  const swRim = mesh(new THREE.TorusGeometry(0.17, 0.022, 6, 14), M.dark, 'swRim');
  // Spokes lie IN the rim plane (torus = XY plane, axis = Z): one across, one down -> T/3-spoke wheel.
  const swSpoke = cbox(-0.16, 0.16, -0.016, 0.016, -0.012, 0.012, 0.004, M.dark, 'swSpoke');
  const swSpoke2 = cbox(-0.016, 0.016, -0.16, 0, -0.012, 0.012, 0.004, M.dark, 'swSpoke');
  const swHub = cyl(0.045, 0.045, 0.04, 8, M.dark, 'swHub'); swHub.rotation.x = Math.PI / 2;
  const swInner = new THREE.Group(); swInner.add(swRim, swSpoke, swSpoke2, swHub); swInner.rotation.y = Math.PI / 2;
  steeringWheel.add(swInner);
  // (swX/swY computed above: keeps the rim >= ~0.2 m behind the windshield on any preset)
  const swPivot = new THREE.Group(); swPivot.position.set(swX, swY, -0.37); swPivot.rotation.z = -0.45;
  swPivot.add(steeringWheel); interior.add(swPivot);
  // Column starts just in front of the hub (never behind the wheel) and runs into the dash.
  {
    const end = V(S.cowlX - 0.2, S.beltY - 0.08, -0.37), start = V(swX, swY, -0.37);
    start.addScaledVector(end.clone().sub(start).normalize(), 0.025);
    interior.add(rod(start.toArray(), end.toArray(), 0.024, 6, M.dark, 'column'));
  }
  // Gear lever: rod from the tunnel top to its tip; knob centred exactly on the tip.
  const leverBase = V(seatX + 0.24, S.sillY + 0.19, 0), leverTip = V(seatX + 0.28, S.sillY + 0.40, 0);
  interior.add(rod(leverBase.toArray(), leverTip.toArray(), 0.012, 6, M.chrome, 'gearLever'));
  const knob = mesh(new THREE.IcosahedronGeometry(0.034, 1), M.dark, 'knob'); knob.position.copy(leverTip);
  interior.add(knob);
  interior.add(cbox(leverBase.x - 0.06, leverBase.x + 0.06, S.sillY + 0.19, S.sillY + 0.215, -0.06, 0.06, 0.01, M.dark, 'gaiter'));

  // ============ Greenhouse (fixed) ============
  const gh = new THREE.Group(); gh.name = 'greenhouse'; body.add(gh);
  const inset = 0.05;
  const ROOFLIP = 0.012, ROOFSKIRT = 0.072; // roof edge: wider than the pillars by / hangs below the roof line by
  // Belt seal: closes the ledge between the side glass and the top of the body side, all along the windows.
  const beltSeal = (parent, side, xa, xb, name) => {
    const n = LO ? 8 : 1, zo = (x) => LO ? LO.prof(x)[5][0] + 0.02 : W - T + 0.012, yt = (x) => LO ? LO.prof(x)[5][1] - 0.002 : (x < S.doorRearX ? quarterTopY(x) : S.beltY) - 0.006;
    for (let i = 0; i < n; i++) {
      const pts = [];
      for (const x of [lerp(xa, xb, i / n), lerp(xa, xb, (i + 1) / n)]) { const y = yt(x), zi = ghHalf(S.beltY) - 0.05, z1 = Math.max(zo(x), ghHalf(S.beltY) + 0.01); pts.push(V(x, y, side * z1), V(x, y - 0.03, side * z1), V(x, Math.max(y, S.beltY) + 0.004, side * zi), V(x, y - 0.03, side * zi)); }
      parent.add(hull(pts, M.dark, name));
    }
  };
  // Roof: chamfered tapered cap.
  const rT = S.roofY, rB = S.roofY - 0.06;
  // Curved (wrap-around) windshield, spyder only: edges sweep back in plan by wsBow (base) -> wsBowTop (header),
  // and the glass bulges forward by wsBulge mid-height. Glass, header, base bar and A-pillars all use wsX(y, u).
  const wsCurved = isSpyder && S.wsBow != null;
  const wsT = (y) => clamp01((y - S.beltY) / (S.roofY - S.beltY));
  const wsX = (y, u) => aLineX(y) - lerp(S.wsBow ?? 0, S.wsBowTop ?? S.wsBow ?? 0, wsT(y)) * u * u + (S.wsBulge ?? 0) * 4 * wsT(y) * (1 - wsT(y));
  const wsU = [-1, -0.97, -0.92, -0.86, -0.8, -0.65, -0.4, -0.15, 0.15, 0.4, 0.65, 0.8, 0.86, 0.92, 0.97, 1];
  const wsCorner = (u) => Math.max(0, (Math.abs(u) - 0.8) / 0.2) ** 2; // 0 inside, 1 at the edge: rounds the glass corners
  const wsBaseY = (u) => S.beltY + 0.03 - (S.wsSag ?? 0) * (1 - u * u) + 0.035 * wsCorner(u);
  const wsTopY = (u) => S.roofY - 0.06 - 0.03 * wsCorner(u); // glass base dips in the middle (front view: a smile-shaped lower edge)
  if (wsCurved) {
    if (LO) gh.add(LO.skin(Math.min(S.cowlX - 0.14, S.doorFrontX + 0.01), S.cowlX + 0.062, 5, 7, [1, -1], M.body, 'scuttle')); // body-colour scuttle under the bowed base (no dark gap to the frunk lid)
    // Black ceramic frit bands ON the glass (918 screen: thin top + sides, deep curved band at the bottom).
    // band(u0, u1, yLo(u), yHi(u)) builds convex segments 5 mm proud of the glass.
    const fritOff = 0.006, gz = (y, u) => u * (ghHalf(y) - 0.03 + 0.004);
    const band = (us, yLo, yHi, name, drop = 0) => {
      for (let i = 0; i < us.length - 1; i++) {
        const pts = [];
        for (const u of [us[i], us[i + 1]]) {
          const ya = yLo(u), yb = yHi(u);
          pts.push(V(wsX(yb, u) + fritOff, yb, gz(yb, u)), V(wsX(yb, u) - 0.016, yb, gz(yb, u)), V(wsX(ya, u) + fritOff, ya, gz(ya, u)), V(wsX(ya, u) - 0.016, ya, gz(ya, u)));
          if (drop) { const yd = Math.min(ya - drop, S.beltY - 0.012); pts.push(V(wsX(ya, u) + fritOff, yd, gz(ya, u)), V(wsX(ya, u) - 0.03, yd, gz(ya, u))); } // straight down to the body line: the glass rests on it, no floating corners
        }
        gh.add(hull(pts, M.pillar, name));
      }
    };
    const yTopG = S.roofY - 0.06;
    band(wsU, (u) => wsBaseY(u) - 0.004, (u) => wsBaseY(u) + 0.075 - 0.02 * u * u, 'wsBase', 0.05);
    band(wsU, (u) => wsTopY(u) - 0.028, (u) => wsTopY(u) + 0.01, 'header');
    for (const sd of [1, -1]) { // side bands: the outer 5 % of the width, base to top
      const us = sd > 0 ? [0.93, 1.0] : [-1.0, -0.93];
      const ys = [0, 0.2, 0.4, 0.6, 0.8, 1];
      for (let k = 0; k < ys.length - 1; k++) band(us, (u) => lerp(wsBaseY(u), wsTopY(u) + 0.01, ys[k]), (u) => lerp(wsBaseY(u), wsTopY(u) + 0.01, ys[k + 1]), 'wsSide');
    }
    // no separate A-pillar: on the 918 the frame IS the frit band round the glass (side bands below)
  } else if (isSpyder) { // no roof: the windshield gets a frame built IN the glass plane, so glass and frame always meet
    const wsBar = (ya, yb, dz, name) => {
      const pts = [];
      for (const y of [ya, yb]) for (const sd of [-1, 1]) {
        const z = sd * (ghHalf(y) + dz), zc = sd * (ghHalf(y) + dz - 0.012);
        pts.push(V(aLineX(y) + 0.012, y, zc), V(aLineX(y) - 0.045, y, zc), V(aLineX(y) - 0.003, y, z), V(aLineX(y) - 0.035, y, z));
      }
      gh.add(hull(pts, M.pillar, name));
    };
    wsBar(S.roofY - 0.072, S.roofY - 0.035, 0.004, 'header');   // glass top (roofY - 0.06) sits inside it
    wsBar(S.beltY - 0.005, S.beltY + 0.04, 0.0, 'wsBase');       // glass bottom (beltY + 0.03) sits inside it
  } else {
    // Roof cap: its skirt is ROOFLIP wider than every pillar and follows the windscreen and rear-glass planes, so all
    // pillar tops end INSIDE it. (A slab as wide as the pillars leaves a step and little ears at the corners.)
    const rearX = (y) => lerp(S.rearGlassBaseX, S.roofRearX, (y - S.deckY) / (roofR - S.deckY)), rp = [];
    for (const sd of [1, -1]) {
      for (const d of [ROOFSKIRT, 0.03]) {
        rp.push([aLineX(rT - d) + ROOFLIP, rT - d, sd * (ghHalf(rT - d) + ROOFLIP)]);
        const y = roofR - (isHatch ? Math.min(d, 0.06) : d); rp.push([isHatch ? S.roofRearX - 0.02 : rearX(y) - ROOFLIP, y, sd * (ghHalf(y) + ROOFLIP)]);
      }
      rp.push([S.wsTopX - 0.04, rT, sd * (S.roofHalf - 0.05)], [S.roofRearX + 0.07, roofR, sd * (ghHalf(roofR) - 0.05)]);
      // dark seal behind the shut line between the roof and the door frame
      const sx = [S.wsTopX - 0.02, Math.max(S.doorRearX, S.roofRearX) + 0.01], sp = [];
      for (const x of sx) for (const d of [0.05, 0.112]) { const y = roofAt(x) - d; sp.push([x, y, sd * (ghHalf(y) - 0.036)], [x, y, sd * (ghHalf(y) - 0.056)]); }
      gh.add(hull(sp, M.dark, 'roofSeal'));
    }
    gh.add(hull(rp, M.roof, 'roof'));
  }
  // Cowl strip + wipers
  if (!wsCurved) gh.add(cbox(S.cowlX - 0.04, S.cowlX + 0.05, S.hoodRearY - 0.03, S.beltY + 0.02, -(W - T), W - T, 0.01, M.dark, 'cowl')); // curved screens: the bowed base bar is the cowl
  for (const z of [-0.42, 0.12]) {
    const wiper = cbox(-0.01, 0.01, -0.006, 0.006, -0.25, 0.25, 0.002, M.dark, 'wiper');
    wiper.position.set(S.cowlX - 0.04, S.beltY + 0.035, z); wiper.rotation.z = Math.atan2(S.roofY - S.beltY, S.cowlX - S.wsTopX) - Math.PI / 2 + Math.PI / 2;
    wiper.rotation.y = 0.12; gh.add(wiper);
  }
  for (const side of [1, -1]) {
    const tag = side > 0 ? 'R' : 'L';
    const zA = (y, d = 0) => side * (ghHalf(y) - d);
    // A-pillar
    const yb = S.beltY, yt = S.roofY - 0.04;
    if (!wsCurved) gh.add(hull([
      [aLineX(yb), yb, zA(yb)], [aLineX(yb) - 0.10, yb, zA(yb)], [aLineX(yb), yb, zA(yb, 0.06)], [aLineX(yb) - 0.10, yb, zA(yb, 0.06)],
      [aLineX(yt), yt, zA(yt)], [aLineX(yt) - 0.09, yt, zA(yt)], [aLineX(yt), yt, zA(yt, 0.06)], [aLineX(yt) - 0.09, yt, zA(yt, 0.06)],
    ], M.pillar, 'aPillar' + tag));
    if (isSpyder) continue;
    // C-panel (B-pillar -> rear glass). Planar quad given thickness.
    const sink = (x, y) => (LO ? Math.min(y, LO.topAt(x, S.ghBaseHalf)) : Math.min(y, quarterTopY(x))) - 0.05; // the panel's foot stands inside the body
    beltSeal(gh, side, (isHatch ? S.rearGlassBaseX + 0.035 : S.rearGlassBaseX - 0.015), S.doorRearX + 0.005, 'beltSeal' + tag);
    const cp = [[S.doorRearX - 0.01, sink(S.doorRearX - 0.01, S.beltY)], [S.doorRearX + 0.03, roofAt(S.doorRearX) - 0.03], [S.roofRearX - 0.02 + (isHatch ? 0 : 0.012), roofR - 0.03], [S.rearGlassBaseX, S.deckY], [S.rearGlassBaseX + 0.02, sink(S.rearGlassBaseX + 0.02, S.deckY)]];
    // Quarter window glass on the C-panel.
    // quarterLen: short side glass + thick C-pillar (Mini look). Otherwise the glass runs to the roof's rear.
    const d = S.doorRearX;
    const qe = (S.rearDoorX ?? d) - (S.quarterLen ?? 0); // 4-door: rear-door glass + short quarter window, then a thick C-pillar
    const q = S.quarterLen && S.rearDoorX != null
      ? (() => { // glass top follows the roof, then the rear-glass line (fastbacks)
        const topAt = (x) => topLine(x) - 0.09;
        const pts = [[d - 0.07, S.beltY + 0.05], [d - 0.04, topAt(d - 0.04)]];
        if (qe + 0.1 < S.roofRearX - 0.05) pts.push([S.roofRearX, topAt(S.roofRearX)]);
        pts.push([qe + 0.1, topAt(qe + 0.1)], [qe - 0.04, S.beltY + 0.05]);
        return pts; })()
      : S.quarterLen
      ? [[d - 0.07, S.beltY + 0.05], [d - 0.04, S.roofY - 0.09], [d - 0.04 - S.quarterLen + 0.06, S.roofY - 0.09], [d - 0.07 - S.quarterLen - 0.04, S.beltY + 0.05]]
      : [[d - 0.07, S.beltY + 0.05], [d - 0.04, roofAt(d) - 0.09], [S.roofRearX + 0.12, roofAt(S.roofRearX + 0.12) - 0.09], [isNotch ? d - 0.48 : S.rearGlassBaseX + 0.17, S.beltY + 0.05]];
    // the panel is a frame: a real opening behind the glass, so you can look into the cabin
    const beltAt = (x) => lerp(S.beltY, S.deckY, clamp01((d - x) / (d - S.rearGlassBaseX))) + 0.045;
    for (const p of q) if (p[1] < S.beltY + 0.06) p[1] = beltAt(p[0]);
    const win = q[2][0] < q[1][0] - 0.12, shape = new THREE.Shape(cp.map(([x, y]) => new THREE.Vector2(x, y)));
    if (win) shape.holes.push(new THREE.Path(q.map(([x, y]) => new THREE.Vector2(x, y))));
    const cg = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }), cpA = cg.attributes.position;
    for (let i = 0; i < cpA.count; i++) { const dz = cpA.getZ(i); cpA.setZ(i, side > 0 ? ghHalf(cpA.getY(i)) - 0.05 + dz : -ghHalf(cpA.getY(i)) + dz); }
    cg.computeVertexNormals(); gh.add(mesh(cg, M.pillar, 'cPanel' + tag));
    if (win) for (const [o, rev, nm] of [[0.012, false, 'quarterGlass'], [0.016, true, 'quarterGlassIn']])
      gh.add(sidePlanePoly((side > 0) !== rev ? q : [...q].reverse(), (y) => side * (ghHalf(y) - o), M.glass, nm + tag));
    if (S.rearDoorX != null) { // black C-pillar strip between rear-door glass and the rear quarter glass
      const rd = S.rearDoorX, pts = [];
      for (const x of [rd - 0.035, rd + 0.035]) for (const y of [S.beltY, topLine(x) - 0.03]) pts.push(V(x, y, zA(y, -0.008)), V(x, y, zA(y, 0.03)));
      gh.add(hull(pts, M.pillar, 'cPillar' + tag));
    }
  }
  // Windshield + rear glass
  const rearGlass = [];
  {
    const y0 = S.beltY + 0.03, y1 = S.roofY - 0.06, d = 0.012;
    const a = [aLineX(y0) - d, y0, -(ghHalf(y0) - 0.06)], b = [aLineX(y0) - d, y0, ghHalf(y0) - 0.06];
    const c = [aLineX(y1) - d, y1, ghHalf(y1) - 0.06], e = [aLineX(y1) - d, y1, -(ghHalf(y1) - 0.06)];
    if (wsCurved) { // curved glass: grid over (u, y), double-sided
      const ny = 6, pos = [], ix = [];
      for (let k = 0; k <= ny; k++) for (const u of wsU) { const y = lerp(wsBaseY(u), wsTopY(u) + 0.004, k / ny); pos.push(wsX(y, u) - d, y, u * (ghHalf(y) - 0.03)); }
      const nu = wsU.length;
      for (let k = 0; k < ny; k++) for (let i = 0; i < nu - 1; i++) { const a0 = k * nu + i, a1 = a0 + 1, b0 = a0 + nu, b1 = b0 + 1; ix.push(a0, b0, a1, a1, b0, b1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
      const gm = M.glass.clone(); gm.side = THREE.DoubleSide; gm.flatShading = false;
      gh.add(mesh(g, gm, 'windshield'));
    } else gh.add(quad(a, b, c, e, M.glass, 'windshield'), quad(a, e, c, b, M.glass, 'windshieldIn'));
    const rx = (y) => lerp(S.rearGlassBaseX, S.roofRearX, (y - S.deckY) / (roofR - S.deckY));
    const r0 = S.deckY - 0.012, r1 = roofR - 0.06;
    const ra = [rx(r0) + d, r0, ghHalf(r0) - 0.03], rb = [rx(r0) + d, r0, -(ghHalf(r0) - 0.03)];
    const rc = [rx(r1) + d, r1, -(ghHalf(r1) - 0.03)], re = [rx(r1) + d, r1, ghHalf(r1) - 0.03];
    rearGlass.push(quad(ra, rb, rc, re, M.glass, 'rearGlass'), quad(ra, re, rc, rb, M.glass, 'rearGlassIn'));
    if (!isHatch && !isSpyder) gh.add(...rearGlass);
  }

  // ============ Hood (hinged at cowl) ============
  const hoodPivot = new THREE.Group(); hoodPivot.name = 'hood'; hoodPivot.position.set(S.cowlX + 0.06, S.hoodRearY, 0);
  if (LO) { // lofted valley hood between the fender humps (frunk lid)
    const px = S.cowlX + 0.06, py = Math.max(LO.yC(px), LO.prof(px)[5][1]) + 0.004; // hinge at the HIGHEST point of the rear edge: the corners swing up, not into the body
    hoodPivot.position.set(px, py, 0);
    hoodPivot.add(...LO.lid(px + 0.004, LO.noseX - 0.006, -px, -py, 'hoodPanel'));
    body.add(LO.gutter(px, LO.noseX, true, false, 'hoodGutter'));
    if (S.hoodVents) for (const zc of [-0.36, 0.36]) {
      const vx0 = px + 0.25, vx1 = px + 0.62, vp = [];
      for (const x of [vx0, vx1]) for (const z of [zc - 0.13, zc + 0.13]) vp.push(V(x - px, LO.yC(x) - py - 0.008, z), V(x - px, LO.yC(x) - py + 0.012, z));
      hoodPivot.add(hull(vp, M.flare, 'hoodVent'));
      for (let i = 0; i < 4; i++) { const x = lerp(vx0 + 0.06, vx1 - 0.06, i / 3); hoodPivot.add(cbox(x - 0.012 - px, x + 0.012 - px, LO.yC(x) - py + 0.01, LO.yC(x) - py + 0.02, zc - 0.11, zc + 0.11, 0.004, M.dark, 'ventSlat')); }
    }
  } else {
    const hw = hoodHalf, x0 = hoodX0, x1 = hoodX1, th = 0.045, c = 0.03;
    const ox = -hoodPivot.position.x, oy = -hoodPivot.position.y;
    const pts = [];
    for (const [x, yTop] of [[x0, S.hoodRearY], [x1, S.hoodFrontY]]) for (const z of [-hw, hw]) {
      pts.push(V(x + ox, yTop - th + oy, z), V(x + ox + (x === x0 ? c : -c), yTop + oy, z + (z < 0 ? c : -c)));
    }
    hoodPivot.add(hull(pts, M.body, 'hoodPanel'));
    // inner skin (lighter) so the underside reads when the hood is open
    {
      const yb = (x) => lerp(S.hoodRearY, S.hoodFrontY, (x - x0) / (x1 - x0)) - th + oy;
      const ix0 = x0 + 0.08, ix1 = x1 - 0.08, iz = hw - 0.1, ip = [];
      for (const x of [ix0, ix1]) for (const z of [-iz, iz]) ip.push(V(x + ox, yb(x) + 0.004, z), V(x + ox, yb(x) - 0.014, z));
      hoodPivot.add(hull(ip, M.interior, 'hoodInner'));
    }
    const yAt = (x) => lerp(S.hoodRearY, S.hoodFrontY, (x - x0) / (x1 - x0));
    if (S.hoodTrim) hoodPivot.add(cbox(x1 - 0.022 + ox, x1 + 0.006 + ox, yAt(x1) - 0.03 + oy, yAt(x1) - 0.008 + oy, -hw + 0.03, hw - 0.03, 0.005, M.chrome, 'hoodTrim'));
    for (const z of [-0.3, 0.3]) hoodPivot.add(cbox(x0 + 0.09 + ox, x0 + 0.12 + ox, yAt(x0 + 0.1) - 0.006 + oy, yAt(x0 + 0.1) + 0.01 + oy, z - 0.014, z + 0.014, 0.003, M.dark, 'washerJet'));
    if (S.hoodVents) for (const zc of [-0.36, 0.36]) { // carbon bonnet vents: dark panel + slats, following the bonnet slope
      const vx0 = x0 + 0.22, vx1 = x0 + 0.62, vp = [];
      for (const x of [vx0, vx1]) for (const z of [zc - 0.13, zc + 0.13]) vp.push(V(x + ox, yAt(x) + oy - 0.01, z), V(x + ox, yAt(x) + oy + 0.008, z));
      hoodPivot.add(hull(vp, M.flare, 'hoodVent'));
      for (let i = 0; i < 4; i++) { const x = lerp(vx0 + 0.06, vx1 - 0.06, i / 3); hoodPivot.add(cbox(x - 0.012 + ox, x + 0.012 + ox, yAt(x) + oy + 0.006, yAt(x) + oy + 0.016, zc - 0.11, zc + 0.11, 0.004, M.dark, 'ventSlat')); }
    }
    // racing stripes (two bands) – only when colors.stripe is set
    if (S.colors.stripe != null) for (const zc of [-0.16, 0.16]) {
      const sp = [];
      for (const x of [x0 + 0.035, x1 - 0.035]) for (const z of [zc - 0.065, zc + 0.065]) sp.push(V(x + ox, yAt(x) + oy - 0.004, z), V(x + ox, yAt(x) + oy + 0.004, z));
      hoodPivot.add(hull(sp, M.stripe, 'hoodStripe'));
    }
    // power bulge
    const bh = 0.035, bw = 0.33;
    const bx0 = x0 + 0.05, bx1 = x1 - 0.42;
    if (S.hoodBulge) hoodPivot.add(hull([
      [bx0 + ox, yAt(bx0) - 0.01 + oy, -bw], [bx0 + ox, yAt(bx0) - 0.01 + oy, bw], [bx1 + ox, yAt(bx1) - 0.01 + oy, -bw], [bx1 + ox, yAt(bx1) - 0.01 + oy, bw],
      [bx0 + 0.02 + ox, yAt(bx0) + bh + oy, -bw + 0.07], [bx0 + 0.02 + ox, yAt(bx0) + bh + oy, bw - 0.07], [bx1 - 0.12 + ox, yAt(bx1) + bh * 0.4 + oy, -bw + 0.07], [bx1 - 0.12 + ox, yAt(bx1) + bh * 0.4 + oy, bw - 0.07],
    ], M.body, 'hoodBulge'));
  }
  body.add(hoodPivot); parts.hood = hoodPivot;

  // ============ Trunk lid / hatch / tailgate ============
  const trunkPivot = new THREE.Group(); trunkPivot.name = 'trunk';
  if (isNotch) { // lid hinged at the rear-glass base
    trunkPivot.position.set(S.rearGlassBaseX - 0.02, S.deckY, 0);
    const hw = W - T - 0.006, x0 = S.rearGlassBaseX - 0.03, x1 = S.rearX + 0.02, th = 0.045, c = 0.025;
    const ox = -trunkPivot.position.x, oy = -trunkPivot.position.y;
    const pts = [];
    for (const x of [x0, x1]) for (const z of [-hw, hw]) {
      pts.push(V(x + ox, S.deckY - th + oy, z), V(x + ox + (x === x0 ? -c : c), S.deckY + 0.005 + oy, z + (z < 0 ? c : -c)));
    }
    if (LO) { trunkPivot.add(...LO.lid(LO.tailX + 0.006, x0, ox, oy, 'trunkLid')); body.add(LO.gutter(LO.tailX, x0, false, true, 'trunkGutter')); }
    else trunkPivot.add(hull(pts, M.body, 'trunkLid'));
    if (S.bootSpoiler) { // lip spoiler on the boot's rear edge
      const sx0 = S.rearX + 0.04, sx1 = S.rearX + 0.26, sz = hw - 0.06, top = (x) => (LO ? LO.yC(x) : S.deckY) + 0.005;
      trunkPivot.add(hull([[sx0 + ox, top(sx0) + oy, -sz], [sx0 + ox, top(sx0) + oy, sz], [sx1 + ox, top(sx1) + oy, -sz], [sx1 + ox, top(sx1) + oy, sz],
        [sx0 + ox, top(sx0) + 0.065 + oy, -sz + 0.02], [sx0 + ox, top(sx0) + 0.065 + oy, sz - 0.02], [sx0 + 0.06 + ox, top(sx0) + 0.06 + oy, -sz + 0.02], [sx0 + 0.06 + ox, top(sx0) + 0.06 + oy, sz - 0.02]], M.body, 'bootSpoiler'));
    }
  } else if (isSpyder) { // engine cover hinged at its front edge, carries the fairings, top pipes and wing
    const x0 = S.rearGlassBaseX - 0.03, x1 = S.rearX + 0.02, y0 = LO ? LO.yC(x0) : quarterTopY(x0), th = 0.045, c = 0.025, hw = W - T - 0.006;
    trunkPivot.position.set(x0, y0, 0);
    const inner = new THREE.Group(); inner.position.set(-x0, -y0, 0); trunkPivot.add(inner);
    const pts = [];
    for (const [x, y] of [[x0, y0], [x1, S.deckY]]) for (const z of [-hw, hw]) pts.push(V(x, y - th, z), V(x + (x === x0 ? -c : c), y + 0.005, z + (z < 0 ? c : -c)));
    if (LO) { inner.add(...LO.lid(LO.tailX + 0.006, x0, 0, 0, 'engineCover')); body.add(LO.gutter(LO.tailX, x0, false, true, 'engineGutter')); }
    else inner.add(hull(pts, M.body, 'engineCover'));
    const lidY = LO ? (x) => LO.yC(x) + 0.008 : (x) => lerp(y0, S.deckY, (x - x0) / (x1 - x0));
    for (const zc of [-0.37, 0.37]) { // buttress fairings continuing the roll hoops
      const fx1 = S.rearX + 0.55;
      const ft = S.roofY + 0.03 - 0.06; // meets the hoop's rear top
      inner.add(hull([[x0 - 0.005, lidY(x0), zc - 0.2], [x0 - 0.005, lidY(x0), zc + 0.2], [x0 - 0.005, ft, zc - 0.14], [x0 - 0.005, ft, zc + 0.14],
        [x0 - 0.45, lerp(ft, lidY(x0 - 0.45), 0.45), zc - 0.12], [x0 - 0.45, lerp(ft, lidY(x0 - 0.45), 0.45), zc + 0.12],
        [fx1, lidY(fx1) + 0.005, zc - 0.07], [fx1, lidY(fx1) + 0.005, zc + 0.07], [x0 - 0.3, lidY(x0 - 0.3), zc - 0.2], [x0 - 0.3, lidY(x0 - 0.3), zc + 0.2]], M.body, 'fairing'));
    }
    for (let i = 0; i < 5; i++) { const x = x0 - 0.42 - i * 0.07; inner.add(cbox(x - 0.022, x + 0.022, lidY(x) - 0.01, lidY(x) + 0.008, -0.2, 0.2, 0.004, M.dark, 'vent')); }
    if (S.topPipes) for (const zc of [-0.14, 0.14]) { // top-exit exhausts
      const a = [x0 - 0.16, lidY(x0 - 0.16) - 0.12, zc], b = [x0 - 0.24, lidY(x0 - 0.24) + 0.07, zc];
      inner.add(rod(a, b, 0.05, 10, M.chrome, 'topPipe'));
      const tip = mesh(new THREE.CircleGeometry(0.038, 10), M.dark, 'pipeTip');
      tip.position.set(b[0], b[1] + 0.002, zc); tip.quaternion.setFromUnitVectors(V(0, 0, 1), V(b[0] - a[0], b[1] - a[1], 0).normalize()); inner.add(tip);
    }
    if (S.wing) { // retractable rear wing: rests flush on the cover, setSpoiler(1) raises it
      const wing = new THREE.Group(); wing.name = 'wing';
      const wx = S.rearX + 0.24, wz = W - 0.2;
      wing.add(hull([[wx + 0.17, 0.01, -wz], [wx + 0.17, 0.01, wz], [wx + 0.15, 0.045, -wz], [wx + 0.15, 0.045, wz], [wx - 0.16, 0.035, -wz + 0.02], [wx - 0.16, 0.035, wz - 0.02], [wx - 0.17, 0.005, -wz + 0.02], [wx - 0.17, 0.005, wz - 0.02]], M.body, 'wingBlade'));
      for (const zs of [-0.42, 0.42]) wing.add(cbox(wx - 0.06, wx + 0.06, -0.22, 0.012, zs - 0.012, zs + 0.012, 0.004, M.pillar, 'wingStrut'));
      wing.position.y = LO ? lidY(wx) - 0.004 : S.deckY + 0.004; wing.userData.restY = wing.position.y;
      inner.add(wing); parts.wing = wing;
    }
  } else if (isHatch) { // whole tailgate incl. glass, hinged at the roof's rear edge
    trunkPivot.position.set(S.roofRearX, roofR - 0.03, 0);
    const inner = new THREE.Group(); inner.position.set(-S.roofRearX, -(roofR - 0.03), 0); trunkPivot.add(inner);
    inner.add(...rearGlass);
    const hw = W - T - 0.006;
    if (LO) { // the rear deck and the whole tail above the bumper line lift with the glass
      if (S.rearGlassBaseX > LO.tailX + 0.03) inner.add(LO.skin(LO.tailX + 0.006, S.rearGlassBaseX + 0.03, 5, 7, [1, -1], M.body, 'tailgateSkin'));
      inner.add(LO.skin(S.rearX, LO.tailX, 0, 7, [1, -1], M.body, 'tailgateTail', [tgCut + 0.004, 9]), LO.cap(S.rearX, 'tailgateCap', -1, [tgCut + 0.004, 9]), tgDeco);
    }
    else inner.add(cbox(S.rearX - 0.005, S.rearGlassBaseX + 0.03, S.bumperY + S.bumperH + 0.045, S.deckY + 0.02, -hw, hw, 0.02, M.body, 'tailgateSkin'));
    if (S.spareWheel) { // spare wheel on the tailgate, with a cover
      const sy = lerp(S.bumperY + S.bumperH, S.deckY, 0.5) + 0.06, sr = S.wheelR * 0.96;
      const tyre = cyl(sr, sr, S.tireW * 0.85, 18, M.tire, 'spareTyre'); tyre.rotation.z = Math.PI / 2; tyre.position.set(S.rearX - S.tireW * 0.45, sy, 0); inner.add(tyre);
      const cover = cyl(sr * 0.82, sr * 0.82, 0.02, 18, M.pillar, 'spareCover'); cover.rotation.z = Math.PI / 2; cover.position.set(S.rearX - S.tireW * 0.88, sy, 0); inner.add(cover);
      const ring = cyl(sr * 0.86, sr * 0.86, 0.012, 18, M.chrome, 'spareRing'); ring.rotation.z = Math.PI / 2; ring.position.set(S.rearX - S.tireW * 0.87, sy, 0); inner.add(ring);
    }
    if (LO) { /* lofted tail carries the lamp band */ } else if (S.tailBand) { // dark band across the tailgate joining the corner lamps
      const by = lerp(S.bumperY + S.bumperH + 0.035, S.deckY - 0.05, 0.55);
      inner.add(cbox(S.rearX - 0.016, S.rearX + 0.01, by - 0.05, by + 0.05, -(W - T - 0.02), W - T - 0.02, 0.006, M.pillar, 'tailgateBand'));
    } else if (!S.spareWheel) { // plate recess under a bright handle bar, and the pressing line round the gate
      const pb = S.bumperY + S.bumperH + 0.085, x = S.rearX - 0.006;
      inner.add(octPrism(x - 0.004, x + 0.02, pb, pb + 0.17, -0.3, 0.3, 0.025, M.dark, 'plateRecess'), numberPlate(x - 0.005, pb + 0.075, 0.46, 0.105));
      inner.add(cbox(x - 0.03, x + 0.01, pb + 0.165, pb + 0.195, -0.27, 0.27, 0.008, M.chrome, 'tailgateHandle'));
    } else { for (const sd of [1, -1]) inner.add(cbox(S.rearX - 0.02, S.rearX, S.beltY - 0.3, S.beltY - 0.24, sd * (W - T) - (sd > 0 ? 0.13 : 0), sd * (W - T) + (sd > 0 ? 0 : 0.13), 0.008, M.dark, 'gateHinge')); inner.add(cbox(S.rearX - 0.03, S.rearX, S.beltY - 0.1, S.beltY - 0.06, -(W - T - 0.05), -(W - T - 0.19), 0.006, M.dark, 'gateHandle')); }
    if (S.tailBand && !LO) for (const y of [S.deckY - 0.075]) inner.add(cbox(S.rearX - 0.012, S.rearX + 0.01, y - 0.006, y + 0.006, -(W - T - 0.05), W - T - 0.05, 0.003, M.chrome, 'gateTrim'));
    // header strip so the hatch top meets the roof
    const rx = (y) => lerp(S.rearGlassBaseX, S.roofRearX, (y - S.deckY) / (roofR - S.deckY));
    const yh = roofR - 0.06;
    inner.add(hull([[rx(yh), yh, -(ghHalf(yh) - 0.02)], [rx(yh), yh, ghHalf(yh) - 0.02], [S.roofRearX + 0.02, roofR - 0.02, -(S.roofHalf - 0.04)], [S.roofRearX + 0.02, roofR - 0.02, S.roofHalf - 0.04],
      [rx(yh) + 0.04, yh, -(ghHalf(yh) - 0.02)], [rx(yh) + 0.04, yh, ghHalf(yh) - 0.02]], M.roof, 'hatchHeader'));
    if (S.roofSpoiler) { // roof spoiler overhanging the rear glass
      const sx = S.roofRearX + 0.06, sl = S.roofSpoiler;
      inner.add(hull([[sx, roofR + 0.005, -(S.roofHalf - 0.02)], [sx, roofR + 0.005, S.roofHalf - 0.02], [sx, roofR - 0.05, -(S.roofHalf - 0.02)], [sx, roofR - 0.05, S.roofHalf - 0.02],
        [sx - sl, roofR - 0.02, -(S.roofHalf - 0.06)], [sx - sl, roofR - 0.02, S.roofHalf - 0.06], [sx - sl, roofR - 0.045, -(S.roofHalf - 0.06)], [sx - sl, roofR - 0.045, S.roofHalf - 0.06]], M.roof, 'roofSpoiler'));
    }
  } else { // pickup tailgate hinged at the bed floor
    trunkPivot.position.set(S.rearX, bedFloorY - 0.03, 0);
    const inner = new THREE.Group(); inner.position.set(-S.rearX, -(bedFloorY - 0.03), 0); trunkPivot.add(inner);
    const hw = W - T - 0.006;
    inner.add(cbox(S.rearX - 0.01, S.rearX + 0.05, bedFloorY - 0.03, S.deckY + 0.01, -hw, hw, 0.015, M.body, 'tailgate'));
    { // pressed panel: raised frame round a flat field, latch in the middle
      const fy0 = bedFloorY + 0.02, fy1 = S.deckY - 0.045, fz = hw - 0.1, x = S.rearX - 0.01;
      for (const y of [fy0, fy1]) inner.add(cbox(x - 0.014, x + 0.01, y - 0.014, y + 0.014, -fz, fz, 0.006, M.body, 'gatePress'));
      for (const sd of [1, -1]) inner.add(cbox(x - 0.014, x + 0.01, fy0, fy1, sd * fz - 0.014, sd * fz + 0.014, 0.006, M.body, 'gatePress'));
      inner.add(octPrism(x - 0.008, x + 0.01, fy1 - 0.1, fy1 - 0.03, -0.13, 0.13, 0.015, M.dark, 'latchRecess'), cbox(x - 0.022, x, fy1 - 0.078, fy1 - 0.052, -0.1, 0.1, 0.005, M.chrome, 'tailgateHandle'));
    }
    inner.add(cbox(S.rearX + 0.05, S.rearX + 0.06, bedFloorY, S.deckY - 0.03, -hw + 0.05, hw - 0.05, 0.004, M.interior, 'tailgateInner'));
  }
  body.add(trunkPivot); parts.trunk = trunkPivot;

  // ============ Doors (hinged at front edge) ============
  const doors = {};
  for (const side of [1, -1]) {
    const tag = side > 0 ? 'R' : 'L';
    const pivot = new THREE.Group(); pivot.name = 'door' + tag;
    pivot.position.set(S.doorFrontX, 0, side * (W - 0.01));
    const inner = new THREE.Group(); inner.position.set(-S.doorFrontX, 0, -side * (W - 0.01)); pivot.add(inner);
    const x0 = S.doorRearX + 0.008, x1 = S.doorFrontX - 0.008;
    // outer skin
    if (LO) inner.add(LO.skin(x0, x1, 0, 5, [side], M.body, 'doorSkin'));
    else inner.add(sideExtrude([[x0, S.sillY + 0.07], [x1, S.sillY + 0.07], [x1, S.beltY - 0.005], [x0, S.beltY - 0.005]], side * (W - T), side * W, B, M.body, 'doorSkin'));
    // rubber seals behind both edges (with the body-side jambs they close every sight line through the shut gap)
    for (const [xa, xb] of [[x0, x0 + 0.035], [x1 - 0.035, x1]]) {
      const n = LO ? 5 : 1, ya = S.sillY + 0.08, yb = S.beltY - 0.05;
      for (let i = 0; i < n; i++) {
        const pts = [];
        for (const y of [lerp(ya, yb, i / n), lerp(ya, yb, (i + 1) / n)]) for (const x of [xa, xb]) { const z = (LO ? LO.zAt(x, y) - 0.006 : W - T + 0.004); pts.push(V(x, y, side * z), V(x, y, side * (z - 0.05))); }
        inner.add(hull(pts, M.dark, 'doorSeal'));
      }
    }
    // inner trim panel w/ armrest
    const dIn = LO ? LO.wMax(0) - 0.062 : W - T + 0.002, dTop = LO ? LO.prof(0)[5][1] - 0.015 : S.beltY - 0.03; // trim stays inside the skin
    inner.add(cbox(x0 + 0.03, x1 - 0.03, S.sillY + 0.09, dTop, side * (dIn - 0.032), side * dIn, 0.01, M.interior, 'doorTrim'));
    inner.add(cbox(x0 + 0.2, x1 - 0.35, S.beltY - 0.25, S.beltY - 0.2, side * (dIn - 0.072), side * (dIn - 0.002), 0.01, M.seat, 'armrest'));
    if (!LO) inner.add(crease(x0 + 0.01, S.beltY - 0.03, x1 - 0.01, S.beltY - 0.03, side, W, M.body));
    // handle
    if (!LO) inner.add(cbox(x0 + 0.1, x0 + 0.26, S.beltY - 0.08, S.beltY - 0.055, side * (W - 0.005), side * (W + 0.012), 0.004, M.chrome, 'handle'));
    else if (!isSpyder) { const hx = x0 + 0.18, hy = S.beltY - 0.1, hz = LO.zAt(hx, hy); inner.add(cbox(hx - 0.08, hx + 0.08, hy - 0.012, hy + 0.012, side * (hz - 0.01), side * (hz + 0.01), 0.004, M.chrome, 'handle')); }
    const zSkin = (x, y) => LO ? LO.zAt(x, y) : W;
    if (S.rubStrip) inner.add(cbox(x0 + 0.004, x1 - 0.004, S.rubStrip - 0.028, S.rubStrip + 0.028, side * (W - 0.01), side * (W + 0.016), 0.008, M.flare, 'rubStrip'));
    if (S.sideVent) { // horizontal side vent low on the front door, dark recess + bright blade
      // built from per-end skin depths so it sits flush on a curved door instead of a flat wedge
      const vy = S.sillY + 0.32, va = x1 - 0.40, vb = x1 - 0.08, sk = (x, y, d) => side * (zSkin(x, y) + d);
      const vp = [], bp = [];
      for (const x of [va, vb]) for (const y of [vy - 0.024, vy + 0.024]) vp.push([x, y, sk(x, y, -0.01)], [x, y, sk(x, y, 0.004)]);
      for (const x of [va + 0.015, vb - 0.015]) for (const y of [vy - 0.006, vy + 0.006]) bp.push([x, y, sk(x, y, -0.004)], [x, y, sk(x, y, 0.008)]);
      inner.add(hull(vp, M.dark, 'sideVent'), hull(bp, M.chrome, 'ventBlade'));
    }
    // window frame bars + glass (frame follows A-pillar slope, leans inward with tumblehome)
    const zF = (y, d = 0) => side * (ghHalf(y) - d);
    const fx = (y) => aLineX(y) - 0.10;
    const yb = S.beltY - 0.005, yt = S.roofY - ROOFSKIRT - 0.004, ytR = roofAt(x0) - ROOFSKIRT - 0.004, fw = 0.045; // 4 mm shut line under the roof skirt
    const bar = (p0, p1, name) => isSpyder || inner.add(hull([
      [p0[0], p0[1], zF(p0[1])], [p0[0] + p0[2], p0[1] + p0[3], zF(p0[1] + p0[3])], [p0[0], p0[1], zF(p0[1], 0.035)], [p0[0] + p0[2], p0[1] + p0[3], zF(p0[1] + p0[3], 0.035)],
      [p1[0], p1[1], zF(p1[1])], [p1[0] + p1[2], p1[1] + p1[3], zF(p1[1] + p1[3])], [p1[0], p1[1], zF(p1[1], 0.035)], [p1[0] + p1[2], p1[1] + p1[3], zF(p1[1] + p1[3], 0.035)],
    ], M.pillar, name));
    bar([fx(yb), yb, -fw, 0], [fx(yt), yt, -fw, 0], 'frameFront');
    bar([fx(yt), yt, 0, -fw], [x0 + 0.01, ytR, 0, -fw], 'frameTop');
    bar([x0 + 0.01, ytR, fw, 0], [x0, yb, fw, 0], 'frameRear');
    const gy0 = S.beltY - 0.012, gy1 = yt - fw;
    const gp = [[x0 + fw, gy0], [fx(gy0) - fw, gy0], [fx(gy1) - fw * 0.8, gy1], [x0 + fw + 0.01, ytR - fw]];
    if (!isSpyder) {
    inner.add(sidePlanePoly(side > 0 ? gp : [...gp].reverse(), (y) => side * (ghHalf(y) - 0.018), M.glass, 'doorGlass'));
    inner.add(sidePlanePoly(side > 0 ? [...gp].reverse() : gp, (y) => side * (ghHalf(y) - 0.022), M.glass, 'doorGlassIn'));
    }
    if (!isSpyder) beltSeal(inner, side, x0, x1, 'beltSeal' + tag);
    // belt ledge cap (door top)
    if (!LO) inner.add(cbox(x0, x1, S.beltY - 0.012, S.beltY + 0.008, side > 0 ? W - T : -W, side > 0 ? W : -W + T, 0.01, M.body, 'doorCap'));
    // side mirror
    const mw = LO ? LO.zAt(x1 - 0.15, S.beltY - 0.02) : W, mz = side * (mw + 0.02);
    inner.add(cbox(x1 - 0.18, x1 - 0.12, S.beltY, S.beltY + 0.05, side * (mw - 0.03), mz, 0.006, M.chrome, 'mirrorStalk'));
    inner.add(cbox(x1 - 0.2, x1 - 0.1, S.beltY + 0.04, S.beltY + 0.11, mz - side * 0.02, mz + side * 0.06, 0.012, M.mirror, 'mirror'));
    body.add(pivot); doors[tag] = pivot; parts['door' + tag] = pivot;
  }

  // ============ CHASSIS ============
  const railZ = 0.46, ry0 = S.sillY + 0.02, ry1 = S.sillY + 0.12;
  for (const s of [1, -1]) chassis.add(cbox(S.rearX + 0.3, S.frontX - 0.2, ry0, ry1, s * railZ - 0.05, s * railZ + 0.05, 0.015, M.chassis, 'rail'));
  for (const x of [S.axleFrontX + 0.42, S.axleFrontX - 0.35, 0.0, S.axleRearX + 0.4, S.axleRearX - 0.4])
    chassis.add(cbox(x - 0.05, x + 0.05, ry0 + 0.01, ry1 - 0.01, -railZ, railZ, 0.012, M.chassis, 'crossmember'));
  chassis.add(cbox(S.rearX + 0.35, S.frontX - 0.25, S.sillY - 0.0, S.sillY + 0.03, -0.62, 0.62, 0.01, M.chassis, 'pan'));
  // engine + gearbox + driveshaft + diff
  const eng = new THREE.Group(); eng.name = 'engine';
  const mid = S.engine === 'mid';
  const ex = mid ? (S.doorRearX + S.axleRearX) / 2 - 0.05 : S.axleFrontX - 0.05;
  eng.add(cbox(ex - 0.32, ex + 0.3, S.sillY + 0.12, S.sillY + 0.46, -0.24, 0.24, 0.04, M.engine, 'block'));
  for (const s of [1, -1]) eng.add(hull([[ex - 0.3, S.sillY + 0.40, s * 0.08], [ex + 0.28, S.sillY + 0.40, s * 0.08], [ex - 0.3, S.sillY + 0.40, s * 0.3], [ex + 0.28, S.sillY + 0.40, s * 0.3], [ex - 0.28, S.sillY + 0.55, s * 0.12], [ex + 0.26, S.sillY + 0.55, s * 0.12], [ex - 0.28, S.sillY + 0.52, s * 0.26], [ex + 0.26, S.sillY + 0.52, s * 0.26]], M.chassis, 'head'));
  const air = cyl(0.16, 0.16, 0.06, 12, M.chrome, 'airCleaner'); air.position.set(ex, Math.min(S.sillY + 0.6, mid ? S.deckY - 0.1 : S.hoodFrontY - 0.1), 0); eng.add(air);
  { const rx = mid ? S.axleFrontX + 0.36 : ex + 0.38; eng.add(cbox(rx, rx + 0.08, S.sillY + 0.14, Math.min(S.sillY + 0.5, S.hoodFrontY - 0.08), -0.36, 0.36, 0.01, M.dark, 'radiator')); }
  eng.add(cbox(ex - 0.72, ex - 0.3, S.sillY + 0.14, S.sillY + 0.36, -0.13, 0.13, 0.04, M.chassis, 'gearbox'));
  if (S.ev) { // no engine: a lined front boot over a low drive unit
    eng.clear();
    eng.add(cbox(ex - 0.22, ex + 0.22, S.sillY + 0.12, S.sillY + 0.3, -0.26, 0.26, 0.05, M.engine, 'driveUnit'));
    const y = S.hoodFrontY - 0.2, x0 = S.cowlX + 0.12, x1 = S.frontX - 0.3, z = 0.42;
    eng.add(cbox(x0, x1, y - 0.12, y - 0.1, -z, z, 0.006, M.interior, 'frunkFloor'));
    for (const sd of [1, -1]) eng.add(cbox(x0, x1, y - 0.12, y + 0.06, sd * z - 0.012, sd * z + 0.012, 0.005, M.interior, 'frunkWall'));
    for (const x of [x0, x1]) eng.add(cbox(x - 0.012, x + 0.012, y - 0.12, y + 0.06, -z, z, 0.005, M.interior, 'frunkWall'));
  }
  chassis.add(eng);
  if (S.drive !== 'fwd' && !mid && !S.ev) {
  const shaft = cyl(0.035, 0.035, Math.abs(S.axleRearX - (ex - 0.72)) - 0.12, 6, M.chassis, 'driveshaft');
  shaft.rotation.z = Math.PI / 2; shaft.position.set((S.axleRearX + ex - 0.72) / 2, S.sillY + 0.2, 0); chassis.add(shaft);
  const diff = mesh(new THREE.IcosahedronGeometry(0.13, 0), M.chassis, 'diff'); diff.position.set(S.axleRearX, S.wheelR, 0); chassis.add(diff);
  }
  const axle = cyl(0.04, 0.04, 2 * S.trackHalf - 0.2, 6, M.chassis, 'rearAxle'); axle.rotation.x = Math.PI / 2; axle.position.set(S.axleRearX, S.wheelR, 0); chassis.add(axle);
  // exhaust
  if (!mid && !S.ev) {
    const zs = S.tips ?? [0.36], ye = S.sillY + 0.005, xe = S.rearX - (LO ? 0.02 : S.bumperOut + 0.012), yt = Math.min(ye, (LO ? LO.prof(S.rearX)[0][1] : S.bumperY) - 0.028); // tips just under the bumper
    const zp = zs.length > 1 && zs[0] * zs[1] > 0 ? (zs[0] + zs[1]) / 2 : zs.length > 1 ? 0 : zs[0], xm = S.rearX + 0.42;
    chassis.add(rod([ex - 0.1, ye, 0.3], [xm + 0.16, ye, 0.3], 0.035, 6, M.chrome, 'exhaust'));
    if (!S.quadTips) {
      chassis.add(cbox(xm - 0.1, xm + 0.16, ye - 0.05, ye + 0.05, Math.min(0.2, ...zs) - 0.06, Math.max(0.4, ...zs) + 0.06, 0.03, M.chassis, 'silencer'));
      for (const z of zs) {
        chassis.add(rod([xm - 0.06, ye, z], [xe + 0.1, yt, z], 0.026, 8, M.chrome, 'tailpipe'), rod([xe + 0.13, yt, z], [xe, yt, z], 0.036, 12, M.chrome, 'tip'));
        const hole = mesh(new THREE.CircleGeometry(0.028, 12), M.dark, 'tipHole'); hole.position.set(xe - 0.001, yt, z); hole.rotation.y = -Math.PI / 2; chassis.add(hole);
      }
    }
  }
  // coilover springs (helix tube) + dampers + control arms
  const helix = new (class extends THREE.Curve { getPoint(t) { const a = t * Math.PI * 2 * 5; return V(0.075 * Math.cos(a), t * 0.24, 0.075 * Math.sin(a)); } })();
  const springGeo = new THREE.TubeGeometry(helix, 80, 0.016, 5, false);
  const coilovers = [];
  for (const ax of [S.axleFrontX, S.axleRearX]) for (const s of [1, -1]) {
    const co = new THREE.Group(); co.name = 'coilover';
    co.position.set(ax + (ax > 0 ? -0.08 : 0.08), S.wheelR - 0.02, s * (S.trackHalf - 0.27));
    const spring = mesh(springGeo, M.spring, 'spring'); co.add(spring);
    const damper = cyl(0.04, 0.04, 0.34, 8, M.dark, 'damper'); damper.position.y = 0.12; co.add(damper);
    const cap = cyl(0.1, 0.1, 0.04, 10, M.dark, 'springCap'); cap.position.y = 0.27; co.add(cap);
    chassis.add(co); coilovers.push(co);
    chassis.add(cbox(ax - 0.12, ax + 0.12, S.wheelR - 0.04, S.wheelR + 0.02, s * railZ, s * (S.trackHalf - 0.12), 0.01, M.chassis, 'arm'));
  }

  // ============ WHEELS ============
  const wheels = [];
  const RR = S.rimRatio, sw = Math.max(0.86, RR + 0.08);
  const tireProfile = (R, w) => [
    [R * RR, -w / 2 + 0.01], [R * sw, -w / 2], [R * 0.96, -w / 2 + 0.025], [R, -w / 2 + 0.07],
    [R, w / 2 - 0.07], [R * 0.96, w / 2 - 0.025], [R * sw, w / 2], [R * RR, w / 2 - 0.01],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const buildWheel = () => {
    const R = S.wheelR, w = S.tireW, g = new THREE.Group();
    const tg = new THREE.LatheGeometry(tireProfile(R, w), 18); tg.rotateX(Math.PI / 2);
    g.add(mesh(tg, M.tire, 'tire'));
    if (S.whiteWall) { const ring = mesh(new THREE.RingGeometry(R * 0.79, R * 0.855, 18), M.trim, 'whiteWall'); ring.position.z = w / 2 + 0.003; ring.castShadow = false; g.add(ring); }
    const rr = R * RR;
    if (S.rimStyle === 'spokes') {
      // open barrel, brake disc behind, thin spokes, lip ring, centre-lock cap
      const barrel = mesh(new THREE.CylinderGeometry(rr, rr, w - 0.03, 24, 1, true), M.rimDark, 'rimBarrel'); barrel.rotation.x = Math.PI / 2; barrel.material = M.rimDark; g.add(barrel);
      const back = mesh(new THREE.CircleGeometry(rr, 24), M.rimDark, 'rimBack'); back.position.z = -w / 2 + 0.03; g.add(back);
      const disc = cyl(rr * 0.8, rr * 0.8, 0.028, 20, M.disc, 'brakeDisc'); disc.rotation.x = Math.PI / 2; disc.position.z = w / 2 - 0.09; g.add(disc);
      const lip = mesh(new THREE.RingGeometry(rr * 0.9, rr * 1.0, 24), M.rim, 'rimLip'); lip.position.z = w / 2 - 0.008; g.add(lip);
      for (let i = 0; i < S.spokes; i++) {
        const sp = new THREE.Group(); sp.rotation.z = (i / S.spokes) * Math.PI * 2 + (i % 2 ? 0.09 : 0);
        sp.add(hull([[R * 0.13, -0.022, w / 2 - 0.015], [R * 0.13, 0.022, w / 2 - 0.015], [rr * 0.93, -0.017, w / 2 - 0.022], [rr * 0.93, 0.017, w / 2 - 0.022],
          [R * 0.13, -0.018, w / 2 - 0.05], [R * 0.13, 0.018, w / 2 - 0.05], [rr * 0.93, -0.012, w / 2 - 0.06], [rr * 0.93, 0.012, w / 2 - 0.06]], M.rim, 'spoke'));
        g.add(sp);
      }
      const hub = cyl(R * 0.15, R * 0.17, 0.05, 12, M.rim, 'hubCap'); hub.rotation.x = Math.PI / 2; hub.position.z = w / 2 - 0.02; g.add(hub);
      const nut = cyl(R * 0.07, R * 0.07, 0.03, 6, M.caliper, 'centreLock'); nut.rotation.x = Math.PI / 2; nut.position.z = w / 2 + 0.005; g.add(nut);
      return g;
    }
    const rim = cyl(rr, rr, w - 0.03, 18, M.rimDark, 'rimBarrel'); rim.rotation.x = Math.PI / 2; g.add(rim);
    const dish = cyl(rr * 0.88, rr * 0.93, 0.03, 18, M.rim, 'rimDish'); dish.rotation.x = Math.PI / 2; dish.position.z = w / 2 - 0.02; g.add(dish);
    const cap = cyl(R * 0.17, R * 0.22, 0.05, 10, M.rim, 'hubCap'); cap.rotation.x = Math.PI / 2; cap.position.z = w / 2; g.add(cap);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, h = mesh(new THREE.CircleGeometry(0.022, 6), M.dark, 'lug');
      h.position.set(Math.cos(a) * rr * 0.62, Math.sin(a) * rr * 0.62, w / 2 - 0.003); g.add(h);
    }
    return g;
  };
  for (const [ax, front] of [[S.axleFrontX, true], [S.axleRearX, false]]) for (const side of [-1, 1]) {
    const name = (front ? 'F' : 'R') + (side > 0 ? 'R' : 'L');
    const steer = new THREE.Group(); steer.name = 'wheel' + name; steer.position.set(ax, S.wheelR, side * S.trackHalf);
    const spin = new THREE.Group(); steer.add(spin);
    const vis = buildWheel(); if (side < 0) vis.rotation.y = Math.PI; spin.add(vis);
    if (S.colors.caliper != null) { // caliper does not spin: hangs on the steer pivot, top-rear of the disc
      const cr = S.wheelR * S.rimRatio * 0.68, ca = front ? 2.2 : 0.95;
      const cal = cbox(-0.065, 0.065, -0.035, 0.035, -0.035, 0.035, 0.012, M.caliper, 'caliper');
      cal.position.set(Math.cos(ca) * cr, Math.sin(ca) * cr, side * (S.tireW / 2 - 0.12)); cal.rotation.z = ca - Math.PI / 2; steer.add(cal);
    }
    root.add(steer);
    wheels.push({ name, steer, spin, front, side, restY: S.wheelR, ax });
    parts['wheel' + name] = steer;
  }

  root.traverse((m) => { if (m.isMesh && m.material.transparent) { m.castShadow = false; m.receiveShadow = false; } });

  // ---------------------------------------------------------------- rig API
  const state = { steer: 0, doorL: 0, doorR: 0, hood: 0, trunk: 0, roll: 0, lift: 0 };
  const ease = (t) => t * t * (3 - 2 * t);
  const api = {
    root, body, chassis, parts, wheels, doors, lights, spec: S, materials: M, coilovers, steeringWheel,
    setSteer(a) { state.steer = a; for (const w of wheels) if (w.front && !w.detached) w.steer.rotation.y = a; steeringWheel.rotation.x = -a * 4; },
    setDoor(tag, t) { state['door' + tag] = t; const s = tag === 'R' ? 1 : -1; doors[tag].rotation.y = s * ease(clamp01(t)) * 1.15; },
    setHood(t) { state.hood = t; hoodPivot.rotation.z = ease(clamp01(t)) * 0.95; },
    setTrunk(t) { state.trunk = t; const e = ease(clamp01(t)); trunkPivot.rotation.z = isPickup ? e * Math.PI / 2 : -e * (isHatch ? 1.2 : isSpyder ? 0.9 : 1.05); },
    setSpoiler(t) { if (parts.wing) parts.wing.position.y = parts.wing.userData.restY + ease(clamp01(t)) * 0.2; },
    roll(dist) { state.roll += dist; for (const w of wheels) w.spin.rotation.z = -state.roll / S.wheelR; },
    // Lift the whole body shell off the chassis (t: 0..1) – the "chassis reveal" shot.
    setBodyLift(t) { state.lift = t; body.position.y = ease(clamp01(t)) * 1.7; const cast = t < 0.5; if (body.userData.cast !== cast) { body.userData.cast = cast; body.traverse((m) => { if (m.isMesh) m.castShadow = cast; }); } },
    setLights(on) { for (const m of lights.head) m.material.emissiveIntensity = on ? 2.2 : 0.22; for (const m of lights.tail) m.material.emissiveIntensity = on ? 1.6 : 0.25; },
    // Number plate text (max 10 characters), front and rear together. Returns the text that was set.
    setPlate(text) { return drawPlate(text); },
    get plate() { return S.plate; },
    // Per-wheel suspension travel (metres, + = compressed). Bodies pitch/roll in the demo.
    setSuspension(i, d) { const w = wheels[i]; if (!w.detached) w.steer.position.y = w.restY + d; },
    state,
  };
  // Shared materials across cars would couple damage/lights – each build owns its own.
  api.setLights(false);
  return api;
}

// ---------------------------------------------------------------- damage
// Dent every mesh under `obj` near a world-space point: vertices within radius
// are pushed along `dir` (world) with smooth falloff. Deterministic per position,
// so shared vertices of flat-shaded hulls stay welded (no cracks).
export function dent(obj, worldPoint, worldDir, radius = 0.5, depth = 0.12) {
  const inv = new THREE.Matrix4(), p = new THREE.Vector3(), d = new THREE.Vector3(), w = new THREE.Vector3();
  obj.updateMatrixWorld(true);
  obj.traverse((m) => {
    if (!m.isMesh || !m.geometry.attributes.position) return;
    inv.copy(m.matrixWorld).invert();
    const lp = worldPoint.clone().applyMatrix4(inv);
    const ld = worldDir.clone().transformDirection(inv);
    const pos = m.geometry.attributes.position;
    let moved = false;
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i);
      const dist = p.distanceTo(lp);
      if (dist > radius) continue;
      const f = Math.cos((dist / radius) * Math.PI * 0.5) ** 2;
      // pseudo-random crumple, stable per position
      const n = Math.sin(p.x * 31.7 + p.y * 17.3 + p.z * 11.1) * 0.35 + 0.65;
      d.copy(ld).multiplyScalar(depth * f * n);
      pos.setXYZ(i, p.x + d.x, p.y + d.y, p.z + d.z);
      moved = true;
    }
    if (moved) { pos.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); }
    w.set(0, 0, 0);
  });
}

// Detach a part into world space and hand it to a tiny rigid-body integrator.
export function detach(part, scene, impulse = new THREE.Vector3(), spin = new THREE.Vector3()) {
  part.updateMatrixWorld(true);
  scene.attach(part); // keeps world transform
  return { obj: part, vel: impulse.clone(), ang: spin.clone(), alive: true };
}
export function stepDebris(debris, dt, groundY = 0) {
  for (const d of debris) {
    if (!d.alive) continue;
    d.vel.y -= 9.81 * dt;
    d.obj.position.addScaledVector(d.vel, dt);
    d.obj.rotation.x += d.ang.x * dt; d.obj.rotation.y += d.ang.y * dt; d.obj.rotation.z += d.ang.z * dt;
    const box = new THREE.Box3().setFromObject(d.obj);
    if (box.min.y < groundY) {
      d.obj.position.y += groundY - box.min.y;
      d.vel.y = Math.abs(d.vel.y) * 0.28; d.vel.x *= 0.7; d.vel.z *= 0.7; d.ang.multiplyScalar(0.6);
      if (d.vel.lengthSq() < 0.05 && d.ang.lengthSq() < 0.05) d.alive = false;
    }
  }
}

// Low-poly primitives, shared with the snowmobile / ski-lift builders.
export const prim = { lattice, V, mesh, hull, cbox, octPrism, sideExtrude, topExtrude, quad, cyl, rod };
