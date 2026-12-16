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
