---
name: explorable-house
description: Build a working, good-looking, explorable three.js house (low-poly but realistic, fully furnished, real-thickness walls, doors that open, walk mode on desktop and phone, day / golden hour / night) from a floor-plan image or a description. Use when asked for a 3D house, apartment, floor-plan model, dollhouse view, architectural walkthrough, interior or garden scene in three.js. Includes a data-driven engine, a validator for clipping, overlaps, z-fighting, door swings and reachability, a PBR texture generator and a screenshot pipeline.
---

# Explorable house (three.js)

The reference implementation is `house-explorer/` in this repository: a single-storey house with a furnished interior, a Japandi living room, and a back garden with a pool, pergola kitchen and lounge.
**Copy it and change only `src/house/plan.js`.** Add props to `src/engine/props.js` only when the library lacks one. The engine, validator, shaders and tools are generic.
Dimensions, palettes and light levels that worked are in `docs/STANDARDS.md`. Every placed number is in `docs/WORKING_NUMBERS.md`. Read both before designing.

```
house-explorer/
  index.html                 UI (mode / time-of-day / doors / labels / room jump) + importmap ("three" -> ./vendor/three.module.js)
  vendor/                    foliage/ (threejs-foliage kit lib, procedural plants), three r0.187: three.module.js + three.core.js; addons OrbitControls, Reflector, RectAreaLightUniformsLib
                             (+ TexturesLib); jsm/postprocessing (EffectComposer, RenderPass, GTAOPass, OutputPass, ShaderPass) + SimplexNoise
  textures/                  albedo / normal / orm strips: 18 layers × 512 px (tools/make-textures.mjs)
  src/house/plan.js          ALL house data: walls, rooms, openings, furniture, exterior, site, garden.pool, palette, roof
  src/engine/structure.js    rasterised walls/floors/roof + door / window / slider / garage builders (interactive)
  src/engine/parts.js        PartBuilder, surface ids (SURF), triplanar PBR + caustics + sheen shader, materials, leaf texture
  src/engine/props.js        prop library (front = +z, fits its w×d×h box, ≤500 tris)
  src/engine/palette.js      prop colours and the surface each one gets
  src/engine/builtins.js     fitted furniture: cabinetWall (columns), wallToilet, builtInDesk
  src/engine/bicycle.js      the bike: parts for the prop and the rideable version
  src/engine/assemble.js     places props (wall / at / on), site boxes, ground, pool
  src/engine/landscape.js    ground with cut-out, pool shell + ladder + steps, flow-noise Fresnel water
  src/engine/grass.js        lawn mask (10 cm grid: where grass may grow)
  src/engine/foliage.js      grows every prop's `foliage` list + the lawn with the foliage kit (vendor/foliage = threejs-foliage skill lib)
  src/engine/validate.js     every geometric check (runs in node AND in the page badge)
  src/main.js                renderer, sky + clouds, sun, lights, probes, area lights, contact shadows, mirrors, GTAO, grade,
                             modes (dollhouse / exterior / walk), touch joystick, doors, window.__house API
  tools/validate.mjs         node runner: exit 1 on any error
  tools/interact-test.mjs    playwright: click a door, walk, collision, front door, pool edge
  tools/shoot.mjs + shots.json   screenshots (env DSF, FMT=jpeg, ONLY=prefixes, OUT=dir, QUERY=noao…; always ?still)
  tools/make-textures.mjs    procedural seamless PBR set (deterministic, CC0)
  tools/export-numbers.mjs   writes docs/WORKING_NUMBERS.md from plan + validator
```

## Workflow (do not skip steps)
1. **Read the plan image.** Find the scale from a dimension label, a standard door (0.8 m) or a bed (2.0–2.1 m), giving px/m. Origin = outer NW corner. Plan X → +x (east), plan Y → +z (south), floor y = 0. Write the scale and origin at the top of plan.js. If images disagree, **the floor plan wins**: elevations and renders only drive the exterior design (colours, piers, parapets, roof, facade offsets).
2. **Walls** as rects via `Hw(z, x0, x1, t)` / `Vw(x, z0, z1, t)` (centre line + thickness): exterior 0.35, interior 0.2. Overlaps are fine: the rasteriser merges cells and emits only exposed faces, so nothing z-fights.
3. **Rooms** are clear interior rects (wall faces); an L-shaped room is several rects. Floor `{c, s:'plank'|'tile'|'concrete'}`, wall colour, optional `wainscot`.
4. **Openings**: `door(id, axis, c, t, a0, a1, hinge, swing)`, `win(...)`, `slider`, `garage`. Keep ≥0.07 m of jamb to any perpendicular wall for the casing. The open leaf must lie flat against a wall, not across furniture.
5. **Furniture**: use `wall: [side, faceCoord, along]` (N/S/W/E) for wall-backed items. This sets the rotation, so the front faces into the room. Use `at: {x, z, rot}` for free-standing items and `on: parentId` for things on tables. Wall-panel items (fluted wall, curtains) give the face coordinate of the item in front, e.g. 4.42 instead of 4.35. **Less is more**: one seating group per room, one rug, styled surfaces rather than many objects. Crowding reads as cheap.
6. **`node tools/validate.mjs`**: fix every error by moving or resizing the prop, never by weakening a check. It checks:
   - walls, rooms and openings;
   - casings and door leaves against walls;
   - prop bounds and the 500-triangle limit;
   - props inside their room;
   - prop–prop SAT overlap (rugs exempt, stacked rugs via `lift`);
   - door swing / passage / slider / garage zones;
   - tall items in front of windows (`allowWindow` for curtains);
   - access strips (`allowAccess`);
   - reachability BFS with a 0.22 m agent;
   - a z-fight scan with doors closed and open.
