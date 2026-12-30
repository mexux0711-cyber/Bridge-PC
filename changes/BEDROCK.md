# Bedrock schema corrections and migration guide

Superior Bridge uses the same reviewed format boundaries in the editor package and local Project Diagnostics. See the [component inventory](../bedrock/AUDIT.md) for the wider audit and the [review process](../bedrock/README.md) for upstream changes.

## Choose the right file format

The file's own `format_version` controls parsing. A 1.26.10 file in a 1.26.70 project keeps its older rules. The project target and pack minimum provide context when a file lacks a usable format. An inferred version never authorizes a quick fix. A migration preview can explicitly evaluate a different format. A future version uses the latest applicable definitions, with provisional diagnostics and no automatic shape edits. An update to the editor or the definitions does not change files in the project.

## Changes by context

| Boundary | Location | Reviewed behavior |
| --- | --- | --- |
| 1.21.50 / 1.21.60 | Block materials | Number input for `ambient_occlusion` was experimental under Upcoming Creator Features in 1.21.50. The mixed numeric and boolean format is stable from 1.21.60. |
| 1.21.80 | Base block visuals | If either `minecraft:geometry` or `minecraft:material_instances` is declared, include the other. A permutation can inherit the other component. |
| 1.26.0 | Geometry | Offer `minecraft:geometry.full_block_v1` for the original down-face orientation. |
| 1.26.20 | Block materials | Shadow intensity accepts numbers from 0 through 10 and defaults to 1.0. Face dimming remains boolean. The same material schema serves named instances, faces, item visuals and embedded visuals. |
| 1.26.20 | Block description and permutations | Require a category in a declared menu category. Omit empty groups. Declare flower pottability in the base only. |
| 1.21.130 | Block `minecraft:connection_rule.enabled_directions` | A list of cardinal directions. Upcoming Creator Features is relevant before 1.26.0. |
| 1.21.130 | Entity movement | Suggest `minecraft:vertical_movement_action` with the correct namespace in the four affected source indexes. Review any project using the misspelled namespace before renaming it. |
| 1.26.20 | Block components and permutations | `"minecraft:tags": ["dr:wood"]`. Each entry has a namespace. The old standalone `tag:` keys no longer declare tags here. Block entities belong only in the base components. |
| 1.26.50 | Entity components and component groups | A timer range uses `"time": {"min": 2, "max": 5}`. The editor still accepts numeric constants. Use `randomInterval` and `looping` as booleans. |
| 1.26.60 | Attack and trading | `damage` accepts a number or a min/max object. `cured_discount` and `max_cured_discount` require integer min/max objects. Review discount semantics by hand. |
| 1.26.60 | Transformation | Use an object for `delay`. Its value, block radius and block maximum must be non-negative. Both probabilities range from zero to one. Sound fields take arrays. |
| 1.26.60 | Other entity components | Validate buoyant movement choices and liquid block IDs or descriptors. Check lists for shareables, object entries for healable, and lists of effect objects. |
| 1.26.70 | Block collision box arrays | Suggest min/max coordinates. Review older origin/size coordinates before migration. Arrays accept 1–32 boxes. Shape IDs need the Voxel Shapes experiment. |
| All supported targets | Project references | Repair the broken voxel shape identifier reference. Index modern block tag arrays from base components and permutations alongside the legacy tag cache. |

**Items and biomes** keep the nested form `"minecraft:tags": {"tags": ["dr:wood"]}` in their supported formats. The index still offers tag completions while allowing creators to declare new names. The entity tags exposed by Script API nodes refer to actors and are unaffected.

**Timers** may use a weighted list such as `"random_time_choices": [{"value": 2, "weight": 3}, {"value": 5}]`. Choose either weighted times or `time`. An event can use a string or an event object with an optional target. Keep the event ID and component group intact when changing the range. Existing legacy entity presets explicitly declare 1.13.0 or 1.16.0. Their legacy timer pairs remain valid for those formats.

## Review changes

1. Save the project and run Project Diagnostics. To evaluate an upgrade, preview the desired format and check compatibility messages first.
2. Compare each proposed edit. A single-property block tag wrapper or a numeric timer pair in ascending order can be converted without dropping values. Extra fields, conflicting time sources and invalid numbers require review. Unwrapping comments outside the list is deliberately skipped.
3. Select the intended changes, keep the backup and rerun diagnostics. Verify custom tags, events and in-game behavior in a separate test world. Undo if necessary.

The workshop checks generated behavior pack JSON before offering a write. Reopening an older card keeps its declared format and output. Visual flows generate JavaScript and use the Script API checks. They do not translate player tags into block component data.

## Classic block presets and completions

