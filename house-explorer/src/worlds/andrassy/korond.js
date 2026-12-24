// Kodály körönd: the circus with its four palaces.
import { Batch } from './kit.js';
import { building } from './facade.js';
import { HOUSES, RING } from './city.js';
export function buildKorond(want) { return { batches: RING.filter(want).map((id) => { const h = HOUSES.find((q) => q.id === id), b = new Batch(id); building(b, h.pts, h.S); return b; }), spots: [] }; }
