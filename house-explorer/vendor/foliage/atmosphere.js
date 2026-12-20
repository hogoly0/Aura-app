// atmosphere.js — presentation layer that makes foliage read as "stunning":
//   Global Illumination (gradient-sky PMREM env + hemisphere bounce), Soft Shadows (PCF soft, tight frustum),
//   Volumetric Lighting (animated additive light shafts), Particle System (spores / dust motes),
//   Displacement-mapped ground with Texture Splatting (moss/dirt/litter or lawn/mulch/gravel).
import * as THREE from 'three';
import { RNG, fbm2, clamp01 } from './core.js';

export const PRESETS = {
  jungle: { top: '#6fa7c9', horizon: '#cfe3c8', bottom: '#2c3a22', fog: '#9fb79a', fogDensity: 0.022, sun: '#fff1d6', sunIntensity: 3.2, hemiSky: '#cfe8ff', hemiGround: '#3b4a22', hemi: 0.55, exposure: 1.0, sunDir: [0.35, 0.8, 0.25] },
  meadow: { top: '#4f8fd6', horizon: '#dcecf5', bottom: '#5b6b3a', fog: '#c9dbe6', fogDensity: 0.008, sun: '#fff4e0', sunIntensity: 3.6, hemiSky: '#d6ecff', hemiGround: '#4d5a2a', hemi: 0.6, exposure: 1.0, sunDir: [0.5, 0.75, 0.3] },
  golden: { top: '#5a7fb5', horizon: '#ffcf9a', bottom: '#4a3a2a', fog: '#e8c39e', fogDensity: 0.012, sun: '#ffc78a', sunIntensity: 3.4, hemiSky: '#ffe2c0', hemiGround: '#40381f', hemi: 0.5, exposure: 1.05, sunDir: [0.75, 0.28, 0.2] },
  interior: { top: '#f4efe6', horizon: '#efe6d8', bottom: '#b9a58c', fog: null, sun: '#fff0dc', sunIntensity: 4.0, hemiSky: '#fff6ea', hemiGround: '#a28f74', hemi: 0.45, exposure: 1.0, sunDir: [0.6, 0.55, 0.45] },
};

export function setupRenderer(renderer, { exposure = 1 } = {}) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // r18x: PCF + shadow.radius = soft shadows
}

