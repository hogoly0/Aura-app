# Working numbers (verified in renders)

Every value below was tuned against `ref-cat-turnaround.png` / `ref-face.png`
and verified in screenshots (`screenshots/v01…v14`, `final-*`). They are also
the live defaults in `lib/critter.js` (CAT_PRESET), `lib/face.js`
(FACE_DEFAULTS) and `lib/studio.js` (STUDIO). If you change something and it
looks better, update both the code and this file.

## Scale and measurement
- Reference front view: head is 323 px wide. **1 unit = 201 px** (head half-width 0.8).
- Feet on y = 0, character faces +Z, total height ≈ 2.95 (ear tips).
- Head center at y = 2.0. Head-to-total height is about 1 : 2.1 (chibi).

## Colors (sRGB hex, written straight into texels)
| part | hex | reference sample |
|---|---|---|
| fur | `#ea823a` | #e88a44 lit / #e47f3c |
| stripe | `#bd5724` | #ba5a2d |
| cream (muzzle, belly, paws, feet) | `#f3d3ae` | #efcfae / #e9caaa |
| inner ear | `#ec8270` | — |
| ink (eyes, brows, nose, mouth) | `#3e1e15` | #43231a / #47251d |
| sclera | `#fbf6ef` | #efe0d6 (in shade) |
| sheen (velvet rim) | `#ffb98a` | keep close to the fur hue |

**Color bug to avoid:** `new THREE.Color('#hex').r` is *linear* when color
management is on. Writing that into a canvas texture (sRGB) makes orange turn
red and cream turn tan. Use `color.getRGB(out, THREE.SRGBColorSpace)`, which is
what `hex()` in bake.js does.

## Head (unit sphere → superellipsoid → scale)
- `squareness` p = 2.1. Each point is divided by (|x|^p+|y|^p+|z|^p)^(1/p). 2.35 looked like a bun, 2.1 reads as a soft dome.
- radii rx 0.79, ry 0.74, rz 0.75. **ry 0.66 was too flat**: the reference head is almost as tall and deep as it is wide.
- cheek +0.08 (x widening below the eyes), crown −0.13 (x narrowing toward the top), chinFlat 0.06.
- Sphere segments are 192×128. The sphere is rotated −90° about Y so the UV seam sits at the back.

## Face (head-local units, x = viewer-right, y up, origin = head center)
- eyes: center ±0.355, −0.03. Outer radii 0.228 × 0.245, outline 0.03.
- pupil: 0.135 × 0.155, shifted 0.04 toward the nose and 0.02 down, clipped to the sclera so it can touch the outline.
- catch-light: r 0.04 at pupil + (0.045, 0.058). Both eyes use the same up-right direction.
- brows: center ±0.34, y 0.32, width 0.24, thickness 0.075, arch 0.045. Draw them as a filled crescent with tapered rounded tips; a plain stroke looks thin.
- nose: rounded inverted triangle, y −0.215, half-width 0.075, height 0.055.
- mouth: stem from the nose, then a "ω" from two béziers. y −0.285, lobe width 0.085, depth 0.05, stroke 0.022.
- Face canvas is 2048², spanning ±0.85 head units. It is projected along −Z and faded by `smooth(0.12, 0.35, n.z)` so it never smears onto the sides.
- Eye size history: 0.235 looked small, 0.258 too big and touching, **0.228 with spacing 0.355** matches.

## Muzzle (cream lower face)
- front edge: y < −0.07 − 0.33·(|x|/rx)^1.05 (rises to a peak under the nose).
- side edge: z > −0.12 + 0.9·(y + 0.3) gives a diagonal like the reference side view. Fading by normal gave a blurry vertical edge; an ellipsoid gave a hard vertical line.

## Stripes (edges are 0.008-unit smoothsteps)
- forehead: 3 stripes at x −0.2 / 0 / 0.2, from the crown down 0.2 / 0.26 / 0.2, widths 0.05 / 0.055 / 0.05. They fan out by ×1.25 at the crown.
- head sides: 2 horizontal stripes at y 0.14 and −0.11, widths 0.085 and 0.08, running z −0.5 → 0.22 and tapering to 0.5×.
- back of head: 2 vertical stripes at x ±0.16, width 0.07 → 0.045.
- back of body: 2 bands at y 1.05 and 0.8, widths 0.055 and 0.06, fading toward the sides.
- tail: 5 bands along the tube's u coordinate, band half-width 0.2 of the period.

## Ears: OLD approach (separate lathe mesh), replaced in v16–v17, kept for history
- cat: height 0.72, base radius 0.38, profile r = R·(1−t)^0.75 with a round tip of radius 0.1, z-flatten 0.74.
- placement: x ±0.42, y 0.32, z −0.06 (head-local); roll 0.36, yaw 0.12, pitch −0.1 (order YXZ).
- A **root** cone (r 0.55·R at y −0.28) is sunk into the head, so no base edge shows from behind.
- inner pink: |x| < 0.6·r(y), between 0.06h and 0.83h, front faces only (n.z > 0.15…0.35).
- bear: R 0.21, h 0.38 (×0.62 profile), x 0.5, y 0.5, roll 0.55. bunny: R 0.3 (×0.55), h 0.5 (×2.2), x 0.2, roll 0.12.

## Ears: CURRENT approach, grown out of the head mesh (seamless)
- Separate ear meshes always leave an intersection line, plus a dark or lit edge where the normals jump. A sunk "root" does not fix it (v09–v15).
- **Fix:** the ears are part of the head sphere. For each head vertex, transform it into ear-local space (ear axis = local y). ρ = √(x² + (z/flat)²)/R is the normalized footprint radius. Push the vertex along the axis by `H(ρ)·smooth(1, 1−blend, ρ)`, where H(ρ) inverts the lathe profile (its monotone envelope). One mesh, one texture, smooth normals, and a tangent fillet at the rim.
- It must be **additive** (relative to the local head surface). The first try was `smax(headY, H)` against a fixed base plane: where the head slopes away under the ear's outer side, that made a cliff with a jagged dark fringe (v16).
- Head sphere resolution goes up to 384×288 when there are ears, so there are about 25 vertices across an ear.
- Per-vertex `lift` (distance pushed out) is stored as a geometry attribute. `bakeTexture(..., {extra:'lift'})` hands it to the painter, which uses it to decide where ear color and inner-ear color start, and to keep head stripes and muzzle off the ears.
- cat: h 0.56 (above the head surface), R 0.33, flat 0.74, blend 0.35 (rim fillet width in ρ), placement x 0.42, y 0.32, z −0.06, roll 0.36, yaw 0.12, pitch −0.1. Inner pink: |x| < 0.64·r(lift), lift 0.05 → 0.8·top, front faces only.
- bear: h 0.42, R 0.23, roll 0.6, blend 0.45. panda: h 0.32, R 0.2, roll 0.65. bunny: h 0.44 (×2.2 profile), R 0.3, roll 0.14, blend 0.3.

