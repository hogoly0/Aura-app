// The Christmas tree of the living room: a dense spruce. firPlan() is the skeleton, shared by the needles (here, browser
// only) and by the ornaments (furnish.js), so every ball hangs from the tip of a real branch.
import { THREE, adapt } from './kit.js';
import { patchSurfaceMaterial, mulberry } from '../../engine/parts.js';
export const FIR = { y0: 0.4, y1: 2.68, r: 0.88 };
/** branches: { a, y, len, rise (tip height relative to y), tip: [x, y, z] } */
export function firPlan(seed = 5) {
  const R = mulberry(seed), out = [], n = 25;
  for (let i = 0; i < n; i++) { const t = i / (n - 1), y = FIR.y0 + (FIR.y1 - 0.12 - FIR.y0) * t ** 0.94, r = FIR.r * (1 - t) ** 0.88 + 0.07, m = Math.round(5 + 10 * (1 - t) ** 0.8);
    for (let j = 0; j < m; j++) { const a = ((j + (i % 2) * 0.5 + 0.35 * (R() - 0.5)) / m) * Math.PI * 2 + i * 0.7, len = r * (0.88 + 0.2 * R()), rise = len * (-0.2 + 0.75 * t) + 0.03 * (R() - 0.5); out.push({ a, y, len, rise, t, tip: [Math.cos(a) * len, y + rise, Math.sin(a) * len] }); } }
  return out;
}
function twigTexture() { // one flat spray: stem, alternating side twigs, needles all along
  const w = 512, h = 256, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), R = mulberry(11); x.lineCap = 'round';
  const needles = (x0, y0, x1, y1, len) => { const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0), n = Math.round(L / 1.9); for (let i = 0; i < n; i++) { const t = i / n, px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t; for (const s of [-1, 1]) { const b = a + s * (0.62 + 0.35 * R()), l = len * (0.75 + 0.4 * R()) * (1 - 0.35 * t), k = R(), g = 78 + 62 * k * (0.6 + 0.6 * t); x.strokeStyle = `rgb(${Math.round(g * 0.5)},${Math.round(g)},${Math.round(g * 0.6)})`; x.lineWidth = 2.3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); x.stroke(); } } };
  const stem = (x0, y0, x1, y1, k) => { x.strokeStyle = '#6b4a30'; x.lineWidth = k; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); };
  for (let i = 0; i < 13; i++) { const t = 0.04 + 0.82 * (i / 13), s = i % 2 ? 1 : -1, l = 128 * Math.min(1, t * 3.2 + 0.35) * (1.06 - t) + 14, a = 0.72, px = 6 + t * 480, qx = Math.min(500, px + Math.cos(a) * l), qy = 128 + s * Math.sin(a) * l * 1.18; stem(px, 128, qx, qy, 3); needles(px, 128, qx, qy, 21); }
  stem(4, 128, 492, 128, 5); needles(10, 128, 496, 128, 22);
  const d = x.getImageData(0, 0, w, h), p = d.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3] < 200) { const k = p[i + 3] / 255; p[i] = p[i] * k + 34 * (1 - k); p[i + 1] = p[i + 1] * k + 78 * (1 - k); p[i + 2] = p[i + 2] * k + 44 * (1 - k); } // green under the transparent texels: no dark rims
  const t = new THREE.DataTexture(new Uint8Array(p.buffer), w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/** needles + trunk, standing at [x, y, z] */
export function indoorTree([x, y, z]) {
  const pos = [], nor = [], uv = [], col = [], R = mulberry(23), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  // a spray: from p along dir, bending down (or up) at the end; roll turns it about its own axis
  const spray = (p, dir, L, w, bend, roll, dark, tone) => { const D = dir.clone().normalize(), S = new THREE.Vector3().crossVectors(D, up).normalize().applyAxisAngle(D, roll), N = new THREE.Vector3().crossVectors(S, D), P = [0, 0.5, 1].map((t) => p.clone().addScaledVector(D, L * t).add(new THREE.Vector3(0, bend * L * t * t, 0))), pt = (i, s) => { v.copy(P[i]).addScaledVector(S, (s * w) / 2).addScaledVector(N, -0.05 * w * Math.abs(s)); pos.push(v.x, v.y, v.z); const q = new THREE.Vector3(v.x, 0.25 + 0.25 * i, v.z).normalize(); q.x *= 0.85; q.y += 0.25; q.normalize(); nor.push(q.x, q.y, q.z); uv.push(i / 2, s * 0.5 + 0.5); const k = (dark + (1 - dark) * (i / 2)) * tone; col.push(k, k, k * 0.98); };
    for (let i = 0; i < 2; i++) for (const [a, s] of [[i, -1], [i + 1, -1], [i + 1, 1], [i, -1], [i + 1, 1], [i, 1]]) pt(a, s); };
  for (const b of firPlan()) { const d = new THREE.Vector3(Math.cos(b.a), b.rise / b.len, Math.sin(b.a)), L = Math.hypot(b.len, b.rise), w = 0.3 * b.len + 0.17, tone = 0.8 + 0.4 * R(), o = new THREE.Vector3(0, b.y, 0);
    spray(o.clone().addScaledVector(d, 0.04), d, L, w * 1.25, -0.03, (R() - 0.5) * 0.4, 0.3, tone); // the branch
    if (b.len > 0.16) { const s = new THREE.Vector3(-d.z, 0, d.x); for (const q of [-1, 1]) spray(o.clone().addScaledVector(d, b.len * 0.42), d.clone().addScaledVector(s, q * 0.55), L * 0.56, w * 0.85, -0.12, q * 0.5 + (R() - 0.5) * 0.4, 0.5, tone * (0.9 + 0.2 * R())); // side sprays
      spray(o.clone().addScaledVector(d, b.len * 0.5).add(new THREE.Vector3(0, 0.03, 0)), d.clone().add(new THREE.Vector3(0, 0.35, 0)), L * 0.48, w * 0.8, -0.2, R() * 0.8 - 0.4, 0.55, tone * 1.05); // upright one on top
      spray(o.clone().addScaledVector(d, b.len * 0.45), d.clone().add(new THREE.Vector3(0, -0.4, 0)), L * 0.5, w * 0.8, -0.1, 1.2 + R() * 0.6, 0.35, tone * 0.8); } } // hanging one below
  for (let i = 0; i < 5; i++) spray(new THREE.Vector3(0, FIR.y1 - 0.2, 0), new THREE.Vector3(Math.cos(i * 1.26) * 0.28, 1, Math.sin(i * 1.26) * 0.28), 0.3, 0.16, 0, i, 0.8, 1); // leader
  const g = new THREE.BufferGeometry(), n = pos.length / 3; for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setAttribute('surf', new THREE.Float32BufferAttribute(new Float32Array(n), 1));
  const m = patchSurfaceMaterial(new THREE.MeshStandardMaterial({ map: twigTexture(), alphaTest: 0.38, side: THREE.DoubleSide, vertexColors: true, roughness: 0.75 })), base = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;')); base.call(m, s, r); }; m.customProgramCacheKey = () => 'christmas-tree';
  adapt(m, 'fir'); const root = new THREE.Group(), o = new THREE.Mesh(g, m); root.name = 'karácsonyfa'; root.add(o); root.position.set(x, y, z); return root;
}
