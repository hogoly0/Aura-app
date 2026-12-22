import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/addons/OrbitControls.js';
import * as planModule from './house/plan.js';
import { assemble } from './engine/assemble.js';
import { Bike } from './engine/bicycle.js';
import { validate, buildWalkGrid } from './engine/validate.js';
import { buildLawnMask } from './engine/grass.js';
import { growFoliage, makeRakedGravel } from './engine/foliage.js';
import { openingRect } from './engine/structure.js';
import { PartBuilder, SURF, SURF_UNIFORMS, loadSurfaceTextures } from './engine/parts.js';
import { EffectComposer } from '../vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from '../vendor/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from '../vendor/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from '../vendor/jsm/postprocessing/ShaderPass.js';
import { Reflector } from '../vendor/addons/Reflector.js';
import { RectAreaLightUniformsLib } from '../vendor/addons/RectAreaLightUniformsLib.js';

// Fireflies: a chrome / glass highlight can evaluate to Infinity (GGX at roughness ~0). On screen that is one white
// pixel, but in a room probe one such texel spreads through the PMREM blur and whites out the whole room.
THREE.ShaderChunk.opaque_fragment = 'outgoingLight = clamp(outgoingLight, vec3(0.0), vec3(24.0));\n' + THREE.ShaderChunk.opaque_fragment;

const app = document.getElementById('app');
// phones / tablets: touch controls, lighter rendering (no AO pass, smaller shadow map, lower pixel ratio)
const TOUCH = matchMedia('(pointer: coarse)').matches;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, TOUCH ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
app.appendChild(renderer.domElement);
const Q = new URLSearchParams(location.search);
const AO = Q.has('ao') || (!Q.has('noao') && !TOUCH);
// PBR texture arrays (albedo / normal / ORM) – the page still works with flat colours if they fail
if (!Q.has('notex')) await loadSurfaceTextures(renderer).catch((e) => console.warn('textures not loaded', e));

const scene = new THREE.Scene();
// ---------------------------------------------------------------- sky dome + sky light ("cheap GI")
// A gradient sky with a sun is drawn as the backdrop AND pre-filtered into the environment map, so
// every surface gets blue light from above, green bounce from the lawn below and a warm sun glint.
// three times of day; each has its own sky, sun direction, baked environment and colour grade
const SUN_DIR = new THREE.Vector3(0.45, 0.78, 0.43).normalize();
const SKY_DAY = { top: '#4a8fdc', horizon: '#cfe4f4', ground: '#5d7a45', sun: '#fff1d6', sunK: 1, dir: SUN_DIR,
  cloud: { lit: '#ffffff', shade: '#8f9fb5', cover: 0.5, alpha: 0.97 } };
const SKY_GOLD = { top: '#35548f', horizon: '#ffae74', ground: '#5b5230', sun: '#ffc072', sunK: 2.2, dir: new THREE.Vector3(-0.8, 0.15, 0.58).normalize(),
  cloud: { lit: '#ffc48a', shade: '#6b5a78', cover: 0.53, alpha: 0.95 } };
const SKY_NIGHT = { top: '#070b1c', horizon: '#1c2a4a', ground: '#0c120c', sun: '#9fb3ff', sunK: 0.15, dir: SUN_DIR,
  cloud: { lit: '#2a3550', shade: '#0b1020', cover: 0.5, alpha: 0.8 } };
// Real clouds: a cumulus layer at ~1.5 km, projected onto the sky dome. Shape = domain-warped fbm
// with a coverage threshold; light = density marched 4 steps toward the sun (self-shadowed bellies,
// bright tops) + forward scattering (silver lining round the sun); thin toward the horizon.
const CLOUD_GLSL = /* glsl */ `
float cHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float cNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(cHash(i), cHash(i + vec2(1, 0)), f.x), mix(cHash(i + vec2(0, 1)), cHash(i + 1.0), f.x), f.y); }
float cFbm(vec2 p) { float v = 0.0, a = 0.5; mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 6; i++) { v += a * cNoise(p); p = r * p * 2.03 + 11.7; a *= 0.5; } return v; }
float cloudRaw(vec2 uv) {                                   // 0 = clear sky, >0 = inside a cloud
  vec2 w = vec2(cFbm(uv * 0.35 + uCloudT * 0.02), cFbm(uv * 0.35 + 7.3));
  float n = cFbm(uv * 0.55 + w * 0.6 + vec2(uCloudT * 0.05, 0.0));            // big billows
  n -= (1.0 - cFbm(uv * 3.1 + 4.1)) * 0.07;                                       // eroded, cauliflower edges
  return n - uCover;
}
float cloudDens(vec2 uv) { return smoothstep(0.0, 0.07, cloudRaw(uv)); }
`;
function makeSky(c) {
  const u = { top: { value: new THREE.Color(c.top) }, horizon: { value: new THREE.Color(c.horizon) }, ground: { value: new THREE.Color(c.ground) },
    sunCol: { value: new THREE.Color(c.sun) }, sunK: { value: c.sunK }, sunDir: { value: c.dir.clone() },
    cLit: { value: new THREE.Color(c.cloud.lit) }, cShade: { value: new THREE.Color(c.cloud.shade) }, uCover: { value: c.cloud.cover },
    cAlpha: { value: c.cloud.alpha }, uCloudT: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 top, horizon, ground, sunCol, sunDir, cLit, cShade; uniform float sunK, uCover, cAlpha, uCloudT; varying vec3 vDir;
      ${CLOUD_GLSL}
      void main(){ vec3 d = normalize(vDir); float h = d.y;
        vec3 c = h > 0.0 ? mix(horizon, top, pow(h, 0.5)) : mix(horizon, ground, pow(min(-h * 4.0, 1.0), 0.5));
        float hz = max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(sunDir.x, 0.0, sunDir.z))), 0.0);
        c += sunCol * sunK * 0.18 * pow(hz, 4.0) * exp(-abs(h) * 5.0);   // warm band on the horizon under the sun
        float s = max(dot(d, sunDir), 0.0);
        vec3 sunC = sunCol * sunK * (pow(s, 900.0) * 30.0 + pow(s, 12.0) * 0.35);
        if (h > 0.015) {
          vec2 uv = d.xz / (h + 0.08) * 1.2;                         // flat layer seen from below
          float raw = cloudRaw(uv), den = smoothstep(0.0, 0.07, raw);
          if (den > 0.002) {
            float thick = smoothstep(0.02, 0.26, raw);                    // seen from below: thick = grey belly
            vec2 st = normalize(sunDir.xz + 1e-4) * 0.12; float od = 0.0;
            for (int i = 1; i <= 4; i++) od += max(cloudRaw(uv + st * float(i)), 0.0);
            float light = exp(-od * 2.2);                                 // shadowed by the cloud toward the sun
            vec3 cc = mix(cLit, cShade, clamp(thick * 0.75 + (1.0 - light) * 0.45, 0.0, 1.0));
            cc += sunCol * sunK * pow(s, 6.0) * 1.2 * (1.0 - thick);      // silver lining toward the sun
            cc = mix(cc, horizon, pow(1.0 - h, 8.0) * 0.7);               // aerial perspective
            float a = den * cAlpha * smoothstep(0.015, 0.16, h);
            c = mix(c, cc, a); sunC *= 1.0 - a;
          }
        }
        c += sunC;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), m);
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  return mesh;
}
// the sky is baked into a cube texture used as scene.background (not a mesh: post-AO would shade it)
const sky = makeSky(SKY_DAY), skyScene = new THREE.Scene(); skyScene.add(sky);
const skyRT = new THREE.WebGLCubeRenderTarget(TOUCH ? 256 : 512, { type: THREE.HalfFloatType });
const skyCam = new THREE.CubeCamera(0.1, 400, skyRT);
const bakeSky = () => skyCam.update(renderer, skyScene);
bakeSky();
const pmrem = new THREE.PMREMGenerator(renderer);
const envOf = (c) => { const sc = new THREE.Scene(); sc.add(makeSky(c)); return pmrem.fromScene(sc, 0, 0.1, 400).texture; };
const ENV_DAY = envOf(SKY_DAY), ENV_GOLD = envOf(SKY_GOLD), ENV_NIGHT = envOf(SKY_NIGHT);
scene.environment = ENV_DAY;
scene.environmentIntensity = 0.6;
const SKY = new THREE.Color(SKY_DAY.horizon), NIGHT = new THREE.Color(SKY_NIGHT.horizon);
scene.background = skyRT.texture;
scene.fog = new THREE.Fog(SKY.clone(), 45, 140);

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.05, 300);

