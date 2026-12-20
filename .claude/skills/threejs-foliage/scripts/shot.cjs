#!/usr/bin/env node
// Render a page of this skill headlessly and save a screenshot (+ print renderer stats / triangle budget).
//
//   node scripts/shot.cjs "examples/gallery.html?kind=garden" out.png [width] [height]
//   NOSHOT=1 node scripts/shot.cjs "examples/demo.html?scene=garden" x.png   # stats only (fast)
//   NOSHOT=1 OUT_DIR=models node scripts/shot.cjs "examples/export.html?variants=2" x.png   # write GLBs
//
// Needs: playwright (+ chromium) and a local three@0.187.0 (THREE_DIR=/path/to/node_modules/three,
// or resolvable from cwd: `npm i three@0.187.0`). The CDN import map is rerouted to that local copy,
// so no network is needed. WebGL runs on SwiftShader: slow, but correct for visual checks.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
// 'three' blocks require('three/package.json'); resolve its main entry (build/three.cjs) and step up.
const THREE_DIR = process.env.THREE_DIR || path.resolve(path.dirname(require.resolve('three', { paths: [process.cwd(), ROOT] })), '..');
const [, , page = 'examples/gallery.html', out = 'shot.png', w = '1400', h = '850'] = process.argv;
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.png': 'image/png', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0, async () => {
  const port = server.address().port;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const pg = await b.newPage({ viewport: { width: +w, height: +h } });
    pg.on('pageerror', (e) => console.log('PAGE ERROR:', e.message));
    pg.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`console.${m.type()}:`, m.text().slice(0, 300)); });
    await pg.route(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\//, (route) => {
      const rel = new URL(route.request().url()).pathname.replace(/^\/npm\/three@[^/]+\//, '');
      route.fulfill({ path: path.join(THREE_DIR, rel), contentType: 'application/javascript' });
    });
    await pg.goto(`http://localhost:${port}/${page}`);
    await pg.waitForFunction('window.done', null, { timeout: +(process.env.TIMEOUT || 300000) });
    console.log('stats:', await pg.evaluate(() => JSON.stringify(window.stats)));
    if (process.env.OUT_DIR) { // pages that export files (examples/export.html) expose window.exportFiles = { name: base64 }
      const files = await pg.evaluate(() => window.exportFiles || {});
      fs.mkdirSync(process.env.OUT_DIR, { recursive: true });
      for (const [name, b64] of Object.entries(files)) { fs.writeFileSync(path.join(process.env.OUT_DIR, name), Buffer.from(b64, 'base64')); console.log('wrote', path.join(process.env.OUT_DIR, name)); }
    }
    if (!process.env.NOSHOT) { await pg.screenshot({ path: out, timeout: 120000 }); console.log('saved', out); }
  } finally { await b.close(); server.close(); }
});
