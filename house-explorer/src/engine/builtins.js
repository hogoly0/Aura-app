// FITTED FURNITURE: one floor-to-ceiling cabinet run made of columns, plus the pieces that go with it.
// cabinetWall({ w, d, h, cols: [{ w, k }] }) – k = door | open | drawers | fridge | louvre | laundry | coats.
// Column widths are scaled to fill w exactly. Every front is a separate panel with a 4 mm shadow gap and a pull.
import { C } from './palette.js';

const BOOKS = [C.linen2, C.walnut, C.rust, C.oat, C.ink, C.sheet];

export function cabinetWall({ w = 1.8, d = 0.58, h = 2.7, cols = [{ k: 'door' }], color = C.lacquer, inner = C.walnut, pull = C.brass } = {}) {
  return {
    w, d, h, access: 0.45,
    build(b) {
      const zf = d / 2 - 0.034, zp = d / 2 - 0.016, zb = -d / 2, g = 0.002, plinth = 0.08, split = 2.1;
      const total = cols.reduce((s, c) => s + (c.w || 1), 0);
      b.boxMM(-w / 2 + 0.002, 0, zb, w / 2 - 0.002, plinth, zf - 0.04, C.ink);
      let x0 = -w / 2;
      cols.forEach((col, ci) => {
        const cw = (w * (col.w || 1)) / total, x1 = x0 + cw, a = x0, xm = (x0 + x1) / 2;
        const solid = (ya, yb) => b.boxOpen('k', a, ya, zb, x1, yb, zf, color);
        const front = (ya, yb, xa = a, xb = x1, c = color) => b.boxOpen('k', xa + g, ya + g, zf, xb - g, yb - g, zp, c);
        const vPull = (x, ya, yb) => b.boxOpen('k', x - 0.006, ya, zp, x + 0.006, yb, d / 2, pull);
        const hPull = (y, hw = Math.min(0.12, cw * 0.3), c = pull) => b.boxOpen('k', xm - hw, y, zp, xm + hw, y + 0.012, d / 2, c);
        const doors = (ya, yb, low = false) => { // pairs above 62 cm; pulls meet in the middle
          const n = cw > 0.62 ? 2 * Math.max(1, Math.round(cw / 1.1)) : 1, dw = cw / n;
          for (let i = 0; i < n; i++) {
            front(ya, yb, a + i * dw, a + (i + 1) * dw);
            const px = i % 2 ? a + i * dw + 0.04 : a + (i + 1) * dw - 0.04, len = Math.min(0.32, (yb - ya) * 0.45);
            const y = low ? ya + 0.04 : yb < 1.2 ? yb - 0.04 - len : Math.min(1.25, (ya + yb) / 2 + len / 2) - len;
            vPull(px, y, y + len);
          }
        };
        const niche = (ya, yb, shelves = []) => { // timber-lined, light strip under every shelf
          const t = 0.018;
          b.boxOpen('lrtbk', a + t, ya, zb, x1 - t, yb, zb + 0.012, inner);
          for (const x of [a, x1 - t]) b.boxOpen(`tbk${x === a ? (ci ? 'l' : '') : ci < cols.length - 1 ? 'r' : ''}`, x, ya, zb, x + t, yb, zp, inner);
          const led = (y) => b.boxOpen('tlr', a + t + 0.01, y - 0.006, zf - 0.03, x1 - t - 0.01, y, zf - 0.015, C.lamp, 'glow');
          for (const y of shelves) { b.boxOpen('lrk', a + t, y - 0.022, zb + 0.012, x1 - t, y, zf - 0.004, inner); led(y - 0.022); }
          led(yb);
        };
        const top = () => { solid(split, h); doors(split, h, true); };
        const books = (y, x, n, seed) => { for (let j = 0; j < n; j++) { const bw = 0.03 + ((seed + j) % 3) * 0.01; if (x + bw > x1 - 0.04) return; b.boxOpen('kb', x, y, zb + 0.02, x + bw, y + 0.2 + ((seed * 3 + j * 2) % 4) * 0.025, zb + 0.02 + Math.min(0.19, d - 0.09), BOOKS[(seed + j) % BOOKS.length]); x += bw + 0.003; } };
        if (col.k === 'open') {
          solid(plinth, 0.9); doors(plinth, 0.9);
          niche(0.9, split, [1.3, 1.7]);
          books(0.9, a + 0.04, 4, ci + 1); books(1.7, a + 0.04, 3, ci + 3);
          b.cyl(0.05, 0.035, 1.3, 1.47, xm, zb + 0.09, C.ceramic, 6);
          if (cw > 0.4) b.boxMM(xm + 0.03, 0.9, zb + 0.025, x1 - 0.045, 1.08, zb + Math.min(0.2, d - 0.06), C.linen);
          top();
        } else if (col.k === 'drawers') {
          solid(plinth, split);
          for (let i = 0; i < 4; i++) { const ya = plinth + i * 0.255; front(ya, ya + 0.255); hPull(ya + 0.2); }
          doors(1.1, split, true); top();
        } else if (col.k === 'fridge') { // integrated fridge-freezer: freezer drawer, tall door, steel grille and pulls
          solid(plinth, split);
          b.boxMM(a + 0.05, 0.02, zf - 0.04, x1 - 0.05, 0.06, zf - 0.03, C.steel);
          front(plinth, 0.74); front(0.74, split);
          hPull(0.66, 0.2, C.steel); b.boxMM(a + 0.045, 0.95, zp, a + 0.06, 1.6, d / 2, C.steel);
          b.boxMM(xm - 0.07, 1.42, zp, xm + 0.07, 1.5, zp + 0.003, C.screen);
          top();
        } else if (col.k === 'louvre') { // ventilated cupboard (boiler, water heater)
          solid(plinth, split); front(plinth, split);
          for (let i = 0; i < 14; i++) b.boxOpen('k', a + 0.06, 0.3 + i * 0.11, zp, x1 - 0.06, 0.36 + i * 0.11, zp + 0.008, C.lacquer2);
          vPull(x1 - 0.03, 0.95, 1.2); top();
        } else if (col.k === 'laundry') { // machine under the worktop, lit niche, cupboards above
          solid(plinth, 0.88); front(plinth, 0.88, a, x1, C.lacquer);
          const drum = (r, z0, z1, c) => b.cylRot(r, z1 - z0, [xm, 0.43, (z0 + z1) / 2], [Math.PI / 2, 0, 0], c, 10);
          drum(0.2, zp, zp + 0.007, C.steel); drum(0.155, zp + 0.007, zp + 0.012, col.dryer ? '#3c4a55' : '#8fb8cc');
          b.boxOpen('k', a + 0.05, 0.74, zp, x1 - 0.05, 0.82, zp + 0.005, C.lacquer2);
          b.boxOpen('k', xm + 0.05, 0.755, zp + 0.005, x1 - 0.08, 0.805, zp + 0.008, C.screen);
          b.boxOpen('k', xm - 0.1, 0.762, zp + 0.005, xm - 0.064, 0.798, zp + 0.014, C.steel);
          b.boxOpen('k', a, 0.88, zb, x1, 0.92, d / 2, C.oak);
          niche(0.92, 1.45);
          if (col.dryer) for (let i = 0; i < 3; i++) b.boxOpen('kb', xm - 0.16, 0.92 + i * 0.05, -0.12, xm + 0.16, 0.965 + i * 0.05, 0.12, [C.sheet, C.sage, C.linen2][i]); // folded towels
          else { b.cyl(0.045, 0.045, 0.92, 1.12, xm - 0.12, -0.08, C.ceramic, 6); b.cyl(0.04, 0.04, 0.92, 1.08, xm, -0.08, C.sage, 6); }
          solid(1.45, h); doors(1.45, h, true);
        } else if (col.k === 'coats') { // bench with a drawer, hooks, two coats
          solid(plinth, 0.42); front(plinth, 0.42); hPull(0.35);
          b.boxMM(a, 0.42, zb, x1, 0.46, d / 2, C.oak);
          niche(0.46, split);
          b.boxMM(a + 0.02, 1.68, zb + 0.012, x1 - 0.02, 1.76, zb + 0.03, C.oak);
          for (let i = 0; i < 4; i++) { const x = a + cw * (0.2 + i * 0.2); b.boxMM(x - 0.008, 1.7, zb + 0.03, x + 0.008, 1.72, zb + 0.08, C.brass); }
          [[0.2, 0.8, C.blue], [0.6, 0.95, C.mustard]].forEach(([f, y, c]) => b.cbox(a + cw * f - 0.075, y, zb + 0.035, a + cw * f + 0.075, 1.69, zb + 0.13, c, 0.02));
          top();
        } else { solid(plinth, h); doors(plinth, split); doors(split, h, true); }
        x0 = x1;
      });
    },
  };
}

