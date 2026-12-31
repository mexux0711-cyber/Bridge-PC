# Superior Bridge for Windows · Beta 1 r15

**[Download the installer](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r15-setup.exe)** · **[Portable ZIP](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r15-portable.zip)**

**Pre-release** · Windows x64 · File version 0.1.0.15 · IMe and Hirxs

Back up your projects and close the editor. On Windows 10 or 11 x64, use .NET Framework 4.8 and the Microsoft Edge WebView2 Evergreen Runtime. Update the same Windows account with the setup program or extract the complete portable ZIP into a new folder. The executables are unsigned. Windows may show an unknown publisher warning.

Both packages use the [r15 source](https://github.com/mexux0711-cyber/Bridge-PC/commit/be540fa97da24eb3d486d4f6b27a2d7c2c38cd4f). The automatic GitHub source archives reflect the original Beta 1 tag. Transfer the complete `.brproject` backup to continue editing on [Android Beta 20.1](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta20.1) · [Signed Android APK](https://github.com/mexux0711-cyber/Bridge-Movile/releases/download/v2.7.54-beta20.1/SuperiorBridge-2.7.54-beta20.1.apk) · [Android source](https://github.com/mexux0711-cyber/Bridge-Movile/commit/10c313daf0947afc153df5133b8e774624c24a82).

## Animation editing

[Animation guide and key recovery](https://github.com/mexux0711-cyber/Bridge-PC/blob/be540fa97da24eb3d486d4f6b27a2d7c2c38cd4f/v3/ANIMATION.md)

- Step forward and backward without accumulating rounding errors. Keep off-grid timing and existing key labels. For a project with overlapping diamonds, use the nearby key selector in Pose to inspect exact times and values before editing. No keys are merged on import.
- Entity-relative rotation stays protected from the first edit. Compatible position and scale channels remain editable. Use code for the protected transform.
- Avoid playing the same animation twice through a motion state and a simultaneous overlay. Keep the old assignment, choose another clip or save without assigning it. Check external controllers in code when activation cannot be determined.

## Block placement

[Placement guide and checks](https://github.com/mexux0711-cyber/Bridge-PC/blob/be540fa97da24eb3d486d4f6b27a2d7c2c38cd4f/quality/PLACEMENT.md)

- Choose a fixed orientation, four directions or sixteen directions. Enable top and bottom variants independently. Keep native states for logic or link the model. The sample slab includes an eight-unit model and matching boxes.
- Stable sixteen-way rotation needs 1.26.40 or later. The visual rotation alone does not turn the boxes. Test directions and heights in preview without changing the saved state.
- Check placement rules in Diagnostics and export review. Inspect imported files before applying a change. Use the code editor for unsupported conditions.

The preview cannot simulate all custom expressions or controller combinations. Check the result in a test world. Based on bridge. v2. Original licenses and attributions apply.

## Verify the downloads

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| [SuperiorBridge-0.1.0-beta.1-win-x64-r15-setup.exe](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r15-setup.exe) | 17,356,800 | `a5a45c07dbc68fa677beff028f8eccbe21a87cc8dcf4a8290210ec3358e092a5` |
| [SuperiorBridge-0.1.0-beta.1-win-x64-r15-portable.zip](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r15-portable.zip) | 17,171,169 | `5006053c7d82d0ffbd2eba7b1245812d98d2030077387f31e16a953ca202b519` |

## Optional Android diagnostics

[Download the checker (ZIP)](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-Android-Diagnostics.zip) · [Source and instructions](https://github.com/mexux0711-cyber/Bridge-PC/tree/bd8e6184788945dfe31ea5184812d67e999c571e/android-diagnostics)

`SuperiorBridge-Android-Diagnostics.zip` · 224,941 bytes

SHA-256 `46cede31af0ac7f3c943b7a1cf2d9e1521711720058dd0ca2ac32c6b965039e8`

The unchanged checker explains installation messages offline in English and Spanish. Its optional read-only device check requires ADB and the device owner's permission. It compares the installed app with Android Beta 15 (code 16). Android Beta 20.1 (code 26) correctly appears as a newer version.
