# Hárman a házban – autók

A sorozat járművei a `threejs-vehicle` skillre építve (three.js, méterben, +X előre, +Y fel, +Z jobbra).

| Jármű | Hol szerepel | Hossz × szélesség × magasság | Ami egyedi rajta |
|---|---|---|---|
| **Furgon** (`furgon`) | 4. jelenet; a felhajtón áll | 5,07 × 1,92 × 2,16 m (a tetőn lévő fával 2,98 m) | „Fenyőfa házhoz” felirat, hálós fenyők, létra, szerszámosláda, feszítővas, laminált tervrajz a piros X-szel a műszerfalon, krémszínű csereajtó, rozsda, kartonnal pótolt hátsó ablak, kétszárnyú hátsó ajtó |
| **Családi autó** (`csaladi`) | 2. jelenet; síelni indulnak | 4,96 × 1,78 × 1,47 m (síboxszal 1,89 m) | síbox, két pár síléc botokkal, bőröndök, plüssmaci, koszorú a rácson, ötfős családmatrica |
| **Távirányítós autó** (`rc`) | a testvérek szobája; felderítés, megtévesztés | 43 × 24 × 21 cm (antennával 33 cm) | ragasztószalaggal rögzített kémkamera villogó LED-del, akku, zászlós antenna, külön távirányító |

A szélesség a visszapillantók nélkül értendő.

## Mappák

- `modellek/` – GLB fájlok (Blender, Unity, Unreal); az ajtók (`doorL`, `doorR`, a furgonnál `hatsoAjtoB` és `hatsoAjtoJ` is), a `hood`, `trunk` (családi, rc) és a kerekek (`wheelFL` stb.) külön mozgatható csomópontok
- `kepek/` – képek a jelenetekről
- `dist/bemutato.html` – interaktív bemutató, egyetlen fájl
- `dist/hazban-autok-kit.js` – minden egyben, `HAZBAN` globális objektum
- `src/autok.js` – a modellek forrása és az összes méret (`FURGON`, `CSALADI`, `RC`)

## Használat

```js
const { createFurgon, createCsaladi, createRc, createTaviranyito } = HAZBAN;
const f = createFurgon(); scene.add(f.root);
f.setDoor('L', 1); f.setTrunk(1); f.setHood(1);  // 0..1
f.setSteer(0.4); f.roll(0.1); f.setLights(true); // radián, méter, be/ki
f.setPlate('FNY-024'); f.setSnow(true);          // rendszám, hóréteg (furgon, családi)
f.setTree(false);                                // furgon: tetőfenyő; családi: setSkis; rc: setAntenna(hajlás)
```

Festés cseréje: `createFurgon({ colors: { ...FURGON.colors, body: 0x7a2f2f } })`.

## Újraépítés

```
THREE_DIR=/út/node_modules/three node scripts/build.mjs   # dist/ (three 0.170 + esbuild)
node scripts/export.mjs                                    # modellek/ és kepek/ (Playwright)
```
