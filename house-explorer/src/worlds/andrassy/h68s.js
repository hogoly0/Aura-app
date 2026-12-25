// Pictures of the chef's home (wallpaper, still lifes, labels) live in a small atlas of their own: the common one is full. own68(fn): every poster() drawn by fn goes there; the mesh joins the furniture of k1.
import { atlas, posterMesh } from './kit.js';
import { F } from './place.js';
const mine = { cells: [], p: [], n: [], at: [], e: [], parts: [], height: 0 }, KEYS = Object.keys(mine);
const swap = () => { for (const k of KEYS) { const v = atlas[k]; atlas[k] = mine[k]; mine[k] = v; } };
export function own68(fn) { swap(); try { const v = fn(); if (typeof document !== 'undefined') { const m = posterMesh(); m.name = 'atlas68'; m.raycast = () => {}; F.k1.objects.push(m); } return v; } finally { swap(); } }
