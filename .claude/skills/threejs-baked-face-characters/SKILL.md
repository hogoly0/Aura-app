---
name: threejs-baked-face-characters
description: Build stylized, rigged 3D characters in three.js whose faces, markings and clothes are baked into the UV texture — chibi critters and mascots (cat, bear, bunny, panda, penguin), a serious adult collectible line, and a clay-toy human cast (sweater boy and girl, parents, grandparents, toddler, a diverse group of friends) with mesh hair, rigged fingers, shoes, a seamless trouser lap and pleated skirts. Exports working GLBs, renders turnarounds, hero shots, lineups and ensemble promo group shots, and changes expression and pose. Use when the user wants a cute or stylized 3D character, mascot, avatar or whole cast in three.js, a character matched to reference art, a "baked" or painted-on face, a GLB of such a character, or a group or promo composition of characters.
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

## Finished characters (gallery/ — the reference for "this style")
Every preset below works and was checked from five angles; use the images as the target look before inventing anything new.
All numbers are in `reference/working-numbers.md`.

| preset(s) | what it is | image |
|---|---|---|
| `cat`, `grayCat`, `bear`, `bunny`, `panda`, `penguin` | chibi toy critters (the original reference style) | `gallery/critters-lineup.jpg`, `gallery/cat-hero.jpg`, `gallery/cat-vs-reference.jpg` |
| `catAdult(Male)`, `smokeyAdult(Male)`, `bearAdult(Male)`, `penguinAdult(Male)` | serious adult collectible line, female + male | `gallery/adult-toy-vs-adult.jpg`, `gallery/adult-female-vs-male.jpg` |
| `humanKid`, `humanAdult`, `humanAdultMale` | first painted-hair humans | `gallery/humans-kid-vs-adult.jpg` |
| `sweaterBoy` | THE clay-toy human: mesh hair, rigged hands, shoes, seamless lap, gravity trouser drape | `gallery/sweater-boy-turnaround.jpg`, `gallery/sweater-boy-hero.jpg`, `gallery/sweater-boy-rig-poses.jpg` |
| `sweaterGirl` | bob + clay pigtails with scrunchies, pleated skirt, knee socks, Mary Janes | `gallery/sweater-girl-turnaround.jpg` |
| `sweaterDad`, `sweaterMom` | `grownUp()` parents | `gallery/sweater-family.jpg` |
| `sweaterGrandpa`, `sweaterGrandma`, `sweaterToddler` | glasses, moustache, bald crown, coiled bun, toddler sprout | `gallery/extended-family.jpg`, `gallery/grandpa-face.jpg` |
| `friendKofi`, `friendAmara`, `friendLeo`, `friendMei`, `friendSam` | diverse friends: afro (curls mode), braids, freckles + glasses, top bun, spiky hair | `gallery/friends-lineup.jpg`, `gallery/friends-happy.jpg`, `gallery/friends-turnarounds.jpg` |
| `demo/group.html` | ensemble promo shot: 12 characters, classroom set, depth rows, poses | `gallery/group-shot.jpg` |
| `xmasBoy`, `xmasGirl`, `xmasDad`, … `xmasSam` (+ `group.html?festive`) | festive winter outfits: fair-isle knits, beanies, Santa hats, scarves, earmuffs, antlers; decorated classroom | `gallery/festive-lineup.jpg`, `gallery/group-shot-festive.jpg` |
| `harmanBence`, `harmanZsiga`, `harmanTopi`, `harmanEtus`, `harmanGomboc` + variants + family (import `lib/harman.js`; scene: `demo/harman.html`) | "Hárman a házban" story family: clay noses, scowling burglars, coat, robe, courier vest, curlers, binoculars, dachshund | `gallery/harman-szereplok.jpg`, `gallery/harman-valtozatok.jpg`, `gallery/harman-jelenet.jpg`, `gallery/harman-csaladi-foto.jpg`, `gallery/harman-csalad.jpg`, `gallery/harman-csalad-hatul.jpg` |
| Two characters touching: 16 interactions (import `lib/interact.js`; demo: `demo/interact.html?i=oleles`) | hug, lifted hug, side hug, handshake, high five, fist bump, holding hands, handover, whisper, shoulder pat, hair ruffle, scolding, grab from behind, back to back, comforting, carrying the dog | `gallery/harman-interakciok.jpg` |

