---
name: explorable-house
description: Build a working, good-looking, explorable three.js house (low-poly, furnished, doors that open, walk mode) from a floor-plan image or a description. Use when asked for a 3D house, apartment, floor plan model, dollhouse view, architectural walkthrough or interior scene in three.js. Includes a data-driven engine, a validator for clipping, overlaps, z-fighting, door swings and reachability, and a screenshot pipeline.
---

# Explorable house (three.js)

The reference implementation is `house-explorer/` in this repository. **Copy it and change only `src/house/plan.js`** (and add props to `src/engine/props.js` if needed). The engine, validator and tools are generic.

```
house-explorer/
  index.html                 UI + importmap ("three" -> ./vendor/three.module.js)
  vendor/                    three r0.187 + addons (OrbitControls, jsm/postprocessing GTAO + SimplexNoise)
  src/house/plan.js          ALL house data: walls, rooms, openings, furniture, exterior, site, palette, roof
  src/engine/structure.js    rasterised walls/floors/roof + door/window/slider/garage builders
  src/engine/parts.js        PartBuilder (box/cbox/cyl/ico/limb/leaves), leaf texture, surface ids, triplanar PBR shader, texture loader, materials
  textures/                  albedo / normal / orm strips (10 layers × 512 px) from tools/make-textures.mjs
  src/engine/props.js        prop library (front = +z, fits its w×d×h box, ≤500 tris)
  src/engine/assemble.js     places props (wall / at / on), builds site, ground, pool
  src/engine/landscape.js    ground with cut-out, pool shell + ladder + steps, flow-noise Fresnel water
  src/engine/grass.js        instanced short grass, planted once from the lawn mask, chunked with rank-based distance LOD
  src/engine/validate.js     every geometric check (runs in node AND in the page badge)
  src/main.js                renderer, lights, GTAO, dollhouse/exterior/walk modes, door interaction, window.__house API
  tools/validate.mjs         node runner: exit 1 on any error
  tools/interact-test.mjs    playwright: click a door, WASD walk, collision, front door blocking
  tools/shoot.mjs + shots.json   screenshots (env DSF, FMT=jpeg, ONLY=prefixes, OUT=dir, QUERY=noao…)
  tools/export-numbers.mjs   writes docs/WORKING_NUMBERS.md from plan + validator
  docs/STANDARDS.md          dimension standards + low-poly rules (read before designing)
```

## Workflow (do not skip steps)

1. **Read the plan image.** Find the scale: a dimension label or a standard door (0.8 m) or bed (2.0–2.1 m) → px/m. Pick the outer NW corner as the origin. Plan X → +x (east), plan Y → +z (south), floor y = 0. Write the scale and origin at the top of plan.js. If several images disagree, **the floor plan wins**; elevations only drive exterior design (colours, piers, parapets, roof).
2. **Walls** as rects via `Hw(z, x0, x1, t)` / `Vw(x, z0, z1, t)` (centre line + thickness). Exterior 0.35, interior 0.2. Overlapping wall rects are fine: the rasteriser merges cells and emits only exposed faces, so there are no internal faces and no z-fighting.
3. **Rooms** = clear interior rects (the wall faces). An L-shaped room is several rects. Set floor `{c, s:'plank'|'tile'|'concrete'}`, wall colour, optional `wainscot`.
4. **Openings**: `door(id, axis, c, t, a0, a1, hinge, swing)`, `win(...)`, a slider, a garage door. Leave ≥0.07 m of jamb to any perpendicular wall (for the casing). Choose the hinge and swing so the open leaf lies flat against a wall and does not cover a light switch path or furniture.
5. **Furniture**: place against walls with `wall: [side, faceCoord, along]` (N/S/W/E). This sets the rotation, so the front faces into the room. Use `at: {x, z, rot}` only for free-standing items, and `on: parentId` for lamps on tables. **Less is more**: one sofa, one armchair, a table with 4 chairs. Crowding is what makes a scene feel cheap.
6. Run **`node tools/validate.mjs`** and fix every error. Never weaken a check; move or resize the prop instead. Checks: wall/room overlap, openings inside walls, casings vs walls, door leaf open vs walls, prop bounds, ≤500 tris, prop inside room, prop–prop SAT overlap (rugs exempt), door swing / passage / slider / garage sweep zones, tall items in front of windows, access strips in front of usable furniture, reachability BFS (agent radius 0.22 m), and a z-fight scan with doors closed and open.
7. Run **`node tools/interact-test.mjs`**, which uses `?noao` so the software GL is fast enough.
8. **Screenshots**: `DSF=2 FMT=jpeg node tools/shoot.mjs`. Add a camera per room to `shots.json` (eye at 1.6 m in a doorway corner). **Look at every image** and fix what looks wrong: camera inside furniture, a leaf blocking the view, dark rooms, floating items.
9. `node tools/export-numbers.mjs` writes docs/WORKING_NUMBERS.md (all walls, rooms, openings and prop placements).

