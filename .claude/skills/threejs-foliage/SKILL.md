---
name: threejs-foliage
description: Mass-produce realistic, wind-animated plants and garden props for three.js scenes — 120+ procedural species. Interior potted plants with pots, stands and soil/mulch; trees (oak, live oak, shade trees, maple, pine, palm); landscaping shrubs (boxwood, hollies, juniper, arborvitae, camellia, azalea, gardenia, hydrangea, viburnum...), perennials and bedding flowers, ornamental grasses, turf (Bermuda, St. Augustine, fescue, Zoysia), vines (climbers, creepers, runners, trailing baskets), Christmas trees, rocks, forest-floor debris, PBR terrain textures, raised beds, pergolas, fences, paths. Seasons (autumn, winter, snow) and dry/dead states, one-click prefab scenes, a garden planner and an iOS-style studio UI. Instanced with LOD for thousands of plants, no asset downloads. Use whenever the user wants plants, trees, grass, foliage, a forest/garden/park/backyard, landscaping, or a lush three.js scene.
---

# three.js Foliage Kit

A drop-in ES-module library (`lib/`) that procedurally generates plant geometry + textures at runtime and instances
them at scale. Everything is seeded, so a `(species, seed, params)` triple always produces the same plant.

## When to use / what to reach for

| User wants | Use |
|---|---|
| A few hero plants (a room, a product shot) | `kit.create(species, { seed, params, position })` |
| Hundreds–thousands of plants on terrain | `kit.scatter({...})` (Poisson / clustered + LOD + chunks) |
| A lawn / meadow / grass cover | `kit.grassField({ height: 'short' \| 'mid' \| 'tall' \| {short:.6, mid:.3, tall:.1} })` |
| A tasteful garden around a house | `planGarden(kit, { plot, house, paths, style })` from `lib/garden.js` |
| Lighting/sky/fog/god rays/particles/ground that make foliage look good | `lib/atmosphere.js` |
| A finished vignette in one call (forest clearing, plant corner, courtyard…) | `PREFABS.<name>(kit, { position, season })` (`lib/prefabs.js`) |
| Rocks, debris, pots & stands, raised beds, pergola, fences, paths | props are species too: `kit.create('mossyBoulder')`, `kit.scatter({ species: 'forestFloor' })` |
| Seamless PBR ground (mud, moss, needles, snow, pavers…) | `createTerrainTextures('mud', { repeat: 6 }).material()` |
| Autumn / winter / dry versions | `params: { season: 'autumn' }`, `{ health: 'dry' }`, `kit.snow = 1` |
| A touch-friendly editor / plant picker UI | `examples/studio.html` (iOS-style UX: bottom sheet, segmented controls, switches) |

## Quick start

Copy `lib/` into the project (or import it in place). It depends only on `three` (tested with **r187**).

```js
import * as THREE from 'three';
import { FoliageKit, Occupancy } from './lib/index.js';
import { createLighting, createGround, createGodRays, createSpores } from './lib/atmosphere.js';

const kit = new FoliageKit();                              // atlas 3072 (6×6); { atlasSize: 1536 } on mobile
const L = createLighting(renderer, scene, 'meadow');      // jungle | meadow | golden | interior
const ground = createGround({ size: 120, heightFn: (x, z) => 0, layers: ['lawn', 'dirt', 'moss'] });
scene.add(ground.mesh);

scene.add(kit.create('monstera', { seed: 3, position: new THREE.Vector3(1, 0, 0) }));   // hero plant
const occ = new Occupancy(2);                                                            // shared: no overlaps
const B = { x: [-50, 50], z: [-50, 50] }, h = ground.heightAt;
scene.add(kit.scatter({ species: 'oak',  bounds: B, minDist: 8,   footprint: 3,   ground: h, occupancy: occ }));
scene.add(kit.scatter({ species: 'fern', bounds: B, minDist: 1.1, footprint: 0.4, ground: h, occupancy: occ,
  cluster: { parentDist: 4, sizes: [5, 11], sigma: 1 } }));                              // natural drifts
scene.add(kit.grassField({ bounds: B, height: { short: 0.6, mid: 0.4 }, ground: h }));

renderer.setAnimationLoop((t) => { kit.update(t / 1000, camera, L.sun); renderer.render(scene, camera); });
```

