// node tools/interact-test.mjs – drives the real page: clicks a door, walks with WASD, checks collisions
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const server = http.createServer((q, r) => { const p = path.join(root, q.url.split('?')[0]); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(p).pipe(r); }).listen(0);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
await page.goto(`http://localhost:${server.address().port}/index.html?noao`);
await page.waitForFunction(() => window.__house?.ready);
let fail = 0; const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) fail++; };

// PART=A (doors, rooms), PART=B (pool, gate) and PART=C (bike) can run in parallel; no PART = everything
const PART = process.env.PART;
if (!PART || PART === 'A') {
// 1. click on the master bedroom door leaf in dollhouse view -> it starts opening
await page.evaluate(() => { const H = window.__house; H.setMode('dollhouse'); H.ui(false); H.setCam([3.65, 4.5, 3.0], [3.65, 1.0, 5.8]); });
await page.waitForTimeout(300);
// project door centre via page-side helper
const xy = await page.evaluate(() => {
  const H = window.__house; const d = H.model.interactive.find((x) => x.id === 'D-bed3');
  return H.project(d.object);
});
await page.mouse.click(xy.x, xy.y);
await page.waitForTimeout(900);
const st = await page.evaluate(() => window.__house.model.interactive.find((x) => x.id === 'D-bed3').state);
ok(st.target === 1 && st.open > 0.3, `click toggles door D-bed3 (open=${st.open.toFixed(2)})`);

// 2. walk north from the entrance hall with W held: must enter living room and stop before the north wall
await page.evaluate(() => { const H = window.__house; H.setMode('walk', { room: 'hallS' }); H.setYaw(0); });
const p0 = await page.evaluate(() => window.__house.pos());
await page.keyboard.down('KeyW'); await page.waitForTimeout(9000); await page.keyboard.up('KeyW');
const p1 = await page.evaluate(() => window.__house.pos());
ok(p1.z < p0.z - 2, `walked north from z=${p0.z.toFixed(2)} to z=${p1.z.toFixed(2)}`);
ok(p1.z > 0.35 + 0.2, `collision stopped the walk (dining chair / wall) (z=${p1.z.toFixed(2)} > 0.55)`);
// 3. closed front door blocks walking out; open door lets you out
await page.evaluate(() => { const H = window.__house; H.openAll(0); H.setCam([8.575, 1.6, 7.0], [8.575, 1.6, 9]); H.setYaw(Math.PI); });
await page.keyboard.down('KeyW'); await page.waitForTimeout(3000); await page.keyboard.up('KeyW');
const p2 = await page.evaluate(() => window.__house.pos());
ok(p2.z < 7.825, `closed front door blocks (z=${p2.z.toFixed(2)})`);
await page.evaluate(() => window.__house.open('D-front', 1));
await page.keyboard.down('KeyW'); await page.waitForTimeout(4000); await page.keyboard.up('KeyW');
const p3 = await page.evaluate(() => window.__house.pos());
ok(p3.z > 8.2, `open front door lets you out onto the porch (z=${p3.z.toFixed(2)})`);
}
if (!PART || PART === 'B') {
// 4. back garden: walking from the terrace towards the pool must stop on the deck, not in the water
const pool = await page.evaluate(() => { const H = window.__house; H.setMode('walk', { room: 'garden' }); const w = H.model.garden.pool.water; const x = (w[0] + w[2]) / 2; H.setCam([x, 1.6, -3.2], [x, 1.6, -12]); return w; });
// hold W until the walk has stopped (slow software GPUs move less per second; real time is integrated)
await page.keyboard.down('KeyW');
for (let k = 0, last = 1e9, still = 0; k < 40 && still < 3; k++) { await page.waitForTimeout(1500); const z = (await page.evaluate(() => window.__house.pos())).z; still = Math.abs(z - last) < 0.02 ? still + 1 : 0; last = z; }
await page.keyboard.up('KeyW');
const p4 = await page.evaluate(() => window.__house.pos());
ok(p4.z < pool[3] + 1.0 && p4.z > pool[3], `pool edge stops the walk on the deck (z=${p4.z.toFixed(2)}, water starts at ${pool[3]})`);
// 5. the garden gate: shut it blocks the walk, open it lets you out to the street
for (const v of [0, 1]) {
  await page.evaluate((v) => { const H = window.__house; H.open('gate-walk', v); H.setCam([9.45, 1.2, 14.2], [9.45, 1.2, 18]); H.setYaw(Math.PI); }, v);
  await page.keyboard.down('KeyW');
  for (let k = 0; k < 12; k++) { await page.waitForTimeout(500); if ((await page.evaluate(() => window.__house.pos())).z > 16) break; }
  await page.keyboard.up('KeyW');
  const z = (await page.evaluate(() => window.__house.pos())).z;
  ok(v ? z > 15.6 : z < 15.3, `garden gate ${v ? 'open lets you out' : 'shut blocks'} (z=${z.toFixed(2)})`);
}
}
if (!PART || PART === 'C') {
// 6. the bike: E gets on in the garage; steered through waypoints (physics stepped directly) out of the garage, through the gate, down the street
await page.evaluate(() => { const H = window.__house, B = H.bike; H.setMode('walk', { room: 'garage' }); H.openAll(0); H.setCam([B.x - 1.3, 1.6, B.z], [B.x, 0.6, B.z]); });
await page.waitForTimeout(1500);
const text = await page.evaluate(() => document.getElementById('hint').textContent);
await page.keyboard.press('KeyE'); await page.waitForTimeout(400);
ok(/ride the bike/.test(text) && await page.evaluate(() => window.__house.bike.riding), `E gets on the bike (hint: "${text}")`);
const go = (pts, limit = 40) => page.evaluate(([pts, limit]) => {
  const B = window.__house.bike; let t = 0, vmax = 0;
  for (const [x, z] of pts) for (;;) {
    if (t > limit) return { x: B.x, z: B.z, t, vmax, ok: false };
    const dx = x - B.x, dz = z - B.z; if (Math.hypot(dx, dz) < 0.7) break;
    const a = Math.atan2(-dz, dx) - B.h, off = Math.atan2(Math.sin(a), Math.cos(a));
    B.step(0.02, { throttle: Math.abs(off) > 0.5 && B.v > 1.2 ? -1 : 1, turn: Math.max(-1, Math.min(1, off * 3)) }); t += 0.02; vmax = Math.max(vmax, B.v);
  }
  return { x: B.x, z: B.z, t, vmax, spin: B.spin, ok: true };
}, [pts, limit]);
const shut = await go([[13.6, 11]], 6);
ok(!shut.ok && shut.z < 8.6, `shut garage door stops the bike (z=${shut.z.toFixed(2)})`);
await page.evaluate(() => { const H = window.__house; H.open('G-garage', 1); H.open('gate-drive', 1); for (let i = 0; i < 100; i++) H.bike.step(0.02, { throttle: -1, turn: 0 }); });
const out = await go([[13.6, 9.4], [13.55, 13], [13.55, 17], [16, 21.5], [45, 22]]);
ok(out.ok && Math.abs(out.spin) > 50, `rode garage -> gate -> 30 m down the street in ${out.t.toFixed(1)} s, top ${out.vmax.toFixed(1)} m/s (x=${out.x.toFixed(1)}, z=${out.z.toFixed(1)})`);
await page.waitForTimeout(500); await page.keyboard.press('KeyE'); await page.waitForTimeout(400);
const off = await page.evaluate(() => { const H = window.__house, p = H.pos(), B = H.bike; return { riding: B.riding, d: Math.hypot(p.x - B.x, p.z - B.z) }; });
ok(!off.riding && off.d > 0.4 && off.d < 2, `E gets off next to it (${off.d.toFixed(2)} m)`);
}
console.log('render info:', JSON.stringify(await page.evaluate(() => window.__house.info())));
await browser.close(); server.close();
process.exit(fail ? 1 : 0);
