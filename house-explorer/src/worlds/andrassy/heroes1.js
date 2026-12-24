// Named palaces, group 1.
import { Batch } from './kit.js';
import { building } from './facade.js';
import { HOUSES, HERO1 } from './city.js';
/** want(id) = is this house asked for */
export function buildHeroes1(want) { return HERO1.filter(want).map((id) => { const h = HOUSES.find((q) => q.id === id), b = new Batch(id); building(b, h.pts, h.S); return b; }); }
