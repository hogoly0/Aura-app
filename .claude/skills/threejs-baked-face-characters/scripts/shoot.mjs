// Headless screenshot harness.  node scripts/shoot.mjs <page.html?query> <out.png> [w] [h]
// Serves the skill folder over http and maps the jsDelivr three.js URLs to a local
// node_modules/three (set THREE_DIR) so it works offline / behind a proxy.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const threeDir = process.env.THREE_DIR;
const [page_, out, w = '1600', h = '900'] = process.argv.slice(2);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.DPR || 1) });
page.on('console', (m) => console.log('[page]', m.text()));
page.on('pageerror', (e) => { console.log('[pageerror]', e.message, e.stack); process.exit(1); });
if (threeDir) await page.route(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/(.*)$/, (route) => {
  const rel = route.request().url().replace(/^.*three@[^/]+\//, '');
  route.fulfill({ path: path.join(threeDir, rel), contentType: 'text/javascript' });
});
await page.goto(`http://localhost:${port}/${page_}`, { waitUntil: "commit" }); // module bakes block "load"; __ready below is the real gate
await page.waitForFunction(() => window.__ready === true, null, { timeout: +(process.env.READY_TIMEOUT || 180000) }); // group shots bake many characters: READY_TIMEOUT=600000
await page.waitForTimeout(+(process.env.WAIT || 600));
await page.screenshot({ path: out });
if (process.env.SAVE_GLB) { // pull the exported .glb out of the page (glb-roundtrip.html)
  const b64 = await page.evaluate(() => window.__glbB64);
  fs.writeFileSync(process.env.SAVE_GLB, Buffer.from(b64, 'base64'));
  console.log('glb saved', process.env.SAVE_GLB);
}
console.log('saved', out);
await browser.close(); server.close();
