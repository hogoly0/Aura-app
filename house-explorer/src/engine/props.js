// Low-poly prop library (every prop <= 500 triangles – validator enforces it).
// CONVENTION (critical for logical rotation):
//   origin = centre of footprint on the floor, +y up,
//   FRONT faces local +z, BACK (the side that goes against a wall) is local -z,
//   the prop fits EXACTLY inside x∈[-w/2,w/2], y∈[0,h], z∈[-d/2,d/2] (validator checks it).
// Triangle rules used here:
//   * triangles only where they change the silhouette -> chamfered boxes (cbox) for soft / visible
//     edges, plain boxes for hidden carcasses; flat faces stay one quad,
//   * cylinders 6 sides (legs, handles, rods) or 8 sides (pots, lamps, bowls), 12 max for big round tops,
//   * detail (wood grain, fabric, planks, grout) comes from the surface shader, not geometry,
//   * faces lying on the floor are deleted automatically (PartBuilder.build).
import { wholeBike } from './bicycle.js';
import { METAL, SLAT, slatPanel } from './gates.js';
import { C } from './palette.js';
import { cabinetWall, wallToilet, builtInDesk } from './builtins.js';
import * as THREE from '../../vendor/three.module.js';
import { registerSurface, mulberry } from './parts.js';

export { C };
export const COLORS = C;

/** tapered round leg (6 sides) */
const leg = (b, x, z, y0, y1, r0, r1, col) => b.cyl(r1, r0, y0, y1, x, z, col, 6);

// LIVING PLANTS (foliage kit, vendor/foliage): a plant prop declares `foliage` = what grows on it, in its
// local frame: { sp: species, x, y, z, h, r, seed?, params?, rot? }. engine/foliage.js instances the kit
// plant there, scaled to fit h (height) and r (reach) so it stays inside the validated box. The prop
// itself only builds the hard parts (pot, bed edging, soil). Foliage is exempt from the 500-tri rule:
// it is instanced, wind-animated and LOD-thinned by the kit.
const potStyle = (col) => (col === C.terracotta || col === '#c98a68' ? 'terracotta' : col === C.matteBlack ? 'charcoal' : 'ceramic');
const pickBy = (list, seed) => list[((seed % list.length) + list.length) % list.length];