## Legs and feet: CURRENT approach, one "boot" lathe per leg (seamless)
- Separate capsule legs with ellipsoid feet showed orange capsule bottoms under flat cream feet (user screenshot).
- **Fix:** one lathe profile per leg: flat sole at y=0 (r 0 → 0.55F), a rounded rim to the foot radius F.r 0.215 at y 0.065, an ankle at y ≈ 0.16, the leg column r 0.19 up to y 0.5, and a cap hidden in the body. Points come from a SplineCurve through the control points (90 spaced samples) and 72 radial segments.
- Below the ankle (w = smooth(2·h, 0.55·h, y), h 0.13): z ×(1 + 0.3w·1.25 at the front / 0.6 at the back) + 0.075w moves the foot forward. x ×(1 + 0.04w).
- Cream below y 0.125, toes out by 0.08 rad.

## Body and limbs
- body: lathe y 0.2 → 1.55, r 0.45·sin(πt)^0.42·(1 − 0.12t), z × 0.86.
- belly: egg shape centered at y 0.8, half-height 0.52, half-width 0.25, 12% wider at the bottom.
- arms: capsule r 0.145 from the shoulder (±0.27, 1.1) to the paw (±0.5, 0.66), pitched 0.1 forward. The paw swells by +24%. Cream starts at 0.93 of the length, so the cream is a mitten tip only.
- legs and feet: see the boot lathe above (x ±0.2).
- tail: Catmull-Rom curve through (0, .46, −.24) (.08, .34, −.48) (.33, .26, −.62) (.58, .34, −.52) (.68, .55, −.36). Radius 0.11 → 0.095, plus a sphere cap.

## Material: velvet / flocked vinyl
- MeshPhysicalMaterial: roughness 0.8, metalness 0, sheen 0.55, sheenRoughness 0.45, sheenColor `#ffb98a`.
- sheen 1.0 combined with a pale sheen color washed the orange to pink. Keep sheen ≤ 0.6 and tint it with the fur hue.
- baked grain ±3% value noise at 1/900 unit. Baked occlusion: −3% (head) to −6% (body) on downward-facing normals.

## Studio
- renderer: NeutralToneMapping (keeps the baked albedo true; ACES shifts hue), exposure 1.0, sRGB output.
- RoomEnvironment IBL at 0.5 intensity.
- key `#fff4e8` 2.0 at (2, 9, 5), casting shadows: PCF, 2048 map, radius 10, blurSamples 16.
- fill `#eef2ff` 0.7 at (−4, 1.2, 6). Rim `#ffffff` 1.2 at (−2, 4, −6). Hemisphere white / `#f3dcc4` 0.4.
- ground ShadowMaterial opacity 0.12, plus a radial-gradient contact blob (1.5 × 1.1, opacity 0.32) under each character.
- background `#f1ece6`. Turnaround camera: fov 22 at (0, 1.55, 13.2) looking at y 1.4, characters spaced 2.05.
- `PCFSoftShadowMap` was removed in r187 (it falls back to PCF). VSM showed light-bleed rings under the feet.

## Performance (SwiftShader software GL; real GPUs are much faster)
- Full cat bake ≈ 1.2–1.8 s (head 2048×1024, body 1024², limbs 256–1024). Bear, bunny and panda ≈ 0.75 s.
- Exported GLB with embedded PNGs ≈ 14 MB since the head went to 384×288 for the ears (8.9 MB before). Pass `maxTextureSize: 1024` to get about 3 MB.
- A blink texture is baked lazily at half resolution on the first blink.

## Penguin preset (v19–v20, verified)
- colors: body `#283250` (navy), belly and face `#f8f5ef`, beak and feet `#f6a13a`, sheen `#7d8db3`. Flipper tips use the body color (`paw`).
- head: rx 0.77, ry 0.72, rz 0.74, crown 0.06, cheek 0.05. No ears, no muzzle, no stripes, no tail.
- face mask: lobes (±0.27, 0.02) with radii 0.33 × 0.4 (mirrored), plus a chin lobe at (0, −0.3) with radii 0.6 × 0.36. zCut 0.12.
- beak: y −0.19, droop 0.12 rad, h 0.19 above the face surface, R 0.14, flat 0.72, blend 0.4, color starts at lift 0.006.
- eyes: x ±0.27, y 0, radii 0.17 × 0.19, outline 0.024, pupil 0.115 × 0.135, catch-lights 0.034 and 0.016. No brows, nose or mouth. Blush rgba(255,120,150,.5).
- flippers: shoulder (±0.3, 1.12), tip (±0.6, 0.68), r 0.14, paw −0.25 (taper), flipX 0.45, flipZ 1.25.
- feet: r 0.22, h 0.11, orange below y 0.12, stretch 0.5, forward 0.11, toe-out 0.22 rad. Belly: half-width 0.3, half-height 0.6.
- Bake ≈ 1.3 s. The GLB is ≈ 12.8 MB (head at 384×288 because the beak is a grown feature).

## Adult / serious line (v21–v24, verified: screenshots/final-adult-*, final-toy-vs-adult.png)
- Shared ADULT plan (lib/presets.js):
  - head: y 2.4, scale 0.62, tiltX 0.08, rx 0.77, ry 0.71, crown 0.04, cheek 0.1, chinFlat 0.12.
  - muzzle disabled. faceMask (soft muzzle): zCut 0.25, soft 0.22, alpha 0.85, lobes [[0.08, −0.235, 0.12, 0.075, mirrored], [0, −0.325, 0.085, 0.06]]. Colour = colors.muzzle || cream.
  - body: y0 0.78, y1 2.12, r 0.4, zScale 0.78, taper 0.12, pow 0.42, chest 0.16 (gaussian at t = 0.72, σ 0.14), waist 0.05 (t = 0.38), belly bib 0.16 / 1.72 / 0.36.
  - legs: x 0.18, top 1.08, r 0.15. feet: r 0.19, h 0.11, creamY 0.11, stretch 0.45, fwd 0.08, toeOut 0.1.
  - arms: sx 0.29, sy 1.88, ex 0.42, ey 1.08, ez 0.12, r 0.1, paw 0.2.
  - tail pts: [0, 1.0, −0.24] [0.1, 0.7, −0.5] [0.3, 0.32, −0.66] [0.55, 0.2, −0.62] [0.78, 0.32, −0.5].
  - material: roughness 0.62, sheen 0.2, sheenRoughness 0.5, grain 0.02, clearcoat 0.12, clearcoatRoughness 0.5.
- Adult face:
  - ink #22140f. Almond eyes: eyeX 0.3, eyeY 0, eyeRX 0.19, eyeRY 0.15, eyeTilt 0.14, outline 0.016, eyeUpper 0.9, eyeLower 0.62.
  - Iris: irisR 0.92 (× eyeRY), pupilDX 0.025, pupilDY +0.012 (the iris sits high so the lid cuts it). Slit pupilW 0.016, round pupilRX 0.045–0.05.
  - Lids: lidDrop 0.42, lidThick 0.034. Catch-light hlR 0.014.
  - Brows: wedge, browX 0.22, browY 0.165, browW 0.17, browThick 0.055, browArch −0.012, browTilt 0.3.
  - shade rgba(40,18,6,0.22). Nose: Y −0.17, W 0.06, H 0.045. Mouth: flat, mouthY −0.25, mouthW 0.06, stroke 0.016, mouthDown 0.025.
  - Expression offsets on lidDrop: stern +0.17, calm +0.36, smirk +0.12, sad +0.15, surprised −0.3. Brow tilt: stern +0.08, calm −0.04.