// ---------------------------------------------------------------- post: ground-truth AO (soft contact shadows
// under furniture and in wall corners – the single biggest "not cheap" upgrade for flat-shaded low-poly)
let composer = null, gtao = null;
{
  const pr = renderer.getPixelRatio();
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth * pr, innerHeight * pr, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
}
if (AO) {
  gtao = new GTAOPass(scene, camera, innerWidth, innerHeight);
  gtao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.5, thickness: 1.0, scale: 1.15, samples: 16 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
  gtao.blendIntensity = 0.9;
  composer.addPass(gtao);
}
composer.addPass(new OutputPass());
// ---------------------------------------------------------------- cinematic grade (display space, last pass)
// per time of day: tint, saturation, contrast, vignette, and a soft screen-space sun glow that fades
// out when the house / trees hide the sun (ray test every few frames).
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uSat: { value: 1.05 }, uContrast: { value: 1.04 },
    uVig: { value: 0.18 }, uSun: { value: new THREE.Vector2(0.5, 0.5) }, uSunK: { value: 0 }, uSunCol: { value: new THREE.Color('#ffd9a0') }, uAspect: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 uTint, uSunCol; uniform float uSat, uContrast, uVig, uSunK, uAspect; uniform vec2 uSun; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec2 d = vUv - uSun; d.x *= uAspect; float r = length(d);
      c += uSunCol * uSunK * (0.45 * exp(-r * r * 22.0) + 0.16 * exp(-r * 2.6));
      c *= uTint;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, uSat);
      c = (c - 0.5) * uContrast + 0.5;
      vec2 v = vUv - 0.5; c *= 1.0 - uVig * dot(v, v) * 2.4;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
});
composer.addPass(grade);

// ---------------------------------------------------------------- house
const model = assemble(planModule);
scene.add(model.root);
// fence panels and posts never move: bake them into one mesh per material (one draw call instead of ~90)
{
  const FIXED = new Set(['bambooFence', 'slatFence', 'gatePost']), byMat = new Map();
  model.root.updateMatrixWorld(true);
  for (const { it, obj } of model.items) {
    if (!FIXED.has(it.type)) continue;
    for (const m of obj.children) { if (!byMat.has(m.material)) byMat.set(m.material, []); byMat.get(m.material).push(m.geometry.clone().applyMatrix4(m.matrixWorld)); }
    obj.visible = false;
  }
  for (const [mat, parts] of byMat) {
    const g = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(parts[0].attributes)) {
      const n = parts.reduce((s, q) => s + q.attributes[name].array.length, 0), arr = new Float32Array(n);
      let k = 0; for (const q of parts) { arr.set(q.attributes[name].array, k); k += q.attributes[name].array.length; }
      g.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize));
    }
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.name = 'fences'; scene.add(m);
  }
}
// ---------------------------------------------------------------- living plants + lawn (foliage kit, see engine/foliage.js)
let foliage = null;
if (!Q.has('nofoliage')) {
  const G = planModule.GROUND_Y, box = [-30, -35, 45, 35];
  const rects = [
    ...planModule.site.map((x) => x.rect),
    ...(model.garden?.pool ? [model.garden.pool.deck] : []),
    ...planModule.plan.roof.rects.map(([a, b, c, d]) => [a + 0.2, b + 0.2, c - 0.2, d - 0.2]), // house (not the eaves)
  ];
  // hedges, beds, stones, planters... (trees only by their trunk: the lawn grows under the crown)
  const polys = [...model.items.filter((i) => i.exterior && Math.abs(i.y - G) < 0.05).map((i) => i.poly), ...model.zen.polys];
  const lawn = { tex: buildLawnMask({ rects, polys, box }), box };
  foliage = growFoliage([...model.items, ...model.zen.bedItems], { touch: TOUCH, lawn, lawnArea: [-13, -17, 24, 19.2], groundY: G, grass: !Q.has('nograss') });
  scene.add(foliage.root);
}
// Japanese side gardens: raked gravel on the zen path ribbons (engine/zen.js builds the geometry)
if (model.zen.gravelMeshes.length) {
  const raked = makeRakedGravel({ touch: TOUCH });
  for (const m of model.zen.gravelMeshes) { m.material.dispose(); m.material = raked; }
}
// ---------------------------------------------------------------- real mirrors
// A Reflector (planar reflection: the scene rendered again from the mirrored camera) on every mirror
// prop. Optimised: a mirror only renders while you stand within 5 m IN FRONT of it (walk / exterior);
// otherwise it is hidden and the pale glass panel of the prop shows.
const mirrors = [];
if (!Q.has('nomirror')) {
  model.root.updateMatrixWorld(true);
  for (const it of model.items) {
    const M = it.spec.mirror;
    if (!M) continue;
    const w = M.r ? M.r * 2 : M.w, h = M.r ? M.r * 2 : M.h, res = TOUCH ? 384 : 768;
    const ref = new Reflector(M.r ? new THREE.CircleGeometry(M.r, 24) : new THREE.PlaneGeometry(w, h), {
      textureWidth: Math.round(res * Math.min(1, w / h)), textureHeight: Math.round(res * Math.min(1, h / w)),
      color: 0xd9dde0, clipBias: 0.003, multisample: TOUCH ? 0 : 4 });
    ref.position.set(0, M.cy, M.z + 0.0015);
    ref.visible = false;
    ref.applyMatrix4(it.obj.matrixWorld); // placed in the scene, not inside the prop (keeps the prop's validated bounds)
    scene.add(ref);
    ref.updateMatrixWorld(true);
    ref.userData.p = new THREE.Vector3().setFromMatrixPosition(ref.matrixWorld);
    ref.userData.n = new THREE.Vector3(0, 0, 1).transformDirection(ref.matrixWorld);
    mirrors.push(ref);
  }
}
const _mv = new THREE.Vector3();
function updateMirrors() {
  for (const m of mirrors) {
    _mv.subVectors(camera.position, m.userData.p);
    m.visible = mode !== 'dollhouse' && _mv.length() < 5 && _mv.dot(m.userData.n) > 0.05;
  }
}

