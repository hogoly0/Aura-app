// Bundle every lib + three.js + OrbitControls into ONE classic script: dist/vehicle-kit.js → global `VK`.
//   THREE_DIR=/path/node_modules/three node scripts/build-kit.mjs
// Use it in any single-file page:  <script>…vehicle-kit.js…</script><script> const { THREE, createVehicle } = VK; … </script>
// (scripts/make-artifact.py does that splicing for you.)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const THREE_DIR = process.env.THREE_DIR || path.join(ROOT, 'node_modules/three');
const require = createRequire(path.join(THREE_DIR, '..', 'x.js'));
const esbuild = require('esbuild');
const out = path.join(ROOT, 'dist/vehicle-kit.js');
const res = await esbuild.build({
  entryPoints: [path.join(ROOT, 'scripts/kit-entry.js')], bundle: true, minify: true, format: 'iife', globalName: 'VK', write: false, target: 'es2020',
  plugins: [{ name: 'three', setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(THREE_DIR, 'build/three.module.js') }));
    b.onResolve({ filter: /^three\/addons\// }, (a) => ({ path: path.join(THREE_DIR, 'examples/jsm', a.path.replace('three/addons/', '')) }));
  } }],
});
const banner = '/* vehicle-kit: three.js r170 + threejs-vehicle skill (cars, snowmobiles, sled trailer, chairlift, gondola, aerial tramway, scenes). Global: VK */\n';
fs.writeFileSync(out, banner + res.outputFiles[0].text);
console.log('wrote', out, (fs.statSync(out).size / 1024).toFixed(0) + ' KB');