- Palettes:
  - catAdult: fur #8c6448, stripe #4f3424, cream #d4c7b6, muzzle #c9b6a0, earInner #93766e, sheen #a88468. Iris #b3a03a, light #d9c463, dark #4a3d10. Brows #4a2c1c.
  - smokeyAdult: fur #6f7680, stripe #474d56, cream #cfcdc8. Iris green #5f9a52 / #9cc07a / #23401f, round pupil. Expression calm.
  - bearAdult: fur #5e4130, muzzle #a88b70. head scale 0.66, rx 0.82, cheek 0.14. Single soft muzzle lobe [0, −0.25, 0.25, 0.17], soft 0.12. Body r 0.47, chest 0.2. Brown iris, browThick 0.065, browTilt 0.26. Expression stern.
  - penguinAdult: fur #1c2130, belly #e9e6df, beak #d99a3e (h 0.3, r 0.12, droop 0.22). head scale 0.6.
    - Body stays long to the ground: y0 0.32, y1 2.1, r 0.46, pow 0.4. legs top 0.5. Flippers sx 0.36, sy 1.85, ex 0.56, ey 1.0.
    - Eyes: eyeRX 0.13, eyeRY 0.085, eyeTilt −0.05, iris #7a2a20 (red-brown). Expression stern.
- moody studio (STUDIO_LOOKS.moody):
  - bg #1b1c20, env 0.22.
  - key #ffe6c8 at 3.0, position [5.5, 7, 4]. fill #9fb2d6 at 0.25, position [−5, 1.5, 5]. rim #cfe0ff at 2.6, position [−3.5, 4.5, −5].
  - hemi #8090b0 / #2a2420 at 0.18. shadow 0.45, contact 0.55, shadow radius 4.
- Framing for the taller figures: lineup `cam=0,2.0,14&target=0,1.55,0&spacing=2.3`; faces `cam=0,2.45,11&target=0,2.4,0&fov=14&spacing=1.9`; hero `cam=0,2.3,8.6&target=0,1.6,0`.
- Body tabby stripes now sit at 63% / 44.4% of the body span (identical to before on the toy body).
- What did NOT work:
  - Upper-lid band drawn as a 55% ink overlay inside a full almond: it read as a grey film.
  - Lid-crease line: it read as eyelashes / makeup.
  - Long crescent brows: worried, not stern.
  - Hard-edged muzzle lobes: they looked like a sticker.
  - head.scale 0.8: still chibi.

## Adult male overlay (v25–v27, verified: screenshots/final-adult-female-vs-male*.png, final-adult-male-hero.png)
- Why the first adult line read as female:
  - the outer-corner lid flick (eyeliner);
  - chest 0.16 plus waist 0.05, an hourglass;
  - the swimsuit-like V where the torso ends between the legs.
- MALE overlay:
  - head: rx 0.85, ry 0.72, squareness 2.5, cheek 0.24, crown 0.03, chinFlat 0.14, scale 0.58, tiltX 0.1.
  - body: y0 0.72, r 0.42, pow 0.26, taper −0.16, chest 0.04, shoulders 0.26, waist 0, zScale 0.84, belly 0.19 / 1.68 / 0.4.
  - arms: sx 0.42, sy 1.9, ex 0.55, ey 1.08, r 0.13, paw 0.14. legs: x 0.2, top 1.04, r 0.17. feet: r 0.21.
  - face: eyeX 0.3, eyeY −0.015, eyeRX 0.18, eyeRY 0.115, eyeTilt 0.04, lidFlick 0, lidThick 0.038, lidDrop 0.46.
  - brows: wedge, X 0.24, Y 0.125, W 0.24, thick 0.085, arch −0.005, tilt 0.15.
  - shade rgba(30,12,4,0.34). Nose 0.07 × 0.05. Mouth W 0.075, mouthDown 0.035, stroke 0.018.
- Per species:
  - Tom: fur #7f5a40, stripe #43291b. Scar from (−0.19, 0.29) to (−0.38, −0.14), #d3a89a, w 0.024, drawn with a 1.9× darker under-stroke.
  - bearAdultMale: head scale 0.64, cheek 0.2. Body r 0.48, shoulders 0.2 (0.3 made a shelf). eyeRY 0.085, brow thick 0.08, browY 0.12.
  - penguinAdultMale: head scale 0.58. Body y0 0.32, r 0.49, pow 0.32, shoulders 0.16. Flippers sx 0.4, ex 0.6, r 0.13. Eyes 0.13 × 0.07, tilt −0.08.
- What did NOT work:
  - Shoulders 0.14 with taper −0.06: too subtle, still read as female.
  - y0 0.6 with taper −0.06: a sagging "sack" belly below the hips.
  - Head ry 0.68 with chinFlat 0.2: a squashed loaf.

## Adult penguin fix (v28–v31, verified: screenshots/final-adult-penguin-*-turnaround.png, final-penguins-toy-female-male.png)
- Problem: the legs showed as dark "trouser" pillars, and the flippers were capsules (stiff paddles with a shoulder cap). The male penguin also inherited MALE's V-torso (taper −0.16).
- PENGUIN_BUILD (applied to both penguinAdult and penguinAdultMale):
  - body: y0 0.02, y1 2.32, r 0.46, pow 0.32, taper 0.38, hips 0.2, chest/waist/shoulders 0, zScale 0.86, belly 0.3 / 1.05 / 1.05.
  - arms (flipper): sx 0.37, sy 1.78, ex 0.56, ey 0.96, ez 0.04, r 0.19, tip 0.28, flipX 0.26, flipZ 1.0, curve 0.1.
  - legs: x 0.14, top 0.3, r 0.1. feet: r 0.19, h 0.08, stretch 0.9, fwd 0.3, toeOut 0.32.
- Male penguin: body r 0.5, taper 0.3, hips 0.16, shoulders 0.04. Flippers sx 0.41, ex 0.62, r 0.21.
- `hips` = gaussian on the body profile at t 0.28, σ 0.18.
- What did NOT work:
  - y0 −0.22 (sinking the bottom below the floor): the ShadowMaterial floor doesn't occlude, so the bottom showed through.
  - pow 0.45 with y0 0.1: egg standing on its point.

## Flipper auto-attach (v32–v33, verified: screenshots/final-adult-penguin-male-front.png)
- Bug: fixed sx 0.37 / 0.41, but the pear body (taper 0.38) is only about 0.25 wide at y 1.78, so there was a visible gap between the flipper and the torso.
- Fix (createCritter):
  - `sx = bodyRadiusAtY(body, sy) − inset`
  - `ex = bodyRadiusAtY(body, ey) + r·flipX + gap`
  - `bodyRadius(B, t)` is now one shared function used by both the body mesh and limb attachment.
- Penguin flipper values: r 0.19, tip 0.3, flipX 0.36, inset 0.03, gap 0.12, curve 0.1.
  - With gap 0.01 the blades lay flat on the dark sides and disappeared from the front; gap 0.12 gives the toy-like flare.

