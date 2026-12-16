---
name: threejs-baked-face-characters
description: Build stylized, toy-like 3D characters in three.js (chibi critters, mascots, vinyl or plush figures) whose faces, markings and patches are baked into the model's UV texture. Exports a working GLB, renders a turnaround and a hero shot, and blinks and changes expression. Use when the user wants a cute 3D character, mascot or avatar in three.js, a character matched to reference art or a turnaround sheet, a "baked face" or painted-on face, or a GLB of such a character.
---

# Three.js baked-face characters

Procedural chibi characters with **baked faces**. The eyes, brows, nose, mouth,
muzzle, belly patch and stripes are not extra geometry or decals. They are
painted into each mesh's own UV texture by a CPU rasterizer, so the model is one
clean mesh per part, exports to GLB unchanged and renders the same in any
engine.

Read `reference/working-numbers.md` before tuning anything. It holds every
proportion, color, light and material value that was verified against the
reference art, plus the mistakes to avoid.

## Files
```
lib/bake.js      generic UV-space baker: rasterize triangles → painter(pos, normal, uv) → CanvasTexture
                 + weldNormals (fixes UV-seam normals), sampler (bilinear), hex() (sRGB-correct!)
lib/face.js      face art as 2D vector drawing in head units; expressions:
                 neutral | happy | blink | wink | surprised | sad (+ eyePatch, blush)
lib/critter.js   createCritter(overrides) → { root, parts, textures, setExpression(e), update(t, dt) }
                 CAT_PRESET = every working number (head, ears, body, arms, legs, feet, tail, colors)
lib/presets.js   cat (reference tabby), grayCat, bear, bunny, panda, penguin
lib/studio.js    renderer + soft toy-photo lighting + contact shadows (STUDIO numbers)
lib/export.js    exportGLB / downloadGLB (textures embedded, sheen kept)
demo/turnaround.html   5-view model sheet (front, ¾, side, ¾ back, back)   ?preset=cat
demo/hero.html         orbit + idle animation with blinking                ?preset=bear&still&yaw=-0.3
demo/lineup.html       several presets side by side                       ?presets=cat,bear&expr=happy,wink
demo/glb-roundtrip.html  bake → export → reload with GLTFLoader → render (proves the GLB works)
scripts/shoot.mjs      headless Playwright screenshots (SwiftShader WebGL)
scripts/compare.py     reference sheet on top, our render below
reference/             user reference images + working-numbers.md
screenshots/           every iteration v01…v14 + final-*
models/tabby-cat.glb   exported example
```

## Use in an app
```js
import { createStudio } from './lib/studio.js';
import { createCritter } from './lib/critter.js';
import { PRESETS } from './lib/presets.js';
const { renderer, scene, camera, contact } = createStudio(container);
const cat = createCritter(PRESETS.cat);           // or overrides: { colors:{fur:'#...'}, face:{expression:'happy'} }
scene.add(cat.root); contact(0, 0);
renderer.setAnimationLoop((ms) => { cat.update(ms / 1000, 1 / 60); renderer.render(scene, camera); });
```
The page needs an import map for `three` and `three/addons/` (see the demos; pinned to three@0.187.0).
Baking takes about 1–2 s on the main thread. Build once and use `root.clone()` for crowds; clones share the textures.

## Workflow for a new character or a new reference image
1. **Measure the reference.** Crop the front view, then find the head width in px and set 1 unit = head-half-width-px / 0.8. Convert the eye center and radius, brow, nose, mouth, ear tip, chin, belly, paw and foot positions into units, and sample colors with PIL (lit areas, not shadows).
2. **Write a preset** in `lib/presets.js` that overrides only what differs from `CAT_PRESET`: `colors`, `head`, `ears`/`earType`, `body`, `arms`, `legs`, `feet`, `tail`, `muzzle`, `stripes`, `face`.
3. **Render and compare**, and keep each iteration as a numbered screenshot:
   ```bash
   npm i three@0.187.0   # anywhere, then point THREE_DIR at it (CDN may be blocked)
   THREE_DIR=/path/node_modules/three node scripts/shoot.mjs demo/turnaround.html?preset=x screenshots/vNN.png 1774 887
   python3 scripts/compare.py screenshots/vNN.png screenshots/vNN-compare.png
   DPR=2 THREE_DIR=... node scripts/shoot.mjs "demo/hero.html?still&preset=x" screenshots/hero.png 700 800
   ```
   Look at the image after every change. Fix the biggest visual difference first: silhouette and proportions, then colors, then face spacing, then markings, then light.
