// Shared body plan for the adult line (overrides on CAT_PRESET). Merge species on top with adult({...}).
export const ADULT = {
  head: { y: 2.4, scale: 0.62, tiltX: 0.08, rx: 0.77, ry: 0.71, crown: 0.04, cheek: 0.1, chinFlat: 0.12 },
  // adult muzzle = two whisker pads + chin (lobes), not the toy's "everything below a line"
  muzzle: { enabled: false },
  faceMask: { zCut: 0.25, soft: 0.22, alpha: 0.85, lobes: [[0.08, -0.235, 0.12, 0.075, true], [0, -0.325, 0.085, 0.06, false]] },
  body: { y0: 0.78, y1: 2.12, r: 0.4, zScale: 0.78, taper: 0.12, pow: 0.42, chest: 0.16, waist: 0.05, bellyW: 0.16, bellyY: 1.72, bellyH: 0.36 },
  legs: { x: 0.18, top: 1.08, r: 0.15 },
  feet: { r: 0.19, h: 0.11, creamY: 0.11, stretch: 0.45, fwd: 0.08, toeOut: 0.1 },
  arms: { sx: 0.29, sy: 1.88, ex: 0.42, ey: 1.08, ez: 0.12, r: 0.1, paw: 0.2 },
  tail: { pts: [[0.0, 1.0, -0.24], [0.1, 0.7, -0.5], [0.3, 0.32, -0.66], [0.55, 0.2, -0.62], [0.78, 0.32, -0.5]] },
  material: { roughness: 0.62, sheen: 0.2, sheenRoughness: 0.5, grain: 0.02, clearcoat: 0.12, clearcoatRoughness: 0.5 },
  face: {
    ink: '#22140f', eyeStyle: 'almond', eyeX: 0.3, eyeY: 0.0, eyeRX: 0.19, eyeRY: 0.15, eyeTilt: 0.14, outline: 0.016,
    eyeUpper: 0.9, eyeLower: 0.62, irisR: 0.92, pupilDX: 0.025, pupilDY: 0.012, pupilRX: 0.05, pupilW: 0.016,
    lidDrop: 0.42, lidThick: 0.034,
    hlR: 0.014, hlDX: 0.035, hlDY: 0.03,
    browStyle: 'wedge', browX: 0.22, browY: 0.165, browW: 0.17, browThick: 0.055, browArch: -0.012, browTilt: 0.3,
    shade: 'rgba(40,18,6,0.22)', noseY: -0.17, noseW: 0.06, noseH: 0.045,
    mouth: 'flat', mouthY: -0.25, mouthW: 0.06, mouthDepth: 0.03, mouthStroke: 0.016, mouthDown: 0.025,
  },
};
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = isObj(b[k]) && isObj(a[k]) ? merge(a[k], b[k]) : b[k]; return o; };
export const adult = (species) => merge(ADULT, species);

const CAT_ADULT = {
    name: 'Tabby (adult female)',
    colors: { fur: '#8c6448', stripe: '#4f3424', cream: '#d4c7b6', muzzle: '#c9b6a0', earInner: '#93766e', sheen: '#a88468' },
    face: { iris: '#b3a03a', irisLight: '#d9c463', irisDark: '#4a3d10', pupil: 'slit', whiskerDots: '#5e4030', browColor: '#4a2c1c' },
  };
const SMOKEY_ADULT = {
    name: 'Smokey (adult female)',
    colors: { fur: '#6f7680', stripe: '#474d56', cream: '#cfcdc8', muzzle: '#bdbcb8', earInner: '#8f7f80', sheen: '#9aa3ae' },
    face: { ink: '#16181c', iris: '#5f9a52', irisLight: '#9cc07a', irisDark: '#23401f', pupil: 'round', pupilRX: 0.045,
      whiskerDots: '#3b3f46', browColor: '#3a3f47', expression: 'calm' },
  };
const BEAR_ADULT = {
    name: 'Bruno (adult female)', earType: 'bear', stripes: false,
    colors: { fur: '#5e4130', cream: '#b89c80', muzzle: '#a88b70', earInner: '#3f2c21', sheen: '#7d5c45' },
    ears: { x: 0.5, y: 0.5, z: -0.05, h: 0.36, r: 0.2, flat: 0.62, tilt: 0.62, yaw: 0.1, pitch: -0.1, blend: 0.45, innerFrom: 0.03 },
    head: { rx: 0.82, ry: 0.72, cheek: 0.14, scale: 0.66 },
    faceMask: { soft: 0.12, alpha: 1, lobes: [[0, -0.25, 0.25, 0.17, false]] },
    body: { r: 0.47, chest: 0.2, waist: 0.0, belly: false },
    arms: { sx: 0.33, ex: 0.5, r: 0.125, paw: 0.15 },
    legs: { r: 0.17, x: 0.2 }, feet: { r: 0.21 },
    tail: { enabled: false },
    face: { ink: '#140c08', eyeX: 0.28, eyeRX: 0.14, eyeRY: 0.1, eyeTilt: 0.06, iris: '#5a3415', irisLight: '#8a5a2a', irisDark: '#1c0d04',
      irisR: 1.05, pupilRX: 0.04, lidDrop: 0.35, hlR: 0.012, browColor: '#24160e', browX: 0.2, browY: 0.15, browW: 0.19, browThick: 0.065, browTilt: 0.26,
      noseY: -0.18, noseW: 0.1, noseH: 0.07, mouthY: -0.3, mouthW: 0.07, mouthDown: 0.03, shade: 'rgba(20,10,4,0.35)', expression: 'stern' },
  };
// Penguin build for the adult line: pear-shaped body down to the feet, legs hidden inside,
// tapered blade flippers (lib/critter.js flipperGeometry). Used by both penguinAdult and penguinAdultMale.
const PENGUIN_BUILD = {
  // pear: low pow = flattish bottom near the floor, hips = bulge at 28% height, taper narrows the top.
  // y1 runs up under the head so there's no neck. (Don't sink y0 below 0: the shadow-catcher floor doesn't hide it.)
  body: { y0: 0.02, y1: 2.32, r: 0.46, pow: 0.32, taper: 0.38, hips: 0.2, chest: 0, waist: 0, shoulders: 0, zScale: 0.86, belly: true, bellyW: 0.3, bellyY: 1.05, bellyH: 1.05 },
  arms: { flipper: true, sx: 0.37, sy: 1.78, ex: 0.56, ey: 0.96, ez: 0.04, r: 0.19, tip: 0.3, flipX: 0.36, flipZ: 1.0, curve: 0.1, paw: 0, inset: 0.03, gap: 0.12 },
  legs: { x: 0.14, top: 0.3, r: 0.1 },
  feet: { r: 0.19, h: 0.08, creamY: 0.2, stretch: 0.9, fwd: 0.3, toeOut: 0.32 },
};
const PENGUIN_ADULT = {
    name: 'Pip (adult female)', earType: 'none', stripes: false,
    colors: { fur: '#1c2130', cream: '#e9e6df', belly: '#e9e6df', paw: '#1c2130', foot: '#c98a3a', sheen: '#56617d' },
    head: { rx: 0.74, ry: 0.72, rz: 0.76, crown: 0.04, cheek: 0.04, scale: 0.6 },
    faceMask: { color: '#e9e6df', zCut: 0.12, soft: 0.03, alpha: 1, lobes: [[0.3, 0.06, 0.2, 0.3, true], [0, -0.32, 0.5, 0.32, false]] },
    beak: { enabled: true, y: -0.17, droop: 0.22, h: 0.3, r: 0.12, flat: 0.6, color: '#d99a3e' },
    tail: { enabled: false },
    face: { ink: '#0d0f14', eyeX: 0.27, eyeY: 0.04, eyeRX: 0.13, eyeRY: 0.085, eyeTilt: -0.05, iris: '#7a2a20', irisLight: '#b04a32', irisDark: '#2a0c08',
      irisR: 1.05, pupilRX: 0.03, lidDrop: 0.3, hlR: 0.01, browColor: '#0d0f14', browX: 0.24, browY: 0.15, browW: 0.17, browThick: 0.04, browTilt: 0.2,
      shade: null, nose: 'none', mouth: 'none', expression: 'stern' },
  };

