// Snowy plants of the story world, grown by the threejs-foliage kit through engine/foliage.js.
import { growFoliage } from '../../engine/foliage.js';
import { LIGHT } from './kit.js';
/** the kit's materials know nothing of our street lamps: add the same outdoor lamp list, without a normal (leaves scatter) */
function lampLit(m) {
  const base = m.onBeforeCompile; m.userData.kitCompile = base; const key = m.customProgramCacheKey(), n = LIGHT.uOP.value.length;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); s.uniforms.uON = LIGHT.uON; s.uniforms.uOP = LIGHT.uOP; s.uniforms.uOC = LIGHT.uOC;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGP;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 gp = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\ngp = instanceMatrix * gp;\n#endif\nvGP = (modelMatrix * gp).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vGP; uniform int uON; uniform vec3 uOP[${n}]; uniform vec3 uOC[${n}];`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nfor (int i = 0; i < ${n}; i++) { if (i >= uON) break; vec3 d = uOP[i] - vGP; reflectedLight.directDiffuse += uOC[i] * 0.55 / (1.0 + dot(d, d) * 0.32) * diffuseColor.rgb; }`);
  };
  m.customProgramCacheKey = () => key + '-lamps';
}
export function plantAll(spots, { touch = false } = {}) {
  const items = spots.map((f, i) => ({ id: `plant${i}`, x: f.x, y: f.y, z: f.z, rot: 0, spec: { foliage: [{ ...f, x: 0, y: 0, z: 0 }] } }));
  const g = growFoliage(items, { touch, grass: false }); g.kit.snow = 1; g.kit.wind = { ...g.kit.wind, strength: 0.35 }; g.kit.lodBias = touch ? 0.35 : 0.7;
  lampLit(g.kit.materials.leaf); lampLit(g.kit.materials.bark); return g;
}