// AO + alpha-tested foliage: GTAO draws its depth/normal G-buffer with ONE override material, which
// would turn every leaf card into a solid square (grey halos round the crowns). So leaves are hidden in
// that pass and drawn into the same buffer by a tiny normal shader that applies the leaf alpha mask.
// REFLECTION PROBES + interior GI: each room gets a cube capture of ITSELF (lit as it is now), PMREM-filtered
// and used as scene.environment while you stand in it -> walls/floor bounce their warm colour onto everything
// (diffuse irradiance) and chrome, glass and glossy surfaces reflect the actual room (specular), not the sky.
// Baked lazily the first time you enter a room, and again after a time-of-day change.
const probeRT = new THREE.WebGLCubeRenderTarget(TOUCH ? 64 : 128, { type: THREE.HalfFloatType });
const probeCam = new THREE.CubeCamera(0.05, 40, probeRT);
const probes = new Map();
function clearProbes() { // (time of day changed)
  for (const rt of probes.values()) rt.dispose(); probes.clear(); envState.snap = true; }
function probeFor(room) {
  if (probes.has(room.id)) return probes.get(room.id).texture;
  const big = room.rects.reduce((a, b) => ((b[2] - b[0]) * (b[3] - b[1]) > (a[2] - a[0]) * (a[3] - a[1]) ? b : a));
  probeCam.position.set((big[0] + big[2]) / 2, 1.35, (big[1] + big[3]) / 2);
  const env = scene.environment, envI = scene.environmentIntensity, mv = mirrors.map((m) => m.visible);
  scene.environment = TOD[tod].env0; scene.environmentIntensity = TOD[tod].envIn;
  mirrors.forEach((m) => (m.visible = false));
  probeCam.update(renderer, scene);
  mirrors.forEach((m, i) => (m.visible = mv[i]));
  scene.environment = env; scene.environmentIntensity = envI;
  const rt = pmrem.fromCubemap(probeRT.texture);
  probes.set(room.id, rt);
  return rt.texture;
}
// NO LIGHT JUMPS. scene.environment is ONE cube (envMix) that eases towards the light of the place you are in:
//  * in an open doorway the target is a mix of both sides by your position (50 / 50 on the threshold);
//  * inside a wall's thickness (a closed or odd opening) the last target is kept, never the outdoor light;
//  * everything else (open-plan borders, a door swinging open) eases in time, ~0.7 s.
// The mix is alpha-blended into the same render target, mip by mip, so no material is ever recompiled.
const envMix = pmrem.fromScene(skyScene, 0, 0.1, 400);
const mixBox = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 5), new THREE.ShaderMaterial({
  uniforms: { envMap: { value: null }, lod: { value: 0 }, gain: { value: 1 }, k: { value: 1 } },
  vertexShader: THREE.ShaderChunk.cube_vert,
  fragmentShader: 'varying vec3 vWorldDirection; uniform samplerCube envMap; uniform float lod, gain, k; void main(){ gl_FragColor = vec4(textureLod(envMap, vWorldDirection, lod).rgb * gain, k); }',
  side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
const mixCam = new THREE.CubeCamera(1, 10, envMix);
function blendEnv(texture, gain, k) { // envMix = mix(envMix, texture * gain, k)
  const u = mixBox.material.uniforms, ac = renderer.autoClear;
  u.envMap.value = texture; u.gain.value = gain; u.k.value = k; renderer.autoClear = false;
  for (let lod = 0; lod < envMix.texture.mipmaps.length; lod++) {
    u.lod.value = lod; mixCam.activeMipmapLevel = lod; envMix.viewport.set(0, 0, envMix.width >> lod, envMix.width >> lod);
    mixCam.update(renderer, mixBox);
  }
  envMix.viewport.set(0, 0, envMix.width, envMix.width); renderer.autoClear = ac;
}
const doorways = model.plan.openings.filter((o) => o.type !== 'window').map((o) => ({ o, d: model.interactive.find((x) => x.id === o.id) }));
const roomAt = (x, z) => model.plan.rooms.find((r) => r.rects.some((rc) => inR(rc, x, z))) || null;
/** light sources around a point: [[room or null = outdoors, weight], ...]; null = keep the last ones */
function lightAt(x, z) {
  for (const { o, d } of doorways) {
    if (d && d.state.open < 0.5) continue;
    const a = o.axis === 'x' ? x : z, n = (o.axis === 'x' ? z : x) - o.c, R = 0.75, q = o.t / 2 + 0.12;
    if (a < o.a0 - 0.05 || a > o.a1 + 0.05 || Math.abs(n) > R) continue;
    const side = (s) => (o.axis === 'x' ? roomAt(a, o.c + s * q) : roomAt(o.c + s * q, a)), m = THREE.MathUtils.smoothstep(n, -R, R);
    return [[side(-1), 1 - m], [side(1), m]];
  }
  const r = roomAt(x, z);
  if (!r && model.plan.walls.some((w) => inR(w.rect, x, z))) return null;
  return [[r, 1]];
}
const envState = { target: null, settle: 0, snap: true, last: new THREE.Vector3(1e9, 0, 0), weights: '', idle: 0 };
function updateProbe(raw) {
  const p = camera.position, T = TOD[tod], S = envState;
  if (Q.has('noprobe')) { scene.environment = T.env0; scene.environmentIntensity = mode === 'walk' ? T.envIn : T.env; return; }
  if (mode === 'walk') {
    if (p.distanceTo(S.last) > 1.5) S.snap = true; // teleport (room menu, scripted camera)
    S.last.copy(p);
    S.target = lightAt(p.x, p.z) || S.target || [[null, 1]];
  } else { if (S.mode !== mode) S.snap = true; S.target = [[null, 1]]; S.last.set(1e9, 0, 0); }
  S.mode = mode;
  const key = S.target.map(([r, w]) => `${r?.id ?? 'out'}:${w.toFixed(3)}`).join('|');
  if (key !== S.weights || S.snap) { S.weights = key; S.settle = 2.5; }
  scene.environment = envMix.texture; scene.environmentIntensity = 1;
  if (S.settle > 0) {
    const k = S.snap ? 1 : 1 - Math.exp(-Math.min(raw, 0.1) * 5);
    const src = S.target.filter(([, w]) => w > 1e-3).map(([r, w]) => (r ? [probeFor(r), T.probeK, w] : [T.env0, mode === 'walk' ? T.envIn : T.env, w]));
    // two sources, blended one after the other: the effective weights come out as k * w
    if (src.length === 2) { const kb = k * src[1][2], ka = k * src[0][2] / (1 - kb || 1); blendEnv(src[0][0], src[0][1], ka); blendEnv(src[1][0], src[1][1], kb); }
    else blendEnv(src[0][0], src[0][1], k);
    S.settle -= raw; S.snap = false;
  } else if (mode === 'walk' && !Q.has('still') && (S.idle += raw) > 0.5) { // bake the room behind a nearby doorway ahead, so entering it never waits
    S.idle = 0;
    for (const { o } of doorways) {
      const cx = o.axis === 'x' ? (o.a0 + o.a1) / 2 : o.c, cz = o.axis === 'x' ? o.c : (o.a0 + o.a1) / 2, q = o.t / 2 + 0.12;
      if (Math.hypot(cx - p.x, cz - p.z) > 3) continue;
      const r = [-q, q].map((e) => (o.axis === 'x' ? roomAt(cx, cz + e) : roomAt(cx + e, cz))).find((x) => x && !probes.has(x.id));
      if (r) { probeFor(r); break; }
    }
  }
}
const aoHidden = []; // meshes kept out of GTAO's G-buffer pass (see below)
if (gtao) {
  const leafMeshes = [];
  model.root.updateMatrixWorld(true);
  model.root.traverse((o) => { if (o.isMesh && o.userData.layer === 'leaf') leafMeshes.push(o); });
  const sheers = []; model.root.traverse((o) => { if (o.isMesh && o.userData.layer === 'sheer') sheers.push(o); });
  aoHidden.push(...leafMeshes, ...sheers, ...(foliage ? foliage.leafMeshes : []), ...mirrors); // kit leaves + grass sway in their vertex shader: keep them out of the G-buffer
  const leafNormalMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: model.materials.leaf.map }, alphaTest: { value: model.materials.leaf.alphaTest } },
    side: THREE.DoubleSide, blending: THREE.NoBlending,
    vertexShader: 'varying vec2 vUv; varying vec3 vN; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform float alphaTest; varying vec2 vUv; varying vec3 vN; void main(){ if (texture2D(map, vUv).a < alphaTest) discard; vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); gl_FragColor = vec4(n * 0.5 + 0.5, 1.0); }',
  });
  const leafScene = new THREE.Scene();
  for (const m of leafMeshes) { const p = new THREE.Mesh(m.geometry, leafNormalMat); p.matrixAutoUpdate = false; p.matrix.copy(m.matrixWorld); leafScene.add(p); }
  const orig = gtao._renderOverride.bind(gtao);
  gtao._renderOverride = (r, mat, rt, cc, ca) => {
    if (mat !== gtao.normalMaterial) return orig(r, mat, rt, cc, ca);
    const vis = aoHidden.map((m) => m.visible);
    aoHidden.forEach((m) => (m.visible = false));
    orig(r, mat, rt, cc, ca);
    aoHidden.forEach((m, i) => (m.visible = vis[i]));
    const ac = r.autoClear; r.autoClear = false;
    r.setRenderTarget(rt); r.render(leafScene, camera);
    r.autoClear = ac;
  };
}
const { structure } = model;
const CENTER = new THREE.Vector3(8.1, 0, 4.5);

