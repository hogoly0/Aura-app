// No. 61.: shell of the flat (rooms, walls, stairs, windows). Until it is built the house is a closed block.
import { building } from './facade.js';
import { HOUSES } from './city.js';
import { block, OPP } from './kit.js';
/** rooms as in villa.js, each with home: 'h61' and lvl: a storey key of homes.js */
export const ROOMS61 = [];
/** jump points outdoors: id: [label, x, z, yaw, floor height] */
export const OUT61 = {};
export function shell61({ B }) {
  const H = HOUSES.find((h) => h.id === '61'); building(B.out61, H.pts, H.S, { depth: 15.5 });
  block(-34, -1, -15.5, -12.6, 14, 0, 'haz'); void OPP;
}
