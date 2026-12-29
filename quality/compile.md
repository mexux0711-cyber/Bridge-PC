# Minecraft Live Sync compiler

IMe and hirxs · Superior Bridge · Android and Windows

## Scope

The [bridge. com.mojang guide](https://bridge-core.app/guide/misc/com-mojang-syncing/) describes writing development packs directly, recompiling external edits and restarting Watch Mode. The [Dash guide](https://bridge-core.app/guide/advanced/dash/) distinguishes watch compilation from a production export. The [standalone Dash compiler](https://github.com/bridge-core/deno-dash-compiler) can open a WebSocket for script and function reloads. The official [wsserver command](https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/wsserver?view=minecraft-bedrock-stable) requires a player connection, administrator privileges and cheats. A folder grant alone cannot establish this session. Superior Bridge uses the offline Dash 0.11.7 build bundled in bridge. 2.7.54. It does not start a server or send commands into a world.

Live Sync runs the project's default production compiler profile on its **saved files**. Selected tabs may contain unsaved edits. Save them before syncing. Only use trusted projects and compiler plugins. As with a regular build, Dash generators, components, commands and compiler extensions may execute code. The staging adapter controls Dash's file operations. It cannot sandbox arbitrary plugin code.

The original default export remains available. New legacy output folder selections lead to the protected linking flow. If a previously configured legacy destination exists, explicitly disconnect it before using Live Sync. The old handle is detached before any development recompile. Earlier linked folders may still contain packs. Review the UUID matches in the preview.

## How a build works

1. The checked [bundle adapter](../changes/live_compile.py) connects the project manager, file indexing, rename, delete and refresh events to [LiveCompiler](../app/assets/live-compile.js). It uses the pinned editor serializers for local, virtual and Windows directory handles. A changed upstream hook stops asset preparation.
2. A dedicated worker receives the workspace source handle. The worker reads config and the declared behavior and resource folders. It filters hidden, dependency and build directories, hashes saved inputs, and reads manifest UUIDs. Native Windows workspaces with the same project and UUIDs receive separate device-local IDs. No project file stores a destination or handle.
3. Dash receives a file adapter that keeps outputs, deletions and its production dependency index in memory. The worker has no linked Minecraft handle. Even a full rebuild leaves the regular export directory intact. Unknown plugins, compiler errors, failed hook promises, unreadable sources, collisions, missing manifests or new output UUIDs invalidate the result. The deployment layer performs its own file allowlist and identity checks.
4. With unchanged inputs apart from ordinary existing scripts, the standard pipeline uses Dash's hot update and dependency graph. Only new compiled bytes cross the worker boundary. Changed configuration, additions, removals, generator sources, renames and other edits trigger a fresh build. Each build still hashes the input files. The deployment layer compares output bytes independently. A full rebuild also uses the preview and destination checks.
5. Watch Mode observes editor changes and polls metadata under the saved source roots and config every four seconds while visible. It skips output and hidden directories. A virtual project store without durable timestamps uses editor events only. A content change that preserves both length and modification timestamp can evade polling. Use Sync Now or Full Rebuild after such an external edit. An idle compiler worker is released after 60 seconds. Project changes and failures clear it immediately.

## Boundaries and verification

Use a BP, RP or paired BP/RP project with Dash enabled and a production profile that writes pack directories under the build root. Unsupported project types, disabled compilation and unexpected output locations stop deployment. Inputs are limited to 30,000 pack files, 32 MiB per file, 256 MiB total including configuration. The compiler checks generated JavaScript syntax and JSON parsing. These checks cannot prove in-game behavior.

Run `python quality/compile.py ANDROID.apk WINDOWS-portable.zip` with Playwright and `CHROME` set to Chromium or Edge. The test serves each application from its own archive in isolated browser profiles. It exercises a real project, workshop graph, TypeScript transpilation, hot and cold output, rename and removal, invalid source, ordinary saves, refresh, local storage watch, stable project IDs, legacy disconnect order, archive compression and unmodified production exports. The binary fixture checks byte transfer only. No game client or real Minecraft folder participates.
