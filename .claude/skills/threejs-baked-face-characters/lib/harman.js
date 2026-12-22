// ── "Hárman a házban" — the cast of the user's own animated series, as its own character family ──
// Same clay workflow (baked faces, rig, mesh hair) but its own look: every character has a clay NOSE of its own shape, story
// wardrobe from lib/gear.js, and a night palette: warm sweaters / hi-vis that pop against a cold blue house. No hoods anywhere.
// Import this file to register the presets in PRESETS and the acting poses in POSES.
//   harmanBence · harmanBenceLampa (headlamp, from episode 2) · harmanZsiga · harmanTopi · harmanTopiZokni (shoes off)
//   harmanEtus · harmanEtusLes (binoculars at her eyes) · harmanGomboc · family: harmanAnya, harmanApa (+Silec), harmanNover (+Kabat), harmanIker (+Borond)
import { PRESETS, grownUp, SKIN, skin } from './presets.js';
import { POSES } from './poses.js';

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = isObj(b[k]) && isObj(a[k]) ? merge(a[k], b[k]) : b[k]; return o; };
export const H_COL = { green: '#1f5a3a', hair: '#4a2c1e', black: '#24232b', orange: '#e2661a', navy: '#1c2742', cream: '#ecdcc8', wine: '#7a2230', rose: '#cf7f92', mustard: '#c98a24', sage: '#6fae9e' };
const C = H_COL;

// Bence, 21: messy brown hair, oversized dark-navy Christmas jumper (cream + wine fair-isle), tartan pyjama trousers, two odd socks (no shoes)
const BENCE_LOOK = {
  name: 'Bence',
  colors: { ...skin(SKIN.light, '#ee9f78'), body: C.navy, limb: C.navy, leg: C.navy, foot: C.mustard, sheen: '#5d6b8c' },
  knit: { pattern: { color: C.cream, color2: '#a3303a', cell: 0.036, at: [0.55], sleeveOff: 0.06 } },
  head: { rx: 0.63, ry: 0.63, rz: 0.6, squareness: 2.15, cheek: 0.04, chinFlat: 0.1 },
  hair: { color: C.hair, front: 0.6,
    mesh: { jitter: 0.9, twist: 0.75, belly: 1.35,
      extra: [ // bed hair: locks that stick out every which way
        { az0: 0.2, az1: 0.7, e0: 0.7, e1: -0.35, w: 0.15, t: 0.13, lift: 0.14, tipLift: 0.24 },
        { az0: -0.4, az1: -1.0, e0: 0.7, e1: -0.2, w: 0.14, t: 0.12, lift: 0.14, tipLift: 0.2 },
        { az0: 1.0, az1: 1.5, e0: 0.45, e1: 1.05, w: 0.13, t: 0.12, lift: 0.1, tipLift: 0.2 },
        { az0: -1.1, az1: -1.7, e0: 0.4, e1: 1.0, w: 0.13, t: 0.12, lift: 0.1, tipLift: 0.22 },
        { az0: 2.6, az1: 3.0, e0: 0.4, e1: 1.1, w: 0.15, t: 0.13, lift: 0.1, tipLift: 0.2 },
        { az0: 0.25, az1: -0.12, e0: 0.45, e1: 1.12, w: 0.13, t: 0.11, lift: 0.08, tipLift: 0.09 },
      ] } },
  noseClay: { y: -0.165, r: 0.058, len: 0.075, color: '#f0a277' },
  body: { r: 0.6, zScale: 0.68, zBottom: 0.62, hipIn: 0.98, hem: 0.03, hemH: 0.17, crew: { tube: 0.045 } }, // oversized: hangs wide of the hips
  neck: { r: 0.19 },
  arms: { sx: 0.47, ex: 0.68, r: 0.185, taper: 0.22, puff: 0.12 },
  hands: { size: 1.4, sleeveIn: -0.01 },
  legs: { x: 0.215, r: 0.22, crease: 0, flare: 0, cuff: null, drape: null, hemY: 0.42, // cropped, so the odd socks show
    plaid: { color2: C.wine, line: C.cream, cell: 0.2, r: 0.22 } },
  shoes: { color: C.mustard, soleColor: '#a9721c', w: 0.17, h: 0.27, front: 0.42, back: 0.24, sole: 0.025, lip: 0.003, toeRound: 0.45, toeLift: 0.0, groove: 0, roughness: 0.95, clearcoat: 0, sheen: 0.5,
    left: { color: C.mustard, soleColor: C.mustard, knit: { stripe: C.cream, toe: C.wine, shaft: 0.62 } }, right: { color: '#2f6f8f', soleColor: '#2f6f8f', knit: { dots: C.cream, toe: '#e2661a', shaft: 0.62 } } },
  face: { eyeX: 0.245, eyeY: -0.03, eyeRX: 0.145, eyeRY: 0.17, pupilRX: 0.1, pupilRY: 0.115, hlR: 0.036, roundIris: '#4f7a46', browColor: '#3f2417', browW: 0.17, browThick: 0.058, browY: 0.19, browArch: 0.03,
    mouth: 'smile', mouthW: 0.065, mouthY: -0.31, freckles: 'rgba(170,95,55,0.35)' },
};
const BENCE = grownUp(PRESETS.sweaterBoy, 1.1, 1.04, BENCE_LOOK);

