// No. 70.: helpers of the railwayman's flat. Own small picture atlas, lamps that obey the switch, clocks, things that talk, prop vocabulary.
import { THREE, M, loose as batch, at, Y } from './kit.js';
import { F as FL, mk, put, wallPut } from './place.js';
import { roomById, B } from './house.js';
import { ACTS, act, seat, every, sfx, lightOf, roomLight, audio } from './acts.js';
import { moving as moveB, mesh, motor, clamp, smooth, chime, steam, fall, hum, NODE } from './h64a.js';
import { canvasMesh, wallSwitch as sw } from './h61c.js';
import { heard } from './acts-kit.js';
import { say, read } from './acts-card.js';
import { mulberry } from '../../engine/parts.js';
import * as K from './flats1-kit.js';
export const PI = Math.PI, HP = PI / 2, TAU = PI * 2, L1 = 'r1', E1 = Y.r1, H1 = 4.2;
export { THREE, M, FL, B, mk, put, wallPut, roomById, ACTS, act, seat, every, sfx, lightOf, roomLight, audio, mesh, motor, clamp, smooth, chime, steam, fall, hum, NODE, canvasMesh, heard, say, read, mulberry, K, at, batch };
const S = (s) => (c) => ({ c, s }); export const W = S('wood'), FB = S('fabric'), BO = S('boucle'), LE = S('leather'), MT = S('metal'), CH = S('chrome'), PL = S('plain'), ST = S('travertine'), PA = S('paper'), CO = S('concrete');
export const MAH = W('#6e412b'), MAHD = W('#4f3020'), MAHL = W('#8a5236'), BR = MT('#c0984f'), SIL = CH('#cdd0d2'), IR = PL('#2a2c2f'), INK = PL('#292624'), POR = CH('#f1ebdf'), GRN = PL('#2c4a3e'), GLE = LE('#30523f'), GFB = FB('#345845'), CRE = FB('#ece2cd'), CRL = PL('#efe7d6'), MAR = CH('#ddd6c8'), GLA = '#dfeaec', BUL = '#ffe9c4';
export const loose = (fn) => batch((b) => b.place(mk(0.1, 0.1, 0.1, fn), 0, 0, 0)), moving = (fn, x, y, z, rot) => moveB(L1, mk(0.1, 0.1, 0.1, fn), x, E1 + y, z, rot);
/** what a test may read */
export const G = (ACTS.vasut = { seen: {} });
export const wallSwitch = (room, side, along, o = {}) => sw(room, side, along, { c: '#c0984f', ...o });

