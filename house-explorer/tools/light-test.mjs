// node tools/light-test.mjs – walks through doorways in 5 cm steps and measures the light cube: no jumps, steady on the threshold
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const server = http.createServer((q, r) => { const p = path.join(root, q.url.split('?')[0]); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(p).pipe(r); }).listen(0);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 200, height: 120 } });
page.on('pageerror', (e) => { console.log('pageerror', e.message); process.exitCode = 1; });
await page.goto(`http://localhost:${server.address().port}/index.html?noao&nofoliage&nomirror&still`);
await page.waitForFunction(() => window.__house?.ready, null, { timeout: 90000 });
const routes = [
  { name: 'corridor -> garage', door: 'D-garage', from: [9.9, 4.62], to: [12.3, 4.62] },
  { name: 'garage -> laundry', door: 'D-laundry-gar', from: [13.65, 5.2], to: [13.65, 2.9] },
  { name: 'bedroom hall -> bath', door: 'D-bath', from: [3.9, 5.5], to: [1.9, 5.5] },
].filter((_, i) => !process.env.ROUTE || +process.env.ROUTE === i); // ROUTE=0|1|2 runs one doorway, so they can run in parallel
let fail = 0;
for (const r of routes) {
  const res = await page.evaluate(async (r) => {
    const H = window.__house, frame = () => new Promise((k) => requestAnimationFrame(() => requestAnimationFrame(k)));
    const lum = () => { const [a, b, c] = H.envLevel(); return 0.2126 * a + 0.7152 * b + 0.0722 * c; };
    const go = async (x, z) => { H.setCam([x, 1.6, z], [r.to[0] + (r.to[0] - r.from[0]), 1.5, r.to[1] + (r.to[1] - r.from[1])]); await frame(); };
    H.setMode('walk'); H.openAll(0); H.open(r.door, 1);
    await go(...r.to); await frame(); const B = lum(); await go(8.5, 14); await go(8.5, 14); const out = lum(); await go(...r.from); await frame(); const A = lum();
    const L = Math.hypot(r.to[0] - r.from[0], r.to[1] - r.from[1]), n = Math.round(L / 0.05), ys = [A]; let mid = null;
    for (let i = 1; i <= n; i++) { const t = i / n; await go(r.from[0] + (r.to[0] - r.from[0]) * t, r.from[1] + (r.to[1] - r.from[1]) * t); ys.push(lum()); if (!mid && /:0\.5/.test(H.envWeights())) mid = H.envWeights(); }
    const o = H.model.interactive.find((d) => d.id === r.door).opening; // stand still exactly on the threshold
    await go(o.axis === 'x' ? r.from[0] : o.c, o.axis === 'x' ? o.c : r.from[1]); for (let i = 0; i < 25; i++) await frame();
    const hold = []; for (let i = 0; i < 5; i++) { await frame(); hold.push(lum()); }
    return { A, B, out, ys, mid, hold };
  }, r);
  const step = Math.max(...res.ys.slice(1).map((y, i) => Math.abs(y - res.ys[i]))), ref = Math.max(res.A, res.B), lo = Math.min(res.A, res.B), hi = Math.max(res.A, res.B);
  const over = Math.max(0, Math.max(...res.ys) - hi, lo - Math.min(...res.ys)) / ref, wob = (Math.max(...res.hold) - Math.min(...res.hold)) / ref;
  const ok = step / ref < 0.12 && over < 0.03 && wob < 0.002; if (!ok) fail++;
  const f = (v) => v.toFixed(3);
  console.log(ok ? 'PASS' : 'FAIL', r.name, `| rooms ${f(res.A)} -> ${f(res.B)}, outdoors ${f(res.out)} | biggest 5 cm step ${(100 * step / ref).toFixed(1)} %, overshoot ${(100 * over).toFixed(1)} %, wobble on the threshold ${(100 * wob).toFixed(2)} % | ${res.mid}`);
}
await browser.close(); server.close(); process.exit(fail || process.exitCode ? 1 : 0);