// Zsiga, the "brain": short and thin, needle moustache, hooded scheming eyes, black gloves, long belted black coat with a popped collar, hat two sizes too big
const ZSIGA = grownUp(PRESETS.sweaterGirl, 0.98, 1.02, {
  name: 'Zsiga', earType: 'bear',
  colors: { ...skin('#e3b592', '#c98a6c'), paw: '#1b1a1f', body: C.black, limb: C.black, leg: '#3a3a44', foot: '#1a181a', sheen: '#6a6a80' },
  head: { rx: 0.54, ry: 0.64, rz: 0.54, squareness: 2.2, cheek: -0.04, chinFlat: 0.0 },
  ears: { x: 0.4, y: -0.06, h: 0.2, r: 0.14 },
  hair: { color: '#1c1718', front: 0.6, frontW: 0.1, side: -0.08, back: -0.4, mesh: { tails: null, jitter: 0.1, tiers: [
    { n: 9, from: 0.3, to: 1.0, az: 0.5, width: 1.25, thick: 0.07, lift: 0.03, tipLift: 0.0 }, { n: 13, from: 0.6, to: 1.08, az: 0, width: 1.25, thick: 0.06, lift: 0.02, tipLift: 0.0 }] } },
  hat: { enabled: true, type: 'fedora', color: '#2b2932', band: C.wine, pad: 0.17, brimY: 0.31, brim: 0.44, crown: 0.74, tilt: 0.04, roll: -0.05 },
  noseClay: { y: -0.13, r: 0.062, len: 0.2, h: 1, point: 0.3, droop: 0.03, color: '#e8a585' },
  moustache: { enabled: true, y: -0.245, w: 0.38, r: 0.056, droop: -0.17, taper: 1.3, flat: 0.8, color: '#1c1718' },
  body: { r: 0.4, zScale: 0.68, hem: 0, hipIn: 0.92, vneck: { color: '#b9b4ac', y0: 2.02, y1: 2.55, w: 0.2 }, crew: { tube: 0.05, h: 2.0, color: '#b9b4ac', out: 0.1 } },
  knit: null, neck: { r: 0.16 },
  arms: { sx: 0.33, ex: 0.47, r: 0.13, puff: 0, gather: 0, taper: 0.12 },
  hands: { size: 1.25 },
  skirt: { color: C.black, y: 0.42, rTop: 0.365, rBot: 0.56, zTop: 0.64, zBot: 0.8, bell: 1, pleats: 9, depth: 0.05, fold: 0.12, wrap: 0.035, wrapAz: 0.12, ride: 0.35 },
  legs: { x: 0.14, r: 0.115, sock: null, hemY: 0.12 },
  shoes: { color: '#1f1c1f', soleColor: '#0f0e10', w: 0.13, h: 0.24, front: 0.46, back: 0.19, toeRound: 0.7, clearcoat: 0.6, strap: null },
  lapels: { color: '#33313b', az: 0.62, collarH: 0.36, flare: 0.13 },
  belt: { color: '#33313b', buckle: '#a9863f', y: 1.66, w: 0.055, off: 0.03 },
  buttons: { color: '#0f0e12', ys: [1.86], xs: [-0.35, 0.35], r: 0.032 },
  props: [{ type: 'blueprint', hand: 'R' }],
  face: { eyeX: 0.2, eyeY: 0.01, eyeRX: 0.115, eyeRY: 0.135, outline: 0.014, pupilRX: 0.055, pupilRY: 0.066, pupilDX: 0.012, pupilDY: -0.022, hlR: 0.014, hl2R: 0, hlDX: 0.018, hlDY: 0.016, roundIris: '#3f4438', lid: 0.4, lidTilt: 0.42, lidLow: 0.14, lidColor: '#b98a6c', bags: 'rgba(95,55,50,0.55)', shade: 'rgba(60,30,30,0.3)', lashes: 0, blush: null,
    browStyle: 'wedge', browColor: '#1c1718', browX: 0.195, browY: 0.145, browW: 0.23, browThick: 0.07, browArch: 0.02, browTilt: 0.34, mouth: 'smile', mouthW: 0.05, mouthY: -0.355, mouthDepth: 0.014, mouthStroke: 0.013, expression: 'smirk' },
});

