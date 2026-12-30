# Superior Bridge for Windows · Beta 1 r11

Windows 10 or 11 x64 · .NET Framework 4.8 · WebView2 Evergreen · IMe and Hirxs

## Library and measurements

- Select **Create → Library** to save resources with related files. Review dependencies, suggested names and changes before adding a copy. Keep scripts under review. Back up the library separately as a .brlibrary file.
- Open **Community → Brisa** offline. Copy her to a new project, open the copy in Entity Designer and choose **Measure**. Set the resting height to 15 blocks, compare openings and review the hitbox separately.
- Enter decimal dimensions or drag the collision handles. The fields and sliders now agree beyond four blocks, and a 65-block column no longer shrinks to 64. Fit uses base dimensions because Bedrock 26.71 applies entity scale to the physical box. Compare both sizes before saving.
- Compare at a common scale, inspect bones and export transparent PNGs. Clearance is a geometric check. Confirm actual collisions, navigation and sampled animation bounds in your target Bedrock version.

Use a complete .brproject to continue editing on Android Beta 18.2. A .brresource.json contains one portable resource, while a .brlibrary backup contains saved library versions. The Android physical memory policy applies to Android only.

[Library walkthrough](https://github.com/mexux0711-cyber/Bridge-PC/blob/review/library-beta18.2/v3/LIBRARY.md) · [Measurement guide](https://github.com/mexux0711-cyber/Bridge-PC/blob/review/library-beta18.2/v3/MEASURE.md)

## Windows x64 downloads

Run the installer to update an existing installation or extract the complete portable folder. Keep all adjacent files together. These packages have no Authenticode signature. Verify their SHA-256 values before running. The automatic source archives still point to the initial Beta 1 tag.

**SuperiorBridge-0.1.0-beta.1-win-x64-r11-setup.exe** · 17,187,840 bytes

SHA-256 9e7f12f0d721944afa321288b523bf3b73a734e92b30d42f7780f7c416bc1a0b

**SuperiorBridge-0.1.0-beta.1-win-x64-r11-portable.zip** · 17,001,206 bytes

SHA-256 421668da891ba79affe9d7f1de50161c76dab83d95caa8edf57c1bbfe4bea830

## Optional Android diagnostics


[Download the checker (ZIP)](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-Android-Diagnostics.zip) · [Source and instructions](https://github.com/mexux0711-cyber/Bridge-PC/tree/bd8e6184788945dfe31ea5184812d67e999c571e/android-diagnostics)

`SuperiorBridge-Android-Diagnostics.zip` · 224,941 bytes

SHA-256 `46cede31af0ac7f3c943b7a1cf2d9e1521711720058dd0ca2ac32c6b965039e8`

The unchanged checker explains installation messages offline in English and Spanish. Its optional read-only device check requires ADB and the device owner's permission. It compares the installed app with Android Beta 15 (code 16). An installed Beta 18.2 (code 22) will correctly appear as a newer version.