// ── HUMANS ────────────────────────────────────────────────────────────────
// Same rig: skin = colors.fur, clothes via colors.body/limb/leg/foot + body.beltY/collarY,
// side ears = small 'bear' domes pointing sideways (tilt ~1.45), nose = tiny skin-coloured 'beak',
// hair = raised shell grown out of the head (P.hair), optional bun (P.bun).
const HUMAN_EARS = { x: 0.55, y: -0.08, z: 0.0, h: 0.17, r: 0.13, flat: 0.62, tilt: 1.42, yaw: 0, pitch: 0, blend: 0.5, innerFrom: 0.02, innerW: 0.5 };
export const HUMAN_KID = {
  name: 'Sam (kid)', earType: 'bear', stripes: false,
  colors: { fur: '#f2c9a5', body: '#e0574a', limb: '#e0574a', leg: '#3f6fb5', paw: '#f2c9a5', foot: '#f4f1ea', earInner: '#e3a387', sheen: '#ffd9c0' },
  ears: HUMAN_EARS,
  head: { rx: 0.78, ry: 0.77, rz: 0.75, squareness: 2.0, cheek: 0.1, crown: 0.04, chinFlat: 0.04 },
  muzzle: { enabled: false },
  beak: { enabled: true, y: -0.12, droop: 0.28, h: 0.075, r: 0.085, flat: 1.0, round: 0.9, tipR: 0.05, blend: 0.6, start: 9, color: '#f2c9a5' },
  hair: { enabled: true, color: '#5a3a26', front: 0.46, side: -0.1, back: -0.72, fringe: 0.13, fringeN: 4, thick: 0.08, top: 0.8, edge: 0.07, taper: 0.4 },
  // trousers start ABOVE the leg tops: the torso's rounded bottom is then trouser-coloured and
  // reads as hips/crotch instead of a "briefs" V; mild thighs widen the legs into it
  body: { y0: 0.42, powBottom: 0.1, belly: false, beltY: 0.82, collarY: 1.46, collarV: 0.04 },
  legs: { top: 0.58, x: 0.21, r: 0.2, thigh: 0.18 },
  arms: { paw: 0.2, cuff: 0.5 },
  tail: { enabled: false },
  face: { ink: '#3a2418', eyeX: 0.29, eyeY: -0.05, eyeRX: 0.155, eyeRY: 0.175, outline: 0.022, pupilRX: 0.105, pupilRY: 0.12, pupilDX: 0.02,
    hlR: 0.033, hl2R: 0.014, browColor: '#5a3a26', browX: 0.29, browY: 0.165, browW: 0.17, browThick: 0.045, browArch: 0.025,
    nose: 'none', mouth: 'smile', mouthY: -0.3, mouthW: 0.06, mouthDepth: 0.03, mouthStroke: 0.02, blush: 'rgba(240,120,110,0.35)' },
};
const HUMAN_ADULT = {
  name: 'Mara (adult female)', earType: 'bear', stripes: false,
  colors: { fur: '#d9ad8c', body: '#3d4a5c', limb: '#3d4a5c', leg: '#23262d', paw: '#d9ad8c', foot: '#4a2e22', earInner: '#c48a72', sheen: '#e8c4aa' },
  ears: { ...HUMAN_EARS, h: 0.15, r: 0.115 },
  head: { rx: 0.74, ry: 0.8, rz: 0.76, squareness: 2.0, cheek: 0.04, crown: 0.04, chinFlat: 0.06 },
  muzzle: { enabled: false }, faceMask: null,
  beak: { enabled: true, y: -0.1, droop: 0.32, h: 0.1, r: 0.075, flat: 0.8, round: 0.9, tipR: 0.04, blend: 0.6, start: 9, color: '#d9ad8c' },
  hair: { enabled: true, color: '#2b1d17', front: 0.5, side: 0.0, back: -0.88, part: 0.35, partW: 0.12, partH: 0.12, thick: 0.06, top: 0.5, edge: 0.07 },
  bun: { enabled: true, y: 0.45, z: -0.5, pitch: -1.15, h: 0.42, r: 0.27, flat: 1, blend: 0.45 },
  body: { y0: 0.98, powBottom: 0.1, belly: false, beltY: 1.38, collarY: 2.0, collarV: 0.1 },
  legs: { top: 1.12, x: 0.205, r: 0.17, thigh: 0.25 },
  arms: { paw: 0.18, cuff: 0.86 },
  tail: { enabled: false },
  face: { ink: '#1e130e', eyeX: 0.27, eyeY: -0.02, eyeRX: 0.16, eyeRY: 0.12, iris: '#5a3a20', irisLight: '#8a6038', irisDark: '#24140a',
    pupil: 'round', pupilRX: 0.04, lidDrop: 0.36, browColor: '#2b1d17', browStyle: 'crescent', browX: 0.25, browY: 0.15, browW: 0.2,
    browThick: 0.035, browArch: 0.02, browTilt: 0.06, shade: 'rgba(60,30,20,0.18)', whiskerDots: null,
    nose: 'none', mouth: 'lips', mouthY: -0.34, mouthW: 0.05, mouthDepth: 0.022, mouthStroke: 0.011, lipColor: 'rgba(150,60,60,0.55)', expression: 'neutral' },
};

