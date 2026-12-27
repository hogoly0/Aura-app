// A taxi on call: it comes along the service road to where the visitor stands, takes them (front passenger seat, one can look around), drives off, and after a short
// fade arrives in front of the chosen place on the right side of the street. Called from a flat or a garden it is already waiting at the gate. Fast travel for the map (map.js).
import { THREE, OPP, ROAD, Batch, blockAt, footing, hits, loose } from './kit.js';
import { FLEET } from './vehicles.js';
import { STANDS, V } from './valet-stand.js';
import { CROSS } from './street.js';
import { sfx } from './acts.js';
const K = 'focus', TOP = 11, ACC = 2.6, BRK = 2.3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t);
/** entry in the fleet; it waits out of sight */
export const TAXI = { k: K, tint: '#f2c200', taxi: true, move: true, on: false, x: 0, z: 560, r: 0 };
/** lane of the service road on one side: direction, place across, heading */
export const lane = (even) => ({ even, d: even ? 1 : -1, r: even ? 0 : Math.PI, z: (v) => (even ? OPP - v : v) });
const LINES = ['Jó napot! Kapaszkodjon, csak az út szép, sietni nem kell.', 'Beszállás, indulunk. A gesztenyék ma különösen zöldek.', 'Tudok egy rövidebbet is, de ez a szebb.', 'Huszonkét éve ezt az utcát járom. Még mindig megnézem.', 'Nyugodtan nézzen körül, az ablak pont ezért van.'];

/** the driver, from the hips up, at the wheel; frame of the car: front = +x */
function chauffeur(b, [x, y, z]) {
  const s = b.to('soft').frame(), J = { c: '#2f4a3f', s: 'fabric' }, SK = { c: '#e0ad8a', s: 'plain' }, HA = { c: '#5a4636', s: 'fabric' }, CP = { c: '#23312b', s: 'fabric' }, h = y - 0.68, X = x + 0.2;
  s.lathe([[0.001, h], [0.15, h], [0.165, h + 0.1], [0.15, h + 0.24], [0.17, h + 0.38], [0.15, h + 0.45], [0.07, h + 0.5], [0.055, h + 0.52]], X, z, J, 16); s.lathe([[0.052, h + 0.49], [0.05, h + 0.56]], X, z, SK, 12);
  s.lathe([[0.001, h + 0.53], [0.05, h + 0.545], [0.078, h + 0.6], [0.086, h + 0.67], [0.078, h + 0.74], [0.04, h + 0.785], [0.001, h + 0.79]], X + 0.015, z, SK, 18); s.lathe([[0.074, h + 0.615], [0.087, h + 0.66], [0.09, h + 0.72], [0.07, h + 0.77]], X - 0.016, z, HA, 18); s.lathe([[0.096, h + 0.715], [0.104, h + 0.735], [0.098, h + 0.79], [0.05, h + 0.815], [0.001, h + 0.818]], X, z, CP, 18);
  s.path([[X + 0.07, h + 0.727, z - 0.06], [X + 0.145, h + 0.715, z - 0.045], [X + 0.165, h + 0.712, z], [X + 0.145, h + 0.715, z + 0.045], [X + 0.07, h + 0.727, z + 0.06]], 0.012, CP, 6);
  s.lathe([[0.001, h + 0.645], [0.013, h + 0.655], [0.011, h + 0.68], [0.001, h + 0.7]], X + 0.1, z, SK, 8); for (const q of [-1, 1]) s.lathe([[0.001, h + 0.65], [0.014, h + 0.66], [0.016, h + 0.685], [0.001, h + 0.7]], X + 0.008, z + q * 0.09, SK, 8);
  for (const q of [-1, 1]) { const A = [X, h + 0.42, z + q * 0.165], E = [X + 0.08, h + 0.2, z + q * 0.225], W = [X + 0.27, h + 0.33, z + q * 0.15]; s.path([A, [X + 0.03, h + 0.3, z + q * 0.21], E, [X + 0.19, h + 0.25, z + q * 0.2], W], 0.04, J, 9); s.lathe([[0.001, W[1] - 0.035], [0.036, W[1] - 0.015], [0.036, W[1] + 0.02], [0.001, W[1] + 0.04]], W[0] + 0.03, W[2], SK, 10); s.path([[X + 0.02, h + 0.06, z + q * 0.08], [X + 0.36, h + 0.09, z + q * 0.1], [X + 0.5, h - 0.2, z + q * 0.1]], 0.065, { c: '#2b2d31', s: 'fabric' }, 9); }
}

