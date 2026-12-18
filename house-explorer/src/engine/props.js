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
import { registerSurface } from './parts.js';

export const C = {
  oak: '#c9a074', oakLight: '#dcc09a', walnut: '#83593b', walnutDark: '#5e3f2a',
  linen: '#e8dfcf', linen2: '#d5c7b0', oat: '#c9b496', sage: '#a2b49a', blue: '#8ea4b6', terracotta: '#c98a68', mustard: '#d2a85a',
  sheet: '#f4f1eb', lacquer: '#f2efe9', lacquer2: '#e4dfd6', ceramic: '#f8f7f4', stone: '#e6e1d8', cabinet: '#a9b8a3',
  ink: '#33353a', steel: '#b5b9bd', brass: '#c2a167', black: '#26282b', screen: '#1b1d21', glassTint: '#cfe8f2',
  leaf: '#6f9a58', leaf2: '#5b8549', leaf3: '#86ad67', pot: '#d3a786', lamp: '#fff1d0', bark: '#7a5236',
};
for (const k of ['oak', 'oakLight', 'walnut', 'walnutDark']) registerSurface(C[k], 'wood');
for (const k of ['linen', 'linen2', 'oat', 'sage', 'blue', 'terracotta', 'mustard', 'sheet']) registerSurface(C[k], 'fabric');
for (const k of ['steel', 'ink', 'brass']) registerSurface(C[k], 'metal');
export const COLORS = C;

/** tapered round leg (6 sides) */
const leg = (b, x, z, y0, y1, r0, r1, col) => b.cyl(r1, r0, y0, y1, x, z, col, 6);

