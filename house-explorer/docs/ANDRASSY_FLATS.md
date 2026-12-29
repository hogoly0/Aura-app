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
- `tools/check-flicker.sh` (30 s, all storeys) or `node tools/check-flicker.mjs <storey keys>`: same-facing faces in one plane with different colours flicker on the screen. `TRACE=1` names the source line of both. Keep layers at least 1 mm apart; skirting is 2.33 cm thick, so a prop part must not end exactly there.
- Browser tests always through `tools/andrassy-slot.sh node tools/andrassy-xxx.mjs` (two slots for the whole machine, shared by all workers; never go round it).
- Pictures: `W=900 VH=560 LIMIT=110 Q="&only=house,street&t=night" tools/andrassy-render.sh <abs outDir> "name|js;;name|js"` (js like `__world.go('vsal')` or `__world.look([eye],[target])`, no `|` in it), then `python3 -I tools/andrassy-sheet.py <outDir> A 2 name name` and look at `<outDir>/A.jpg`. Use `&only=house` for interiors, at most 5 pictures a call. Look at every room by day and at night.

**No. 62 (student flat) look:** renovated and well-to-do, never shabby: warm cream plaster, limestone dado, patterned cement tiles, brass and dark green, walnut/oak, sage kitchen, fitted wardrobes; nothing indoors-like in the courtyard (no upholstery, carpets or framed pictures: teak, iron, stone, plants); muted palette `MUL` in h62k.js. A room holds 4 lamps at most and `day` light takes the last slot, so rooms with `day` may have 3 lamps.

