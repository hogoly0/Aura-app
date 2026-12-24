// All the things to do in the older homes: called last, when every piece of furniture stands in its place.
import { runCuts } from './acts-kit.js';
import { actsFlats1 } from './acts-flats1.js';
import { actsFlats2 } from './acts-flats2.js';
import { actsShops } from './acts-shops.js';
import { actsYard } from './acts-yard.js';
import { actsPent } from './acts-pent.js';
import { actsVilla } from './acts-villa.js';
import { actsLights } from './acts-lights.js';
export function furnishActs() { actsFlats1(); actsFlats2(); actsShops(); actsYard(); actsPent(); actsVilla(); actsLights(); const lost = runCuts(); if (lost.length) console.error(`acts: ${lost.length} parts not found`, lost.map((j) => `${j.T.room} ${j.bx.map((v) => v.toFixed(2))}`).join(' | ')); return { spots: [] }; }