// Male overlay for the adult line: no eyeliner flick, narrower level eyes under low heavy brows,
// broad square jaw / jowls, broad shoulders, no waist, thicker limbs.
export const MALE = {
  head: { rx: 0.85, ry: 0.72, squareness: 2.5, cheek: 0.24, crown: 0.03, chinFlat: 0.14, scale: 0.58, tiltX: 0.1 },
  body: { y0: 0.72, r: 0.42, pow: 0.26, taper: -0.16, chest: 0.04, shoulders: 0.26, waist: 0.0, zScale: 0.84, bellyW: 0.19, bellyY: 1.68, bellyH: 0.4 },
  arms: { sx: 0.42, sy: 1.9, ex: 0.55, ey: 1.08, r: 0.13, paw: 0.14 },
  legs: { x: 0.2, top: 1.04, r: 0.17 },
  feet: { r: 0.21 },
  face: {
    eyeX: 0.3, eyeY: -0.015, eyeRX: 0.18, eyeRY: 0.115, eyeTilt: 0.04, lidFlick: 0, lidThick: 0.038, lidDrop: 0.46,
    browStyle: 'wedge', browX: 0.24, browY: 0.125, browW: 0.24, browThick: 0.085, browArch: -0.005, browTilt: 0.15,
    shade: 'rgba(30,12,4,0.34)', noseW: 0.07, noseH: 0.05, mouthW: 0.075, mouthDown: 0.035, mouthStroke: 0.018,
  },
};
// male(species, extra): ADULT <- MALE <- species <- extra; species keeps its colours, MALE wins on build.
// Species body/face numbers that would undo the male build are dropped (see keep list).
export const male = (species, extra = {}) => {
  const sp = merge(species, {});
  for (const part of ['body', 'arms', 'legs']) if (sp[part]) { const o = { ...sp[part] }; for (const k of ['r', 'chest', 'waist', 'pow', 'sx', 'ex', 'x', 'top']) delete o[k]; sp[part] = o; }
  if (sp.head) { const o = { ...sp.head }; delete o.scale; delete o.cheek; sp.head = o; }
  if (sp.face) { const o = { ...sp.face }; for (const k of ['eyeRY', 'eyeTilt', 'lidDrop', 'browY', 'browTilt', 'browThick', 'browX', 'browW', 'expression']) delete o[k]; sp.face = o; }
  return merge(merge(merge(ADULT, MALE), sp), extra);
};

