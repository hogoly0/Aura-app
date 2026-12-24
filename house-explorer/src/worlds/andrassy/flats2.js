// Second-floor flats: "II. em. 1." (flats2-a.js) and the painter's flat "II. em. 2." (flats2-b.js); parts in flats2-kit.js, pictures in flats2-art.js.
import { furnishA } from './flats2-a.js';
import { furnishB } from './flats2-b.js';
export function furnishFlats2() { return { spots: [...furnishA(), ...furnishB()] }; }