// Topi, the "muscle": two metres, wide, stubble, heavy brow, crooked look, dark bobble hat, black gloves, orange courier vest
// (he is a softy underneath: setExpression('sad') / 'happy' drops the scowl for his "Bocsánat" beats)
const TOPI = grownUp(PRESETS.sweaterBoy, 1.42, 1.95, {
  name: 'Topi',
  colors: { ...skin('#e6b896', '#cf9072'), paw: '#1f1e22', body: '#2a2d36', limb: '#2a2d36', leg: '#2f2e33', foot: '#2a2220', sheen: '#6a7080' },
  head: { rx: 0.78, ry: 0.75, rz: 0.72, squareness: 2.05, cheek: 0.16, chinFlat: 0.12 },
  ears: { x: 0.53, y: -0.1 },
  hair: { color: '#3a241a', front: 0.8, frontW: 0.22 },
  hat: { enabled: true, type: 'beanie', color: '#2c2b33', cuff: '#2c2b33', pom: C.wine, pomR: 0.19, pad: 0.13, brimY: 0.2, cuffH: 0.2, tilt: 0.14 },
  noseClay: { y: -0.15, r: 0.098, len: 0.115, h: 0.85, color: '#d47f66' },
  body: { r: 0.95, zScale: 0.74, zBottom: 0.68, hipIn: 0.96, hips: 0.08, crew: { tube: 0.06 } },
  neck: { r: 0.3 },
  arms: { sx: 0.77, ex: 1.12, r: 0.28, taper: 0.26 },
  hands: { size: 2.15, wristR: [0.036, 0.04] },
  legs: { x: 0.39, r: 0.4, crease: 0.03, flare: 0.0 },
  shoes: { color: '#2a2422', soleColor: '#141110', w: 0.34, h: 0.42, front: 0.68, back: 0.36, sole: 0.1 },
  faceMask: { color: '#4a3a34', alpha: 0.34, soft: 0.13, zCut: -0.25, lobes: [[0, -0.56, 0.66, 0.3, false], [0, -0.26, 0.2, 0.05, false]] }, // stubble
  props: [{ type: 'crowbar', hand: 'R' }],
  vest: { color: C.orange, stripe: '#e4e6df', trim: '#a8440c', ink: '#262b38', text: 'FUTÁR', textW: 0.9, textY: 0.68 },
  face: { eyeX: 0.25, eyeY: -0.02, eyeRX: 0.115, eyeRY: 0.135, pupilRX: 0.058, pupilRY: 0.068, pupilDY: -0.02, hlR: 0.015, hlDX: 0.02, hlDY: 0.018, hl2R: 0, roundIris: '#4a3222', lid: 0.42, lidTilt: 0.3, lidLow: 0.12, lidColor: '#bd8c6e', bags: 'rgba(95,55,45,0.5)', shade: 'rgba(60,30,25,0.3)',
    browStyle: 'wedge', browColor: '#2e1c14', browX: 0.215, browY: 0.12, browW: 0.29, browThick: 0.1, browArch: 0.012, browTilt: 0.2, expression: 'stern', scar: { x0: 0.36, y0: -0.13, x1: 0.44, y1: -0.3, color: '#f3cdb4', w: 0.018 },
    mouth: 'smile', mouthW: 0.11, mouthY: -0.33, mouthDepth: 0.09, mouthStroke: 0.018, blush: null },
});

