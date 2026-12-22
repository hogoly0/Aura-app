# Working numbers – generated from `src/house/plan.js`

> Regenerate with `node tools/export-numbers.mjs`. Validator: **ALL CHECKS PASSED**.

## Global constants

| name | value | note |
|---|---|---|
| H | 2.7 m | floor to ceiling |
| T_EXT | 0.35 m | exterior walls |
| T_INT | 0.2 m | partitions |
| DOOR_H | 2.1 m | door head |
| WIN_SILL / WIN_HEAD | 0.9 / 2.2 m | standard window |
| GROUND_Y | -0.45 m | ground below finished floor |
| wall base | -0.02 m | walls start 2 cm under floor (no floor/wall seam) |
| roof slab | 0.45 m | overhang 0.25 m |
| image scale | 75 px/m, origin px (186,185) | plan X→+x east, plan Y→+z south |

## Walls (rect = [x0, z0, x1, z1])

| # | rect | thickness |
|---|---|---|
| 0 | [3.6, -0.42, 4, 0] | 0.4 |
| 1 | [10.65, -0.42, 11, 0] | 0.35 |
| 2 | [-0.12, -0.12, 0.3, 0.3] | 0.42 |
| 3 | [15.175, -0.12, 15.595, 0.3] | 0.42 |
| 4 | [4, -0.3, 10.65, 0] | 0.3 |
| 5 | [0, 0, 15.475, 0.35] | 0.35 |
| 6 | [0, 0, 0.35, 8.975] | 0.35 |
| 7 | [0, 8.625, 8.05, 8.975] | 0.35 |
| 8 | [7.7, 8, 8.05, 8.975] | 0.35 |
| 9 | [7.7, 7.825, 11.2, 8.175] | 0.35 |
| 10 | [10.85, 8, 11.2, 8.975] | 0.35 |
| 11 | [10.85, 8.625, 16.225, 8.975] | 0.35 |
| 12 | [15.875, 3.8, 16.225, 8.975] | 0.35 |
| 13 | [15.125, 3.8, 16.225, 4.15] | 0.35 |
| 14 | [15.125, 0, 15.475, 4.15] | 0.35 |
| 15 | [4.15, 0.175, 4.35, 4.15] | 0.2 |
| 16 | [0.175, 3.65, 4.35, 3.85] | 0.2 |
| 17 | [2.95, 3.65, 3.15, 6.2] | 0.2 |
| 18 | [0.175, 6, 4.35, 6.2] | 0.2 |
| 19 | [4.15, 5.1, 4.35, 8.8] | 0.2 |
| 20 | [4.15, 5.1, 7.9, 5.3] | 0.2 |
| 21 | [7.7, 5.1, 7.9, 8] | 0.2 |
| 22 | [9.25, 5.1, 11.2, 5.3] | 0.2 |
| 23 | [9.25, 5.1, 9.45, 8] | 0.2 |
| 24 | [11, 3.95, 11.2, 8] | 0.2 |
| 25 | [10.13, 3.95, 15.3, 4.15] | 0.2 |
| 26 | [12.9, 0.175, 13.1, 4.15] | 0.2 |

## Rooms (clear interior rects)

| id | name | rects | area m² | floor | wall |
|---|---|---|---|---|---|
| master | Master Bedroom | [0.35, 0.35, 4.15, 3.65] | 12.54 | #cfa77c (plank) | #efe6d8 |
| bath | Bathroom | [0.35, 3.85, 2.95, 6] | 5.59 | #d4d6d3 (tile) | #f2f2ee / tile to 1.2 m |
| hallW | Bedroom Hall | [3.15, 3.85, 4.15, 6] | 2.15 | #d9bc93 (plank) | #f1ebe1 |
| bed3 | Bedroom 3 | [0.35, 6.2, 4.15, 8.625] | 9.21 | #cfa77c (plank) | #e7eef0 |
| bed2 | Bedroom 2 | [4.35, 5.3, 7.7, 8.625] | 11.14 | #cfa77c (plank) | #efe4dc |
| living | Living + Dining | [4.35, 0.35, 10.13, 4.15] + [4.15, 4.15, 11, 5.1] | 28.47 | #dcc3a0 (plank) | #efe9df |
| kitchen | Kitchen | [10.13, 0.35, 12.9, 3.95] | 9.97 | #e6ddcc (tile) | #f5efe2 |
| hallS | Entrance Hall | [7.9, 5.1, 9.25, 7.825] | 3.68 | #d9bc93 (plank) | #f1ebe1 |
| wc | Shower Room | [9.45, 5.3, 11, 7.825] | 3.91 | #d4d6d3 (tile) | #f2f2ee / tile to 1.2 m |
| utility | Laundry | [13.1, 0.35, 15.125, 3.95] | 7.29 | #d9d3c7 (tile) | #efeee8 |
| garage | Garage | [11.2, 4.15, 15.875, 8.625] | 20.92 | #b9b2a8 (concrete) | #e4e1da |

## Openings

| id | type | wall axis | centre c | from–to | width | sill–head | hinge / swing |
|---|---|---|---|---|---|---|---|
| D-master | door | x | 3.75 | 3.25–4.05 | 0.8 | 0–2.1 | a1 / − |
| D-bath | door | z | 3.05 | 5.1–5.9 | 0.8 | 0–2.1 | a1 / − |
| D-bed3 | door | x | 6.1 | 3.25–4.05 | 0.8 | 0–2.1 | a1 / + |
| D-bed2 | door | z | 7.8 | 5.4–6.2 | 0.8 | 0–2.1 | a0 / − |
| D-wc | door | z | 9.35 | 6.075–6.825 | 0.75 | 0–2.1 | a1 / + |
| D-front | door | x | 8 | 8.125–9.025 | 0.9 | 0–2.1 | a1 / − |
| D-garage | door | z | 11.1 | 4.225–5.02 | 0.795 | 0–2.1 | a1 / + |
| D-laundry-gar | door | x | 4.05 | 13.25–14.05 | 0.8 | 0–2.1 | a0 / + |
| D-utility | door | z | 13 | 2.7–3.5 | 0.8 | 0–2.1 | a1 / + |
| S-patio | slider | x | 0.024999999999999994 | 7.9–9.95 | 2.05 | 0–2.2 | – |
| G-garage | garage | x | 8.8 | 12.05–15.05 | 3 | 0–2.3 | swing -1 |
| W-master-N | window | x | 0.175 | 1.6–3.1 | 1.5 | 0.9–2.2 | – |
| W-master-W | window | z | 0.175 | 2.56–3.02 | 0.46 | 0.9–2.2 | – |
| W-bath | window | z | 0.175 | 4.35–5.15 | 0.8 | 1.3–2 | – |
| W-bed3 | window | x | 8.8 | 0.95–2.45 | 1.5 | 0.9–2.2 | – |
| W-bed2 | window | x | 8.8 | 5–6.5 | 1.5 | 0.9–2.2 | – |
| W-dining | window | x | 0.024999999999999994 | 5.525–6.425 | 0.9 | 0.9–2.2 | – |
| W-kitchen | window | x | 0.175 | 11–12.3 | 1.3 | 1.25–2.2 | – |
| W-utility-N | window | x | 0.175 | 14.45–14.95 | 0.5 | 1.3–2 | – |
| W-utility-E | window | z | 15.3 | 2.2–2.95 | 0.75 | 0.9–2 | – |

## Props (world placement after assembly)

