# Reuse a creation with Library

Superior Bridge · IMe and Hirxs · Android and Windows

Open **Create → Library**. **Create → Templates → Portable resources and templates** opens the same catalog. A resource can be a single texture, a model or a creation with related files. A copy added to a project keeps working if the source project moves or its library entry is removed.

| Tab | What you can do |
| --- | --- |
| This project | Search the open project's saved files, inspect links and save a creation. Use **Rescan** after editing outside the library. |
| My library | Browse copies saved on this device, compare older versions, import files and manage a separate backup. |
| Community | Open bundled examples or reviewed contributions. **Update index** checks GitHub. Open an entry to retrieve its files, then choose **Save to my library** for offline use. |

Search by name, identifier or tag. **Filters and sorting** includes project of origin, version, favorites and recent entries. The target filter compares declared versions only. Check experimental features and installed modules separately. Project cards show their file format or project target. A saved creation has its own library version.

## First project with Brisa

1. Open or create a project with both a behavior pack and a resource pack. Use a different namespace such as `breeze`. For this walkthrough choose a Bedrock target compatible with Brisa's declared `1.26.70`.
2. Open **Library → Community → Brisa**. This example ships with the editor. Open **Preview in 3D** and try the rest pose and walking clip. Expand **Included files** to inspect the painted texture, geometry, animation files, controllers, client entity, behavior, translations and Entity Designer record.
3. Choose **Save to my library**. Open Brisa in **My library**, then choose **Use an independent copy**. Keep the name Brisa and the identifier `brisa`. Check that the preview shows `breeze:brisa`.
4. Choose **Show changes**. Expand the file rows and check the old and new content. The project also receives a small credit record outside both packs. If a reference is missing, go back and resolve it before proceeding. Choose **Add to project → Done**.
5. Open the new entity from its workshop card or **Create → Entity → Project entities**. Check the painted texture, idle and walk assignments, 20 health points, spawn egg and apple lure. Save and reopen the entity. The [Brisa walkthrough](../quality/ENTITY-DESIGNER.md) explains these settings and testing in a separate Minecraft world.

### Measure the copy against the original

1. In Entity Designer open **Measure**, also available from **Hitbox**. Enter `15` under **I want a height of … blocks**. Review the rest height and proposed scale before choosing **Apply height**. Repeating the same target should leave the scale unchanged.
2. Open **Compare side by side → Library → My library → Brisa → Compare at this scale**. The original and the enlarged copy share a floor and camera. Change **Reference** to compare against the player box or a project entity. A comparison adds no files.
3. Open **Hitbox** and compare the configured dimensions with **Fit preview**. Choose **Fit to model** only if you want to change the collision box. The fields hold base values before scale. At scale 11.428571…, Brisa's fitted base height of 1.3125 gives an estimated height of 15 blocks. The square base stays centered at the feet. Parts below the floor cannot be covered by increasing its height.
4. Return to **Measure**. Choose an opening, allow ample width and depth and compare heights of 14 and 16 blocks. Inspect both the box and model results. A 15-block model can have a different top Y if its lowest point is above or below the floor. Recheck the saved dimensions after reopening.

