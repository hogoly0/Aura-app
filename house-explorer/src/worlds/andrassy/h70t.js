// No. 70., the model railway: the line in numbers. Pure geometry (no drawing): plan, heights, portals, stations. Used by the walls, the rails, the train and tools/check-track70.mjs.
// Plan directions: a = 0 heads to +x, a = PI/2 to +z (right turn = a grows). All metres; heights above the floor of the storey.
export const TOP = 3.04, LOW = 0.9;                       // deck of the high line and of the layout
export const PROF = { w: 0.08, h: 0.19 };                  // clearance profile: half width and height over the deck
const D2 = Math.PI / 180;
/** turtle: f(len), r(R, deg), l(R, deg); y = [[mark, height] …] is set afterwards with heights() */
export class Line {
  constructor(x, z, a) { this.x = x; this.z = z; this.a = a; this.L = 0; this.seg = []; this.mark = {}; this.nodes = null; }
  f(len) { if (len < 1e-6) return this; this.seg.push({ s: this.L, len, x: this.x, z: this.z, a: this.a, k: 0 }); this.x += Math.cos(this.a) * len; this.z += Math.sin(this.a) * len; this.L += len; return this; }
  arc(R, deg, k) { const t = deg * D2, len = R * t, cx = this.x - Math.sin(this.a) * R * k, cz = this.z + Math.cos(this.a) * R * k; this.seg.push({ s: this.L, len, x: this.x, z: this.z, a: this.a, k: k / R, cx, cz, R }); this.a += k * t; this.x = cx + Math.sin(this.a) * R * k; this.z = cz - Math.cos(this.a) * R * k; this.L += len; return this; }
  r(R, deg) { return this.arc(R, deg, 1); }
  l(R, deg) { return this.arc(R, deg, -1); }
  m(name) { this.mark[name] = this.L; return this; }
  heights(list) { this.nodes = list; return this; }
  /** height at s: straight ramps, rounded over 0.3 m on both sides of every node */
  y(s) { const N = this.nodes; if (!N) return TOP; const lin = (u) => { if (u <= N[0][0]) return N[0][1]; for (let i = 1; i < N.length; i++) if (u <= N[i][0]) { const [a, p] = N[i - 1], [b, q] = N[i]; return p + ((q - p) * (u - a)) / (b - a || 1); } return N.at(-1)[1]; }; return (lin(s - 0.3) + lin(s - 0.15) + lin(s) + lin(s + 0.15) + lin(s + 0.3)) / 5; }
  at(s) { let i = 0; while (i < this.seg.length - 1 && s >= this.seg[i + 1].s) i++; const q = this.seg[i], u = s - q.s; if (!q.k) return { x: q.x + Math.cos(q.a) * u, z: q.z + Math.sin(q.a) * u, a: q.a, y: this.y(s), k: 0 }; const a = q.a + u * q.k, g = Math.sign(q.k); return { x: q.cx + Math.sin(a) * q.R * g, z: q.cz - Math.cos(a) * q.R * g, a, y: this.y(s), k: q.k }; }
}
const W = Math.PI, N = -Math.PI / 2;
export const HELIX = { x: 67.75, z: 58.95, ri: 0.6, ro: 0.8, n: 7 }, X0 = 69.038, ZS = 60.02, ZN = 51.24, XW = 66.72, XE = 89.32;
/** the ring round the flat, from the points in the railway room and back to them */
export const RING = new Line(X0, ZS, W).f(X0 - 67.84).r(1.12, 90).m('west').f(58.9 - 57.12).m('merge').f(57.12 - 52.34).m('kitchenEnd').r(1.1, 90).m('north').f(88.22 - 67.82).m('bed').r(1.1, 90).f(58.9 - 52.34).r(1.12, 90).m('south').f(88.2 - X0);
/** the way down the spiral, round the layout and up again, as far as the merge on the west wall; after that both routes share the ring */
export const DOWN = (() => { const t = 40.0996, L = new Line(X0, ZS, W).r(1, t).l(1, t).m('s0').r(0.6, 180 + 360 * HELIX.n).m('s1').f(1.25).r(0.8, 75.5225).l(0.8, 75.5225).m('hill').f(71.3 - 70.549).l(1.1, 180).m('back').f(71.3 - 70.3856).l(0.8, 60).r(0.8, 60).m('up0').f(1.25).l(0.8, 360 * HELIX.n).m('up1').r(1.03, 90).m('merge'); const m = L.mark; return L.heights([[0, TOP], [m.s0, TOP], [m.s1, LOW], [m.up0 + 1.25, LOW], [m.up0 + 34.55, TOP - 0.228], [m.merge - 0.66, TOP]]); })();
export const TAIL = RING.L - RING.mark.merge, MERGE = RING.mark.merge;
/** routes start at the points: r = 0 stays upstairs, r = 1 goes down; s < 0 lies before the points (shared) */
export const LEN = [RING.L, DOWN.L + TAIL];
export function pos(r, s) { s = ((s % LEN[r]) + LEN[r]) % LEN[r]; const back = LEN[r] - s; if (r === 0 || back <= TAIL) return RING.at(RING.L - (r ? back : LEN[0] - s)); return DOWN.at(s); }
/** little railbus on the layout: a closed oval round the village */
export const OVAL = new Line(70.8, 57.83, 0).f(0.7).r(0.62, 180).f(0.7).r(0.62, 180).heights([[0, LOW], [99, LOW]]);
/** openings in the walls: axis of the wall as in wall(), c = its middle, m = middle of the opening, r = half width */
export const PORTALS = [
  { axis: 'z', c: 72.8, m: ZN, r: 0.13 }, { axis: 'z', c: 83.1, m: ZN, r: 0.13 }, { axis: 'x', c: 51.6, m: 89.02, r: 0.34 }, { axis: 'x', c: 55.5, m: XE, r: 0.13 },
  { axis: 'z', c: 85.8, m: ZS, r: 0.13 }, { axis: 'z', c: 80.7, m: ZS, r: 0.13 }, { axis: 'z', c: 75.9, m: ZS, r: 0.13 }, { axis: 'x', c: 55.5, m: XW, r: 0.13 }, { axis: 'x', c: 51.6, m: 67.02, r: 0.34 },
];
export const P0 = 2.985, PS = (r) => (r > 0.2 ? 3.1 : 3.16), P1 = (r) => PS(r) + r + 0.004;  // foot, springing and top of an opening
/** stations: s on the ring (stop of the engine), id of the room */
const sx = (x) => RING.mark.north + (x - 67.82), sxs = (x) => RING.mark.south + (88.2 - x);
export const STATIONS = [
  { id: 'ekon', name: 'Konyha', s: MERGE + 57.12 - 52.9, p: [XW, 53.6] }, { id: 'eetk', name: 'Étkező', s: sx(70.6), p: [69.6, ZN] }, { id: 'esza', name: 'Szalon', s: sx(80.9), p: [79.9, ZN] },
  { id: 'eki', name: 'Könyvtár', s: sxs(82.2), p: [83.2, ZS] }, { id: 'ehal', name: 'Főpályaudvar', s: sxs(77.6), p: [78.3, ZS] }, { id: 'evas', name: 'Kékhegy', low: true, s: DOWN.mark.hill + 1.35, p: [71.3, 59.3] },
];
