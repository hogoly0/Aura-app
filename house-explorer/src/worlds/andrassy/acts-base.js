// What the things to do share with the rest of the world, plus one addition to the shining material: lamp shades go dark with their room.
import { M, LIGHT } from './kit.js';
export { THREE, Batch, M, LIGHT, at, loose, paint, poster, posterPart, atlas, world, block, blockAt, footing, canStep, interactive, Y } from './kit.js';
export { B as B_ } from './house.js';
export { F } from './place.js';
const ROW = 11;
/** how far the lamps of room i are turned down: kept in the free fourth value of its ambient row, where every shade reads it */
export function dimRoom(i, k) { LIGHT.tRoom.value.image.data[(i * ROW + 2) * 4 + 3] = Math.max(-0.6, 1 - k); LIGHT.tRoom.value.needsUpdate = true; }
export const adaptGlow = (() => { const m = M.glow, base = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { base.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ int gr = roomAt(vWPos + normalize(vLNrmW) * 0.02); if (gr < 255) totalEmissiveRadiance *= max(0.0, 1.0 - texelFetch(tRoom, ivec2(2, gr), 0).a); }'); }; m.customProgramCacheKey = () => `${key}|dim`; return true; })();