## Humans (v34–v40, verified: screenshots/final-humans-*.png, final-human-*-turnaround.png, human-expressions.png)
- humanKid:
  - skin #f2c9a5. Shirt #e0574a, sleeve cuff 0.5. Jeans #3f6fb5. Shoes #f4f1ea.
  - head: rx 0.78, ry 0.77, rz 0.75, cheek 0.1, crown 0.04, chinFlat 0.04.
  - ears (bear type): x 0.55, y −0.08, h 0.17, r 0.13, flat 0.62, tilt 1.42, blend 0.5.
  - nose beak: y −0.12, droop 0.28, h 0.075, r 0.085.
  - hair #5a3a26: front 0.46, side −0.1, back −0.72, fringe 0.13 × 4, thick 0.08, top 0.8, edge 0.07, taper 0.4.
  - body: y0 0.42, powBottom 0.1, belt 0.82, collar 1.46. legs: top 0.58, x 0.21, r 0.2, thigh 0.18.
  - face: round eyes 0.155 × 0.175 at x 0.29, y −0.05. Brows #5a3a26 at y 0.165. Mouth smile at y −0.3, w 0.06. Blush.
- humanAdult (female):
  - skin #d9ad8c. Top #3d4a5c (cuff 0.86, V 0.1). Trousers #23262d. Shoes #4a2e22.
  - head: rx 0.74, ry 0.8. ears h 0.15, r 0.115. nose: h 0.1, r 0.075, droop 0.32.
  - hair #2b1d17: front 0.5, side 0, back −0.88, part 0.35 / 0.12 / 0.12, thick 0.06, edge 0.07.
  - bun: y 0.45, z −0.5, pitch −1.15, h 0.42, r 0.27.
  - body: y0 0.98, powBottom 0.1, belt 1.38, collar 2.0. legs: top 1.12, x 0.205, r 0.17, thigh 0.25.
  - face: almond eyes 0.16 × 0.12, iris #5a3a20, round pupil. Crescent brows (thick 0.035, arch 0.02). Lips at y −0.34, w 0.05, rgba(150,60,60,0.55).
- humanAdultMale = male(HUMAN_ADULT, …):
  - olive top #3b4234 with a crew neck (collar 2.04, V 0). Trousers #2a2a2e.
  - head: rx 0.78, ry 0.8, cheek 0.13, chinFlat 0.1, squareness 2.4.
  - hair #2e2620: front 0.56, back −0.78, thick 0.045. No bun. nose h 0.125, r 0.09.
  - stubble faceMask: #5a4a40, alpha 0.16, soft 0.14, lobes [0, −0.6, 0.55, 0.22] + [0, −0.4, 0.09, 0.05].
  - Wedge brows. Mouth smile with expression stern (slight frown).
  - legs x 0.215, r 0.185.
- What did NOT work:
  - Belt below the leg tops: a "briefs" V.
  - Thigh 0.4–0.5: two lumps poking up into the shirt.
  - Hair back −0.25: bald-looking back of the head.
  - Stubble alpha 0.3 over the mouth: a beard blob.
  - Sheen intensity lost in GLB export (see SKILL.md).

## sweaterBoy (ref-sweater-boy-turnaround.webp) — rig, hands, shoes, mesh hair
- head y 2.27, rx .66 ry .6 rz .6; neck {y0 1.5, r .125} skin cylinder skinned chest→head (≈.08 visible)
- body (sweater): y0 .8 y1 1.7 r .41 zScale .78 pow .24 powBottom .06 beltY .83 hem .05 hemH .12 — ends FLAT at the ribbed hem
  (a pelvis bulb under it shows as a 'briefs' U between the legs; `under` exists to step it in, but dropping it was cleaner)
