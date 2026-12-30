# Move a behavior with its entity

Superior Bridge · IMe and Hirxs · Android and Windows

Use Beta 19 or later on both devices. Earlier builds can read the older Library entries, but they lack the behavior editor. The [Library guide](LIBRARY.md) covers credits, saved revisions and backup recovery.

## Try two guardians

1. Save Vigía in Entity Designer. For the custom version, review the Script API changes and grant permission only if you want the scripted rules.
2. In **Measure**, set the height to 15 blocks and apply it. Review the changes, save, then reopen the actor. Its behavior settings and graph positions should be unchanged.
3. Open **Create → Library → This project** and choose the entity. Review the included files. Enter the author, credits, license and resource version. Use **Save to my library**.
4. Under **My library**, open the entry, choose **Use an independent copy**, and check the identifier in **Show changes**. With automatic conflict names enabled, a second Vigía becomes `vigia:vigia_2` in the original project. After saving the copy, open it in Entity Designer. Change the lost sight delay from 3 seconds to 9 and save. Add this second entity to the Library as well.
5. Use **Back up library** for a private transfer of both saved creations. For public sharing, review a single creation with **Share or download**. The individual download omits the project of origin. Check your node comments and file contents for personal information before sharing. Nothing is uploaded automatically.
6. Open a new project on the other device. Restore the backup in **My library**, then add both entities as independent copies. Use a different namespace, for example `shore`. Check the resources, credits, filenames and any new script dependencies before applying. Missing or ambiguous resources can be linked to an existing entry of the same type. Keep a reference external only when the game or another installed pack provides it.
7. Export a project backup and the game add-on. Use **Undo last copy** in Library to review and reverse the second import. Reopen `shore:vigia` and check the height and 3-second delay. Later edits to a copied file can prevent a safe undo. Back up the project before further edits.

For a behavior without its artwork, use an Entity Designer template. For a creation with linked project files, use the Library. Picking a resource from another Library entry first creates a separate project copy. Canceling the subsequent behavior edit leaves that copy available in the project.

## What travels

| File | Purpose |
| --- | --- |
| `.brproject` | Whole project, editable records, generated files and project credits. |
| `.brresource.json` | One portable resource with selected dependencies, version, author, license, credits and validated editing data. |
| `.brlibrary` | Personal Library backup with saved entries and revisions. Keep it private. |
| `.mcaddon` | Compiled game content. Graph positions, notes and Library credit records stay outside the packs. Keep the project for further editing. |

The `superior-entity/2` record includes a `superior-ai/1` graph or an explicit null when no graph is attached. The filename stores the namespace length before the joined ID. For example, `a_b:c` uses `actor2-3-a_b_c.json` and `a:b_c` uses `actor2-1-a_b_c.json`. The Library verifies the owner, BP path and file hash. It still accepts matching `superior-entity/1` records. A stale legacy editing hint may be skipped. A stale graph or edited generated runtime stops collection so that the original can be reviewed in the designer.

Graph dependencies carry a resource type. The importer follows exact entity and item conditions, particle and animation actions, and sound events including a referenced signal. Identically named items and entities have separate choices. Native merchants carry their trade table. For the generated NPC interaction, the synchronized property, event references and the two exact generated controller conditions follow the destination namespace. Arbitrary Molang, graph comments and script text receive no global replacements. Review custom code and external references separately.

Scripted behavior travels as validated graph data. The recipient previews a locally generated script and any changes to the destination BP manifest and entry point. Shared resources do not supply a replacement manifest. The write requires explicit consent, a compatible project and a recheck of the files and identifiers reserved in the preview. Separately attached scripts remain subject to the normal Library script review. Several related actors share the same entry and dependency. The journal records their changes together for rollback.

## Regression checks

Run from the Android repository root with Node, Python, Playwright and `CHROME` set to a Chromium executable. Replace the package names with your local paths.

```sh
node v3/library-core-test.mjs
node v3/ai-library-test.mjs
python v3/library-browser.py mobile.apk pc.zip
python v3/library-versions.py mobile.apk pc.zip
python v3/ai-browser.py mobile.apk pc.zip
python v3/ai-library-browser.py mobile.apk pc.zip --project build/qa19/walk/pc-script.brproject
```

The last test creates separate browser profiles for both directions. It uses the saved scripted Vigía from the visual walkthrough, edits its height, duplicates it, changes only the second delay, restores both resources in an empty project, checks the compiled scripts, undoes the second import and reopens the first actor. Browser profiles exercise the packaged editor with simulated host file pickers and downloads. Device installation, native file providers and Minecraft gameplay need separate testing.

### Timing of tags and credits

In 18.2 the tag transaction temporarily made the entire form inert. Delaying its IndexedDB completion notification reproduced blocked credit fields. This explains a possible race. It does not establish that a saved credit was lost. Only the tag controls now wait for the preference write, and the subsequent save waits for that write to finish. The version test holds the completion notification while editing author and license, requests the first save, then releases the notification. It records the origin, author, license and version before saving and after restoring the first revision. It checks the stored values and separately asserts that the share action clears the origin while retaining attribution.
