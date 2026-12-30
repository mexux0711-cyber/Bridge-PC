# Bedrock definition audit

Generated with `python bedrock/audit.py report`. Run `scan` separately on each final APK and portable ZIP, then use `compare` to verify identical package entries. See [the update guide](README.md) for commands and [source conflicts](EVIDENCE.md) for evidence and limits.

Editor target **1.26.70**. Package content SHA-256 `83f29665143083f3693bbee6eb5fd03fe81a1f57872c2681a00424359cfca2d0`. 2,476 schema documents across 68 families, 26,136 reference occurrences, 0 unresolved, 0 external. 73 declaration files, including custom components.

[Stable samples](https://github.com/Mojang/bedrock-samples/tree/v1.26.70.3) v1.26.70.3 and [stable schemas](https://github.com/Mojang/bedrock-schemas/tree/v1.26.70.3) v1.26.70.3 contain 1,134 metadata schema documents, 2,927 JSON schemas and forms combined and 99 script module metadata files. Preview samples v1.27.0.22-preview and Preview schemas v1.27.0.20-preview remain separate. Different build numbers cannot establish feature parity.

## Registry differences

Counts identify review candidates. An editor-only property may be a compatibility alias. A Mojang-only name can be an internal, legacy, dynamic, experimental or removed feature. Unions collapse conditional branches. Never remove or add keys from counts alone.

| Kind | Editor | Numbered metadata | Only editor | Only Mojang | Types | Presence¹ | Defaults | Required | Bounds | Enums |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| block | 47 | 53 | 5 | 11 | 10 | 31 | 44 | 14 | 13 | 11 |
| entity | 404 | 407 | 14 | 17 | 107 | 706 | 556 | 44 | 289 | 63 |
| item | 48 | 44 | 4 | 0 | 3 | 11 | 54 | 10 | 18 | 14 |
| biome | 25 | 15 | 11 | 1 | 0 | 13 | 1 | 10 | 4 | 4 |

¹ Presence includes component names, first-level fields and nested material properties. A missing type annotation is inconclusive. Bounds combine numeric minimum/maximum and array minItems/maxItems. Defaults and bounds can be implicit. Full paths and value-set differences are in the local `build/bedrock/findings.json` output.

### Block

Numbered registry `server/block_components/1.26.70/Block Components.json`.

- Editor only — `minecraft:block_light_absorption`, `minecraft:block_light_filter`, `minecraft:custom_components`, `minecraft:destroy_time`, `minecraft:explosion_resistance`
- Numbered metadata only — `minecraft:breathability`, `minecraft:on_fall_on`, `minecraft:on_interact`, `minecraft:on_placed`, `minecraft:on_player_destroyed`, `minecraft:on_player_placing`, `minecraft:on_step_off`, `minecraft:on_step_on`, `minecraft:queued_ticking`, `minecraft:random_ticking`, `minecraft:unit_cube`
- Extra names in the stable archive’s beta registry — `minecraft:climbable`
- Extra names in the Preview archive’s numbered registry — None

### Entity

Numbered registry `server/entity/1.26.70/Entity component definitions.json`.

- Editor only — `minecraft:behavior.feeling_happy`, `minecraft:behavior.follow_target_captain`, `minecraft:behavior.recieve_love`, `minecraft:behavior.rising`, `minecraft:behavior.scenting`, `minecraft:body_rotation_axis_aligned`, `minecraft:dash`, `minecraft:foot_size`, `minecraft:input_air_controlled`, `minecraft:lookat`, `minecraft:pushable`, `minecraft:remove_in_peaceful`, `minecraft:scaffolding_climber`, `minecraft:wind_burst`
- Numbered metadata only — `minecraft:absorption`, `minecraft:balloon`, `minecraft:bucketable`, `minecraft:can_power_jump`, `minecraft:entity_armor_equipment_slot_mapping`, `minecraft:is_pregnant`, `minecraft:luck`, `minecraft:memory_behavior.flee_threat`, `minecraft:memory_behavior.follow_target`, `minecraft:memory_sensor.game_event`, `minecraft:memory_sensor.in_range_of_entity`, `minecraft:movement.dolphin`, `minecraft:player.hunger`, `minecraft:underwater_mount_breathing`, `minecraft:uses_legacy_ambient_sounds`, `minecraft:uses_legacy_friction`, `minecraft:wither_target_highest_damage`
- Extra names in the stable archive’s beta registry — `minecraft:entity_rotation_always_follows_head`, `minecraft:spherical_look_control`, `minecraft:time_marker_sensor`
- Extra names in the Preview archive’s numbered registry — `minecraft:immovable`

### Item

Numbered registry `server/item/1.26.70/Item Components.json`.

- Editor only — `minecraft:custom_components`, `minecraft:foil`, `minecraft:max_damage`, `minecraft:use_duration`
- Numbered metadata only — None
- Extra names in the stable archive’s beta registry — None
- Extra names in the Preview archive’s numbered registry — None

### Biome

Numbered registry `server/biome/1.26.30/Biome Components.json`.

- Editor only — `minecraft:capped_surface`, `minecraft:consolidated_features`, `minecraft:forced_features`, `minecraft:frozen_ocean_surface`, `minecraft:ignore_automatic_features`, `minecraft:mesa_surface`, `minecraft:nether_generation_rules`, `minecraft:nether_surface`, `minecraft:surface_parameters`, `minecraft:swamp_surface`, `minecraft:the_end_surface`
- Numbered metadata only — `minecraft:multinoise_generation_rules`
- Extra names in the stable archive’s beta registry — None
- Extra names in the Preview archive’s numbered registry — None

## Block material routes

The base and permutation routes match at each checked file format. The 1.21.50 row includes the Upcoming Creator Features branch. Numeric bounds apply only to numbers. The JSON worker test checks completion values with experiments disabled.

| Format | Ambient occlusion types | Default | Minimum | Maximum |
| --- | --- | --- | --- | --- |
| 1.20.80 | boolean | true | — | — |
| 1.21.50 | boolean, number | true | 0 | 10 |
| 1.21.60 | boolean, number | true | 0 | 10 |
| 1.21.80 | boolean, number | true | 0 | 10 |
| 1.26.10 | boolean, number | true | 0 | 10 |
| 1.26.20 | number | 1 | 0 | 10 |
| 1.26.50 | number | 1 | 0 | 10 |
| 1.26.70 | number | 1 | 0 | 10 |

## Root schema comparisons

These comparisons cover root keys and one further level of fields where Mojang publishes a corresponding index. Partial indexes can describe only one variant, such as a single recipe. Alternate versions, wildcard properties and non-JSON semantics require review.

| Editor family | Mojang index | Explicit editor keys | Explicit upstream keys | Rule deltas |
| --- | --- | ---: | ---: | ---: |
| block | bp/blocks | 3 | 2 | 3 |
| entity | bp/entities | 3 | 2 | 2 |
| item | bp/items | 2 | 2 | 2 |
| biome | bp/biomes | 2 | 2 | 1 |
| feature | bp/features | 27 | 31 | 146 |
| featureRule | bp/feature_rules | 2 | 3 | 5 |
| recipe | bp/recipes | 9 | 2 | 9 |
| spawnRule | bp/spawn_rules | 2 | 2 | 2 |
| lootTable | bp/loot_tables | 1 | 1 | 0 |
| voxelShape | bp/voxel_shapes | 2 | 2 | 3 |
| animation | bp/animations | 2 | 2 | 0 |
| animationController | bp/animation_controllers | 2 | 2 | 0 |
| manifest | rp/manifest | 9 | 7 | 24 |
| attachable | rp/attachables | 2 | 2 | 2 |
| geometry | rp/models | 3 | 3 | 5 |
| clientEntity | rp/entity | 2 | 3 | 3 |
| renderController | rp/render_controllers | 2 | 1 | 1 |
| particle | rp/particles | 2 | 2 | 2 |
| soundDefinition | rp/sounds | 2 | 4 | 3 |
| ui | rp/ui | 1 | 1 | 0 |
| biomesClient | rp/biomes_client | 1 | 1 | 0 |
| blockCulling | rp/block_culling | 2 | 2 | 1 |
| fog | rp/fogs | 2 | 2 | 0 |
| tradeTable | bp/trading | 1 | 9 | 10 |
| dialogue | bp/dialogue | 2 | 2 | 0 |

## Vanilla observations

7,771 strict UTF-8 JSON pack files parsed in memory, 261 skipped, including JSONC. No vanilla files are packaged by this audit. The tables count component occurrences in base components, permutations and component groups. Sample format versions take precedence over the repository release tag.

| Component | File version | Shape | Occurrences |
| --- | --- | --- | ---: |
| block/minecraft:tags | 1.26.50 | array | 48 |
| block/minecraft:tags | 1.26.60 | array | 48 |
| block/minecraft:tags | 1.26.70 | array | 26 |
| item/minecraft:tags | 1.26.30 | object | 1 |
| item/minecraft:tags | 1.26.50 | object | 1 |
| biome/minecraft:tags | 1.21.110 | object | 43 |
| biome/minecraft:tags | 1.26.0 | object | 21 |
| biome/minecraft:tags | 1.26.30 | object | 1 |
| biome/minecraft:tags | 1.26.50 | object | 16 |
| biome/minecraft:tags | 1.26.70 | object | 9 |
| entity/minecraft:timer/time | 1.26.0 | array | 1 |
| entity/minecraft:timer/time | 1.26.0 | number | 1 |
| entity/minecraft:timer/time | 1.26.30 | number | 2 |
| entity/minecraft:timer/time | 1.26.70 | object | 4 |

## Molang and Script API

- queries — 319 official, 327 unique packaged enum names across formats. Missing by exact spelling — `query.all`, `query.any`, `query.armor_damage_slot`, `query.cardinal_block_face_placed_on`, `query.debug_output`, `query.fuse_time`, `query.has_all_biome_tags`, `query.has_any_biome_tags`, `query.has_head_gear`, `query.head_is_in_water`, `query.in_range`, `query.is_crawling`, `query.is_laying`, `query.sleep_rotation`
- math_functions — 61 official, 59 unique packaged enum names across formats. Missing by exact spelling — `math.copy_sign`, `math.ease_in_out_quad`, `math.sign`
- Numbered and beta `server` / `server-ui` 2.x metadata without a matching mobile declaration filename — None

An enum match cannot validate Molang language context, target version, argument count or return type. File names do not establish Script API availability. Check dependency-aware script diagnostics and declaration content.

## Complete local inventory

All schema documents are walked, including shared references, version branches and experimental data. Counts include repeated declarations and version snapshots. The inventory covers nested declarations even where no equivalent Mojang schema exists. It does not prove full runtime support.

| Family | Documents | Property declarations | Refs | Enum nodes | Required lists | Default nodes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| aimAssistCategories | 11 | 40 | 30 | 25 | 22 | 0 |
| aimAssistPreset | 11 | 41 | 38 | 28 | 26 | 0 |
| animation | 18 | 7 | 4 | 9 | 1 | 0 |
| animationController | 22 | 8 | 8 | 10 | 1 | 0 |
| atmosphereSettings | 8 | 37 | 40 | 23 | 22 | 0 |
| attachable | 61 | 22 | 29 | 30 | 3 | 1 |
| biome | 70 | 541 | 417 | 38 | 64 | 0 |
| biomesClient | 5 | 9 | 4 | 2 | 0 | 0 |
| block | 334 | 2422 | 1846 | 224 | 186 | 205 |
| blockCulling | 5 | 54 | 33 | 31 | 24 | 0 |
| cameraPreset | 12 | 244 | 58 | 46 | 31 | 6 |
| clientAnimation | 14 | 25 | 26 | 8 | 3 | 0 |
| clientAnimationController | 22 | 22 | 21 | 10 | 1 | 0 |
| clientBiome | 58 | 203 | 176 | 32 | 27 | 0 |
| clientBlock | 5 | 28 | 17 | 3 | 1 | 0 |
| clientEntity | 62 | 132 | 133 | 45 | 27 | 4 |
| clientItem | 9 | 13 | 5 | 6 | 1 | 0 |
| clientLang | 4 | 0 | 0 | 4 | 0 | 0 |
| clientManifest | 4 | 0 | 0 | 2 | 0 | 0 |
| clientSound | 7 | 23 | 20 | 3 | 0 | 0 |
| colorGradingSettings | 10 | 54 | 40 | 26 | 21 | 0 |
| craftingItemCatalog | 8 | 27 | 26 | 20 | 18 | 0 |
| cubemapSettings | 6 | 26 | 19 | 18 | 17 | 0 |
| dialogue | 6 | 16 | 8 | 2 | 4 | 0 |
| dimension | 5 | 30 | 24 | 19 | 21 | 0 |
| entity | 908 | 23034 | 19104 | 237 | 94 | 2526 |
| feature | 62 | 1143 | 634 | 64 | 14 | 0 |
| featureRule | 9 | 15 | 10 | 6 | 1 | 0 |
| flipbookTexture | 9 | 8 | 1 | 4 | 0 | 0 |
| fog | 8 | 100 | 44 | 38 | 21 | 0 |
| function | 10 | 0 | 0 | 10 | 0 | 0 |
| general | 83 | 223 | 137 | 152 | 0 | 1 |
| geometry | 27 | 331 | 245 | 38 | 24 | 6 |
| item | 204 | 1752 | 1295 | 77 | 46 | 139 |
| itemTexture | 9 | 7 | 5 | 4 | 1 | 0 |
| jigsawStructure | 19 | 79 | 55 | 30 | 22 | 0 |
| lang | 1 | 0 | 0 | 1 | 0 | 0 |
| langDef | 1 | 0 | 1 | 0 | 0 | 0 |
| lightingSettings | 7 | 45 | 37 | 23 | 22 | 0 |
| localLightSettings | 2 | 22 | 20 | 18 | 18 | 0 |
| lootTable | 8 | 131 | 23 | 8 | 36 | 0 |
| manifest | 1 | 96 | 9 | 12 | 53 | 3 |
| material | 1 | 46 | 23 | 10 | 2 | 0 |
| molang | 32 | 0 | 29 | 31 | 0 | 0 |
| musicDefinition | 5 | 3 | 1 | 2 | 0 | 0 |
| particle | 52 | 246 | 199 | 61 | 41 | 0 |
| pbrFallbackSettings | 2 | 32 | 28 | 21 | 22 | 0 |
| pointLightSettings | 2 | 25 | 25 | 21 | 22 | 0 |
| processorList | 35 | 106 | 81 | 33 | 58 | 0 |
| project | 24 | 0 | 0 | 5 | 0 | 0 |
| recipe | 42 | 267 | 359 | 98 | 20 | 0 |
| renderController | 7 | 64 | 61 | 42 | 41 | 3 |
| shadowSettings | 2 | 26 | 24 | 22 | 22 | 2 |
| skins | 1 | 7 | 0 | 2 | 1 | 0 |
| soundDefinition | 6 | 12 | 3 | 3 | 1 | 0 |
| spawnRule | 32 | 146 | 117 | 40 | 32 | 1 |
| splashes | 1 | 8 | 0 | 0 | 1 | 1 |
| structure | 2 | 0 | 0 | 2 | 0 | 0 |
| structureSet | 9 | 39 | 31 | 28 | 28 | 0 |
| templatePool | 20 | 57 | 42 | 20 | 23 | 0 |
| terrainTexture | 9 | 15 | 8 | 4 | 1 | 0 |
| textureSet | 2 | 10 | 15 | 0 | 2 | 0 |
| tick | 1 | 1 | 1 | 0 | 1 | 0 |
| tradeTable | 3 | 29 | 9 | 1 | 1 | 0 |
| ui | 1 | 398 | 330 | 37 | 2 | 72 |
| volume | 21 | 76 | 65 | 48 | 45 | 0 |
| voxelShape | 7 | 23 | 18 | 16 | 15 | 0 |
| waterSettings | 12 | 93 | 25 | 19 | 16 | 0 |
