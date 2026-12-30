# Two ways to try Vigía

Use **one variant at a time**. Both examples use project name `Vigia`, target 1.26.70 and identifier `vigia:vigia`. Use separate workspaces and separate disposable worlds. Keep an independent backup if a project with that name already exists.

| Example | Open for editing | Import into Minecraft | Behavior |
| --- | --- | --- | --- |
| Native | [Project](VigiaNative.brproject) | [Game pack](VigiaNative.mcaddon) | Built-in targeting, melee and home goals. No scripts. Bedrock decides pathfinding and timing. |
| Advanced | [Project](VigiaScript.brproject) | [Game pack](VigiaScript.mcaddon) | Stable Script API. One signal per acquisition, visibility grace, explicit return and blocked-route retry. Steering on walkable ground does not plan a route around a maze. |

In Superior Bridge, import the project and choose **Create → Entity → Vigía → Behavior**. See [the illustrated guide](../v3/VIGIA.md). The game packs omit graph metadata. Retain the project or a [Library copy](../v3/AI-LIBRARY.md) for editing.

In a fresh world, enable both packs for one variant and allow commands. Use a flat area at night on Normal difficulty. Summon the guardian with `/summon vigia:vigia`. Place a solid wall between it and a zombie eight blocks away. Remove the wall and observe the chase. Watch the scripted guardian after the target disappears. Use a separate world for the other variant.

## Reproduce the examples

From the repository root with Playwright and the CHROME environment variable set, run `python v3/ai-browser.py mobile.apk portable.zip --out build/qa19/final-walk`. This creates both variants through the visible controls with scripts initially disabled, checks consent, exports both formats, then reopens each project in the other browser profile. The screenshots in this directory show those packaged browser profiles. The project wizard generates fresh manifest UUIDs, so new archives have different checksums.

The unmodified [advanced game pack](VigiaScript.mcaddon) has SHA-256 `2d8b4569e403b5daea35d0b2c68c7f3fd2c4f89f8b59084bbb5ee55f1c8b5e50`. On Bedrock Dedicated Server 1.26.71.1 the separate observer recorded a stationary guard behind a wall at ticks 270–300, motion by tick 310, hits at ticks 342, 362 and 382, and a return to 1.514 blocks from the post after losing the target. No observer code is included in this pack. See [server setup and limits](../v3/AI-MODEL.md). Client audio, visual effects, multiplayer and complex terrain need additional play tests.

Original creature and project examples for Superior Bridge · IMe, Hirxs and contributors.