/** Lighting rig: sky dome, PMREM environment (cheap GI), hemisphere bounce, shadowed sun, fog. */
export function createLighting(renderer, scene, preset = 'jungle', { shadowSize = 30, mapSize = 2048, sky = true, center = new THREE.Vector3() } = {}) {
  const P = typeof preset === 'string' ? PRESETS[preset] : preset;
  setupRenderer(renderer, { exposure: P.exposure });
  const sunDir = new THREE.Vector3(...P.sunDir).normalize();
  // gradient sky + sun glow
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(P.top) }, horizon: { value: new THREE.Color(P.horizon) }, bottom: { value: new THREE.Color(P.bottom) }, sunDir: { value: sunDir }, sunColor: { value: new THREE.Color(P.sun) } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 top, horizon, bottom, sunDir, sunColor; varying vec3 vDir;
      void main(){ float h = vDir.y; vec3 c = h > 0. ? mix(horizon, top, pow(h, 0.55)) : mix(horizon, bottom, pow(-h, 0.4));
        float s = max(dot(normalize(vDir), sunDir), 0.); c += sunColor * (pow(s, 600.) * 8. + pow(s, 12.) * 0.35);
        gl_FragColor = vec4(c, 1.); }`,
  });
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), skyMat);
  skyMesh.frustumCulled = false; skyMesh.renderOrder = -10;
  const envScene = new THREE.Scene(); envScene.add(skyMesh.clone());
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  scene.environmentIntensity = 0.7;
  if (sky) scene.add(skyMesh); else scene.background = new THREE.Color(P.horizon);
  if (P.fog) scene.fog = new THREE.FogExp2(P.fog, P.fogDensity);

  const hemi = new THREE.HemisphereLight(P.hemiSky, P.hemiGround, P.hemi);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(P.sun, P.sunIntensity);
  sun.position.copy(center).addScaledVector(sunDir, 60); sun.target.position.copy(center);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mapSize, mapSize);
  const c = sun.shadow.camera; c.left = c.bottom = -shadowSize; c.right = c.top = shadowSize; c.near = 1; c.far = 160;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  return { sun, hemi, sky: skyMesh, sunDir, preset: P };
}

// --------------------------------------------------------------------- volumetric light shafts
export function createGodRays({ sunDir, count = 14, area = 30, center = new THREE.Vector3(), length = 40, width = [0.8, 3], color = '#fff3d0', opacity = 0.11, seed = 1 } = {}) {
  const r = new RNG(seed);
  const group = new THREE.Group(); group.name = 'godRays';
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
    vertexShader: 'varying vec2 vUv; varying float vSeed; attribute float seed; void main(){ vUv = uv; vSeed = seed; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float uTime, uOpacity; uniform vec3 uColor; varying vec2 vUv; varying float vSeed;
      void main(){ float across = smoothstep(0., .5, vUv.x) * smoothstep(1., .5, vUv.x);
        float along = smoothstep(0., .25, vUv.y) * smoothstep(1., .55, vUv.y);
        float flick = .65 + .35 * sin(uTime * .6 + vSeed * 30.) * sin(uTime * .23 + vSeed * 11.);
        float streak = .75 + .25 * sin(vUv.x * 18. + vSeed * 50.);
        gl_FragColor = vec4(uColor, pow(across, 1.6) * along * flick * streak * uOpacity); }`,
  });
  const dir = sunDir.clone().normalize();
  for (let i = 0; i < count; i++) {
    const w = r.float(width[0], width[1]);
    const geo = new THREE.PlaneGeometry(w, length);
    geo.setAttribute('seed', new THREE.Float32BufferAttribute(new Array(4).fill(r.next()), 1));
    const m = new THREE.Mesh(geo, mat);
    const base = new THREE.Vector3(center.x + r.float(-area, area) * 0.5, center.y, center.z + r.float(-area, area) * 0.5);
    m.position.copy(base).addScaledVector(dir, length * 0.5);
    m.userData.axis = dir; m.frustumCulled = false; m.renderOrder = 5;
    group.add(m);
  }
  group.userData.update = (t, camera) => {
    mat.uniforms.uTime.value = t;
    for (const m of group.children) { // cylindrical billboard around the shaft axis
      const axis = m.userData.axis, toCam = new THREE.Vector3().subVectors(camera.position, m.position);
      const x = new THREE.Vector3().crossVectors(axis, toCam).normalize(), z = new THREE.Vector3().crossVectors(x, axis).normalize();
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, axis, z));
    }
  };
  return group;
}

