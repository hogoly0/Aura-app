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
| 16 | [0.175, 3.95, 4.35, 4.15] | 0.2 |
| 17 | [2.95, 3.95, 3.15, 5.9] | 0.2 |
| 18 | [0.175, 5.7, 4.35, 5.9] | 0.2 |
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
| master | Master Bedroom | [0.35, 0.35, 4.15, 3.95] | 13.68 | #cfa77c (plank) | #efe6d8 |
| bath | Bathroom | [0.35, 4.15, 2.95, 5.7] | 4.03 | #d4d6d3 (tile) | #f2f2ee / tile to 1.2 m |
| hallW | Bedroom Hall | [3.15, 4.15, 4.15, 5.7] | 1.55 | #d9bc93 (plank) | #f1ebe1 |
| bed3 | Bedroom 3 | [0.35, 5.9, 4.15, 8.625] | 10.35 | #cfa77c (plank) | #e7eef0 |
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
| D-master | door | x | 4.05 | 3.25–4.05 | 0.8 | 0–2.1 | a1 / − |
| D-bath | door | z | 3.05 | 4.8–5.6 | 0.8 | 0–2.1 | a1 / − |
| D-bed3 | door | x | 5.8 | 3.25–4.05 | 0.8 | 0–2.1 | a1 / + |
| D-bed2 | door | z | 7.8 | 5.4–6.2 | 0.8 | 0–2.1 | a0 / − |
| D-wc | door | z | 9.35 | 6.075–6.825 | 0.75 | 0–2.1 | a1 / + |
| D-front | door | x | 8 | 8.125–9.025 | 0.9 | 0–2.1 | a1 / − |
| D-garage | door | x | 4.05 | 11.6–12.4 | 0.8 | 0–2.1 | a1 / + |
| D-utility | door | z | 13 | 2.7–3.5 | 0.8 | 0–2.1 | a1 / + |
| S-patio | slider | x | 0.024999999999999994 | 7.9–9.95 | 2.05 | 0–2.2 | – |
| G-garage | garage | x | 8.8 | 12.05–15.05 | 3 | 0–2.3 | swing -1 |
| W-master-N | window | x | 0.175 | 1.6–3.1 | 1.5 | 0.9–2.2 | – |
| W-master-W | window | z | 0.175 | 2.95–3.65 | 0.7 | 0.9–2.2 | – |
| W-bath | window | z | 0.175 | 4.85–5.35 | 0.5 | 1.3–2 | – |
| W-bed3 | window | x | 8.8 | 0.95–2.45 | 1.5 | 0.9–2.2 | – |
| W-bed2 | window | x | 8.8 | 5–6.5 | 1.5 | 0.9–2.2 | – |
| W-dining | window | x | 0.024999999999999994 | 5.525–6.425 | 0.9 | 0.9–2.2 | – |
| W-kitchen | window | x | 0.175 | 11.05–11.95 | 0.9 | 1.25–2.2 | – |
| W-utility-N | window | x | 0.175 | 14.25–14.75 | 0.5 | 1.3–2 | – |
| W-utility-E | window | z | 15.3 | 2.2–2.95 | 0.75 | 0.9–2 | – |

## Props (world placement after assembly)

