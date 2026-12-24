# Working on Andrássy út: notes for anyone who adds a flat or things to do

World = `src/worlds/andrassy/`, page `andrassy.html`. x runs along the avenue, our side has its facades at z = 0 (rooms at z < 0, street at z > 0), the even side at z = 45.2 (`OPP`; rooms at z > 45.2, its street side is **-z**). Metres; floors `Y[key]`, ceilings `CEIL[key]`.

**Files of a flat in a neighbouring house:** registry line in `homes.js` (storey keys, heights, `cut`), shell `hNN.js` (`ROOMSNN`, `OUTNN`, `shellNN`), furniture `hNNf.js` (`furnishNN`), test `tools/andrassy-hNN.mjs`. Model to copy: `villa.js`, `villaf.js`, `tools/andrassy-villa.mjs`. Everything else (lamp grid, batches `B[key]`, `F[key]`, `B.outNN`, culling, room list, contact shadows, checks, street collision box) is already wired to the registry.

**Shell:** `building(B.outNN, H.pts, { ...H.S, open: (side, storey, bay) => bool }, { depth: 15.5 })` leaves real holes; close them with `pane2`-like double casements and `wall(key, axis, centre, thickness, a, e, y0, y1, [roomA, roomB], holes)` as inner skin; outer walls 0.6 m, inner 0.2 m. `carriageGate(x, r, ys, 'outNN', id)` opens the gate bay (`open` true there). `block()` = collision, `surface()` = something to stand on (flat or function = stairs). Fill everything of the house that is not a room with `block(…, 'haz')`. `at()` frames have no `.r`: use `Math.atan2(T.s, T.c)`. On the even side the facade frame is turned by PI.
Fit floors to the facade windows: floor 0.8-0.95 m below the window sill, ceiling at least 0.3 m above the window head. `cut` lies between a ceiling and the next floor.

**Rooms:** `{ id, name, home: 'hNN', lvl: key, lvls: [grid storeys 0-3], r: [x0, z0, x1, z1], floor, wall, lamps: [[x, height above floor, z, strength 1.5-4, colour] up to 4], at: [x, z, yaw] }`; `y1` for a room over two storeys, `modern: true` = no stucco cornices, `always: true` = lamps on by day too, `hide: true` = not in the list. Lamps light only their own room. Yaw 0 looks to -z.

**Furniture:** `put`, `wallPut`, `picture` (place.js), `mk()` with the PartBuilder; prop libraries `flats1-kit.js`, `flats2-kit.js`, `pentf.js`, `villaf.js`, `shops-kit.js`, engine `PROPS`. Front of a prop = +z. Plants: spots `{ sp, x, y, z, h, r, seed, near, params }` returned by `furnishNN`, plus an invisible item for collision. Guests: `GUESTS.push({ x, z, r, k, y, dance, talk, sit, bench })`.

**Things to do:** `acts.js`: `act`, `seat`, `roomLight`, `lightSwitch`, `every`, `sfx`. Moving parts = `loose()` groups registered through `act({ object })` or as a `kind: 'door'` entry (its `set(v)` is eased by main.js). In `every` return early when the eye is far away. No strobe, no flashing faster than 2 Hz.

**Quality bar of the user:** walls with real thickness; correct heights and sizes; working doors that swing free; every room fully furnished, built-in where possible; props turned the logical way (chair to table, till to the seller, screen to the viewer); parts touch, nothing floats, clips, overlaps or flickers (coplanar faces 1-10 mm apart); handrails meet without gaps (`newel`, `rosette`, `bar` in villa.js); about 500 triangles per prop; no placeholder boxes for things people know; no discs of shadow; light does not jump on thresholds; pale walls must not burn out (lamps 2-4). Black = `plain` '#292624', never `metal`. No real brands: invented Hungarian names. No sexual content. Interface texts are Hungarian.

**Checks** (run them often):
- `tools/syntax.sh` (1 s), `node tools/check-andrassy.mjs [room prefix]` (4 s: overlaps, door swings, every room reachable), `node tools/check-roofs.mjs <no>` (20 s).
- Browser tests always through `tools/andrassy-slot.sh node tools/andrassy-xxx.mjs` (two slots for the whole machine, shared by all workers; never go round it).
- Pictures: `W=900 VH=560 LIMIT=110 Q="&only=house,street&t=night" tools/andrassy-render.sh <abs outDir> "name|js;;name|js"` (js like `__world.go('vsal')` or `__world.look([eye],[target])`, no `|` in it), then `python3 -I tools/andrassy-sheet.py <outDir> A 2 name name` and look at `<outDir>/A.jpg`. Use `&only=house` for interiors, at most 5 pictures a call. Look at every room by day and at night.