// ------------------------------------------------------------------ pictures: one small atlas of our own
const cells = [], Q = { p: [], n: [], at: [] };
/** drawing on a plane in the frame T (at(); its y is a world height), centred at local (u, y), z in front of it */
export function pic(T, u, y, z, w, h, px, draw, key, tilt = 0) {
  let c = cells.find((q) => q.key === key); if (!c) { c = { w: px, h: Math.round((px * h) / w), draw, key }; cells.push(c); } const ct = Math.cos(tilt), st = Math.sin(tilt);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const x = u + (a * w) / 2, v = (b * h) / 2, yy = y + v * ct, zz = z - v * st; Q.p.push(T.x + x * T.c + zz * T.s, T.y + yy, T.z - x * T.s + zz * T.c); Q.n.push(T.s * ct, st, T.c * ct); Q.at.push([c, a, b]); }
}
export function art(room, side, along, y, w, h, key, draw, o = {}) { const { T, Yc } = K.frame(room, side, along, y, w, h, { c: MAH, fw: 0.05, dep: 0.035, ...o }); pic(T, 0, Yc, 0.0145, w, h, o.px || 150, draw, key); put(room, `kep-${key}`, mk(w + 0.1, 0.04, h / 2 + y + 0.05, () => {}, { y0: y - h / 2 - 0.05 }), ...wallAt(room, side, along, 0.022), { solid: false }); }
export const wallAt = (room, side, along, e) => { const [x0, z0, x1, z1] = roomById[room].r; return { N: [along, z0 + e, 0], S: [along, z1 - e, PI], W: [x0 + e, along, HP], E: [x1 - e, along, -HP] }[side]; };
/** frame on a wall of a room: y = 0 is the floor (world height included) */
export const onWall = (room, side, along, y = 0) => { const [x, z, rot] = wallAt(room, side, along, 0); return Object.assign(at(x, E1 + y, z, rot), { rot }); };
/** woven rug: plain field with two borders, drawn with geometry (no atlas); w along x, l along z */
export function rug(room, id, x, z, w, l, [c0, c1, c2] = ['#33493f', '#b59f72', '#66332c']) { put(room, id, mk(w, l, 0.014, (b) => { b.boxOpen('b', -w / 2, 0.004, -l / 2, w / 2, 0.009, l / 2, FB(c0)); const r = (m, y, c) => b.tris([-w / 2 + m, y, l / 2 - m, w / 2 - m, y, l / 2 - m, w / 2 - m, y, -l / 2 + m, -w / 2 + m, y, l / 2 - m, w / 2 - m, y, -l / 2 + m, -w / 2 + m, y, -l / 2 + m], FB(c)); r(0.09, 0.0102, c1); r(0.115, 0.0114, c0); r(0.26, 0.0126, c1); r(0.275, 0.0138, c2); }), x, z, 0, { rug: true }); }
export function sheet(x, y, z, rot, w, h, px, draw, key) { pic(at(x, E1 + y, z, rot), 0, 0, 0, w, h, px, draw, key, HP); }
export function flushPics() {
  const S0 = 1024; let X = 0, Yy = 0, row = 0; for (const c of [...cells].sort((a, b) => b.h - a.h)) { if (X + c.w + 4 > S0) { X = 0; Yy += row; row = 0; } c.x = X + 2; c.y = Yy + 2; X += c.w + 4; row = Math.max(row, c.h + 4); } const HH = Math.ceil((Yy + row) / 128) * 128;
  const g = new THREE.BufferGeometry(), uv = Q.at.flatMap(([c, a, b]) => [(c.x + (a < 0 ? 0.5 : c.w - 0.5)) / S0, 1 - (c.y + (b < 0 ? c.h - 0.5 : 0.5)) / HH]); g.setAttribute('position', new THREE.Float32BufferAttribute(Q.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = canvasMesh(S0, HH, S0, (x) => { for (const c of cells) { x.save(); x.beginPath(); x.rect(c.x - 2, c.y - 2, c.w + 4, c.h + 4); x.clip(); x.translate(c.x, c.y); c.draw(x, c.w, c.h); x.restore(); } }, { geo: g }); Object.assign(m.material, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); m.raycast = () => {}; FL[L1].objects.push(m); return HH;
}
/** letters on enamel or brass: a drawing for pic() */
export const text = (lines, { bg = '#2c4a3e', fg = '#f1e6c8', edge = '#c0984f', font = 'Georgia, serif', k = 0.6, bold = '600' } = {}) => (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); if (edge) { c.strokeStyle = edge; c.lineWidth = Math.max(1.5, h * 0.03); c.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12); } c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; const L = [lines].flat(); L.forEach((t, i) => { let s = (h / L.length) * k; c.font = `${bold} ${s}px ${font}`; const m = c.measureText(t).width; if (m > w * 0.86) { s *= (w * 0.86) / m; c.font = `${bold} ${s}px ${font}`; } c.fillText(t, w / 2, (h * (i + 0.53)) / L.length); }); };
// ------------------------------------------------------------------ lamps whose shades follow the switch of the room
const SH = {}; export function lamp(room, id, spec, x, z, rot = 0, o = {}) { put(room, id, { ...spec, build: () => {} }, x, z, rot, o); (SH[room] ??= []).push([spec, x, E1 + (o.y || 0), z, rot]); }
export function wallLamp(room, id, side, along, y, spec = bracket) { const e = spec.d / 2 + 0.002; lamp(room, id, spec, ...wallAt(room, side, along, e), { y, solid: false }); }
export function flushLamps() { for (const [room, list] of Object.entries(SH)) { const g = batch((b) => list.forEach((q) => b.place(...q))), m = M.glow.clone(); m.onBeforeCompile = M.glow.onBeforeCompile; m.customProgramCacheKey = M.glow.customProgramCacheKey; let n = 0; g.traverse((o) => { if (o.isMesh && o.material === M.glow) { o.material = m; n++; } }); FL[L1].objects.push(g); if (n) every(() => { m.emissiveIntensity = M.glow.emissiveIntensity * clamp((ACTS.light[room]?.k ?? 1) * 1.02 - 0.02, 0, 1.2); }); } }
/** brass bracket with a tulip glass, as in a dining car */
export const bracket = mk(0.14, 0.17, 0.27, (b) => { b.lathe([[0.001, 0.06], [0.04, 0.075], [0.045, 0.11], [0.02, 0.17], [0.001, 0.19]], 0, -0.082, BR, 10, 'soft'); K.pipe(b, [[0, 0.11, -0.07], [0, 0.07, -0.02], [0, 0.07, 0.02], [0, 0.1, 0.03]], 0.008, BR, 6); b.lathe([[0.012, 0.1], [0.03, 0.105], [0.026, 0.125]], 0, 0.03, BR, 10); b.lathe([[0.024, 0.12], [0.044, 0.155], [0.046, 0.2], [0.058, 0.245], [0.055, 0.246], [0.04, 0.2]], 0, 0.03, BUL, 14, 'glow'); });
/** ceiling lamp: opal bowl in a brass ring on three rods; y = middle of the bowl */
export const bowl = (y, r = 0.2, H1 = 4.2) => mk(r * 2 + 0.03, r * 2 + 0.03, H1, (b) => { b.lathe([[0.001, H1 - 0.06], [0.07, H1 - 0.04], [0.08, H1 - 0.002]], 0, 0, BR, 14, 'soft'); for (let i = 0; i < 3; i++) { const a = i * 2.094; b.limb([Math.cos(a) * 0.05, H1 - 0.04, Math.sin(a) * 0.05], [Math.cos(a) * r, y + 0.03, Math.sin(a) * r], 0.005, 0.005, BR, 5); } b.lathe([[r - 0.004, y + 0.012], [r + 0.012, y + 0.012], [r + 0.012, y + 0.04], [r - 0.004, y + 0.04]], 0, 0, BR, 24); b.lathe([[0.001, y - r * 0.55], [r * 0.45, y - r * 0.48], [r * 0.8, y - r * 0.25], [r - 0.002, y + 0.014], [r - 0.004, y + 0.035], [r * 0.7, y + 0.036]], 0, 0, BUL, 20, 'glow'); b.lathe([[0.001, y - r * 0.55 - 0.035], [0.014, y - r * 0.55 - 0.02], [0.02, y - r * 0.55 + 0.004]], 0, 0, BR, 8, 'soft'); }, { y0: y - r * 0.6 });
/** row of three tulips on a brass bar, for long rooms */
export const triple = (y, L = 0.9) => mk(L + 0.14, 0.2, H1, (b) => { b.lathe([[0.001, H1 - 0.05], [0.06, H1 - 0.03], [0.065, H1 - 0.002]], 0, 0, BR, 12, 'soft'); b.limb([0, y + 0.1, 0], [0, H1 - 0.03, 0], 0.009, 0.009, BR, 7); b.cylRot(0.011, L, [0, y + 0.1, 0], [0, 0, HP], BR, 8); for (const x of [-L / 2, 0, L / 2]) { b.ico(0.02, x, y + 0.1, 0, BR, 1); b.lathe([[0.03, y + 0.05], [0.028, y + 0.085]], x, 0, BR, 10); b.lathe([[0.082, y - 0.09], [0.07, y - 0.02], [0.05, y + 0.03], [0.026, y + 0.055]], x, 0, BUL, 16, 'glow'); b.lathe([[0.026, y + 0.05], [0.066, y - 0.02], [0.08, y - 0.088]].reverse(), x, 0, BUL, 12, 'glow'); } }, { y0: y - 0.1 });
export const deskLamp = mk(0.26, 0.2, 0.42, (b) => { b.lathe([[0.075, 0], [0.075, 0.014], [0.03, 0.026], [0.012, 0.04], [0.01, 0.3]], 0, 0, BR, 14, 'soft'); b.cylRot(0.055, 0.2, [0, 0.335, 0.03], [0, 0, HP], GRN, 16, 'soft'); b.boxMM(-0.095, 0.278, 0.0, 0.095, 0.284, 0.06, BUL, 'glow'); b.limb([0, 0.3, 0], [0, 0.33, 0.02], 0.009, 0.009, BR, 6); });