/** wall-hung WC on a half-height cistern wall with a shelf top and a flush plate */
export function wallToilet({ w = 0.9, h = 1.15 } = {}) {
  const d = 0.74, z0 = -d / 2 + 0.18;
  return {
    w, d, h, access: 0.45,
    build(b) {
      b.boxMM(-w / 2, 0, -d / 2, w / 2, h - 0.03, z0 - 0.01, C.stone);
      b.boxMM(-w / 2, h - 0.03, -d / 2, w / 2, h, z0, C.oak);
      b.boxMM(-0.12, 0.92, z0 - 0.01, 0.12, 1.07, z0 - 0.002, C.steel);
      b.boxMM(-0.1, 0.94, z0 - 0.002, 0.02, 1.05, z0 + 0.003, C.chrome); b.boxMM(0.03, 0.94, z0 - 0.002, 0.1, 1.05, z0 + 0.003, C.chrome);
      b.cbox(-0.17, 0.16, z0 - 0.01, 0.17, 0.39, z0 + 0.32, C.ceramic, 0.05);
      b.cyl(0.18, 0.13, 0.17, 0.386, 0, d / 2 - 0.19, C.ceramic, 12);
      b.cyl(0.185, 0.185, 0.386, 0.418, 0, d / 2 - 0.187, C.lacquer, 12); b.boxMM(-0.17, 0.39, z0 + 0.03, 0.17, 0.42, z0 + 0.3, C.lacquer);
    },
  };
}

