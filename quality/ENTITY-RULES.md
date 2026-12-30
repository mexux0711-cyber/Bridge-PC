# Entity Designer behavior packs

The [rule catalog](../app/assets/entity-rules.js) builds a fresh Bedrock entity from an editable model. Its nine starting points are blank, small golem, peaceful, hostile, pet, companion, decoration, flying and aquatic. Resetting a template creates a new model. Template names and dormant choices belong in the editor record outside the two packs.

## Compatibility

The target is the project's game version. The generated entity uses the latest reviewed format at or below that target. This allows a project to select a newer release without automatically enabling every new parser. The numeric bounds on the editor controls are supported authoring ranges. Bedrock accepts some values outside those ranges.

| Project target | New BP format | Relevant behavior |
| --- | --- | --- |
| 1.20.80 through 1.20.x | 1.20.80 | Same-species breeding uses a mate, baby and birth event. |
| 1.21.0 through 1.21.79 | 1.21.0 | Preserves the original small golem layout. |
| 1.21.80 through 1.21.129 | 1.21.80 | Enables mob family filters and a preferred actor type. |
| 1.21.130 through 1.25.x | 1.21.130 | Keeps item IDs and the older birth event. |
| 1.26.0 through 1.26.29 | 1.26.0 | Separate offspring component and legacy push flags. |
| 1.26.30 through 1.26.69 | 1.26.30 | Separate block and entity push components. |
| 1.26.70 and later | 1.26.70 | Current reviewed target. Later games display a warning. |

The last row follows the [project's stable pins](../bedrock/review/sources.json) and the [26.70 changelog](https://www.minecraft.net/en-us/article/minecraft--bedrock-edition-26-70-changelog). Earlier formats use the [1.20.80 cow](https://github.com/Mojang/bedrock-samples/blob/v1.20.80.5/behavior_pack/entities/cow.json) and [1.21.130 wolf](https://github.com/Mojang/bedrock-samples/blob/v1.21.130.3/behavior_pack/entities/wolf.json) as references. The [1.21.80 update](https://www.minecraft.net/en-us/article/minecraft-bedrock-edition-1-21-80) added follow filters and type preferences. Older targets can follow nearby mobs without those options.

There are two version details worth preserving when updating this catalog.

- The [breeding migration note](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_breedable?view=minecraft-bedrock-stable) refers to `minecraft:offspring_data`. For 1.26 definitions the generator follows the [dedicated offspring reference](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_offspring?view=minecraft-bedrock-stable) and [pinned cow](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/behavior_pack/entities/cow.json), which use `minecraft:offspring` with an `offspring_pairs` map. A separate baby group prevents immediate breeding and applies half the configured scale. Growth switches to the adult group.
- The [1.26.10 notes](https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.10?view=minecraft-bedrock-stable) split the push flags. The [1.26.30 notes](https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.30?view=minecraft-bedrock-stable) list the entity component among features leaving experiments. New definitions targeting 1.26.10 or 1.26.20 conservatively use format 1.26.0. Existing definitions at 1.26.10 or later retain their declared format and use the split shape when editing these fields.

## Interactions and priorities

The editor emits native navigation, movement and goal components. A lower priority number runs first for goals competing over the same action. Staying afloat and staying seated take priority over fleeing, melee and breeding. Owner following precedes item attraction and following a nearby mob. Wandering has lower priority than directed travel. The original golem keeps priority 6 for walking if these tasks are absent.

- Brisa uses [tempt](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitygoals/minecraftbehavior_tempt?view=minecraft-bedrock-stable) with an array containing `minecraft:apple`. Holding an apple attracts her. Feeding and taming have separate controls. [Follow mob](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitygoals/minecraftbehavior_follow_mob?view=minecraft-bedrock-stable) can limit candidates by family. Its type preference allows other qualifying mobs. Tags refer to Bedrock families, which may differ from the entity ID.
- Flight follows the [parrot](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/behavior_pack/entities/parrot.json) movement and navigation pattern. Swimming follows the [salmon](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/behavior_pack/entities/salmon.json) pattern with underwater speed, generic water navigation and water breathing. Still mode omits travel, combat and breeding. Gravity and pushes remain independent.
- [Melee](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitygoals/minecraftbehavior_melee_attack?view=minecraft-bedrock-stable) needs a target and attack damage. The attack interval is a cooldown in seconds. Owner-only defenders receive attack components after taming. The [wolf](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/behavior_pack/entities/wolf.json) demonstrates wild and tamed groups, ownership checks at birth, sitting and owner defense. A companion responds to attackers who hurt its owner.
- A [held-item interaction](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_interact?view=minecraft-bedrock-stable) sets the client-synchronized [boolean property](https://learn.microsoft.com/en-us/minecraft/creator/documents/introductiontoentityproperties?view=minecraft-bedrock-stable) `<namespace>:bridge_interaction` for two seconds. A one-shot [timer](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_timer?view=minecraft-bedrock-stable) resets the property and removes its group. Add an interaction sound or particle in the resource editor for visible or audible feedback. The item remains in the hand.

## Checks and limits

Run `node v3/entity-rules-test.cjs` and `node v3/entity-test.cjs` from the repository root. The tests cover version boundaries, identity after serialization and reloading, event and group links, invalid combinations, suggested fixes, the project's static Bedrock checks and legacy golems. The editor reads simple direct components and its own named groups. It avoids merging unrelated groups, complex filters, multiple item choices or custom life cycles. Use the code editor for these definitions. Canonical comparisons preserve an existing file's format and leave unrelated changes to the project adapter's conflict checks.

These checks do not run Minecraft. Verify path selection, ownership, attack timing, births, growth, interactions and resource playback inside Bedrock on the intended version. A game test is especially important for combinations such as aquatic or flying pets. No Script API, external pack, or vanilla resource redistribution is required for these behaviors.

## Server checks for generated behaviors

The test server was Bedrock Dedicated Server 1.26.71.1, with a fresh world and an empty allowlist. Three tests now cover cases where a document can round-trip through the editor and still fail inside the engine.

- A flying actor uses `avoid_damage_blocks` on `minecraft:navigation.fly`. The server rejected the same member on `minecraft:behavior.random_fly` in a 1.26.70 file.
- For a two-second item interaction, the 1.26.70 parser rejected the scalar `time: 2` in the generated timer group. Use equal endpoints `{"min":2,"max":2}` from 1.26.50 when creating this group. Preserve older scalar durations and unrelated existing data.
- For an invulnerable entity, use `"no"` in the damage sensor from format 1.21.40. The server logged a type error for boolean false at 1.21.80 and 1.21.130. See the [1.21.40 change to damage sensors](https://www.minecraft.net/fr-ca/article/minecraft-1-21-40-bedrock-changelog).

In the final run the engine accepted 91 summons. The sample included each of the nine templates and four combinations covering ownership and breeding, combat, following and damage protection across seven generated formats. This tests parsing and spawning under one engine version. It cannot establish pathfinding, tame responses or the behavior of historical clients.
