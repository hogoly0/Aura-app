// node tools/shoot.mjs [outDir]  – serves the folder, renders fixed camera shots with Playwright
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(process.env.PW_PATH || 'playwright-core')); }

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = process.env.OUT || path.join(root, 'screenshots'); fs.mkdirSync(out, { recursive: true });
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(root) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;

const shots = JSON.parse(fs.readFileSync(path.join(root, 'tools', 'shots.json'), 'utf8'));
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const DSF = Number(process.env.DSF || 1), FMT = process.env.FMT || 'png';
const page = await browser.newPage({ viewport: { width: Number(process.env.W || 1440), height: Number(process.env.VH || 900) }, deviceScaleFactor: DSF });
page.setDefaultTimeout(300000);
const logs = [];
page.on('console', (m) => logs.push(`${m.type()}: ${m.text()}`));
page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`));
await page.goto(`http://localhost:${port}/index.html?still${process.env.QUERY ? "&" + process.env.QUERY : ""}`);
await page.waitForFunction(() => window.__house?.ready && window.__house.validation, null, { timeout: 60000 });
console.log('validation:', await page.evaluate(() => (window.__house.validation.ok ? 'OK' : window.__house.validation.errors.join('\n'))));
for (const s of shots) {
  if (only && !only.some((o) => s.name.startsWith(o))) continue;
  await page.evaluate((s) => {
    const H = window.__house;
    H.ui(!!s.ui); H.labels(!!s.labels);
    H.setMode(s.mode, s.room ? { room: s.room } : {});
    H.setNight(!!s.night);
    if (s.time) H.setTime(s.time);
    H.openAll(s.open ? 1 : 0);
    (s.openIds || []).forEach((id) => H.open(id, 1));
    if (s.cam) H.setCam(s.cam, s.target);
  }, s);
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(out, `${s.name}.${FMT}`), ...(FMT === 'jpeg' ? { type: 'jpeg', quality: 86 } : {}) });
  console.log('shot', s.name);
}
if (logs.length) console.log(logs.filter((l) => !l.includes('GPU stall')).slice(0, 20).join('\n'));
await browser.close(); server.close();
