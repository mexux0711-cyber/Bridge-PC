# Compiler 21 review evidence

Superior Bridge · IMe, Hirxs and contributors

The review candidates use the same editor. [Android build source](https://github.com/mexux0711-cyber/Bridge-Movile/commit/588d33a15655b824c1634fd64d65c07fef5708dc) · [Windows build source](https://github.com/mexux0711-cyber/Bridge-PC/commit/959d08a4e42f91e21f477560a865c74293a59091) · [Creator guide](COMPILER-21.md).

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `SuperiorBridge-2.7.54-beta21.apk` | 17,167,398 | `72001db7d0aa6b6c90db2ddf213d06a4c26e43e033c9c6241149c6a9b49be39e` |
| `SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip` | 17,205,466 | `d5f21b393963b69670bb31c6b4b7ebbfc3e8e999275bdc640948f6eebd06d6f9` |
| `SuperiorBridge-0.1.0-beta.1-win-x64-r17-setup.exe` | 17,390,592 | `054da9bbf408a82cdfdeb31b5ac8c51ca56b3cf407a5998c5ef83fcab26bb462` |

## What changed

Beta 20.2 and r16 could diagnose broken script syntax in the project but return archive bytes without showing the error. Project and export now share script checks. The review inspects the compiled output and stops confirmed blocking failures before file delivery. Conditional and runtime behavior can still require manual testing.

The packaged tests use the pinned JavaScript engine and declaration data, with a local transport for the worker tests. The regression matrix checks a valid component, two placement errors, a near-match ID, an incompatible event, broken syntax, an unresolved module, missing and declared variables, a missing dependency, two plain scripts, truncated JSON and a repaired control. The two packaging targets matched in all 13 scenarios. The project uses Bedrock 1.26.70 and server 2.0.0. The browser workflow used the default server 2.12.0 and server-ui 2.4.0 project. It covered both a blocked source and an edited input during confirmation.

## Independent checks

- The packaged editor passed the real Dash worker checks on Android and Windows assets, including an incremental change, a rename, invalid input, legacy routing and isolation from a previous build. Live Sync tests exercised 25, 255 and 2,005 files with one changed file.
- The extracted installer matched all 288 portable application files, plus the uninstaller. Both Windows executables are unsigned. The current WebView2 host exercised two NTFS projects. An isolated r16 to r17 upgrade retained the test project and profile.
- Edge profiles exchanged five UI projects and an entity project in both directions. Three stages per direction produced 36 pairs of project and game archives. Tests compared decompressed contents and allowed the deliberate edits.
- Bedrock Dedicated Server 1.26.71.1 loaded the synthetic control from each packaged editor in separate worlds. The two exports contained 18 identical uncompressed files. Each world passed 34 placement/state checks, 17 placement callbacks and 34 reads after a restart without content errors. A negative control demonstrated that an invalid state reference can log an error even when a command places the block.
- The [Android installation matrix](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52902633093) covered 16 emulator images with 19 previous package versions per image. Ten images reached the editor and six opened native recovery. The [separate launch comparison](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52902633079/attempts/1) recorded an intermittent startup exit on Android 15 with WebView 124 and simulated 16 KiB pages. A [fresh emulator](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52902633079/job/163787682755) reproduced the exit during cold restarts. The top frame was in Trichrome on the MemoryInfra thread. The underlying cause remains open. Do not infer physical device coverage from these runs.

## Remaining checks

Test rendering, player interaction and provider-specific storage behavior on real devices. Test original external packs separately where the owner can supply them. The synthetic controls do not establish the behavior of those packs. A successful ZIP write verifies the bytes handed off by the editor. Game import still requires confirmation.
