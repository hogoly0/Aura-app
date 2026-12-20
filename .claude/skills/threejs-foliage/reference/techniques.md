# Technique map

The 16 keywords from the reference ("16 AI agents, 1 keyword each") and where each lives in this kit.
Plant-specific ones are core; scene-level ones are in `atmosphere.js` because foliage only looks
good inside a good environment.

| # | Technique | Implementation | File |
|---|---|---|---|
| 1 | **Displacement mapping** | Terrain heightfields (`createGround({heightFn})`); bark fissure *height field* → tangent-space normal map; bark ridges displaced in tube geometry | atmosphere.js, textures.js, plants.js (`addTube` `ridges`) |
| 2 | **Procedural texture** | Canvas-painted leaf atlas (25 cells): outlines from width functions, veins, mottling, variegation, fenestrations; bark; 8 ground layers (moss, lawn, dirt, litter, mulch, gravel, stone, planks), all tileable | textures.js, atmosphere.js |
| 3 | **Alpha mask** | Leaf cards with `alphaTest` (+ optional alpha-to-coverage); transparent texels colour-padded so mips have no dark fringe; **mip-aware alpha** keeps distant canopies from dissolving; **leaf-cluster cards** (`broadSpray`, `laurelSpray`, ...) for dense canopies | textures.js (`padTransparent`, `spray`), materials.js |
| 4 | **Fractal tree** | Recursive branching: gnarl noise, tropism, golden-angle azimuths, taper, buttress roots, leader; leaves on terminal twigs | plants.js (`fractalTree`) |
| 5 | **Soft shadows** | PCF + `shadow.radius`, tight frustum, normal bias; custom depth/distance materials with the same alpha map **and the same wind** so shadows match moving leaves; instanced contact-shadow blobs | materials.js, atmosphere.js, index.js |
| 6 | Planar reflection | Not foliage-specific; the jungle demo uses a glossy PBR water plane reflecting the PMREM env. Swap in `three/addons/objects/Reflector.js` if mirror-exact reflections are needed | examples/demo.html |
| 7 | Flow map distortion | Not foliage-specific (water). Hook: animate the water normal map UV along a flow texture | — |
| 8 | **Particle system** | Additive GPU points: drifting spores / dust motes with twinkle and distance fade | atmosphere.js (`createSpores`) |
| 9 | **Ambient occlusion** | Baked per vertex: canopy depth from cluster centre, height on plant, leaf base darker than tip, pot/trunk base; plus contact-shadow blobs | plants.js (`ao`, `aoBase`), index.js |
| 10 | **Volumetric lighting** | Additive cylindrical-billboard light shafts aligned to the sun, flicker + streaks; fog | atmosphere.js (`createGodRays`) |
| 11 | **Poisson disk sampling** | Bridson sampling with masks and variable radius; Thomas/Neyman–Scott clusters for drifts; shared `Occupancy` hash for multi-species layering | scatter.js |
| 12 | **Texture splatting** | 3-layer world-space splat with height-based blending; weights from vertex attribute or a baked high-res splat texture (crisp bed edges) | atmosphere.js (`createGround`) |
| 13 | **Edge wear** | Browned/yellowed leaf margins, necrotic spots, insect holes, wind tears (banana) painted into the atlas | textures.js (`edgeWear`, `holes`) |
| 14 | **Subsurface scattering** | Back-lit transmission term in the leaf shader (view-toward-sun lobe + backface wrap) with saturation shift; back faces tinted paler | materials.js |
| 15 | **Turbulence texture** | Wind field: travelling gust noise (fbm) along the wind direction, per-plant sway, per-leaf flutter; world space, instancing aware, preserves branch length | materials.js (`foliageWind`) |
| 16 | **Global illumination** | Gradient sky → PMREM environment (diffuse + specular IBL) + hemisphere bounce light; volumetric "canopy sphere" normals give soft, GI-like light wrap on foliage masses | atmosphere.js, plants.js (`normalCenter`) |

## Extra techniques that matter for mass production

- **Leaf-thinning LOD**: every leaf card's vertex range is recorded; lower LODs keep a random subset and
  scale survivors by `1/sqrt(keep)` around their base (coverage preserved). Chunks switch LOD by camera distance.
- **Chunked instancing**: one `InstancedMesh` per (chunk × variant × material × LOD), so frustum culling works.
- **Variants & jitter**: seeded geometry variants, per-instance rotation, scale, lean and colour tint.
- **Shared-uniform materials**: four materials total (leaf, bark, pot, glaze) for the whole scene, so draw calls stay low.
- **Garden composition rules**: see SKILL.md → *Composition* and `lib/garden.js`.

## Sources for the composition rules
- Matrix planting (Oudolf / Kingsbury): https://en.wikipedia.org/wiki/Matrix_planting
- Drifts, repetition and rhythm in naturalistic planting: https://www.rhs.org.uk/gardens/wisley/articles/oudolf-landscape
- Grouping plants (odd numbers, layering): https://blogs.ubc.ca/plantingdesignlandscape/?p=54
- Tree placement models for games (competition vs. uniform distributions): https://arxiv.org/abs/2008.05567
