# Superior Bridge for Windows · Beta 1 r13

**[Download the installer](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r13-setup.exe)** · **[Portable ZIP](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r13-portable.zip)**

**Pre-release** · Windows x64 · File version 0.1.0.13 · IMe and Hirxs

Use Windows 10 or 11 x64, .NET Framework 4.8 and the Microsoft Edge WebView2 Evergreen Runtime. These beta executables are unsigned. Windows may display an unknown publisher warning. Keep a .brproject backup before updating. The [r13 source](https://github.com/mexux0711-cyber/Bridge-PC/commit/7bbb64a1e395532d22c8696e6a6d5ce18932c371) shares its block editor with [Android Beta 19.1](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta19.1).

## Custom block components

- Check the exact registration in the behavior pack entry and its imports. See why an item registration, an unloaded file or an uncertain result needs attention.
- Find existing registrations and review an import or a test message before writing. Preserve manual parameters and permutations when reopening supported blocks.
- Review the compiled behavior pack before export, Live Sync or Quick Deploy. A proven loss stops delivery. Editable project backups remain available.
- Use **Project Diagnostics → My block is missing** to separate editor, package, Creative, placement, rendering and script issues.

## Tested with Bedrock

Each package exported a two-block example in a separate Chromium profile. In Minecraft for Windows 26.71, both blocks appeared in Creative, both /give commands worked and placing the green block triggered its chat message. Bedrock Dedicated Server 1.26.71.1 also loaded both packs. The Android test used the editor extracted from the signed APK. Android game clients and physical phones remain untested.

The original community report still needs its project or first relevant game error. See the [guide and reproducible tests](https://github.com/mexux0711-cyber/Bridge-PC/blob/7bbb64a1e395532d22c8696e6a6d5ce18932c371/quality/CUSTOM-BLOCKS.md).

## Verify the downloads

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| [SuperiorBridge-0.1.0-beta.1-win-x64-r13-setup.exe](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r13-setup.exe) | 17,280,512 | `5eafd2ae6c092eeb74c75639842881769ea0fb4840ab297fa9250af93685ff27` |
| [SuperiorBridge-0.1.0-beta.1-win-x64-r13-portable.zip](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r13-portable.zip) | 17,094,339 | `4d5188c8b5262e022419ddda45772746d6048e18b7284d956c0abf8fdd5ee94c` |

Run the installer or extract the entire portable ZIP and start BridgePC.exe. The GitHub source archives on the existing Beta 1 release reflect the original tag. Based on bridge. v2. Original licenses and attributions apply.

## Optional Android diagnostics

[Download the checker (ZIP)](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-Android-Diagnostics.zip) · [Source and instructions](https://github.com/mexux0711-cyber/Bridge-PC/tree/bd8e6184788945dfe31ea5184812d67e999c571e/android-diagnostics)

`SuperiorBridge-Android-Diagnostics.zip` · 224,941 bytes

SHA-256 `46cede31af0ac7f3c943b7a1cf2d9e1521711720058dd0ca2ac32c6b965039e8`

The unchanged checker explains installation messages offline in English and Spanish. Its optional read-only device check requires ADB and the device owner's permission. It compares the installed app with Android Beta 15 (code 16). An installed Beta 19.1 (code 24) will correctly appear as a newer version.
