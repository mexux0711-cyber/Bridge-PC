# Check an add-on before exporting

[Release notes](RELEASE.md) · [Versioned components](../changes/BEDROCK.md) · [Portable projects](../changes/PORTABLE.md) · [Validation record](RESULTS.md)

## First check

1. Open your project, save the files you are editing, and export a **.brproject** backup outside the project folder. Export private templates separately if you will use them on another device.
2. Open **Review → Project Diagnostics**. On Android, open the workshop first. On Windows, **Ctrl+Shift+M** opens the bottom panel. Drag the resize grip to adjust it. Close the panel to cancel a running check.
3. Start with **Errors**. Select the file path to open it, then use the displayed line and column as a guide. Expand **Details** for the cause, possible effects, suggested action and a documentation link. Save and close an affected tab before applying automated repairs.
4. Use the search field to narrow by file, message, rule code or component. **Ignore** hides a result in this project during the session. **Show ignored** reveals those findings again.
5. Run **Check again** after editing, then use the existing export action. Opening diagnostics and exporting are separate actions. The editor never applies a repair during export.

| Result | How to use it |
| --- | --- |
| Error | Inspect a known invalid structure, duplicate or syntax problem before export. |
| Warning | Verify a possible issue, for example a missing local resource. A separate pack or vanilla resource might supply it. |
| Suggestion | Consider an optional edit. |
| Compatibility | Check the target engine, known schema range, pack dependencies and experiments on the destination device. |
| Deprecated feature | Review the replacement and test the behavior you need. Existing files can still work with older formats. |

The scan visits configured behavior and resource packs. It checks saved files, not unsaved text in tabs. Paths and existence are indexed separately from file contents. A source that cannot be read, exceeds 2 MiB, or falls outside the 64 MiB text budget is reported as skipped. A directory traversal beyond 50,000 entries or 48 levels stops the scan. JavaScript and TypeScript checks have [additional limits](../script-update/SCRIPT-API.md).

## Repair or move to a newer format

**Fix automatically** opens a preview for one repair. **Review file** collects eligible repairs in that file. **View changes** above the findings collects eligible repairs in the current results. Clear the search and choose **All** to review the project. Select only the changes you want. The comparison shows the exact source fragments that will be replaced.

Use **Back up and apply** to save the selected changes. The editor compares the saved bytes with the preview, creates a local recovery record, and verifies each write. It rejects conflicting paths, stale files and open tabs. Use **Undo last operation** inside Project Diagnostics to restore the last batch. A new batch replaces this undo point. The separate script-import undo point is unaffected. A later edit prevents automatic undo from overwriting it. Keep your independent backup.

For example, consider this block component in format 1.26.20.

```json
"minecraft:tags": { "tags": ["dr:wood"] }
```

Review the proposed replacement.

```json
"minecraft:tags": ["dr:wood"]
```

The same name inside an item or biome has a different structure. For an entity timer in format 1.26.50 and later, the editor can change a pair such as `[2, 5]` to `{"min": 2, "max": 5}`. It leaves numeric constants alone. If the component has extra properties or a comment would be lost, review the original by hand.

For a forward migration, enter the planned format, for example **1.26.70**, and select **Preview migration**. Check one file at a time. The preview considers blocks, items and entities with a declared, earlier three-part format. Select the version change and its required repairs together. A required error without a safe repair blocks this format change. Resolve it in the editor and check again. A simulated future target cannot authorize a write beyond the reviewed range. Changing a file format leaves the project target, experiments, Script API dependencies and manifest minimum untouched. Configure those separately after reviewing the pack. Test a copy in a disposable world.

## Read a Minecraft Content Log

In Minecraft, turn on file logging in the [Creator settings](https://learn.microsoft.com/minecraft/creator/documents/contenterrorlog?view=minecraft-bedrock-stable). Open **Review → Content Log Analyzer** or press **Ctrl+Shift+L** on Windows.

- Choose a saved **.txt** file or paste a log and select **Analyze text**. On Windows you can also drop a file on the panel. To examine an earlier session, choose its saved file.
- Filter by namespace or category. Search messages and paths. A count such as **×3** marks repeats. A possible earlier cause connects related failures for the same identifier. Check the first registration or component error before changing a recipe that depends on it.
- A project match means a local path or identifier was found. It does not prove responsibility. Possible version, other add-on and editor issues are hints. Unknown entries stay visible.
- On supported Windows profiles **Watch folder** asks for a directory. Select the folder containing ContentLog text files. The visible panel checks the newest matching file every three seconds. It reads appended bytes in chunks, handles truncation and rotation, and pauses when hidden. Select **Stop** or close the panel. Folder access is not retained by the tool. A line without a final newline may appear on the next append.
- The log stays local. The panel retains at most 2,500 distinct groups, truncates individual lines at 8,192 characters and refuses an initial file above 128 MiB. Results can be partial. There is no log upload, subscription or external analysis service.

For `TypeError: cannot read property 'subscribe' of undefined`, inspect the expression immediately before `.subscribe`. The event may not exist on that object, in that phase or in the selected API. A variable or import could also be undefined. A stack frame like `blocks/clock.js:3:35` supplies a location, not a definitive cause. Check the actual script and manifest with Project Diagnostics before changing anything.

## Definitions and transfer

**Review → Bedrock definitions** can check for signed data or import a previously downloaded signed JSON file. Select a revision, save your work and reopen the editor. The built-in version is always available. [Update procedure and supported data](UPDATES.md).

Move projects between Android and Windows using **.brproject**. Keep the original until a fresh profile can open the copy, reload it and show its files, templates and graph. Use **.mcaddon** or **.mcpack** to move game content. Device paths, directory permissions, live editor tabs and local undo journals are not portable game data. See [transfer details](../changes/PORTABLE.md).