## Gardens / outdoor (see docs/STANDARDS.md "Garden")
- Heights are data: terrace top −0.15, deck/patio −0.40, lawn −0.45. Give every outdoor prop `y:` explicitly (exterior props with `exterior: true` default to the lawn).
- Hard landscaping = `site` boxes (paving/concrete surfaces). The pool is `garden.pool` → `engine/landscape.js` builds the deck ring, coping, tiled liner, steps, ladder, animated water and cuts a hole in the ground. Walk grid blocks the water.
- Anything with a canopy is TWO props: pole/posts + roof with `y0` above head height, linked by `supports: roofId`; trees declare `footprint` = trunk.
- Group outdoor rooms like indoor ones: dining on the terrace, loungers in pairs on the deck facing the water, kitchen + lounge under/next to a pergola, hedges + flower borders framing the plot. Leave lawn between zones; stepping stones connect them.
- Night: string lights (glow layer) + point lights at the pergola, cool lights inside the pool.

## Prop rules (props.js)
- Origin is the footprint centre on the floor. **Front is +z**, back is −z. The geometry must stay inside `[-w/2,w/2]×[0,h]×[-d/2,d/2]`; anything sitting on top (a bowl, faucets) counts toward `h`.
- `access: m` marks a usable front (wardrobe 0.6, sofa 0.3). `allowAccess: [ids]` in the plan permits a deliberate exception.
- Triangle budget: `cbox` (chamfered, 44 tris) only on visible soft edges. Use plain `boxMM` for carcasses. Cylinders: 6 sides for legs and handles, 8 for pots and lamps, 12 maximum for big round tops.
- Detail comes from PBR textures: colours registered with `registerSurface(color, 'wood'|'fabric'|'metal')`, or `{c, s}` objects pick the texture layer; the colour stays the tint. Never model grain, seams or tiles. To add a surface: add a layer in `tools/make-textures.mjs` (h/a/r/m function), its metres in TEX_METRES (both files), an id in SURF, re-run the script.
- Floor-facing bottoms are deleted automatically. Avoid two same-facing coplanar faces in one prop (two box bottoms on the same plane): offset one by 5–10 mm.