`kit.update(time, camera, sun)` **must** run every frame: it drives wind, leaf translucency and the LOD switch.
Wind: `kit.wind = { strength: 1.5, direction: new THREE.Vector2(1, 0.3), gustFrequency: 0.12 }`.

## Species (`kit.speciesNames`, `kit.speciesOf(kind)`) — full defaults table: `reference/presets.md`

- **exterior**: `oak, jungleTree, maple, pine, palm, bush, boxwood, floweringBush, fern, grass, ornamentalGrass, banana, ivyCover, hosta, wildflowers`
- **grass**: `grassShort` (~9 cm lawn), `grassMid` (~40 cm), `grassTall` (~1 m, seed heads) — normally via `grassField`
- **turf**: `turfBermuda, turfStAugustine, turfFescue, turfZoysia` — `kit.grassField({ height: { turfStAugustine: 1 } })`
- **garden**: `lavender, hydrangea, roseBush, hedge, topiaryBall, cypress, wallIvy, japaneseMaple`
- **landscape** (`lib/landscape.js`):
  - evergreen shrubs: `dwarfAbelia, dwarfBoxwood, boxwoodLarge, globeArborvitae, falseCypress, juniperSpartan, juniperTaylor, podocarpus, ligustrum, pittosporum, indianHawthorn, loropetalum, gardenia, camellia, azalea, nandina, sweetViburnum, waxMyrtle`
  - hollies: `dwarfHolly, dwarfYaupon, japaneseHolly, pyramidalHolly, uprightHolly, yauponHolly`
  - deciduous: `spirea, hydrangeaMophead, dwarfWhiteRose`; trees: `liveOak, shadeOak, shadeTree` (mixed mature: each seed picks oak/maple/elm/linden form, or `form: 0..3`)
  - perennials & bedding: `agapanthus, alyssum, waxBegonia, dianthus, flaxLily, whiteGaura, liriope, sedge, salvia, verbena, whitePentas, whitePetunia, whiteVinca`
  - grasses & ferns: `fountainGrass, dwarfFountainGrass, understoryFern, foxtailFern`; palms: `pygmyPalm, palmetto`; `dracaena`
  - flower hue: `bloomColor: '#e05a9c'` (flower cards are painted white; `variegated`, `bronze`, `berries`, `blooms` where relevant)
- **holiday**: `christmasTreeSmall` (1.2 m), `christmasTreeMedium` (2.1 m), `christmasTreeTall` (3.2 m); `{ decorated: true, pot: 'basket', ornamentColors: [...], star: false }`
- **vine** (`lib/vines.js`): `vine` (twines up an obelisk/post: `support: 'obelisk'|'post'|'none'`), `climber` (trellis panel, faces +Z),
  `wallCreeper` (Boston ivy; `autumn: true` = red), `groundCreeper` (creeping mat), `runner` (strawberry: stolons, plantlets, berries),
  `trailingBasket`, `trailingWindowBox`, `trailingPlanter` (trailers; `mound: 'whitePetunia'|null|<species>`, `leafType`, `flowerType`, `bloomColor`) — plus `wallIvy`, `pothos`
