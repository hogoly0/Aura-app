---
name: threejs-vehicle
description: Build stunning, fully rigged low-poly cars, snowmobiles and ski lifts (chairlift, gondola, aerial tramway with a detailed control room) in three.js with opening doors, hood and trunk, steering and spinning wheels, an interior, a chassis with coilovers, lights, and crash damage (dents plus detachable bumpers and wheels). Use when the user asks for a car, vehicle, truck, snowmobile, ski lift / chairlift / gondola / cable car / aerial tramway or driving model or game in three.js or WebGL, a car configurator, a low-poly vehicle, or a "vehicle skill". Includes a spec-driven builder, studio, desert and snow (ski area) scenes, drive and crash demos, a screenshot harness, and tuned numbers.
---

# three.js Vehicle Skill

This skill builds a production-looking low-poly car **procedurally, from numbers**. There are no model files.
The result is part-separated and rigged: doors, hood and trunk open, front wheels steer, all wheels spin, and the body can lift off to show the chassis.
Damage dents panels, and bumpers and wheels can fly off.

## Use it in ANY chat (no npm, no internet needed)
This folder is self-contained. The fastest way to give the user a working model:
1. **Whole demo, ready now:** `dist/vehicle-skill.html` is the full showroom (all cars, sleds, trailer, lifts, tramway, drive, crash) in one offline file. Copy it to the outputs folder, or publish it as an artifact, as it is.
2. **A custom scene (the usual route):** write a small *classic* script that reads everything from the global `VK` (start from `templates/example-scene.js`), then splice it with the prebuilt kit:
   ```bash
   python3 scripts/make-artifact.py my-scene.js out.html --title "My Garage"
   ```
   `dist/vehicle-kit.js` (≈850 KB) = three.js r170 + OrbitControls + every lib here, exposed as `VK.THREE`, `VK.OrbitControls`, `VK.createVehicle`, `VK.createSnowmobile`, `VK.createSledTrailer`, `VK.createSkiLift`, `VK.createTramway`, `VK.buildStudio/buildDesert/buildSnow`, `VK.setupRenderer`, `VK.PRESETS`, `VK.SLED_PRESETS`, `VK.LIFT_PRESETS`, `VK.TRAM`, `VK.TRAILER`, `VK.dent/detach/stepDebris`, `VK.prim`, `VK.bake`, `VK.autoLoft`, `VK.snowHeight`, `VK.createDust`, `VK.rng`. No CDN and no import maps, so it also works in sandboxes without internet.
3. **A NEW vehicle:** add a preset (spec object) in your scene script and pass it to `VK.createVehicle(spec)`, e.g. `createVehicle({ ...VK.PRESETS.focus, colors: {...VK.PRESETS.focus.colors, body: 0xb3262c}, frontX: 2.2 })`. Only when new geometry is needed, edit `lib/*.js` and rebuild the kit (`node scripts/build-kit.mjs`, needs `npm i three@0.170.0 esbuild` and `THREE_DIR`).
4. **Check your work:** render the HTML with Playwright if it is available (SwiftShader flags under Workflow), look at the screenshot, and fix before handing over. Otherwise compare against the reference sheets below.

Read `reference/numbers.md` before tuning anything: every proportion, colour and hinge value that already works is in there.

