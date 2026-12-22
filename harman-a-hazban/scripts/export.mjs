// GLB modellek és képek a dist/ fájlokból (Playwright kell hozzá):  node scripts/export.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
{ // modellek: méterben, +Y fel, +X előre; az ajtók, kerekek stb. külön, névvel ellátott csomópontok
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('HIBA', e.message)); await p.setContent('<body></body>'); await p.addScriptTag({ path: path.join(ROOT, 'dist/hazban-autok-kit.js') });
  for (const id of ['furgon', 'csaladi', 'rc', 'taviranyito']) {
    const r = await p.evaluate(async (id) => { const H = HAZBAN, T = H.THREE, api = id === 'taviranyito' ? null : H.JARMUVEK[id](), o = api ? api.root : H.createTaviranyito(); o.updateMatrixWorld(true);
      const s = (q) => new T.Box3().setFromObject(q).getSize(new T.Vector3()).toArray().map((v) => +v.toFixed(3)); let tri = 0; o.traverse((m) => { if (m.isMesh) tri += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
      const meret = s(o), buf = new Uint8Array(await new H.GLTFExporter().parseAsync(o, { binary: true, onlyVisible: true })); let t = ''; for (let i = 0; i < buf.length; i += 32768) t += String.fromCharCode(...buf.subarray(i, i + 32768)); return { meret, tri, b64: btoa(t) }; }, id);
    fs.mkdirSync(path.join(ROOT, 'modellek'), { recursive: true }); const f = Buffer.from(r.b64, 'base64'); fs.writeFileSync(path.join(ROOT, `modellek/${id}.glb`), f); console.log(id, 'h×m×sz', r.meret.join(' × '), 'háromszög', Math.round(r.tri), (f.length / 1024).toFixed(0) + ' KB', f.toString('latin1', 0, 4));
  }
  await p.close();
}
{ const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); await p.goto('file://' + path.join(ROOT, 'dist/bemutato.html') + '?shot'); await p.waitForFunction('window.__demo'); await p.addStyleTag({ content: '#nav,#panel{display:none!important}' }); await p.evaluate('window.__all=1'); fs.mkdirSync(path.join(ROOT, 'kepek'), { recursive: true });
  const K = [['furgon-ejjel', 0, [5.6, 2.1, -4.9], [0, 1.25, 0], {}], ['furgon-nyitva', 0, [-6.2, 2.5, -4.0], [-0.6, 1.3, 0.2], { ajto: 1, csomag: 1 }], ['csaladi-reggel', 1, [5.4, 1.9, -4.6], [0, 0.85, 0], {}], ['csaladi-csomagok', 1, [-5.0, 2.3, -3.2], [-0.8, 0.95, 0], { csomag: 1 }], ['rc-taviranyitoval', 2, [0.66, 0.34, -0.5], [0, 0.11, 0.1], {}], ['rc-hatulrol', 2, [-0.62, 0.36, -0.5], [0, 0.11, 0.05], { motor: 1 }]];
  for (const [n, i, c, t, s] of K) { await p.evaluate(([i, c, t, s]) => { const d = __demo; d.valt(i); Object.assign(d.all, s); d.szinkron(); for (let k = 0; k < 24; k++) d.kocka(0.05, false); d.camera.position.set(...c); d.ctl.target.set(...t); d.kocka(0.01); }, [i, c, t, s]); await p.screenshot({ path: path.join(ROOT, `kepek/${n}.jpg`), type: 'jpeg', quality: 90 }); }
}
await b.close();
