// Scene dressing for vehicle showcases: "studio" (Blender-like grid), "desert" and "snow" (ski area with lifts).
import * as THREE from 'three';
import { createSkiLift } from './skilift.js';
import { createTramway } from './tramway.js';

const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, metalness: 0, ...o });
function shadowed(m) { m.castShadow = true; m.receiveShadow = true; return m; }

// Deterministic PRNG so screenshots are reproducible.
export function rng(seed = 7) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

let envRenderer = null; const envCache = new Map();
// Image-based light: a tiny procedural room (gradient dome + soft boxes) blurred into scene.environment, so paint,
// glass and chrome have something to reflect. No image files. Needs setupRenderer() to have run first.
function reflect(scene, kind, intensity) {
  if (!envRenderer) return;
  if (!envCache.has(kind)) {
    const [top, mid, low, boxes] = {
      studio: [0x59616d, 0x2c2f34, 0x17181a, [[0, 9, 0, 9, 0.4, 5, 3.4], [2, 4, 10, 10, 2.2, 0.3, 4.5], [-9, 3.5, -4, 0.3, 2.2, 9, 3.2], [9, 3, -5, 0.3, 1.6, 7, 2.4]]],
      desert: [0x6fa3d8, 0xf6dcb2, 0xb87a48, [[-9, 9, 6, 2.5, 2.5, 2.5, 14]]],
      snow: [0x4f8ed0, 0xdce9f6, 0xc9d6e4, [[-7, 10, 5, 2.5, 2.5, 2.5, 14]]],
    }[kind];
    const room = new THREE.Scene(), g = new THREE.SphereGeometry(30, 24, 16), c = [], p = g.attributes.position, A = new THREE.Color(), B = new THREE.Color(mid);
    for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 30; A.copy(B).lerp(new THREE.Color(h > 0 ? top : low), Math.min(1, Math.abs(h) * (h > 0 ? 1.6 : 6))); c.push(A.r, A.g, A.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    room.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    for (const [x, y, z, w, h, d, k] of boxes) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k) })); m.position.set(x, y, z); room.add(m); }
    const pm = new THREE.PMREMGenerator(envRenderer); envCache.set(kind, pm.fromScene(room, 0.02).texture); pm.dispose();
  }
  scene.environment = envCache.get(kind); scene.environmentIntensity = intensity;
}

export function setupRenderer(renderer) {
  if (envRenderer !== renderer) { envRenderer = renderer; envCache.clear(); }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
}

function sun(group, color, intensity, pos, size = 8) {
  const d = new THREE.DirectionalLight(color, intensity);
  d.position.set(...pos); d.castShadow = true;
  d.shadow.mapSize.set(2048, 2048);
  Object.assign(d.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: 60 });
  d.shadow.bias = -0.0004; d.shadow.normalBias = 0.02;
  group.add(d, d.target);
  return d;
}

// ---------------------------------------------------------------- STUDIO
export function buildStudio(scene) {
  const g = new THREE.Group(); g.name = 'studio';
  scene.background = new THREE.Color(0x3a3a3a);
  scene.fog = new THREE.Fog(0x3a3a3a, 11, 34);
  reflect(scene, 'studio', 0.62);
  g.add(new THREE.HemisphereLight(0xe8eef5, 0x4a4d52, 0.75));
  const key = sun(g, 0xffffff, 2.4, [5, 9, 6]);
  const fill = new THREE.DirectionalLight(0xcfdcff, 1.1); fill.position.set(-6, 4, -5); g.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 0.6); rim.position.set(-3, 5, 8); g.add(rim);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x292a2d, roughness: 1, envMapIntensity: 0 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const grid = new THREE.GridHelper(80, 160, 0x4c4c4c, 0x464646); grid.position.y = 0.002; g.add(grid);
  const axis = (color, a, b) => { const geo = new THREE.BufferGeometry().setFromPoints([a, b]); g.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color }))); };
  axis(0xb23b3b, new THREE.Vector3(-40, 0.004, 0), new THREE.Vector3(40, 0.004, 0));
  axis(0x6a8f3a, new THREE.Vector3(0, 0.004, -40), new THREE.Vector3(0, 0.004, 40));
  scene.add(g);
  return { group: g, key, groundY: 0, obstacles: [] };
}