export const PROPS = {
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
  plant: ({ r = 0.22, h = 1.0, pot = C.pot } = {}) => ({
    w: r * 2, d: r * 2, h,
    build(b) {
      const pr = r * 0.6;
      b.cyl(pr, pr * 0.78, 0, h * 0.28, 0, 0, pot, 8);
      b.cyl(0.018, 0.018, h * 0.28, h * 0.6, 0, 0, C.bark, 6);
      const fr = Math.min(r, (h * 0.45) / 2);
      b.ico(fr, 0, h - fr, 0, C.leaf, 0);
      b.ico(fr * 0.72, fr * 0.3, h - fr * 1.55, -fr * 0.25, C.leaf2, 0);
      b.ico(fr * 0.6, -fr * 0.32, h - fr * 1.35, fr * 0.28, C.leaf3, 0);
    },
  }),
  rug: ({ w = 2, d = 1.4, color = C.oat, border = null } = {}) => ({
    w, d, h: 0.012, isRug: true,
    build(b) {
      b.boxMM(-w / 2, 0, -d / 2, w / 2, 0.01, d / 2, { c: border || color, s: 'fabric' });
      if (border) b.boxMM(-w / 2 + 0.12, 0.01, -d / 2 + 0.12, w / 2 - 0.12, 0.012, d / 2 - 0.12, { c: color, s: 'fabric' });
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
  // ---------------------------------------------------------------- kitchen
  baseCabinets: ({ w = 1.4, d = 0.6, h = 0.92, sinkAt = null, cooktopAt = null, doors = null } = {}) => ({
    w, d, h: h + (sinkAt !== null ? 0.3 : cooktopAt !== null ? 0.012 : 0), access: 0.6,
    build(b) {
      const top = 0.035;
      b.boxMM(-w / 2, 0.1, -d / 2, w / 2, h - top, d / 2 - 0.05, C.lacquer2);
      b.boxMM(-w / 2, 0, -d / 2, w / 2, 0.1, d / 2 - 0.1, C.ink);
      b.cbox(-w / 2, h - top, -d / 2, w / 2, h, d / 2, C.stone, 0.006);
      const n = doors || Math.max(1, Math.round(w / 0.6)), g = 0.005, dw = (w - g * (n + 1)) / n;
      for (let k = 0; k < n; k++) {
        const x0 = -w / 2 + g + k * (dw + g);
        b.boxMM(x0, 0.105, d / 2 - 0.05, x0 + dw, h - top - 0.005, d / 2 - 0.03, C.cabinet);
        b.boxMM(x0 + dw / 2 - 0.1, h - top - 0.07, d / 2 - 0.03, x0 + dw / 2 + 0.1, h - top - 0.055, d / 2 - 0.012, C.brass);
      }
      if (sinkAt !== null) {
        b.boxMM(sinkAt - 0.28, h, -d / 2 + 0.1, sinkAt + 0.28, h + 0.005, d / 2 - 0.1, C.steel);
        b.boxMM(sinkAt - 0.24, h + 0.005, -d / 2 + 0.13, sinkAt + 0.24, h + 0.007, d / 2 - 0.13, '#8b9298');
        b.cyl(0.014, 0.014, h, h + 0.29, sinkAt, -d / 2 + 0.06, C.brass, 6);
        b.boxMM(sinkAt - 0.011, h + 0.26, -d / 2 + 0.06, sinkAt + 0.011, h + 0.28, -d / 2 + 0.24, C.brass);
      }
      if (cooktopAt !== null) {
        b.boxMM(cooktopAt - 0.3, h, -d / 2 + 0.05, cooktopAt + 0.3, h + 0.006, d / 2 - 0.06, C.black);
        for (const [dx, dz] of [[-0.14, -0.11], [0.14, -0.11], [-0.14, 0.11], [0.14, 0.11]]) b.cyl(0.075, 0.075, h + 0.006, h + 0.009, cooktopAt + dx, dz, '#3c3f45', 8);
      }
    },
  }),
  upperCabinets: ({ w = 1.2, d = 0.35, y0 = 1.45, y1 = 2.2 } = {}) => ({
    w, d, h: y1, y0,
    build(b) {
      b.boxMM(-w / 2, y0, -d / 2, w / 2, y1, d / 2 - 0.03, C.lacquer2);
      const n = Math.max(1, Math.round(w / 0.45)), g = 0.005, dw = (w - g * (n + 1)) / n;
      for (let k = 0; k < n; k++) { const x0 = -w / 2 + g + k * (dw + g); b.boxMM(x0, y0 + 0.005, d / 2 - 0.03, x0 + dw, y1 - 0.005, d / 2 - 0.012, C.lacquer); b.boxMM(x0 + dw / 2 - 0.08, y0 + 0.04, d / 2 - 0.012, x0 + dw / 2 + 0.08, y0 + 0.055, d / 2, C.brass); }
    },
  }),
  hood: ({ w = 0.6, d = 0.5, y0 = 1.6, H = 2.7 } = {}) => ({
    w, d, h: H, y0,
    build(b) {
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
  vanity: ({ w = 0.7, d = 0.46, h = 0.85 } = {}) => ({
    w, d, h: h + 0.2, access: 0.5,
    build(b) {
      b.boxMM(-w / 2, 0.2, -d / 2, w / 2, h - 0.04, d / 2 - 0.02, C.oak);
      b.boxMM(-w / 2 + 0.01, 0.21, d / 2 - 0.02, w / 2 - 0.01, h - 0.05, d / 2, C.oakLight);
      b.cbox(-w / 2, h - 0.04, -d / 2, w / 2, h, d / 2, C.stone, 0.006);
      b.cbox(-w / 2 + 0.13, h, -d / 2 + 0.11, w / 2 - 0.13, h + 0.1, d / 2 - 0.05, C.ceramic, 0.03);
      b.cyl(0.013, 0.013, h, h + 0.2, 0, -d / 2 + 0.05, C.brass, 6);
      b.boxMM(-0.011, h + 0.17, -d / 2 + 0.05, 0.011, h + 0.19, -d / 2 + 0.16, C.brass);
    },
  }),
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
  tree: ({ r = 1.6, h = 4.5 } = {}) => ({
    w: r * 2, d: r * 2, h, exterior: true,
    build(b) {
      b.cyl(0.12, 0.2, 0, h * 0.5, 0, 0, C.bark, 6);
      b.ico(r * 0.85, 0, h - r * 0.95, 0, '#5f8f4e', 1);
      b.ico(r * 0.6, r * 0.45, h - r * 1.4, r * 0.2, '#6b9a55', 0);
      b.ico(r * 0.55, -r * 0.4, h - r * 1.35, -r * 0.25, '#567f46', 0);
    },
  }),
  bush: ({ r = 0.55 } = {}) => ({
    w: r * 2, d: r * 2, h: r * 2, exterior: true,
    build(b) { b.ico(r, 0, r, 0, '#5d8c47', 1); },
  }),
  patioTable: () => ({
    w: 1.4, d: 0.8, h: 0.74,
    build(b) {
      b.cbox(-0.7, 0.7, -0.4, 0.7, 0.74, 0.4, C.walnut, 0.01);
      for (const [x, z] of [[-0.62, -0.32], [0.62, -0.32], [-0.62, 0.32], [0.62, 0.32]]) leg(b, x, z, 0, 0.7, 0.02, 0.025, C.ink);
    },
  }),
  patioChair: () => PROPS.chair({ w: 0.5, d: 0.52, h: 0.85, color: C.ink, seat: C.oat }),
  planter: ({ w = 0.5, h = 0.9 } = {}) => ({
    w, d: w, h,
    build(b) { b.cbox(-w / 2, 0, -w / 2, w / 2, h * 0.5, w / 2, C.ink, 0.02); b.ico(w * 0.45, 0, h - w * 0.45, 0, C.leaf, 0); },
  }),
};
