# Compiler and export review

Superior Bridge · Android and Windows · IMe, Hirxs and contributors

## When an export stops

1. **Keep your work.** Save the affected tabs. Use a project backup if you need to move unfinished work. Keep the previous working export in a separate location.
2. **Open Project Diagnostics** and run the full check. A block, component or file filter answers a narrower question. A resource pack (RP) export alone does not validate the behavior pack (BP) scripts.
3. **Read the first blocking finding.** Follow its path and line or JSON pointer. Start with the manifest, script entry and imports before investigating individual interactions. One script that fails during startup can prevent several components from registering.
4. **Fix the source and check again.** If the finding only appears in compiled output, compare the input and generated files first. Review the build configuration and dependencies. Editing a temporary output file leaves the cause in place.
5. **Export the same revision.** If an edit, target change or another review makes the result stale, save and start a fresh export. After delivery, import into a disposable world with the intended Bedrock version and experiments.

| Review result | What to do |
| --- | --- |
| Blocked | Resolve the indicated error or save the pending edits. Normal delivery stops. A project backup remains available. |
| Warnings or compatibility findings | Read the affected conditions and test the relevant actions in Bedrock. A warning alone can allow delivery. |
| Incomplete | Inspect skipped files, unresolved paths and unavailable declarations. Retry after addressing the cause. Continuing where offered leaves those checks unverified. |
| Cancelled or changed | Discard the old result. Review the current revision again. |
| Clean | The selected checks finished without findings. Verify in-game behavior separately. |

## Trace a finding

The shared code lives under `app/assets/`. Trace a reproducible issue through these checkpoints.

| Checkpoint | Evidence |
| --- | --- |
| `quality-core.js` and `block-review.js` | `snapshot` captures the configured packs and readable editor buffers. `prepare` records pending saves. Delivery checks compare the current project, settings, definitions, paths and file fingerprints with that revision. |
| `script-diagnostics.js`, `script-worker.js` and `custom-ast.js` | A worker parses JS and TS without executing project scripts. The manifest entry, static imports, side-effect imports and re-exports determine reachability. Cycles stop at visited modules. Type-only references cannot activate registrations. |
| `custom-block.js` and `bedrock-rules.js` | Link the exact namespaced ID at each JSON use to the reachable registry, handler, parameters, states and traits. A script location can accompany the block location. |
| `block-review.js` | `audit` compares source and compiled checks. An identical JS graph and manifest can reuse the source analysis. Changed dependencies, script conversion or changed files require another check. `comparePlan` tracks matched, transformed, excluded and generated paths against compiler input fingerprints. |
| `pack-integrity.js` | Reopen the temporary export bytes, compare them with the planned inventory and validate the packaged manifests before handing off the file. |

For a bug report, record the app revision, target Bedrock version, pack types, file format versions, declared module versions, selected scope and stage. Include a minimal synthetic reproduction. Keep personal logs, device paths, signing files and private add-ons outside public reports.

The internal `diagnosticId` combines the pack, relative path, code, JSON pointer or line and column, and available rule, component, expression offset and script location. Two errors on one line can remain distinct. A repeated source finding can carry `alsoInOutput`. An `origin` of `output` identifies where the finding was detected. Confirm an export regression by comparing the original bytes, the compiler plan and the actual archive.

- `blocked` controls delivery independently of severity. A pending save can block delivery even when labeled a warning.
- `partial` makes the review incomplete. `clean` requires complete coverage of the selected checks, no blocker and no findings.
- Script `phase` distinguishes manifest, startup, conditional, runtime and unreachable paths. A callback warning identifies a possible interaction failure. It does not prove the callback ran.

## Common fixes

**Script entries and imports.** Check each BP script module's `entry` against the exact spelling and capitalization of its packaged JavaScript path. Use forward slashes and keep relative imports inside the pack. An editable `.ts` file can supply a planned `.js` output. The compiled check requires the emitted JavaScript. Check named exports and aliases. A variable in a different module needs an import or another valid binding. A declaration with the same spelling in an unrelated file cannot supply it.