| id | room | type | x | z | y | rot | w×d×h | tris |
|---|---|---|---|---|---|---|---|---|
| m-bed | master | bed | 1.425 | 1.68 | 0 | 90° | 1.7×2.15×1.05 | 348 |
| m-ns1 | master | nightstand | 0.55 | 0.6 | 0 | 90° | 0.46×0.4×0.52 | 140 |
| m-ns2 | master | nightstand | 0.55 | 2.77 | 0 | 90° | 0.46×0.4×0.52 | 140 |
| m-lamp1 | master | tableLamp | 0.55 | 0.6 | 0.52 | 90° | 0.3×0.3×0.36 | 88 |
| m-lamp2 | master | tableLamp | 0.55 | 2.77 | 0.52 | 90° | 0.3×0.3×0.36 | 88 |
| m-wardrobe | master | cabinetWall | 1.75 | 3.36 | 0 | 180° | 2.8×0.58×2.7 | 432 |
| m-dresser | master | dresser | 3.925 | 1.7 | 0 | -90° | 1.5×0.45×0.82 | 200 |
| m-mirror | master | mirror | 4.135 | 1.7 | 0 | -90° | 0.9×0.03×1.95 | 24 |
| m-tall1 | master | cabinetWall | 3.925 | 0.65 | 0 | -90° | 0.6×0.45×2.7 | 206 |
| m-tall2 | master | cabinetWall | 3.925 | 2.645 | 0 | -90° | 0.38×0.45×2.7 | 150 |
| m-bridge | master | upperCabinets | 3.925 | 1.7 | 0 | -90° | 1.5×0.45×2.7 | 84 |
| m-rug | master | rug | 2.1 | 1.75 | 0 | 90° | 2.4×1.9×0.012 | 22 |
| m-light | master | ceilingLamp | 2.25 | 1.9 | 0 | 0° | 0.44×0.44×2.7 | 64 |
| b-tub | bath | bathtub | 0.75 | 4.75 | 0 | 90° | 1.75×0.8×0.67 | 234 |
| b-vanity | bath | vanity | 2.21 | 4.09 | 0 | 0° | 1.25×0.48×1.05 | 264 |
| b-mirror | bath | mirror | 2.21 | 3.865 | 0 | 0° | 1.15×0.03×1.9 | 24 |
| b-wc | bath | wallToilet | 1.68 | 5.63 | 0 | 180° | 0.9×0.74×1.15 | 210 |
| b-linen | bath | cabinetWall | 0.78 | 5.825 | 0 | 180° | 0.85×0.35×2.7 | 254 |
| b-rail | bath | towelRail | 2.91 | 4.72 | 0 | -90° | 0.5×0.08×1.4 | 116 |
| b-plant | bath | plant | 1.36 | 5.9 | 1.15 | 180° | 0.16×0.16×0.3 | 0 |
| b-mat | bath | rug | 1.9 | 4.85 | 0 | 0° | 1.1×0.6×0.012 | 22 |
| b-light | bath | ceilingLamp | 1.75 | 4.95 | 0 | 0° | 0.36×0.36×2.7 | 64 |
| hw-linen | hallW | cabinetWall | 3.26 | 4.7 | 0 | 90° | 0.5×0.22×2.7 | 206 |
| hw-light | hallW | ceilingLamp | 3.65 | 4.95 | 0 | 0° | 0.28×0.28×2.7 | 64 |
| b3-bed | bed3 | bed | 1.375 | 6.72 | 0 | 90° | 1×2.05×0.9 | 304 |
| b3-shelf | bed3 | cabinetWall | 0.52 | 7.66 | 0 | 90° | 0.8×0.34×2.7 | 246 |
| b3-desk | bed3 | builtInDesk | 1.93 | 8.35 | 0 | 180° | 3.15×0.55×0.75 | 220 |
| b3-chair | bed3 | officeChair | 1.75 | 7.62 | 0 | 180° | 0.56×0.56×1 | 298 |
| b3-lamp | bed3 | tableLamp | 2.73 | 8.35 | 0.75 | 180° | 0.3×0.3×0.38 | 88 |
| b3-plant | bed3 | plant | 0.63 | 8.35 | 0.75 | 180° | 0.28×0.28×0.45 | 0 |
| b3-wardrobe | bed3 | cabinetWall | 3.86 | 7.83 | 0 | -90° | 1.58×0.58×2.7 | 150 |
| b3-rug | bed3 | rug | 1.9 | 7.55 | 0 | 0° | 1.6×1.1×0.012 | 10 |
| b3-light | bed3 | ceilingLamp | 2.25 | 7.25 | 0 | 0° | 0.44×0.44×2.7 | 64 |
| b2-bed | bed2 | bed | 5.425 | 7.05 | 0 | 90° | 1.7×2.15×1.05 | 348 |
| b2-ns1 | bed2 | nightstand | 4.55 | 5.97 | 0 | 90° | 0.46×0.4×0.52 | 140 |
| b2-ns2 | bed2 | nightstand | 4.55 | 8.15 | 0 | 90° | 0.46×0.4×0.52 | 140 |
| b2-lamp1 | bed2 | tableLamp | 4.55 | 5.97 | 0.52 | 90° | 0.3×0.3×0.4 | 88 |
| b2-lamp2 | bed2 | tableLamp | 4.55 | 8.15 | 0.52 | 90° | 0.3×0.3×0.4 | 88 |
| b2-dresser | bed2 | dresser | 5.55 | 5.525 | 0 | 0° | 1.4×0.45×0.82 | 200 |
| b2-wardrobe | bed2 | cabinetWall | 7.41 | 7.47 | 0 | -90° | 2.3×0.58×2.7 | 382 |
| b2-tall | bed2 | cabinetWall | 6.45 | 5.525 | 0 | 0° | 0.4×0.45×2.7 | 194 |
| b2-bridge | bed2 | upperCabinets | 5.55 | 5.525 | 0 | 0° | 1.4×0.45×2.7 | 84 |
| b2-rug | bed2 | roundRug | 6.1 | 7.2 | 0 | 0° | 2×2×0.012 | 48 |
| b2-plant | bed2 | kitPlant | 4.58 | 5.53 | 0 | 0° | 0.38×0.38×0.85 | 0 |
| b2-light | bed2 | ceilingLamp | 6 | 6.95 | 0 | 0° | 0.44×0.44×2.7 | 64 |
| l-fluted | living | flutedPanel | 4.395 | 1.85 | 0 | 90° | 3×0.09×2.7 | 444 |
| l-shelf | living | builtInShelf | 4.53 | 3.75 | 0 | 90° | 0.8×0.36×2.7 | 428 |
| l-console | living | mediaConsole | 4.63 | 1.9 | 0 | 90° | 1.8×0.42×0.6 | 124 |
| l-tv | living | tv | 4.45 | 1.9 | 0 | 90° | 1.3×0.06×1.75 | 68 |
| l-sofa | living | sectional | 7 | 2.1 | 0 | -90° | 2.3×0.98×0.9 | 446 |
| l-chaise | living | chaise | 6.69 | 3.7 | 0 | -90° | 0.9×1.6×0.8 | 230 |
| l-table | living | travertineTable | 5.6 | 1.85 | 0 | 90° | 1.1×0.6×0.76 | 496 |
| l-chair | living | loungeChair | 5.45 | 3.35 | 0 | 180° | 0.72×0.82×0.8 | 360 |
| l-lamp | living | mushroomLamp | 5.3 | 0.64 | 0 | 0° | 0.36×0.36×1.5 | 264 |
| l-olive | living | oliveTree | 4.74 | 0.72 | 0 | 0° | 0.6×0.6×1.85 | 0 |
| l-rug | living | rug | 5.85 | 2.05 | 0 | 0° | 2.5×3×0.012 | 10 |
| l-rug2 | living | rug | 5.75 | 1.9 | 0 | 0° | 1.6×1.9×0.024 | 24 |
| l-light | living | paperLanterns | 5.75 | 1.95 | 0 | 90° | 0.95×0.7×2.7 | 456 |
| l-rail | living | curtainRail | 5.975 | 0.39 | 0 | 0° | 2×0.08×2.7 | 88 |
| l-curt-w | living | sheerCurtain | 5.25 | 0.395 | 0 | 0° | 0.45×0.08×2.598 | 96 |
| l-curt-e | living | sheerCurtain | 6.7 | 0.395 | 0 | 0° | 0.45×0.08×2.598 | 96 |
| l-library | living | cabinetWall | 5.25 | 4.975 | 0 | 180° | 1.7×0.25×2.7 | 448 |
| d-table | living | diningTable | 9.1 | 2.3 | 0 | 90° | 1.6×0.9×0.75 | 140 |
| d-ch-w1 | living | chair | 8.38 | 1.85 | 0 | 90° | 0.46×0.5×0.86 | 184 |
| d-ch-w2 | living | chair | 8.38 | 2.75 | 0 | 90° | 0.46×0.5×0.86 | 184 |
| d-ch-e1 | living | chair | 9.82 | 1.85 | 0 | -90° | 0.46×0.5×0.86 | 184 |
| d-ch-e2 | living | chair | 9.82 | 2.75 | 0 | -90° | 0.46×0.5×0.86 | 184 |
| d-rail | living | curtainRail | 8.75 | 0.39 | 0 | 0° | 2.7×0.08×2.7 | 88 |
| d-curt-w | living | sheerCurtain | 7.62 | 0.395 | 0 | 0° | 0.45×0.08×2.598 | 112 |
| d-pendant | living | pendant | 9.1 | 2.3 | 0 | 0° | 0.44×0.44×2.7 | 120 |
| k-fridge | kitchen | cabinetWall | 10.52 | 0.68 | 0 | 0° | 0.7×0.66×2.7 | 136 |
| k-base-n | kitchen | baseCabinets | 11.59 | 0.65 | 0 | 0° | 1.42×0.6×1.22 | 196 |
| k-base-e | kitchen | baseCabinets | 12.6 | 1.475 | 0 | -90° | 2.25×0.6×1.28 | 440 |
| k-upper-e1 | kitchen | upperCabinets | 12.725 | 0.623 | 0 | -90° | 0.545×0.35×2.7 | 36 |
| k-hood | kitchen | hood | 12.65 | 1.195 | 0 | -90° | 0.6×0.5×2.7 | 80 |
| k-upper-e2 | kitchen | upperCabinets | 12.725 | 2.046 | 0 | -90° | 1.1×0.35×2.7 | 108 |
| k-island | kitchen | island | 11.2 | 2.4 | 0 | -90° | 1.25×0.72×1.04 | 190 |
| k-pantry | kitchen | pantryWall | 11.1 | 3.8 | 0 | 180° | 1.7×0.3×2.2 | 486 |
| k-splash-n | kitchen | backsplash | 11.59 | 0.356 | 0 | 0° | 1.42×0.012×1.165 | 12 |
| k-splash-e | kitchen | backsplash | 12.894 | 1.475 | 0 | -90° | 2.2×0.012×1.425 | 12 |
| k-pendant1 | kitchen | pendant | 11.2 | 2.08 | 0 | 0° | 0.28×0.28×2.7 | 120 |
| k-pendant2 | kitchen | pendant | 11.2 | 2.72 | 0 | 0° | 0.28×0.28×2.7 | 120 |
| u-laundry | utility | cabinetWall | 13.73 | 0.67 | 0 | 0° | 1.25×0.64×2.7 | 498 |
| u-sink | utility | utilitySink | 14.74 | 0.625 | 0 | 0° | 0.6×0.55×1.05 | 102 |
| u-shelf | utility | cabinetWall | 14.925 | 1.765 | 0 | -90° | 0.72×0.4×2.7 | 246 |
| u-heater | utility | cabinetWall | 14.8 | 3.65 | 0 | 180° | 0.62×0.6×2.7 | 210 |
| u-light | utility | ceilingLamp | 14.1 | 2.15 | 0 | 0° | 0.32×0.32×2.7 | 64 |
| w-sink | wc | vanity | 9.85 | 5.51 | 0 | 0° | 0.55×0.42×1.05 | 160 |
| w-mirror | wc | mirror | 9.85 | 5.315 | 0 | 0° | 0.5×0.03×1.8 | 24 |
| w-toilet | wc | wallToilet | 10.63 | 6.53 | 0 | -90° | 0.6×0.74×1.15 | 210 |
| w-shower | wc | shower | 10.225 | 7.425 | 0 | 180° | 1.55×0.8×2 | 114 |
| w-rail | wc | towelRail | 10.34 | 5.34 | 0 | 0° | 0.4×0.08×1.4 | 116 |
| w-tall | wc | cabinetWall | 10.785 | 5.425 | 0 | 0° | 0.42×0.25×2.7 | 206 |
| w-light | wc | ceilingLamp | 10.2 | 6.5 | 0 | 0° | 0.28×0.28×2.7 | 64 |
| h-console | hallS | console | 8.01 | 6.65 | 0 | 90° | 0.6×0.22×1.01 | 192 |
| h-mirror | hallS | mirror | 7.915 | 6.65 | 0 | 90° | 0.6×0.03×1.9 | 24 |
| h-coats | hallS | cabinetWall | 9.07 | 5.58 | 0 | -90° | 0.75×0.36×2.7 | 270 |
| h-runner | hallS | rug | 8.575 | 6.2 | 0 | 0° | 0.8×1.6×0.012 | 22 |
| h-light | hallS | ceilingLamp | 8.575 | 6.45 | 0 | 0° | 0.3×0.3×2.7 | 64 |
| gar-bench | garage | workbench | 15.575 | 5.2 | 0 | -90° | 1.6×0.6×1.02 | 184 |
| gar-peg | garage | pegboard | 15.845 | 5.2 | 0 | -90° | 1.4×0.06×1.85 | 84 |
| gar-shelf | garage | cabinetWall | 11.425 | 6.3 | 0 | 90° | 2.3×0.45×2.7 | 330 |
| gar-upper | garage | upperCabinets | 15.7 | 5.2 | 0 | -90° | 1.6×0.35×2.7 | 108 |
| gar-bins | garage | bins | 11.5 | 7.95 | 0 | 90° | 0.6×0.6×1.1 | 98 |
| gar-bike | garage | bicycle | 15.45 | 7.2 | 0 | -95° | 1.78×0.54×1.08 | 446 |
| gar-light1 | garage | ceilingLamp | 13.5 | 5.4 | 0 | 0° | 0.4×0.4×2.7 | 64 |
| x-tree3 | outside | tree | -7.3 | 12.4 | -0.45 | 0° | 3.6×3.6×5.4 | 0 |
| x-tree4 | outside | tree | 20.4 | 12.6 | -0.45 | 0° | 3.2×3.2×4.8 | 0 |
| x-wlamp1 | outside | wallLamp | 7.875 | 9.035 | 0 | 0° | 0.14×0.12×2.2 | 24 |
| x-wlamp2 | outside | wallLamp | 11.025 | 9.035 | 0 | 0° | 0.14×0.12×2.2 | 24 |
| g-dtable | outside | patioTable | 6 | -2 | -0.15 | 0° | 1.9×0.95×0.74 | 108 |
| g-dch-n0 | outside | patioChair | 5.4 | -2.76 | -0.15 | 0° | 0.5×0.52×0.85 | 184 |
| g-dch-s0 | outside | patioChair | 5.4 | -1.24 | -0.15 | 180° | 0.5×0.52×0.85 | 184 |
| g-dch-n1 | outside | patioChair | 6 | -2.76 | -0.15 | 0° | 0.5×0.52×0.85 | 184 |
| g-dch-s1 | outside | patioChair | 6 | -1.24 | -0.15 | 180° | 0.5×0.52×0.85 | 184 |
| g-dch-n2 | outside | patioChair | 6.6 | -2.76 | -0.15 | 0° | 0.5×0.52×0.85 | 184 |
| g-dch-s2 | outside | patioChair | 6.6 | -1.24 | -0.15 | 180° | 0.5×0.52×0.85 | 184 |
| g-top1 | outside | topiary | 4.25 | -0.75 | -0.15 | 0° | 0.56×0.56×1.15 | 88 |
| g-top2 | outside | topiary | 11.3 | -0.75 | -0.15 | 0° | 0.56×0.56×1.15 | 88 |
| g-top3 | outside | topiary | 3.95 | -3.45 | -0.15 | 0° | 0.56×0.56×0.95 | 88 |
| g-top4 | outside | topiary | 11.25 | -3.45 | -0.15 | 0° | 0.56×0.56×0.95 | 88 |
| g-loung-a | outside | lounger | 11.2 | -11.75 | -0.4 | -90° | 0.7×2×1 | 200 |
| g-loung-b | outside | lounger | 11.2 | -10.25 | -0.4 | -90° | 0.7×2×1 | 200 |
| g-loung-c | outside | lounger | 11.2 | -8.35 | -0.4 | -90° | 0.7×2×1 | 200 |
| g-loung-d | outside | lounger | 11.2 | -6.85 | -0.4 | -90° | 0.7×2×1 | 200 |
| g-umb1-pole | outside | umbrellaPole | 12.55 | -11 | -0.4 | 0° | 0.46×0.46×2.05 | 48 |
| g-umb1 | outside | umbrellaCanopy | 12.55 | -11 | -0.4 | 0° | 2.3×2.3×2.67 | 112 |
| g-umb2-pole | outside | umbrellaPole | 12.55 | -7.6 | -0.4 | 0° | 0.46×0.46×2.05 | 48 |
| g-umb2 | outside | umbrellaCanopy | 12.55 | -7.6 | -0.4 | 0° | 2.3×2.3×2.67 | 112 |
| g-pot-deck | outside | plant | 12.6 | -11.85 | -0.4 | 0° | 0.52×0.52×0.8 | 0 |
| g-perg-post0 | outside | pergolaPost | -8.05 | -1.45 | -0.4 | 0° | 0.18×0.18×2.45 | 22 |
| g-perg-post1 | outside | pergolaPost | -3.15 | -1.45 | -0.4 | 0° | 0.18×0.18×2.45 | 22 |
| g-perg-post2 | outside | pergolaPost | -8.05 | -5.35 | -0.4 | 0° | 0.18×0.18×2.45 | 22 |
| g-perg-post3 | outside | pergolaPost | -3.15 | -5.35 | -0.4 | 0° | 0.18×0.18×2.45 | 22 |
| g-pergola | outside | pergolaRoof | -5.6 | -3.4 | -0.4 | 0° | 5.2×4.2×2.95 | 460 |
| g-kitchen | outside | outdoorKitchen | -5.6 | -1.96 | -0.4 | 180° | 3×0.75×1.25 | 438 |
| g-top5 | outside | topiary | -2.95 | -6 | -0.4 | 0° | 0.56×0.56×1.15 | 88 |
| g-sofa | outside | outdoorSofa | -7.75 | -7.6 | -0.4 | 90° | 2.2×0.85×0.78 | 332 |
| g-ctable | outside | outdoorTable | -5.6 | -7.6 | -0.4 | 90° | 1.1×0.6×0.4 | 96 |
| g-ctable-plant | outside | plant | -5.6 | -7.9 | 0 | 90° | 0.24×0.24×0.32 | 0 |
| g-arm1 | outside | outdoorArmchair | -3.6 | -7.6 | -0.4 | -90° | 0.85×0.85×0.78 | 132 |
| g-sofa2 | outside | outdoorSofa | -5.6 | -9.25 | -0.4 | 0° | 1.6×0.85×0.78 | 244 |
| g-splant1 | outside | stonePlanter | -3.3 | -9.45 | -0.4 | 0° | 1×0.5×0.9 | 66 |
| g-splant2 | outside | stonePlanter | -7.95 | -9.45 | -0.4 | 0° | 1×0.5×0.9 | 66 |
| p-hedge-n | outside | hedge | 6.1 | -14.6 | -0.45 | 0° | 33.3×0.7×1.3 | 10 |
| p-hedge-w | outside | hedge | -10.2 | 0.18 | -0.45 | 90° | 28.84×0.7×1.3 | 10 |
| p-hedge-e | outside | hedge | 22.4 | 0.18 | -0.45 | 90° | 28.84×0.7×1.3 | 10 |
| p-hedge-sw | outside | hedge | -1.035 | 14.9 | -0.45 | 0° | 19.03×0.6×1.1 | 10 |
| p-hedge-se | outside | hedge | 19.05 | 14.9 | -0.45 | 0° | 7.4×0.6×1.1 | 10 |
| p-fence-w0 | outside | bambooFence | -10.75 | -14.112 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-e0 | outside | bambooFence | 22.95 | -14.112 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-w1 | outside | bambooFence | -10.75 | -12.336 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-e1 | outside | bambooFence | 22.95 | -12.336 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-w2 | outside | bambooFence | -10.75 | -10.56 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-e2 | outside | bambooFence | 22.95 | -10.56 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-w3 | outside | bambooFence | -10.75 | -8.784 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-e3 | outside | bambooFence | 22.95 | -8.784 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-w4 | outside | bambooFence | -10.75 | -7.008 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-e4 | outside | bambooFence | 22.95 | -7.008 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-w5 | outside | bambooFence | -10.75 | -5.232 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-e5 | outside | bambooFence | 22.95 | -5.232 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-w6 | outside | bambooFence | -10.75 | -3.456 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-e6 | outside | bambooFence | 22.95 | -3.456 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-w7 | outside | bambooFence | -10.75 | -1.68 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-e7 | outside | bambooFence | 22.95 | -1.68 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-w8 | outside | bambooFence | -10.75 | 0.096 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-e8 | outside | bambooFence | 22.95 | 0.096 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-w9 | outside | bambooFence | -10.75 | 1.872 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-e9 | outside | bambooFence | 22.95 | 1.872 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-w10 | outside | bambooFence | -10.75 | 3.648 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-e10 | outside | bambooFence | 22.95 | 3.648 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-w11 | outside | bambooFence | -10.75 | 5.424 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-e11 | outside | bambooFence | 22.95 | 5.424 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-w12 | outside | bambooFence | -10.75 | 7.2 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-e12 | outside | bambooFence | 22.95 | 7.2 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-w13 | outside | bambooFence | -10.75 | 8.976 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-e13 | outside | bambooFence | 22.95 | 8.976 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-w14 | outside | bambooFence | -10.75 | 10.752 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-e14 | outside | bambooFence | 22.95 | 10.752 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-w15 | outside | bambooFence | -10.75 | 12.528 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-e15 | outside | bambooFence | 22.95 | 12.528 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-w16 | outside | bambooFence | -10.75 | 14.304 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-e16 | outside | bambooFence | 22.95 | 14.304 | -0.45 | 90° | 1.776×0.14×1.8 | 458 |
| p-fence-n0 | outside | bambooFence | -9.63 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-fence-n1 | outside | bambooFence | -7.78 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-fence-n2 | outside | bambooFence | -5.93 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-fence-n3 | outside | bambooFence | -4.08 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-fence-n4 | outside | bambooFence | -2.23 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-fence-n5 | outside | bambooFence | -0.38 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-fence-n6 | outside | bambooFence | 1.47 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-fence-n7 | outside | bambooFence | 3.32 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-fence-n8 | outside | bambooFence | 5.17 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-fence-n9 | outside | bambooFence | 7.02 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-fence-n10 | outside | bambooFence | 8.87 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-fence-n11 | outside | bambooFence | 10.72 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-fence-n12 | outside | bambooFence | 12.57 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-fence-n13 | outside | bambooFence | 14.42 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-fence-n14 | outside | bambooFence | 16.27 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-fence-n15 | outside | bambooFence | 18.12 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-fence-n16 | outside | bambooFence | 19.97 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-fence-n17 | outside | bambooFence | 21.82 | -15.1 | -0.45 | 0° | 1.85×0.14×1.8 | 478 |
| p-gatepost0 | outside | gatePost | 8.575 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-gatepost1 | outside | gatePost | 10.325 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-gatepost2 | outside | gatePost | 11.86 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-gatepost3 | outside | gatePost | 15.24 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-gatepanel | outside | slatFence | 11.092 | 15.3 | -0.45 | 0° | 1.36×0.35×1.5 | 228 |
| p-street0-0 | outside | slatFence | -9.784 | 15.3 | -0.45 | 0° | 1.757×0.05×1.5 | 192 |
| p-street0-1 | outside | slatFence | -7.851 | 15.3 | -0.45 | 0° | 1.757×0.05×1.5 | 192 |
| p-street0-2 | outside | slatFence | -5.919 | 15.3 | -0.45 | 0° | 1.757×0.05×1.5 | 192 |
| p-street0-3 | outside | slatFence | -3.986 | 15.3 | -0.45 | 0° | 1.757×0.05×1.5 | 192 |
| p-street0-4 | outside | slatFence | -2.054 | 15.3 | -0.45 | 0° | 1.757×0.05×1.5 | 192 |
| p-street0-5 | outside | slatFence | -0.121 | 15.3 | -0.45 | 0° | 1.757×0.05×1.5 | 192 |
| p-street0-6 | outside | slatFence | 1.811 | 15.3 | -0.45 | 0° | 1.757×0.05×1.5 | 192 |
| p-street0-7 | outside | slatFence | 3.744 | 15.3 | -0.45 | 0° | 1.757×0.05×1.5 | 192 |
| p-street0-8 | outside | slatFence | 5.676 | 15.3 | -0.45 | 0° | 1.757×0.05×1.5 | 192 |
| p-street0-9 | outside | slatFence | 7.609 | 15.3 | -0.45 | 0° | 1.757×0.05×1.5 | 192 |
| p-streetpost0-0 | outside | gatePost | -10.75 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-streetpost0-1 | outside | gatePost | -8.818 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-streetpost0-2 | outside | gatePost | -6.885 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-streetpost0-3 | outside | gatePost | -4.953 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-streetpost0-4 | outside | gatePost | -3.02 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-streetpost0-5 | outside | gatePost | -1.088 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-streetpost0-6 | outside | gatePost | 0.845 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-streetpost0-7 | outside | gatePost | 2.777 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-streetpost0-8 | outside | gatePost | 4.71 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-streetpost0-9 | outside | gatePost | 6.642 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-street1-0 | outside | slatFence | 16.204 | 15.3 | -0.45 | 0° | 1.752×0.05×1.5 | 192 |
| p-street1-1 | outside | slatFence | 18.131 | 15.3 | -0.45 | 0° | 1.752×0.05×1.5 | 192 |
| p-street1-2 | outside | slatFence | 20.059 | 15.3 | -0.45 | 0° | 1.752×0.05×1.5 | 192 |
| p-street1-3 | outside | slatFence | 21.986 | 15.3 | -0.45 | 0° | 1.752×0.05×1.5 | 192 |
| p-streetpost1-0 | outside | gatePost | 17.168 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-streetpost1-1 | outside | gatePost | 19.095 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-streetpost1-2 | outside | gatePost | 21.023 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-streetpost1-3 | outside | gatePost | 22.95 | 15.3 | -0.45 | 0° | 0.17×0.17×1.6 | 34 |
| p-tree-gate | outside | tree | 11.07 | 13.9 | -0.45 | 0° | 1.9×1.9×4.2 | 0 |
| s-tree0 | outside | tree | -48.6 | 18.2 | -0.45 | 0° | 2.3×2.3×4.4 | 0 |
| s-tree1 | outside | tree | -42 | 18.2 | -0.45 | 97° | 2.3×2.3×4.4 | 0 |
| s-tree2 | outside | tree | -35.4 | 18.2 | -0.45 | 195° | 2.3×2.3×4.4 | 0 |
| s-tree3 | outside | tree | -28.8 | 18.2 | -0.45 | 292° | 2.3×2.3×4.4 | 0 |
| s-tree4 | outside | tree | -22.2 | 18.2 | -0.45 | 390° | 2.3×2.3×4.4 | 0 |
| s-tree5 | outside | tree | -15.6 | 18.2 | -0.45 | 487° | 2.3×2.3×4.4 | 0 |
| s-tree6 | outside | tree | -9 | 18.2 | -0.45 | 584° | 2.3×2.3×4.4 | 0 |
| s-tree7 | outside | tree | -2.4 | 18.2 | -0.45 | 682° | 2.3×2.3×4.4 | 0 |
| s-tree8 | outside | tree | 4.2 | 18.2 | -0.45 | 779° | 2.3×2.3×4.4 | 0 |
| s-tree9 | outside | tree | 17.6 | 18.2 | -0.45 | 877° | 2.3×2.3×4.4 | 0 |
| s-tree10 | outside | tree | 24.2 | 18.2 | -0.45 | 974° | 2.3×2.3×4.4 | 0 |
| s-tree11 | outside | tree | 30.8 | 18.2 | -0.45 | 1071° | 2.3×2.3×4.4 | 0 |
| s-tree12 | outside | tree | 37.4 | 18.2 | -0.45 | 1169° | 2.3×2.3×4.4 | 0 |
| s-tree13 | outside | tree | 44 | 18.2 | -0.45 | 1266° | 2.3×2.3×4.4 | 0 |
| s-tree14 | outside | tree | 50.6 | 18.2 | -0.45 | 1364° | 2.3×2.3×4.4 | 0 |
| s-tree15 | outside | tree | 57.2 | 18.2 | -0.45 | 1461° | 2.3×2.3×4.4 | 0 |
| s-tree16 | outside | tree | -47 | 26 | -0.45 | 1558° | 2.3×2.3×4.4 | 0 |
| s-tree17 | outside | tree | -40 | 26 | -0.45 | 1656° | 2.3×2.3×4.4 | 0 |
| s-tree18 | outside | tree | -33 | 26 | -0.45 | 1753° | 2.3×2.3×4.4 | 0 |
| s-tree19 | outside | tree | -26 | 26 | -0.45 | 1851° | 2.3×2.3×4.4 | 0 |
| s-tree20 | outside | tree | -19 | 26 | -0.45 | 1948° | 2.3×2.3×4.4 | 0 |
| s-tree21 | outside | tree | -12 | 26 | -0.45 | 2045° | 2.3×2.3×4.4 | 0 |
| s-tree22 | outside | tree | -5 | 26 | -0.45 | 2143° | 2.3×2.3×4.4 | 0 |
| s-tree23 | outside | tree | 2 | 26 | -0.45 | 2240° | 2.3×2.3×4.4 | 0 |
| s-tree24 | outside | tree | 9 | 26 | -0.45 | 2338° | 2.3×2.3×4.4 | 0 |
| s-tree25 | outside | tree | 16 | 26 | -0.45 | 2435° | 2.3×2.3×4.4 | 0 |
| s-tree26 | outside | tree | 23 | 26 | -0.45 | 2532° | 2.3×2.3×4.4 | 0 |
| s-tree27 | outside | tree | 30 | 26 | -0.45 | 2630° | 2.3×2.3×4.4 | 0 |
| s-tree28 | outside | tree | 37 | 26 | -0.45 | 2727° | 2.3×2.3×4.4 | 0 |
| s-tree29 | outside | tree | 44 | 26 | -0.45 | 2825° | 2.3×2.3×4.4 | 0 |
| s-tree30 | outside | tree | 51 | 26 | -0.45 | 2922° | 2.3×2.3×4.4 | 0 |
| s-tree31 | outside | tree | 58 | 26 | -0.45 | 3019° | 2.3×2.3×4.4 | 0 |
| p-tree-ne | outside | tree | 17.2 | -12.5 | -0.45 | 0° | 3.2×3.2×5 | 0 |
| p-tree-e | outside | tree | 20.9 | -2.4 | -0.45 | 0° | 3.4×3.4×5.2 | 0 |
| p-tree-nw | outside | tree | -8.4 | -12.5 | -0.45 | 0° | 3.2×3.2×5 | 0 |
| p-tree-w | outside | tree | -9.15 | -2.3 | -0.45 | 0° | 3.2×3.2×5.2 | 0 |
| p-maple-n | outside | kitPlant | -3.6 | -13.2 | -0.45 | 0° | 2.4×2.4×3 | 0 |
| p-screen0 | outside | kitPlant | -7.2 | -0.68 | -0.45 | 0° | 0.9×0.9×2.6 | 0 |
| p-screen1 | outside | kitPlant | -5.6 | -0.68 | -0.45 | 0° | 0.9×0.9×2.6 | 0 |
| p-screen2 | outside | kitPlant | -4 | -0.68 | -0.45 | 0° | 0.9×0.9×2.6 | 0 |
| g-lemon | outside | kitPlant | 10.4 | -0.72 | -0.15 | 0° | 0.76×0.76×1.5 | 0 |
| zw-pine | outside | kitPlant | -5.1 | 2.3 | -0.45 | 23° | 2.6×2.6×3.3 | 0 |
| zw-maple | outside | kitPlant | -5 | 7.6 | -0.45 | 0° | 2.4×2.4×2.8 | 0 |
| zw-lantern | outside | stoneLantern | -4.95 | 4.6 | -0.45 | 90° | 0.62×0.62×1.15 | 218 |
| zw-rock1 | outside | kitPlant | -5.6 | 5.6 | -0.45 | 0° | 1.1×1.1×0.7 | 0 |
| zw-rock2 | outside | kitPlant | -4.75 | 6.15 | -0.45 | 0° | 0.6×0.6×0.35 | 0 |
| zw-rock3 | outside | kitPlant | -1.5 | 6 | -0.45 | 0° | 0.6×0.6×0.3 | 0 |
| zw-tsukubai | outside | tsukubai | -1.3 | 5.2 | -0.45 | -90° | 1×1×0.95 | 228 |
| zw-ball0 | outside | kitPlant | -4.4 | 1.45 | -0.45 | 0° | 0.8×0.8×0.6 | 0 |
| zw-ball1 | outside | kitPlant | -4.6 | 2.9 | -0.45 | 0° | 0.7×0.7×0.525 | 0 |
| zw-ball2 | outside | kitPlant | -4.4 | 8.9 | -0.45 | 0° | 0.8×0.8×0.6 | 0 |
| zw-bamboo0 | outside | kitPlant | -8.7 | 2 | -0.45 | 0° | 1.1×1.1×3.4 | 0 |
| zw-bamboo1 | outside | kitPlant | -8.9 | 3.7 | -0.45 | 0° | 1.1×1.1×3 | 0 |
| zw-bamboo2 | outside | kitPlant | -8.6 | 5.6 | -0.45 | 0° | 1.1×1.1×3.5 | 0 |
| zw-bamboo3 | outside | kitPlant | -8.9 | 8.9 | -0.45 | 0° | 1.1×1.1×3.2 | 0 |
| ze-bamboo0 | outside | kitPlant | 21.35 | 3 | -0.45 | 0° | 1.1×1.1×3.2 | 0 |
| ze-bamboo1 | outside | kitPlant | 21.4 | 4.7 | -0.45 | 0° | 1.1×1.1×3.5 | 0 |
| ze-bamboo2 | outside | kitPlant | 21.3 | 8.6 | -0.45 | 0° | 1.1×1.1×3.2 | 0 |
| ze-pine | outside | kitPlant | 19.6 | 6.4 | -0.45 | -34° | 2.6×2.6×3.4 | 0 |
| ze-maple | outside | kitPlant | 20 | 1 | -0.45 | 0° | 2.2×2.2×2.6 | 0 |
| ze-lantern | outside | stoneLantern | 20.15 | 4.4 | -0.45 | -90° | 0.62×0.62×1.15 | 218 |
| ze-rock1 | outside | kitPlant | 20.12 | 5.6 | -0.45 | 0° | 0.9×0.9×0.6 | 0 |
| ze-rock2 | outside | kitPlant | 16.6 | 1.6 | -0.45 | 0° | 0.7×0.7×0.4 | 0 |
| ze-rock3 | outside | kitPlant | 16.65 | 8.4 | -0.45 | 0° | 0.5×0.5×0.28 | 0 |
| ze-ball0 | outside | kitPlant | 16.4 | 0.4 | -0.45 | 0° | 0.8×0.8×0.6 | 0 |
| ze-ball1 | outside | kitPlant | 19.8 | 9.4 | -0.45 | 0° | 0.8×0.8×0.6 | 0 |