// Etus néni, 74: silver hair in curlers, pink dressing gown with a shawl collar, fluffy slippers, army binoculars
const ETUS = grownUp(PRESETS.sweaterGirl, 1.08, 1.12, {
  name: 'Etus néni',
  colors: { ...skin('#f6cdb0', '#eaa486'), body: C.rose, limb: C.rose, leg: '#e9b99a', foot: C.rose, sheen: '#f0b8c4' },
  head: { rx: 0.66, ry: 0.61, rz: 0.6, cheek: 0.12, chinFlat: 0.12 },
  hair: { color: '#cfcad0', front: 0.52, frontW: 0.2, side: -0.1, back: -0.35, mesh: { tails: null, jitter: 0.2, tiers: [
    { n: 6, from: 0, to: 0.7, az: 0, width: 1.3, thick: 0.08, lift: 0.04, tipLift: 0 }, { n: 10, from: 0.35, to: 0.98, az: 0.5, width: 1.3, thick: 0.08, lift: 0.03, tipLift: 0 }, { n: 13, from: 0.62, to: 1.08, az: 0, width: 1.25, thick: 0.08, lift: 0.02, tipLift: 0.01 }] } },
  curlers: { color: C.sage },
  noseClay: { y: -0.16, r: 0.066, len: 0.1, droop: 0.01, color: '#ec9c86' },
  body: { r: 0.56, zScale: 0.7, zBottom: 0.66, hipIn: 0.94, hem: 0, vneck: { color: '#f4ecdf', y0: 2.0, y1: 2.8, w: 0.3 }, crew: { tube: 0.03, color: '#f4ecdf' } },
  knit: null, neck: { r: 0.18 },
  arms: { sx: 0.45, ex: 0.62, r: 0.17, puff: 0.05, gather: 0, taper: 0.12 },
  hands: { size: 1.35 },
  skirt: { color: C.rose, y: 0.46, rTop: 0.53, rBot: 0.68, zTop: 0.67, zBot: 0.82, bell: 0.9, pleats: 11, depth: 0.045, fold: 0.1, wrap: 0.03, wrapAz: 0.14, ride: 0.35 },
  legs: { x: 0.19, r: 0.135, sock: { y: 0.62, color: '#e9e2d6', band: 0.08 } },
  shoes: { color: '#b85f78', soleColor: '#7c3a4e', w: 0.185, h: 0.26, front: 0.4, back: 0.22, toeRound: 0.3, roughness: 1, clearcoat: 0, sheen: 1, strap: null },
  shawl: { color: '#f2d3d6', w: 0.085 },
  belt: { color: '#b85f78', bow: true, w: 0.055, y: 1.8, off: 0.03 },
  binoculars: { size: 1.05, color: '#4a5234', strapOff: 0.1 },
  props: [{ type: 'notebook', hand: 'L' }],
  face: { eyeX: 0.245, eyeY: -0.02, eyeRX: 0.13, eyeRY: 0.15, pupilRX: 0.09, pupilRY: 0.102, hlR: 0.03, roundIris: '#4a6f8a', lashes: 0.035, browColor: '#a59fa8', browW: 0.16, browThick: 0.042, browY: 0.17, browArch: 0.045,
    mouth: 'smile', mouthW: 0.055, mouthY: -0.315, blush: 'rgba(235,95,105,0.35)', wrinkles: 'rgba(150,85,65,0.4)' },
});

// Gombóc: barrel-shaped black-and-tan dachshund in a red knitted vest
const GOMBOC = {
  name: 'Gombóc', species: 'dog', earType: 'none', stripes: false,
  colors: { fur: '#3b2620', cream: '#c98546', muzzle: '#c98546', paw: '#c98546', ear: '#2e1d19', sheen: '#8a6654' },
  head: { rx: 0.62, ry: 0.56, rz: 0.6, squareness: 2.05, cheek: 0.06, crown: 0.08, chinFlat: 0.05, scale: 0.66 },
  muzzle: { enabled: false }, tail: { enabled: false },
  beak: { enabled: true, y: -0.16, droop: 0.1, h: 0.5, r: 0.36, flat: 0.78, round: 0.42, tipR: 0.2, blend: 0.45, start: 0.01, color: '#c98546' },
  dog: {
    y: 0.62, len: 1.75, r: 0.4, belly: 0.14, tall: 0.96, head: [0, 1.2, 0.86], legX: 0.23, legTop: 0.36, legR: 0.105, legF: 0.27, legB: -0.3,
    nose: { r: [0.1, 0.075, 0.07], pos: [0, -0.12, 1.06] }, ear: { x: 0.5, y: 0.26, z: -0.06, h: 0.42, w: 0.27, t: 0.075, splay: 0.1 },
    vest: { z0: -0.3, z1: 0.27, off: 0.045, band: 0.09, color: '#a3242b', color2: '#ecdcc8', trim: 0, pattern: { color: '#ecdcc8', color2: '#ecdcc8', cell: 0.026 } },
  },
  face: { ink: '#1a100d', eyeX: 0.27, eyeY: 0.08, eyeRX: 0.12, eyeRY: 0.14, outline: 0.012, pupilRX: 0.098, pupilRY: 0.115, pupilDX: 0.01, pupilDY: 0, roundIris: '#6b3a1c', hlR: 0.034, hl2R: 0.015,
    browColor: '#c98546', browX: 0.23, browY: 0.29, browW: 0.13, browThick: 0.085, browArch: 0.01, nose: 'none', mouth: 'smile', mouthY: -0.27, mouthW: 0.11, mouthDepth: 0.05, mouthStroke: 0.018 },
};