## Look
- Palette: warm off-white walls (#efe6d8 range), oak and walnut wood, sage, linen, terracotta and mustard accents, brass hardware, charcoal window frames. Avoid pure white and saturated primaries.
- PBR: textures loaded as `DataArrayTexture`s (`loadSurfaceTextures(renderer)`, top-level await before first render). NeutralToneMapping, hemisphere light plus a little ambient, warm point lights at ceiling fixtures, and **GTAO** for contact shadows.
- Dollhouse view hides the roof and ceiling fixtures. Walk mode: drag to look (mouse or finger), WASD / arrows or the on-screen joystick (touch) to move, tap or E to open doors; walk-grid collision; closed doors block.

## Polish pass: one technique at a time (verify each with a screenshot)
Add these in order and re-shoot after each one, so a regression is obvious:
1. **Sky light ("cheap GI")**: a gradient sky with a sun disc, baked into a cube texture for `scene.background` and PMREM-filtered into `scene.environment` (blue from above, green bounce from the lawn, warm sun glint). Real clouds live in the same sky shader (fbm cumulus layer, self-shadowed toward the sun) and drift by re-baking the cube every 2 s (4 s on touch); `?still` freezes them for screenshots. Never draw the sky or clouds as meshes: GTAO would shade them, and ico "cartoon clouds" look fake.
2. **Soft shadows**: PCF with `sun.shadow.radius` 3.5 (2.5 on touch). The Vogel-disk kernel blurs the penumbra; PCFSoft was removed in r18x.
3. **Alpha-masked foliage**: `PartBuilder.leaves()` makes cards with a procedural leaf-cluster texture, **spherical normals** (the cluster lights like one volume, with no back-face flip) and **coverage-preserving mipmaps** (otherwise leaves vanish in the distance). Keep a dark ico core inside so the sky never shows through.
4. **Fractal trees**: trunk → 3 limbs → 2 twigs, a leaf cluster on every tip and fork, all scaled into the prop box (about 400 tris).
5. **Water**: flow-advected noise ripples plus Fresnel alpha. **Caustics** on everything under water, in the surface shader (`uCaust` rect, `uWaterY`).
6. **Short grass**: instanced 5-blade tufts planted ONCE over the lawn (CPU, from a 10 cm lawn mask), in 5 m frustum-culled chunks. Distance LOD only changes how many of a chunk's (shuffled, ranked) tufts are drawn, so nothing re-spawns around the walker; see `engine/grass.js`. Don't use camera-following rings: the moving edge reads as grass regenerating as you walk.
7. **Night life**: fireflies (additive points) and pool lights.
- GTAO and alpha or vertex-shader geometry: GTAO's G-buffer uses one override material. Hide leaves and grass in that pass and redraw the leaves with an alpha-tested normal shader, or grey halos appear (see `main.js`).

## Interior realism: the 21-keyword checklist (Japandi living room = reference implementation)
Style
1. **Japandi** palette: light oak floor, warm off-white walls, dark walnut, cream bouclé, one rust accent, matte black details.
2. **Fluted paneling** (`flutedPanel`): real half-round reeds (5-point profile, 8 tris/reed, smooth-shaded) + cove valance.
3. **Built-in shelving** (`builtInShelf`): floor-to-ceiling, closed base, LED strip under every shelf, 3 books/run + vases.
4. **Sheer curtain** (`sheerCurtain` + `curtainRail`): pleated strip, `sheer` layer; opacity rises at grazing angles so folds read; light glows through.
5. **Layered rugs**: `rug` with `lift` = height of the rug below (jute under bouclé wool); validator allows a stacked pair.
6. **Sectional sofa** (`sectional` + `chaise`): modular units placed edge to edge (the footprint stays a rectangle).
7. **Texture layering**: bouclé, jute, wool, travertine, walnut, leather, rice paper, chrome in one view.
8. **Travertine** (`travertineTable`): SURF 10, banded beige, long thin pores.
9. **Mid-century modern** (`loungeChair`): tapered walnut limbs, rust leather cushions resting on back rails.
10. **Biophilic design** (`oliveTree`): matte pot, twisting multi-stem trunk, small grey-green leaf cards.
11. **Pendant light cluster** (`paperLanterns`): 3 ribbed rice-paper lanterns at different drops, one warm point light.
12. **Cove lighting**: LED strips (glow layer) + a rect area light grazing the reeds from the valance.
Rendering
13. **Reflection probe**: a per-room cube capture → PMREM → `scene.environment` while you stand in the room. Baked lazily on first entry and re-baked after a time-of-day change.
14. **Contact shadows**: one soft rounded-rect decal per floor-standing prop (one draw call), placed above any rugs, kept out of GTAO.
15. **Penumbra**: wide soft PCF (`shadow.radius` 4.5, 3 on touch).
16. **Displacement mapping**: `PartBuilder.pillow()` displaces a segmented box (domed centre, pinched seams, rounded corners, optional `tilt`). The reed relief is real geometry. Overlap cushion boxes 2–4 cm, because pinched edges are thinner than the box and otherwise leave daylight gaps.
17. **Bouclé texture**: SURF 11, cellular yarn loops at 0.22 m per tile.
18. **Sheen shader**: fabric, bouclé and jute get a grazing-angle fibre sheen in the surface shader.
19. **Microfacet shading**: GGX with per-surface roughness and metalness from the ORM map: chrome 0.12/1, leather 0.42, travertine 0.52, bouclé 0.97.
20. **Area light**: `RectAreaLight` softboxes in the slider and dining window, plus the cove wash. Desktop only; needs `RectAreaLightUniformsLib.init()`.
21. **Global illumination**: the room probe is also the diffuse irradiance indoors, so walls and floor bounce their colour. Hemisphere fill drops to 1.05× indoors.
Pitfalls:
- **Smooth-shaded parts and triplanar mapping:** a smooth-shaded part (`soft` layer) must take its triplanar weights from the FACE normal (`dFdx`/`dFdy` of the local position), or the top projection smears down the sides.
- **AO pass:** keep transparent layers (sheer, decals) out of the GTAO G-buffer, and restore each mesh's previous visibility afterwards. Forcing everything back to visible would leave far-away mirrors rendering.

## Setting up three without a CDN
`npm pack three@0.187.0` (registry.npmjs.org is reachable). Copy `build/three.module.js`, `build/three.core.js` and the needed `examples/jsm/**` files into `vendor/`, keeping relative paths; their `import 'three'` resolves through the importmap. Source files import `../../vendor/three.module.js` directly so the same modules run in node for the validator.

## Headless rendering
Use the global `playwright` with Chromium args `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`, and `page.setDefaultTimeout(300000)`, because GTAO at DSF 2 is slow in software GL.
