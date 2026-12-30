# Import files in Superior Bridge

Android Beta 18.1 and Windows Beta 1 r10 · IMe and Hirxs

## Choose a source on Android

1. Use the import action in the tool you are editing. **Browse files** opens Android's document browser. **Choose with another app** asks Android which installed apps can return the requested content. On some devices, these apps appear in the side menu of Files.
2. For images, **Choose from gallery** uses the system photo picker on Android 13 or later and an image chooser on older versions. A gallery can return a JPEG or a converted image. Use the original PNG for a texture.
3. Leave **Select multiple files** checked for a batch. If a provider only supplies one file at a time, repeat the action. A mixed selection can include geometry, animations and textures.
4. Check **Remember my choice** to skip this panel after a successful read. Use **Import settings → Always ask** in the top toolbar to reset the method. A gallery preference only skips the panel for image-only requests.

If the browser hides a file, enable **Show all files** in the import panel or use **All files** in Entity Designer. This broadens the search. The destination still checks its format. Selecting a gallery cannot turn a JPEG into a PNG. Avoid renaming a different file type to bypass a filter.

Available sources depend on Android, the installed applications, the permissions they provide and the selected file type. For remote storage, wait for the download or make a local copy while connected. Review the progress indicator. Cancel to abandon the entire pending selection and keep editing. A provider can take time to stop its own network request.

<img src="https://raw.githubusercontent.com/mexux0711-cyber/Bridge-Movile/9e951829cdd1adf4d15f04d191284bdb20db4157/evidence/import181/picker-batch-panel.png" width="235" alt="Android import methods with multi-select enabled"> <img src="https://raw.githubusercontent.com/mexux0711-cyber/Bridge-Movile/9e951829cdd1adf4d15f04d191284bdb20db4157/evidence/import181/picker-batch-chooser.png" width="235" alt="Android Files showing a provider called Brisa Lab"> <img src="https://raw.githubusercontent.com/mexux0711-cyber/Bridge-Movile/9e951829cdd1adf4d15f04d191284bdb20db4157/evidence/import181/picker-progress.png" width="235" alt="Reading a stream of unknown size with a Cancel button">

Screens from the Android API 37 test emulator. Brisa Lab is a controlled test provider used only in CI. The system can show a different chooser on your device.

## Import an entity in any order

- Open **Create → Entity**. Choose your template. Select **Model** to load a batch, or use the individual geometry, PNG and animation controls. On Windows, you can also drag files together onto the editor.
- Try importing a `.animation.json` first and assign a clip to **Walk**. Load the matching `.geo.json` next. Check the animation category again. Your assignment should still be selected.
- You can start with the texture. When several models, textures or clips could match, choose the right one in the resource selectors. Check the model and the pending files before saving.
- If the new skeleton lacks a bone, the editor identifies the name. Keep the assignment while you find the right model, select a different clip or clear the slot. An animation cannot move a missing bone.
- Review changes before saving. Original files remain separate. Model and animation names keep spaces, Unicode and compound suffixes. The project copy of a texture uses a portable Bedrock path. For example, `Brísa azul.png` can become `textures/entity/brisa_azul.png`.
- Export a complete `.brproject` for editing on the other platform. Save your imported resources before closing the app. Android temporary grants and private cache entries do not travel with the project.

## Recover a selection

| What happened | What to do |
| --- | --- |
| A provider disappeared, refused access or returned an incomplete download | Retry while connected. Choose another app or a downloaded copy if access expires. |
| The files have the same name | Rename one source copy or select them separately. Check for differences in case and Unicode composition. |
| A file is incompatible, damaged or unsupported | Select the correct original file. If it is a ZIP, verify the archive before extracting. Use the appropriate tool for the format. |
| A resource is too large or the device has too little space | Save current work, select a smaller batch or reduce the texture size in a copy. Keep free space for the original project and its backup. |
| A cloud shortcut or removable drive on Windows stops responding | Make the files available offline in Explorer or reconnect the drive. Select the files again. |
| A selection was cancelled | Reopen the same control. Cancelling a file input should leave the editor and its unsaved changes in place. |

## Which routes changed

| Entry point | Handling |
| --- | --- |
| Android WebView file inputs | `Main.onShowFileChooser` routes file requests through `ImportPicker`. This covers the file explorer, workshop and project imports, supported pack and ZIP imports, block and item tools, texture inputs, Entity Designer, templates, script files, UI tools and other resource inputs. The requesting tool controls the accepted formats and selection count. |
| Android native text editor | An external copy uses **Save As**. Only a writable document returned by the document browser can be an in-place target. |
| Folder selection, script directories and Live Sync | Folder grants keep their existing tree picker. File associations opened from another app and export destinations keep their own handling. |
| Windows | WebView2 and Explorer retain native file selection. Drag and drop uses the same Entity Designer validation and association logic as a selection. |
| Project resources already in the editor | Resource selectors use the project index. Selecting a project asset needs no external picker. |

### Android implementation

The [document and content intents](https://developer.android.com/guide/components/intents-common#Storage) use `ACTION_OPEN_DOCUMENT` and `ACTION_GET_CONTENT` with `Intent.createChooser`. There is no app allowlist. The [system photo picker](https://developer.android.com/training/data-storage/shared/photopicker) handles supported gallery requests. [WebView chooser results](https://developer.android.com/reference/android/webkit/WebChromeClient.FileChooserParams) are treated as untrusted.

The Android reader combines the data URI and ClipData, removes repeated URIs and checks temporary read grants. It rejects non-content schemes and the app's own providers. It stages bytes on a worker using private, randomly named files and exposes only completed selections to WebView through a non-exported provider. No new broad storage permission, permanent external read grant or direct filesystem access is required. Android can reclaim the cache. Interrupted copies are discarded and prior process caches are cleaned on startup.

Filters include Bedrock and project archives, text, scripts, languages, functions, Molang, JSON and JSONC, images and audio. Provider MIME values are hints. The reader checks names, UTF-8 text, JSON prefixes, image and audio headers, PNG chunks and archive paths and sizes as appropriate. Destination tools handle parsing, decoding and resource semantics. A valid header alone does not prove that a file works in Minecraft.

### Resource budgets

The Android staging ceiling is 512 files and 512 MiB in total with a 16 MiB free-space reserve. The destination may accept less. Entity Designer uses the browser's memory hint when supplied. This hint can be rounded or unavailable.

| Entity Designer | Unknown or below 4 GiB | At least 4 GiB reported |
| --- | ---: | ---: |
| Files per selection | 128 | 256 |
| Batch bytes | 24 MiB | 28 MiB |
| JSON per file | 2 MiB | 2 MiB |
| PNG per file | 2 MiB | 8 MiB |
| PNG pixel count | 2,097,152 | 4,194,304 |

Each PNG axis is limited to 2,048 pixels. The JSON scanner and selective editor still share a 2 MiB limit. The 32 MiB write journal also needs space for backups. A batch that fits the import budget can still need to be split before saving. Keep an editable backup when working with large models.

[Checks and limitations](IMPORT-RESULTS.md) · [Create Brisa](ENTITY-DESIGNER.md) · [Backup and recovery](STABILITY.md)