// Ready-made characters. Each is a set of overrides on CAT_PRESET (lib/critter.js).
// Every value here was checked in a render (see screenshots/).
export const PRESETS = {
  cat: {},                       // orange tabby, matched to reference/ref-cat-turnaround.png
  grayCat: {
    name: 'Smokey',
    colors: { fur: '#9ba3ad', stripe: '#6c7480', cream: '#f2eee8', earInner: '#f1a5a0', sheen: '#e4eaf2' },
    face: { pupilDX: 0.02, hl2R: 0.018 },
  },
  bear: {
    name: 'Bruno', earType: 'bear', stripes: false,
    colors: { fur: '#a86d3e', cream: '#f0d3aa', earInner: '#f0d3aa', sheen: '#e6c29b' },
    ears: { x: 0.5, y: 0.5, z: -0.05, h: 0.42, r: 0.23, flat: 0.62, tilt: 0.6, yaw: 0.1, pitch: -0.1, blend: 0.45, innerFrom: 0.03 },
    muzzle: { y0: -0.13, drop: 0.12, pow: 2.0 },
    tail: { enabled: false },
    face: { noseW: 0.1, noseH: 0.07, noseY: -0.2, browThick: 0.065, browY: 0.33 },
  },
  bunny: {
    name: 'Mochi', earType: 'bunny', stripes: false,
    colors: { fur: '#f6f1ea', cream: '#fdf8f2', earInner: '#f6b3b0', sheen: '#ffffff', paw: '#f6dcd6' },
    ears: { x: 0.22, y: 0.5, z: -0.05, h: 0.44, r: 0.3, flat: 0.5, tilt: 0.14, yaw: 0.15, pitch: -0.18, blend: 0.3 },
    muzzle: { enabled: false },
    body: { belly: false },
    tail: { enabled: false },
    face: { ink: '#3b2522', noseW: 0.05, noseH: 0.04, blush: 'rgba(255,140,140,0.45)', browThick: 0.05 },
  },
  panda: {
    name: 'Bao', earType: 'bear', stripes: false,
    colors: { fur: '#f5f2ec', cream: '#f5f2ec', ear: '#2b2a30', limb: '#2b2a30', paw: '#2b2a30', earInner: '#2b2a30', sheen: '#ffffff' },
    ears: { x: 0.52, y: 0.5, z: -0.05, h: 0.32, r: 0.2, flat: 0.62, tilt: 0.65, yaw: 0.1, pitch: -0.1, blend: 0.45, innerFrom: 0.03 },
    muzzle: { enabled: false },
    body: { belly: false },
    tail: { enabled: false },
    face: { ink: '#24232a', eyePatch: '#2b2a30', noseW: 0.085, noseH: 0.06, browY: 0.37, browThick: 0.0001, outline: 0.022 },
  },
  penguin: {
    name: 'Pip', earType: 'none', stripes: false,
    colors: { fur: '#283250', cream: '#f8f5ef', belly: '#f8f5ef', paw: '#283250', foot: '#f6a13a', sheen: '#7d8db3' },
    head: { rx: 0.77, ry: 0.72, rz: 0.74, crown: 0.06, cheek: 0.05 },
    muzzle: { enabled: false },
    faceMask: { color: '#f8f5ef', zCut: 0.12, lobes: [[0.27, 0.02, 0.33, 0.4, true], [0, -0.3, 0.6, 0.36, false]] },
    beak: { enabled: true, y: -0.19, droop: 0.12, h: 0.19, r: 0.14, flat: 0.72, color: '#f6a13a' },
    body: { bellyW: 0.3, bellyY: 0.8, bellyH: 0.6 },
    arms: { sx: 0.3, sy: 1.12, ex: 0.6, ey: 0.68, ez: 0.05, r: 0.14, paw: -0.25, flipX: 0.45, flipZ: 1.25 },
    feet: { r: 0.22, h: 0.11, creamY: 0.12, stretch: 0.5, fwd: 0.11, toeOut: 0.22 },
    tail: { enabled: false },
    face: { eyeX: 0.27, eyeY: 0.0, eyeRX: 0.17, eyeRY: 0.19, outline: 0.024, pupilRX: 0.115, pupilRY: 0.135, pupilDX: 0.025,
      hlR: 0.034, hl2R: 0.016, brows: false, nose: 'none', mouth: 'none', blush: 'rgba(255,120,150,0.5)' },
  },

  // ── ADULT / SERIOUS line ──────────────────────────────────────────────
  // Same rig, "collectible figure" look: smaller head on a longer body,
  // lidded almond eyes with coloured irises, wedge brows, flat mouth, muted palette,
  // matte resin material. Best shown with ?studio=moody. See ADULT below.
  catAdult: adult(CAT_ADULT),
  catAdultMale: male(CAT_ADULT, {
    name: 'Tom (adult male)',
    colors: { fur: '#7f5a40', stripe: '#43291b' },
    face: { scar: { x0: -0.19, y0: 0.29, x1: -0.38, y1: -0.14, color: '#d3a89a', w: 0.024 } },
  }),
  smokeyAdult: adult(SMOKEY_ADULT),
  smokeyAdultMale: male(SMOKEY_ADULT, { name: 'Smokey (adult male)', face: { expression: 'neutral' } }),
  bearAdult: adult(BEAR_ADULT),
  bearAdultMale: male(BEAR_ADULT, { name: 'Bruno (adult male)', head: { scale: 0.64, cheek: 0.2 }, body: { r: 0.48, shoulders: 0.2 },
    face: { eyeRY: 0.085, lidFlick: 0, browThick: 0.08, browY: 0.12 } }),
  penguinAdult: merge(adult(PENGUIN_ADULT), PENGUIN_BUILD),
  penguinAdultMale: male(PENGUIN_ADULT, { name: 'Pip (adult male)', head: { scale: 0.58 },
    ...PENGUIN_BUILD,
    body: { ...PENGUIN_BUILD.body, r: 0.5, taper: 0.3, hips: 0.16, shoulders: 0.04 }, // broader, less pear: male
    arms: { ...PENGUIN_BUILD.arms, sx: 0.41, ex: 0.62, r: 0.21 },
    face: { eyeRY: 0.07, eyeRX: 0.13, eyeTilt: -0.08, browY: 0.12, browThick: 0.055, browW: 0.18, browX: 0.24, mouth: 'none', nose: 'none', shade: null } }),
  humanKid: HUMAN_KID,
  humanAdult: adult(HUMAN_ADULT),
  humanAdultMale: male(HUMAN_ADULT, {
    name: 'Elias (adult male)',
    colors: { body: '#3b4234', limb: '#3b4234', leg: '#2a2a2e', foot: '#3a2a20' },
    head: { rx: 0.78, ry: 0.8, cheek: 0.13, chinFlat: 0.1, squareness: 2.4 },
    hair: { color: '#2e2620', front: 0.56, side: 0.02, back: -0.78, part: 0.4, partH: 0.1, thick: 0.045, top: 0.4 },
    body: { y0: 0.98, powBottom: 0.1, collarY: 2.04, collarV: 0.0 }, legs: { top: 1.12, x: 0.215, r: 0.185, thigh: 0.25 },
    bun: { enabled: false },
    beak: { h: 0.125, r: 0.09 },
    faceMask: { color: '#5a4a40', alpha: 0.16, soft: 0.14, zCut: -0.2, lobes: [[0, -0.6, 0.55, 0.22, false], [0, -0.4, 0.09, 0.05, false]] }, // stubble: jaw + chin shadow
    face: { mouth: 'smile', mouthW: 0.06, mouthDepth: 0.018, mouthStroke: 0.016, expression: 'stern', browStyle: 'wedge', browArch: -0.005 },
  }),
  // Matched to reference/ref-sweater-boy-turnaround.webp: clay-style chibi boy, chunky layered hair
  // with a cowlick, rib-knit sweater, wide cream trousers with rolled cuffs, chunky black shoes.
  sweaterBoy: {
    name: 'Sweater boy', earType: 'bear', stripes: false,
    colors: { fur: '#f7bd8f', body: '#1c2742', limb: '#1c2742', leg: '#ecdcc8', paw: '#f7bd8f', foot: '#262120', earInner: '#ee9f78', sheen: '#5d6b8c' }, // navy sweater
    head: { y: 3.24, rx: 0.66, ry: 0.6, rz: 0.6, squareness: 2.1, cheek: 0.12, crown: 0.0, chinFlat: 0.08, tiltX: 0 },
    ears: { x: 0.45, y: -0.06, z: 0.0, h: 0.2, r: 0.14, flat: 0.66, tilt: 1.4, yaw: 0.15, pitch: 0, blend: 0.5, innerFrom: 0.02, innerW: 0.5 },
    muzzle: { enabled: false },
    neck: { enabled: true, y0: 2.45, r: 0.19 }, // short skin neck between the crewneck and the head (≈0.04 × height)
    // hair = its OWN mesh on the head (lib/hair.js): thin cap + 3 shingled tiers of tapered clay locks + cowlick
    hair: { enabled: true, color: '#5a3326', front: 0.6, side: 0.15, back: -0.35, fringe: 0, roughness: 0.9, thick: 0.0, top: 0, edge: 0.035, streak: 0.0,
      // shell mode: one mesh = union of fat petal domes over the head (lib/hair.js shellGeometry)
      mesh: { nape: { y: -0.44, thick: 0.115, groove: 0.2 }, cap: 0.03, jitter: 0.35, twist: 0.4, belly: 1.5, bulge: 0.03, crease: 0.45,
        tiers: [ // crown -> hairline; upper tiers sit higher (lift) so their tips shingle over the next tier
          { n: 4, from: 0.0, to: 0.7, az: 0.0, width: 1.3, thick: 0.13, lift: 0.1, tipLift: 0.05 },
          { n: 6, from: 0.2, to: 0.92, az: 0.5, width: 1.3, thick: 0.13, lift: 0.075, tipLift: 0.05 },
          { n: 8, from: 0.45, to: 1.1, az: 0.0, width: 1.3, thick: 0.12, lift: 0.05, tipLift: 0.05 },
          { n: 10, from: 0.68, to: 1.13, az: 0.5, width: 1.3, thick: 0.11, lift: 0.03, tipLift: 0.04 },
        ],
        extra: [ // crown tuft: broad locks flicking up and back
          { az0: 0.2, az1: 0.5, e0: 0.75, e1: -0.25, w: 0.15, t: 0.13, lift: 0.14, tipLift: 0.16 },
          { az0: -0.35, az1: -0.75, e0: 0.7, e1: -0.15, w: 0.14, t: 0.12, lift: 0.14, tipLift: 0.13 },
        ] } },
    // boxy sweater whose straight ribbed waistband (hem) overhangs a trouser pelvis (under), separate crewneck ring
    // proportions measured on the reference (fractions of total height 4.15): head+hair .34, neck .04,
    // sweater .24, hem->floor .39; widths: head .34, torso between sleeves .19, sweater hem .29, both trouser legs .25
    body: { y0: 1.57, y1: 2.72, powTop: 0.7, r: 0.45, hipIn: 0.84, hipInH: 0.45, zScale: 0.66, zBottom: 0.6, taper: 0.08, pow: 0.24, powBottom: 0.03, chest: 0, waist: 0, belly: false,
      beltY: 1.6, hem: 0.05, hemH: 0.14, collarY: 2.6, collarV: 0, // sweater ends flat at its ribbed hem; legs meet under it
      crew: { y: 2.57, tube: 0.038, h: 1.6, out: 0.5, ribs: 110, dark: 0.04 } },
    knit: { ribs: 90, amp: 0.06, bandRibs: 140, bandAmp: 0.12, bandDark: 0.04, collarH: 0.07, sleeveRibs: 40, cuffRibs: 50, cuffH: 0.12 },
    arms: { sx: 0.37, sy: 2.3, ex: 0.53, ey: 1.72, ez: 0.05, r: 0.145, paw: 0, cuff: 1.0, puff: 0.05, gather: 0.03, taper: 0.32 }, // sleeve to the wrist, hand mesh below
    hands: { enabled: true, size: 1.3, curl: 0.92, thumbCurl: -0.8, thumbOppose: 0.3, sleeveIn: -0.035, wristR: [0.032, 0.036], wristUp: 0.12 }, // a little wrist shows below the cuff
    shoes: { enabled: true, color: '#2a2422', soleColor: '#1d1918', w: 0.2, h: 0.34, front: 0.45, back: 0.27, sole: 0.075, lip: 0.022, toeRound: 0.08, toeLift: 0.03, z: 0.05, groove: 0.55 },
    legs: { x: 0.185, r: 0.19, top: 1.72, thigh: 0.02, flare: 0.06, crease: 0.07, tuckY: 1.6, tuck: 0.65, hemY: 0.15, seat: { y: 1.3, top: 1.66, tuckY: 1.57, tuck: 1.0, zTop: 1.0, k: 0.4, kH: 0.2, ride: 0.22, eps: 0.004, soft: 0.25, gap: 0.2 }, drape: { gap: 0.008, floor: 0.03, inset: 0.92, smooth: 4, fade: 0.3 }, cuff: { y0: 0.15, y1: 0.38, bump: 0.08 } }, // legs overlap at the crotch (no gap); tops stay inside the sweater
    feet: { r: 0.22, h: 0.17, creamY: 0.18, stretch: 0.45, fwd: 0.11, toeOut: 0.08 },
    tail: { enabled: false },
    material: { roughness: 0.85, sheen: 0.3, sheenRoughness: 0.6, grain: 0.03 },
    face: { ink: '#2e1a12', sclera: '#fdf9f4', eyeX: 0.255, eyeY: -0.05, eyeRX: 0.155, eyeRY: 0.18, outline: 0.016,
      pupilRX: 0.115, pupilRY: 0.13, pupilDX: 0.0, pupilDY: -0.01, roundIris: '#5a2f1c', hlR: 0.04, hlDX: 0.04, hlDY: 0.05, hl2R: 0.018,
      browColor: '#5c2f24', browX: 0.25, browY: 0.19, browW: 0.14, browThick: 0.055, browArch: 0.025,
      nose: 'none', mouth: 'smile', mouthY: -0.29, mouthW: 0.045, mouthDepth: 0.025, mouthStroke: 0.014 },
  },
};