// ---------------------------------------------------------------- DESERT
export function buildDesert(scene, seed = 11) {
  const r = rng(seed);
  const g = new THREE.Group(); g.name = 'desert';
  const sky = 0xf2d9b0;
  scene.background = new THREE.Color(sky);
  scene.fog = new THREE.Fog(sky, 30, 140);
  reflect(scene, 'desert', 0.45);
  g.add(new THREE.HemisphereLight(0xfff3dc, 0xc9814a, 0.85));
  const key = sun(g, 0xffe2b8, 2.8, [-9, 14, 7], 14);

  // Ground: big plane with gentle noise + vertex colours, flat road band.
  const ground = new THREE.PlaneGeometry(400, 400, 120, 120); ground.rotateX(-Math.PI / 2);
  const pos = ground.attributes.position, col = [];
  const c1 = new THREE.Color(0xe0a465), c2 = new THREE.Color(0xd08e52), c3 = new THREE.Color(0xe9b778);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const dist = Math.hypot(x, z);
    const n = Math.sin(x * 0.11) * Math.cos(z * 0.09) + Math.sin(x * 0.031 + z * 0.05) * 1.5;
    const flatZone = Math.max(0, Math.min(1, (dist - 30) / 40));
    pos.setY(i, n * 0.6 * flatZone + Math.max(0, dist - 70) * 0.08 * (0.5 + 0.5 * Math.sin(x * 0.05)));
    const c = c1.clone().lerp(r() > 0.5 ? c2 : c3, r() * 0.6);
    col.push(c.r, c.g, c.b);
  }
  ground.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  ground.computeVertexNormals();
  const gm = new THREE.Mesh(ground, flat(0xffffff, { vertexColors: true })); gm.receiveShadow = true; g.add(gm);

  // Rolling dunes / mesas far out
  const rockM = flat(0xc66f45), rockM2 = flat(0xb35e3b);
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = 45 + r() * 50;
    const geo = new THREE.DodecahedronGeometry(1, 0);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) p.setY(k, Math.max(-0.4, p.getY(k)));
    const m = shadowed(new THREE.Mesh(geo, r() > 0.5 ? rockM : rockM2));
    const s = 2.5 + r() * 5;
    m.scale.set(s * (0.8 + r() * 0.6), s * (1.0 + r() * 1.3), s * (0.8 + r() * 0.6));
    m.position.set(Math.cos(a) * d, s * 0.35, Math.sin(a) * d); m.rotation.y = r() * 6;
    g.add(m);
  }
  for (let i = 0; i < 6; i++) { // big sand hills
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), flat(0xe6b07a));
    const a = r() * Math.PI * 2, d = 90 + r() * 40; m.scale.set(30 + r() * 20, 10 + r() * 12, 25 + r() * 15);
    m.position.set(Math.cos(a) * d, -1, Math.sin(a) * d); m.receiveShadow = true; g.add(m);
  }

  // Cacti, shrubs, trees
  const cactusM = flat(0x4e8048), shrubM = flat(0x7b8a3f), trunkM = flat(0x6e4b33), leafM = flat(0x8fae4b);
  const cactus = (x, z, h) => {
    const c = new THREE.Group();
    const trunk = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, h, 7), cactusM)); trunk.position.y = h / 2; c.add(trunk);
    for (const s of [1, -1]) if (r() > 0.25) {
      const ah = h * (0.25 + r() * 0.25), y = h * (0.35 + r() * 0.25);
      const arm = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.45, 6), cactusM)); arm.rotation.z = Math.PI / 2; arm.position.set(s * 0.3, y, 0); c.add(arm);
      const up = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, ah, 6), cactusM)); up.position.set(s * 0.5, y + ah / 2, 0); c.add(up);
    }
    c.position.set(x, 0, z); c.rotation.y = r() * 6; g.add(c);
  };
  const tree = (x, z) => {
    const t = new THREE.Group();
    const tr = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 2.2, 5), trunkM)); tr.position.y = 1.1; tr.rotation.z = 0.12; t.add(tr);
    for (let i = 0; i < 4; i++) {
      const l = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(0.6 + r() * 0.4, 0), leafM));
      l.position.set((r() - 0.5) * 1.2, 2.2 + r() * 0.6, (r() - 0.5) * 1.2); l.scale.y = 0.6; t.add(l);
    }
    t.position.set(x, 0, z); g.add(t);
  };
  const obstacles = [];
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, d = 12 + r() * 45, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.abs(z) < 6) continue; // keep the driving lane clear
    const k = r();
    if (k < 0.5) cactus(x, z, 1.6 + r() * 2.2);
    else if (k < 0.8) { const s = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(0.35 + r() * 0.3, 0), shrubM)); s.position.set(x, 0.2, z); s.scale.y = 0.6; g.add(s); }
    else tree(x, z);
  }
  // Fence line
  const woodM = flat(0x7a5636);
  for (let i = -30; i <= 30; i++) {
    const post = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), woodM)); post.position.set(i * 2.2, 0.55, -14); g.add(post);
  }
  for (const y of [0.45, 0.85]) { const rail = shadowed(new THREE.Mesh(new THREE.BoxGeometry(132, 0.08, 0.06), woodM)); rail.position.set(0, y, -14); g.add(rail); }

  // Power pole — the crash target.
  const pole = new THREE.Group(); pole.name = 'pole';
  const pm = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 7, 8), flat(0x9c8a72))); pm.position.y = 3.5; pole.add(pm);
  const band = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.9, 8), flat(0x7d6b55))); band.position.y = 0.45; pole.add(band);
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.18, 0.1), flat(0x222222)); tag.position.set(0.25, 2.2, 0); pole.add(tag);
  const arm = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 2.2), flat(0x8a7962))); arm.position.y = 6.6; pole.add(arm);
  pole.position.set(10, 0, 0.0); g.add(pole);
  obstacles.push({ x: pole.position.x, z: pole.position.z, r: 0.26, obj: pole });
  const melon = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), flat(0x3f8a3a))); melon.position.set(9.6, 0.2, 0.5); melon.scale.y = 0.8; g.add(melon);

  scene.add(g);
  return { group: g, key, groundY: 0, obstacles };
}