**No. 59 (the botanist's home):** `h59*.js`, keys g0/g1, rooms `g…`, back at z -17.4 (`back` in `homes.js`). Pictures sit in an own small atlas (`P.picture`, `flushPictures` in `h59p.js`) because the shared poster atlas is full. Leaves, blossoms, orchids: `blade`, `bloom`, `orchid` in `h59k.js`. Test: `PART=1..4 tools/andrassy-h59.mjs`; parts 2-4 look for a free place on the floor for every thing to do.

**New places:** no. 61 ground floor = fashion designer (`h61m*`, rooms `am`), no. 62 2nd floor + dome = antique collector (`h62x*`, rooms `dr`), no. 64 ground floor = escape flat (`h64s*`, rooms `os`), no. 66 = Hotel Bíborhárs (`h66*`, rooms `f`, storeys f0-f3). Tests: `tools/andrassy-{div,reg,szab,hotel}.mjs` (PART=1..3). A test that stubs `renderer.render` must still call `scene.updateMatrixWorld(true)`, or moved things are picked at their old place. Do not start a room exactly on the edge line of a rug.

## Depth of field, worn edges, grass, cushions, see-through check
- **Depth of field** (`post.js`): computers only (phones have no post chain). Autofocus reads the depth round the picture centre on the GPU and eases. Strength by situation in `main.js` (walking 1, seated 1.2, driving 0.3, orbit view 0). Panel button „Mélységélesség", `?nodof`; switches itself off when the page stays slow.
- **Worn edges** (`kit.js`, `WEAR`): `surf` holds the surface id + 32 × bits; the bits mark which sides of a triangle are real edges of the part. Only natural wood, stone/concrete, travertine and metal wear, subtly (houses here are well kept). Surfaces written by hand with `tri` have no bits, so no wear. `?nowear`.
- **Grass** (`grass.js`): tufts are planted once on the very triangles with pattern `lawn`; things lying on the lawn, collision boxes and trunks keep it free. New lawns get grass by using that pattern. `?nograss`.
- **Cushions**: `cushions(b, back, base, { lean })` from `kit.js` leans the first one on the plane `z = back`, the next ones on it. Never place a leaning cushion by hand. `tools/pillow-sections.mjs` + `pillow-sheet.py` draw side views to check.
- **Nobody sees into a solid**: `tools/check-seethrough.mjs street|stairs i/n [pictures] [x0,z0,x1,z1]` stands on every stair and pavement and reports back faces (red) and holes (magenta). Every opening in a storey slab needs its edge closed.
- The valet's place has no paint on the road: sign and desk only.

## Screen interface (iOS look, `andrassy.html`)
- While walking only these lie over the picture: a round menu button (top left), a tiny dot, the hint capsule when something is in reach, on touch a faint stick; at the wheel two round buttons, the speed and the valet's offer. Everything else is in the sheet `#panel` (from below up to 560 px, popover above).
- New overlays use the variables of `:root` (`--glass`, `--tint`, `--font`, `--T/--R/--B/--L` = safe areas), radius 20-22 px, 44 px targets, captions at the top centre. No `backdrop-filter` on touch devices and nothing animated on top of it.
- The hint is written by `hintText(name, verb)`; its text stays `Name: verb (E)` (the brackets are only invisible), tests rely on it. `#lift` rules must stay in the page's stylesheet: `h66l.js` clones them.

## The adventure (quests.js, quests-story.js)
- Story = data in `quests-story.js`: people (`npc`: place, turn, figure kind), steps (`talk`, `use` by act id, `go` to a room, `light` = the small lantern to pick up), small side quests, ranks. Say plainly what is collected and why: twelve small brass lanterns, one per flat, light the big lamp in front of no. 63.
- `placeQuests()` must run after all furnishing (one of the houses empties `GUESTS`) and before the figures and ray targets are made. `makeQuests()` runs last. Progress is kept in localStorage only as a convenience.
- Screen: one capsule beside the menu button (arrow, distance; the words only for some seconds), the journal is a sheet (J). `node tools/andrassy-quest.mjs` (PART=1..5) plays every story with real input.

## Rózsalugas, no. 58 (cottage flat with garden)
- `h58.js` shell, passage, garden walls; `h58f/h58b/h58k.js` rooms and kit; `h58g.js` garden (rose arches with modelled leaves, vegetable beds, greenhouse, hens, bees). Keys n0 / out58, rooms `n…`. The lawn is cut out round paths and beds (`cutOut`), so grass never grows through them. Test: `PART=1..3 tools/andrassy-h58.mjs`.
- `EXTRA` in `quests-story.js` lists the side stories with a person who asks for help (Luca, Boróka); the journal shows them all.

## Map and taxi (map.js, taxi.js)
- `PLACES` in `map.js` = everything the taxi drives to. A new house or sight needs one line there (x of the entrance, side of the road, stretch along the avenue, driver's line); own houses take their door from `DOORS` of the quests.
- Small map: 64 px disc, redrawn at most 10 times a second and only when something changed; can be switched off in the menu. While it shows (`body:not(.nomini)`) captions and the quest capsule keep clear of it.
- The taxi is an extra entry of the fleet that waits out of sight at z = 560. It halts only where `drive.free` allows, never on crossings or at valet desks. Outdoors it drives up; from a flat, a garden or a parked car one sits in it at once. Never use `drive.hold` for it.
- Tests: `PART=1..4 tools/andrassy-taxi.mjs` (1 desktop, 2-3 every place, 4 phone).

## The story grows with the street
- **Every new place gets a story**: one entry in `QUESTS` (`quests-story.js`) = one more small lantern, one more globe on the great lamp (`N` in `quests.js`) and the right number in all texts (`{N}`, `{n}`). Whoever had finished before gets "Új lámpás az utcában" and goes on from there.
- `THREADS` = threads across several houses, chapter by chapter (`needs` = story to be done before, `ask(who, …)` = talk with somebody from another story, `party` = lanterns rise at the end). A new place should also get a part in one of them. Test: `PART=6 tools/andrassy-quest.mjs`.

## The former Terézvárosi Casino, no. 39. (beyond the Oktogon)
- Real place: the neo-renaissance casino of the Terézváros (1882-85, later the Paris department store), odd side, x -242..-212. Rooms and names are our own; the ceiling pictures too, never copies of the real frescoes. Everything is played for chips that the house gives away: no real money, no real brands.
- Files: `h39.js` shell, stairs, stucco, panelling (`wains`), `h39s.js` signs and `own39` (keeps the storeys apart), `h39k.js` props, `h39g.js` games (`PURSE` = chips of the visitor), `h39f.js` rooms.
- Games: `slots(frames)` one mesh for all drums, `roulette`, `twentyOne`, `poker`, `fortune`, `cashier`. Each act carries `game` (and `queue`) for tests: `tools/andrassy-h39.mjs` (PART=1..3).
- The cash desk faces the cashier; dealers and barman stand behind their tables, guests in front.
- The pavement in front is an island of its own: one gets there by taxi, over the Oktogon with a vehicle, or from the room list. `check-andrassy` has a second seed for it, the taxi stops between x -240 and -192.
- **Every new place** needs: `LABEL` in `quests.js`, a story in `QUESTS` (= a new lantern, all numbers follow), a chapter in a thread of `THREADS`, `PLACES` in `map.js`, and if it lies outside the old limits those of `taxi.js`.

## Memory on phones
iOS closes a page that asks for too much ("Couldn't load"). Measure with `node tools/andrassy-mem.mjs $PWD <outfile>` after every new house; on 2026-12-27: about 1.2 GB peak while loading, 0.7 GB at rest, 0.35 GB of geometry + textures (before: 1.85 / 1.6 / 0.98).
- `pack.js`: on touch devices the furniture of a storey is deflated as soon as it is built (`EARLY` in main.js = storeys actsf.js never changes; add new houses there) and unpacked when the storey comes into sight.
- What is always drawn drops its arrays after the upload (`uploadOnce`). Anything edited or hit by a ray later must stay out of it: houses, doors, `elet*` (parked bicycles).
- Foliage: compact attributes; phones get fewer different plants of a kind and no far versions of pot plants.
- Lists of `spots` are shared between furnishers: read them only after all of them have run (`grown`).
- Tests of the houses run as on a phone with `PHONE=1`.

## Pushing people aside, and the horn (`aside.js`)
- Everybody who walks, crosses or stands has an offset (`ox, oz`) on top of the nominal course: a slow bumper (≤ 2.5 m/s on contact) pushes, a fast vehicle makes them step aside, the horn (`H`, `#horn`; `aside.honk`) makes everybody within 20 m ahead run. Nobody gets hurt; they walk back afterwards. Sitting people, valets and guests indoors still block.
- A vehicle left on the pavement: `way()` looks for a free line past it (then a narrow one, at last past the street furniture), so no queue forms.
- Test: `tools/andrassy-aside.mjs`.