## Catalogue of finished models (reference; verified renders in `screenshots/`)
| Preset | What it is | Sheet |
|---|---|---|
| `coupe70` | 70s slate-navy coupe, white polygonal arch flares, white bumpers, copper coilovers (the reference look) | `_contact-sheet.jpg` |
| `muscle`, `sedanBlue`, `sand` | colour/proportion variants of the 70s body | `_garage-sheet.jpg` |
| `mini` | Mini-style hatch: short overhangs, black roof, black flares | `_garage-sheet.jpg`, `_mini-corners-fix.jpg` |
| `pickup` | cab + ribbed bed + drop tailgate | `_garage-sheet.jpg`, `_tailgate-sheet.jpg` |
| `spyder` | 918-style mid-engine hypercar spyder, lofted shell, curved screen frame, retractable wing | `_spyder-sheet.jpg` |
| `suv` | Range Rover-style luxury SUV, floating black roof, 4 doors | `_suv-sheet.jpg`, `_boot-sheet.jpg` |
| `sportSV` | Range Rover Sport SV-style, lofted closed glasshouse, quad tips | `_sv-sheet.jpg` |
| `e30` | E30 M3-style boxy saloon: kidney grille, quad lamps, boot spoiler | `_e30-sheet.jpg` |
| `gclass` | G-Class-style box: upright screen, spare wheel, rub strips | `_gclass-sheet.jpg` |
| `model3` | Model 3-style EV fastback (autoLoft, low intake) | `_model3-sheet.jpg` |
| `focus` | Focus-style hatch (autoLoft) | `_focus-sheet.jpg` |
| `sportage` | Sportage-style crossover, boomerang DRL | `_sportage-sheet.jpg`, `_five-sheet.jpg` |
| `sled`, `mountain`, `utility`, `classic70` | snowmobiles: skis steer, track lugs run, hood/side panels/cargo lid open; two-up seats have side grab handles | `_sled-sheet.jpg` |
| `family` | two-up utility sled + towed trailer (2 seats with legroom, ski basket, drawbar with safety chains) | `_trailer-sheet.jpg`, `_hitch.jpg` |
| `LIFT_PRESETS.chair` / `.gondola` | detachable chairlift and 8-person gondola with towers, terminals, bull wheels | `_skilift-sheet.jpg` |
| `createTramway` | big enclosed aerial tramway, 2 cabins, lattice towers, station halls, detailed control room | `_tram-sheet.jpg` |

`_front-sheet.jpg` shows every nose, `_ui-sheet.jpg` the demo UI, `_rear-sheet.jpg` every rear end side by side (chambered lamps, plates, valances, tips).

All brand-inspired models are unbadged (no logos or wordmarks); keep new ones that way too.

## Files
```
lib/vehicle.js        createVehicle(preset, overrides) → rig API. Also dent(), detach(), stepDebris(), PRESETS
lib/snowmobile.js     createSnowmobile(preset, overrides) → same rig API as cars. SLED_PRESETS: sled | mountain | utility | classic70 | family (+ trailer)
lib/tramway.js        createTramway({from, to, ground}) → big enclosed 2-cabin cable car, lattice towers, station halls, control room; also bake()
lib/sledtrailer.js    createSledTrailer(sledSpec): towed passenger trailer (2 seats) + ski basket; sled.setTrailer(true)
lib/skilift.js        createSkiLift({preset:'chair'|'gondola', from:[x,z], to:[x,z], ground:(x,z)=>y}) → {root, carriers, update(dt), ride(i)}
lib/environments.js   setupRenderer, buildStudio (Blender-style grid), buildDesert, buildSnow (ski area + both lifts, heightAt), createDust(scene,max,color), rng
examples/index.html   demo UI (importmap to CDN three@0.170.0) + examples/app.js
scripts/shoot.mjs     Playwright screenshot harness (serves the folder, routes the CDN to local three)
scripts/build-standalone.mjs   esbuild → dist/vehicle-skill.html (one file, offline)
scripts/fit-check.mjs  measures roof/pillar/glass gaps and parts poking through, per preset
scripts/sheet.mjs      fast check renders of any preset from the kit (no server needed)
scripts/build-kit.mjs + kit-entry.js   esbuild → dist/vehicle-kit.js (classic script, global VK)
scripts/make-artifact.py   kit + your scene script → one offline HTML (templates/artifact-template.html)
templates/example-scene.js   garage scene: cycle every car/sled, doors/hood/trunk/steer/lights/trailer, turntable
dist/                 vehicle-skill.html (full demo) and vehicle-kit.js (library bundle), both prebuilt
reference/numbers.md  ALL tuned numbers: proportions, palette, wheel recipe, hinges, lights, cameras, crash
screenshots/          verified renders (`_*.jpg` contact sheets; the portable ZIP keeps only the sheets)
```

## Quick use
```js
import { createVehicle, dent, detach, stepDebris } from './lib/vehicle.js';
const car = createVehicle('coupe70', { colors: { body: 0x8e1f24 } }); // or 'mini' | 'pickup' | 'spyder' | 'suv' | 'sportSV' | 'e30' | 'gclass' | 'model3' | 'focus' | 'sportage' | 'muscle' | 'sedanBlue' | 'sand' | a full spec
scene.add(car.root);
car.setDoor('L', 1); car.setHood(1); car.setTrunk(0.5);   // 0..1, smoothstep eased
car.setSteer(0.4); car.roll(distanceMeters);              // steer the front wheels + steering wheel; spin all wheels
car.setBodyLift(1);                                       // chassis reveal
car.setLights(true);
car.setPlate('ABC-123');                                  // number plate text, front + rear (max 10 chars); or createVehicle(p, { plate: '...' })
dent(car.body, worldPoint, worldDir, 0.75, 0.2);          // crumple panels
debris.push(detach(car.parts.frontBumper, scene, vel, spin)); stepDebris(debris, dt);
```
`car.parts` contains: `frontBumper, rearBumper, hood, trunk, doorL, doorR, wheelFL/FR/RL/RR` (+ `wing` on the spyder; `car.setSpoiler(0..1)` raises it).
`car.wheels[i]` = `{steer, spin, front, side}`.

