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

## Ears (lathe, flattened)
- cat: height 0.72, base radius 0.38, profile r = R·(1−t)^0.75 with a round tip of radius 0.1, z-flatten 0.74.
- placement: x ±0.42, y 0.32, z −0.06 (head-local); roll 0.36, yaw 0.12, pitch −0.1 (order YXZ).
- A **root** cone (r 0.55·R at y −0.28) is sunk into the head, so no base edge shows from behind.
- inner pink: |x| < 0.6·r(y), between 0.06h and 0.83h, front faces only (n.z > 0.15…0.35).
- bear: R 0.21, h 0.38 (×0.62 profile), x 0.5, y 0.5, roll 0.55. bunny: R 0.3 (×0.55), h 0.5 (×2.2), x 0.2, roll 0.12.

## Body and limbs
- body: lathe y 0.2 → 1.55, r 0.45·sin(πt)^0.42·(1 − 0.12t), z × 0.86.
- belly: egg shape centered at y 0.8, half-height 0.52, half-width 0.25, 12% wider at the bottom.
- arms: capsule r 0.145 from the shoulder (±0.27, 1.1) to the paw (±0.5, 0.66), pitched 0.1 forward. The paw swells by +24%. Cream starts at 0.93 of the length, so the cream is a mitten tip only.
- legs: capsule r 0.19 at x ±0.2, from y 0.16 to 0.42.
- feet: ellipsoid 0.215 × 0.12 × 0.27 at (±0.21, 0.105, 0.07), sole flattened, toed out 0.08 rad.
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
- Exported GLB with embedded PNGs ≈ 8.9 MB. Pass `maxTextureSize: 1024` to get about 3 MB.
- A blink texture is baked lazily at half resolution on the first blink.
