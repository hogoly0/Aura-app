# Andrássy út 63. – working brief
Explorable three.js world (`house-explorer/andrassy.html`, code in `house-explorer/src/worlds/andrassy/`): Budapest, Andrássy út between Oktogon and Kodály körönd, one fully walkable tenement palace (No. 63, invented) among the named palaces.

**Axes, metres.** x along the avenue: Oktogon centre x = -150, Kodály körönd centre x = 215 (z 22.6), radius 42. z = 0 is the odd-side building line (facades face +z), z = 45.2 the even side (faces -z). y = 0 pavement, carriageway -0.14.
Cross-section (z): pavement 0–5.3, service lane –9.1, parking (setts) –11.3, green strip with trees –14.9, carriageway –30.3, green –33.9, parking –36.1, lane –39.9, pavement –45.2. Side streets: x -68…-56, 34…46, 134…146.
**Our house**: x ±12.6, z -12…0; floors y 0 / 4.8 / 9.0, ceilings 4.4 / 8.6 / 12.7. Courtyard x ±7, z -24…-12 with galleries at 4.8 and 9.0. Rooms, their boxes `r = [x0, z0, x1, z1]`, lamps and wall colours: table `ROOMS` in `house.js`; door and window holes: `openings` and the calls in `house.js`.

## Tools you build with (read the source, it is short)
- `kit.js`: `Batch(name)`; `b.to(kind)` → `Geo` (kind `solid` flat, `soft` smooth, `glow` emissive, `glass`, `sheer`). `Geo.frame(at(x, y, z, rot))` sets a local frame (x right, y up, z out of the wall), then `box(x0,y0,z0,x1,y1,z1,col,hide)`, `quad(a,b,c,d,col)` (counter-clockwise from outside), `tri`, `mould(profile,…)`, `lathe([[r,y]…],x,z,col,seg)`, `cyl`, `tube(p,q,r0,r1,col,seg)`, `path(points,r,col,seg)`. ALWAYS set `.frame(...)` before drawing (it keeps the last one).
- A colour is `'#hex'` or `{ c, s: surface, m: pattern }`. Surfaces: plain wood fabric plank tile plaster concrete metal travertine boucle paper leather jute chrome. Patterns (shader, world-aligned): see `PAT` in kit.js (parquet, cement, wallp, damask, ashlar, render, brick, rustic, sgraf, tiles, slate, granite, slabs, setts, checker, terrazzo, white …).
- `facade.js`: `building(batch, outline, spec)` and the ornaments `run` (mitred mouldings), `dress` (window surround), `balustrade`, `railing`, `console_`, `archWall`, `archRing`, `casement`, `holed`, `frameOf(a, b)`, `bars`; `pane(batch.set, T, u, y, hw, hh, z, seed, lit)` = window pane with a painted room behind it.
- `poster(T, u, y, z, w, h, px, draw(ctx, w, h), { glow, key })` = sign, painting, text: one shared 2048 atlas, so keep px small (paintings ≤ 200, signs ≤ 260; reuse with the same `key`). It is tight: at most ~14 new cells per person.
- `place.js` (indoors): `put(room, id, prop, x, z, rot, opts)`, `wallPut(room, id, prop, 'N'|'S'|'W'|'E', along, opts)`, `picture(room, side, …)`, `mk(w, d, h, build(b))` for new props. Props are built with the engine's `PartBuilder` (`src/engine/parts.js`: boxMM, cbox, cyl, lathe, limb, pillow, throwPillow, tris…); front = +z, origin = middle of the footprint on the floor, everything inside w × d × h. Ready ones: names in `src/engine/props.js` (`PROPS`), finer ones in `../gesztenye/fine.js` (sofa, wing, library, thonet, farmTable, hearth, tileStove, persian rugs, books(), radiator, enamel lamp, plateShelf …) and fitted furniture in `src/engine/builtins.js`.
- Potted or planted greenery: return it in `spots`: `{ sp: species, x, y, z, h, r, seed, params, near: true }` (y absolute; species of vendor/foliage: ficusTree, monstera, snakePlant, bostonFern, oleander-like `hydrangea`, boxwood, topiaryBall, hedge {w,d,h}, shadeTree, wallIvy, roseBush, lavender …). Pots come from the kit for potted species, otherwise build the pot.

## Quality rules (the client notices these)
- Real thickness, real sizes; **no clipping, no floating parts, no two coplanar faces (flicker)**: offset by ≥ 2 mm. Things rest ON or IN each other. Everything faces the sensible way. Nothing in front of a door or its swing; leave ≥ 0.7 m to walk.
- Low poly: a prop ≤ ~500 triangles (hero pieces ≤ 1500), detail from materials. Rich but orderly rooms: fitted walls, styled surfaces, one accent colour, no crowding, no empty big gaps, no placeholder boxes for things people know.
- Wood uses `{ c, s: 'wood' }` in natural browns (the shader makes grain); painted wood = other colours.
- No real company names or logos; invented Hungarian names and texts, correct Hungarian spelling.
- Code: ES modules, compact, comments in English only where they say why.

## Checking your work
Only two browsers may render at once: ALWAYS use the wrapper (from `house-explorer/`):
`Q="&only=house" W=900 VH=560 tools/andrassy-render.sh <outDir> "name|js;;name|js"` with `W` = window.__world: `W.go('a1salon')`, `W.look([x,y,z],[x,y,z])` (eye, target; eye height = floor + 1.6), `W.doors()` opens all doors, `W.setTime('day'|'gold'|'night')`. `only=` takes a comma list of `house, city, street, trees, korond` or house ids (`60`, `67`, `okt-a` …): limit it, that makes a run take 15–30 s. Put 4–8 pictures into one run. View them with the Read tool; tile with `python3 -I /tmp/claude-0/s/616071312886/scratchpad/sheet.py <dir> <out> <cols> names…` → `<dir>/<out>.jpg`.
Indoor people: `node tools/check-andrassy.mjs [room prefix]` (overlaps, outside the room, blocked doors, rooms reachable) must end with ALL OK for your rooms.
Do at least three rounds of look → fix, in day and night. Look at every picture critically.

## Working together
Several people work in the same checkout. Edit ONLY the files you were given (new files of your own are fine, prefix them with your file's name). Do not commit, do not touch git, do not stop other people's processes, do not start other agents. If the shared kit has a bug or lacks something, work around it in your file and mention it in your report. Finish with a short report: what is built, what is left or weak, atlas cells used, suggestions for the shared files.