7. **`node tools/interact-test.mjs`**: every line must say PASS (three parts, see `PART`).
8. **Screenshots**: run `DSF=1 FMT=jpeg OUT=<scratch> ONLY=06,31 node tools/shoot.mjs` while iterating, and `DSF=2` for the final set. Add a shot per room (eye at 1.6 m in a doorway corner) and per new technique. **Look at every image** for:
   - floating parts and gaps;
   - clipping;
   - placeholder-looking props;
   - over- or under-exposure;
   - a camera stuck inside furniture.
9. `node tools/export-numbers.mjs`, then commit. If the house is shown as an artifact, update its changed files (src, textures, vendor).

## Fitted furniture — default for every room
Loose wardrobes and appliances look sparse; runs from floor to ceiling look rich and leave the floor free.
- `cabinetWall` with `cols: [{ w, k }]`: `door`, `open` (lit timber niche), `drawers`, `fridge`, `louvre` (boiler), `laundry`, `coats`. Mix one `open` column into each run.
- Kitchen: `baseCabinets` options `oven`, `dishwasher` (door index), `coffeeAt`; `upperCabinets` to 2.7 m with `microwave`; `hood` with `fitted`.
- Bridge a dresser with `upperCabinets` at y 2.1–2.7 between tall columns. Shallow runs (22–25 cm) suit corridors.
- Keep runs out of door swings and off windows; move the window a little rather than cover it.
- 500 triangles go fast: use `b.boxOpen(hide, …)` to drop faces against the carcass or wall.

## Rideable things
`Bike` (bicycle.js) owns its position; the prop is hidden, left out of the walk grid (`skip`) and blocks walkers only while parked. It checks both wheels and the middle against `canStand`, and refuses steps over 12 cm. The street band outside the walk grid is a rectangle minus tree trunks (`STREET` in main.js).

## Prop rules (props.js) — what the user WILL notice
- Origin is the footprint centre on the floor; **front is +z**. The geometry must stay inside `[-w/2,w/2]×[0,h]×[-d/2,d/2]`, and anything on top (decor, pillows peeking over a back, a dried branch) counts toward `h`. `y0` marks a mounted or floating item; `footprint: [fw, fd]` gives a trunk-only or panel-only collision footprint.
- **Parts must touch.** Cushions rest ON frames, pillows sit INTO seats, backrests follow their uprights and rest on rails. Puffy shapes (`pillow`) are thinner at the seams than their box, so overlap boxes 2–4 cm, or daylight gaps appear (the user circled exactly this).
- **No placeholder primitives for things people know.** An ico "fruit", a box "book" or a slab "pillow" reads as bad. Model the defining features cheaply:
  - a book: covers, spine and an inset paler page block;
  - a bowl: a lathe profile with a rim AND an inside;
  - a pillow: `throwPillow` (two puffed sheets sewn at a seam);
  - a vase: a lathe, plus a dried branch from `limb`.
- Triangle budget (≤500): `cbox` (44 tris) only on visible soft edges, plain `boxMM` for carcasses. Cylinders: 6 sides (legs), 8 (pots, lamps), 12 maximum (big round tops). **Delete unseen faces**: floor-facing bottoms are dropped automatically; skip covers resting on other parts.
- Detail comes from textures, not geometry: grain, weave, grout, pores, loops. Colours registered with `registerSurface(color, id)`, or `{c, s}` objects, choose the PBR layer; the colour stays the tint.
- No two same-facing coplanar faces in one prop: offset by 1–10 mm. The z-fight scan finds them.

### PartBuilder API (parts.js)
Mesh layers:

| Layer | Use |
|---|---|
| `solid` | Flat-shaded PBR (default) |
| `soft` | Smooth-shaded PBR, for upholstery and turned objects |
| `glow` | Emissive, tinted by albedo, so paper ribs show |
| `glass` | |
| `leaf` | Alpha-tested foliage cards |
| `sheer` | Translucent voile |