// ── sweaterGirl: same workflow as sweaterBoy (mesh hair, rigged hands, shoes, flat sweater hem) ──
// + jaw-length bob with a fringe and two clay pigtails (hair.mesh.tails), pleated skirt (P.skirt) over bare legs in
// knee socks (legs.sock), Mary Jane shoes (shoes.strap), lashes + blush on the baked face.
const PIGTAIL = (s) => ({
  pts: [[s * 0.47, 0.32, -0.28], [s * 0.7, 0.5, -0.47], [s * 0.92, 0.44, -0.5], [s * 1.06, 0.08, -0.4], [s * 1.02, -0.36, -0.24], [s * 0.9, -0.7, -0.06]], // out along the head normal, then falls
  r: 0.21, n: 5, groove: 0.16, twist: 1.2, tip: 3.5, gather: 0.5, flare: 0.22, tie: { color: '#f2e8d8', u: 0.14, t: 0.045 },
});
PRESETS.sweaterGirl = merge(PRESETS.sweaterBoy, {
  name: 'Sweater girl', earType: 'none',
  colors: { body: '#1c2742', limb: '#1c2742', leg: '#f7bd8f', foot: '#5a3a28', sheen: '#5d6b8c' }, // navy knit (matches the boy)
  hair: { color: '#6b3a22', front: 0.56, frontW: 0.22, side: -0.5, back: -0.62, roughness: 0.85,
    mesh: { nape: { y: -0.74, n: 8 }, cap: 0.03, jitter: 0.2, twist: 0.12, belly: 1.6, bulge: 0.03, crease: 0.45,
      tiers: [
        { n: 5, from: 0.0, to: 0.62, az: 0.0, width: 1.3, thick: 0.13, lift: 0.1, tipLift: 0.03 },
        { n: 7, from: 0.18, to: 0.85, az: 0.5, width: 1.3, thick: 0.13, lift: 0.075, tipLift: 0.03 },
        { n: 9, from: 0.42, to: 1.02, az: 0.0, width: 1.3, thick: 0.12, lift: 0.05, tipLift: 0.04 },
        { n: 12, from: 0.66, to: 1.1, az: 0.5, width: 1.25, thick: 0.11, lift: 0.03, tipLift: 0.05 },
      ],
      extra: [],
      tails: [PIGTAIL(1), PIGTAIL(-1)] } },
  arms: { taper: 0.3 },
  skirt: { enabled: true, color: '#ecdcc8', top: 1.63, y: 1.04, rTop: 0.37, rBot: 0.54, zTop: 0.62, zBot: 0.8, bell: 0.8,
    pleats: 14, depth: 0.09, fold: 0.25, ride: 0.5 },
  legs: { x: 0.15, r: 0.115, top: 1.72, thigh: 0.12, flare: 0, crease: 0, tuckY: null, hemY: 0.14, seat: null, drape: null, cuff: null,
    sock: { y: 0.78, color: '#f8f5ef', band: 0.09 } },
  shoes: { color: '#5a3a28', soleColor: '#2a1d16', w: 0.155, h: 0.29, front: 0.38, back: 0.21, sole: 0.06, lip: 0.016, toeRound: 0.35, toeLift: 0.03, z: 0.05, groove: 0.5,
    strap: { color: '#5a3a28', sock: '#f8f5ef', z: 0.05, w: 0.026, open: 0.8, reach: 0.3 } },
  face: { eyeRX: 0.16, eyeRY: 0.19, lashes: 0.05, lashW: 0.014, lashAngles: [0.2, 0.55, 0.9], blush: 'rgba(255,128,118,0.38)',
    browColor: '#6b3a22', browW: 0.13, browThick: 0.042, browY: 0.2, mouthW: 0.05 },
});

// ── Parents: the kids' presets grown up. grownUp() remaps every HEIGHT in a sweater-kid preset:
// below the sweater hem (beltY) heights scale by legK; above it the torso scales by torsoK; the head keeps its offset
// above the neck (head size is unchanged -> smaller head:body ratio = adult). Widths are set per character after.
export function grownUp(base, legK, torsoK, over) {
  const P = merge(base, {}), hem = base.body.beltY;
  const Y = (y) => (y <= hem ? y * legK : hem * legK + (y - hem) * torsoK);
  const B = P.body;
  const neckTop = base.body.collarY;                                  // the head rides the remapped neckline
  P.head = { ...P.head, y: Y(neckTop) + (base.head.y - neckTop) };
  if (P.neck) P.neck = { ...P.neck, y0: Y(P.neck.y0) };
  P.body = { ...B, y0: Y(B.y0), y1: Y(B.y1), beltY: Y(B.beltY), collarY: Y(B.collarY), crew: B.crew && { ...B.crew, y: Y(B.crew.y) } };
  P.arms = { ...P.arms, sy: Y(P.arms.sy), ey: Y(P.arms.ey) };
  const L = P.legs;
  P.legs = { ...L, top: Y(L.top), tuckY: L.tuckY == null ? L.tuckY : Y(L.tuckY),
    seat: L.seat && { ...L.seat, y: Y(L.seat.y), top: Y(L.seat.top), tuckY: Y(L.seat.tuckY) },
    sock: L.sock && { ...L.sock, y: Y(L.sock.y) } };
  if (P.skirt) P.skirt = { ...P.skirt, top: Y(P.skirt.top), y: Y(P.skirt.y) };
  return merge(P, over);
}
const FAMILY = { navy: '#1c2742', navySheen: '#5d6b8c', oat: '#e6d8c0', oatSheen: '#f4ecdf', brown: '#5a3a28', brownSole: '#2a1d16' };

