# Superior Bridge for Windows · Beta 1 r17

**[Download the installer](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-setup.exe)** · **[Portable ZIP](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip)**

**Pre-release** · Windows x64 · File version 0.1.0.17 · IMe and Hirxs

[Build source](https://github.com/mexux0711-cyber/Bridge-PC/tree/959d08a4e42f91e21f477560a865c74293a59091) · [Compiler and export guide](https://github.com/mexux0711-cyber/Bridge-PC/blob/c45551ae37524c0a8713a25bbc08fae475070047/quality/COMPILER-21.md) · [Test results](https://github.com/mexux0711-cyber/Bridge-PC/blob/c45551ae37524c0a8713a25bbc08fae475070047/quality/COMPILER-21-REVIEW.md)

The installer and portable ZIP use the r17 source linked above. GitHub's automatic source archives still point to the original Beta 1 tag. Transfer your full `.brproject` backup to continue on [Android Beta 21](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta21) · [Signed APK](https://github.com/mexux0711-cyber/Bridge-Movile/releases/download/v2.7.54-beta21/SuperiorBridge-2.7.54-beta21.apk) · [Android source](https://github.com/mexux0711-cyber/Bridge-Movile/tree/f4c6cc1b5526aaab62985a21992ddd3a594ee5c7).

## Compiler and export reliability

- Check the whole export, including script-only packs. Review the rule and file location for each finding. Save any pending edits before compiling.
- Detect startup errors in scripts, missing static dependencies and invalid placement state references. Unresolved runtime checks stay visible for review.
- Build in isolation, invalidate stale reviews and check staged ZIP records, paths, entry points and pack links. The Windows file writer verifies the temporary output before replacing an existing destination.
- Continue using project backups when export stops. A successful handoff does not establish an import or successful in-game behavior.

The packaged Android and Windows editors agreed on 13 synthetic cases. Bedrock Dedicated Server 1.26.71.1 loaded both test exports in separate worlds. Client rendering and player interactions remain untested. Check the result in a separate Minecraft world before sharing your add-on.

Based on bridge. v2. Original credits and licenses apply.

## Windows packages

Use one distribution. The installer updates an existing per-user installation. Extract the portable ZIP to a separate folder. Back up projects before updating. Windows 10 or 11 x64 requires .NET Framework 4.8 and the Microsoft Edge WebView2 Evergreen Runtime. The executables are unsigned. Verify the download against the matching SHA-256 below.

The installer and portable ZIP contain 288 matching application files. The installer also includes an uninstaller. An isolated update from r16 retained the test project and WebView2 profile.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| [SuperiorBridge-0.1.0-beta.1-win-x64-r17-setup.exe](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-setup.exe) | 17,390,592 | `054da9bbf408a82cdfdeb31b5ac8c51ca56b3cf407a5998c5ef83fcab26bb462` |
| [SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip) | 17,205,466 | `d5f21b393963b69670bb31c6b4b7ebbfc3e8e999275bdc640948f6eebd06d6f9` |

## Optional Android diagnostics

[Download the checker (ZIP)](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-Android-Diagnostics.zip) · [Source and instructions](https://github.com/mexux0711-cyber/Bridge-PC/tree/bd8e6184788945dfe31ea5184812d67e999c571e/android-diagnostics)

`SuperiorBridge-Android-Diagnostics.zip` · 224,941 bytes

SHA-256 `46cede31af0ac7f3c943b7a1cf2d9e1521711720058dd0ca2ac32c6b965039e8`

The unchanged checker explains installation messages offline in English and Spanish. Its optional read-only device check requires ADB and the device owner's permission. It compares the installed app with Android Beta 15 (code 16). Android Beta 21 (code 28) correctly appears as a newer version.