// ---------------------------------------------------------------- SNOW (ski area)
// Flat valley floor around the origin (drive / crash area), the mountain rising along +X past x≈18.
// heightAt(x, z) is exported on the env so vehicles can follow the terrain.
export function snowHeight(x, z) {
  const L = 9, t = (x - 26) / L;
  const sp = (v) => (v > 30 ? v : Math.log1p(Math.exp(v)));
  const base = 0.36 * L * (sp(t) - sp(-26 / L));          // smooth knee, ~0.36 grade on the slope
  const up = Math.min(1, Math.max(0, (x - 14) / 30));
  const rolls = (Math.sin(z * 0.06 + x * 0.013) * 1.6 + Math.sin(x * 0.05 - z * 0.031) * 1.1) * up;
  const rim = Math.max(0, Math.abs(z) - 70) * 0.22 + Math.max(0, -x - 70) * 0.18; // valley walls
  return base + rolls + rim;
}
export function buildSnow(scene, seed = 5) {
  const r = rng(seed);
  const g = new THREE.Group(); g.name = 'snow';
  const sky = 0xc9dcec;
  scene.background = new THREE.Color(sky);
  scene.fog = new THREE.Fog(sky, 60, 320);
  reflect(scene, 'snow', 0.4);
  g.add(new THREE.HemisphereLight(0xeaf3ff, 0x9fb2c6, 0.95));
  const key = sun(g, 0xfff4e6, 2.3, [-12, 22, 9], 22);
  const H = snowHeight;

  // terrain with blue-white vertex colours, a groomed piste band (corduroy) between the lifts
  const ground = new THREE.PlaneGeometry(420, 320, 168, 128); ground.rotateX(-Math.PI / 2); ground.translate(90, 0, 0);
  const pos = ground.attributes.position, col = [];
  const cA = new THREE.Color(0xf6f9fc), cB = new THREE.Color(0xdfe8f2), cP = new THREE.Color(0xeef3f9);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, H(x, z));
    const piste = x > 16 && z > -12 && z < 6;
    const c = piste ? cP.clone().lerp(cB, (Math.sin(z * 9) > 0.6 ? 0.25 : 0) + r() * 0.08) : cA.clone().lerp(cB, r() * 0.45);
    col.push(c.r, c.g, c.b);
  }
  ground.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  ground.computeVertexNormals();
  const gm = new THREE.Mesh(ground, flat(0xffffff, { vertexColors: true, roughness: 1 })); gm.receiveShadow = true; g.add(gm);

  // distant peaks
  const peakM = flat(0x8d9aab), capM = flat(0xf4f7fb);
  for (let i = 0; i < 14; i++) {
    const x = 230 + r() * 80, z = -170 + i * 26 + r() * 10, h = 60 + r() * 70, w = 40 + r() * 30;
    const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 5 + (i % 3)), peakM); m.position.set(x, H(x, z) + h / 2 - 8, z); m.rotation.y = r() * 6; g.add(m);
    const c = new THREE.Mesh(new THREE.ConeGeometry(w * 0.42, h * 0.42, 5 + (i % 3)), capM); c.position.set(x, m.position.y + h * 0.29 + 0.3, z); c.rotation.y = m.rotation.y; g.add(c);
  }

  // pines as instanced layers (trunk + 3 boughs + 3 snow caps)
  const pineM = flat(0x2f5a3c), pineM2 = flat(0x274b33), trunkM = flat(0x5b3f2b), sM = flat(0xf7fafd);
  const pines = [];
  const clearOf = (x, z) => !(z > -14 && z < 26 && x > 2 && x < 150) && !(z > -34 && z < -18 && x > 0) && Math.hypot(x, z) > 18 && !(x > -26 && x < -4 && z < -8 && z > -30) && !(z > -76 && z < -36 && x > -34);
  for (let i = 0; i < 900 && pines.length < 340; i++) {
    const x = -90 + r() * 260, z = -110 + r() * 220;
    if (!clearOf(x, z)) continue;
    pines.push([x, H(x, z), z, 0.7 + r() * 0.8, r() * 6]);
  }
  // keep the lift terminals clear: no pine within 11 m of a terminal
  for (let i = pines.length - 1; i >= 0; i--) if ([[10, 16], [150, 20], [8, -26], [205, -30]].some(([x, z]) => Math.hypot(pines[i][0] - x, pines[i][2] - z) < 11)) pines.splice(i, 1);
  for (const [x, z] of [[25, -13], [30, 8], [24, 5], [-12, 14], [-16, 21]]) pines.push([x, H(x, z), z, 1.1, r() * 6]); // ones you can hit
  const layers = [[trunkM, new THREE.CylinderGeometry(0.16, 0.24, 1.6, 6), 0.8, 1, 1]];
  const bough = [[3.0, 2.6, 2.1], [2.3, 2.3, 3.5], [1.5, 2.0, 4.8]];
  bough.forEach(([rad, h, y], k) => {
    layers.push([k % 2 ? pineM2 : pineM, new THREE.ConeGeometry(rad, h, 7), y, 1, 1]);
    layers.push([sM, new THREE.ConeGeometry(rad * 0.62, h * 0.5, 7), y + h * 0.27, 1, 1]);
  });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), tp = new THREE.Vector3();
  for (const [mat, geo, y] of layers) {
    const im = new THREE.InstancedMesh(geo, mat, pines.length); im.castShadow = true; im.receiveShadow = true;
    pines.forEach(([x, gy, z, s, rot], i) => { q.setFromEuler(e.set(0, rot, 0)); m4.compose(tp.set(x, gy + y * s, z), q, sc.set(s, s, s)); im.setMatrixAt(i, m4); });
    g.add(im);
  }
  const obstacles = pines.filter(([x, , z]) => Math.hypot(x, z) < 60).map(([x, , z, s]) => ({ x, z, r: 0.3 * s }));

  // rocks poking through
  const rockM = flat(0x6f7780);
  for (let i = 0; i < 40; i++) {
    const x = 20 + r() * 160, z = (r() > 0.5 ? 1 : -1) * (30 + r() * 60);
    const m = shadowed(new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), rockM)); const s = 0.8 + r() * 2.5;
    m.scale.set(s * 1.3, s * 0.7, s); m.position.set(x, H(x, z) + s * 0.1, z); m.rotation.y = r() * 6; g.add(m);
  }

  // lodge (chalet) at the base
  {
    const L = new THREE.Group(); L.name = 'lodge';
    const wood = flat(0x7a5636), dark = flat(0x3b2a1e), glass = flat(0x29404f, { roughness: 0.2, metalness: 0.3 }), stone = flat(0x8d8f91);
    const box = (w, h, d, m, x, y, z) => { const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); b.position.set(x, y, z); L.add(b); return b; };
    box(14, 1.0, 9, stone, 0, 0.5, 0); box(13.6, 4.4, 8.6, wood, 0, 3.2, 0);
    const roof = new THREE.Shape(); roof.moveTo(-5.6, 0); roof.lineTo(0, 3.6); roof.lineTo(5.6, 0); roof.lineTo(-5.6, 0);
    const rg = new THREE.ExtrudeGeometry(roof, { depth: 15.6, bevelEnabled: false }); rg.translate(0, 0, -7.8); rg.rotateY(Math.PI / 2);
    const rm = shadowed(new THREE.Mesh(rg, dark)); rm.position.y = 5.4; L.add(rm);
    const sg = rg.clone(); const sm = shadowed(new THREE.Mesh(sg, sM)); sm.scale.set(0.97, 0.9, 0.97); sm.position.y = 5.75; L.add(sm);
    for (const x of [-4.5, -1.5, 1.5, 4.5]) box(2, 1.6, 0.1, glass, x, 3.4, 4.32);
    box(2.2, 2.6, 0.12, dark, 0, 2.3, 4.34);
    box(12, 0.25, 3, wood, 0, 1.1, 6); for (const x of [-5.5, 5.5]) box(0.2, 1.0, 3, wood, x, 1.6, 6); // deck
    box(1, 3, 1, stone, 4, 7.5, -2);
    L.position.set(-15, H(-15, -19), -19); L.rotation.y = 0.15; g.add(L);
  }

  // piste markers (orange-topped poles) along both edges of the run
  const poleM = flat(0x23262a), topM = flat(0xf26a1b);
  for (let x = 20; x < 150; x += 11) for (const z of [-13, 7]) {
    const y = H(x, z);
    const p = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.8, 5), poleM)); p.position.set(x, y + 0.9, z); g.add(p);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 5), topM); t.position.set(x, y + 1.6, z); g.add(t);
  }

  // the lifts: quad chair on the right of the run, gondola further left
  const chair = createSkiLift({ preset: 'chair', from: [10, 16], to: [150, 20], ground: H, spanMax: 30 });
  const gondola = createSkiLift({ preset: 'gondola', from: [8, -26], to: [205, -30], ground: H, spanMax: 46 });
  g.add(chair.root, gondola.root);
  // the big one: aerial tramway with enclosed cabins and a control room in the valley station
  const tram = createTramway({ from: [-2, -58], to: [255, -64], ground: H, towers: 2 });
  g.add(tram.root);
  const lifts = [chair, gondola, tram];

  scene.add(g);
  return { group: g, key, sunOffset: new THREE.Vector3(-12, 22, 9), groundY: 0, obstacles, heightAt: H, lifts, tram, update(dt) { for (const l of lifts) l.update(dt); } };
}

