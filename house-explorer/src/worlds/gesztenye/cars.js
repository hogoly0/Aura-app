// The three cars of the story, baked for this world: one draw call per moving part and material, lit by the street and
// room lamps, buried by the snow shader, swallowed by the fog like everything else.
import { THREE, M, adapt } from './kit.js';
import { patchSurfaceMaterial } from '../../engine/parts.js';
import * as Models from './cars-models.js';

/** paint, rubber, chrome and lamps in one material: roughness, metalness, emission and occlusion come per vertex */
function carMaterial() {
  const m = adapt(patchSurfaceMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true })), 'car'), base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    base.call(m, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRM; varying vec4 vRM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = aRM;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vRM;').replace('#include <roughnessmap_fragment>', 'sOrm = vec4(vRM.w, vRM.xy, 1.0); sNrmObj = sN; diffuseColor.rgb = diffuse * vColor.rgb; vec3 lampC = vColor.rgb * vRM.z;\n#include <roughnessmap_fragment>').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lampC;');
  };
  m.customProgramCacheKey = () => key + '|car-2'; return m;
}
const glassMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.45, roughness: 0.06, metalness: 0.25, depthWrite: false });
const decal = (m) => adapt(patchSurfaceMaterial(new THREE.MeshStandardMaterial({ map: m.map, vertexColors: true, roughness: m.roughness, transparent: m.transparent, alphaTest: m.alphaTest, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: m.side })), 'pic');

// parts nobody can see on a parked car
const HIDDEN = new Set(['coilover', 'crossmember', 'arm', 'engine', 'tervrajz']);
const INSIDE = new Set(['interior', 'rakter', 'liner', 'csomagok']); // the sky does not light these fully
const _v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], _c = new THREE.Color(), _n = new THREE.Vector3(), _e = new THREE.Vector3();
class Bin { constructor() { this.p = []; this.n = []; this.c = []; this.r = []; this.u = []; } }
/** merge everything below `root` (except the moving nodes) in the space of `frame` */
function bake(root, frame, stops, mats, { snow = true, drop = HIDDEN } = {}) {
  const bins = new Map(), inv = frame.matrixWorld.clone().invert(), m4 = new THREE.Matrix4();
  (function visit(o, inside) {
    if (o !== root && stops.has(o)) return; inside ||= INSIDE.has(o.name); if (drop.has(o.name) || !o.visible) return;
    if (o.isMesh) {
      const m = o.material, key = o.name === 'ho' ? 'snow' : m.map ? m.map : m.transparent ? 'glass' : 'solid'; if (key !== 'snow' || snow) {
        if (!bins.has(key)) bins.set(key, Object.assign(new Bin(), { src: m })); const b = bins.get(key), g = o.geometry, P = g.attributes.position, U = g.attributes.uv, I = g.index, n = I ? I.count : P.count; m4.multiplyMatrices(inv, o.matrixWorld); const flip = m4.determinant() < 0;
        _c.copy(m.color); if (key === 'snow') _c.set('#ffffff'); const em = m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0.01 ? m.emissiveIntensity : 0, paint = m.isMeshPhysicalMaterial;
        for (let i = 0; i < n; i += 3) { const id = [0, 1, 2].map((k) => (I ? I.getX(i + k) : i + k)); if (flip) id.reverse(); id.forEach((q, k) => _v[k].fromBufferAttribute(P, q).applyMatrix4(m4)); _n.subVectors(_v[1], _v[0]).cross(_e.subVectors(_v[2], _v[0])); if (_n.lengthSq() < 1e-16) continue; _n.normalize();
          for (const s of m.side === THREE.DoubleSide && key === 'solid' ? [1, -1] : [1]) for (const k of s > 0 ? [0, 1, 2] : [2, 1, 0]) { const v = _v[k]; b.p.push(v.x, v.y, v.z); b.n.push(_n.x * s, _n.y * s, _n.z * s); b.c.push(_c.r, _c.g, _c.b); b.r.push(paint ? 0.3 : m.roughness, paint ? 0.15 : m.metalness, em, inside ? 0.45 : _n.y * s < -0.6 ? 0.28 : 1); if (key.isTexture) b.u.push(U.getX(id[k]), U.getY(id[k])); } }
      }
    }
    o.children.forEach((q) => visit(q, inside));
  })(root, false);
  const out = new THREE.Group(); out.name = root.name;
  for (const [key, b] of bins) {
    const g = new THREE.BufferGeometry(), at = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n)); at('position', b.p, 3); at('normal', b.n, 3); at('color', b.c, 3); if (key !== 'glass') at('surf', new Float32Array(b.p.length / 3), 1); if (key === 'solid') at('aRM', b.r, 4); if (key.isTexture) at('uv', b.u, 2);
    if (key.isTexture && !mats[key.uuid]) mats[key.uuid] = decal(b.src); const m = new THREE.Mesh(g, key.isTexture ? mats[key.uuid] : mats[key]); m.name = key.isTexture ? 'decal' : key; m.castShadow = key === 'solid' || key === 'snow'; m.receiveShadow = key !== 'glass'; if (key === 'glass') m.renderOrder = 2; out.add(m);
  }
  return out;
}
/** static body + the named moving nodes; each leaf copies the turn of the model's own hinge */
function assemble(car, hinges, mats, opt) {
  const root = car.root; root.updateMatrixWorld(true); const nodes = Object.fromEntries(Object.entries(hinges).map(([k, n]) => [k, root.getObjectByName(n)])), stops = new Set(Object.values(nodes)), g = bake(root, root, stops, mats, opt), leaves = {};
  for (const [k, n] of Object.entries(nodes)) { const l = bake(n, n, stops, mats, opt); l.position.setFromMatrixPosition(n.matrixWorld); l.userData.sync = () => l.quaternion.copy(n.quaternion); g.add(l); leaves[k] = l; }
  return { group: g, leaves };
}
let world; const worldMats = () => (world ||= { solid: carMaterial(), glass: glassMat(), snow: M.world.snow });
const door = (id, name, objects, move, kind = 'door') => ({ id, name, kind, lvl: 'out', object: objects[0], objects, open: 0, target: 0, set(v) { this.open = v; move(v); objects.forEach((o) => o.userData.sync()); }, toggle() { this.target = this.target > 0.5 ? 0 : 1; } });

