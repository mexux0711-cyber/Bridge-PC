# Superior Bridge for Windows · Beta 1 r14

**[Download the installer](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r14-setup.exe)** · **[Portable ZIP](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r14-portable.zip)**

**Pre-release** · Windows x64 · File version 0.1.0.14 · IMe and Hirxs

Use Windows 10 or 11 x64, .NET Framework 4.8 and the Microsoft Edge WebView2 Evergreen Runtime. Save a `.brproject` backup and close the editor. Run the installer under your existing Windows account or extract the entire portable ZIP into a new folder and open `BridgePC.exe`. These beta executables are unsigned. Windows may display an unknown publisher warning.

Both packages use the [r14 source](https://github.com/mexux0711-cyber/Bridge-PC/commit/cd0836936411c65d183491c920a4198ccf884e70). The automatic GitHub source archives reflect the original Beta 1 tag. Transfer the complete `.brproject` backup to continue editing in [Android Beta 20](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta20) · [Signed Android APK](https://github.com/mexux0711-cyber/Bridge-Movile/releases/download/v2.7.54-beta20/SuperiorBridge-2.7.54-beta20.apk).

## Animate a character

[Illustrated guide](https://github.com/mexux0711-cyber/Bridge-PC/blob/cd0836936411c65d183491c920a4198ccf884e70/v3/ANIMATION.md) · [Starter project](https://github.com/mexux0711-cyber/Bridge-PC/raw/cd0836936411c65d183491c920a4198ccf884e70/examples/Brisa.brproject) · [Finished animation in an editable project](https://github.com/mexux0711-cyber/Bridge-PC/raw/cd0836936411c65d183491c920a4198ccf884e70/examples/Brisa-Look.brproject)

Open the starter project through **Create → Projects → Open .brproject backup**. In Entity Designer choose **Animations → Make it look around → Create animation**. Select Brisa’s head and set a resting key at 0 s. At 0.50 s turn the green Y ring to 20°. At 1 s choose **Loop** to return to the first pose. Choose **Use for idle** or keep the clip unassigned. Review the file differences before saving.

- Edit rotation, position and scale using the model handles or numeric fields. Scrub in seconds, select and move groups of keys, copy poses and undo edits.
- Keep existing presets intact. Shared clips default to an independent copy. Review the destination and the other references before changing an original.
- A registration after a terminating guard or an earlier suspension no longer qualifies as a confirmed synchronous custom block registration. Uncertain paths are warnings.

## What we verified

- WebView2 on Windows opened a saved entity, animated its head and wrote the clip to the resource pack in an isolated workspace. The setup tests covered updates, rollback and data retention.
- Four round trips between clean Chromium profiles used the editor files from the APK and portable ZIP. We checked the project, add-on and resource pack, including an imported 39-key clip with one edited axis. Android file delivery was simulated in those profiles. A separate Android emulator test saved an unassigned clip in the signed app.
- In Minecraft for Windows 26.71, Brisa spawned, walked toward a player holding an apple and returned to the idle head turn. Only the example pack pair was active in the test world. Physical Android devices and Minecraft for Android remain untested.

## Limits

The viewport plays one clip in isolation. Effects, controller blending, custom clocks, expressions and unsupported interpolation may differ in Minecraft. Use code for protected tracks. The scene previews up to 16,384 keys. Clip editing has a 2 MiB file limit. If the controller has no matching condition for an action, you may need to edit it in code.

## Verify the downloads

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| [SuperiorBridge-0.1.0-beta.1-win-x64-r14-setup.exe](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r14-setup.exe) | 17,331,712 | `1d7e08a6e6d6d04642b2ed4bd8c9aee22941f4e6f2d35307da2635bee262c29a` |
| [SuperiorBridge-0.1.0-beta.1-win-x64-r14-portable.zip](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r14-portable.zip) | 17,145,843 | `886bfa542504ada69c36638624072c6bb931b7550410fdf98300ce085218f273` |

Based on bridge. v2. Original licenses and attributions apply.

## Optional Android diagnostics

[Download the checker (ZIP)](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-Android-Diagnostics.zip) · [Source and instructions](https://github.com/mexux0711-cyber/Bridge-PC/tree/bd8e6184788945dfe31ea5184812d67e999c571e/android-diagnostics)

`SuperiorBridge-Android-Diagnostics.zip` · 224,941 bytes

SHA-256 `46cede31af0ac7f3c943b7a1cf2d9e1521711720058dd0ca2ac32c6b965039e8`

The unchanged checker explains installation messages offline in English and Spanish. Its optional read-only device check requires ADB and the device owner's permission. It compares the installed app with Android Beta 15 (code 16). Android Beta 20 (code 25) correctly appears as a newer version.
