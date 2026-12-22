// Soft "toy photo" studio: neutral tone mapping (keeps baked albedo true),
// room IBL for soft fill, warm key + cool rim, soft contact shadow.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const STUDIO = {
  exposure: 1.0, toneMapping: 'Neutral', envIntensity: 0.5,
  key: { color: '#fff4e8', intensity: 2.0, pos: [2.0, 9, 5] },
  fill: { color: '#eef2ff', intensity: 0.7, pos: [-4, 1.2, 6] },
  rim: { color: '#ffffff', intensity: 1.2, pos: [-2, 4, -6] },
  hemi: { sky: '#ffffff', ground: '#f3dcc4', intensity: 0.4 },
  shadowOpacity: 0.12, contactOpacity: 0.32, bg: '#f1ece6',
};

// Alternative looks: createStudio(el, STUDIO_LOOKS.moody) — demos take ?studio=moody
export const STUDIO_LOOKS = {
  toy: {},
  // dark gallery / collectible-figure look: one hard warm key from the side, cool rim, little fill
  moody: {
    exposure: 1.0, envIntensity: 0.22, bg: '#1b1c20',
    key: { color: '#ffe6c8', intensity: 3.0, pos: [5.5, 7, 4] },
    fill: { color: '#9fb2d6', intensity: 0.25, pos: [-5, 1.5, 5] },
    rim: { color: '#cfe0ff', intensity: 2.6, pos: [-3.5, 4.5, -5] },
    hemi: { sky: '#8090b0', ground: '#2a2420', intensity: 0.18 },
    shadowOpacity: 0.45, contactOpacity: 0.55, shadowRadius: 4,
  },
};
export function createStudio(container, opts = {}) {
  if (typeof opts === 'string') opts = STUDIO_LOOKS[opts] || {};
  const S = { ...STUDIO, ...opts };
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: S.bg === null });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.toneMapping = THREE[S.toneMapping + 'ToneMapping'];
  renderer.toneMappingExposure = S.exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  if (S.bg) scene.background = new THREE.Color(S.bg);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = S.envIntensity;

  const add = (L, cfg) => { L.position.set(...cfg.pos); scene.add(L); return L; };
  const key = add(new THREE.DirectionalLight(S.key.color, S.key.intensity), S.key);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -4; key.shadow.camera.right = 4; key.shadow.camera.top = 4; key.shadow.camera.bottom = -4;
  key.shadow.radius = S.shadowRadius ?? 10; key.shadow.blurSamples = 16; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  add(new THREE.DirectionalLight(S.fill.color, S.fill.intensity), S.fill);
  add(new THREE.DirectionalLight(S.rim.color, S.rim.intensity), S.rim);
  scene.add(new THREE.HemisphereLight(S.hemi.sky, S.hemi.ground, S.hemi.intensity));

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: S.shadowOpacity }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // soft contact-shadow blob (call studio.contact(x,z,scale) per character)
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const cg = cv.getContext('2d'); const gr = cg.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(60,35,20,1)'); gr.addColorStop(0.5, 'rgba(60,35,20,0.45)'); gr.addColorStop(1, 'rgba(60,35,20,0)');
  cg.fillStyle = gr; cg.fillRect(0, 0, 128, 128);
  const blobTex = new THREE.CanvasTexture(cv);
  const contact = (x = 0, z = 0, s = 1) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5 * s, 1.1 * s), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: S.contactOpacity, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.002, z); scene.add(m); return m;
  };

  const camera = new THREE.PerspectiveCamera(28, container.clientWidth / container.clientHeight, 0.1, 100);
  camera.position.set(0, 1.55, 8.2);
  camera.lookAt(0, 1.3, 0);
  window.addEventListener('resize', () => {
    renderer.setSize(container.clientWidth, container.clientHeight);
    camera.aspect = container.clientWidth / container.clientHeight; camera.updateProjectionMatrix();
  });
  return { renderer, scene, camera, key, contact };
}
