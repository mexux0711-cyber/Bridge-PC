# Superior Bridge for Windows · Beta 1 r10

**Pre-release** · Windows x64 · File version 0.1.0.10 · IMe and Hirxs

This revision pairs with [Android Beta 18.1](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta18.1). [Inspect the r10 source](https://github.com/mexux0711-cyber/Bridge-PC/commit/d8196a5f3a757b2da43f8b45aceedd57b502e8b1). GitHub generates the automatic source archives from the original Beta 1 tag.

## Import resources in any order

- Start with a PNG, a model or an animation. Drop several related files on Entity Designer or use the individual import controls. Choose **All files** if a filter hides a resource. The editor still checks the selected file.
- Importing a model keeps your chosen animations. Check the listed bones if the skeleton differs. You can keep, change or remove the assignment.
- Review pending resources before saving. Check ambiguous choices in the editor. Cancelling a file request leaves the current editor open. When WebView2 reports at least 4 GiB of memory, Entity Designer accepts PNGs up to 8 MiB and 2,048 pixels per side.
- Keep a full `.brproject` for editing on both platforms. For synced folders, make sure the original files are available locally. The Windows editor works without ADB.

[File selection guide](https://github.com/mexux0711-cyber/Bridge-PC/blob/main/quality/IMPORTS.md) · [Verification results](https://github.com/mexux0711-cyber/Bridge-PC/blob/main/quality/IMPORT-RESULTS.md) · [Brisa](https://github.com/mexux0711-cyber/Bridge-PC/blob/main/quality/ENTITY-DESIGNER.md)

## Downloads and checksums

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| [SuperiorBridge-0.1.0-beta.1-win-x64-r10-setup.exe](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r10-setup.exe) | 17,109,504 | `87fedb732243edda6edd2a1a98292b3a3af4d593941b86b61546e376c8eef160` |
| [SuperiorBridge-0.1.0-beta.1-win-x64-r10-portable.zip](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r10-portable.zip) | 16,922,792 | `21e8b1c00dfe052cc3db4e1c01c93609db03ab089c96873715c64ce32dc9fccb` |

Both downloads contain the same application. Use Windows 10 or 11 x64 with .NET Framework 4.8 and [Microsoft Edge WebView2](https://developer.microsoft.com/microsoft-edge/webview2/). The application and installer have no Authenticode signature. In PowerShell, run the line for your download and compare the result with the table above.

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath ".\SuperiorBridge-0.1.0-beta.1-win-x64-r10-setup.exe"
Get-FileHash -Algorithm SHA256 -LiteralPath ".\SuperiorBridge-0.1.0-beta.1-win-x64-r10-portable.zip"
```

Back up your projects and close the editor before updating. Run the installer under the same Windows account to update an installed copy. For the portable edition, extract the entire ZIP into a new folder and run `BridgePC.exe`.

## Optional Android diagnostics

[Download the checker (ZIP)](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-Android-Diagnostics.zip) · [Source and instructions](https://github.com/mexux0711-cyber/Bridge-PC/tree/bd8e6184788945dfe31ea5184812d67e999c571e/android-diagnostics)

`SuperiorBridge-Android-Diagnostics.zip` · 224,941 bytes

SHA-256 `46cede31af0ac7f3c943b7a1cf2d9e1521711720058dd0ca2ac32c6b965039e8`

The unchanged checker explains installation messages offline in English and Spanish. Its optional read-only device check requires ADB and the device owner's permission. It compares the installed app with Android Beta 15 (code 16). An installed Beta 18.1 (code 21) will correctly appear as a newer version.
