// materials.js — shader patches on top of MeshStandardMaterial (keeps PBR, IBL, fog, shadows):
//   * Turbulence wind: travelling gust field + per-plant sway + per-leaf flutter (world space, instancing aware)
//   * Subsurface scattering: back-lit leaf transmission with saturation shift
//   * Alpha mask with mip-level coverage preservation (leaves don't dissolve at distance) + alpha-to-coverage
//   * Foliage normals: no back-face flip so baked "canopy sphere" normals shade clusters as soft volumes
//   * Matching depth/distance materials so SOFT SHADOWS sway with the wind and respect leaf cut-outs
import * as THREE from 'three';

export function createSharedUniforms() {
  return {
    uTime: { value: 0 },
    uWindDir: { value: new THREE.Vector2(1, 0.35).normalize() },
    uWindStrength: { value: 1.0 },
    uGustFreq: { value: 0.12 },
    uSunDirView: { value: new THREE.Vector3(0, 1, 0) },
    uSunColor: { value: new THREE.Color(1, 0.95, 0.85) },
    uSnow: { value: 0 },   // 0..1 snow cover on up-facing foliage / bark (kit.snow = x)
  };
}

const WIND_PARS = /* glsl */`
attribute vec3 aWind;               // x: sway amplitude (m), y: flutter weight, z: phase 0..1
uniform float uTime, uWindStrength, uGustFreq;
uniform vec2 uWindDir;
float fHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float fNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(fHash(i), fHash(i+vec2(1,0)), f.x), mix(fHash(i+vec2(0,1)), fHash(i+vec2(1,1)), f.x), f.y); }
// Turbulence: gust fronts travel along the wind direction; fbm breaks up the fronts.
float fGust(vec2 p){
  vec2 q = p * uGustFreq - uWindDir * uTime * 0.9;
  float n = fNoise(q) * 0.6 + fNoise(q * 2.3 + 7.1) * 0.3 + fNoise(q * 5.1 - 3.7) * 0.1;
  return smoothstep(0.25, 0.85, n);
}
vec3 foliageWind(vec3 wp, vec3 root, vec3 aw, float scale){
  float gust = fGust(root.xz);
  float amp = aw.x * scale * uWindStrength;
  vec3 d = vec3(uWindDir.x, 0.0, uWindDir.y) * amp * (0.25 + 1.1 * gust);
  float ph = dot(root.xz, vec2(0.37, 0.71)) + aw.z * 0.6;
  d.xz += vec2(sin(uTime * 1.3 + ph * 6.2831), cos(uTime * 1.1 + ph * 4.0)) * amp * (0.18 + 0.25 * gust);
  float fl = sin(uTime * (7.0 + aw.z * 5.0) + aw.z * 40.0 + dot(wp, vec3(2.1, 3.3, 1.7)));
  d += vec3(0.35, 1.0, 0.35) * fl * aw.y * scale * 0.035 * uWindStrength * (0.35 + gust);
  d.y -= length(d.xz) * min(1.0, amp) * 0.35;  // arc, don't stretch
  return d;
}
`;

const WIND_VERTEX = /* glsl */`
#include <begin_vertex>
{
  mat4 fM = modelMatrix;
  #ifdef USE_INSTANCING
    fM = modelMatrix * instanceMatrix;
  #endif
  vec3 fRoot = (fM * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 fWp = (fM * vec4(transformed, 1.0)).xyz;
  float fScale = length(fM[1].xyz);
  vec3 fD = foliageWind(fWp, fRoot, aWind, fScale);
  transformed += inverse(mat3(fM)) * fD;
}
`;

function patchWind(shader, uniforms) {
  Object.assign(shader.uniforms, {
    uTime: uniforms.uTime, uWindDir: uniforms.uWindDir, uWindStrength: uniforms.uWindStrength, uGustFreq: uniforms.uGustFreq,
  });
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\n' + WIND_PARS)
    .replace('#include <begin_vertex>', WIND_VERTEX);
}

