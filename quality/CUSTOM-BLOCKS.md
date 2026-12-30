# Custom block components

Android Beta 19.1 and Windows Beta 1 r13 use the same offline checks. A block identifier, a component identifier and a texture key serve different purposes. In the examples below the block is `demo:bell` and the component is `demo:ring`.

## Connect your first action

1. Back up the project as a **.brproject**. Open a supported block in the workshop. In **Custom components**, search the project's block registrations or type the exact name. Save the block. The JSON value `"demo:ring": {}` attaches the component. The script supplies its behavior.
2. Read the status. A matching item registration alone cannot handle a block. If a block script already exists, review the link from the behavior pack entry. Linking a file also loads its imports. Check those files before accepting.
3. If a suitable module or registration is missing, choose a placement or interaction event and enter a short test message. Review the proposed files, module, entry and import. Confirm only if you want that action in the pack. You can cancel, undo a confirmed change or recover an interrupted operation. If any file changed after preview, reopen the review.
4. Run **Project Diagnostics** again and review the compiled behavior pack during export. A confirmed loss blocks delivery. An uncertain analysis stays visible for review. Resource-only exports and editable project backups remain available.
5. In a disposable world, activate the correct BP and RP. Read the first relevant Content Log or script startup error. A successful static check does not establish that every module ran in the game.

The message tests a callback. It adds no music or other behavior suggested by a component's name. Keep manually authored parameters, filters and events in their original files. Use the code editor for dynamic registrations, conflicting edits and unresolved modules.

## My block is missing

Open this action in Diagnostics or the Content Log Analyzer and choose the first place where the block is missing.

| Where | What to check |
| --- | --- |
| Editor | Check the behavior pack, blocks directory, valid JSON or JSONC, file filters and visual support. |
| Export | Review the difference, compiled entry and module imports. Keep a project backup before making changes. |
| Creative only | Check menu_category, item visibility and command restrictions. In a test world with commands enabled, try `/give @s demo:bell` and `/setblock ~ ~1 ~ demo:bell` separately. |
| Unknown block | Check the active BP, duplicate packs, versions, dependencies and first startup error. |
| Invisible after placement | Check the active RP, geometry, material instances, atlas and textures. |
| Action does not run | Check the loaded entry, exact registry, event and first runtime error. |

The commands use the block identifier. Paste or choose a Content Log you have permission to read. The support summary uses relative paths and a limited error classification. Review it before sharing. Android does not require access to private game storage.

## Compatibility and limits

The [Bedrock 1.21.90 release notes](https://www.minecraft.net/en-us/article/minecraft-1-21-90-bedrock-changelog) specify a JSON format of at least 1.21.90 and scripting API 2.0.0 or newer for V2 without the experiment. In a compatible pack, [register a block component](https://learn.microsoft.com/en-us/minecraft/creator/documents/scripting/custom-components?view=minecraft-bedrock-stable) during [startup](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/startupevent?view=minecraft-bedrock-stable) using blockComponentRegistry. Check the [supported events](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/blockcustomcomponent?view=minecraft-bedrock-stable). Older V1 projects may use minecraft:custom_components and worldInitialize. Scanning preserves that syntax, project versions and UUIDs.

The TypeScript worker traces static JS and TS imports, side effects, executable re-exports and resolvable aliases per BP. The output review reads packaged JS and matches components by block, condition and occurrence. Dash extensions can intentionally transform a key. Computed IDs, opaque callbacks, unreadable code, external modules and analysis limits may require manual inspection. The scanner never executes add-on scripts. Run untrusted code only after independent review.

## Reproduce the checks

Run from the checkout root with Python, Playwright, Node and CHROME set to a Chromium executable. Prepare the pinned editor dependencies using the repository build procedure. Use the original Beta 19 and r12 files for the first command only. Substitute local paths for the example names.

```sh
python check_block_custom_components.py original.apk r12-portable.zip --baseline
python check_block_custom_components.py candidate.apk r13-portable.zip
python quality/artifacts.py candidate.apk r13-portable.zip r13-setup.exe
python quality/custom-ast-test.py candidate.apk r13-portable.zip
python quality/custom-dist-browser.py candidate.apk r13-portable.zip
python quality/custom-guide-browser.py candidate.apk r13-portable.zip
python quality/custom-support-browser.py candidate.apk r13-portable.zip
python quality/custom-world.py candidate.apk r13-portable.zip
```

The first command measures 24 missing checks across two profiles, stages and injected changes. It also tests preservation of the compiled block. Dropping a key or an import in a test copy simulates damage. It does not establish that the compiler caused the community report. Browser tests use extracted editor assets in temporary profiles.

For a Windows server check, append `--bds path/to/trusted/server` to the last command with a compatible local Bedrock Dedicated Server. This creates separate disposable worlds and checks both block identifiers and a single server-side signal. The exported lab uses engine 1.21.100 and @minecraft/server 2.0.0. In a client use only one lab BP/RP pair at a time. Test Creative, /give, placement, the blue control and green test textures, and the chat message independently. A server console cannot verify client rendering or inventory.

Superior Bridge by IMe and Hirxs, based on bridge. v2. Original licenses and credits apply.