## Site works

| id | rect | top |
|---|---|---|
| terrace | [3.6, -3.8, 11.6, 0] | -0.15 |
| terrace-step-w | [3.3, -3, 3.6, -1.2] | -0.3 |
| terrace-step-e | [11.6, -3, 11.9, -1.2] | -0.3 |
| terrace-step | [7.4, -4.1, 9.8, -3.8] | -0.3 |
| lounge-patio | [-8.5, -9.9, -2.6, -1.2] | -0.4 |
| link-pool | [7.4, -6.08, 9.8, -4.1] | -0.4 |
| link-lounge | [-2.6, -9.1, -0.32, -7.3] | -0.4 |
| step1 | [8.2, 8.975, 10.7, 9.275] | -0.15 |
| step2 | [8.2, 9.275, 10.7, 9.575] | -0.3 |
| path | [8.7, 9.575, 10.2, 15.6] | -0.4 |
| drive-top | [11.95, 8.975, 15.15, 9.3] | 0 |
| drive-ramp | [11.95, 9.3, 15.15, 12.6] | -0.4 |
| drive | [11.95, 12.6, 15.15, 15.6] | -0.4 |
| pav-edge1 | [-70, 15.6, 86, 15.66] | -0.394 |
| pavement | [-70, 15.66, 86, 17.14] | -0.4 |
| pav-edge2 | [-70, 17.14, 86, 17.2] | -0.394 |
| apron | [11.65, 17.2, 15.45, 19.2] | -0.4 |
| kerb | [-70, 19.2, 86, 19.35] | -0.365 |
| road | [-70, 19.35, 86, 24.85] | -0.44 |
| kerb2 | [-70, 24.85, 86, 25] | -0.365 |
| pavement2 | [-70, 27, 86, 28.5] | -0.4 |

