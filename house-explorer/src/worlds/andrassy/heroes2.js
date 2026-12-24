// Named palaces, group 2.
import { Batch } from './kit.js';
import { building } from './facade.js';
import { HOUSES, HERO2 } from './city.js';
/** want(id) = is this house asked for */
export function buildHeroes2(want) { return HERO2.filter(want).map((id) => { const h = HOUSES.find((q) => q.id === id), b = new Batch(id); building(b, h.pts, h.S); return b; }); }