export const PROPS = {
  cabinetWall, wallToilet, builtInDesk, // fitted furniture (engine/builtins.js)
  // ---------------------------------------------------------------- bedroom
  bed: ({ w = 1.7, l = 2.15, head = 1.05, blanket = C.blue, frame = C.oak, upholstery = C.linen2 }) => ({
    w, d: l, h: head,
    build(b) {
      const x0 = -w / 2, x1 = w / 2, z0 = -l / 2, z1 = l / 2, ht = 0.08;
      b.cbox(x0, 0.12, z0, x1, head, z0 + ht, upholstery, 0.035);            // upholstered headboard
      b.boxMM(x0 + 0.02, 0.1, z0 + ht, x1 - 0.02, 0.3, z1, frame);            // base frame
      for (const lx of [x0 + 0.06, x1 - 0.06]) leg(b, lx, z1 - 0.06, 0, 0.1, 0.03, 0.022, C.walnut);
      for (const lx of [x0 + 0.06, x1 - 0.06]) leg(b, lx, z0 + 0.04, 0, 0.12, 0.03, 0.022, C.walnut);
      b.cbox(x0 + 0.04, 0.3, z0 + ht + 0.01, x1 - 0.04, 0.52, z1 - 0.02, C.sheet, 0.045);   // mattress
      b.cbox(x0 + 0.025, 0.42, z0 + 0.62, x1 - 0.025, 0.56, z1 - 0.01, blanket, 0.04);    // duvet
      b.cbox(x0 + 0.02, 0.5, z1 - 0.5, x1 - 0.02, 0.585, z1 - 0.005, C.oat, 0.03);       // folded throw
      const n = w > 1.2 ? 2 : 1, pw = (w - 0.2 - 0.06 * (n - 1)) / n;
      for (let k = 0; k < n; k++) { const px = x0 + 0.1 + k * (pw + 0.06); b.cbox(px, 0.5, z0 + ht + 0.05, px + pw, 0.66, z0 + ht + 0.42, C.linen, 0.06); }
    },
  }),
  nightstand: ({ w = 0.46, d = 0.4, h = 0.52 } = {}) => ({
    w, d, h,
    build(b) {
      b.cbox(-w / 2, 0.14, -d / 2, w / 2, h, d / 2 - 0.02, C.oak, 0.015);
      b.boxMM(-w / 2 + 0.025, 0.17, d / 2 - 0.02, w / 2 - 0.025, h - 0.03, d / 2 - 0.005, C.oakLight);
      b.boxMM(-0.06, h - 0.11, d / 2 - 0.005, 0.06, h - 0.095, d / 2, C.brass);
      for (const [x, z] of [[-w / 2 + 0.04, -d / 2 + 0.04], [w / 2 - 0.04, -d / 2 + 0.04], [-w / 2 + 0.04, d / 2 - 0.06], [w / 2 - 0.04, d / 2 - 0.06]]) leg(b, x, z, 0, 0.14, 0.018, 0.022, C.walnut);
    },
  }),
  tableLamp: ({ h = 0.4 } = {}) => ({
    w: 0.3, d: 0.3, h,
    build(b) {
      b.cyl(0.06, 0.08, 0, 0.03, 0, 0, C.ceramic, 8);
      b.cyl(0.05, 0.07, 0.03, h * 0.5, 0, 0, C.terracotta, 8);
      b.cyl(0.1, 0.15, h * 0.5, h, 0, 0, C.lamp, 8, 'glow');
    },
  }),
  wardrobe: ({ w = 2.0, d = 0.6, h = 2.2, color = C.lacquer } = {}) => ({
    w, d, h, access: 0.6,
    build(b) {
      b.boxMM(-w / 2, 0.08, -d / 2, w / 2, h, d / 2 - 0.03, C.lacquer2);
      b.boxMM(-w / 2 + 0.03, 0, -d / 2 + 0.03, w / 2 - 0.03, 0.08, d / 2 - 0.08, C.ink);
      const n = Math.max(2, Math.round(w / 0.5)), gap = 0.006, dw = (w - gap * (n + 1)) / n;
      for (let k = 0; k < n; k++) {
        const x0 = -w / 2 + gap + k * (dw + gap);
        b.boxMM(x0, 0.09, d / 2 - 0.03, x0 + dw, h - 0.01, d / 2 - 0.012, color);
        const hx = k % 2 === 0 ? x0 + dw - 0.045 : x0 + 0.025;
        b.boxMM(hx, 0.95, d / 2 - 0.012, hx + 0.02, 1.35, d / 2, C.oak);
      }
    },
  }),
  dresser: ({ w = 1.4, d = 0.45, h = 0.82 } = {}) => ({
    w, d, h, access: 0.4,
    build(b) {
      b.cbox(-w / 2, h - 0.03, -d / 2, w / 2, h, d / 2, C.walnut, 0.008);
      b.boxMM(-w / 2 + 0.01, 0.16, -d / 2, w / 2 - 0.01, h - 0.03, d / 2 - 0.03, C.walnut);
      const rows = 3, g = 0.008, rh = (h - 0.03 - 0.16 - g * (rows + 1)) / rows;
      for (let r = 0; r < rows; r++) {
        const y0 = 0.16 + g + r * (rh + g);
        b.boxMM(-w / 2 + 0.02, y0, d / 2 - 0.03, w / 2 - 0.02, y0 + rh, d / 2 - 0.012, C.oakLight);
        b.boxMM(-0.08, y0 + rh / 2 - 0.008, d / 2 - 0.012, 0.08, y0 + rh / 2 + 0.008, d / 2, C.brass);
      }
      for (const [x, z] of [[-w / 2 + 0.05, -d / 2 + 0.05], [w / 2 - 0.05, -d / 2 + 0.05], [-w / 2 + 0.05, d / 2 - 0.08], [w / 2 - 0.05, d / 2 - 0.08]]) leg(b, x, z, 0, 0.16, 0.018, 0.024, C.walnutDark);
    },
  }),
  mirror: ({ w = 0.8, h = 0.8, y0 = 1.1, round = false } = {}) => ({
    w, d: 0.03, h: y0 + h, y0,
    // reflective surface (main.js puts a live Reflector here, just in front of the glass)
    mirror: round ? { r: w / 2 - 0.03, cy: y0 + h / 2, z: 0.0155 } : { w: w - 0.06, h: h - 0.06, cy: y0 + h / 2, z: 0.0155 },
    build(b) {
      if (round) {
        b.cylRot(w / 2, 0.02, [0, y0 + h / 2, -0.005], [Math.PI / 2, 0, 0], C.brass, 12);
        b.cylRot(w / 2 - 0.03, 0.01, [0, y0 + h / 2, 0.01], [Math.PI / 2, 0, 0], '#d6e4ea', 12);
        return;
      }
      b.boxMM(-w / 2, y0, -0.015, w / 2, y0 + h, 0.005, C.oak);
      b.boxMM(-w / 2 + 0.03, y0 + 0.03, 0.005, w / 2 - 0.03, y0 + h - 0.03, 0.015, '#d6e4ea');
    },
  }),
  desk: ({ w = 1.2, d = 0.6, h = 0.75 } = {}) => ({
    w, d, h,
    build(b) {
      b.cbox(-w / 2, h - 0.03, -d / 2, w / 2, h, d / 2, C.oakLight, 0.008);
      for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) for (const z of [-d / 2 + 0.05, d / 2 - 0.05]) leg(b, x, z, 0, h - 0.03, 0.017, 0.024, C.ink);
      b.boxMM(-w / 2 + 0.1, h - 0.15, -d / 2 + 0.03, w / 2 - 0.1, h - 0.03, d / 2 - 0.12, C.lacquer);
    },
  }),
  chair: ({ w = 0.46, d = 0.5, h = 0.86, color = C.oak, seat = C.linen2 } = {}) => ({
    w, d, h,
    build(b) {
      const lx = w / 2 - 0.035, lz = d / 2 - 0.035;
      for (const [x, z] of [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]]) leg(b, x, z, 0, 0.42, 0.016, 0.022, color);
      b.cbox(-w / 2, 0.42, -d / 2, w / 2, 0.47, d / 2, seat, 0.02);
      for (const x of [-lx, lx]) b.boxMM(x - 0.016, 0.47, -lz - 0.016, x + 0.016, h - 0.08, -lz + 0.016, color);
      b.cbox(-w / 2, h - 0.17, -d / 2, w / 2, h, -d / 2 + 0.035, color, 0.012);
    },
  }),
  officeChair: () => ({
    w: 0.56, d: 0.56, h: 1.0,
    build(b) {
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        b.box(0.04, 0.035, 0.2, Math.sin(a) * 0.15, 0.05, Math.cos(a) * 0.15, C.ink, [0, a, 0]);
        b.cyl(0.024, 0.024, 0, 0.032, Math.sin(a) * 0.23, Math.cos(a) * 0.23, C.black, 6);
      }
      b.cyl(0.06, 0.06, 0.03, 0.075, 0, 0, C.ink, 6);
      b.cyl(0.025, 0.025, 0.075, 0.42, 0, 0, C.steel, 6);
      b.cbox(-0.25, 0.42, -0.23, 0.25, 0.5, 0.25, C.ink, 0.03);
      b.cbox(-0.23, 0.56, -0.28, 0.23, 1.0, -0.21, C.ink, 0.03);
      b.boxMM(-0.03, 0.45, -0.25, 0.03, 0.58, -0.22, C.steel);
    },
  }),
  bookcase: ({ w = 0.9, d = 0.35, h = 1.8, color = C.oakLight } = {}) => ({
    w, d, h, access: 0.4,
    build(b) {
      const t = 0.025;
      b.boxMM(-w / 2, 0, -d / 2, -w / 2 + t, h, d / 2, color);
      b.boxMM(w / 2 - t, 0, -d / 2, w / 2, h, d / 2, color);
      b.boxMM(-w / 2 + t, 0, -d / 2, w / 2 - t, h, -d / 2 + 0.01, C.lacquer2);
      const n = Math.max(2, Math.round(h / 0.36));
      const books = [C.terracotta, C.blue, C.mustard, C.sage, '#7d6a8f', C.linen];
      for (let k = 0; k <= n; k++) {
        const y = k === n ? h - t : (k * (h - t)) / n;
        b.boxMM(-w / 2 + t, y, -d / 2 + 0.01, w / 2 - t, y + t, d / 2, color);
        if (k === n) break;
        const top = ((k + 1) * (h - t)) / n, room = top - y - t - 0.03;
        const runs = k % 2 === 0 ? [[0.03, 0.3, 0.9], [0.36, 0.52, 0.75]] : [[0.05, 0.22, 0.8], [0.5, 0.86, 0.95]];
        runs.forEach(([a0, a1, hf], i) => {
          const xa = -w / 2 + t + (w - 2 * t) * a0, xb = -w / 2 + t + (w - 2 * t) * a1;
          b.boxMM(xa, y + t, -d / 2 + 0.04, xb, y + t + room * hf, d / 2 - 0.03, books[(k * 2 + i) % books.length]);
        });
      }
    },
  }),
  // potted plant: the kit grows the plant AND its pot (species by size unless given)
  plant: ({ r = 0.22, h = 1.0, pot = C.pot, species = null, seed = 1 } = {}) => ({
    w: r * 2, d: r * 2, h,
    foliage: [{ sp: species || (h >= 1.0 ? (r < 0.21 ? 'fiddleLeafFig' : 'monstera') : h >= 0.6 ? 'snakePlant' : h >= 0.4 ? 'pothos' : 'succulent'),
      x: 0, y: 0, z: 0, h, r, seed, params: { pot: potStyle(pot), fill: 'soil' } }],
    build() {},
  }),
  // layered rugs: a rug with lift = h of the rug below sits ON it (validator allows that stack)
  rug: ({ w = 2, d = 1.4, color = C.oat, border = null, surf = 'fabric', lift = 0 } = {}) => ({
    w, d, h: lift + 0.012, isRug: true, lift,
    build(b) {
      b.boxMM(-w / 2, lift, -d / 2, w / 2, lift + 0.01, d / 2, { c: border || color, s: surf });
      if (border) b.boxMM(-w / 2 + 0.12, lift + 0.01, -d / 2 + 0.12, w / 2 - 0.12, lift + 0.012, d / 2 - 0.12, { c: color, s: surf });
    },
  }),
  roundRug: ({ r = 1.0, color = C.oat } = {}) => ({
    w: r * 2, d: r * 2, h: 0.012, isRug: true, round: true,
    build(b) { b.cyl(r, r, 0, 0.012, 0, 0, { c: color, s: 'fabric' }, 16); },
  }),
  // ---------------------------------------------------------------- living
  sofa: ({ w = 2.2, d = 0.95, h = 0.82, color = C.linen, cushion = C.linen, seats = 3 } = {}) => ({
    w, d, h, access: 0.3,
    build(b) {
      const arm = 0.17, br = 0.05;
      b.boxMM(-w / 2 + 0.06, 0.1, -d / 2 + 0.06, w / 2 - 0.06, 0.2, d / 2 - 0.06, C.linen2);
      b.cbox(-w / 2, 0.09, -d / 2, w / 2, h, -d / 2 + 0.2, color, br);
      b.cbox(-w / 2, 0.09, -d / 2 + 0.2, -w / 2 + arm, 0.6, d / 2, color, br);
      b.cbox(w / 2 - arm, 0.09, -d / 2 + 0.2, w / 2, 0.6, d / 2, color, br);
      const cw = (w - 2 * arm - 0.01 * (seats - 1)) / seats;
      for (let k = 0; k < seats; k++) {
        const x0 = -w / 2 + arm + k * (cw + 0.01);
        b.cbox(x0, 0.2, -d / 2 + 0.2, x0 + cw, 0.43, d / 2 - 0.01, cushion, 0.05);
        b.cbox(x0 + 0.01, 0.43, -d / 2 + 0.17, x0 + cw - 0.01, h - 0.03, -d / 2 + 0.36, cushion, 0.06);
      }
      for (const x of [-w / 2 + 0.07, w / 2 - 0.07]) for (const z of [-d / 2 + 0.07, d / 2 - 0.07]) b.boxMM(x - 0.025, 0, z - 0.025, x + 0.025, 0.09, z + 0.025, C.walnut);
    },
  }),
  armchair: ({ w = 0.85, d = 0.85, h = 0.8, color = C.sage } = {}) => PROPS.sofa({ w, d, h, color, cushion: color, seats: 1 }),
  coffeeTableRound: ({ r = 0.45, h = 0.4 } = {}) => ({
    w: r * 2, d: r * 2, h, round: true,
    build(b) {
      b.cyl(r, r - 0.01, h - 0.035, h, 0, 0, C.walnut, 12);
      b.cyl(r * 0.85, r * 0.85, 0.06, 0.08, 0, 0, C.walnut, 12);
      for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.5; leg(b, Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, 0, h - 0.035, 0.018, 0.022, C.walnutDark); }
    },
  }),
  tvStand: ({ w = 1.8, d = 0.42, h = 0.5 } = {}) => ({
    w, d, h: h + 0.2, access: 0.3,
    build(b) {
      b.cbox(-w / 2, 0.14, -d / 2, w / 2, h, d / 2 - 0.02, C.oak, 0.012);
      const n = 3, g = 0.008, dw = (w - 0.04 - g * (n - 1)) / n;
      for (let k = 0; k < n; k++) { const x0 = -w / 2 + 0.02 + k * (dw + g); b.boxMM(x0, 0.16, d / 2 - 0.02, x0 + dw, h - 0.02, d / 2 - 0.005, k === 1 ? C.lacquer : C.oakLight); }
      for (const x of [-w / 2 + 0.06, w / 2 - 0.06]) for (const z of [-d / 2 + 0.06, d / 2 - 0.08]) leg(b, x, z, 0, 0.14, 0.016, 0.02, C.ink);
      b.cbox(-0.75, h, -0.06, -0.6, h + 0.2, 0.08, C.terracotta, 0.03);
    },
  }),
  tv: ({ w = 1.3, h = 0.75, y0 = 0.9 } = {}) => ({
    w, d: 0.06, h: y0 + h, y0,
    build(b) {
      b.boxMM(-0.15, y0 + 0.2, -0.03, 0.15, y0 + h - 0.2, -0.01, C.ink);
      b.cbox(-w / 2, y0, -0.01, w / 2, y0 + h, 0.025, C.black, 0.006);
      b.boxMM(-w / 2 + 0.015, y0 + 0.015, 0.025, w / 2 - 0.015, y0 + h - 0.015, 0.03, C.screen);
    },
  }),
  floorLamp: ({ h = 1.6 } = {}) => ({
    w: 0.38, d: 0.38, h,
    build(b) {
      b.cyl(0.15, 0.16, 0, 0.025, 0, 0, C.ink, 8);
      b.cyl(0.012, 0.012, 0.025, h - 0.32, 0, 0, C.brass, 6);
      b.cyl(0.13, 0.19, h - 0.32, h, 0, 0, C.lamp, 8, 'glow');
    },
  }),
  diningTable: ({ w = 1.6, d = 0.9, h = 0.75 } = {}) => ({
    w, d, h,
    build(b) {
      b.cbox(-w / 2, h - 0.04, -d / 2, w / 2, h, d / 2, C.oak, 0.012);
      const ix = w / 2 - 0.12, iz = d / 2 - 0.1;
      for (const [x, z] of [[-ix, -iz], [ix, -iz], [-ix, iz], [ix, iz]]) leg(b, x, z, 0, h - 0.04, 0.02, 0.03, C.oak);
      b.boxMM(-ix + 0.03, h - 0.12, -iz + 0.01, ix - 0.03, h - 0.04, -iz + 0.03, C.oak);
      b.boxMM(-ix + 0.03, h - 0.12, iz - 0.03, ix - 0.03, h - 0.04, iz - 0.01, C.oak);
    },
  }),
  pendant: ({ drop = 0.7, H = 2.7, r = 0.2 } = {}) => ({
    w: r * 2, d: r * 2, h: H, y0: H - drop,
    build(b) {
      b.cyl(0.05, 0.05, H - 0.025, H, 0, 0, C.ink, 8);
      b.cyl(0.005, 0.005, H - drop + 0.22, H - 0.025, 0, 0, C.black, 6);
      b.cyl(0.045, r, H - drop, H - drop + 0.22, 0, 0, C.ink, 8);
      b.cyl(r * 0.78, r * 0.78, H - drop + 0.001, H - drop + 0.012, 0, 0, C.lamp, 8, 'glow');
    },
  }),
  ceilingLamp: ({ H = 2.7, r = 0.22 } = {}) => ({
    w: r * 2, d: r * 2, h: H, y0: H - 0.12,
    build(b) {
      b.cyl(r * 0.5, r * 0.5, H - 0.02, H, 0, 0, C.lacquer, 8);
      b.cyl(r, r * 0.85, H - 0.12, H - 0.02, 0, 0, C.lamp, 8, 'glow');
    },
  }),

  // ---------------------------------------------------------------- Japandi living set
  /** fluted (reeded) wall panel: real half-round reeds (smooth-shaded relief) + a cove valance with an LED strip */
  flutedPanel: ({ w = 2.85, d = 0.09, h = 2.7, pitch = 0.06 } = {}) => ({
    w, d, h, footprint: [w, 0.04], wallPanel: true,
    build(b) {
      const zb = -d / 2 + 0.012, depth = 0.033, n = Math.floor(w / pitch), P = w / n, y0 = 0.07, y1 = h - 0.09;
      b.boxMM(-w / 2, 0, -d / 2, w / 2, h - 0.09, zb, C.walnutDeep);              // backing board (seen in the grooves)
      b.boxMM(-w / 2, 0, zb, w / 2, y0, zb + 0.02, C.matteBlack);                 // shadow-gap plinth
      const prof = [0, 0.22, 0.5, 0.78, 1].map((t) => [t, Math.sin(Math.PI * t) * 0.85 + 0.15]); // reed profile across one pitch
      const pos = [];
      for (let k = 0; k < n; k++) {
        const xa = -w / 2 + k * P;
        for (let i = 0; i < prof.length - 1; i++) {
          const [ta, da] = prof[i], [tb, db] = prof[i + 1];
          const x0 = xa + ta * P, x1 = xa + tb * P, z0 = zb + da * depth, z1 = zb + db * depth;
          pos.push(x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y1, z0);
        }
      }
      b.tris(pos, { c: C.fluted, s: 'plain' }, 'soft');
      b.boxMM(-w / 2, h - 0.09, -d / 2, w / 2, h, d / 2, C.lacquer);                // cove valance (ceiling bulkhead)
      b.boxMM(-w / 2 + 0.02, h - 0.096, -d / 2 + 0.05, w / 2 - 0.02, h - 0.09, d / 2 - 0.012, C.lamp, 'glow'); // LED strip washing the reeds
    },
  }),
  /** floor-to-ceiling built-in shelving in walnut, closed base, LED strip under every shelf, styled objects */
  builtInShelf: ({ w = 0.8, d = 0.36, h = 2.7 } = {}) => ({
    w, d, h, access: 0.35,
    build(b) {
      const t = 0.03, x0 = -w / 2 + t, x1 = w / 2 - t, zb = -d / 2 + 0.015;
      b.boxMM(-w / 2, 0, -d / 2, -w / 2 + t, h, d / 2, C.walnutDeep);
      b.boxMM(w / 2 - t, 0, -d / 2, w / 2, h, d / 2, C.walnutDeep);
      b.boxMM(x0, 0, -d / 2, x1, h - 0.12, zb, C.walnutDark);
      b.boxMM(x0, 0, -d / 2 + 0.02, x1, 0.08, d / 2 - 0.03, C.matteBlack);        // toe kick
      b.boxMM(x0 + 0.001, 0.08, zb, x1 - 0.001, 0.72, d / 2 - 0.002, C.walnutDeep);  // closed base (doors 2 mm behind the frame)
      b.boxMM(-0.004, 0.12, d / 2 - 0.001, 0.004, 0.68, d / 2, C.walnutDark);      // door split
      const shelves = [0.72, 1.18, 1.64, 2.1], top = h - 0.12;
      b.boxMM(x0, top, -d / 2, x1, h, d / 2, C.walnutDeep);
      for (const y of shelves) {
        if (y < 0.8) continue;
        b.boxMM(x0, y - 0.03, zb, x1, y, d / 2, C.walnutDeep);
        b.boxMM(x0 + 0.01, y - 0.036, d / 2 - 0.05, x1 - 0.01, y - 0.03, d / 2 - 0.035, C.lamp, 'glow'); // cove LED under the shelf
      }
      b.boxMM(x0 + 0.01, top - 0.006, d / 2 - 0.05, x1 - 0.01, top, d / 2 - 0.035, C.lamp, 'glow');
      // styling: books, a black vase, ceramic pieces (kept 2 cm off the LED strips)
      const bk = [C.linen2, C.walnut, C.rust, C.oat, C.ink, C.sheet];
      const shelfTop = (k) => (k === 0 ? 0.726 : shelves[k]);
      // 3 books per run (chunky, varied heights); one leaning book per shelf would cost too many tris
      [[0, -0.3, 0.34], [1, 0.04, 0.3], [2, -0.3, 0.38], [3, 0.06, 0.27]].forEach(([k, a0, hh], i) => {
        const y = shelfTop(k); let x = a0;
        for (let j = 0; j < 3; j++) { const bw = 0.045 + ((i + j) % 3) * 0.012; b.boxMM(x, y, zb + 0.03, x + bw, y + hh * (0.8 + ((i * 3 + j) % 4) * 0.06), zb + 0.24, bk[(i * 3 + j) % bk.length]); x += bw + 0.004; }
      });
      const vase = [[0.0, 0], [0.08, 0.01], [0.075, 0.13], [0.032, 0.24]];
      b.lathe(vase.map(([r, y]) => [r, y + shelfTop(0)]), 0.18, -0.02, C.matteBlack, 6);
      b.ico(0.07, -0.18, shelves[1] + 0.068, -0.01, C.ceramic, 0);
      b.cyl(0.09, 0.06, shelves[2], shelves[2] + 0.06, 0.2, -0.02, C.clay, 8);
      b.lathe(vase.map(([r, y]) => [r * 0.85, y * 0.9 + shelves[3]]), -0.18, -0.02, C.ceramic, 6);
    },
  }),
  /** floating walnut media console (wall hung at y0) with a travertine top */
  mediaConsole: ({ w = 1.8, d = 0.42, h = 0.6, y0 = 0.16 } = {}) => ({
    w, d, h, y0, access: 0.3,
    build(b) {
      b.cbox(-w / 2, y0, -d / 2, w / 2, h - 0.03, d / 2 - 0.004, C.walnutDeep, 0.006);
      b.cbox(-w / 2, h - 0.03, -d / 2, w / 2, h, d / 2, C.travertine, 0.004);
      for (const x of [-w / 6, w / 6]) b.boxMM(x - 0.002, y0 + 0.03, d / 2 - 0.003, x + 0.002, h - 0.06, d / 2 - 0.002, C.walnutDark);
      b.boxMM(-w / 2 + 0.04, y0 + 0.03, d / 2 - 0.003, -w / 2 + 0.1, y0 + 0.036, d / 2, C.brass);
    },
  }),
  /** modular sofa unit, bouclé: low walnut plinth, soft frame, puffy seat + back cushions, throw pillows */
  sectional: ({ snug = 0, w = 2.3, d = 0.98, h = 0.8, armLeft = true, armRight = false, color = C.boucle, pillows = [{ c: C.rust, s: 'boucle' }, { c: '#cdbfa8', s: 'fabric' }] } = {}) => ({
    w, d, h: h + 0.1, access: 0.3, // throw pillows peek ~10 cm over the low back
    build(b) {
      const arm = 0.2, xl = -w / 2 + (armLeft ? arm : 0), xr = w / 2 - (armRight ? arm : 0);
      b.boxMM(-w / 2 + 0.05, 0, -d / 2 + 0.05, w / 2 - 0.05, 0.08, d / 2 - 0.05, C.walnutDeep);
      b.cbox(-w / 2, 0.08, -d / 2, w / 2, 0.3, d / 2, color, 0.05, 'soft');
      b.cbox(-w / 2, 0.3, -d / 2, w / 2, h - 0.14, -d / 2 + 0.2, color, 0.06, 'soft');
      if (armLeft) b.cbox(-w / 2, 0.3, -d / 2 + 0.2, -w / 2 + arm, 0.6, d / 2, color, 0.08, 'soft');
      if (armRight) b.cbox(w / 2 - arm, 0.3, -d / 2 + 0.2, w / 2, 0.6, d / 2, color, 0.08, 'soft');
      const n = 2, cw = (xr - xl) / n;
      for (let k = 0; k < n; k++) {
        const a = xl + k * cw;
        // pinched edges are thinner than the box: overlap the boxes so cushions REST on each other (no daylight gaps)
        b.pillow(a + 0.003, 0.26, -d / 2 + 0.19, a + cw - 0.003, 0.48, d / 2 - 0.005, color, { puff: 0.6 });
        b.pillow(a + 0.006, 0.38, -d / 2 + 0.17, a + cw - 0.006, h - 0.025, -d / 2 + 0.41, color, { puff: 0.5, seg: [3, 2, 1], tilt: -0.1 });
      }
      // sewn throw pillows (45 + 40 cm): bottom seam pressed 2 cm into the seat, leaning ~20 deg on the back cushions,
      // the second one in front of the first and turned a little - the way they are dropped on a real sofa
      if (pillows[0]) b.throwPillow(xl + 0.3, 0.46 + 0.19, -d / 2 + 0.49, 0.41, 0.16, pillows[0], { tilt: -0.36, yaw: 0.12 });
      if (pillows[1]) b.throwPillow(xl + 0.6, 0.46 + 0.17, -d / 2 + 0.55 - snug, 0.36, 0.14, pillows[1], { tilt: -0.3, yaw: -0.2 });
    },
  }),
  /** chaise module: back along the rear, arm on +x, a long puffy seat */
  chaise: ({ w = 0.9, d = 1.6, h = 0.8, color = C.boucle } = {}) => ({
    w, d, h, access: 0.2,
    build(b) {
      const arm = 0.2;
      b.boxMM(-w / 2 + 0.05, 0, -d / 2 + 0.05, w / 2 - 0.05, 0.08, d / 2 - 0.05, C.walnutDeep);
      b.cbox(-w / 2, 0.08, -d / 2, w / 2, 0.3, d / 2, color, 0.05, 'soft');
      b.cbox(-w / 2, 0.3, -d / 2, w / 2, h - 0.14, -d / 2 + 0.2, color, 0.06, 'soft');
      b.cbox(w / 2 - arm, 0.3, -d / 2 + 0.2, w / 2, 0.6, d / 2, color, 0.08, 'soft');
      b.pillow(-w / 2 + 0.003, 0.26, -d / 2 + 0.19, w / 2 - arm + 0.01, 0.48, d / 2 - 0.005, color, { puff: 0.6, seg: [2, 1, 4] });
      b.pillow(-w / 2 + 0.006, 0.38, -d / 2 + 0.17, w / 2 - arm + 0.01, h - 0.025, -d / 2 + 0.41, color, { puff: 0.5, seg: [2, 2, 1], tilt: -0.1 });
    },
  }),
  /** coffee table: honed travertine slab on two block pedestals, styled with books + a bowl */
  travertineTable: ({ w = 1.1, d = 0.6, h = 0.36 } = {}) => ({
    w, d, h: h + 0.4, // styling (dried branch) rises above the top
    build(b) {
      for (const s of [-1, 1]) b.cbox(s * w * 0.3 - 0.08, 0, -d * 0.36, s * w * 0.3 + 0.08, h - 0.075, d * 0.36, C.travertine, 0.008);
      b.cbox(-w / 2, h - 0.075, -d / 2, w / 2, h, d / 2, C.travertine, 0.012);
      // two coffee-table books: hard covers + spine + a paler page block set 3 mm in
      const book = (x0, y0, z0, bw, bd, bt, cover, rot = 0, bottom = true) => {
        const c = Math.cos(rot), s2 = Math.sin(rot), cxm = x0 + bw / 2, czm = z0 + bd / 2;
        const add = (a0, a1, b0, b1, y1, y2, col) => { // box in book space, rotated about the book centre
          const pts = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([x, z]) => [cxm + (x - cxm) * c + (z - czm) * s2, czm - (x - cxm) * s2 + (z - czm) * c]);
          const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
          b.boxMM(Math.min(...xs), y1, Math.min(...zs), Math.max(...xs), y2, Math.max(...zs), col);
        };
        if (bottom) add(x0, x0 + bw, z0, z0 + bd, y0, y0 + 0.003, cover);
        add(x0, x0 + bw, z0, z0 + bd, y0 + bt - 0.003, y0 + bt, cover);
        add(x0, x0 + 0.004, z0, z0 + bd, y0 + 0.003, y0 + bt - 0.003, cover);
        add(x0 + 0.004, x0 + bw - 0.003, z0 + 0.003, z0 + bd - 0.003, y0 + 0.003, y0 + bt - 0.003, '#efe8da');
      };
      book(-0.4, h, -0.13, 0.3, 0.22, 0.032, C.ink);
      book(-0.37, h + 0.029, -0.11, 0.24, 0.18, 0.026, '#b9a88e', 0, false); // rests on the first book: no unseen bottom cover
      // matte bud vase with a dried branch on the books
      const vy = h + 0.055; // top of the second book
      b.lathe([[0, 0], [0.03, 0], [0.042, 0.03], [0.036, 0.075], [0.013, 0.1], [0.015, 0.11]].map(([r, y]) => [r, y + vy]), -0.25, -0.02, C.matteBlack, 8, 'soft');
      b.limb([-0.25, vy + 0.1, -0.02], [-0.22, vy + 0.33, -0.05], 0.003, 0.002, '#8a7356', 4);
      b.limb([-0.235, vy + 0.22, -0.035], [-0.29, vy + 0.31, -0.01], 0.002, 0.0015, '#8a7356', 4);
      // open stoneware bowl (outer wall, rolled rim, hollow inside) holding two smooth river stones
      b.lathe([[0.0, 0.0], [0.07, 0.0], [0.11, 0.025], [0.13, 0.055], [0.126, 0.062], [0.1, 0.035], [0.06, 0.014], [0.0, 0.012]].map(([r, y]) => [r, y + h]), 0.22, 0.02, '#d7cdbd', 10, 'soft');
      for (const [x, z, r, sy] of [[0.215, 0.025, 0.045, 0.5]]) {
        const g = new THREE.SphereGeometry(r, 8, 4); g.scale(1, sy, 0.8); g.translate(x, h + 0.012 + r * sy, z);
        b._push(g, '#77716a', null, null, 'soft');
      }
    },
  }),
  /** mid-century lounge chair: tapered walnut frame, rust leather cushions */
  loungeChair: ({ w = 0.72, d = 0.82, h = 0.8 } = {}) => ({
    w, d, h, access: 0.3,
    build(b) {
      const X = w / 2 - 0.035, R = 0.022, W = C.walnut;
      for (const s of [-1, 1]) {
        const x = s * X;
        b.limb([x, 0.008, 0.33], [x, 0.56, 0.28], R * 0.7, R, W);             // front leg -> arm
        b.limb([x, 0.008, -0.36], [x, 0.3, -0.24], R * 0.7, R, W);            // rear leg
        b.limb([x, 0.3, -0.24], [x, 0.78, -0.37], R, R * 0.8, W);         // back upright
        b.limb([x, 0.56, 0.3], [x, 0.52, -0.27], R * 0.9, R, W);          // arm rail
        b.limb([x, 0.27, 0.3], [x, 0.29, -0.25], R * 0.8, R * 0.8, W);    // seat rail
        b.cbox(x - 0.03, 0.55, -0.1, x + 0.03, 0.575, 0.34, C.walnut, 0.008); // arm pad
      }
      b.limb([-X, 0.27, 0.3], [X, 0.27, 0.3], R * 0.8, R * 0.8, W);
      b.limb([-X, 0.29, -0.24], [X, 0.29, -0.24], R * 0.8, R * 0.8, W);
      b.limb([-X, 0.47, -0.295], [X, 0.47, -0.295], R * 0.7, R * 0.7, W);   // back rails the backrest leans on
      b.limb([-X, 0.72, -0.36], [X, 0.72, -0.36], R * 0.7, R * 0.7, W);
      // cushions span rail to rail (their rounded corners tuck in) and sit ON the rails
      b.pillow(-X + 0.004, 0.26, -0.27, X - 0.004, 0.4, 0.32, C.rust, { puff: 0.35, seg: [3, 1, 3] });
      // backrest parallel to the uprights (lean 0.265 rad), its foot buried in the seat cushion
      b.pillow(-X + 0.006, 0.36, -0.335, X - 0.006, 0.78, -0.235, C.rust, { puff: 0.45, seg: [3, 2, 1], tilt: -0.265 });
    },
  }),
  /** potted olive tree (biophilic accent): matte stoneware pot, twisting multi-stem trunk, small grey-green leaves */
  oliveTree: ({ r = 0.4, h = 1.9, seed = 3 } = {}) => ({
    w: r * 2, d: r * 2, h, footprint: [0.4, 0.4],
    foliage: [{ sp: 'oliveTree', x: 0, y: 0, z: 0, h, r, seed, params: { pot: 'charcoal', fill: 'pebbles' } }],
    build() {},
  }),
  /** pendant light cluster: three ribbed rice-paper lanterns on black cords at different drops */
  paperLanterns: ({ w = 0.95, d = 0.7, H = 2.7, set = [[-0.24, -0.1, 0.22, 0.32, 0.75], [0.2, 0.12, 0.17, 0.26, 0.98], [0.28, -0.18, 0.14, 0.22, 0.55]] } = {}) => {
    const y0 = Math.min(...set.map(([, , , hh, drop]) => H - drop - hh));
    return {
      w, d, h: H, y0, lights: set.map(([x, z, , hh, drop]) => [x, H - drop - hh * 0.5, z]),
      build(b) {
        for (const [x, z, r, hh, drop] of set) {
          const yb = H - drop - hh, prof = [];
          for (let i = 0; i <= 6; i++) { const t = i / 6, a = Math.PI * (0.08 + 0.84 * t); prof.push([Math.sin(a) * r, yb + (1 - Math.cos(a)) / 2 * hh / 0.96 * 0.96]); }
          b.lathe(prof, x, z, C.paper, 8, 'glow');
          b.cyl(0.02, 0.02, H - drop - 0.012, H - drop + 0.012, x, z, C.matteBlack, 6);
          b.limb([x, H - drop, z], [x, H - 0.012, z], 0.003, 0.003, C.matteBlack, 4);
          b.cyl(0.035, 0.035, H - 0.012, H, x, z, C.matteBlack, 6);
        }
      },
    };
  },
  /** chrome mushroom floor lamp (mirror-like dome shows off the reflection probe) */
  mushroomLamp: ({ h = 1.5, r = 0.18 } = {}) => ({
    w: r * 2, d: r * 2, h,
    build(b) {
      b.lathe([[0, 0], [0.15, 0], [0.155, 0.012], [0.1, 0.03], [0.012, 0.035]], 0, 0, C.chrome, 12);
      b.cyl(0.011, 0.011, 0.035, h - 0.17, 0, 0, C.chrome, 6);
      const dome = []; for (let i = 0; i <= 5; i++) { const a = (Math.PI / 2) * (i / 5); dome.push([Math.cos(a) * r, h - 0.17 + Math.sin(a) * 0.17]); }
      b.lathe(dome, 0, 0, C.chrome, 12);
      b.cyl(r * 0.8, r * 0.8, h - 0.172, h - 0.168, 0, 0, C.lamp, 12, 'glow');
    },
  }),
  /** sheer voile curtain panel (gathered open), hangs from a rail at y = h */
  sheerCurtain: ({ w = 0.55, d = 0.08, h = 2.598, folds = 7, color = '#f4f1ea' } = {}) => ({
    w, d, h, allowWindow: true,
    build(b) {
      const n = folds * 4, pos = [], rows = [0.012, h * 0.55, h - 0.01];
      const at = (i, y) => { const t = i / n, amp = (d / 2 - 0.008) * (y > h * 0.5 ? 1 : 0.85); return [-w / 2 + t * w, y, Math.sin(t * folds * Math.PI * 2) * amp]; };
      for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) {
        const a = at(i, rows[r]), bq = at(i + 1, rows[r]), c = at(i + 1, rows[r + 1]), e = at(i, rows[r + 1]);
        pos.push(...a, ...bq, ...c, ...a, ...c, ...e);
      }
      b.tris(pos, color, 'sheer');
    },
  }),
  /** slim black curtain rail with finials (overhead) */
  curtainRail: ({ w = 3.2, H = 2.7 } = {}) => ({
    w, d: 0.08, h: H, y0: H - 0.1,
    build(b) {
      b.cylRot(0.011, w - 0.06, [0, H - 0.075, 0], [0, 0, Math.PI / 2], C.matteBlack, 6);
      for (const s of [-1, 1]) { b.ico(0.02, s * (w / 2 - 0.025), H - 0.075, 0, C.matteBlack, 0); b.boxMM(s * (w / 2 - 0.2) - 0.01, H - 0.08, -0.04, s * (w / 2 - 0.2) + 0.01, H, 0.005, C.matteBlack); }
    },
  }),
  // ---------------------------------------------------------------- kitchen
  baseCabinets: ({ w = 1.4, d = 0.6, h = 0.92, sinkAt = null, cooktopAt = null, doors = null, oven = -1, dishwasher = -1, coffeeAt = null } = {}) => ({
    w, d, h: h + (coffeeAt !== null ? 0.36 : sinkAt !== null ? 0.3 : cooktopAt !== null ? 0.012 : 0), access: 0.6,
    build(b) {
      const top = 0.035;
      b.boxMM(-w / 2, 0.1, -d / 2, w / 2, h - top, d / 2 - 0.05, C.lacquer2);
      b.boxMM(-w / 2, 0, -d / 2, w / 2, 0.1, d / 2 - 0.1, C.ink);
      b.cbox(-w / 2, h - top, -d / 2, w / 2, h, d / 2, C.stone, 0.006);
      const n = doors || Math.max(1, Math.round(w / 0.6)), g = 0.005, dw = (w - g * (n + 1)) / n;
      for (let k = 0; k < n; k++) {
        const x0 = -w / 2 + g + k * (dw + g);
        if (k === oven) { // built-in oven: black glass, control strip, steel bar
          b.boxOpen('k', x0, 0.105, d / 2 - 0.05, x0 + dw, 0.22, d / 2 - 0.03, C.cabinet);
          b.boxOpen('k', x0, 0.225, d / 2 - 0.05, x0 + dw, h - top - 0.005, d / 2 - 0.03, C.black);
          b.boxOpen('k', x0 + 0.06, 0.3, d / 2 - 0.03, x0 + dw - 0.06, 0.62, d / 2 - 0.027, '#4a3a2c');
          b.boxOpen('k', x0 + 0.05, 0.69, d / 2 - 0.03, x0 + dw - 0.05, 0.705, d / 2 - 0.005, C.steel);
          b.boxOpen('k', x0 + dw / 2 - 0.07, 0.77, d / 2 - 0.03, x0 + dw / 2 + 0.07, 0.83, d / 2 - 0.026, C.screen);
          for (const s of [-1, 1]) b.cylRot(0.02, 0.018, [x0 + dw / 2 + s * 0.17, 0.8, d / 2 - 0.021], [Math.PI / 2, 0, 0], C.steel, 6);
          continue;
        }
        if (k === dishwasher) b.boxOpen('k', x0, h - top - 0.035, d / 2 - 0.03, x0 + dw, h - top - 0.005, d / 2 - 0.022, C.steel); // control edge
        b.boxOpen('k', x0, 0.105, d / 2 - 0.05, x0 + dw, h - top - 0.005, d / 2 - 0.03, C.cabinet);
        b.boxOpen('k', x0 + dw / 2 - 0.1, h - top - 0.07, d / 2 - 0.03, x0 + dw / 2 + 0.1, h - top - 0.055, d / 2 - 0.012, C.brass);
      }
      if (sinkAt !== null) {
        b.boxMM(sinkAt - 0.28, h, -d / 2 + 0.1, sinkAt + 0.28, h + 0.005, d / 2 - 0.1, C.steel);
        b.boxMM(sinkAt - 0.24, h + 0.005, -d / 2 + 0.13, sinkAt + 0.24, h + 0.007, d / 2 - 0.13, '#8b9298');
        b.cyl(0.014, 0.014, h, h + 0.29, sinkAt, -d / 2 + 0.06, C.brass, 6);
        b.boxMM(sinkAt - 0.011, h + 0.26, -d / 2 + 0.06, sinkAt + 0.011, h + 0.28, -d / 2 + 0.24, C.brass);
      }
      if (coffeeAt !== null) { // espresso machine, two cups
        const x = coffeeAt;
        b.boxMM(x - 0.13, h, -0.2, x + 0.13, h + 0.05, 0.16, C.black); b.boxMM(x - 0.13, h + 0.05, -0.2, x + 0.13, h + 0.24, -0.04, C.steel);
        b.boxMM(x - 0.13, h + 0.24, -0.2, x + 0.13, h + 0.34, 0.12, C.steel); b.cyl(0.03, 0.03, h + 0.19, h + 0.24, x, 0.05, C.black, 6);
        b.cyl(0.035, 0.025, h + 0.05, h + 0.11, x, 0.05, C.ceramic, 6); b.cyl(0.035, 0.025, h, h + 0.06, x + 0.2, 0.05, C.ceramic, 6);
      }
      if (cooktopAt !== null) {
        b.boxMM(cooktopAt - 0.3, h, -d / 2 + 0.05, cooktopAt + 0.3, h + 0.006, d / 2 - 0.06, C.black);
        for (const [dx, dz] of [[-0.14, -0.11], [0.14, -0.11], [-0.14, 0.11], [0.14, 0.11]]) b.cyl(0.075, 0.075, h + 0.006, h + 0.009, cooktopAt + dx, dz, '#3c3f45', 6);
      }
    },
  }),
  upperCabinets: ({ w = 1.2, d = 0.35, y0 = 1.45, y1 = 2.2, microwave = false, color = C.lacquer } = {}) => ({
    w, d, h: y1, y0,
    build(b) {
      b.boxMM(-w / 2, y0, -d / 2, w / 2, y1, d / 2 - 0.03, C.lacquer2);
      const n = Math.max(1, Math.round(w / 0.45)), g = 0.005, dw = (w - g * (n + 1)) / n;
      for (let k = 0; k < n; k++) { 
        const x0 = -w / 2 + g + k * (dw + g), mw = microwave && k === 0, ya = y0 + (mw ? 0.4 : 0);
        if (mw) { b.boxMM(x0, y0 + 0.005, d / 2 - 0.03, x0 + dw, ya, d / 2 - 0.012, C.black); b.boxMM(x0 + 0.04, y0 + 0.06, d / 2 - 0.012, x0 + dw - 0.14, ya - 0.05, d / 2 - 0.009, '#4a3a2c'); b.boxMM(x0 + dw - 0.11, y0 + 0.06, d / 2 - 0.012, x0 + dw - 0.095, ya - 0.05, d / 2, C.steel); b.boxMM(x0 + dw - 0.075, ya - 0.11, d / 2 - 0.012, x0 + dw - 0.02, ya - 0.06, d / 2 - 0.009, C.screen); }
        b.boxMM(x0, ya + 0.005, d / 2 - 0.03, x0 + dw, y1 - 0.005, d / 2 - 0.012, color); b.boxMM(x0 + dw / 2 - 0.08, ya + 0.04, d / 2 - 0.012, x0 + dw / 2 + 0.08, ya + 0.055, d / 2, C.brass);
      }
    },
  }),
  hood: ({ w = 0.6, d = 0.5, y0 = 1.6, H = 2.7, fitted = false } = {}) => ({
    w, d, h: H, y0,
    build(b) {
      if (fitted) { // slim extractor under a cupboard that lines up with its neighbours (35 cm deep)
        const z = -d / 2 + 0.35;
        b.cbox(-w / 2, y0, -d / 2, w / 2, y0 + 0.06, d / 2, C.steel, 0.008);
        b.boxMM(-w / 2, y0 + 0.06, -d / 2, w / 2, H, z - 0.03, C.lacquer2);
        for (const s of [0, 1]) b.boxMM(-w / 2 + 0.003 + s * w / 2, y0 + 0.065, z - 0.03, s * w / 2 - 0.003, H - 0.005, z - 0.012, C.lacquer);
        return;
      }
      b.cbox(-w / 2, y0, -d / 2, w / 2, y0 + 0.1, d / 2, C.steel, 0.01);
      b.boxMM(-0.14, y0 + 0.1, -d / 2, 0.14, H, -d / 2 + 0.26, C.steel);
    },
  }),
  fridge: ({ w = 0.7, d = 0.68, h = 1.85 } = {}) => ({
    w, d, h, access: 0.7,
    build(b) {
      b.cbox(-w / 2, 0.02, -d / 2, w / 2, h, d / 2 - 0.04, '#dfe2e4', 0.02);
      b.boxMM(-w / 2 + 0.03, 0, -d / 2 + 0.05, w / 2 - 0.03, 0.02, d / 2 - 0.1, C.ink);
      b.cbox(-w / 2 + 0.005, 0.03, d / 2 - 0.045, w / 2 - 0.005, 1.1, d / 2 - 0.02, '#e9ecee', 0.01);
      b.cbox(-w / 2 + 0.005, 1.115, d / 2 - 0.045, w / 2 - 0.005, h - 0.01, d / 2 - 0.02, '#e9ecee', 0.01);
      b.boxMM(w / 2 - 0.07, 0.7, d / 2 - 0.02, w / 2 - 0.05, 1.05, d / 2, C.steel);
      b.boxMM(w / 2 - 0.07, 1.2, d / 2 - 0.02, w / 2 - 0.05, 1.5, d / 2, C.steel);
    },
  }),
  island: ({ w = 1.4, d = 0.7, h = 0.92 } = {}) => ({
    w, d, h: h + 0.12,
    build(b) {
      b.boxMM(-w / 2 + 0.02, 0.1, -d / 2 + 0.03, w / 2 - 0.02, h - 0.035, d / 2 - 0.03, C.cabinet);
      b.boxMM(-w / 2 + 0.06, 0, -d / 2 + 0.08, w / 2 - 0.06, 0.1, d / 2 - 0.08, C.ink);
      b.cbox(-w / 2, h - 0.035, -d / 2, w / 2, h, d / 2, C.stone, 0.008);
      const zc = d / 2 - 0.03; // wine cooler and two drawers on the room side
      b.boxMM(-w / 2 + 0.06, 0.12, zc, -w / 2 + 0.5, h - 0.06, zc + 0.012, C.black); b.boxMM(-w / 2 + 0.45, 0.2, zc + 0.012, -w / 2 + 0.465, h - 0.14, zc + 0.028, C.steel);
      for (let k = 0; k < 2; k++) { b.boxMM(-w / 2 + 0.51, 0.12 + k * 0.37, zc, w / 2 - 0.04, 0.485 + k * 0.37, zc + 0.014, C.cabinet); b.boxMM(0.12, 0.44 + k * 0.37, zc + 0.014, 0.36, 0.452 + k * 0.37, zc + 0.028, C.brass); }
      b.cyl(0.16, 0.1, h, h + 0.1, -0.2, 0, C.terracotta, 8); // fruit bowl
      b.ico(0.05, -0.23, h + 0.065, 0.03, C.mustard, 0);
    },
  }),
  // ---------------------------------------------------------------- bathroom
  bathtub: ({ w = 1.55, d = 0.75, h = 0.55 } = {}) => ({
    w, d, h: h + 0.12, access: 0.4,
    build(b) {
      const t = 0.07;
      b.boxMM(-w / 2, 0, -d / 2, w / 2, 0.12, d / 2, C.ceramic);
      b.cbox(-w / 2, 0.12, -d / 2, w / 2, h, -d / 2 + t, C.ceramic, 0.02);
      b.cbox(-w / 2, 0.12, d / 2 - t, w / 2, h, d / 2, C.ceramic, 0.02);
      b.cbox(-w / 2, 0.12, -d / 2 + t, -w / 2 + t, h, d / 2 - t, C.ceramic, 0.02);
      b.cbox(w / 2 - t, 0.12, -d / 2 + t, w / 2, h, d / 2 - t, C.ceramic, 0.02);
      b.boxMM(-w / 2 + t, 0.12, -d / 2 + t, w / 2 - t, 0.3, d / 2 - t, '#cfe6ef');
      b.cyl(0.018, 0.018, h, h + 0.12, -w / 2 + 0.2, -d / 2 + 0.035, C.brass, 6);
      b.boxMM(-w / 2 + 0.19, h + 0.09, -d / 2 + 0.035, -w / 2 + 0.21, h + 0.11, -d / 2 + 0.16, C.brass);
    },
  }),
  toilet: () => ({
    w: 0.4, d: 0.7, h: 0.8, access: 0.5,
    build(b) {
      b.cbox(-0.19, 0.4, -0.35, 0.19, 0.8, -0.17, C.ceramic, 0.03);
      b.cyl(0.14, 0.11, 0, 0.36, 0, 0.08, C.ceramic, 8);
      b.cyl(0.18, 0.18, 0.36, 0.41, 0, 0.12, C.ceramic, 8);
      b.boxMM(-0.08, 0.3, -0.17, 0.08, 0.4, -0.05, C.ceramic);
    },
  }),
  vanity: ({ w = 0.7, d = 0.46, h = 0.85, basins = 1 } = {}) => ({
    w, d, h: h + 0.2, access: 0.5,
    build(b) {
      b.boxMM(-w / 2, 0.2, -d / 2, w / 2, h - 0.04, d / 2 - 0.02, C.oak);
      const n = Math.max(1, Math.round(w / 0.62)), dw = w / n; // one drawer front per ~0.6 m
      for (let k = 0; k < n; k++) b.boxMM(-w / 2 + k * dw + 0.006, 0.21, d / 2 - 0.02, -w / 2 + (k + 1) * dw - 0.006, h - 0.05, d / 2, C.oakLight);
      b.cbox(-w / 2, h - 0.04, -d / 2, w / 2, h, d / 2, C.stone, 0.006);
      const bw = w / basins;
      for (let k = 0; k < basins; k++) {
        const x = -w / 2 + (k + 0.5) * bw, hb = Math.min(0.24, bw / 2 - 0.08);
        b.cbox(x - hb, h, -d / 2 + 0.11, x + hb, h + 0.1, d / 2 - 0.05, C.ceramic, 0.03);
        b.boxMM(x - hb + 0.03, h + 0.1, -d / 2 + 0.14, x + hb - 0.03, h + 0.102, d / 2 - 0.08, '#cdd6d8'); // bowl
        b.cyl(0.013, 0.013, h, h + 0.2, x, -d / 2 + 0.05, C.brass, 6);
        b.boxMM(x - 0.011, h + 0.17, -d / 2 + 0.05, x + 0.011, h + 0.19, -d / 2 + 0.16, C.brass);
      }
    },
  }),
  /** tiled splash strip between worktop and wall cabinets (hangs on the wall, sits behind the worktop line) */
  backsplash: ({ w = 1.4, h = 0.5, y0 = 0.925 } = {}) => ({
    w, d: 0.012, h: y0 + h, y0,
    build(b) { b.boxMM(-w / 2, y0, -0.006, w / 2, y0 + h, 0.006, { c: '#dfe6df', s: 'tile' }); },
  }),
  /** shallow full-height pantry: closed oak-fronted base, open shelves with jars, baskets and crockery above */
  pantryWall: ({ w = 1.7, d = 0.3, h = 2.2 } = {}) => ({
    w, d, h, access: 0.45,
    build(b) {
      const t = 0.03, yb = 0.92, n = 3, bw = w / n;
      b.boxMM(-w / 2, 0.08, -d / 2, w / 2, yb, d / 2 - 0.02, C.lacquer2);
      b.boxMM(-w / 2, 0, -d / 2, w / 2, 0.08, d / 2 - 0.06, C.ink);
      for (let k = 0; k < n; k++) { const x0 = -w / 2 + k * bw + 0.004, x1 = x0 + bw - 0.008; b.boxMM(x0, 0.085, d / 2 - 0.02, x1, yb - 0.005, d / 2 - 0.012, C.cabinet); b.boxMM((x0 + x1) / 2 - 0.1, yb - 0.08, d / 2 - 0.012, (x0 + x1) / 2 + 0.1, yb - 0.065, d / 2, C.brass); }
      b.boxMM(-w / 2, yb, -d / 2, w / 2, yb + t, d / 2, C.oakLight);
      b.boxMM(-w / 2, yb + t, -d / 2, w / 2, h - t, -d / 2 + 0.012, C.oak);
      for (const x of [-w / 2, w / 2 - t]) b.boxMM(x, yb + t, -d / 2 + 0.012, x + t, h - t, d / 2, C.oakLight);
      b.boxMM(-w / 2, h - t, -d / 2, w / 2, h, d / 2, C.oakLight);
      const ys = [yb + t, 1.36, 1.76];
      for (const y of ys.slice(1)) b.boxMM(-w / 2 + t, y - t, -d / 2 + 0.012, w / 2 - t, y, d / 2 - 0.02, C.oakLight);
      const jar = (x, y, r, hh, c) => b.cyl(r, r, y, y + hh, x, 0, c, 6);
      [C.linen, C.mustard, C.pot].forEach((c, i) => jar(-w / 2 + 0.14 + i * 0.15, ys[0], 0.055, 0.17 + (i % 2) * 0.05, c));
      b.boxMM(0.0, ys[0], -0.1, 0.34, ys[0] + 0.2, 0.09, C.oak); // bread box
      b.cyl(0.09, 0.06, ys[0], ys[0] + 0.09, w / 2 - 0.2, 0, C.ceramic, 8);
      for (const [x, c] of [[-0.55, C.linen2], [0.5, C.linen]]) b.boxMM(x - 0.17, ys[1], -0.1, x + 0.17, ys[1] + 0.19, 0.09, c); // baskets
      jar(-0.14, ys[1], 0.05, 0.16, C.sage); jar(0.05, ys[1], 0.05, 0.2, C.ceramic);
      for (let k = 0; k < 3; k++) b.cyl(0.11, 0.09, ys[2] + k * 0.035, ys[2] + k * 0.035 + 0.03, -0.5, 0, C.ceramic, 6); // bowls
      jar(0.1, ys[2], 0.07, 0.22, C.terracotta); jar(0.42, ys[2], 0.055, 0.16, C.linen);
    },
  }),
  /** city bike on its kickstand (engine/bicycle.js; the page turns it into the one you can ride): front = local +x */
  bicycle: ({ color = '#3f6f6a' } = {}) => ({ w: 1.78, d: 0.54, h: 1.08, build(b) { wholeBike(b, color); } }),
  shower: ({ w = 1.55, d = 0.8, h = 2.0, openSide = 'left' } = {}) => ({
    w, d, h, access: 0.5,
    build(b) {
      b.boxMM(-w / 2, 0, -d / 2, w / 2, 0.05, d / 2, C.ceramic);
      b.boxMM(-w / 2 + 0.05, 0.05, -d / 2 + 0.05, w / 2 - 0.05, 0.053, d / 2 - 0.05, '#c9d3d6');
      const gx0 = openSide === 'left' ? -w / 2 + 0.6 : -w / 2 + 0.01, gx1 = openSide === 'left' ? w / 2 - 0.01 : w / 2 - 0.6;
      b.boxMM(gx0, 0.05, d / 2 - 0.02, gx1, h, d / 2, C.glassTint, 'glass');
      b.boxMM(gx0, h - 0.03, d / 2 - 0.026, gx1, h, d / 2 - 0.02, C.brass);
      b.cyl(0.012, 0.012, 1.0, 1.99, 0, -d / 2 + 0.04, C.brass, 6);
      b.cyl(0.1, 0.1, 1.94, 1.96, 0, -d / 2 + 0.2, C.brass, 8);
      b.boxMM(-0.012, 1.965, -d / 2 + 0.02, 0.012, 1.985, -d / 2 + 0.2, C.brass);
    },
  }),
  towelRail: ({ w = 0.5, y0 = 0.8, y1 = 1.4 } = {}) => ({
    w, d: 0.08, h: y1, y0,
    build(b) {
      for (const x of [-w / 2, w / 2 - 0.025]) b.boxMM(x, y0, -0.04, x + 0.025, y1, 0.0, C.brass);
      for (let k = 0; k < 4; k++) { const y = y0 + 0.06 + k * ((y1 - y0 - 0.12) / 3); b.boxMM(-w / 2 + 0.025, y, -0.03, w / 2 - 0.025, y + 0.018, -0.012, C.brass); }
      b.cbox(-w / 2 + 0.05, y0 + 0.15, 0.0, w / 2 - 0.05, y1 - 0.1, 0.04, { c: C.sage, s: 'fabric' }, 0.012);
    },
  }),
  // ---------------------------------------------------------------- utility / garage
  washer: ({ dryer = false } = {}) => ({
    w: 0.6, d: 0.6, h: 0.85, access: 0.6,
    build(b) {
      b.cbox(-0.3, 0.02, -0.3, 0.3, 0.85, 0.28, C.lacquer, 0.02);
      b.boxMM(-0.27, 0, -0.27, 0.27, 0.02, 0.24, C.ink);
      b.cylRot(0.17, 0.02, [0, 0.42, 0.29], [Math.PI / 2, 0, 0], dryer ? '#3c4a55' : '#8fb8cc', 12);
      b.boxMM(-0.25, 0.73, 0.28, 0.1, 0.8, 0.29, '#d6d9dc');
    },
  }),
  utilitySink: () => ({
    w: 0.6, d: 0.55, h: 1.05, access: 0.5,
    build(b) {
      b.boxMM(-0.3, 0.1, -0.275, 0.3, 0.86, 0.255, C.lacquer);
      b.boxMM(-0.28, 0, -0.25, 0.28, 0.1, 0.2, C.ink);
      b.cbox(-0.3, 0.86, -0.275, 0.3, 0.9, 0.275, C.stone, 0.006);
      b.boxMM(-0.2, 0.9, -0.2, 0.2, 0.905, 0.2, C.steel);
      b.cyl(0.014, 0.014, 0.9, 1.05, 0, -0.24, C.steel, 6);
    },
  }),
  shelving: ({ w = 0.9, d = 0.4, h = 1.8, color = C.steel } = {}) => ({
    w, d, h, access: 0.5,
    build(b) {
      const pt = 0.03;
      for (const x of [-w / 2, w / 2 - pt]) for (const z of [-d / 2, d / 2 - pt]) b.boxMM(x, 0, z, x + pt, h, z + pt, color);
      const n = 4, boxes = [C.pot, C.blue, C.linen2, C.sage];
      for (let k = 0; k < n; k++) {
        const y = 0.1 + (k * (h - 0.13)) / (n - 1);
        b.boxMM(-w / 2 + pt, y, -d / 2, w / 2 - pt, y + 0.025, d / 2, C.oakLight);
        if (k < n - 1) {
          b.cbox(-w / 2 + 0.07, y + 0.025, -d / 2 + 0.05, -w / 2 + 0.07 + w * 0.38, y + 0.245, d / 2 - 0.06, boxes[k], 0.01);
          b.cbox(0.05, y + 0.025, -d / 2 + 0.06, 0.05 + w * 0.3, y + 0.185, d / 2 - 0.08, boxes[(k + 2) % 4], 0.01);
        }
      }
    },
  }),
  waterHeater: () => ({
    w: 0.5, d: 0.5, h: 1.5, round: true,
    build(b) { b.cyl(0.25, 0.25, 0.05, 1.45, 0, 0, C.lacquer, 8); b.cyl(0.2, 0.25, 1.45, 1.5, 0, 0, C.lacquer, 8); b.cyl(0.2, 0.2, 0, 0.05, 0, 0, C.ink, 8); },
  }),
  workbench: ({ w = 1.6, d = 0.6, h = 0.9 } = {}) => ({
    w, d, h: h + 0.12, access: 0.6,
    build(b) {
      b.cbox(-w / 2, h - 0.05, -d / 2, w / 2, h, d / 2, C.oakLight, 0.008);
      for (const [x, z] of [[-w / 2, -d / 2], [w / 2 - 0.06, -d / 2], [-w / 2, d / 2 - 0.06], [w / 2 - 0.06, d / 2 - 0.06]]) b.boxMM(x, 0, z, x + 0.06, h - 0.05, z + 0.06, C.ink);
      b.boxMM(-w / 2 + 0.06, 0.15, -d / 2, w / 2 - 0.06, 0.18, d / 2, C.oakLight);
      b.cbox(-0.5, 0.18, -0.15, -0.1, 0.38, 0.15, '#b8433a', 0.015);
      b.cbox(0.2, h, -0.15, 0.45, h + 0.12, 0.05, C.mustard, 0.015);
    },
  }),
  pegboard: ({ w = 1.4, y0 = 1.15, y1 = 1.85 } = {}) => ({
    w, d: 0.06, h: y1, y0,
    build(b) {
      b.boxMM(-w / 2, y0, -0.03, w / 2, y1, -0.01, C.oakLight);
      const tools = ['#b8433a', '#3b5c7a', C.mustard, C.ink];
      for (let k = 0; k < 6; k++) { const x = -w / 2 + 0.12 + k * ((w - 0.24) / 5); b.boxMM(x - 0.02, y0 + 0.15, -0.01, x + 0.02, y0 + 0.45 + (k % 3) * 0.06, 0.03, tools[k % 4]); }
    },
  }),
  bins: () => ({
    w: 0.6, d: 0.6, h: 1.1,
    build(b) { b.cbox(-0.3, 0, -0.3, 0.3, 0.5, 0.3, '#5a7d5a', 0.02); b.cbox(-0.27, 0.5, -0.27, 0.27, 1.0, 0.27, '#3b5c7a', 0.02); b.boxMM(-0.25, 1.0, -0.25, 0.25, 1.1, 0.25, '#2f4a63'); },
  }),
  console: ({ w = 0.6, d = 0.22, h = 0.85 } = {}) => ({
    w, d, h: h + 0.16, access: 0.3,
    build(b) {
      b.cbox(-w / 2, h - 0.03, -d / 2, w / 2, h, d / 2, C.walnut, 0.008);
      for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) for (const z of [-d / 2 + 0.03, d / 2 - 0.03]) leg(b, x, z, 0, h - 0.03, 0.012, 0.016, C.ink);
      b.cyl(0.05, 0.035, h, h + 0.16, w / 2 - 0.12, 0, C.sage, 8);
      b.cbox(-0.2, h, -0.06, 0.0, h + 0.03, 0.06, C.linen2, 0.008);
    },
  }),
  wallLamp: ({ y0 = 1.9 } = {}) => ({
    w: 0.14, d: 0.12, h: y0 + 0.3, y0,
    build(b) { b.boxMM(-0.07, y0, -0.06, 0.07, y0 + 0.3, 0.02, C.ink); b.boxMM(-0.05, y0 + 0.03, 0.02, 0.05, y0 + 0.27, 0.06, C.lamp, 'glow'); },
  }),
  // ---------------------------------------------------------------- exterior
  // canopy trees: collision footprint is the trunk only (canopy is overhead, > 2 m)
  // fractal tree: trunk -> 3 limbs -> 2 twigs each, an alpha-masked leaf cluster on every tip
  // (~380 tris). Everything is scaled to stay inside the r x r x h box.
  tree: ({ r = 1.6, h = 4.5, seed = 1, species = 'shadeTree', under = ['hosta', 'understoryFern', 'hosta'] } = {}) => ({
    w: r * 2, d: r * 2, h, exterior: true, footprint: [0.5, 0.5],
    foliage: [
      { sp: species, x: 0, y: 0, z: 0, h, r, reach: 1.6, seed, params: species === 'shadeTree' ? { form: seed % 4, height: h, leafSize: h * 0.15, leafDensity: 13, trunkRadius: h * 0.027, gnarl: 0.13 } : { height: h } },
      // understory: an odd group of shade plants round the trunk (inside the reach of the crown)
      ...under.map((sp, i) => { const a = seed * 2.1 + i * 2.2; return { sp, x: Math.cos(a) * 0.85, y: 0, z: Math.sin(a) * 0.85, h: 0.5, r: 0.35, seed: seed * 7 + i }; }),
    ],
    build() {},
  }),
  // shrub (h = 2r): species from a mixed palette unless the plan names one (rhythm = same species repeated)
  bush: ({ r = 0.55, seed = 1, species = null } = {}) => ({
    w: r * 2, d: r * 2, h: r * 2, exterior: true,
    foliage: [{ sp: species || pickBy(['pittosporum', 'loropetalum', 'japaneseHolly', 'indianHawthorn', 'spirea', 'azalea', 'gardenia'], seed), x: 0, y: 0, z: 0, h: r * 2, r, seed }],
    build() {},
  }),
  patioTable: ({ w = 1.9, d = 0.95 } = {}) => ({
    w, d, h: 0.74,
    build(b) {
      b.cbox(-w / 2, 0.7, -d / 2, w / 2, 0.74, d / 2, C.oak, 0.01);
      for (const [x, z] of [[-w / 2 + 0.08, -d / 2 + 0.08], [w / 2 - 0.08, -d / 2 + 0.08], [-w / 2 + 0.08, d / 2 - 0.08], [w / 2 - 0.08, d / 2 - 0.08]]) b.boxMM(x - 0.035, 0, z - 0.035, x + 0.035, 0.7, z + 0.035, C.oak);
      b.boxMM(-w / 2 + 0.12, 0.6, -d / 2 + 0.06, w / 2 - 0.12, 0.7, -d / 2 + 0.09, C.oak); b.boxMM(-w / 2 + 0.12, 0.6, d / 2 - 0.09, w / 2 - 0.12, 0.7, d / 2 - 0.06, C.oak);
    },
  }),
  patioChair: () => PROPS.chair({ w: 0.5, d: 0.52, h: 0.85, color: C.oak, seat: C.linen }),
  // ---------------------------------------------------------------- back garden
  lounger: ({ color = C.oak, cushion = C.linen } = {}) => ({
    w: 0.7, d: 2.0, h: 1.0,
    build(b) {
      // frame rails + legs (wheels at the head end, -z)
      for (const x of [-0.32, 0.28]) b.boxMM(x, 0.2, -0.95, x + 0.04, 0.27, 0.95, color);
      for (const z of [0.85]) for (const x of [-0.31, 0.27]) b.boxMM(x, 0, z, x + 0.04, 0.2, z + 0.06, color);
      for (const x of [-0.33, 0.33]) b.cylRot(0.09, 0.04, [x, 0.09, -0.8], [0, 0, Math.PI / 2], C.ink, 8);
      b.boxMM(-0.3, 0.12, -0.84, 0.3, 0.16, -0.76, color);
      b.boxMM(-0.32, 0.27, -0.25, 0.32, 0.3, 0.95, color); // slatted deck (one plate, wood texture)
      b.cbox(-0.3, 0.3, -0.25, 0.3, 0.38, 0.93, cushion, 0.03);
      // raised backrest: hinged at the seat (z = -0.27), reclines BACK towards the head end (-z), ~55° up.
      // rotateX(+a) lifts the -z end, so the top of the board sits further back than its hinge.
      const L = 0.78, a = 0.95, cy = 0.3 + Math.sin(a) * L / 2, cz = -0.27 - Math.cos(a) * L / 2;
      const ny = Math.cos(a), nz = Math.sin(a); // board normal: up and towards the seat
      b.box(0.6, 0.04, L, 0, cy, cz, color, [a, 0, 0]);
      b.box(0.58, 0.07, L - 0.06, 0, cy + ny * 0.055, cz + nz * 0.055, cushion, [a, 0, 0]);
    },
  }),
  umbrellaPole: ({ h = 2.05 } = {}) => ({
    w: 0.46, d: 0.46, h, round: true,
    build(b) { b.cyl(0.21, 0.23, 0, 0.06, 0, 0, C.ink, 8); b.cyl(0.024, 0.024, 0.06, h, 0, 0, C.oak, 6); },
  }),
  umbrellaCanopy: ({ r = 1.15, y0 = 2.05, color = C.linen } = {}) => ({
    w: r * 2, d: r * 2, h: y0 + 0.62, y0, round: true,
    build(b) {
      b.cyl(0.04, 0.04, y0, y0 + 0.12, 0, 0, C.oak, 6);
      b.cyl(0.03, r, y0 + 0.1, y0 + 0.52, 0, 0, { c: color, s: 'fabric' }, 8);   // canopy (underside visible)
      b.cyl(r, r, y0 + 0.07, y0 + 0.1, 0, 0, { c: color, s: 'fabric' }, 8);      // valance
      b.cyl(0.03, 0.05, y0 + 0.52, y0 + 0.62, 0, 0, C.oak, 6);
    },
  }),
  pergolaPost: ({ h = 2.45, vine = false } = {}) => ({
    w: 0.18, d: 0.18, h,
    // optional twining vine spiralling up the post (kit 'vine', no support of its own)
    foliage: vine ? [{ sp: 'vine', x: 0, y: 0, z: 0, fit: false, seed: vine === true ? 1 : vine, params: { support: 'none', height: h - 0.15, supportRadius: 0.2 } }] : [],
    build(b) { b.boxMM(-0.09, 0, -0.09, 0.09, 0.03, 0.09, C.ink); b.boxMM(-0.075, 0.03, -0.075, 0.075, h, 0.075, C.walnut); },
  }),
  pergolaRoof: ({ w = 5.2, d = 4.0, y0 = 2.45, rafters = 10, lights = true } = {}) => ({
    w, d, h: y0 + 0.5, y0: y0 - 0.25, // string lights hang up to 0.25 below the beams
    build(b) {
      const bh = 0.24, rh = 0.18, top = y0 + bh + rh;
      for (const z of [-d / 2 + 0.11, d / 2 - 0.11]) b.boxMM(-w / 2, y0, z - 0.07, w / 2, y0 + bh, z + 0.07, C.walnut);         // beams
      for (let k = 0; k < rafters; k++) { const x = -w / 2 + 0.1 + (k * (w - 0.2)) / (rafters - 1); b.boxMM(x - 0.035, y0 + bh, -d / 2, x + 0.035, top, d / 2, C.walnut); }
      for (const z of [-d / 2 + 0.6, 0, d / 2 - 0.6]) b.boxMM(-w / 2 + 0.05, top, z - 0.025, w / 2 - 0.05, top + 0.05, z + 0.025, C.oak); // purlins
      if (lights) for (const z of [-d / 2 + 0.11, d / 2 - 0.11]) for (let k = 0; k < 7; k++) {
        const t = k / 6, x = -w / 2 + 0.3 + t * (w - 0.6), sag = 0.16 * Math.sin(Math.PI * t);
        b.ico(0.035, x, y0 - 0.05 - sag, z, C.lamp, 0, 'glow');
      }
    },
  }),
  outdoorKitchen: ({ w = 3.0, d = 0.75 } = {}) => ({
    w, d, h: 1.25, access: 0.8,
    build(b) {
      const stone = { c: '#c7b9a3', s: 'paving' }, top = 0.9, x0 = -w / 2, x1 = w / 2, g0 = x0 + 0.85, g1 = g0 + 0.95;
      // stone pier with an open log niche (frame + back), logs stacked inside
      b.boxMM(x0, 0, -d / 2, x0 + 0.12, top - 0.04, d / 2, stone); b.boxMM(g0 - 0.12, 0, -d / 2, g0, top - 0.04, d / 2, stone);
      b.boxMM(x0 + 0.12, 0, -d / 2, g0 - 0.12, 0.1, d / 2, stone); b.boxMM(x0 + 0.12, top - 0.2, -d / 2, g0 - 0.12, top - 0.04, d / 2, stone);
      b.boxMM(x0 + 0.12, 0.1, -d / 2, g0 - 0.12, top - 0.2, -d / 2 + 0.1, stone);
      for (let k = 0; k < 5; k++) b.cylRot(0.075, d - 0.16, [x0 + 0.24 + (k % 3) * 0.16 + (k > 2 ? 0.08 : 0), 0.175 + Math.floor(k / 3) * 0.14, 0.04], [Math.PI / 2, 0, 0], k % 2 ? C.bark : C.walnut, 6);
      b.boxMM(g0, 0, -d / 2 + 0.02, g1, top - 0.04, d / 2 - 0.03, C.steel);               // grill cart
      for (const x of [g0 + 0.02, (g0 + g1) / 2 + 0.005]) b.boxMM(x, 0.08, d / 2 - 0.03, x + (g1 - g0) / 2 - 0.025, top - 0.12, d / 2 - 0.015, '#9ea4a9');
      b.boxMM(g1, 0, -d / 2, x1, top - 0.04, d / 2 - 0.05, C.walnut);                    // sink cabinet
      const n = 2, dw = (x1 - g1 - 0.03) / n;
      for (let k = 0; k < n; k++) { const xa = g1 + 0.01 + k * (dw + 0.01); b.boxMM(xa, 0.06, d / 2 - 0.05, xa + dw, top - 0.06, d / 2 - 0.03, C.walnutDark); b.boxMM(xa + dw / 2 - 0.08, top - 0.14, d / 2 - 0.03, xa + dw / 2 + 0.08, top - 0.125, d / 2 - 0.012, C.steel); }
      b.cbox(x0, top - 0.04, -d / 2, x1, top, d / 2, { c: '#e7dfd2', s: 'concrete' }, 0.008); // worktop
      // grill head: body + rounded lid + handle + knobs
      b.boxMM(g0 + 0.05, top, -d / 2 + 0.1, g1 - 0.05, top + 0.12, d / 2 - 0.12, C.steel);
      b.cbox(g0 + 0.05, top + 0.12, -d / 2 + 0.1, g1 - 0.05, top + 0.32, d / 2 - 0.13, C.steel, 0.08);
      b.cylRot(0.016, g1 - g0 - 0.3, [(g0 + g1) / 2, top + 0.26, d / 2 - 0.08], [0, 0, Math.PI / 2], C.ink, 6);
      b.boxMM(g1 + 0.2, top, -d / 2 + 0.12, g1 + 0.62, top + 0.004, d / 2 - 0.15, '#8b9298');      // sink
      b.cyl(0.013, 0.013, top, top + 0.3, g1 + 0.41, -d / 2 + 0.06, C.steel, 6);
      b.boxMM(g1 + 0.4, top + 0.27, -d / 2 + 0.06, g1 + 0.42, top + 0.29, -d / 2 + 0.22, C.steel);
    },
  }),
  outdoorSofa: ({ w = 2.2, d = 0.85, seats = 3, cushion = C.linen, pillow = C.sage } = {}) => ({
    w, d, h: 0.78, access: 0.3,
    build(b) {
      const arm = 0.1, wood = C.oak;
      for (const x of [-w / 2, w / 2 - arm]) { b.boxMM(x, 0, -d / 2, x + arm, 0.62, d / 2, wood); }
      b.boxMM(-w / 2 + arm, 0.12, -d / 2, w / 2 - arm, 0.25, d / 2 - 0.02, wood);           // seat frame
      b.boxMM(-w / 2 + arm, 0.25, -d / 2, w / 2 - arm, 0.7, -d / 2 + 0.06, wood);           // back frame
      const cw = (w - 2 * arm - 0.01 * (seats - 1)) / seats;
      for (let k = 0; k < seats; k++) {
        const x0 = -w / 2 + arm + k * (cw + 0.01);
        b.cbox(x0, 0.25, -d / 2 + 0.06, x0 + cw, 0.4, d / 2 - 0.01, cushion, 0.04);
        b.cbox(x0 + 0.01, 0.4, -d / 2 + 0.06, x0 + cw - 0.01, 0.78, -d / 2 + 0.22, cushion, 0.05);
      }
      if (seats > 1) for (const x of [-w / 2 + arm + 0.22, w / 2 - arm - 0.22]) b.box(0.38, 0.36, 0.12, x, 0.58, -d / 2 + 0.3, { c: pillow, s: 'fabric' }, [-0.25, 0, 0]);
    },
  }),
  outdoorArmchair: () => PROPS.outdoorSofa({ w: 0.85, seats: 1 }),
  outdoorTable: ({ w = 1.1, d = 0.6, h = 0.4 } = {}) => ({
    w, d, h,
    build(b) {
      b.cbox(-w / 2, h - 0.04, -d / 2, w / 2, h, d / 2, C.oak, 0.01);
      for (const x of [-w / 2, w / 2 - 0.07]) for (const z of [-d / 2, d / 2 - 0.07]) b.boxMM(x, 0, z, x + 0.07, h - 0.04, z + 0.07, C.oak);
      b.boxMM(-w / 2 + 0.07, 0.08, -d / 2 + 0.03, w / 2 - 0.07, 0.11, d / 2 - 0.03, C.oak);
    },
  }),
  stonePlanter: ({ w = 1.2, d = 0.6, h = 0.45, flowers = ['#e9a3b8', '#f2d27a', '#ffffff'] } = {}) => ({
    w, d, h: h + 0.45, mulch: [-w / 2 + 0.06, -d / 2 + 0.06, w / 2 - 0.06, d / 2 - 0.06, h + 0.009],
    foliage: (() => {
      const n = Math.max(2, Math.round(w / 0.3)), out = [];
      for (let k = 0; k < n; k++) {
        const x = -w / 2 + 0.16 + (k * (w - 0.32)) / (n - 1), z = k % 2 ? 0.07 : -0.07;
        out.push(k % 2
          ? { sp: 'alyssum', x, y: h, z, h: 0.18, r: 0.16, seed: k }
          : { sp: 'waxBegonia', x, y: h, z, h: 0.3, r: 0.17, seed: k, params: { bloomColor: flowers[(k / 2) % flowers.length] } });
      }
      return out;
    })(),
    build(b) {
      const stone = { c: '#cbbda7', s: 'paving' };
      b.boxMM(-w / 2, 0, -d / 2, w / 2, h - 0.05, d / 2, stone);
      b.cbox(-w / 2 - 0.0, h - 0.05, -d / 2, w / 2, h, d / 2, { c: '#e2d8c8', s: 'concrete' }, 0.01);
      b.boxMM(-w / 2 + 0.06, h, -d / 2 + 0.06, w / 2 - 0.06, h + 0.005, d / 2 - 0.06, { c: '#5b4332', s: 'concrete' });
    },
  }),
  topiary: ({ r = 0.28, h = 1.15, pot = C.terracotta } = {}) => ({
    w: 0.56, d: 0.56, h, round: true,
    foliage: [{ sp: 'topiaryBall', x: 0, y: 0.42, z: 0, h: h - 0.42, r: Math.max(r, 0.26), seed: 1, rot: 0 }],
    build(b) {
      b.cyl(0.24, 0.18, 0, 0.38, 0, 0, pot, 8);
      b.cyl(0.25, 0.25, 0.38, 0.42, 0, 0, pot, 8);
      b.cyl(0.215, 0.215, 0.42, 0.425, 0, 0, { c: '#5b4332', s: 'concrete' }, 8); // soil
    },
  }),
  // flower bed: stone edging + soil; the kit plants drifts of 3 (one species each) with a low edging row
  flowerBed: ({ w = 5, d = 1.4, seed = 3, flowers = ['#e9a3b8', '#f4f1eb', '#f2d27a', '#b58bd6', '#e98f6c'],
    plants = ['salvia', 'dwarfWhiteRose', 'agapanthus', 'whiteGaura', 'lavender'], edge = 'alyssum' } = {}) => ({
    w, d, h: 0.85, exterior: true, mulch: [-w / 2 + 0.08, -d / 2 + 0.08, w / 2 - 0.08, d / 2 - 0.08, 0.104],
    foliage: (() => {
      const R = mulberry(seed * 31 + 3), out = [];
      const inner = w - 0.4, drift = 1.0, nd = Math.max(1, Math.round(inner / drift));
      for (let k = 0; k < nd; k++) {
        const sp = plants[(k + seed) % plants.length], bloom = flowers[(k + seed) % flowers.length];
        for (let j = 0; j < 3; j++) { // a drift of 3 in a loose triangle
          const x = -inner / 2 + (k + 0.2 + j * 0.3 + (R() - 0.5) * 0.08) * (inner / nd), z = (j === 1 ? -0.12 : 0.1) * (d / 1.3) + (R() - 0.5) * 0.06;
          out.push({ sp, x, y: 0.1, z, h: 0.72, r: 0.3, seed: seed * 10 + k * 3 + j, params: sp === 'lavender' ? {} : { bloomColor: bloom } });
        }
      }
      const ne = Math.max(2, Math.round(inner / 0.38));
      for (let k = 0; k < ne; k++) for (const zs of [-1, 1]) // low edging both long sides
        out.push({ sp: edge, x: -inner / 2 + ((k + 0.5) * inner) / ne, y: 0.1, z: zs * (d / 2 - 0.22), h: 0.16, r: 0.15, seed: k * 2 + (zs > 0 ? 1 : 0) });
      return out;
    })(),
    build(b) {
      const e = 0.08, eh = 0.16;
      const stone = { c: '#cdbfa8', s: 'concrete' };
      b.boxMM(-w / 2, 0, -d / 2, w / 2, eh, -d / 2 + e, stone); b.boxMM(-w / 2, 0, d / 2 - e, w / 2, eh, d / 2, stone);
      b.boxMM(-w / 2, 0, -d / 2 + e, -w / 2 + e, eh, d / 2 - e, stone); b.boxMM(w / 2 - e, 0, -d / 2 + e, w / 2, eh, d / 2 - e, stone);
      b.boxMM(-w / 2 + e, 0, -d / 2 + e, w / 2 - e, 0.1, d / 2 - e, { c: '#4e3a2c', s: 'concrete' });
    },
  }),
  // clipped hedge: kit hedge segments (~2 m each, same rotation) inside the w x d x h box
  hedge: ({ w = 6, d = 0.7, h = 1.25 } = {}) => ({
    w, d, h, exterior: true,
    foliage: (() => {
      const n = Math.max(1, Math.round(w / 2.0)), L = w / n;
      return Array.from({ length: n }, (_, k) => ({ sp: 'hedge', x: -w / 2 + (k + 0.5) * L, y: 0, z: 0, rot: 0, fit: false, seed: 1,
        params: { w: L - 0.12, d: d - 0.16, h: h - 0.1, cards: 1300, cardSize: 0.4 } }));
    })(),
    // dense dark leafy core: nothing shows through the clipped shell of leaf cards
    build(b) { b.boxMM(-w / 2 + 0.14, 0, -d / 2 + 0.16, w / 2 - 0.14, h - 0.2, d / 2 - 0.16, { c: '#2f4a27', s: 'grass' }); },
  }),
  stepStone: ({ w = 0.55, d = 0.4 } = {}) => ({
    w, d, h: 0.03, isRug: true, exterior: true,
    build(b) { b.cbox(-w / 2, 0, -d / 2, w / 2, 0.03, d / 2, { c: '#d9cdb9', s: 'concrete' }, 0.008); },
  }),
  /** foundation bed along a facade: steel edging, bark-mulch top (kit mulch terrain + bark pieces) and layered
   *  planting: evergreen globes at the back (house side = -z), a perennial drift between them, a low edge in front */
  foundationBed: ({ w = 7.9, d = 1.55, globes = [], globe = 'globeArborvitae', mid = 'agapanthus', edge = 'liriope', seed = 1 } = {}) => ({
    w, d, h: 1.05, exterior: true,
    mulch: [-w / 2 + 0.03, -d / 2 + 0.03, w / 2 - 0.03, d / 2 - 0.03, 0.06],
    foliage: (() => {
      const R = mulberry(seed * 17 + 1), out = [];
      const zb = -d / 2 + 0.5, zm = -d / 2 + 0.98, zf = d / 2 - 0.2;
      globes.forEach((x, i) => out.push({ sp: globe, x, y: 0.06, z: zb, h: 0.98, r: 0.46, seed: 1 + (i % 3) }));
      // mounding flowering filler between the globes (and past the ends) so no bare mulch shows at the back
      const fill = [globes[0] - 0.75, ...globes.slice(1).map((x, i) => (x + globes[i]) / 2), globes[globes.length - 1] + 0.75].filter((x) => Math.abs(x) < w / 2 - 0.35);
      if (globes.length > 1) fill.forEach((x, i) => out.push({ sp: 'dwarfAbelia', x, y: 0.06, z: zb + 0.08, h: 0.6, r: 0.38, seed: 1 + (i % 3) }));
      // mid drift: between and in front of the globes, staggered (odd groups read natural)
      if (mid) for (let x = -w / 2 + 0.55; x <= w / 2 - 0.5; x += 0.7) out.push({ sp: mid, x: x + (R() - 0.5) * 0.12, y: 0.06, z: zm + (R() - 0.5) * 0.14, h: 0.62, r: 0.32, seed: 1 + Math.floor(R() * 3) });
      for (let x = -w / 2 + 0.25; x <= w / 2 - 0.2; x += 0.36) out.push({ sp: edge, x, y: 0.06, z: zf + (R() - 0.5) * 0.05, h: 0.32, r: 0.17, seed: 1 + Math.floor(R() * 3) });
      // bark pieces scattered over the mulch (kit debris patches, static)
      for (let x = -w / 2 + 0.6; x < w / 2 - 0.4; x += 1.2) out.push({ sp: 'barkPieces', x, y: 0.061, z: (R() - 0.5) * 0.4, fit: false, seed: 1 + (Math.round(x * 3) & 3), scale: 0.45 });
      return out;
    })(),
    build(b) {
      const e = 0.012, eh = 0.1, steel = { c: '#3b302a', s: 'metal' };
      b.boxMM(-w / 2, 0, -d / 2, w / 2, eh, -d / 2 + e, steel); b.boxMM(-w / 2, 0, d / 2 - e, w / 2, eh, d / 2, steel);
      b.boxMM(-w / 2, 0, -d / 2 + e, -w / 2 + e, eh, d / 2 - e, steel); b.boxMM(w / 2 - e, 0, -d / 2 + e, w / 2, eh, d / 2 - e, steel);
      b.boxMM(-w / 2 + e, 0, -d / 2 + e, w / 2 - e, 0.055, d / 2 - e, { c: '#4a3426', s: 'concrete' }); // soil under the mulch
    },
  }),
  // ---------------------------------------------------------------- Japanese garden
  /** stone lantern (tōrō, Kasuga style): hex base, pillar, platform, lit fire box, flared hex roof, finial */
  stoneLantern: ({ h = 1.15 } = {}) => ({
    w: 0.62, d: 0.62, h, exterior: true, round: true,
    build(b) {
      const st = { c: '#a19c94', s: 'concrete' }, st2 = { c: '#8f8a83', s: 'concrete' }, k = h / 1.15;
      b.cyl(0.24, 0.27, 0, 0.1 * k, 0, 0, st2, 6);                 // base
      b.cyl(0.09, 0.11, 0.1 * k, 0.5 * k, 0, 0, st, 6);            // pillar
      b.cyl(0.24, 0.2, 0.5 * k, 0.6 * k, 0, 0, st2, 6);            // platform (chūdai)
      b.cyl(0.16, 0.16, 0.6 * k, 0.82 * k, 0, 0, st, 6);           // fire box (hibukuro)
      for (const [x, z] of [[0, 0.152], [0, -0.152], [0.152, 0], [-0.152, 0]]) // lit windows (proud of the box)
        b.box(Math.abs(z) > 0 ? 0.13 : 0.02, 0.13 * k, Math.abs(z) > 0 ? 0.02 : 0.13, x * 1.05, 0.71 * k, z * 1.05, '#ffd79a', null, 'glow');
      b.cone(0.31, 0.82 * k, 1.0 * k, 0, 0, st2, 6);               // roof (kasa), flared
      b.cyl(0.3, 0.31, 0.83 * k, 0.86 * k, 0, 0, st2, 6);          // roof eave lip
      b.cyl(0.05, 0.06, 0.98 * k, 1.04 * k, 0, 0, st, 6);          // finial neck
      b.ico(0.055, 0, h - 0.055, 0, st, 0);                       // hōju (jewel)
    },
  }),
  /** tsukubai: low hollow stone basin with water, bamboo spout (kakehi) on a post, pebble bed (kit pebbles) */
  tsukubai: ({ w = 1.0, d = 1.0 } = {}) => ({
    w, d, h: 0.95, exterior: true,
    mulch: [-w / 2 + 0.04, -d / 2 + 0.04, w / 2 - 0.04, d / 2 - 0.04, 0.012],
    foliage: [
      { sp: 'pebbles', x: 0, y: 0.012, z: 0.12, fit: false, seed: 3, params: { count: 30, radius: 0.42 } },
      { sp: 'understoryFern', x: -w / 2 + 0.22, y: 0.012, z: d / 2 - 0.22, h: 0.45, r: 0.2, seed: 2 },
    ],
    build(b) {
      const st = { c: '#8f8b85', s: 'concrete' }, bam = { c: '#c8b46e', s: 'wood' };
      // basin: rough bowl (lathe with an inside), water surface just below the rim
      b.lathe([[0.0, 0.0], [0.26, 0.0], [0.31, 0.1], [0.3, 0.3], [0.26, 0.33], [0.2, 0.31], [0.17, 0.22], [0.0, 0.2]], 0.05, 0.05, st, 9);
      b.cyl(0.19, 0.19, 0.27, 0.272, 0.05, 0.05, { c: '#5d8ea0', s: 'chrome' }, 9);
      // spout post (back-left) + spout reaching over the basin
      b.cyl(0.035, 0.035, 0, 0.9, -0.32, -0.32, bam, 6);
      b.ico(0.036, -0.32, 0.9, -0.32, bam, 0);
      const a = [-0.32, 0.72, -0.32], e = [-0.04, 0.62, -0.04];
      b.limb(a, e, 0.022, 0.02, bam, 6);
      b.cyl(0.006, 0.006, 0.3, 0.62, -0.045, -0.045, { c: '#cfe6ee', s: 'glass' }, 4, 'glass'); // falling water
    },
  }),
  /** bamboo fence (misu-gaki style): vertical split-bamboo slats between two posts, three tied rails */
  bambooFence: ({ w = 1.8, h = 1.8 } = {}) => ({
    w, d: 0.14, h, exterior: true,
    build(b) {
      // misu-gaki: round golden culms (open 5-sided tubes, no caps: the tops are hidden under the cap rail),
      // dark posts, paired horizontal rails front and back, a split-bamboo cap. ~460 tris.
      const R = mulberry(Math.round(w * 100) + 7), post = { c: '#5e4b33', s: 'wood' }, rail = { c: '#8a7444', s: 'plain' };
      const golds = ['#cdb46e', '#c2a960', '#d6be7c', '#b89d57'];
      b.cyl(0.055, 0.06, 0, h, -w / 2 + 0.06, 0, post, 6); b.cyl(0.055, 0.06, 0, h, w / 2 - 0.06, 0, post, 6);
      const span = w - 0.24, n = Math.max(4, Math.round(span / 0.046)), sw = span / n, r = sw / 2 - 0.001;
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + 0.12 + sw * (i + 0.5), top = h - 0.07 - R() * 0.02, len = top - 0.03;
        b._push(new THREE.CylinderGeometry(r, r, len, 5, 1, true), { c: golds[Math.floor(R() * 4)], s: 'plain' }, [x, 0.03 + len / 2, (i % 2 ? 0.003 : -0.003)], [0, R() * 1.2, 0]);
      }
      for (const y of [0.32, h * 0.52]) for (const z of [-0.034, 0.034]) b.cylRot(0.016, span + 0.02, [0, y, z], [0, 0, Math.PI / 2], rail, 5);
      b.boxMM(-w / 2 + 0.11, h - 0.08, -0.04, w / 2 - 0.11, h - 0.04, 0.04, rail); // cap rail
    },
  }),
  /** gate post: square anthracite steel tube on a base plate, flat cap */
  gatePost: ({ h = 1.6, w = 0.12 } = {}) => ({
    w: w + 0.05, d: w + 0.05, h, exterior: true,
    build(b) {
      const f = (w + 0.05) / 2;
      b.boxMM(-f, 0, -f, f, 0.065, f, { c: '#8d8f92', s: 'concrete' });
      b.boxMM(-w / 2, 0.065, -w / 2, w / 2, h - 0.012, w / 2, METAL);
      b.boxMM(-w / 2 - 0.006, h - 0.012, -w / 2 - 0.006, w / 2 + 0.006, h, w / 2 + 0.006, SLAT);
    },
  }),
  /** fixed fence panel in the same slats as the gates */
  slatFence: ({ w = 1.4, h = 1.5, mailbox = false } = {}) => ({
    w, d: mailbox ? 0.35 : 0.05, h, exterior: true,
    build(b) {
      slatPanel(b, -w / 2, w / 2, 0.06, h);
      if (mailbox) { // letterbox hung on the street side
        b.boxMM(-0.2, 0.92, 0.0235, 0.2, 1.28, 0.15, { c: '#d9dadb', s: 'plain' });
        b.boxMM(-0.15, 1.18, 0.15, 0.15, 1.21, 0.153, '#2b2d31'); b.boxMM(-0.215, 1.28, 0.0235, 0.215, 1.295, 0.17, METAL);
      }
    },
  }),
  /** any kit species as a placed plant: potted interior plants bring their own pot (params.pot) */
  kitPlant: ({ species = 'monstera', r = 0.25, h = 1.0, seed = 1, params = {}, exterior = false, trunk = null, reach = 1 } = {}) => ({
    w: r * 2, d: r * 2, h, exterior, ...(trunk ? { footprint: [trunk, trunk] } : {}),
    foliage: [{ sp: species, x: 0, y: 0, z: 0, h, r, reach, seed, params }],
    build() {},
  }),
  planter: ({ w = 0.5, h = 0.9, species = 'snakePlant' } = {}) => ({
    w, d: w, h,
    foliage: [{ sp: species, x: 0, y: h * 0.5, z: 0, h: h * 0.5, r: w / 2, seed: 2, params: { pot: null } }],
    build(b) { b.cbox(-w / 2, 0, -w / 2, w / 2, h * 0.5, w / 2, C.ink, 0.02); },
  }),
};