## Pool

| water rect | deck rect | deck top | depth | water below coping |
|---|---|---|---|---|
| [0.6, -11, 8.6, -7] | [-0.32, -12.52, 13.12, -6.08] | -0.4 | 1.45 | 0.14 |

## Validator stats

```json
{
 "maxPropTris": 498,
 "propTris": {
  "bed": 348,
  "nightstand": 140,
  "tableLamp": 88,
  "cabinetWall": 498,
  "dresser": 200,
  "mirror": 24,
  "upperCabinets": 108,
  "rug": 24,
  "ceilingLamp": 64,
  "bathtub": 234,
  "vanity": 264,
  "wallToilet": 210,
  "towelRail": 116,
  "plant": 0,
  "builtInDesk": 220,
  "officeChair": 298,
  "roundRug": 48,
  "kitPlant": 0,
  "flutedPanel": 444,
  "builtInShelf": 428,
  "mediaConsole": 124,
  "tv": 68,
  "sectional": 446,
  "chaise": 230,
  "travertineTable": 496,
  "loungeChair": 360,
  "mushroomLamp": 264,
  "oliveTree": 0,
  "paperLanterns": 456,
  "curtainRail": 88,
  "sheerCurtain": 112,
  "diningTable": 140,
  "chair": 184,
  "pendant": 120,
  "baseCabinets": 440,
  "hood": 80,
  "island": 190,
  "pantryWall": 486,
  "backsplash": 12,
  "utilitySink": 102,
  "shower": 114,
  "console": 192,
  "workbench": 184,
  "pegboard": 84,
  "bins": 98,
  "bicycle": 446,
  "tree": 0,
  "wallLamp": 24,
  "patioTable": 108,
  "patioChair": 184,
  "topiary": 88,
  "lounger": 200,
  "umbrellaPole": 48,
  "umbrellaCanopy": 112,
  "pergolaPost": 22,
  "pergolaRoof": 460,
  "outdoorKitchen": 438,
  "outdoorSofa": 332,
  "outdoorTable": 96,
  "outdoorArmchair": 132,
  "stonePlanter": 66,
  "hedge": 10,
  "bambooFence": 478,
  "gatePost": 34,
  "slatFence": 228,
  "stoneLantern": 218,
  "tsukubai": 228
 },
 "garageLevel": [
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0
 ],
 "reach": {
  "master": {
   "freeCells": 993,
   "reachable": 993
  },
  "bath": {
   "freeCells": 418,
   "reachable": 418
  },
  "hallW": {
   "freeCells": 478,
   "reachable": 478
  },
  "bed3": {
   "freeCells": 683,
   "reachable": 627
  },
  "bed2": {
   "freeCells": 632,
   "reachable": 632
  },
  "living": {
   "freeCells": 3967,
   "reachable": 3955
  },
  "kitchen": {
   "freeCells": 1142,
   "reachable": 1142
  },
  "hallS": {
   "freeCells": 794,
   "reachable": 794
  },
  "wc": {
   "freeCells": 223,
   "reachable": 223
  },
  "utility": {
   "freeCells": 1384,
   "reachable": 1384
  },
  "garage": {
   "freeCells": 5506,
   "reachable": 5506
  }
 },
 "zfight": {
  "triangles": 86127,
  "candidatePairs": 48402,
  "conflicts": 0
 }
}
```

