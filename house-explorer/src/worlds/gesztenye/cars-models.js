// Car models of the artifact "Hárman a házban – autók": the van "Fenyőfa házhoz", the family car, the RC car and its remote.
// Generated from that page's bundle (hence the short names); do not restyle by hand. cars.js places, merges and lights them.
// Every car looks along +x, y = 0 is the ground, metres.
import * as THREE from "../../../vendor/three.module.js";
var document = globalThis.document ?? { createElement: () => ({ width: 1, height: 1, getContext: () => new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ width: 1, addColorStop() {
} })), set: (t, k, v) => (t[k] = v, true) }) }) };
var { MeshStandardMaterial: gn, IcosahedronGeometry: rn, Vector3: F, CylinderGeometry: Dr, Mesh: Ie, Float32BufferAttribute: he, BufferGeometry: ke, ExtrudeGeometry: Os, Vector2: bt, Shape: yi, Triangle: Vi, Plane: ei, Line3: Va, Group: ae, SRGBColorSpace: bn, CanvasTexture: ys, CircleGeometry: $i, RingGeometry: Mo, LatheGeometry: Oa, TubeGeometry: Lr, Curve: $n, ShapeGeometry: Eo, DoubleSide: Mn, Path: Ir, TorusGeometry: On, Color: pe, PlaneGeometry: Pi, BackSide: mn, MeshPhysicalMaterial: za, Matrix4: He } = THREE;
var Qa = 0;
var a_ = 1;
var l_ = new F();
var kd = new Va();
var Ih = new ei();
var Bd = new F();
var ja = new Vi();
var tl = class {
  constructor() {
    this.tolerance = -1, this.faces = [], this.newFaces = [], this.assigned = new el(), this.unassigned = new el(), this.vertices = [];
  }
  setFromPoints(t) {
    if (t.length >= 4) {
      this.makeEmpty();
      for (let n = 0, e = t.length; n < e; n++) this.vertices.push(new Dh(t[n]));
      this.compute();
    }
    return this;
  }
  setFromObject(t) {
    let n = [];
    return t.updateMatrixWorld(true), t.traverse(function(e) {
      let s = e.geometry;
      if (s !== void 0) {
        let r = s.attributes.position;
        if (r !== void 0) for (let o = 0, a = r.count; o < a; o++) {
          let l = new F();
          l.fromBufferAttribute(r, o).applyMatrix4(e.matrixWorld), n.push(l);
        }
      }
    }), this.setFromPoints(n);
  }
  containsPoint(t) {
    let n = this.faces;
    for (let e = 0, s = n.length; e < s; e++) if (n[e].distanceToPoint(t) > this.tolerance) return false;
    return true;
  }
  intersectRay(t, n) {
    let e = this.faces, s = -1 / 0, r = 1 / 0;
    for (let o = 0, a = e.length; o < a; o++) {
      let l = e[o], h = l.distanceToPoint(t.origin), c = l.normal.dot(t.direction);
      if (h > 0 && c >= 0) return null;
      let d = c !== 0 ? -h / c : 0;
      if (!(d <= 0) && (c > 0 ? r = Math.min(d, r) : s = Math.max(d, s), s > r)) return null;
    }
    return s !== -1 / 0 ? t.at(s, n) : t.at(r, n), n;
  }
  intersectsRay(t) {
    return this.intersectRay(t, l_) !== null;
  }
  makeEmpty() {
    return this.faces = [], this.vertices = [], this;
  }
  addVertexToFace(t, n) {
    return t.face = n, n.outside === null ? this.assigned.append(t) : this.assigned.insertBefore(n.outside, t), n.outside = t, this;
  }
  removeVertexFromFace(t, n) {
    return t === n.outside && (t.next !== null && t.next.face === n ? n.outside = t.next : n.outside = null), this.assigned.remove(t), this;
  }
  removeAllVerticesFromFace(t) {
    if (t.outside !== null) {
      let n = t.outside, e = t.outside;
      for (; e.next !== null && e.next.face === t; ) e = e.next;
      return this.assigned.removeSubList(n, e), n.prev = e.next = null, t.outside = null, n;
    }
  }
  deleteFaceVertices(t, n) {
    let e = this.removeAllVerticesFromFace(t);
    if (e !== void 0) if (n === void 0) this.unassigned.appendChain(e);
    else {
      let s = e;
      do {
        let r = s.next;
        n.distanceToPoint(s.point) > this.tolerance ? this.addVertexToFace(s, n) : this.unassigned.append(s), s = r;
      } while (s !== null);
    }
    return this;
  }
  resolveUnassignedPoints(t) {
    if (this.unassigned.isEmpty() === false) {
      let n = this.unassigned.first();
      do {
        let e = n.next, s = this.tolerance, r = null;
        for (let o = 0; o < t.length; o++) {
          let a = t[o];
          if (a.mark === Qa) {
            let l = a.distanceToPoint(n.point);
            if (l > s && (s = l, r = a), s > 1e3 * this.tolerance) break;
          }
        }
        r !== null && this.addVertexToFace(n, r), n = e;
      } while (n !== null);
    }
    return this;
  }
  computeExtremes() {
    let t = new F(), n = new F(), e = [], s = [];
    for (let r = 0; r < 3; r++) e[r] = s[r] = this.vertices[0];
    t.copy(this.vertices[0].point), n.copy(this.vertices[0].point);
    for (let r = 0, o = this.vertices.length; r < o; r++) {
      let a = this.vertices[r], l = a.point;
      for (let h = 0; h < 3; h++) l.getComponent(h) < t.getComponent(h) && (t.setComponent(h, l.getComponent(h)), e[h] = a);
      for (let h = 0; h < 3; h++) l.getComponent(h) > n.getComponent(h) && (n.setComponent(h, l.getComponent(h)), s[h] = a);
    }
    return this.tolerance = 3 * Number.EPSILON * (Math.max(Math.abs(t.x), Math.abs(n.x)) + Math.max(Math.abs(t.y), Math.abs(n.y)) + Math.max(Math.abs(t.z), Math.abs(n.z))), { min: e, max: s };
  }
  computeInitialHull() {
    let t = this.vertices, n = this.computeExtremes(), e = n.min, s = n.max, r = 0, o = 0;
    for (let u = 0; u < 3; u++) {
      let f = s[u].point.getComponent(u) - e[u].point.getComponent(u);
      f > r && (r = f, o = u);
    }
    let a = e[o], l = s[o], h, c;
    r = 0, kd.set(a.point, l.point);
    for (let u = 0, f = this.vertices.length; u < f; u++) {
      let x = t[u];
      if (x !== a && x !== l) {
        kd.closestPointToPoint(x.point, true, Bd);
        let v = Bd.distanceToSquared(x.point);
        v > r && (r = v, h = x);
      }
    }
    r = -1, Ih.setFromCoplanarPoints(a.point, l.point, h.point);
    for (let u = 0, f = this.vertices.length; u < f; u++) {
      let x = t[u];
      if (x !== a && x !== l && x !== h) {
        let v = Math.abs(Ih.distanceToPoint(x.point));
        v > r && (r = v, c = x);
      }
    }
    let d = [];
    if (Ih.distanceToPoint(c.point) < 0) {
      d.push(bi.create(a, l, h), bi.create(c, l, a), bi.create(c, h, l), bi.create(c, a, h));
      for (let u = 0; u < 3; u++) {
        let f = (u + 1) % 3;
        d[u + 1].getEdge(2).setTwin(d[0].getEdge(f)), d[u + 1].getEdge(1).setTwin(d[f + 1].getEdge(0));
      }
    } else {
      d.push(bi.create(a, h, l), bi.create(c, a, l), bi.create(c, l, h), bi.create(c, h, a));
      for (let u = 0; u < 3; u++) {
        let f = (u + 1) % 3;
        d[u + 1].getEdge(2).setTwin(d[0].getEdge((3 - u) % 3)), d[u + 1].getEdge(0).setTwin(d[f + 1].getEdge(1));
      }
    }
    for (let u = 0; u < 4; u++) this.faces.push(d[u]);
    for (let u = 0, f = t.length; u < f; u++) {
      let x = t[u];
      if (x !== a && x !== l && x !== h && x !== c) {
        r = this.tolerance;
        let v = null;
        for (let m = 0; m < 4; m++) {
          let p = this.faces[m].distanceToPoint(x.point);
          p > r && (r = p, v = this.faces[m]);
        }
        v !== null && this.addVertexToFace(x, v);
      }
    }
    return this;
  }
  reindexFaces() {
    let t = [];
    for (let n = 0; n < this.faces.length; n++) {
      let e = this.faces[n];
      e.mark === Qa && t.push(e);
    }
    return this.faces = t, this;
  }
  nextVertexToAdd() {
    if (this.assigned.isEmpty() === false) {
      let t, n = 0, e = this.assigned.first().face, s = e.outside;
      do {
        let r = e.distanceToPoint(s.point);
        r > n && (n = r, t = s), s = s.next;
      } while (s !== null && s.face === e);
      return t;
    }
  }
  computeHorizon(t, n, e, s) {
    this.deleteFaceVertices(e), e.mark = a_;
    let r;
    n === null ? r = n = e.getEdge(0) : r = n.next;
    do {
      let o = r.twin, a = o.face;
      a.mark === Qa && (a.distanceToPoint(t) > this.tolerance ? this.computeHorizon(t, o, a, s) : s.push(r)), r = r.next;
    } while (r !== n);
    return this;
  }
  addAdjoiningFace(t, n) {
    let e = bi.create(t, n.tail(), n.head());
    return this.faces.push(e), e.getEdge(-1).setTwin(n.twin), e.getEdge(0);
  }
  addNewFaces(t, n) {
    this.newFaces = [];
    let e = null, s = null;
    for (let r = 0; r < n.length; r++) {
      let o = n[r], a = this.addAdjoiningFace(t, o);
      e === null ? e = a : a.next.setTwin(s), this.newFaces.push(a.face), s = a;
    }
    return e.next.setTwin(s), this;
  }
  addVertexToHull(t) {
    let n = [];
    return this.unassigned.clear(), this.removeVertexFromFace(t, t.face), this.computeHorizon(t.point, null, t.face, n), this.addNewFaces(t, n), this.resolveUnassignedPoints(this.newFaces), this;
  }
  cleanup() {
    return this.assigned.clear(), this.unassigned.clear(), this.newFaces = [], this;
  }
  compute() {
    let t;
    for (this.computeInitialHull(); (t = this.nextVertexToAdd()) !== void 0; ) this.addVertexToHull(t);
    return this.reindexFaces(), this.cleanup(), this;
  }
};
var bi = class i {
  constructor() {
    this.normal = new F(), this.midpoint = new F(), this.area = 0, this.constant = 0, this.outside = null, this.mark = Qa, this.edge = null;
  }
  static create(t, n, e) {
    let s = new i(), r = new Co(t, s), o = new Co(n, s), a = new Co(e, s);
    return r.next = a.prev = o, o.next = r.prev = a, a.next = o.prev = r, s.edge = r, s.compute();
  }
  getEdge(t) {
    let n = this.edge;
    for (; t > 0; ) n = n.next, t--;
    for (; t < 0; ) n = n.prev, t++;
    return n;
  }
  compute() {
    let t = this.edge.tail(), n = this.edge.head(), e = this.edge.next.head();
    return ja.set(t.point, n.point, e.point), ja.getNormal(this.normal), ja.getMidpoint(this.midpoint), this.area = ja.getArea(), this.constant = this.normal.dot(this.midpoint), this;
  }
  distanceToPoint(t) {
    return this.normal.dot(t) - this.constant;
  }
};
var Co = class {
  constructor(t, n) {
    this.vertex = t, this.prev = null, this.next = null, this.twin = null, this.face = n;
  }
  head() {
    return this.vertex;
  }
  tail() {
    return this.prev ? this.prev.vertex : null;
  }
  length() {
    let t = this.head(), n = this.tail();
    return n !== null ? n.point.distanceTo(t.point) : -1;
  }
  lengthSquared() {
    let t = this.head(), n = this.tail();
    return n !== null ? n.point.distanceToSquared(t.point) : -1;
  }
  setTwin(t) {
    return this.twin = t, t.twin = this, this;
  }
};
var Dh = class {
  constructor(t) {
    this.point = t, this.prev = null, this.next = null, this.face = null;
  }
};
var el = class {
  constructor() {
    this.head = null, this.tail = null;
  }
  first() {
    return this.head;
  }
  last() {
    return this.tail;
  }
  clear() {
    return this.head = this.tail = null, this;
  }
  insertBefore(t, n) {
    return n.prev = t.prev, n.next = t, n.prev === null ? this.head = n : n.prev.next = n, t.prev = n, this;
  }
  insertAfter(t, n) {
    return n.prev = t, n.next = t.next, n.next === null ? this.tail = n : n.next.prev = n, t.next = n, this;
  }
  append(t) {
    return this.head === null ? this.head = t : this.tail.next = t, t.prev = this.tail, t.next = null, this.tail = t, this;
  }
  appendChain(t) {
    for (this.head === null ? this.head = t : this.tail.next = t, t.prev = this.tail; t.next !== null; ) t = t.next;
    return this.tail = t, this;
  }
  remove(t) {
    return t.prev === null ? this.head = t.next : t.prev.next = t.next, t.next === null ? this.tail = t.prev : t.next.prev = t.prev, this;
  }
  removeSubList(t, n) {
    return t.prev === null ? this.head = n.next : t.prev.next = n.next, n.next === null ? this.tail = t.prev : n.next.prev = t.prev, this;
  }
  isEmpty() {
    return this.head === null;
  }
};
var Po = class extends ke {
  constructor(t = []) {
    super();
    let n = [], e = [], r = new tl().setFromPoints(t).faces;
    for (let o = 0; o < r.length; o++) {
      let a = r[o], l = a.edge;
      do {
        let h = l.head().point;
        n.push(h.x, h.y, h.z), e.push(a.normal.x, a.normal.y, a.normal.z), l = l.next;
      } while (l !== a.edge);
    }
    this.setAttribute("position", new he(n, 3)), this.setAttribute("normal", new he(e, 3));
  }
};
var Ee = { coupe70: { overriders: true, hoodTrim: true, slats: 6, length: 4.64, halfWidth: 0.93, frontX: 2.3, rearX: -2.32, axleFrontX: 1.36, axleRearX: -1.36, wheelR: 0.345, tireW: 0.27, trackHalf: 0.775, archR: 0.415, archCY: 0.35, archSegs: 6, archFlare: 0.042, sillY: 0.25, beltY: 0.88, hoodRearY: 0.875, hoodFrontY: 0.8, deckY: 0.905, roofY: 1.35, cowlX: 0.8, wsTopX: 0.1, roofRearX: -0.92, rearGlassBaseX: -1.5, doorFrontX: 0.72, doorRearX: -0.56, ghBaseHalf: 0.855, roofHalf: 0.7, panelT: 0.075, bevel: 0.022, bumperH: 0.15, bumperY: 0.29, bumperOut: 0.07, colors: { body: 3426139, trim: 15001578, chrome: 12962512, glass: 11125204, tire: 1842721, rim: 12567754, rimDark: 7172987, interior: 5593956, seat: 6975866, dark: 1447963, grille: 2237995, chassis: 3883079, spring: 14711631, tail: 13051692, amber: 15763996, lamp: 16184031, engine: 5595243 } } };
var jt = (i2, t, n) => new F(i2, t, n);
var Lt = (i2, t, n) => i2 + (t - i2) * n;
var ci = (i2) => Math.max(0, Math.min(1, i2));
function c_(i2, t = 0.4) {
  let n = new pe(i2.glass);
  t < 1 && n.multiplyScalar(0.5);
  let e = (r, o = {}) => new gn({ color: r, roughness: 0.62, metalness: 0.08, flatShading: true, ...o }), s = (r, o = {}) => new za({ color: r, roughness: 0.5, metalness: 0.1, clearcoat: 0.7, clearcoatRoughness: 0.18, flatShading: true, ...o });
  return { body: s(i2.body), trim: e(i2.trim, { roughness: 0.5 }), chrome: e(i2.chrome, { roughness: 0.3, metalness: 0.6 }), glass: e(n, { roughness: 0.06, metalness: 0.25, transparent: t < 1, opacity: t, depthWrite: t >= 1, envMapIntensity: 1.5 }), tire: e(i2.tire, { roughness: 0.9 }), rim: e(i2.rim, { roughness: 0.4, metalness: 0.35 }), rimDark: e(i2.rimDark), interior: e(i2.interior, { roughness: 0.85 }), seat: e(i2.seat, { roughness: 0.9 }), dark: e(i2.dark, { roughness: 0.9 }), grille: e(i2.grille, { roughness: 0.7 }), chassis: e(i2.chassis, { roughness: 0.75, metalness: 0.2 }), spring: e(i2.spring, { roughness: 0.5, metalness: 0.3 }), engine: e(i2.engine, { roughness: 0.6, metalness: 0.3 }), tail: e(i2.tail, { emissive: i2.tail, emissiveIntensity: 0.25 }), tailDark: e(new pe(i2.tail).multiplyScalar(0.42), { roughness: 0.15, envMapIntensity: 1.3 }), reverse: e(15330543, { roughness: 0.15, emissive: 16777215, emissiveIntensity: 0.08 }), plate: e(14672348, { roughness: 0.5 }), reflector: e(12173512, { roughness: 0.22, metalness: 0.75 }), lampSmoke: e(2896184, { roughness: 0.08, metalness: 0.2, envMapIntensity: 1.4 }), meshBar: e(4869974, { roughness: 0.35, metalness: 0.5, side: Mn }), skid: e(10791343, { roughness: 0.4, metalness: 0.35 }), amber: e(i2.amber, { emissive: i2.amber, emissiveIntensity: 0.25 }), lamp: e(i2.lamp, { emissive: i2.lamp, emissiveIntensity: 0.35, roughness: 0.2 }), roof: s(i2.roof ?? i2.body, i2.roof ? { clearcoat: 0.45 } : {}), pillar: e(i2.pillar ?? i2.body, { roughness: 0.45, metalness: 0.15 }), flare: e(i2.flare ?? i2.trim, { roughness: 0.55 }), bumper: e(i2.bumper ?? i2.trim, { roughness: 0.45, metalness: i2.bumper ? 0.4 : 0.08 }), mirror: e(i2.mirror ?? i2.chrome, { roughness: 0.35, metalness: 0.4 }), stripe: e(i2.stripe ?? i2.trim, { roughness: 0.5 }), caliper: e(i2.caliper ?? i2.rimDark, { roughness: 0.4, emissive: i2.caliper ?? 0, emissiveIntensity: i2.caliper ? 0.12 : 0 }), disc: e(6119784, { roughness: 0.35, metalness: 0.6 }) };
}
function Re(i2, t, n) {
  let e = new Ie(i2, t);
  return e.castShadow = true, e.receiveShadow = true, n && (e.name = n), e;
}
function xe(i2, t, n) {
  return Re(new Po(i2.map((e) => e.isVector3 ? e : jt(...e))), t, n);
}
function lt(i2, t, n, e, s, r, o, a, l) {
  let h = [];
  for (let c of [i2, t]) for (let d of [n, e]) for (let u of [s, r]) {
    let f = c === i2 ? 1 : -1, x = d === n ? 1 : -1, v = u === s ? 1 : -1;
    h.push(jt(c + f * o, d, u), jt(c, d + x * o, u), jt(c, d, u + v * o));
  }
  return xe(h, a, l);
}
function Lh(i2, t, n, e, s, r, o, a = 0.018, l = 0.012) {
  let h = s * (r - 0.02), c = s * (r + l);
  return xe([[i2, t - a / 2, h], [i2, t + a / 2, h], [n, e - a / 2, h], [n, e + a / 2, h], [i2 + Math.sign(n - i2) * 0.01, t - a / 2 + 4e-3, c], [i2 + Math.sign(n - i2) * 0.01, t + a / 2 - 4e-3, c], [n - Math.sign(n - i2) * 0.01, e - a / 2 + 4e-3, c], [n - Math.sign(n - i2) * 0.01, e + a / 2 - 4e-3, c]], o, "crease");
}
function ln(i2, t, n, e, s, r, o, a, l) {
  let h = [[n + o, s], [n, s + o], [n, r - o], [n + o, r], [e - o, r], [e, r - o], [e, s + o], [e - o, s]], c = [];
  for (let d of [i2, t]) for (let [u, f] of h) c.push(jt(d, u, f));
  return xe(c, a, l);
}
function Do(i2, t, n, e, s, r) {
  let o = new yi(i2.map(([h, c]) => new bt(h, c))), a = Math.max(1e-3, Math.abs(n - t) - 2 * e), l = new Os(o, { depth: a, bevelEnabled: e > 0, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 1 });
  return l.translate(0, 0, Math.min(t, n) + e), Re(l, s, r);
}
function zd(i2, t, n, e, s, r) {
  let o = new yi(i2.map(([h, c]) => new bt(h, -c))), a = Math.max(1e-3, n - t - 2 * e), l = new Os(o, { depth: a, bevelEnabled: e > 0, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 1 });
  return l.rotateX(-Math.PI / 2), l.translate(0, t + e, 0), Re(l, s, r);
}
function Uh(i2, t, n, e) {
  let s = new Eo(new yi(i2.map(([a, l]) => new bt(a, l)))), r = s.attributes.position;
  for (let a = 0; a < r.count; a++) r.setZ(a, t(r.getY(a)));
  s.computeVertexNormals();
  let o = Re(s, n, e);
  return o.material = n, o.castShadow = false, o;
}
function Lo(i2, t, n, e, s, r) {
  let o = new ke();
  return o.setAttribute("position", new he([...i2, ...t, ...n, ...i2, ...n, ...e], 3)), o.computeVertexNormals(), Re(o, s, r);
}
function zr(i2, t, n, e, s, r, o, a, l, h = 0, c = 1) {
  let d = [], f = (p, M) => {
    let y = M[0] - p[0], b = M[1] - p[1], N = Math.hypot(y, b);
    if (N < 0.012) return;
    let C = -b / N * o / 2, U = y / N * o / 2, k = [[p[0] + C, p[1] + U], [p[0] - C, p[1] - U], [M[0] - C, M[1] - U], [M[0] + C, M[1] + U]];
    for (let w of c > 0 == y > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) d.push(i2, k[w][1], k[w][0]);
  }, x = (p) => h * Math.max(0, 1 - Math.min(p - e, s - p) / Math.max(h, 1e-6));
  for (let p of [1, -1]) for (let M = e - (n - t) / 0.62; M < s + (n - t) / 0.62; M += r) {
    let y = null, b = 60;
    for (let N = 0; N <= b; N++) {
      let C = Lt(t, n, N / b), U = M + p * (C - (p > 0 ? t : n)) / 0.62 * 1;
      U >= e && U <= s && C >= t + x(U) && C <= n - x(U) ? (y ?? (y = [[U, C], null]), y[1] = [U, C]) : y?.[1] && (f(...y), y = null);
    }
    y?.[1] && f(...y);
  }
  let v = new ke();
  v.setAttribute("position", new he(d, 3)), v.computeVertexNormals();
  let m = Re(v, a, l);
  return m.castShadow = false, m;
}
function Qe(i2, t, n, e, s, r) {
  return Re(new Dr(i2, t, n, e), s, r);
}
function ii(i2, t, n, e, s, r) {
  let o = jt(...i2), a = jt(...t), l = a.clone().sub(o), h = Qe(n, n, l.length(), e, s, r);
  return h.position.copy(o).addScaledVector(l, 0.5), h.quaternion.setFromUnitVectors(jt(0, 1, 0), l.normalize()), h;
}
function Io(i2) {
  let t = [...i2].sort((r, o) => r[0] - o[0]), n = t.length, e = [], s = [];
  for (let r = 0; r < n - 1; r++) e.push((t[r + 1][1] - t[r][1]) / (t[r + 1][0] - t[r][0]));
  for (let r = 0; r < n; r++) r === 0 ? s.push(e[0] ?? 0) : r === n - 1 ? s.push(e[n - 2]) : s.push(e[r - 1] * e[r] <= 0 ? 0 : Math.sign(e[r]) * Math.min((Math.abs(e[r - 1]) + Math.abs(e[r])) / 2, 3 * Math.abs(e[r - 1]), 3 * Math.abs(e[r])));
  return (r) => {
    if (r <= t[0][0]) return t[0][1];
    if (r >= t[n - 1][0]) return t[n - 1][1];
    let o = 0;
    for (; r > t[o + 1][0]; ) o++;
    let a = t[o + 1][0] - t[o][0], l = (r - t[o][0]) / a, h = l * l, c = h * l;
    return (2 * c - 3 * h + 1) * t[o][1] + (c - 2 * h + l) * a * s[o] + (-2 * c + 3 * h) * t[o + 1][1] + (c - h) * a * s[o + 1];
  };
}
function h_(i2, t = {}) {
  let n = i2.halfWidth, e = i2.frontX, s = i2.rearX, r = t.noseLen ?? 0.28, o = t.tailLen ?? 0.28, a = t.noseW ?? 0.8, l = t.tailW ?? 0.82, h = t.noseDrop ?? 0.07, c = t.tailDrop ?? 0.07, d = t.crown ?? 0.012, u = i2.hoodFrontY, f = i2.hoodRearY, x = i2.beltY, v = i2.deckY, m = i2.rearGlassBaseX, p = i2.cowlX, M = (N) => {
    let C = [...N].sort((k, w) => w[0] - k[0]), U = [];
    for (let k of C) (!U.length || U[U.length - 1][0] - k[0] > 0.02) && U.push(k);
    return U;
  }, y = (N, C) => n * (N + (1 - N) * C), b = M([[e, u - h], [e - r * 0.35, u - h * 0.3], [e - r, u], [p, f], [0, x], [m, v], [s + o, v], [s + o * 0.35, v - c * 0.3], [s, v - c]]);
  return { wMax: M([[e, n * a], [e - r * 0.2, y(a, 0.55)], [e - r * 0.55, y(a, 0.85)], [e - r * 1.3, n], [0, n * (t.waistW ?? 0.985)], [s + o * 1.3, n], [s + o * 0.55, y(l, 0.85)], [s + o * 0.2, y(l, 0.55)], [s, n * l]]), yShoulder: b, yCentre: b.map(([N, C]) => [N, C + d]), yWaist: M([[e, Lt(i2.bumperY, u - h, 0.45)], [i2.axleFrontX, Lt(i2.sillY, u, 0.55)], [0, Lt(i2.sillY, x, 0.58)], [i2.axleRearX, Lt(i2.sillY, v, 0.58)], [s, Lt(i2.bumperY, v - c, 0.5)]]), wInner: M([[e, n * (a - 0.2)], [e - r, n * 0.8], [p, i2.ghBaseHalf - 0.01], [m, i2.ghBaseHalf - 0.01], [s + o, n * 0.8], [s, n * (l - 0.2)]]), noseLen: r, tailLen: o, bottomNose: i2.bumperY, bottomTail: i2.bumperY + 0.03, tipScale: t.tipScale ?? 0.86, tipLen: t.tipLen ?? 0.07 };
}
var Ji = 3;
function nl(i2) {
  let t = [], n = i2.length;
  for (let e = 0; e < n - 1; e++) {
    let s = i2[Math.max(0, e - 1)], r = i2[e], o = i2[e + 1], a = i2[Math.min(n - 1, e + 2)];
    for (let l = 0; l < Ji; l++) {
      let h = l / Ji, c = h * h, d = c * h;
      t.push([0, 1].map((u) => 0.5 * (2 * r[u] + (-s[u] + o[u]) * h + (2 * s[u] - 5 * r[u] + 4 * o[u] - a[u]) * c + (-s[u] + 3 * r[u] - 3 * o[u] + a[u]) * d)));
    }
  }
  return t.push([...i2[n - 1]]), t;
}
var d_ = (i2, t) => t ? i2.map(([n, e]) => [n, Math.min(t[1], Math.max(t[0], e))]) : i2;
function Nh(i2, t, n, e, s, r, o) {
  let a = (v) => nl(t(v));
  n *= Ji, e *= Ji;
  let h = i2.map((v, m) => {
    let p = a(v), M = a(v + (m === i2.length - 1 ? 0 : 3e-3)), y = a(v - (m === 0 ? 0 : 3e-3)), b = p.length, N = p.map(([k, w], _) => {
      let L = Math.max(0, _ - 1), S = Math.min(b - 1, _ + 1), H = p[S][0] - p[L][0], tt = p[S][1] - p[L][1], at = (At) => {
        let Ft = (M[_][At] - p[_][At]) / 3e-3, qt = (p[_][At] - y[_][At]) / 3e-3;
        return m === 0 ? Ft : m === i2.length - 1 ? qt : Math.abs(Ft) > 6 || Math.abs(qt) > 6 ? Math.abs(Ft) < Math.abs(qt) ? Ft : qt : (Ft + qt) / 2;
      }, J = at(0), it = at(1), K = [tt * J - H * it, H, -tt], Et = Math.hypot(...K) || 1;
      return [k, w, -K[0] / Et, -K[1] / Et, -K[2] / Et];
    }), C = (k, w) => {
      let _ = 0;
      for (; _ < b - 1 && N[_ + 1][1] < k; ) _++;
      if (w) {
        if (N[0][1] >= k) return;
      } else return;
      let L = N[_], S = N[Math.min(b - 1, _ + 1)], H = ci((k - L[1]) / Math.max(1e-6, S[1] - L[1])), tt = L.map((at, J) => Lt(at, S[J], H));
      for (let at = 0; at <= _; at++) N[at] = tt;
    }, U = o && o(v);
    return U != null && C(U, true), r && (N = N.map(([k, w, ..._]) => [k, Math.min(r[1], Math.max(r[0], w)), ..._])), N;
  }), c = [], d = [], u = [], f = e - n + 1;
  for (let v of s) {
    let m = c.length / 3;
    h.forEach((p, M) => {
      for (let y = n; y <= e; y++) {
        let b = p[y];
        c.push(i2[M], b[1], v * b[0]), d.push(b[2], b[3], v * b[4]);
      }
    });
    for (let p = 0; p < i2.length - 1; p++) for (let M = 0; M < f - 1; M++) {
      let y = m + p * f + M, b = y + 1, N = y + f, C = N + 1;
      v > 0 ? u.push(y, C, b, y, N, C) : u.push(y, b, C, y, C, N);
    }
  }
  let x = new ke();
  return x.setAttribute("position", new he(c, 3)), x.setAttribute("normal", new he(d, 3)), x.setIndex(u), x;
}
function u_(i2, t, n = 1, e) {
  let s = d_(nl(t), e).filter((h, c, d) => c === 0 || Math.hypot(h[0] - d[c - 1][0], h[1] - d[c - 1][1]) > 1e-4), r = [...s.map(([h, c]) => [h, c]), ...[...s].reverse().map(([h, c]) => [-h, c])], o = new Eo(new yi(r.map(([h, c]) => new bt(h, c)))), a = o.attributes.position;
  for (let h = 0; h < a.count; h++) {
    let c = a.getX(h), d = a.getY(h);
    a.setXYZ(h, i2, d, c);
  }
  let l = o.index.array;
  if (n > 0) for (let h = 0; h < l.length; h += 3) {
    let c = l[h + 1];
    l[h + 1] = l[h + 2], l[h + 2] = c;
  }
  return o.computeVertexNormals(), o;
}
function Od(i2, t, n) {
  let e = [];
  for (let s = 0; s <= i2.archSegs; s++) {
    let r = s / i2.archSegs, o = n > 0 ? Math.PI * (1 - r) : Math.PI * r;
    e.push([t + i2.archR * Math.cos(o), i2.archCY + i2.archR * Math.sin(o)]);
  }
  return [[n > 0 ? t - i2.archR : t + i2.archR, i2.sillY], ...e, [n > 0 ? t + i2.archR : t - i2.archR, i2.sillY]];
}
function il(i2 = "coupe70", t = {}) {
  let n = typeof i2 == "string" ? Ee[i2] : i2, e = { ...n, ...t, colors: { ...n.colors, ...t.colors || {} } };
  e.style = e.style || "notch", e.grilleInset ?? (e.grilleInset = 0.12), e.slatInset ?? (e.slatInset = 0.33), e.headR ?? (e.headR = 0.095), e.headInset ?? (e.headInset = 0.21), e.grilleChamfer ?? (e.grilleChamfer = 0.01), e.hoodBulge ?? (e.hoodBulge = true), e.drive ?? (e.drive = "rwd"), e.grille ?? (e.grille = true), e.headShape ?? (e.headShape = "round"), e.engine ?? (e.engine = "front"), e.rimRatio ?? (e.rimRatio = 0.6), e.whiteWall ?? (e.whiteWall = true), e.rimStyle ?? (e.rimStyle = "dish"), e.spokes ?? (e.spokes = 10), e.fenderCrown ?? (e.fenderCrown = 0), e.wing ?? (e.wing = false), e.intakes ?? (e.intakes = false), e.diffuser ?? (e.diffuser = false), e.topPipes ?? (e.topPipes = false), e.autoLoft && !e.loft && (e.loft = h_(e, e.autoLoft)), e.markers ?? (e.markers = true), e.indicators ?? (e.indicators = true), e.sideIntake ?? (e.sideIntake = false), e.tailMesh ?? (e.tailMesh = false), e.skirt ?? (e.skirt = 0), e.glassOpacity ?? (e.glassOpacity = 0.4);
  let s = c_(e.colors, e.glassOpacity), r = e.style === "notch", o = e.style === "hatch", a = e.style === "pickup", l = e.style === "spyder", h = r || l, c = e.halfWidth, d = e.panelT, u = e.bevel, f = (g) => e.roofY - (e.roofDrop ?? 0) * ci((e.wsTopX - g) / (e.wsTopX - e.roofRearX)), x = f(e.roofRearX), v = (g) => Lt(e.ghBaseHalf, e.roofHalf, ci((g - e.beltY) / (e.roofY - e.beltY))), m = (g) => Lt(e.cowlX, e.wsTopX, (g - e.beltY) / (e.roofY - e.beltY)), p = e.axleFrontX + e.archR + e.archFlare + 0.03, M = e.axleRearX - e.archR - e.archFlare - 0.03, y = e.frontX - p, b = M - e.rearX, N = e.doorRearX - 8e-3, C = e.rearX + 0.04, U = (g) => Lt(e.beltY, e.deckY, ci((g - N) / (C - N))), k = e.hoodHalf ?? c - d - 6e-3, w = e.cowlX + 0.065, _ = e.frontX - 0.015, L = (g) => Lt(e.hoodRearY, e.hoodFrontY, (g - w) / (_ - w)), S = e.loft ? (() => {
    let g = e.loft, A = Io(g.wMax), R = Io(g.yShoulder), P = Io(g.yCentre), D = Io(g.yWaist), z = Io(g.wInner), O = e.frontX - g.noseLen, j = e.rearX + g.tailLen, X = (It) => {
      for (let Xt of [e.axleFrontX, e.axleRearX]) {
        let te = It - Xt;
        if (Math.abs(te) < e.archR) return e.archCY + Math.sqrt(e.archR * e.archR - te * te);
      }
      return null;
    }, nt = /* @__PURE__ */ new Map(), $ = {}, G = (It) => {
      let Xt = It.toFixed(5);
      if (nt.has(Xt)) return nt.get(Xt);
      let te = A(It), we = R(It), ge = P(It), nn = l ? It < e.doorFrontX && It > e.doorRearX : It < e.cowlX + 0.06 && It > e.rearGlassBaseX, Ue = Math.min(O, g.bottomNoseX ?? O), Cn = It > Ue ? Lt(e.sillY, g.bottomNose, ((It - Ue) / (e.frontX - Ue)) ** 0.7) : It < j ? Lt(e.sillY, g.bottomTail, (j - It) / g.tailLen) : e.sillY, Pe = [[te - 0.06, Cn]];
      Pe.push([te, Math.max(D(It), Cn + 0.012)]), Pe.push([te - 0.022, Math.max(we - 0.1, Pe[1][1] + 0.012)]), Pe.push([te - 0.065, Math.max(we, Pe[2][1] + 0.01)]);
      let Un = z(It), Nn = nn ? Pe[3][1] - 0.03 : Lt(ge, Pe[3][1], 0.5);
      if (Pe.push([Lt(Un, te - 0.065, 0.45), Lt(Nn, Pe[3][1], 0.75)]), Pe.push([Un, Nn]), Pe.push([Un * 0.5, ge + 4e-3], [0, ge + 8e-3]), g.tipScale && g.tipScale < 1) {
        let jn = g.tipLen ?? 0.07, Fn = Math.max(0, (It - (e.frontX - jn)) / jn, (e.rearX + jn - It) / jn);
        if (Fn > 0) {
          let yn = Lt(1, g.tipScale, Math.min(1, Fn) ** 1.5), oi = (Pe[0][1] + Pe[7][1]) / 2;
          for (let qn of Pe) qn[0] *= yn, qn[1] = oi + (qn[1] - oi) * yn;
        }
      }
      return nt.set(Xt, Pe), Pe;
    }, ot = [];
    for (let It = e.rearX; It <= e.frontX + 1e-6; It += 0.06) ot.push(It);
    for (let It of [e.axleFrontX, e.axleRearX]) {
      for (let Xt = 1; Xt < 18; Xt++) ot.push(It + e.archR * Math.cos(Math.PI * Xt / 18));
      for (let Xt of [-1, 1]) ot.push(It + Xt * (e.archR - 8e-4), It + Xt * (e.archR + 8e-4));
    }
    ot.sort((It, Xt) => It - Xt);
    let rt = (It, Xt) => [It, ...ot.filter((te) => te > It + 4e-3 && te < Xt - 4e-3), Xt], ht = s.body.clone();
    ht.flatShading = false, ht.side = Mn, ht.shadowSide = mn, s.skin = ht;
    let Z = (It, Xt, te, we, ge, nn, Ue, Cn) => {
      let Pe = Re(Nh(rt(It, Xt), G, te, we, ge, Cn, X), nn === s.body ? ht : nn, Ue);
      return Pe.receiveShadow = false, Pe;
    }, dt = 6e-3, mt = 0.014, gt = 2 * Ji + 1, Vt = (It, Xt, te, we, ge) => {
      let nn = Nh(rt(It, Xt), G, 5, 7, [1, -1], null, X), Ue = nn.attributes.position, Cn = nn.attributes.normal, Pe = Ue.count / 2 / gt;
      for (let le = 0; le < 2; le++) for (let Ne = 0; Ne < Pe; Ne++) {
        let Xe = (le * Pe + Ne) * gt, ui = Math.hypot(Ue.getY(Xe + 1) - Ue.getY(Xe), Ue.getZ(Xe + 1) - Ue.getZ(Xe)), Oe = Math.min(0.8, dt / Math.max(ui, 1e-4));
        Ue.setXYZ(Xe, Ue.getX(Xe), Lt(Ue.getY(Xe), Ue.getY(Xe + 1), Oe), Lt(Ue.getZ(Xe), Ue.getZ(Xe + 1), Oe));
      }
      let Un = (le) => [Ue.getX(le) - Cn.getX(le) * mt, Ue.getY(le) - Cn.getY(le) * mt, Ue.getZ(le) - Cn.getZ(le) * mt], Nn = (le) => [Ue.getX(le), Ue.getY(le), Ue.getZ(le)], jn = [];
      for (let le = 0; le < Ue.count; le++) jn.push(...Un(le));
      let Fn = new ke();
      Fn.setAttribute("position", new he(jn, 3));
      let yn = nn.index.array, oi = [];
      for (let le = 0; le < yn.length; le += 3) oi.push(yn[le], yn[le + 2], yn[le + 1]);
      Fn.setIndex(oi), Fn.computeVertexNormals();
      let qn = [], Fi = (le, Ne) => qn.push(...Nn(le), ...Un(le), ...Un(Ne), ...Nn(le), ...Un(Ne), ...Nn(Ne));
      for (let le = 0; le < 2; le++) {
        for (let Ne = 0; Ne < Pe - 1; Ne++) Fi((le * Pe + Ne) * gt, (le * Pe + Ne + 1) * gt);
        for (let Ne of [0, Pe - 1]) for (let Xe = 0; Xe < gt - 1; Xe++) Fi((le * Pe + Ne) * gt + Xe, (le * Pe + Ne) * gt + Xe + 1);
      }
      let Ye = new ke();
      return Ye.setAttribute("position", new he(qn, 3)), Ye.computeVertexNormals(), [Re(nn, ht, ge), Re(Ye, ht, ge + "Rim"), Re(Fn, s.interior, ge + "Inner")].map((le) => (le.geometry.translate(te, we, 0), le.receiveShadow = false, le));
    }, wt = (It, Xt, te, we, ge) => {
      let nn = [], Ue = $.gutter ?? ($.gutter = (() => {
        let Ye = s.dark.clone();
        return Ye.side = Mn, Ye;
      })()), Cn = 0.024, Pe = 0.045, Un = Nh(rt(It, Xt), G, 5, 7, [1, -1], null, X), Nn = Un.attributes.position, jn = Un.attributes.normal, Fn = Nn.count / 2 / gt, yn = (Ye, le) => new F(Nn.getX(Ye) - jn.getX(Ye) * le, Nn.getY(Ye) - jn.getY(Ye) * le, Nn.getZ(Ye) - jn.getZ(Ye) * le), oi = (Ye) => {
        for (let le = 0; le < Ye.length - 1; le++) for (let Ne = 0; Ne < 2; Ne++) {
          let [Xe, ui, Oe, vn] = [Ye[le][Ne], Ye[le][Ne + 1], Ye[le + 1][Ne + 1], Ye[le + 1][Ne]];
          nn.push(...Xe, ...ui, ...Oe, ...Xe, ...Oe, ...vn);
        }
      };
      for (let Ye = 0; Ye < 2; Ye++) {
        let le = [];
        for (let Ne = 0; Ne < Fn; Ne++) {
          let Xe = (Ye * Fn + Ne) * gt, ui = yn(Xe, 1e-3), Oe = yn(Xe, Cn), vn = yn(Xe + 1, Cn).sub(Oe).normalize();
          le.push([ui, Oe, Oe.clone().addScaledVector(vn, Pe)]);
        }
        oi(le);
        for (let [Ne, Xe, ui] of [[te, Fn - 1, -1], [we, 0, 1]]) if (Ne) {
          let Oe = [];
          for (let vn = 0; vn < gt; vn++) {
            let Gn = (Ye * Fn + Xe) * gt + vn, ss = yn(Gn, 1e-3), rs = yn(Gn, Cn), cu = (Ye * Fn + Xe + ui) * gt + vn, hu = yn(cu, Cn).sub(rs).normalize();
            Oe.push([ss, rs, rs.clone().addScaledVector(hu, Pe)]);
          }
          oi(Oe);
        }
      }
      let qn = new ke();
      qn.setAttribute("position", new he(nn, 3)), qn.computeVertexNormals();
      let Fi = Re(qn, Ue, ge);
      return Fi.castShadow = false, Fi.receiveShadow = false, Fi;
    }, St = (It, Xt) => {
      let te = nl(G(It)), we = Math.abs(Xt);
      for (let ge = te.length - 1; ge > 3 * Ji; ge--) if (we >= te[ge][0] && we <= te[ge - 1][0]) return Lt(te[ge][1], te[ge - 1][1], (we - te[ge][0]) / Math.max(1e-6, te[ge - 1][0] - te[ge][0]));
      return te[3 * Ji][1];
    }, Dt = (It, Xt) => {
      let te = nl(G(It));
      for (let we = 0; we < 3 * Ji; we++) {
        let [ge, nn] = te[we], [Ue, Cn] = te[we + 1];
        if (Xt >= nn && Xt <= Cn) return Lt(ge, Ue, (Xt - nn) / Math.max(1e-6, Cn - nn));
      }
      return Xt < te[0][1] ? te[0][0] : te[3 * Ji][0];
    };
    return { prof: G, wMax: A, yS: R, yC: P, noseX: O, tailX: j, skin: Z, lid: Vt, gutter: wt, topAt: St, zAt: Dt, ribbon: (It, Xt, te, we, ge, nn, Ue, Cn, Pe) => {
      let Un = It > 0 ? e.frontX : e.rearX, Nn = [], jn = (ge(0) + nn(0)) / 2, Fn = Dt(Un, jn), yn = 6, oi = 12, qn = Math.max(0.01, Fn - te), Fi = qn + we;
      for (let Oe = 0; Oe <= yn; Oe++) {
        let vn = Oe / yn * qn / Fi;
        Nn.push([vn, () => Un + It * Ue, (Gn) => Math.min(Lt(te, Fn, Oe / yn), Dt(Un, Gn)) + (Oe === yn ? Ue * 0.7 : 0)]);
      }
      for (let Oe = 1; Oe <= oi; Oe++) {
        let vn = we * Oe / oi, Gn = (qn + vn) / Fi, ss = Un - It * vn;
        Nn.push([Gn, () => ss + It * Ue * 0.5 * (1 - Oe / oi), (rs) => Dt(ss, rs) + Ue]);
      }
      let Ye = [], le = [], Ne = 4;
      for (let [Oe, vn, Gn] of Nn) for (let ss = 0; ss < Ne; ss++) {
        let rs = Lt(ge(Oe), nn(Oe), ss / (Ne - 1));
        Ye.push(vn(), rs, Xt * Gn(rs));
      }
      for (let Oe = 0; Oe < Nn.length - 1; Oe++) for (let vn = 0; vn < Ne - 1; vn++) {
        let Gn = Oe * Ne + vn;
        le.push(Gn, Gn + Ne, Gn + 1, Gn + 1, Gn + Ne, Gn + Ne + 1);
      }
      let Xe = new ke();
      Xe.setAttribute("position", new he(Ye, 3)), Xe.setIndex(le), Xe.computeVertexNormals(), $[Pe] ?? ($[Pe] = (() => {
        let Oe = Cn.clone();
        return Oe.side = Mn, Oe.flatShading = false, Oe;
      })());
      let ui = Re(Xe, $[Pe], Pe);
      return ui.castShadow = false, ui.receiveShadow = false, ui;
    }, cap: (It, Xt, te, we) => {
      let ge = Re(u_(It, G(It), te, we), ht, Xt);
      return ge.receiveShadow = false, ge;
    } };
  })() : null, H = S && e.style === "hatch" ? (() => {
    let g = S.prof(e.rearX);
    return Math.min(Math.max(e.bumperY + e.bumperH + 0.02, g[0][1] + 0.16), g[2][1] - 0.12);
  })() : 0, tt = H ? new ae() : null;
  tt && (tt.name = "tailgateDeco");
  let at = new ae();
  at.name = "vehicle";
  let J = new ae();
  J.name = "chassis";
  let it = new ae();
  it.name = "body", at.add(J, it);
  let K = {}, Et = { head: [], tail: [] };
  for (let g of [1, -1]) {
    let A = g * c, R = g * (c - d), P = g > 0 ? "R" : "L";
    if (S) {
      it.add(S.skin(e.doorFrontX + 8e-3, S.noseX, 0, 5, [g], s.body, "fender" + P)), it.add(S.skin(S.tailX, e.doorRearX - 8e-3, 0, 5, [g], s.body, "quarter" + P));
      let ot = e.axleRearX + e.archR + 0.03, rt = e.axleFrontX - e.archR - 0.03, ht = S.wMax(0) - 0.06;
      if (e.archFlare > 0) for (let Z of [e.axleFrontX, e.axleRearX]) {
        let mt = e.archR, gt = e.archR + e.archFlare, Vt = (wt, St) => S.zAt(wt, St);
        for (let wt = 0; wt < 10; wt++) {
          let St = [];
          for (let Dt of [Math.PI * wt / 10, Math.PI * (wt + 1) / 10]) for (let ve of [mt, gt]) {
            let It = Z + ve * Math.cos(Dt), Xt = e.archCY + ve * Math.sin(Dt), te = Vt(It, Xt);
            St.push(jt(It, Xt, g * (te + 0.014)), jt(It, Xt, g * (te - 0.03)));
          }
          it.add(xe(St, s.flare, "flare" + P));
        }
        for (let wt of [1, -1]) {
          let St = Z + wt * mt, Dt = Z + wt * gt, ve = [];
          for (let It of [St, Dt]) for (let Xt of [e.sillY, e.archCY]) {
            let te = Vt(It, Xt);
            ve.push(jt(It, Xt, g * (te + 0.014)), jt(It, Xt, g * (te - 0.03)));
          }
          it.add(xe(ve, s.flare, "flareLeg" + P));
        }
      }
      if (e.rearDoorX != null) {
        for (let [mt, gt] of [[e.rearDoorX, "rearDoorSeam"], [e.doorRearX - 4e-3, "bSeam"]]) {
          let Vt = S.prof(mt);
          for (let wt = 0; wt < 3; wt++) {
            let St = Math.max(Vt[wt][1], e.sillY + 0.06), Dt = Math.min(Vt[wt + 1][1], e.beltY - 0.01);
            Dt > St && it.add(ii([mt, St, g * (S.zAt(mt, St) + 2e-3)], [mt, Dt, g * (S.zAt(mt, Dt) + 2e-3)], 5e-3, 4, s.dark, gt + P));
          }
        }
        let Z = e.beltY - 0.1, dt = e.doorRearX - 0.2;
        it.add(lt(dt - 0.08, dt + 0.08, Z - 0.012, Z + 0.012, g * (S.zAt(dt, Z) - 0.01), g * (S.zAt(dt, Z) + 0.01), 4e-3, s.chrome, "rearHandle" + P));
      }
      if (e.skirt > 0 && it.add(lt(ot, rt, e.sillY - 0.025, e.sillY + 0.05, g > 0 ? ht - 0.05 : -ht - 0.02, g > 0 ? ht + 0.02 : -ht + 0.05, 0.012, s.flare, "skirt" + P)), e.sideIntake && l) {
        let Z = e.doorRearX - 0.04, dt = e.axleRearX + e.archR + 0.03, mt = e.sillY + 0.12, gt = e.beltY - 0.04, Vt = (St) => g * (S.wMax(St) + 4e-3), wt = (St) => g * (S.wMax(St) - 0.07);
        it.add(xe([[Z, gt, Vt(Z)], [Z - 0.08, mt, Vt(Z)], [dt, mt + 0.03, Vt(dt)], [dt + 0.06, gt - 0.05, Vt(dt)], [Z - 0.02, gt - 0.02, wt(Z)], [Z - 0.09, mt + 0.02, wt(Z)], [dt + 0.02, mt + 0.04, wt(dt)], [dt + 0.07, gt - 0.07, wt(dt)]], s.dark, "sideIntake" + P));
      }
    }
    let D = e.doorFrontX + 8e-3;
    if (!S) {
      let ot = [[D, e.sillY + 0.03], ...Od(e, e.axleFrontX, 1), [e.frontX - 0.05, e.sillY + 0.09], [e.frontX, e.bumperY + 0.2], [e.frontX, e.hoodFrontY - 0.03], [e.frontX - 0.05, e.hoodFrontY], [D, e.hoodRearY]];
      it.add(Do(ot, R, A, u, s.body, "fender" + P)), it.add(Lh(D + 0.01, e.hoodRearY - 0.03, e.frontX - 0.04, e.hoodFrontY - 0.03, g, c, s.body));
      let rt = e.doorRearX - 8e-3, ht = [[rt, e.sillY + 0.03], ...Od(e, e.axleRearX, -1), [e.rearX + 0.05, e.sillY + 0.09], [e.rearX, e.bumperY + 0.2], [e.rearX, e.deckY - 0.03], [e.rearX + 0.04, e.deckY], [rt, e.beltY]];
      if (it.add(Do(ht, R, A, u, s.body, "quarter" + P)), it.add(Lh(rt - 0.01, e.beltY - 0.03, e.rearX + 0.03, e.deckY - 0.03, g, c, s.body)), e.archFlare > 1e-3) for (let [mt, gt] of [[e.axleFrontX, "F"], [e.axleRearX, "R"]]) {
        let Vt = [], wt = [];
        for (let Dt = 0; Dt <= e.archSegs; Dt++) {
          let ve = Math.PI * (Dt / e.archSegs);
          Vt.push([mt + (e.archR + e.archFlare) * Math.cos(ve), e.archCY + (e.archR + e.archFlare) * Math.sin(ve)]), wt.push([mt + e.archR * Math.cos(ve), e.archCY + e.archR * Math.sin(ve)]);
        }
        Vt[0][1] = wt[0][1] = e.sillY + 0.03, Vt[e.archSegs][1] = wt[e.archSegs][1] = e.sillY + 0.03, Vt[0][0] += 0.03, Vt[e.archSegs][0] -= 0.03;
        let St = [...Vt, ...wt.reverse()];
        it.add(Do(St, g * (c - 0.03), g * (c + 0.022), 8e-3, s.flare, "flare" + gt + P));
      }
      let Z = e.axleRearX + e.archR + 0.02, dt = e.axleFrontX - e.archR - 0.02;
      if (it.add(lt(Z, dt, e.sillY - 0.01, e.sillY + 0.06, g > 0 ? c - 0.09 : -c, g > 0 ? c : -c + 0.09, 0.015, s.body, "rocker" + P)), e.skirt > 0 ? it.add(lt(Z - 0.03, dt + 0.03, e.sillY - 0.02, e.sillY + e.skirt, g > 0 ? c - 0.03 : -c - 0.018, g > 0 ? c + 0.018 : -c + 0.03, 0.012, s.flare, "skirt" + P)) : it.add(lt(Z - 0.02, dt + 0.02, e.sillY + 0.025, e.sillY + 0.05, g > 0 ? c - 0.01 : -c - 0.012, g > 0 ? c + 0.012 : -c + 0.01, 4e-3, s.flare, "stripe" + P)), e.rubStrip) for (let [mt, gt] of [[e.doorFrontX + 0.012, e.frontX - 0.12], [e.rearX + 0.12, e.doorRearX - 0.012]]) it.add(lt(mt, gt, e.rubStrip - 0.028, e.rubStrip + 0.028, g > 0 ? c - 0.01 : -c - 0.016, g > 0 ? c + 0.016 : -c + 0.01, 8e-3, s.flare, "rubStrip" + P));
      if (e.rearDoorX != null) {
        let mt = e.rearDoorX;
        it.add(lt(mt - 5e-3, mt + 5e-3, e.sillY + 0.07, e.beltY - 5e-3, g > 0 ? c - 0.02 : -c - 3e-3, g > 0 ? c + 3e-3 : -c + 0.02, 2e-3, s.dark, "rearDoorSeam" + P)), it.add(lt(e.doorRearX - 0.012, e.doorRearX + 0, e.sillY + 0.07, e.beltY - 5e-3, g > 0 ? c - 0.02 : -c - 3e-3, g > 0 ? c + 3e-3 : -c + 0.02, 2e-3, s.dark, "bSeam" + P)), it.add(lt(e.doorRearX - 0.28, e.doorRearX - 0.12, e.beltY - 0.08, e.beltY - 0.055, g * (c - 5e-3), g * (c + 0.012), 4e-3, s.chrome, "rearHandle" + P));
      }
      if (e.sideIntake) {
        let mt = e.doorRearX - 0.05, gt = Math.max(e.doorRearX - 0.36, e.axleRearX + e.archR + 0.06), Vt = e.sillY + 0.2, wt = e.beltY - 0.07;
        it.add(xe([[mt, wt, g * (c + 6e-3)], [mt - 0.06, Vt, g * (c + 6e-3)], [gt, Vt + 0.02, g * (c + 6e-3)], [gt + 0.1, wt - 0.03, g * (c + 6e-3)], [mt - 0.02, wt - 0.02, g * (c - 0.05)], [mt - 0.07, Vt + 0.02, g * (c - 0.05)], [gt + 0.03, Vt + 0.03, g * (c - 0.05)], [gt + 0.11, wt - 0.05, g * (c - 0.05)]], s.dark, "sideIntake" + P));
      }
    }
    for (let ot of [e.axleFrontX, e.axleRearX]) {
      let rt = [];
      for (let dt = 0; dt <= 8; dt++) {
        let mt = Math.PI * (dt / 8), gt = e.archR + 0.01;
        {
          let Vt = ot + gt * Math.cos(mt), wt = e.archCY + gt * Math.sin(mt);
          for (let St of [0.56, S ? S.zAt(Vt, wt) - 1e-3 : c - d + 0.01]) rt.push(jt(Vt, S ? Math.min(wt, S.topAt(Vt, St) - 0.02) : wt, g * St));
        }
      }
      for (let dt of [g * 0.56, g * (S ? S.zAt(ot, e.sillY + 0.05) - 1e-3 : c - d + 0.01)]) rt.push(jt(ot - e.archR, e.sillY + 0.05, dt), jt(ot + e.archR, e.sillY + 0.05, dt));
      let ht = new Po(rt), Z = Re(ht, s.dark.clone(), "liner");
      Z.material.side = mn, it.add(Z);
    }
    for (let [ot, rt] of [[e.doorFrontX - 2e-3, e.doorFrontX + 0.04], [e.doorRearX - 0.04, e.doorRearX + 2e-3]]) {
      let ht = S ? 5 : 1, Z = e.sillY + 0.02, dt = e.beltY - 0.05;
      for (let mt = 0; mt < ht; mt++) {
        let gt = [];
        for (let Vt of [Lt(Z, dt, mt / ht), Lt(Z, dt, (mt + 1) / ht)]) for (let wt of [ot, rt]) {
          let St = (S ? S.zAt(wt, Vt) : c) - 0.022;
          gt.push(jt(wt, Vt, g * St), jt(wt, Vt, g * (St - 0.045)));
        }
        it.add(xe(gt, s.dark, "jamb" + P));
      }
    }
    let z = 0.12, O = Math.max(0.07, Math.min(0.26, y - 0.02)), j = Math.max(0.07, Math.min(0.26, b - 0.02)), X = e.frontX - Math.max(0.1, O * 0.4), nt = Math.max(e.frontX - 0.22, p + 0.01);
    e.markers && X - nt >= 0.05 && it.add(lt(nt, Math.min(X, nt + z), e.bumperY + 0.16, e.bumperY + 0.21, g * (c - 0.01), g * (c + 0.012), 5e-3, s.amber, "markerF" + P));
    let $ = e.rearX + Math.max(0.1, j * 0.4), G = Math.min(e.rearX + 0.22, M - 0.01);
    e.markers && G - $ >= 0.05 && it.add(lt(Math.max($, G - z), G, e.bumperY + 0.16, e.bumperY + 0.21, g * (c - 0.01), g * (c + 0.012), 5e-3, s.tail, "markerR" + P));
  }
  if (!S && k < c - d - 0.01) for (let g of [1, -1]) {
    let A = [], P = e.doorFrontX + 0.01, D = e.frontX - 0.035;
    for (let z = 0; z <= 10; z++) {
      let O = Lt(P, D, z / 10), j = (O - e.axleFrontX) / 0.8, X = e.fenderCrown * Math.max(0, 1 - j * j), nt = L(O);
      A.push(jt(O, nt + X * 0.55, g * (k + 8e-3)), jt(O, nt + X, g * (c - 0.05)), jt(O, nt + X - 0.06, g * c), jt(O, nt - 0.07, g * (k + 8e-3)), jt(O, nt - 0.07, g * c));
    }
    it.add(xe(A, s.body, "fenderTop" + (g > 0 ? "R" : "L")));
  }
  let At = typeof document > "u" ? null : (() => {
    let g = document.createElement("canvas");
    g.width = 512, g.height = 128;
    let A = new ys(g);
    return A.colorSpace = bn, A.anisotropy = 8, A;
  })(), Ft = (g) => {
    if (e.plate = String(g ?? "").toUpperCase().slice(0, 10), !At) return e.plate;
    let A = At.image, R = A.getContext("2d");
    R.fillStyle = "#eceee9", R.fillRect(0, 0, 512, 128), R.strokeStyle = "#15171a", R.lineWidth = 5, R.strokeRect(7, 7, 498, 114), R.fillStyle = "#15171a", R.textAlign = "center", R.textBaseline = "middle";
    let P = 98;
    do
      R.font = `700 ${P}px "DIN Alternate", "Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif`, P -= 4;
    while (P > 24 && R.measureText(e.plate).width > 462);
    return R.fillText(e.plate, 256, 69), At.needsUpdate = true, e.plate;
  };
  Ft(e.plate ?? "ABC-123");
  let qt = new gn({ color: 16777215, map: At, roughness: 0.5 }), _e = (g, A, R = 0.44, P = 0.115, D = -1) => {
    let z = new ae();
    z.name = "plate", z.add(lt(-0.01, 0.012, -P / 2 - 0.012, P / 2 + 0.012, -R / 2 - 0.012, R / 2 + 0.012, 4e-3, s.dark, "plateFrame")), z.add(lt(-0.015, 0, -P / 2, P / 2, -R / 2, R / 2, 3e-3, s.plate, "plateFace"));
    let O = Re(new Pi(R - 6e-3, P - 6e-3), qt, "plateText");
    if (O.rotation.y = -Math.PI / 2, O.position.x = -0.0165, O.castShadow = false, z.add(O), D < 0) for (let j of [-R * 0.27, R * 0.27]) z.add(lt(-0.026, 0.01, P / 2 + 0.014, P / 2 + 0.026, j - 0.03, j + 0.03, 3e-3, s.chrome, "plateLamp"));
    return z.position.set(g, A, 0), D > 0 && (z.rotation.y = Math.PI), z;
  }, pt = [], ut = new ae();
  ut.name = "nose", it.add(ut);
  let Qt = S ? S.prof(e.frontX)[3][1] : e.hoodFrontY, Mt = e.bumperY + e.bumperH + (e.grilleDrop ? -e.grilleDrop : 5e-3), Nt = Math.min(e.hoodFrontY - 0.035, S ? Qt - 0.012 : 9);
  S || ut.add(lt(e.frontX - 0.12, e.frontX - 0.01, e.sillY + 0.05, e.hoodFrontY - 0.02, -(c - d + 5e-3), c - d + 5e-3, 0.02, s.body, "noseBody"));
  let ce = Math.min(e.grilleChamfer, (Nt - Mt) / 2 - 0.01), Zt = S ? Math.min(c - e.grilleInset, S.zAt(e.frontX, Mt) - 0.05, S.zAt(e.frontX, Nt) - 0.05) : c - e.grilleInset, Ae = Zt - (e.slatInset - e.grilleInset), _t = e.grille === "kidney";
  if (_t) {
    ut.add(ln(e.frontX - 0.03, e.frontX + 4e-3, Mt, Nt, -(c - 0.05), c - 0.05, 0.012, s.grille, "grillePanel"));
    for (let g of [1, -1]) {
      let A = g * 0.03, R = g * 0.2, P = Math.min(A, R), D = Math.max(A, R);
      ut.add(ln(e.frontX - 0.02, e.frontX + 0.016, Mt - 5e-3, Nt + 0.035, P, D, 0.045, s.chrome, "kidneySurround")), ut.add(ln(e.frontX - 0.01, e.frontX + 0.02, Mt + 0.012, Nt + 0.018, P + 0.015, D - 0.015, 0.035, s.dark, "kidney"));
      for (let z = 1; z < 4; z++) {
        let O = Lt(P + 0.015, D - 0.015, z / 4);
        ut.add(lt(e.frontX + 0.012, e.frontX + 0.024, Mt + 0.02, Nt + 0.01, O - 5e-3, O + 5e-3, 2e-3, s.chrome, "kidneyBar"));
      }
    }
  } else e.grille && ut.add(ln(e.frontX - 0.03, e.frontX + 5e-3, Mt, Nt, -Zt, Zt, ce, s.grille, "grille"));
  if (e.grille && !_t && ce > 0.03 && ut.add(ln(e.frontX - 0.04, e.frontX - 2e-3, Mt - 0.022, Nt + 0.022, -Zt - 0.022, Zt + 0.022, ce + 0.01, s.chrome, "grilleSurround")), e.grille && !_t) {
    let g = e.grilleStyle ?? "slats", A = e.frontX + 6e-3, R = e.headShape === "round" && Zt > c - 0.3, P = R ? c - e.headInset - e.headR - 0.045 : Zt - 0.02, D = Nt - Mt;
    if (g !== "slats" && ut.add(zr(A + 1e-3, Mt + 0.018, Nt - 0.018, -P, P, e.meshCell ?? 0.05, 7e-3, s.meshBar, "grilleMesh", ce)), g === "mesh") ut.add(lt(A - 0.01, A + 0.01, Nt - 0.016, Nt - 4e-3, -(Zt - ce - 0.01), Zt - ce - 0.01, 3e-3, s.chrome, "grilleTrim")), ut.add(lt(A - 0.01, A + 8e-3, Mt + 4e-3, Mt + 0.014, -(Zt - ce - 0.01), Zt - ce - 0.01, 3e-3, s.chrome, "grilleTrim"));
    else {
      let z = e.slats ?? (g === "bars" ? 3 : 6), O = g === "bars" ? 0.02 : 6e-3;
      for (let j = 0; j < z; j++) {
        let X = Lt(Mt + D * 0.14, Nt - D * 0.14, z > 1 ? j / (z - 1) : 0.5);
        ut.add(lt(A - 0.012, A + 0.014, X - O, X + O, -P, P, 4e-3, g === "bars" ? s.reflector : s.chrome, "slat"));
      }
      if (g === "slats" && Zt > 0.45 && ut.add(lt(A - 0.01, A + 0.02, Mt + 0.02, Nt - 0.02, -0.013, 0.013, 5e-3, s.chrome, "grilleDivider")), R) {
        for (let j of [Mt + 4e-3, Nt - 4e-3]) ut.add(lt(A - 0.012, A + 0.016, j - 9e-3, j + 9e-3, -Zt, Zt, 4e-3, s.chrome, "grilleFrame"));
        for (let j of [1, -1]) ut.add(lt(A - 0.012, A + 0.016, Mt, Nt, j * Zt - 9e-3, j * Zt + 9e-3, 4e-3, s.chrome, "grilleFrame")), ut.add(lt(A - 0.012, A + 0.018, Mt + 0.02, Nt - 0.02, j * P - 8e-3, j * P + 8e-3, 4e-3, s.chrome, "grilleUpright"));
      }
    }
  }
  let Rt = (g, A, R, P, D, z = {}) => {
    let O = (nt, $) => (nt.rotation.z = -Math.PI / 2, nt.position.set(A + $, R, P), g.add(nt), nt);
    O(Qe(D + (z.rim ?? 0.016), D + (z.rim ?? 0.016) + 6e-3, 0.05, 20, z.bezel ?? s.chrome, "bezel"), 0), O(Qe(D + 4e-3, D + 4e-3, 0.05, 20, s.dark, "bezelGap"), 3e-3), O(Qe(D * 0.94, D * 0.99, 0.05, 20, s.reflector, "reflector"), 6e-3);
    let X = O(Qe(D * 0.52, D * 0.84, 0.03, 20, s.lamp, "headlight"), 0.044);
    if (D > 0.05) for (let nt of z.ring ? [0] : [-0.45, 0, 0.45]) {
      let $ = D * 0.8 * Math.sqrt(1 - nt * nt);
      g.add(lt(A + 0.052, A + 0.0625, R - $ * 0.72, R + $ * 0.72, P + nt * D - 3e-3, P + nt * D + 3e-3, 1e-3, s.reflector, "lensRib"));
    }
    if (z.ring) {
      let nt = Re(new On(D * 0.93, 85e-4, 6, 24), s.lamp, "drlRing");
      nt.rotation.y = Math.PI / 2, nt.position.set(A + 0.034, R, P), g.add(nt);
    }
    return Et.head.push(X), X;
  };
  if (e.fenderIndicators) for (let g of [1, -1]) ut.add(lt(e.frontX - 0.15, e.frontX - 0.03, e.hoodFrontY - 5e-3, e.hoodFrontY + 0.05, g > 0 ? c - 0.13 : -c + 0.03, g > 0 ? c - 0.03 : -c + 0.13, 0.012, s.amber, "wingIndicator"));
  if (S && e.headShape === "tear") for (let g of [1, -1]) {
    let A = e.frontX - 0.13, R = S.prof(A), P = S.prof(A + 0.06), D = 0.62, z = g * Lt(R[5][0], R[3][0], D), O = Lt(R[5][1], R[3][1], D) + 0.02, j = Lt(P[5][1], P[3][1], D) + 0.02, X = Math.atan2(O - j, 0.06), nt = Math.atan2(R[3][1] - R[5][1], R[3][0] - R[5][0]), $ = new ae();
    $.position.set(A, O, z), $.rotation.set(g * -nt, 0, -X);
    let G = Qe(0.11, 0.11, 0.03, 14, s.dark, "bezel");
    G.scale.set(1.6, 1, 0.62);
    let ot = Qe(0.093, 0.093, 0.035, 14, s.lamp, "headlight");
    ot.scale.set(1.6, 1, 0.6), ot.position.y = 6e-3, $.add(G, ot);
    for (let rt = 0; rt < 4; rt++) {
      let ht = Re(new rn(0.018, 0), s.lamp, "led");
      ht.position.set((rt < 2 ? 1 : -1) * 0.04, 0.025, (rt % 2 ? 1 : -1) * 0.028), $.add(ht);
    }
    ut.add($), Et.head.push(ot);
  }
  for (let g of [1, -1]) {
    if (S && e.headShape === "tear") continue;
    if (e.headShape === "tear") {
      let R = e.headR, P = g * (c - e.headInset), D = e.hoodFrontY - 0.045 - R * 0.7, z = Qe(R + 0.02, R + 0.02, 0.05, 14, s.dark, "bezel");
      z.rotation.z = Math.PI / 2, z.scale.set(0.75, 1, 1.75);
      let O = Qe(R, R, 0.05, 14, s.lamp, "headlight");
      O.rotation.z = Math.PI / 2, O.scale.set(0.7, 1, 1.7);
      let j = new ae();
      j.position.set(e.frontX - 5e-3, D, P), j.rotation.x = g * -0.18, z.position.x = 0, O.position.x = 0.018, j.add(z, O);
      for (let X = 0; X < 4; X++) {
        let nt = Re(new rn(0.018, 0), s.lamp, "led");
        nt.position.set(0.045, (X < 2 ? 1 : -1) * R * 0.28, (X % 2 ? 1 : -1) * R * 0.55), j.add(nt);
      }
      ut.add(j), Et.head.push(O);
    } else if (S && (e.headShape === "slim" || e.headShape === "boomerang")) {
      let R = e.headShape === "boomerang", P = e.headH ?? 0.11, D = Qt - 0.02, z = S.zAt(e.frontX, D - P / 2), O = z - (R ? 0.12 : e.headW ?? 0.3), j = e.headWrap ?? 0.24, X = e.headRise ?? 0.035, nt = (rt) => D + X * rt * rt, $ = (rt) => Lt(D - P, nt(rt) - 0.025, rt ** 1.5), G = (rt, ht) => [(Z) => Lt($(Z), nt(Z), rt), (Z) => Lt($(Z), nt(Z), ht)];
      ut.add(S.ribbon(1, g, O, j, $, nt, 4e-3, s.dark, "lampHousing")), ut.add(S.ribbon(1, g, O + 0.01, j * 0.93, ...G(0.1, 0.92), 7e-3, s.lampSmoke, "lampLens"));
      let ot = S.ribbon(1, g, O + 0.012, j * 0.86, ...e.drl === "top" ? G(0.76, 0.9) : G(0.1, 0.22), 0.011, s.lamp, "drl");
      ut.add(ot), Et.head.push(ot);
      {
        let rt = e.lampCells ?? 3, ht = O + 0.028, Z = Math.max(ht + 0.05, z - 0.035), dt = (Z - ht) / rt, mt = Lt(D - P, D, e.drl === "top" ? 0.36 : 0.6), gt = P * 0.2;
        for (let Vt = 0; Vt < rt; Vt++) {
          let wt = g * (ht + Vt * dt + 6e-3), St = g * (ht + (Vt + 1) * dt - 6e-3), Dt = Math.min(wt, St), ve = Math.max(wt, St), It = e.frontX;
          ut.add(lt(It, It + 0.013, mt - gt - 6e-3, mt + gt + 6e-3, Dt, ve, 4e-3, s.reflector, "lampCell"));
          let Xt = lt(It + 4e-3, It + 0.018, mt - gt, mt + gt, Dt + 7e-3, ve - 7e-3, 4e-3, s.lamp, "headlight");
          ut.add(Xt), Et.head.push(Xt);
        }
      }
      if (R) {
        let rt = O + 0.012, ht = e.frontX + 0.012;
        ut.add(ii([ht, D - 0.015, rt * g], [ht, Mt + 0.03, (rt - 0.09) * g], 0.012, 5, s.lamp, "drlDown"));
      }
    } else if (e.headShape === "slim" || e.headShape === "boomerang") {
      let R = e.headW ?? 0.32, P = Nt - 0.065, D = c, z = c - 0.035, O = g * (D - 0.05), j = g * (D - 0.05 - R);
      ut.add(xe([[e.frontX - 0.04, P - 0.05, O], [e.frontX - 0.04, P + 0.05, O], [e.frontX + 0.012, P - 0.05, j], [e.frontX + 0.012, P + 0.05, j], [e.frontX + 6e-3, P - 0.05, O - g * 0.03], [e.frontX + 6e-3, P + 0.05, O - g * 0.03], [e.frontX - 0.16, P - 0.03, g * z], [e.frontX - 0.16, P + 0.045, g * z]], s.dark, "lampHousing"));
      let X = Math.min(O, j) + 0.024, nt = Math.max(O, j) - 0.024, $ = e.frontX + 6e-3, G = e.lampCells ?? 4, ot = (nt - X) / G;
      ut.add(lt($, $ + 8e-3, P - 0.04, P + 0.04, X - 8e-3, nt + 8e-3, 3e-3, s.lampSmoke, "lampLens"));
      for (let dt = 0; dt < G; dt++) {
        ut.add(lt($, $ + 0.012, P - 0.012, P + 0.034, X + dt * ot + 3e-3, X + (dt + 1) * ot - 3e-3, 3e-3, s.reflector, "lampCell"));
        let mt = lt($ + 4e-3, $ + 0.017, P - 6e-3, P + 0.028, X + dt * ot + 9e-3, X + (dt + 1) * ot - 9e-3, 4e-3, s.lamp, "headlight");
        ut.add(mt), Et.head.push(mt);
      }
      let rt = lt($, $ + 0.016, P - 0.036, P - 0.022, X, nt, 3e-3, s.lamp, "drl"), ht = g > 0 ? nt : X, Z = lt($, $ + 0.016, P - 0.036, P + 0.034, ht - 6e-3, ht + 6e-3, 3e-3, s.lamp, "drl");
      if (ut.add(rt, Z), Et.head.push(rt, Z), e.headShape === "boomerang") {
        let dt = O - g * 0.035, mt = [e.frontX + 0.016, P + 0.045, j + g * 0.02], gt = [e.frontX + 0.016, P + 0.045, dt], Vt = [e.frontX + 0.01, P - 0.2, dt - g * 0.05];
        ut.add(ii(mt, gt, 0.011, 5, s.lamp, "drlTop"), ii(gt, Vt, 0.011, 5, s.lamp, "drlDown"));
      }
    } else if (e.headShape === "quad") {
      let R = Math.min(e.headR, (Nt - Mt) / 2 - 0.01), P = (Mt + Nt) / 2;
      for (let D = 0; D < 2; D++) {
        let z = g * (c - e.headInset - D * R * 2.35);
        Rt(ut, e.frontX + 2e-3, P, z, R, { rim: 0.01 });
      }
    } else {
      let R = g * (c - e.headInset), P = (Mt + Nt) / 2 + 5e-3, D = Math.min(e.headR, (Nt - Mt) / 2 - 5e-3);
      Rt(ut, e.frontX + 0, P, R, D, { rim: 0.02, ring: e.lampRing });
    }
    let A = e.frontX + e.bumperOut;
    pt.push(lt(A - 0.01, A + 0.012, e.bumperY + 0.05, e.bumperY + 0.1, g * (c - 0.36), g * (c - 0.24), 4e-3, s.amber, "indicator"));
  }
  let B = (g) => {
    let A = g ? 1 : -1, R = g ? e.frontX : e.rearX;
    if (S) {
      let $ = new ae();
      $.name = g ? "frontBumper" : "rearBumper";
      let G = g ? S.noseX : e.rearX, ot = g ? e.frontX : S.tailX, rt = !g && H ? [-1, H] : void 0;
      $.add(S.skin(G, ot, 0, 7, [1, -1], s.body, g ? "nose" : "tailSkin", rt), S.cap(R, g ? "noseCap" : "tailCap", g ? 1 : -1, rt));
      let ht = S.prof(R), Z = ht[0][1], dt = ht[1][0];
      if ($.add(lt(Math.min(G, ot) + 0.02, Math.max(G, ot) - 0.02, Z, Z + 0.02, -(dt - 0.06), dt - 0.06, 6e-3, s.dark, "underTray")), g && e.lowIntake) {
        let mt = S.zAt(R, Z + 0.12), gt = mt * 0.6, Vt = e.mouthH ?? 0.13, wt = Z + 0.035;
        $.add(ln(R - 0.028, R + 3e-3, wt, wt + Vt, -gt, gt, 0.04, s.dark, "lowIntake")), $.add(zr(R + 45e-4, wt + 0.012, wt + Vt - 0.012, -gt + 0.015, gt - 0.015, 0.05, 6e-3, s.meshBar, "intakeMesh", 0.035)), $.add(lt(R - 0.02, R + 0.012, Z - 4e-3, Z + 0.022, -gt - 0.04, gt + 0.04, 6e-3, e.skidPlate ? s.skid : s.dark, "lip"));
        let St = e.pocketH ?? 0.13, Dt = wt + 0.02;
        for (let ve of [1, -1]) {
          $.add(S.ribbon(1, ve, gt + 0.045, 0.13, (Xt) => Dt + St * 0.25 * Xt * Xt, (Xt) => Dt + St * (0.72 + 0.35 * Xt), 4e-3, s.dark, "pocket"));
          let It = S.ribbon(1, ve, gt + 0.06, 0.07, (Xt) => Dt + St * (0.3 + 0.3 * Xt), (Xt) => Dt + St * (0.3 + 0.3 * Xt) + 0.016, 9e-3, e.fogs === false ? s.chrome : s.lamp, "fog");
          $.add(It), e.fogs !== false && Et.head.push(It);
        }
      }
      if (g && e.frontPlate !== false && $.add(_e(R + 6e-3, e.frontPlateY ?? Z + (e.lowIntake ? 0.035 + (e.mouthH ?? 0.13) + 0.02 : 0.16), 0.42, 0.1, 1)), g && e.intakes) {
        let mt = R + 4e-3, gt = Z + 0.05, Vt = Math.max(Z + 0.17, e.bumperY + e.bumperH * 0.55), wt = e.intakeC ?? 0.26, St = e.intakeSideH ?? 0.03;
        $.add(ln(mt - 0.03, mt, gt, Vt - 0.02 + (e.intakeCH ?? 0), -wt, wt, 0.03, s.dark, "intakeC"));
        for (let Dt of [1, -1]) $.add(ln(mt - 0.03, mt + 2e-3, gt - 0.01, Vt + St, Math.min(Dt * (wt + 0.07), Dt * (dt - 0.07)), Math.max(Dt * (wt + 0.07), Dt * (dt - 0.07)), 0.05, s.dark, "intakeS"));
        $.add(zr(mt + 15e-4, gt + 0.012, Vt - 0.032 + (e.intakeCH ?? 0), -wt + 0.012, wt - 0.012, 0.045, 6e-3, s.meshBar, "intakeMesh", 0.028));
        for (let Dt of [1, -1]) for (let ve = 0; ve < 3; ve++) {
          let It = Lt(gt + 0.03, Vt + St - 0.04, ve / 2), Xt = Dt * (wt + 0.085), te = Dt * (dt - 0.085);
          $.add(lt(mt - 5e-3, mt + 0.01, It - 6e-3, It + 6e-3, Math.min(Xt, te), Math.max(Xt, te), 3e-3, ve === 2 && e.fogs ? s.lamp : s.meshBar, ve === 2 && e.fogs ? "fog" : "blade"));
        }
        $.add(lt(R - (e.splitterLen ?? 0.3), R + 0.03, Z - 0.025, Z - 3e-3, -(ht[0][0] - 0.03), ht[0][0] - 0.03, 8e-3, s.pillar, "splitter"));
      }
      if (!g && e.diffuser) {
        let mt = Math.min(dt - 0.14, S.zAt(R + 0.02, Z + 0.1) - 0.1), gt = Z + 0.19;
        $.add(ln(R - 0.012, R + 0.04, Z + 5e-3, gt, -mt, mt, 0.04, s.pillar, "diffuser"));
        for (let Vt = 0; Vt < 5; Vt++) {
          let wt = Lt(-0.2, 0.2, Vt / 4);
          $.add(lt(R - 0.03, R + 0.02, Z + 0.012, Z + 0.085, wt - 7e-3, wt + 7e-3, 3e-3, s.dark, "fin"));
        }
      }
      if (!g && e.quadTips) for (let mt of [1, -1]) for (let gt of [0, 0.115]) {
        let Vt = Z + 0.105, wt = mt * (Math.min(dt - 0.14, S.zAt(R + 0.02, Z + 0.1) - 0.1) - 0.09 - gt), St = R - 0.022;
        $.add(ii([St, Vt, wt], [R + 0.06, Vt, wt], 0.042, 14, s.chrome, "tip"));
        let Dt = Re(new $i(0.032, 14), s.dark, "tipHole");
        Dt.position.set(St - 1e-3, Vt, wt), Dt.rotation.y = -Math.PI / 2, $.add(Dt);
      }
      return $;
    }
    let P = e.bumperOut, D = Math.max(0.07, Math.min(0.26, (g ? y : b) - 0.02)), z = [[R - A * D, -c - 0.02], [R - A * 0.035, -c - 0.028], [R + A * (P * 0.55 + 4e-3), -c + 0.012], [R + A * P, -c + 0.1], [R + A * P, c - 0.1], [R + A * (P * 0.55 + 4e-3), c - 0.012], [R - A * 0.035, c + 0.028], [R - A * D, c + 0.02], [R - A * D, c - 0.03], [R - A * 0.03, c - 0.06], [R - A * 0.03, -c + 0.06], [R - A * D, -c + 0.03]];
    g || z.reverse();
    let O = new ae();
    O.name = g ? "frontBumper" : "rearBumper", O.add(zd(z, e.bumperY, e.bumperY + e.bumperH, 0.02, s.bumper, "bumperBar")), O.add(lt(R - A * 0.12 - 0.04, R - A * 0.12 + 0.04, e.sillY + 0.02, e.bumperY + 0.01, -c + 0.15, c - 0.15, 0.01, s.dark, "valance"));
    let j = R + A * (P + 4e-3), X = e.bumperY + 0.03, nt = e.bumperY + e.bumperH - 0.025;
    if (g) {
      let $ = e.bumperH > 0.3, G = R + P, ot = Math.min(0.11, e.bumperH - 0.03), rt = $ ? e.bumperY + e.bumperH - 0.11 : e.bumperY + e.bumperH / 2, ht = new pe(e.colors.bumper ?? e.colors.trim).getHSL({}).l > 0.35;
      if (e.frontPlate !== false && O.add(_e(G + 6e-3, rt, 0.42, ot, 1)), !$) {
        let Z = e.bumperY + e.bumperH * 0.5;
        for (let dt of [1, -1]) (e.indicators === false || !ht) && O.add(lt(G - 0.01, G + 7e-3, Z - 0.012, Z + 0.012, dt > 0 ? 0.25 : -(c - 0.11), dt > 0 ? c - 0.11 : -0.25, 4e-3, ht ? s.dark : s.chrome, "bumperStrip")), e.overriders && O.add(xe([[G - 0.02, e.bumperY - 0.02, dt * 0.32 - 0.035], [G - 0.02, e.bumperY - 0.02, dt * 0.32 + 0.035], [G - 0.02, e.bumperY + e.bumperH + 0.045, dt * 0.32 - 0.035], [G - 0.02, e.bumperY + e.bumperH + 0.045, dt * 0.32 + 0.035], [G + 0.045, e.bumperY + 0.015, dt * 0.32 - 0.022], [G + 0.045, e.bumperY + 0.015, dt * 0.32 + 0.022], [G + 0.035, e.bumperY + e.bumperH + 0.02, dt * 0.32 - 0.022], [G + 0.035, e.bumperY + e.bumperH + 0.02, dt * 0.32 + 0.022]], s.bumper, "overrider"));
      }
      if (e.chinH) {
        let Z = e.bumperY + 0.012, dt = e.bumperY - e.chinH, mt = R + P * 0.35, gt = c - 0.06, Vt = e.chinDark ? s.dark : s.body, wt = gt - 0.3, St = (dt + Z) / 2 - 4e-3, Dt = [];
        for (let It of [dt, Z]) {
          let Xt = It === dt ? 0.03 : 0;
          for (let te of [1, -1]) Dt.push([mt - Xt, It, te * (gt - 0.1)], [mt - 0.09 - Xt, It, te * gt], [mt - 0.2, It, te * gt]);
        }
        O.add(xe(Dt, Vt, "chin")), O.add(ln(mt - 0.03, mt + 3e-3, dt + 0.02, Z - 0.022, -wt, wt, 0.02, s.dark, "chinMouth"), zr(mt + 45e-4, dt + 0.026, Z - 0.028, -wt + 0.01, wt - 0.01, 0.045, 6e-3, s.meshBar, "intakeMesh", 0.015));
        let ve = Math.min(0.05, e.chinH * 0.36);
        for (let It of [1, -1]) e.fogs !== false && Rt(O, mt - 0.012, St, It * (wt + 0.09), ve, { rim: 6e-3, bezel: s.dark });
        O.add(lt(mt - 0.1, mt + 0.02, dt - 0.012, dt + 8e-3, -(gt - 0.1), gt - 0.1, 5e-3, s.dark, "lip"));
      }
      if (e.spotlights) for (let Z of [1, -1]) {
        let mt = Z * 0.235, gt = e.bumperY + e.bumperH + 0.062 + 0.012;
        O.add(lt(G - 0.05, G - 0.02, gt - 0.062 - 0.02, gt, mt - 0.014, mt + 0.014, 4e-3, s.dark, "lampStay")), Rt(O, G - 5e-3, gt, mt, 0.062, { rim: 8e-3 });
      }
      if (e.towHooks) for (let Z of [1, -1]) {
        let dt = Re(new On(0.035, 0.011, 6, 12), s.tail, "towHook");
        dt.position.set(G + 0.01, e.bumperY - 0.015, Z * 0.42), O.add(dt);
      }
    }
    if (g && e.bumperIntake) {
      let $ = c - 0.42, G = R + P + 4e-3;
      O.add(zr(G + 15e-4, e.bumperY + 0.082, e.bumperY + 0.188, -$ + 0.1, $ - 0.1, 0.05, 6e-3, s.meshBar, "intakeMesh", 0.03));
      for (let ot of [1, -1]) {
        let rt = ot * (c - 0.33), ht = ot * (c - 0.115), Z = Math.min(rt, ht), dt = Math.max(rt, ht);
        O.add(ln(G - 0.03, G, e.bumperY + 0.09, e.bumperY + 0.26, Z, dt, 0.03, s.dark, "cornerVent"));
        for (let gt of [0.13, 0.17]) O.add(lt(G - 0.01, G + 7e-3, e.bumperY + gt - 5e-3, e.bumperY + gt + 5e-3, Z + 0.025, dt - 0.025, 2e-3, s.meshBar, "blade"));
        let mt = lt(G - 0.01, G + 9e-3, e.bumperY + 0.208, e.bumperY + 0.226, Z + 0.03, dt - 0.03, 4e-3, s.lamp, "fog");
        O.add(mt), Et.head.push(mt);
      }
      O.add(ln(j - 0.03, j, e.bumperY + 0.07, e.bumperY + 0.2, -(c - 0.42), c - 0.42, 0.04, s.dark, "bumperIntake")), O.add(lt(j - 0.03, j + 4e-3, e.bumperY + 0.015, e.bumperY + 0.055, -(c - 0.3), c - 0.3, 8e-3, s.skid, "skidPlate"));
    }
    if (g && e.intakes) {
      O.add(ln(Math.min(j, j - A * 0.03), Math.max(j, j - A * 0.03), X, nt, -0.34, 0.34, 0.03, s.dark, "intakeC"));
      for (let $ of [1, -1]) O.add(ln(Math.min(j, j - A * 0.03), Math.max(j, j - A * 0.03), X - 0.01, nt + 0.03, Math.min($ * 0.42, $ * (c - 0.24)), Math.max($ * 0.42, $ * (c - 0.24)), 0.045, s.dark, "intakeS"));
      O.add(lt(R - 0.25, R + P + 0.05, e.bumperY - 0.03, e.bumperY + 0, -(c - 0.08), c - 0.08, 8e-3, s.pillar, "splitter"));
    }
    if (!g && e.quadTips) for (let $ of [1, -1]) for (let G of [0, 0.13]) {
      let ot = e.bumperY + 0.1, rt = $ * (c - 0.3 - G), ht = R - P - 0.025;
      O.add(ii([ht, ot, rt], [R + 0.12, ot, rt], 0.048, 12, s.chrome, "tip"));
      let Z = Re(new $i(0.036, 12), s.dark, "tipHole");
      Z.position.set(ht - 1e-3, ot, rt), Z.rotation.y = -Math.PI / 2, O.add(Z);
    }
    if (!g && e.diffuser) {
      let $ = R - P - 0.01, G = R + 0.32, ot = e.bumperY + 0.07, rt = c - 0.22;
      O.add(lt($, G, e.sillY - 0.02, ot, -rt, rt, 0.01, s.pillar, "diffuser"));
      for (let ht = 0; ht < 6; ht++) {
        let Z = Lt(-rt + 0.08, rt - 0.08, ht / 5);
        O.add(xe([[$ - 5e-3, e.sillY - 0.03, Z - 8e-3], [$ - 5e-3, e.sillY - 0.03, Z + 8e-3], [$ - 5e-3, ot - 0.01, Z - 8e-3], [$ - 5e-3, ot - 0.01, Z + 8e-3], [G, e.sillY + 0.03, Z - 8e-3], [G, e.sillY + 0.03, Z + 8e-3]], s.dark, "fin"));
      }
    }
    return O;
  };
  if (K.frontBumper = B(true), K.rearBumper = B(false), e.indicators) for (let g of pt) K.frontBumper.add(g);
  it.add(K.frontBumper, K.rearBumper);
  let ee = e.plateOn ?? (S && !l && !e.quadTips ? "panel" : "bumper");
  if (ee === "bumper") {
    let g = Math.min(e.bumperH - 0.045, 0.115), A = e.quadTips ? S.prof(e.rearX)[0][1] + 0.19 + g / 2 + 0.02 : l ? e.bumperY + e.bumperH - 0.02 : e.bumperY + e.bumperH / 2;
    K.rearBumper.add(_e(S ? e.rearX - 4e-3 : e.rearX - e.bumperOut - 4e-3, A, 0.42, g));
  }
  if (!S) {
    let g = e.rearX - e.bumperOut, A = e.bumperY + e.bumperH * (e.bumperH > 0.3 ? 0.78 : 0.5), R = ee === "bumper" && e.bumperH <= 0.3 ? 0.27 : 0;
    for (let P of [1, -1]) K.rearBumper.add(lt(g - 7e-3, g + 0.01, A - 0.013, A + 0.013, P > 0 ? R : -(c - 0.11), P > 0 ? c - 0.11 : -R, 4e-3, e.colors.bumper != null && e.bumperH <= 0.3 && new pe(e.colors.bumper).getHSL({}).l < 0.3 ? s.chrome : s.dark, "bumperStrip")), e.bumperH > 0.3 && (K.rearBumper.add(lt(g - 7e-3, g + 0.01, e.bumperY + 0.085, e.bumperY + 0.115, P > 0 ? c - 0.36 : -(c - 0.12), P > 0 ? c - 0.12 : -(c - 0.36), 4e-3, s.tail, "reflector")), K.rearBumper.add(ln(g - 6e-3, g + 0.02, e.bumperY + 0.018, e.bumperY + 0.07, P > 0 ? 0 : -(c - 0.12), P > 0 ? c - 0.12 : 0, 0.012, s.flare, "lowerValance")));
  }
  let yt = new ae();
  yt.name = "tail", it.add(yt);
  let $t = yt, Ct = e.bedFloorY ?? e.wheelR + 0.3, ue = h ? e.deckY - 0.02 : o ? e.bumperY + e.bumperH + 0.04 : Ct - 0.02;
  S || yt.add(lt(e.rearX - 0.01, e.rearX + 0.12, e.sillY + 0.05, ue, -(c - d + 5e-3), c - d + 5e-3, 0.02, s.body, "tailBody"));
  let kt = e.bumperY + e.bumperH + 0.035, I = e.deckY - 0.1, E = (g, A, R, P, D, z, O) => {
    let j = e.rearX, X = (nt, $, G, ot, rt, ht, Z, dt, mt) => lt(nt, $, rt, ht, Math.min(g * G, g * ot), Math.max(g * G, g * ot), Z, dt, mt);
    O && yt.add(X(j - 0.03, j, A - 0.014, R + 0.014, P - 0.014, D + 0.014, 6e-3, O, "lampFrame")), yt.add(X(j - 0.036, j, A, R, P, D, 5e-3, s.dark, "lampHousing"));
    for (let [nt, $, G, ot, rt] of z) {
      let Z = X(j - 0.05, j - 0.02, Lt(A, R, $) + 5e-3, Lt(A, R, G) - 5e-3, Lt(P, D, ot) + 5e-3, Lt(P, D, rt) - 5e-3, 7e-3, s[nt], nt === "tail" ? "tailLamp" : "tailCell");
      yt.add(Z), nt === "tail" && Et.tail.push(Z);
    }
  };
  if (r && !S) if (e.tailStyle === "eighties") {
    let A = c - 0.075, R = A - 0.36;
    for (let P of [1, -1]) E(P, R, A, kt + 0.02, I + 0.015, [["amber", 0.52, 1, 0.66, 1], ["tail", 0.52, 1, 0, 0.64], ["reverse", 0, 0.5, 0.66, 1], ["tail", 0, 0.5, 0.34, 0.64], ["tailDark", 0, 0.5, 0, 0.32]]);
    yt.add(ln(e.rearX - 0.014, e.rearX, kt + 0.015, I + 0.02, -(R - 0.02), R - 0.02, 0.02, s.dark, "plateRecess")), yt.add(_e(e.rearX - 0.016, (kt + I) / 2 + 5e-3, 0.5, 0.12)), yt.add(lt(e.rearX - 0.026, e.rearX - 8e-3, I + 0.022, I + 0.036, -(R - 0.04), R - 0.04, 4e-3, s.chrome, "bootHandle"));
  } else {
    yt.add(lt(e.rearX - 0.022, e.rearX, kt - 0.012, I + 0.012, -(c - 0.055), c - 0.055, 6e-3, s.chrome, "tailChromeBand"));
    let g = c - 0.075, A = g - 0.37;
    yt.add(lt(e.rearX - 0.03, e.rearX, kt, I, -A, A, 5e-3, s.grille, "tailPanel"));
    for (let D of [1, -1]) E(D, A, g, kt, I, [["reverse", 0, 0.2, 0, 1], ["tail", 0.2, 0.47, 0, 1], ["tail", 0.47, 0.735, 0, 1], ["tail", 0.735, 1, 0, 1]]);
    let R = 6;
    for (let D = 0; D < R; D++) {
      let z = Lt(kt + 0.025, I - 0.025, D / (R - 1));
      yt.add(lt(e.rearX - 0.04, e.rearX - 0.02, z - 5e-3, z + 5e-3, -A + 0.012, A - 0.012, 2e-3, s.chrome, "rib"));
    }
    let P = Qe(0.035, 0.04, 0.03, 12, s.chrome, "bootLock");
    P.rotation.z = Math.PI / 2, P.position.set(e.rearX - 0.042, (kt + I) / 2, 0), yt.add(P);
  }
  else if (l || S) {
    let g = tt || $t, A = l ? Math.min(e.deckY - 0.04, S.prof(e.rearX)[3][1] - 0.012) : S.prof(e.rearX)[2][1] + 0.012, R = l ? S.wMax(e.rearX + 0.03) - 0.02 : S.zAt(e.rearX + 0.01, A - 0.02) - 0.01, P = e.tailLampH ?? 0.11, D = R - (e.tailLampW ?? 0.36), z = l ? 0.16 : e.tailWrap ?? 0.26, O = e.tailSig ?? "double", j = (G) => A + 4e-3 * G, X = (G) => A - P + P * 0.55 * G ** 2.5, nt = (G, ot) => [(rt) => Lt(X(rt), j(rt), G), (rt) => Lt(X(rt), j(rt), ot)];
    for (let G of [1, -1]) {
      let ot = (mt, gt) => {
        g.add(mt), gt && Et.tail.push(mt);
      };
      if (P < 0.07) {
        ot(S.ribbon(-1, G, D, z, X, j, 6e-3, s.tail, "tailLamp"), true);
        continue;
      }
      ot(S.ribbon(-1, G, D, z, X, j, 4e-3, s.dark, "tailHousing")), ot(S.ribbon(-1, G, D + 0.012, z * 0.93, ...nt(0.1, 0.9), 7e-3, s.tailDark, "tailLens")), ot(S.ribbon(-1, G, D + 0.012, z * 0.9, ...nt(0.66, 0.84), 0.011, s.tail, "tailLamp"), true), O !== "bar" && ot(S.ribbon(-1, G, D + 0.012, z * 0.55, ...nt(0.16, 0.3), 0.011, s.tail, "tailLampLow"), true);
      let rt = e.rearX - 0.013, ht = Lt(X(0), j(0), 0.18), Z = Lt(X(0), j(0), 0.82), dt = (mt, gt, Vt, wt, St, Dt) => lt(rt, rt + 0.012, Vt, wt, Math.min(G * mt, G * gt), Math.max(G * mt, G * gt), 3e-3, St, Dt);
      O === "c" && ot(dt(D + 0.012, D + 0.03, ht, Z, s.tail, "tailLampC"), true), ot(dt(D + 0.05, D + 0.14, Lt(ht, Z, 0.3), Lt(ht, Z, 0.62), s.reverse, "reverseLamp"));
    }
    let $ = A - (P < 0.07 ? P - 5e-3 : P * 0.42);
    if ((e.tailBar || P < 0.07 || e.quadTips) && g.add(lt(e.rearX - 0.012, e.rearX + 0.01, $, A - 4e-3, -D, D, 4e-3, s.pillar, "tailBand")), e.tailBar) {
      let G = lt(e.rearX - 0.017, e.rearX, A - P * 0.32, A - P * 0.18, -D, D, 3e-3, s.tail, "tailBar");
      g.add(G), Et.tail.push(G);
    }
    if (ee === "panel") {
      let G = A - (e.tailBar ? P * 0.5 : P * 0.35), ot = Math.max(G - 0.19, (H || e.bumperY + e.bumperH) + 0.015), rt = (ot + G) / 2 - 6e-3;
      g.add(ln(e.rearX - 6e-3, e.rearX + 0.02, ot, G, -0.31, 0.31, 0.03, s.dark, "plateRecess")), g.add(_e(e.rearX - 7e-3, rt, 0.44, Math.min(0.11, G - ot - 0.06)));
    }
    if (!e.diffuser) {
      let G = S.prof(e.rearX), ot = G[0][1], rt = S.zAt(e.rearX, ot + 0.1) - 0.09, ht = e.valanceH ?? 0.12;
      K.rearBumper.add(ln(e.rearX - 7e-3, e.rearX + 0.03, ot + 4e-3, ot + ht, -rt, rt, 0.035, s.flare.color.getHSL({}).l < 0.2 ? s.flare : s.dark, "valanceLower"));
      for (let Z of [1, -1]) K.rearBumper.add(lt(e.rearX - 0.01, e.rearX + 0.01, ot + ht + 0.03, ot + ht + 0.048, Z > 0 ? rt - 0.2 : -rt + 0.01, Z > 0 ? rt - 0.01 : -rt + 0.2, 4e-3, s.tail, "reflector"));
      for (let Z of [-0.16, 0, 0.16]) K.rearBumper.add(lt(e.rearX - 0.02, e.rearX + 0.01, ot + 0.01, ot + ht * 0.7, Z - 8e-3, Z + 8e-3, 3e-3, s.dark, "fin"));
    }
    if (e.tailMesh) {
      let G = e.bumperY + e.bumperH + 0.03, ot = e.deckY - 0.12, rt = R - 0.16;
      g.add(ln(e.rearX - 0.014, e.rearX + 0.02, G, ot, -rt, rt, 0.05, s.dark, "tailMesh"));
      for (let ht = 1; ht < 7; ht++) {
        let Z = Lt(G, ot, ht / 7);
        g.add(lt(e.rearX - 0.022, e.rearX, Z - 7e-3, Z + 7e-3, -rt + 0.05, rt - 0.05, 3e-3, s.flare, "louvre"));
      }
    }
  } else {
    let g = e.deckY - 0.05, A = Math.min(0.09, b - 0.03), R = Math.min(0.06, b - 0.04), P = (z, O, j, X, nt, $) => {
      let G = [];
      for (let rt of [O, j]) {
        let ht = Lt(kt, g, rt), Z = Lt(A, R, rt) - (X > 0 ? 8e-3 : 0);
        G.push([e.rearX - 0.022 - X, ht, z * (c - d - 4e-3 + (X > 0 ? 8e-3 : 0))], [e.rearX - 0.022 - X, ht, z * (c - 0.012)], [e.rearX - 8e-3, ht, z * (c + 5e-3 + X)], [e.rearX + Z, ht, z * (c + 5e-3 + X)], [e.rearX + 0.02, ht, z * (c - d)]);
      }
      let ot = xe(G, nt, $);
      return yt.add(ot), ot;
    }, D = e.tailCells ?? [["tail", 0.46, 0.97], ["amber", 0.25, 0.44], ["reverse", 0.04, 0.23]];
    for (let z of [1, -1]) {
      P(z, -0.02, 1.02, 0, e.tailFrame ? s.chrome : s.dark, "lampHousing");
      for (let [O, j, X] of D) {
        let nt = P(z, j, X, 8e-3, s[O], O === "tail" ? "tailLamp" : "tailCell");
        O === "tail" && Et.tail.push(nt);
      }
    }
  }
  let W = new ae();
  W.name = "interior", it.add(W);
  let st = S ? S.wMax(0) - 0.075 : c - d - 5e-3, vt = a ? e.roofRearX - 0.06 : l ? e.doorRearX + 0.02 : e.rearGlassBaseX + 0.1, ft = e.axleRearX + e.archR + 0.03, ne = e.axleFrontX - e.archR - 0.03, Ut = 0.54;
  if (W.add(lt(Math.max(vt, ft), Math.min(e.cowlX + 0.05, ne), e.sillY + 8e-3, e.sillY + 0.07, -(st - 0.03), st - 0.03, 0.01, s.interior, "floor")), vt < ft && W.add(lt(vt, ft + 0.02, e.sillY - 0.02, e.sillY + 0.07, -Ut, Ut, 0.01, s.interior, "floorRear")), W.add(lt(Math.max(-0.9, vt + 0.05), 0.7, e.sillY + 0.05, e.sillY + 0.2, -0.09, 0.09, 0.03, s.interior, "tunnel")), W.add(lt(e.cowlX - 0.02, e.frontX - 0.1, e.sillY + 0.08, e.sillY + 0.13, -st, st, 0.01, s.dark, "bayFloor")), S) {
    let g = e.cowlX - 0.04, A = e.cowlX + 0.06, R = 16, P = (D) => Math.min(e.hoodRearY - 0.02, Math.min(S.topAt(g, D), S.topAt(A, D)) - 0.022);
    for (let D = 0; D < R; D++) {
      let z = [];
      for (let O of [Lt(-st, st, D / R), Lt(-st, st, (D + 1) / R)]) for (let j of [g, A]) z.push(jt(j, e.sillY + 0.07, O), jt(j, P(O), O));
      W.add(xe(z, s.dark, "firewall"));
    }
  } else W.add(lt(e.cowlX - 0.04, e.cowlX + 0.06, e.sillY + 0.07, e.hoodRearY - 0.02, -st, st, 0.01, s.dark, "firewall"));
  let Bt = l ? Math.min(e.cowlX - 0.05, e.doorFrontX + 0.03) : e.cowlX - 0.05, be = l ? Math.min(st, S ? S.zAt(Bt, e.beltY - 0.05) - 0.06 : st) : st, Tt = l ? be : Math.min(be, e.ghBaseHalf - 0.055);
  W.add(xe([[Bt, e.beltY - 0.18, -be], [Bt, e.beltY - 0.18, be], [Bt, e.beltY + 0.02, -Tt], [Bt, e.beltY + 0.02, Tt], [Bt - 0.25, e.beltY + 0, -Tt], [Bt - 0.25, e.beltY + 0, Tt], [Bt - 0.31, e.beltY - 0.12, -be], [Bt - 0.31, e.beltY - 0.12, be]], s.interior, "dash"));
  let Jt = (g) => g >= e.roofRearX ? f(g) : Lt(x, e.deckY, ci((e.roofRearX - g) / (e.roofRearX - e.rearGlassBaseX))), de = (g, A, R, P) => {
    let D = new ae();
    D.name = P ? "rearSeat" : "seat";
    let z = e.sillY + 0.07, O = e.sillY + 0.27, j = P ? Math.min(0.5, Jt(g - 0.38) - 0.09 - O) : 0.5;
    return D.add(lt(g - 0.22, g + 0.26, z, O, A - R / 2, A + R / 2, 0.04, s.seat, "cushion")), D.add(xe([[g - 0.3, O - 0.02, A - R / 2], [g - 0.3, O - 0.02, A + R / 2], [g - 0.16, O - 0.02, A - R / 2], [g - 0.16, O - 0.02, A + R / 2], [g - 0.38, O + j - 0.02, A - R / 2 + 0.03], [g - 0.38, O + j - 0.02, A + R / 2 - 0.03], [g - 0.26, O + j, A - R / 2 + 0.03], [g - 0.26, O + j, A + R / 2 - 0.03]], s.seat, "backrest")), P || D.add(lt(g - 0.39, g - 0.29, O + 0.5, O + 0.66, A - 0.13, A + 0.13, 0.025, s.seat, "headrest")), D;
  }, me = (g, A) => S ? Math.min(st, S.zAt(g, A) - 0.045) : c - d - 5e-3, Kt = (g, A, R, P, D, z) => {
    let O = e.archR + 0.03, j = e.axleRearX, X = Math.max(2, Math.ceil((A - g) / 0.08)), nt = ($) => {
      let G = Math.abs($ - j);
      return G < O ? Math.max(R, e.archCY + Math.sqrt(O * O - G * G) - 0.012) : R;
    };
    for (let $ of [1, -1]) for (let G = 0; G < X; G++) {
      let ot = [];
      for (let rt of [Lt(g, A, G / X), Lt(g, A, (G + 1) / X)]) for (let ht of [Math.min(nt(rt), P - 0.02), P]) {
        let Z = me(rt, ht) + 5e-3;
        ot.push([rt, ht, $ * Z], [rt, ht, $ * (Z - 0.03)]);
      }
      D.add(xe(ot, s.interior, z));
    }
  };
  !a && !l && Kt(o ? e.doorRearX - 0.8 : e.rearGlassBaseX + 0.04, e.doorRearX - 0.03, e.sillY + 0.06, e.beltY - 0.02, W, "rearSideTrim");
  let Ce = e.roofY - e.beltY < 0.4, ye = e.beltY + (Ce ? -0.02 : 0.04), Ve = Ce ? Math.min(e.cowlX - 0.42, m(ye + 0.16) - 0.22) : Math.min(e.cowlX - 0.42, m(e.beltY + 0.2) - 0.24), V = Ce ? Math.min((e.doorFrontX + e.doorRearX) / 2 - 0.05, Ve - 0.12) : (e.doorFrontX + e.doorRearX) / 2 - 0.05;
  W.add(de(V, -0.37, 0.5, false), de(V, 0.37, 0.5, false));
  let Ot = e.doorRearX - 0.42, ct = Ot - 0.38;
  if (!a && !l && W.add(de(Ot, 0, Ot - 0.4 < ft ? Math.min(2 * st - 0.1, 1.1) : 2 * st - 0.16, true)), r) W.add(lt(e.rearGlassBaseX - 0.02, e.rearGlassBaseX + 0.35, e.deckY - 0.04, e.deckY, -Math.min(st, v(e.deckY) - 0.052), Math.min(st, v(e.deckY) - 0.052), 0.01, s.interior, "parcelShelf")), W.add(lt(e.rearX + 0.1, e.rearGlassBaseX + 0.02, e.wheelR + 0.26, e.wheelR + 0.3, -st, st, 0.01, s.dark, "trunkFloor")), W.add(lt(e.rearGlassBaseX - 0.02, e.rearGlassBaseX + 0.03, e.wheelR + 0.26, e.deckY - 0.02, -st, st, 5e-3, s.dark, "trunkBulkhead"));
  else if (l) {
    let g = vt, A = e.rearGlassBaseX;
    W.add(lt(g - 0.06, g, e.sillY + 0.05, e.beltY, -st, st, 0.01, s.interior, "bulkhead"));
    let R = [];
    for (let P of [g - 0.06, A - 0.035]) for (let D of [-(c - d + 4e-3), c - d + 4e-3]) R.push(jt(P, U(P), D), jt(P, U(P) - 0.06, D));
    S ? it.add(S.skin(A - 0.024, e.doorRearX - 8e-3, 5, 7, [1, -1], s.body, "rearDeck")) : it.add(xe(R, s.body, "rearDeck"));
    for (let P of [-0.37, 0.37]) {
      let D = g - 0.03, z = A - 0.04, O = g - 0.08, j = g - 0.22, X = e.roofY + 0.03;
      it.add(xe([[D, U(D), P - 0.21], [D, U(D), P + 0.21], [z, U(z), P - 0.2], [z, U(z), P + 0.2], [O, X - 0.04, P - 0.14], [O, X - 0.04, P + 0.14], [j, X, P - 0.14], [j, X, P + 0.14], [z + 0.01, X - 0.06, P - 0.14], [z + 0.01, X - 0.06, P + 0.14]], s.body, "rollHoop")), it.add(lt(j - 0.02, O + 0.01, X - 0.012, X + 8e-3, P - 0.1, P + 0.1, 6e-3, s.pillar, "hoopCap"));
    }
    W.add(lt(e.rearX + 0.2, A, e.sillY + 0.06, e.sillY + 0.1, -st, st, 0.01, s.dark, "engineBayFloor"));
  } else if (o) {
    let g = new ae();
    g.name = "boot", W.add(g);
    let A = s.interior.clone();
    A.color.lerp(new pe(6972765), 0.35), A.roughness = 1;
    let R = S ? H : e.bumperY + e.bumperH + 0.04, P = e.rearX + (S ? 0.12 : 0.04), D = ct + 0.02, z = Math.min(e.wheelR + 0.24, R - 0.09), O = (G, ot) => S ? Math.min(st, S.zAt(G, ot) - 0.045) : c - d - 5e-3, j = S ? Math.min(e.beltY - 0.03, S.prof(e.rearX + 0.1)[2][1] - 0.02) : e.beltY - 0.03, X = Math.min(O(P - 0.03, z - 0.03), O(D, z)) - 0.02, nt = e.axleRearX - e.archR - 0.03, $ = ft;
    g.add(lt(P, D, z - 0.045, z, -Ut, Ut, 8e-3, A, "bootFloor"));
    for (let G of [1, -1]) for (let [ot, rt] of [[P, Math.min(D, nt)], [Math.max(P, $), D]]) rt - ot > 0.04 && g.add(lt(ot, rt, z - 0.045, z, Math.min(G * (Ut - 0.02), G * X), Math.max(G * (Ut - 0.02), G * X), 8e-3, A, "bootFloorSide"));
    Kt(P, D, z - 0.04, j, g, "bootTrim");
    for (let G of [1, -1]) {
      let ot = e.archR + 0.022, rt = z - 0.045, ht = Math.min(Ut, e.trackHalf - 0.27 - 0.115), Z = [[e.axleRearX + ot, rt]], dt = [], mt = (...wt) => {
        for (let St of G < 0 ? wt : [wt[0], wt[2], wt[1]]) dt.push(St[0], St[1], G * St[2]);
      };
      for (let wt = 0; wt <= 10; wt++) {
        let St = Math.PI * wt / 10, Dt = e.archCY + ot * Math.sin(St);
        Dt > rt && Z.push([e.axleRearX + ot * Math.cos(St), Dt]);
      }
      Z.push([e.axleRearX - ot, rt]);
      for (let wt = 0; wt < Z.length - 1; wt++) {
        let [St, Dt] = Z[wt], [ve, It] = Z[wt + 1], Xt = [St, Dt, ht], te = [ve, It, ht], we = [ve, It, O(ve, It) + 0.02], ge = [St, Dt, O(St, Dt) + 0.02];
        mt(Xt, we, te), mt(Xt, ge, we), mt([e.axleRearX, rt, ht], Xt, te);
      }
      let gt = new ke();
      gt.setAttribute("position", new he(dt, 3)), gt.computeVertexNormals();
      let Vt = Re(gt, s.interior, "archHump");
      Vt.castShadow = false, g.add(Vt);
    }
    g.add(lt(P - 0.03, P + 0.025, z - 0.045, R - 0.012, -X, X, 6e-3, s.interior, "loadLip")), g.add(lt(P - (S ? 0.05 : 0.02), P + 0.055, R - 0.022, R - 2e-3, -(X - 0.04), X - 0.04, 6e-3, s.chrome, "scuffPlate")), g.add(lt(D - 0.03, D + 0.06, z - 0.045, e.sillY + 0.28, -X, X, 8e-3, s.interior, "benchBack"));
    for (let G of [-0.28, 0.28]) g.add(lt(P + 0.06, D - 0.06, z, z + 0.012, G - 0.012, G + 0.012, 4e-3, s.chrome, "floorRail"));
    for (let G of [P + 0.12, D - 0.12]) for (let ot of [1, -1]) {
      let rt = Re(new On(0.024, 6e-3, 6, 12), s.chrome, "tieDown");
      rt.rotation.x = Math.PI / 2, rt.position.set(G, z + 6e-3, ot * (X - 0.09)), g.add(rt);
    }
    g.add(lt(Lt(P, D, 0.4) - 0.04, Lt(P, D, 0.4) + 0.04, j - 0.07, j - 0.04, -O(Lt(P, D, 0.4), j - 0.05) + 0.03, -O(Lt(P, D, 0.4), j - 0.05) + 0.045, 4e-3, s.lamp, "bootLamp"));
  } else {
    let g = e.roofRearX - 0.08;
    W.add(lt(g - 0.06, g, e.sillY + 0.05, e.beltY + 0.01, -(c - d + 4e-3), c - d + 4e-3, 0.012, s.body, "cabBack")), W.add(lt(e.rearX + 0.06, g - 0.05, Ct - 0.05, Ct, -st, st, 0.01, s.interior, "bedFloor"));
    for (let A = 0; A < 6; A++) {
      let R = Lt(-st + 0.15, st - 0.15, A / 5);
      W.add(lt(e.rearX + 0.12, g - 0.1, Ct, Ct + 0.012, R - 0.025, R + 0.025, 4e-3, s.chassis, "bedRib"));
    }
    for (let A of [1, -1]) W.add(lt(e.axleRearX - e.archR - 0.03, e.axleRearX + e.archR + 0.03, Ct - 0.02, e.archCY + e.archR + 0.04, A * 0.5, A * (c - d + 4e-3), 0.04, s.body, "wheelTub")), W.add(lt(e.rearX + 0.02, g, e.deckY - 5e-3, e.deckY + 0.025, A * (c - d - 0.01), A * (c + 0.01), 8e-3, s.body, "bedRail"));
  }
  let xt = new ae();
  xt.name = "steeringWheel";
  let Wt = Re(new On(0.17, 0.022, 6, 14), s.dark, "swRim"), Gt = lt(-0.16, 0.16, -0.016, 0.016, -0.012, 0.012, 4e-3, s.dark, "swSpoke"), Me = lt(-0.016, 0.016, -0.16, 0, -0.012, 0.012, 4e-3, s.dark, "swSpoke"), en = Qe(0.045, 0.045, 0.04, 8, s.dark, "swHub");
  en.rotation.x = Math.PI / 2;
  let un = new ae();
  un.add(Wt, Gt, Me, en), un.rotation.y = Math.PI / 2, xt.add(un);
  let Be = new ae();
  Be.position.set(Ve, ye, -0.37), Be.rotation.z = -0.45, Be.add(xt), W.add(Be);
  {
    let g = jt(e.cowlX - 0.2, e.beltY - 0.08, -0.37), A = jt(Ve, ye, -0.37);
    A.addScaledVector(g.clone().sub(A).normalize(), 0.025), W.add(ii(A.toArray(), g.toArray(), 0.024, 6, s.dark, "column"));
  }
  let zn = jt(V + 0.24, e.sillY + 0.19, 0), si = jt(V + 0.28, e.sillY + 0.4, 0);
  W.add(ii(zn.toArray(), si.toArray(), 0.012, 6, s.chrome, "gearLever"));
  let Zr = Re(new rn(0.034, 1), s.dark, "knob");
  Zr.position.copy(si), W.add(Zr), W.add(lt(zn.x - 0.06, zn.x + 0.06, e.sillY + 0.19, e.sillY + 0.215, -0.06, 0.06, 0.01, s.dark, "gaiter"));
  let fn = new ae();
  fn.name = "greenhouse", it.add(fn);
  let es = 0.05, ns = 0.012, Ks = 0.072, $r = (g, A, R, P, D) => {
    let z = S ? 8 : 1, O = (X) => S ? S.prof(X)[5][0] + 0.02 : c - d + 0.012, j = (X) => S ? S.prof(X)[5][1] - 2e-3 : (X < e.doorRearX ? U(X) : e.beltY) - 6e-3;
    for (let X = 0; X < z; X++) {
      let nt = [];
      for (let $ of [Lt(R, P, X / z), Lt(R, P, (X + 1) / z)]) {
        let G = j($), ot = v(e.beltY) - 0.05, rt = Math.max(O($), v(e.beltY) + 0.01);
        nt.push(jt($, G, A * rt), jt($, G - 0.03, A * rt), jt($, Math.max(G, e.beltY) + 4e-3, A * ot), jt($, G - 0.03, A * ot));
      }
      g.add(xe(nt, s.dark, D));
    }
  }, Ui = e.roofY, hl = e.roofY - 0.06, Ni = l && e.wsBow != null, js = (g) => ci((g - e.beltY) / (e.roofY - e.beltY)), Ei = (g, A) => m(g) - Lt(e.wsBow ?? 0, e.wsBowTop ?? e.wsBow ?? 0, js(g)) * A * A + (e.wsBulge ?? 0) * 4 * js(g) * (1 - js(g)), Qs = [-1, -0.97, -0.92, -0.86, -0.8, -0.65, -0.4, -0.15, 0.15, 0.4, 0.65, 0.8, 0.86, 0.92, 0.97, 1], Oo = (g) => Math.max(0, (Math.abs(g) - 0.8) / 0.2) ** 2, Es = (g) => e.beltY + 0.03 - (e.wsSag ?? 0) * (1 - g * g) + 0.035 * Oo(g), T = (g) => e.roofY - 0.06 - 0.03 * Oo(g);
  if (Ni) {
    S && fn.add(S.skin(Math.min(e.cowlX - 0.14, e.doorFrontX + 0.01), e.cowlX + 0.062, 5, 7, [1, -1], s.body, "scuttle"));
    let g = 6e-3, A = (D, z) => z * (v(D) - 0.03 + 4e-3), R = (D, z, O, j, X = 0) => {
      for (let nt = 0; nt < D.length - 1; nt++) {
        let $ = [];
        for (let G of [D[nt], D[nt + 1]]) {
          let ot = z(G), rt = O(G);
          if ($.push(jt(Ei(rt, G) + g, rt, A(rt, G)), jt(Ei(rt, G) - 0.016, rt, A(rt, G)), jt(Ei(ot, G) + g, ot, A(ot, G)), jt(Ei(ot, G) - 0.016, ot, A(ot, G))), X) {
            let ht = Math.min(ot - X, e.beltY - 0.012);
            $.push(jt(Ei(ot, G) + g, ht, A(ot, G)), jt(Ei(ot, G) - 0.03, ht, A(ot, G)));
          }
        }
        fn.add(xe($, s.pillar, j));
      }
    }, P = e.roofY - 0.06;
    R(Qs, (D) => Es(D) - 4e-3, (D) => Es(D) + 0.075 - 0.02 * D * D, "wsBase", 0.05), R(Qs, (D) => T(D) - 0.028, (D) => T(D) + 0.01, "header");
    for (let D of [1, -1]) {
      let z = D > 0 ? [0.93, 1] : [-1, -0.93], O = [0, 0.2, 0.4, 0.6, 0.8, 1];
      for (let j = 0; j < O.length - 1; j++) R(z, (X) => Lt(Es(X), T(X) + 0.01, O[j]), (X) => Lt(Es(X), T(X) + 0.01, O[j + 1]), "wsSide");
    }
  } else if (l) {
    let g = (A, R, P, D) => {
      let z = [];
      for (let O of [A, R]) for (let j of [-1, 1]) {
        let X = j * (v(O) + P), nt = j * (v(O) + P - 0.012);
        z.push(jt(m(O) + 0.012, O, nt), jt(m(O) - 0.045, O, nt), jt(m(O) - 3e-3, O, X), jt(m(O) - 0.035, O, X));
      }
      fn.add(xe(z, s.pillar, D));
    };
    g(e.roofY - 0.072, e.roofY - 0.035, 4e-3, "header"), g(e.beltY - 5e-3, e.beltY + 0.04, 0, "wsBase");
  } else {
    let g = (R) => Lt(e.rearGlassBaseX, e.roofRearX, (R - e.deckY) / (x - e.deckY)), A = [];
    for (let R of [1, -1]) {
      for (let z of [Ks, 0.03]) {
        A.push([m(Ui - z) + ns, Ui - z, R * (v(Ui - z) + ns)]);
        let O = x - (o ? Math.min(z, 0.06) : z);
        A.push([o ? e.roofRearX - 0.02 : g(O) - ns, O, R * (v(O) + ns)]);
      }
      A.push([e.wsTopX - 0.04, Ui, R * (e.roofHalf - 0.05)], [e.roofRearX + 0.07, x, R * (v(x) - 0.05)]);
      let P = [e.wsTopX - 0.02, Math.max(e.doorRearX, e.roofRearX) + 0.01], D = [];
      for (let z of P) for (let O of [0.05, 0.112]) {
        let j = f(z) - O;
        D.push([z, j, R * (v(j) - 0.036)], [z, j, R * (v(j) - 0.056)]);
      }
      fn.add(xe(D, s.dark, "roofSeal"));
    }
    fn.add(xe(A, s.roof, "roof"));
  }
  Ni || fn.add(lt(e.cowlX - 0.04, e.cowlX + 0.05, e.hoodRearY - 0.03, e.beltY + 0.02, -(c - d), c - d, 0.01, s.dark, "cowl"));
  for (let g of [-0.42, 0.12]) {
    let A = lt(-0.01, 0.01, -6e-3, 6e-3, -0.25, 0.25, 2e-3, s.dark, "wiper");
    A.position.set(e.cowlX - 0.04, e.beltY + 0.035, g), A.rotation.z = Math.atan2(e.roofY - e.beltY, e.cowlX - e.wsTopX) - Math.PI / 2 + Math.PI / 2, A.rotation.y = 0.12, fn.add(A);
  }
  for (let g of [1, -1]) {
    let A = g > 0 ? "R" : "L", R = (Z, dt = 0) => g * (v(Z) - dt), P = e.beltY, D = e.roofY - 0.04;
    if (Ni || fn.add(xe([[m(P), P, R(P)], [m(P) - 0.1, P, R(P)], [m(P), P, R(P, 0.06)], [m(P) - 0.1, P, R(P, 0.06)], [m(D), D, R(D)], [m(D) - 0.09, D, R(D)], [m(D), D, R(D, 0.06)], [m(D) - 0.09, D, R(D, 0.06)]], s.pillar, "aPillar" + A)), l) continue;
    let z = (Z, dt) => (S ? Math.min(dt, S.topAt(Z, e.ghBaseHalf)) : Math.min(dt, U(Z))) - 0.05;
    $r(fn, g, o ? e.rearGlassBaseX + 0.035 : e.rearGlassBaseX - 0.015, e.doorRearX + 5e-3, "beltSeal" + A);
    let O = [[e.doorRearX - 0.01, z(e.doorRearX - 0.01, e.beltY)], [e.doorRearX + 0.03, f(e.doorRearX) - 0.03], [e.roofRearX - 0.02 + (o ? 0 : 0.012), x - 0.03], [e.rearGlassBaseX, e.deckY], [e.rearGlassBaseX + 0.02, z(e.rearGlassBaseX + 0.02, e.deckY)]], j = e.doorRearX, X = (e.rearDoorX ?? j) - (e.quarterLen ?? 0), nt = e.quarterLen && e.rearDoorX != null ? (() => {
      let Z = (mt) => Jt(mt) - 0.09, dt = [[j - 0.07, e.beltY + 0.05], [j - 0.04, Z(j - 0.04)]];
      return X + 0.1 < e.roofRearX - 0.05 && dt.push([e.roofRearX, Z(e.roofRearX)]), dt.push([X + 0.1, Z(X + 0.1)], [X - 0.04, e.beltY + 0.05]), dt;
    })() : e.quarterLen ? [[j - 0.07, e.beltY + 0.05], [j - 0.04, e.roofY - 0.09], [j - 0.04 - e.quarterLen + 0.06, e.roofY - 0.09], [j - 0.07 - e.quarterLen - 0.04, e.beltY + 0.05]] : [[j - 0.07, e.beltY + 0.05], [j - 0.04, f(j) - 0.09], [e.roofRearX + 0.12, f(e.roofRearX + 0.12) - 0.09], [r ? j - 0.48 : e.rearGlassBaseX + 0.17, e.beltY + 0.05]], $ = (Z) => Lt(e.beltY, e.deckY, ci((j - Z) / (j - e.rearGlassBaseX))) + 0.045;
    for (let Z of nt) Z[1] < e.beltY + 0.06 && (Z[1] = $(Z[0]));
    let G = nt[2][0] < nt[1][0] - 0.12, ot = new yi(O.map(([Z, dt]) => new bt(Z, dt)));
    G && ot.holes.push(new Ir(nt.map(([Z, dt]) => new bt(Z, dt))));
    let rt = new Os(ot, { depth: 0.05, bevelEnabled: false }), ht = rt.attributes.position;
    for (let Z = 0; Z < ht.count; Z++) {
      let dt = ht.getZ(Z);
      ht.setZ(Z, g > 0 ? v(ht.getY(Z)) - 0.05 + dt : -v(ht.getY(Z)) + dt);
    }
    if (rt.computeVertexNormals(), fn.add(Re(rt, s.pillar, "cPanel" + A)), G) for (let [Z, dt, mt] of [[0.012, false, "quarterGlass"], [0.016, true, "quarterGlassIn"]]) fn.add(Uh(g > 0 !== dt ? nt : [...nt].reverse(), (gt) => g * (v(gt) - Z), s.glass, mt + A));
    if (e.rearDoorX != null) {
      let Z = e.rearDoorX, dt = [];
      for (let mt of [Z - 0.035, Z + 0.035]) for (let gt of [e.beltY, Jt(mt) - 0.03]) dt.push(jt(mt, gt, R(gt, -8e-3)), jt(mt, gt, R(gt, 0.03)));
      fn.add(xe(dt, s.pillar, "cPillar" + A));
    }
  }
  let Y = [];
  {
    let g = e.beltY + 0.03, A = e.roofY - 0.06, R = 0.012, P = [m(g) - R, g, -(v(g) - 0.06)], D = [m(g) - R, g, v(g) - 0.06], z = [m(A) - R, A, v(A) - 0.06], O = [m(A) - R, A, -(v(A) - 0.06)];
    if (Ni) {
      let Z = [], dt = [];
      for (let wt = 0; wt <= 6; wt++) for (let St of Qs) {
        let Dt = Lt(Es(St), T(St) + 4e-3, wt / 6);
        Z.push(Ei(Dt, St) - R, Dt, St * (v(Dt) - 0.03));
      }
      let mt = Qs.length;
      for (let wt = 0; wt < 6; wt++) for (let St = 0; St < mt - 1; St++) {
        let Dt = wt * mt + St, ve = Dt + 1, It = Dt + mt, Xt = It + 1;
        dt.push(Dt, It, ve, ve, It, Xt);
      }
      let gt = new ke();
      gt.setAttribute("position", new he(Z, 3)), gt.setIndex(dt), gt.computeVertexNormals();
      let Vt = s.glass.clone();
      Vt.side = Mn, Vt.flatShading = false, fn.add(Re(gt, Vt, "windshield"));
    } else fn.add(Lo(P, D, z, O, s.glass, "windshield"), Lo(P, O, z, D, s.glass, "windshieldIn"));
    let j = (ht) => Lt(e.rearGlassBaseX, e.roofRearX, (ht - e.deckY) / (x - e.deckY)), X = e.deckY - 0.012, nt = x - 0.06, $ = [j(X) + R, X, v(X) - 0.03], G = [j(X) + R, X, -(v(X) - 0.03)], ot = [j(nt) + R, nt, -(v(nt) - 0.03)], rt = [j(nt) + R, nt, v(nt) - 0.03];
    Y.push(Lo($, G, ot, rt, s.glass, "rearGlass"), Lo($, rt, ot, G, s.glass, "rearGlassIn")), !o && !l && fn.add(...Y);
  }
  let Q = new ae();
  if (Q.name = "hood", Q.position.set(e.cowlX + 0.06, e.hoodRearY, 0), S) {
    let g = e.cowlX + 0.06, A = Math.max(S.yC(g), S.prof(g)[5][1]) + 4e-3;
    if (Q.position.set(g, A, 0), Q.add(...S.lid(g + 4e-3, S.noseX - 6e-3, -g, -A, "hoodPanel")), it.add(S.gutter(g, S.noseX, true, false, "hoodGutter")), e.hoodVents) for (let R of [-0.36, 0.36]) {
      let P = g + 0.25, D = g + 0.62, z = [];
      for (let O of [P, D]) for (let j of [R - 0.13, R + 0.13]) z.push(jt(O - g, S.yC(O) - A - 8e-3, j), jt(O - g, S.yC(O) - A + 0.012, j));
      Q.add(xe(z, s.flare, "hoodVent"));
      for (let O = 0; O < 4; O++) {
        let j = Lt(P + 0.06, D - 0.06, O / 3);
        Q.add(lt(j - 0.012 - g, j + 0.012 - g, S.yC(j) - A + 0.01, S.yC(j) - A + 0.02, R - 0.11, R + 0.11, 4e-3, s.dark, "ventSlat"));
      }
    }
  } else {
    let g = k, A = w, R = _, P = 0.045, D = 0.03, z = -Q.position.x, O = -Q.position.y, j = [];
    for (let [rt, ht] of [[A, e.hoodRearY], [R, e.hoodFrontY]]) for (let Z of [-g, g]) j.push(jt(rt + z, ht - P + O, Z), jt(rt + z + (rt === A ? D : -D), ht + O, Z + (Z < 0 ? D : -D)));
    Q.add(xe(j, s.body, "hoodPanel"));
    {
      let rt = (gt) => Lt(e.hoodRearY, e.hoodFrontY, (gt - A) / (R - A)) - P + O, ht = A + 0.08, Z = R - 0.08, dt = g - 0.1, mt = [];
      for (let gt of [ht, Z]) for (let Vt of [-dt, dt]) mt.push(jt(gt + z, rt(gt) + 4e-3, Vt), jt(gt + z, rt(gt) - 0.014, Vt));
      Q.add(xe(mt, s.interior, "hoodInner"));
    }
    let X = (rt) => Lt(e.hoodRearY, e.hoodFrontY, (rt - A) / (R - A));
    e.hoodTrim && Q.add(lt(R - 0.022 + z, R + 6e-3 + z, X(R) - 0.03 + O, X(R) - 8e-3 + O, -g + 0.03, g - 0.03, 5e-3, s.chrome, "hoodTrim"));
    for (let rt of [-0.3, 0.3]) Q.add(lt(A + 0.09 + z, A + 0.12 + z, X(A + 0.1) - 6e-3 + O, X(A + 0.1) + 0.01 + O, rt - 0.014, rt + 0.014, 3e-3, s.dark, "washerJet"));
    if (e.hoodVents) for (let rt of [-0.36, 0.36]) {
      let ht = A + 0.22, Z = A + 0.62, dt = [];
      for (let mt of [ht, Z]) for (let gt of [rt - 0.13, rt + 0.13]) dt.push(jt(mt + z, X(mt) + O - 0.01, gt), jt(mt + z, X(mt) + O + 8e-3, gt));
      Q.add(xe(dt, s.flare, "hoodVent"));
      for (let mt = 0; mt < 4; mt++) {
        let gt = Lt(ht + 0.06, Z - 0.06, mt / 3);
        Q.add(lt(gt - 0.012 + z, gt + 0.012 + z, X(gt) + O + 6e-3, X(gt) + O + 0.016, rt - 0.11, rt + 0.11, 4e-3, s.dark, "ventSlat"));
      }
    }
    if (e.colors.stripe != null) for (let rt of [-0.16, 0.16]) {
      let ht = [];
      for (let Z of [A + 0.035, R - 0.035]) for (let dt of [rt - 0.065, rt + 0.065]) ht.push(jt(Z + z, X(Z) + O - 4e-3, dt), jt(Z + z, X(Z) + O + 4e-3, dt));
      Q.add(xe(ht, s.stripe, "hoodStripe"));
    }
    let nt = 0.035, $ = 0.33, G = A + 0.05, ot = R - 0.42;
    e.hoodBulge && Q.add(xe([[G + z, X(G) - 0.01 + O, -$], [G + z, X(G) - 0.01 + O, $], [ot + z, X(ot) - 0.01 + O, -$], [ot + z, X(ot) - 0.01 + O, $], [G + 0.02 + z, X(G) + nt + O, -$ + 0.07], [G + 0.02 + z, X(G) + nt + O, $ - 0.07], [ot - 0.12 + z, X(ot) + nt * 0.4 + O, -$ + 0.07], [ot - 0.12 + z, X(ot) + nt * 0.4 + O, $ - 0.07]], s.body, "hoodBulge"));
  }
  it.add(Q), K.hood = Q;
  let et = new ae();
  if (et.name = "trunk", r) {
    et.position.set(e.rearGlassBaseX - 0.02, e.deckY, 0);
    let g = c - d - 6e-3, A = e.rearGlassBaseX - 0.03, R = e.rearX + 0.02, P = 0.045, D = 0.025, z = -et.position.x, O = -et.position.y, j = [];
    for (let X of [A, R]) for (let nt of [-g, g]) j.push(jt(X + z, e.deckY - P + O, nt), jt(X + z + (X === A ? -D : D), e.deckY + 5e-3 + O, nt + (nt < 0 ? D : -D)));
    if (S ? (et.add(...S.lid(S.tailX + 6e-3, A, z, O, "trunkLid")), it.add(S.gutter(S.tailX, A, false, true, "trunkGutter"))) : et.add(xe(j, s.body, "trunkLid")), e.bootSpoiler) {
      let X = e.rearX + 0.04, nt = e.rearX + 0.26, $ = g - 0.06, G = (ot) => (S ? S.yC(ot) : e.deckY) + 5e-3;
      et.add(xe([[X + z, G(X) + O, -$], [X + z, G(X) + O, $], [nt + z, G(nt) + O, -$], [nt + z, G(nt) + O, $], [X + z, G(X) + 0.065 + O, -$ + 0.02], [X + z, G(X) + 0.065 + O, $ - 0.02], [X + 0.06 + z, G(X) + 0.06 + O, -$ + 0.02], [X + 0.06 + z, G(X) + 0.06 + O, $ - 0.02]], s.body, "bootSpoiler"));
    }
  } else if (l) {
    let g = e.rearGlassBaseX - 0.03, A = e.rearX + 0.02, R = S ? S.yC(g) : U(g), P = 0.045, D = 0.025, z = c - d - 6e-3;
    et.position.set(g, R, 0);
    let O = new ae();
    O.position.set(-g, -R, 0), et.add(O);
    let j = [];
    for (let [nt, $] of [[g, R], [A, e.deckY]]) for (let G of [-z, z]) j.push(jt(nt, $ - P, G), jt(nt + (nt === g ? -D : D), $ + 5e-3, G + (G < 0 ? D : -D)));
    S ? (O.add(...S.lid(S.tailX + 6e-3, g, 0, 0, "engineCover")), it.add(S.gutter(S.tailX, g, false, true, "engineGutter"))) : O.add(xe(j, s.body, "engineCover"));
    let X = S ? (nt) => S.yC(nt) + 8e-3 : (nt) => Lt(R, e.deckY, (nt - g) / (A - g));
    for (let nt of [-0.37, 0.37]) {
      let $ = e.rearX + 0.55, G = e.roofY + 0.03 - 0.06;
      O.add(xe([[g - 5e-3, X(g), nt - 0.2], [g - 5e-3, X(g), nt + 0.2], [g - 5e-3, G, nt - 0.14], [g - 5e-3, G, nt + 0.14], [g - 0.45, Lt(G, X(g - 0.45), 0.45), nt - 0.12], [g - 0.45, Lt(G, X(g - 0.45), 0.45), nt + 0.12], [$, X($) + 5e-3, nt - 0.07], [$, X($) + 5e-3, nt + 0.07], [g - 0.3, X(g - 0.3), nt - 0.2], [g - 0.3, X(g - 0.3), nt + 0.2]], s.body, "fairing"));
    }
    for (let nt = 0; nt < 5; nt++) {
      let $ = g - 0.42 - nt * 0.07;
      O.add(lt($ - 0.022, $ + 0.022, X($) - 0.01, X($) + 8e-3, -0.2, 0.2, 4e-3, s.dark, "vent"));
    }
    if (e.topPipes) for (let nt of [-0.14, 0.14]) {
      let $ = [g - 0.16, X(g - 0.16) - 0.12, nt], G = [g - 0.24, X(g - 0.24) + 0.07, nt];
      O.add(ii($, G, 0.05, 10, s.chrome, "topPipe"));
      let ot = Re(new $i(0.038, 10), s.dark, "pipeTip");
      ot.position.set(G[0], G[1] + 2e-3, nt), ot.quaternion.setFromUnitVectors(jt(0, 0, 1), jt(G[0] - $[0], G[1] - $[1], 0).normalize()), O.add(ot);
    }
    if (e.wing) {
      let nt = new ae();
      nt.name = "wing";
      let $ = e.rearX + 0.24, G = c - 0.2;
      nt.add(xe([[$ + 0.17, 0.01, -G], [$ + 0.17, 0.01, G], [$ + 0.15, 0.045, -G], [$ + 0.15, 0.045, G], [$ - 0.16, 0.035, -G + 0.02], [$ - 0.16, 0.035, G - 0.02], [$ - 0.17, 5e-3, -G + 0.02], [$ - 0.17, 5e-3, G - 0.02]], s.body, "wingBlade"));
      for (let ot of [-0.42, 0.42]) nt.add(lt($ - 0.06, $ + 0.06, -0.22, 0.012, ot - 0.012, ot + 0.012, 4e-3, s.pillar, "wingStrut"));
      nt.position.y = S ? X($) - 4e-3 : e.deckY + 4e-3, nt.userData.restY = nt.position.y, O.add(nt), K.wing = nt;
    }
  } else if (o) {
    et.position.set(e.roofRearX, x - 0.03, 0);
    let g = new ae();
    g.position.set(-e.roofRearX, -(x - 0.03), 0), et.add(g), g.add(...Y);
    let A = c - d - 6e-3;
    if (S ? (e.rearGlassBaseX > S.tailX + 0.03 && g.add(S.skin(S.tailX + 6e-3, e.rearGlassBaseX + 0.03, 5, 7, [1, -1], s.body, "tailgateSkin")), g.add(S.skin(e.rearX, S.tailX, 0, 7, [1, -1], s.body, "tailgateTail", [H + 4e-3, 9]), S.cap(e.rearX, "tailgateCap", -1, [H + 4e-3, 9]), tt)) : g.add(lt(e.rearX - 5e-3, e.rearGlassBaseX + 0.03, e.bumperY + e.bumperH + 0.045, e.deckY + 0.02, -A, A, 0.02, s.body, "tailgateSkin")), e.spareWheel) {
      let D = Lt(e.bumperY + e.bumperH, e.deckY, 0.5) + 0.06, z = e.wheelR * 0.96, O = Qe(z, z, e.tireW * 0.85, 18, s.tire, "spareTyre");
      O.rotation.z = Math.PI / 2, O.position.set(e.rearX - e.tireW * 0.45, D, 0), g.add(O);
      let j = Qe(z * 0.82, z * 0.82, 0.02, 18, s.pillar, "spareCover");
      j.rotation.z = Math.PI / 2, j.position.set(e.rearX - e.tireW * 0.88, D, 0), g.add(j);
      let X = Qe(z * 0.86, z * 0.86, 0.012, 18, s.chrome, "spareRing");
      X.rotation.z = Math.PI / 2, X.position.set(e.rearX - e.tireW * 0.87, D, 0), g.add(X);
    }
    if (!S) if (e.tailBand) {
      let D = Lt(e.bumperY + e.bumperH + 0.035, e.deckY - 0.05, 0.55);
      g.add(lt(e.rearX - 0.016, e.rearX + 0.01, D - 0.05, D + 0.05, -(c - d - 0.02), c - d - 0.02, 6e-3, s.pillar, "tailgateBand"));
    } else if (e.spareWheel) {
      for (let D of [1, -1]) g.add(lt(e.rearX - 0.02, e.rearX, e.beltY - 0.3, e.beltY - 0.24, D * (c - d) - (D > 0 ? 0.13 : 0), D * (c - d) + (D > 0 ? 0 : 0.13), 8e-3, s.dark, "gateHinge"));
      g.add(lt(e.rearX - 0.03, e.rearX, e.beltY - 0.1, e.beltY - 0.06, -(c - d - 0.05), -(c - d - 0.19), 6e-3, s.dark, "gateHandle"));
    } else {
      let D = e.bumperY + e.bumperH + 0.085, z = e.rearX - 6e-3;
      g.add(ln(z - 4e-3, z + 0.02, D, D + 0.17, -0.3, 0.3, 0.025, s.dark, "plateRecess"), _e(z - 5e-3, D + 0.075, 0.46, 0.105)), g.add(lt(z - 0.03, z + 0.01, D + 0.165, D + 0.195, -0.27, 0.27, 8e-3, s.chrome, "tailgateHandle"));
    }
    if (e.tailBand && !S) for (let D of [e.deckY - 0.075]) g.add(lt(e.rearX - 0.012, e.rearX + 0.01, D - 6e-3, D + 6e-3, -(c - d - 0.05), c - d - 0.05, 3e-3, s.chrome, "gateTrim"));
    let R = (D) => Lt(e.rearGlassBaseX, e.roofRearX, (D - e.deckY) / (x - e.deckY)), P = x - 0.06;
    if (g.add(xe([[R(P), P, -(v(P) - 0.02)], [R(P), P, v(P) - 0.02], [e.roofRearX + 0.02, x - 0.02, -(e.roofHalf - 0.04)], [e.roofRearX + 0.02, x - 0.02, e.roofHalf - 0.04], [R(P) + 0.04, P, -(v(P) - 0.02)], [R(P) + 0.04, P, v(P) - 0.02]], s.roof, "hatchHeader")), e.roofSpoiler) {
      let D = e.roofRearX + 0.06, z = e.roofSpoiler;
      g.add(xe([[D, x + 5e-3, -(e.roofHalf - 0.02)], [D, x + 5e-3, e.roofHalf - 0.02], [D, x - 0.05, -(e.roofHalf - 0.02)], [D, x - 0.05, e.roofHalf - 0.02], [D - z, x - 0.02, -(e.roofHalf - 0.06)], [D - z, x - 0.02, e.roofHalf - 0.06], [D - z, x - 0.045, -(e.roofHalf - 0.06)], [D - z, x - 0.045, e.roofHalf - 0.06]], s.roof, "roofSpoiler"));
    }
  } else {
    et.position.set(e.rearX, Ct - 0.03, 0);
    let g = new ae();
    g.position.set(-e.rearX, -(Ct - 0.03), 0), et.add(g);
    let A = c - d - 6e-3;
    g.add(lt(e.rearX - 0.01, e.rearX + 0.05, Ct - 0.03, e.deckY + 0.01, -A, A, 0.015, s.body, "tailgate"));
    {
      let R = Ct + 0.02, P = e.deckY - 0.045, D = A - 0.1, z = e.rearX - 0.01;
      for (let O of [R, P]) g.add(lt(z - 0.014, z + 0.01, O - 0.014, O + 0.014, -D, D, 6e-3, s.body, "gatePress"));
      for (let O of [1, -1]) g.add(lt(z - 0.014, z + 0.01, R, P, O * D - 0.014, O * D + 0.014, 6e-3, s.body, "gatePress"));
      g.add(ln(z - 8e-3, z + 0.01, P - 0.1, P - 0.03, -0.13, 0.13, 0.015, s.dark, "latchRecess"), lt(z - 0.022, z, P - 0.078, P - 0.052, -0.1, 0.1, 5e-3, s.chrome, "tailgateHandle"));
    }
    g.add(lt(e.rearX + 0.05, e.rearX + 0.06, Ct, e.deckY - 0.03, -A + 0.05, A - 0.05, 4e-3, s.interior, "tailgateInner"));
  }
  it.add(et), K.trunk = et;
  let q = {};
  for (let g of [1, -1]) {
    let A = g > 0 ? "R" : "L", R = new ae();
    R.name = "door" + A, R.position.set(e.doorFrontX, 0, g * (c - 0.01));
    let P = new ae();
    P.position.set(-e.doorFrontX, 0, -g * (c - 0.01)), R.add(P);
    let D = e.doorRearX + 8e-3, z = e.doorFrontX - 8e-3;
    S ? P.add(S.skin(D, z, 0, 5, [g], s.body, "doorSkin")) : P.add(Do([[D, e.sillY + 0.07], [z, e.sillY + 0.07], [z, e.beltY - 5e-3], [D, e.beltY - 5e-3]], g * (c - d), g * c, u, s.body, "doorSkin"));
    for (let [St, Dt] of [[D, D + 0.035], [z - 0.035, z]]) {
      let ve = S ? 5 : 1, It = e.sillY + 0.08, Xt = e.beltY - 0.05;
      for (let te = 0; te < ve; te++) {
        let we = [];
        for (let ge of [Lt(It, Xt, te / ve), Lt(It, Xt, (te + 1) / ve)]) for (let nn of [St, Dt]) {
          let Ue = S ? S.zAt(nn, ge) - 6e-3 : c - d + 4e-3;
          we.push(jt(nn, ge, g * Ue), jt(nn, ge, g * (Ue - 0.05)));
        }
        P.add(xe(we, s.dark, "doorSeal"));
      }
    }
    let O = S ? S.wMax(0) - 0.062 : c - d + 2e-3, j = S ? S.prof(0)[5][1] - 0.015 : e.beltY - 0.03;
    if (P.add(lt(D + 0.03, z - 0.03, e.sillY + 0.09, j, g * (O - 0.032), g * O, 0.01, s.interior, "doorTrim")), P.add(lt(D + 0.2, z - 0.35, e.beltY - 0.25, e.beltY - 0.2, g * (O - 0.072), g * (O - 2e-3), 0.01, s.seat, "armrest")), S || P.add(Lh(D + 0.01, e.beltY - 0.03, z - 0.01, e.beltY - 0.03, g, c, s.body)), !S) P.add(lt(D + 0.1, D + 0.26, e.beltY - 0.08, e.beltY - 0.055, g * (c - 5e-3), g * (c + 0.012), 4e-3, s.chrome, "handle"));
    else if (!l) {
      let St = D + 0.18, Dt = e.beltY - 0.1, ve = S.zAt(St, Dt);
      P.add(lt(St - 0.08, St + 0.08, Dt - 0.012, Dt + 0.012, g * (ve - 0.01), g * (ve + 0.01), 4e-3, s.chrome, "handle"));
    }
    let X = (St, Dt) => S ? S.zAt(St, Dt) : c;
    if (e.rubStrip && P.add(lt(D + 4e-3, z - 4e-3, e.rubStrip - 0.028, e.rubStrip + 0.028, g * (c - 0.01), g * (c + 0.016), 8e-3, s.flare, "rubStrip")), e.sideVent) {
      let St = e.sillY + 0.32, Dt = z - 0.4, ve = z - 0.08, It = (we, ge, nn) => g * (X(we, ge) + nn), Xt = [], te = [];
      for (let we of [Dt, ve]) for (let ge of [St - 0.024, St + 0.024]) Xt.push([we, ge, It(we, ge, -0.01)], [we, ge, It(we, ge, 4e-3)]);
      for (let we of [Dt + 0.015, ve - 0.015]) for (let ge of [St - 6e-3, St + 6e-3]) te.push([we, ge, It(we, ge, -4e-3)], [we, ge, It(we, ge, 8e-3)]);
      P.add(xe(Xt, s.dark, "sideVent"), xe(te, s.chrome, "ventBlade"));
    }
    let nt = (St, Dt = 0) => g * (v(St) - Dt), $ = (St) => m(St) - 0.1, G = e.beltY - 5e-3, ot = e.roofY - Ks - 4e-3, rt = f(D) - Ks - 4e-3, ht = 0.045, Z = (St, Dt, ve) => l || P.add(xe([[St[0], St[1], nt(St[1])], [St[0] + St[2], St[1] + St[3], nt(St[1] + St[3])], [St[0], St[1], nt(St[1], 0.035)], [St[0] + St[2], St[1] + St[3], nt(St[1] + St[3], 0.035)], [Dt[0], Dt[1], nt(Dt[1])], [Dt[0] + Dt[2], Dt[1] + Dt[3], nt(Dt[1] + Dt[3])], [Dt[0], Dt[1], nt(Dt[1], 0.035)], [Dt[0] + Dt[2], Dt[1] + Dt[3], nt(Dt[1] + Dt[3], 0.035)]], s.pillar, ve));
    Z([$(G), G, -ht, 0], [$(ot), ot, -ht, 0], "frameFront"), Z([$(ot), ot, 0, -ht], [D + 0.01, rt, 0, -ht], "frameTop"), Z([D + 0.01, rt, ht, 0], [D, G, ht, 0], "frameRear");
    let dt = e.beltY - 0.012, mt = ot - ht, gt = [[D + ht, dt], [$(dt) - ht, dt], [$(mt) - ht * 0.8, mt], [D + ht + 0.01, rt - ht]];
    l || (P.add(Uh(g > 0 ? gt : [...gt].reverse(), (St) => g * (v(St) - 0.018), s.glass, "doorGlass")), P.add(Uh(g > 0 ? [...gt].reverse() : gt, (St) => g * (v(St) - 0.022), s.glass, "doorGlassIn"))), l || $r(P, g, D, z, "beltSeal" + A), S || P.add(lt(D, z, e.beltY - 0.012, e.beltY + 8e-3, g > 0 ? c - d : -c, g > 0 ? c : -c + d, 0.01, s.body, "doorCap"));
    let Vt = S ? S.zAt(z - 0.15, e.beltY - 0.02) : c, wt = g * (Vt + 0.02);
    P.add(lt(z - 0.18, z - 0.12, e.beltY, e.beltY + 0.05, g * (Vt - 0.03), wt, 6e-3, s.chrome, "mirrorStalk")), P.add(lt(z - 0.2, z - 0.1, e.beltY + 0.04, e.beltY + 0.11, wt - g * 0.02, wt + g * 0.06, 0.012, s.mirror, "mirror")), it.add(R), q[A] = R, K["door" + A] = R;
  }
  let Pt = 0.46, Ht = e.sillY + 0.02, ie = e.sillY + 0.12;
  for (let g of [1, -1]) J.add(lt(e.rearX + 0.3, e.frontX - 0.2, Ht, ie, g * Pt - 0.05, g * Pt + 0.05, 0.015, s.chassis, "rail"));
  for (let g of [e.axleFrontX + 0.42, e.axleFrontX - 0.35, 0, e.axleRearX + 0.4, e.axleRearX - 0.4]) J.add(lt(g - 0.05, g + 0.05, Ht + 0.01, ie - 0.01, -Pt, Pt, 0.012, s.chassis, "crossmember"));
  J.add(lt(e.rearX + 0.35, e.frontX - 0.25, e.sillY - 0, e.sillY + 0.03, -0.62, 0.62, 0.01, s.chassis, "pan"));
  let Yt = new ae();
  Yt.name = "engine";
  let fe = e.engine === "mid", se = fe ? (e.doorRearX + e.axleRearX) / 2 - 0.05 : e.axleFrontX - 0.05;
  Yt.add(lt(se - 0.32, se + 0.3, e.sillY + 0.12, e.sillY + 0.46, -0.24, 0.24, 0.04, s.engine, "block"));
  for (let g of [1, -1]) Yt.add(xe([[se - 0.3, e.sillY + 0.4, g * 0.08], [se + 0.28, e.sillY + 0.4, g * 0.08], [se - 0.3, e.sillY + 0.4, g * 0.3], [se + 0.28, e.sillY + 0.4, g * 0.3], [se - 0.28, e.sillY + 0.55, g * 0.12], [se + 0.26, e.sillY + 0.55, g * 0.12], [se - 0.28, e.sillY + 0.52, g * 0.26], [se + 0.26, e.sillY + 0.52, g * 0.26]], s.chassis, "head"));
  let re = Qe(0.16, 0.16, 0.06, 12, s.chrome, "airCleaner");
  re.position.set(se, Math.min(e.sillY + 0.6, fe ? e.deckY - 0.1 : e.hoodFrontY - 0.1), 0), Yt.add(re);
  {
    let g = fe ? e.axleFrontX + 0.36 : se + 0.38;
    Yt.add(lt(g, g + 0.08, e.sillY + 0.14, Math.min(e.sillY + 0.5, e.hoodFrontY - 0.08), -0.36, 0.36, 0.01, s.dark, "radiator"));
  }
  if (Yt.add(lt(se - 0.72, se - 0.3, e.sillY + 0.14, e.sillY + 0.36, -0.13, 0.13, 0.04, s.chassis, "gearbox")), e.ev) {
    Yt.clear(), Yt.add(lt(se - 0.22, se + 0.22, e.sillY + 0.12, e.sillY + 0.3, -0.26, 0.26, 0.05, s.engine, "driveUnit"));
    let g = e.hoodFrontY - 0.2, A = e.cowlX + 0.12, R = e.frontX - 0.3, P = 0.42;
    Yt.add(lt(A, R, g - 0.12, g - 0.1, -P, P, 6e-3, s.interior, "frunkFloor"));
    for (let D of [1, -1]) Yt.add(lt(A, R, g - 0.12, g + 0.06, D * P - 0.012, D * P + 0.012, 5e-3, s.interior, "frunkWall"));
    for (let D of [A, R]) Yt.add(lt(D - 0.012, D + 0.012, g - 0.12, g + 0.06, -P, P, 5e-3, s.interior, "frunkWall"));
  }
  if (J.add(Yt), e.drive !== "fwd" && !fe && !e.ev) {
    let g = Qe(0.035, 0.035, Math.abs(e.axleRearX - (se - 0.72)) - 0.12, 6, s.chassis, "driveshaft");
    g.rotation.z = Math.PI / 2, g.position.set((e.axleRearX + se - 0.72) / 2, e.sillY + 0.2, 0), J.add(g);
    let A = Re(new rn(0.13, 0), s.chassis, "diff");
    A.position.set(e.axleRearX, e.wheelR, 0), J.add(A);
  }
  let De = Qe(0.04, 0.04, 2 * e.trackHalf - 0.2, 6, s.chassis, "rearAxle");
  if (De.rotation.x = Math.PI / 2, De.position.set(e.axleRearX, e.wheelR, 0), J.add(De), !fe && !e.ev) {
    let g = e.tips ?? [0.36], A = e.sillY + 5e-3, R = e.rearX - (S ? 0.02 : e.bumperOut + 0.012), P = Math.min(A, (S ? S.prof(e.rearX)[0][1] : e.bumperY) - 0.028), D = g.length > 1 && g[0] * g[1] > 0 ? (g[0] + g[1]) / 2 : g.length > 1 ? 0 : g[0], z = e.rearX + 0.42;
    if (J.add(ii([se - 0.1, A, 0.3], [z + 0.16, A, 0.3], 0.035, 6, s.chrome, "exhaust")), !e.quadTips) {
      J.add(lt(z - 0.1, z + 0.16, A - 0.05, A + 0.05, Math.min(0.2, ...g) - 0.06, Math.max(0.4, ...g) + 0.06, 0.03, s.chassis, "silencer"));
      for (let O of g) {
        J.add(ii([z - 0.06, A, O], [R + 0.1, P, O], 0.026, 8, s.chrome, "tailpipe"), ii([R + 0.13, P, O], [R, P, O], 0.036, 12, s.chrome, "tip"));
        let j = Re(new $i(0.028, 12), s.dark, "tipHole");
        j.position.set(R - 1e-3, P, O), j.rotation.y = -Math.PI / 2, J.add(j);
      }
    }
  }
  let We = new class extends $n {
    getPoint(g) {
      let A = g * Math.PI * 2 * 5;
      return jt(0.075 * Math.cos(A), g * 0.24, 0.075 * Math.sin(A));
    }
  }(), Je = new Lr(We, 80, 0.016, 5, false), In = [];
  for (let g of [e.axleFrontX, e.axleRearX]) for (let A of [1, -1]) {
    let R = new ae();
    R.name = "coilover", R.position.set(g + (g > 0 ? -0.08 : 0.08), e.wheelR - 0.02, A * (e.trackHalf - 0.27));
    let P = Re(Je, s.spring, "spring");
    R.add(P);
    let D = Qe(0.04, 0.04, 0.34, 8, s.dark, "damper");
    D.position.y = 0.12, R.add(D);
    let z = Qe(0.1, 0.1, 0.04, 10, s.dark, "springCap");
    z.position.y = 0.27, R.add(z), J.add(R), In.push(R), J.add(lt(g - 0.12, g + 0.12, e.wheelR - 0.04, e.wheelR + 0.02, A * Pt, A * (e.trackHalf - 0.12), 0.01, s.chassis, "arm"));
  }
  let Le = [], oe = e.rimRatio, ri = Math.max(0.86, oe + 0.08), Ge = (g, A) => [[g * oe, -A / 2 + 0.01], [g * ri, -A / 2], [g * 0.96, -A / 2 + 0.025], [g, -A / 2 + 0.07], [g, A / 2 - 0.07], [g * 0.96, A / 2 - 0.025], [g * ri, A / 2], [g * oe, A / 2 - 0.01]].map(([R, P]) => new bt(R, P)), Kn = () => {
    let g = e.wheelR, A = e.tireW, R = new ae(), P = new Oa(Ge(g, A), 18);
    if (P.rotateX(Math.PI / 2), R.add(Re(P, s.tire, "tire")), e.whiteWall) {
      let X = Re(new Mo(g * 0.79, g * 0.855, 18), s.trim, "whiteWall");
      X.position.z = A / 2 + 3e-3, X.castShadow = false, R.add(X);
    }
    let D = g * oe;
    if (e.rimStyle === "spokes") {
      let X = Re(new Dr(D, D, A - 0.03, 24, 1, true), s.rimDark, "rimBarrel");
      X.rotation.x = Math.PI / 2, X.material = s.rimDark, R.add(X);
      let nt = Re(new $i(D, 24), s.rimDark, "rimBack");
      nt.position.z = -A / 2 + 0.03, R.add(nt);
      let $ = Qe(D * 0.8, D * 0.8, 0.028, 20, s.disc, "brakeDisc");
      $.rotation.x = Math.PI / 2, $.position.z = A / 2 - 0.09, R.add($);
      let G = Re(new Mo(D * 0.9, D * 1, 24), s.rim, "rimLip");
      G.position.z = A / 2 - 8e-3, R.add(G);
      for (let ht = 0; ht < e.spokes; ht++) {
        let Z = new ae();
        Z.rotation.z = ht / e.spokes * Math.PI * 2 + (ht % 2 ? 0.09 : 0), Z.add(xe([[g * 0.13, -0.022, A / 2 - 0.015], [g * 0.13, 0.022, A / 2 - 0.015], [D * 0.93, -0.017, A / 2 - 0.022], [D * 0.93, 0.017, A / 2 - 0.022], [g * 0.13, -0.018, A / 2 - 0.05], [g * 0.13, 0.018, A / 2 - 0.05], [D * 0.93, -0.012, A / 2 - 0.06], [D * 0.93, 0.012, A / 2 - 0.06]], s.rim, "spoke")), R.add(Z);
      }
      let ot = Qe(g * 0.15, g * 0.17, 0.05, 12, s.rim, "hubCap");
      ot.rotation.x = Math.PI / 2, ot.position.z = A / 2 - 0.02, R.add(ot);
      let rt = Qe(g * 0.07, g * 0.07, 0.03, 6, s.caliper, "centreLock");
      return rt.rotation.x = Math.PI / 2, rt.position.z = A / 2 + 5e-3, R.add(rt), R;
    }
    let z = Qe(D, D, A - 0.03, 18, s.rimDark, "rimBarrel");
    z.rotation.x = Math.PI / 2, R.add(z);
    let O = Qe(D * 0.88, D * 0.93, 0.03, 18, s.rim, "rimDish");
    O.rotation.x = Math.PI / 2, O.position.z = A / 2 - 0.02, R.add(O);
    let j = Qe(g * 0.17, g * 0.22, 0.05, 10, s.rim, "hubCap");
    j.rotation.x = Math.PI / 2, j.position.z = A / 2, R.add(j);
    for (let X = 0; X < 6; X++) {
      let nt = X / 6 * Math.PI * 2, $ = Re(new $i(0.022, 6), s.dark, "lug");
      $.position.set(Math.cos(nt) * D * 0.62, Math.sin(nt) * D * 0.62, A / 2 - 3e-3), R.add($);
    }
    return R;
  };
  for (let [g, A] of [[e.axleFrontX, true], [e.axleRearX, false]]) for (let R of [-1, 1]) {
    let P = (A ? "F" : "R") + (R > 0 ? "R" : "L"), D = new ae();
    D.name = "wheel" + P, D.position.set(g, e.wheelR, R * e.trackHalf);
    let z = new ae();
    D.add(z);
    let O = Kn();
    if (R < 0 && (O.rotation.y = Math.PI), z.add(O), e.colors.caliper != null) {
      let j = e.wheelR * e.rimRatio * 0.68, X = A ? 2.2 : 0.95, nt = lt(-0.065, 0.065, -0.035, 0.035, -0.035, 0.035, 0.012, s.caliper, "caliper");
      nt.position.set(Math.cos(X) * j, Math.sin(X) * j, R * (e.tireW / 2 - 0.12)), nt.rotation.z = X - Math.PI / 2, D.add(nt);
    }
    at.add(D), Le.push({ name: P, steer: D, spin: z, front: A, side: R, restY: e.wheelR, ax: g }), K["wheel" + P] = D;
  }
  at.traverse((g) => {
    g.isMesh && g.material.transparent && (g.castShadow = false, g.receiveShadow = false);
  });
  let Hn = { steer: 0, doorL: 0, doorR: 0, hood: 0, trunk: 0, roll: 0, lift: 0 }, _n = (g) => g * g * (3 - 2 * g), is = { root: at, body: it, chassis: J, parts: K, wheels: Le, doors: q, lights: Et, spec: e, materials: s, coilovers: In, steeringWheel: xt, setSteer(g) {
    Hn.steer = g;
    for (let A of Le) A.front && !A.detached && (A.steer.rotation.y = g);
    xt.rotation.x = -g * 4;
  }, setDoor(g, A) {
    Hn["door" + g] = A;
    let R = g === "R" ? 1 : -1;
    q[g].rotation.y = R * _n(ci(A)) * 1.15;
  }, setHood(g) {
    Hn.hood = g, Q.rotation.z = _n(ci(g)) * 0.95;
  }, setTrunk(g) {
    Hn.trunk = g;
    let A = _n(ci(g));
    et.rotation.z = a ? A * Math.PI / 2 : -A * (o ? 1.2 : l ? 0.9 : 1.05);
  }, setSpoiler(g) {
    K.wing && (K.wing.position.y = K.wing.userData.restY + _n(ci(g)) * 0.2);
  }, roll(g) {
    Hn.roll += g;
    for (let A of Le) A.spin.rotation.z = -Hn.roll / e.wheelR;
  }, setBodyLift(g) {
    Hn.lift = g, it.position.y = _n(ci(g)) * 1.7;
    let A = g < 0.5;
    it.userData.cast !== A && (it.userData.cast = A, it.traverse((R) => {
      R.isMesh && (R.castShadow = A);
    }));
  }, setLights(g) {
    for (let A of Et.head) A.material.emissiveIntensity = g ? 2.2 : 0.22;
    for (let A of Et.tail) A.material.emissiveIntensity = g ? 1.6 : 0.25;
  }, setPlate(g) {
    return Ft(g);
  }, get plate() {
    return e.plate;
  }, setSuspension(g, A) {
    let R = Le[g];
    R.detached || (R.steer.position.y = R.restY + A);
  }, state: Hn };
  return is.setLights(false), is;
}
function Hd(i2, t, n, e = 0.5, s = 0.12) {
  let r = new He(), o = new F(), a = new F(), l = new F();
  i2.updateMatrixWorld(true), i2.traverse((h) => {
    if (!h.isMesh || !h.geometry.attributes.position) return;
    r.copy(h.matrixWorld).invert();
    let c = t.clone().applyMatrix4(r), d = n.clone().transformDirection(r), u = h.geometry.attributes.position, f = false;
    for (let x = 0; x < u.count; x++) {
      o.fromBufferAttribute(u, x);
      let v = o.distanceTo(c);
      if (v > e) continue;
      let m = Math.cos(v / e * Math.PI * 0.5) ** 2, p = Math.sin(o.x * 31.7 + o.y * 17.3 + o.z * 11.1) * 0.35 + 0.65;
      a.copy(d).multiplyScalar(s * m * p), u.setXYZ(x, o.x + a.x, o.y + a.y, o.z + a.z), f = true;
    }
    f && (u.needsUpdate = true, h.geometry.computeVertexNormals(), h.geometry.computeBoundingSphere()), l.set(0, 0, 0);
  });
}
var bs = { lattice: zr, V: jt, mesh: Re, hull: xe, cbox: lt, octPrism: ln, sideExtrude: Do, topExtrude: zd, quad: Lo, cyl: Qe, rod: ii };
var { cbox: An, hull: ji, cyl: Qi, rod: Wn, mesh: hi } = bs;
var Yd = (i2) => Math.min(1, Math.max(0, i2));
var m_ = (i2) => i2 * i2 * (3 - 2 * i2);
var Ki = (i2, t, n) => i2 + (t - i2) * n;
var Fe = (i2, t = {}) => new gn({ color: i2, flatShading: true, roughness: 0.85, ...t });
var Gr = Ee.coupe70;
var g_ = (i2, t, n, e) => (i2.rotation.z = Math.PI / 2, i2.position.set(t, n, e), i2);
var Fh = (i2, ...t) => {
  let n = [];
  i2.traverse((e) => {
    t.includes(e.name) && n.push(e);
  });
  for (let e of n) e.parent?.remove(e);
};
var Hr = (i2, t) => Ki(i2.ghBaseHalf, i2.roofHalf, Yd((t - i2.beltY) / (i2.roofY - i2.beltY)));
function di(i2) {
  return i2.traverse((t) => {
    t.isMesh && !t.material.transparent && (t.castShadow = true, t.receiveShadow = true);
  }), i2;
}
function Uo(i2, t, n) {
  let e = document.createElement("canvas");
  e.width = i2, e.height = t, n(e.getContext("2d"), i2, t);
  let s = new ys(e);
  return s.colorSpace = bn, s.anisotropy = 8, s;
}
function No(i2, t, n, e = {}) {
  let s = new ke();
  s.setAttribute("position", new he(i2.flat(), 3)), s.setAttribute("uv", new he([0, 0, 1, 0, 1, 1, 0, 1], 2)), s.setIndex([0, 1, 2, 0, 2, 3]), s.computeVertexNormals();
  let r = hi(s, new gn({ map: t, roughness: 0.6, transparent: true, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -2, ...e }), n);
  return r.castShadow = false, r;
}
function Xd(i2 = 1.9, t = 0.24, n = 1) {
  let e = new ae();
  e.name = "fenyofa";
  let s = Fe(3104058), r = Fe(14277842), o = 5;
  for (let a = 0; a < o; a++) {
    let l = Ki(-i2 * 0.42, i2 * 0.36, a / (o - 1)), h = Ki(1, 0.42, a / (o - 1)), c = i2 * 0.34, d = Qi(0.03 * h, t * h, c, 8, s, "lombszint");
    d.rotation.z = -Math.PI / 2, d.rotation.x = n + a, d.position.x = l + c * 0.3, e.add(d);
  }
  e.add(g_(Qi(0.035, 0.045, 0.24, 7, Fe(7031344), "torzs"), -i2 * 0.5, 0, 0));
  for (let a = 0; a < 6; a++) {
    let l = a / 5, h = Ki(-i2 * 0.36, i2 * 0.4, l), c = Ki(t * 0.93, t * 0.36, l), d = hi(new On(c, 7e-3, 4, 12), r, "halo");
    d.rotation.y = Math.PI / 2 + (a % 2 ? 0.2 : -0.2), d.position.x = h, e.add(d);
  }
  return e;
}
function sl(i2, t, n, e, s, r = 0.05) {
  let o = [];
  for (let [a, l, h] of [[i2, n, 1], [t, e, -1]]) for (let c of [-s, s]) o.push([a, l - 4e-3, c], [a + h * 0.07, l + r, c * 0.92]);
  return ji(o, Fe(15988732, { roughness: 0.95 }), "ho");
}
function qd(i2, t, n) {
  let e;
  i2.body.traverse((s) => {
    s.name === "hood" && (e = s);
  }), t.name = "horeteg", n.name = "horeteg", di(t), di(n), i2.body.add(t), n.position.sub(e.position), e.add(n), i2.setSnow = (s) => {
    t.visible = n.visible = !!s;
  }, i2.setSnow(false);
}
var x_ = { ...Gr, style: "hatch", overriders: false, hoodTrim: false, hoodBulge: false, markers: false, whiteWall: false, rimStyle: "dish", rimRatio: 0.62, frontX: 2.36, rearX: -2.52, halfWidth: 0.96, axleFrontX: 1.56, axleRearX: -1.5, wheelR: 0.345, tireW: 0.23, trackHalf: 0.8, archR: 0.415, archCY: 0.36, archSegs: 7, archFlare: 0.03, sillY: 0.33, beltY: 1.16, hoodRearY: 1.14, hoodFrontY: 0.98, deckY: 1.16, roofY: 2.16, cowlX: 1.22, wsTopX: 0.74, roofRearX: -2.47, rearGlassBaseX: -2.5, doorFrontX: 1.08, doorRearX: 0.08, quarterLen: 0.05, ghBaseHalf: 0.915, roofHalf: 0.83, panelT: 0.07, bevel: 0.025, bumperY: 0.36, bumperH: 0.17, bumperOut: 0.07, headR: 0.105, headInset: 0.19, grilleInset: 0.36, slatInset: 0.39, grilleChamfer: 0.03, grilleStyle: "bars", slats: 3, chinH: 0.08, chinDark: true, fogs: false, tailCells: [["tail", 0.5, 0.97], ["amber", 0.27, 0.48], ["reverse", 0.04, 0.25]], tips: [-0.55], plate: "FNY-024", colors: { ...Gr.colors, body: 3103557, roof: 14275780, pillar: 3103557, mirror: 1908514, flare: 2369578, bumper: 2829873, trim: 2369578, chrome: 10133668, rim: 9278102, rimDark: 3882819, interior: 4867648, seat: 7166533, glass: 9414322 } };
function __(i2 = {}) {
  let t = il(x_, i2), n = t.spec, e = t.materials, { body: s } = t;
  t.root.name = "furgon", t.nev = "Furgon", Fh(s, "rearSeat", "benchBack", "rearSideTrim");
  let r = new ae();
  r.name = "rakter", s.add(r);
  let o = Fe(10122312), a = Fe(8741435), l = n.rearX + 0.05, h = n.doorRearX - 0.1, c = 0.66;
  for (let _ = 0; _ < 7; _++) {
    let L = Ki(-0.84, 0.84, _ / 7);
    r.add(An(l, h, c - 0.03, c, L + 4e-3, L + 0.236, 6e-3, _ % 2 ? o : a, "deszka"));
  }
  for (let _ of [0.95, 1.25, 1.55, 1.85]) r.add(Wn([h, _, -Hr(n, _) + 0.06], [h, _, Hr(n, _) - 0.06], 0.012, 6, e.dark, "racs"));
  for (let _ of [-0.6, -0.2, 0.2, 0.6]) r.add(Wn([h, c, _], [h, 2.06, _], 0.012, 6, e.dark, "racs"));
  for (let _ of [-0.6, -1.25, -1.9]) for (let L of [1, -1]) {
    let S = [];
    for (let H of [n.beltY, 2.05]) for (let tt of [0.054, 0.085]) S.push([_ - 0.025, H, L * (Hr(n, H) - tt)], [_ + 0.025, H, L * (Hr(n, H) - tt)]);
    r.add(ji(S, e.interior, "borda"));
  }
  let d = new ae();
  d.name = "rakomany", r.add(d);
  for (let [_, L, S] of [[0.36, c + 0.24, 1], [0.36, c + 0.62, 2.2], [0.5, c + 0.97, 3]]) {
    let H = Xd(1.75, 0.22, S);
    H.position.set(-1.35, L, _), d.add(H);
  }
  for (let _ of [-0.7, -0.4]) d.add(Wn([-2.3, c + 0.34, _], [-0.3, c + 0.72, _], 0.02, 6, Fe(12172995, { metalness: 0.5, roughness: 0.4 }), "letra"));
  for (let _ = 0; _ < 7; _++) {
    let L = (_ + 0.5) / 7, S = Ki(-2.3, -0.3, L), H = Ki(c + 0.34, c + 0.72, L);
    d.add(Wn([S, H, -0.7], [S, H, -0.4], 0.014, 6, Fe(12172995, { metalness: 0.5, roughness: 0.4 }), "letrafok"));
  }
  d.add(An(-2.28, -1.92, c, c + 0.2, -0.32, -0.08, 0.02, Fe(12071468), "szerszamoslada"), Wn([-2.2, c + 0.235, -0.2], [-2, c + 0.235, -0.2], 0.012, 6, e.dark, "lada-ful"));
  let u = hi(new rn(0.24, 1), Fe(12032620), "zsak");
  u.scale.set(1, 0.9, 0.85), u.position.set(-1.45, c + 0.2, -0.3), d.add(u, Qi(0.05, 0.09, 0.12, 8, u.material, "zsakszaj")), d.children.at(-1).position.set(-1.45, c + 0.45, -0.3), d.add(Wn([-1.88, c + 0.02, -0.66], [-1.2, c + 0.02, -0.52], 0.013, 6, e.dark, "feszitovas"));
  let f = hi(new On(0.13, 0.028, 6, 16), Fe(13874808), "kotel");
  f.rotation.x = Math.PI / 2, f.position.set(-0.85, c + 0.03, -0.3), d.add(f);
  let x = Uo(256, 180, (_, L, S) => {
    _.fillStyle = "#dce9f7", _.fillRect(0, 0, L, S), _.strokeStyle = "#2b5ea8", _.lineWidth = 4, _.strokeRect(14, 60, 228, 106), _.beginPath(), _.moveTo(14, 60), _.lineTo(128, 14), _.lineTo(242, 60);
    for (let H of [95, 130]) _.moveTo(14, H), _.lineTo(242, H);
    for (let H of [90, 166]) _.moveTo(H, 60), _.lineTo(H, 166);
    _.stroke(), _.strokeStyle = "#d3222a", _.lineWidth = 9, _.beginPath(), _.moveTo(140, 30), _.lineTo(164, 54), _.moveTo(164, 30), _.lineTo(140, 54), _.stroke();
  });
  {
    let _ = n.cowlX - 0.16, L = n.beltY + 0.026;
    s.add(No([[_ - 0.12, L, 0.14], [_ - 0.12, L, 0.56], [_ + 0.1, L + 0.02, 0.56], [_ + 0.1, L + 0.02, 0.14]], x, "tervrajz", { side: Mn, roughness: 0.15 }));
  }
  let v = Uo(1536, 512, (_, L, S) => {
    _.translate(L / 2, S / 2), _.rotate(-0.018), _.translate(-L / 2, -S / 2), _.fillStyle = "#f3ead0";
    for (let [H, tt] of [[70, 60], [100, 150], [132, 250]]) _.beginPath(), _.moveTo(210, tt - 30), _.lineTo(210 + H, tt + 120), _.lineTo(210 - H, tt + 120), _.fill();
    _.fillRect(188, 370, 44, 62), _.textBaseline = "middle", _.font = '900 216px Georgia, "DejaVu Serif", serif', _.fillText("Fenyőfa", 400, 172, 1080), _.font = 'italic 700 170px Georgia, "DejaVu Serif", serif', _.fillText("házhoz", 620, 372, 640), _.fillRect(400, 366, 180, 12), _.fillRect(1290, 366, 170, 12);
  });
  for (let _ of [1, -1]) {
    let L = n.beltY + 0.1, S = 1.98, H = (J) => _ * (Hr(n, J) + 4e-3), tt = _ > 0 ? -2.33 : -0.1, at = _ > 0 ? -0.1 : -2.33;
    s.add(No([[tt, L, H(L)], [at, L, H(L)], [at, S, H(S)], [tt, S, H(S)]], v, "felirat"));
  }
  let m;
  s.traverse((_) => {
    _.name === "trunk" && (m = _);
  }), m.clear(), m.visible = false;
  let p = [], M = n.bumperY + n.bumperH + 0.05, y = n.roofY - 0.078, b = (_) => _ <= n.beltY ? n.halfWidth - n.panelT - 6e-3 : Math.min(n.halfWidth - n.panelT - 6e-3, Hr(n, _) - 4e-3);
  for (let _ of [1, -1]) {
    let L = new ae();
    L.name = _ > 0 ? "hatsoAjtoJ" : "hatsoAjtoB";
    let S = n.rearX + 0.03, H = _ * b(M);
    L.position.set(S, 0, H);
    let tt = (qt) => (qt.geometry.translate(-S, 0, -H), L.add(qt), qt), at = (qt) => _ * qt, J = (qt, _e, pt, ut, Qt, Mt, Nt, ce) => {
      let Zt = [];
      for (let Ae of [qt, _e]) for (let _t of [Qt, Mt]) Zt.push([_t, Ae, at(pt(Ae))], [_t, Ae, at(ut(Ae))]);
      return tt(ji(Zt, Nt, ce));
    }, it = 1.36, K = 1.86, Et = () => 4e-3, At = n.rearX - 8e-3, Ft = n.rearX + 0.028;
    if (J(M, it, Et, b, At, Ft, e.body, "ajtolap"), J(K, y, Et, b, At, Ft, e.body, "ajtolap"), J(it, K, Et, () => 0.12, At, Ft, e.body, "ajtolap"), J(it, K, (qt) => b(qt) - 0.13, b, At, Ft, e.body, "ajtolap"), J(it - 0.01, K + 0.01, () => 0.11, (qt) => b(qt) - 0.12, At + 0.012, At + 0.02, _ < 0 ? Fe(11569752) : e.glass, _ < 0 ? "karton" : "hatsoUveg"), _ < 0) for (let [qt, _e] of [[it + 0.02, it + 0.06], [K - 0.06, K - 0.02]]) J(qt, _e, () => 0.06, (pt) => b(pt) - 0.07, At - 4e-3, At + 2e-3, Fe(13222574), "ragasztoszalag");
    J(0.74, 1.24, () => 0.1, (qt) => b(qt) - 0.11, At - 6e-3, At + 4e-3, e.body, "dombornyomas");
    for (let qt of [0.8, 1.28, 1.95]) J(qt - 0.04, qt + 0.04, (_e) => b(_e) - 0.07, (_e) => b(_e) + 8e-3, At - 0.014, At + 4e-3, e.dark, "zsaner");
    _ > 0 && J(1, 1.035, () => 0.03, () => 0.17, At - 0.03, At, e.chrome, "kilincs"), s.add(L), p.push([L, _]);
  }
  s.add(An(n.rearX + 0.02, n.rearX + 0.05, M - 0.03, M + 0, -0.86, 0.86, 5e-3, e.dark, "kuszob")), t.setTrunk = (_) => {
    t.state.trunk = _;
    for (let [L, S] of p) L.rotation.y = S * m_(Yd(_)) * 1.95;
  };
  let N = new ae();
  N.name = "tetocsomagtarto", s.add(N);
  let C = n.roofY + 0.1;
  for (let _ of [1, -1]) {
    N.add(Wn([0.45, C, _ * 0.68], [-2.2, C, _ * 0.68], 0.016, 6, e.dark, "sin"));
    for (let L of [0.4, -0.85, -2.1]) N.add(Wn([L, n.roofY - 0.02, _ * 0.71], [L, C, _ * 0.68], 0.014, 6, e.dark, "lab"));
  }
  for (let _ of [0.4, -0.23, -0.85, -1.47, -2.1]) N.add(Wn([_, C, -0.68], [_, C, 0.68], 0.014, 6, e.dark, "kereszttarto"));
  let U = Xd(2.6, 0.3, 4);
  U.name = "tetofenyo", U.position.set(-0.85, C + 0.3, 0.1), N.add(U);
  for (let [_, L] of [[-1.6, 0.31], [-0.5, 0.21]]) {
    let S = hi(new On(L, 0.014, 5, 14, Math.PI), Fe(12597547), "gumipok");
    S.rotation.y = Math.PI / 2, S.position.set(_, C + 0.3 - (0.31 - L) * 0.2, 0.1), N.add(S);
    for (let H of [1, -1]) N.add(Wn([_, C + 0.3, 0.1 + H * L], [_, C, 0.1 + H * (L + 0.12)], 0.014, 5, S.material, "gumipok"));
  }
  t.setTree = (_) => {
    U.visible = !!_, N.traverse((L) => {
      L.name === "gumipok" && (L.visible = !!_);
    });
  };
  let k = e.body.clone();
  k.color.set(13616811), t.doors.R.traverse((_) => {
    _.isMesh && _.material === e.body && (_.material = k);
  });
  let w = Fe(9062950, { roughness: 1 });
  for (let _ of [1, -1]) for (let [L, S, H] of [[-0.62, 0.32, 0.09], [-0.25, 0.16, 0.06], [-2.18, 0.24, 0.1]]) {
    let tt = n.sillY + 0.13, at = n.halfWidth + 15e-4, J = [[L - S / 2, tt - H * 0.4], [L + S / 2, tt - H / 2], [L + S * 0.34, tt + H * 0.3], [L, tt + H / 2], [L - S * 0.42, tt + H * 0.25]], it = [];
    for (let [K, Et] of J) it.push([K, Et, _ * at], [K, Et, _ * (at - 4e-3)]);
    s.add(ji(it, w, "rozsda"));
  }
  t.root.updateMatrixWorld(true), Hd(t.parts.frontBumper, new F(2.42, 0.46, -0.72), new F(-1, 0.15, 0.2).normalize(), 0.42, 0.09), qd(t, sl(-2.42, 0.62, n.roofY, n.roofY, 0.74, 0.05), sl(1.32, 2.28, 1.13, 1, 0.8, 0.045)), di(r), di(N);
  for (let [_] of p) di(_);
  return t.meret = { hossz: 5.07, szelesseg: 1.92, magassag: 2.16, magassagFaval: 2.98 }, t;
}
var y_ = { ...Gr, style: "hatch", overriders: false, hoodBulge: false, markers: false, whiteWall: false, rimStyle: "spokes", spokes: 8, rimRatio: 0.66, glassOpacity: 0.42, frontX: 2.36, rearX: -2.42, halfWidth: 0.89, axleFrontX: 1.42, axleRearX: -1.36, wheelR: 0.325, tireW: 0.22, trackHalf: 0.75, archR: 0.385, archCY: 0.335, archSegs: 8, archFlare: 0.02, sillY: 0.27, beltY: 0.93, hoodRearY: 0.92, hoodFrontY: 0.84, deckY: 0.94, roofY: 1.47, cowlX: 0.86, wsTopX: 0.2, roofRearX: -2.1, rearGlassBaseX: -2.3, doorFrontX: 0.76, doorRearX: -0.2, rearDoorX: -1.04, ghBaseHalf: 0.825, roofHalf: 0.7, panelT: 0.07, bevel: 0.022, bumperY: 0.31, bumperH: 0.17, bumperOut: 0.07, headShape: "slim", headW: 0.3, grilleInset: 0.38, slatInset: 0.41, grilleChamfer: 0.012, grilleStyle: "slats", slats: 5, chinH: 0.08, chinDark: true, hoodTrim: true, rubStrip: 0.6, tailCells: [["tail", 0.55, 0.98], ["amber", 0.36, 0.53], ["reverse", 0.2, 0.34], ["tail", 0.03, 0.18]], tips: [-0.5], plate: "SIE-400", colors: { ...Gr.colors, body: 9380912, roof: 9380912, pillar: 1908514, mirror: 9380912, flare: 2040100, bumper: 2500908, trim: 2040100, chrome: 12173253, rim: 11778237, rimDark: 3356475, interior: 7035465, seat: 11046768, glass: 10335168 } };
function v_(i2 = {}) {
  let t = il(y_, i2), n = t.spec, e = t.materials, { body: s } = t;
  t.root.name = "csaladi_auto", t.nev = "Családi autó";
  {
    let y = t.parts.rearBumper.getObjectByName("plate");
    y?.parent.remove(y);
  }
  let r = new ae();
  r.name = "tetocsomag", s.add(r);
  let o = n.roofY + 0.07;
  for (let y of [1, -1]) {
    r.add(Wn([0, o, y * 0.6], [-1.95, o, y * 0.6], 0.017, 6, e.dark, "sin"));
    for (let b of [-0.05, -0.97, -1.9]) r.add(An(b - 0.035, b + 0.035, n.roofY - 0.03, o, y * 0.6 - 0.02, y * 0.6 + 0.02, 6e-3, e.dark, "lab"));
  }
  for (let y of [-0.35, -1.45]) r.add(An(y - 0.025, y + 0.025, o, o + 0.03, -0.64, 0.64, 6e-3, e.chrome, "kereszttarto"));
  let a = Fe(2830390, { roughness: 0.35 }), l = o + 0.03, h = [];
  for (let [y, b, N, C] of [[0.18, 0.13, 0.06, 0.12], [-0.12, 0.23, 0, 0.25], [-1.55, 0.25, 0, 0.3], [-1.86, 0.2, 0.04, 0.24]]) for (let U of [1, -1]) h.push([y, l + N, 0.33 + U * b], [y, l + (N + C) / 2, 0.33 + U * (b + 0.02)], [y - 0.02, l + C, 0.33 + U * b * 0.8]);
  r.add(ji(h, a, "sibox"), An(-1.7, -0.1, l + 0.125, l + 0.137, 0.592, 0.606, 2e-3, e.chrome, "fedelvonal"), An(-0.86, -0.78, l + 0.09, l + 0.12, 0.59, 0.612, 3e-3, e.chrome, "zar"));
  for (let [y, b] of [[-0.14, 3112913], [-0.24, 3112913], [-0.38, 15769632], [-0.48, 15769632]]) {
    let N = Fe(b, { roughness: 0.4 });
    r.add(An(-1.75, 0.02, l + 4e-3, l + 0.02, y - 0.036, y + 0.036, 4e-3, N, "silec")), r.add(ji([[0, l + 4e-3, y - 0.036], [0, l + 4e-3, y + 0.036], [0, l + 0.02, y - 0.036], [0, l + 0.02, y + 0.036], [0.19, l + 0.085, y - 0.014], [0.19, l + 0.085, y + 0.014], [0.18, l + 0.097, y - 0.014], [0.18, l + 0.097, y + 0.014]], N, "silecorr"), An(-1.02, -0.74, l + 0.02, l + 0.065, y - 0.028, y + 0.028, 8e-3, e.dark, "kotes"));
  }
  for (let y of [-0.565, -0.6]) r.add(Wn([-1.5, l + 0.02, y], [-0.25, l + 0.02, y], 9e-3, 6, e.chrome, "sibot"));
  for (let y of [-0.35, -1.45]) r.add(An(y - 0.03, y + 0.03, l + 0.02, l + 0.034, -0.63, -0.09, 4e-3, e.dark, "szorito"));
  let c = new ae();
  c.name = "csomagok", s.add(c);
  let d = 0.52;
  s.traverse((y) => {
    y.name === "bootFloor" && (y.geometry.computeBoundingBox(), d = y.geometry.boundingBox.max.y);
  });
  let u = (y, b, N, C, U, k, w = d) => {
    c.add(An(y, b, w + 4e-3, w + N, C, U, 0.02, Fe(k), "borond"));
    let _ = (y + b) / 2;
    c.add(An(y - 4e-3, b + 4e-3, w + N * 0.46, w + N * 0.52, C - 4e-3, U + 4e-3, 2e-3, e.dark, "cipzar"), An(_ - 0.05, _ + 0.05, w + N, w + N + 0.025, (C + U) / 2 - 0.012, (C + U) / 2 + 0.012, 4e-3, e.dark, "ful"));
  };
  u(-2.18, -1.72, 0.3, -0.4, -0.02, 2976399), u(-2.18, -1.78, 0.36, 0.02, 0.36, 13666858), u(-1.68, -1.44, 0.4, -0.4, 0.3, 5077578);
  let f = Fe(11105087), x = new ae();
  x.name = "pluss";
  let v = (y, b, N, C, U = f) => {
    let k = hi(new rn(y, 1), U, "maci");
    k.position.set(b, N, C), x.add(k);
  };
  v(0.075, 0, 0.07, 0), v(0.06, -0.01, 0.18, 0), v(0.022, 0, 0.235, 0.045), v(0.022, 0, 0.235, -0.045), v(0.025, -0.06, 0.17, 0, Fe(14927770));
  for (let y of [1, -1]) v(0.03, -0.05, 0.02, y * 0.06), v(0.027, -0.03, 0.1, y * 0.08);
  x.position.set(-2.03, d + 0.305, -0.21), c.add(x);
  let m = new ae();
  m.name = "koszoru";
  let p = hi(new On(0.1, 0.034, 6, 14), Fe(3042108), "koszoru");
  p.rotation.y = Math.PI / 2, m.add(p);
  for (let y = 0; y < 6; y++) {
    let b = y / 6 * Math.PI * 2 + 0.5, N = hi(new rn(0.016, 0), Fe(13777461), "bogyo");
    N.position.set(0.033, Math.sin(b) * 0.1, Math.cos(b) * 0.1), m.add(N);
  }
  for (let y of [1, -1]) m.add(ji([[0.03, -0.1, 0], [0.045, -0.1, 0], [0.03, -0.06, y * 0.07], [0.03, -0.14, y * 0.07], [0.045, -0.1, y * 0.07]], Fe(13777461), "masni"));
  m.position.set(n.frontX + 0.035, 0.715, 0), s.add(m);
  let M = Uo(320, 128, (y) => {
    y.fillStyle = "#ffffff", [[34, 100], [92, 88], [150, 66], [204, 54], [256, 46]].forEach(([b, N]) => {
      y.beginPath(), y.arc(b, 120 - N, N * 0.17, 0, 7), y.fill(), y.beginPath(), y.moveTo(b, 120 - N * 0.8), y.lineTo(b + N * 0.23, 122), y.lineTo(b - N * 0.23, 122), y.fill();
    });
  });
  {
    let y = (k) => Ki(n.rearGlassBaseX, n.roofRearX, (k - n.deckY) / (n.roofY - n.deckY)) + 4e-3, C;
    s.traverse((k) => {
      k.name === "trunk" && (C = k);
    });
    let U = No([[y(1.02), 1.02, -0.6], [y(1.02), 1.02, -0.35], [y(1.12), 1.12, -0.35], [y(1.12), 1.12, -0.6]], M, "matrica", { side: Mn });
    U.geometry.translate(-C.position.x, -C.position.y, 0), C.add(U);
  }
  return qd(t, sl(-1.8, -0.05, l + 0.28, l + 0.24, 0.17, 0.035), sl(1, 2.26, 0.918, 0.855, 0.74, 0.03)), s.getObjectByName("horeteg").position.z = 0.33, di(r), di(c), di(m), t.setSkis = (y) => {
    r.visible = !!y;
  }, t.meret = { hossz: 4.96, szelesseg: 1.78, magassag: 1.47, magassagSiboxszal: 1.89 }, t;
}
var Wd = 0.1;
var b_ = { ...Gr, style: "pickup", overriders: false, hoodTrim: false, hoodBulge: true, markers: false, indicators: false, whiteWall: false, rimStyle: "spokes", spokes: 5, rimRatio: 0.55, glassOpacity: 1, frontPlate: false, frontX: 1.92, rearX: -1.95, halfWidth: 0.86, axleFrontX: 1.24, axleRearX: -1.24, wheelR: 0.54, tireW: 0.46, trackHalf: 0.93, archR: 0.62, archCY: 0.62, archSegs: 7, archFlare: 0.05, sillY: 0.66, beltY: 1.3, hoodRearY: 1.29, hoodFrontY: 1.2, deckY: 1.3, bedFloorY: 1.02, roofY: 1.8, cowlX: 0.62, wsTopX: 0.12, roofRearX: -0.5, rearGlassBaseX: -0.58, doorFrontX: 0.56, doorRearX: -0.44, ghBaseHalf: 0.78, roofHalf: 0.66, bumperY: 0.72, bumperH: 0.13, bumperOut: 0.12, headR: 0.1, chinH: 0.09, chinDark: true, fogs: false, towHooks: true, spotlights: true, colors: { ...Gr.colors, body: 15759898, roof: 15759898, pillar: 2237738, trim: 2237738, flare: 2237738, bumper: 2237738, mirror: 2237738, glass: 2042419, rim: 15913276, rimDark: 9073685, chassis: 2895926, interior: 2237738, tire: 1776671 } };
function M_(i2 = {}) {
  let t = il(b_, i2), n = t.spec, e = t.materials, { body: s } = t, r = t.root;
  t.nev = "Távirányítós autó", Fh(s, "plate"), Fh(t.chassis, "plate");
  let o = Uo(512, 200, (M) => {
    M.fillStyle = "#ffe14a", M.beginPath();
    for (let [y, b] of [[10, 120], [230, 30], [210, 88], [500, 50], [270, 170], [292, 112]]) M.lineTo(y, b);
    M.fill();
  }), a = Uo(256, 256, (M) => {
    M.fillStyle = "#fff", M.beginPath(), M.arc(128, 128, 120, 0, 7), M.fill(), M.fillStyle = "#22252a", M.font = '900 150px Arial, "Liberation Sans", sans-serif', M.textAlign = "center", M.textBaseline = "middle", M.fillText("14", 128, 138);
  });
  for (let M of [1, -1]) {
    let y = M * (n.halfWidth + 0.016), b = M > 0 ? -0.5 : 0.5, N = -b, C = No([[b, 0.86, y], [N, 0.86, y], [N, 1.2, y], [b, 1.2, y]], o, "villam");
    s.add(C);
  }
  s.add(No([[-0.42, n.roofY + 6e-3, -0.23], [-0.42, n.roofY + 6e-3, 0.23], [0.04, n.roofY + 6e-3, 0.23], [0.04, n.roofY + 6e-3, -0.23]], a, "rajtszam"));
  let l = new ae();
  l.name = "elektronika", s.add(l);
  let h = n.bedFloorY + 0.02;
  l.add(An(-1.6, -0.85, h, h + 0.26, -0.4, 0.1, 0.03, Fe(2386116, { roughness: 0.3 }), "akku"), An(-1.3, -1.12, h - 0.01, h + 0.275, -0.41, 0.11, 0.02, e.dark, "tepozar"), An(-1.35, -0.95, h, h + 0.16, 0.24, 0.52, 0.02, Fe(3159098), "vevo"));
  for (let [M, y] of [[-0.02, 13773611], [0.05, 2236962]]) l.add(Wn([-0.86, h + 0.2, M], [-0.68, h + 0.12, M + 0.2], 0.022, 6, Fe(y), "kabel"));
  let c = new ae();
  c.name = "antenna", c.position.set(-1.7, n.beltY, 0.62), c.add(Wn([0, 0, 0], [0, 1.9, 0], 0.016, 6, Fe(14672870), "palca"), Qi(0.04, 0.05, 0.12, 8, e.dark, "talp"));
  let d = hi(new rn(0.045, 1), Fe(13773611), "gomb");
  d.position.y = 1.92, c.add(d, ji([[0, 1.84, 6e-3], [0, 1.84, -6e-3], [0, 1.5, 6e-3], [0, 1.5, -6e-3], [-0.5, 1.67, 4e-3], [-0.5, 1.67, -4e-3]], Fe(14826288), "zaszlo")), s.add(c), t.setAntenna = (M) => {
    c.rotation.z = M;
  };
  let u = new ae();
  u.name = "kemkamera", u.position.set(0.02, n.roofY, 0), u.add(An(-0.16, 0.12, 0.02, 0.26, -0.15, 0.15, 0.03, Fe(2764083, { roughness: 0.4 }), "kamera"), An(-0.1, 0, -0.01, 0.275, -0.165, 0.165, 0.01, Fe(12172737, { roughness: 0.5 }), "ragasztoszalag"));
  let f = Qi(0.075, 0.085, 0.08, 14, e.dark, "objektiv");
  f.rotation.z = -Math.PI / 2, f.position.set(0.15, 0.14, 0);
  let x = Qi(0.05, 0.05, 0.02, 14, Fe(4157342, { roughness: 0.05, metalness: 0.4 }), "lencse");
  x.rotation.z = -Math.PI / 2, x.position.set(0.19, 0.14, 0);
  let v = hi(new rn(0.02, 1), new gn({ color: 16722464, emissive: 16719888, emissiveIntensity: 2.5 }), "led");
  v.position.set(0.125, 0.225, 0.1), u.add(f, x, v), s.add(u), t.kamera = u, t.led = v, di(l), di(c), di(u);
  let m = new ae();
  m.name = "taviranyitos_auto", r.scale.setScalar(Wd), m.add(r), t.root = m;
  let p = t.roll;
  return t.roll = (M) => p(M / Wd), t.setSnow = () => {
  }, t.meret = { hossz: 0.43, szelesseg: 0.24, magassag: 0.21, magassagAntennaval: 0.33 }, t;
}
function Zd() {
  let i2 = new ae();
  i2.name = "taviranyito";
  let t = Fe(2764083, { roughness: 0.5 }), n = Fe(15759898, { roughness: 0.4 }), e = [];
  for (let o of [1, -1]) for (let a of [0, 0.032]) e.push([0.045, a, o * 0.07], [0.02, a, o * 0.09], [-0.055, a, o * 0.085], [-0.07, a, o * 0.06], [0.05, a, o * 0.03]);
  i2.add(ji(e, t, "haz"), An(-0.02, 0.03, 0.03, 0.036, -0.022, 0.022, 2e-3, n, "elolap")), i2.sticks = [];
  for (let o of [1, -1]) {
    let a = Qi(0.02, 0.023, 8e-3, 14, n, "perem");
    a.position.set(-0.012, 0.035, o * 0.053);
    let l = new ae();
    l.name = o > 0 ? "karJ" : "karB", l.position.set(-0.012, 0.036, o * 0.053);
    let h = Qi(4e-3, 4e-3, 0.026, 8, Fe(12172737), "szar");
    h.position.y = 0.013;
    let c = Qi(0.01, 8e-3, 8e-3, 10, t, "fej");
    c.position.y = 0.028, l.add(h, c), i2.add(a, l), i2.sticks.push(l);
  }
  i2.add(Wn([0.045, 0.02, 0], [0.13, 0.13, 0], 22e-4, 6, Fe(14672870), "antenna"));
  let s = hi(new rn(5e-3, 1), n, "antennagomb");
  s.position.set(0.13, 0.13, 0), i2.add(s);
  let r = hi(new rn(3e-3, 1), new gn({ color: 4259680, emissive: 3203152, emissiveIntensity: 2 }), "led");
  return r.position.set(0.02, 0.038, 0), i2.add(r), di(i2);
}
export {
  v_ as csaladi,
  __ as furgon,
  M_ as rc,
  Zd as remote
};
