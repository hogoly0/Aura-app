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
};
