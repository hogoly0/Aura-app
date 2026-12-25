// Pictures and signs of no. 52. live in an atlas of their own: the common one is full. own(fn) = every poster(), picture(), art() drawn by fn goes there; signs52() builds the mesh.
import { atlas, posterMesh } from './kit.js';
const mine = { cells: [], p: [], n: [], at: [], e: [], parts: [], height: 0 }, KEYS = Object.keys(mine); let deep = 0;
const swap = () => { for (const k of KEYS) { const v = atlas[k]; atlas[k] = mine[k]; mine[k] = v; } };
export function own(fn) { if (deep++ === 0) swap(); try { return fn(); } finally { if (--deep === 0) swap(); } }
export const signs52 = (renderer) => { const m = own(() => posterMesh(renderer)); m.name = 'atlas52'; return m; };
