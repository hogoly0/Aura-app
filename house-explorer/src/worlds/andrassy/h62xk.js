// No. 62., the collector's flat: helpers. Own picture atlas, lamps that obey the switch, clocks with real hands and pendulums, prop vocabulary.
import { THREE, M, loose as batch, at } from './kit.js';
import { F as FL, mk, put, wallPut } from './place.js';
import { roomById, B } from './house.js';
import { ACTS, act, seat, every, sfx, lightOf } from './acts.js';
import { moving as moveB, mesh, motor, clamp, smooth, chime, NODE } from './h64a.js';
import { steam as puffs, fall } from './h64a.js';
import { canvasMesh, wallSwitch, spots, near } from './h61c.js';
import { heard } from './acts-kit.js';
import { say, read } from './acts-card.js';
import { mulberry } from '../../engine/parts.js';
import * as K from './flats1-kit.js';
import { E2, E3 } from './h62x.js';

/** loose group and moving part drawn with the prop vocabulary (boxMM, cbox, limb …) */
export const loose = (fn) => batch((b) => b.place(mk(0.1, 0.1, 0.1, fn), 0, 0, 0)), moving = (lvl, fn, x, y, z, rot) => moveB(lvl, mk(0.1, 0.1, 0.1, fn), x, y, z, rot);
export const PI = Math.PI, HP = PI / 2, TAU = PI * 2, H2 = 3.7;
export { THREE, M, FL, B, mk, put, wallPut, roomById, ACTS, act, seat, every, sfx, lightOf, mesh, motor, clamp, smooth, chime, NODE, canvasMesh, wallSwitch, spots, near, say, read, mulberry, K, at, batch, E2, E3 };
const S = (s) => (c) => ({ c, s }); export const W = S('wood'), FB = S('fabric'), BO = S('boucle'), LE = S('leather'), MT = S('metal'), CH = S('chrome'), PL = S('plain'), ST = S('travertine'), PA = S('paper');
export const WAL = W('#6b4329'), WALD = W('#4f3222'), MAH = W('#74452a'), CHE = W('#8a5a36'), BR = MT('#c0984f'), GI = MT('#b3935c'), SIL = CH('#cdd0d2'), IR = PL('#2a2c2f'), INK = PL('#23201d'), POR = CH('#f1ebdf'), VEL = FB('#6b2430'), GLA = '#dfeaec';
export const RED = '#7a2b28', GREEN = '#2f5148', BLUE = '#3c5166', GOLD = '#b08a45', ROSE = '#a8776c';
/** state of the riddle and everything else a test wants to see */
export const G = (ACTS.reg = { digits: [0, 0, 0, 0], code: [7, 4, 5, 2], tries: 0, safe: false, key: false, dome: false, target: 0, seen: {} });

