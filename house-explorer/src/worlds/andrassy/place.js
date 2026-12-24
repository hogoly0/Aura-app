// Furniture: props placed into rooms. Front of a prop = its +z; rot turns it (0 = faces the street side +z, PI = faces the courtyard).
import { Batch, PROPS, at, blockAt, world, poster, Y } from './kit.js';
import { roomById } from './house.js';
import { HOMES } from './homes.js';
export const F = { 0: new Batch('butor0'), 1: new Batch('butor1'), 2: new Batch('butor2'), 3: new Batch('butor3'), v0: new Batch('butor-v0'), v1: new Batch('butor-v1'), v2: new Batch('butor-v2'), ...Object.fromEntries(HOMES.flatMap((h) => h.keys.map((k) => [k, new Batch('butor-' + k)]))), yard: new Batch('butor-udvar') };
export const mk = (w, d, h, build, x = {}) => ({ w, d, h, build, ...x });
/**
 * put(room, id, prop, x, z, rot, opts): prop = spec from mk() / fine.js, or the name of an engine prop (opts.p = its options).
 * opts: y = height above the floor, on = stands on something else (no collision), rug, free = may overlap (hanging lamp, chair under a table), solid = false: no collision
 */
export function put(room, id, prop, x, z, rot = 0, o = {}) {
  const r = roomById[room], lvl = r ? r.lvl : 0, spec = typeof prop === 'string' ? PROPS[prop](o.p || {}) : prop, b = F[r ? lvl : 'yard'], y = (r ? Y[lvl] : 0) + (o.y || 0), y0 = y + (spec.y0 || 0);
  b.place(spec, x, y, z, rot, o.scale || 1); const it = { id, room, lvl, x, z, w: spec.w, d: spec.d, rot, y0, y1: y + spec.h, on: !!o.on, rug: !!o.rug || spec.h < 0.03, free: !!o.free }; world.items.push(it);
  if (!it.on && !it.rug && o.solid !== false && it.y0 < Y[lvl] + 1.7 && it.y1 > Y[lvl] + 0.1) blockAt(x, z, spec.w - 0.02, spec.d - 0.02, rot, it.y0, it.y1, id); return it;
}
/** against a wall: side N (z min), S (z max, street), W (x min), E (x max); along = x or z of the middle; gap = distance from the wall (skirting is 2.2 cm) */
export function wallPut(room, id, prop, side, along, o = {}) {
  const r = roomById[room], spec = typeof prop === 'string' ? PROPS[prop](o.p || {}) : prop, [x0, z0, x1, z1] = r.r, e = spec.d / 2 + (o.gap ?? 0.025);
  return side === 'N' ? put(room, id, spec, along, z0 + e, 0, o) : side === 'S' ? put(room, id, spec, along, z1 - e, Math.PI, o) : side === 'W' ? put(room, id, spec, x0 + e, along, Math.PI / 2, o) : put(room, id, spec, x1 - e, along, -Math.PI / 2, o);
}
/** picture on a wall (canvas drawing, shared atlas): along = x or z of the middle, y = height of the middle above the floor; frame = colour or null */
export function picture(room, side, along, y, w, h, draw, { px = 180, frame = '#6b4a2a', fw = 0.05, glow = 0, key = null } = {}) {
  const r = roomById[room], [x0, z0, x1, z1] = r.r, T = side === 'N' ? at(along, 0, z0, 0) : side === 'S' ? at(along, 0, z1, Math.PI) : side === 'W' ? at(x0, 0, along, Math.PI / 2) : at(x1, 0, along, -Math.PI / 2), Yc = r.y0 + y;
  if (frame) { const g = F[r.lvl].to().frame(T), c = { c: frame, s: 'wood' }, a = w / 2 + fw, b = h / 2 + fw; g.box(-a, Yc - b, 0, -w / 2 + 0.004, Yc + b, 0.035, c, 'k'); g.box(w / 2 - 0.004, Yc - b, 0, a, Yc + b, 0.035, c, 'k'); g.box(-w / 2, Yc - b, 0, w / 2, Yc - h / 2 + 0.004, 0.035, c, 'k'); g.box(-w / 2, Yc + h / 2 - 0.004, 0, w / 2, Yc + b, 0.035, c, 'k'); }
  poster(T, 0, Yc, (frame ? 0.012 : 0.006) + (r.tiled ? 0.012 : 0), w, h, px, draw, { glow, key });
}
/** contact shadows live under every item that stands on the floor (made in main.js from world.items) */
