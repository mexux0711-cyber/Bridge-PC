# Superior Bridge for Windows · 0.1.0-beta.1 r7

**Pre-release** · Windows x64 · IMe and Hirxs

[Build source](https://github.com/mexux0711-cyber/Bridge-PC/commit/61b9be2fda2c595cfab1bf181162a51a648d8d75) · [Workshop guide](../quality/BLOCKS.md) · [Verification](../quality/BLOCK-RESULTS.md)

## What changed

- Create a custom block in the existing workshop. Draw a texture, pick a face, adjust materials and inspect the preview beside the controls. Use the wheel or the keyboard to turn and zoom.
- Choose a version-aware preset in the file explorer. Project Diagnostics can pair geometry with materials, look up images in the terrain atlas and repair numeric shadow intensity. Check the active block with **Ctrl+Alt+B**.
- Review generated pack files before export or synchronization. Keep `.brproject` and separate template backups. Windows and Android Beta 17 use the same editor snapshot.
- The installer and portable edition retain the existing user profile and WebView2 origin. Test in a copy of your project. The preview approximates the game. See the verification report for Windows Bedrock 26.71 tests of both repairs and a new block drawn in the workshop.

## Downloads and checksums

[Installer](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r7-setup.exe) · [Portable ZIP](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r7-portable.zip)

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `SuperiorBridge-0.1.0-beta.1-win-x64-r7-setup.exe` | 16,986,624 | `2cfb15032f81547bab1250543b54aba92cb6a6fe6a2c251d58072198ad6dc4e7` |
| `SuperiorBridge-0.1.0-beta.1-win-x64-r7-portable.zip` | 16,798,801 | `3a34bc259dd2f696a53544cba9fc855408a188563700c54043c9c7bafc23d7e4` |

The Windows binaries are unsigned. Check the digest of your download before running the installer or extracting the entire portable folder. Use one edition at a time.

The bundled desktop notice refers to the previous UI Designer revision. The r7 host and installer use file version 0.1.0.7. Use the build source linked above for this revision. The original Beta 1 tag stays in place.