// ------------------------------------------------------------------ talk
export const tells = (id, name, p, size, first, lines, { who = null, rot = 0, fx = null, sec = 4.6 } = {}) => { let i = -1; return act({ id, name, lvl: L1, at: [p[0], E1 + p[1], p[2]], size, rot, verb: () => (i < 0 ? first : 'még egyszer'), on: (d) => { i++; const t = lines[i % lines.length]; G.seen[id] = i + 1; say(who || name[0].toUpperCase() + name.slice(1), typeof t === 'function' ? t() : t, [p[0], E1 + p[1], p[2]], sec); fx?.(i % lines.length, d); } }); };
export const doing = (id, name, p, size, verb, on, o = {}) => act({ id, name, lvl: L1, at: [p[0], E1 + p[1], p[2]], size, verb, on: (d) => { G.seen[id] = (G.seen[id] || 0) + 1; on(d); }, ...o });
export const sit = (id, name, x, z, rot, { h = 0.48, eyeH = 1.18, back = 0.05, size = [0.6, 0.5, 0.6], pitch = -0.04, yaw = 0, verb = 'leülök' } = {}) => seat({ id, name, lvl: L1, at: [x, E1 + h, z], size, rot, eye: [x - Math.sin(rot) * back, E1 + eyeH, z - Math.cos(rot) * back], yaw: rot + PI + yaw, pitch, verb });
export const local = (T, x, y, z) => [T.x + x * T.c + z * T.s, T.y + y, T.z - x * T.s + z * T.c];