/** wall-to-wall desk: oak top, drawer pedestal at one end, cupboard at the other */
export function builtInDesk({ w = 3, d = 0.55, h = 0.75 } = {}) {
  return {
    w, d, h,
    build(b) {
      const zf = d / 2 - 0.05;
      b.cbox(-w / 2, h - 0.035, -d / 2, w / 2, h, d / 2, C.oak, 0.006);
      for (const [xa, xb, n] of [[-w / 2, -w / 2 + 0.5, 3], [w / 2 - 0.8, w / 2, 1]]) {
        b.boxMM(xa, 0.08, -d / 2, xb, h - 0.035, zf, C.lacquer); b.boxMM(xa + 0.002, 0, -d / 2, xb - 0.002, 0.08, zf - 0.05, C.ink);
        const fh = (h - 0.115) / n, k = n === 1 ? 2 : 1, fw = (xb - xa) / k;
        for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
          const x = xa + j * fw, y = 0.08 + i * fh;
          b.boxMM(x + 0.002, y + 0.002, zf, x + fw - 0.002, y + fh - 0.002, zf + 0.018, C.lacquer);
          b.boxMM(x + fw / 2 - 0.08, y + fh - 0.05, zf + 0.018, x + fw / 2 + 0.08, y + fh - 0.038, zf + 0.034, C.brass);
        }
      }
      b.boxMM(-w / 2 + 0.5, h - 0.14, -d / 2, w / 2 - 0.8, h - 0.035, -d / 2 + 0.02, C.lacquer);
    },
  };
}