// ground (with the pool cut-out) comes from assemble(): model.ground; clouds live in the sky shader

// ---------------------------------------------------------------- lights
const hemi = new THREE.HemisphereLight('#eef5ff', '#d8cbb4', 1.5);
const amb = new THREE.AmbientLight('#fff6ea', 0.35);
scene.add(hemi, amb);
const sun = new THREE.DirectionalLight('#fff4e0', 2.5);
const SHADOW_C = new THREE.Vector3(6.0, 0, -0.5);
sun.position.copy(SHADOW_C).addScaledVector(SUN_DIR, 60); // same direction as the sun disc in the sky
sun.target.position.copy(SHADOW_C);
sun.castShadow = true;
sun.shadow.mapSize.set(TOUCH ? 2048 : 4096, TOUCH ? 2048 : 4096);
// shadow frustum covers the whole plot (x -11..23, z -15..16)
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 130 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
// soft shadows: PCF with a Vogel-disk kernel (radius in texels) – contact-hard, softer further away
sun.shadow.radius = TOUCH ? 3 : 4.5; // penumbra: wide soft PCF kernel; contact shadows (below) keep the base of furniture grounded
scene.add(sun, sun.target);
// warm room lights at every ceiling lamp / pendant
const roomLights = [];
for (const it of model.items) {
  if (!['ceilingLamp', 'pendant', 'wallLamp'].includes(it.it.type)) continue;
  const l = new THREE.PointLight('#ffd9a0', 0, 7, 1.6);
  l.position.set(it.x, it.it.type === 'pendant' ? it.y0 - 0.05 : it.it.type === 'wallLamp' ? 2.0 : 2.45, it.z);
  scene.add(l); roomLights.push(l);
}
// paper-lantern cluster: one warm light in the middle of the lanterns
for (const it of model.items.filter((i) => i.it.type === 'paperLanterns')) {
  const c = it.spec.lights.reduce((a, [x, y, z]) => a.add(new THREE.Vector3(x, y, z)), new THREE.Vector3()).divideScalar(it.spec.lights.length);
  const l = new THREE.PointLight('#ffcf94', 0, 7, 1.6); l.position.copy(it.obj.localToWorld(c)); scene.add(l); roomLights.push(l);
}
// AREA LIGHTS (physically based rect lights, LTC): soft daylight "softboxes" in the living-room glazing
// and a warm cove wash grazing the fluted wall from its LED valance. Desktop only (cost per pixel).
const areaLights = [];
if (!TOUCH || Q.has('area')) {
  RectAreaLightUniformsLib.init();
  const win = (id, kind) => {
    const o = model.plan.openings.find((q) => q.id === id); if (!o) return;
    const L = new THREE.RectAreaLight('#ffffff', 0, o.a1 - o.a0, o.head - o.sill);
    const z = o.c + o.t / 2 + 0.02, x = (o.a0 + o.a1) / 2, y = (o.sill + o.head) / 2;
    L.position.set(x, y, z); L.lookAt(x, y, z + 5); scene.add(L); areaLights.push([L, kind]);
  };
  win('S-patio', 'window'); win('W-dining', 'window');
  const fl = model.byId['l-fluted'];
  if (fl) {
    const L = new THREE.RectAreaLight('#ffd3a0', 0, fl.spec.w - 0.1, 0.05);
    fl.obj.updateMatrixWorld(true);
    L.position.copy(fl.obj.localToWorld(new THREE.Vector3(0, fl.spec.h - 0.1, fl.spec.d / 2)));
    L.lookAt(fl.obj.localToWorld(new THREE.Vector3(0, 0.4, -fl.spec.d / 2 - 0.4)));
    scene.add(L); areaLights.push([L, 'cove']);
  }
}
// CONTACT SHADOWS: a soft rounded-rect shadow decal under every floor-standing piece of furniture (one
// draw call). They ground the furniture where the sun's shadow map is too coarse and AO is off (phones).
const contact = (() => {
  const outdoorOK = new Set(['patioTable', 'patioChair', 'lounger', 'outdoorSofa', 'outdoorArmchair', 'outdoorTable', 'outdoorKitchen', 'stonePlanter', 'topiary', 'planter', 'plant', 'umbrellaPole']);
  const rugs = model.items.filter((i) => i.spec.isRug);
  const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
  const pos = [], loc = [], half = [];
  for (const it of model.items) {
    const sp = it.spec;
    if (it.it.type === 'bicycle' || sp.isRug || sp.wallPanel || it.it.on || (sp.y0 || 0) > 0.05 || sp.h < 0.1 || it.it.type === 'sheerCurtain') continue;
    if (it.exterior && !outdoorOK.has(it.it.type)) continue;
    const [fw, fd] = sp.footprint || [sp.w, sp.d], m = 0.1;
    const y = Math.max(it.y, ...rugs.filter((r) => inPoly(r.poly, it.x, it.z)).map((r) => r.y1)) + 0.003;
    const c = Math.cos(it.rot), s2 = Math.sin(it.rot);
    const P = (lx, lz) => [it.x + lx * c + lz * s2, y, it.z - lx * s2 + lz * c];
    const hx = fw / 2 + m, hz = fd / 2 + m;
    for (const [lx, lz] of [[-hx, -hz], [-hx, hz], [hx, hz], [-hx, -hz], [hx, hz], [hx, -hz]]) {
      pos.push(...P(lx, lz)); loc.push(lx, lz); half.push(fw / 2, fd / 2, sp.round ? Math.min(fw, fd) / 2 : 0.06);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aLoc', new THREE.Float32BufferAttribute(loc, 2));
  g.setAttribute('aHalf', new THREE.Float32BufferAttribute(half, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, side: THREE.DoubleSide,
    uniforms: { uK: { value: 0.5 } },
    vertexShader: 'attribute vec2 aLoc; attribute vec3 aHalf; varying vec2 vL; varying vec3 vH; void main(){ vL = aLoc; vH = aHalf; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uK; varying vec2 vL; varying vec3 vH;
      void main(){ float r = min(vH.z, min(vH.x, vH.y)); vec2 q = abs(vL) - vH.xy + r;
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;          // signed distance to the footprint
        float a = uK * (1.0 - smoothstep(-0.06, 0.1, d)) * (0.6 + 0.4 * clamp(-d / 0.3, 0.0, 1.0));
        gl_FragColor = vec4(0.0, 0.0, 0.0, a); }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.userData.layer = 'decal'; mesh.renderOrder = 1; mesh.frustumCulled = false;
  scene.add(mesh); aoHidden.push(mesh); return mesh;
})();
// garden lights: warm glow under the pergola string lights, cool light inside the pool (night)
const gardenLights = [];
for (const it of model.items.filter((i) => i.it.type === 'pergolaRoof')) {
  const l = new THREE.PointLight('#ffcf8a', 0, 9, 1.6); l.position.set(it.x, it.y + 2.2, it.z); scene.add(l); gardenLights.push([l, 4.0]);
}
if (model.pool) {
  const [x0, z0, x1, z1] = model.garden.pool.water;
  for (const f of [0.25, 0.75]) { const l = new THREE.PointLight('#7fe0ff', 0, 7, 1.4); l.position.set(x0 + (x1 - x0) * f, model.pool.userData.wy - 0.6, (z0 + z1) / 2); scene.add(l); gardenLights.push([l, 5.0]); }
}

// pool caustics (surface shader) + night fireflies drifting over the garden beds and hedges
if (model.garden?.pool) {
  const [x0, z0, x1, z1] = model.garden.pool.water;
  SURF_UNIFORMS.uCaust.value.set(x0, z0, x1, z1);
  SURF_UNIFORMS.uWaterY.value = model.pool.userData.wy;
  SURF_UNIFORMS.uCaustK.value = 1.3;
}
const fireflies = (() => {
  const n = 70, base = new Float32Array(n * 3), rnd = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < n; i++) { base[i * 3] = rnd(-10, 21); base[i * 3 + 1] = rnd(-0.1, 1.8); base[i * 3 + 2] = rnd(-14.5, -1.5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: '#e8ff9a', size: 0.07, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  p.userData.base = base; p.visible = false; p.frustumCulled = false;
  scene.add(p); return p;
})();

// ---------------------------------------------------------------- labels
const labelsEl = document.getElementById('labels');
const labels = model.plan.rooms.map((r) => {
  const big = r.rects.reduce((a, b) => ((b[2] - b[0]) * (b[3] - b[1]) > (a[2] - a[0]) * (a[3] - a[1]) ? b : a));
  const el = document.createElement('div'); el.className = 'label'; el.textContent = r.name; labelsEl.appendChild(el);
  const area = r.rects.reduce((s, rc) => s + (rc[2] - rc[0]) * (rc[3] - rc[1]), 0);
  el.title = `${area.toFixed(1)} m²`;
  return { el, pos: new THREE.Vector3((big[0] + big[2]) / 2, 0.2, (big[1] + big[3]) / 2), room: r };
});
let showLabels = true;

// ---------------------------------------------------------------- controls
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true; orbit.maxPolarAngle = Math.PI * 0.47; orbit.minDistance = 3; orbit.maxDistance = 60;
let mode = 'dollhouse';
let night = false, tod = 'day';
const EYE = 1.6;
// walking surface height: floors 0, terrace / deck / lawn from the site data (eye follows smoothly)
const inR = (r, x, z) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3];
function groundAt(x, z) {
  if (model.plan.rooms.some((r) => r.rects.some((rc) => inR(rc, x, z))) || (model.plan.outdoorFloors || []).some((o) => inR(o.rect, x, z))) return 0;
  if (model.plan.walls.some((w) => inR(w.rect, x, z))) return 0; // doorway thresholds
  let h = planModule.GROUND_Y;
  for (const s of planModule.site) if (inR(s.rect, x, z)) h = Math.max(h, s.topN === undefined ? s.top : s.topN + (s.top - s.topN) * (z - s.rect[1]) / (s.rect[3] - s.rect[1]));
  if (model.garden?.pool && inR(model.garden.pool.deck, x, z)) h = Math.max(h, model.garden.pool.top);
  return h;
}
const walkGrid = buildWalkGrid(model, { radius: 0.22, skip: new Set(['bicycle']) });
// the street goes on past the grid: pavement, verge and road, minus the tree trunks
const STREET = [-50, 15.9, 66, 28.3], streetTrees = model.items.filter((i) => i.id.startsWith('s-tree'));
let bike = null; // set up under "interaction"

const ceilingFixtures = model.items.filter((i) => ['ceilingLamp', 'pendant', 'paperLanterns'].includes(i.it.type)).map((i) => i.obj);
function setRoof(v) { structure.roof.visible = v; ceilingFixtures.forEach((o) => (o.visible = v)); }
function applyLights() {
  const inside = mode === 'walk';
  const T = TOD[tod];
  roomLights.forEach((l) => (l.intensity = T.room ?? (inside ? 1.4 : 0)));
  hemi.intensity = T.hemi * (inside ? 1.05 : 1); // indoors the room probe supplies the bounce light
  areaLights.forEach(([l, kind]) => { const [col, k] = T.area[kind]; l.color.set(col); l.intensity = inside ? k : 0; });
  envState.snap = true; // re-pick the environment next frame
  gardenLights.forEach(([l, i], k) => (l.intensity = i * (k === 0 ? T.pergola : T.pool)));
}
function setMode(m, opts = {}) {
  if (bike?.riding) bike.dismount();
  mode = m;
  document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === m));
  document.getElementById('cross').style.display = m === 'walk' ? 'block' : 'none';
  joyEl.style.display = m === 'walk' && TOUCH ? 'block' : 'none';
  if (m === 'walk' && TOUCH) panel.classList.add('min');
  orbit.enabled = m !== 'walk';
  if (m === 'dollhouse') {
    setRoof(false);
    camera.position.set(CENTER.x + 9, 17, CENTER.z + 15); orbit.target.copy(CENTER);
  } else if (m === 'exterior') {
    setRoof(true);
    camera.position.set(9.6, 1.4, 24); orbit.target.set(8.6, 1.3, 4);
  } else if (m === 'walk') {
    setRoof(true);
    if (opts.room === 'garden') {
      camera.position.set(9.4, EYE + groundAt(9.4, -3.2), -3.2);
      camera.rotation.set(0, opts.yaw ?? 0, 0, 'YXZ');
      applyLights(); fitFov(); return;
    }
    const r = opts.room ? model.plan.rooms.find((x) => x.id === opts.room) : model.plan.rooms.find((x) => x.id === 'hallS');
    const p = spawnIn(r);
    camera.position.set(p.x, EYE + groundAt(p.x, p.z), p.z);
    camera.rotation.set(0, opts.yaw ?? 0, 0, 'YXZ');
  }
  applyLights();
  fitFov(); orbit.update();
}
// walking needs a wider view, most of all on a tall phone screen
function fitFov() { camera.fov = mode === 'walk' ? (camera.aspect < 1 ? 74 : 62) : 50; camera.updateProjectionMatrix(); }
function spawnIn(room) {
  // free walk-grid cell closest to the room's biggest-rect centre
  const big = room.rects.reduce((a, b) => ((b[2] - b[0]) * (b[3] - b[1]) > (a[2] - a[0]) * (a[3] - a[1]) ? b : a));
  const cx = (big[0] + big[2]) / 2, cz = (big[1] + big[3]) / 2;
  let best = null, bd = Infinity;
  for (let x = big[0]; x < big[2]; x += 0.05) for (let z = big[1]; z < big[3]; z += 0.05) {
    if (!canStand(x, z)) continue;
    const d = Math.hypot(x - cx, z - cz);
    if (d < bd) { bd = d; best = { x, z }; }
  }
  return best || { x: cx, z: cz };
}
function canStand(x, z) { return !bike?.blocks(x, z) && standable(x, z); }
function standable(x, z) {
  const { xs0, zs0, cell, NX, NZ, blocked, idx } = walkGrid;
  const i = Math.floor((x - xs0) / cell), j = Math.floor((z - zs0) / cell);
  if (i < 0 || j < 0 || i >= NX || j >= NZ) return inR(STREET, x, z) && streetTrees.every((t) => Math.hypot(t.x - x, t.z - z) > 0.4);
  if (blocked[idx(i, j)]) return false;
  // closed doors block their opening
  for (const d of model.interactive) {
    if (d.state.open > 0.85) continue;
    const r = openingRect(d.opening), pad = 0.22;
    if (x > r[0] - pad && x < r[2] + pad && z > r[1] - pad && z < r[3] + pad) {
      if (d.opening.axis === 'x' ? x > r[0] && x < r[2] : z > r[1] && z < r[3]) return false;
    }
  }
  return true;
}

// ---------------------------------------------------------------- interaction
const ray = new THREE.Raycaster();
// the bike in the garage can be ridden: E / tap gets on and off (engine/bicycle.js)
{
  const it = model.items.find((i) => i.it.type === 'bicycle');
  if (it) {
    it.obj.visible = false;
    bike = new Bike(it, model.materials, { canStand: standable, groundAt }); scene.add(bike.object);
    bike.object.traverse((o) => { o.userData.door = bike; });
    bike.toggle = () => { if (mode === 'walk' && !bike.riding) { bike.mount(); bike.eye(camera.position); camera.rotation.set(-0.24, bike.h - Math.PI / 2, 0, 'YXZ'); } };
  }
}
function getOff() { const p = bike.dismount(); camera.position.set(p.x, EYE + groundAt(p.x, p.z), p.z); const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ'); camera.rotation.set(0, e.y, 0, 'YXZ'); }
/** E, a tap or the hint button: a shut door in sight opens; on the bike anything else gets you off */
function act(ndc) { const d = pick(ndc); if (bike?.riding && !(d && d.state.target < 0.5)) getOff(); else d?.toggle(); }
function ride(raw, steps, dt) {
  const on = (...k) => k.some((c) => keys[c]), jm = Math.hypot(joy.x, joy.y) > 0.15;
  const input = { throttle: on('KeyW', 'ArrowUp') ? 1 : on('KeyS', 'ArrowDown') ? -1 : jm && Math.abs(joy.y) > 0.12 ? -joy.y : 0,
    turn: (on('KeyA', 'ArrowLeft') ? 1 : 0) - (on('KeyD', 'ArrowRight') ? 1 : 0) || (jm ? -joy.x : 0), sprint: on('ShiftLeft', 'ShiftRight') || (jm && -joy.y > 0.95) };
  let turned = 0; for (let k = 0; k < steps; k++) turned += bike.step(dt, input);
  const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ'); e.y += turned; // the view turns with the bike; look around freely
  if (look.id === null && Math.abs(bike.v) > 0.8) { // ... and drifts back to the road ahead
    const a = bike.h - Math.PI / 2 - e.y; e.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, raw * 1.5);
  }
  e.z = -bike.lean * 0.5 * Math.cos(e.y - bike.h + Math.PI / 2); camera.quaternion.setFromEuler(e); bike.eye(camera.position);
}
const pickables = model.interactive.map((d) => { d.object.traverse((o) => { o.userData.door = d; }); return d.object; });
function pick(ndc) {
  ray.setFromCamera(ndc, camera);
  ray.far = mode === 'walk' ? (bike?.riding ? 4.5 : 2.6) : 200;
  const hits = ray.intersectObjects([...pickables, ...(bike && mode === 'walk' && !bike.riding ? [bike.object] : []), structure.walls], true);
  if (!hits.length) return null;
  let o = hits[0].object;
  while (o && !o.userData.door) o = o.parent;
  return o ? o.userData.door : null;
}
const toNdc = (e) => { const r = renderer.domElement.getBoundingClientRect(); return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
renderer.domElement.addEventListener('click', (e) => { if (mode !== 'walk') pick(toNdc(e))?.toggle(); });
// walk mode look: drag anywhere (mouse or finger) turns the head; a tap without dragging opens the door under it
const look = { id: null, x: 0, y: 0, moved: 0 };
const cv = renderer.domElement;
cv.addEventListener('pointerdown', (e) => {
  if (mode !== 'walk' || look.id !== null) return;
  look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; look.moved = 0;
  try { cv.setPointerCapture(e.pointerId); } catch (_) { /* capture is optional */ }
});
cv.addEventListener('pointermove', (e) => {
  if (e.pointerId !== look.id) return;
  const dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY;
  look.moved += Math.abs(dx) + Math.abs(dy);
  const k = (TOUCH ? 0.0055 : 0.0038) * (50 / camera.fov);
  const eu = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
  eu.y -= dx * k; eu.x = Math.max(-1.35, Math.min(1.35, eu.x - dy * k)); eu.z = 0;
  camera.quaternion.setFromEuler(eu);
});
const endLook = (e) => {
  if (e.pointerId !== look.id) return;
  look.id = null;
  if (e.type === 'pointerup' && look.moved < 8) { const d = pick(toNdc(e)); if (d && !(bike?.riding && d.state.target > 0.5)) d.toggle(); }
};
cv.addEventListener('pointerup', endLook); cv.addEventListener('pointercancel', endLook);
// on-screen joystick (touch): its own pointer, so one thumb moves while the other looks
const joyEl = document.getElementById('joy'), knob = document.getElementById('knob');
const joy = { id: null, x: 0, y: 0 };
const joyMove = (e) => {
  const r = joyEl.getBoundingClientRect(), R = r.width / 2;
  let x = e.clientX - (r.left + R), y = e.clientY - (r.top + R);
  const l = Math.hypot(x, y), m = R * 0.62;
  if (l > m) { x *= m / l; y *= m / l; }
  knob.style.transform = `translate(${x}px, ${y}px)`;
  joy.x = x / m; joy.y = y / m;
};
joyEl.addEventListener('pointerdown', (e) => { joy.id = e.pointerId; try { joyEl.setPointerCapture(e.pointerId); } catch (_) { /* optional */ } joyMove(e); e.preventDefault(); });
joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) joyMove(e); });
const joyEnd = (e) => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; };
joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
const keys = {};
addEventListener('keydown', (e) => { keys[e.code] = true; if (e.code === 'KeyE' && !e.repeat && mode === 'walk') act(new THREE.Vector2(0, 0)); });
addEventListener('keyup', (e) => { keys[e.code] = false; });