// ── The family (episode 1: the farewell on the drive; later only photos and voice messages) ──
// Bence, his sister and his twin wear the SAME navy-blue Christmas jumper. Anya: wine coat + huge scarf. Apa: yellow ski jacket, goggles on his forehead even in the car. No hoods.
const JUMPER = { knit: BENCE.knit, body: { r: 0.54, zScale: 0.68, zBottom: 0.61, hipIn: 0.97, hem: 0.035, hemH: 0.16, crew: { tube: 0.043 } } };
const coat = (c, dark, y, top) => ({ knit: null, body: { hem: 0 }, skirt: { color: c, y, zTop: 0.64, zBot: 0.8, bell: 1, pleats: 9, depth: 0.05, fold: 0.1, wrap: 0.03, wrapAz: 0.12, ride: 0.35, ...top }, lapels: { color: dark, az: 0.62, collarH: 0.2, flare: 0.1 }, belt: { color: dark, w: 0.055, off: 0.03 } });

const ANYA = merge(PRESETS.sweaterMom, merge(coat(C.wine, '#5c1826', 0.62, { rTop: 0.45, rBot: 0.68 }), {
  name: 'Anya', noseClay: { y: -0.16, r: 0.052, len: 0.075, droop: -0.012, color: '#f0a277' },
  colors: { ...skin(SKIN.light, '#ee9f78'), body: C.wine, limb: C.wine, leg: '#3a2c30', foot: '#4a2c20', sheen: '#b06a76' },
  hair: { color: '#7a452a' }, arms: { taper: 0.14, gather: 0, puff: 0.02 },
  scarf: { enabled: true, color: '#e8d5b5', stripe: C.mustard, a: 0.16, b: 0.145, w: 0.27, len: 1.0, len2: 0.76, tailX: 0.1, off: 0.06 }, lapels: { collarH: 0 }, // the huge scarf
  shoes: { color: '#4a2c20', soleColor: '#2a1812', strap: null },
  belt: { buckle: '#c9a24a' }, face: { roundIris: '#4f7a46', browColor: '#5a3020', wrinkles: 'rgba(150,85,65,0.18)' } }));
const APA = merge(PRESETS.sweaterDad, {
  name: 'Apa', noseClay: { y: -0.13, r: 0.078, len: 0.115, color: '#eb9a74' }, knit: null,
  colors: { ...skin(SKIN.light, '#ee9f78'), body: '#e0a21c', limb: '#e0a21c', leg: '#2b3550', foot: '#2a2422', sheen: '#f5d27a' },
  body: { hem: 0.045, hemH: 0.1, crew: { tube: 0.075, h: 1.7, out: 0.4, color: '#24304f' } }, arms: { puff: 0.1, gather: 0, taper: 0.1, r: 0.19 },
  vest: { color: '#e8a91f', trim: '#a8720c', stripe: '#24304f', ink: '#3a2a10', bands: [0.8], bandW: 0.13, strap: false, vDepth: 0.0, quilt: 6, puff: 0.05, off: 0.05, y0: PRESETS.sweaterDad.body.beltY + 0.07 },
  hair: { color: C.hair }, goggles: { pad: 0.21, y: 0.37, frame: '#24304f', lens: '#d9622b', strap: '#24304f' }, // ski goggles pushed up on his forehead
  moustache: { enabled: true, y: -0.29, w: 0.3, r: 0.058, z: 0.05, droop: 0.045, color: '#4a2c1e' },
  face: { roundIris: '#4f7a46', browColor: '#3f2417', mouthY: -0.405, mouthW: 0.06 } });
