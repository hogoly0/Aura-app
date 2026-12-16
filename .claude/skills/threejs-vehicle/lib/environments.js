// Scene dressing for vehicle showcases: "studio" (Blender-like grid) and "desert".
import * as THREE from 'three';

const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, metalness: 0, ...o });
function shadowed(m) { m.castShadow = true; m.receiveShadow = true; return m; }

// Deterministic PRNG so screenshots are reproducible.
export function rng(seed = 7) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function setupRenderer(renderer) {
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
  scene.fog = new THREE.Fog(0x3a3a3a, 18, 46);
  g.add(new THREE.HemisphereLight(0xe8eef5, 0x4a4d52, 1.1));
  const key = sun(g, 0xffffff, 2.4, [5, 9, 6]);
  const fill = new THREE.DirectionalLight(0xbfd2ff, 0.7); fill.position.set(-6, 4, -5); g.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 0.6); rim.position.set(-3, 5, 8); g.add(rim);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x3d3d3d, roughness: 1 }));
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
  g.add(new THREE.HemisphereLight(0xfff3dc, 0xc9814a, 1.25));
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

// ---------------------------------------------------------------- DUST
export function createDust(scene, max = 600) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const cx = cv.getContext('2d'); const gr = cx.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  const geo = new THREE.BufferGeometry();
  const P = new Float32Array(max * 3), A = new Float32Array(max);
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const mat = new THREE.PointsMaterial({ size: 0.55, map: tex, color: 0xd9a46d, transparent: true, opacity: 0.55, depthWrite: false });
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