The original pinned `dev.zip` had no separate Basic Block preset. Blank and Ore used a fixed 1.20.80 format for every newer project and assigned textures through the resource pack's `blocks.json`. Custom Geometry already had the pair. The simple explorer file had empty format and identifier strings. The original Monaco worker offered true and false at the material shadow value even in 1.26.50. The component index led back to the 1.26.0 union schema. The archive contained no separate snippet defining that value.

[block_presets.py](block_presets.py) adapts the verified input during preparation. Blank, Basic, Ore and Custom Geometry use the selected project format from 1.20.80 onward and write a matching atlas key and material. Basic adds category, sound and render choices. Ore keeps its world generation file versions and converts its one-second mining time to 20 ticks from 1.26.70. The simple explorer file remains a behavior-only starter with a namespaced identifier and no texture dependency. Earlier version-specific presets still have their own formats. Future targets use the current reviewed fallback for new files. No existing files are rewritten on launch.

The editor reads preset directory entries in archive order. Create every parent before its files. [block-editor.js](block-editor.js) supplies the inherited template substitutions and offers the missing visual component in the text and tree editors. The suggestion shows the texture name and render method before insertion. It uses a verified opaque alias when available. Otherwise it labels the example with vanilla cobblestone. A suggestion never silently edits the block. Resource strings are inserted as JSON data.

The [material reference](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/blockcomponents/minecraftblock_material_instances?view=minecraft-bedrock-stable) and [26.20 notes](https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.20?view=minecraft-bedrock-stable) establish the dependency and numeric boundary. The [geometry reference](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/blockcomponents/minecraftblock_geometry?view=minecraft-bedrock-stable) describes face orientation. Check the [26.70 changelog](https://www.minecraft.net/en-us/article/minecraft--bedrock-edition-26-70-changelog) when reviewing the mining field.

## Evidence and conflicts

- The [1.26.20 format notes](https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.20?view=minecraft-bedrock-stable) and [vanilla block files](https://github.com/Mojang/bedrock-samples/tree/v1.26.70.3/behavior_pack/blocks) agree about tag arrays. The [generated block schema](https://github.com/Mojang/bedrock-schemas/blob/v1.26.70.3/schemas/bp/blocks/block_components.schema.json) describes the array but models the field as an object. The editor follows the versioned rules. [1.26.30 notes](https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.30?view=minecraft-bedrock-stable) explain the restrictions on block entities.
- The [26.60 parser changes](https://www.minecraft.net/en-us/article/minecraft--bedrock-edition-26-60-changelog) place the timer boundary at **1.26.50**. The [sample metadata](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/metadata/json_schemas/server/entity/1.26.60/minecraft_timer.json) is stamped 1.26.60. The [general timer schema](https://github.com/Mojang/bedrock-schemas/blob/v1.26.70.3/schemas/bp/entities/entity_minecraft_timer.schema.json) also admits pairs. Compare [the older bee](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/behavior_pack/entities/bee.json) with [the modern zombie](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/behavior_pack/entities/zombie.json). Equal endpoints are a useful explicit constant. [Microsoft Learn](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_timer?view=minecraft-bedrock-stable) also lists decimal constants and string events. Confirm these alternatives with the exact game version when shipping.
- See the official [connection rule](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/blockcomponents/minecraftblock_connection_rule), [movement action](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_vertical_movement.action?view=minecraft-bedrock-stable), [26.70 changes](https://www.minecraft.net/en-us/article/minecraft--bedrock-edition-26-70-changelog) and [box data](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/metadata/json_schemas/server/block_components/1.26.70/Bounding%20Box%20Data.json). The change log marks origin/size as deprecated. The new metadata lists only min/max. Compatibility diagnostics keep this distinction visible.

## Maintainer checks

The shared data literal in [bedrock-rules.js](../app/assets/bedrock-rules.js) supplies version gates and bounds. [bedrock.py](bedrock.py) parses only that JSON, checks the pinned input shapes and forks only affected schema routes. The JSON worker and tree receive the same generated schemas. A changed upstream anchor should trigger a review before regenerating the shipped package.

Run after preparing the editor assets. For the last command, substitute both locally built files from the same source revision.

```sh
python changes/test_routing.py
node beta9.cjs
node changes/bedrock-test.cjs
node changes/block-worker.cjs
python beta9.py --manifest
python changes/test-packaged.py path/to/Android.apk path/to/Windows-portable.zip
```

The packaged test checks embedded code against the prepared project, compares every decompressed editor-package entry and runs the real Monaco worker, manifest tests and generator diagnostics against each archive separately. The block suite also exercises the packaged tree schema classes with a minimal path adapter and preset scripts with in-memory file handlers. These tests do not execute the APK, install Windows software or prove game-engine behavior. The separate browser tree test uses Chromium in a touch viewport. Android WebView, the installed Windows host and a Minecraft world require separate runtime verification.
