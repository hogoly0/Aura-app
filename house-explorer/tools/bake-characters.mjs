// node tools/bake-characters.mjs <dir with node_modules/meshoptimizer> [names…] – turns the ready characters (vendor/characters/lib, 600–880k triangles,
// ~6 s each to build) into light skinned models: models/characters/<name>.bin + <name>-<expression>.webp (face) + <name>-cloth.webp (atlas of all clothes).
// Same skeleton, same bone names, same grips, so POSES / applyPose of the character skill keep working (src/worlds/gesztenye/cast.js loads them).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), opt = path.resolve(process.argv[2]), only = process.argv.slice(3), out = path.join(root, 'models/characters');
export const LIST = { harmanBenceTelefon: ['happy', 'surprised'], harmanAnya: ['happy'], harmanApaSilec: ['happy'], harmanNoverKabat: ['happy'], harmanIkerBorond: ['happy'], harmanZsiga: ['surprised'], harmanTopi: ['surprised'], harmanEtusLes: ['surprised'], harmanGomboc: ['happy'] };
const page0 = `<script type="importmap">{"imports":{"three":"/vendor/three.module.js","three/addons/":"/vendor/addons/"}}</script>`;
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/b.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(page0); } const p = u.startsWith('/opt/') ? path.join(opt, 'node_modules/meshoptimizer', u.slice(5)) : path.join(root, u); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': 'text/javascript' }); r.end(fs.readFileSync(p)); }).listen(0);
const browser = await chromium.launch(), page = await browser.newPage(); page.on('pageerror', (e) => console.log('ERR', e.message)); await page.goto(`http://localhost:${server.address().port}/b.html`);
for (const [name, expr] of Object.entries(LIST)) {
  if (only.length && !only.includes(name)) continue;
  const res = await page.evaluate(async ([name, expr]) => {
    const THREE = await import('three'); await import('/vendor/characters/lib/harman.js'); const { PRESETS } = await import('/vendor/characters/lib/presets.js'), { createCritter } = await import('/vendor/characters/lib/critter.js'), { createDog } = await import('/vendor/characters/lib/dog.js'), { mergeVertices } = await import('three/addons/utils/BufferGeometryUtils.js'), { MeshoptSimplifier: MS } = await import('/opt/meshopt_simplifier.js'); await MS.ready;
    const P = PRESETS[name], C = P.dog ? createDog(P) : createCritter(P), R = C.root; R.updateMatrixWorld(true);
    // budget per part (triangles)
    const BUD = [[/^earmuffs/, 5000], [/^headMesh/, 4600], [/^hair/, 6500], [/^hand\./, 800], [/^shoe/, 650], [/^(body|lap|skirt)/, 1300], [/^vest/, 1700], [/^(arm|leg)\./, 480], [/^(scarf|shawl)/, 1500], [/^curlers/, 2400], [/^(hat|binoculars)/, 1100], [/^goggles/, 700], [/^prop_/, 900], [/./, 500]];
    const nodes = [], id = new Map(); R.traverse((o) => { id.set(o, nodes.length); nodes.push(o); });
    // the hands are posed after binding, so the bind matrices must come from the skeleton, not from the nodes
    const bind = nodes.map((o) => { const i = C.skeleton.bones.indexOf(o); return i >= 0 ? C.skeleton.boneInverses[i].clone() : o.matrixWorld.clone().invert(); });
    const tree = nodes.map((o) => ({ n: o.name, p: o === R ? -1 : id.get(o.parent), t: o.position.toArray(), q: o.quaternion.toArray(), s: o.scale.toArray(), b: o.isBone ? 1 : 0, i: bind[id.get(o)].elements.slice(), ...(o.userData.grip ? { grip: o.userData.grip } : {}) }));
    const sets = { head: [], cloth: [], plain: [], prop: [] }, tex = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(), report = [];
    const texId = (m) => { let i = tex.findIndex((t) => t.map === m); if (i < 0) { i = tex.length; tex.push({ map: m }); } return i; };
    R.traverse((o) => {
      if (!o.isMesh) return; const g0 = o.geometry, mats = [].concat(o.material), groups = Array.isArray(o.material) ? g0.groups : [{ start: 0, count: Infinity, materialIndex: 0 }], bud = /^shoe/.test(o.name) && g0.index && g0.index.count > 150000 || /^shoe/.test(o.name) && g0.attributes.position.count > 40000 ? 5000 : BUD.find((b) => b[0].test(o.name))[1]; // Bence's odd socks: the pattern lives in the vertex colours
      for (const gr of groups) {
        const m = mats[gr.materialIndex]; if (!m) continue; let g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color', 'skinIndex', 'skinWeight']) if (g0.attributes[k] && (k !== 'uv' || m.map) && (k !== 'color' || m.vertexColors)) g.setAttribute(k, g0.attributes[k]);
        const src = g0.index ? Array.from(g0.index.array) : [...Array(g0.attributes.position.count).keys()]; g.setIndex(src.slice(gr.start, gr.start + Math.min(gr.count, src.length))); if (m.map && !g.attributes.uv) throw new Error('no uv ' + o.name);
        g = mergeVertices(g, 1e-5); const n = g.attributes.position.count, A = g.attributes, pos = new Float32Array(A.position.array), idx = new Uint32Array(g.index.array), T0 = idx.length / 3; if (!T0) continue;
        const skin = o.isSkinnedMesh, joints = skin ? [...new Set(A.skinIndex.array)].slice(0, 22) : [], w = [0.35, 0.35, 0.35], cols = [];
        for (let k = 0; k < 3; k++) cols.push((i) => A.normal.array[i * 3 + k]); if (m.map) { w.push(1, 1); cols.push((i) => A.uv.getX(i), (i) => A.uv.getY(i)); } if (A.color) for (let k = 0; k < 3; k++) { w.push(/^shoe/.test(o.name) ? 1.5 : 0.6); cols.push((i) => A.color.array[i * A.color.itemSize + k]); }
        for (const j of joints) { w.push(0.6); cols.push((i) => { let s = 0; for (let k = 0; k < 4; k++) if (A.skinIndex.getComponent(i, k) === j) s += A.skinWeight.getComponent(i, k); return s; }); }
        const at = new Float32Array(n * w.length); for (let i = 0; i < n; i++) cols.forEach((f, k) => { at[i * w.length + k] = f(i); });
        const goal = Math.round(Math.min(T0, bud) * 3), [ix] = goal < idx.length ? MS.simplifyWithAttributes(idx, pos, 3, at, w.length, w, null, goal - (goal % 3), 1, ['Prune']) : [idx];
        report.push(`${o.name} ${T0}→${ix.length / 3}`);
        const map = new Map(), list = []; const J = []; for (const i of ix) { if (!map.has(i)) { map.set(i, list.length); list.push(i); } J.push(map.get(i)); }
        const host = id.get(o.parent), M = o.isSkinnedMesh ? o.matrixWorld : bind[host].clone().invert().multiply(o.matrixWorld.clone().premultiply(o.parent.matrixWorld.clone().invert())); nm.getNormalMatrix(M); const rec = { idx: J, pos: [], nor: [], uv: [], col: [], si: [], sw: [], mat: [], tex: m.map ? texId(m.map) : -1, dbl: m.side === 2 };
        const sh = m.sheen || 0, sc = m.sheenColor || new THREE.Color(0), mt = [Math.min(1, m.roughness), m.metalness, sc.r * sh, sc.g * sh, sc.b * sh, m.clearcoat || 0];
        for (const i of list) {
          v.fromBufferAttribute(A.position, i).applyMatrix4(M); rec.pos.push(v.x, v.y, v.z); v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize(); rec.nor.push(v.x, v.y, v.z); rec.uv.push(m.map ? A.uv.getX(i) : 0, m.map ? A.uv.getY(i) : 0);
          const c = A.color ? [A.color.getX(i), A.color.getY(i), A.color.getZ(i)] : [1, 1, 1]; rec.col.push(c[0] * m.color.r, c[1] * m.color.g, c[2] * m.color.b);
          if (skin) { const q = [0, 1, 2, 3].map((k) => [id.get(o.skeleton.bones[A.skinIndex.getComponent(i, k)]), A.skinWeight.getComponent(i, k)]), s = q.reduce((a, b) => a + b[1], 0) || 1; rec.si.push(...q.map((b) => b[0])); rec.sw.push(...q.map((b) => b[1] / s)); } else { rec.si.push(host, 0, 0, 0); rec.sw.push(1, 0, 0, 0); }
          rec.mat.push(...mt);
        }
        const prop = /^prop_/.test(o.name) || (() => { let p = o; while (p) { if (/^prop_/.test(p.name)) return true; p = p.parent; } return false; })();
        sets[o.name === 'headMesh' ? 'head' : prop ? 'prop' : m.map ? 'cloth' : 'plain'].push(rec);
      }
    });
    // atlas of every texture but the face
    const face = tex.findIndex((t) => t.map === C.textures.head || t.map === C.parts.head?.material.map), toCanvas = (map, w, h) => { const im = map.image, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; let s = im; if (im.data && !(im instanceof HTMLCanvasElement)) { s = document.createElement('canvas'); s.width = im.width; s.height = im.height; const D = new ImageData(new Uint8ClampedArray(im.data.buffer ? im.data : Uint8ClampedArray.from(im.data)), im.width, im.height); for (let i = 3; i < D.data.length; i += 4) D.data[i] = 255; s.getContext('2d').putImageData(D, 0, 0); } if (!map.flipY) { x.translate(0, h); x.scale(1, -1); } x.drawImage(s, 0, 0, w, h); return c; }; // canvas is stored v-up (top row = v 1)
    const W = 2048, items = tex.map((t, i) => ({ i, map: t.map })).filter((t) => t.i !== face); for (const t of items) { const im = t.map.image, k = Math.min(1, 1024 / im.width); t.w = Math.round(im.width * k); t.h = Math.round(im.height * k); } items.sort((a, b) => b.h - a.h || b.w - a.w);
    let x = 0, y = 0, row = 0; for (const t of items) { if (x + t.w > W) { x = 0; y += row; row = 0; } t.x = x; t.y = y; x += t.w; row = Math.max(row, t.h); } const H = Math.max(256, y + row), at = document.createElement('canvas'); at.width = W; at.height = H; const ax = at.getContext('2d');
    const web = async (c, q) => { const b = await new Promise((r) => c.toBlob(r, 'image/webp', q)), a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };
    const PAD = 4; for (const t of items) { const c = toCanvas(t.map, t.w - 2 * PAD, t.h - 2 * PAD); ax.drawImage(c, t.x, t.y, t.w, t.h); ax.drawImage(c, t.x + PAD, t.y + PAD); } // stretched copy underneath = the bleed
    for (const S of [sets.cloth, sets.prop]) for (const r of S) { const t = items.find((q) => q.i === r.tex); if (!t) continue; for (let i = 0; i < r.uv.length; i += 2) { r.uv[i] = (t.x + PAD + Math.min(1, Math.max(0, r.uv[i])) * (t.w - 2 * PAD)) / W; r.uv[i + 1] = 1 - (t.y + PAD + (1 - Math.min(1, Math.max(0, r.uv[i + 1]))) * (t.h - 2 * PAD)) / H; } }
    const files = { cloth: await web(at, 0.86) }; for (const e of [null, 'blink', ...expr]) { if (e) C.setExpression(e); const im = C.textures.head.image; files[e || 'base'] = await web(toCanvas(C.textures.head, im.width, im.height), 0.86); }
    // pack
    const box = new THREE.Box3().setFromObject(R), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const S of Object.values(sets)) for (const r of S) for (let i = 0; i < r.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], r.pos[i]); hi[i % 3] = Math.max(hi[i % 3], r.pos[i]); }
    const bytes = [], push = (ta) => { while (bytes.length % 4) bytes.push(0); const o = bytes.length, u = new Uint8Array(ta.buffer); for (let i = 0; i < u.length; i++) bytes.push(u[i]); return o; }, cl = (a) => Math.min(1, Math.max(0, a)), parts = {}; let tris = 0;
    // textured props and plain props share one mesh each kind
    const groupsOut = { head: sets.head, cloth: sets.cloth, plain: sets.plain, propT: sets.prop.filter((r) => r.tex >= 0), propP: sets.prop.filter((r) => r.tex < 0) };
    for (const [k, S] of Object.entries(groupsOut)) { if (!S.length) continue; const J = [], F = { pos: [], nor: [], uv: [], col: [], si: [], sw: [], mat: [] }; let n = 0; for (const r of S) { for (const i of r.idx) J.push(i + n); n += r.pos.length / 3; for (const q in F) for (const a of r[q]) F[q].push(a); } tris += J.length / 3;
      parts[k] = { n, i: J.length, dbl: S.some((r) => r.dbl), idx: push(n > 65535 ? new Uint32Array(J) : new Uint16Array(J)), pos: push(Uint16Array.from(F.pos, (a, i) => Math.round(((a - lo[i % 3]) / (hi[i % 3] - lo[i % 3])) * 65535))), nor: push(Int8Array.from(F.nor, (a) => Math.round(a * 127))), uv: push(Uint16Array.from(F.uv, (a) => Math.round(cl(a) * 65535))), col: push(Uint8Array.from(F.col, (a) => Math.round(Math.sqrt(cl(a)) * 255))), si: push(Uint8Array.from(F.si)), sw: push(Uint8Array.from(F.sw, (a) => Math.round(a * 255))), mat: push(Uint8Array.from(F.mat, (a) => Math.round(cl(a) * 255))) }; }
    let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.slice(i, i + 8192));
    return { json: { name: P.name, preset: name, dog: !!P.dog, pose: P.idlePose || null, tree, lo, hi, parts, box: [box.min.toArray(), box.max.toArray()], expr: ['base', 'blink', ...expr], tris }, bin: btoa(s), files, report };
  }, [name, expr]);
  let j = Buffer.from(JSON.stringify(res.json, (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? +v.toFixed(5) : v))); if (j.length % 4) j = Buffer.concat([j, Buffer.alloc(4 - (j.length % 4), 32)]); const h = Buffer.alloc(4); h.writeUInt32LE(j.length); const b = Buffer.concat([h, j, Buffer.from(res.bin, 'base64')]); fs.writeFileSync(`${out}/${name}.bin`, b);
  let kb = b.length; for (const [k, d] of Object.entries(res.files)) { const f = Buffer.from(d, 'base64'); kb += f.length; fs.writeFileSync(`${out}/${name}-${k}.webp`, f); }
  console.log(name, res.json.tris, 'tris', Math.round(kb / 1024), 'KB', res.json.box.map((b) => b.map((v) => v.toFixed(2))).join(' '), '\n  ', res.report.join(', '));
}
await browser.close(); server.close();
