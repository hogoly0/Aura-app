// Passers-by make way for the visitor's vehicle: they step aside when it comes fast, a slow bumper pushes them along, and when the place is free again they walk back to what they were doing.
// Everybody keeps the course of people.js; what is added here is an offset (ox, oz) and a turn (oa) on top of it.
import { footing, hits } from './kit.js';
const TAU = Math.PI * 2, LIM = (v, a, b) => Math.max(a, Math.min(b, v)), M = 0.24, HORN = 20, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** in the frame of a vehicle: [along, across] */
const local = (q, x, z, r, px, pz) => { const c = Math.cos(r), s = Math.sin(r), dx = px - x, dz = pz - z; return [dx * c - dz * s, dx * s + dz * c]; };
const within = (q, x, z, r, px, pz, m) => { const [a, b] = local(q, x, z, r, px, pz); return Math.abs(a) < q.L / 2 + m && Math.abs(b) < q.w / 2 + m; };

export function makeAside(L, strideOf) {
  const can = (p) => !p.inn && (p.mode === 'walk' || p.mode === 'stand' || p.mode === 'cross'), folk = [];
  const A = { folk, left: [], wheel: () => null, pre, post, nudge, honk };
  /** may p stand there? The vehicle the visitor drives is no box of the world */
  const okAt = (p, x, z, q = A.wheel()) => { const y = footing(x, z, p.y, 0.3, 0.4); return y !== null && !(p.by?.ghost ? within(p.by.q, p.by.q.x, p.by.q.z, p.by.q.r, x, z, 0.1) : hits(x, z, y, p.by?.thin ? 0.07 : 0.22)) && !(q && Math.abs(q.x - x) < 5 && Math.abs(q.z - z) < 5 && within(q, q.x, q.z, q.r, x, z, M - 0.02)); };
  /** moves p to a place, and whoever stands there a little further; go = false only asks */
  function shift(p, x, z, deep, go, q) {
    if (!okAt(p, x, z, null)) return false; const dx = x - p.x, dz = z - p.z; for (const o of L) { if (o === p || o.inn || Math.abs(o.x - x) > 0.42 || Math.abs(o.z - z) > 0.42 || Math.abs(o.y - p.y) > 1) continue; const d = Math.hypot(o.x - x, o.z - z); if (d >= 0.42 || d >= Math.hypot(o.x - p.x, o.z - p.z)) continue; if (!can(o) || !deep || !shift(o, o.x + dx, o.z + dz, deep - 1, go, q)) return false; }
    if (go) { p.x = x; p.z = z; p.ox = (p.ox || 0) + dx; p.oz = (p.oz || 0) + dz; p.away = 0.7; } return true;
  }
  /** vehicle q at x, z, r: whoever is in the way goes out of it by the shortest way. Returns [how many cannot, how many were moved] */
  function nudge(q, x, z, r, go = false) {
    let stuck = 0, moved = 0; const c = Math.cos(r), s = Math.sin(r); for (const p of L) {
      if (Math.abs(p.x - x) > 4 || Math.abs(p.z - z) > 4 || Math.abs(p.y - (q.y ?? 0)) > 1.2) continue; const [a, b] = local(q, x, z, r, p.x, p.z), ha = q.L / 2 + M + 0.004, hb = q.w / 2 + M + 0.004; if (Math.abs(a) >= q.L / 2 + M || Math.abs(b) >= q.w / 2 + M) continue; if (!can(p)) { stuck++; continue; }
      // in front of the bumper one also slips towards the nearer side
      const u = a < 0 ? -1 : 1, v = b < 0 || (b === 0 && p.i % 2) ? -1 : 1, da = ha - Math.abs(a), T = [[u * ha, b + v * Math.min(da * 0.7, hb - Math.abs(b)), da], [u * ha, b, da + 0.001], [a, v * hb, hb - Math.abs(b)], [a, -v * hb, hb + Math.abs(b)]].sort((m, n) => m[2] - n[2]);
      let done = false; for (const [ta, tb, d] of T) { if (d > 0.5) break; if (shift(p, x + ta * c + tb * s, z - ta * s + tb * c, 3, go, q)) { done = true; break; } } if (done) moved++; else stuck++;
    } return [stuck, moved];
  }
  const extent = (q, W) => { const c = Math.abs(Math.cos(q.r)), s = Math.abs(Math.sin(q.r)), hx = (c * q.L + s * q.w) / 2, hz = (s * q.L + c * q.w) / 2; return W ? [hx, hz] : [hz, hx]; };
  /** the line past a vehicle: the nearest one that is free along its whole length; if nothing is, squeezing by with the shoulder turned */
  function way(p, q, W, X, Z) {
    const [e, f] = extent(q, W), c0 = W ? q.x : q.z, m = W ? q.z : q.x, me = W ? Z : X, side = Math.abs((W ? X : Z) - c0) < e + 0.2 ? [me < m ? -1 : 1] : [-1, 1]; for (const thin of (p.tries || 0) > 1 ? [] : [false, true]) { let best = null; p.by = { thin }; for (const w of side) for (let d = thin ? 0.16 : 0.4; d < 2.8; d += 0.12) { const to = m + w * (f + d); if (best !== null && Math.abs(to - me) >= Math.abs(best - me)) break; let free = true; for (let u = -e - 0.6; free && u <= e + 0.6; u += 0.3) free = okAt(p, W ? c0 + u : to, W ? to : c0 + u); if (free) { best = to; break; } } if (best !== null) return { q, W, to: best, thin }; }
    return { q, W, to: Math.abs(me - m) > f + 0.15 ? me : m + (me < m ? -1 : 1) * (f + 0.4), thin: true, ghost: true }; // boxed in: past the bollard, rather than for ever in everybody's way
  }
  /** before people.js moves everybody: back onto the course */
  function pre() { folk.length = 0; for (const p of L) { if (!can(p)) continue; p.out = !!(p.ox || p.oz || p.oa); if (p.out) { p.x -= p.ox; p.z -= p.oz; if (p.r !== undefined) p.r -= p.oa || 0; } const k = (p.keep ||= []); k[0] = p.x; k[1] = p.z; k[2] = p.u; k[3] = p.w; k[4] = p.y; } }
  /** the horn of vehicle q: everybody in front of it (behind it, when it backs) hears it */
  function honk(q) { let n = 0; for (const p of L) { if (!can(p) || Math.abs(p.x - q.x) > HORN + 6 || Math.abs(p.z - q.z) > HORN + 6 || Math.abs((q.y ?? 0) - p.y) > 1.2) continue; const [a, b] = local(q, q.x, q.z, q.r, p.x, p.z); if (a * (q.v < -0.3 ? -1 : 1) > -q.L / 2 && Math.abs(b) < q.w / 2 + 2.5) { p.flee = 2.6; n++; } } return n; }
  const near = []; function post(dt, me) {
    near.length = 0; const on = A.wheel(); if (on) near.push(on); for (const q of A.left) if (q !== on && Math.hypot(q.x - me.x, q.z - me.z) < 90) near.push(q);
    for (const p of L) {
      if (!can(p) || (!p.out && !near.some((q) => Math.abs(q.x - p.x) < 16 && Math.abs(q.z - p.z) < 16))) continue; p.ox ||= 0; p.oz ||= 0; p.oa ||= 0; const x0 = (p.sx ?? p.x + p.ox), z0 = (p.sz ?? p.z + p.oz); let vx = 0, vz = 0, out = false;
      // held up: a walker who is out of the line waits on the course, so nobody slides through a wall
      const off = Math.hypot(p.ox, p.oz), hold = () => { const k = p.keep; if (!k || k[0] === undefined) return; p.x = k[0]; p.z = k[1]; p.u = k[2]; if (k[3] !== undefined) p.w = k[3]; if (p.mode === 'walk') p.now = 0; }; if (p.out && off > 0.12) { p.y = p.keep[4]; if (!p.det || p.mode === 'stand') hold(); else if (p.by) { if (p.by.W) p.oz = z0 - p.z; else p.ox = x0 - p.x; if (Math.abs(p.by.to - (p.by.W ? z0 : x0)) > 0.2) { hold(); p.ox = x0 - p.x; p.oz = z0 - p.z; } } }
      let X = p.x + p.ox, Z = p.z + p.oz; for (const q of near) { if (Math.abs(q.x - X) > 16 || Math.abs(q.z - Z) > 16 || Math.abs((q.y ?? 0) - p.y) > 1.2) continue; const [a, b] = local(q, q.x, q.z, q.r, X, Z), V = q === on ? q.v || 0 : 0, sp = Math.abs(V), c = Math.cos(q.r), s = Math.sin(q.r);
        const fled = q === on && p.flee > 0, flank = q.w / 2 + (fled ? 1 : 0.5); let k = 0; if (fled) { const g = a * (V < -0.3 ? -1 : 1) - q.L / 2; if (g > -q.L && g < HORN && Math.abs(b) < flank) k = 4; } // hooted at: runs, long before the car is there
        if (!k && sp > 1.8) { const g = a * Math.sign(V) - q.L / 2; if (g > -q.L && g < 0.8 + sp * 1.0 && Math.abs(b) < flank) k = 3; } // comes fast: out of its way
        if (Math.abs(a) < q.L / 2 + (p.by?.thin ? 0.05 : 0.2) && Math.abs(b) < q.w / 2 + (p.by?.thin ? 0.05 : 0.2)) { const w = b < 0 ? -1 : 1; vx = w * s; vz = w * c; out = true; break; } // caught by a vehicle that was put there: out sideways
        if (k) { const sd = p.dg && Math.abs(b) < 0.5 ? p.dg : b < 0 ? -1 : 1; let done = false; for (const w of [sd, -sd]) if (!done && okAt(p, X + w * s * 0.3, Z + w * c * 0.3)) { vx = w * s * k; vz = w * c * k; p.dg = w; done = true; } if (!done) { const w = V < -0.3 ? -1 : 1; vx = w * c * k; vz = -w * s * k; } } // no room at the sides: ahead of it
        else if (p.mode !== 'stand' && (p.mode === 'walk' ? p.dir : p.go) && !p.by) { const W = p.mode === 'walk', t = W ? p.dir : p.at ? -1 : 1; if (within(q, q.x, q.z, q.r, X + (W ? t * 0.9 : 0), Z + (W ? 0 : t * 0.9), 0.3)) p.by = way(p, q, W, X, Z); } } // one left standing on the pavement or on the stripes: round it
      if (p.by && !out) { const { q, W, to } = p.by, along = W ? X - q.x : Z - q.z, t = W ? p.dir : p.at ? -1 : 1, e = extent(q, W)[0]; if (along * t > e + 0.6 || !near.includes(q)) { p.by = null; p.det = false; p.tries = 0; } else { p.det = true; const d = to - (W ? Z : X), v = LIM(d / Math.max(dt, 0.01), -1.2, 1.2); if (Math.abs(d) > 0.02 && !(vx || vz)) { if (W) vz = v; else vx = v; } p.away = 0.35; } }
      if (p.flee > 0) p.flee -= dt; if (vx || vz) p.away = p.flee > 0 ? 2.2 : 0.35; else if (off > 0 && (p.away = Math.max(0, (p.away || 0) - dt)) === 0) { const st = Math.min(off, 1.15 * dt), ux = -p.ox / off, uz = -p.oz / off, last = off < 0.12;
        // straight back; round a bollard or a table if need be, keeping the side once chosen
        let done = false; for (const w of last ? [0] : p.way ? [0, p.way * 0.8, p.way * 1.4, p.way * 1.9] : [0, 0.8, -0.8, 1.4, -1.4]) { const c = Math.cos(w), s = Math.sin(w), nx = X + (ux * c - uz * s) * st, nz = Z + (ux * s + uz * c) * st; if (!(last || okAt(p, nx, nz)) || within2(near, nx, nz)) continue; p.ox = nx - p.x; p.oz = nz - p.z; if (w) p.way = Math.sign(w); done = true; break; }
        if (done && Math.hypot(p.ox, p.oz) < 1e-3) { p.ox = p.oz = 0; p.dg = p.way = p.lost = 0; p.det = false; } else if (!done && within2(near, X + ux * 0.1, Z + uz * 0.1)) p.det = true; else if (!done) p.way = -(p.way || 1);
        if ((p.lost = (p.lost || 0) + dt) > 20 && Math.hypot(X - me.x, Z - me.z) > 30 && !within2(near, p.x, p.z)) { p.ox = p.oz = p.lost = p.way = 0; p.det = false; } } // no way back: unseen, one is simply there again
      if (vx || vz) { const nx = X + vx * dt, nz = Z + vz * dt; if (out ? footing(nx, nz, p.y, 0.3, 0.4) !== null : okAt(p, nx, nz)) { p.ox += vx * dt; p.oz += vz * dt; } }
      // the way is blocked by a vehicle left there: stay, the next step tries again
      X = p.x + p.ox; Z = p.z + p.oz; if (out) hold(); else if (p.out ? !okAt(p, X, Z) : near.some((q) => Math.abs(q.x - X) < 5 && Math.abs(q.z - Z) < 5 && within(q, q.x, q.z, q.r, X, Z, M - 0.02))) { hold(); X = p.x + p.ox; Z = p.z + p.oz; }
      const mx = X - x0, mz = Z - z0, run = Math.hypot(mx, mz), sp = dt > 0 && run < 1 ? run / dt : 0, free = off > 0.02 || p.ox || p.oz; p.x = X; p.z = Z; p.sx = X; p.sz = Z;
      if (p.det && !p.by && !out && p.mode !== 'stand' && run < 0.1 * dt) { if ((p.idle = (p.idle || 0) + dt) > 1.5) { p.idle = 0; const q = near.find((v) => Math.abs(v.x - X) < 6 && Math.abs(v.z - Z) < 6); if (q) { p.tries = 2; p.by = way(p, q, p.mode === 'walk', X, Z); } } } else p.idle = 0; // beside the vehicle, but something else is in the way
      if (p.ox || p.oz) folk.push(p);
      if (free) { const y = footing(X, Z, p.y, 0.3, 0.4); if (y !== null) p.y += (y - p.y) * Math.min(1, dt * 14); if (sp > 0.12) { const v = Math.min(sp, 3.4); p.v1 = v; p.amp = Math.max(p.amp || 0, Math.min(1, v / 0.5)); p.ph += (run * TAU) / (strideOf(v) * Math.max(0.12, p.amp) * p.sc); } }
      if (p.by && !out) { p.by.t = run < 0.1 * dt ? (p.by.t || 0) + dt : 0; if (p.by.t > 1.5) { p.by = null; p.tries = (p.tries || 0) + 1; } } // no headway: look for another way
      if (p.mode === 'stand' && sp <= 0.12) p.amp += -p.amp * Math.min(1, dt * 7);
      if (p.r !== undefined) { const to = free && sp > 0.35 && !p.npc ? wrap(Math.atan2(-mz, mx) - p.r) : 0; p.oa += wrap(to - p.oa) * Math.min(1, dt * 7); p.oa = wrap(p.oa); if (!free && Math.abs(p.oa) < 0.01) p.oa = 0; p.r += p.oa; }
      if (!p.ox && !p.oz && !p.oa) p.sx = p.sz = undefined;
    }
    if (on) nudge(on, on.x, on.z, on.r, true); // whoever walked into it
  }
  const within2 = (Q, x, z, m = M + 0.1) => Q.some((q) => Math.abs(q.x - x) < 5 && Math.abs(q.z - z) < 5 && within(q, q.x, q.z, q.r, x, z, m));
  return A;
}
