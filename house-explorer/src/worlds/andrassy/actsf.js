// All the things to do in the older homes: called last, when every piece of furniture stands in its place.
import { runCuts } from './acts-kit.js';
import { actsFlats1 } from './acts-flats1.js';
export function furnishActs() { actsFlats1(); const lost = runCuts(); if (lost.length) console.error(`acts: ${lost.length} parts not found`, lost.map((j) => `${j.T.room} ${j.bx.map((v) => v.toFixed(2))}`).join(' | ')); return { spots: [] }; }