// ---------------------------------------------------------------- DUST
export function createDust(scene, max = 600, color = 0xd9a46d, opacity = 0.55) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const cx = cv.getContext('2d'); const gr = cx.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  const geo = new THREE.BufferGeometry();
  const P = new Float32Array(max * 3), A = new Float32Array(max);
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const mat = new THREE.PointsMaterial({ size: 0.55, map: tex, color, transparent: true, opacity, depthWrite: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  const vel = new Float32Array(max * 3); let head = 0;
  for (let i = 0; i < max; i++) P[i * 3 + 1] = -99;
  return {
    points: pts,
    emit(p, n = 4, spread = 1) {
      for (let k = 0; k < n; k++) {
        const i = head; head = (head + 1) % max;
        P[i * 3] = p.x + (Math.random() - 0.5) * 0.3; P[i * 3 + 1] = p.y + 0.05; P[i * 3 + 2] = p.z + (Math.random() - 0.5) * 0.3;
        vel[i * 3] = (Math.random() - 0.5) * spread; vel[i * 3 + 1] = Math.random() * 0.8 * spread; vel[i * 3 + 2] = (Math.random() - 0.5) * spread;
        A[i] = 1;
      }
    },
    update(dt) {
      for (let i = 0; i < max; i++) {
        if (A[i] <= 0) continue;
        A[i] -= dt * 0.7;
        P[i * 3] += vel[i * 3] * dt; P[i * 3 + 1] += vel[i * 3 + 1] * dt; P[i * 3 + 2] += vel[i * 3 + 2] * dt;
        vel[i * 3 + 1] -= 0.3 * dt;
        if (A[i] <= 0) P[i * 3 + 1] = -99;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