Methods:

| Method | What it makes |
|---|---|
| `boxMM(x0,y0,z0,x1,y1,z1,col,layer)` | Box from min/max corners |
| `cbox(…, r, layer)` | Chamfered box (44 tris) |
| `box(w,h,d,x,y,z,col,rot)` | Box from size and centre |
| `cyl(rTop, rBot, y0, y1, x, z, col, seg, layer)` | Vertical cylinder |
| `cylRot` | Rotated cylinder |
| `cone` | Cone |
| `ico(r,x,y,z,col,detail)` | Icosahedron |
| `gem` | Small gem shape |
| `lathe([[r,y]…], x, z, col, seg, layer)` | Vases, bowls, lanterns, domes |
| `limb(p0, p1, r0, r1, col, seg)` | Tapered open tube: branches, bent-wood frames, cords |
| `leaves(cx,cy,cz, rx,ry,rz, n, col, seed, size)` | Foliage cluster of n cards with spherical normals |
| `pillow(x0,y0,z0,x1,y1,z1, col, {puff, seg, round, tilt})` | Displaced cushion |
| `throwPillow(cx,cy,cz, size, thick, col, {tilt, yaw})` | Sewn throw pillow (64 tris) |
| `tris([...], col, layer)` | Raw triangles, e.g. fluted reed profiles or pleated curtains |

### Surfaces (16 layers; ids in SURF, metres per tile in TEX_METRES; keep both files in sync)
plain 0 · wood 1 · fabric 2 · plank 3 · tile 4 · plaster 5 · concrete 6 · grass 7 · metal 8 · paving 9 · travertine 10 · bouclé 11 · paper 12 · leather 13 · jute 14 · chrome 15.

To add one:
1. Write an `M[i] = (u,v) => ({h, a, r, m, ao})` function in make-textures.mjs, plus its normal strength.
2. Bump `LAYERS` and `texMetres[N]` in the shader.
3. Add the id to SURF.
4. Re-run `node tools/make-textures.mjs`.

## Plants: the foliage kit (threejs-foliage skill, `vendor/foliage/`)
- Every plant is a validated prop that builds only its hard parts (pot, bed edging, soil, a dark hedge core) and declares `foliage: [{ sp, x, y, z, h, r, reach?, seed?, params?, rot?, fit? }]` in its local frame. `engine/foliage.js` instances the kit species there: one instanced group per (species, seed, params), 3 seeded variants, wind, leaf translucency, baked AO, kit LOD.
- **Fit**: full height `h` first; a crown wider than `r × reach` is squeezed sideways down to 60 % (`sxz`), only then is the plant scaled down. Trees use `reach: 1.6` (their footprint is the trunk); hedges use `fit: false` with exact `params { w, d, h }`.
- Foliage is exempt from the 500-triangle rule (instanced + LOD); everything else keeps it.
- Recipes in use: `tree` → shadeTree (form = seed % 4) + an understory trio (hosta, fern); `bush` → species from the plan (globeArborvitae rhythm in front, hydrangeaMophead on the north wall) or a mixed palette; `hedge` → kit hedge in ~2 m segments, 1300 cards, cardSize 0.4, dark core box (dense, no see-through); `flowerBed` → drifts of 3 (salvia, rose, agapanthus, gaura, lavender) + alyssum edging; `stonePlanter` → begonia / alyssum; `topiary` → topiaryBall on its pot; `plant` → potted kit species by size (fiddleLeafFig / monstera / snakePlant / pothos / succulent) with the kit's own pot; `oliveTree`; `kitPlant` (any species, e.g. japaneseMaple, fountainGrass, lemonTree); `pergolaPost { vine }` → twining vine.
- **Beds are mulched, never bare lawn edges**: `foundationBed` along a facade (steel edge, bark-mulch top, globes at the back + dwarfAbelia filler between them, an agapanthus drift, a liriope edge, scattered `barkPieces`). Any prop can declare `mulch: [x0, z0, x1, z1, y]` (local): foliage.js lays one mesh with the kit's `mulch` terrain texture (world UVs, 1.2 m tile) a few mm above the soil box. flowerBed and stonePlanter use it too.
- GTAO: kit leaf meshes go into `aoHidden`. Atlas 2304 px desktop / 1536 touch; `kit.update(time, camera, sun)` every frame. `?nofoliage` disables plants and lawn.

## Tiled surfaces line up (paving, ceramic)
- `boxMM` / `cbox` with the paving (0.6 m) or tile (0.3 m) surface get a per-part texture frame (`texO`, `texK` attributes): the grid starts at the part's own corner and stretches slightly so whole tiles fit. Floors from `structure.js` do the same per rect. Without it, the world-origin grid leaves cut slivers along every path and deck edge.
- Ring-shaped paving (pool deck) is built as a 9-patch round the coping, and the deck margins are whole slabs (0.6 / 1.2 m), so joints meet the coping and the outer edge. `pb.texFrame(ox, oz, kx, kz)` forces one shared grid.

