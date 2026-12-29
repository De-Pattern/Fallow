# Picture assets

Every file under `public/scan/` is listed here. All of it comes from Poly Haven (https://polyhaven.com) and is licensed **CC0 1.0** (public domain): https://polyhaven.com/license
The people at the two doors and on the porch swing, and those who drum on the water (`grown/drummer.glb`, `grown/caller_woman.glb`, `caller_man.glb`, `swing_ghost.glb`, and the sheet from the copier, `copy.webp`, made from the first) are built on the base mesh, targets and rig of **MakeHuman** (https://github.com/makehumancommunity/makehuman), licensed **CC0 1.0** by Data Collection AB, Joel Palmius and Jonas Hauquier; the clothes, hair, skin pictures and everything done to the faces are this project's own.
No sound is taken from anywhere: all sound is synthesized in `src/engine.js`.

The files are produced by `node tools/assets.mjs` from `assets/manifest.json`.

| asset | kind | source | files in public/scan | what was done |
|---|---|---|---|---|
| brown_mud_03 | ground texture | https://polyhaven.com/a/brown_mud_03 | tex/brown_mud_03_diff.webp, brown_mud_03_nor.webp, brown_mud_03_arm.webp, brown_mud_03_disp.webp | 1K maps recompressed to WebP |
| brown_mud_leaves_01 | ground texture | https://polyhaven.com/a/brown_mud_leaves_01 | tex/brown_mud_leaves_01_diff.webp, brown_mud_leaves_01_nor.webp, brown_mud_leaves_01_arm.webp, brown_mud_leaves_01_disp.webp | 1K maps recompressed to WebP |
| forest_leaves_02 | ground texture | https://polyhaven.com/a/forest_leaves_02 | tex/forest_leaves_02_diff.webp, forest_leaves_02_nor.webp, forest_leaves_02_arm.webp, forest_leaves_02_disp.webp | 1K maps recompressed to WebP |
| forrest_ground_01 | ground texture | https://polyhaven.com/a/forrest_ground_01 | tex/forrest_ground_01_diff.webp, forrest_ground_01_nor.webp, forrest_ground_01_arm.webp, forrest_ground_01_disp.webp | 1K maps recompressed to WebP |
| gravel_floor_02 | ground texture | https://polyhaven.com/a/gravel_floor_02 | tex/gravel_floor_02_diff.webp, gravel_floor_02_nor.webp, gravel_floor_02_arm.webp, gravel_floor_02_disp.webp | 1K maps recompressed to WebP |
| snow_02 | ground texture | https://polyhaven.com/a/snow_02 | tex/snow_02_diff.webp, snow_02_nor.webp, snow_02_arm.webp, snow_02_disp.webp | 1K maps recompressed to WebP |
| kloofendal_48d_partly_cloudy_puresky | HDRI sky | https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky | hdr/kloofendal_48d_partly_cloudy_puresky.hdr | 1K Radiance file, unchanged |
| kloofendal_misty_morning_puresky | HDRI sky | https://polyhaven.com/a/kloofendal_misty_morning_puresky | hdr/kloofendal_misty_morning_puresky.hdr | 1K Radiance file, unchanged |
| kloofendal_overcast_puresky | HDRI sky | https://polyhaven.com/a/kloofendal_overcast_puresky | hdr/kloofendal_overcast_puresky.hdr | 1K Radiance file, unchanged |
| overcast_soil_puresky | HDRI sky | https://polyhaven.com/a/overcast_soil_puresky | hdr/overcast_soil_puresky.hdr | 1K Radiance file, unchanged |
| qwantani_dusk_2_puresky | HDRI sky | https://polyhaven.com/a/qwantani_dusk_2_puresky | hdr/qwantani_dusk_2_puresky.hdr | 1K Radiance file, unchanged |
| qwantani_night_puresky | HDRI sky | https://polyhaven.com/a/qwantani_night_puresky | hdr/qwantani_night_puresky.hdr | 1K Radiance file, unchanged |
| bark_debris_01 | model | https://polyhaven.com/a/bark_debris_01 | models/bark_debris_01.glb | 5994 triangles (scan: 193406), 1K textures as WebP, meshopt-compressed |
| barrel_03 | model | https://polyhaven.com/a/barrel_03 | models/barrel_03.glb | 1473 triangles (scan: 1473), 1K textures as WebP, meshopt-compressed |
| bench_vice_01 | model | https://polyhaven.com/a/bench_vice_01 | models/bench_vice_01.glb | 2864 triangles (scan: 2864), 1K textures as WebP, meshopt-compressed |
| boulder_01 | model | https://polyhaven.com/a/boulder_01 | models/boulder_01.glb | 54122 triangles (scan: 66122), 1K textures as WebP, meshopt-compressed |
| can_rusted | model | https://polyhaven.com/a/can_rusted | models/can_rusted.glb | 1500 triangles (scan: 3520), 1K textures as WebP, meshopt-compressed |
| cassette_player | model | https://polyhaven.com/a/cassette_player | models/cassette_player.glb | 4830 triangles (scan: 4830), 1K textures as WebP, meshopt-compressed |
| concrete_road_barrier | model | https://polyhaven.com/a/concrete_road_barrier | models/concrete_road_barrier.glb | 3000 triangles (scan: 60928), 1K textures as WebP, meshopt-compressed |
| covered_car | model | https://polyhaven.com/a/covered_car | models/covered_car.glb | 7996 triangles (scan: 12592), 1K textures as WebP, meshopt-compressed |
| dead_tree_trunk | model | https://polyhaven.com/a/dead_tree_trunk | models/dead_tree_trunk.glb | 7990 triangles (scan: 101802), 1K textures as WebP, meshopt-compressed |
| drawer_cabinet | model | https://polyhaven.com/a/drawer_cabinet | models/drawer_cabinet.glb | 5998 triangles (scan: 26406), 1K textures as WebP, meshopt-compressed |
| dry_branches_medium_01 | model | https://polyhaven.com/a/dry_branches_medium_01 | models/dry_branches_medium_01.glb | 5995 triangles (scan: 16803), 1K textures as WebP, meshopt-compressed |
| fern_02 | model | https://polyhaven.com/a/fern_02 | models/fern_02.glb | 6232 triangles, 1K textures as WebP, meshopt-compressed |
| fir_sapling | model | https://polyhaven.com/a/fir_sapling | models/fir_sapling.glb | 23428 triangles (scan: 433021), 1K textures as WebP, meshopt-compressed |
| hanging_industrial_lamp | model | https://polyhaven.com/a/hanging_industrial_lamp | models/hanging_industrial_lamp.glb | 3998 triangles (scan: 9530), 1K textures as WebP, meshopt-compressed |
| jug_01 | model | https://polyhaven.com/a/jug_01 | models/jug_01.glb | 3000 triangles (scan: 5770), 1K textures as WebP, meshopt-compressed |
| metal_jerrycan | model | https://polyhaven.com/a/metal_jerrycan | models/metal_jerrycan.glb | 4000 triangles (scan: 20022), 1K textures as WebP, meshopt-compressed |
| metal_jug | model | https://polyhaven.com/a/metal_jug | models/metal_jug.glb | 3000 triangles (scan: 6040), 1K textures as WebP, meshopt-compressed |
| metal_office_desk | model | https://polyhaven.com/a/metal_office_desk | models/metal_office_desk.glb | 3991 triangles (scan: 6898), 1K textures as WebP, meshopt-compressed |
| metal_tool_chest | model | https://polyhaven.com/a/metal_tool_chest | models/metal_tool_chest.glb | 4991 triangles (scan: 13360), 1K textures as WebP, meshopt-compressed |
| metal_trash_can | model | https://polyhaven.com/a/metal_trash_can | models/metal_trash_can.glb | 4995 triangles (scan: 13960), 1K textures as WebP, meshopt-compressed |
| modular_chainlink_fence | model | https://polyhaven.com/a/modular_chainlink_fence | models/modular_chainlink_fence.glb | 15998 triangles (scan: 89232), 1K textures as WebP, meshopt-compressed |
| modular_industrial_pipes_01 | model | https://polyhaven.com/a/modular_industrial_pipes_01 | models/modular_industrial_pipes_01.glb | 7992 triangles (scan: 12340), 1K textures as WebP, meshopt-compressed |
| moss_01 | model | https://polyhaven.com/a/moss_01 | models/moss_01.glb | 204 triangles (scan: 204), 1K textures as WebP, meshopt-compressed |
| namaqualand_boulder_02 | model | https://polyhaven.com/a/namaqualand_boulder_02 | models/namaqualand_boulder_02.glb | 6000 triangles (scan: 97964), 1K textures as WebP, meshopt-compressed |
| nettle_plant | model | https://polyhaven.com/a/nettle_plant | models/nettle_plant.glb | 8993 triangles (scan: 31304), 1K textures as WebP, meshopt-compressed |
| old_bed_frame | model | https://polyhaven.com/a/old_bed_frame | models/old_bed_frame.glb | 7154 triangles (scan: 49990), 1K textures as WebP, meshopt-compressed |
| old_military_crate | model | https://polyhaven.com/a/old_military_crate | models/old_military_crate.glb | 3995 triangles (scan: 10476), 1K textures as WebP, meshopt-compressed |
| painted_wooden_chair_02 | model | https://polyhaven.com/a/painted_wooden_chair_02 | models/painted_wooden_chair_02.glb | 1246 triangles (scan: 1246), 1K textures as WebP, meshopt-compressed |
| pine_roots | model | https://polyhaven.com/a/pine_roots | models/pine_roots.glb | 7991 triangles (scan: 162693), 1K textures as WebP, meshopt-compressed |
| pine_sapling_small | model | https://polyhaven.com/a/pine_sapling_small | models/pine_sapling_small.glb | 23275 triangles (scan: 398144), 1K textures as WebP, meshopt-compressed |
| portable_cassette_player | model | https://polyhaven.com/a/portable_cassette_player | models/portable_cassette_player.glb | 8008 triangles (scan: 13307), 1K textures as WebP, meshopt-compressed |
| portable_generator | model | https://polyhaven.com/a/portable_generator | models/portable_generator.glb | 7999 triangles (scan: 26419), 1K textures as WebP, meshopt-compressed |
| propane_tank | model | https://polyhaven.com/a/propane_tank | models/propane_tank.glb | 2999 triangles (scan: 5238), 1K textures as WebP, meshopt-compressed |
| rock_07 | model | https://polyhaven.com/a/rock_07 | models/rock_07.glb | 1496 triangles (scan: 14844), 1K textures as WebP, meshopt-compressed |
| rock_moss_set_01 | model | https://polyhaven.com/a/rock_moss_set_01 | models/rock_moss_set_01.glb | 11994 triangles (scan: 63127), 1K textures as WebP, meshopt-compressed |
| rock_moss_set_02 | model | https://polyhaven.com/a/rock_moss_set_02 | models/rock_moss_set_02.glb | 11988 triangles (scan: 57647), 1K textures as WebP, meshopt-compressed |
| Rockingchair_01 | model | https://polyhaven.com/a/Rockingchair_01 | models/Rockingchair_01.glb | 4999 triangles (scan: 11866), 1K textures as WebP, meshopt-compressed |
| rollershutter_door | model | https://polyhaven.com/a/rollershutter_door | models/rollershutter_door.glb | 1104 triangles (scan: 1104), 1K textures as WebP, meshopt-compressed |
| root_cluster_01 | model | https://polyhaven.com/a/root_cluster_01 | models/root_cluster_01.glb | 9986 triangles (scan: 225261), 1K textures as WebP, meshopt-compressed |
| rusted_spade_01 | model | https://polyhaven.com/a/rusted_spade_01 | models/rusted_spade_01.glb | 3000 triangles (scan: 11436), 1K textures as WebP, meshopt-compressed |
| rusted_wheel_rim_01 | model | https://polyhaven.com/a/rusted_wheel_rim_01 | models/rusted_wheel_rim_01.glb | 4000 triangles (scan: 16440), 1K textures as WebP, meshopt-compressed |
| shrub_03 | model | https://polyhaven.com/a/shrub_03 | models/shrub_03.glb | 5998 triangles (scan: 8287), 1K textures as WebP, meshopt-compressed |
| shrub_sorrel_01 | model | https://polyhaven.com/a/shrub_sorrel_01 | models/shrub_sorrel_01.glb | 3319 triangles (scan: 3319), 1K textures as WebP, meshopt-compressed |
| stone_01 | model | https://polyhaven.com/a/stone_01 | models/stone_01.glb | 1500 triangles (scan: 53520), 1K textures as WebP, meshopt-compressed |
| stone_fire_pit | model | https://polyhaven.com/a/stone_fire_pit | models/stone_fire_pit.glb | 3887 triangles (scan: 3887), 1K textures as WebP, meshopt-compressed |
| street_rat | model | https://polyhaven.com/a/street_rat | models/street_rat.glb | 6000 triangles (scan: 57216), 1K textures as WebP, meshopt-compressed |
| trashbag | model | https://polyhaven.com/a/trashbag | models/trashbag.glb | 2500 triangles (scan: 4482), 1K textures as WebP, meshopt-compressed |
| tree_stump_01 | model | https://polyhaven.com/a/tree_stump_01 | models/tree_stump_01.glb | 6000 triangles (scan: 41046), 1K textures as WebP, meshopt-compressed |
| tree_stump_02 | model | https://polyhaven.com/a/tree_stump_02 | models/tree_stump_02.glb | 5994 triangles (scan: 62345), 1K textures as WebP, meshopt-compressed |
| vintage_cabinet_01 | model | https://polyhaven.com/a/vintage_cabinet_01 | models/vintage_cabinet_01.glb | 8005 triangles (scan: 61096), 1K textures as WebP, meshopt-compressed |
| vintage_oil_lamp | model | https://polyhaven.com/a/vintage_oil_lamp | models/vintage_oil_lamp.glb | 4001 triangles (scan: 7208), 1K textures as WebP, meshopt-compressed |
| vintage_radio_transceiver | model | https://polyhaven.com/a/vintage_radio_transceiver | models/vintage_radio_transceiver.glb | 11017 triangles (scan: 42350), 1K textures as WebP, meshopt-compressed |
| weed_plant_02 | model | https://polyhaven.com/a/weed_plant_02 | models/weed_plant_02.glb | 5995 triangles (scan: 11116), 1K textures as WebP, meshopt-compressed |
| wheelchair_01 | model | https://polyhaven.com/a/wheelchair_01 | models/wheelchair_01.glb | 7964 triangles (scan: 40252), 1K textures as WebP, meshopt-compressed |
| wine_bottles_01 | model | https://polyhaven.com/a/wine_bottles_01 | models/wine_bottles_01.glb | 5988 triangles (scan: 28848), 1K textures as WebP, meshopt-compressed |
| wooden_barrels_01 | model | https://polyhaven.com/a/wooden_barrels_01 | models/wooden_barrels_01.glb | 8284 triangles (scan: 33142), 1K textures as WebP, meshopt-compressed |
| wooden_bucket_01 | model | https://polyhaven.com/a/wooden_bucket_01 | models/wooden_bucket_01.glb | 2999 triangles (scan: 5116), 1K textures as WebP, meshopt-compressed |
| wooden_crate_02 | model | https://polyhaven.com/a/wooden_crate_02 | models/wooden_crate_02.glb | 2999 triangles (scan: 5176), 1K textures as WebP, meshopt-compressed |
| wooden_ladder | model | https://polyhaven.com/a/wooden_ladder | models/wooden_ladder.glb | 3999 triangles (scan: 8492), 1K textures as WebP, meshopt-compressed |
| worn_metal_rack | model | https://polyhaven.com/a/worn_metal_rack | models/worn_metal_rack.glb | 4000 triangles (scan: 6372), 1K textures as WebP, meshopt-compressed |
| bark_willow | texture | https://polyhaven.com/a/bark_willow | tex/bark_willow_diff.webp, bark_willow_nor.webp, bark_willow_arm.webp | 1K maps recompressed to WebP |
| concrete_floor_worn_001 | texture | https://polyhaven.com/a/concrete_floor_worn_001 | tex/concrete_floor_worn_001_diff.webp, concrete_floor_worn_001_nor.webp, concrete_floor_worn_001_arm.webp | 1K maps recompressed to WebP |
| concrete_wall_008 | texture | https://polyhaven.com/a/concrete_wall_008 | tex/concrete_wall_008_diff.webp, concrete_wall_008_nor.webp, concrete_wall_008_arm.webp | 1K maps recompressed to WebP |
| corrugated_iron_02 | texture | https://polyhaven.com/a/corrugated_iron_02 | tex/corrugated_iron_02_diff.webp, corrugated_iron_02_nor.webp, corrugated_iron_02_arm.webp | 1K maps recompressed to WebP |
| damaged_plaster | texture | https://polyhaven.com/a/damaged_plaster | tex/damaged_plaster_diff.webp, damaged_plaster_nor.webp, damaged_plaster_arm.webp | 1K maps recompressed to WebP |
| decrepit_wallpaper | texture | https://polyhaven.com/a/decrepit_wallpaper | tex/decrepit_wallpaper_diff.webp, decrepit_wallpaper_nor.webp, decrepit_wallpaper_arm.webp | 1K maps recompressed to WebP |
| dirty_concrete | texture | https://polyhaven.com/a/dirty_concrete | tex/dirty_concrete_diff.webp, dirty_concrete_nor.webp, dirty_concrete_arm.webp | 1K maps recompressed to WebP |
| green_metal_rust | texture | https://polyhaven.com/a/green_metal_rust | tex/green_metal_rust_diff.webp, green_metal_rust_nor.webp, green_metal_rust_arm.webp | 1K maps recompressed to WebP |
| mossy_rock | texture | https://polyhaven.com/a/mossy_rock | tex/mossy_rock_diff.webp, mossy_rock_nor.webp, mossy_rock_arm.webp | 1K maps recompressed to WebP |
| old_wood_floor | texture | https://polyhaven.com/a/old_wood_floor | tex/old_wood_floor_diff.webp, old_wood_floor_nor.webp, old_wood_floor_arm.webp | 1K maps recompressed to WebP |
| pine_bark | texture | https://polyhaven.com/a/pine_bark | tex/pine_bark_diff.webp, pine_bark_nor.webp, pine_bark_arm.webp | 1K maps recompressed to WebP |
| red_brick_plaster_patch_02 | texture | https://polyhaven.com/a/red_brick_plaster_patch_02 | tex/red_brick_plaster_patch_02_diff.webp, red_brick_plaster_patch_02_nor.webp, red_brick_plaster_patch_02_arm.webp | 1K maps recompressed to WebP |
| rock_boulder_dry | texture | https://polyhaven.com/a/rock_boulder_dry | tex/rock_boulder_dry_diff.webp, rock_boulder_dry_nor.webp, rock_boulder_dry_arm.webp | 1K maps recompressed to WebP |
| roof_slates_02 | texture | https://polyhaven.com/a/roof_slates_02 | tex/roof_slates_02_diff.webp, roof_slates_02_nor.webp, roof_slates_02_arm.webp | 1K maps recompressed to WebP |
| rusty_metal_02 | texture | https://polyhaven.com/a/rusty_metal_02 | tex/rusty_metal_02_diff.webp, rusty_metal_02_nor.webp, rusty_metal_02_arm.webp | 1K maps recompressed to WebP |
| weathered_planks | texture | https://polyhaven.com/a/weathered_planks | tex/weathered_planks_diff.webp, weathered_planks_nor.webp, weathered_planks_arm.webp | 1K maps recompressed to WebP |

## Models made for the game (public/scan/models/made_*.glb)
Procedural meshes and textures generated for this project by the owner with an outside generator; no external model or texture packs. The dog (made_dog.glb) is modelled on the owner's own photographs of his dog. Reduced by tools/made.mjs (textures to 512 or 1024 px WebP, meshopt).

Field set (14 December): made_dog.glb (with a walk), made_oliver_sleep.glb, made_fawn_spotted.glb, made_fawn_plain.glb, made_ham_radio.glb, made_headphones.glb, made_spider.glb, made_sampler.glb, made_small_flame.glb. Original procedural geometry and materials for FALLOW by ChatGPT, based on the supplied equipment references; Oliver uses the owner's dog photographs. The props use fictional markings.

Church dream and depths (14 December): made_angel_vesper.glb, made_angel_vigil.glb, made_angel_requiem.glb, made_candle_lit.glb, made_candle_unlit.glb, made_lighter.glb, made_lighter_flame.glb, made_fish_blackdevil.glb, made_fish_gulper.glb, made_fish_viperfish.glb. The recordings that came with them (CHURCH_03.wav and three stems) are not in the game: they were measured as a reference and the dream is synthesized.

Astra set (15 December): ninety-two models made for the game with an outside generator from the owner's briefs (made_<name>.glb: the two dark figures with their rigs, and ninety things from aerial_rod to watering_can), procedural and weathered, no scans; the four-track among them was not used. The oak that is shaken, its six leaves, the four water drummers and the dew web came the same way on the same day (made_oak.glb, made_oakleaf_*.glb, made_water_drummer_0*.glb, made_dew_web.glb). The helper scripts that came with them were read and not used: the game moves them its own way.

Bench set (15 December): made_bench_drum.glb, made_bench_drone.glb, made_bench_drawer.glb, made_ic_drum.glb, made_ic_drone.glb, and the ten part pictures in public/bench/ (reduced to 256 px). Made for the game with an outside generator from the owner's briefs; visual props only, the wiring shown has no electrical meaning.

Pasture, mirror and remains (16 December): made_cow_chestnut.glb, made_cow_umber.glb, made_growth.glb, made_stem_arch.glb, made_stem_fork.glb, made_flower_stag.glb, made_rib_cage.glb, made_cattle_skull.glb, and new made_figure.glb and made_figure_mirror.glb in place of the first two figures. Made for the game with an outside generator from the owner's briefs.

Owl and tree skeleton (16 December; the water drummers that came with them were replaced in 0.52 by `grown/drummer.glb`): made_owl.glb, made_skeleton_tree.glb. Made for the game with an outside generator from the owner's briefs.

Lean-to (15 December): made_lean_to.glb, made for the game by the owner; it stands over the bedroll at camp in place of the drawn tarp.

Foley collection (17 December): twenty-seven models (made_pumpkin_whole.glb to made_hand_saw.glb: pumpkins, gourds, stalks, ice, icicle, gravel, tray, bow and its hair, cane reed, cup mouthpiece, cloth, strap, saw). Made for the game with an outside generator from the owner's briefs.

Smoke lyrist (17 December): made_smoke_lyrist.glb, made for the game with an outside generator from the owner's brief. Its eight-second clip is silent; the notes are made in the game.

Moor (18 December): made_dark_buck.glb, made_brown_rabbit.glb, made_plastic_sheet_01 to 03.glb, and a new made_washing_machine.glb in place of the first. Made for the game with an outside generator from the owner's briefs. The buck was replaced on 19 December by a second one (walk, run, graze, idle; neck, jaw and ears).

Moths, web, carcass (18 December): made_moth_cluster.glb; a new made_dew_web.glb in 36 wedges in place of the first (no longer used since 24 December: the web is grown in code, src/game/orbweb.js); made_carcass.glb. Made for the game with an outside generator from the owner's briefs. The lamp post that came with the moths is not used: the lamp in the yard is kept as it was.

The one in the grass (19 December): made_the_gleaner.glb (a kneeling man, two clips: feed, noticed). Made for the game with an outside generator from the owner's briefs. The pumpkin beside him is made_pumpkin_collapsed.glb, already here. The sound that came with it (Stare.wav) is not in the game: it was measured, and what is heard is made in the engine.

The island, first batch (21 December 2026): seventy-three models made for the game with an outside generator from the owner's briefs (docs/island/MODELS.md); what was done to each is in docs/island/models-in.md. All of them are painted from nine small pictures that came with them. The second batch from the same generator (the same day) replaced 29 of them; which, and why, is in docs/island/models-in.md under "Second batch". Batch 04 (the same day) replaced the four beings, the five players and the frog with the versions the owner chose, and added a frog in fewer triangles ("Batch 04" there). A line a file:

made_boat.glb: made for the game.  
made_dock_timber.glb: made for the game.  
made_dock_concrete.glb: made for the game.  
made_drowned_tree_a.glb: made for the game.  
made_drowned_tree_b.glb: made for the game.  
made_drowned_tree_c.glb: made for the game.  
made_water_stakes.glb: made for the game.  
made_being_arch.glb: made for the game.  
made_being_column.glb: made for the game.  
made_being_basin.glb: made for the game.  
made_being_lattice.glb: made for the game.  
made_player_skins.glb: made for the game.  
made_player_lyre.glb: made for the game.  
made_player_bow.glb: made for the game.  
made_player_reed.glb: made for the game.  
made_player_harp.glb: made for the game.  
made_inst_skins.glb: made for the game.  
made_inst_lyre.glb: made for the game.  
made_inst_lowbow.glb: made for the game.  
made_inst_reed.glb: made for the game.  
made_inst_tableharp.glb: made for the game.  
made_inst_tableharp_half_a.glb: made for the game.  
made_inst_tableharp_half_b.glb: made for the game.  
made_cave_mouth.glb: made for the game.  
made_cave_chamber.glb: made for the game.  
made_crystal_cluster_a.glb: made for the game.  
made_crystal_cluster_b.glb: made for the game.  
made_crystal_cluster_c.glb: made for the game.  
made_crystal_tools.glb: made for the game.  
made_house_ranch.glb: made for the game.  
made_house_split.glb: made for the game.  
made_house_twostorey.glb: made for the game.  
made_house_shut_a.glb: made for the game.  
made_house_shut_b.glb: made for the game.  
made_house_shut_c.glb: made for the game.  
made_school.glb: made for the game.  
made_streetlight_sodium.glb: made for the game.  
made_streetlight_mercury.glb: made for the game.  
made_mailbox_set.glb: made for the game.  
made_car_sedan.glb: made for the game.  
made_car_wagon.glb: made for the game.  
made_car_pickup.glb: made for the game.  
made_bicycles.glb: made for the game.  
made_yard_set.glb: made for the game.  
made_home_set.glb: made for the game.  
made_office_shell.glb: made for the game.  
made_office_machines.glb: made for the game.  
made_office_set.glb: made for the game.  
made_mall_exterior.glb: made for the game.  
made_mall_interior.glb: made for the game.  
made_mall_set.glb: made for the game.  
made_tree_buttress_a.glb: made for the game.  
made_tree_buttress_b.glb: made for the game.  
made_tree_buttress_c.glb: made for the game.  
made_tree_strangler.glb: made for the game.  
made_tree_stilt.glb: made for the game.  
made_tree_fern_a.glb: made for the game.  
made_tree_fern_b.glb: made for the game.  
made_big_leaf_set.glb: made for the game.  
made_hanging_set.glb: made for the game.  
made_fungus_set.glb: made for the game.  
made_suburb_plants.glb: made for the game.  
made_bird_streetlamp.glb: made for the game.  
made_bird_wader.glb: made for the game.  
made_bird_canopy.glb: made for the game.  
made_glider.glb: made for the game.  
made_lamp_swarm.glb: made for the game.  
made_frog_glass.glb: made for the game.  
made_frog_glass_low.glb: made for the game (batch 04: the same frog in fewer triangles).  
made_pool_fish.glb: made for the game.  
made_office_screen_figure.glb: made for the game.  
made_island_litter.glb: made for the game.  
made_fire_ring_island.glb: made for the game.  
made_field_computer.glb: made for the game.


made_warehouse.glb, made_manor.glb, made_lab.glb, made_church.glb, made_water_tower.glb, made_greenhouse.glb, made_substation.glb, made_mast_base.glb, made_underpass.glb, made_tunnel_mouth.glb, made_culvert.glb, made_boat_shed.glb, made_heron.glb, and the photocopier, mannequin, payphones and two planters now in made_office_machines.glb and made_mall_set.glb: Fallow mainland and island source models, procedural geometry and materials, December 2026. Made for the game.

## The remaster (December 2026), `public/scan/grown/`

- `hand_right.glb`: the shape and skin weights of the bare hand from the generic hand of the WebXR Input Profiles (`@webxr-input-profiles/assets` 1.0.20, MIT License, (c) 2019 Amazon); the forearm, skeleton, gloves, nails, sleeve and pictures made for the game (`tools/blender/hands.py`).
- `recorder.glb`: made for the game (`tools/blender/recorder.py`).
- `bough_spruce_*`, `spray_*`: grown and rendered for the game (`tools/blender/boughs.py`).
- Physics: Rapier (`@dimforge/rapier3d-compat`, Apache License 2.0).

New flesh for the living (23 December, scan/grown): figure.glb, mirror.glb, gleaner.glb, rabbit.glb, cow_chestnut.glb, cow_umber.glb, heron.glb, owl.glb. Sculpted for the game in code (`tools/blender/sculpt.py`, `creatures.py`, `folk.py`, run in Blender) and put on the skeletons and clips of the made models of the same names above (`tools/beings-reskin.mjs`), whose own bodies are no longer shipped; the models as they came are in the sources repository. dog_feral.glb, crow.glb, lanternfish.glb: sculpted and jointed here in the same way, from nothing else. The jellyfish, the shoals of the dream, the flock, the smoke and every coat of hair, feather, scale and skin are drawn in code. Made for the game.

The church organ (26 December, scan/grown): organ.glb, organ_low.glb. Made for the game in code (`tools/blender/organ.py`, packed by `tools/organ-pack.mjs`). Its oak is `oak_veneer_01` from Poly Haven (CC0), worked over by `tools/oak.py` into quarter-sawn boards with flecks, pores and old varnish.
