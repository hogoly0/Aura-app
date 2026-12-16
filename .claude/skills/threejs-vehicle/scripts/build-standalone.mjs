// Bundle examples/ into ONE self-contained HTML (three.js inlined, no CDN).
//   THREE_DIR=/path/node_modules/three node scripts/build-standalone.mjs [out.html]
// Needs esbuild resolvable (npm i esbuild) next to THREE_DIR's node_modules.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const THREE_DIR = process.env.THREE_DIR || path.join(ROOT, 'node_modules/three');
const require = createRequire(path.join(THREE_DIR, '..', 'x.js'));
const esbuild = require('esbuild');
const out = path.resolve(process.argv[2] || path.join(ROOT, 'dist/vehicle-skill.html'));

const res = await esbuild.build({
  entryPoints: [path.join(ROOT, 'examples/app.js')], bundle: true, minify: true, format: 'esm', write: false, target: 'es2020',
  plugins: [{ name: 'three', setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(THREE_DIR, 'build/three.module.js') }));
    b.onResolve({ filter: /^three\/addons\// }, (a) => ({ path: path.join(THREE_DIR, 'examples/jsm', a.path.replace('three/addons/', '')) }));
  } }],
});
let html = fs.readFileSync(path.join(ROOT, 'examples/index.html'), 'utf8');
html = html.replace(/<script type="importmap">[\s\S]*?<\/script>\n?/, '');
const js = res.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
html = html.replace('<script type="module" src="./app.js"></script>', () => `<script type="module">\n${js}\n</script>`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log('wrote', out, (html.length / 1024).toFixed(0) + ' KB');