function patchFoliageFragment(shader, uniforms, opts) {
  Object.assign(shader.uniforms, {
    uSunDirView: uniforms.uSunDirView, uSunColor: uniforms.uSunColor,
    uSSS: { value: opts.sss ?? 1.0 }, uBackTint: { value: opts.backTint ?? 0.82 },
  });
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform vec3 uSunDirView; uniform vec3 uSunColor; uniform float uSSS, uBackTint;')
    // mip-aware alpha: keep coverage when the texture is minified
    .replace('#include <map_fragment>', /* glsl */`
      #include <map_fragment>
      #ifdef USE_MAP
      {
        vec2 tsz = vec2(textureSize(map, 0));
        vec2 dx = dFdx(vMapUv * tsz), dy = dFdy(vMapUv * tsz);
        float mip = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy))));
        diffuseColor.a *= 1.0 + mip * 0.22;
      }
      #endif
      if (!gl_FrontFacing) diffuseColor.rgb *= vec3(uBackTint, uBackTint * 1.02, uBackTint * 0.8);`)
    // foliage normals: don't flip on back faces (baked volumetric normals stay coherent)
    .replace('#include <normal_fragment_begin>', /* glsl */`
      float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
      vec3 normal = normalize( vNormal );
      #if defined( USE_NORMALMAP_TANGENTSPACE )
        mat3 tbn = getTangentFrame( - vViewPosition, normal, vNormalMapUv );
      #endif
      vec3 nonPerturbedNormal = normal;`)
    // subsurface scattering / translucency
    .replace('#include <lights_fragment_end>', /* glsl */`
      #include <lights_fragment_end>
      {
        vec3 V = normalize(vViewPosition);               // fragment -> camera
        vec3 L = normalize(uSunDirView);                 // fragment -> sun
        float forward = pow(clamp(dot(-V, L), 0.0, 1.0), 5.0);        // looking toward the sun through leaves
        float backside = clamp(dot(-normal, L), 0.0, 1.0);             // facets turned away from the sun
        vec3 transColor = pow(max(diffuseColor.rgb, 1e-4), vec3(1.25)) * vec3(1.5, 1.75, 0.7);
        reflectedLight.directDiffuse += transColor * uSunColor * uSSS * (forward * 1.6 + backside * 0.45);
      }`);
}

/** Snow cover: whitens up-facing fragments (world normal from view-space vNormal), broken up by a cheap hash. */
export function patchSnow(shader, uniforms) {
  shader.uniforms.uSnow = uniforms.uSnow;
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uSnow;')
    .replace('#include <map_fragment>', `#include <map_fragment>
      if (uSnow > 0.0) {
        vec3 wN = normalize((vec4(vNormal, 0.0) * viewMatrix).xyz);
        if (!gl_FrontFacing) wN = -wN;
        float n = fract(sin(dot(floor(gl_FragCoord.xy / 3.0), vec2(12.9898, 78.233))) * 43758.5453);
        float cover = smoothstep(-0.3, 0.25, wN.y + (n - 0.5) * 0.35) * uSnow;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.97), cover);
      }`);
}

/**
 * Seasonal tint support: a warm vertex colour (r > g: autumn, straw, dry, pink/red blooms, berries) first
 * desaturates the green atlas texel, so the tint reads as a true hue (orange/brown/red) instead of olive.
 */
export function patchWarmTint(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    #ifdef USE_COLOR
      float warm = clamp((vColor.r - vColor.g) / max(vColor.r, 1e-3) * 2.2, 0.0, 1.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.35, 0.55, 0.1))) * 1.5, warm);
    #endif`);
}

/** Creates the four kit materials + their shadow (depth/distance) twins. */
export function createMaterials({ atlas, bark, uniforms, alphaToCoverage = false }) {
  const leaf = new THREE.MeshStandardMaterial({
    map: atlas.map, normalMap: atlas.normalMap, normalScale: new THREE.Vector2(0.6, 0.6),
    vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.45, alphaToCoverage,
    roughness: 0.62, metalness: 0.0, envMapIntensity: 0.8,
  });
  leaf.onBeforeCompile = (s) => { patchWind(s, uniforms); patchFoliageFragment(s, uniforms, { sss: 1.0 }); patchWarmTint(s); patchSnow(s, uniforms); };
  leaf.customProgramCacheKey = () => 'foliage-leaf';

  const barkMat = new THREE.MeshStandardMaterial({
    map: bark.map, normalMap: bark.normalMap, normalScale: new THREE.Vector2(1.3, 1.3),
    vertexColors: true, roughness: 0.92, metalness: 0,
  });
  barkMat.onBeforeCompile = (s) => { patchWind(s, uniforms); patchSnow(s, uniforms); };
  barkMat.customProgramCacheKey = () => 'foliage-bark';

  const pot = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
  const glaze = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0, envMapIntensity: 1.2 });

  const depth = (withMap) => {
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: withMap ? atlas.map : null, alphaTest: withMap ? 0.45 : 0, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => patchWind(s, uniforms); m.customProgramCacheKey = () => 'foliage-depth-' + withMap; return m;
  };
  const dist = (withMap) => {
    const m = new THREE.MeshDistanceMaterial({ map: withMap ? atlas.map : null, alphaTest: withMap ? 0.45 : 0, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => patchWind(s, uniforms); m.customProgramCacheKey = () => 'foliage-dist-' + withMap; return m;
  };
  return {
    leaf, bark: barkMat, pot, glaze,
    depth: { leaf: depth(true), bark: depth(false) },
    distance: { leaf: dist(true), bark: dist(false) },
  };
}

/** Attach the right shadow materials to a mesh using a kit material. */
export function wireShadows(mesh, mats, key) {
  mesh.castShadow = true; mesh.receiveShadow = true;
  if (key === 'leaf' || key === 'bark') {
    mesh.customDepthMaterial = mats.depth[key];
    mesh.customDistanceMaterial = mats.distance[key];
  }
}