## Standards used (hand-written – reuse for every house)

### Architecture
| item | value |
|---|---|
| ceiling height | 2.7 m (2.4 min) |
| exterior wall | 0.30–0.40 m (0.35 here) |
| partition | 0.10–0.20 m (0.20 here – reads "real", not paper) |
| interior door | 0.80 × 2.10 m clear (0.75 for WC), leaf 40 mm, gap 7 mm |
| entrance door | 0.90 × 2.10 m |
| garage door | 2.4–3.0 × 2.1–2.3 m (tilt-up panel) |
| patio slider | 2.0 × 2.2 m, two leaves on tracks ±45 mm |
| window | sill 0.9 m, head 2.2 m; bath/utility/kitchen sill 1.25–1.3 m |
| plinth band | 0.12 m dark band on exterior |
| skirting | 0.08 m painted band on room-facing faces |
| wainscot tile | 1.2 m in wet rooms |
| casing | 0.07 m wide → opening needs ≥0.07 m jamb to the next perpendicular wall |

### Furniture (w × d × h, m)
| prop | size | clearance in front |
|---|---|---|
| double bed | 1.6–1.8 × 2.1 × headboard 1.05 | 0.6 on access sides |
| single bed | 1.0 × 2.05 × 0.9 | 0.6 |
| nightstand | 0.46 × 0.40 × 0.52 | – |
| wardrobe | 1.0–2.0 × 0.58–0.6 × 2.0–2.2 | 0.6 |
| dresser | 1.4 × 0.45 × 0.82 | 0.4 |
| sofa (3 seat) | 2.2 × 0.95 × 0.82 | 0.3 (+ coffee table 0.4–0.45 away) |
| armchair | 0.85 × 0.85 × 0.8 | 0.3 |
| dining table (4) | 1.6 × 0.9 × 0.75 | chairs pulled out 0.7 |
| dining chair | 0.46 × 0.5 × 0.86, seat 0.47 | – |
| kitchen base | d 0.6 × h 0.92, toe kick 0.1 | 0.9–1.2 working aisle |
| wall cabinets | d 0.35, 1.45–2.2 | – |
| fridge | 0.7 × 0.68 × 1.85 | 0.7 |
| island | 1.4 × 0.7 × 0.92 | ≥0.9 all round |
| bathtub | 1.55 × 0.75 × 0.55 | 0.4 |
| toilet | 0.4 × 0.7 × 0.8 | 0.5 |
| vanity | 0.55–0.7 × 0.42–0.46 × 0.85 | 0.5 |
| shower tray | ≥0.8 × 0.8, glass 2.0 | 0.5 |
| washer/dryer | 0.6 × 0.6 × 0.85 | 0.6 |
| TV | 1.3 × 0.75, bottom edge 0.9–0.95 | viewing 2–3 m |

