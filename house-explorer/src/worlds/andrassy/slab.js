// Raised pavements, islands and lawns with a kerb: one builder for the avenue, the Oktogon and the körönd, so that their edges meet.
import { THREE, surface } from './kit.js';
export const KERB = { c: '#a29f97', s: 'concrete' }, KW = 0.17, LIP = 0.007;   // colour, width and rise of every kerb of the street
/** closes the open end of a round bar that comes from p and stops at e */
export const cap = (g, p, e, r, col, seg = 6) => { const d = [0, 1, 2].map((k) => e[k] - p[k]), L = Math.hypot(...d) || 1; g.tube(e, e.map((v, k) => v + (d[k] / L) * r * 0.6), r, 0.0005, col, seg); };
/** number of pieces that make an arc of radius r look round (it stays within 5 mm of the true circle) */
export const pieces = (r, a) => Math.max(2, Math.ceil(Math.abs(a) / (2 * Math.acos(1 - Math.min(0.5, 0.005 / r)))));
/**
 * Slab from an outline [[x, z, kerb?] ...], top at y; the kerb belongs to the edge that starts at the point. Kerb stones are mitred, the paving ends
 * where they begin. h = depth of the outer face, kw / kt = width / rise of the kerb, kc = its colour; skirt = also a face below the edges without a kerb; walk = false: not walked on.
 */
export function slab(q, P, y, col, { h = 0.2, tag = 'járda', kw = KW, kt = LIP, kc = KERB, skirt = false, walk = true } = {}) {
  q.frame(); const n = P.length, area = THREE.ShapeUtils.area(P.map((p) => new THREE.Vector2(p[0], p[1]))), s = area > 0 ? 1 : -1, t = y + kt, at = (i) => P[(i + n) % n];
  const nrm = (i) => { const a = at(i), b = at(i + 1), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(-(b[1] - a[1]) / L) * s, ((b[0] - a[0]) / L) * s]; };
  // inner corner: the two edges moved inwards by the width of their own kerb meet there; where a kerb ends on a straight line there are two points
  const inn = P.map((p, i) => { const A = nrm(i - 1), B = nrm(i), da = at(i - 1)[2] ? kw : 0, db = p[2] ? kw : 0, c = A[0] * B[0] + A[1] * B[1]; if (!da && !db) return [p, p]; if (c > 0.99 && da !== db) { const N = da ? A : B, e = [p[0] + N[0] * kw, p[1] + N[1] * kw]; return da ? [e, p] : [p, e]; } const u = da === db ? da / (1 + c) : (da - db * c) / (1 - c * c), v = da === db ? u : (db - da * c) / (1 - c * c), e = [p[0] + A[0] * u + B[0] * v, p[1] + A[1] * u + B[1] * v]; return [e, e]; });
  const V = []; for (const [a, b] of inn) { V.push(a); if (b !== a) V.push(b); }
  for (const f of THREE.ShapeUtils.triangulateShape(V.map((p) => new THREE.Vector2(p[0], p[1])), [])) { const [a, b, c] = f.map((i) => [V[i][0], y, V[i][1]]); (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]) > 0 ? q.tri(a, c, b, col) : q.tri(a, b, c, col); }
  const w = (e, Y) => [e[0], Y, e[1]], quad = (a, b, c, d, k = kc) => (s > 0 ? q.quad(b, a, d, c, k) : q.quad(a, b, c, d, k));
  for (let i = 0; i < n; i++) { const a = P[i], b = at(i + 1); if (!a[2]) { if (skirt) quad(w(a, y - h), w(b, y - h), w(b, y), w(a, y), col); continue; } const D = inn[i][1], C = inn[(i + 1) % n][0]; quad(w(a, t), w(b, t), w(C, t), w(D, t)); quad(w(a, y - h), w(b, y - h), w(b, t), w(a, t)); quad(w(C, y), w(D, y), w(D, t), w(C, t)); if (!at(i - 1)[2]) quad(w(D, y), w(a, y), w(a, t), w(D, t)); if (!b[2]) quad(w(b, y), w(C, y), w(C, t), w(b, t)); }
  if (!walk) return; const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]);
  surface(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), y, tag, (x, z) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; });
}