// ---------------------------------------------------------------- UI
const panel = document.getElementById('panel'), tgl = document.getElementById('tgl');
const setMin = (v) => { panel.classList.toggle('min', v); tgl.textContent = v ? 'More' : 'Less'; };
tgl.addEventListener('click', () => setMin(!panel.classList.contains('min')));
if (TOUCH) {
  setMin(innerWidth < 700);
  document.getElementById('help').innerHTML = 'Pinch and drag to orbit; tap a door to open it. <b>Walk</b>: left thumb on the joystick moves, drag anywhere else to look, tap a door (or the button) to open it.';
}
document.getElementById('hint').addEventListener('click', () => act(new THREE.Vector2(0, 0)));
document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
let allOpen = false;
document.getElementById('doors').addEventListener('click', (e) => {
  allOpen = !allOpen; model.interactive.forEach((d) => (d.state.target = allOpen ? 1 : 0));
  e.target.textContent = allOpen ? 'Close all doors' : 'Open all doors';
});

const TOD = {
  day:    { sky: SKY_DAY, env0: ENV_DAY, fog: SKY, sun: 2.5, sunCol: '#fff4e0', amb: 0.35, hemi: 0.9, env: 0.6, envIn: 0.45, caust: 1.3, glow: 0.6, pergola: 0, pool: 0, probeK: 0.6,
            area: { window: ['#e4eeff', 1.2], cove: ['#ffd3a0', 0.6] },
            tint: [1, 1, 1], sat: 1.05, contrast: 1.04, vig: 0.18, glare: 0.12, nb: 0.02 },
  golden: { sky: SKY_GOLD, env0: ENV_GOLD, fog: new THREE.Color(SKY_GOLD.horizon), sun: 3.1, sunCol: '#ffa65a', amb: 0.16, hemi: 0.5, env: 0.55, envIn: 0.4, caust: 0.8, glow: 1.2, pergola: 0.5, pool: 0, room: 1.6, probeK: 0.65,
            area: { window: ['#ffc48a', 1.2], cove: ['#ffcf96', 2.0] },
            tint: [1.07, 0.99, 0.88], sat: 1.14, contrast: 1.08, vig: 0.3, glare: 0.55, nb: 0.045 },
  night:  { sky: SKY_NIGHT, env0: ENV_NIGHT, fog: NIGHT, sun: 0, sunCol: '#fff4e0', amb: 0.05, hemi: 0.18, env: 0.25, envIn: 0.25, caust: 0.25, glow: 1.6, pergola: 1, pool: 1, room: 3.2, probeK: 0.8,
            area: { window: ['#9fb3ff', 0.0], cove: ['#ffc98a', 4.0] },
            tint: [0.93, 0.97, 1.07], sat: 0.92, contrast: 1.05, vig: 0.34, glare: 0, nb: 0.02 },
};
function setTime(t) {
  tod = TOD[t] ? t : 'day'; night = tod === 'night';
  const T = TOD[tod], c = T.sky, u = sky.material.uniforms;
  document.querySelectorAll('[data-tod]').forEach((b) => b.classList.toggle('on', b.dataset.tod === tod));
  scene.fog.color.copy(T.fog);
  for (const k of ['top', 'horizon', 'ground']) u[k].value.set(c[k]);
  u.sunCol.value.set(c.sun); u.sunK.value = c.sunK; u.sunDir.value.copy(c.dir);
  u.cLit.value.set(c.cloud.lit); u.cShade.value.set(c.cloud.shade); u.uCover.value = c.cloud.cover; u.cAlpha.value = c.cloud.alpha; bakeSky();
  clearProbes();
  sun.position.copy(SHADOW_C).addScaledVector(c.dir, 60); sun.color.set(T.sunCol);
  sun.intensity = T.sun; sun.shadow.normalBias = T.nb; amb.intensity = T.amb;
  SURF_UNIFORMS.uCaustK.value = T.caust;
  fireflies.visible = night;
  model.materials.glow.emissiveIntensity = T.glow;
  const g = grade.uniforms;
  g.uTint.value.set(...T.tint); g.uSat.value = T.sat; g.uContrast.value = T.contrast; g.uVig.value = T.vig; g.uSunCol.value.set(c.sun);
  applyLights();
}
const setNight = (v) => setTime(v ? 'night' : 'day');
document.querySelectorAll('[data-tod]').forEach((b) => b.addEventListener('click', () => setTime(b.dataset.tod)));
document.getElementById('labelsBtn').addEventListener('click', (e) => { showLabels = !showLabels; e.target.classList.toggle('on', showLabels); });
const sel = document.getElementById('room');
model.plan.rooms.forEach((r) => { const o = document.createElement('option'); o.value = r.id; o.textContent = r.name; sel.appendChild(o); });
if (model.garden?.pool) { const o = document.createElement('option'); o.value = 'garden'; o.textContent = 'Back garden + pool'; sel.appendChild(o); }
sel.addEventListener('change', () => { if (sel.value) setMode('walk', { room: sel.value }); sel.value = ''; });