// Dad: oatmeal knit, navy trousers (same seamless lap + gravity drape), brown shoes, short sculpted hair, squarer jaw
PRESETS.sweaterDad = grownUp(PRESETS.sweaterBoy, 1.45, 1.25, {
  name: 'Sweater dad',
  colors: { body: FAMILY.oat, limb: FAMILY.oat, leg: FAMILY.navy, foot: FAMILY.brown, sheen: FAMILY.oatSheen },
  head: { rx: 0.64, ry: 0.62, rz: 0.6, squareness: 2.35, cheek: 0.06, chinFlat: 0.16 },
  hair: { color: '#4a2a1d', front: 0.62 },
  body: { r: 0.56, zScale: 0.66, hipIn: 0.95, zBottom: 0.6 }, // = sweaterBoy ratios scaled by r/.45 (k 1.244); hipIn .95: the taller torso widens slower above the hem
  neck: { r: 0.21 },
  arms: { sx: 0.45, ex: 0.62, r: 0.165 },
  hands: { size: 1.55 },
  legs: { x: 0.23, r: 0.236, crease: 0.08 },
  shoes: { color: FAMILY.brown, soleColor: FAMILY.brownSole, w: 0.23, h: 0.36, front: 0.52, back: 0.3 },
  face: { eyeX: 0.25, eyeY: -0.04, eyeRX: 0.14, eyeRY: 0.16, pupilRX: 0.1, pupilRY: 0.115, hlR: 0.035,
    browColor: '#4a2a1d', browW: 0.17, browThick: 0.065, browY: 0.18, browArch: 0.015, mouthW: 0.06, mouthY: -0.3 },
});

// Mom: oatmeal knit, navy pleated midi skirt, brown Mary Janes, bob + one low clay ponytail with a navy tie
PRESETS.sweaterMom = grownUp(PRESETS.sweaterGirl, 1.45, 1.25, {
  name: 'Sweater mom',
  colors: { body: FAMILY.oat, limb: FAMILY.oat, foot: FAMILY.brown, sheen: FAMILY.oatSheen },
  head: { rx: 0.63, ry: 0.62, rz: 0.6, chinFlat: 0.1 },
  hair: { color: '#5a3020',
    mesh: { tails: [{ pts: [[0, 0.02, -0.5], [0, -0.06, -0.74], [0, -0.36, -0.84], [0, -0.74, -0.78], [0, -1.08, -0.62]],
      r: 0.22, n: 6, groove: 0.15, twist: 1.0, tip: 3.2, gather: 0.5, flare: 0.2, tie: { color: FAMILY.navy, u: 0.12, t: 0.045 } }] } },
  body: { r: 0.48 },
  arms: { sx: 0.39, ex: 0.55, r: 0.145 },
  hands: { size: 1.42 },
  legs: { x: 0.165, r: 0.145, sock: null },
  skirt: { color: FAMILY.navy, y: 1.0, rTop: 0.4, rBot: 0.6, zTop: 0.62, zBot: 0.78, bell: 0.9, pleats: 18, depth: 0.08 },
  shoes: { color: FAMILY.brown, soleColor: FAMILY.brownSole, w: 0.165, h: 0.3, front: 0.42, back: 0.24,
    strap: { color: FAMILY.brown, sock: '#f1c6a3', z: 0.05 } },
  face: { eyeRX: 0.145, eyeRY: 0.17, pupilRX: 0.105, pupilRY: 0.12, hlR: 0.036, lashes: 0.055, blush: 'rgba(240,120,110,0.28)',
    browColor: '#5a3020', browW: 0.15, browThick: 0.045 },
});

// ── Relatives (same workflow) ──
// coiled clay bun: a tail tube wound as a flat spiral that rises off the head at `c` along normal `nrm`
export function bunCoil(c, nrm, R = 0.21, turns = 2.2, rise = 0.16) {
  const N = nrm.map((v) => v / Math.hypot(...nrm)), X = [1, 0, 0];
  const Y = [N[1] * X[2] - N[2] * X[1], N[2] * X[0] - N[0] * X[2], N[0] * X[1] - N[1] * X[0]];
  const pts = [], K = 22;
  for (let k = 0; k <= K; k++) {
    const t = k / K, a = t * turns * Math.PI * 2, r = R * (1 - 0.82 * t), h = rise * Math.sqrt(t) - 0.04;
    pts.push([0, 1, 2].map((j) => c[j] + r * (Math.cos(a) * X[j] + Math.sin(a) * Y[j]) + h * N[j]));
  }
  return pts;
}
export const GRAND = { brown: '#6b4a35', brownSheen: '#a8836a', grey: '#c9c5be', silver: '#dcd8d2', shoe: '#2e2420' };

// Grandpa: receding grey hair (bald crown), bushy grey brows, clay moustache, round tortoiseshell glasses, brown knit + cream trousers
PRESETS.sweaterGrandpa = grownUp(PRESETS.sweaterBoy, 1.4, 1.22, {
  name: 'Sweater grandpa',
  colors: { body: GRAND.brown, limb: GRAND.brown, leg: '#e6d8c0', foot: GRAND.shoe, sheen: GRAND.brownSheen },
  head: { rx: 0.65, ry: 0.62, rz: 0.6, squareness: 2.3, cheek: 0.1, chinFlat: 0.12 },
  hair: { color: GRAND.grey, front: 0.3, frontW: 0.1, side: 0.0, back: -0.6, roughness: 0.9,
    mesh: { nape: null, cap: 0.02, jitter: 0.3, twist: 0.3, belly: 1.6, bulge: 0.02, crease: 0.4,
      tiers: [ // no crown tiers -> bald top; a horseshoe of locks round the sides and back
        { n: 14, from: 0.74, to: 1.04, az: 0.0, width: 2.0, thick: 0.07, lift: 0.02, tipLift: 0.01, skipFront: 1.0 },
        { n: 18, from: 0.84, to: 1.1, az: 0.5, width: 2.0, thick: 0.065, lift: 0.012, tipLift: 0.01, skipFront: 1.15 },
      ], extra: [] } },
  body: { r: 0.58, zScale: 0.66, hipIn: 0.95, zBottom: 0.6 }, // = sweaterBoy ratios x1.289
  neck: { r: 0.21 },
  arms: { sx: 0.45, ex: 0.62, r: 0.165 },
  hands: { size: 1.5 },
  legs: { x: 0.238, r: 0.245 },
  shoes: { color: GRAND.shoe, soleColor: '#1a1412', w: 0.23, h: 0.35, front: 0.5, back: 0.3 },
  glasses: { enabled: true, r: 0.175, t: 0.017, z: 0.05, tilt: 0.38, color: '#5b3a26', roughness: 0.3 },
  moustache: { enabled: true, y: -0.215, w: 0.19, r: 0.058, droop: 0.05, flat: 0.65, color: '#d6d1ca' },
  face: { eyeX: 0.25, eyeY: -0.04, eyeRX: 0.12, eyeRY: 0.14, pupilRX: 0.09, pupilRY: 0.105, hlR: 0.03,
    browColor: '#9b958d', browW: 0.19, browThick: 0.075, browY: 0.17, browArch: 0.02, mouthW: 0.055, mouthY: -0.31,
    blush: 'rgba(235,120,100,0.22)' },
});