- **interior** (potted): `monstera, fiddleLeafFig, snakePlant, pothos, bostonFern, calathea, birdOfParadise, succulent, cactus, ficusTree`
  - pot params on every potted plant: `pot: 'terracotta'|'ceramic'|'charcoal'|'concrete'|'basket'|'sage'|'metal'|'brass'|'fiberstone'|'bowl'|'random'|null`,
    `potRadius, potHeight, stand: 'wood'|'tripod'|'metal'|'hairpin', standHeight, fill: 'soil'|'mulch'|'pebbles'|'moss'|'bark'`
  - **biophilic** (`lib/biophilic.js`, kind `interior`, tag `biophilic`): `oliveTree` (multi-stem, silver; `stems, fruit`),
    `oliveStandard` (ball on clear stem; `stem, ballRadius`), `lemonTree` (`fruit, fruitColor`), `rubberPlant`, `rubberPlantBurgundy`,
    `kentiaPalm, parlorPalm, zzPlant, alocasia, schefflera, indoorBamboo` (trough), `livingWall` (pocket drifts; `width, height, mix,
    mounted`), `mossWall` (`width, height, mounted`; freestanding versions stand on a trough / easel legs, faces +Z).
  - **bonsai** (`lib/bonsai.js`, kind `interior`, tags `bonsai`/`biophilic`): `bonsaiMame` (~12 cm ficus), `bonsaiShohin` (~22 cm juniper),
    `bonsaiMapleRed`, `bonsaiKifu` (~40 cm maple broom, deciduous), `bonsaiCascade` (kengai juniper on a stand), `bonsaiChuhin`
    (~65 cm formal pine on a stand), `bonsaiOlive`, `bonsaiOmono` (~1.1 m windswept juniper). Params: `size: mame|shohin|kifu|chuhin|omono`
    or `height`, `style: chokkan|moyogi|fukinagashi|hokidachi|kengai`, `leafType: scaleSpray|needles|smallSpray|mapleSpray|mapleRed|laurelSpray`,
    `pads, padScale, density, trunkScale, leafColor, barkColor, potColor, potShape: 'rect'|'oval', stand, standHeight, moss`.
    `BIOPHILIC_NAMES` = these + monstera, fiddleLeafFig, ficusTree, birdOfParadise, bostonFern, pothos, snakePlant, calathea.
- **props** (`lib/props.js`, same API as plants):
  - rock: `pebbles, rock, mossyBoulder, rockFormation, steppingStone` (`size, squash, stretch, facet 0..1, moss 0..1`)
  - debris: `leafLitter, pineNeedles, twigs, barkPieces, pinecones, mushrooms, forestFloor` (≈1.6 m patches; scatter them)
  - planter: `planter` (`style, radius, height, stand, fill`); structure: `planterBox, windowBox, raisedBed, raisedBedCorten, pergola, fencePicket, fenceSlat, fenceRail, steppingPath, flagstonePath, brickPath, boardwalk` (`width, depth, height, length, color`)

Every recipe's defaults can be overridden through `params` (e.g. `{ height: 14, leafDensity: 6 }` for trees,
`{ count: 12, len: [0.4, 0.6] }` for rosettes, `{ trailLength: [0.4, 1.2] }` for pothos, `{ lean: 0.3 }` for pine,
`{ w, h, d }` for hedges). Per-placement `tint` varies colour across instances.

## Seasons & condition

`params: { season: 'spring'|'summer'|'autumn'|'winter', health: 'healthy'|'dry'|'dead' }` on any plant (also accepted by
`place`/`scatter`/`grassField` through `params`, and by every prefab). Deciduous species (`SPECIES[n].habit`) turn
yellow/orange/red and drop leaves (bare in winter); grasses/perennials go straw; evergreens stay green; flowers fade.
Snow is a global, free shader effect: `kit.snow = 1` (pair with the `snow` terrain layer). Mark your own species with
`habit: 'deciduous' | 'herbaceous'`.

## Prefabs (`lib/prefabs.js`)

`PREFABS.forestClearing | cornerTrio | shelfCluster | foundationBed | urbanCourtyard | balcony | woodlandPath | biophilicLounge`
`(kit, { position, rotationY, seed, season, health, snow, ...own })` → `THREE.Group`. `forestClearing` builds its own ground
(`group.userData.ground.heightAt`, always ≥ 3 cm so it never z-fights a host floor at y = 0). They are plain code — copy one as a template for new compositions.

## Terrain textures

`createTerrainTextures(layer, { size, repeat, strength })` → `{ map, normalMap, roughnessMap, material() }`, seamless.
Layers: `moss, lawn/grass, dirt/soil, litter/leafLitter, mulch, gravel, planks, stone, mud, needles, snow, sand, pavers`
(also usable as `createGround({ layers })` splat layers).

## iOS-style studio UI (`examples/studio.html`)

Reference UX for apps built on the kit: frosted nav bar, catalog in a draggable **bottom sheet with detents**
(low / half / full, flick-velocity aware), **segmented controls** (Plants · Garden · Props · Scenes; season; condition;
light), search field, kind chips, card grid (tap → plant on a golden-angle spiral), iOS **switch** (snow) and **slider**
(wind), action sheet (frame / shuffle seeds / undo / clear), HUD toast, haptics (`navigator.vibrate`), safe-area insets,
automatic light/dark mode. URL: `?add=oak,fern&sheet=mid&controls=1&prefab=balcony`.