### Garden (outdoor)
| item | value |
|---|---|
| terrace | 2 steps below floor (top −0.15), paving, ≥ 3.5 m deep for a 6-seat table |
| lawn | −0.45 (plinth shows 0.45 m) |
| pool | 8 × 4 m water, 1.45 m deep, water 0.14 below coping, 0.35 m coping, 3 entry steps 0.42 run, ladder 0.5 wide |
| pool deck / lounge patio | top −0.40; ≥ 1.2 m beside the water, ≥ 3 m on the lounger side |
| lounger | 0.7 × 2.0, back raised ~55°, pairs with a parasol between (pole Ø0.46, canopy Ø2.3 at 2.05 m) |
| pergola | posts 0.15 sq, beams at 2.45 m, rafters every ~0.56 m, string lights sagging 0.16 m |
| outdoor kitchen | 3.0 × 0.75 × 0.9 worktop: stone log niche + grill + sink cabinet |
| outdoor lounge | sofa 2.2 + 2 armchairs around a 1.1 × 0.6 table, raised stone planters 0.45 high |
| hedge | 0.7 deep × 1.3 high around the plot; 0.85 high on the street side |
| gates | walk 1.57 m single leaf, drive 3.2 m double leaf, top at 1.5, 6 cm above the lawn, posts 0.12 sq × 1.6; slats 9 cm + 1.8 cm gaps; swing into the plot |
| perimeter bed | 1.8–4 m deep inside the hedge, plants every ~1.1 × spacing, same pavers and mulch as the house beds |
| street | setts pavement 1.5 m (top −0.40), edging 6 cm (−0.394), verge 2 m, kerb 15 cm (−0.365), road 5.5 m (−0.44), then mirrored |
| drive | level with the garage floor (0) for 0.33 m, ramp ≤ 12 %, flat ≥ 2 m inside the gate for the leaves |
| street fence | slat panels 1.5 h between posts every ~1.93 m, 0.6 m hedge 0.4 m behind the fence line |
| trees | collision = trunk only (`footprint`), canopy starts > 2 m |
| zen path | 1.5 m raked white gravel (top lawn +2.5 cm), rake lines every 0.25 m, cobbles Ø~0.13 every 0.125 m, stepping slabs ~0.55 × 0.4 every 0.58 m (top +5.5 cm) |
| side-garden props | stone lantern 1.15 h, tsukubai basin Ø0.62 + bamboo spout 0.9, bamboo fence 1.8 × 1.8 panels (culms Ø~4.5 cm), niwaki pine 3.3 h, maple 2.8 h |
| house beds | curved, edged with 20×10×7 cm pavers (4 cm proud), mulch at +2 cm with bark; shrubs r .42 h .95 at the wall, mid r .3 h .6, edge drifts r .17 h .3 |
| windows (outside) | frame 6.5 cm in a 10 cm reveal, sash 4.5 cm, stone sill 5.7 cm thick, 4 cm past the facade and into each jamb |
| validator relations | `on` (sits on), `supports` (posts/poles carrying a roof/canopy) – the only allowed overlaps |