The height tool uses rest geometry. A partial model, animation or unsupported expression can limit the comparison. The [movement box check in Bedrock 26.71](MEASURE.md#bedrock-movement-box-check) explains why the viewer applies scale once. Verify the exported copy and its navigation in your target Minecraft version.

To make a second copy, repeat the import with **Suggest new names for conflicts** enabled. Review the proposed identifier, for example `breeze:brisa_2`. Identical files may be reused within this project. Editing a reused texture later can affect both copies. To keep separate artwork, use a separate texture in Entity Designer.

## Save and move your own work

Save your edits first. In **This project**, open the main resource, for example the entity rather than its texture. Inspect **Dependencies**.

- **Included** and **Shared** identify files that travel with the creation. A shared file is stored once. Atlas entries, UI registration lists and translations are filtered to the selected creation where supported.
- **Minecraft** identifies a game reference. Game assets are not bundled by that label. **External** may need another pack or script module.
- **Missing**, **Optional** and **Dynamic** need review. Expand **Attach other project files**, search for a required file, select it and choose **Review included files**. Attaching a file does not rewrite an expression, fix a misspelled ID or resolve an ambiguous link automatically.

Fill in **Name, version and credits**, select an included PNG for the thumbnail and choose **Save to my library**. Use **Tags and favorites** to organize the entry. A project import with supplied attribution records it in `library-resources/credit-*.json`. Keep this folder with the project. Saving the imported creation as a variant carries those credits forward. Fields supplied by the original author are read-only.

| Task | Action |
| --- | --- |
| Move one resource | Choose **Share or download**, review the files and download the `.brresource.json`. On the second device use **My library → Import or restore**, inspect it and save it locally or add a copy to an open project. |
| Move a whole project | Use the existing `.brproject` backup and restore flow. Project configuration, scripts outside the selected graph and other creations belong in a project backup. |
| Move your personal library | Choose **My library → Back up library**. Keep the `.brlibrary` file private. On the destination choose **Import or restore**, check the revisions under **Merge backup**, then **Restore**. |
| Compare or restore | Open **Saved versions → Compare**. In My library, **Restore** makes a previous revision active. Project files stay unchanged. |
| Remove an entry | **Remove from library** removes all local versions of that resource after confirmation. Previously imported project copies remain. |

A backup contains saved revisions, the active selection, tags and favorites. It excludes project files outside the saved resources, recent activity and project undo history. Restoring merges the saved entries. A different payload using an existing ID and version stops the entire merge. Keep a backup outside the app before clearing app data or changing devices.

## Review and recover a project copy

- Read **Show changes** before applying. Binary rows show sizes. Text previews are limited to 32 KiB or a window around a later change. Open **Included files** for the full included text and per-file hashes.
- Resolve conflicts by changing the namespace, identifier or file name, or cancel. Exact known references are updated selectively. The importer preserves destination comments and unrelated table entries. It refuses unsafe replacements. A display name edit applies to the supported English name entry. Review translated names and spawn egg labels separately.
- Save and close affected editor tabs. If a file changed during review, reopen the resource and compare again. **Cancel** during a copy requests rollback. Wait for the result before closing the editor.
- **Undo** after copying or **Undo last copy** in Library previews the reverse operation. The next successful project copy replaces this undo point. **Recover interrupted copy** resumes an incomplete rollback. Recovery stops if a file or workshop card was edited later. Back up those edits before deciding what to restore.

## What the importer understands

| Resource | Included when recognized | Review separately |
| --- | --- | --- |
| Entity | Server and client IDs, geometry, textures, animation and render controllers, named effects, selected language entries and a matching Entity Designer record | Dynamic Molang, custom events, scripts and external assets. [Behavior graphs](AI-LIBRARY.md) require a matching actor and generated runtime. A stale legacy hint may be skipped. The workshop holds up to 100 cards. |
| Model and animation | Bedrock geometry and animation JSON, including multiple definitions in the same file | A standalone model has no guaranteed texture or clip. The comparison requires local cube geometry. The 3D view uses the chosen thumbnail and available clips. |
| Block and item | Known geometry, material and icon references, selected atlas rows, block metadata, loot tables and translations | Custom components, generated assets, experimental requirements, recipes and reverse references may need manual attachment. |
| Texture | PNG, JPG, JPEG and TGA data under resource-pack textures | Inline thumbnails and the visual texture picker use PNG. The thumbnail browser limits dimensions to 1024 pixels per side and the detail preview to 2048. |
| Sound and particle | Local OGG, WAV and MP3 files, selected sound definitions and recognized particle references | Playback depends on platform codecs. Particle details list components. Preview does not run the game. |
| JSON UI | Recognized UI files, namespace links, textures and selected entries in `_ui_defs.json` | Global variables, runtime bindings and namespace conflicts need manual review. A textual preview cannot verify a screen in Minecraft. |
| DDUI and scripts | JS and TS under behavior-pack scripts, recognized static relative imports and a list of external modules | A DDUI label uses syntax hints. Review dynamic imports, script entry points and API versions. The importer never enables Script API, modifies pack manifests or executes code to preview a resource. Scripts require explicit consent and may run in Minecraft. |

The resource pickers in Entity Designer and the texture editor select compatible files from a creation. Use **Use an independent copy** in the main Library when you need the behavior, resource links, attribution and other project records together.

## Share safely and propose a contribution

1. Confirm you have permission to distribute every included file, including manually attached dependencies. Retain authorship and the license. Remove private notes, tokens, local paths and unrelated data from your source. Automatic checks catch common patterns only.
2. Choose **Share or download**. Review the manifest, included text, file names, sizes and hashes. The share action clears the project-of-origin field. File contents and descriptions can still identify you. Check **I checked the files and permissions** and download the individual package.
3. With an author and license present, **Propose for review on GitHub** opens a new issue. Include the version, declared target, requirements, rights information, reviewed package link and SHA-256. The app does not upload the package or submit the issue for you. Never attach a personal library backup.
4. Reviewers should inspect each file and license, verify the package hash, try a copy in an isolated project and test conflicts, recovery and offline reopening on both platforms. Review scripts as text before allowing any execution.
5. Maintainers publish accepted files under `app/assets/library-<sha256>.brresource.json` and update `library-index.json` through code review. Increment the index revision, retain stable IDs and use a new version for changed bytes. **Update index** reads the reviewed Android repository catalog. A matching hash checks integrity against the index. It cannot establish the trustworthiness of a script or a third-party author.

## Format and limits for maintainers

`superior-library/1` is a UTF-8 JSON envelope containing a manifest and ordered base64 file records. Each file has a canonical pack-relative path, decoded size and SHA-256. The importer checks paths, case and Unicode collisions, size, content and known dependency links before planning writes. The format contains no archive extraction or link entries. It excludes pack manifests, UUIDs, editor configuration, extensions, private folders, credentials, caches, drafts and undo history. Validated editing records travel separately from the packs.

Resource IDs derive from the source pack UUID when available, otherwise the project name, plus the root path and identifier. Moving the root or changing its identifier can create a new resource lineage. Library revisions use three decimal components from 0 through 9999, without leading zeros. The library stores blobs and revision indexes in IndexedDB. The journal stores before and after bytes independently.

| Boundary | Limit |
| --- | --- |
| Project inventory | 50,000 visited entries and 32 MiB of indexed text. Oversized or unreadable files can be skipped. |
| One resource | 256 files, 2 MiB per text file, 8 MiB per binary, 24 MiB decoded total, 34 MiB encoded package, 2,048 dependency links |
| Project write journal | 32 MiB of before and after content combined. Additional free space is needed for staging and recovery. |
| Personal backup | 4,096 revisions, 480 MiB of encoded packages and a header below 2 MiB |
| Community catalog | 250 entries, 512 KiB index. Files load on demand. |
| Personal tags | 12 per entry, up to 36 characters each |

The existing lightweight `.brtemplate.json` format, gallery and Entity Designer templates remain separate and readable. Use a portable resource for a creation that needs its own model, texture or animation files.

After preparing the editor assets, run the regression checks from the repository root with Node and Python available.

```sh
node --test v3/library-core-test.mjs v3/script-journal-test.cjs
```

These checks exercise the bundled Brisa bytes, Entity Designer reopening, project-root remapping, version provenance, script consent, invalid inputs, cancellation and rollback. They do not replace a physical-device or Minecraft client test.

## Packaged acceptance

Set CHROME to the browser executable and install Python Playwright in the test environment. Run from the repository root after copying the signed APK and portable ZIP to the indicated paths.

```sh
python v3/library-browser.py mobile.apk pc.zip
python v3/library-versions.py mobile.apk pc.zip
python check_entity_dimensions.py mobile.apk pc.zip
python check_entity_import_order.py mobile.apk pc.zip
python v3/entity-measure-test.py mobile.apk pc.zip --matrix
```

The library journey creates fresh local profiles for each leg, blocks requests outside the editor origin and uses the original example. It checks the previous files before changing projects, a separate library backup, an independent copy in the Islands namespace, a second conflicting copy and undo, two openings, measurements, compilation, project backup and reopening on the other platform. This exercises browser profiles and packaged resources. Use separate native shell tests for file grants and recovery.