## Variation is built in

- `variants` (default 4): distinct seeded geometries per species; instances pick one at random.
- Per instance: random Y rotation, `scale` range, colour `tint` jitter (±8% + slight hue shift), small random lean
  (`lean`, default 0.045 rad; off for hedges/topiary/wall ivy). Per leaf: colour, size, droop, twist, phase.
- For hero plants, vary `seed` yourself (`kit.create(sp, { seed: i })`).

## Composition: making it look *designed*, not random (garden.js)

`planGarden(kit, { plot: {w,d}, house: {x,z,w,d,door,climberWalls}, paths: [{points,width}], style, ground, seed, density })`
returns `{ group, splatFn, groundLayers, placements, layout }`. Feed `splatFn` + `groundLayers` into `createGround`
with `splatMap: { bounds, resolution: 1024 }` for crisp lawn / bed / path edges. Styles: `modern, cottage,
mediterranean, tropical, japanese` (or pass your own palette object, same shape as `GARDEN_STYLES.cottage`).

The rules it encodes (apply them by hand too when placing plants yourself):
1. **Layer by height** — tall at the back of a bed (wall/fence), mid in the middle, low at the front edge.
2. **Drifts** — one species per elongated cluster, stretched along the bed contour (Thomas cluster process).
3. **Odd numbers** — groups of 3/5/7 read as natural; even counts read as planted-in-rows.
4. **Matrix planting** — a unifying low groundcover/grass fills gaps; accents are dotted through it.
5. **Rhythm** — repeat one structural plant (topiary ball, boxwood) at near-regular intervals along an edge.
6. **Focal points** — odd number of specimen trees on rule-of-thirds points, framing house corners.
7. **Symmetry only at the entrance** (paired cypress/pots at the door); asymmetry elsewhere.
8. **Negative space** — lawn and paths stay clear; bed edges wobble (noise) instead of being ruler-straight.
9. **Soft transitions** — front plants spill slightly over the edge; mid/tall grass blends lawn into beds (naturalistic styles).
10. **Restricted palette** — 2–3 bloom hues per style, one hue per drift.

For wild areas (jungle/forest) the same ideas apply with `scatter`: place largest first into a shared `Occupancy`,
then fill gaps with smaller layers (`softness < 1` lets plants interlock), use `cluster` for drifts, use `mask` to
keep plants off paths/water/steep slopes, `groundNormal` + `alignToSlope` for groundcover on banks.

## Techniques implemented (where to look)

See `reference/techniques.md` for the full map. In short: procedural leaf **atlas** with veins, mottling,
**edge wear**, insect holes, variegation and a vein **normal map** (`textures.js`); leaf **cluster cards** for
canopies (**alpha mask**); **fractal trees** with gnarl, tropism and golden-angle phyllotaxis, curved/folded leaf
cards (`plants.js`); **turbulence wind** (travelling gusts + sway + flutter), **subsurface** translucency,
mip-aware alpha coverage, volumetric canopy normals, baked **AO**, wind-matched **soft shadows** (`materials.js`);
**Poisson disk** + Thomas clusters + occupancy (`scatter.js`); leaf-thinning **LOD** + chunked instancing
(`index.js`); PMREM sky **GI**, **volumetric** light shafts, **particles**, **displaced** ground with
**texture splatting** (`atmosphere.js`).

## Adding or changing a species

1. Write a recipe in `lib/plants.js` (or `landscape.js` / `vines.js` / `props.js`) returning builders `{ leaf, bark?, pot?, glaze?, height, radius }`
   (use `rosette`, `fractalTree`, `shapedVolume`, `cardClump`, `grassClump`, `addLeaf`, `addTube`, `addLathe`).
   Register it in `SPECIES` with a `kind`.
2. New leaf look → add a painter + entry in `LEAF_TYPES` (`textures.js`, 6×6 grid — all 36 cells are used; adding
   one means GRID = 7 and re-exporting the GLB). Prefer reusing a spray with another tint, or hidden painters
   (`hollyLeaf`) used only inside a spray. Flower cards: paint them white and colour via vertex colour.