export function makeTaxi({ scene, fleet, drive, camera, moving, traffic, place, touch }) {
  const $ = (id) => document.getElementById(id), btn = $('taxi'), cap = $('cap'), fade = $('fade'), F = FLEET[K], e = TAXI, lamp = { g: { position: new THREE.Vector3() }, kind: 'car', L: F.L, w: F.w, hw: 0.64, r: 0, brake: 0 };
  const q = { kind: 'car', e, x: 0, z: 560, y: ROAD, r: 0, L: F.L, w: F.w, h: F.h, boxes: [] }, seat = fleet.seat(e), man = loose((b) => chauffeur(b, seat)); man.visible = false; man.traverse((o) => { o.raycast = () => {}; o.castShadow = false; }); scene.add(man);
  const S = { st: 'off', l: null, u: 0, v: 0, to: null, stop: 0, look: 0, tilt: 0, t: 0, jump: false, leg: 0 }; let box = null, me = { x: 0, z: 3 }, feet = 0, shown = '', left = 0, n = 0, text = '';
  const say = (t, sec = 5) => { cap.replaceChildren(Object.assign(document.createElement('b'), { textContent: 'Taxi' }), document.createTextNode(t)); shown = cap.innerHTML; left = sec; }, quiet = () => { if (shown && cap.innerHTML === shown) cap.textContent = ''; shown = ''; };
  const snd = (f) => { try { f(); } catch { /* silent */ } }, door = () => snd(() => { sfx.noise(0.09, 260, 0.9, 'lowpass'); sfx.noise(0.04, 1500, 0.12); }), horn = () => snd(() => { sfx.tone(440, 0.16, 0.05, 'triangle'); sfx.tone(554, 0.16, 0.05, 'triangle'); });
  const solid = (v) => { if (box) box.on = false; box = v ? blockAt(q.x, q.z, q.L, q.w, q.r, ROAD, ROAD + 1.4, 'jármű') : null; q.boxes = box ? [box] : []; };
  /** the car stands at u metres along x; across the street it swings from the kerb into the lane and back within ten metres of a halt */
  function pose(ds = 0, brake = 0) {
    const L = S.l, k = clamp(Math.min(Math.abs(S.u - S.from), Math.abs(S.stop - S.u)) / 10, 0, 1), a = ease(k), v = V.stop + (V.lane - V.stop) * a, near = Math.abs(S.u - S.from) < Math.abs(S.stop - S.u) ? 1 : -1, slope = k > 0 && k < 1 ? ((V.lane - V.stop) * 6 * k * (1 - k)) / 10 * near : 0;
    q.x = S.u; q.z = L.z(v); q.r = L.r + Math.atan(slope) * (L.even ? 1 : 1) * (L.even ? 1 : 1); if (Math.abs(q.r) > Math.PI) q.r -= Math.sign(q.r) * 2 * Math.PI; const c = Math.abs(Math.cos(q.r)), s = Math.abs(Math.sin(q.r)); q.hx = (c * q.L + s * q.w) / 2; q.hz = (s * q.L + c * q.w) / 2;
    Object.assign(e, { x: q.x, z: q.z, r: q.r, y: 0, steer: 0, brake, on: fleet.lit }); e.spin += ds; lamp.g.position.set(q.x, ROAD, q.z); lamp.r = q.r; lamp.brake = brake; man.position.set(q.x, ROAD, q.z); man.rotation.y = q.r; man.visible = true;
  }
  const hide = () => { solid(false); S.st = 'off'; e.x = q.x = 0; e.z = q.z = 560; e.cab = false; man.visible = false; const i = moving.indexOf(lamp), j = drive.left.indexOf(q); if (i >= 0) moving.splice(i, 1); if (j >= 0) drive.left.splice(j, 1); ui(); };
  const show = () => { if (!moving.includes(lamp)) moving.push(lamp); if (!drive.left.includes(q)) drive.left.push(q); };
  const ok = (L, u, v) => { const on = box?.on; if (box) box.on = false; const r = drive.free(q, u, L.z(v), L.r, 0.12); if (box) box.on = on; return r; };
  /** where one can halt near x: not on a crossing, not at a valet's desk, nothing parked there */
  function halt(L, x) { const bad = (u) => CROSS.some(([a, b]) => u + q.L / 2 > a - 0.4 && u - q.L / 2 < b + 0.4) || STANDS.some((s) => s.even === L.even && Math.abs(u - s.px) < V.half + q.L / 2) || !ok(L, u, V.stop) || !ok(L, u, V.stop + 0.3); for (let k = 0; k < 90; k++) { const u = x + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.5; if (!bad(u)) return u; } return null; }
  /** metres of free lane from u in direction k, at most max */
  const run = (L, u, k, max) => { let d = 0; while (d < max && ok(L, u + k * (d + 0.8), V.lane)) d += 0.8; return d; };
  // ---------------------------------------------------------------- calling
  const sideOf = (z) => lane(z > OPP / 2), street = () => me.z > -0.1 && me.z < OPP + 0.1 && feet < 0.5 && me.x > -243.7 && me.x < 170 && (me.x > -114 || me.x < -186);
  /** to = { id, name, x, even, face: [x, z] } */
  function call(to) {
    if (S.st === 'ride' || S.st === 'in') return; const out = street() && !drive.on, L = sideOf(out ? me.z : homeSide()), u = halt(L, (out ? me.x : homeX()) < -150 ? clamp(out ? me.x : homeX(), -240, -192) : clamp(out ? me.x : homeX(), -108, 164)); if (u === null) { say('Most nem férek oda a járdához. Próbálja pár lépéssel arrébb!'); return; }
    solid(false); show(); Object.assign(S, { l: L, to, stop: u, v: 0, t: 0, look: 0, tilt: 0 }); if (!out) return veil(() => { S.u = S.from = u; pose(0, 1); aboard(); });
    const d = clamp(run(L, u, -L.d, 36), 0, 36); S.from = u - L.d * (d + 30); S.u = u - L.d * d; S.v = d > 12 ? Math.min(TOP, Math.sqrt(2 * BRK * (d - 1))) : 0; S.st = 'come'; e.spin = 0; pose(); horn(); ui();
  }
  /** indoors: the side and the gate of the house one is in */
  const homeSide = () => me.z, homeX = () => { const b = api.houses?.(me.x, me.z); return b ?? me.x; };
  let dark = 0, then = null; const veil = (f) => { fade.style.opacity = 1; dark = 0.34; then = f; };
  function aboard() { const p = { x: q.x, z: q.z }; S.st = 'in'; S.t = 0; solid(false); place(p.x, p.z, ROAD); S.st = 'ride'; S.t = 0; S.leg = 0; S.from = S.u; S.v = 0; S.look = S.tilt = 0; e.cab = true; const L = S.l, T = S.to, ahead = (S.end = goalOf(T)) === null ? 0 : (S.end - S.u) * L.d; S.same = S.end !== null && T.even === L.even && ahead > 9 && ahead < 78 && run(L, S.u, L.d, ahead - 8) >= ahead - 9; S.stop = S.same ? S.end : S.u + L.d * 400; S.room = S.same ? 1e9 : run(L, S.u, L.d, 60); door(); say(T.line || LINES[n++ % LINES.length], 5.5); see(); ui(); }
  const goalOf = (T) => halt(lane(T.even), T.x);
  /** the camera on the passenger seat */
  function see() { const c = Math.cos(q.r), s = Math.sin(q.r), X = seat[0] - 0.02, Zs = -seat[2]; camera.position.set(q.x + X * c + Zs * s, ROAD + seat[1] - 0.02, q.z - X * s + Zs * c); camera.rotation.set(S.tilt - 0.03, q.r - Math.PI / 2 + S.look + 0.1, 0, 'YXZ'); me.x = q.x; me.z = q.z; }
  function second() { S.l = lane(S.to.even); const L = S.l, u = S.end ?? S.to.x, d = run(L, u, -L.d, 34); S.stop = u; S.u = u - L.d * d; S.from = S.u - L.d * 30; S.v = d > 10 ? Math.min(TOP, Math.sqrt(2 * BRK * (d - 1))) : 0; S.leg = 1; S.room = 1e9; S.look = S.tilt = 0; pose(); see(); fade.style.opacity = 0; }
  const arrive = () => { S.leg = 2; S.t = 0; S.u = S.stop; S.v = 0; pose(0, 1); };
  function leaveCar() {
    const T = S.to, L = S.l; S.st = 'gone'; S.t = 0; S.v = 0; S.from = S.u; S.stop = S.u + L.d * 400; e.cab = false; solid(true); door(); let p = [S.u, L.z(4.5)]; for (const [a, v] of [[0, 4.5], [0, 4.0], [1.2, 4.4], [-1.2, 4.4], [2.4, 4.2], [-2.4, 4.2], [0, 3.2]]) { const x = S.u + a, z = L.z(v), y = footing(x, z, 0, 0.4, 0.4); if (y !== null && !hits(x, z, y, 0.3)) { p = [x, z]; break; } }
    const [fx, fz] = T.face || [T.x, T.even ? OPP : 0]; place(p[0], p[1], 0, Math.atan2(-(fx - p[0]), -(fz - p[1]))); say(`Megérkeztünk: ${T.name}. Szép napot!`, 4.5); ui();
  }
  function skip() { if (S.st !== 'ride' || then) return; veil(() => { if (S.leg < 1) second(); arrive(); fade.style.opacity = 0; }); }
  function ui() { const near = S.st === 'wait' && !drive.on, t = S.st === 'come' ? 'Jön a taxi' : near && Math.hypot(me.x - q.x, me.z - q.z) < 14 ? 'Beszállok a taxiba' : S.st === 'wait' ? 'A taxi vár' : S.st === 'ride' && S.leg < 2 ? 'Ugrás a célhoz' : ''; if (t === text) return; text = t; btn.textContent = t; btn.style.display = t ? 'block' : 'none'; btn.classList.toggle('soft', S.st !== 'wait' || t === 'A taxi vár'); }
  btn.onclick = () => { btn.blur(); act(); }; function act() { if (S.st === 'ride') skip(); else if (S.st === 'wait' && !drive.on && Math.hypot(me.x - q.x, me.z - q.z) < 14 && !then) veil(() => { fade.style.opacity = 0; aboard(); }); }
  addEventListener('keydown', (k) => { if (k.code === 'KeyT' && !k.repeat && k.target.tagName !== 'SELECT') act(); });
  function go(dt, L, room) { const rest = (S.stop - S.u) * L.d, want = Math.min(TOP, Math.sqrt(2 * BRK * Math.max(0, Math.min(rest, room)))), v0 = S.v; S.v += clamp(want - S.v, -6 * dt, ACC * dt); if (Math.min(rest, room) < 0.05) S.v = 0; else if (S.v < 0.2) S.v = 0.2; const ds = Math.min(Math.max(0, Math.min(rest, room)), S.v * dt); S.u += L.d * ds; pose(ds, S.v < 0.25 || S.v < v0 - 0.3 * dt ? 1 : 0); return rest - ds < 0.06; }
  /** what stands or drives in the lane ahead: the visitor, cars of the valets, whatever was left there */
  function ahead(L) { let g = 99; const add = (x, z, l, w) => { const a = (x - q.x) * L.d, b = Math.abs(z - q.z); if (b < q.w / 2 + w + 0.15 && a > 0) g = Math.min(g, a - q.L / 2 - l - 0.9); }; if (S.st !== 'ride') { if (feet < 0.2 && !(drive.on)) { if (footing(me.x, me.z, feet) < -0.05) add(me.x, me.z, 0.3, 0.3); } else if (drive.on) add(drive.on.x, drive.on.z, 2.2, 1); } for (const o of drive.left) if (o !== q) add(o.x, o.z, (o.hx ?? 2.2), (o.hz ?? 0.9)); return Math.max(0, g); }
  const api = {
    q, S, call, act, skip, leaveCar, get riding() { return S.st === 'ride'; }, houses: null,
    look(dx, dy) { S.look = clamp(S.look + dx, -2.6, 2.6); S.tilt = clamp(S.tilt + dy, -0.7, 0.6); },
    /** the visitor was taken somewhere else (menu, journal) */
    drop() { if (S.st === 'ride') { S.st = 'gone'; S.t = 0; S.stop = S.u + S.l.d * 400; S.from = S.u; e.cab = false; ui(); } },
    update(dt, m, f) {
      me = m; feet = f; if (left > 0 && (left -= dt) <= 0) quiet(); if (then && (dark -= dt) <= 0) { const g = then; then = null; g(); if (S.st === 'ride' && S.leg === 0) fade.style.opacity = 0; } if (S.st === 'off') return; const L = S.l; S.t += dt;
      if (S.st === 'come') { if (go(dt, L, ahead(L)) || S.t > 14 && Math.abs(S.stop - S.u) < 12) { S.stop = S.u; S.from = S.u; S.st = 'wait'; S.t = 0; pose(0, 1); solid(true); say(`Itt vagyok! Hova is? ${S.to.name}, rendben.`, 5); } ui(); return; }
      if (S.st === 'wait') { ui(); const d = Math.hypot(me.x - q.x, me.z - q.z); if (S.t > 150 || d > 75) { solid(false); S.st = 'gone'; S.t = 0; S.stop = S.u + L.d * 400; } return; }
      if (S.st === 'gone') { if (S.t < 1.6) return; if (box) solid(false); const g = ahead(L); go(dt, L, g); const far = Math.hypot(camera.position.x - q.x, camera.position.z - q.z); if (far > 60 || S.t > 40 || S.u > 168 || S.u < -237.5 || (S.t > 5 && !ok(L, S.u + L.d * 1.5, V.lane))) hide(); return; }
      if (then) { if (S.st === 'ride' && S.leg < 2) { go(dt, L, Math.max(1, ahead(L))); see(); } return; }
      if (S.st !== 'ride') return; if (S.leg === 2) { see(); if (S.t > 0.7) leaveCar(); return; }
      if (S.t < 0.6 && S.leg === 0) { pose(0, 1); see(); return; } const done = go(dt, L, ahead(L)); see(); ui(); const gone = Math.abs(S.u - S.from);
      if (S.leg === 0 && !S.same && (S.t > 5.4 || gone > Math.max(3, S.room - 7) || (S.v < 0.3 && S.t > 3))) return veil(second); if (done && (S.leg === 1 || S.same) || S.t > 26) arrive(); void Batch; void touch; void traffic;
    } }; return api;
}
