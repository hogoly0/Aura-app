// Four-legged rig: a barrel-shaped dachshund in a knitted vest. Same return shape as createCritter (lib/critter.js), so the
// demos, applyPose and the GLB export work unchanged. The head uses the SAME baked-face pipeline: the snout is the `beak`
// feature grown out of the head (no seam); ears, nose ball, body, legs and tail are clay meshes.
// Body axis = z (nose +z, tail -z), feet on y=0. Bones: hips, spine, chest, head, ear.L/R, legF.L/R, legB.L/R, tail0..2.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bakeTexture, weldNormals, smooth, mix, mixRGB, hex } from './bake.js';
import { CAT_PRESET, deepMerge, headGeometry, headPainter, furMaterial, finish } from './critter.js';
import { drawFace } from './face.js';
import { skinGeometry } from './rig.js';
import { fairIsle, fairIsleU, fairIsleHeight } from './festive.js';

export function createDog(overrides = {}) {
  const P = deepMerge(CAT_PRESET, overrides), D = P.dog, T = P.texSize, F = P.colors;
  const root = new THREE.Group(); root.name = P.name;
  const parts = {}, textures = {}, bones = {}, list = [];
  const bone = (n, par, x, y, z) => { const b = new THREE.Bone(); b.name = n; b.position.set(x, y, z); par.add(b); bones[n] = b; list.push(b); return b; };
  const cy = D.y, L = D.len, R = D.r;
  const hips = bone('hips', root, 0, cy, -L * 0.3), spine = bone('spine', hips, 0, 0, L * 0.3), chest = bone('chest', spine, 0, 0, L * 0.28);
  const headB = bone('head', chest, 0, D.head[1] - 0.18 - cy, D.head[2] - 0.08 - L * 0.28);

  // head: baked face, snout grown from the skull
  const hg = headGeometry(P), bake = (e) => bakeTexture(hg, headPainter(P, drawFace({ ...P.face, expression: e })), { width: T, height: T / 2, extra: 'lift' });
  textures.head = bake(P.face.expression || 'neutral');
  const head = new THREE.Mesh(hg, furMaterial(textures.head, P)); head.name = 'headMesh';
  const pivot = new THREE.Group(); pivot.name = 'headPivot'; pivot.position.set(0, 0.18, 0.08); pivot.scale.setScalar(P.head.scale); pivot.add(head); headB.add(pivot);
  parts.head = head; parts.headPivot = pivot;
  const mat = (c, r = 0.85) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, sheen: P.material.sheen, sheenRoughness: 0.5, sheenColor: new THREE.Color(F.sheen) });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshPhysicalMaterial({ color: '#17120f', roughness: 0.3, clearcoat: 0.7 }));
  nose.name = 'nose'; nose.scale.set(...D.nose.r); nose.position.set(...D.nose.pos); pivot.add(nose); parts.nose = nose;
  // floppy ears: thick teardrops hinged high on the skull
  for (const s of [-1, 1]) {
    const E = D.ear, g = new THREE.SphereGeometry(1, 48, 40), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = mix(1, 0.5, smooth(-0.4, 1, y)); p.setXYZ(i, p.getX(i) * E.t + s * 0.1 * (1 - y) * (y > 0 ? 0.6 : 0.6 + 0.15 * y), (y - 0.86) * E.h, p.getZ(i) * E.w * k); }
    g.computeVertexNormals(); const b = bone(s > 0 ? 'ear.L' : 'ear.R', pivot, s * E.x, E.y, E.z); b.rotation.set(E.pitch ?? 0, 0, s * (E.splay ?? 0.12));
    const m = new THREE.Mesh(g, mat(F.ear ?? F.fur)); m.name = 'ear'; b.add(m); parts['ear' + (s > 0 ? '.L' : '.R')] = m;
  }
  // body: barrel lathe along z; UV baked (coat, tan chest)
  const rad = (z) => { const t = z / L + 0.5; return R * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, t)))), 0.36) * (1 + (D.belly ?? 0.1) * Math.sin(Math.PI * t)) + 1e-4; };
  const lathe = (z0, z1, off, N, ends) => {
    const pr = []; for (let i = 0; i <= N; i++) { const z = mix(z0, z1, i / N), e = ends ? Math.sqrt(Math.min(1, Math.min(i, N - i) / 3)) : 1; pr.push(new THREE.Vector2(rad(z) + mix(-0.02, off, e) * (ends ? 1 : 0), z)); }
    const g = new THREE.LatheGeometry(pr, 128); g.rotateX(Math.PI / 2); g.scale(1, D.tall ?? 0.95, 1); g.translate(0, cy, 0); // lathe y -> z
    if (g.index) { // rotateX keeps the winding; make sure it faces out
      weldNormals(g); const p = g.attributes.position, n = g.attributes.normal; let s = 0; for (let i = 0; i < p.count; i += 7) s += p.getX(i) * n.getX(i) + (p.getY(i) - cy) * n.getY(i);
      if (s < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) [a[i + 1], a[i + 2]] = [a[i + 2], a[i + 1]]; weldNormals(g); } }
    return g;
  };
  const fur = hex(F.fur), tan = hex(F.cream);
  const bg = lathe(-L / 2, L / 2, 0, 96, false);
  textures.body = bakeTexture(bg, (p, n, uv, o) => { o[0] = fur[0]; o[1] = fur[1]; o[2] = fur[2];
    const e = Math.hypot(p.x / (R * 0.62), (p.y - (cy - R * 0.25)) / (R * 0.75)); mixRGB(o, tan, smooth(1.08, 0.94, e) * smooth(L * 0.28, L * 0.36, p.z)); finish(o, p, n, P, 0.2); }, { width: 1024, height: 1024 });
  // knitted vest: ribbed shell over the barrel, rib bands at both ends, colour-work stripe
  const V = D.vest, z0 = V.z0 * L, z1 = V.z1 * L, vg = lathe(z0, z1, V.off ?? 0.04, 80, true), vc = hex(V.color), v2 = hex(V.color2);
  textures.vest = bakeTexture(vg, (p, n, uv, o) => {
    const a = Math.atan2(p.x, -(p.y - cy)), d = Math.min(p.z - z0, z1 - p.z), end = d < V.band ? 1 : 0, k = 1 + (end ? 0.14 * Math.sin(a * 60) : 0.06 * Math.sin(a * 84) + 0.03 * Math.sin(p.z * 260)) - 0.15 * smooth(0.014, 0, Math.abs(d - V.band));
    o[0] = vc[0] * k; o[1] = vc[1] * k; o[2] = vc[2] * k; if (end) mixRGB(o, [v2[0] * k, v2[1] * k, v2[2] * k], V.trim ?? 0);
    const K = V.pattern; if (K) { const q = fairIsle(K, fairIsleU(K, a, R * 1.12), p.z - (z0 + z1) / 2 + fairIsleHeight(K) / 2); if (q) { const c = hex(q[1]); mixRGB(o, [c[0] * k, c[1] * k, c[2] * k], q[0]); } }
    finish(o, p, n, P, 0.15);
  }, { width: 2048, height: 1024 });

  // legs (short!): stubby clay columns with fat paws; each rides one bone
  const legs = [];
  for (const [n, z] of [['F', D.legF], ['B', D.legB]]) for (const s of [-1, 1]) legs.push({ n: `leg${n}${s > 0 ? '.L' : '.R'}`, b: bone(`leg${n}${s > 0 ? '.L' : '.R'}`, n === 'F' ? chest : hips, s * D.legX, D.legTop - cy, z * L - (n === 'F' ? L * 0.28 : -L * 0.3)) });
  const tb = []; for (let i = 0; i < 3; i++) tb.push(bone('tail' + i, i ? tb[i - 1] : hips, 0, i ? 0.13 : R * 0.45, i ? -0.1 : -L * 0.17));
  for (const l of legs) {
    const back = l.n[3] === 'B', lr = D.legR, pr = [[1e-4, 0], [lr * 1.05, 0], [lr * 1.22, 0.03], [lr * 1.18, 0.09], [lr * 0.95, 0.15], [lr, D.legTop * 0.6], [lr * (back ? 1.5 : 1.25), D.legTop], [lr * 0.9, D.legTop + lr], [1e-4, D.legTop + lr * 1.25]].map((a) => new THREE.Vector2(...a));
    const g = new THREE.LatheGeometry(new THREE.SplineCurve(pr).getSpacedPoints(48), 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getY(i) < 0) p.setY(i, 0); const w = smooth(0.17, 0.06, p.getY(i)); p.setZ(i, p.getZ(i) * (1 + 0.3 * w) + 0.045 * w); }
    weldNormals(g); g.deleteAttribute('uv'); const a = new THREE.Color(F.fur), b = new THREE.Color(F.paw ?? F.cream), c = new THREE.Color(), col = [];
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), az = Math.atan2(p.getX(i), p.getZ(i)); c.lerpColors(b, a, smooth(0.17, 0.2, y)); const toe = y < 0.1 && Math.cos(az) > 0.3 ? 1 - 0.45 * smooth(0.12, 0.02, Math.min(Math.abs(az - 0.35), Math.abs(az + 0.35))) : 1; col.push(c.r * toe, c.g * toe, c.b * toe); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.translate(0, -D.legTop, 0);
    const m = new THREE.Mesh(g, mat('#ffffff')); m.material.vertexColors = true; m.name = l.n; l.b.add(m); parts[l.n] = m;
  }
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(list), idx = (b) => list.indexOf(b);
  const skinned = (g, m, n, fn) => { skinGeometry(g, fn); const k = new THREE.SkinnedMesh(g, m); k.name = n; k.frustumCulled = false; root.add(k); k.bind(skeleton, new THREE.Matrix4()); parts[n] = k; };
  const along = (p) => { const a = smooth(-L * 0.3, 0, p.z), c = smooth(0, L * 0.3, p.z); return [[idx(hips), 1 - a], [idx(spine), a * (1 - c)], [idx(chest), c]]; };
  skinned(bg, furMaterial(textures.body, P), 'body', along); skinned(vg, furMaterial(textures.vest, P), 'vest', along); parts.vest.material.side = THREE.DoubleSide;
  // neck + tail: tapered tubes
  const tube = (pts, rs, seg = 40) => { const cv = new THREE.CatmullRomCurve3(pts.map((a) => new THREE.Vector3(...a))), g = new THREE.TubeGeometry(cv, seg, 1, 32, false), p = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 33) / seg; cv.getPointAt(u, c); const f = u * (rs.length - 1), k = Math.min(rs.length - 2, Math.floor(f)); v.fromBufferAttribute(p, i).sub(c).multiplyScalar(mix(rs[k], rs[k + 1], f - k)); p.setXYZ(i, c.x + v.x, c.y + v.y, c.z + v.z); } return weldNormals(g); };
  const H = D.head, ng = tube([[0, cy + 0.02, L * 0.2], [0, mix(cy, H[1], 0.45), mix(L * 0.33, H[2], 0.4)], [0, H[1] - 0.05, H[2] - 0.05]], [R * 0.6, R * 0.8, R * 0.8, R * 0.72]);
  textures.neck = bakeTexture(ng, (p, n, uv, o) => { o[0] = fur[0]; o[1] = fur[1]; o[2] = fur[2]; mixRGB(o, tan, smooth(0.02, 0.1, n.z - Math.abs(n.x) * 0.55 - 0.25)); finish(o, p, n, P, 0.1); }, { width: 512, height: 512 });
  skinned(ng, furMaterial(textures.neck, P), 'neck', (p) => { const t = smooth(cy + 0.05, H[1] - 0.15, p.y); return [[idx(chest), 1 - t], [idx(headB), t]]; });
  const t0 = new THREE.Vector3().setFromMatrixPosition(tb[0].matrixWorld), tg = tube([[0, t0.y - 0.05, t0.z + 0.14], [0, t0.y + 0.06, t0.z - 0.06], [0, t0.y + 0.2, t0.z - 0.16], [0, t0.y + 0.4, t0.z - 0.18]], [0.1, 0.095, 0.085, 0.075, 0.066, 0.058, 0.05, 0.04, 0.03, 0.001]); tg.deleteAttribute('uv');
  skinned(tg, mat(F.fur), 'tailMesh', (p) => { const a = smooth(t0.y - 0.02, t0.y + 0.1, p.y), b = smooth(t0.y + 0.1, t0.y + 0.26, p.y), h = smooth(t0.z + 0.02, t0.z + 0.1, p.z); return [[idx(hips), h], [idx(tb[0]), (1 - h) * (1 - a)], [idx(tb[1]), (1 - h) * a * (1 - b)], [idx(tb[2]), (1 - h) * a * b]]; });
  root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });

  const setExpression = (e) => { textures.head.dispose(); textures.head = bake(e); head.material.map = textures.head; head.material.needsUpdate = true; };
  function update(t) { // idle: pant, wag, ears follow the head
    spine.scale.setScalar(1 + 0.012 * Math.sin(t * 5)); headB.rotation.z = 0.06 * Math.sin(t * 1.3); headB.rotation.x = 0.03 * Math.sin(t * 5);
    tb.forEach((b, i) => { b.rotation.z = 0.35 * Math.sin(t * 11 - i * 0.6); }); for (const s of ['.L', '.R']) bones['ear' + s].rotation.x = 0.06 * Math.sin(t * 5 + 0.6);
  }
  return { root, parts, bones, skeleton, textures, params: P, setExpression, setHandPose() {}, update };
}