**Palette rule for the human cast:** one deep muted shade (navy #1c2742, burgundy #5e1f2b, bottle green #1d3a2e, ochre #8a5a1a, plum #3a2540, brown #6b4a35) paired with cream #ecdcc8 / oat #e6d8c0. Pastels read "too pale". One bright accent (Sam's red) per group at most.

## Quick start in a fresh sandbox
```bash
mkdir -p /tmp/w && cd /tmp/w && npm i three@0.187.0 playwright   # Chromium: npx playwright install chromium (if not preinstalled)
export THREE_DIR=/tmp/w/node_modules/three                       # shoot.mjs serves three from here (CDN often blocked)
cd <skill dir>
node scripts/shoot.mjs "demo/turnaround.html?preset=sweaterBoy&cam=0,2.3,15.5&target=0,2.05,0" out/boy.png 1600 700
node scripts/shoot.mjs "demo/lineup.html?presets=sweaterBoy,sweaterGirl&expr=happy" out/pair.png 1200 800
READY_TIMEOUT=580000 WAIT=1500 node scripts/shoot.mjs demo/group.html out/group.png 1920 1086
SAVE_GLB=out/boy.glb node scripts/shoot.mjs "demo/glb-roundtrip.html?preset=sweaterBoy" out/rt.png 600 600   # GLB export
```
If node `import` of lib/*.js is needed (numbers only), symlink node_modules next to lib/. Each human bake takes ~5 s; a 12-character
group shot ~65 s. Always look at the PNG after each change.

## Files
```
lib/bake.js      generic UV-space baker: rasterize triangles → painter(pos, normal, uv) → CanvasTexture
                 + weldNormals (fixes UV-seam normals), sampler (bilinear), hex() (sRGB-correct!)
lib/face.js      face art as 2D vector drawing in head units; expressions:
                 neutral | happy | blink | wink | surprised | sad (+ eyePatch, blush)
lib/critter.js   createCritter(overrides) → { root, parts, textures, setExpression(e), update(t, dt) }
                 CAT_PRESET = every working number (head, ears, body, arms, legs, feet, tail, colors)
lib/presets.js   every preset (critters, adult line, humans, sweater family, friends) + helpers merge/grownUp/bunCoil
lib/hair.js      mesh hair: shell of petal domes (tiers/extra), curls mode, tails (pigtails/braids/buns)
lib/rig.js       skeleton, SDF hands with fingers, shoes (Mary Jane strap), hand poses
lib/festive.js   seasonal outfits: fairIsle knit pattern, buildHat (beanie|santa), earmuffs, antlers, scarfGeometry
lib/gear.js      story wardrobe + props: clay nose, fedora, curlers, headlamp, goggles, vest, lapels, shawl, belt, binoculars, buildProp
lib/interact.js  two characters in contact: interact(name, A, B) -> { root, set(0..1) }, INTERACTIONS, snug / embrace / touch / clasp / palmTo
lib/grip.js      holding things: solveGrip (fingers close until contact), gripMatrix (prop seat), reach (arm IK + wrist direction)
lib/dog.js       four-legged rig (dachshund), same return shape; used when preset.species === 'dog'
lib/harman.js    the "Hárman a házban" family: registers presets + acting poses (import it for side effects)
lib/poses.js     POSES bind/fists/open/wave/point/walk/stride/cheer/armsOut/hop + applyPose
lib/studio.js    renderer + soft toy-photo lighting + contact shadows (STUDIO numbers)
lib/export.js    exportGLB / downloadGLB (textures embedded, sheen kept)
demo/turnaround.html   5-view model sheet (front, ¾, side, ¾ back, back)   ?preset=cat
demo/hero.html         orbit + idle animation with blinking                ?preset=bear&still&yaw=-0.3
demo/lineup.html       several presets side by side                       ?presets=cat,bear&expr=happy,wink&cam&target&fov&spacing
demo/pose.html         rig / pose test                                     ?preset=sweaterBoy&pose=bind,wave,stride
demo/group.html        ensemble promo shot in a classroom set              ?cast=preset:x:z:pose:expr:yaw:lift,...
demo/glb-roundtrip.html  bake → export → reload with GLTFLoader → render (proves the GLB works)
scripts/shoot.mjs      headless Playwright screenshots (SwiftShader WebGL)
scripts/compare.py     reference sheet on top, our render below
reference/             user reference images + working-numbers.md
gallery/               curated finished-character images (the style reference)
screenshots/, models/  (repo only) every iteration + exported GLBs — regenerate GLBs with glb-roundtrip.html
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

Adult penguins (`PENGUIN_BUILD` in lib/presets.js) use two things the toy penguin doesn't:
- **Blade flippers**: `arms.flipper: true` builds them with `flipperGeometry`. It is a lathe flattened by `flipX` (0.26), with `r` the root width, `tip` the tip width ratio (0.28) and `curve` sweeping the tip backward (0.1).
  - A capsule scaled flat looks like a stiff paddle and has a visible shoulder cap.
  - **Flippers attach automatically**: `sx` and `ex` are recomputed from the body's real radius (`bodyRadiusAtY`).
    - The root goes `inset` (0.03) inside the surface at `sy`.
    - The tip is aimed at surface + blade half-thickness + `gap` (0.12) at `ey`, so the tip flares out a little like the toy.
    - A fixed `sx` on a tapered body leaves a big floating gap. `attach: false` switches this off.
- **Hidden legs and a pear body**: legs top 0.3 at x 0.14, which keeps them inside the body. The body goes from y0 0.02 to y1 2.32 (runs up under the head, so no neck), with pow 0.32 (flattish bottom), `hips` 0.2 (a bulge at 28% height) and taper 0.38.
  - The feet are pushed forward (fwd 0.3, stretch 0.9) so only the toes show.
  - Don't sink y0 below 0: the shadow-catcher floor doesn't hide geometry.
- `beak: { enabled, y, droop, h, r, flat, color }`: a 3D beak or snout grown out of the face with the same seamless method as the ears. Pair it with `face: { nose: 'none', mouth: 'none' }`.
- `faceMask: { color, zCut, lobes: [[cx, cy, rx, ry, mirror], ...] }`: a two-tone face (penguin, raccoon, husky). Lobes are ellipses in head units; `zCut` keeps the mask on the front.
- `face.brows: false` hides the brows. `colors.foot` gives the feet their own color (orange penguin feet), separate from `colors.paw`.
- `arms.flipX` / `arms.flipZ` flatten the arms into flippers, and a negative `arms.paw` tapers them to a point.
- Grown features only push vertices on the side of the head they face. The footprint runs straight through the head, so without that check the far side gets pushed too (the orange spot on the back of the penguin's head).

## Adult / serious line (not toylike)

Presets `catAdult`, `smokeyAdult`, `bearAdult`, `penguinAdult` build on the shared `ADULT` body plan in `lib/presets.js`:
`adult({...species overrides})`. Render them with `&studio=moody`. Compare: `screenshots/final-toy-vs-adult.png`.

What makes a figure read as "adult" rather than "toy" (in order of impact):
1. **Eyes**: `face.eyeStyle: 'almond'`. They are small (eyeRY 0.15 vs 0.245), wider than tall, and the outer corner is tilted up (`eyeTilt`).
   - The **upper lid is the top of the opening**. `lidDrop` 0.42 cuts the top of the iris and gives the heavy-lidded, unimpressed look; a big round fully-visible iris reads as a baby.
   - The iris is coloured with a dark rim and a light center. The pupil can be a `slit` (cats) or small and round.
   - Keep a single tiny catch-light (hlR ≈ 0.015). Big white catch-lights are what makes eyes "cute".
2. **Brows**: `browStyle: 'wedge'`. It is short, thick at the inner end and tapers outward, with `browTilt` 0.2–0.3 so the inner end is down.
   - Use `browColor`, a dark fur tone rather than black ink.
   - `shade` adds a soft brow-ridge shadow over the eyes.
3. **Mouth**: `mouth: 'flat'`, a short philtrum plus near-straight lips with slightly dropped corners (`mouthDown`). Never the "ω".
   - Use `whiskerDots` and a small soft muzzle: `faceMask` lobes with `soft: 0.22`. The toy's "everything below a line" muzzle makes a baby jaw.
4. **Proportions**:
   - `head.scale` 0.6–0.66, about 1:4.5 heads (toy is 1:2.5).
   - Long legs: `legs.top` 1.08, with the body from y0 0.78 to y1 2.12.
   - Body profile `chest` 0.16 / `waist` 0.05.
   - Slim arms (r 0.1) and a slight head-down tilt (`tiltX` 0.08).
5. **Palette and material**: desaturated, darker fur (e.g. #8c6448 instead of #ea823a) and no blush.
   - Use a matte resin material: sheen 0.2, roughness 0.62, `clearcoat` 0.12.
   - The `moody` studio has a dark background and a hard warm side key plus a cool rim.
6. **Expressions** for almond eyes: `stern` (lids +0.17, brows down), `calm` (lids +0.36), `smirk` (one mouth corner up, asymmetric brows), `sad`, `blink`, `wink`, `surprised`.

### Female vs male (adult line)

Every adult species has two versions. `catAdult` is the female; `catAdultMale` ("Tom") is the male. The same goes for smokey, bear and penguin.
- `adult(SPECIES)` gives the female/default version. `male(SPECIES, extra)` layers `MALE` over `ADULT`, then adds the species colours.
- `male()` drops the species' build and eye numbers so they can't undo the male build.
- Compare them in `screenshots/final-adult-female-vs-male.png`.

| cue | female (ADULT) | male (MALE) |
|---|---|---|
| eye outer corner | `lidFlick: 1`. The eyeliner-like flick is the strongest "female" read. | `lidFlick: 0` |
| eyes | eyeRY 0.15, tilt 0.14 | narrower, level: eyeRY 0.115, tilt 0.04, lidDrop 0.46 |
| brows | browY 0.165, thick 0.055 | low and heavy, close to the eyes: browY 0.125, thick 0.085, W 0.24 |
| head | rx 0.77, cheek 0.1 | wide, jowly ("stud cheeks"): rx 0.85, cheek 0.24, squareness 2.5, chinFlat 0.14, scale 0.58 |
| torso | chest 0.16, waist 0.05, so it reads hourglass | V-shape: `shoulders` 0.26 (gaussian at t = 0.86), taper −0.16 (wider at the top), pow 0.26, no waist |
| arms/legs | r 0.1 / 0.15 | r 0.13 / 0.17, shoulders out at sx 0.42 |
| extras | — | optional `face.scar` line across one eye |

## Humans (kid toy + adult female/male)

The presets are `humanKid`, `humanAdult` (the woman, with a bun) and `humanAdultMale` (the man, with stubble), all on the same rig. Compare them in `screenshots/final-humans-kid-vs-adult.png`.
- **Skin** is `colors.fur`.
- **Clothes:**
  - `colors.body` is the top, `colors.limb` the sleeves, `colors.leg` the trousers, `colors.foot` the shoes and `colors.paw` the hands.
  - `body.beltY` paints trousers below it; `body.collarY` paints skin above it (the neck), and `collarV` cuts a V-neck (0 = crew neck).
  - `arms.cuff` (a fraction of the arm length) is where the sleeve ends: 0.5 = t-shirt, 0.86 = long sleeve.
- **Hips/trousers:**
  - Use `body.powBottom` 0.1, which gives a flat-bottomed pelvis (a separate profile power for the lower half).
  - The belt goes ABOVE the leg tops, and the legs are thick enough to meet under the torso.
  - Without this, the torso's rounded bottom reads as a "briefs" V between the legs.
- **Ears:** small `bear` domes turned sideways (`tilt` 1.42, flat 0.62), grown out of the head like the animal ears.
- **Nose:** a tiny skin-coloured `beak` (h 0.075–0.125). `beak.start: 9` stops it being painted.
- **Hair:** `P.hair` is a raised shell grown out of the head under `hairMask`.
  - The hairline runs front → side → back, with an optional `fringe` (bangs) and a side `part`.
  - `thick` is the thickness, `top` adds extra volume on the crown, `edge` sets how soft the hairline is, and `taper` thins it toward the nape.
  - The same mask paints it, with strand streaks.
  - `P.bun` is a dome grown up and back out of the head.
- **Mouths:** `smile` (one arc, toy) and `lips` (filled lips plus a line, adult).
- **Stubble:** a low-alpha, soft `faceMask` lobe on the jaw.

**GLB export:** `exportGLB` bakes `material.sheen` into `sheenColor`. glTF has no sheen intensity, so without this a reloaded model gets sheen 1, which put a skin-coloured haze over the dark clothes. All models in `models/` were re-exported with this fix.

## Pitfalls (each one happened during development)
- **Colors:** `new THREE.Color(h).r` is linear. Writing it into canvas texels turns orange into red. Use `hex()` from bake.js.
- **Pink or washed fur:** sheen 1.0 with a pale sheenColor washes the fur out. Use sheen ≈0.55 tinted with the fur hue.
- **Tone mapping:** use Neutral. ACES shifts the hue of baked albedo, and AgX desaturates it.
- `PCFSoftShadowMap` was removed in r187. Use PCF with `shadow.radius`, plus contact-shadow blobs. VSM left light-bleed rings.
- The face fades out on grazing normals. Without that it streaks across the sides of the head.
- Draw brows as filled crescents. Stroked arcs come out thin with blobby ends.
- Edit presets carefully: a `//` comment placed before a closing `}` on the same line breaks the module. `shoot.mjs` exits on page errors so you notice.
- In headless Chromium, launch with `--use-angle=swiftshader --enable-unsafe-swiftshader`. A full turnaround takes 30–90 s, so allow for that in timeouts.

## Rig, hands, shoes, mesh hair (sweaterBoy)
Every character is now **rigged** (one `THREE.Skeleton`, bind pose = modelled pose):
`hips › spine › chest › head(› headPivot: head + hair meshes)`, `chest › upperArm.L/R › lowerArm › hand › {thumb,index,middle,ring,pinky}0..2`,
`hips › upperLeg.L/R › lowerLeg › foot(› shoe)`. Body/arms/legs/hands are `SkinnedMesh`es (weights blended along each limb);
head, hair and shoes ride their bone rigidly. `createCritter` returns `bones`, `skeleton`, `setHandPose('.L'|'.R', {curl, thumbCurl, spread, fingers:{index:0}})`.
- **Clone with `SkeletonUtils.clone`** (plain `clone()` leaves copies bound to the original skeleton — they render in the wrong place).
- Breathing moves the `chest` bone (scaling a SkinnedMesh object does nothing in attached bind mode).
- `lib/poses.js`: POSES bind/fists/open/wave/point/walk/stride + `applyPose(bones, pose, w, P, t)`; `demo/pose.html?pose=bind,open,wave,point,stride` (add `&anim`).
- **Hands** (`hands.enabled`, lib/rig.js HAND_DEFAULTS): palm ellipsoid + wrist stub + 5×3 capsule segments whose round ends sit
  ON the joint centres → bending is a gapless ball joint; each segment is rigid to its bone. Fingers curl about cross(boneDir, palmNormal).
  Sleeve gets `openEnd` (flattened capsule end) and the hand bone sits `sleeveIn` inside it. Thumb opposition sign: rotate about +Y by sign(palmN.x)·k.
- **Shoes** (`shoes.enabled`, SHOE_DEFAULTS): superellipsoid upper over a lipped sole band with a welt groove (vertex colours), child of
  the foot bone; the leg lathe becomes a plain trouser tube whose closed bottom ends inside the shoe.
  `legs.drape` raycasts each trouser column down onto the shoe so the hem rests on it with gravity (see working-numbers v4).
- **Lap / seat** (`legs.seat`): a separate mesh over both thighs whose bottom ring equals the two leg tubes (smooth-union blend → 0) — legs stay separate below it and still walk. Match its top to the sweater's flat hem (`body.hipIn`, `zBottom`).
- **Girl variant** (`sweaterGirl` = merge(sweaterBoy, overrides)): bob via hair front/frontW/side/back, clay pigtails via `hair.mesh.tails`
  (tube with strand lobes + tie torus, merged into the hair mesh), `P.skirt` pleated skirt (top footprint = the sweater's flat hem),
  `legs.sock` knee socks, `shoes.strap` Mary Janes, `face.lashes` + `blush`. Painters receive uv as a Vector2 (uv.x, uv.y).
- **Parents / grown-ups**: `grownUp(kid, legK, torsoK, overrides)` remaps all heights of a kid preset (longer legs + torso, same head) — `sweaterDad`, `sweaterMom`. Keep the kid's ratios scaled by body.r/.45 (legs x, r), zBottom .6, and raise hipIn ≈ +.11 (boy .84 → adult .95), so the knit hem stays wider than the lap on the taller torso (see working-numbers "Adult hem ↔ trouser join").
- **Relatives / accessories**: `grownUp(kid, k<1 or >1, …)` also makes toddlers; `P.glasses` (torus rims on the painted eyes) and `P.moustache` (one tapered tube on the face) are head-pivot meshes; `tier.skipFront` gives a bald crown; `bunCoil()` spiral tail = coiled bun.
- **Friends / diverse cast**: merge a kid preset and change skin (`colors.fur/paw/earInner`), hair silhouette, palette and one accessory — `friendKofi` (afro = `hair.mesh.curls`, a Fibonacci field of round clay domes), `friendAmara` (braids = tails with twist 5, groove .34), `friendLeo` (`face.freckles`, glasses), `friendMei` (top bun), `friendSam` (spiky tiers, `mouth:'grin'`). Numbers: reference/working-numbers.md "Friends cast".
- **Group / promo shot**: `demo/group.html` stages the cast in a classroom set: grown-ups on a riser, friends in the gaps, leads big in front, each with its own pose (`cheer`, `armsOut`, `hop`, `wave`, `point`) and the happy face. Every face needs its own screen slot (x/(camZ-z)). Render with READY_TIMEOUT=580000. Numbers: working-numbers "Group / ensemble shot".
- **Festive / seasonal outfits** (lib/festive.js): `knit.pattern` (fair-isle snowflake band on the body and sleeves), `hat` (beanie | santa), `earmuffs`, `antlers`, `scarf`. A hat squashes the hair SHELL under it (`P.hairClamp`, "hat hair") so nothing pokes through. Presets `xmas<Name>`; `group.html?festive`. Numbers: working-numbers "Festive / winter outfits".
- **Story families** (lib/harman.js is the template): derive each character from `grownUp(...)`, give the family one shared trait (here: a clay nose of its own shape), add wardrobe from lib/gear.js, register into PRESETS / POSES. Villain faces: `face.lid`. Numbers: working-numbers "Hárman a házban".
- **Characters touching each other** (lib/interact.js): `const I = interact('oleles', A, B); scene.add(I.root); I.set(t)` works with any two humans from createCritter, t = 0 apart … 1 in contact. Never place hugs by eye: bodies slide together until the meshes meet, hands are raycast onto the partner's surface. New interaction = one entry in INTERACTIONS. Check it from the front AND the back (`&az=`) and scrubbed (`&w=0,0.35,0.7,1`). Numbers: working-numbers "Interactions".
- **Held objects** (lib/grip.js, GRIPS in gear.js): never place a prop by eye. Handles = `wrap` (all fingers round it), paper / phone / book = `pinch` at the thin edge. Pose the arm with `reach` (where the hand is, where fingers and palm point) so the front faces the right viewer. Numbers: working-numbers "Holding objects"; `gallery/harman-fogasok.jpg`.
- **Fist rule**: smooth-union inside a finger and finger→palm, HARD min between fingers — else a fist fuses into a blob.
- **Hair as its own mesh** (`hair.mesh`, lib/hair.js). Default **shell mode** = ONE sphere-topology mesh whose radius is
  cap + max over "petal" domes (leaf footprint, elliptical section `sqrt(1-(lat/w)^2)`, soft 0.05 lip). This is what reads as
  sculpted clay: thick rounded lock edges, a crease wherever two petals meet (darkened in vertex colours), no intersecting slivers.
  `mode:'locks'` (separate lens-section lock meshes) was tried first: it looks like paper blades / sliver artifacts — avoid.
  Tiers go crown→hairline; upper tiers get more `lift` so their tips shingle over the next tier; thick ≈ 0.5–0.6 × lock width.
  With a hair mesh, nothing hair-related is painted on the head texture and areas between lock tips tuck INTO the head
  (no scalp paint / cap strip): those showed as dark patches peeking under the fringe.
- **Clothes details** (sweaterBoy): `body.crew` = separate ribbed crewneck ring; `neck` = skin cylinder skinned chest→head;
  `arms.puff/gather` = sleeve balloons over the forearm and gathers into the cuff band; `legs.flare` = wide-leg trousers,
  `legs.crease` = pressed crease painted front/back; `body.under` = step the torso in below the hem (optional).
- **Seamless hands** (lib/rig.js buildHand): one SDF smooth-union surface (surface nets) skinned by distance to each finger
  segment — fingers grow out of the palm with a soft web, no intersection creases; fingers still bend on their bones.
- **Body side profile**: `body.zBottom` tapers the front-back depth toward the hem so the torso flows into the legs;
  pair it with `legs.tuckY/tuck` so the leg tops stay hidden inside the sweater.
