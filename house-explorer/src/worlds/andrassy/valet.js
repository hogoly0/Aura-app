// Valet parking at work: takes the visitor's car at a stand, drives it to a free place or round the corner, and brings it back on request.
// A car follows a path that was driven once in thought (bicycle model, outline free of everything that stands); what moves stops it on the way.
import { OPP, ROAD, GAPS, footing, hits, world, THREE } from './kit.js';
import { BAYS } from './vehicles.js';
import { CROSS } from './street.js';
import { STANDS, V } from './valet-stand.js';
import { strideOf } from './people.js';
import { sfx } from './acts.js';
const TAU = Math.PI * 2, DS = 0.1, LOCK = 0.58, AWAY = -400, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), diff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), ease = (u) => u * u * (3 - 2 * u);
const BLOCK = [GAPS[0][1], GAPS[1][0]], MID = [(GAPS[0][0] + GAPS[0][1]) / 2, (GAPS[1][0] + GAPS[1][1]) / 2]; // our stretch between two side streets, their middle lines
const SAY = {
  hello: ['Jó napot kívánok! Parancsoljon, itt megállhat.', 'Jó estét kívánok! Parancsoljon, itt megállhat.'], take: 'Köszönöm, máris leparkolom az autóját. A pultnál bármikor visszakérheti.', refuse: 'Elnézést, innen nem tudok kiállni. Kérem, álljon egyenesen a kijelölt helyre.', fetch: 'Természetesen, azonnal hozom az autóját.', here: 'Parancsoljon, előállt az autója. Jó utat kívánok!', road: 'Elnézést kérek, szabad lesz az út?',
  wait: 'Egy kis türelmét kérem, a kolléga mindjárt visszaér.', idle: 'Ha autóval érkezik, szívesen leparkolom. Kérem, a kijelölt helyen álljon meg.', full: 'Szívesen hozom, de egy autó elállja a szervizutat. Kérem, előbb álljon arrébb vele.', shut: 'Elnézést, most nem férek ki az autójával. Kérem, próbálja meg egy kicsit később.', safe: 'Az autója biztonságos helyen van. Kellemes időtöltést kívánok!',
};
/** Hungarian name of a paint */
const _h = {}, hue = (hex) => { new THREE.Color(hex).getHSL(_h, THREE.SRGBColorSpace); const { h, s, l } = _h, d = h * 360; return l > 0.8 ? 'fehér' : l < 0.22 && s < 0.35 ? 'fekete' : s < 0.17 ? 'szürke' : d < 18 || d > 335 ? (l < 0.24 ? 'bordó' : 'piros') : d < 40 ? (l < 0.45 ? 'barna' : 'homokszínű') : d < 65 ? (s > 0.45 ? 'sárga' : 'bézs') : d < 165 ? 'zöld' : 'kék'; };
const carName = (q) => (q.e.taxi ? 'a taxit' : `a ${hue(q.e.tint)} autót`);

// ------------------------------------------------------------------ paths
/** corner points become a dense line (0.2 m) with arcs of radius R */
function dense(P, R) {
  const out = [], add = (x, z) => { const l = out[out.length - 1]; if (!l) return out.push([x, z]); const d = Math.hypot(x - l[0], z - l[1]), n = Math.floor(d / 0.2); for (let i = 1; i <= n; i++) out.push([l[0] + ((x - l[0]) * i) / n, l[1] + ((z - l[1]) * i) / n]); };
  P.forEach((p, i) => { if (!i || i === P.length - 1) return add(...p); const a = P[i - 1], b = P[i + 1], u = [a[0] - p[0], a[1] - p[1]], w = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lw = Math.hypot(...w), t = Math.min(R, lu * 0.49, lw * 0.49), A = [p[0] + (u[0] / lu) * t, p[1] + (u[1] / lu) * t], B = [p[0] + (w[0] / lw) * t, p[1] + (w[1] / lw) * t], C = [A[0] + B[0] - p[0], A[1] + B[1] - p[1]]; add(...A); for (let k = 1; k < 12; k++) { const f = (k / 12) * Math.PI / 2; add(...[0, 1].map((j) => C[j] + (p[j] - B[j]) * Math.cos(f) + (p[j] - A[j]) * Math.sin(f))); } add(...B); });
  return out;
}
/** drive along a line with the steering of a car: poses { x, z, r, k (steer) } every 10 cm, up to the end of the line, or until settled on it */
function trace(q, from, L, { look = 2.6, settled = 0, dry = true } = {}) {
  const wb = q.L * 0.6, P = []; let { x, z, r } = from, k = dry ? null : 0, i = 0, s = 0; const e = L[L.length - 1], f = L[L.length - 2], el = Math.hypot(e[0] - f[0], e[1] - f[1]), ex = (e[0] - f[0]) / el, ez = (e[1] - f[1]) / el;
  for (let n = 0; n < 2400; n++) {
    const c = Math.cos(r), h = Math.sin(r), X = x - (c * wb) / 2, Z = z + (h * wb) / 2; while (i < L.length - 1 && Math.hypot(L[i + 1][0] - X, L[i + 1][1] - Z) <= Math.hypot(L[i][0] - X, L[i][1] - Z)) i++;
    const j = i + Math.round(look / 0.2), o = Math.max(0, j - L.length + 1) * 0.2, g = L[Math.min(j, L.length - 1)], tx = g[0] + ex * o - X, tz = g[1] + ez * o - Z, a = diff(Math.atan2(-tz, tx), r), want = clamp(Math.atan2(2 * wb * Math.sin(a), Math.hypot(tx, tz)), -LOCK, LOCK); k = k === null ? want : k + clamp(want - k, -0.075, 0.075);
    P.push({ x, z, r, k }); if ((e[0] - x) * ex + (e[1] - z) * ez <= 0.05) return P; if (settled && s > settled && Math.abs(k) < 0.02) { const m = L[Math.min(L.length - 1, i + 6)], u = L[i], w = Math.atan2(-(m[1] - u[1]), m[0] - u[0]); if (Math.abs(diff(w, r)) < 0.012 && Math.abs((X - u[0]) * Math.sin(w) + (Z - u[1]) * Math.cos(w)) < 0.05) return P; }
    const r1 = r + (DS * Math.tan(k)) / wb; x = X + c * DS + (Math.cos(r1) * wb) / 2; z = Z - h * DS - (Math.sin(r1) * wb) / 2; r = r1; s += DS;
  } return P;
}
/** speed along the path: slow in bends, stops at the end */
function segment(P, dir, top) { const v = P.map((p) => Math.min(top, Math.sqrt(1.9 / Math.max(0.02, Math.abs(Math.tan(p.k)) / 2.7)))); v[v.length - 1] = 0; for (let i = v.length - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 1.5 * DS)); return { P, dir, v }; }