// ------------------------------------------------------------------ pictures: a small atlas of our own
const cells = [], QU = {};
/** drawing on a plane in the frame T (at()), centred at local (u, y), z in front of it */
export function pic(lvl, T, u, y, z, w, h, px, draw, key, tilt = 0) {
  let c = cells.find((q) => q.key === key); if (!c) { c = { w: px, h: Math.round((px * h) / w), draw, key }; cells.push(c); } const q = (QU[lvl] ??= { p: [], n: [], at: [] }), ct = Math.cos(tilt), st = Math.sin(tilt);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const x = u + (a * w) / 2, v = (b * h) / 2, yy = y + v * ct, zz = z - v * st; q.p.push(T.x + x * T.c + zz * T.s, T.y + yy, T.z - x * T.s + zz * T.c); q.n.push(T.s * ct, st, T.c * ct); q.at.push([c, a, b]); }
}
/** framed picture on a wall */
export function art(room, side, along, y, w, h, key, draw, o = {}) { const { T, Yc } = K.frame(room, side, along, y, w, h, { fw: 0.055, dep: 0.04, ...o }); pic(roomById[room].lvl, T, 0, Yc, 0.0145, w, h, o.px || 150, draw, key); }
/** woven rug; w along x, l along z */
export function rug(room, id, x, z, w, l, key, draw, px = 260, edge = '#4a1f1c') { const r = roomById[room]; put(room, id, mk(w, l, 0.014, (b) => b.boxOpen('b', -w / 2, 0.005, -l / 2, w / 2, 0.011, l / 2, FB(edge))), x, z, 0, { rug: true }); pic(r.lvl, at(x, r.y0 + 0.013, z, 0), 0, 0, 0, w - 0.01, l - 0.01, px, draw, key, HP); }
/** sheet that lies on a table (y above the floor), turned by rot */
export function sheet(room, x, y, z, rot, w, h, px, draw, key) { const r = roomById[room]; pic(r.lvl, at(x, r.y0 + y, z, rot), 0, 0, 0, w, h, px, draw, key, HP); }
export function flushPics() {
  const S0 = 1024; let X = 0, Yy = 0, row = 0; for (const c of [...cells].sort((a, b) => b.h - a.h)) { if (X + c.w + 4 > S0) { X = 0; Yy += row; row = 0; } c.x = X + 2; c.y = Yy + 2; X += c.w + 4; row = Math.max(row, c.h + 4); } const HH = Math.ceil((Yy + row) / 128) * 128; let mat = null;
  for (const [lvl, q] of Object.entries(QU)) { const g = new THREE.BufferGeometry(), uv = q.at.flatMap(([c, a, b]) => [(c.x + (a < 0 ? 0.5 : c.w - 0.5)) / S0, 1 - (c.y + (b < 0 ? c.h - 0.5 : 0.5)) / HH]); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); let m;
    if (!mat) { m = canvasMesh(S0, HH, S0, (x) => { for (const c of cells) { x.save(); x.beginPath(); x.rect(c.x - 2, c.y - 2, c.w + 4, c.h + 4); x.clip(); x.translate(c.x, c.y); c.draw(x, c.w, c.h); x.restore(); } }, { geo: g }); mat = m.material; Object.assign(mat, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); } else { const n = q.p.length / 3; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('surf', new THREE.BufferAttribute(new Float32Array(n), 1)); m = new THREE.Mesh(g, mat); m.receiveShadow = true; }
    m.raycast = () => {}; FL[lvl].objects.push(m); } return HH;
}
// ------------------------------------------------------------------ lamps whose shades follow the switch of the room
const SH = {}; export function lamp(room, id, spec, x, z, rot = 0, o = {}) { put(room, id, { ...spec, build: () => {} }, x, z, rot, o); (SH[room] ??= []).push([spec, x, roomById[room].y0 + (o.y || 0), z, rot]); }
export function wallLamp(room, id, spec, side, along, y) { const r = roomById[room], [x0, z0, x1, z1] = r.r, e = spec.d / 2 + 0.002, P = { N: [along, z0 + e, 0], S: [along, z1 - e, PI], W: [x0 + e, along, HP], E: [x1 - e, along, -HP] }[side]; lamp(room, id, spec, P[0], P[1], P[2], { y, solid: false, free: true }); }
export function flushLamps() { for (const [room, list] of Object.entries(SH)) { const g = batch((b) => list.forEach((q) => b.place(...q))), m = M.glow.clone(); m.onBeforeCompile = M.glow.onBeforeCompile; m.customProgramCacheKey = M.glow.customProgramCacheKey; let n = 0; g.traverse((o) => { if (o.isMesh && o.material === M.glow) { o.material = m; n++; } }); FL[roomById[room].lvl].objects.push(g); if (n) every(() => { m.emissiveIntensity = M.glow.emissiveIntensity * clamp((ACTS.light[room]?.k ?? 1) * 1.02 - 0.02, 0, 1.2); }); } }
// ------------------------------------------------------------------ small talk
/** thing that says one line after the other; lines may be functions; fx(i, d) runs with every press */
export const tells = (id, name, lvl, p, size, first, lines, { who = null, rot = 0, fx = null, sec = 4.6 } = {}) => { let i = -1; return act({ id, name, lvl, at: p, size, rot, verb: () => (i < 0 ? first : 'még egyszer'), on: (d) => { i++; const t = lines[i % lines.length]; say(who || name[0].toUpperCase() + name.slice(1), typeof t === 'function' ? t() : t, p, sec); fx?.(i % lines.length, d); } }); };
export const local = (T, x, y, z) => [T.x + x * T.c + z * T.s, T.y + y, T.z - x * T.s + z * T.c];
/** frame of an item that stands on the floor of a storey */
export const fr = (lvl, x, z, rot = 0, y = 0) => Object.assign(at(x, (lvl === 'd3' ? E3 : E2) + y, z, rot), { rot, lvl });