// Grandma: silver bob + coiled clay bun, gold round glasses, cream knit + brown pleated midi skirt
PRESETS.sweaterGrandma = grownUp(PRESETS.sweaterGirl, 1.38, 1.2, {
  name: 'Sweater grandma',
  colors: { body: '#e6d8c0', limb: '#e6d8c0', foot: GRAND.shoe, sheen: '#f4ecdf' },
  head: { rx: 0.64, ry: 0.62, rz: 0.6, chinFlat: 0.1 },
  hair: { color: GRAND.silver, front: 0.5, frontW: 0.2, side: -0.25, back: -0.4,
    mesh: { tails: [{ pts: bunCoil([0, 0.66, -0.44], [0, 0.75, -0.66], 0.24, 2.2, 0.24), r: 0.14, n: 4, groove: 0.14, twist: 0.6, tip: 4 }] } },
  body: { r: 0.48 },
  arms: { sx: 0.39, ex: 0.55, r: 0.145 },
  hands: { size: 1.4 },
  legs: { x: 0.165, r: 0.145, sock: null },
  skirt: { color: GRAND.brown, y: 1.0, rTop: 0.4, rBot: 0.6, zTop: 0.62, zBot: 0.78, bell: 0.9, pleats: 18, depth: 0.08 },
  shoes: { color: GRAND.shoe, soleColor: '#1a1412', w: 0.165, h: 0.3, front: 0.42, back: 0.24, strap: { color: GRAND.shoe, sock: '#f1c6a3', z: 0.05 } },
  glasses: { enabled: true, r: 0.17, t: 0.012, z: 0.05, tilt: 0.38, color: '#c09a5b', metal: 0.8, roughness: 0.25 },
  face: { eyeRX: 0.125, eyeRY: 0.145, pupilRX: 0.092, pupilRY: 0.105, hlR: 0.03, lashes: 0.04, blush: 'rgba(240,120,110,0.3)',
    browColor: '#b5afa8', browW: 0.15, browThick: 0.04 },
});

// Toddler (little sister): very short legs + torso, same head -> extra chibi; top-knot sprout with a navy tie
PRESETS.sweaterToddler = grownUp(PRESETS.sweaterGirl, 0.7, 0.8, {
  name: 'Sweater toddler',
  colors: { body: '#e6d8c0', limb: '#e6d8c0', sheen: '#f4ecdf' },
  head: { rx: 0.64, ry: 0.6, rz: 0.6, cheek: 0.16 },
  hair: { front: 0.66, side: -0.2, back: -0.4,
    mesh: { tails: [{ pts: [[0, 0.42, 0.0], [0, 0.68, 0.02], [0.02, 0.84, 0.08], [0.08, 0.94, 0.18], [0.16, 0.95, 0.27]], r: 0.1, n: 4, groove: 0.16, twist: 0.8, tip: 2.5, gather: 0.55, flare: 0.2, tie: { color: '#1c2742', u: 0.33, t: 0.03 } }] } },
  body: { r: 0.42 },
  arms: { sx: 0.34, ex: 0.47, r: 0.13 },
  hands: { size: 1.12 },
  legs: { x: 0.14, r: 0.11 },
  skirt: { color: '#1c2742', rTop: 0.34, rBot: 0.47 },
  shoes: { w: 0.14, h: 0.26, front: 0.32, back: 0.19 },
  face: { eyeRX: 0.17, eyeRY: 0.2, pupilRX: 0.125, pupilRY: 0.14, lashes: 0.03, mouthW: 0.04 },
});

// ── Friends: same kid base (sweaterBoy / sweaterGirl), different skin, hair silhouette, palette and one accessory each ──
export const SKIN = { fair: '#f9d3b4', light: '#f7bd8f', tan: '#dca079', brown: '#a8704c', deep: '#7a4a30' };
export const skin = (c, ear) => ({ fur: c, paw: c, earInner: ear });
// braid: a tail with strong twist + deep grooves reads as plaited clay
const BRAID = (s) => ({ pts: [[s * 0.5, 0.05, -0.3], [s * 0.66, -0.12, -0.3], [s * 0.72, -0.42, -0.18], [s * 0.7, -0.78, -0.02], [s * 0.66, -1.06, 0.06]],
  r: 0.145, n: 3, groove: 0.34, twist: 5.0, tip: 2.2, gather: 0.75, flare: 0.25, tie: { color: '#f2b84b', u: 0.86, t: 0.035 } });

// Kofi: deep skin, round afro puff, mustard knit, charcoal trousers, white sneakers
PRESETS.friendKofi = merge(PRESETS.sweaterBoy, {
  name: 'Friend Kofi',
  colors: { ...skin(SKIN.deep, '#5e3522'), body: '#8a5a1a', limb: '#8a5a1a', leg: '#ecdcc8', foot: '#3a2a22', sheen: '#c09050' },
  hair: { color: '#1d1512', front: 0.7, frontW: 0.3, side: 0.15, back: -0.3, // afro puff = curls mode (round clay bumps), no locks
    mesh: { cap: 0.02, crease: 0.55, tiers: [], extra: [], curls: { n: 340, r: 0.24, base: 0.15, bump: 0.07, jitter: 0.35, flat: 1, top: 0.5 } } },
  shoes: { color: '#3a2a22', soleColor: '#1f1612' },
  face: { roundIris: '#2b170e', browColor: '#1d1512', browThick: 0.06, blush: 'rgba(200,90,80,0.16)', mouth: 'grin', mouthW: 0.08 },
});

// Amara: brown skin, two long plaited braids with gold cuffs, coral knit, denim pleated skirt, white socks
PRESETS.friendAmara = merge(PRESETS.sweaterGirl, {
  name: 'Friend Amara',
  colors: { ...skin(SKIN.brown, '#7d4b30'), body: '#5e1f2b', limb: '#5e1f2b', leg: SKIN.brown, sheen: '#9a5a66' },
  hair: { color: '#24160f', front: 0.6, frontW: 0.12, side: -0.3, back: -0.5,
    mesh: { jitter: 0.1, tiers: [
      { n: 6, from: 0.0, to: 0.7, az: 0.0, width: 1.25, thick: 0.1, lift: 0.06, tipLift: 0.01 },
      { n: 9, from: 0.3, to: 0.95, az: 0.5, width: 1.25, thick: 0.1, lift: 0.045, tipLift: 0.01 },
      { n: 12, from: 0.6, to: 1.08, az: 0.0, width: 1.2, thick: 0.09, lift: 0.03, tipLift: 0.01 },
      { n: 14, from: 0.8, to: 1.12, az: 0.5, width: 1.2, thick: 0.08, lift: 0.02, tipLift: 0.01 },
    ], tails: [BRAID(1), BRAID(-1)] } },
  skirt: { color: '#ecdcc8' },
  legs: { sock: { color: '#f8f5ef' } },
  shoes: { color: '#5a3a28', soleColor: '#2a1d16', strap: { color: '#5a3a28', sock: '#f8f5ef' } },
  face: { roundIris: '#2b170e', browColor: '#24160f', blush: 'rgba(200,80,70,0.3)' },
});

// Leo: fair freckled skin, ginger swept tuft, thick black round glasses, forest-green knit, grey trousers
PRESETS.friendLeo = merge(PRESETS.sweaterBoy, {
  name: 'Friend Leo',
  colors: { ...skin(SKIN.fair, '#f0a88a'), body: '#1d3a2e', limb: '#1d3a2e', leg: '#ecdcc8', foot: '#3a2a22', sheen: '#58786a' },
  hair: { color: '#c0612c' },
  glasses: { enabled: true, r: 0.19, t: 0.024, z: 0.05, tilt: 0.38, color: '#1c1a1a', roughness: 0.35 },
  face: { roundIris: '#3d6b4a', browColor: '#a8532a', freckles: 'rgba(170,90,50,0.55)', blush: 'rgba(255,130,120,0.3)' },
});

