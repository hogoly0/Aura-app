// Lawn mask for the grass: a 10 cm grid over the plot, 1 where grass may grow (house, paving, pool deck,
// hedges, beds, planters and stepping stones are cut out). The grass itself is the foliage kit's
// grassField (engine/foliage.js), planted once from this mask.
import * as THREE from '../../vendor/three.module.js';

/** lawn mask: 1 = grass may grow. box = [x0, z0, x1, z1], res in metres */
export function buildLawnMask({ rects = [], polys = [], box, res = 0.1 }) {
  const [x0, z0, x1, z1] = box;
  const W = Math.ceil((x1 - x0) / res), H = Math.ceil((z1 - z0) / res);
  const data = new Uint8Array(W * H).fill(255);
  const cut = (rx0, rz0, rx1, rz1, test) => {
    const i0 = Math.max(0, Math.floor((rx0 - x0) / res)), i1 = Math.min(W - 1, Math.ceil((rx1 - x0) / res));
    const j0 = Math.max(0, Math.floor((rz0 - z0) / res)), j1 = Math.min(H - 1, Math.ceil((rz1 - z0) / res));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = x0 + (i + 0.5) * res, z = z0 + (j + 0.5) * res;
      if (!test || test(x, z)) data[j * W + i] = 0;
    }
  };
  for (const [a, b, c, d] of rects) cut(a, b, c, d);
  for (const P of polys) {
    const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]);
    cut(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), (x, z) => {
      let inside = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [xi, zi] = P[i], [xj, zj] = P[j];
        if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
      }
      return inside;
    });
  }
  const t = new THREE.DataTexture(data, W, H, THREE.RedFormat, THREE.UnsignedByteType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}