// ---------------------------------------------------------------- validation badge (after the first frames, so the house shows at once)
let res = null;
const st = document.getElementById('status');
setTimeout(() => {
  res = validate(model, { zfight: true, reach: true });
  window.__house.validation = res;
  st.textContent = res.ok ? `✓ validated: ${model.items.length} props, 0 clipping / overlap / z-fight issues` : `✗ ${res.errors.length} issues – see console`;
  st.classList.toggle('bad', !res.ok);
  if (!res.ok) console.warn(res.errors);
}, 400);

// ---------------------------------------------------------------- sun glare (screen position + occlusion)
const glare = { vis: 0, frame: 0, hidden: false };
const sunRay = new THREE.Raycaster();
function updateGlare(dt) {
  const T = TOD[tod], dir = TOD[tod].sky.dir;
  const p = camera.position.clone().addScaledVector(dir, 150).project(camera);
  const front = camera.getWorldDirection(new THREE.Vector3()).dot(dir) > 0;
  if (front && ++glare.frame % 6 === 0) { // is the sun hidden by the house, a tree or a hedge?
    sunRay.set(camera.position, dir); sunRay.far = 200;
    glare.hidden = sunRay.intersectObject(model.root, true).length > 0;
  }
  const target = front && !glare.hidden ? T.glare : 0;
  glare.vis += (target - glare.vis) * Math.min(1, dt * 4);
  grade.uniforms.uSun.value.set((p.x + 1) / 2, (p.y + 1) / 2);
  grade.uniforms.uSunK.value = glare.vis;
  grade.uniforms.uAspect.value = camera.aspect;
}

