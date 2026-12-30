# Entity behavior model and decision tests

Superior Bridge · IMe and Hirxs · Beta 19

## Choose a target

| Editor target | Available behavior | Limits |
| --- | --- | --- |
| Native, Bedrock 1.21.130 or later | Seven goal-based templates. No script module. | Guided settings and card layout are editable. The graph illustrates intended goals. Bedrock schedules and navigates independently. |
| Script, Bedrock 1.26.0 or later, stable `@minecraft/server` 2.4.0 | Guardian, fleeing creature, interactive NPC and phased boss with editable rules. | Confirm project changes first. Checking distance or visibility cannot guarantee a route. |

These are conservative editor targets. They do not establish when each component first appeared. The [offline model](../app/assets/entity-ai-model.js) lists both profiles. [Generated components](../app/assets/entity-ai-output.js) and the [runtime adapter](../app/assets/entity-ai-runtime.js) describe the exact mapping.

| Native preset | What Bedrock receives |
| --- | --- |
| Guardian | A [nearest attackable target](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitygoals/minecraftbehavior_nearest_attackable_target?view=minecraft-bedrock-stable) goal with a family filter and vision requirement, melee combat, [home](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_home?view=minecraft-bedrock-stable) and a [return goal](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitygoals/minecraftbehavior_move_towards_home_restriction?view=minecraft-bedrock-stable). For explicit alarms, a post-relative pursuit boundary and lost-target decisions, select Script. |
| Companion | Use a bone to tame it. The tamed group enables following and defending the owner. |
| Flee | Avoid the selected family within the configured radius. |
| NPC | Interact to hear a greeting. The native interaction has a two-second cooldown. |
| Merchant | Open the trading screen. Offer one emerald to receive one bread. |
| Boss | Target players. The low-health phase boosts melee approach speed at half health. |
| Vehicle | Mount to activate ground control and dismount to remove it. |

An [entity sensor](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_entity_sensor?view=minecraft-bedrock-stable) reports a condition. A [target nearby sensor](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_target_nearby_sensor?view=minecraft-bedrock-stable) can trigger different events around a target. Neither replaces acquisition by a combat goal. Script waits accumulate elapsed state time. They avoid reattaching [timer components](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_timer?view=minecraft-bedrock-stable) or leaving callbacks armed after a state change.

## Decision contract

The `superior-ai/1` record belongs to one entity. One initial ID selects the starting state. Layout, group labels, comments and display names are omitted by `logic()`. Stable IDs survive rearrangement. The event editor's version 1 rules, player damage filter and cycle prevention remain separate.

The [decision function](../app/assets/entity-ai-machine.js) takes one actor's memory, an observation and elapsed game seconds. It checks outgoing rules once per observation. A smaller priority wins. Equal priorities normally sort by transition ID. Giving one of the tied rules a weight above 1 enables a seeded weighted draw. A winning transition runs exit actions, changes state, resets the state clock and runs entry actions. Movement continues while active. Sound, particle, animation, entity-event and memory writes on the active list fire once upon entry. Each call reports the winner, rejected alternatives, a failed condition where available, target ID, distances and time remaining.

Conditions compare health, health percentage, range, sight, family, type, tag, held item, property, tame status, owner, game time, current state, local memory or rider status. Choose all or any and optionally invert individual checks. An unavailable subject cannot pass a check. Use separate subjects for the creature, its current target, the attacker, owner or interacting player. Entry and exit movement actions request a single adjustment. Target pursuit, melee, fleeing and following require a live actor. Choose existing event, sound, particle and animation identifiers. The preview produces action records and never runs imported code.

The scripted guard records its post and dimension as a dynamic property. Unloading drops its working memory. Reloading restores the saved post when it is still in this dimension, then initializes a fresh machine. Changing dimension establishes a new post. Targets, current state, random sequence, cooldowns, typed memory and pending waits are temporary. An absent target snapshot can mean an unloaded area and starts the grace timer. Confirmed death, disconnection or dimension change invalidate the target immediately when reported. No delayed task can fire from an earlier state. The script uses sampled observations, short-range steering and stall detection. It cannot plan a path around every obstacle.

## Reproduce the checks

Run `node v3/ai-model-test.mjs` at repository root. Pass an extracted assets directory as the first argument to use packaged modules. These are simulator and generated-function checks. They do not certify a native client's pathfinding, visuals, trade screen or controls.

| Case | Input | Expected observation |
| --- | --- | --- |
| A | Zombie at 8 blocks from the guard, hidden then visible. Move the guard to within 2. | Watch, one alert, chase, then one hit per second at most. After leaving reach, a small reentry margin avoids flicker. |
| B | Hide for 2 seconds and restore sight of the same actor. | No new alert or return when the old 3-second deadline passes. |
| C | Hide for 3 seconds. Block the route. Retry after 2 seconds. Move within 2 blocks of the post. | No hidden attacks, return, blocked, retry, watch. Six seconds without meaningful progress also triggers the blocked case. |
| D | Move the target beyond 14 blocks from the post, kill it, disconnect it or change its dimension in separate runs. | Drop the target before another attack. |
| E | Use two guards with separate targets. Repeat with players and simulate unloading. | Only one loses its target. Restore the post and reset transient data on reload. |
| F | Trigger two rules together and close an instant loop. | Verify priority, stable ties and repeatable weighted choice. Reject instant loops, accept the ordinary return path. |