/** Zsiga and Topi's van: cab doors and both rear doors open */
export function van() {
  const c = Models.furgon(); c.setSnow(true); c.root.traverse((o) => { if (o.name === 'horeteg' && o.parent !== c.body) o.visible = false; }); // the bonnet is wiped clean for the plan
  const { group, leaves: l } = assemble(c, { L: 'doorL', R: 'doorR', J: 'hatsoAjtoJ', B: 'hatsoAjtoB' }, worldMats());
  return { group, doors: [door('vanL', 'furgon bal ajtaja', [l.L], (v) => c.setDoor('L', v)), door('vanR', 'furgon jobb ajtaja', [l.R], (v) => c.setDoor('R', v)), door('vanrear', 'raktérajtó', [l.J, l.B], (v) => c.setTrunk(v))] };
}
/** the family car, packed for the ski trip, lamps on */
export function family() {
  const c = Models.csaladi(); c.setSnow(false); c.setLights(true);
  const { group, leaves: l } = assemble(c, { L: 'doorL', R: 'doorR', T: 'trunk' }, worldMats());
  return { group, doors: [door('carL', 'családi autó bal ajtaja', [l.L], (v) => c.setDoor('L', v)), door('carR', 'családi autó jobb ajtaja', [l.R], (v) => c.setDoor('R', v)), door('cartrunk', 'csomagtartó', [l.T], (v) => c.setTrunk(v))] };
}
/** the brothers' and sisters' RC car (43 cm, spy camera on the roof) and its remote */
export function rc() {
  const mats = { solid: carMaterial(), glass: glassMat() }, c = Models.rc(), r = Models.remote(), opt = { snow: false, drop: new Set([...HIDDEN, 'interior', 'driveshaft', 'exhaust']) };
  c.setLights(true); const car = assemble(c, {}, mats, opt).group; r.updateMatrixWorld(true); return { car, remote: bake(r, r, new Set(), mats, opt) };
}