const lock = (pts, r = 0.17) => ({ pts, r, n: 4, groove: 0.15, twist: 0.35, tip: 3 });
const LONG_HAIR = [
  ...[1, -1].map((s) => lock([[s * 0.54, 0.0, -0.24], [s * 0.62, -0.32, -0.12], [s * 0.6, -0.62, 0.1], [s * 0.5, -0.95, 0.36], [s * 0.45, -1.28, 0.4]], 0.15)),
  ...[-0.52, -0.27, 0, 0.27, 0.52].map((x, i) => lock([[x * 0.9, 0.12, -0.46 + Math.abs(x) * 0.15], [x * 1.12, -0.3, -0.62 + Math.abs(x) * 0.2], [x * 1.1, -0.75, -0.6 + Math.abs(x) * 0.25], [x * 0.95, -1.18, -0.52 + Math.abs(x) * 0.15], [x * 0.85, -1.42 + (i % 2) * 0.08, -0.55 + Math.abs(x) * 0.15]], 0.2)),
];
const NOVER = grownUp(PRESETS.sweaterBoy, 1.24, 1.08, merge(JUMPER, { // the older sister: same jumper, furry earmuffs, long loose hair
  name: 'A nővér', earType: 'none', noseClay: { y: -0.16, r: 0.048, len: 0.065, droop: -0.014, color: '#f0a277' },
  colors: { ...skin(SKIN.light, '#ee9f78'), body: C.navy, limb: C.navy, leg: '#cfc8bd', foot: '#f0ebe2', sheen: '#5d6b8c' },
  head: { rx: 0.62, ry: 0.61, rz: 0.59, cheek: 0.09, chinFlat: 0.08 },
  hair: { ...PRESETS.sweaterGirl.hair, color: '#7a4327', mesh: { ...PRESETS.sweaterGirl.hair.mesh, tails: LONG_HAIR } }, // fringe + long loose hair: two locks over the shoulders in front, a fan down the back
  earmuffs: { enabled: true, color: '#f6efe4', band: '#c2566a', pad: 0.2, fit: true, r: 0.2, y: -0.05, fur: 0.08 }, // furry earmuffs
  neck: { r: 0.175 }, arms: { sx: 0.43, ex: 0.61, r: 0.165, taper: 0.24, puff: 0.1 }, hands: { size: 1.36, sleeveIn: -0.015 },
  legs: { x: 0.2, r: 0.2 }, shoes: { color: '#f0ebe2', soleColor: '#b9b0a2', w: 0.19, h: 0.36 },
  face: { eyeX: 0.245, eyeY: -0.03, eyeRX: 0.14, eyeRY: 0.165, pupilRX: 0.1, pupilRY: 0.115, hlR: 0.036, roundIris: '#4f7a46', lashes: 0.05, browColor: '#4a2a1d', browW: 0.15, browThick: 0.045, browY: 0.185, browArch: 0.03, mouth: 'smile', mouthW: 0.06, mouthY: -0.3, blush: 'rgba(240,120,110,0.25)', freckles: 'rgba(170,95,55,0.3)' } }));