| id | room | type | x | z | y | rot | w×d×h | tris |
|---|---|---|---|---|---|---|---|---|
| m-bed | master | bed | 1.425 | 1.9 | 0 | 90° | 1.7×2.15×1.05 | 348 |
| m-ns1 | master | nightstand | 0.55 | 0.8 | 0 | 90° | 0.46×0.4×0.52 | 140 |
| m-ns2 | master | nightstand | 0.55 | 3 | 0 | 90° | 0.46×0.4×0.52 | 140 |
| m-lamp1 | master | tableLamp | 0.55 | 0.8 | 0.52 | 90° | 0.3×0.3×0.36 | 88 |
| m-lamp2 | master | tableLamp | 0.55 | 3 | 0.52 | 90° | 0.3×0.3×0.36 | 88 |
| m-wardrobe | master | wardrobe | 1.75 | 3.66 | 0 | 180° | 2×0.58×2.2 | 118 |
| m-dresser | master | dresser | 3.925 | 1.7 | 0 | -90° | 1.5×0.45×0.82 | 200 |
| m-mirror | master | mirror | 4.135 | 1.7 | 0 | -90° | 0.9×0.03×1.95 | 24 |
| m-plant | master | plant | 3.9 | 0.62 | 0 | 0° | 0.4×0.4×1.1 | 0 |
| m-rug | master | rug | 2.1 | 2 | 0 | 90° | 2.4×1.9×0.012 | 22 |
| m-light | master | ceilingLamp | 2.25 | 2.15 | 0 | 0° | 0.44×0.44×2.7 | 64 |
| b-tub | bath | bathtub | 0.725 | 4.925 | 0 | 90° | 1.54×0.75×0.67 | 234 |
| b-wc | bath | toilet | 1.4 | 4.5 | 0 | 0° | 0.4×0.7×0.8 | 112 |
| b-vanity | bath | vanity | 2.15 | 4.38 | 0 | 0° | 0.7×0.46×1.05 | 148 |
| b-mirror | bath | mirror | 2.15 | 4.165 | 0 | 0° | 0.6×0.03×1.85 | 24 |
| b-rail | bath | towelRail | 2 | 5.66 | 0 | 180° | 0.5×0.08×1.4 | 116 |
| b-mat | bath | rug | 1.55 | 5.25 | 0 | 0° | 0.8×0.5×0.012 | 10 |
| b-light | bath | ceilingLamp | 1.65 | 4.95 | 0 | 0° | 0.32×0.32×2.7 | 64 |
| hw-light | hallW | ceilingLamp | 3.65 | 4.95 | 0 | 0° | 0.28×0.28×2.7 | 64 |
| b3-bed | bed3 | bed | 1.375 | 6.55 | 0 | 90° | 1×2.05×0.9 | 304 |
| b3-shelf | bed3 | bookcase | 0.55 | 7.6 | 0 | 90° | 0.9×0.4×1.1 | 148 |
| b3-plant | bed3 | plant | 0.55 | 7.6 | 1.1 | 90° | 0.28×0.28×0.45 | 0 |
| b3-desk | bed3 | desk | 1.75 | 8.325 | 0 | 180° | 1.2×0.6×0.75 | 128 |
| b3-chair | bed3 | officeChair | 1.75 | 7.62 | 0 | 180° | 0.56×0.56×1 | 298 |
| b3-lamp | bed3 | tableLamp | 2.15 | 8.175 | 0.75 | 180° | 0.3×0.3×0.38 | 88 |
| b3-wardrobe | bed3 | wardrobe | 3.86 | 7.3 | 0 | -90° | 1×0.58×2 | 70 |
| b3-rug | bed3 | rug | 1.9 | 7.55 | 0 | 0° | 1.6×1.1×0.012 | 10 |
| b3-light | bed3 | ceilingLamp | 2.25 | 7.25 | 0 | 0° | 0.44×0.44×2.7 | 64 |
| b2-bed | bed2 | bed | 5.425 | 7.05 | 0 | 90° | 1.7×2.15×1.05 | 348 |
| b2-ns1 | bed2 | nightstand | 4.55 | 5.97 | 0 | 90° | 0.46×0.4×0.52 | 140 |
| b2-ns2 | bed2 | nightstand | 4.55 | 8.15 | 0 | 90° | 0.46×0.4×0.52 | 140 |
| b2-lamp1 | bed2 | tableLamp | 4.55 | 5.97 | 0.52 | 90° | 0.3×0.3×0.4 | 88 |
| b2-lamp2 | bed2 | tableLamp | 4.55 | 8.15 | 0.52 | 90° | 0.3×0.3×0.4 | 88 |
| b2-dresser | bed2 | dresser | 5.55 | 5.525 | 0 | 0° | 1.4×0.45×0.82 | 200 |
| b2-wardrobe | bed2 | wardrobe | 7.41 | 7.45 | 0 | -90° | 1.8×0.58×2.2 | 118 |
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
| d-table | living | diningTable | 9.1 | 2.3 | 0 | 90° | 1.6×0.9×0.75 | 140 |
| d-ch-w1 | living | chair | 8.38 | 1.85 | 0 | 90° | 0.46×0.5×0.86 | 184 |
| d-ch-w2 | living | chair | 8.38 | 2.75 | 0 | 90° | 0.46×0.5×0.86 | 184 |
| d-ch-e1 | living | chair | 9.82 | 1.85 | 0 | -90° | 0.46×0.5×0.86 | 184 |
| d-ch-e2 | living | chair | 9.82 | 2.75 | 0 | -90° | 0.46×0.5×0.86 | 184 |
| d-rail | living | curtainRail | 8.75 | 0.39 | 0 | 0° | 2.7×0.08×2.7 | 88 |
| d-curt-w | living | sheerCurtain | 7.62 | 0.395 | 0 | 0° | 0.45×0.08×2.598 | 112 |
| d-pendant | living | pendant | 9.1 | 2.3 | 0 | 0° | 0.44×0.44×2.7 | 120 |
| g-plant | living | plant | 10.7 | 4.7 | 0 | 0° | 0.44×0.44×1.2 | 0 |
| k-fridge | kitchen | fridge | 10.55 | 0.69 | 0 | 0° | 0.7×0.68×1.85 | 166 |
| k-base-n | kitchen | baseCabinets | 11.6 | 0.65 | 0 | 0° | 1.4×0.6×1.22 | 174 |
| k-base-e | kitchen | baseCabinets | 12.6 | 1.475 | 0 | -90° | 2.25×0.6×0.932 | 302 |
| k-upper-e1 | kitchen | upperCabinets | 12.725 | 0.725 | 0 | -90° | 0.75×0.35×2.2 | 60 |
| k-hood | kitchen | hood | 12.65 | 1.425 | 0 | -90° | 0.6×0.5×2.7 | 56 |
| k-upper-e2 | kitchen | upperCabinets | 12.725 | 2.175 | 0 | -90° | 0.85×0.35×2.2 | 60 |
| k-island | kitchen | island | 11.35 | 2.55 | 0 | -90° | 1.4×0.7×1.04 | 118 |
| k-pendant1 | kitchen | pendant | 11.35 | 2.15 | 0 | 0° | 0.28×0.28×2.7 | 120 |
| k-pendant2 | kitchen | pendant | 11.35 | 2.95 | 0 | 0° | 0.28×0.28×2.7 | 120 |
| u-washer | utility | washer | 13.45 | 0.65 | 0 | 0° | 0.6×0.6×0.85 | 114 |
| u-dryer | utility | washer | 14.05 | 0.65 | 0 | 0° | 0.6×0.6×0.85 | 114 |
| u-sink | utility | utilitySink | 14.7 | 0.625 | 0 | 0° | 0.6×0.55×1.05 | 102 |
| u-shelf | utility | shelving | 14.925 | 1.8 | 0 | -90° | 0.8×0.4×1.8 | 352 |
| u-heater | utility | waterHeater | 14.85 | 3.65 | 0 | 0° | 0.5×0.5×1.5 | 88 |
| u-light | utility | ceilingLamp | 14.1 | 2.15 | 0 | 0° | 0.32×0.32×2.7 | 64 |
| w-sink | wc | vanity | 9.85 | 5.51 | 0 | 0° | 0.55×0.42×1.05 | 148 |
| w-mirror | wc | mirror | 9.85 | 5.315 | 0 | 0° | 0.5×0.03×1.8 | 24 |
| w-toilet | wc | toilet | 10.65 | 6.45 | 0 | -90° | 0.4×0.7×0.8 | 112 |
| w-shower | wc | shower | 10.225 | 7.425 | 0 | 180° | 1.55×0.8×2 | 114 |
| w-rail | wc | towelRail | 10.6 | 5.34 | 0 | 0° | 0.4×0.08×1.4 | 116 |
| w-light | wc | ceilingLamp | 10.2 | 6.5 | 0 | 0° | 0.28×0.28×2.7 | 64 |
| h-console | hallS | console | 8.01 | 6.65 | 0 | 90° | 0.6×0.22×1.01 | 192 |
| h-mirror | hallS | mirror | 7.915 | 6.65 | 0 | 90° | 0.6×0.03×1.9 | 24 |
| h-runner | hallS | rug | 8.575 | 6.2 | 0 | 0° | 0.8×1.6×0.012 | 22 |
| h-light | hallS | ceilingLamp | 8.575 | 6.45 | 0 | 0° | 0.3×0.3×2.7 | 64 |
| gar-bench | garage | workbench | 15.575 | 5.2 | 0 | -90° | 1.6×0.6×1.02 | 184 |
| gar-peg | garage | pegboard | 15.845 | 5.2 | 0 | -90° | 1.4×0.06×1.85 | 84 |
| gar-shelf | garage | shelving | 13.75 | 4.375 | 0 | 0° | 1.8×0.45×1.9 | 352 |
| gar-bins | garage | bins | 11.5 | 7 | 0 | 90° | 0.6×0.6×1.1 | 98 |
| gar-light1 | garage | ceilingLamp | 13.5 | 5.4 | 0 | 0° | 0.4×0.4×2.7 | 64 |
| x-tree3 | outside | tree | -3.2 | 12.5 | -0.45 | 0° | 3.6×3.6×5.4 | 0 |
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
| g-wbush0 | outside | bush | 0.9 | -0.62 | -0.45 | 0° | 0.84×0.84×0.84 | 0 |
| g-wbush1 | outside | bush | 2 | -0.62 | -0.45 | 0° | 0.8×0.8×0.8 | 0 |
| g-wbush2 | outside | bush | 3.05 | -0.62 | -0.45 | 0° | 0.72×0.72×0.72 | 0 |
| g-wbush3 | outside | bush | 12.3 | -0.62 | -0.45 | 0° | 0.8×0.8×0.8 | 0 |
| g-wbush4 | outside | bush | 13.45 | -0.62 | -0.45 | 0° | 0.84×0.84×0.84 | 0 |
| g-wbush5 | outside | bush | 14.6 | -0.62 | -0.45 | 0° | 0.76×0.76×0.76 | 0 |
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
| g-hedge-n | outside | hedge | 5.15 | -14.6 | -0.45 | 0° | 31.4×0.7×1.3 | 10 |
| g-hedge-w | outside | hedge | -10.2 | -7.6 | -0.45 | 90° | 13.2×0.7×1.3 | 10 |
| g-hedge-e | outside | hedge | 20.8 | -7.6 | -0.45 | 90° | 13.2×0.7×1.3 | 10 |
| g-hedge-wb | outside | hedge | -6.2 | 0.6 | -0.45 | 0° | 8.3×0.7×1.3 | 10 |
| g-bed-e1 | outside | flowerBed | 19.4 | -6.9 | -0.45 | 90° | 5×1.3×0.85 | 50 |
| g-bed-e2 | outside | flowerBed | 19.4 | -11.8 | -0.45 | 90° | 4.4×1.3×0.85 | 50 |
| g-bed-n | outside | flowerBed | 13.5 | -13.65 | -0.45 | 0° | 7×1.2×0.85 | 50 |
| g-bed-lav | outside | flowerBed | -9.15 | -5.4 | -0.45 | 90° | 5.6×1.3×0.85 | 50 |
| g-tree1 | outside | tree | 19.3 | -1.6 | -0.45 | 0° | 3.4×3.4×5.2 | 0 |
| g-tree2 | outside | tree | -9.5 | -1.2 | -0.45 | 0° | 3.4×3.4×5.4 | 0 |
| g-tree3 | outside | tree | 16.4 | -12.3 | -0.45 | 0° | 3.2×3.2×5 | 0 |
| g-tree4 | outside | tree | -8.6 | -12.6 | -0.45 | 0° | 3.2×3.2×5 | 0 |
| g-bush0 | outside | bush | 14.3 | -5.2 | -0.45 | 0° | 1.1×1.1×1.1 | 0 |
| g-bush1 | outside | bush | 14 | -6.45 | -0.45 | 0° | 0.9×0.9×0.9 | 0 |
| g-bush2 | outside | bush | -6.8 | -13.4 | -0.45 | 0° | 1×1×1 | 0 |
| g-bush3 | outside | bush | -4.4 | -13.5 | -0.45 | 0° | 0.9×0.9×0.9 | 0 |
| g-bush4 | outside | bush | 2 | -13.5 | -0.45 | 0° | 1×1×1 | 0 |
| g-bush5 | outside | bush | 8.6 | -13.5 | -0.45 | 0° | 0.9×0.9×0.9 | 0 |
| g-bush6 | outside | bush | 19.6 | -3.6 | -0.45 | 0° | 0.9×0.9×0.9 | 0 |
| g-maple | outside | kitPlant | 1.1 | -3.4 | -0.45 | 0° | 2.4×2.4×3 | 0 |
| g-fgrass0 | outside | kitPlant | 5.3 | -13.4 | -0.45 | 0° | 0.9×0.9×0.95 | 0 |
| g-fgrass1 | outside | kitPlant | -1.4 | -13.4 | -0.45 | 0° | 0.9×0.9×0.95 | 0 |
| g-fgrass2 | outside | kitPlant | 11.6 | -5.1 | -0.45 | 0° | 0.9×0.9×0.95 | 0 |
| g-lemon | outside | kitPlant | 4.3 | -2.1 | -0.15 | 0° | 0.76×0.76×1.5 | 0 |
| g-st-a00 | outside | stepStone | 8.2 | -4.5 | -0.45 | 0° | 0.55×0.4×0.03 | 42 |
| g-st-a01 | outside | stepStone | 9 | -4.5 | -0.45 | 0° | 0.55×0.4×0.03 | 42 |
| g-st-a10 | outside | stepStone | 8.2 | -5.05 | -0.45 | 0° | 0.55×0.4×0.03 | 42 |
| g-st-a11 | outside | stepStone | 9 | -5.05 | -0.45 | 0° | 0.55×0.4×0.03 | 42 |
| g-st-a20 | outside | stepStone | 8.2 | -5.6 | -0.45 | 0° | 0.55×0.4×0.03 | 42 |
| g-st-a21 | outside | stepStone | 9 | -5.6 | -0.45 | 0° | 0.55×0.4×0.03 | 42 |
| g-st-c00 | outside | stepStone | -2 | -8.3 | -0.45 | 90° | 0.55×0.4×0.03 | 42 |
| g-st-c01 | outside | stepStone | -1.2 | -8.3 | -0.45 | 90° | 0.55×0.4×0.03 | 42 |
| g-st-c10 | outside | stepStone | -2 | -8.9 | -0.45 | 90° | 0.55×0.4×0.03 | 42 |
| g-st-c11 | outside | stepStone | -1.2 | -8.9 | -0.45 | 90° | 0.55×0.4×0.03 | 42 |
| g-st-b0 | outside | stepStone | 12.15 | -2.45 | -0.45 | 17° | 0.55×0.4×0.03 | 42 |
| g-st-b1 | outside | stepStone | 13.05 | -2.9 | -0.45 | 29° | 0.55×0.4×0.03 | 42 |
| g-st-b2 | outside | stepStone | 13.95 | -3.15 | -0.45 | 11° | 0.55×0.4×0.03 | 42 |
| g-st-b3 | outside | stepStone | 14.9 | -3.2 | -0.45 | 0° | 0.55×0.4×0.03 | 42 |
| g-st-b4 | outside | stepStone | 15.85 | -2.95 | -0.45 | -17° | 0.55×0.4×0.03 | 42 |
| g-st-b5 | outside | stepStone | 16.75 | -2.4 | -0.45 | -34° | 0.55×0.4×0.03 | 42 |
| zw-fence0 | outside | bambooFence | -7.3 | 1.9 | -0.45 | 90° | 1.8×0.14×1.8 | 468 |
| zw-fence1 | outside | bambooFence | -7.3 | 3.7 | -0.45 | 90° | 1.8×0.14×1.8 | 468 |
| zw-fence2 | outside | bambooFence | -7.3 | 5.5 | -0.45 | 90° | 1.8×0.14×1.8 | 468 |
| zw-fence3 | outside | bambooFence | -7.3 | 7.3 | -0.45 | 90° | 1.8×0.14×1.8 | 468 |
| zw-fence4 | outside | bambooFence | -7.3 | 9.1 | -0.45 | 90° | 1.8×0.14×1.8 | 468 |
| zw-hedge | outside | hedge | -6.75 | 5.5 | -0.45 | 90° | 9×0.6×1.1 | 10 |
| zw-hedge-f | outside | hedge | -5.95 | 10.4 | -0.45 | 0° | 2.7×0.6×0.9 | 10 |
| zw-pine | outside | kitPlant | -5.1 | 2.3 | -0.45 | 23° | 2.6×2.6×3.3 | 0 |
| zw-maple | outside | kitPlant | -5 | 7.6 | -0.45 | 0° | 2.4×2.4×2.8 | 0 |
| zw-lantern | outside | stoneLantern | -4.95 | 4.6 | -0.45 | 90° | 0.62×0.62×1.15 | 218 |
| zw-rock1 | outside | kitPlant | -5.6 | 5.6 | -0.45 | 0° | 1.1×1.1×0.7 | 0 |
| zw-rock2 | outside | kitPlant | -4.75 | 6.15 | -0.45 | 0° | 0.6×0.6×0.35 | 0 |
| zw-rock3 | outside | kitPlant | -1.5 | 6 | -0.45 | 0° | 0.6×0.6×0.3 | 0 |
| zw-bamboo1 | outside | kitPlant | -6 | 3.6 | -0.45 | 0° | 0.9×0.9×3.2 | 0 |
| zw-bamboo2 | outside | kitPlant | -6 | 9 | -0.45 | 0° | 0.9×0.9×3 | 0 |
| zw-tsukubai | outside | tsukubai | -1.3 | 5.2 | -0.45 | -90° | 1×1×0.95 | 228 |
| zw-ball0 | outside | kitPlant | -4.4 | 1.45 | -0.45 | 0° | 0.8×0.8×0.6 | 0 |
| zw-ball1 | outside | kitPlant | -4.6 | 2.9 | -0.45 | 0° | 0.7×0.7×0.525 | 0 |
| zw-ball2 | outside | kitPlant | -4.4 | 8.9 | -0.45 | 0° | 0.8×0.8×0.6 | 0 |
| ze-fence0 | outside | bambooFence | 21.55 | 0.1 | -0.45 | 90° | 1.8×0.14×1.8 | 468 |
| ze-fence1 | outside | bambooFence | 21.55 | 1.9 | -0.45 | 90° | 1.8×0.14×1.8 | 468 |
| ze-fence2 | outside | bambooFence | 21.55 | 3.7 | -0.45 | 90° | 1.8×0.14×1.8 | 468 |
| ze-fence3 | outside | bambooFence | 21.55 | 5.5 | -0.45 | 90° | 1.8×0.14×1.8 | 468 |
| ze-fence4 | outside | bambooFence | 21.55 | 7.3 | -0.45 | 90° | 1.8×0.14×1.8 | 468 |
| ze-fence5 | outside | bambooFence | 21.55 | 9.1 | -0.45 | 90° | 1.8×0.14×1.8 | 468 |
| ze-hedge | outside | hedge | 20.95 | 4.5 | -0.45 | 90° | 10.9×0.6×1.1 | 10 |
| ze-hedge-f | outside | hedge | 20.25 | 10.4 | -0.45 | 0° | 2.5×0.6×0.9 | 10 |
| ze-pine | outside | kitPlant | 19.6 | 6.4 | -0.45 | -34° | 2.6×2.6×3.4 | 0 |
| ze-maple | outside | kitPlant | 20 | 1 | -0.45 | 0° | 2.2×2.2×2.6 | 0 |
| ze-lantern | outside | stoneLantern | 20.15 | 4.4 | -0.45 | -90° | 0.62×0.62×1.15 | 218 |
| ze-rock1 | outside | kitPlant | 20.12 | 5.6 | -0.45 | 0° | 0.9×0.9×0.6 | 0 |
| ze-rock2 | outside | kitPlant | 16.6 | 1.6 | -0.45 | 0° | 0.7×0.7×0.4 | 0 |
| ze-rock3 | outside | kitPlant | 16.65 | 8.4 | -0.45 | 0° | 0.5×0.5×0.28 | 0 |
| ze-bamboo1 | outside | kitPlant | 20.28 | 3 | -0.45 | 0° | 0.7×0.7×3 | 0 |
| ze-bamboo2 | outside | kitPlant | 20.2 | 8.4 | -0.45 | 0° | 0.9×0.9×3.2 | 0 |
| ze-ball0 | outside | kitPlant | 16.4 | 0.4 | -0.45 | 0° | 0.8×0.8×0.6 | 0 |
| ze-ball1 | outside | kitPlant | 19.8 | 9.4 | -0.45 | 0° | 0.8×0.8×0.6 | 0 |
| ze-ball2 | outside | kitPlant | 16.45 | 9.55 | -0.45 | 0° | 0.64×0.64×0.48 | 0 |