### Low-poly budget (per prop ≤ 500 tris)
* silhouette first – chamfered box (44 tris) only where an edge is seen (cushions, tops, headboards); hidden carcasses are plain boxes (12 tris; 10 after floor-face removal).
* cylinders: 6 sides for legs/handles/rods, 8 for pots/lamps/bowls, 12 max for big round tops, 16 for round rugs only.
* detail = **PBR textures**, not triangles: each vertex carries a `surf` id; the shader samples texture arrays
  (layer = surf id) **triplanar in object space**, so no UVs are needed and textures stay glued to rotated props.
* faces lying on the floor (normal −y at y≈0) are deleted automatically.
* one merged mesh per prop per material layer (solid / glow / glass) → ~140 draw calls for a whole furnished house.

### PBR texture set (`textures/`, made by `node tools/make-textures.mjs`, seamless, 512 px, CC0; 18 layers (16 setts 1.2 m, 17 asphalt 2 m): plain, wood, fabric, plank, tile, plaster, concrete, grass, metal, paving, travertine, bouclé, paper, leather, jute, chrome)
| id | surface | one tile = | look | roughness | metal |
|---|---|---|---|---|---|
| 0 | plain | – | palette colour only | 0.8 | 0 |
| 1 | wood | 1.0 m | linear grain + fine pores | 0.5–0.65 | 0 |
| 2 | fabric | 0.5 m | 3.9 mm over/under weave, mottling | 0.92 | 0 |
| 3 | plank | 2.4 m | 0.16 × 1.2 m boards, random stagger, 3.5 mm bevel joints, per-board tone | 0.5–0.6 (0.62 in joints) | 0 |
| 4 | tile | 1.2 m | 0.3 m tiles, 3 mm grout, bevel | 0.22 (grout 0.9) | 0 |
| 5 | plaster | 2.0 m | very soft bumps | 0.9 | 0 |
| 6 | concrete | 2.0 m | mottling + pores | 0.82–0.9 | 0 |
| 7 | grass | 5.0 m | blades + patches | 0.96 | 0 |
| 8 | metal | 1.0 m | brushed along u | 0.3–0.4 | 0.85 |
| 9 | paving | 1.8 m | 0.6 m slabs, 4 mm joints | 0.78 | 0 |