- crewneck: separate torus {y 1.635, tube .034, h(y-scale) 1.5, out .4, ribs 110} skinned to chest — a band, not a shelf
- sleeves: sx .34 sy 1.53 (lower than the body top so sleeve caps don't poke above the shoulder), ex .52, puff .14, gather .08
- trousers: legs x .18 r .2 top .98 thigh .16 flare .18 crease .07 cuff {y .2–.36, bump .09}
- hair: front .6, side .15, back -.35 (hairline heights, d.y; front .6 keeps the fringe above the brows); mesh shell: cap .03, jitter .35, twist .4, belly 1.5, bulge .03, crease .45, res 480×360, soft .05
  tiers {n, from, to (×hairline elevation), width (×ring/n), thick, lift, tipLift}:
  {4, 0, .7, 1.3, .13, .1, .05} {6, .2, .92, 1.3, .13, .075, .05} {8, .45, 1.1, 1.3, .12, .05, .05} {10, .68, 1.13, 1.3, .11, .03, .04}
  crown tuft extras: {az .2→.5, e .75→-.25, w .15, t .13, lift .14, tipLift .16}, {az -.35→-.75, e .7→-.15, w .14, t .12, lift .14, tipLift .13}
- hands: size 1.65, curl .92, thumbCurl .8, sleeveIn .1; palm [.058,.062,.074] palmY -.066 knuckleY -.112 spreadZ .108
  seg [.042,.032,.028] r [.0235,.0225,.021] curlMax [1.5,1.65,1.2]; thumb base [-.022,-.03,.055] dir [-.3,-.75,.55]
- shoes: w .165 h .27 front .36 back .15 z .08 sole .07 lip .022 toeRound .2 toeLift .025 groove .55, #2a2422 / sole #1d1918
- arms paw 0, openEnd .35 (auto with hands)
- turnaround framing: spacing 1.9, cam 0,1.7,19, target 0,1.5,0, fov 21 @1536×1024
- GLB: 46 joints, 7 skinned meshes, ~26 MB (hair shell is ~173k verts; drop res to [320,240] for ~half)

### sweaterBoy v2 — measured proportions (user-annotated reference, fractions of total height ≈4.15 units)
head+hair .34 · neck .04 · sweater collar→hem .24 · hem→floor .39 · widths: head .34, torso between sleeves .19, sweater hem .29, trousers .25
- head y 3.24; neck {y0 2.45, r .19}; body {y0 1.57, y1 2.6, r .52, zScale .8, taper .14, beltY 1.6, hemH .14, collarY 2.555}
- crew {y 2.535, tube .036, h 1.5, out .4}; arms {sx .42, sy 2.4, ex .64, ey 1.72, r .135, puff .14, gather .08}; hands size 2.0
- trousers (slim, not baggy): legs {x .185, r .19, top 1.72, thigh .02, flare .06, crease .07, hemY .15, cuff y .15–.38 bump .08}
  legs x ≤ r so they overlap at the crotch (a gap shows as a dark wedge under the hem); leg tops must stay inside the
  sweater's ellipse (zScale ≥ .8) or they poke out at the hip corners; cuff starts AT the hem (no uncuffed strip)
- shoes {w .2, h .34, front .45, back .17, z .12, sole .075, toeRound .08}; hemTilt (sloped hem) was tried: makes a flap — avoid
- turnaround: spacing 2.0, cam 0,2.1,17.5, target 0,2.05,0, fov 21 @1536×1024

### sweaterBoy v3 — seamless hands, side profile, heel
- hands: ONE surface (SDF smooth-union of palm ellipsoid + wrist + per-finger metacarpal stub + 3 capsules, blend .014·size,
  meshed by surface nets at voxel .0035·size, normals from the SDF gradient, skin weight ∝ exp(-(d_i - d_min)/.006·size)).
  size 1.6, fingerR [.0205,.0195,.018], spreadZ .122 (fingers must be apart in the bind pose or the union fuses them into a mitten),
  thumbCurl -0.8 (positive curls the thumb UP into a nub), thumbOppose .3
- body side profile: zScale .66 at the chest -> zBottom .46 at the hem (smooth over t 0..zTop .75): flows into the legs
- legs: tuckY 1.6, tuck .65 (leg tops slim inside the sweater so they don't poke through the thinner hem)
- shoes: back .27, z .05 so the heel runs under the back of the trouser leg (else the trouser floats behind the shoe)
- wrist: sleeveIn -.035 (hand bone just below the cuff), wristR [.032,.036], wristUp .12 — a slim wrist shows between cuff and palm

### sweaterBoy v4 — fist fix, trouser drape, shoulders, arms hanging close
- hands: fingers of ONE finger smin-blend internally (K·0.35); different fingers meet with a HARD min (smin between fingers
  melts a fist into a mitten blob); the finger union is smin-blended into the palm. knuckleX .018, palm [.05,.062,.074]; size 1.3
- trouser gravity drape (legs.drape {gap .008, floor .03, inset .92, smooth 4, fade .3}): per lathe column raycast straight
  down onto the shoe mesh, settle the hem at hit+gap (never below floor), smooth around the leg, fade the effect out above
  cuff.y1. Cuff/crease lines are baked from the pre-drape 'rest' y attribute (bake extra:'rest', useRest) so they don't warp.
- sloped shoulders: body.powTop .7 (bodyRadius power blends pow -> powTop over t .55..9) = the top domes down from the crewneck
- torso drops straight into the trousers: body r .45, taper .08 (hem half-width ≈ legs x + r = .375 + rib band)
- arms hang straight beside the torso: arms sx .37, ex .53 (sleeve's inner edge just clears the torso side)
- crew {y 2.57, tube .038, h 1.6, out .5}: re-seat whenever body r changes (rr follows bodyRadiusAtY) or neck skin peeks under it

### sweaterBoy v5 — tapered sleeves, separate lap mesh, flat hem
- sleeves narrow toward the wrist: arms r .145, puff .05, gather .03, taper .32 (k *= 1 - taper·smooth(.15, 1, u), u = 0 shoulder .. 1 cuff)
- LAP = its own mesh (seatGeometry, part 'lap'): rings from legs.seat.y (crotch, 1.3) up to seat.top 1.66 (inside the sweater).
  Each ring = smooth-union of the two leg circles (x = ±legs.x, r = leg radius at that y), blend k = seat.k .4 · smooth(0, kH .2, y - seat.y):
  k = 0 at the bottom ring -> exactly the two leg tubes (seamless join); full k above -> one lap, no groove; the inverted-U
  crotch appears where k fades. Radius per angle by bisection along a ray from the centre (works because legs.x < legs.r).
  Skin: hips at the top, the nearer thigh bone (upperLeg, split by smooth(-.05,.05,x)) over the bottom seat.ride .22 -> walk works.
  The leg tubes slim 10% inside the lap (seat.slim) so a swinging thigh never pokes through; below the crotch their inner side
  pulls in by seat.gap .2 (fading out over seat.soft .25) so the legs part cleanly.
- flat hem flush on the lap (front AND side): body hipIn .84 (radius × mix(hipIn, 1, smooth(0, hipInH .45, t))),
  zBottom .6, powBottom .03 (square bottom edge); lap seat {tuck 1, zTop 1} so its top has the sweater's footprint.

## sweaterGirl (original design on the sweaterBoy workflow; verified: screenshots/sweater-girl-*.png, models/sweaterGirl.glb)
Built as `merge(PRESETS.sweaterBoy, {...})` in lib/presets.js — only the differences below.
- earType 'none' (the bob covers the sides; mesh-hair + ears would poke through)
- bob: hair front .56, frontW .22 (hairline stays at fringe height out to 22% of the half-turn → no side lock over the eyes),
  side -.5, back -.62; twist .12, jitter .2 (low, or fringe locks swing across the face); tiers n 5/7/9/12, to .62/.85/1.02/1.1
- pigtails (hair.mesh.tails, lib/hair.js tailGeometry): head-local Catmull-Rom
  [±.5,.36,-.28] → [±.8,.33,-.3] → [±.98,.06,-.28] → [±1,-.3,-.2] → [±.92,-.62,-.08] → [±.8,-.8,.04]; r .21, n 5 strand lobes,
  groove .16, twist 1.2, tip 3.5. Tie u .3, t .05: the tube pinches 25% under the tie and the tie radius follows the tube (profAt·.75).
  The root must start OUTSIDE the bob shell (≈ head r + .15) or the tail looks like a wisp.
- skirt (P.skirt, skirtGeometry): top 1.63 (inside the sweater), hem y 1.04, rTop .37 / zTop .62 (= the sweater's flat-hem
  footprint), rBot .54 / zBot .8, bell .8, 14 box pleats depth .09 (triangle wave, opening toward the hem), fold shadow .25,
  colour #41507f. DoubleSide. Skin: hips → nearer thigh × ride .5 toward the hem (strides swing it).
- legs: bare skin (colors.leg = skin) x .15, r .115, thigh .12, no crease/cuff/drape/seat; knee socks legs.sock {y .78, band .09}
- Mary Janes: shoes w .155, h .29, front .38, back .21, toeRound .35; strap {z .05, w .026, open .8, reach .3} = vertex-coloured
  sock-coloured opening over the instep crossed by one strap (sphere res 192×128 when strapped, else the edges are jagged)
- face: eyeRX .16, eyeRY .19, lashes .05 (3 flicks at .2/.55/.9 rad from the outer corner, lashW .014), blush rgba(255,128,118,.38)
- palette (matched set with sweaterBoy): skin #f7bd8f, navy knit #1c2742 (sheen #5d6b8c), hair #6b3a22, scrunchie #f2e8d8,
  cream skirt #ecdcc8 (= the boy's trousers), socks #f8f5ef, brown Mary Janes #5a3a28 / sole #2a1d16
- boy palette: navy knit #1c2742 (sheen #5d6b8c — a light sheen colour lifts navy to royal blue), cream trousers #ecdcc8, shoes #2a2422
- colour note: fabric sheen brightens mid-tones — pick knit colours ~15% darker/greyer than the target (sage #8c9a80 read as
  sage, #a7b897 read as mint; navy #2b3a5e read as royal blue)
- GOTCHA (see-through pigtails): a hand-built tube along Frenet frames must be indexed (a, a+1, b, a+1, b+1, b) with
  a = ring i / vertex j, b = ring i+1: the other order faces INWARD, the near wall is culled and the tail looks hollow /
  transparent. Same check for any custom ring mesh (skirt, lap): render once and look for see-through walls.
  Also close both tube ends (radius 0 on the first and last ring). Kept route: out along the head normal then falling
  (pts [±.47,.32,-.28] → [±.7,.5,-.47] → [±.92,.44,-.5] → …), gather .5, tie u .14 — reads right once the winding is fixed.
- GOTCHA: bake painters get `uv` as a THREE.Vector2 — use uv.x / uv.y (uv[0] is undefined → NaN → black texture).

## sweaterDad / sweaterMom (parents for the sweater kids; verified: screenshots/sweater-family*.png, sweater-dad-*, sweater-mom-*)
- `grownUp(kidPreset, legK 1.45, torsoK 1.25, overrides)` (lib/presets.js) remaps every height: y ≤ body.beltY → y·legK;
  above → beltY·legK + (y - beltY)·torsoK; head keeps its offset above collarY (head size unchanged → adult ratio ≈ 0.28
  of height vs 0.34 for the kids). Remapped: head.y, neck.y0, body y0/y1/beltY/collarY/crew.y, arms sy/ey, legs top/tuckY,
  legs.seat y/top/tuckY, legs.sock.y, skirt top/y. Cuffs/hemY stay absolute (they sit on the shoe).
- family palette: kids navy knit (#1c2742) over cream; parents oatmeal knit (#e6d8c0, sheen #f4ecdf) over navy; brown shoes
  #5a3a28 / sole #2a1d16 on dad, mom and girl.
- dad: head rx .64 ry .62 squareness 2.35 chinFlat .16; body r .56 hipIn .8 zScale .64 zBottom .53 (hem depth must equal the
  lap depth ≈ .24 or the sweater's underside shows as a dark notch); arms sx .45 ex .62 r .165; hands 1.55; legs x .215 r .22;
  shoes w .23 h .36 front .52 back .3; eyes .14×.16, brows .17 × .065
- mom: body r .48; arms sx .39 ex .55 r .145; hands 1.42; legs x .165 r .145 bare, no socks; navy midi skirt y 1.0 (set AFTER the
  remap), rTop .4 rBot .6 zTop .62 zBot .78 bell .9, 18 pleats; one low ponytail (hair.mesh.tails, centred at x 0 from the
  nape [0,.02,-.5] out and down to [0,-1.08,-.62], r .22, n 6, navy tie u .12); Mary Jane strap opening = skin colour

## Relatives: sweaterGrandpa / sweaterGrandma / sweaterToddler (verified: screenshots/sweater-extended-family*.png, sweater-grand*-*, sweater-toddler-*)
- grandpa = grownUp(sweaterBoy, 1.4, 1.22): brown knit #6b4a35 (sheen #a8836a), cream trousers #e6d8c0, shoes #2e2420.
  Bald crown: hair front .3 / side 0 / back -.6 and tiers with `skipFront` (rad, new: no locks within ±skipFront of the face):
  {n 14, from .74, to 1.04, width 2.0, thick .07, lift .02, skipFront 1.0}, {n 18, from .84, to 1.1, width 2.0, thick .065, skipFront 1.15}.
  Width ≥ 2 so neighbouring petals overlap into one horseshoe band (≤ 1.4 leaves separate rocky chunks).
  Moustache (P.moustache, new mesh on headPivot): ONE tube along the face under the nose, y -.215, w .19 (half-span), r .058,
  droop .05, flat .65 (z squash), radius = r·sin(πu)^.55·(1 - .3·centre dip). Two sphere lobes sank into the curved face — avoid.
  Glasses (P.glasses, new mesh on headPivot): torus rims centred on face.eyeX/eyeY at the head's front surface + z .05,
  r .175 (≈ eyeRX + .05), t .017, tilt .38 (rims turn out with the face), ry .9, bridge arc, temples tube back to the ears.
  Face: eyes .12×.14, brows #9b958d .19 × .075.
- grandma = grownUp(sweaterGirl, 1.38, 1.2): cream knit, brown midi skirt (y 1.0), no socks, gold metal glasses (t .012, metal .8).
  Bun = hair.mesh.tails with pts = bunCoil(c [0,.66,-.44], normal [0,.75,-.66], R .24, turns 2.2, rise .24), r .14, n 4:
  a flat spiral tube rising off the crown → a coiled clay cinnamon-roll bun. c must sit ON the hair shell (≈ head + .15) or it's buried.
- toddler = grownUp(sweaterGirl, 0.7, 0.8) — grownUp also shrinks (k < 1): same head, extra chibi. Cream knit, navy skirt,
  top-knot sprout = one short upward tail (r .1, navy tie u .33), hands 1.12, eyes .17×.2.

## Adult hem ↔ trouser join (fix for the dad/grandpa side notch)
Symptom: on grownUp() adults the trousers stuck out past the knit at the hem sides, the hem edge went wavy, and a knit corner seemed to droop.
Cause: grownUp() stretches the torso, so above the hem the knit widens over a longer height. Kept at the boy's hipIn .8–.84, the hem sat inside the lap.
Fix: use the boy's ratios scaled by k = body.r / .45, with the hem slightly wider.
- sweaterDad: body { r .56, zScale .66, hipIn .95, zBottom .6 }, legs { x .23, r .236 } (boy .185/.19 × 1.244)
- sweaterGrandpa: body { r .58, zScale .66, hipIn .95, zBottom .6 }, legs { x .238, r .245 } (× 1.289)
Rule: adult hipIn ≈ boy hipIn + .11, and zBottom = the boy's .6.
Don't squeeze the lap with seat.tuck instead: it either pinches the trousers below the hem or leaves side bumps.
Screenshot: screenshots/sweater-adult-hem-fix.png

## Friends cast (kid base, different looks) — presets friendKofi / friendAmara / friendLeo / friendMei / friendSam
Recipe: merge(sweaterBoy|sweaterGirl, …). Change skin (colors.fur/paw/earInner via `skin()`), the hair silhouette, the knit/leg/shoe palette and ONE accessory each. Keep the body numbers so the whole cast matches.
SKIN: fair #f9d3b4, light #f7bd8f, tan #dca079, brown #a8704c, deep #7a4a30. Hand/leg skin follows colors.fur/paw (girls: colors.leg = skin).
- **Kofi**: deep skin, afro = NEW `hair.mesh.curls` mode. Mustard knit #d9a23c, charcoal trousers, white sneakers, `mouth:'grin'`.
  - curls { n 340, r .24 (angular), base .15, bump .07, jitter .35, flat 1, top .5 }, tiers [] extra [], hair front .7 side .15
  - Each curl = dome ((base+bump)·k·(1-d⁴)^flat) on a Fibonacci point inside the hair mask. Max of the domes + the crease where two meet = round clay bumps.
  - GOTCHAs: pow(1-d², <1) makes vertical streaky walls at the rim; `1-d⁴` gives a flat top and a soft rim. Petal tiers with negative tipLift fan out like plates, so don't use them for curls.
- **Amara**: brown skin, slim bob (thick .1) + BRAID tails { r .145, n 3, groove .34, twist 5, gather .75, gold tie at u .86 }. Coral knit, denim skirt, white socks.
- **Leo**: fair skin, ginger boy hair #c0612c, black round glasses r .19 t .024. NEW `face.freckles` 'rgba(170,90,50,.55)' (fixed dot pattern under the eyes). Green eyes, forest knit, grey trousers.
- **Mei**: black bob front .5 + high top bun `bunCoil([0,.82,-.1],[0,1,-.2],.22,2.3,.26)`, lilac knit, charcoal skirt, black Mary Janes.
- **Sam**: spiky blond hair, red knit, navy trousers, red sneakers, grin.
  - Hair = the boy's CLOSED shell plus spikes only on the crown/front.
    - Tiers keep width 1.3. tipLift goes .12 → .09 → .04 → 0. The last ring is n 13 at width 1.45.
    - 4 extra spikes (tipLift .2–.24) near the face.
    - hair.back -.62 covers the nape.
  - GOTCHA: narrow tiers (width < 1.1) with high tipLift all round fan out at the back as separate flat plates with skin between them.
NEW face options: `freckles` (colour string) and `mouth:'grin'` (open D smile + tongue, `face.tongue` colour; sad/surprised fall back).
PALETTE RULE (user): match the family — ONE deep muted shade (as dark as navy #1c2742) paired with the same cream #ecdcc8 / oat #e6d8c0. Pastel / bright = "too pale".
- Kofi: ochre knit #8a5a1a (sheen #c09050), cream trousers, dark-brown shoes #3a2a22
- Amara: burgundy knit #5e1f2b (sheen #9a5a66), cream skirt, brown Mary Janes #5a3a28
- Leo: bottle-green knit #1d3a2e (sheen #58786a), cream trousers
- Mei: oat knit #e6d8c0, plum skirt #3a2540
- Sam: kept the red knit #b8433a, navy trousers and red sneakers (the user liked him as is) = the cast's one bright accent
Screenshots: friends-lineup.png, friends-lineup-happy.png, friend-*-turnaround.png

## Group / ensemble shot — demo/group.html (screenshots/group-shot.png)
A promo-style composition: the whole cast crowded into a set with happy faces and big poses, in depth layers.
- Render: `READY_TIMEOUT=580000 WAIT=1500 node scripts/shoot.mjs "demo/group.html" out.png 1920 1086` (~65 s for 12 bakes).
  - shoot.mjs now uses goto waitUntil 'commit', because a module that bakes blocks the "load" event.
  - READY_TIMEOUT overrides the old fixed 180 s.
- `?cast=preset:x:z:pose:expr:yaw:lift,...` overrides the default cast. `&set=0` drops the room.
- Yaw = 0.8 × the angle to the camera + a personal offset. Contact blob scale is 1.15 (0.8 when lifted).
- New poses in lib/poses.js:
  - cheer: upperArm ±2.45 z, lowerArm -.35
  - armsOut: upperArm ±1.25 z, lowerArm -.5
  - hop = heel kick: upperLeg.L .05, lowerLeg.L 1.25, lowerLeg.R .25; lift root .32. Only the shin moves.
  - RULE for trousers with a seamless lap: bend at the knee, keep |upperLeg x| ≲ .1.
    A thigh swing (e.g. -.75) drags the lap and the trouser top into a lump under the sweater.
    screenshots/pose-hop-heelkick.png
- Layout (camera 0,3.3,16.5 → target 0,3.05,0, fov 31):
  - back row on a riser (h .7, z -3.1), lift .7: grandpa -4.3, dad -1.5, mom 1.3, grandma 4.1
  - middle row, z -.6…-.9: Kofi -6.7, Mei -2.9, Amara 3.6, Leo 6.7
  - front row, z 1.3…2.0: Sam -4.4 (hop), boy -1.3, girl 1.15, toddler 4.4 (short, so the faces behind her stay visible)
- RULE: every face needs its own slot.
  - Screen x ≈ x / (camZ - z). Head half-width ≈ .7 / (camZ - z); pigtails ≈ 1.6×.
  - Put middle-row heads in the gaps between front-row heads.
  - Raise the back row so their faces clear the kids.
- Set: sage wall #9fae8a, wood wainscot/riser, chalkboard #2f4a3c, window wall, desks with terracotta chairs. All rounded boxes (RoundedBoxGeometry).

## Festive / winter outfits — lib/festive.js, presets xmas<Name> (screenshots/festive-lineup.png, group-shot-festive.png)
Same characters + three things:
- **knit.pattern** = fair-isle colour-work.
  - Fields: { color (snowflakes), color2 (borders/checker), at: fraction hem→collar (or array), cell .028, sleeve:false, sleeveOff .05 }.
  - Stitch grid of 15 rows: solid / checker / 7×7 snowflakes (period 10) / checker / solid. Each stitch is a soft rounded square; the knit ribs are multiplied on top.
  - The same band repeats above the sleeve cuffs.
- **Head pieces** (head-local, added to headPivot):
  - `hat` = { type 'beanie'|'santa', color, cuff, pom, pad, brimY, tilt .18, flop ±1 }
    - beanie: ribbed dome + folded cuff + bumpy pompom
    - santa: dome + floppy tapered tube + fluffy trim + pompom
  - `earmuffs` = { color, band, pad, r, y }. The muffs sit at x = rx + pad·.8 (outside the hair volume).
  - `antlers` = { color, band, bells, pad }
- **Scarf** `scarf` = { color, stripe, len, len2, w, tailX, a .1, b .1 }.
  - TWO wound loops on the collar: lower at r = body r + .07; upper a bit tighter, under the chin, tilted ±.025.
  - GOTCHA: the loop index must be (p0, p1, p0+1). The other order is inside-out = see-through: only the far inner wall shows, as green "ears" behind the collar. It's the same bug as the pigtail tube.
  - A loop on the collar + two striped tails with fringe and a knot. It follows the sweater's front surface (frontZ uses the same zBottom taper) and is skinned to the chest.
- GOTCHA "hat hair": a hat on top of shell hair = hair pokes through.
  - createCritter builds the hat first and sets P.hairClamp. hair.js pulls the SHELL (not the tails) inside the hat ellipsoid (s ≤ .96) above the brim.
  - So pigtails, braids and buns stay out, and the fringe below the brim stays.
  - pad per hair volume: boy .24, girl .2, Amara .16, Sam .26, grandpa (bald) .1, santa .2.
- GOTCHA cuff placement: the cuff must hug the dome at the brim height (radius × sqrt(1-(y/Ry)²)). At the full radius it flares out like a bowl.
- Palette: the cast's deep shade + cream, plus festive red #8e2a2a and pine #1d3a2e.
  - Cream sweaters get red/pine snowflakes; dark sweaters get cream snowflakes with red borders.
- Assignments:
  - boy: red beanie
  - girl: cream beanie, red pompom
  - dad: Santa hat
  - mom: red scarf
  - grandpa: cream beanie + pine scarf
  - grandma: pine scarf
  - toddler: reindeer antlers
  - Kofi: earmuffs
  - Amara: cream beanie
  - Leo: Santa hat (flop -1)
  - Mei: red scarf
  - Sam: pine beanie
- demo/group.html `?festive`: swaps every cast member to its xmas version and adds a clay tree (stacked rippled cones, star, baubles), gifts, a garland over the board and paper snowflakes.

## Hárman a házban (lib/harman.js, lib/gear.js, lib/dog.js)
- Body scale via grownUp(base, legK, torsoK): Bence 1.1/1.04 (user: he should be small; level with Zsiga and Etus, Topi towers over all), Zsiga .98/1.02 (girl base, r .4), Topi 1.42/1.95 (r .95, legs r .4), Etus 1.08/1.12. "Big" = torsoK and r; raising legK alone only makes a character lanky.
- User decisions: Bence wears a dark navy Christmas jumper (story text says green); burglars must look menacing, not friendly; no hoods anywhere.
- Menacing face (keeps the round-eye bake): `lid` .4-.42 (share of the eye covered), `lidTilt` .3-.42 (slants down to the nose), `lidLow` .12-.14, pupils ~half size with a tiny highlight (.015), `browTilt` .2-.34 with browY just above the lid, `bags`, `shade`, no blush, expression stern / smirk. Topi also: stubble faceMask alpha .34, mouthDepth .09 (stern flips it to a frown), scar, black gloves (`colors.paw`), crowbar. 'happy' / 'sad' still soften him.
- Long coat / robe = torso + `skirt` in the same colour with `wrap` .03 (one panel over the other), `body.hem` 0, `knit` null, and a `belt` over the join. V opening = painted `body.vneck` + `lapels` or `shawl` strips. Popped collar: lapels.collarH .36, flare .13.
- Vest = shell over bodyRadius + .035; the arms poke through it (no armholes needed). `text` is baked on the back; braces are front-only when there is text.
- Odd socks: `shoes.left/right` override colours; `knit` { stripe | dots, toe, shaft }; trousers cropped (hemY .42, drape null, cuff null) or the hem hides them.
- Tartan: `legs.plaid`; the lap undoes the toe-out angle so its lines meet the legs'.
- Headlamp / goggles strap: strapClamp squashes the hair within ±.06-.17 of the strap, otherwise it sinks into the locks.
- gear.js `rings()` picks the winding by signed volume, so new tubes cannot come out inside-out. Closed loops need strip(..., closed = true) or they pinch at the back.
- Props: see "Holding objects".
- Dog: snout = `beak` (h .5, r .36, round .42, tipR .2), head scale .66, barrel len 1.75 r .4, legs r .105.
- demo/harman.html: `?shot=foto` renders the family photo; save it as demo/assets/harman-foto.jpg, the poster hangs it on the wall. Key amber 48 vs blue 34 / 13; more blue bleaches the burglars' faces.

### The family (Anya, Apa, nővér, ikertestvér)
- User decisions: Bence, his sister and his twin all wear the navy Christmas jumper (story text: sister in a white coat = variant `harmanNoverKabat`); sister has long girlish hair and FURRY earmuffs instead of headphones; twin has no plaster or glasses, he is a little taller (1.2/1.08 vs Bence 1.1/1.04), side-swept hair, relaxed upper lid (`lid` .23, `lidTilt` -.07, `lidColor` = skin).
- Scarf over a coat: `scarf.off` .06 lifts the tails above the lapels, and `lapels.collarH` 0 (a stand-up collar cuts through the loop).
- Coat closing: painted `vneck.y0` must sit above the point where the lapels meet (lapels.y + .12) and `lapels.cross` -.05 lets them overlap; otherwise a slit of the jumper shows under the lapels.
- Nose vs moustache: keep a gap. Apa: nose y -.13 r .078, moustache y -.29 r .058, mouth y -.405. The head bulges beyond the plain ellipsoid at the bottom, so a low moustache needs `moustache.z` .05 or only two dots stick out.
- Long hair = bob + `hair.mesh.tails`: two locks (r .15) over the front of the shoulders, plus `mesh.curtain` down the back.
- Furry earmuffs: `earmuffs.fur` .08 (420 cones combed down, none on the hair side), `pad` .2 = outside the hair, `fit: true` = the band is measured off the hair mesh (outermost point per angle) and lies on top of it; a fixed radius sinks between the locks and disappears.
- Ski jacket = `vest` with `quilt` 6 baffles, `puff` .05, strap false.

## Interactions (lib/interact.js)
- Big heads collide long before the bodies do. embrace(): both roll the head outward (.24) and the torso (.1), then sideways offsets .4-.85 are tried and the closest one wins; cheek passes cheek, torsos touch.
- snug(A, B, dir, press): gap from depth maps (cell .07) of every mesh except arms, legs, hands and props; press .05-.12 = clay squash, negative = distance to keep.
- palmTo: wrist = surface point + normal * lift k - fingers * .09 k; fingers follow the arm by 50 % (`follow`), otherwise the wrist breaks. `follow: 0` for pointing, handshake, high five.
- Arms are short: `stretch` .3 (up to .6 for reaching a head) lengthens the upper arm at the elbow; the sleeve hides it. A remaining shortfall under ~.2 is not visible; more = choose a nearer target (near shoulder blade, az +-2.2 to 2.6, not the spine).
- Face to face: right hand meets right hand, distance = bend * (both arm lengths); bend .92-1.02.
- set(w): walk in 0-.6, lean .15-.85, arms close .25-1, lift .7-1.
- GOTCHA: hold no props while interacting (strip props) unless the prop is part of it (the tin in 'atadas').

## Holding objects (lib/grip.js, GRIPS in lib/gear.js)
- `props: [{ type, hand }]` is enough: holdProp seats the prop, solves the fingers and stores them on the hand bone (`userData.grip`), so every pose keeps the grip.
- wrap (crowbar, any handle): handle axis = hand Z (across the fingers), centre at palm surface .012k + r, .116k + r below the wrist; each joint bends in .02 rad steps until its capsule touches. Thumb closes against the handle AND the closed fingers. r = the sleeve of the handle (.052).
- pinch (paper, phone, notebook, gingerbread): slab under the thumb, on the finger pads, held edge .054k off the palm. `edge` = which edge is in the hand, `face` = 'thumb' (front to the holder: phone, notebook) or 'fingers' (front to the audience: blueprint), `slide` = where along the edge.
- reach: `at` in arm lengths from the shoulder, `fingers` / `palm` directions in root axes (+Z = forward). It warns when the wrist bends > 50 deg or the target is out of reach: move `at`, don't force the wrist. `on` = grab a handle on another part (binocular barrels), `shrug` lifts the shoulder (.12). Etus with binoculars needs longer arms (ey -.42) because the head is so big.
- Arm hanging down = any prop looks dropped or edge-on. `idlePose` on the preset makes the lineup / turnaround demos hold it up.
- GOTCHA wrist stub: above the wrist the hand mesh follows the FOREARM bone and is squashed to 25 %, otherwise it pierces the cuff at a bent wrist and the sleeve at a bent elbow.
- Crowbar shape: hexagonal bar, tight gooseneck (x .2, y .655), both ends flattened to 20 % and widened 1.75x. A round open hook reads as a walking stick.

## Hair holes and pattern seams (fixed in lib/hair.js, lib/festive.js)
- Bald hole: strong `jitter` / `twist` leaves spots no lock covers. shellGeometry now fills bare spots enclosed by locks (closing radius 6 grid cells, only above .85 of the hairline angle) with a lower hair layer `mesh.under` .035; the V gaps between tips along the hairline stay.
- White slit on the crown: the sphere pole is many vertices at one point; a tuft crossing it (e1 < 0) gave them different heights. All pole vertices now share the mean height.
- Fair-isle: use fairIsleU(K, az, r), a whole number of 10-stitch repeats per turn, flake at the front centre. az * local radius shears the flakes at the back and breaks at the seam.
- Back of the head (`mesh.nape`, on by default in sweaterBoy y -.44 and sweaterGirl y -.74): one continuous layer down to an even hairline, locks trimmed to it. Tier tips alone end in spikes with scalp between them. `nape: null` for a bald crown (Grandpa).
- Long loose hair = `mesh.curtain` (one wavy slab round the back, rows [y, half width, depth], th 1.4, n 9, groove .2 fading in from the top), NOT a row of tails: separate ropes look like carrots.
- ALWAYS check hair from behind and from above: turnaround with cam=0,5.2,8 target=0,3.2,0, or lineup with a negative cam z.