## Look: lighting and rendering (main.js)
- **Sky and clouds**:
  - A gradient sky shader with a sun disc and a horizon band, plus a **cumulus layer**: domain-warped fbm on a plane, 4-step self-shadowing toward the sun, a silver lining, and fade into haze.
  - It is baked into a cube for `scene.background` and PMREM'd for `scene.environment`.
  - Clouds drift by re-baking every 2 s (4 s on touch).
  - Never draw the sky or clouds as meshes: GTAO would shade them, and "ico clouds" look fake.
- **Time of day** (`TOD` table plus `setTime('day'|'golden'|'night')`): each preset sets the sky, cloud colours, sun direction, colour and intensity, ambient and hemisphere light, environment intensity, area lights, room lights, pool and pergola lights, and the grade (tint, saturation, contrast, vignette, sun glare). Golden hour has a low sun from the west.
- **Sun**: PCF shadows with a wide soft kernel (`shadow.radius` 4.5, 3 on touch) → penumbra. One 4096 map (2048 on touch) covers the house and garden.
- **Interior**:
  - A warm point light per ceiling fixture and lantern cluster.
  - **Whole room white?** One Infinity highlight (chrome at roughness ~0) spread through the probe's PMREM blur. main.js clamps `outgoingLight` to 24 in `opaque_fragment`; keep that.
  - **No light jumps between rooms**: never swap `scene.environment` per room (inside the wall thickness you are in NO room, so the outdoor light flashes on every threshold). One cube (`envMix`) is alpha-blended mip by mip towards the target: by position in an open doorway (50/50 on the threshold), by time elsewhere. The room behind a doorway within 3 m is baked ahead (never all rooms: too slow on phones). `node tools/light-test.mjs` (ROUTE=0..2 in parallel) must show steps < 12 % per 5 cm and no wobble on the threshold.
  - **Per-room reflection probes**: a cube capture of the room → PMREM → `scene.environment` while you stand in it. This provides both reflections and bounce light (GI). Probes are baked lazily and invalidated by `setTime`.
  - **RectAreaLight** softboxes in the big glazing and a cove wash (desktop only).
- **Contact shadows**: one soft rounded-rect decal per floor-standing prop (one draw call, above any rugs).
- **Post-processing**: MSAA HalfFloat composer, then RenderPass → GTAO (desktop only) → OutputPass → grade ShaderPass.
  - GTAO uses ONE override material, so meshes that are alpha-tested, transparent or shaped in the vertex shader (leaves, sheer, decals, grass, mirrors) are hidden in its G-buffer pass.
  - Leaves are then redrawn with an alpha-tested normal shader.
  - **Restore each mesh's previous visibility** afterwards.
- **Shaders in the PBR surface material** (parts.js):
  - triplanar array textures;
  - triplanar *weights* taken from the face normal (`dFdx`/`dFdy`), so smooth-shaded parts don't smear the top projection down their sides;
  - pool caustics under water;
  - fabric sheen on fabric, bouclé and jute.
