// The avenue itself: carriageways, kerbs, lawns, pavements and everything that stands on them.
import { Batch, GAPS, OPP, ROAD, block, surface } from './kit.js';
export const spots = [];
export function buildStreet() {
  const b = new Batch('utca'), q = b.to(), m = (c, k) => ({ c, s: 'plain', m: k }), Z = (a, e, y, c, x0 = -190, x1 = 260) => { q.quad([x0, y, e], [x1, y, e], [x1, y, a], [x0, y, a], c); surface(x0, a, x1, e, y, 'utca'); };
  for (const [a, e, y, c] of [[0, 5.3, 0, m('#a7a49d', 'slabs')], [5.3, 9.1, ROAD, m('#6f6e6b', 'asphalt')], [9.1, 11.3, ROAD, m('#7d7b78', 'setts')], [11.3, 14.9, 0.02, m('#5f7d3a', 'lawn')], [14.9, 30.3, ROAD, m('#4b4b4c', 'asphalt')], [30.3, 33.9, 0.02, m('#5f7d3a', 'lawn')], [33.9, 36.1, ROAD, m('#7d7b78', 'setts')], [36.1, 39.9, ROAD, m('#6f6e6b', 'asphalt')], [39.9, OPP, 0, m('#b0ada6', 'granite')]]) Z(a, e, y, c);
  block(-190, 0, OPP, 260, 9, OPP + 1, 'haz'); block(-190, 0, -1, -12.6, 9, 0, 'haz'); block(12.6, 0, -1, 260, 9, 0, 'haz');
  for (let x = -89; x < 172; x += 8) if (!GAPS.some(([a, e]) => x > a - 2 && x < e + 2)) for (const z of [13.1, 32.1]) spots.push({ sp: 'shadeTree', x, y: 0, z, h: 9.5 + 1.5 * Math.sin(x * 3 + z), r: 4, seed: 1, params: { form: 1 } });
  return [b];
}
