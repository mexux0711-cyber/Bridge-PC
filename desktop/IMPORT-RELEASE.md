# Superior Bridge for Windows · Beta 1 r10

**Review candidate** · Windows x64 · File version 0.1.0.10 · IMe and Hirxs

This revision pairs with Android Beta 18.1. [Inspect the r10 source](https://github.com/mexux0711-cyber/Bridge-PC/commit/d8196a5f3a757b2da43f8b45aceedd57b502e8b1). GitHub generates the automatic source archives from the original Beta 1 tag.

## Import resources in any order

- Start with a PNG, a model or an animation. Drop several related files on Entity Designer or use the individual import controls. Use **All files** when Explorer hides the file extension.
- Importing a model keeps your chosen animations. Check the listed bones if the skeleton differs. You can keep, change or remove the assignment.
- Review pending resources before saving. Check ambiguous choices in the editor. Cancelling a file request leaves the current editor open. The new import limits accommodate larger PNGs when the browser reports enough memory.
- Keep a full .brproject for editing on both platforms. For synced folders, make sure the original files are available locally. No Android picker or ADB dependency has been added to the Windows editor.

[File selection guide](../quality/IMPORTS.md) · [Verification results](../quality/IMPORT-RESULTS.md) · [Brisa](../quality/ENTITY-DESIGNER.md)

## Files and checksums

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| SuperiorBridge-0.1.0-beta.1-win-x64-r10-setup.exe | 17,109,504 | `87fedb732243edda6edd2a1a98292b3a3af4d593941b86b61546e376c8eef160` |
| SuperiorBridge-0.1.0-beta.1-win-x64-r10-portable.zip | 16,922,792 | `21e8b1c00dfe052cc3db4e1c01c93609db03ab089c96873715c64ce32dc9fccb` |

The installer and portable archive contain the same application. Keep your current projects and use the installer to update an installed copy, or extract the portable ZIP to a new folder. Windows 10 or 11 x64, .NET Framework 4.8 and Microsoft Edge WebView2 are required. The Windows application and installer have no Authenticode signature. Verify the selected download using `Get-FileHash -Algorithm SHA256` before use.

On approval, replace the two r9 application downloads on the [existing Beta 1 pre-release](https://github.com/mexux0711-cyber/Bridge-PC/releases/tag/v0.1.0-beta.1) after verifying both r10 uploads. Preserve the separate optional Android diagnostics download.
