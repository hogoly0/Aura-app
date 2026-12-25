// No. 61., the painters' house: furniture, plants, light and everything one can do there (h61a: hall and atelier, h61g: kitchen and winter garden, h61u: upstairs).
import { spots, every, lightTick } from './h61c.js';
import * as A from './h61a.js';
import * as G from './h61g.js';
import * as U from './h61u.js';
import * as MS from './h61ms.js'; import { workshop } from './h61mw.js'; import * as MF from './h61mf.js'; import { buildDresses, buildPics } from './h61md.js'; // the fashion designer on the ground floor
export function furnish61() { A.hall(); A.entrance(); A.atelier(); G.kitchen(); G.garden(); U.library(); U.bedroom(); U.bath(); U.pottery(); U.darkroom(); MF.foyer(); MS.salon(); MF.fitting(); MF.wardrobe(); workshop(); MF.kitchen(); MF.bedroom(); MF.bath(); buildDresses('a0'); buildPics('a0'); every(lightTick); return { spots }; }
