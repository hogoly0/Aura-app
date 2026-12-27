// Pictures and signs of the casino (no. 39.) live in an atlas of their own: the common one is full. own39(fn) = every poster(), picture() drawn by fn goes there; signs39() builds the mesh.
import { atlas, posterMesh } from './kit.js';
const mine = { cells: [], p: [], n: [], at: [], e: [], parts: [], height: 0 }, KEYS = Object.keys(mine); let deep = 0;
const swap = () => { for (const k of KEYS) { const v = atlas[k]; atlas[k] = mine[k]; mine[k] = v; } };
export function own39(fn) { if (deep++ === 0) swap(); try { return fn(); } finally { if (--deep === 0) swap(); } }
export const signs39 = (renderer) => { const m = own39(() => posterMesh(renderer)); m.name = 'atlas39'; return m; };
