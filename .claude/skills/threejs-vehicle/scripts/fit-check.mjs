// Fit check: do the roof, pillars, glass and body close, and does anything inside poke out? No server needed.
//   node scripts/fit-check.mjs [preset ...]            KIT=/path/vehicle-kit.js to test another build   (needs playwright)
// "roofEdge": % of side rays at the roof edge that hit the roof (100 = no pillar stands proud of it).
// "leaks":    side rays that reach the cabin without passing glass or body, out of "rays".
// "pokes":    interior parts found on top of the closed bonnet.
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const KIT = process.env.KIT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/vehicle-kit.js');
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.setContent('<body></body>'); await p.addScriptTag({ path: KIT });
const names = process.argv.slice(2).length ? process.argv.slice(2) : await p.evaluate(() => Object.keys(VK.PRESETS).filter((n) => VK.PRESETS[n].style !== 'spyder'));
for (const n of names) console.log(n.padEnd(10), await p.evaluate((n) => {
  const T = VK.THREE, m = VK.createVehicle(n), S = m.spec, L = [], r = new T.Raycaster(), c = {}, pokes = {}; m.root.updateMatrixWorld(true);
  m.root.traverse((o) => { if (o.isMesh) { if (/glass|windshield/i.test(o.name)) { o.material = o.material.clone(); o.material.side = T.DoubleSide; } L.push(o); } });
  const inside = (o) => { if (/doorTrim/.test(o.name)) return true; while (o) { if (/interior|chassis/i.test(o.name)) return true; o = o.parent; } return false; };
  const hit = (o, d) => { r.set(o, d); return r.intersectObjects(L, false)[0]; }; let rays = 0, edge = 0, ok = 0;
  for (const dy of [-0.1, 0.05, 0.35]) for (let x = S.rearGlassBaseX + 0.05; x < S.cowlX - 0.12; x += 0.03) for (let y = S.beltY - 0.03; y < S.roofY + 0.01; y += 0.004) {
    const d = new T.Vector3(0, -dy, -1).normalize(), h = hit(new T.Vector3(x, y, S.halfWidth * 0.9).addScaledVector(d, -1.5), d); rays++; if (h && inside(h.object)) c[h.object.name] = (c[h.object.name] || 0) + 1; }
  for (let x = S.roofRearX + 0.02; x < S.wsTopX - 0.01; x += 0.02) { const y = S.roofY - (S.roofDrop ?? 0) * Math.min(1, Math.max(0, (S.wsTopX - x) / (S.wsTopX - S.roofRearX))) - 0.05; edge++; if (hit(new T.Vector3(x, y, 3), new T.Vector3(0, 0, -1))?.object.name === 'roof') ok++; }
  for (let x = S.cowlX + 0.0817; x < S.frontX - 0.06; x += 0.05) for (let z = -0.7; z <= 0.7; z += 0.05) { const h = hit(new T.Vector3(x, 3, z), new T.Vector3(0, -1, 0)); if (h && inside(h.object)) pokes[h.object.name] = (pokes[h.object.name] || 0) + 1; }
  return `roofEdge ${Math.round(100 * ok / edge)}%  leaks ${Object.values(c).reduce((a, v) => a + v, 0)}/${rays} ${JSON.stringify(c)}  pokes ${JSON.stringify(pokes)}`; }, n));
await b.close();