4. **Export** with `demo/glb-roundtrip.html` and `SAVE_GLB=models/x.glb`, and check that the reloaded model on the right matches the live one.
5. **Record** any new numbers that worked in `reference/working-numbers.md`.

## Adding markings or new species
- Markings are *painters*: plain functions of object-space position `p` and normal `n`, with edges softened by `smooth()`. Use `segDist` for stripes, ellipse distances for patches, and planar projections (front, side or back) to place them. Mask with `n.z` or `p.z` so front art never leaks round the back.
- New face features go in `face.js` as canvas drawing in head units. They project onto any head shape automatically.
- New part = geometry with non-overlapping UVs (Sphere, Lathe, Capsule, Tube all work) → `weldNormals(geo)` → `bakeTexture(geo, painter)` → `MeshPhysicalMaterial` via `furMaterial`. Rotate lathes and spheres so their UV seam faces the back.
- Ear shapes are lathe profiles in `earProfile` (cat, bear, bunny). They are turned into a height field and grown out of the head; there are no separate ear meshes.

## Seamless joins (no intersection lines)
- **Grow, don't stick.** A protrusion such as an ear or horn should be *displaced out of* the parent mesh: transform each vertex into the feature's local frame and push it along the feature axis by a height field H(footprint radius), eased to 0 at the rim. Make it additive to the parent surface, never a max against a fixed plane. Store the displacement as a vertex attribute and pass it to the painter (`bakeTexture(..., {extra:'lift'})`) to color the feature. See `headGeometry` and `earHeightField`.
- **One lathe per limb end.** A leg and its foot are one profile (sole → rim → ankle → column), and the foot is pushed forward by a deformation. Never put a separate ellipsoid foot on a capsule.
- After any change, inspect the joins with `demo/hero.html?still&cam=x,y,z&target=x,y,z` close-ups from the side and from behind.

## Non-mammal features (see the penguin preset)
- `beak: { enabled, y, droop, h, r, flat, color }`: a 3D beak or snout grown out of the face with the same seamless method as the ears. Pair it with `face: { nose: 'none', mouth: 'none' }`.
- `faceMask: { color, zCut, lobes: [[cx, cy, rx, ry, mirror], ...] }`: a two-tone face (penguin, raccoon, husky). Lobes are ellipses in head units; `zCut` keeps the mask on the front.
- `face.brows: false` hides the brows. `colors.foot` gives the feet their own color (orange penguin feet), separate from `colors.paw`.
- `arms.flipX` / `arms.flipZ` flatten the arms into flippers, and a negative `arms.paw` tapers them to a point.
- Grown features only push vertices on the side of the head they face. The footprint runs straight through the head, so without that check the far side gets pushed too (the orange spot on the back of the penguin's head).

## Pitfalls (each one happened during development)
- **Colors:** `new THREE.Color(h).r` is linear. Writing it into canvas texels turns orange into red. Use `hex()` from bake.js.
- **Pink or washed fur:** sheen 1.0 with a pale sheenColor washes the fur out. Use sheen ≈0.55 tinted with the fur hue.
- **Tone mapping:** use Neutral. ACES shifts the hue of baked albedo, and AgX desaturates it.
- `PCFSoftShadowMap` was removed in r187. Use PCF with `shadow.radius`, plus contact-shadow blobs. VSM left light-bleed rings.
- The face fades out on grazing normals. Without that it streaks across the sides of the head.
- Draw brows as filled crescents. Stroked arcs come out thin with blobby ends.
- Edit presets carefully: a `//` comment placed before a closing `}` on the same line breaks the module. `shoot.mjs` exits on page errors so you notice.
- In headless Chromium, launch with `--use-angle=swiftshader --enable-unsafe-swiftshader`. A full turnaround takes 30–90 s, so allow for that in timeouts.