**Startup and components.** A reachable syntax error, missing static relative module, unconditional top-level throw or direct subscription to a missing event in a known API can stop delivery. Resolve that finding before renaming any components. For Script API v2, register through [custom components at startup](https://learn.microsoft.com/en-us/minecraft/creator/documents/scripting/custom-components?view=minecraft-bedrock-stable). Defer actions requiring a loaded world according to the [v2 initialization guide](https://learn.microsoft.com/en-us/minecraft/creator/documents/scripting/v2-overview?view=minecraft-bedrock-stable). Check the actual callback signature when migrating from [1.x `onPlayerDestroy`](https://learn.microsoft.com/en-us/minecraft/creator/priorscriptapi/minecraft/server-1xx/blockcustomcomponent?view=minecraft-bedrock-stable) to [2.x `onPlayerBreak`](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/blockcustomcomponent?view=minecraft-bedrock-stable).

**Parameters and state values.** For `custom.block.parameter`, compare the nested path read by the callback with the component data in that particular permutation. For `custom.block.state`, check both the state's name and the type of the value. The strings `"true"` and `"2"` differ from a Boolean and a number. An item registry cannot register a block component. Preserve valid legacy formats when maintaining older packs.

**Forms.** Read the declared `@minecraft/server-ui` version separately from `@minecraft/server`. The [1.x form methods](https://learn.microsoft.com/en-us/minecraft/creator/priorscriptapi/minecraft/server-ui-1xx/modalformdata?view=minecraft-bedrock-stable) use positional slider steps and toggle defaults. The [2.x methods](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server-ui/modalformdata?view=minecraft-bedrock-stable) take options objects. Check for cancellation and read the intended field from the optional [`formValues` array](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server-ui/modalformresponse?view=minecraft-bedrock-stable). The response page includes an older positional example. Prefer the declared version's method signatures when examples disagree.

**Placement.** Use [`query.block_state`](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/molangreference/examples/molangconcepts/queryfunctions/query_block_state?view=minecraft-bedrock-stable) or its `q.` shorthand with the exact state ID. Check for contradictory conditions and conflicting component assignments. A default can intentionally handle missing cases. For `minecraft:sixteen_way_rotation`, verify the enabled placement trait and values 0 through 15. [Bedrock 1.26.30](https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.30?view=minecraft-bedrock-stable) introduced the state and [1.26.40](https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.40?view=minecraft-bedrock-stable) removed its experiment requirement.

## Archive safety and limits

The writer checks single packs, pack folders and Quick Deploy's nested `.mcpack` files. It checks paths, duplicate names, ZIP headers, sizes, CRCs and decompressed bytes against the planned output. It rechecks script entries, manifest identities and version links between packs shipped together. A standalone pack can still require dependencies installed separately. The verifier targets the editor's own ZIP32 format. Keep original third-party archives intact.

- **Android** stages a document export, checks that the provider returns an empty destination and reads it back after writing to compare SHA-256. Providers that cannot return readable bytes can fail verification. A failed provider write may leave a new, incomplete document. Keep the previous copy and retry with a fresh local filename.
- **Windows** stages the download, checks its contents and checks for external changes before replacing an existing destination. If the file is locked, changed or out of space, keep the original, close the conflicting program or free space, and retry.
- **Quick Deploy** can verify a prepared archive and initiate a handoff. Confirm acceptance in Minecraft. Check the [Content Log](https://learn.microsoft.com/en-us/minecraft/creator/documents/contenterrorlog?view=minecraft-bedrock-stable) and the active pack versions in a test world.

Static analysis cannot evaluate arbitrary dynamic imports, callbacks, computed parameters or every Molang expression. Missing declarations and provisional API matches reduce coverage. The script scan limits inputs to 2,000 files, 2 Mi UTF-16 code units per file and 8 Mi total. The worker caps findings at 800 per pass. Other file and time budgets also apply. An unresolved or over-budget check requires follow-up. Game rendering, interaction, system permissions and device storage need separate tests.

## Reproduce with synthetic data

Run from either checkout with Node.js 22.12 or later and Python 3 on PATH. The script test invokes `python` on Windows and `python3` elsewhere. The first four Node commands accept an optional path to an extracted assets directory containing the same runtime files and `packages.zip`.

```sh
node quality/compiler21.mjs
node quality/script-compiler21.mjs
node quality/placement-compiler21.mjs
node quality/pack-integrity21.mjs
node quality/custom-ast-test.mjs
node quality/custom-block-test.mjs
```

The first exercises report aggregation, cancellation and stale revisions with a controlled script service. The second uses the bundled compiler and declarations. The others cover placement and archive corruption. Run the two existing component suites against the checkout.

For browser checks, install Python Playwright and set `CHROME` to a Chromium-based browser executable. Supply the APK first and the Windows portable ZIP second. Replace the sample paths with the actual files.

```sh
python quality/compiler21-browser.py path/to/mobile.apk path/to/portable.zip
python quality/pack-integrity21-browser.py path/to/mobile.apk path/to/portable.zip
python quality/pack-integrity21-native.py
```

Run the native helper test separately in both repositories. Android uses a JDK with `javac` and `java`. Windows requires the desktop checkout on Windows with the .NET Framework compiler. The helper tests simulate file operations. Browser tests use packaged editor resources and a disposable project. Neither establishes a successful device installation or game import.

Repeat the same control with one deliberate fault, fix it, then rebuild. Check the project view, final review, ZIP contents and in-game log separately. Test cancellation and an interrupted write using disposable destinations. Compare the last good file's hash. For cross-platform acceptance, exchange a backup in both directions and verify scripts, assets, identifiers and settings after reopening. Record untested device and game cases explicitly.
