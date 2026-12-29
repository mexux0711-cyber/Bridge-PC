# Offline Script API completions and diagnostics

[Project home](../README.md) · [Creator guide](../GUIDE.md) · [Build and test](../BUILD.md)

## How the editor chooses types

When you edit a `.ts` or `.js` file under `BP/scripts/`, Superior Bridge reads the dependency versions in the behavior pack manifest. Project Diagnostics and Monaco select types from the same local catalog and account for legacy UUID aliases. Saving the manifest refreshes the active script environment. Neither tool changes your dependencies.

| Package | Bundled versions |
| --- | --- |
| `@minecraft/server` | 1.0.0 through 1.19.0 and 2.0.0 through 2.12.0. Retail beta snapshots from 2.5.0-beta through 2.13.0-beta. |
| `@minecraft/server-ui` | 1.0.0 through 1.3.0 and 2.0.0 through 2.4.0. Retail beta snapshots from 2.1.0-beta through 2.5.0-beta. |
| `@minecraft/server-graphics` | 1.0.0 and 1.1.0-beta |
| `@minecraft/server-editor` | 0.1.0-beta |
| `@minecraft/server-gametest`, `server-admin`, `server-net`, `debug-utilities`, `diagnostics` | 1.0.0-beta snapshots |
| `@minecraft/common` | 1.3.0, shared across versions |
| `@minecraft/vanilla-data` | 1.26.70, shared across versions |

Check the [module versioning guide](https://learn.microsoft.com/en-us/minecraft/creator/documents/scripting/versioning) when choosing versions. The Script API and the game have separate version numbers. A stable module can resolve to a later compatible minor version at runtime. The editor uses the requested version to avoid suggesting members that require a later release. If the exact version is missing, the selector falls back to the most recent bundled stable declarations at or below that version when available. Project Diagnostics marks this as provisional. It never silently adds a missing dependency.

Beta versions require the Beta APIs experiment and may change between builds. Each pinned retail beta has its full npm build in `npm_version`. For example, the [npm server package](https://www.npmjs.com/package/@minecraft/server?activeTab=versions) publishes 2.13.0-beta for retail 1.26.71 while [Learn](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/minecraft-server) also describes a newer Preview track. A retail beta snapshot cannot promise Preview behavior. The inherited editor requested server-editor 1.0.0-beta but downloaded 0.1.0-beta. This catalog uses the declaration's actual 0.1.0-beta manifest version. The 1.4.0 server package header says 1.5.0. Its npm version and checked archive determine the mapping.

## Check an event before export

Open **Project Diagnostics** and select the script finding. A message such as `cannot read property 'subscribe' of undefined` at `blocks/clock.js:3:35` tells you a value was undefined. Inspect the expression immediately before `.subscribe`. The stack trace alone cannot establish which event or version failed. Check spelling, the event owner, its before/after group, the installed version and any required experiments.

In [Scripting V2](https://learn.microsoft.com/en-us/minecraft/creator/documents/scripting/v2-overview), the old after-event maps to `world.afterEvents.worldLoad`. The old before-event `world.beforeEvents.worldInitialize` was replaced by `system.beforeEvents.startup`. World access might need to wait until world load. Verify callback behavior before editing the code. The diagnostic offers guidance and never rewrites event handlers.

The analyzer reuses the bundled TypeScript 4.5.5 compiler in a disposable worker. It checks JS and TS without emitting or executing project code. It recognizes missing entries, dependencies, imports, incorrect arguments, members, event phases, and deprecated members when the declaration has a deprecation tag. It compares supported stable UI and graphics dependencies with the published server requirements. npm type ranges are compatibility hints, not proof of a game failure.

Static analysis cannot follow arbitrary dynamic imports, runtime aliases typed as `any`, world-specific privileges, or experiments enabled only on a device. The check excludes Dash commands and Molang generators. Check files outside the pack's scripts directory separately unless they are the declared entry point. The compiler may not recognize newer TypeScript syntax or custom build aliases. Review the line, column and compiler message before acting. The worker reports partial results when a source exceeds two million UTF-16 units, the input exceeds eight million units or 2,000 files, a scan exceeds 45 seconds, or 800 findings are reached. A repeated scan reuses the previous successful result if file hashes and declaration selections match and Web Crypto is available.

## Where the declarations come from

[sources.json](sources.json) lists the package versions, npm tarball URLs, npm integrity values and SHA-256 digests for the local declarations. [fetch.py](fetch.py) checks each [MIT-licensed Microsoft package](LICENSE-Minecraft.txt) against its SHA-512 integrity value before extracting the types.

For `@minecraft/vanilla-data`, the script combines the 12 declaration files re-exported by the package into a single file. It replaces `export declare` with `export` for use inside Monaco's ambient module. It checks the final SHA-256 digest of each declaration before packaging.

## Regenerate the data

For a normal build, run `python3 bootstrap.py` from the repository root. To download all pinned declarations again, run the fetch script from its directory.

```bash
(cd script-update && python3 fetch.py)
```

To test the patch separately, first prepare the pinned Monaco assets. Pass an existing bridge package archive and a distinct output path to [patch.py](patch.py). The output contains the updated type mappings, declarations, license and source list. The offline analyzer uses ECMAScript library declarations extracted from the same pinned Monaco worker. A changed worker layout stops preparation.

```bash
python3 script-update/patch.py input.zip output.zip
```

When reviewing new versions, compare npm metadata, the package's declared manifest version and the official notes. Keep the full archive URL, SHA-512 integrity, license and SHA-256 of the exact declaration in `sources.json`. A beta entry uses its manifest version in `version` and the precise npm snapshot in `npm_version`. Keep a single entry for each manifest version. Review peer dependencies and the Script API fixtures. Rebuild both platforms and run the tests below on the final packages.

The bridge loader checks the ZIP size in bytes and caches data by version. For an APK build, rerun `python3 bootstrap.py` so [prepare.py](../changes/prepare.py) can rebuild `app/assets/packages.zip` and update the expected byte count and cache key in the compiled modules.

## Verify completions offline

Run the following with CHROME set to the Chromium executable and Python Playwright installed. The second command accepts prepared asset directories, signed APKs and portable ZIPs. It opens each in a fresh browser context with external network requests blocked.

```sh
python3 script-index-test.py app/assets
python3 changes/test_script_api.py path/to/app.apk path/to/windows-portable.zip
```

Prepare the assets and install the [browser test requirements](../BUILD.md#browser-tests). Run this command from the repository root, substituting the path to your Chromium executable.

```bash
CHROME=/path/to/chromium bash script-update/test-offline.sh
```

The test serves a temporary, instrumented copy of the editor on the loopback interface. Playwright blocks requests outside the local test server. It creates a sample project, sets the Server and Server UI dependencies to 2.12.0 and 2.4.0 respectively, then loads types for `BP/scripts/main.ts`. The test checks that Monaco's TypeScript service suggests `sendMessage` for `world` and `button` for an `ActionFormData` instance.
