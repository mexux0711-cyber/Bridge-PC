# Minecraft Live Sync

**Superior Bridge for Android Beta 14 and Windows Beta 1 r5** · Review builds · IMe and hirxs

[Compiler and watch behavior](compile.md) · [Android storage and Quick Deploy](https://github.com/mexux0711-cyber/Bridge-Movile/blob/review/live-sync-beta14/android-sync/README.md) · [Windows configuration](https://github.com/mexux0711-cyber/Bridge-PC/blob/review/live-sync-r5/desktop/LIVE.md) · [Verification](LIVE-RESULTS.md)

## First test

1. Save your project and export a `.brproject` backup. Export private templates separately. Work with a copy of your world. Close the world before linking, restoring or changing pack identities.
2. Open **Projects → Link to Minecraft** or the two-arrow status control. On Windows, **Ctrl+Alt+M** opens the panel. Right-click the indicator for the same actions. If an earlier Dash destination is still linked, disconnect it explicitly first.
3. Choose the folder used by the game you will test. On Windows the detected choices include retail and Preview, both modern GDK and older UWP layouts. You can choose a custom parent of the pack directories. On Android, select the active `com.mojang` folder in the system picker when available. If the game folder is inaccessible, skip to Quick Deploy.
4. Match the header UUIDs and check every path and version. A single matching global or development pack is updated in its existing location. New packs go to `development_behavior_packs` and `development_resource_packs`. Multiple matching installed copies, newer installed versions, mismatched pack types and conflicting paths stop deployment. Resolve the conflict in Minecraft or review a separate backup before relinking.
5. Expand the new, replaced and removed file lists. Choose **Back up and sync**. Declining writes leaves your existing packs alone. A link can stay connected before its first sync. Automatic modes become available after that first preview has been accepted.
6. In Minecraft, activate the correct packs on your test world. Set **Game version** to the version you actually run, using the three-part creator format, such as `1.26.70`. The starting value comes from the project. The editor verifies files on disk. Only Minecraft can confirm activation.

A world can have its own pack copy. If the editor finds such a manifest, it warns you. The editor never updates world copies or level databases. Back up the world, then use the game’s world settings to deactivate the old copy and activate the intended pack. Reopen the test world to check. Some worlds and storage providers hide this information. Missing copies in the preview cannot rule out a private world copy.

## Repeat edits

| Mode | Behavior |
| --- | --- |
| Manual Synchronization | **Sync Now** previews the saved output. On Windows use **Ctrl+Alt+Y**. |
| Synchronize on Save | A short delay groups consecutive editor saves. A successful compilation applies the differences automatically. |
| Synchronize on Project Refresh | Rebuilds when you explicitly refresh the project. Use this after editing outside the app. |
| Watch Mode | Includes saves and refreshes. Checks for external edits on supported source directories while the editor is visible. Restarting watch clears its baseline and opens a clean rebuild preview. |
| Full Rebuild | Discards the hot compiler cache. Compares all compiled output and still skips identical destination files. |

Only saved source files participate. Keep the editor open while working. A failed compile leaves the previous deployment intact. Open **Project Diagnostics** to check your files and **Content Log Analyzer** to inspect game messages. The analyzer can watch a selected log directory when the platform allows. A clean compile cannot guarantee that Minecraft accepts every component or script event.

## Quick Deploy

Use this option when direct access is unavailable. Enter the highest installed BP or RP version if known. This is especially helpful on a new device. The preview keeps the project UUIDs, raises the copy’s versions above the source, entered version and previous local reservations, and aligns dependencies between the included packs. Script API module dependencies stay unchanged. A cancelled Android import can leave a skipped version number. The project files retain their original versions.

Confirm the preview. The editor generates a `.mcaddon` containing a `.mcpack` for each included pack. Android offers the archive directly to Minecraft through a temporary read-only grant. If Android cannot open it there, choose where to save the file and open it from Files. On Windows this option downloads the archive. Check Minecraft’s import notification and verify both active packs. If Minecraft ignores an older version, enter the actual installed version and try again. Avoid mixing a manually imported pack and a development copy with the same UUID. If you already have a direct link, use it or disconnect it first.

## After synchronization

| Changed files | Suggested action |
| --- | --- |
| Only scripts or functions | Run `/reload` or leave and reopen the world. |
| Entities, blocks, textures, models, sounds, UI, mixed edits or other content | Reopen the world. On game versions from 1.26.10, the panel can also copy `/reload all`. This reconnects players. |
| New or changed manifests | Verify active packs and dependencies in world settings first, then reopen. Restart the game if old assets remain cached. |

Commands require cheats and the appropriate permissions. Nothing is sent into the game automatically. Acknowledging a reload clears the editor reminder. It cannot detect an in-game reload. The [current command reference](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/commandsreference/examples/commands/reload?view=minecraft-bedrock-stable) describes the difference between the two commands. The [26.10 fix](https://www.minecraft.net/en-us/article/minecraft-26-10-bedrock-changelog) addresses packs outside development folders. Our suggestion threshold is conservative. An editor-controlled local client command channel is not assumed. The [original bridge workflow](https://bridge-core.app/guide/misc/com-mojang-syncing/) also separates file updates from testing inside the game.

## Recover or disconnect

Before writing, the editor commits the previous bytes to a private IndexedDB journal. Each native write checks the expected file hash and the editor reads the result back. A mismatch stops the operation. After interruption, reconnect the same storage and choose **Recover backup**. Recovery refuses to replace an unexpected manifest or externally edited file. If it stops, keep the device data, back up the folder separately and inspect the reported path. Avoid clearing application data.

**Synchronization History** contains the last 40 events and can roll back the last three change sets in reverse order. Recovery and manual restoration switch to manual mode. Only files originally created by this link are eligible for automatic removal when they disappear from compiled output. Files already present before linking are retained. Empty folders may remain. No transaction can make two pack folders change simultaneously in a running game.

**Disconnect** removes the local link and its rollback copies after confirmation. Export any needed backups first. The last link releases the editor’s saved folder grant. Installed packs remain. Project archives contain no link, machine path or deployment history.

## Format references

The [manifest specification](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/addonsreference/packmanifest?view=minecraft-bedrock-stable) describes version comparisons during import. The [Bedrock file extension reference](https://learn.microsoft.com/en-us/minecraft/creator/documents/minecraftfileextensions) describes the archive layout. Live Sync supports three-part numeric versions represented by arrays or strings. It stops on ambiguous versions, unsupported project types, excessive file sizes, path conflicts and unsupported storage operations. Each update allows up to 128 MiB of changed previous content in its backup. Backups also depend on available local storage.
