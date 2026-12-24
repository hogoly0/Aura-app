// The lift: panelled cabin with an operating panel, folding lattice gates, call posts with dials on every storey.
// Nothing carries the visitor by the hand: call it, walk in, press a storey (or the bell), walk out.
import { THREE, M, Y, CEIL, at, loose, block, surface, interactive, poster, posterPart } from './kit.js';
import { IRON, railing } from './facade.js';

export const NAMES = ['Földszint', 'I. emelet', 'II. emelet', 'Penthouse'], SHORT = ['F', 'I', 'II', 'P'];
const PI = Math.PI, HALF = PI / 2, CX = 4.4, CZ = -9.25, W = 0.68, D = 0.8, H2 = 2.2, X0 = CX - W - 0.1, X1 = CX + W + 0.1, Z1 = CZ + D + 0.12, TOP = 16.62;
const WD = { c: '#7a4526', s: 'wood' }, WD2 = { c: '#94582f', s: 'wood' }, BRASS = { c: '#b8935a', s: 'metal' }, IVORY = { c: '#efe6cf', s: 'plain' }, RED = { c: '#a3241c', s: 'plain' }, PLUSH = { c: '#6e2222', s: 'leather' };
const HIT = new THREE.MeshBasicMaterial({ visible: false }), shift = { value: 0 };
const hit = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), HIT); m.position.set(x, y, z); return m; };
/** materials of the moving cabin: grain, texture and lamps are read as if it stood on the ground floor, so nothing crawls over the wood */
export function cabMaterial(m) { const c = m.clone(); c.onBeforeCompile = (s, r) => { m.onBeforeCompile.call(c, s, r); s.uniforms.uCabY = shift; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uCabY;').replace('vWPos = (modelMatrix * wp0).xyz;', 'vWPos = (modelMatrix * wp0).xyz; vWPos.y -= uCabY;'); }; const k = m.customProgramCacheKey(); c.customProgramCacheKey = () => k + '|cab'; return c; }

// ------------------------------------------------------------------ painted plates
const S = 'Georgia, serif', T = (c, s, x, y, f, col = '#2a1c0c') => { c.font = f; c.fillStyle = 'rgba(255,240,200,.55)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x + 1, y + 1.4); c.fillStyle = col; c.fillText(s, x, y); };
const brassBg = (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#caa566'); g.addColorStop(0.45, '#dcbd80'); g.addColorStop(1, '#a98345'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalAlpha = 0.08; c.strokeStyle = '#4a3214'; for (let y = 1; y < h; y += 3) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.globalAlpha = 1; };
const ANG = [1.2, 0.4, -0.4, -1.2], sweep = (y) => { let i = 0; while (i < 2 && y > Y[i + 1]) i++; const k = Math.min(1, Math.max(0, (y - Y[i]) / (Y[i + 1] - Y[i]))); return ANG[i] + (ANG[i + 1] - ANG[i]) * k; };
function face(c, x, y, r, f) { c.fillStyle = '#f3ead2'; c.beginPath(); c.arc(x, y, r, PI, 0); c.lineTo(x + r, y + r * 0.22); c.lineTo(x - r, y + r * 0.22); c.closePath(); c.fill(); c.strokeStyle = '#3a2812'; c.lineWidth = r * 0.03; c.stroke(); c.beginPath(); c.arc(x, y, r * 0.62, PI * 1.08, -PI * 0.08); c.stroke(); SHORT.forEach((s, i) => { const a = ANG[i], q = (k) => [x - Math.sin(a) * r * k, y - Math.cos(a) * r * k]; c.beginPath(); c.moveTo(...q(0.56)); c.lineTo(...q(0.67)); c.stroke(); const [u, v] = q(0.82); T(c, s, u, v, `bold ${f}px ${S}`, '#3a1512'); }); }
function panelArt(c, w, h) {
  const k = h / 0.8, Q = (u, y) => [(u + 0.12) * k, (1.8 - y) * k]; brassBg(c, w, h); c.strokeStyle = '#6b4c22'; c.lineWidth = 3; c.strokeRect(9, 9, w - 18, h - 18); c.lineWidth = 1; c.strokeRect(15, 15, w - 30, h - 30); for (const x of [22, w - 22]) for (const y of [22, h - 22]) { c.fillStyle = '#8a6a36'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 4, y - 2); c.lineTo(x + 4, y + 2); c.stroke(); }
  face(c, ...Q(0, 1.66), 0.088 * k, 0.026 * k); SHORT.forEach((s, i) => { const [x, y] = Q(0.045, BY[i]); T(c, s, x, y - 0.006 * k, `bold ${0.04 * k}px ${S}`); T(c, ['földszint', 'első emelet', 'második', 'tetőterasz'][i], x, y + 0.025 * k, `italic ${0.0165 * k}px ${S}`); c.globalAlpha = 0.35; c.beginPath(); c.moveTo(24, y + 0.043 * k); c.lineTo(w - 24, y + 0.043 * k); c.strokeStyle = '#4a3214'; c.stroke(); c.globalAlpha = 1; });
  { const [x, y] = Q(0.045, BA); T(c, 'VÉSZ-', x, y - 0.011 * k, `bold ${0.02 * k}px ${S}`, '#7c1712'); T(c, 'CSENGŐ', x, y + 0.012 * k, `bold ${0.02 * k}px ${S}`, '#7c1712'); } { const [x, y] = Q(0, 1.055); T(c, '3 személy vagy 240 kg', x, y - 0.007 * k, `${0.0165 * k}px ${S}`); T(c, 'Turul Felvonógyár, Budapest', x, y + 0.017 * k, `italic ${0.0145 * k}px ${S}`); }
}
const callArt = (c, w, h) => { brassBg(c, w, h); c.strokeStyle = '#6b4c22'; c.lineWidth = 2; c.strokeRect(4, 4, w - 8, h - 8); T(c, 'FELVONÓ', w / 2, h * 0.1, `bold ${w * 0.15}px ${S}`); T(c, 'itt van', w * 0.27, h * 0.43, `italic ${w * 0.13}px ${S}`); T(c, 'foglalt', w * 0.73, h * 0.43, `italic ${w * 0.13}px ${S}`); T(c, 'HÍVÁS', w / 2, h * 0.92, `bold ${w * 0.14}px ${S}`); };
const dialArt = (c, w, h) => { c.fillStyle = '#23211f'; c.fillRect(0, 0, w, h); face(c, w / 2, h * 0.82, w * 0.46, w * 0.095); };

// ------------------------------------------------------------------ parts
const BY = [1.265, 1.355, 1.445, 1.535], BA = 1.16;                         // heights of the storey buttons and of the bell
/** folding lattice gate, hinged left: pickets and crossing links, drawn as two instanced meshes; set(0 closed .. 1 folded) */
function lattice(w) {
  const G = new THREE.Group(), N = 9, R = [0.42, 1.06, 1.7], s0 = w / (N - 1), L = Math.hypot(s0, 0.24), geo = (f) => loose((b) => f(b.to().frame())).children[0].geometry, bar = new THREE.InstancedMesh(geo((q) => q.box(-0.007, 0.03, -0.009, 0.007, 2.14, 0.009, IRON)), M.solid, N), lk = new THREE.InstancedMesh(geo((q) => q.box(-L / 2, -0.006, -0.0025, L / 2, 0.006, 0.0025, IRON)), M.solid, (N - 1) * R.length * 2), knob = loose((b) => { const q = b.to().frame(); q.box(-0.02, 0.92, -0.016, 0.02, 1.2, 0.016, BRASS); q.box(-0.012, 0.98, -0.045, 0.012, 1.14, 0.045, BRASS); }), m = new THREE.Matrix4(), e = new THREE.Euler(), p = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  for (const i of [bar, lk]) { i.raycast = () => {}; i.castShadow = i.receiveShadow = true; } G.add(bar, lk, knob);
  G.userData.set = (v) => { const wd = w * (1 - v) + 0.15 * v, s = wd / (N - 1), a = Math.acos(Math.min(1, s / L)); let n = 0; for (let i = 0; i < N; i++) bar.setMatrixAt(i, m.makeTranslation(i * s, 0, 0)); for (let i = 0; i < N - 1; i++) for (const y of R) for (const k of [-1, 1]) lk.setMatrixAt(n++, m.compose(p.set((i + 0.5) * s, y, k * 0.013), q.setFromEuler(e.set(0, 0, k * a)), one)); bar.instanceMatrix.needsUpdate = lk.instanceMatrix.needsUpdate = true; knob.position.x = wd; };
  G.userData.set(0); bar.computeBoundingSphere(); lk.computeBoundingSphere(); return G;
}
/** push button on a wall, axis along +y of its group: cap that sinks in, ring that glows */
function button(col, r = 0.017) { const G = new THREE.Group(), cap = loose((b) => b.to('soft').frame().lathe([[r, 0], [r, 0.009], [r * 0.8, 0.013], [0.0005, 0.0145]], 0, 0, col, 16)), rim = loose((b) => b.to('soft').frame().lathe([[r + 0.009, 0], [r + 0.008, 0.005], [r + 0.0025, 0.007], [r + 0.002, 0.001]], 0, 0, BRASS, 16)), lit = loose((b) => b.to('glow').frame().lathe([[r + 0.0085, 0.0045], [r + 0.0075, 0.0085], [r + 0.0025, 0.0085], [r + 0.002, 0.004]], 0, 0, '#ffb648', 16)); G.add(cap, rim, lit); lit.visible = false; G.userData = { cap, lit }; return G; }
const lens = (col) => { const f = (k, c) => loose((b) => b.to(k).frame().lathe([[0.011, 0], [0.0105, 0.004], [0.007, 0.0075], [0.0005, 0.009]], 0, 0, c, 12)), G = new THREE.Group(), off = f('soft', { c: '#4a3a34', s: 'plain' }), on = f('glow', col); G.add(off, on); G.userData.set = (v) => { on.visible = v; off.visible = !v; }; G.userData.set(false); return G; };
const needle = (l) => loose((b) => { const q = b.to().frame(), c = { c: '#1b1816', s: 'plain' }; q.tri([-l * 0.045, 0, 0.004], [l * 0.045, 0, 0.004], [0, l, 0.004], c); q.box(-l * 0.07, -l * 0.07, 0, l * 0.07, l * 0.07, 0.006, BRASS, 'k'); });

function cabin(b) {
  const q = b.to().frame(), s = b.to('soft').frame(), bw = { c: '#5c3219', s: 'wood' };
  q.box(-W, -0.1, -D, W, -0.002, D, bw, 't'); q.quad([-W, 0, D], [W, 0, D], [W, 0, -D], [-W, 0, -D], { c: '#8a5a34', s: 'plain', m: 'parquet' }); q.box(-W + 0.12, 0, -D + 0.14, W - 0.12, 0.007, D - 0.16, PLUSH, 'b'); q.box(-W, 0, -D, W, 0.005, -D + 0.05, BRASS, 'b');
  // roof: crown moulding outside, coffered ceiling with an opal bowl
  q.box(-W, H2, -D, W, H2 + 0.05, D, WD); q.box(-W - 0.02, H2 + 0.05, -D - 0.02, W + 0.02, H2 + 0.09, D + 0.02, WD2); q.box(-W + 0.06, H2 + 0.09, -D + 0.06, W - 0.06, H2 + 0.13, D - 0.06, bw, 'b'); for (const u of [-0.24, 0.24]) q.box(u - 0.02, H2 - 0.03, -D + 0.09, u + 0.02, H2, D - 0.09, WD2, 't'); for (const v of [-0.27, 0.27]) q.box(-W + 0.09, H2 - 0.028, v - 0.02, W - 0.09, H2, v + 0.02, WD2, 't');
  s.lathe([[0.13, H2 - 0.028], [0.145, H2 - 0.02], [0.14, H2]], 0, 0, BRASS, 20); b.to('glow').frame().lathe([[0.001, H2 - 0.095], [0.07, H2 - 0.08], [0.115, H2 - 0.045], [0.13, H2 - 0.02]], 0, 0, '#ffe6b8', 20);
  // walls: raised panels below, bevelled glass above, cornice; the side of the operating panel is timber up to the top
  for (const k of [-1, 1]) {
    const F = k < 0 ? at(-W, 0, 0, HALF) : at(W, 0, 0, -HALF); q.frame(F); q.box(-D, 0, 0, D, 0.93, 0.03, WD); q.box(-D + 0.06, 0, 0.03, D - 0.04, 0.09, 0.042, bw, 'kb'); for (const [a, e] of [[-0.7, -0.26], [-0.21, 0.21], [0.26, 0.74]]) { q.box(a, 0.16, 0.03, e, 0.8, 0.036, WD2, 'k'); q.box(a + 0.045, 0.205, 0.036, e - 0.045, 0.755, 0.044, WD, 'k'); }
    q.box(-D, 0.93, 0, D, 0.97, 0.05, WD2); q.box(-D, H2 - 0.12, 0, D, H2, 0.03, WD); q.box(-D, H2 - 0.06, 0.03, D, H2, 0.055, WD2, 'k'); q.box(-D, 0.97, 0, -D + 0.07, H2 - 0.12, 0.035, WD); q.box(D - 0.07, 0.97, 0, D, H2 - 0.12, 0.035, WD); const M0 = [-D + 0.07, -0.2], M1 = [0.2, D - 0.07];
    if (k < 0) { q.box(-0.2, 0.97, 0, 0.2, H2 - 0.12, 0.03, WD); q.box(-0.165, 0.985, 0.03, 0.165, H2 - 0.16, 0.036, WD2, 'k'); } else q.box(-0.02, 0.97, 0, 0.02, H2 - 0.12, 0.03, WD2);
    for (const [a, e] of k < 0 ? [M0, M1] : [[M0[0], -0.02], [0.02, M1[1]]]) { b.to('glass').frame(F).box(a, 0.97, 0.012, e, H2 - 0.12, 0.018, '#e6efe9'); for (const [u0, y0, u1, y1] of [[a, 0.97, e, 0.985], [a, H2 - 0.135, e, H2 - 0.12], [a, 0.985, a + 0.014, H2 - 0.135], [e - 0.014, 0.985, e, H2 - 0.135]]) q.box(u0, y0, 0.006, u1, y1, 0.024, BRASS); q.box(a + 0.014, 1.78, 0.009, e - 0.014, 1.792, 0.021, BRASS); }
    if (k > 0) { s.frame(F).tube([-0.62, 0.88, 0.085], [0.62, 0.88, 0.085], 0.014, 0.014, BRASS, 10); for (const u of [-0.55, 0, 0.55]) s.tube([u, 0.88, 0.03], [u, 0.88, 0.085], 0.009, 0.009, BRASS, 8); }
  }
  // back: panels, framed mirror, folding seat
  { const F = at(0, 0, D, PI), w = W - 0.03; q.frame(F); q.box(-w, 0, 0.002, w, H2, 0.03, WD, 'lr'); q.box(-w, 0, 0.03, w, 0.09, 0.042, bw, 'k'); for (const [a, e] of [[-0.58, -0.02], [0.02, 0.58]]) { q.box(a, 0.13, 0.03, e, 0.4, 0.036, WD2, 'k'); q.box(a + 0.04, 0.17, 0.036, e - 0.04, 0.36, 0.044, WD, 'k'); } q.box(-w, H2 - 0.06, 0.03, w, H2, 0.055, WD2, 'k'); q.box(-0.4, 1.02, 0.03, 0.4, 1.98, 0.048, BRASS, 'k'); s.frame(F).box(-0.375, 1.045, 0.048, 0.375, 1.955, 0.0505, { c: '#6f6152', s: 'chrome' }, 'k');
    q.box(-0.4, 0.44, 0.03, 0.4, 0.47, 0.3, WD2, 'k'); s.box(-0.385, 0.47, 0.035, 0.385, 0.52, 0.295, PLUSH, 'b'); for (const u of [-0.3, 0.3]) q.tube([u, 0.2, 0.034], [u, 0.44, 0.26], 0.009, 0.009, BRASS, 6); }
  // doorway: jambs and header
  q.frame(); for (const k of [-1, 1]) q.box(k < 0 ? -W + 0.03 : W - 0.08, 0, -D - 0.002, k < 0 ? -W + 0.08 : W - 0.03, H2 - 0.02, -D + 0.05, WD2); q.box(-W + 0.08, H2 - 0.02, -D - 0.002, W - 0.08, H2, -D + 0.05, WD2);
}

// ------------------------------------------------------------------ state
const gates = [], fronts = [], dials = [], posts = [], btns = []; let cab, cabGate, bell, ropes, weight, wRopes, sound = null;
export const lift = {
  y: 0, floor: 0, want: null, open: 0, goal: 0, mv: null, idle: 0, lamp: null,
  get busy() { return this.want !== null || !!this.mv || this.open !== this.goal; },
  inside(me, feet) { return Math.abs(me.x - CX) < W && me.z > -10.2 && me.z < CZ + D && Math.abs(feet - this.y) < 0.35; },
  /** a storey button or a call from the landing */
  press(l) { const b = btns[l]; if (b) b.t = 0.25; snd().click(); this.idle = 0; if (!this.mv) this.want = l; else if (l !== this.mv.to) this.next = l; },
  ring() { if (bell) bell.t = 0.5; snd().bell(); },
  /** once per frame; returns how far the cabin moved */
  step(dt, me, feet) {
    const inn = this.inside(me, feet), y0 = this.y, door = Math.abs(me.x - CX) < W + 0.1 && Math.abs(feet - this.y) < 0.35;
    if (this.mv) { const m = this.mv; m.t = Math.min(1, m.t + dt / m.T); const k = m.t * m.t * (3 - 2 * m.t); this.y = m.a + (Y[m.to] - m.a) * k; if (m.t === 1) { this.y = Y[m.to]; this.floor = m.to; this.mv = null; this.goal = 1; this.want = this.next ?? null; this.next = null; this.idle = 0; snd().hum(false); if (inn || near(me, feet, this)) snd().ding(); if (this.want !== null) this.wait = 2.2; } }
    else if ((this.wait = Math.max(0, (this.wait || 0) - dt)) > 0) { /* let people out first */ }
    else if (this.want === this.floor) { this.goal = 1; this.want = null; }
    else if (this.want !== null) { this.goal = 0; if (this.open === 0) { const d = Math.abs(Y[this.want] - this.y); this.mv = { a: this.y, to: this.want, t: 0, T: 1.2 + d / 1.55 }; if (inn || near(me, feet, this)) snd().hum(true); } }
    else if (this.goal === 1) { this.idle = inn || (door && me.z > -11.6 && me.z < -10) ? 0 : this.idle + dt; if (this.idle > 7) this.goal = 0; }
    // whoever stands in the doorway steps aside while the gate closes; nobody walks out of a moving cabin
    if (door && this.goal === 0 && (this.open > 0 || this.mv) && me.z > -10.44 && me.z < -9.9) { if (me.z > -10.2) me.z = Math.min(-9.9, me.z + dt * 1.6); else me.z = Math.max(-10.44, me.z - dt * 1.6); }
    const stuck = this.goal === 0 && door && me.z > -10.42 && me.z < -9.94; if (this.open !== this.goal && !(stuck && this.open < 0.7)) { const s = dt / 0.9; this.open = this.open < this.goal ? Math.min(1, this.open + s) : Math.max(0, this.open - s); const v = this.open * this.open * (3 - 2 * this.open); gates[this.floor].userData.set(v); gates[this.floor].userData.box.scale.x = Math.max(0.1, 1 - v); gates[this.floor].userData.box.position.x = 0.75 * Math.max(0.1, 1 - v); cabGate.userData.set(v); }
    fronts.forEach((f, l) => { f.on = !(l === this.floor && !this.mv && this.open > 0.85); });
    if (this.y !== y0 || !this.lamp) { shift.value = cab.position.y = this.y; const a = sweep(this.y); for (const n of dials) n.rotation.z = a; ropes.position.y = this.y + H2 + 0.13; ropes.scale.y = TOP - ropes.position.y; weight.position.y = 14.85 - this.y; wRopes.position.y = weight.position.y + 1.2; wRopes.scale.y = TOP - wRopes.position.y; }
    const goalL = this.mv ? this.mv.to : this.want, st = `${goalL}|${this.floor}|${!!this.mv}|${this.next}`; if (st !== this.lamp) { this.lamp = st; btns.forEach((b, l) => { b.o.userData.lit.visible = l === goalL || l === this.next; }); posts.forEach((p, l) => { p.here.userData.set(!this.mv && this.floor === l); p.busy.userData.set(!!this.mv); p.o.userData.lit.visible = goalL === l; }); }
    for (const b of [...btns, bell, ...posts]) if (b.t > 0 || b.o.userData.cap.position.y < 0) { b.t = Math.max(0, (b.t || 0) - dt); b.o.userData.cap.position.y = b.t > 0 ? -0.006 : 0; }
    return this.y - y0;
  },
};
const near = (me, feet, l) => Math.hypot(me.x - CX, me.z - CZ) < 5 && Math.abs(feet - l.y) < 3;
/** relay click, two-tone gong, alarm bell, quiet motor: made only after somebody pressed a button */
function snd() {
  if (sound) return sound; let A; try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return (sound = { click() {}, ding() {}, bell() {}, hum() {} }); } const tone = (f, t, v, d, type = 'sine') => { const o = A.createOscillator(), g = A.createGain(), s = A.currentTime + t; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(v, s + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, s + d); o.connect(g).connect(A.destination); o.start(s); o.stop(s + d + 0.02); };
  let H = null; return (sound = { click() { A.resume?.(); tone(1900, 0, 0.05, 0.03, 'square'); tone(320, 0.012, 0.07, 0.05, 'triangle'); }, ding() { for (const [f, t] of [[880, 0], [659, 0.32]]) { tone(f, t, 0.11, 1.3); tone(f * 2.76, t, 0.03, 0.5); } }, bell() { A.resume?.(); for (let i = 0; i < 14; i++) { tone(2350, i * 0.055, 0.045, 0.12); tone(3710, i * 0.055, 0.02, 0.08); } }, hum(on) { if (on && !H) { const g = A.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(0.03, A.currentTime, 0.4); g.connect(A.destination); H = { g, o: [48, 96.5, 145].map((f, i) => { const o = A.createOscillator(), k = A.createGain(); o.frequency.value = f; k.gain.value = [1, 0.5, 0.2][i]; o.connect(k).connect(g); o.start(); return o; }) }; } else if (!on && H) { H.g.gain.setTargetAtTime(0, A.currentTime, 0.2); const o = H.o; H = null; setTimeout(() => o.forEach((q) => q.stop()), 900); } } });
}

// ------------------------------------------------------------------ building it into the well (SX, SZ: grid lines of the staircase)
export function buildLift(B, SX, SZ) {
  const g = B.to(), Z0 = SZ[1] + 0.03, H = CEIL[3], add = (o) => { B.objects.push(o); return o; };
  // shaft: posts, rings and rods on three sides, header over every gate
  for (const [x, z] of [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1]]) g.frame().box(x - 0.025, 0, z - 0.025, x + 0.025, H - 0.05, z + 0.025, IRON, 'tb');
  for (let y = 1.1; y < H; y += 1.1) { g.box(X0, y, Z1 - 0.012, X1, y + 0.025, Z1 + 0.012, IRON, 'lr'); for (const x of [X0, X1]) g.box(x - 0.012, y, Z0, x + 0.012, y + 0.025, Z1, IRON, 'kf'); }
  const rods = (a, b, y0, y1) => { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.11); for (let i = 1; i < n; i++) { const k = i / n, x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; g.box(x - 0.0045, y0, z - 0.0045, x + 0.0045, y1, z + 0.0045, IRON, 'tb'); } }; rods([X0, Z1], [X1, Z1], 0, H - 0.05); rods([X0, Z0], [X0, Z1], 0, H - 0.05); rods([X1, Z0], [X1, Z1], 0, H - 0.05);
  for (const x of [X0 + 0.055, X1 - 0.055]) g.box(x - 0.012, 0, CZ - 0.02, x + 0.012, TOP, CZ + 0.02, { c: '#5b5a57', s: 'metal' }, 'tb');
  // machine beam and sheaves
  g.box(X0, TOP + 0.02, CZ - 0.06, X1, TOP + 0.12, CZ + 0.06, IRON); g.box(X0, TOP + 0.02, Z1 - 0.1, X1, TOP + 0.12, Z1 - 0.02, IRON); for (const z of [CZ, Z1 - 0.06]) for (const s of [-1, 1]) g.box(CX + s * 0.05 - 0.015, TOP - 0.05, z - 0.03, CX + s * 0.05 + 0.015, TOP + 0.02, z + 0.03, BRASS);
  block(X0, 0, Z0, X0 + 0.13, 18, Z1, 'liftakna'); block(X1 - 0.13, 0, Z0, X1, 18, Z1, 'liftakna'); block(X0, 0, CZ + D - 0.03, X1, 18, Z1, 'liftakna'); block(CX - 0.4, 0, CZ + D - 0.3, CX + 0.4, 18, CZ + D, 'liftakna'); surface(X0 + 0.1, SZ[1], X1 - 0.1, CZ + D, () => lift.y, 'liftfülke');
  for (const l of [0, 1, 2, 3]) {
    const y = Y[l], F = at(CX, y, Z0, PI), last = l === 3; for (const [a, b] of [[SX[1] - 0.05, X0], [X1, SX[2] + 0.05]]) railing(g.frame(at(0, y, Z0)), a, b, 0, { h: 1.1 }); block(SX[1] - 0.05, y - 0.2, SZ[1], X0 + 0.13, y + 2.4, SZ[1] + 0.06, 'liftakna'); block(X1 - 0.03, y - 0.2, SZ[1], SX[2] + 0.05, y + 2.4, SZ[1] + 0.06, 'liftakna'); fronts.push(block(X0 + 0.13, y - 0.2, SZ[1], X1 - 0.03, y + 2.4, SZ[1] + 0.06, 'liftrács'));
    g.frame(F).box(-0.755, 2.16, -0.02, 0.755, 2.22, 0.03, IRON); g.box(-0.755, 2.62, -0.02, 0.755, 2.65, 0.02, IRON); g.box(-0.755, 0, -0.018, 0.755, 0.012, 0.018, BRASS, 'b'); const rr = (y1) => { for (let i = 1; i < 14; i++) g.box(-0.78 + i * 0.111 - 0.0045, 2.65, -0.0045, -0.78 + i * 0.111 + 0.0045, y1 - y, 0.0045, IRON, 'tb'); }; rr(last ? H - 0.05 : Y[l + 1] - 0.32);
    // transom: dial between scrolls
    for (const s of [-1, 1]) { const spiral = (cx, cy, r0, a0, dir) => { const p = []; for (let i = 0; i <= 22; i++) { const k = i / 22, a = a0 + dir * k * 9.4, r = r0 * (1 - k * 0.82); p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0]); } g.path(p, 0.0075, IRON, 4); }; spiral(s * 0.62, 2.42, 0.115, s > 0 ? 1.57 : 1.57, -s); spiral(s * 0.405, 2.42, 0.095, -1.57, -s); } g.box(-0.29, 2.24, 0.0, 0.29, 2.6, 0.03, IRON); g.box(-0.3, 2.225, 0.03, 0.3, 2.245, 0.042, BRASS); g.box(-0.3, 2.59, 0.03, 0.3, 2.61, 0.042, BRASS); poster(F, 0, 2.418, 0.0315, 0.56, 0.335, 260, dialArt, { key: 'liftdial', glow: 0.07 });
    const n = add(needle(0.165)); n.position.set(CX, y + 2.418 + 0.1675 - 0.335 * 0.82, Z0 - 0.036); n.rotation.y = PI; dials.push(n);
    // call post
    const px = X1 + 0.15, P = at(px, y, Z0 - 0.045, PI); g.frame(P).box(-0.055, 0, -0.045, 0.055, 1.38, 0.02, IRON, 'b'); g.box(-0.075, 0, -0.055, 0.075, 0.1, 0.035, IRON, 'b'); g.box(-0.066, 1.38, -0.052, 0.066, 1.41, 0.03, BRASS); g.box(-0.05, 1.05, 0.02, 0.05, 1.3, 0.027, BRASS, 'k'); poster(P, 0, 1.175, 0.0275, 0.094, 0.244, 130, callArt, { key: 'lifthivo' });
    const put = (o, u, h) => { o.position.set(px - u, y + h, Z0 - 0.045 - 0.0275); o.rotation.x = -HALF; return add(o); }, o = put(button(IVORY, 0.02), 0, 1.105), here = put(lens('#6fe08a'), -0.022, 1.235), busy = put(lens('#ff5a3c'), 0.022, 1.235); posts.push({ o, here, busy, t: 0 });
    const G = add(lattice(1.5)), box = hit(1.5, 2.15, 0.05, 0.75, 1.08, 0); G.position.set(X0 + 0.03, y, Z0); G.userData.box = box; gates.push(G); const act = add(new THREE.Group()); act.position.copy(G.position); act.add(box, hit(0.17, 0.4, 0.12, px - G.position.x, 1.2, -0.05)); act.userData.y = y;
    interactive.push({ id: `lift${l}`, name: 'lift', kind: 'lift', lvl: 0, floor: l, object: act, open: 0, target: 0, set() {}, get verb() { return lift.floor === l && !lift.mv ? (lift.goal ? 'nyitva áll, szállj be' : 'kinyitom') : lift.want === l || lift.mv?.to === l ? 'már jön' : 'hívom'; }, toggle() { posts[l].t = 0.25; lift.press(l); btns[l].t = 0; } });
  }
  // cabin
  const mats = { solid: cabMaterial(M.solid), soft: cabMaterial(M.soft) }, own = (o) => { o.traverse((m) => { if (m.isMesh && mats[m.name] && !m.isInstancedMesh) m.material = mats[m.name]; }); return o; };
  cab = add(new THREE.Group()); cab.name = 'liftfulke'; cab.position.set(CX, 0, CZ); cab.add(own(loose(cabin))); cabGate = lattice(1.18); cabGate.position.set(-W + 0.09, 0.004, -D + 0.075); cab.add(cabGate);
  const wall = -W + 0.036, PT = at(wall, 0, 0, HALF); cab.add(own(loose((b) => { const q = b.to().frame(PT); q.box(-0.132, 0.988, 0, 0.132, 1.812, 0.008, { c: '#8a6a36', s: 'metal' }, 'k'); q.box(-0.122, 0.998, 0.008, 0.122, 1.802, 0.013, BRASS, 'k'); }))); posterPart(cab, cabMaterial, () => { poster(PT, 0, 1.4, 0.0136, 0.24, 0.8, 300, panelArt, { glow: 0.12 }); });
  const dn = own(needle(0.052)); dn.position.set(wall + 0.0145, 1.66, 0); dn.rotation.y = HALF; cab.add(dn); dials.push(dn);
  const press = (o, y) => { const k = own(o); k.position.set(wall + 0.0136, y, 0.045); k.rotation.z = -HALF; cab.add(k); return k; };
  const item = (id, name, y, fn, h = 0.088) => { const G = new THREE.Group(); G.add(hit(0.06, h, 0.23, wall + 0.02, y, 0)); cab.add(G); interactive.push({ id, name, kind: 'lift', lvl: 0, object: G, open: 0, target: 0, set() {}, verb: 'megnyomom', toggle: fn }); };
  NAMES.forEach((n, l) => { btns.push({ o: press(button(IVORY), BY[l]), t: 0 }); item(`gomb${l}`, `${n} gombja`, BY[l], () => lift.press(l)); }); bell = { o: press(button(RED), BA), t: 0 }; item('gombcsengo', 'vészcsengő', BA, () => lift.ring(), 0.08);
  // ropes and counterweight
  const rope = () => add(loose((b) => { const q = b.to().frame(); for (const s of [-0.05, 0.05]) q.cyl(s, 0, 0.006, 0.006, 0, 1, { c: '#4c4a46', s: 'plain' }, 5); })); ropes = rope(); ropes.position.set(CX, 0, CZ); wRopes = rope(); wRopes.position.set(CX, 0, Z1 - 0.06);
  weight = add(loose((b) => { const q = b.to().frame(); for (let i = 0; i < 6; i++) q.box(-0.36, 0.02 + i * 0.19, -0.022, 0.36, 0.2 + i * 0.19, 0.022, { c: '#5a5751', s: 'plain' }); q.box(-0.39, 0, -0.026, -0.36, 1.2, 0.026, IRON); q.box(0.36, 0, -0.026, 0.39, 1.2, 0.026, IRON); q.box(-0.36, 1.16, -0.026, 0.36, 1.2, 0.026, IRON); })); weight.position.set(CX, 14.85, Z1 - 0.06);
}
