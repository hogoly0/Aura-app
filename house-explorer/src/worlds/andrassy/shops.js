// Fasor Antikvárium, Hársfa Cukrászda, gateway, staircase, courtyard and shop signs: parts in shops-*.js.
import { bookshop } from './shops-book.js';
import { patisserie } from './shops-cake.js';
import { gate, stair, yard, front } from './shops-yard.js';
export function furnishShops() { gate(); return { spots: [...bookshop(), ...patisserie(), ...stair(), ...yard(), ...front()].map((s) => ({ near: true, ...s })) }; }
