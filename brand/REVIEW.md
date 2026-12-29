# Superior Bridge · Visual review

The approved identity ships in [Android 2.7.54 Beta 12](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta12) and [Windows 0.1.0 Beta 1 r3](https://github.com/mexux0711-cyber/Bridge-PC/releases/tag/v0.1.0-beta.1). The published files match the reviewed builds byte for byte. The source revisions used for packaging are [Android a12b49e](https://github.com/mexux0711-cyber/Bridge-Movile/tree/a12b49e2093fddbc405fd391bc9351102111240c) and [Windows ef8267f](https://github.com/mexux0711-cyber/Bridge-PC/tree/ef8267f7e81a02bdef7985e44ac15cab151a3bf9).

## Checks on 2026-12-29

| Area | Result |
| --- | --- |
| Original artwork | The 1254 px PNG matches the supplied file. The checker validated 17 source and output images and both adaptive-icon resources. The 28 old artwork downloads were removed from the input list. |
| Android package | The launcher label is Superior Bridge. Package ID `app.ime.bridgemobile`, version code 13. Alignment, APK v2 and v3 signatures and the original IMe certificate passed verification. |
| Launcher simulation | Decoded both xxxhdpi layers from the signed APK. The farthest pixel corner was 32.009 dp from the center for each layer, inside the 33 dp safe radius. Reviewed circle, rounded square, squircle and teardrop previews in color and themed monochrome. |
| Android web UI | Captured 18 frames from APK assets in offline Edge. Home and Create were checked at 390 × 844, 844 × 390, 800 × 1280 and 1280 × 800 in light and dark modes. Also captured startup and About. Verified button hit testing, logo loading, workshop controls and accent colors. |
| Upgrade | Loaded Beta 11 and Beta 12 in one isolated browser profile. The project retained 17 pack files, four cards and its personal template. A separate fixture retained Spanish and a local extension with custom teal theme colors. |
| Script compatibility | The regression fixture covers a Beta 11 graph with the old generated warning. Reopening and position changes preserve the earlier source. Manual script changes still block an overwrite. |
| Editor regression | All 22 v3 test files, 39 validator cases, compatibility checks, JSON workers, Script API completions, script imports, Android channel simulation and offline settings tests passed. Export, import, reopening and reversal retained the V2 and V3 behavior. |
| Windows | The WebView2 test host verified the new name, logo and button color, offline project creation, backup, export, reopening and folder storage. Isolated setup tested shortcut migration, rollback, existing user data and removal. All 212 portable files matched the installer payload. The extra setup file is the uninstaller. |

## Download checksums · SHA-256

- `SuperiorBridge-2.7.54-beta12.apk` · `8df4ae13a85d978ff281211035bce7d57ab6bb0cab71bedcdd32a29c82423e11`
- `SuperiorBridge-0.1.0-beta.1-win-x64-r3-setup.exe` · `f05f1f56ca727cb16099134cfd6cfe52bb7fa65c0c0adb58c22b8428589338b2`
- `SuperiorBridge-0.1.0-beta.1-win-x64-r3-portable.zip` · `22effa56204f11066b9a50741cadab1675f7fed95f09fc27b6c3d4b2cf6a7b5a`

Use the [artwork and screenshot instructions](README.md) to repeat the visual checks. For the extension and preference test, run `python brand/upgrade.py previous.apk candidate.apk` in the Android checkout.

Android OS installation, system splash, native actions and vendor-specific launcher behavior still need physical-device testing. The Windows packages are unsigned. Windows setup tests used disposable files and simulated registration. No user installation or production profile was changed.