// --------------------------------------------------------------------- spores / dust particle system
export function createSpores({ count = 600, area = 30, height = 8, center = new THREE.Vector3(), color = '#fff6c8', size = 0.06, seed = 2 } = {}) {
  const r = new RNG(seed), pos = new Float32Array(count * 3), rnd = new Float32Array(count);
  for (let i = 0; i < count; i++) { pos[i * 3] = center.x + r.float(-area, area) / 2; pos[i * 3 + 1] = center.y + r.float(0.2, height); pos[i * 3 + 2] = center.z + r.float(-area, area) / 2; rnd[i] = r.next(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('rnd', new THREE.BufferAttribute(rnd, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uSize: { value: size * 600 }, uColor: { value: new THREE.Color(color) } },
    vertexShader: `uniform float uTime, uSize; attribute float rnd; varying float vA;
      void main(){ vec3 p = position; float t = uTime * (.15 + rnd * .2) + rnd * 60.;
        p += vec3(sin(t) * .6, sin(t * .7 + rnd * 9.) * .4, cos(t * .8) * .6);
        vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (.4 + rnd) / -mv.z; vA = (.4 + .6 * sin(uTime * 2. + rnd * 40.)) * smoothstep(60., 5., -mv.z); }`,
    fragmentShader: 'uniform vec3 uColor; varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(uColor, smoothstep(.5, 0., d) * vA); }',
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.name = 'spores';
  pts.userData.update = (t) => { mat.uniforms.uTime.value = t; };
  return pts;
}

// --------------------------------------------------------------------- procedural ground layers
function canvas(n) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }
function tileNoiseTex(n, seed, fn) {
  const c = canvas(n), x = c.getContext('2d'), img = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const fx = i / n, fy = j / n;
    const A = fn(i, j), B = fn(i - n, j), C = fn(i, j - n), D = fn(i - n, j - n);
    const v = [0, 1, 2].map((q) => (A[q] * (1 - fx) + B[q] * fx) * (1 - fy) + (C[q] * (1 - fx) + D[q] * fx) * fy);
    const k = (j * n + i) * 4; img.data[k] = v[0]; img.data[k + 1] = v[1]; img.data[k + 2] = v[2]; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0); return c;
}
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function scatterShapes(c, seed, n, draw) {
  const x = c.getContext('2d'), r = new RNG(seed), N = c.width;
  for (let i = 0; i < n; i++) {
    const px = r.float(0, N), py = r.float(0, N), args = [r.float(), r.float(), r.float(), r.float()];
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { x.save(); x.translate(px + ox, py + oy); draw(x, args, r); x.restore(); }
  }
  return c;
}
const GROUND = {
  moss: (n, s) => tileNoiseTex(n, s, (i, j) => { const v = fbm2(i / 40, j / 40, 4, s), f = fbm2(i / 6, j / 6, 2, s + 3); return mixc([38, 62, 22], [92, 120, 40], clamp01(v * 1.4 - 0.2) * 0.7 + f * 0.3); }),
  lawn: (n, s) => scatterShapes(tileNoiseTex(n, s, (i, j) => { const v = fbm2(i / 50, j / 50, 3, s), f = fbm2(i / 3, j / 3, 2, s + 1); return mixc([52, 92, 30], [104, 148, 52], v * 0.6 + f * 0.4); }), s, 2600,
    (x, a) => { x.rotate(a[0] * 6.28); x.fillStyle = `rgba(${120 + a[1] * 50},${160 + a[2] * 40},${60 + a[3] * 30},0.35)`; x.fillRect(0, 0, 1.2, 6 + a[1] * 6); }),
  dirt: (n, s) => scatterShapes(tileNoiseTex(n, s, (i, j) => { const v = fbm2(i / 30, j / 30, 5, s); return mixc([58, 42, 28], [110, 86, 60], v); }), s, 260,
    (x, a) => { x.fillStyle = `rgba(${90 + a[0] * 80},${80 + a[0] * 70},${70 + a[0] * 60},0.9)`; x.beginPath(); x.ellipse(0, 0, 1 + a[1] * 3, 1 + a[2] * 2.5, a[3] * 3, 0, 7); x.fill(); }),
  litter: (n, s) => scatterShapes(tileNoiseTex(n, s, (i, j) => mixc([45, 34, 22], [80, 62, 36], fbm2(i / 25, j / 25, 4, s))), s, 900,
    (x, a) => { x.rotate(a[0] * 6.28); const h = [[120, 84, 40], [150, 110, 50], [90, 80, 40], [70, 90, 40], [160, 90, 40]][Math.floor(a[1] * 5)]; x.fillStyle = `rgba(${h[0]},${h[1]},${h[2]},0.95)`; x.beginPath(); x.ellipse(0, 0, 3 + a[2] * 7, 1.5 + a[3] * 3, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(40,30,20,0.5)'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(-3 - a[2] * 7, 0); x.lineTo(3 + a[2] * 7, 0); x.stroke(); }),
  mulch: (n, s) => scatterShapes(tileNoiseTex(n, s, () => [34, 22, 14]), s, 1600,
    (x, a) => { x.rotate(a[0] * 6.28); x.fillStyle = `rgb(${60 + a[1] * 60},${36 + a[1] * 36},${20 + a[1] * 20})`; x.fillRect(-1, -1, 2 + a[2] * 10, 1.5 + a[3] * 3); }),
  gravel: (n, s) => scatterShapes(tileNoiseTex(n, s, () => [120, 112, 100]), s, 2200,
    (x, a) => { const l = 140 + a[0] * 90; x.fillStyle = `rgb(${l},${l * 0.96},${l * 0.9})`; x.beginPath(); x.ellipse(0, 0, 1.5 + a[1] * 3, 1.2 + a[2] * 2.5, a[3] * 3, 0, 7); x.fill(); x.strokeStyle = 'rgba(40,35,30,0.5)'; x.lineWidth = 0.7; x.stroke(); }),
  planks: (n, s) => { // oak floor boards, staggered joints, grain
    const c = tileNoiseTex(n, s, () => [0, 0, 0]), x = c.getContext('2d'), r = new RNG(s), rows = 6, bh = n / rows;
    for (let row = 0; row < rows; row++) {
      let px = -r.float(0, n);
      while (px < n) {
        const len = r.float(n * 0.5, n * 1.1), k = r.float(-1, 1), base = [168 + k * 14, 124 + k * 11, 82 + k * 8];
        for (const ox of [0, n]) {
          const X = px - ox; x.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`; x.fillRect(X, row * bh, len, bh);
          for (let g = 0; g < 26; g++) { const gy = row * bh + r.float(2, bh - 2); x.strokeStyle = `rgba(70,40,20,${r.float(0.05, 0.22)})`; x.lineWidth = r.float(0.4, 1.4);
            x.beginPath(); x.moveTo(X, gy); for (let k = 0; k <= 8; k++) x.lineTo(X + len * k / 8, gy + Math.sin(k * 0.9 + g) * r.float(0, 1.5)); x.stroke(); }
          x.fillStyle = 'rgba(40,22,10,0.7)'; x.fillRect(X, row * bh, 1.5, bh); x.fillRect(X, row * bh, len, 1.2);
        }
        px += len;
      }
    }
    return c;
  },
  stone: (n, s) => tileNoiseTex(n, s, (i, j) => { const v = fbm2(i / 20, j / 20, 5, s), cr = Math.abs(fbm2(i / 60, j / 60, 3, s + 5) - 0.5) < 0.02 ? 0.5 : 1; return mixc([110, 104, 96], [170, 164, 150], v).map((q) => q * cr); }),
  mud: (n, s) => scatterShapes(tileNoiseTex(n, s, (i, j) => { const v = fbm2(i / 35, j / 35, 5, s), w = fbm2(i / 90, j / 90, 3, s + 9); return mixc([38, 28, 20], [78, 60, 42], v).map((q) => q * (w > 0.55 ? 0.7 : 1)); }), s, 180,
    (x, a) => { x.rotate(a[0] * 6.28); x.strokeStyle = `rgba(25,18,12,${0.3 + a[1] * 0.3})`; x.lineWidth = 1 + a[2] * 2; x.beginPath(); x.moveTo(-8, 0); x.quadraticCurveTo(0, a[3] * 6 - 3, 8 + a[1] * 6, 0); x.stroke(); }),
  needles: (n, s) => scatterShapes(tileNoiseTex(n, s, (i, j) => mixc([52, 36, 22], [92, 66, 38], fbm2(i / 25, j / 25, 4, s))), s, 3200,
    (x, a) => { x.rotate(a[0] * 6.28); const l = 0.8 + a[1] * 0.5; x.strokeStyle = `rgba(${150 * l},${100 * l},${50 * l},0.9)`; x.lineWidth = 0.8; x.beginPath(); x.moveTo(-4 - a[2] * 4, 0); x.lineTo(4 + a[2] * 4, a[3] - 0.5); x.stroke(); }),
  snow: (n, s) => scatterShapes(tileNoiseTex(n, s, (i, j) => mixc([205, 212, 225], [245, 248, 252], fbm2(i / 40, j / 40, 4, s))), s, 400,
    (x, a) => { x.fillStyle = `rgba(255,255,255,${0.3 + a[0] * 0.4})`; x.beginPath(); x.arc(0, 0, 0.6 + a[1] * 1.2, 0, 7); x.fill(); }),
  sand: (n, s) => tileNoiseTex(n, s, (i, j) => mixc([170, 146, 108], [214, 192, 150], fbm2(i / 30, j / 30, 5, s) * 0.7 + fbm2(i / 2, j / 2, 1, s + 2) * 0.3)),
  pavers: (n, s) => { const c = tileNoiseTex(n, s, () => [90, 86, 80]), x = c.getContext('2d'), r = new RNG(s), k = 8, w = n / k;
    for (let j = 0; j < k * 2; j++) for (let i = -1; i < k; i++) { const ox = (j % 2) * w / 2, l = r.float(-1, 1) * 12; x.fillStyle = `rgb(${150 + l},${140 + l},${128 + l})`; x.fillRect(i * w + ox + 1.5, j * w / 2 + 1.5, w - 3, w / 2 - 3); }
    return c; },
};
GROUND.soil = GROUND.dirt; GROUND.grass = GROUND.lawn; GROUND.leafLitter = GROUND.litter;
export const GROUND_LAYERS = Object.keys(GROUND);

const ROUGH = { mud: 0.45, snow: 0.7, stone: 0.8, pavers: 0.85, planks: 0.6 };
/**
 * Seamless PBR terrain texture set for any GROUND layer: { map, normalMap, roughnessMap, material(opts) }.
 * The normal map is derived from luminance (Sobel); roughness from inverted luminance (wet/dark = glossier for mud).
 *   const t = createTerrainTextures('mud', { repeat: 6 }); floor.material = t.material();
 * Layers: moss, lawn/grass, dirt/soil, litter/leafLitter, mulch, gravel, planks, stone, mud, needles, snow, sand, pavers
 */
export function createTerrainTextures(name, { size = 512, seed = 4, repeat = 4, strength = 2.0 } = {}) {
  if (!GROUND[name]) throw new Error(`Unknown terrain "${name}". Available: ${GROUND_LAYERS.join(', ')}`);
  const c = GROUND[name](size, seed), N = c.width, src = c.getContext('2d').getImageData(0, 0, N, N).data;
  const lum = new Float32Array(N * N); for (let i = 0; i < N * N; i++) lum[i] = (src[i * 4] * 0.3 + src[i * 4 + 1] * 0.59 + src[i * 4 + 2] * 0.11) / 255;
  const nd = new Uint8Array(N * N * 4), rd = new Uint8Array(N * N * 4), L = (x, y) => lum[((y + N) % N) * N + ((x + N) % N)];
  const base = ROUGH[name] ?? 0.95;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (L(x + 1, y - 1) + 2 * L(x + 1, y) + L(x + 1, y + 1)) - (L(x - 1, y - 1) + 2 * L(x - 1, y) + L(x - 1, y + 1));
    const dy = (L(x - 1, y + 1) + 2 * L(x, y + 1) + L(x + 1, y + 1)) - (L(x - 1, y - 1) + 2 * L(x, y - 1) + L(x + 1, y - 1));
    const v = new THREE.Vector3(-dx * strength, -dy * strength, 1).normalize(), i = (y * N + x) * 4;
    nd[i] = (v.x * 0.5 + 0.5) * 255; nd[i + 1] = (v.y * 0.5 + 0.5) * 255; nd[i + 2] = (v.z * 0.5 + 0.5) * 255; nd[i + 3] = 255;
    const rr = clamp01(base + (0.5 - L(x, y)) * (name === 'mud' ? 0.8 : 0.2)) * 255; rd[i] = rd[i + 1] = rd[i + 2] = rr; rd[i + 3] = 255;
  }
  const mk = (data, srgb) => { const t = new THREE.DataTexture(data, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(repeat, repeat); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const normalMap = mk(nd, false), roughnessMap = mk(rd, false);
  return { map, normalMap, roughnessMap, canvas: c, material: (o = {}) => new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap, roughness: 1, metalness: 0, ...o }) };
}

function groundTexture(name, seed) {
  const t = new THREE.CanvasTexture(GROUND[name](512, seed));
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/**
 * Displacement-mapped terrain with 3-layer texture splatting.
 * heightFn(x,z)->y, splatFn(x,z,y,slope)->[a,b,c] weights, layers: names from GROUND_LAYERS.
 * Returns { mesh, heightAt(x,z), normalAt(x,z) }.
 */
export function createGround({ size = 80, segments = 200, heightFn = () => 0, splatFn = null, layers = ['moss', 'dirt', 'litter'], tile = 4, seed = 4, splatMap = null } = {}) {
  // splatMap: { bounds: {x:[a,b], z:[c,d]}, resolution: 1024 } bakes splatFn into a texture over that area
  // => crisp, organic bed/path edges independent of mesh resolution (vertex weights are used outside it).
  let mapTex = null;
  if (splatMap && splatFn) {
    const R = splatMap.resolution ?? 1024, B = splatMap.bounds, data = new Uint8Array(R * R * 4);
    for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) {
      const x = B.x[0] + (i + 0.5) / R * (B.x[1] - B.x[0]), z = B.z[0] + (j + 0.5) / R * (B.z[1] - B.z[0]);
      const w = splatFn(x, z, heightFn(x, z), 0), k = (j * R + i) * 4;
      data[k] = clamp01(w[0]) * 255; data[k + 1] = clamp01(w[1]) * 255; data[k + 2] = clamp01(w[2]) * 255; data[k + 3] = 255;
    }
    mapTex = new THREE.DataTexture(data, R, R); mapTex.magFilter = mapTex.minFilter = THREE.LinearFilter; mapTex.needsUpdate = true;
    mapTex.userData.bounds = new THREE.Vector4(B.x[0], B.z[0], B.x[1] - B.x[0], B.z[1] - B.z[0]);
  }
  const geo = new THREE.PlaneGeometry(size, size, segments, segments).rotateX(-Math.PI / 2);
  const p = geo.attributes.position, splat = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) p.setY(i, heightFn(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i), slope = 1 - n.getY(i);
    const w = splatFn ? splatFn(x, z, y, slope) : [clamp01(1 - slope * 4) * fbm2(x * 0.08, z * 0.08, 3, seed) * 1.6, clamp01(slope * 4) + 0.15, clamp01(fbm2(x * 0.05 + 9, z * 0.05, 3, seed) * 1.8 - 0.6)];
    splat[i * 3] = w[0]; splat[i * 3 + 1] = w[1]; splat[i * 3 + 2] = w[2];
  }
  geo.setAttribute('splat', new THREE.BufferAttribute(splat, 3));
  const tex = layers.map((l, i) => groundTexture(l, seed + i));
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, color: 0xffffff });
  mat.onBeforeCompile = (s) => {
    s.uniforms.tA = { value: tex[0] }; s.uniforms.tB = { value: tex[1] }; s.uniforms.tC = { value: tex[2] }; s.uniforms.uTile = { value: tile };
    s.uniforms.tSplat = { value: mapTex }; s.uniforms.uSplatB = { value: mapTex ? mapTex.userData.bounds : new THREE.Vector4(0, 0, -1, -1) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 splat; varying vec3 vSplat; varying vec2 vWXZ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSplat = splat; vWXZ = (modelMatrix * vec4(transformed, 1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tA, tB, tC, tSplat; uniform vec4 uSplatB; uniform float uTile; varying vec3 vSplat; varying vec2 vWXZ;')
      .replace('#include <map_fragment>', `
        vec2 wuv = vWXZ / uTile;
        vec4 ta = texture2D(tA, wuv), tb = texture2D(tB, wuv * 0.83 + 0.31), tc = texture2D(tC, wuv * 1.17 + 0.67);
        // height-based blend: brighter (higher) texels win at transitions -> crisp natural borders
        vec3 sw = vSplat;
        vec2 suv = (vWXZ - uSplatB.xy) / uSplatB.zw;
        if (uSplatB.z > 0.0 && all(greaterThanEqual(suv, vec2(0.0))) && all(lessThanEqual(suv, vec2(1.0)))) sw = texture2D(tSplat, suv).rgb;
        vec3 w = sw * vec3(1.0 + dot(ta.rgb, vec3(.33)), 1.0 + dot(tb.rgb, vec3(.33)), 1.0 + dot(tc.rgb, vec3(.33)));
        w = pow(max(w, 1e-4), vec3(4.0)); w /= dot(w, vec3(1.0));
        diffuseColor.rgb *= ta.rgb * w.x + tb.rgb * w.y + tc.rgb * w.z;`);
  };
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; mesh.name = 'ground';
  const e = 0.05;
  const normalAt = (x, z) => new THREE.Vector3(heightFn(x - e, z) - heightFn(x + e, z), 2 * e, heightFn(x, z - e) - heightFn(x, z + e)).normalize();
  return { mesh, heightAt: heightFn, normalAt, textures: tex };
}
