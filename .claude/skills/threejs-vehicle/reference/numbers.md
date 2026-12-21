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

## 1b. Body styles (`style`) and the new presets

`style: 'notch'` (default, trunk lid) | `'hatch'` (tailgate + glass hinged at the roof's rear edge) | `'pickup'` (cab + bed + drop tailgate).
Optional accent colours all fall back to body/trim: `colors.roof, pillar, flare, bumper, mirror, stripe` (`stripe` set = bonnet stripes).
Other optional keys: `grilleInset 0.12, slatInset 0.33, grilleChamfer 0.01, headR 0.095, headInset 0.21, hoodBulge true, drive 'rwd'|'fwd', quarterLen (none), bedFloorY (wheelR+0.3)`.

### `mini`: small retro hatch (Mini-style, no badges)
| Key | Value | Why |
|---|---|---|
| frontX / rearX | 1.74 / -1.76 | 3.50 long. Overhangs only ~0.15 past the arches: **wheels at the corners** |
| halfWidth | 0.86 | narrow and tall reads "cute" |
| axles | 1.22 / -1.23 | wheelbase 2.45 = 0.70 × length (the coupe is 0.59) |
| wheelR / tireW / trackHalf | 0.31 / 0.22 / 0.72 | |
| archR / archCY / flare | 0.365 / 0.305 / 0.05 | black flares |
| sill / belt / hood R,F / deck / roof | 0.22 / 0.86 / 0.85, 0.78 / 0.88 / 1.38 | |
| cowlX / wsTopX | 0.70 / 0.22 | upright screen (~46°) |
| roofRearX / rearGlassBaseX | -1.50 / -1.69 | near-vertical hatch |
| doorFrontX / doorRearX | 0.62 / -0.52 | |
| ghBaseHalf / roofHalf | 0.80 / 0.68 | |
| quarterLen | 0.55 | **short quarter glass + thick black C-pillar**. Without it the car reads as an estate/wagon |
| grilleInset / slatInset / grilleChamfer | 0.37 / 0.40 / 0.06 | hexagonal chrome-surround grille between the lamps |
| headR / headInset | 0.115 / 0.20 | big round lamps |
| colours | body 0x1f4a36 · roof/mirror/pillar 0x16181b · stripe 0xefefea · flare 0x1d1f22 · bumper 0xd2d6db · rim 0xd4d7db | British racing green + white roof |

### `pickup`: 70s full-size pickup
| Key | Value |
|---|---|
| frontX / rearX / halfWidth | 2.45 / -2.62 / 0.97 |
| axles / wheelR / tireW / trackHalf | 1.55, -1.62 / 0.39 / 0.30 / 0.80 |
| archR / archCY | 0.47 / 0.41 |
| sill / belt / hood R,F / deck (bed rail) / roof | 0.36 / 1.04 / 1.03, 0.99 / 1.04 / 1.66 |
| cowlX / wsTopX / roofRearX / rearGlassBaseX | 0.84 / 0.26 / -0.56 / -0.60 (vertical cab back glass) |
| doors | 0.76 / -0.40 |
| bedFloorY | 0.72. Must sit above the coilover tops (wheelR + 0.27) |
| colours | body 0xa9432e · roof 0xece8df · bumper 0xc9ced4 |
The bed has 6 ribs, wheel tubs (`cbox` over each rear arch, because the back-face liners are invisible from inside the bed), rail caps, and a tailgate hinged at bedFloorY − 0.03 that opens +90°.
The hatch opens −1.2 rad about (roofRearX, roofY − 0.03).

### `spyder`: 918-style open mid-engine hypercar (unbadged)
| Key | Value | Why |
|---|---|---|
| frontX / rearX / halfWidth | 2.30 / -2.34 / 0.97 | long, wide, low (4.64 × 1.94) |
| axles / wheelR / tireW / trackHalf | 1.37, -1.36 / 0.36 / 0.30 / 0.83 | |
| rimRatio / rimStyle / spokes | 0.74 / 'spokes' / 10 | big open-barrel rim: brake disc + lime caliper (on the steer group) visible |
| archR / archCY / archSegs / archFlare | 0.40 / 0.36 / 9 / 0 | tight smooth arches, no flares |
| sill / belt / hood R,F / deck | 0.17 / 0.82 / 0.80, 0.60 / 0.88 | very low nose, deck above belt |
| roofY (windshield header) / cowlX / wsTopX | 1.10 / 0.58 / -0.02 | steep fast screen, header bar only |
| doors | 0.52 / -0.62 | frameless, no glass |
| ghBaseHalf / roofHalf / panelT / bevel | 0.86 / 0.74 / 0.07 / 0.03 | |
| headShape / headR / headInset | 'tear' / 0.085 / 0.27 | teardrop housing with 4 LED dots |
| fenderCrown / hoodHalf | 0.075 / 0.62 | raised front fenders with a valley hood between |
| roll hoops | top at roofY+0.03, body colour + dark cap | fairings run from hoop top (roofY+0.03-0.06) to the deck |
| mid engine | ex = (doorRearX + axleRearX)/2 - 0.05 | radiator in front, no driveshaft, no exhaust under body; top pipes in the lid |
| wing | auto-raises +0.2 at |speed| > 9 m/s | `setSpoiler` |
| colours | body 0xb9bec4 · pillar/flare/mirror 0x1b1d21 · glass 0x6f8494 · rim 0xa3a9b0 · caliper 0xa6e01e · tail 0xd0202a | liquid-metal silver + acid-green calipers |
**Lofted shell (v2, replaced the slab body after "too square" feedback):**
| Table | Values [x, v] |
|---|---|
| wMax | 2.30 0.64 · 2.18 0.79 · 1.98 0.90 · 1.62 0.985 · 1.12 0.985 · 0.72 0.93 · 0 0.905 · -0.62 0.93 · -0.98 0.985 · -1.76 0.985 · -2.12 0.94 · -2.34 0.86 |
| yShoulder | 2.30 0.50 · 2.10 0.64 · 1.80 0.79 · 1.42 0.87 · 1.0 0.845 · 0.60 0.79 · 0 0.77 · -0.60 0.80 · -1.0 0.89 · -1.38 0.95 · -1.80 0.94 · -2.15 0.90 · -2.34 0.85 |
| yCentre | 2.30 0.42 · 2.08 0.50 · 1.60 0.585 · 1.0 0.69 · 0.64 0.78 · -0.66 0.86 · -0.98 0.885 · -1.5 0.905 · -2.12 0.885 · -2.34 0.84 |
| yWaist | 2.30 0.29 · 2.0 0.36 · 1.4 0.47 · 0.5 0.50 · -0.6 0.53 · -1.4 0.58 · -2.34 0.52 |
| wInner | 2.30 0.34 · 2.0 0.42 · 1.4 0.52 · 0.53 0.56 · 0.52 0.80 (cockpit step) · -0.62 0.80 · -0.63 0.64 · -2.34 0.60 |
| nose/tail length | 0.22 / 0.22 (detachable "bumpers"); bottom 0.13 / 0.15 |
Section points: bottom (wMax − 0.06, or − 0.004 over an arch) → waist (wMax) → (wMax − 0.022, yShoulder − 0.10) → crown (wMax − 0.065, yShoulder) → round-over → inner edge → (wInner/2, yC + 0.004) → (0, yC + 0.008).
Fender hump − hood valley ≈ 0.18 at the front axle: this is what reads as a hypercar. The headlight is a stretched cylinder (1.6 × 0.7) lying on the hump slope, with its normal set to the surface normal.
The shell is double-sided with `shadowSide = BackSide` and consistently outward winding; without these the sun draws stripes (shadow acne).
Interior parts must use the tucked sill width (IW = wMax(0) − 0.075), or they poke through the lower doors.

Lessons: drop the amber markers and indicators (they read as 70s). A flat tail slab reads as a van, so use a black louvred mesh with slim red light bars. Small roll hoops disappear; they must reach the header height. Crash: Body ~19 %, Hood 70 % (same rig as the other cars).

### `suv`: modern luxury SUV (Range Rover-style, unbadged)
| Key | Value | Why |
|---|---|---|
| frontX / rearX / halfWidth | 2.50 / -2.55 / 1.0 | 5.05 × 2.0 |
| axles / wheelR / tireW / trackHalf | 1.50, -1.50 / 0.42 / 0.31 / 0.84 | 22-inch look; rimRatio 0.72, 10 spokes |
| archR / archCY / archFlare | 0.49 / 0.44 / 0 | body-colour arches |
| sill / belt / hood R,F / deck / roof | 0.42 / 1.23 / 1.22, 1.16 / 1.27 / 1.88 | high, flat clamshell bonnet; deck > belt = rising waist |
| cowlX / wsTopX / roofRearX / rearGlassBaseX | 0.98 / 0.20 / -2.33 / -2.47 | long flat roof, near-vertical tailgate |
| doors / rearDoorX | 0.88, -0.12 / -1.0 | 4-door look (rear door fixed) |
| bumperY / bumperH | 0.40 / 0.42 | tall bumper = short grille (a big grille slab reads as an old Lada) |
| headShape / headW / grilleInset | 'slim' / 0.33 / 0.43 | slim lamps flush with the grille top |
| colours | body 0xe6e6e2 · roof/pillar/mirror 0x141518 · grille 0x1a1c1f · glass 0x3e4a55 · interior 0x5b4a3c · seat 0xb8a58c | white with a floating black roof, tan leather |
Flags: sideVent (door vent + blade), tailBand (black tailgate band joining the lamps), bumperIntake (wide lower intake + skid plate).

### `sportSV`: performance SUV (Range Rover Sport SV-style, unbadged). v2: LOFTED body, matched to a side photo. v3: shorter, blunter nose (user: "nose too long")
`{...PRESETS.suv}` plus a `loft` (the same loft as the spyder, with the normal closed glasshouse on top):
| Key | Value |
|---|---|
| frontX / rearX / axles / wheelR / archR | 2.33 / -2.50 / ±1.50 / 0.43 / 0.49 (rimRatio 0.8). Front overhang 0.83 (it was 0.95, which read as long) |
| sill / belt / hood R,F / deck / roof | 0.40 / 1.13 / 1.13, 1.02 / 1.20 / 1.80 (a high, flat bonnet front) |
| roofDrop / roofSpoiler | 0.08 (roof falls linearly from wsTopX to roofRearX) / 0.14 |
| cowlX / wsTopX / roofRearX / rearGlassBaseX | 1.00 / 0.16 / -1.98 / -2.36 |
| doors / rearDoorX | 0.88, -0.14 / -1.0 |
| ghBaseHalf / roofHalf | 0.87 / 0.77 (must be ≤ the loft's shoulder z, wMax − 0.065, or the glass overhangs) |
| bumperY / bumperH / headW / grilleInset | 0.30 / 0.42 / 0.24 / 0.53 |
| loft wMax | 2.33 0.80 · 2.29 0.89 · 2.20 0.95 · 2.02 0.985 · 1.6 1.0 · 1.0 0.99 · 0 0.975 · -1.0 0.99 · -1.6 1.0 · -2.10 0.98 · -2.32 0.93 · -2.44 0.86 · -2.50 0.76 |
| loft yShoulder | 2.33 0.98 · 2.29 1.04 · 2.20 1.085 · 1.95 1.11 · 1.0 1.13 · 0 1.15 · -1.0 1.17 · -2.0 1.20 · -2.30 1.20 · -2.44 1.16 · -2.50 1.10 |
| loft yCentre | 2.33 0.995 · 2.29 1.05 · 2.20 1.095 · 1.95 1.12 · 1.5 1.13 · 1.0 1.14 · -2.2 1.22 · -2.44 1.18 · -2.50 1.12 |
| loft yWaist / wInner | waist 0.64 (nose) → 0.80 → 0.84 → 0.72 (tail); inner 0.62 → 0.86 (cabin) → 0.58 |
| nose / tail length | nose 0.20, bottomNose 0.24 / tail 0.30. A long, low, tapered nose makes an SUV look stretched; keep the SUV nose short and tall |
| colours | satin copper 0x9a5536 · roof/pillar/mirror 0x121316 · rim 0x6a6f76 |
Rules: on a closed car the loft has no centre panel between cowlX + 0.06 and rearGlassBaseX (the glasshouse sits there). Handles, shut lines, the side vent and the mirrors are placed with `LO.zAt(x, y)`, so they sit ON the curved skin. Bumper parts must stand ≥ 2 mm proud of the cap, or they are hidden (this was hiding the spyder's side intakes).

### Five more icons (all unbadged). Full values are in `PRESETS.*` in lib/vehicle.js.
| preset | body | key numbers | identity |
|---|---|---|---|
| `e30` (BMW E30 M3-style) | slab notch | 4.36 L, halfW 0.85, axles ±1.28, wheelR 0.31, belt 0.86, roof 1.36, doors 0.70/-0.40 (2-door) | kidney grille (2 × 0.17 wide at z 0.03–0.20) on a black panel, quad lamps (headR 0.072, inset 0.10, spacing 2.35 r), body-colour box flares 0.045, boot spoiler, Alpine white 0xedede8 |
| `gclass` (Mercedes G-Class-style) | slab hatch | 4.60 L, halfW 0.95, axles ±1.45, wheelR 0.41, sill 0.50, belt 1.30, roof 1.96, wsTopX 0.80 (upright screen), ghBase 0.90 ≈ roofHalf 0.87 (flat sides) | round lamps (0.11), 4-slat grille, amber wing-top indicators, black flares 0.07, rub strip at 1.0, spare wheel on the tailgate, silver 0xa9aeb2 |
| `model3` (Tesla Model 3-style) | loft notch | 4.72 L, halfW 0.925, axles 1.42/-1.455, wheelR 0.335, belt 0.95, hood 0.93→0.80, roof 1.43, roofRearX -0.75 → rear glass base -1.62 (fastback) | no grille, slim lamps (headW 0.30), lowIntake, glass roof 0x55687a, red 0xa3141c, white seats. autoLoft {nose 0.34, noseW 0.78, noseDrop 0.12, crown -0.01} |
| `focus` (Ford Focus-style) | loft hatch | 4.38 L, halfW 0.91, axles 1.38/-1.32, wheelR 0.33, belt 0.97, roof 1.47 (drop 0.07), roofRearX -1.52, glass base -2.02, quarterLen 0.3 | slim lamps, grille + lowIntake, roof spoiler, blue 0x1d4f91, red calipers |
| `sportage` (Kia Sportage-style) | loft hatch | 4.51 L, halfW 0.93, axles 1.37/-1.38, wheelR 0.37, belt 1.10, roof 1.64 (drop 0.07), roofRearX -1.68, quarterLen 0.36 | full-width black grille (inset 0.12, clamped inside the nose), boomerang DRLs, black arch cladding 0.06 + skirt, black roof, green 0x55624f |
Loft lessons:
- Smooth normals on 8-point sections still show stripes (zig-zag specular on long thin triangles). Sections are Catmull-Rom refined ×3 (`SUB`).
- Skins do not receive shadows (acne).
- The grille half-width is clamped to `zAt(frontX, y) − 0.05`.

### Spyder windshield frame
The header spans roofY − 0.072 … roofY − 0.035 and the base bar beltY − 0.005 … beltY + 0.04. Both follow aLineX(y), from +0.012 to −0.045 in x around the glass plane. The glass (beltY + 0.03 … roofY − 0.06) ends inside both bars, so there is no gap.
The lofted shell uses smooth normals (mergeVertices). Flat shading on a loft draws zig-zags, because each warped quad becomes 2 facets.

### Lessons from the new styles
- **Side clearance rule:** `room = frontX − (axle + archR + archFlare + 0.03)` (likewise at the rear). The bumper wrap is `clamp(room − 0.02, 0.07, 0.26)`. Side markers go only in the gap between the wrap and the arch, and are dropped if it is under 0.05. The rear lamp wrap is `min(0.09, roomR − 0.03)`. Coupe room is 0.45 (wrap 0.26), pickup 0.35/0.45 (0.26), Mini 0.075/0.085 (wrap 0.07). Before this rule the bumper ends poked into the Mini's fenders.
- Mini colours: the roof and mirrors are now black (0x16181b), with white stripes. A contrast roof gets roughness 0.6, otherwise a black roof flares white in the key light.
- A `cbox` chamfer must be **smaller than every box dimension**. If it isn't, the hull bulges past the faces (this hid the grille slats). Use `octPrism` for big corner cuts on thin parts.
- In hatch and pickup the tail lamps become vertical corner hulls that wrap 0.06–0.09 onto the sides. The 70s band and ribs are for notchbacks only.
- Things that make it read as a wagon: a long quarter glass, a long roof, and a rear glass rake under 0.1. Fix them with quarterLen, roofRearX and a black C-pillar.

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
- Rim: `TorusGeometry(0.17, 0.022, 6, 14)` lies in the XY plane with its axis along Z. **Spokes must lie in that plane:** `cbox(±0.16, ±0.016, ±0.012)` across, plus one from the centre down to −0.16. A spoke laid along Z sticks out through the front and back of the wheel (this was a real bug).
- Column: a `rod()` from 0.025 in front of the hub centre to (cowlX − 0.2, beltY − 0.08). Never start it behind the hub.
- Gear lever: `rod(base = (seatX+0.24, sill+0.19), tip = (seatX+0.28, sill+0.40))`, with the knob (`Icosahedron(0.034, 1)`) placed **at the tip vector** plus a gaiter. Never hand-place the knob next to a rotated cylinder.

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

## 8. Mobile (phone) UI
- Portrait fit: camera distance × `min(2.2, 1.15 / aspect)` when aspect < 1, applied to the default view, the crash camera and the chase camera.
- On ≤ 700 px wide screens: hide the hint, shrink the badge, and put the buttons in a single horizontally scrolling row.
- Touch drive pad (3×3 grid of 58 px buttons; pointerdown/up feed the same `keys` map). It shows only while driving on `(pointer: coarse)` screens, or with `?pad`.
- Drive mode turns the chase camera on. The Studio button turns it off.

### Lofted hatch tailgate (sportSV, sportage, focus)
The lofted tail (rearX → tailX, plus its cap) is split in y at `tgCut = clamp(bumperY + bumperH + 0.02, tailBottom + 0.16, lowerShoulder − 0.12)`:
- Below the cut is the rear bumper (detachable). Its skin and cap are clamped to y ≤ tgCut, which gives a flat sill shelf.
- Above the cut, the section moves into the tailgate group with a +4 mm gap. The tailgate group holds the glass, the deck skin, the tail skin and cap clamped to y ≥ tgCut + 0.004, plus the lamps and the band.
- The clamp is applied after the Catmull-Rom refinement (`clipProf`), so both pieces meet on exactly the same line.

Bug that led to this: without the split, only the glass lifted and the body-coloured tail stayed shut, so the boot looked like it didn't open.

### Hatch load space (all hatches/SUVs: `boot` group in the interior)
- Floor top: `fy = min(wheelR + 0.24, sillTop − 0.09)`. Sill top = tgCut (lofted) or bumperY + bumperH + 0.04 (slab). Box from rearX + 0.07 (lofted, 0.04 on slab) to rearBackX + 0.02.
- Carpet colour = interior lerped 35% toward 0x6a655d, roughness 1.
- Side trims run from the floor up to min(belt − 0.03, the tail's lower shoulder − 0.02). There are 4 convex segments per side, set 4.5 cm inside `LO.zAt`, so they follow a narrowing tail. A single hull would fill the chord.
- Arch housings around axleRearX ± 0.8·archR, top max(fy + 0.17, wheelR + 0.33), so they cover the coilover tops (wheelR + 0.27 at z = trackHalf − 0.27). Without them the springs poke through the floor.
- Also built: a load lip with a scuff plate, a bench back filler, 2 floor rails (z ±0.28), 4 tie-down rings and a boot lamp.
- The old dark parcel shelf was removed. The user read it as a wall across the opening.

### sportSV v4: rear clean-up (the user marked 4 ugly spots)
1. **Crumpled tail corner.** wMax fell too steeply (0.93 → 0.76 over the last 0.18 m). Fixed tail tables:
   - wMax: −2.10 0.985, −2.30 0.96, −2.42 0.92, −2.50 0.85
   - yShoulder: −2.44 1.185, −2.50 1.155
   - yCentre: −2.44 1.195, −2.50 1.165
   - waist end: 0.76
   - wInner: −2.3 0.84, −2.5 0.70

   Rear glass base −2.36 → −2.28 and roofRearX −1.98 → −1.94, so the black D-pillar sits inside the shoulder.
2. **Stray red dot on the side.** A long tail-lamp wrap dips under a bulging lofted skin and pokes out as a dot. On lofted (non-spyder) tails the wrap is now ≤ 0.05.
3. **Diffuser fins and tips hung below the bumper.** The diffuser is now a dark valance set INTO the bumper face (yb → yb + 0.19). Its 5 short fins stay inside it, and the quad tips sit flush in it (r 0.042).
4. **Door vent looked like a flat wedge.** On a curved door the vent and blade are hulls built from per-end `zSkin` depths, so they sit flush.

### Spyder v3: wrap-around windshield (918-style)
- `wsBow` 0.07 / `wsBowTop` 0.25 / `wsBulge` 0.03.
- `wsX(y, u) = aLineX(y) − lerp(wsBow, wsBowTop, t)·u² + wsBulge·4t(1−t)`, where u ∈ [−1, 1] across the screen and t runs up its height. The centre stays at the A-line, and the edges sweep back further at the header than at the base.
- Glass: a 10×7 smooth, double-sided grid. Its half-width is ghHalf − 0.03, which sits under the pillars.
- Header and base bar: 9 convex hull segments each, following the bow, 0.052 deep.
- A-pillars: 4 hull segments following the glass edge, 0.072 × 0.044.
- With a curved screen the straight dark cowl box is dropped. A body-colour `scuttle` skin (cowlX − 0.14 … cowlX + 0.062) fills the gap to the frunk lid.

### sportSV v5: full front bumper (the user circled the nose underside)
- Problem: the nose bottom stayed at sill height (0.40) until noseX and then dropped. A 0.30-long splitter ran back under it, so from the side it read as a floating ramp with a hollow above it.
- New loft option `bottomNoseX`: the lower edge starts dropping there (SV: 2.0, right after the front arch), down to bottomNose 0.27, eased with `t^0.7`.
- New `splitterLen` (SV 0.12): only a short lip under the bumper.

### Spyder v4: windshield matched to a photo of the real 918 glass part
- Front view is a trapezoid: roofHalf 0.62 against ghBaseHalf 0.86, so the top is about 72 % of the base width.
- The lower edge is a "smile": `wsBaseY(u) = belt + 0.03 − wsSag·(1 − u²)`, with wsSag 0.04.
- The frame is black ceramic frit ON the glass (6 mm proud), not chunky bars:
  - bottom band 0.055–0.075 tall, reaching 5 cm down to the body
  - top band 0.038
  - side bands on the outer 5 % of the width
- A-pillars are thin (0.046 × 0.036) and sit behind the side frit.
- wsU gets extra stations at ±0.95.

### Spyder v5: matched to a top-front photo of the real car
- **Cockpit moved forward.** cowlX 0.58 → 0.90, wsTopX 0.34, doorFrontX 0.66. The bonnet was too long.
- **Loft front.** wMax nose 0.74/0.86/0.935 (blunter). Fender humps (yShoulder) 0.67 → 0.87, held to 1.15. Bonnet valley (yCentre) 0.43 → 0.73 at the cowl. wInner breaks at 0.67/0.66.
- **Windshield** (photo: straight header, smile-shaped base, wrap-around lower corners):
  - wsBow 0.22 (base corners sweep back), wsBowTop 0.05 (almost straight header), wsSag 0.05.
  - Corners are rounded by `wsCorner(u)`: the base rises 0.035 and the top drops 0.03 over the outer 20 %.
  - There are no separate A-pillars any more. The frame is the black frit band (sides 7 %, 2.2 cm deep), and the base band runs straight down to beltY − 0.012, so the corners rest on the body.
- **Dash bug.** The dash spanned cowlX − 0.36 … cowlX − 0.05 at full IW. With the screen ahead of the door opening, its top poked through the fender humps and showed as black flaps at the glass corners. On spyders the dash now ends at doorFrontX + 0.03, and its width is limited to zAt − 0.06.
- **Front intakes.** intakeC 0.40 (centre half-width), intakeCH +0.06, intakeSideH 0.10 (tall corner intakes).
- **Headlights.** They sat 55 % of the way from the inner edge to the crown, with a fixed 0.22 roll, so the outer edge sank into the hump. They now sit at 62 %, 2 cm proud of the surface, and roll with the real sideways slope `atan2(P3.y − P5.y, P3.z − P5.z)`. The lens is 0.6 wide (was 0.7).


## Snowmobile (lib/snowmobile.js), metres, +X forward
- **Base trail sled:**
  - ski stance ±0.54; spindle (steer pivot) x 0.70; ski 1.18 × 0.15
  - track 0.38 wide, from x 0.05 to −1.45; lug 0.032; pitch 0.076; belt 0.024
  - track loop = convex hull of 3 circles:
    - sprocket (0.05, 0.28, r 0.11)
    - rail bend (−0.15, 0.10, r 0.10)
    - idler (trackRearX, 0.11, r 0.12)
    - resampled to 160 belt points; lugs are an InstancedMesh re-laid by roll()
  - hood sections [x, top, bottom, halfW]: 1.36/.36/.30/.10 → 1.24/.46/.30/.24 → 1.06/.55/.34/.32 → 0.82/.65/.40/.36 → 0.56/.74/.45/.38 → 0.40/.78/.48/.33 → 0.24/.74/.48/.24
  - windshield base x 0.52, height 0.27, lean 0.16, half-width 0.34; glass 0x8ea4b8 at opacity 0.42
  - bars x 0.14, y 1.0, half-width 0.41
  - seat from 0.20 to −1.05, top 0.81, half-width 0.205
  - tunnel y 0.48, half-width 0.26 (trim black with a body-colour stripe); boards half-width 0.44
- **mountain:**
  - stance 0.47; track to −1.86; lug 0.065
  - bars at y 1.12 on a riser 0.12; short screen 0.16; lime 0x9bd22e
- **utility:**
  - stance 0.57; track 0.50 wide, to −1.72
  - screen 0.42; two-up seat plus backrest; rack; yellow 0xf2b705
- **classic70:**
  - stance 0.42; slab hood; round lamp; chrome bumper; steel skis; orange 0xe86a1c over cream 0xefe6cf
- **Rig:**
  - setHood: `rotation.z = −ease·1.05` about the nose
  - doors are the side panels, hinged at the front
  - trunk is the cargo lid; setBodyLift 1.1 m
  - wheels: FL/FR are the skis; RL/RR are spray emitters (noDetach)

## Ski lift (lib/skilift.js)
| | chair (quad) | gondola (8) |
|---|---|---|
| rope gauge (bull wheel Ø) | 5.2 | 6.0 |
| tower height / max span | 8.5 / 42 (scene uses 30) | 12 / 60 (scene 46) |
| carrier spacing / speed | 14 m / 2.4 m/s | 24 m / 4.2 m/s |
| grip → seat / floor | 2.35 | 3.1 |
| rope height in station | hang + 0.55 | hang + 0.3 |
| sag | 4·0.022·span·t(1−t) | 0.020 |

- **Chair:**
  - width = seats × 0.52; the backrest sits at x −0.42 behind the grip line
  - restraint pivot (bx + 0.05, −1.62); arms 0.86 long
  - the bar is up by 1.45 rad within 7 m of a station and fully down 6 m later
  - rider eye (−0.1, seat + 0.95, 0.62)
- **Cabin:**
  - 1.9 × 1.6 × 2.05 m with chamfer 0.16; window band from floor + 0.9 to roof − 0.3
  - doors slide 0.4 m
- **Tower:**
  - tube r 0.24 → 0.34; crossarm at H, extending gauge/2 + 0.55
  - sheave train: 6 × r 0.16 at a 0.42 pitch, tilted to the mean slope of the two spans
- **Terminal:**
  - bull wheel at hang + seatH; plinth down to −6 so it sits on slopes
  - canopy at bull wheel + 0.7, extending ±(r + 1.4) by ±(r + 1.2)
  - hut 2.4 × 2.0 at z = r + 3.6 (up-line side)
- **Snow scene:**
  - `snowHeight`: softplus knee at x = 26 (L 9, grade 0.36) plus rolls ramping in from x 14 to 44, plus valley walls beyond |z| 70
  - chairlift from (10, 16) to (150, 20)
  - gondola from (8, −26) to (205, −30)
  - piste z −12 to 6, with markers every 11 m
  - 340 instanced pines (trunk plus 3 boughs plus 3 snow caps); the lodge is at (−15, −19)

## Sled trailer (lib/sledtrailer.js): 2 passenger seats + ski basket
- **Hitch:**
  - ball at sled x = trackRearX − 0.32, y 0.30; plate and post on the tunnel end
  - A-frame drawbar 0.95 long; its tubes run INTO the raked nose (end at nose − 0.2, floor + 0.11, ±(half − 0.14)) and bolt to a mounting beam, otherwise the slope leaves a visible gap
  - coupler gusset and 2 sagging safety chains to the sled hitch plate
- **Tub** (lengthened from 2.45 to 2.9 so the seats have legroom):
  - 2.9 × 1.0, floor 0.27, rim 0.50
  - built hollow: floor pan, walls 0.035, raked nose, rear wall
  - accent stripe = sled body colour; tub = sled trim colour
- **Runners:** 2 skis at z ±0.42, 0.11 wide, nose upturn 0.17, keels, 3 pairs of stanchions each
- **Seats:**
  - 2 side by side, cushions from x −1.78 to −2.28, top 0.66, half-width 0.46
  - footwell 0.7 m from the seat edge to the footrest bar (nose − 0.3, floor + 0.2), with angled foot plates
  - backrests to 1.18, raked back 0.14
  - front grab bar at y 0.86, side handles, foot mat
- **Basket:**
  - x −2.46 to −3.76, frame top 0.98, mesh wires every 0.11
  - slot bar at 42 % along, holding 4 pairs of skis (1.58 long, leaning back 0.32 rad, Euler order ZYX so mirrored skis keep the lean)
  - 2 pairs of poles in the rear corners
  - drop gate hinged at the floor, opens 1.45 rad, carries the tail lamps
- **Kinematics** (follower, L = 2.3): `yaw += −Δheading − dist·sin(yaw)/L`, clamped to ±1.25. fitGround pitches about the hitch so the point 60 % down the tub rests on the terrain (3 iterations, ±0.5 rad).
- **Gotcha:** `parent.add(child)` returns the PARENT. Never chain `.position.set` on it, because that moves the parent. This bug had sunk the lift tower tubes halfway into the ground.

## Aerial tramway (lib/tramway.js)
- **Line:** valley (−2, −58) to summit (255, −64), 257 m; 2 lattice towers, height 24 m, raised automatically until clearance ≥ 6 m. Measured minimum 9.1 m.
- **Ropes:**
  - lanes ±6; track ropes at lane ± 0.35, r 0.045; haul rope r 0.03 at rope − 0.15
  - sag 0.016·span, not applied inside stations
- **Cabin:**
  - 7.0 × 3.4 × 2.8; roof 3.6 below the rope; carriage pivot 0.55 above it
  - 2 bogies × 8 rollers (r 0.16); C-hanger outward 1.0 m (clears the saddles, which reach |z| ≤ 6.55)
  - glass band from sill (floor + 1.05) to roof − 0.45; 2 sliding door leaves 0.92 wide on the platform side
  - pendulum: `ω' = −(g/5)φ − a/5 − 0.9ω`
- **Motion:** vmax 9 m/s, accel 0.6, creep 0.35; dwell 10 s (doors open after 1 s, close 2 s before leaving)
- **Tower:**
  - legs at z ±4.6 → ±3.05, chord half-size 0.9 → 0.45; bracing every ~2.2 m; ties at ¼, ½, ¾
  - crossarm 1.0 deep, spanning ±6.55; saddles 4 m long at crossarm top + 0.24 (rope at tower top + 1.28)
- **Station:**
  - hall 17.5 × 23 × 11.2; platform 1.2 high, centre |z| ≤ 4.15, outer walkways from 7.85
  - window band 3.0–7.2; portal openings z 3.6–9.6, lintel at 9.4
  - rope height in the station = pf + cabH + roofToRope − 0.2 = 7.4
  - bull wheel r 6 at x −4.8
- **Control room:**
  - annex z 11.5–17.5, x −6 to 6, floor 4.43, ceiling 7.6; front glass leans out 0.6 m
  - console segments at x 4.6 (2.6 long) plus wings rotated ±0.567 rad (1.3 long)
  - desk 0.765 high; sloped panel at 0.42 rad; monitors 0.6 × 0.36 on a 1.02 shelf
  - eye (0.9, F + 1.75, Z0 + 2.95) looking at (5.6, F + 1.15, Z0 + 2.6), fov 62
- **Lighting:** interior point lights: room 9 cd (range 12 m), hall 260 cd (range 30 m). In the snow scene the sun's shadow camera follows the orbit target.
- **Passenger grab handles** (two-up sleds: utility, family): a loop tube (r 0.017) on each seat side at x = lerp(seatFront, seatRear, 0.68).
  - The loop spans ±0.15 and runs from seat top − 0.13 up to seat top + 0.03, standing 0.065 out from the seat side.
  - A black grip (r 0.024) wraps the top of the loop; each foot has a metal mount plate.

## Quality pass (paint, glass, light, fit)
| What | Value |
|---|---|
| Paint | MeshPhysicalMaterial, roughness 0.5, metalness 0.1, clearcoat 0.7, clearcoatRoughness 0.18 (coloured roof: clearcoat 0.45) |
| Glass | colour x 0.5, opacity 0.4 (suv, sportSV, gclass, focus, sportage: 0.68), roughness 0.06, metalness 0.25, envMapIntensity 1.5, depthWrite off, no shadow |
| Environment intensity | studio 0.62, desert 0.45, snow 0.4 |
| Hemisphere light with the environment on | studio 0.75, desert 0.85, snow 0.95 (were 1.1 / 1.25 / 1.35) |
| Studio | fill light 0xcfdcff at 1.1; floor 0x292a2d with envMapIntensity 0; fog 11 to 34 |
| Studio soft boxes (x, y, z, w, h, d, brightness) | top 0,9,0,9,0.4,5,3.4 · right 2,4,10,10,2.2,0.3,4.5 · rear-left -9,3.5,-4,0.3,2.2,9,3.2 · front 9,3,-5,0.3,1.6,7,2.4 |
| Bumper chamfer | (x0 - 0.035, W + 0.028), (x0 + 0.55 ext + 0.004, W - 0.012), (x0 + ext, W - 0.1) |
| Slim lamps (headW / headWrap / headH / headRise) | model3 0.26/0.34/0.10/0.06 · focus 0.24/0.34/0.12/0.05 · sportSV 0.24/0.17/0.10/0.02 · sportage 0.12/0.24/0.11/0.035 + hook DRL |
| Tail lamp ribbon | height 0.05, wrap 0.20 (spyder 0.16) |
| Grille inset | focus 0.55 (drop 0.08), sportage 0.40 |
| Wheelhouse dome in the boot | radius archR + 0.022; inner wall at min(0.54, trackHalf - 0.385), clear of the coilover |
| Side trims | 8 cm segments, 3 cm thick, 1.8 cm above the dome |
| Door jamb / seal | 4 cm and 3.5 cm wide, dark, on both sides of each gap |

### Rear ends
| Part | Value |
|---|---|
| Number plate | 0.44 x 0.115, frame + 0.012, 6 raised blank marks, two lamps above |
| Chamber gap | 0.005 each side; lens stands 0.014 proud of the dark housing |
| 70s panel | lamp 0.37 wide: reverse 0-0.2, three red cells; 6 chrome fins; round lock r 0.035 |
| 80s lamp (e30) | 0.36 wide: amber top-outer, reverse top-inner, three red cells |
| Upright lamp, bottom to top | reverse 0.04-0.23, amber 0.25-0.44, red 0.46-0.97 |
| Lofted LED lamp, h / w / wrap | model3 0.13/0.34/0.30 · focus 0.15/0.26/0.34 · sportage 0.13/0.28/0.28 · sportSV 0.10/0.44/0.20 · spyder 0.05/0.42/0.16 |
| Smoked lens colour | tail colour x 0.42 |
| Exhaust tip | r 0.036, 0.13 long, 0.028 below the bumper |

### Front ends and number plate
| Part | Value |
|---|---|
| Plate texture | 512 x 128 canvas, one texture for both plates; bold narrow sans 98 px, shrinks to fit 462 px; max 10 characters |
| Front plate | 0.42 x 0.10-0.11, 6 mm ahead of the bumper; sportSV y 0.585, spyder 0.335, model3 0.42 |
| Round lamp (radius r) | bezel r + 0.016-0.02, dark gap r + 0.004, reflector 0.94-0.99 r, lens 0.84 r tapering to 0.52 r, 3 ribs |
| Lamp emissive | off 0.22, on 2.2 |
| Grille | 6 slats 12 mm + 26 mm centre divider; mesh cell 0.034-0.05, wire 7 mm; bars 40 mm |
| Air dam | 0.08-0.10 deep, fog lamp r = min(0.05, 0.36 x depth) |
| Lofted lower mouth | 0.6 x nose half-width, 0.09-0.13 high; corner pockets 0.13-0.18 high, wrap 0.13 |

### Lids on lofted cars, demo UI
| Part | Value |
|---|---|
| Lid | gap 6 mm, thickness 14 mm, hinge = highest point of the rear edge + 4 mm |
| Gutter | 24 mm deep, 45 mm wide, near-black, fixed to the body |
| Firewall / liner top | skin height - 0.022 / - 0.02 |
| UI sheet | radius 30 px, blur 28 px, glass rgba(28,28,32,.72); toggles 56 px, min target 44 px; spring cubic-bezier(.32,.72,0,1) .45 s |
| Camera with sheet open | view offset 0.36 x sheet height (portrait), 0.45 x sheet width (landscape phone) |
| Drive pad | 15.4 vw round buttons (52-68 px), steering left, pedals right |

### Roof, pillars, glass: working numbers
| Part | Value |
|---|---|
| Roof skirt (`ROOFSKIRT`) | hangs 72 mm below the roof line |
| Roof lip (`ROOFLIP`) | 12 mm wider than the pillars on every side; front and rear edges follow the windscreen and rear-glass planes |
| Roof top face | roofHalf - 50 mm, front edge wsTopX - 40 mm, rear edge roofRearX + 70 mm |
| Pillar tops | end 30-40 mm below the roof line, so always inside the skirt |
| Door frame top | skirt - 4 mm (shut line), follows `roofDrop` at the rear |
| Roof seal behind that line | 50-112 mm below the roof, 36-56 mm inside the pillar face, near-black |
| Belt seal | from 50 mm inside the glass to 12 mm (flat body) / 20 mm (lofted) past the body's inner edge |
| C-pillar foot | runs 50 mm down into the body |
| Side glass bottom | belt - 12 mm; rear glass bottom deck - 12 mm; rear glass sides 30 mm inside the pillar face |
| Dash top, parcel shelf | 55 mm / 52 mm inside the pillar face |

Measured with `node scripts/fit-check.mjs` (roof edge = share of side rays at the roof edge that hit the roof; leaks = rays that reach the cabin past glass and body):

| Preset | Roof edge before | after | Leaks before | after | Rays |
|---|---|---|---|---|---|
| coupe70 | 62% | 100% | 350 | 3 | 27264 |
| muscle | 0% | 100% | 480 | 7 | 25875 |
| sedanBlue | 2% | 100% | 343 | 1 | 29820 |
| sand | 62% | 100% | 350 | 3 | 27264 |
| e30 | 54% | 100% | 128 | 1 | 25920 |
| mini | 0% | 100% | 68 | 0 | 31080 |
| suv | 0% | 100% | 67 | 0 | 57090 |
| sportSV | 0% | 100% | 63 | 0 | 55536 |
| gclass | 29% | 100% | 12 | 6 | 54075 |
| pickup | 0% | 100% | 12 | 7 | 21285 |
| model3 | 0% | 100% | 495 | 17 | 31200 |
| focus | 0% | 100% | 251 | 2 | 37665 |
| sportage | 0% | 100% | 231 | 1 | 41325 |