## Body styles and making a NEW car (e.g. "make a Mini", "a pickup", "a van")
- `style: 'notch'` (trunk), `'hatch'` (tailgate with glass, hinged at the roof's rear edge), `'pickup'` (cab, ribbed bed, drop tailgate), or `'spyder'` (open mid-engine hypercar: windshield header only, roll hoops + buttress fairings on the engine lid, top pipes, retractable wing, teardrop LED lamps, intakes, diffuser, louvred tail mesh, spoked centre-lock wheels). See `PRESETS.mini`, `PRESETS.pickup`, `PRESETS.spyder`.
- Spyder/supercar switches: `engine:'mid'`, `grille:false`, `headShape:'tear'`, `rimStyle:'spokes'` + `spokes`, `rimRatio`, `whiteWall:false`, `fenderCrown`, `wing`, `intakes`, `diffuser`, `topPipes`, `sideIntake`, `tailMesh`, `skirt`, `markers:false`, `indicators:false`, `colors.caliper`.
- Give it its identity with **numbers and accent colours, not new code**:
  - `colors.roof/pillar` for a floating two-tone roof
  - `colors.flare` for black plastic arches
  - `colors.stripe` for bonnet stripes
  - `colors.bumper` and `colors.mirror`
  - `grilleInset/slatInset/grilleChamfer` for the grille shape
  - `headR/headInset` for lamp size and placement
  - `quarterLen` for a short side glass with a thick C-pillar
  - `hoodBulge`, and `drive: 'fwd'`
- Recipe:
  1. Find the real car's length, width, height and wheelbase, and scale them to the coupe's metres.
  2. Put the axles first: the overhang past each arch defines the character (Mini ≈ 0.15, coupe ≈ 0.5).
  3. Set the planes (sill, belt, hood, deck, roof, cowl, windshield top, roof rear).
  4. Set the doors.
  5. Set the colours.
  6. Shoot `*-3q / -side / -rear / -open` and compare with reference photos. **Silhouette first, details last.**
- **Curvy cars (supercars, hypercars, anything with fender humps or a pinched waist): use a lofted shell (`spec.loft`), not slabs.** Side-extruded slabs always read as a 70s box ("I don't recognise it, too square"). The loft builds each panel from cross-sections: `wMax` (plan width), `yShoulder` (fender crown line), `yCentre` (hood/deck centre), `yWaist`, and `wInner` (hood/cockpit edge), each a table of `[x, value]` read through a monotone cubic. The bottom edge follows the wheel arches, and the stations are packed densely around each arch. Panels are index ranges of the same section (sides 0..5, hood/deck/lid 5..7, nose/tail 0..7 + cap), so hinges, crash detachment and dents keep working. See `PRESETS.spyder.loft`.
- **Boxy cars (SUVs, vans, 70s cars) suit the slab body.** The luxury SUV (`PRESETS.suv`) is a `hatch` with a floating black roof (`colors.roof/pillar`). It adds 4-door looks with `rearDoorX` (shut line, rear handle, black glass divider), `headShape: 'slim'` + `headW`, `bumperIntake`, `sideVent` and `tailBand`. The Sport SV goes further: it uses the lofted shell **with a closed glasshouse** (`loft` + `roofDrop` + `roofSpoiler`), because the real car is all curves. Build the sporty version from the same preset (`PRESETS.sportSV = {...PRESETS.suv, ...}`): drop the roof's rear (roofRearX), rake the rear glass, raise the deck over the belt, and use bigger wheels with a lower profile (rimRatio 0.8). Add `intakes`, `diffuser`, `quadTips` and `hoodVents`. With a black floating roof, avoid dark paint plus dark wheels: it turns into one dark blob.
- **Open cars:** build the windshield frame (header and base bar) IN the glass plane from `aLineX(y)` and let the glass edges sit inside it. A frame placed with fixed offsets leaves a visible gap on a raked screen.
- **Fastest route to a NEW modern car: `autoLoft`.** Set the usual planes (frontX/rearX/axles/belt/hood/deck/roof/cowl/glass base/doors) and add `autoLoft: { noseLen, tailLen, noseW, tailW, noseDrop, tailDrop, crown }`. The builder derives the curved-shell tables from them (see `PRESETS.focus`, `model3`, `sportage`). Use explicit `loft` tables only when matching a photo closely (`sportSV`, `spyder`).
- **Boxy icons stay on slabs** (`e30`, `gclass`). Identity comes from flags:
  - `grille: 'kidney'` + `headShape: 'quad'` + `bootSpoiler` + body-colour `archFlare` = E30
  - `fenderIndicators` + `spareWheel` + `rubStrip` + upright `wsTopX` = G-wagon
- **Other identity switches:**
  - `headShape: 'boomerang'` (Sportage-style DRL)
  - `lowIntake` (single low slot, for EVs and hatches)
  - `quarterLen` + `rearDoorX` (4-door glass, then a short quarter window and a thick C-pillar; on fastbacks the glass follows the rear-glass line)
  - slim lamps on lofted cars: `headW` (inner end), `headWrap` (metres round the corner), `headH`, `headRise` (upswept tip); `tailWrap`, `tailLampH`; `grilleDrop` lowers the grille
  - **Front end:** `grilleStyle: 'slats' | 'bars' | 'mesh'` + `slats`, `meshCell`; round lamps come from `roundLamp()` (bezel, gap, reflector, ribbed lens; `lampRing: true` = daytime ring); slim lamps get projector modules (`lampCells`, `drl: 'top'`). Below: `chinH` + `chinDark` (air dam with fog lamps, `fogs: false` removes them), `overriders`, `spotlights`, `towHooks`, `hoodTrim`; lofted cars: `lowIntake`, `mouthH`, `pocketH`, `skidPlate`. `frontPlate: false` or `frontPlateY` for the plate
  - **Roof fit:** the roof is a cap, not a slab: its skirt is 12 mm wider than every pillar and hangs 72 mm down, so pillar tops end inside it. Belt seal along all side glass, C-pillar foot 50 mm into the body. After ANY change to roof, pillars, glass or belt run `node scripts/fit-check.mjs`: roofEdge must be 100 %, leaks under about 20, pokes empty
  - **Opening panels on lofted cars** use `LO.lid(a, b, ox, oy, name)` (6 mm gap, 14 mm thick, dark inner skin) plus `LO.gutter(...)` on the body. Never reuse the raw skin as a lid: with a zero gap the wings look as if they overlap the bonnet. Hinge at the highest point of the rear edge, or the corners swing into the body
  - **Nothing flat-topped under a curved skin:** firewall, wheelhouse liners and tubs take their height from `LO.topAt(x, z) - 0.02`. To check, cast rays straight down over the bonnet and boot: only body, glass and trim may be hit
  - **Rear end** (what makes a tail look finished): multi-chamber lamps, a framed plate with plate lamps, a bumper strip, reflectors, a dark valance and real exhaust tips. Switches: `tailStyle: 'eighties'` (wide chambered lamps, plate between them; default notchback = 70s finned panel), `tailCells` (`[material, v0, v1]` stack for upright lamps), `tailFrame`, `tailLampW/H`, `tailWrap`, `tailSig: 'double' | 'c' | 'bar'` and `tailBar` (lofted LED lamps), `plateOn: 'panel' | 'bumper'`, `tips: [z, ...]`, `valanceH`, `ev: true` (no exhaust; front boot instead of an engine)
  - `archFlare` on a lofted car = black arch cladding that hugs the skin
  - `tipScale` / `tipLen` round off the very ends of a loft
- **A car reads as an estate/wagon when the roof runs too far back.** On a hatch, end the roof ≈ 0.5 m before the tail (roofRearX), rake the rear glass ≈ 45°, and add `quarterLen` for a thick C-pillar.
- For a brand-inspired car, keep it unbadged: no logos or wordmarks. The shape and colours carry the resemblance.

## Method: why it looks good (follow these when adapting or making a new vehicle)
1. **Everything is driven by a spec.** One numbers object defines planes: nose/tail X, sill, belt, hood, deck and roof Y, windshield X at the belt and at the roof, door X range, axle X, and arch radius. Every part derives from those numbers, so variants stay coherent. Never hand-place a part with a magic number that isn't relative to the spec.
2. **Use three primitives only:**
   - `sideExtrude(profileXY)`: side-silhouette polygons (fenders and quarters with the **arch cut into the profile**) extruded across Z with a **1-segment bevel** (a chamfer). This gives the crisp lit edges.
   - `hull(points)`: a `ConvexGeometry` of a few points. Use it for roof, pillars, seats, hood, bulges and bars. An 8-point hull is a perfect low-poly part.
   - `cbox()`: a 24-point chamfered box (a hull). Use it for trim, lamps and slats.
3. **Build a shell, not a solid.** Body sides are thin panels (0.075). The cabin is a real tub: floor, tunnel, dash, seats and door trims. Opening a door must reveal the interior, and opening the hood must reveal the engine. Add dark **back-faced wheelhouse liners** so you never see into the bay through an arch.
4. **Give the glasshouse tumblehome.** Its half-width lerps from 0.855 at the belt to 0.70 at the roof. Side glass and door frames use `z = ghHalf(y)`, which is linear in y, so each window stays planar. The door window frame follows the A-pillar line offset by 0.10.
5. **Use panel gaps, not textures.** A 0.008 gap between door and fender gives real shut lines. Add a thin raised **crease** strip along the shoulder to catch the key light.
6. **Contrast trim is the signature:** white flares (6-facet polygonal arch, 0.042 wide), a white rocker stripe, white bumpers, chrome slats, and amber and red markers. A dark body with light trim looks expensive.
7. **Wheels:** an 18-segment lathe tyre with a rounded shoulder, a white sidewall ring at .79–.855R, a dark barrel, a light dish, a hub cap and 6 lugs. Rig them as steerPivot → spin → visual.
8. **Every hinge is a pivot group positioned on the hinge line, with an inner group offset back by −pivot.** Build the meshes in car space inside the inner group. Rotating the pivot then just works.
9. **Materials and light:** `flatShading: true`, ACES tone mapping, soft shadows. Paint is `MeshPhysicalMaterial` with a clear coat, and every scene builder sets `scene.environment` from a tiny procedural room (`reflect()` in environments.js; call `setupRenderer(renderer)` BEFORE `buildStudio/Desert/Snow`). Without it, metal and paint look like cardboard and the rear goes black. Glass is see-through (`glassOpacity` 0.4, about 0.68 for privacy glass, 1 = opaque) and casts no shadow, so the cabin stays lit. Keep the hemisphere ground colour ≥ 0x4a4d52, or the undersides of open panels render black.
10. **Detail pass:** wipers, mirrors, door handles, plate, tail ribs, reverse lamps, exhaust, a hood power bulge, the air cleaner, and an inner skin under the hood and trunk.

## Workflow when asked for a car
1. Pick the closest preset, or copy `coupe70`. Set the proportions first (see the ratios in `reference/numbers.md` §1), then the palette.
2. For new body styles, adjust spec planes first. Only add geometry for genuinely new parts: a pickup bed, a hatch, or a spoiler built as a `hull`.
3. Run the screenshot harness and **look at every angle**: hero 3/4, side, front, rear, doors+hood, interior, chassis, desert, crash.
   ```bash
   npm i three@0.170.0 esbuild        # anywhere; set THREE_DIR to its node_modules/three
   THREE_DIR=$PWD/node_modules/three node .claude/skills/threejs-vehicle/scripts/shoot.mjs /tmp/shots [shotName...]
   THREE_DIR=... node .claude/skills/threejs-vehicle/scripts/build-standalone.mjs out.html
   ```
   The harness uses SwiftShader WebGL (`--use-gl=angle --use-angle=swiftshader`) and `window.app.simulate(sec)` for deterministic frames.
4. Check the known failure modes (all hit during development):
   - **Something bright in a wheel arch or a shut gap:** cabin floor, seat or trim reaches into the wheelhouse. Floors run full width only between the arches, side trims step over the dome (`sideTrim`), and gaps are backed by `jamb` + `doorSeal`.
   - **Lamps floating off, or poking through, a curved nose:** never place boxes there. Use `LO.ribbon(end, side, zInner, wrap, yLo, yHi, off, mat)`, which lies on the cap and wraps along the skin.
   - **Ripples above the wheels on lofted cars:** the arch must be CUT through the finished surface, with normals from the uncut surface (`loftGeo`), not built into the section.
   - **Fender corner showing through the bumper:** the bumper's chamfer has to pass outside the point (frontX, halfWidth).
   - **Anything above the roof or rear glass line** (pillars, seat backs): clamp it with `topLine(x)`.
   - Steering wheel or air cleaner clipping glass or the hood. Clamp them to the spec planes.
   - Coilover tops visible in the trunk. Keep them below the trunk floor (wheelR + 0.26).
   - Inner/underside parts with the wrong pivot offset. Build them in car space and add the pivot offset **once**.
   - Arch gap too big (toy look). Keep about 0.07 above the tyre.
   - Paint too dark under ACES. Slate 0x34475b, not 0x2f3d4c.
5. Record any new tuned values in `reference/numbers.md`.

## Snowmobiles and ski lifts
```js
import { createSnowmobile } from './lib/snowmobile.js';
const sled = createSnowmobile('mountain'); // or 'family' = two-up sled + trailer
sled.setTrailer(true);   // hitch the 2-seat + ski-basket trailer (any sled); setTrunk(1) drops the basket gate
// each frame after placing the sled: sled.trailer?.fitGround(heightAt)  (roll(dist) already yaws it behind the hitch) // skis steer, track lugs run with roll(), hood tilts forward,
sled.setHood(1); sled.setDoor('L', 1); sled.setTrunk(1); // side panels swing out, cargo lid opens

import { createSkiLift } from './lib/skilift.js';
const lift = createSkiLift({ preset: 'chair', from: [10, 16], to: [150, 20], ground: heightAt, spanMax: 30 });
scene.add(lift.root); /* each frame */ lift.update(dt);   // chairs circulate; restraint bars drop after the station
const { pos, fwd } = lift.ride(2);                        // rider's-eye camera on carrier 2
```
Anatomy (both lifts): a haul rope loop with parabolic sag per span, turning on horizontal bull wheels.
Each tower has a footing, a tube, a crossarm, a catwalk with rails, a lifting gantry, a ladder and 6-wheel sheave trains tilted to the slope.
Each terminal has a concrete plinth and platform, a load zone, a canopy on legs carrying roof snow, an operator hut and a drive house at the top.
Chairs have a grip, a hanger that goes back behind the riders, per-seat pads, armrests and a restraint bar with footrests.
Cabins have a window band, a belt line, pillars and sliding doors that open in the stations.
Snow scene: `buildSnow(scene)` returns `{heightAt, lifts, update}`. The app follows the terrain with pitch and roll (Euler order `YZX`) and adds gravity on slopes. Snow spray is white.
**Aerial tramway** (`createTramway`) is the big, enclosed lift.
- **Cabins and ropes:** two 60-person glazed cabins in counter-motion on 4 track ropes plus a haul rope. Each cabin rides on a carriage with 16 rollers and hangs plumb from a C-hanger. It swings with acceleration, and its sliding doors open while boarding.
- **Towers:** lattice towers whose heights are solved automatically until every span clears the snow by 6 m or more.
- **Stations:** enclosed halls with platforms, a portal, a bull wheel, rope anchors and the drive.
- **Control room:** sits in the valley station. It has a slanted panoramic window, a 3-part console and lamps that follow the tram state. The monitors are live canvases (line diagram, speed graph, status, weather, CCTV). The speed-gauge needle and joystick follow the speed. It also has an emergency stop, chairs, a CCTV wall, a server rack, a clock, an outside stair, and an anemometer that spins.
- **Views:** `tram.view('control' | 'cabin' | 'overview')` returns camera poses.

**Performance:** `bake(group)` merges static meshes per material, and parts flagged `userData.live` stay animated. This brought the snow scene from 2,252 to 1,082 meshes.
Numbers are in `reference/numbers.md` § Snowmobile / Ski lift / Aerial tramway.

## Demo controls
The demo UI is iOS style: car switcher on top; bottom sheet (drag or tap the grabber) with three tabs. Car: Doors · Hood · Trunk · Lights · Steer · Chassis · Wing · Trailer + number plate field. Drive: Studio · Desert · Snow · Crash test (WASD, Space to brake, on-screen pad on phones). Lifts: Ski lift · Ride lift (chair → tram cabin) · Tram · Control room.
URL params: `?scene=desert&preset=muscle&cam=x,y,z,tx,ty,tz&fov=32&doors=1&hood=1&trunk=1&steer=0.5&lift=1&lights&clean&sub=TEXT`.
Snow: `scene=snow&sx=..&sz=..&sh=heading&camG=x,dy,z,tx,tdy,tz` (heights above the terrain) `&liftview&liftT=s&ride=i&trailer=1&plate=TEXT&tramview=overview|control&tramT=s&ridetram=i`.