const NOVER_KABAT = grownUp(PRESETS.sweaterGirl, 1.24, 1.08, merge(coat('#efeae0', '#ddd5c6', 0.72, { rTop: 0.47, rBot: 0.66 }), { // white coat for the car; the blue jumper shows at the neck
  name: 'A nővér (fehér kabát)', noseClay: NOVER.noseClay, colors: { ...NOVER.colors, body: '#efeae0', limb: '#efeae0', leg: '#4a4650', sheen: '#ffffff' }, 
  head: NOVER.head && { rx: 0.62, ry: 0.61, rz: 0.59, cheek: 0.09, chinFlat: 0.08 }, hair: NOVER.hair, earmuffs: NOVER.earmuffs, neck: { r: 0.175 },
  body: { r: 0.5, zScale: 0.68, hem: 0, vneck: { color: C.navy, y0: 2.0, y1: 2.72, w: 0.24 }, crew: { tube: 0.045, color: C.navy } }, arms: { sx: 0.4, ex: 0.57, r: 0.155, puff: 0.03, gather: 0, taper: 0.12 }, hands: { size: 1.36 },
  legs: { sock: null }, shoes: { color: '#6b4a35', soleColor: '#3a2419', strap: null, w: 0.18 }, buttons: { color: '#b9a88c', ys: [2.12], xs: [-0.3, 0.3], r: 0.032 }, face: NOVER.face }));
{ // the coat closes where the lapels cross: the jumper's V must end ABOVE that point, or a dark slit shows below them
  const B = NOVER_KABAT.body; NOVER_KABAT.lapels = { ...NOVER_KABAT.lapels, cross: -0.05, y: B.beltY + 0.24 }; B.vneck = { ...B.vneck, y0: B.beltY + 0.36 };
}
// the twin: same face, colours and jumper (from behind you mix them up), a touch taller, hair combed over to one side instead of bed hair, narrower self-assured look
const IKER = merge(grownUp(PRESETS.sweaterBoy, 1.2, 1.08, BENCE_LOOK), {
  name: 'Az ikertestvér', legs: { plaid: null, hemY: PRESETS.sweaterBoy.legs.hemY }, colors: { leg: '#2f3646', foot: '#5a3a28' },
  shoes: { ...PRESETS.sweaterBoy.shoes, color: '#6b4630', soleColor: '#2a1d16', w: 0.215, h: 0.36, left: null, right: null },
  hair: { front: 0.5, frontW: 0.2, mesh: { jitter: 0.25, twist: 0.6, extra: [ // side parting on his right, everything swept to his left, a small flick at the end
    { az0: -0.75, az1: 0.35, e0: 0.5, e1: 0.98, w: 0.24, t: 0.12, lift: 0.1, tipLift: 0.05 },
    { az0: -0.7, az1: 0.85, e0: 0.35, e1: 1.0, w: 0.24, t: 0.13, lift: 0.13, tipLift: 0.12 },
    { az0: -0.9, az1: 1.35, e0: 0.22, e1: 0.95, w: 0.22, t: 0.12, lift: 0.13, tipLift: 0.12 },
    { az0: -0.8, az1: -1.3, e0: 0.45, e1: 1.1, w: 0.2, t: 0.1, lift: 0.06, tipLift: 0.02 } ] } },
  face: { freckles: null, lid: 0.23, lidTilt: -0.07, lidColor: SKIN.light, eyeRX: 0.14, browY: 0.165, browArch: 0.012, browTilt: 0.05, browThick: 0.062, mouthW: 0.075 } });
Object.assign(PRESETS, {
  harmanBence: BENCE,
  harmanBenceLampa: merge(BENCE, { name: 'Bence (fejlámpa)', headlamp: { color: C.orange, y: 0.3, tilt: 0.03, pad: 0.17 } }),
  harmanBenceTelefon: merge(BENCE, { name: 'Bence (telefon)', props: [{ type: 'phone', hand: 'R' }], idlePose: 'segitseg' }),
  harmanZsiga: ZSIGA,
  harmanTopi: TOPI,
  harmanTopiZokni: merge(TOPI, { name: 'Topi (zokniban)', props: null, shoes: { color: C.cream, soleColor: C.cream, sole: 0.03, lip: 0.003, h: 0.36, front: 0.56, back: 0.32, w: 0.26, groove: 0, toeLift: 0, clearcoat: 0, roughness: 0.95, knit: { stripe: C.wine, toe: '#34506e', freq: 30 } } }),
  harmanEtus: ETUS,
  harmanEtusLes: merge(ETUS, { name: 'Etus néni (lesen)', binoculars: { at: 'eyes', size: 1.45, z: 0.06 }, props: null, arms: { ey: ETUS.arms.ey - 0.42 } }),
  harmanGomboc: GOMBOC,
  harmanAnya: ANYA, harmanApa: APA, harmanNover: NOVER, harmanNoverKabat: NOVER_KABAT, harmanIker: IKER,
  harmanApaSilec: merge(APA, { name: 'Apa (sílécekkel)', props: [{ type: 'skis', hand: 'R' }], idlePose: 'silec' }),
  harmanIkerBorond: merge(IKER, { name: 'Az ikertestvér (bőrönddel)', props: [{ type: 'suitcase', hand: 'R' }], idlePose: 'borond' }),
});
export const HARMAN_CSALAD = ['harmanAnya', 'harmanApa', 'harmanNover', 'harmanBence', 'harmanIker'];
export const HARMAN = ['harmanBence', 'harmanZsiga', 'harmanTopi', 'harmanEtus', 'harmanGomboc'];