// ---------------------------------------------------------------- loop
const clock = new THREE.Timer();
let cloudClock = 0;
const hint = document.getElementById('hint');
function tick() {
  clock.update();
  // real time, integrated in <=50 ms sub-steps: slow devices keep real-time speed without tunnelling through walls
  const raw = Math.min(clock.getDelta(), 0.5), steps = Math.max(1, Math.ceil(raw / 0.05)), dt = raw / steps;
  for (let k = 0; k < steps; k++) model.interactive.forEach((d) => d.update(dt));
  model.materials.water.userData.uTime.value += raw;
  SURF_UNIFORMS.uTime.value += raw;
  foliage?.update(SURF_UNIFORMS.uTime.value, camera, sun);
  // clouds drift: the baked sky cube is refreshed every few seconds (a tiny step each time)
  if ((cloudClock += raw) > (TOUCH ? 4 : 2) && !Q.has('still')) { cloudClock = 0; sky.material.uniforms.uCloudT.value += TOUCH ? 0.4 : 0.2; bakeSky(); }
  updateGlare(raw);
  updateMirrors();
  updateProbe(raw);
  if (fireflies.visible) {
    const t = SURF_UNIFORMS.uTime.value, a = fireflies.geometry.attributes.position, b = fireflies.userData.base;
    for (let i = 0; i < a.count; i++) a.setXYZ(i, b[i * 3] + Math.sin(t * 0.4 + i) * 0.6, b[i * 3 + 1] + Math.sin(t * 0.9 + i * 1.7) * 0.25, b[i * 3 + 2] + Math.cos(t * 0.33 + i * 0.7) * 0.6);
    a.needsUpdate = true;
    fireflies.material.opacity = 0.65 + 0.35 * Math.sin(t * 2.3);
  }
  if (mode === 'walk' && bike?.riding) ride(raw, steps, dt);
  else if (mode === 'walk') {
    const f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize();
    const r = new THREE.Vector3(-f.z, 0, f.x);
    const mv = new THREE.Vector3();
    if (keys.KeyW || keys.ArrowUp) mv.add(f); if (keys.KeyS || keys.ArrowDown) mv.sub(f);
    if (keys.KeyD || keys.ArrowRight) mv.add(r); if (keys.KeyA || keys.ArrowLeft) mv.sub(r);
    let spd = keys.ShiftLeft || keys.ShiftRight ? 2.6 : 1.5;
    if (!mv.lengthSq() && (joy.x || joy.y)) {
      const mag = Math.min(1, Math.hypot(joy.x, joy.y));
      if (mag > 0.15) { mv.addScaledVector(f, -joy.y).addScaledVector(r, joy.x); spd = mag > 0.95 ? 2.4 : 1.6 * mag; }
    }
    if (mv.lengthSq()) {
      mv.normalize().multiplyScalar(spd * dt);
      const p = camera.position;
      for (let k = 0; k < steps; k++) {
        if (canStand(p.x + mv.x, p.z)) p.x += mv.x; // slide along walls
        if (canStand(p.x, p.z + mv.z)) p.z += mv.z;
      }
    }
    if (mv.lengthSq()) { // while walking, ease the eye to the surface (terrace, deck, lawn); scripted cameras keep their height
      const p = camera.position, target = EYE + groundAt(p.x, p.z);
      p.y += (target - p.y) * Math.min(1, raw * 8);
    }
  } else orbit.update();
  if (mode === 'walk') {
    const d = pick(new THREE.Vector2(0, 0)), riding = bike?.riding && !(d && d.state.target < 0.5);
    hint.style.display = d || riding ? 'block' : 'none';
    if (riding) hint.textContent = TOUCH ? 'Tap: get off the bike' : 'E: get off · W pedal · S brake · A / D steer';
    else if (d?.kind === 'bike') hint.textContent = `${TOUCH ? 'Tap' : 'E / click'}: ride the bike`;
    else if (d) hint.textContent = `${TOUCH ? 'Tap' : 'E / click'}: ${d.state.target > 0.5 ? 'close' : 'open'} ${d.kind === 'garage' ? 'garage door' : d.kind === 'slider' ? 'patio door' : d.kind === 'gate' ? 'gate' : 'door'}`;
  } else hint.style.display = 'none';
  // labels
  const lw = innerWidth, lh = innerHeight;
  for (const L of labels) {
    const v = L.pos.clone().project(camera);
    const vis = showLabels && mode === 'dollhouse' && v.z < 1;
    L.el.style.display = vis ? 'block' : 'none';
    if (vis) { L.el.style.left = `${((v.x + 1) / 2) * lw}px`; L.el.style.top = `${((1 - v.y) / 2) * lh}px`; }
  }
  composer.render();
  requestAnimationFrame(tick);
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; fitFov(); renderer.setSize(innerWidth, innerHeight); composer?.setSize(innerWidth, innerHeight); });
setMode('dollhouse');
tick();