Maps: `albedo.png` (grey modulator, 0.5 = palette colour unchanged → colours stay data-driven), `normal.png`
(tangent space from a Sobel'd height field, strength per layer), `orm.png` (R AO, G roughness, B metalness).
Keep noise frequencies ≤ 1/2 of the texture resolution (no aliasing stripes) and big variations large or the tiling shows.

### Japandi living set (sizes, m)
fluted wall 3.0 × 0.09 × 2.7, reed pitch 6 cm, 3.3 cm deep, valance 9 cm · built-in shelf 0.8 × 0.36 × 2.7, shelves at 0.72/1.18/1.64/2.10 · floating console 1.8 × 0.42, hung at 0.16, top 0.6 · sectional 2.3 × 0.98 × 0.8, seat 0.48 · chaise 0.9 × 1.6 · travertine table 1.1 × 0.6 × 0.36 · lounge chair 0.72 × 0.82 × 0.8 · olive tree Ø0.6 × 1.85 · lanterns Ø0.44/0.34/0.28, drops 0.75/0.98/0.55 · chrome lamp Ø0.36 × 1.5 · sheer panels 0.45–0.6 wide, 8 cm pleat, hung under a rail at 2.625 · jute rug 2.5 × 3.0 + bouclé rug 1.6 × 1.9 lifted 12 mm.
Lights (indoors): window area lights day 1.2 / golden 1.2 / night 0; cove 0.6 / 2.0 / 4.0; probe intensity 0.6 / 0.65 / 0.8; probe cube 128 px (64 on touch) at 1.35 m in the room centre.

### Rendering
* Sky: gradient sky + sun disc + a cumulus cloud layer (domain-warped fbm projected onto a 1.5 km plane, cover 0.5 / 0.53 golden, 4-step march toward the sun for grey bellies and bright edges, silver lining near the sun), baked to a cube background (512, 256 on touch) and PMREM'd into `scene.environment` (0.6 outside, 0.45 inside, 0.25 night). NeutralToneMapping, sun 2.5 with PCF shadows (4096 map, 2048 on touch), `shadow.radius` 3.5 → soft penumbra; hemisphere + small ambient, warm point light per ceiling fixture.
* Foliage: leaf-cluster cards (alpha test 0.42, coverage-preserving mips, spherical normals). Tree ≈ 400 tris, bush 68, topiary 196.
* Pool: water = 3 flow-advected noise octaves → normal, Fresnel alpha 0.42–0.9; caustics ×1.3 (0.25 at night) on liner, floor and steps below the water line.
* Grass: the foliage kit's `grassField` over the plot [-13,-17]–[24,16] (lawn mask cuts out the house, paving, deck, hedges, beds, stones): 75 % grassShort (9 cm) + 25 % turfFescue, Poisson spacing 0.32/√2.4 m desktop (√1.1 touch), 8 m chunks, kit LOD (full to 22 m, 45 % to 45 m, × lodBias 1.35 desktop / 0.85 touch). Planted once; `?nograss` disables it.
* Plants: foliage kit species fitted to each prop box (see SKILL.md › Plants). Hedge: 2 m segments, 1300 cards of 0.4 m, dark core inset 14–16 cm. Wind 0.7, direction (0.8, −0.6).
* Paving: 0.6 m slabs fitted per part (whole slabs); pool deck [-0.32, -12.52, 13.12, -6.08] = coping + whole-slab margins (W 0.6, N 1.2, S 0.6, E 4.2 m).
* GTAO ambient occlusion (radius 0.45, 16 samples, Poisson denoise) – contact shadows under every prop; `?noao` turns it off, `?notex` disables textures.
* animation / walking integrate real time in ≤50 ms sub-steps (slow GPUs keep real speed without tunnelling).
* flatShading + vertex colours, roughness 0.82; glass FrontSide, opacity 0.22, depthWrite off.