## Site works

| id | rect | top |
|---|---|---|
| terrace | [3.6, -3.8, 11.6, 0] | -0.15 |
| terrace-step | [7.4, -4.1, 9.8, -3.8] | -0.3 |
| lounge-patio | [-8.5, -9.9, -2.6, -1.2] | -0.4 |
| step1 | [8.2, 8.975, 10.7, 9.275] | -0.15 |
| step2 | [8.2, 9.275, 10.7, 9.575] | -0.3 |
| path | [8.7, 9.575, 10.2, 16] | -0.43 |
| drive | [11.95, 8.975, 15.15, 16] | -0.43 |

## Pool

| water rect | deck rect | deck top | depth | water below coping |
|---|---|---|---|---|
| [0.6, -11, 8.6, -7] | [-0.32, -12.52, 13.12, -6.08] | -0.4 | 1.45 | 0.14 |

## Validator stats

```json
{
 "maxPropTris": 496,
 "propTris": {
  "bed": 348,
  "nightstand": 140,
  "tableLamp": 88,
  "wardrobe": 118,
  "dresser": 200,
  "mirror": 24,
  "plant": 0,
  "rug": 24,
  "ceilingLamp": 64,
  "bathtub": 234,
  "toilet": 112,
  "vanity": 148,
  "towelRail": 116,
  "bookcase": 148,
  "desk": 128,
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
  "fridge": 166,
  "baseCabinets": 302,
  "upperCabinets": 60,
  "hood": 56,
  "island": 118,
  "washer": 114,
  "utilitySink": 102,
  "shelving": 352,
  "waterHeater": 88,
  "shower": 114,
  "console": 192,
  "workbench": 184,
  "pegboard": 84,
  "bins": 98,
  "tree": 0,
  "wallLamp": 24,
  "patioTable": 108,
  "patioChair": 184,
  "topiary": 88,
  "bush": 0,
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
  "flowerBed": 50,
  "stepStone": 42,
  "bambooFence": 468,
  "stoneLantern": 218,
  "tsukubai": 228
 },
 "reach": {
  "master": {
   "freeCells": 1550,
   "reachable": 1550
  },
  "bath": {
   "freeCells": 354,
   "reachable": 354
  },
  "hallW": {
   "freeCells": 417,
   "reachable": 417
  },
  "bed3": {
   "freeCells": 1131,
   "reachable": 1037
  },
  "bed2": {
   "freeCells": 764,
   "reachable": 764
  },
  "living": {
   "freeCells": 4063,
   "reachable": 4051
  },
  "kitchen": {
   "freeCells": 1410,
   "reachable": 1410
  },
  "hallS": {
   "freeCells": 957,
   "reachable": 957
  },
  "wc": {
   "freeCells": 274,
   "reachable": 274
  },
  "utility": {
   "freeCells": 1420,
   "reachable": 1420
  },
  "garage": {
   "freeCells": 6104,
   "reachable": 6104
  }
 },
 "zfight": {
  "triangles": 47573,
  "candidatePairs": 26494,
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
| hedge | 0.7 deep × 1.3 high around the plot; flower borders 1.2–1.3 deep with stone edging |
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

### PBR texture set (`textures/`, made by `node tools/make-textures.mjs`, seamless, 512 px, CC0; 16 layers: plain, wood, fabric, plank, tile, plaster, concrete, grass, metal, paving, travertine, bouclé, paper, leather, jute, chrome)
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
