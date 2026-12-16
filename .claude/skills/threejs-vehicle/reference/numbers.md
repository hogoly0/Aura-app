# Working numbers: verified in screenshots (see ../screenshots)

All of these produced the shots in `screenshots/`. Change them one at a time and re-shoot.
Units are metres. Axes: **+X forward, +Y up, +Z right**. The car origin is at ground level, midway between the axles.

## 1. Hero body (`PRESETS.coupe70`): a 70s two-door coupe like the reference video

| Key | Value | Meaning / rule of thumb |
|---|---|---|
| frontX / rearX | 2.30 / -2.32 | nose / tail planes (length ≈ 4.62 + bumpers 0.07 each) |
| halfWidth | 0.93 | outer skin. Width ≈ 0.40 × length |
| axleFrontX / axleRearX | ±1.36 | wheelbase 2.72 ≈ 0.59 × length |
| wheelR / tireW | 0.345 / 0.27 | wheel centre Y = wheelR (ride height comes from wheelR) |
| trackHalf | 0.775 | tyre outer face = 0.775 + 0.135 = 0.91, about **0.02 inside the skin** (flush look) |
| archR / archCY | 0.415 / 0.35 | arch top 0.765, which leaves **~0.07 gap over the tyre**. Bigger gaps look toy-like |
| archSegs | 6 | 6 facets make the polygonal 70s arch. 8+ reads round and modern |
| archFlare | 0.042 | white flare band width. 0.055 was too chunky |
| sillY | 0.25 | bottom of the body sides |
| beltY | 0.88 | window line / door top |
| hoodRearY / hoodFrontY | 0.875 / 0.80 | the hood slopes down to the nose |
| deckY | 0.905 | trunk deck |
| roofY | 1.35 | total height ≈ 0.29 × length. 1.37 looked tall |
| cowlX / wsTopX | 0.80 / 0.10 | windshield base / top. Rake = atan(0.47 / 0.70) ≈ 34° from horizontal |
| roofRearX / rearGlassBaseX | -0.92 / -1.50 | formal notchback rear window |
| doorFrontX / doorRearX | 0.72 / -0.56 | the long coupe door (1.28) |
| ghBaseHalf / roofHalf | 0.855 / 0.70 | tumblehome: the glasshouse leans in 0.155 per side |
| panelT / bevel | 0.075 / 0.022 | skin thickness / 1-segment chamfer on every extrusion |
| bumperY / bumperH / bumperOut | 0.29 / 0.15 / 0.07 | white wrap-around bumpers, 0.26 of wrap down the sides |
| panel gaps | 0.008 | between door and fender/quarter. These gaps are where the dark shut lines come from |
| crease | belt-0.03, h 0.018, out 0.012 | shoulder line that catches the key light |

Variants are just overrides:
- `muscle`: `roofY 1.30, wsTopX 0.0, roofRearX -0.80, rearGlassBaseX -1.62, wheelR 0.36, tireW 0.31, body 0x8e1f24`
- `sedanBlue`: `roofY 1.40, roofRearX -1.05, wsTopX 0.16, body 0x4d73a8` (the "Sonnet" blue from the video)
- `sand`: `body 0xc9b28a`

## 2. Palette (hex)
```
body 0x34475b (slate navy; 0x2f3d4c read near-black)   trim/flares/bumpers 0xe4e7ea
chrome 0xc5cad0   glass 0xa9c1d4 (+0.08 emissive so it never goes black)
tire 0x1c1e21     rim 0xbfc4ca   rim barrel 0x6d737b   lugs/dark 0x16181b
interior 0x555b64 seat 0x6a717a  grille 0x22262b       chassis 0x3b4047
spring 0xe07b4f (copper-orange coilovers)   engine 0x55606b
tail 0xc7272c  amber 0xf08a1c  lamp 0xf6f2df
```
Materials: `MeshStandardMaterial({flatShading:true, roughness:0.62, metalness:0.08})`. Body paint uses roughness 0.45 and metalness 0.15. Chrome uses 0.3 / 0.6.
Lights: emissive 0.35 (head) and 0.25 (tail) when off, 2.2 / 1.6 when on.

## 3. Wheel recipe (R = wheelR, w = tireW)
- Tyre: a `LatheGeometry` with **18 segments**. Profile in (r, axial):
  `[.6R,-w/2+.01] [.86R,-w/2] [.96R,-w/2+.025] [R,-w/2+.07] [R,w/2-.07] [.96R,w/2-.025] [.86R,w/2] [.6R,w/2-.01]`, then `rotateX(π/2)`.
