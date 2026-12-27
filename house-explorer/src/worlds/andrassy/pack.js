// Memory of phones: iOS closes a page that asks for too much. Furniture of a storey nobody sees waits deflated (about a tenth of its size), what is drawn lives on the graphics chip only.
import { THREE } from './kit.js';
const LAYERS = new Set(['solid', 'soft', 'glow', 'glass', 'sheer', 'paint']), CAN = typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined', drop = function () { this.array = null; };
const pipe = async (data, S) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(S)).arrayBuffer());
const attrs = (g) => [...Object.values(g.attributes), g.index].filter((a) => a?.isBufferAttribute && !a.isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage);

/** the arrays of a geometry that never changes and is never hit by a ray go away once they are uploaded */
export function uploadOnce(g) { if (!g || g.userData.once || Object.values(g.attributes).some((a) => a.isInstancedBufferAttribute)) return; g.userData.once = true; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox(); for (const a of attrs(g)) a.onUpload(drop); }

const packs = [];
/** deflate the baked furniture of a storey (direct children made by Batch.build, no moving things) */
export async function pack(G) {
  if (!CAN) return; const list = []; let n = 0; for (const o of G.children) { if (!o.isMesh || !LAYERS.has(o.name) || o.userData.act || !o.geometry.attributes.aGrain) continue; o.geometry.userData.once = true; for (const a of attrs(o.geometry)) { list.push({ a, C: a.array.constructor, n, l: a.array.length, b: a.array.byteLength }); n += Math.ceil(a.array.byteLength / 4) * 4; } }
  if (!n) return; const all = new Uint8Array(n); for (const q of list) all.set(new Uint8Array(q.a.array.buffer, q.a.array.byteOffset, q.b), q.n); const p = { G, list, meshes: G.children.filter((o) => list.some((q) => Object.values(o.geometry?.attributes || {}).includes(q.a))), st: 'zip', t: 0 };
  p.z = await pipe(all, new CompressionStream('deflate-raw')); for (const q of list) { q.a.array = null; q.a.onUpload(drop); } for (const o of p.meshes) o.visible = false; packs.push(p);
}
/** every frame: storeys in sight are unpacked, those out of sight for ten seconds leave the chip again */
export function tidy(dt, shown) {
  for (const p of packs) {
    if (p.G.visible) { p.t = 0; if (p.st === 'zip') { p.st = 'busy'; pipe(p.z, new DecompressionStream('deflate-raw')).then((u) => { for (const q of p.list) q.a.array = new q.C(u.buffer.slice(q.n, q.n + q.b)); for (const o of p.meshes) o.visible = true; p.st = 'open'; shown?.(p.G); }, (e) => { console.error(e); p.st = 'zip'; }); } } else if (p.st === 'open' && (p.t += dt) > 10) { for (const o of p.meshes) { o.visible = false; o.geometry.dispose(); } for (const q of p.list) q.a.array = null; p.st = 'zip'; }
  }
}
export const packed = () => packs.map((p) => [p.G.name, p.st, p.z.length]);