// ------------------------------------------------------------------ clocks: real hands
const CL = []; const set = (c) => { const D = new Date(Date.now() + (c.off || 0)), h = D.getHours(), m = D.getMinutes() + D.getSeconds() / 60; c.h.rotation.z = -((h % 12) + m / 60) * (TAU / 12); c.m.rotation.z = -(m / 60) * TAU; if (c.s) c.s.rotation.z = -Math.floor(D.getSeconds()) * (TAU / 60); };
/** hands on a dial; T = frame with T.rot and world height, z in front of it, r = radius of the dial */
export function hands(T, yc, z, r, { col = INK, sec = false, pend = null, lvl = L1 } = {}) {
  const hd = (L, w, dz, c = col) => { const p = local(T, 0, yc, z + dz); return moveB(lvl, mk(0.1, 0.1, 0.1, (b) => { b.boxMM(-w / 2, -r * 0.14, 0, w / 2, L, 0.002, c); b.cylRot(w * 0.8, 0.003, [0, 0, 0.001], [HP, 0, 0], c, 10); }), ...p, T.rot); }, c = { h: hd(r * 0.55, r * 0.09, 0.003), m: hd(r * 0.86, r * 0.06, 0.0065), x: T.x, z: T.z, off: 0 }; if (sec) c.s = hd(r * 0.88, r * 0.02, 0.01, PL('#a8342a'));
  if (pend) { c.p = moveB(L1, mk(0.1, 0.1, 0.1, (b) => { b.limb([0, 0, 0], [0, -pend.L, 0], 0.004, 0.004, BR, 5); b.cylRot(pend.r || 0.055, 0.012, [0, -pend.L, 0], [HP, 0, 0], BR, 18); }), ...local(T, 0, pend.y, pend.z), T.rot); c.L = pend.L; } CL.push(c); set(c); return c;
}
let acc = 0; every((dt, el, eye) => { if (eye.x < 60 || eye.z < 40) return; const slow = (acc += dt) > 0.5; if (slow) acc = 0; for (const c of CL) { if (Math.hypot(eye.x - c.x, eye.z - c.z) > 12) continue; if (slow) set(c); if (c.p) c.p.rotation.z = Math.sin((el * PI) / Math.sqrt(c.L)) * 0.085; } });
/** round dial drawn with geometry: face, ring, 12 marks (front = +z) */
export const dial = (b, x, y, z, r, { ring = BR, face = PA('#f6f0e0'), rw = 0.02 } = {}) => { const o = [], P = (q, i, zz) => { const t = (i / 32) * TAU; return [x + Math.cos(t) * q, y + Math.sin(t) * q, zz]; }; for (let i = 0; i < 32; i++) { K.q4(o, P(r, i, z), P(r + rw * 0.5, i, z + rw), P(r + rw * 0.5, i + 1, z + rw), P(r, i + 1, z)); K.q4(o, P(r + rw * 0.5, i, z + rw), P(r + rw, i, z - 0.004), P(r + rw, i + 1, z - 0.004), P(r + rw * 0.5, i + 1, z + rw)); } b.tris(o, ring); b.cylRot(r, 0.003, [x, y, z + 0.0015], [HP, 0, 0], face, 32); for (let i = 0; i < 12; i++) { const t = (i / 12) * TAU, L = i % 3 ? r * 0.12 : r * 0.2; b.box(i % 3 ? r * 0.03 : r * 0.055, L, 0.002, x + Math.sin(t) * (r * 0.95 - L / 2), y + Math.cos(t) * (r * 0.95 - L / 2), z + 0.0042, INK, [0, 0, -t]); } };
const OLDB = ['#5a2a22', '#3a4a3c', '#6b4a2c', '#2f3a4c', '#7a5a38', '#4a2430', '#8a7048', '#33302c', '#5f4a34', '#6a3426', '#45543e', '#b9a67e', '#3f3f4e', '#7b3f2c'].map(LE), GILT = MT('#b8965a');
/** leather spines close together with a gilt band */
export function spines(b, x0, x1, y, z, h, dep, seed) { const R = mulberry(seed * 31 + 7); let x = x0, run = 0, c = OLDB[0], t = 0.04, H = 0.2, n = 0, hh = 0, off = 0; while (x < x1 - 0.02) { let first = run <= 0; if (first) { run = 1 + Math.floor(R() * R() * 9); hh = 0; off = 0.014 * R(); c = OLDB[Math.floor(R() * OLDB.length)]; t = 0.024 + 0.03 * R(); H = Math.min(h, 0.19 + 0.13 * R()); n = R() < 0.4 ? 1 : 0; } const e = Math.min(x1, x + t * (0.94 + 0.12 * R())), f = z + dep - off; hh = H; b.boxOpen(run === 1 ? (first ? 'kb' : 'kbl') : first ? 'kbr' : 'kblr', x, y, z, e - 0.0012, y + hh, f, c); if (n) { const yy = y + hh * 0.78; b.tris(K.q4([], [x + 0.001, yy, f + 0.0011], [e - 0.0022, yy, f + 0.0011], [e - 0.0022, yy + 0.008, f + 0.0011], [x + 0.001, yy + 0.008, f + 0.0011]), GILT); } x = e; run--; } }
