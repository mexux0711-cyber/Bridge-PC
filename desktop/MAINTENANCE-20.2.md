# Superior Bridge for Windows · Beta 1 r16

**[Download the installer](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r16-setup.exe)** · **[Portable ZIP](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r16-portable.zip)**

**Pre-release** · Windows x64 · File version 0.1.0.16 · IMe and Hirxs

[Build source](https://github.com/mexux0711-cyber/Bridge-PC/tree/16f431fee2e5bf6c9ff848d9e14326d099f80540) · [Creator and test guide](https://github.com/mexux0711-cyber/Bridge-PC/blob/005296b7f99debd06f42c83a2a23c596d6729888/quality/MAINTENANCE-20.2.md)

The installer and portable ZIP use the r16 source linked above. GitHub's automatic source archives still point to the original Beta 1 tag. Transfer your full `.brproject` backup to continue on [Android Beta 20.2](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta20.2) · [Signed APK](https://github.com/mexux0711-cyber/Bridge-Movile/releases/download/v2.7.54-beta20.2/SuperiorBridge-2.7.54-beta20.2.apk) · [Android source](https://github.com/mexux0711-cyber/Bridge-Movile/tree/4f44f7b9cb5663025c811a37d9d52a2c25c8b740).

## Animation keys

- Duplicating a key after stepping at 12 FPS now reaches the occupied time at 0.375 s. Review the two values and choose whether to replace or cancel. The original key stays in its source slot.
- Existing close keys are never merged on import. In Pose, choose a nearby key by its full time and values. Keep a project backup before removing an unwanted key.
- The editor checks overlapping conditions before assigning the same clip to simultaneous actions. For an unfamiliar controller, review it in code or save without assigning.

## Blocks and diagnostics

- Review related placement repairs together. They now share a single proposal for each file. If changes conflict, narrow the selection or cancel. Save a backup before applying.
- Reuse an unchanged sample slab after restoring its previous model. If another model occupies the identifier or path, keep it or create a separate geometry without changing the block ID.
- Imported blocks preview matching textures, light and transformations in permutation order. Complex rules can require a code review. The editor counts native states when checking the 65,536 combination limit.
- The editor recognizes reversed and parenthesized comparisons and more than one incorrect placement value per expression. It checks actual uses of a state when you remove it.

Check the final appearance in a separate Minecraft world. Based on bridge. v2. Original credits and licenses apply.

## Windows packages

Use one distribution. The installer updates an existing per-user installation. Extract the portable ZIP to a separate folder. Back up projects before updating. Windows 10 or 11 x64 requires .NET Framework 4.8 and the Microsoft Edge WebView2 Evergreen Runtime. The executables are unsigned. Verify the download against the matching SHA-256 below.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| [SuperiorBridge-0.1.0-beta.1-win-x64-r16-setup.exe](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r16-setup.exe) | 17,366,016 | `e977e6b6f26f9393151864604768e6ccf27abbea5ae18c1e3f495eeff9542d46` |
| [SuperiorBridge-0.1.0-beta.1-win-x64-r16-portable.zip](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r16-portable.zip) | 17,180,503 | `38d198815b09edc2dbc69b6ff454a47ba3c95f9df2c1a05c9923010a7c03bbf8` |

## Optional Android diagnostics

[Download the checker (ZIP)](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-Android-Diagnostics.zip) · [Source and instructions](https://github.com/mexux0711-cyber/Bridge-PC/tree/bd8e6184788945dfe31ea5184812d67e999c571e/android-diagnostics)

`SuperiorBridge-Android-Diagnostics.zip` · 224,941 bytes

SHA-256 `46cede31af0ac7f3c943b7a1cf2d9e1521711720058dd0ca2ac32c6b965039e8`

The unchanged checker explains installation messages offline in English and Spanish. Its optional read-only device check requires ADB and the device owner's permission. It compares the installed app with Android Beta 15 (code 16). Android Beta 20.2 (code 27) correctly appears as a newer version.