- **Mirrors**: a `Reflector` per mirror prop, added to the scene (not the prop, which keeps the prop's bounds valid). It renders only within 5 m in front of the mirror.
- **Outdoors**:
  - fractal trees with alpha-masked leaf cards (spherical normals, coverage-preserving mipmaps, dark core);
  - flow-noise Fresnel water with caustics;
  - **grass planted once**: the kit's `grassField` (short grass + fescue clumps, Poisson from the lawn mask, 8 m chunks, kit LOD). Never use camera-following rings: the user sees grass regenerating as they walk.
  - fireflies and pool lights at night.

## Style: Japandi interior recipe (living room = reference; sizes in STANDARDS.md)
These 21 keywords turn "a furnished room" into "a designed room". Use them for any showcase room.

**Style:**
1. **Japandi palette:** light oak, warm off-white, dark walnut, cream bouclé, ONE rust accent, matte black details.
2. **Fluted wall:** real reeds via `tris`, smooth-shaded, under a cove valance with an LED strip.
3. **Built-in shelving:** an LED strip under each shelf, sparse styling.
4. **Sheer curtains:** gathered beside the openings on a rail. The `sheer` layer makes them denser at grazing angles so the pleats read.
5. **Layered rugs:** jute, then a bouclé rug with `lift`.
6. **Sectional:** modular `sectional` + `chaise`.
7. **Texture layering:** many surface types in one view.
8. **Travertine:** a coffee table on block pedestals.
9. **Mid-century lounge chair:** `limb` frame with leather cushions.
10. **Biophilic:** a potted olive tree.
11. **Pendant cluster:** `paperLanterns`, three drops.
12. **Cove lighting.**

**Rendering:**
13. **Reflection probe.**
14. **Contact shadows.**
15. **Penumbra.**
16. **Displacement:** displaced cushions and real relief geometry.
17. **Bouclé texture.**
18. **Sheen shader.**
19. **Microfacet roughness:** per surface (chrome 0.12, leather 0.42, travertine 0.52, bouclé 0.97).
20. **Area lights.**
21. **GI from the room probe:** the hemisphere fill drops to 1.05× indoors so the probe's bounce shows.

## Gardens / outdoor (STANDARDS.md "Garden")
- Heights are data: terrace −0.15, deck and patio −0.40, lawn −0.45. Give outdoor props `y:`; `exterior: true` props default to the lawn.
- Hard landscaping = `site` boxes. `garden.pool` → deck ring, coping, tiled liner, steps on any side (`steps.side`), ladder, water, ground cut-out; the walk grid blocks the water.
- Canopies are TWO props (posts + roof with `y0`, linked by `supports`); trees declare a trunk `footprint`.
- Zone it like rooms: dining on the terrace, loungers in pairs facing the water, kitchen and lounge at the pergola. Paved links join the zones into one surface; hedge, fence and the perimeter bed frame the plot.
- **Japanese side gardens** (`garden.zen`, engine/zen.js): a path is a centre line `pts` + `width` (1.5 m). It becomes a raked-gravel ribbon (uv = metres along/across; `makeRakedGravel` in foliage.js = white pebble canvas + rake lines every 0.25 m following the path, AA'd with fwidth and faded with distance; never fine grooves, they moiré), cobble edging, and rounded stepping slabs every 0.58 m. Inner edges of tight bends are clamped (a folded ribbon z-fights). The validator's ZEN-PATH check keeps props off the gravel. Japanese props: `stoneLantern`, `tsukubai`, `bambooFence` (round open culms, not boards), `kitPlant` with niwakiPine / japaneseMaple / mossyBoulder / indoorBamboo{pot:null} / dwarfBoxwood balls.
- **One garden, no random cut-offs** (do this before placing any plant):
  - Close the plot first: hedge + fence on every side at one line and height, on the street side the gates' own slat fence end to end (posts every ~1.9 m) with a low hedge on its GARDEN side, open only at the walk and the drive.
  - One continuous `bed-perimeter` rings the plot inside the hedge. Its curve swells round trees and corners and narrows beside the pool. Trees, bamboo and maples stand IN it, never alone in the lawn. `zones` switch the palette by area (calm greens at the Japanese sides, flowers elsewhere) while edging and mulch stay the same.
  - Every path starts and ends under paving (terrace step → side garden → front walk / drive). Walk and drive run to a pavement and road. Outlines may run under slabs: cobbles, pavers and plants skip `site` rects by themselves.
  - Check it from straight above (shot 43) and from a high corner (shot 42): any line that stops in the grass is a fault.
- **Gates** (`garden.gates`, engine/gates.js): `{ id, a0, a1, z, h, leaves: 1|2, swing }`, opened like doors, blocking the walk while shut. Default look is modern: anthracite aluminium frame, 9 cm horizontal slats, steel posts (`gatePost`), matching `slatFence` infill. No timber unless asked. The validator's GATE check sweeps the leaves against props.
- **Street, Hungarian residential**: 1.5 m sett pavement (térkő, `setts` surface, 20 × 10 cm herringbone) between concrete edging stones, 2 m mown verge with a small tree every ~6.6 m, light concrete kerb, 5.5 m `asphalt` road without markings; the drive crosses the verge in darker setts; letterbox on the fence. Keep trees out of the gate and drive lines and out of the front camera's view.
- **Levels meet**: garage floor, threshold and drive are one plane at the door; the drop to the street is a `site` ramp (`topN` north edge, `top` south edge, ≤ 12 %), flat again where gate leaves swing. The validator's LEVEL check measures the profile and sweeps the door panel.
- **Trunks**: the flare is part of the trunk tube (`flaredTrunk`) and goes 0.8 R under the soil; surface roots (`rootFlare`) leave it half buried. Never put separate root tubes or a flare cylinder on a trunk: they read as claws or stacked blocks. Radius ≈ 0.027 × height for a 5 m tree.
- **Beds around the house = curved, paver-edged, mulched** (`garden.beds`, never black steel boxes): `wall` (a polyline, so one bed can wrap corners) + `curve` (points and/or `{ follow:'path-id', side, z0, z1 }` entries that hug a zen path; its cobbles give way to the pavers), running from the wall's first point to its last. Options: `step`, `spacing`, `drift`, `size`, `zones`, `bark`, `allow: ['prefix*']`. The build lays 20×10×7 cm grey setts along the curve, 4 cm proud, and fills the outline with brown mulch + bark. `planBeds` plants it from `palette {back, mid, front}`: shrubs at the wall, a mid layer, flower and grass drifts along the edge, keeping clear of props in `allow` (tsukubai, rocks). The validator's BED check: unlisted props in a bed, or edging on the gravel.
- **Facade windows**: frame 10 cm back in a render reveal, anthracite outer frame plus a sash per light and a mullion between, and a light stone sill 4 cm past the facade and 4 cm into each jamb. Fascia and soffit mid anthracite (#6b6c6f / #66676a), smooth dark-grey plinth, warm cream render (#ece5d5).

## Room layout rules learned here
- Service rooms form a loop: corridor → garage → laundry → kitchen. Do not make the kitchen the only way to the garage; give a dead-end corridor the garage door instead, and use the freed kitchen wall for a pantry.
- Bathroom ≥ 2.6 × 2.15 m for a 1.75 tub, 1.25 double vanity and WC with ≥ 0.4–0.6 m free in front of each. Take the depth from the bigger bedrooms by moving partitions, never the facade.

## Walk mode, phone and UI
- Modes: dollhouse (roof and ceiling fixtures hidden), exterior orbit, walk.
- Walk controls:
  - Drag to look (mouse or finger); tap or E to open a door.
  - WASD / arrows to move, or the on-screen joystick on `(pointer: coarse)` devices.
  - Collision uses the walk grid; closed doors block; the eye eases onto terraces and decks.
- **Touch budget:** pixel ratio ≤1.5, no GTAO (`?ao` forces it), 2048 shadows, no area lights, 64 px probes, sparser grass, collapsible panel, `#labels` in a fixed overflow-hidden layer (off-screen labels must not widen the page).
- Query flags: `?noao ?nofoliage ?nograss ?nomirror ?noprobe ?notex ?still ?area`.

## Setting up three without a CDN
Run `npm pack three@0.187.0` (registry.npmjs.org is reachable). Copy `build/three.module.js`, `build/three.core.js` and the needed `examples/jsm/**` files into `vendor/`, keeping relative paths; their `import 'three'` resolves via the importmap. Engine files import `../../vendor/three.module.js` directly, so the same modules run in node for the validator.

## Headless rendering
- **Browser:** Playwright Chromium with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader` and `page.setDefaultTimeout(300000)`.
- **Timing:**
  - A shot takes about 1 min at DSF 1 and up to 3 min at DSF 2. For review use `W=800 VH=500` and run 3 `ONLY=` groups in parallel (4 cores), then tile them into one sheet.
  - `PART=A` (doors, rooms), `PART=B` (pool, gate) and `PART=C` (bike) split tools/interact-test.mjs into parts that can run at the same time.
  - Run long batches one shot per process in the background, each with `timeout 500`.
  - Never `pkill` the shooter while you edit sources it is rendering.
- **Artifacts:** multi-file `publish_files` of only the changed files (src, textures, vendor). The page needs every vendor import it references: a missing addon is a blank page.

## Extra worlds (`src/worlds/<name>/` + `<name>.html`)
- A second, independent world reuses the engine but keeps its own build code. Example: `src/worlds/gesztenye/` (story set: four-storey family house on a snowy corner plot, street, forest) with `gesztenye.html`; publish that page as `index.html` of its own artifact.
- `kit.js` = levels, room-bounded lamps in the shader (no light leaks through walls, no shadow maps for lamps), collision; `house.js` shell and doors; `furnish.js`; `outside.js` terrain, street, `spots` (plants); `plants.js` grows them with the foliage kit (`kit.snow = 1`, `season: 'winter'`, street lamps added to the leaf shader); `main.js` app.
- Multi-storey walking: `surface()` (flat or ramp function) + `block()` boxes; `canStep(x, z, feet)` gives the new feet height or null.
- Checks: `tools/check-gesztenye.mjs` (overlaps, door swings, flood fill to every room, about 3 s), `tools/gesztenye-play.mjs` (real keys, doors, stairs, chute, joystick), `tools/gesztenye-shoot.mjs <out> "name|js;;name|js"` (pictures).
- Look up the room of a wall point from a spot pushed 4 cm along the normal, with a 20 cm fallback for door leaves and reveals; otherwise floors take the lamp of the storey below and door leaves go black.
- Collinear wall pieces must have no end faces where they meet: hidden faces draw hairlines through the shadow map.

Modules worth reusing from `src/worlds/gesztenye/`:
- `cars.js` + `cars-models.js`: the user's own car models taken over from another three.js page. Recipe for any bundled page: parse it with acorn, collect the builder functions and everything they reference after the `__THREE__` marker, map the minified three names to the vendored ones, then `bake()` the ~420 meshes to 11 (one per material and moving part; roughness, metalness, emission and occlusion per vertex), drop parts nobody can see, keep hinges by copying the turn of the model's own node. Two objects that share a place by time of day (van at night, family car by day) need two snow height maps and a layer switch, or the pointer ray hits the hidden one.
- `air.js`: single-scattering sky, aerial perspective, ground fog and lamp glow through the fog chunks (`airify(scene)`, `setAir`); indoors no fog. Dense fog must also tint the sky dome and the ice (`HAZE`), otherwise distant buildings turn into dark cut-outs.
- Fog must be blended BEFORE tone mapping and sRGB (three.js does it after; `air.js` moves it into the `tonemapping_fragment` chunk), otherwise distant things never melt into the sky at night. `uAirV` (1/m) = visibility, 0.05 = the neighbour 20 m away is just visible; it also covers the sky and is thinned for the orbit views.
- `reflect.js`: planar ice (pond + street sheets share ONE plane, one extra pass) and mirrors; call the Reflector's `onBeforeRender` with its own `this`.
- `weather.js`: gusty flakes, spindrift, noise-eroded vapour. `kit.js` SNOW: snow accumulation from a top-down height map plus noise; `snowY` banks it unevenly against walls and fences.
- `kit.js` WOOD: solid wood. Every part finds its fibre direction (longest axis, `grainOf`) and is cut out of a virtual trunk: rings, end grain, pores; colours that are no natural wood become satin paint. Never use one world-aligned stripe texture for wood. Further patterns: `parquet`, `cement`, `wallp`, `ashlar`, `render`, `tiles`, `brick` (pass `m:` in a surface).
- `neighbours.js`: a street from data. `HOUSES` = our facade language (reveals, plinth, shutters, tiles, gutters) with other storeys, roofs (gable x/z, hip), fences, yards, numbers; no interiors, only a lit or dark room with curtains behind the panes. `outside.js` `drift()` = drift planting. `avenue()` = verge between road and fences (pruned trees, shrub groups, clear of gates, lamps and wires); `powerLine()` = poles, wires and a service drop to every house (hide thin wires from the snow height map).
- `fine.js`: finer furniture and painted Persian rugs; `tree.js`: dense Christmas tree, needles and ornaments share `firPlan()` so balls hang from real branch tips.

**A whole street** (`src/worlds/andrassy/`, `andrassy.html`: Andrássy út between Oktogon and Kodály körönd, one enterable palace with two shops, stairs, lift, courtyard and four flats):
- `facade.js` `building()` makes a historicist front from data; landmark houses sit in `heroes1/2.js`, `korond*.js`. `street.js` = road section, underground entrances, signs; `vehicles.js` = cars, tram, signals.
- Room lamps live in a small texture looked up through a 3D room grid, street lamps are periodic in the shader; foliage gets both through `lampify` (otherwise plants go black at night).
- `poster()` cells are packed at the end, tallest first (`posterMesh`); "atlas is full" in the console means black signs.
- `main.js` `cull()` hides what cannot be seen (far avenue from the courtyard, furniture of other storeys), `pace()` lowers the resolution on slow devices.
- `post.js` ambient occlusion: read depth at exact texel centres, or half-resolution AO draws stripes on flat walls.
- Several people or agents can work side by side when each owns its files and exports one function that returns batches and plant `spots`.
- Checks: `tools/check-andrassy.mjs [room prefix]`, `tools/check-flicker.sh` (faces in one plane that flicker), `tools/andrassy-play.mjs`, `tools/andrassy-render.sh` (`Q="&only=house,67"` for quick pictures).

**Characters in a world** (`src/worlds/gesztenye/cast.js`): the full models of the character skill (`house-explorer/vendor/characters/lib`, unmodified) have 600–880k triangles and take ~6 s each to build. `node tools/bake-characters.mjs <dir with node_modules/meshoptimizer> [presets]` writes light skinned copies (12–29k triangles, `models/characters/`); add presets or expressions in its `LIST`. `makeCharacter(preset)` gives `root, bones, setPose, setExpression, setProp, update`; who stands where is the `PLACES` table (position, point to face, pose, expression, times of day). After every bake run `node tools/compare-characters.mjs <outDir> <presets>` (original above, light one below). Lessons: take the bind matrices from the skeleton, not from the nodes (hands are posed after binding, fingers open otherwise); patterns in vertex colours (Bence's socks) need far more triangles; contact shadow = one small print per sole, no big disc.

**Driving, people, volumetric light** (`src/worlds/andrassy/`):
- `drive.js`: every parked car, scooter, bicycle and e-scooter can be taken (E / tap; WASD or joystick; Space brake; C view). Static copies stay merged: `ride()` in `life.js` records their vertex ranges, on boarding these are folded to a point and a movable twin is built from the same builder (`b.mark(part)` splits fork, wheels, stand). Poses are checked by outline against collision boxes, traffic and people; a vehicle left behind gets a new box and joins `traffic.obst`, so traffic waits. Test: `tools/andrassy-drive.mjs`.
- `people.js`: seven instanced figures, gait in the vertex shader (15 of 16 attributes in use). `tools/check-roofs.mjs`: chimneys and roof parts must touch what carries them, no open roofs.
- Volumetric light (`post.js`, desktop only): 22-step march at half size through the sun's shadow map plus headlamp cones, smoothed along depth; keep it weak (sun x1 by day, x2 at gold), strong values turn into a milky veil. Ground fog with height falloff lives in the shared fog chunk (`airMist` in `air.js`), so phones have it too.

**Penthouse on the roof** (`pent.js` shell, `pentf.js` furniture and guests, `party.js` lights and music): storey 3 (`Y[3]`), set back behind the balustrade (`roof: { k: 'terrace' }`), sliding glass doors, 24 m terrace. A new storey needs: `Y`/`CEIL`, a layer of the lamp grid (`GX * GZ * 4`, `roomAt`), batches `B[n]`/`F[n]`, stair and lift loops, `cull`. LED surfaces = one mesh (`led()` quads); room lamps glide between hues through `setRoom`, the mirror ball's dots are computed in the lamp shader (`uDisco`). Never strobe. Black metal: use `plain`, not `metal`, or it turns blue under the sky. Test: `tools/andrassy-pent.mjs`.

**A modern storey on a period house** must close the row: slate mansard as high as the neighbours', dormers, cornice, and a pavilion with an arch at each end flush with the facade; the glass sits back between them. A flat glass box behind the balustrade reads as a missing roof.

**A flat in a neighbouring house** (`villa.js` shell, `villaf.js` furniture; the party villa in no. 65.): `S.open(s, k, i)` in `building()` leaves real holes in the facade; `pane2` puts double casements into them, `wall(…, [roomIn, null])` the inner skin. Extend the lamp grid (`GX`, `GX0`, storey heights in `roomAt`), name the storeys (`Y.v1`, `CEIL.v1`, `B.v1`, `F.v1`; `lvl: 'v1'`, `lvls: [1]`), open the `'haz'` box in `street.js`, hide the furniture of the houses one is not in (`cull`). A room two storeys high = one room with `lvls: [1, 2]`; its lamps need less strength than expected (3–4), pale walls burn out quickly. Below the floor (pool) is another storey of the grid: draw it glowing. Test: `tools/andrassy-villa.mjs`.

**Lift** (`lift.js`): state machine (`press`, `step`, `inside`), folding lattice gates (two InstancedMeshes), cabin floor = `surface` with a live height. Operating panel in 3D plus the same buttons in HTML (thumb size). Moving parts need `cabMaterial` (world-space grain would crawl over the wood) and `posterPart` for their painted plates.

**Traffic and street life** (`src/worlds/andrassy/`):
- `fleet.js`: the user's vehicle skill (`vendor/vehicle/vehicle.js`, unmodified) as a crowd. Each preset is built once, hidden parts dropped, merged (roughness, metalness, paint flag and lamp per vertex) and instanced: body, wheels, glass, plates near; one clustered shell beyond 30 m (15 m on touch). Parked cars throw real shadows, moving ones a soft print, because the shadow map is frozen.
- `vehicles.js`: `FLEET` (sizes, frequency, paints), `parkedCars()`, `LANES`, `phase()`. Hungary drives on the right: signals, stop lines and signs face the driver on that side.
- `life.js`: bicycles, scooters, e-scooters, kiosk, flower stall, blue pump, meters, café terraces, litter, pigeons. Round bodies use `loft()`, tyres `hoop()` (shared normals); chains of `tube` show gaps at the joints.
- `tools/andrassy-play.mjs` simulates five minutes of traffic: no collisions, no jam, cars stop for the visitor.

**Many flats in one street** (`src/worlds/andrassy/`, full notes in `house-explorer/docs/ANDRASSY_FLATS.md`):
- `homes.js` is the registry of walkable flats in neighbouring houses (storeys, ceilings, facade cut). Each flat is its own set of files (`h61*.js` painters' atelier, `h64*.js` smart home) with its own batches, room list group and test (`tools/andrassy-h61.mjs`, `andrassy-h64.mjs`), so several agents can build flats side by side, one git worktree each.
- `acts.js` + `acts-*.js`: things to do (light switches, seats, taps, instruments, films, games). Test: `tools/andrassy-acts.mjs [flats|shops|pent|villa|phone]`.
- `valet.js`: a valet zone; the attendant parks and brings back the car. Handrails: one continuous section with newels and rosettes at the joints, never two bars that almost meet.
- After every new flat run `node tools/andrassy-load.mjs`: it lists what costs most triangles on a phone. Lesson: `fill: 'pebbles'` in a pot was 280 000 triangles (a 1.5 cm pebble had 896); now 48 each. Leaf LOD thins cards only, never pots or stones.
- Pale walls at night: about two thirds of the lamp strength that dark walls need.
