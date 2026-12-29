# Minecraft Live Sync on Windows x64

Open a project in Superior Bridge. Save a `.brproject` backup and keep a separate copy of any existing pack you plan to update. Close the test world before the first sync.

Use the two arrows in the toolbar or **Ctrl+Alt+M**. Under **Link to Minecraft**, choose Bedrock or Preview, then confirm the folder in the Windows dialog. Check the UUIDs, versions, pack folders and proposed file changes. Approve the first transfer explicitly. **Ctrl+Alt+Y** opens a sync preview for a linked project. Both shortcuts appear in **F1** help.

## Choosing a destination

The [Windows GDK migration guide](https://learn.microsoft.com/en-us/minecraft/creator/documents/gdkpcprojectfolder) documents the current locations and the previous retail location. The [Microsoft GameTests guide](https://github.com/microsoft/minecraft-gametests/blob/main/README.md) also documents the old Preview package family.

| Detected storage | Location |
| --- | --- |
| Minecraft Bedrock · GDK | `%APPDATA%\Minecraft Bedrock\users\shared\games\com.mojang` |
| Minecraft Preview · GDK | `%APPDATA%\Minecraft Bedrock Preview\users\shared\games\com.mojang` |
| Minecraft Bedrock · UWP | `%LOCALAPPDATA%\Packages\Microsoft.MinecraftUWP_8wekyb3d8bbwe\LocalState\games\com.mojang` |
| Minecraft Preview · UWP | `%LOCALAPPDATA%\Packages\Microsoft.MinecraftWindowsBeta_8wekyb3d8bbwe\LocalState\games\com.mojang` |

Discovery checks for existing storage folders. Open the game once if its folder has never been created. A migrated PC can retain both sets of folders. Select GDK for current versions. A detected folder alone does not establish which executable is running. There is no need to start a game process from the editor.

For a custom location choose a dedicated local folder containing the pack collections, or choose one collection and verify the parent shown in the consent dialog. A custom folder is usable for testing file output, but Minecraft will only discover a folder it actually loads. Avoid cloud-managed folders with reparse points. Keep your working project and its generated packs separate.

### Existing add-ons

- New packs belong in `development_behavior_packs` and `development_resource_packs`. An already imported, matching pack can be updated in its existing global `behavior_packs` or `resource_packs` directory. Check the preview carefully, especially for replacements in a global directory. Packs using the same UUID can affect multiple worlds.
- Duplicate matching UUIDs, a different pack at the intended path, a newer installed version or a changed managed file can stop a transfer. Back up the files, inspect the copies and resolve the mismatch before reconnecting. Keep the original UUIDs when updating an existing pack.
- A world can hold its own independent copies. The [Minecraft folder guide](https://learn.microsoft.com/en-us/minecraft/creator/documents/addonpackinstallation) describes these world-specific folders. The inventory reads pack manifests in accessible `minecraftWorlds` folders. In GDK it also checks per-account worlds under the corresponding `users` directory. Account folder names are masked in the reported paths. These are copy detections. The editor cannot establish which packs are enabled in the current game session.
- Live Sync never writes inside a world or opens its database. If a separate copy is detected, make a **copy of the world** in Minecraft. Apply the updated packs in the copy using the world's Behavior Packs and Resource Packs settings. Reopen it, verify the versions and inspect the Content Log before changing the original. If the game refuses to use a new copy, keep the backup and test in a new world. Avoid manually deleting world files.
- A successful file transfer confirms the files on disk. Follow the displayed reload guidance and test in Minecraft. A locked file can require closing the world or game. Check **Project Diagnostics** before retrying and use **Content Log Analyzer** for game messages.

## Storage and safety boundaries

The [desktop adapter](web/minecraft-target.js) uses a fixed request protocol with the [WebView2 host](host/LivePort.cs). Only the local top-level editor page can send these requests. Native code presents a folder consent dialog before granting read/write access. The remembered folder grants live inside the existing local WebView2 profile. The project link, history and recovery journal stay in the editor's local database. These paths and permissions do not travel in project backups. Disconnecting the last linked project releases the folder grant.

The [file layer](host/MinecraftTarget.cs) validates local paths, rejects junctions, traversal, world markers, editor workspace markers and unsupported paths. It hashes up to 128 files per native request and serializes operations in a background queue. Each write verifies the expected SHA-256 or requires an absent destination. New bytes are staged and flushed on the destination volume before a rename or replacement. Only individual files are removed. Empty directories can remain after an undo. The transaction across files uses the shared editor's local journal. If interrupted, recover the pending operation before starting another. Preserve any unexpected `.sb-*.tmp` files until recovery has been verified.

Use a local Windows filesystem with replacement support, preferably NTFS. Limits include 32 MiB per file, 1 MiB per manifest, 16 MiB of manifest input per scan, 10,000 scanned pack folders and 255 characters for a complete destination path. A long path can also exceed a Windows directory limit. The host refuses unsupported locations or blocked operations. Protected or unreadable content, remote devices and inaccessible worlds can prevent identification or direct updates. Use Quick Deploy or an ordinary export where appropriate.

## Repeatable checks

From the Windows repository root after preparing the pinned build inputs, run the following commands.

```powershell
python desktop/build.py --offline --check
pwsh -NoProfile -File desktop/checks/target-files.ps1
```

The first command compiles a separate test host. Its [isolated native checks](checks/LiveChecks.cs) use temporary GDK, Preview, UWP and custom directories with simulated approval. The host verifies permission boundaries, JSONC discovery, world copy recognition, binary and empty files, Unicode paths, conflicts, guarded removal, rollback, incremental replacement and undo. The [editor check](checks/HostChecks.cs) opens the toolbar and captures `build/desktop/checks/live-sync.png`. Test pickers and approvals are excluded from the shipping executable.

The [NTFS check](checks/target-files.ps1) uses PowerShell 7. It verifies permission persistence, a junction pointing outside the approved directory, an exclusive file lock and an external edit. It times SHA-256 checks for 2,000 files of 1 KiB in 16 requests. One local run took 1,288.19 ms before caching repeated directory marker checks within each batch and 707.80 ms after that change. These individual timings exclude compilation, IPC, initial file creation and writing. File system caching and machine load affect the results.

These checks use simulated storage layouts and an isolated WebView2 profile. They leave the real Minecraft installation and user worlds untouched. Live reload behavior, activation of existing world copies and imports still need validation in disposable worlds in the retail game and Preview.