// Mei: light skin, black bob with a high clay top bun + lavender tie, lilac knit, charcoal skirt, black Mary Janes
PRESETS.friendMei = merge(PRESETS.sweaterGirl, {
  name: 'Friend Mei',
  colors: { ...skin('#f6ccaa', '#eaa486'), body: '#e6d8c0', limb: '#e6d8c0', leg: '#f6ccaa', sheen: '#f4ecdf' },
  hair: { color: '#1b1719', front: 0.5, frontW: 0.35, side: -0.45, back: -0.55,
    mesh: { tails: [{ pts: bunCoil([0, 0.82, -0.1], [0, 1, -0.2], 0.22, 2.3, 0.26), r: 0.13, n: 4, groove: 0.14, twist: 0.6, tip: 4 }] } },
  skirt: { color: '#3a2540' },
  legs: { sock: { color: '#f4f0f8' } },
  shoes: { color: '#1f1c1e', soleColor: '#121012', strap: { color: '#1f1c1e', sock: '#f4f0f8' } },
  face: { roundIris: '#2a1a14', browColor: '#1b1719', eyeRY: 0.17, blush: 'rgba(255,130,140,0.38)' },
});

// Sam: tan skin, spiky golden hair, tomato-red knit, navy trousers, red sneakers
PRESETS.friendSam = merge(PRESETS.sweaterBoy, {
  name: 'Friend Sam',
  colors: { ...skin(SKIN.tan, '#c47f5c'), body: '#b8433a', limb: '#b8433a', leg: '#1c2742', foot: '#b8433a', sheen: '#e48a80' },
  hair: { color: '#e0b052', back: -0.62, // nape covered (boy: -.35 leaves a zigzag of skin under spiky tips) — spiky = the boy's closed shell (back/nape fully covered) + spikes ONLY on the crown/front
    mesh: { jitter: 0.35, twist: 0.45, tiers: [
      { n: 5, from: 0.0, to: 0.7, az: 0.0, width: 1.3, thick: 0.13, lift: 0.11, tipLift: 0.12 },
      { n: 7, from: 0.2, to: 0.92, az: 0.5, width: 1.3, thick: 0.13, lift: 0.08, tipLift: 0.09 },
      { n: 9, from: 0.45, to: 1.1, az: 0.0, width: 1.3, thick: 0.12, lift: 0.05, tipLift: 0.04 },
      { n: 13, from: 0.68, to: 1.12, az: 0.5, width: 1.45, thick: 0.11, lift: 0.03, tipLift: 0.0 },
    ], extra: [ // spikes flicking up from the crown towards the front (az ~0 = face)
      { az0: 0.15, az1: 0.3, e0: 0.55, e1: -0.3, w: 0.14, t: 0.13, lift: 0.16, tipLift: 0.24 },
      { az0: -0.35, az1: -0.5, e0: 0.55, e1: -0.25, w: 0.14, t: 0.13, lift: 0.15, tipLift: 0.22 },
      { az0: 0.75, az1: 0.95, e0: 0.6, e1: -0.2, w: 0.13, t: 0.12, lift: 0.14, tipLift: 0.2 },
      { az0: -0.9, az1: -1.1, e0: 0.6, e1: -0.2, w: 0.13, t: 0.12, lift: 0.14, tipLift: 0.2 },
    ] } },
  shoes: { color: '#c4473c', soleColor: '#f3efe8' },
  face: { roundIris: '#4a2a16', browColor: '#b88a3a', mouth: 'grin', mouthW: 0.07 },
});

// ── Festive / winter outfits (lib/festive.js): same characters + fair-isle colour-work band on the knit (knit.pattern),
// one head piece each (beanie | santa hat | earmuffs | reindeer antlers) and/or a striped scarf. Palette: the cast's deep
// shades + cream, with one festive red #8e2a2a and pine green #1d3a2e.
const XM = { red: '#8e2a2a', pine: '#1d3a2e', cream: '#ecdcc8', snow: '#f3ece0', navy: '#1c2742' };
const fair = (color, color2, at = 0.55, cell = 0.028) => ({ knit: { pattern: { color, color2, at, cell } } });
const xmas = (base, over) => merge(merge(PRESETS[base], { name: PRESETS[base].name + ' (festive)' }), over);
Object.assign(PRESETS, {
  xmasBoy: xmas('sweaterBoy', { ...fair(XM.cream, XM.red), hat: { enabled: true, type: 'beanie', color: XM.red, cuff: XM.red, pom: XM.snow, pad: 0.24, brimY: 0.24 } }),
  xmasGirl: xmas('sweaterGirl', { ...fair(XM.cream, XM.red), hat: { enabled: true, type: 'beanie', color: XM.cream, cuff: XM.cream, pom: XM.red, pad: 0.2, brimY: 0.26 } }),
  xmasToddler: xmas('sweaterToddler', { ...fair(XM.red, XM.pine), antlers: { enabled: true, color: '#7a5236', band: XM.red, bells: '#d9a441', pad: 0.2 } }),
  xmasDad: xmas('sweaterDad', { ...fair(XM.navy, XM.red), hat: { enabled: true, type: 'santa', color: XM.red, cuff: XM.snow, pad: 0.2, brimY: 0.22 } }),
  xmasMom: xmas('sweaterMom', { ...fair('#5e1f2b', XM.pine), scarf: { enabled: true, color: XM.red, stripe: XM.snow } }),
  xmasGrandpa: xmas('sweaterGrandpa', { ...fair(XM.cream, XM.red), hat: { enabled: true, type: 'beanie', color: XM.cream, cuff: XM.cream, pom: '#6b4a35', pad: 0.1, brimY: 0.2 },
    scarf: { enabled: true, color: XM.pine, stripe: XM.cream } }),
  xmasGrandma: xmas('sweaterGrandma', { ...fair(XM.red, XM.pine), scarf: { enabled: true, color: XM.pine, stripe: XM.cream } }),
  xmasKofi: xmas('friendKofi', { ...fair(XM.cream, XM.red), earmuffs: { fit: true, enabled: true, color: XM.cream, band: XM.red, pad: 0.3, r: 0.2, y: -0.08 } }),
  xmasAmara: xmas('friendAmara', { ...fair(XM.cream, XM.pine), hat: { enabled: true, type: 'beanie', color: XM.cream, cuff: XM.cream, pom: '#5e1f2b', pad: 0.16, brimY: 0.26 } }),
  xmasLeo: xmas('friendLeo', { ...fair(XM.cream, XM.red), hat: { enabled: true, type: 'santa', color: XM.red, cuff: XM.snow, pad: 0.2, brimY: 0.24, flop: -1 } }),
  xmasMei: xmas('friendMei', { ...fair(XM.red, '#3a2540'), scarf: { enabled: true, color: XM.red, stripe: XM.snow } }),
  xmasSam: xmas('friendSam', { ...fair(XM.cream, XM.pine), hat: { enabled: true, type: 'beanie', color: XM.pine, cuff: XM.pine, pom: XM.snow, pad: 0.26, brimY: 0.24 } }),
});
