// Összerakja a dist/ fájlokat:  THREE_DIR=/út/node_modules/three node scripts/build.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), T = process.env.THREE_DIR || path.join(ROOT, 'node_modules/three');
const esbuild = createRequire(path.join(T, '..', 'x.js'))('esbuild');
const plugins = [{ name: 'three', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(T, 'build/three.module.js') })); b.onResolve({ filter: /^three\/addons\// }, (a) => ({ path: path.join(T, 'examples/jsm', a.path.replace('three/addons/', '')) })); } }];
const run = async (entry, o) => (await esbuild.build({ entryPoints: [path.join(ROOT, entry)], bundle: true, minify: true, write: false, target: 'es2020', plugins, ...o })).outputFiles[0].text;
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'dist/hazban-autok-kit.js'), await run('src/kit-entry.js', { format: 'iife', globalName: 'HAZBAN' }));
if (fs.existsSync(path.join(ROOT, 'src/bemutato.js'))) {
  const js = (await run('src/bemutato.js', { format: 'esm' })).replace(/<\/script/g, '<\\/script');
  fs.writeFileSync(path.join(ROOT, 'dist/bemutato.html'), fs.readFileSync(path.join(ROOT, 'src/bemutato.html'), 'utf8').replace('<!--SCRIPT-->', () => `<script type="module">\n${js}\n</script>`));
}
console.log('kész:', fs.readdirSync(path.join(ROOT, 'dist')).join(', '));
