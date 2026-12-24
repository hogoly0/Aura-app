// No. 64.: shell of the flat (rooms, walls, stairs, windows). Until it is built the house is a closed block.
import { building } from './facade.js';
import { HOUSES } from './city.js';
import { block, OPP } from './kit.js';
/** rooms as in villa.js, each with home: 'h64' and lvl: a storey key of homes.js */
export const ROOMS64 = [];
/** jump points outdoors: id: [label, x, z, yaw, floor height] */
export const OUT64 = {};
export function shell64({ B }) {
  const H = HOUSES.find((h) => h.id === '64'); building(B.out64, H.pts, H.S, { depth: 15.5 });
  block(-8, -1, OPP, 14, 14, OPP + 15.5, 'haz');
}
