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

### Low-poly budget (per prop ≤ 500 tris)
* silhouette first – chamfered box (44 tris) only where an edge is seen (cushions, tops, headboards); hidden carcasses are plain boxes (12 tris; 10 after floor-face removal).
* cylinders: 6 sides for legs/handles/rods, 8 for pots/lamps/bowls, 12 max for big round tops, 16 for round rugs only.
* detail = shader (`surf` attribute): wood grain, fabric weave, planks 0.16 × 1.2 m, tile 0.3 m grout, paving, concrete, plaster, grass, brushed metal. No UVs, no textures to load.
* faces lying on the floor (normal −y at y≈0) are deleted automatically.
* one merged mesh per prop per material layer (solid / glow / glass) → ~140 draw calls for a whole furnished house.

### Rendering
* NeutralToneMapping, PCF shadows (4096 sun map), hemisphere + small ambient, warm point light per ceiling fixture.
* GTAO ambient occlusion (radius 0.45, 16 samples, Poisson denoise) – contact shadows under every prop; `?noao` turns it off.
* flatShading + vertex colours, roughness 0.82; glass FrontSide, opacity 0.22, depthWrite off.
