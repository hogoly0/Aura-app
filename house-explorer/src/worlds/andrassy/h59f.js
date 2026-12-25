// No. 59., the botanist's home: furniture, plants, light and everything one can do there (h59a: gate, entrance, salon, seeds; h59g: orangery, kitchen; h59b: bath, bedroom, study).
import { spots, buildLamps59 } from './h59k.js';
import * as A from './h59a.js';
import * as G from './h59g.js';
import * as R from './h59b.js';
import { GUESTS } from './pentf.js';
import { flushPictures } from './h59p.js';
export function furnish59() { GUESTS.push({ x: -35.32, z: -11.45, r: 0, k: 4, y: 4.9 }); /* the botanist, looking for a book */ A.gate(); A.hallway(); A.salon(); A.seeds(); G.orangery(); G.kitchen(); R.bath(); R.bedroom(); R.study(); flushPictures(); buildLamps59(); return { spots }; }
