# UI Designer progress log

[Android Beta 16](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta16) and [Windows Beta 1 r6](https://github.com/mexux0711-cyber/Bridge-PC/releases/tag/v0.1.0-beta.1) are available on GitHub. See [test results and limitations](UI-RESULTS.md).

## Shared design

- The launcher loads the designer on demand. Android and Windows vendor the same files and verify their hashes with `quality/shared.py`.
- The editable document contains a flat, ordered tree and stable references. The canvas uses free geometry for JSON UI and ordered rows for forms. The simulator has its own values.
- The two generators emit resource-pack JSON or behavior-pack modules. The designer stores editable metadata outside both packs. It ignores stale metadata if the generated source changed.
- Local revisions and a recovery draft are separate from the project write journal. Saving shows a file comparison. The app never evaluates imported scripts.
- User-facing text goes through the existing locale with a designer dictionary. No network service is required for editing.

## Work log

- Built and exercised the model, controls, anchors, texture region editor, timeline, flow actions, visual bindings, source view, simulator and review dialog. Added automated tests to the shared quality job.
- Reproduced and fixed initial canvas sizing, code pane clipping and a delayed focus callback. In isolated Edge profiles at 390×844 and 1440×900 the real workshop created a project, edited and reopened a HUD, spent 5 of 20 coins, changed a toggle and saved the shop and settings.
- Type and runtime checks use local declarations and a game API test double. The preview is approximate. The target release still requires in-game tests of native rendering, pack stacking and event delivery.
- Corrected handling of concurrent drafts and the first entry-script link for generated forms edited in Code. Added tests for quota failures and comment preservation.
- Tested both final packages in both directions with five projects. Verified template imports, preview, save and reopen on the two packaged editors. Collected native Android emulator and Windows host captures.
- Reproduced a transient Chromium scratch file entering the compiled output. Protected both compiler paths, verified the signed rebuild and portable ZIP, and added the five-template bundle option to the exchange harness.
- Recorded the first failed API 35 simulated 16 KB startup check after an update. Added separate exit and crash logs per attempt and made the device job fail on a process exit even if a later attempt succeeds. Keep the initial and repeat results together.

## Scope by area

| Request area | Implemented and exercised | Boundaries for follow-up |
| --- | --- | --- |
| 1–5 · Architecture and JSON UI | Shared adapters, gallery, layers, precise drag, alignment, nine-point anchoring and screen registration | Dynamic factories, client-specific screens, complex inheritance and collection behavior may require source editing. |
| 6–9 · Forms and controls | Version checks, typed controls, inspector, connected layers, value expressions, actions, templates | The game positions form rows. Generic client-controlled layouts and arbitrary imported callbacks cannot be simulated safely. |
| 10–14 · Textures, data, actions and motion | PNG references, crop, nine-slice, HUD values, observables, guarded event actions and supported animation steps | The simulator uses sample values. Preset actions have explicit ordering. Native renderers, unknown game state, arbitrary graph rewiring and frame-accurate client timing are outside this coverage. |
| 15–18 · Import, code, components and sharing | JSONC preservation, limited script syntax editing, split source, draft recovery, template copies, reviewed updates of component instances | Review structural changes and unknown expressions manually. Sharing uses the existing community review process. There is no automatic publication. |
| 19–22 · Diagnostics and usability | Validation and navigation, diagnostics and log tools, simple and advanced modes, local language tables, desktop and touch controls | Some diagnostic paths stay in source. Manual checks remain for translations in context, assistive input and physical controllers. |
| 23–25 · Performance and transfer | Browser timings, five paired project backups and compiled add-ons, five templates, real Android virtual-device and Windows host exercises | Exchange tests use separate browser profiles. Verify a physical round trip using Android file selection, Windows, the target client and a disposable world. |
| 26 · Continuity | Both source branches, shared file lock, native host evidence, test commands and release notes | Keep candidate hashes and the review history. Always rerun the package checks if application bytes change. |

## Open checks

1. Check startup on maintained Android WebView providers and ARM hardware, including a real 16 KB device. Record the exact installed provider, page size and any exit reason.
2. Run the [five in-game cases](UI-EXCHANGE.md) on a copy of a world. Keep the client version, active pack order, screenshots and relevant Content Log entries. In particular, verify two-player persistence, failed checkout and the HUD insertion.
3. Exercise a real phone-to-PC-to-phone backup transfer with user-selected folders. Check low-memory behavior, controller focus and touch targets on a tablet. Keep the original backups.
4. Use the release hashes to identify the exact packages. Record the device, WebView provider and reproduction steps for any new startup issue.