export function makeValet({ drive, fleet, people, traffic, camera, touch }) {
  const D = drive, staff = people.list.filter((p) => p.mode === 'staff'), $ = (id) => document.getElementById(id), btn = $('valet'), cap = $('cap');
  const men = STANDS.map((S, i) => ({ S, i, p: staff[i], st: 'idle', t: 0, q: null, run: null, way: null, lamp: { g: { position: new THREE.Vector3() }, kind: 'car', L: 4, w: 2, r: 0, brake: 0 }, act: null })), stored = [];
  const place = (m, x, z, r) => { m.p.x = x; m.p.z = z; m.p.y = footing(x, z, 0, 0.3, 0.4) ?? 0; if (r !== undefined) m.p.r = r; m.p.amp = 0; m.p.sit = 0; m.p.wheel = false; m.p.bow = 0; }, hide = (m) => { place(m, AWAY, 400 + m.i * 5); };
  // ---------------------------------------------------------------- words on the screen
  let shown = '', left = 0, night = false; function say(t, sec = 5.5) { if (Array.isArray(t)) t = t[night ? 1 : 0]; cap.innerHTML = `<b>Parkolóinas</b>${t}`; shown = cap.innerHTML; left = sec; } const quiet = () => { if (shown && cap.innerHTML === shown) cap.textContent = ''; shown = ''; };
  const near = (m, d) => Math.hypot(me.x - m.p.x, me.z - m.p.z) < d, sound = (m, f) => { if (near(m, 16)) try { f(); } catch { /* no sound, no harm */ } }, door = () => { sfx.noise(0.09, 260, 0.9, 'lowpass'); sfx.noise(0.04, 1500, 0.12); }, keys = () => { for (let i = 0; i < 4; i++) sfx.tone(3100 + i * 420, 0.12, 0.035, 'sine', i * 0.055); };
  let me = { x: 0, z: 3 };
  // ---------------------------------------------------------------- can the visitor see a place? houses hide the side streets
  const F = new THREE.Frustum(), PM = new THREE.Matrix4(), B = new THREE.Sphere(), rows = []; for (const [a, e] of [[-112, GAPS[0][0]], BLOCK, [GAPS[1][1], GAPS[2][0]], [GAPS[2][1], 173]]) for (const [v0, v1] of [[0.2, 15.5], [26, 64]]) for (const o of [0, 1]) rows.push([a, o ? OPP + v0 : -v1, e, o ? OPP + v1 : -v0]);
  function seen(x, z, y = 1) {
    const c = camera.position, d = [x - c.x, y - c.y, z - c.z], far = Math.hypot(...d); if (far > 170) return false; camera.updateMatrixWorld(); F.setFromProjectionMatrix(PM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); B.center.set(x, y, z); B.radius = 4; if (far > 14 && !F.intersectsSphere(B)) return false;
    return ![[-2.6, 0], [2.6, 0], [0, 2.6], [0, -2.6]].every(([ax, az]) => rows.some((R) => { let t0 = 0, t1 = 1; [[c.x, d[0] + ax, R[0], R[2]], [c.y, d[1], -1, 13.4], [c.z, d[2] + az, R[1], R[3]]].forEach(([o, v, a, b]) => { if (Math.abs(v) < 1e-6) { if (o < a || o > b) t1 = -1; return; } const p = (a - o) / v, r = (b - o) / v; t0 = Math.max(t0, Math.min(p, r)); t1 = Math.min(t1, Math.max(p, r)); }); return t1 - t0 > 0.002; }));
  }
  // ---------------------------------------------------------------- plans
  const okAll = (q, P, m = 0.03) => { for (let i = 0; i < P.length; i += m < 0.03 ? 1 : 3) if (!D.free(q, P[i].x, P[i].z, P[i].r, m)) return false; return D.free(q, P[P.length - 1].x, P[P.length - 1].z, P[P.length - 1].r, m); };
  /** fn sees the street without this car and without the invisible walls that keep the visitor out of the side streets */
  const fence = world.boxes.filter((b) => b.tag === 'haz' && GAPS.some(([a, e]) => b.x0 === a && b.x1 === e)), bare = (q, fn) => { const L = [...q.boxes, ...fence].filter(Boolean), on = L.map((b) => b.on); for (const b of L) b.on = false; const r = fn(); L.forEach((b, i) => { b.on = on[i]; }); return r; };
  /** along the service road and round the next corner in direction dx, deep into the side street */
  const cornerLine = (q, dx, even, lane) => { const X = dx < 0 ? MID[0] : MID[1], z = even ? OPP - lane : lane; return dense([[q.x - dx * 0.5, z], [X, z], [X, even ? OPP + 46 : -46]], 6); };
  /** out of a parking bay: back to the car behind, then forwards on full lock; null = does not fit */
  function outOf(q, b, S, lane) {
    let back = -1; for (let u = 0; u <= 1.3 && D.free(q, b.x - S.d * u, b.z, b.r, 0.12); u += 0.1) back = u; if (back < 0) return null; const A = { x: b.x - S.d * back, z: b.z, r: b.r }, z = S.z(lane), out = trace(q, A, dense([[A.x - S.d * 3, z], [A.x + S.d * 26, z]], 1), { look: 2.1, settled: 4 }); if (!okAll(q, out, 0.02)) return null;
    const slip = []; for (let u = 0; u <= back + 1e-6; u += DS) slip.push({ x: b.x - S.d * u, z: b.z, r: b.r, k: 0 }); return { slip, out };
  }
  function planAway(q, S) {
    const dx = Math.cos(q.r) < 0 ? -1 : 1; if (Math.abs(Math.sin(q.r)) > 0.62) return null; const free = (b) => !men.some((m) => m.run?.bay && Math.hypot(m.run.bay.x - b.x, m.run.bay.z - b.z) < 3);
    for (const lane of [V.lane, V.lane + 0.35, V.lane - 0.4]) { const z = S.z(lane);
      if (dx === S.d) for (const b of BAYS.filter((o) => !o.side && Math.abs(o.z - S.z(V.bay)) < 0.6 && (o.x - q.x) * dx > 9 && (o.x - q.x) * dx < 48 && o.x > BLOCK[0] && o.x < BLOCK[1] && D.free(q, o.x, o.z, o.r, 0.1) && free(o)).sort((a, e) => (a.x - e.x) * dx)) {
        const w = outOf(q, b, S, lane); if (!w || !planOut(q, S, b)) continue; const E = w.out[w.out.length - 1], go = trace(q, q, dense([[q.x - dx * 0.5, z], [E.x, z]], 6), { dry: false }), l = go[go.length - 1], n = Math.min(60, go.length - 1), ex = E.x - l.x, ez = E.z - l.z, er = diff(E.r, l.r); for (let i = 0; i <= n; i++) { const p = go[go.length - 1 - i], f = ease(1 - i / n); p.x += ex * f; p.z += ez * f; p.r += er * f; } if (Math.abs(ez) > 0.25 || !okAll(q, go)) continue;
        return { bay: b, segs: [segment(go, 1, 6.4), segment([...w.out].reverse(), -1, 1.5), ...(w.slip.length > 3 ? [segment([...w.slip].reverse(), 1, 0.8)] : [])] };
      }
      const P = trace(q, q, cornerLine(q, dx, S.even, lane), { dry: false }); if (okAll(q, P)) return { bay: null, segs: [segment(P, 1, 6.8)] };
    }
    if (dx === S.d && Math.abs(gateOf(S).x - q.x) < 24) { const H = homeLine(q, S, q.x, q.z), l = { ...H[H.length - 1] }; if (Math.hypot(l.x - q.x, l.z - q.z) < 0.4) { for (let i = 0; i < 60; i++) { const p = H[H.length - 1 - i], f = ease(1 - i / 60); p.x += (q.x - l.x) * f; p.z += (q.z - l.z) * f; p.r += diff(q.r, l.r) * f; } if (okAll(q, H, 0.02)) return { bay: null, segs: [segment(H.reverse(), -1, 2.6)] }; } } // the road ahead is taken: backwards round the corner behind
    return null;
  }
  /** out of the bay b, along the road and round the corner, in one go */
  function planOut(q, S, b = { x: q.x, z: q.z, r: q.r }) {
    let back = -1; for (let u = 0; u <= 1.3 && D.free(q, b.x - S.d * u, b.z, b.r, 0.12); u += 0.1) back = u; if (back < 0) return null; const A = { x: b.x - S.d * back, z: b.z, r: b.r }, X = S.d < 0 ? MID[0] : MID[1], slip = []; for (let u = 0; u <= back + 1e-6; u += DS) slip.push({ x: b.x - S.d * u, z: b.z, r: b.r, k: 0 });
    for (const lane of [V.lane, V.lane + 0.35, V.lane + 0.7, V.lane - 0.4]) for (const [R, off] of [[6, 0], [4.5, 0], [4.5, 0.7]]) for (const look of [2.1, 1.7]) { const z = S.z(lane), P = trace(q, A, dense([[A.x - S.d * 3, z], [X + S.d * off, z], [X + S.d * off, S.even ? OPP + 46 : -46]], R), { look }); if (okAll(q, P, 0.02)) return { bay: null, segs: [...(slip.length > 3 ? [segment(slip, -1, 0.8)] : []), segment(P, 1, 6.8)] }; } return null;
  }
  const gateOf = (S) => { const X = S.d < 0 ? MID[1] : MID[0]; return { x: X, z: S.even ? OPP + 36 : -36, r: S.even ? Math.PI / 2 : -Math.PI / 2 }; };
  /** from the side street to the marked place; behind it if another car stands there, but never on the crossing */
  function planHome(q, S) {
    const a = S.px + S.d * 0.4, P = homeLine(q, S, a, S.z(V.stop)); let n = 0; while (n < P.length && D.free(q, P[n].x, P[n].z, P[n].r, 0.03)) n++; const full = n >= P.length; if (!full) n -= 12; const l = P[n - 1]; if (n < 200 || Math.abs(l.x - a) > 9 || CROSS.some(([x0, x1]) => l.x + q.L / 2 > x0 - 0.3 && l.x - q.L / 2 < x1 + 0.3)) return null; return { bay: null, segs: [segment(P.slice(0, n), 1, 6.4)], full };
  }
  function homeLine(q, S, a, k) { const G = gateOf(S), short = Math.abs(a - G.x) < 20, z = S.z(short ? 6.95 : V.lane); return trace(q, G, dense([[G.x, G.z], [G.x, z], [a - S.d * (short ? 8 : 13.5), z], [a - S.d * (short ? 2.5 : 5.5), k], [a, k]], 6), { look: 2.8, dry: false }); }
  // ---------------------------------------------------------------- what moves in the way of a car
  const sat = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, on = (P, Q) => { const c = Math.cos(P.r), s = Math.sin(P.r), C = Math.abs(Math.cos(P.r - Q.r)), D2 = Math.abs(Math.sin(P.r - Q.r)); return Math.abs(dx * c - dz * s) < P.l + Q.l * C + Q.w * D2 && Math.abs(dx * s + dz * c) < P.w + Q.l * D2 + Q.w * C; }; return on(a, b) && on(b, a); };
  function around(m) { // discs and rectangles within reach
    const q = m.q, O = [], R = 17, add = (x, z, r, l, w, who) => { if (Math.abs(x - q.x) < R && Math.abs(z - q.z) < R) O.push({ x, z, r, l, w, who }); }; if (D.on) { if (D.on !== q) add(D.on.x, D.on.z, D.on.r, D.on.L / 2 + 0.15, D.on.w / 2 + 0.1, 'me'); } else if (me.y < 0.7) { const e = me.y > -0.07 ? 0.22 : 0.42; add(me.x, me.z, 0, e, e, 'me'); } // at the kerb one is not in the way
    for (const o of D.left) if (o !== q) add(o.x, o.z, o.r, o.L / 2 + 0.05, o.w / 2 + 0.03, o.valet ? 'valet' : 'car'); for (const c of traffic.cars) add(c.g.position.x, c.g.position.z, c.r, c.L / 2 + 0.2, c.w / 2, 'traffic');
    for (const p of people.list) if (p !== m.p && !p.inn && Math.abs(p.x - q.x) < R && Math.abs(p.z - q.z) < R && p.y < 0.6 && !p.wheel) { add(p.x, p.z, 0, 0.32, 0.32, 'man'); if (p.mode === 'walk' && p.now > 0.2) for (const t of [0.7, 1.4, 2.1]) add(p.x + p.dir * p.now * t, p.z, 0, 0.32, 0.32, 'soon'); } return O;
  }
  function gapOf(m, g, i) { const O = around(m); if (!O.length) return [99, null]; const q = m.q, reach = (m.run.v * m.run.v) / 4 + 3.2, box = { l: q.L / 2 + 0.1, w: q.w / 2 + 0.12 }; for (let d = 0.3; d < reach; d += 0.4) { const p = g.P[Math.min(g.P.length - 1, Math.round(i + d / DS))]; box.x = p.x; box.z = p.z; box.r = p.r; for (const o of O) if (sat(box, o)) return [d, o]; } return [99, null]; }
  /** one step along the path; true at its end */
  function follow(m, dt) {
    const R = m.run, q = m.q, g = R.segs[R.k]; if (!g) return true; const n = g.P.length - 1, i = Math.min(n, Math.floor(R.s / DS)), a = g.P[i], b = g.P[Math.min(n, i + 1)], f = clamp(R.s / DS - i, 0, 1);
    if (R.pause > 0) { R.pause -= dt; D.carry(q, m.lamp, q.x, q.z, q.r, q.steer + clamp(a.k - q.steer, -2.2 * dt, 2.2 * dt), 0, 1); if (R.pause <= 0 && Math.abs(q.steer - a.k) > 0.04) R.pause = 0.05; return false; }
    const [gap, who] = gapOf(m, g, i), rest = (n - i - f) * DS, want = Math.min(Math.max(g.v[i], rest > 0.02 ? 0.22 : 0), Math.sqrt(2 * 2.4 * Math.max(0, gap - 1.1))), v0 = R.v; R.v += clamp(want - R.v, -5.5 * dt, 1.7 * dt); if (gap < 0.8) R.v = 0; R.who = who; R.wait = R.v < 0.06 && who ? R.wait + dt : 0; R.time += dt;
    const ds = Math.min(rest, R.v * dt); R.s += ds; const j = Math.min(n, Math.floor(R.s / DS)), A = g.P[j], C = g.P[Math.min(n, j + 1)], h = clamp(R.s / DS - j, 0, 1); void b; D.carry(q, m.lamp, A.x + (C.x - A.x) * h, A.z + (C.z - A.z) * h, A.r + diff(C.r, A.r) * h, q.steer + clamp(A.k + (C.k - A.k) * h - q.steer, -1.6 * dt, 1.6 * dt), ds * g.dir, R.v < 0.08 || R.v < v0 - 0.6 * dt ? 1 : 0);
    if (rest - ds < 0.03) { R.k++; R.s = 0; R.v = 0; R.pause = 0.45; return R.k >= R.segs.length; } return false;
  }
  const begin = (m, plan) => { m.run = { ...plan, k: 0, s: 0, v: 0, pause: 0.7, wait: 0, time: 0, who: null }; };
  // ---------------------------------------------------------------- on foot
  function route(m, x1, z1) { // A* on a grid of 35 cm, then the shortcuts
    const p = m.p, E = m.S.even, S = 0.35, x0 = p.x, z0 = p.z, ax = Math.min(x0, x1) - 7, bx = Math.max(x0, x1) + 7, lo = E ? OPP - 11.8 : -13, hi = E ? OPP + 13 : 11.8, W = Math.ceil((bx - ax) / S), Hh = Math.ceil((hi - lo) / S), id = (x, z) => clamp(Math.round((x - ax) / S), 0, W) + clamp(Math.round((z - lo) / S), 0, Hh) * (W + 1), XZ = (k) => [ax + (k % (W + 1)) * S, lo + Math.floor(k / (W + 1)) * S];
    const memo = new Map(), ok = (x, z, r = 0.27) => { const y = footing(x, z, 0, 0.12, 0.2); return y !== null && !hits(x, z, y, r); }, cost = (k) => { let c = memo.get(k); if (c === undefined) { const [x, z] = XZ(k), v = E ? OPP - z : z, d = Math.min(Math.hypot(x - x0, z - z0), Math.hypot(x - x1, z - z1)); c = ok(x, z) ? (v > 5.1 ? 1.35 : v > 1 && v < 2.7 ? 1.12 : 1) : d < 0.75 ? 9 : Infinity; memo.set(k, c); } return c; };
    const a = id(x0, z0), b = id(x1, z1), G = new Map([[a, 0]]), from = new Map(), heap = [[0, a]], [tx, tz] = XZ(b), push = (o) => { heap.push(o); let i = heap.length - 1; while (i) { const j = (i - 1) >> 1; if (heap[j][0] <= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } }, pop = () => { const o = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let j = i * 2 + 1; if (j >= heap.length) break; if (j + 1 < heap.length && heap[j + 1][0] < heap[j][0]) j++; if (heap[i][0] <= heap[j][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } } return o; }, done = new Set(); let found = false;
    while (heap.length && done.size < 30000) { const [, k] = pop(); if (done.has(k)) continue; done.add(k); if (k === b) { found = true; break; } const cx = k % (W + 1), g = G.get(k); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = cx + dx, Z = Math.floor(k / (W + 1)) + dz; if (X < 0 || X > W || Z < 0 || Z > Hh) continue; const j = X + Z * (W + 1), c = cost(j); if (c === Infinity || done.has(j)) continue; const n = g + c * (dx && dz ? 1.414 : 1); if (n < (G.get(j) ?? 1e9)) { G.set(j, n); from.set(j, k); const [x, z] = XZ(j); push([n + Math.hypot(x - tx, z - tz) / S, j]); } } }
    if (!found) return [[x1, z1]]; const raw = [[x1, z1]]; let k = b; while (from.has(k)) { k = from.get(k); raw.push(XZ(k)); } raw.reverse(); raw[0] = [x0, z0];
    const line = (A, C) => { const d = Math.hypot(C[0] - A[0], C[1] - A[1]), n = Math.ceil(d / 0.15); if (d > 9) return false; for (let i = 0; i <= n; i++) { const x = A[0] + ((C[0] - A[0]) * i) / n, z = A[1] + ((C[1] - A[1]) * i) / n; if (cost(id(x, z)) > 1.5 || !ok(x, z, 0.25)) return false; } return true; }; const out = []; let i = 0; while (i < raw.length - 1) { let j = Math.min(raw.length - 1, i + 34); while (j > i + 1 && !line(raw[i], raw[j])) j--; out.push(raw[j]); i = j; } return out;
  }
  const send = (m, x, z, pace = 2.1) => { m.way = route(m, x, z); m.pace = pace; m.side = 0; m.halt = 0; m.p.wave = 0; };
  function walk(m, dt) { // true = there
    const p = m.p, W = m.way; if (!W?.length) { p.amp += -p.amp * Math.min(1, dt * 8); return true; } const [tx, tz] = W[0], dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), ux = dx / (d || 1), uz = dz / (d || 1); let v = Math.min(m.pace, W.length > 1 ? 9 : 0.5 + d * 1.8);
    // others on the pavement: a step aside, or a short wait
    let want = 0; if (m.halt < 4) for (const o of [...people.list, D.on ? null : me]) { if (!o || o === p || o.inn || Math.abs(o.x - p.x) > 2.6 || Math.abs(o.z - p.z) > 2.6) continue; const a = (o.x - p.x) * ux + (o.z - p.z) * uz, b = (o.x - p.x) * -uz + (o.z - p.z) * ux; if (a < 0.1 || a > 2.2 || Math.abs(b) > 0.62) continue; want = b > 0 ? -0.75 : 0.75; if (a < 0.62 && Math.abs(b) < 0.42) v = 0.15; }
    for (const o of men) if (o !== m && o.run && o.q && o.run.v > 0.1 && Math.hypot(o.q.x - p.x, o.q.z - p.z) < 4.2 && (o.q.x - p.x) * ux + (o.q.z - p.z) * uz > 0) v = 0; // lets a car pass
    p.now = (p.now || 0) + clamp(v - (p.now || 0), -6 * dt, 3.2 * dt); const s = Math.min(d, p.now * dt); let x = p.x + ux * s, z = p.z + uz * s; if (want && d > 0.9) { const k = Math.sign(want) * Math.min(0.9, p.now + 0.3) * dt, X = x - uz * k, Z = z + ux * k, y = footing(X, Z, p.y, 0.3, 0.4); if (y !== null && !hits(X, Z, y, 0.26)) { x = X; z = Z; } }
    const go = Math.hypot(x - p.x, z - p.z); m.halt = go < 0.1 * dt ? m.halt + dt : Math.max(0, m.halt - dt); p.x = x; p.z = z; const y = footing(x, z, p.y, 0.3, 0.4) ?? p.y; p.y += (y - p.y) * Math.min(1, dt * 14); p.r += diff(Math.atan2(-uz, ux), p.r) * Math.min(1, dt * 7); p.v1 = p.now; p.amp += (Math.min(1, p.now / 0.5) - p.amp) * Math.min(1, dt * 9); p.ph += (go * TAU) / (strideOf(p.now) * Math.max(0.12, p.amp) * p.sc); if (d < 0.1 || (W.length > 1 && d < 0.35)) W.shift(); return false;
  }
  /** beside the driver's door, or the other front door when that side is taken */
  function doorOf(q) { const c = Math.cos(q.r), s = Math.sin(q.r); for (const v of [-1, 1]) for (const u of [0.02, -0.12]) { const a = u * q.L, b = v * (q.w / 2 + 0.36), x = q.x + a * c + b * s, z = q.z - a * s + b * c, y = footing(x, z, q.y, 0.3, 0.4); if (y !== null && !hits(x, z, y, 0.24)) return { x, z, v }; } return { x: q.x - s * (q.w / 2 + 0.36), z: q.z - c * (q.w / 2 + 0.36), v: -1 }; }
  const inSeat = (q, p) => { const E = fleet.seat(q.e), a = E[0] - 0.12, c = Math.cos(q.r), s = Math.sin(q.r); return [q.x + a * c + E[2] * s, q.y + E[1] - 1.33 * p.sc, q.z - a * s + E[2] * c]; };
  function sitIn(m) { const [x, y, z] = inSeat(m.q, m.p); Object.assign(m.p, { x, y, z, r: m.q.r, sit: 1, wheel: true, amp: 0, bow: 0, turn: m.q.steer }); }
  /** u = 0 beside the car .. 1 in the seat */
  function climb(m, u) { const q = m.q, p = m.p, d = m.door; if (u > 0.62) return sitIn(m); const e = ease(u / 0.62), [x, , z] = inSeat(q, p); p.sit = 0; p.wheel = false; p.bow = Math.min(1, e * 1.6); p.amp = 0; p.x = d.x + (x - d.x) * e * 0.8; p.z = d.z + (z - d.z) * e * 0.8; p.y = q.y; p.r += diff(q.r, p.r) * 0.25; }
  // ---------------------------------------------------------------- cars in care
  function keep(q) { q.valet = null; q.far = Math.abs(q.z - 22.6) > 27; if (!stored.includes(q)) stored.push(q); }
  /** nobody looks: off to a free place at the kerb of a side street (or out of the world, if there is none) */
  function stash(m) { const q = m.q, zs = m.S.even ? 1 : -1, spot = bare(q, () => BAYS.filter((b) => b.side && (b.z > 22 ? 1 : -1) === zs && Math.abs(b.z - 22.6) > 40 && b.x > -70 && b.x < 48).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z)).find((b) => { const y = q.y; q.y = ROAD; const f = D.free(q, b.x, b.z, b.r, 0.06) && !D.left.some((o) => o !== q && Math.hypot(o.x - b.x, o.z - b.z) < 4.8) && !seen(b.x, b.z); q.y = y; return f; })); Object.assign(q, spot ? { x: spot.x, z: spot.z, r: spot.r, y: ROAD } : { x: -300 - 7 * stored.length, z: 300, r: 0, y: ROAD }); q.pitch = q.roll = 0; D.drop(q, m.lamp); keep(q); m.q = null; m.run = null; }
  const corners = (S) => [BLOCK[0] - 1.2, BLOCK[1] + 1.2].map((x) => [x, S.z(-9.5)]).sort((a, b) => Math.abs(a[0] - S.x) - Math.abs(b[0] - S.x));
  const goHome = (m) => { m.st = 'back'; send(m, m.S.home[0], m.S.home[1]); };
  const enter = (m, next) => { m.st = 'in'; m.t = 0; m.next = next; m.door = doorOf(m.q); }, leave = (m) => { m.st = 'out'; m.t = 0; m.door = doorOf(m.q); sound(m, door); };
  const STEP = {
    idle(m, dt) { const p = m.p, S = m.S; walk(m, dt); p.y = footing(p.x, p.z, p.y, 0.3, 0.4) ?? p.y; let r = S.home[2], wave = 0; const q = D.on; if (q?.kind === 'car' && Math.hypot(q.x - S.px, q.z - S.z(V.stop)) < 17 && Math.abs(q.z - S.z(V.lane)) < 4) { r = Math.atan2(-(q.z - p.z), q.x - p.x); if (!inZone(m, q) && Math.abs(q.v) > 0.4) wave = 1; } else if (!q && near(m, 3.2)) r = Math.atan2(-(me.z - p.z), me.x - p.x); r = S.home[2] + clamp(diff(r, S.home[2]), -1.3, 1.3); p.r += diff(r, p.r) * Math.min(1, dt * 3.5); p.wave = (p.wave || 0) + (wave - (p.wave || 0)) * Math.min(1, dt * 4); },
    to(m, dt) { if (walk(m, dt)) enter(m, m.after); },
    in(m, dt) { m.t += dt; climb(m, m.t / 0.95); if (m.t > 0.95) { sound(m, door); const plan = m.next === 'away' ? m.plan : bare(m.q, () => planOut(m.q, m.S)); if (!plan) { say(SAY.shut); m.q.helper = null; keep(m.q); return leave(m); } D.hold(m.q, m.lamp); begin(m, plan); m.q.far = false; m.st = m.next; } },
    away(m, dt) { const end = follow(m, dt), R = m.run, q = m.q; sitIn(m); if (end && R.bay) { D.drop(q, m.lamp); m.run = null; keep(q); m.door = doorOf(q); return leave(m); } const gone = Math.abs(q.z - 22.6) > 24; if ((gone && Math.abs(q.z - 22.6) > 27 || R.wait > 25 || R.time > 150) && !seen(q.x, q.z)) { stash(m); hide(m); m.st = 'gone'; m.t = 3 + (m.i % 2); return; } if (R.wait > 5 && R.who?.who === 'me' && !R.told) { R.told = true; say(SAY.road); } if (R.wait > 45 && !gone) { D.drop(q, m.lamp); m.run = null; keep(q); leave(m); } },
    /** round the corner: back on foot when nobody sees where he comes from */
    gone(m, dt) { if ((m.t -= dt) > 0) return; const c = corners(m.S).find(([x, z]) => !seen(x, z)); if (!c) return; place(m, ...c); goHome(m); },
    out(m, dt) { m.t += dt; climb(m, 1 - m.t / 0.95); if (m.t > 0.95) { m.p.bow = 0; const d = m.door; m.p.x = d.x; m.p.z = d.z; m.q = null; goHome(m); } },
    back(m, dt) { if (!walk(m, dt)) return; m.st = 'idle'; if (m.news && near(m, 7)) say(SAY.safe); m.news = false; },
    /** the car waits in a side street: he walks round the corner … */
    fetch(m, dt) { const there = walk(m, dt); if ((m.t += dt) > 3 && (there || Math.abs(m.p.z - 22.6) > 24) && (m.dark = seen(m.p.x, m.p.z) ? 0 : (m.dark || 0) + dt) > 0.4) { m.dark = 0; hide(m); m.st = 'start'; m.t = 1.5; m.tries = 0; } },
    /** … and comes back at the wheel from the street the traffic comes from */
    start(m, dt) { if ((m.t -= dt) > 0) return; m.t = 0.5; const q = m.q; if (q.helper) return; if (q.valet !== m) { m.q = null; m.st = 'gone'; return; } m.tries++; const G = gateOf(m.S); if (seen(G.x, G.z) || (!q.far && seen(q.x, q.z))) { if (m.tries === 24) say(SAY.wait); return; } if (D.left.some((o) => o !== q && Math.hypot(o.x - G.x, o.z - G.z) < 6)) return; const y = q.y; q.y = ROAD; const plan = bare(q, () => planHome(q, m.S)); q.y = y; if (!plan) { if (m.tries > 90) { say(SAY.shut); keep(q); m.q = null; m.st = 'gone'; m.t = 1; } return; } D.hold(q, m.lamp); Object.assign(q, G, { y: ROAD, far: false, pitch: 0, roll: 0, steer: 0 }); begin(m, plan); m.st = 'home'; },
    home(m, dt) { const end = follow(m, dt), R = m.run, q = m.q, on = Math.abs(q.z - 22.6) < 17 && Math.abs(q.x - MID[m.S.d < 0 ? 1 : 0]) > 12; sitIn(m); if (R.wait > 5 && R.who?.who === 'me' && !R.told) { R.told = true; say(SAY.road); } if (end || on && R.wait > 14) { D.drop(q, m.lamp); m.run = null; q.valet = null; leave(m); if (near(m, 45)) say(SAY.here, 7); return; } if (R.wait > 60 && !seen(q.x, q.z)) { stash(m); hide(m); m.st = 'gone'; m.t = 2; } },
    /** a colleague's errand: round the corner with it, there the other one takes over */
    pass(m, dt) { follow(m, dt); sitIn(m); const R = m.run, q = m.q, deep = Math.abs(q.z - 22.6) > 27; if ((deep || R.wait > 25) && !seen(q.x, q.z)) { D.drop(q, m.lamp); m.run = null; m.q = null; q.far = true; q.helper = null; hide(m); m.st = 'gone'; m.t = 2; } else if (R.wait > 45 && !deep) { D.drop(q, m.lamp); m.run = null; q.helper = null; keep(q); leave(m); } },
    /** a car from a bay: round the corner first, then into the marked place from the other end */
    round(m, dt) { follow(m, dt); sitIn(m); const R = m.run, q = m.q, deep = Math.abs(q.z - 22.6) > 27; if (R.wait > 5 && R.who?.who === 'me' && !R.told) { R.told = true; say(SAY.road); } if ((deep || R.wait > 25) && !seen(q.x, q.z)) { D.drop(q, m.lamp); m.run = null; hide(m); m.st = 'start'; m.t = 1.2; m.tries = 0; } else if (R.wait > 45 && !deep) { D.drop(q, m.lamp); m.run = null; keep(q); leave(m); } },
  };
  const inZone = (m, q) => Math.abs(q.x - m.S.px) < V.half + 0.4 && Math.abs(q.z - m.S.z(6.6)) < 1.65 && Math.abs(Math.cos(q.r)) > 0.8;
  const canHand = () => { const q = D.on; return q?.kind === 'car' && !q.leaving && Math.abs(q.v) < 3.6 ? men.find((m) => m.st === 'idle' && inZone(m, q)) || null : null; };
  // ---------------------------------------------------------------- what the visitor can ask for
  for (const m of men) m.act = { kind: 'act', id: `inas-${m.S.id}`, name: 'Parkolóinas', open: 0, target: 0, get verb() { const q = stored[stored.length - 1]; return m.st !== 'idle' ? 'mindjárt visszaér' : q ? `kérem ${carName(q)}` : 'köszönök neki'; }, toggle() { ask(m); } };
  function ask(m) { if (m.st !== 'idle') return say(SAY.wait); const q = stored[stored.length - 1]; if (q && !bare(q, () => { const y = q.y; q.y = ROAD; const P = planHome(q, m.S); q.y = y; return P; })) return say(SAY.full); const h = q && !q.far && q.z > 22.6 !== m.S.even ? men.filter((o) => o.st === 'idle' && o.S.even !== m.S.even).sort((a, b) => Math.abs(a.S.x - q.x) - Math.abs(b.S.x - q.x))[0] : null; if (q && !q.far && q.z > 22.6 !== m.S.even && !h) return say(SAY.wait); stored.pop(); if (h) { const d = doorOf(q); q.helper = h; h.q = q; h.st = 'to'; h.after = 'pass'; send(h, d.x, d.z, 2.5); } // on the other side of the avenue the colleague there brings it round the corner
    if (!q) return say([SAY.hello[0].split('!')[0] + '! ' + SAY.idle, SAY.hello[1].split('!')[0] + '! ' + SAY.idle], 6.5); q.valet = m; m.q = q; say(SAY.fetch); sound(m, keys); if (q.far || h) { m.st = 'fetch'; m.t = 0; send(m, ...corners(m.S)[0], 2.7); } else { const d = doorOf(q); m.st = 'to'; m.after = 'round'; send(m, d.x, d.z, 2.5); } }
  const V3 = new THREE.Vector3(), pick = (ray, feet) => { if (feet > 0.8) return null; for (const m of men) { if (Math.abs(ray.origin.x - m.S.x) > 5 || Math.abs(ray.origin.z - m.S.T.z) > 5) continue; for (const [x, z, r] of [[...m.S.desk, 0.4], ...(m.st === 'idle' ? [[m.p.x, m.p.z, 0.32]] : [])]) for (const y of [0.55, 1.0, 1.45]) { V3.set(x - ray.origin.x, y - ray.origin.y, z - ray.origin.z); const t = V3.dot(ray.direction); if (t > 0 && t < 3.1 && V3.lengthSq() - t * t < r * r) return m.act; } } return null; };
  /** the car has stopped: can it be driven away from here? */
  function accept(q) { const m = q.vip; if (m.st !== 'idle') return false; m.plan = bare(q, () => planAway(q, m.S)); if (!m.plan) say(Math.abs(Math.sin(q.r)) > 0.35 ? SAY.refuse : SAY.shut); return !!m.plan; }
  /** takes the car over; returns where its driver stands now */
  function receive(q) { const m = q.vip; if (m.st !== 'idle' || q.kind !== 'car') return null; if (!m.plan) m.plan = bare(q, () => planAway(q, m.S)); if (!m.plan) return null; q.valet = m; m.q = q; m.news = true; say(SAY.take, 6.5); sound(m, keys); m.st = 'to'; m.after = 'away'; const d = doorOf(q); send(m, d.x, d.z, 1.9); for (const [x, z] of m.S.out) { const y = footing(x, z, 0, 0.3, 0.4); if (y !== null && !hits(x, z, y) && !people.list.some((p) => Math.hypot(p.x - x, p.z - z) < 0.5)) return { x, z, y, yaw: Math.atan2(-(q.x - x), -(q.z - z)) }; } return null; }
  function hand() { const m = canHand(); if (!m) return false; D.on.vip = m; m.plan = null; D.leave(); return true; }
  let label = null, greeted = null; if (btn) { btn.onclick = () => { hand(); btn.blur(); }; btn.innerHTML = `<b>Parkolóinas</b>leparkol helyetted${touch ? '' : ' (V)'}`; } addEventListener('keydown', (e) => { if (e.code === 'KeyV' && !e.repeat && e.target.tagName !== 'SELECT') hand(); });
  const api = { men, stored, pick, accept, receive, hand, seen, planAway: (q, S) => bare(q, () => planAway(q, S)), planHome: (q, S) => bare(q, () => planHome(q, S)), planOut: (q, S) => bare(q, () => planOut(q, S)), clear: (q) => bare(q, () => D.free(q, q.x, q.z, q.r)), get zone() { return canHand(); }, forget(q) { const i = stored.indexOf(q); if (i >= 0) stored.splice(i, 1); q.far = false; },
    update(dt, who, feet) {
      me = who; me.y = feet; night = !!fleet.lit; for (const m of men) STEP[m.st](m, dt); const o = people.obst; o.length = 0; for (const m of men) if (m.run && m.q) o.push(m.q); if (left > 0 && (left -= dt) <= 0) quiet();
      const q = D.on, z = q ? canHand() : null, s = q?.kind === 'car' ? (z ? 'on' : 'slot') : 'off'; if (s !== label && btn) { label = s; btn.style.display = s === 'off' ? 'none' : ''; btn.style.visibility = s === 'on' ? 'visible' : 'hidden'; } if (z && greeted !== z) { greeted = z; say(SAY.hello, 3.5); } if (!q || greeted && Math.hypot(q.x - greeted.S.px, q.z - greeted.S.z(6)) > 14) greeted = null;
    } };
  D.valet = api; return api;
}