const loose = { curl: 0.35, thumbCurl: 0.2 }, point = { curl: 0.95, thumbCurl: 0.8, fingers: { index: 0 } };
// `reach` (lib/grip.js): hand position in arm lengths from the shoulder + where fingers and palm point, so the held thing faces the right way
Object.assign(POSES, {
  segitseg: { 'upperArm.L': [-0.5, 0, 1.0], 'lowerArm.L': [-1.9, 0, -0.5], head: [0.1, -0.1, 0.05], chest: [-0.04, 0.05, 0], hands: { L: { curl: 0.12, thumbCurl: 0, spread: 0.14 } },
    reach: { R: { at: [0.02, -0.3, 0.8], fingers: [0.25, -0.2, 1], palm: [1, 0, -0.2] } } },                                                                  // Bence: phone upright, screen to his face, other hand thrown up
  tervez: { head: [-0.04, -0.1, 0.05], hands: { L: point },
    reach: { R: { at: [-0.4, -0.35, 0.7], fingers: [0, -0.05, 1], palm: [0.04, 1, 0.05] }, L: { at: [0.35, 0.3, 0.32], fingers: [0, 1, 0.1], palm: [-0.5, 0, 1] } } }, // Zsiga: plan held up by its bottom edge, drawing to us, finger up
  bocsanat: { 'upperArm.L': [-0.75, 0, 0.0], 'lowerArm.L': [-1.35, 0, -0.55], 'upperArm.R': [-0.75, 0, 0.0], 'lowerArm.R': [-1.35, 0, 0.55], head: [0.12, 0, -0.12], chest: [0.06, 0, 0], hands: { L: loose, R: loose } }, // Topi: sheepish (use without the crowbar: props: null)
  fenyeget: { 'upperArm.L': [-0.1, 0, 0.32], 'lowerArm.L': [-0.55, 0, 0], chest: [0.08, 0, 0], head: [0.08, 0, 0.05], hands: { L: { curl: 1, thumbCurl: 1 } },
    reach: { R: { at: [-0.35, -0.25, 0.68], fingers: [0.15, 0.1, 1], palm: [1, 0.12, -0.15] } } },                                                             // Topi: crowbar upright in his fist, other fist clenched
  jegyzetel: { head: [0.06, 0.08, -0.04], hands: { R: point },
    reach: { L: { at: [0.32, -0.4, 0.76], fingers: [-0.15, -0.45, 1], palm: [-1, 0, -0.15] }, R: { at: [-0.35, 0.3, 0.32], fingers: [0, 1, 0.1], palm: [0.5, 0, 1] } } }, // Etus: notebook page to her, "I saw that!"
  les: { reach: Object.fromEntries([['L', 1], ['R', -1]].map(([k, s]) => [k, { on: { part: 'binoculars', at: [s * 0.125 * 1.45, 0, 0.17 * 1.45], r: 0.088 * 1.45 }, fingers: [-s * 0.12, 1, 0.1], palm: [-s, -0.12, 0], pole: [s, -0.6, -0.3], shrug: 0.12 }])) }, // hands round the barrels
  silec: { hands: { L: { curl: 1, thumbCurl: 1 } }, 'upperArm.L': [-0.15, 0, 0.3], 'lowerArm.L': [-1.5, 0, -0.6], reach: { R: { at: [-0.42, -0.25, 0.68], fingers: [0.1, 0.05, 1], palm: [1, 0.05, -0.1] } } }, // Apa: skis upright in his fist, other hand on his hip
  borond: { head: [0, 0, 0.06], chest: [0, 0, 0.1], 'upperArm.L': [0, 0, 0.45], 'lowerArm.L': [-0.4, 0, 0], hands: { L: loose }, reach: { R: { at: [-0.55, -0.8, 0.05], fingers: [-0.05, -1, 0], palm: [1, 0, 0] } } }, // the twin: leans away from the heavy suitcase
  lopakodik: { 'upperLeg.L': [-0.35, 0, 0], 'lowerLeg.L': [0.75, 0, 0], 'upperArm.L': [-0.9, 0, 0.35], 'lowerArm.L': [-1.3, 0, 0], 'upperArm.R': [-0.5, 0, -0.45], 'lowerArm.R': [-1.5, 0, 0], 'hand.L': [0.9, 0, 0], 'hand.R': [0.9, 0, 0], chest: [0.16, 0, 0], head: [-0.1, 0.15, 0], hands: { L: loose, R: loose } }, // tiptoe
});
// what the demos put a character in when no pose is asked for (a held thing needs an arm that holds it up)
for (const [n, p] of [['harmanZsiga', 'tervez'], ['harmanTopi', 'fenyeget'], ['harmanTopiZokni', 'bocsanat'], ['harmanEtus', 'jegyzetel'], ['harmanEtusLes', 'les']]) PRESETS[n].idlePose = p;
