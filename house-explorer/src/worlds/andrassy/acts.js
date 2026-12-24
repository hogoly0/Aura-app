// Things to do in the rooms: a hit box or an object that answers to E / tap, seats, light switches, small sounds. main.js runs ACTS.step every frame.
import { THREE, interactive } from './kit.js';
import { B, ROOMS } from './house.js';
export const ACTS = { ticks: [], seat: null, light: {}, relight: null, shadows: null, extra: {}, heardOnce: false,
  step(dt, el, eye) { for (const f of this.ticks) f(dt, el, eye); for (const [id, q] of Object.entries(this.light)) if (q.k !== q.to) { q.k = Math.abs(q.to - q.k) < 0.01 ? q.to : q.k + (q.to - q.k) * Math.min(1, dt * 6); this.relight?.(id); } } };
/** every frame: fn(dt, elapsed, eye position); check the distance to the eye first and return early when nobody is near */
export const every = (fn) => { ACTS.ticks.push(fn); return fn; };
/**
 * act({ id, name, lvl, at: [x, y, z], size: [w, h, d], rot, verb, on }): invisible box that answers to E / tap within 2.8 m.
 * verb = text or function (d) => text, on(d) = what happens; d.on is a free flag. object = a loose() group instead of the box (with its own meshes; children turn with it).
 */
export function act({ id, name, lvl, at: [x, y, z], size = [0.4, 0.4, 0.4], rot = 0, verb, on, object = null }) {
  const o = object || new THREE.Group(); if (!object) o.position.set(x, y, z); if (!object) o.rotation.y = rot;
  if (size) { const h = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ visible: false })); if (object) h.position.set(x, y, z); o.add(h); }
  B[lvl].objects.push(o); const d = { id, name, kind: 'act', lvl, object: o, open: 0, target: 0, on: false, set() {}, get verb() { return typeof verb === 'function' ? verb(d) : verb; }, toggle() { ACTS.heardOnce = true; on(d); } }; interactive.push(d); return d;
}
/** seat({ …act, eye: [x, y, z], yaw, pitch }): the camera sits down there; a step, or E, gets up again at the old place. eye = world coordinates of the eye (seat height + 0.75) */
export const seat = ({ eye, yaw, pitch = 0, verb = 'leülök', after, ...o }) => act({ ...o, verb, on: (d) => { ACTS.seat = { eye, yaw, pitch, d }; after?.(d); } });
/** lamps of a room: k = 0 off … 1 as designed … 1.6; c = colour that replaces the lamps' own, or null */
export function roomLight(id, k, c) { const q = (ACTS.light[id] ??= { k: 1, to: 1, c: null }); q.to = k; if (c !== undefined) { q.c = c; q.k += 0.011; } }
export const lightOf = (id) => ACTS.light[id]?.to ?? 1;
/** wall switch (hit box only; draw the plate with the furniture) */
export const lightSwitch = ({ room, ...o }) => act({ name: 'villanykapcsoló', size: [0.16, 0.2, 0.12], ...o, id: o.id || `kapcs-${room}`, lvl: ROOMS.find((r) => r.id === room).lvl, verb: () => (lightOf(room) > 0.3 ? 'leoltom' : 'felkapcsolom'), on: () => { roomLight(room, lightOf(room) > 0.3 ? 0.06 : 1); sfx.click(); } });
for (const k of ['pointerdown', 'keydown']) globalThis.document?.addEventListener(k, () => { ACTS.heardOnce = true; }, { once: true }); // running sounds wait for the first tap or key
/** one more lamp for a room with fewer than four (a fire, a candle): p = world point, c = colour, k = strength; null takes it away */
export function extraLamp(room, p, c = '#ff9a4a', k = 1.6) { ACTS.extra[room] = p ? { p, c, k } : null; ACTS.relight?.(room); }
let A = null, out = null; /** one audio context for all small sounds; first use is always a tap or a key, so the browser allows it */
export function audio() { if (!A) { const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return null; A = new C(); out = A.createGain(); out.gain.value = 0.5; out.connect(A.destination); } if (A.state === 'suspended') A.resume(); return { A, out }; }
const noise = (dur, f, g, type = 'bandpass') => { const q = audio(); if (!q) return; const n = q.A.createBufferSource(), b = q.A.createBuffer(1, Math.ceil(q.A.sampleRate * dur), q.A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; const F = q.A.createBiquadFilter(), G = q.A.createGain(); F.type = type; F.frequency.value = f; G.gain.value = g; n.buffer = b; n.connect(F).connect(G).connect(q.out); n.start(); };
const tone = (f, dur = 0.4, g = 0.2, type = 'sine', delay = 0) => { const q = audio(); if (!q) return; const t = q.A.currentTime + delay, o = q.A.createOscillator(), G = q.A.createGain(); o.type = type; o.frequency.value = f; G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(g, t + 0.008); G.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(G).connect(q.out); o.start(t); o.stop(t + dur + 0.05); };
export const sfx = { tone, noise, click: () => noise(0.03, 2600, 0.5), clink: () => { tone(2350, 0.5, 0.12); tone(3520, 0.35, 0.06); }, pour: () => noise(1.4, 900, 0.18), pop: () => { noise(0.09, 700, 0.9, 'lowpass'); tone(180, 0.1, 0.3); }, splash: () => noise(0.5, 1400, 0.4, 'lowpass') };
