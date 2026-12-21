// Fast check sheet without a server: renders presets from dist/vehicle-kit.js at fixed angles.
//   node scripts/sheet.mjs outDir preset1,preset2 view1,view2     (needs playwright)
// views: f3 r3 side front rear top face tail back wheel boot cabin open openr
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/vehicle-kit.js');
const [out, names, views = 'f3,r3,side,open'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 800, height: 500 } });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.setContent('<body style="margin:0"></body>'); await p.addScriptTag({ path: KIT });
await p.evaluate(() => {
  const { THREE } = VK, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(800, 500); VK.setupRenderer(r); document.body.append(r.domElement);
  const s = new THREE.Scene(); VK.buildStudio(s); const c = new THREE.PerspectiveCamera(30, 1.6, 0.05, 300); let m;
  // [camera, target, parts open]
  const V = { f3: [[5.3, 1.7, 4.6], [0, 0.6, 0]], r3: [[-5.3, 1.9, 4.6], [0, 0.6, 0]], side: [[0, 1, 9.2], [0, 0.6, 0]], front: [[9, 1.1, 0.01], [0, 0.6, 0]], rear: [[-9, 1.2, 0.01], [0, 0.6, 0]], top: [[1, 10, 0.01], [0, 0.6, 0]],
    face: [[4.2, 1.2, 2], [1.6, 0.6, 0]], tail: [[-4.4, 1.3, 2], [-1.6, 0.7, 0]], back: [[-5, 1.35, 2.3], [-1.9, 0.62, 0]], wheel: [[1.9, 0.7, 3.4], [1.2, 0.4, 0.6]],
    boot: [[-4.6, 2, 1.5], [-1.6, 0.75, 0], 1], cabin: [[1.4, 1.5, 2.6], [0, 0.75, 0], 1], open: [[5, 2.6, 4.9], [0, 0.7, 0], 1], openr: [[-5, 2.6, 4.9], [0, 0.7, 0], 1] };
  window.shot = (n, v) => { if (m) s.remove(m.root); m = VK.SLED_PRESETS[n] ? VK.createSnowmobile(n) : VK.createVehicle(n); s.add(m.root); const [q, t, o] = V[v];
    if (o) { m.setDoor('L', 1); m.setDoor('R', 1); m.setHood(1); m.setTrunk(1); } c.position.set(...q); c.lookAt(...t); r.render(s, c); };
});
for (const n of names.split(',')) for (const v of views.split(',')) { await p.evaluate(([a, d]) => shot(a, d), [n, v]); await p.screenshot({ path: `${out}/${n}-${v}.png` }); }
await b.close();