- White sidewall ring: `RingGeometry(.79R, .855R, 18)` placed at z = w/2 + 0.003.
- Rim barrel: `r .6R` in the dark grey. Dish: `r .53-.56R`, 0.03 thick, light grey. Hub cap: `.17-.22R`.
- 6 lug holes: `CircleGeometry(0.022, 6)` at radius .37R.
- Rig: `steerPivot (rot.y) → spinGroup (rot.z = -dist/R) → visual` (the visual is rotated π about Y on left wheels).

## 4. Chassis
Rails at z ±0.46, y sill+0.02..sill+0.12. Five crossmembers. Pan at ±0.62.
Coilover: a helix `TubeGeometry`: 5 turns, r 0.075, height 0.24, tube 0.016, 5 radial segments. Damper r 0.04, cap r 0.1.
They mount at `(axle ∓ 0.08, wheelR - 0.02, ±(trackHalf - 0.27))`. Their tops must stay **below the trunk floor (wheelR + 0.26)**.
Engine block 0.62×0.34×0.48 at front axle −0.05. Air cleaner top clamped to **hoodFrontY − 0.07**.

## 5. Hinges and rig ranges
| Part | Pivot | Axis | Open |
|---|---|---|---|
| door | (doorFrontX, 0, ±(W-0.01)) | Y | ±1.15 rad (66°) |
| hood | (cowlX+0.06, hoodRearY) | Z | +0.95 rad |
| trunk | (rearGlassBaseX-0.02, deckY) | Z | −1.05 rad |
| steer | wheel pivot | Y | ±0.5 rad; steering wheel rotates by −4 × steer |
| body lift (chassis reveal) | body group | Y | +1.7 m; turn off body castShadow when t > 0.5 |
Easing is smoothstep, at about 2.2 units/s (steer at 4/s).

Steering wheel: X = min(cowlX − 0.42, windshieldX(belt + 0.2) − 0.24). Otherwise raked screens clip the rim.

## 6. Renderer, lights and cameras
- `ACESFilmicToneMapping`, exposure 1.05, sRGB output, `PCFSoftShadowMap`, 2048 shadow map, bias −0.0004, normalBias 0.02.
- **Studio**: background/fog 0x3a3a3a (fog 18→46). Hemisphere 0xe8eef5 / 0x4a4d52 at 1.1 (ground must not be near black, or open hoods go black). Key light 0xffffff 2.4 at (5,9,6). Fill 0xbfd2ff 0.7 at (−6,4,−5). Rim 0.6 at (−3,5,8). Grid 80/160 in 0x4c4c4c / 0x464646. Red X axis line 0xb23b3b.
- **Desert**: sky/fog 0xf2d9b0 (30→140). Hemisphere 0xfff3dc / 0xc9814a at 1.25. Sun 0xffe2b8 2.8 at (−9,14,7). Sand vertex colours 0xe0a465 / 0xd08e52 / 0xe9b778. Rocks 0xc66f45 / 0xb35e3b. Cactus 0x4e8048.
- Camera: FOV 35, target (0, 0.55–0.65, 0).
  hero 3/4 `(5.4,1.9,5.2)` · side `(0.2,1.0,8.6) fov 32` · front 3/4 `(6.6,1.5,-3.6)` · rear 3/4 `(-5.6,2.2,4.4)` · doors+hood `(3.2,2.6,5.2)` · chassis reveal `(6.4,3.4,6.6) → (0,1.05,0)`.

## 7. Drive and crash tuning
- Bicycle model: `heading += v/wb · tan(steer) · dt`. Throttle 9 m/s², drag `v *= 0.85^dt`, top speed 24, steer ±0.55.
- Body pitch/roll spring: k = 60, damping 9, input gain 0.004 (applied to accel and lateral g).
- On impact at speed v: dent radius 0.75, depth min(0.32, 0.035·v). Body −7v, Hood −2.6v, Bumper −14v. The bumper detaches when Bumper ≤ 0.
  Above **v > 7** the wheel on the impact side detaches. The hood pops to 0.18 below 85%.
  The car bounces back at −0.15·v. With a lost wheel it pulls 0.08·v rad/s toward the missing side and drops 0.06 at that corner.
- Debris: gravity 9.81, bounce 0.28, friction 0.7, spin damping 0.6.
- The crash test (in `scripts/shoot.mjs`) starts at x −14, z −0.45, v 15 toward a pole at (10, 0). After 1.9 s plus 1.4 s it is lying in its final state.