// ------------------------------------------------------------------ clocks
/** case of a tall clock: hood 'arch' | 'flat' | 'horn'; dial at yc, r */
export const tall = ({ w = 0.5, d = 0.28, h = 2.32, wood = WAL, hood = 'arch', dial = '#f4eddb', trim = BR, r = 0.145 } = {}) => mk(w, d, h, (b) => {
  const a = w / 2, z0 = -d / 2, zf = d / 2 - 0.02, tw = a - 0.075, top = h - 0.24; b.cbox(-a, 0, z0, a, 0.1, d / 2, wood, 0.012); b.boxMM(-a + 0.03, 0.1, z0, a - 0.03, 0.62, zf - 0.02, wood); K.field(b, -a + 0.08, 0.16, a - 0.08, 0.56, zf - 0.02, wood, 0.02); b.cbox(-a + 0.012, 0.62, z0, a - 0.012, 0.67, zf, wood, 0.012);
  for (const s of [-1, 1]) b.boxMM(s > 0 ? tw - 0.05 : -tw, 0.67, z0, s > 0 ? tw : -tw + 0.05, top - 0.5, zf - 0.04, wood); b.boxMM(-tw + 0.05, 0.67, z0, tw - 0.05, 0.74, zf - 0.04, wood); b.boxMM(-tw + 0.05, top - 0.58, z0, tw - 0.05, top - 0.5, zf - 0.04, wood); b.boxMM(-tw + 0.05, 0.74, z0, tw - 0.05, top - 0.58, z0 + 0.02, W('#3a261a')); b.tris(K.q4([], [-tw + 0.05, 0.74, zf - 0.05], [tw - 0.05, 0.74, zf - 0.05], [tw - 0.05, top - 0.58, zf - 0.05], [-tw + 0.05, top - 0.58, zf - 0.05]), GLA, 'glass');
  for (const x of [-0.045, 0.045]) { b.cyl(0.018, 0.018, 1.1 + (x > 0 ? 0.12 : 0), 1.3 + (x > 0 ? 0.12 : 0), x, z0 + 0.07, trim, 10); b.limb([x, 1.3, z0 + 0.07], [x, top - 0.56, z0 + 0.07], 0.0025, 0.0025, trim, 4); }
  b.cbox(-a + 0.005, top - 0.5, z0, a - 0.005, top - 0.44, zf + 0.005, wood, 0.012); b.boxMM(-a + 0.03, top - 0.44, z0, a - 0.03, top, zf - 0.02, wood); const yc = top - 0.22, Z = zf - 0.02; b.boxOpen('k', -r - 0.03, yc - r - 0.03, Z, r + 0.03, yc + r + 0.03, Z + 0.008, trim); b.cylRot(r, 0.004, [0, yc, Z + 0.0105], [HP, 0, 0], PA(dial), 28); for (let i = 0; i < 12; i++) { const t = (i / 12) * TAU, L = i % 3 ? 0.016 : 0.03; b.box(i % 3 ? 0.005 : 0.008, L, 0.002, Math.sin(t) * (r - 0.022), yc + Math.cos(t) * (r - 0.022), Z + 0.0135, INK, [0, 0, -t]); } for (const s of [-1, 1]) b.lathe([[0.016, top - 0.44], [0.02, top - 0.42], [0.012, top - 0.39], [0.012, top - 0.06], [0.02, top - 0.03], [0.016, top]], s * (a - 0.03), zf - 0.012, trim, 7, 'soft');
  K.crown(b, a - 0.03, z0, zf - 0.02, [[0, top], [0.03, top + 0.035], [0.045, top + 0.06]], wood); if (hood === 'arch') { const n = 10, R = a - 0.05, P = (i, z) => { const t = PI * (1 - i / n); return [Math.cos(t) * R, top + 0.055 + Math.sin(t) * 0.13, z]; }, o = []; for (let i = 0; i < n; i++) { const p = P(i, zf - 0.03), q = P(i + 1, zf - 0.03); K.q4(o, [p[0], top + 0.055, p[2]], [q[0], top + 0.055, q[2]], q, p); K.q4(o, p, q, P(i + 1, z0), P(i, z0)); } b.tris(o, wood); b.lathe([[0.02, h - 0.06], [0.03, h - 0.04], [0.001, h]], 0, 0, trim, 9, 'soft'); } else if (hood === 'horn') { for (const s of [-1, 1]) K.pipe(b, [[s * (a - 0.06), top + 0.07, zf - 0.05], [s * (a - 0.12), top + 0.14, zf - 0.05], [s * 0.07, top + 0.2, zf - 0.05]], 0.022, wood, 6); b.lathe([[0.02, top + 0.05], [0.045, top + 0.1], [0.02, top + 0.15], [0.001, h]], 0, zf - 0.05, trim, 9, 'soft'); } else for (const s of [-1, 0, 1]) b.lathe([[0.018, top + 0.055], [0.028, top + 0.1], [0.012, top + 0.13], [0.02, top + 0.16], [0.001, s ? top + 0.2 : h]], s * (a - 0.06), 0, trim, 8, 'soft');
});
const CL = []; let beat = 0;
export const strike = (n, f = 330, p) => { for (let i = 0; i < n; i++) { sfx.tone(f, 1.6, 0.13, 'sine', 0.9 + i * 0.85); sfx.tone(f * 2.76, 0.9, 0.05, 'sine', 0.9 + i * 0.85); } void p; };
/** hands (and pendulum) in the frame T at the local point (0, yc, z); time = [h, m] for a clock that stands still */
export function hands(lvl, T, yc, z, r, { time = null, pend = null, col = INK } = {}) {
  const hd = (L, w, dz) => { const p = local(T, 0, yc, z + dz); return moving(lvl, (b) => { b.boxMM(-w / 2, -0.012, 0, w / 2, L, 0.002, col); b.cylRot(w * 0.9, 0.003, [0, 0, 0.001], [HP, 0, 0], col, 10); }, p[0], p[1] - 0, p[2], T.rot); }, h = hd(r * 0.55, r * 0.075, 0.004), m = hd(r * 0.84, r * 0.05, 0.0075), c = { h, m, time, p: null, x: T.x, z: T.z, on: true, off: 0 };
  if (pend) { const p = local(T, 0, pend.y, pend.z); c.p = moving(lvl, (b) => { b.limb([0, 0, 0], [0, -pend.L, 0], 0.004, 0.004, BR, 5); b.cylRot(pend.r || 0.055, 0.012, [0, -pend.L, 0], [HP, 0, 0], BR, 18); }, ...p, T.rot); c.L = pend.L; } CL.push(c); set(c); return c;
}
const set = (c) => { const D = new Date(Date.now() + (c.off || 0)), h = c.time ? c.time[0] : D.getHours(), m = c.time ? c.time[1] : D.getMinutes() + D.getSeconds() / 60; c.h.rotation.z = -((h % 12) + m / 60) * (TAU / 12); c.m.rotation.z = -(m / 60) * TAU; };
let acc = 0; every((dt, el, eye) => { if (Math.abs(eye.y - E2 - 1.6) > 3 || eye.z < 44) return; const slow = (acc += dt) > 1; for (const c of CL) { if (c.time && !c.p) continue; if (Math.hypot(eye.x - c.x, eye.z - c.z) > 12) continue; if (slow && !c.time) set(c); if (c.p) { const k = c.time ? 0 : 1; c.p.rotation.z = Math.sin((el * PI) / Math.max(0.5, Math.sqrt(c.L))) * 0.085 * k; } } if (slow) { acc = 0; if (ACTS.heardOnce) { const k = heard([-19.8, E2 + 1.5, 48], 3); if (k > 0.05) sfx.noise(0.018, beat++ % 2 ? 2300 : 1900, 0.09 * k); } } });
/** tall clock with everything: case, hands, pendulum, winding and striking */
export function tallClock(room, id, name, x, z, rot, style, { time = null, f = 330, on = null, verb = null } = {}) {
  const s = { w: 0.5, d: 0.28, h: 2.32, r: 0.145, ...style }; put(room, id, tall(s), x, z, rot); const T = fr('d2', x, z, rot), top = s.h - 0.24, zf = s.d / 2 - 0.02, c = hands('d2', T, top - 0.22, zf - 0.006, s.r, { time, pend: { y: top - 0.6, z: -s.d / 2 + 0.1, L: 0.72 } }); let t = 1e9, k = 0; const key = moving('d2', (b) => { b.cylRot(0.008, 0.05, [0, 0, 0.02], [HP, 0, 0], BR, 8); b.cbox(-0.03, -0.008, 0.045, 0.03, 0.008, 0.055, BR, 0.003); }, ...local(T, s.r * 0.45, top - 0.22 - s.r * 0.35, zf - 0.005), rot); key.visible = false;
  act({ id: `dr${id}`, name, lvl: 'd2', at: local(T, 0, 1.45, 0.02), size: [s.w, 1.7, s.d], rot, verb: verb || (() => (t < 2 ? 'tekerem…' : k ? 'újra felhúzom' : 'felhúzom és megüttetem')), on: on || (() => { if (t < 2) return; t = 0; k++; key.visible = true; const n = new Date().getHours() % 12 || 12; for (let i = 0; i < 9; i++) sfx.tone(900 + 60 * (i % 3), 0.03, 0.05, 'square', i * 0.12); setTimeout(() => { strike(n, f); say(name[0].toUpperCase() + name.slice(1), `${n === 1 ? 'Egyet' : `${['', '', 'Kettőt', 'Hármat', 'Négyet', 'Ötöt', 'Hatot', 'Hetet', 'Nyolcat', 'Kilencet', 'Tízet', 'Tizenegyet', 'Tizenkettőt'][n]}`} üt: ${n} óra van.`, [x, E2 + 1.5, z]); }, 1200); }) });
  every((dt) => { if (t > 1.3) return; t += dt; key.rotation.z = -t * 9; if (t > 1.3) key.visible = false; if (t > 1.3) t = 1e9; }); return c;
}
/** chairs and seats: cushion hit box and a view */
export const sit = (id, name, lvl, x, z, rot, { y = 0, h = 0.48, eyeH = 1.2, back = 0.0, size = [0.6, 0.5, 0.6], pitch = -0.04, yaw = 0, verb = 'leülök' } = {}) => seat({ id, name, lvl, at: [x, (lvl === 'd3' ? E3 : E2) + y + h, z], size, rot, eye: [x - Math.sin(rot) * back, (lvl === 'd3' ? E3 : E2) + y + eyeH, z - Math.cos(rot) * back], yaw: rot + PI + yaw, pitch, verb });
export const steamAt = (p) => puffs('d2', ...p, { n: 12, h: 0.45, size: 0.12, k: 0.3 });
export const fallAt = ([x, y, z], h) => fall('d2', [x - 0.006, z - 0.006, x + 0.006, z + 0.006], y, y + h, { n: 14, len: 0.07, v: 1.4, k: 0.6 });
/** still water: a flat oval */
export const pondAt = (p, a, b) => { const g = new THREE.CircleGeometry(1, 36); g.rotateX(-HP); g.scale(a, 1, b); const m = mesh('d2', g, new THREE.MeshStandardMaterial({ color: '#8fb6bd', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.6, depthWrite: false }), ...p); m.visible = false; return m; };
// ------------------------------------------------------------------ old books: leather spines with gilt bands, close together
const OLDB = ['#5a2a22', '#3a4a3c', '#6b4a2c', '#2f3a4c', '#7a5a38', '#4a2430', '#8a7048', '#33302c', '#5f4a34', '#6a3426', '#45543e', '#b9a67e', '#3f3f4e', '#7b3f2c'].map(LE), GILT = MT('#b8965a');
export function oldBooks(b, x0, x1, y, z, h, dep, seed) { const Q = mulberry(seed * 31 + 7); let x = x0, run = 0, c = OLDB[0], t = 0.04, H = 0.2, n = 0; while (x < x1 - 0.02) { if (run <= 0) { run = 1 + Math.floor(Q() * Q() * 9); c = OLDB[Math.floor(Q() * OLDB.length)]; t = 0.02 + 0.03 * Q(); H = Math.min(h, 0.19 + 0.13 * Q()); n = Q() < 0.45 ? 1 + Math.floor(Q() * 2) : 0; } const e = Math.min(x1, x + t * (0.94 + 0.12 * Q())), hh = H * (0.99 + 0.02 * Q()), f = z + dep - 0.012 * Q(); b.boxOpen('kb', x, y, z, e - 0.0012, y + hh, f, c); for (let i = 0; i < n; i++) { const yy = y + hh * (i ? 0.8 : 0.16); b.tris(K.q4([], [x + 0.001, yy, f + 0.0011], [e - 0.0022, yy, f + 0.0011], [e - 0.0022, yy + 0.007, f + 0.0011], [x + 0.001, yy + 0.007, f + 0.0011]), GILT); } x = e; run--; } }
const thingOn = (b, k, x, y, z, h) => { if (k === 0) K.vase(b, x, y, z, Math.min(h, 0.26), 0.07, CH('#3c5166')); else if (k === 1) { b.lathe([[0.05, y], [0.045, y + 0.012], [0.01, y + 0.03], [0.01, y + 0.06]], x, z, BR, 10, 'soft'); b.ico(0.075, x, y + 0.13, z, CH('#8a7a50'), 2, 'soft'); } else if (k === 2) { b.cbox(x - 0.09, y, z - 0.07, x + 0.09, y + 0.12, z + 0.07, W('#7a5236'), 0.006); b.boxMM(x - 0.012, y + 0.05, z + 0.07, x + 0.012, y + 0.08, z + 0.073, BR); } else K.vase(b, x, y, z, Math.min(h, 0.2), 0.085, CH('#a8926a')); };
/** walnut bookcase of n bays, cupboards of the height low below; free = [[x0, x1]…] places left empty in the shelf at eye level (gapRow) */
export const bookcase = (w, n, seed, { h = 3.1, d = 0.3, rows = 6, low = 0.75, free = [], gapRow = -1, cap = true, ys = null } = {}) => mk(w, d, h, (b) => {
  const a = w / 2, q = -d / 2, f = d / 2, bw = (w - 0.03) / n, INN = W('#5d3c26'), top = h - (cap ? 0.09 : 0.03); b.boxMM(-a, 0, q, a, h - 0.02, q + 0.014, INN); for (let i = 0; i <= n; i++) { const x = -a + i * bw; b.boxMM(x, 0.0, q + 0.014, x + 0.03, top, f - 0.012, WAL); }
  b.boxMM(-a, top, q + 0.014, a, h - 0.0005, f - 0.004, WAL); if (cap) b.cbox(-a, h - 0.045, q + 0.014, a, h, f, WAL, 0.012); const y0 = low || 0.08; b.boxMM(-a + 0.002, 0, q + 0.014, a - 0.002, 0.062, f - 0.02, WALD);
  if (low) { b.cbox(-a, low - 0.03, q + 0.014, a, low, f, WAL, 0.006); for (let i = 0; i < n; i++) { const x = -a + i * bw + 0.03, e = x + bw - 0.03, m = (x + e) / 2, two = bw > 0.6; for (const [u, v, k] of two ? [[x, m - 0.002, v0(m, -1)], [m + 0.002, e, v0(m, 1)]] : [[x, e, e - 0.05]]) { K.field(b, u + 0.003, 0.09, v - 0.003, low - 0.035, f - 0.03, WAL, 0.018); b.ico(0.011, k, low * 0.56, f - 0.006, BR, 0); } } }
  const Y = ys || Array.from({ length: rows }, (_, i) => y0 + ((top - y0) * i) / rows); Y.forEach((y, j) => { const u = (Y[j + 1] ?? top) - 0.024; if (j || !low) b.boxMM(-a + 0.03, y - 0.022, q + 0.014, a - 0.03, y, f - 0.016, WAL); for (let i = 0; i < n; i++) { const x0 = -a + i * bw + 0.032, x1 = x0 + bw - 0.034, s = seed * 17 + i * 5 + j * 3, hh = u - y - 0.03, dp = Math.min(0.2, d - 0.06); if (j === gapRow) { let p = x0; for (const [k, [e, g]] of [...free, [x1, 0]].entries()) { oldBooks(b, p, e, y, q + 0.016, hh, dp, s + k); p = g; } } else if (s % 7 === 3 && bw > 0.5) { const k = s % 2, c = k ? x0 + 0.14 : x1 - 0.14; thingOn(b, s % 4, c, y, q + 0.13, hh); oldBooks(b, k ? x0 + 0.27 : x0, k ? x1 : x1 - 0.27, y, q + 0.016, hh, dp, s); } else oldBooks(b, x0, x1, y, q + 0.016, hh, dp, s); } });
});
const v0 = (m, s) => m + s * 0.05;
