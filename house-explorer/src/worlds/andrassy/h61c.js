// No. 61.: helpers for everything that moves, sounds or is painted while one looks at it.
import { THREE, M, PANE, PartBuilder, adapt as _a, loose, poster, at, Y } from './kit.js';
import { patchSurfaceMaterial } from '../../engine/parts.js';
import { ROOMS, B, roomById } from './house.js';
import { put, mk, F } from './place.js';
import { act, every, lightSwitch, lightOf, ACTS, sfx, audio } from './acts.js';
export { act, every, lightOf, ACTS, sfx, audio, put, mk };
const PI = Math.PI, HALF = PI / 2;
export const DOM = typeof document !== 'undefined', nothing = (w, d, h, x) => mk(w, d, h, () => {}, x);
export const spots = [];
/** real plant (foliage library) with its collision; y = height above the floor, solid = false when it stands on something */
export function plant(room, sp, x, z, h, r, { y = 0, seed = 1, pot = 'terracotta', fill = 'pebbles', solid = true, rot, params = {}, pw = 0.42 } = {}) {
  spots.push({ sp, x, y: roomById[room].y0 + y, z, h, r, rot, seed, near: true, params: pot ? { pot, fill, ...params } : params }); if (solid) put(room, `${sp}${x}|${z}`, nothing(pw, pw, 0.6), x, z, 0, { y });
}
/** loose group from a PartBuilder function (props' vocabulary), hung into the storey */
export function mover(lvl, fn, x, y, z, rot = 0, parent = null) { const g = loose((b) => { const s = mk(1, 1, 1, fn); b.place(s, 0, 0, 0); }); g.position.set(x, y, z); g.rotation.y = rot; if (parent) parent.add(g); else B[lvl].objects.push(g); return g; }
/** lamp glass that goes dark with the room's switch; fn(b) in world coordinates */
export function bulbs(room, fn, x = 0, z = 0, rot = 0) { const r = roomById[room], g = mover(r.lvl, fn, x, r.y0, z, rot), off = g.clone(); off.traverse((m) => { if (m.isMesh) m.material = M.soft; }); B[r.lvl].objects.push(off); off.visible = false; GLOW.push([room, g, off]); return g; }
const GLOW = [];
/** switch plate and hit box; T: side of the wall N S W E, along, height 1.12 */
export function wallSwitch(room, side, along, { id, y = 1.12, c = '#efe8d8' } = {}) {
  const r = roomById[room], [x0, z0, x1, z1] = r.r, T = side === 'N' ? at(along, r.y0, z0, 0) : side === 'S' ? at(along, r.y0, z1, PI) : side === 'W' ? at(x0, r.y0, along, HALF) : at(x1, r.y0, along, -HALF), g = F[r.lvl].to().frame(T); g.box(-0.045, y - 0.045, 0, 0.045, y + 0.045, 0.008, { c, s: 'chrome' }, 'k'); g.tube([0, y, 0.008], [0, y, 0.02], 0.02, 0.018, { c, s: 'chrome' }, 12); g.tube([0, y + 0.002, 0.018], [0, y + 0.012, 0.036], 0.005, 0.006, { c: '#b8935a', s: 'metal' }, 6);
  return lightSwitch({ room, id, at: [T.x + 0.03 * T.s, T.y + y, T.z + 0.03 * T.c], rot: Math.atan2(T.s, T.c) });
}
/** daylight in the rooms with big windows: strong by day, weak at dusk, gone at night, and it stays when the lamps are off */
let mode = -1; const DAY = (v) => (v < 0.1 ? 1 : v < 0.9 ? 0.42 : 0);
export function lightTick() {
  const n = PANE.uNight.value; for (const r of ROOMS) { if (r.home !== 'h61' || !r.day) continue; const k = ACTS.light[r.id]?.k ?? 1, c = ACTS.light[r.id]?.c, w = c ? 0 : DAY(n), key = `${n}|${k}`; if (r.dayKey === key) continue; r.dayKey = key; r.base ??= r.lamps.length; r.lamps.length = r.base; for (const [x, h, z, s, col] of r.day) r.lamps.push([x, h, z, (s * w) / Math.max(k, 0.05), col]); ACTS.relight?.(r.id); } mode = n; void mode;
  for (const [room, g, off] of GLOW) { const v = lightOf(room) > 0.3 && !ACTS.light[room]?.c; if (g.visible !== v) { g.visible = v; off.visible = !v; } }
}
// ------------------------------------------------------------------ canvases that change
let picMat = null;
export function canvasMesh(w, h, px, draw, { geo = null, rough = 0.6 } = {}) {
  const G = geo || new THREE.PlaneGeometry(w, h), n = G.attributes.position.count; G.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); G.setAttribute('surf', new THREE.BufferAttribute(new Float32Array(n), 1)); if (!DOM) { const m = new THREE.Mesh(G, new THREE.MeshBasicMaterial()); m.userData = { paint() {} }; return m; }
  const cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round((px * h) / w); const c = cv.getContext('2d', { willReadFrequently: true }), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; draw?.(c, cv.width, cv.height);
  void picMat; const m = new THREE.Mesh(G, _a(patchSurfaceMaterial(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: rough })), 'pic')); m.receiveShadow = true; m.userData = { c, W: cv.width, H: cv.height, paint(fn) { fn(c, cv.width, cv.height); t.needsUpdate = true; } }; return m;
}
// ------------------------------------------------------------------ steam: soft puffs that rise and face the eye
let puffMat = null; const puffTex = () => { const n = 32, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const x = (i % n) / (n - 1) * 2 - 1, y = Math.floor(i / n) / (n - 1) * 2 - 1, k = Math.max(0, 1 - Math.hypot(x, y)); d.set([255, 255, 255, 255 * k * k], i * 4); } const t = new THREE.DataTexture(d, n, n); t.needsUpdate = true; t.magFilter = t.minFilter = THREE.LinearFilter; return t; };
export function steam(lvl, x, y, z, { n = 9, h = 0.7, r = 0.09, a = 0.3, spread = 0.03 } = {}) {
  puffMat ||= puffTex(); const g = new THREE.Group(), P = []; g.position.set(x, y, z); for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: puffMat, color: '#f1efe9', transparent: true, depthWrite: false, opacity: 0 })); m.raycast = () => {}; m.renderOrder = 4; g.add(m); P.push(m); } B[lvl].objects.push(g); g.visible = false; let k = 0;
  const S = { on: false, tick(dt, el, eye) { k += ((S.on ? 1 : 0) - k) * Math.min(1, dt * 1.2); g.visible = k > 0.02; if (!g.visible) return; P.forEach((m, i) => { const t = (el * 0.32 + i / n) % 1, w = i * 2.4; m.position.set(Math.sin(w + t * 3) * (spread + t * r), t * h, Math.cos(w + t * 2.4) * (spread + t * r)); m.scale.setScalar(r * (0.7 + 2.2 * t)); m.material.opacity = k * a * Math.sin(PI * Math.min(1, t * 1.05)) * (1 - t * 0.5); m.lookAt(eye); }); } }; return S;
}
// ------------------------------------------------------------------ sounds that last and fade with the distance
export function source([x, y, z], R, make, vol = 1) {
  let g = null, s = null; const S = { on: false, tick(dt, el, eye) { const d = Math.hypot(eye.x - x, (eye.y - y) * 1.5, eye.z - z), k = S.on ? Math.max(0, 1 - d / R) ** 2 * vol : 0; if (k > 0 && !g) { const q = audio(); if (!q) return; g = q.A.createGain(); g.gain.value = 0; g.connect(q.out); s = make(q.A, g); } if (g) { g.gain.setTargetAtTime(k, g.context.currentTime, 0.12); s?.(g.context, k); if (!S.on && g.gain.value < 0.002) { s?.stop?.(); g.disconnect(); g = null; s = null; } } } }; return S;
}
let NB = null; const noiseBuf = (A) => { if (!NB) { NB = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return NB; };
/** steady noise through filters [[type, freq, q]], optional trembling [rate, depth] */
export const hiss = (filters, trem) => (A, out) => { const n = A.createBufferSource(); n.buffer = noiseBuf(A); n.loop = true; let c = n; for (const [t, f, q] of filters) { const F0 = A.createBiquadFilter(); F0.type = t; F0.frequency.value = f; F0.Q.value = q || 0.7; c.connect(F0); c = F0; } let o = null; if (trem) { const G = A.createGain(), L = A.createGain(); o = A.createOscillator(); G.gain.value = 1 - trem[1]; L.gain.value = trem[1]; o.frequency.value = trem[0]; o.connect(L).connect(G.gain); c.connect(G); c = G; o.start(); } c.connect(out); n.start(); const s = () => {}; s.stop = () => { n.stop(); o?.stop(); }; return s; };
/** a band that plays on: song = { bpm, beats, chords: [[bass, [notes]] per bar], lead: [[beat, note, length]] } in midi numbers */
export const band = (get) => (A, out) => {
  let i = 0, t0 = A.currentTime + 0.12, cur = null; const hz = (m) => 440 * 2 ** ((m - 69) / 12), note = (t, m, dur, g, type, cut) => { const o = A.createOscillator(), G = A.createGain(), L = A.createBiquadFilter(); o.type = type; o.frequency.value = hz(m); L.type = 'lowpass'; L.frequency.value = cut; G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(g, t + 0.012); G.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(L).connect(G).connect(out); o.start(t); o.stop(t + dur + 0.05); }, brush = (t, g) => { const n = A.createBufferSource(), H = A.createBiquadFilter(), G = A.createGain(); n.buffer = noiseBuf(A); H.type = 'highpass'; H.frequency.value = 5200; G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(0.0006, t + 0.11); n.connect(H).connect(G).connect(out); n.start(t, Math.random()); n.stop(t + 0.13); };
  return (_, k) => { const s = get(); if (s !== cur) { cur = s; i = 0; t0 = A.currentTime + 0.15; } if (k <= 0) return; const spb = 60 / s.bpm; if (t0 + i * spb < A.currentTime - 0.5) { t0 = A.currentTime + 0.05 - i * spb; }
    while (t0 + i * spb < A.currentTime + 0.35) { const t = t0 + i * spb, bar = Math.floor(i / s.beats), bt = i % s.beats, [root, ch] = s.chords[bar % s.chords.length]; if (!bt || (s.beats === 4 && bt === 2)) note(t, root + (bt ? 7 : 0), spb * 1.6, 0.34, 'triangle', 420); if (s.beats === 3 ? bt : bt % 2 || s.pad) for (const n of ch) note(t + (s.beats === 4 ? spb * 0.02 : 0), n, spb * (s.pad || 0.8), 0.055, 'triangle', 1500); brush(t, bt % 2 ? 0.05 : 0.025); if (s.beats === 4) brush(t + spb * 0.64, 0.02); const L = s.chords.length * s.beats; for (const [b, n, d] of s.lead) if (b >= i % L && b < (i % L) + 1) note(t + (b % 1) * spb, n, d * spb * 1.15, 0.13, s.voice || 'sine', 2600); i++; } };
};
/** things to be done each frame while somebody is within R of (x, z) */
export const near = (x, z, R, fn) => every((dt, el, eye) => { if (Math.hypot(eye.x - x, eye.z - z) < R) fn(dt, el, eye); });
/** contents for the picture atlas on a flat thing */
export const label = (room, x, y, z, rot, w, h, px, draw, key, tilt = 0) => poster(at(x, Y[roomById[room].lvl], z, rot), 0, y, 0, w, h, px, draw, { key, tilt });
void PartBuilder;