// ---------------------------------------------------------------- automation API (screenshots / tests)
window.__house = {
  model, validation: null, setMode, setNight, setTime,
  setCam(p, t) { camera.position.set(...p); if (mode === 'walk') camera.lookAt(...t); else { orbit.target.set(...t); orbit.update(); } },
  openAll(v = 1) { model.interactive.forEach((d) => { d.state.target = v; d.setOpen(v); }); },
  open(id, v = 1) { const d = model.interactive.find((x) => x.id === id); d.state.target = v; d.setOpen(v); },
  labels(v) { showLabels = v; },
  setYaw(y) { camera.rotation.set(0, y, 0, 'YXZ'); },
  pos() { return { x: camera.position.x, y: camera.position.y, z: camera.position.z }; },
  project(obj) { const b = new THREE.Box3().setFromObject(obj); const v = b.getCenter(new THREE.Vector3()).project(camera); const r = renderer.domElement.getBoundingClientRect(); return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height }; },
  info() { return { drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles, props: model.items.length, plants: foliage?.plants ?? 0 }; },
  ui(v) { document.getElementById('panel').style.display = v ? '' : 'none'; },
  bike,
  envLevel() { // mean radiance of the light cube (test hook)
    const n = envMix.width, b = new Uint16Array(n * n * 4), out = [0, 0, 0]; let m = 0;
    for (let f = 0; f < 6; f++) { renderer.readRenderTargetPixels(envMix, 0, 0, n, n, b, f); for (let i = 0; i < b.length; i += 4 * 37) { m++; for (let c = 0; c < 3; c++) out[c] += THREE.DataUtils.fromHalfFloat(b[i + c]); } }
    return out.map((v) => v / m);
  },
  envWeights() { return envState.weights; },
  ready: true,
};