3. Rules that avoid the classic bugs:
   - **Anchor side growth to the actual stem**, never to the vertical axis: use `alongCurve(stemPts, t)` for whorls,
     leaves and branches, so leaning/curved trunks keep their foliage centred.
   - Set `wind: [ampBase, ampTip]` per leaf from its height on the plant (bigger plants sway more), and give stems
     the same amplitude at the attachment point so leaves don't detach in wind.
   - Bake AO into `ao` (inner/lower = darker) and use `normalCenter` for canopies; that is most of the realism.
   - Keep triangle cost in mind: a leaf card is `segL*segW*2` triangles.
4. Verify visually (below). Iterate until it reads correctly from both near and far.

## Verify visually (always do this after changes)

```bash
npm i three@0.187.0 playwright     # once, anywhere resolvable (or set THREE_DIR)
node scripts/shot.cjs "examples/gallery.html?kind=garden" /tmp/garden.png 1500 800        # species sheet
node scripts/shot.cjs "examples/gallery.html?only=pine&params=%7B%22lean%22%3A0.35%7D" /tmp/p.png 500 800
node scripts/shot.cjs "examples/demo.html?scene=garden&style=modern&atlas=1280" /tmp/g.png
node scripts/shot.cjs "examples/demo.html?scene=garden&cam=top&atlas=1280" /tmp/top.png    # layout check
NOSHOT=1 node scripts/shot.cjs "examples/demo.html?scene=jungle&atlas=1280" x.png         # stats + budget
```
Then look at the PNG. `gallery.html` kinds: `interior | exterior | garden | grass | turf | landscape | holiday | vine | rock | debris | planter | structure | all`
(+ `&params={"season":"autumn"}`); `prefabs.html?prefab=forestClearing&season=winter`; `studio.html`; `demo.html` scenes:
`garden | jungle | interior`. `window.budget()` in the demo lists visible triangles per group.

## Performance budget & gotchas

- Anything laid on soil must use the container's real opening: `potInnerRadius(style, R, H)` for round pots and the
  `rectSize { w, d }` argument of `addTopDressing` for boxes. Pieces are scaled to the container and inset by their own reach.

- Desktop target ≈ 1–3 M visible triangles, < 800 draw calls. Grass and backdrop forests dominate: raise
  `minDist`, lower `grassField` `density`, reduce `variants`, or tune `kit.lodFor()` / pass `lod: [{dist, keep}]`.
  `kit.lodBias = 0.6` pulls all LOD switches closer.
- three r18x removed `PCFSoftShadowMap`; the kit uses `PCFShadowMap` + `shadow.radius`. `THREE.Clock` is
  deprecated → `THREE.Timer`.
- Atlas DataTextures use `flipY = false`; `leafUV()` already accounts for it.
- `kit.create()` groups contain a `contactShadow` blob mesh; exclude it when computing bounds, and call
  `updateMatrixWorld(true)` before `Box3.expandByObject` on children.
- `alphaToCoverage: true` in `new FoliageKit({...})` gives smoother leaf edges when the renderer has MSAA.
- Vertex colours may exceed 1 (`C(h,s,l,gain)`); `hsl()` clamps lightness. Colours with r > g are desaturated first
  in the shader (warm tint) — keep healthy foliage colours green-dominant.

## Saved models (`models/`)

Every species (one seed each) is saved as glTF binaries sharing the same 6×6 atlas layout:
`foliage-interior.glb` (interior incl. biophilic + Christmas), `foliage-exterior.glb` (exterior, grass, turf, garden),
`foliage-landscape.glb`, `foliage-vines.glb`, `foliage-props.glb`. Nodes are named `<species>_<seed>` with
`userData { species, seed, height, radius }`. Load with `GLTFLoader` and call `kit.adoptGLTF(gltf.scene)` to get
wind/translucency back (`examples/glb-viewer.html?file=../models/foliage-vines.glb&adopt=1`), or use them as static
meshes in any engine. The UVs match the kit's atlas layout, so re-export after any atlas change (command in
`reference/presets.md`).