The suite also exercises invalid imports, terminal states, resource references, the other six presets and 160 decisions with exported logic and the same embedded function.

## Dedicated server checks

The optional Windows test uses a separately obtained Bedrock Dedicated Server 1.26.71.1 on the same NTFS volume as the project. Use a fresh, trusted test installation. The harness checks its executable digest and uses hard links to the binary and stock data. No server binaries or game assets belong in the repository. Each run creates an isolated world under `build/qa19/server` with an empty allowlist, online authentication, LAN advertising disabled and an independent test observer pack. It does not edit the original server configuration, connect a player or touch existing worlds.

From the Android source root, replace the server directory and the optional demo path and digest with the reviewed values.

```powershell
python v3/ai-server.py "C:\BDS-test" --profile
python v3/ai-server.py "C:\BDS-test" --demo "Vigia.mcaddon" --sha256 APPROVED_DIGEST
```

The first command builds seven native entities and a scripted guardian using [the Entity Designer planner](ai-server-fixture.mjs). The second accepts the exported **vigia:vigia** scripted demo with its original files. Besides requiring an approved SHA-256, the harness compares the packaged script and entry point with this checkout's generator. Run only locally reviewed examples. A changed generator needs a matching demo.

The server test places a wall between the guard and a slowed zombie eight blocks away, removes the wall, observes combat, removes the target and measures return to the post. A separate zombie tests native combat. The observer reads movement and damage and logs tick numbers. It cannot certify client textures, sound playback, the trading screen, rider controls or a player's interactions. The optional profile compares total process CPU time and wall time over 160 ticks with 0, 10 and 50 scripted guards scanning on a flat platform. Other native fixtures and server tasks stay active. The numbers include server overhead and should not be extrapolated to a phone.

### Development trials on Windows before the final adapter revision

On 2026-12-30, BDS 1.26.71.1 exposed two invalid native interaction definitions. The vehicle needed event identifiers as strings. The NPC now uses the existing synchronized interaction generator. After these fixes, all seven native fixtures and the scripted guard appeared in the observer log with no server content error. The native guardian damaged a zombie on ticks 603, 623, 643 and 677. The scripted guardian hit on ticks 392, 412 and 448, traveled up to 9.932 blocks from its post and returned within 1.845 blocks.

The unmodified UI export of Vigía (SHA-256 `06ef0652cc9484abcba0031c1ad550e5ac7b7e7daf4794f62b5494962126d380`) ran separately. The observer saw four hits on ticks 324, 344, 364 and 384. The guard traveled up to 12.194 blocks from its post and finished 1.506 blocks away. This exercises a server with no connected players. Multiplayer, terrain obstacles during a return, taming, owner defense, phase changes and rider input still need targeted tests.

| Idle scripted guards | Ticks observed | Elapsed seconds | BDS CPU seconds | Ticks per second |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 160 | 8.008 | 0.719 | 19.98 |
| 10 | 160 | 8.690 | 0.891 | 18.41 |
| 50 | 160 | 7.987 | 2.156 | 20.03 |

Each row is one short observation in the same world. CPU time increased with actor count. Tick rate includes scheduling and console delivery jitter, so repeat the measurements before drawing capacity conclusions. For a new run, preserve console output alongside the generated world's `evidence.log`.

### Planner trial after the owner-damage and native cooldown changes

On the first retry, BDS rejected the platform fill because some chunks were still loading after a fixed delay. That test failed at setup. The observer now checks readiness across all 16 chunks before requesting the platform. The following results are from a fresh world after that change.

The eight generated fixtures spawned without server errors. The scripted guard stayed at its post behind the wall, hit on ticks 408, 428 and 448 after the wall was removed, and returned from a maximum of 12.058 blocks to 1.505 blocks from the post. The native guardian hit on ticks 613, 633 and 653. At tick 277 the native boss dropped from 60 to 28 health. The observer saw exactly one [data-driven entity event](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/datadrivenentitytriggerafterevent?view=minecraft-bedrock-stable) for `sb_ai:phase` with `sb_ai:enraged` in the added groups. The actual change in pursuit speed and the owner-damage response still need players.

| Idle scripted guards | Ticks observed | Elapsed seconds | BDS CPU seconds | Ticks per second |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 160 | 8.000 | 0.297 | 20.00 |
| 10 | 160 | 8.006 | 0.531 | 19.99 |
| 50 | 160 | 7.990 | 0.922 | 20.03 |

The development and revised trials used separate worlds under different host loads. Their timing differences do not establish a speedup.
