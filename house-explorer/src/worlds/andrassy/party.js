// The party: LED floor and wall, coloured room lamps, mirror ball, a small house beat made with WebAudio. Colours glide, nothing flashes.
import { THREE, LIGHT, setRoom, Y } from './kit.js';
const BPM = 118, q = { p: [], a: [] }, U = { uT: { value: 0 }, uB: { value: 0 }, uP: { value: 0 }, uG: { value: 0 }, uW: { value: new THREE.Vector4(0, 0, 0, 0) } }; // uW = colour of the lamps under water, w = how much of it
/** luminous sheet: a b c d counter-clockwise from the visible side; kind 0 floor tiles, 1 equaliser wall, 2 light strip, 3 pool water; nu, nv = cells */
export function led(a, b, c, d, kind, nu, nv) { for (const [p, u, v] of [[a, 0, 0], [b, nu, 0], [c, nu, nv], [a, 0, 0], [c, nu, nv], [d, 0, nv]]) { q.p.push(...p); q.a.push(u, v, kind, nv); } }
export const BALL = [-6.1, Y[3] + 2.45, -8.4], BALL2 = [28.2, 9.35, -7.25];
const col = new THREE.Color(), HUES = [0.86, 0.6, 0.93, 0.7];
export const party = {
  on: false, beat: 0, k: 0, rooms: {}, sound: null,
  mesh() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('aLed', new THREE.Float32BufferAttribute(q.a, 4)); const m = new THREE.MeshBasicMaterial({ color: '#fff' });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aLed; varying vec4 vLed;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLed = aLed;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vLed; uniform float uT, uB, uP, uG; uniform vec4 uW;
float lh(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
vec3 lp(float h) { h = fract(h); vec3 a = vec3(1.0, 0.08, 0.5), b = vec3(0.12, 0.2, 1.0), c = vec3(0.05, 0.8, 1.0), d = vec3(0.6, 0.12, 1.0); h *= 4.0; return h < 1.0 ? mix(a, d, h) : h < 2.0 ? mix(d, b, h - 1.0) : h < 3.0 ? mix(b, c, h - 2.0) : mix(c, a, h - 3.0); }`)
        .replace('#include <color_fragment>', `vec2 c = floor(vLed.xy), f = fract(vLed.xy); vec3 L; float pulse = 0.85 + 0.15 * cos(uB * 6.28319);
if (vLed.z < 0.5) { float w = fwidth(vLed.x) + 0.01, e = smoothstep(0.02, 0.05 + w, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y))), t = uB * 0.25, a = lh(c + floor(t)), b = lh(c + floor(t) + 1.0), h = mix(a, b, smoothstep(0.6, 1.0, fract(t))); L = mix(vec3(0.02, 0.021, 0.025), lp(h * 0.6 + uT * 0.03) * (0.12 + 0.75 * h * h) * pulse * (1.25 - length(f - 0.5)), uP) * mix(0.25, 1.0, e); }
else if (vLed.z < 1.5) { vec2 g = smoothstep(0.08, 0.16, f) * smoothstep(0.92, 0.84, f); float n = 0.5 + 0.5 * sin(c.x * 0.9 + uT * 1.7) * sin(c.x * 0.37 - uT * 1.1), hgt = (0.18 + 0.55 * n + 0.12 * cos(uB * 6.28319 + c.x)) * vLed.w; L = mix(vec3(0.012, 0.013, 0.018), lp(c.y / vLed.w * 0.6 + uT * 0.02) * mix(0.05, 1.0, step(c.y, hgt)), uP) * g.x * g.y; }
else if (vLed.z > 2.5) { vec2 p = vLed.xy * 1.6; float s = 0.0; for (int i = 0; i < 3; i++) { p += vec2(sin(p.y * 1.3 + uT * 0.7 + float(i)), cos(p.x * 1.1 - uT * 0.6)) * 0.55; s += pow(1.0 - abs(sin(p.x + p.y * 0.6)), 6.0); } float ed = min(min(vLed.x, 6.24 - vLed.x), min(vLed.y, 2.24 - vLed.y)); L = (mix(vec3(0.012, 0.17, 0.22), vec3(0.03, 0.42, 0.47), smoothstep(0.9, 0.0, ed)) + vec3(0.12, 0.42, 0.42) * s * 0.3) * (0.55 + 0.35 * uG); L = mix(L, uW.rgb * dot(L, vec3(0.8)), uW.w); }
else L = mix(vec3(1.0, 0.72, 0.42) * uG, lp(vLed.x * 0.05 + uT * 0.04) * 1.5, uP);
diffuseColor.rgb = L;`); };
    m.customProgramCacheKey = () => 'party-led'; const o = new THREE.Mesh(g, m); o.name = 'led'; o.raycast = () => {}; return o;
  },
  water: U.uW.value,
  time(t) { this.t = t; this.on = t === 'night' || !!this.sound; U.uG.value = t === 'day' ? 0.35 : t === 'gold' ? 0.8 : 1.1; },
  get verb() { return this.sound ? 'zene leállítása' : 'zene indítása'; },
  toggle() { if (this.sound) { this.sound.stop(); this.sound = null; this.on = this.t === 'night'; } else { this.sound = music(); this.on = true; } },
  update(dt, el, p) {
    this.k += ((this.on ? 1 : 0) - this.k) * Math.min(1, dt * 2.5); if (this.k < 0.002) this.k = 0; const b = this.sound?.beat() ?? (el * BPM) / 60; this.beat = b; U.uT.value = LIGHT.uClock.value = el; U.uB.value = b % 4096; U.uP.value = this.k;
    const home = p.x > 12.6 ? 'vsal' : 'c3party', room = this.rooms[home]; LIGHT.uDisco.value.set(...(home === 'vsal' ? BALL2 : BALL), this.k * (home === 'vsal' ? 7 : 5)); if (this.sound) this.sound.at(p);
    if (!room) return; LIGHT.uDiscoR.value = room.i; if (!this.k && !this.was) return; this.was = this.k; for (const { i, r, q: Q } of Object.values(this.rooms)) { const k = this.k, soft = r.id === 'vsal' ? 0.7 : 1, dim = this.dims?.[r.id]?.k ?? 1; // dim = the wall switch
    const rows = [[r.r[0], r.y0 - 0.02, r.r[1]], [r.r[2], r.y1 + 0.02, r.r[3]], [Q.amb * 1.05, Q.amb, Q.amb * (0.92 + 0.3 * k)]]; for (let n = 0; n < 4; n++) { const l = r.lamps[n], s = l[3] * Q.room; col.set(l[4]); const R = [col.r * s, col.g * s, col.b * s], pu = 0.88 + 0.12 * Math.cos(b * Math.PI + n); col.setHSL((HUES[n] + 0.09 * Math.sin(el * 0.35 + n * 1.7)) % 1, 0.85, 0.55); const m = (n === 0 ? 0.55 : 0.85) * soft, lum = r.id === 'vsal' ? l[3] / 6 : 1; rows.push([l[0], r.y0 + l[1], l[2]], [col.r, col.g, col.b].map((v, c) => R[c] * (1 - m * k) * dim + v * 2.9 * m * pu * k * lum * (0.35 + 0.65 * Math.min(1, dim)))); }
    setRoom(i, rows); this.dim?.(i, dim); }
  },
};
/** kick, clap, hats, bass and soft chords, written ahead in slices of a sixteenth; loud inside, muffled on the terrace, silent in the street */
function music() {
  const A = new (window.AudioContext || window.webkitAudioContext)(), out = A.createGain(), lp = A.createBiquadFilter(), cp = A.createDynamicsCompressor(); lp.type = 'lowpass'; lp.frequency.value = 9000; out.gain.value = 0; out.connect(lp).connect(cp).connect(A.destination); A.resume?.();
  const S = 60 / BPM / 4, t0 = A.currentTime + 0.08, noise = A.createBuffer(1, A.sampleRate * 0.3, A.sampleRate); { const d = noise.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; } }
  const env = (t, v, d, at = 0.003) => { const g = A.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + d); g.connect(out); return g; }, osc = (type, f, t, v, d, at) => { const o = A.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(env(t, v, d, at)); o.start(t); o.stop(t + d + 0.02); return o; }, hiss = (t, v, d, f) => { const n = A.createBufferSource(), h = A.createBiquadFilter(); n.buffer = noise; h.type = 'highpass'; h.frequency.value = f; n.connect(h).connect(env(t, v, d)); n.start(t); n.stop(t + d); };
  const hz = (n) => 440 * 2 ** ((n - 69) / 12), CH = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 65]], BASS = [33, 29, 36, 31]; let n = 0;
  const id = setInterval(() => { while (t0 + n * S < A.currentTime + 0.35) { const t = Math.max(t0 + n * S, A.currentTime), s = n % 16, bar = Math.floor(n / 16), c = bar % 4; if (s % 4 === 0) { const o = osc('sine', 130, t, 0.85, 0.3); o.frequency.exponentialRampToValueAtTime(43, t + 0.11); } if (s === 4 || s === 12) hiss(t, 0.22, 0.16, 1400); if (s % 4 === 2) hiss(t, 0.13, 0.07, 7000); else if (bar % 8 > 3) hiss(t, 0.035, 0.03, 8500); if ([2, 3, 6, 10, 11, 14].includes(s)) osc('triangle', hz(BASS[c] + (s === 11 ? 12 : 0)), t, 0.34, 0.19); if (bar % 8 > 1 && [0, 3, 6, 11].includes(s)) for (const m of CH[c]) osc('sawtooth', hz(m), t, 0.028, 0.24, 0.012); n++; } }, 90);
  return { beat: () => Math.max(0, (A.currentTime - t0) / S / 4), stop() { clearInterval(id); out.gain.setTargetAtTime(0, A.currentTime, 0.1); setTimeout(() => A.close(), 700); }, at(p) { if (p.x > 12.6 && p.x < 34) { const inn = p.z < -0.3 && p.y > 4.8, d = Math.hypot(p.x - 32, p.z + 7.4), hall = p.x > 23.4 && p.z > -11.3; out.gain.setTargetAtTime(inn ? (hall ? 0.5 : 0.3) / (1 + d * 0.05) : p.z < 2 && p.y > 4.8 ? 0.2 : p.z < 0 ? 0.12 : 0.03, A.currentTime, 0.25); lp.frequency.setTargetAtTime(inn ? (hall ? 9000 : 1600) : 700, A.currentTime, 0.25); return; } const up = p.y > Y[3] && Math.abs(p.x) < 12.6 && p.z > -12 && p.z < 0.2, inn = up && p.z < -4.3, d = Math.hypot(p.x + 6, p.z + 9), v = inn ? 0.5 / (1 + d * 0.06) : up ? 0.22 : p.y > 9 && p.z < -4 ? 0.05 : 0; out.gain.setTargetAtTime(v, A.currentTime, 0.25); lp.frequency.setTargetAtTime(inn ? (p.x < 1.8 ? 9000 : 1500) : up ? 1700 : 300, A.currentTime, 0.25); } };
}
