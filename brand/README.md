# Superior Bridge visual identity

**IMe** and **hirxs** maintain Superior Bridge. The editor is based on [bridge. v2.7.54](https://github.com/bridge-core/editor/tree/v2.7.54). Keep the original engine credits, GPL v3 license and third-party notices.

## Artwork

[Bridge-Red.png](Bridge-Red.png) is the supplied 1254 × 1254 source, preserved byte for byte. Its two red sections, gradient, dark plate and transparent perimeter are part of the artwork. The upstream SVG files embed raster versions of the former mark. No editable vector source for the red mark was supplied.

[IconAssets.java](IconAssets.java) scales the original at a single aspect ratio. The checked-in PNGs let both applications build offline. To reproduce them after an intentional artwork change, review the new original, update its digest in the tool and run `java brand/IconAssets.java` from the repository root with JDK 21. Review the output before updating [assets.json](assets.json).

| Surface | Source and behavior |
| --- | --- |
| Android 8–12L | The v26 adaptive icon combines a solid dark background with the full-color foreground. The round icon uses the same layers. |
| Android 13 and later | A v33 override adds the alpha mask of the red shapes for themed icons. The launcher supplies the tint. |
| Startup | The launch theme uses a centered mark before API 31 and the system splash icon on API 31 and later. The web startup view follows the device color scheme. |
| Editor and workshop | The start page, project fallback, menus, About and workshop use the 512 px image. Favicons, touch icons, maskable variants and social cards are under `app/assets/img`. |
| Windows | The host, setup and uninstaller use an ICO built from the 16, 32, 192 and 256 px versions. The existing profile, origin, storage folder, updater inventory and executable names remain compatible. |

The foreground and monochrome layers use a 432 px square at xxxhdpi. The test checks the farthest corner of every nontransparent pixel against the [Android adaptive icon safe zone](https://developer.android.com/develop/ui/views/launch/icon_design_adaptive). See also the [system splash screen guidance](https://developer.android.com/develop/ui/views/launch/splash-screen).

## Color and compatibility

| Role | Color |
| --- | --- |
| Primary actions, selection and progress | `#E50914` |
| Light highlight and focus | `#FF3344` |
| Dark active text and pressed controls | `#A00012` |
| Accent on dark surfaces | `#FF4455` |

[The preparation adapter](../changes/identity.py) patches the two stock themes at build time. It keeps syntax tokens, status colors, user-defined themes, custom project data and extension IDs separate from brand labels. Existing technical keys, package and origin names remain unchanged. For older node graphs, the editor recognizes the exact legacy generated warning line without treating an edited script as an untouched file.

## Checks before review

See the [visual review record](REVIEW.md) for package hashes, results and remaining device checks.

- Run the platform build from [BUILD.md](../BUILD.md). Preparation validates the bundle anchors and the artwork inventory. If an older checkout has additional cached icons or installation screenshots under `app/assets/img`, move those untracked downloads into local build storage before preparing again.
- Run `python brand/check.py path/to/package` to verify an APK or portable ZIP against its prepared checkout. Use `python brand/check.py` to check only local resources.
- With Python Playwright and CHROME pointing to a Chromium browser, run `python brand/screens.py path/to/android.apk` and `python brand/masks.py path/to/android.apk`. The screen suite uses real packaged web assets at phone and tablet sizes in both orientations and themes. It holds the entry request briefly to capture the startup view. The mask preview uses the actual compiled Android layers and a sample system tint.
- Review the PNGs and JSON under `build/review`. Browser captures do not verify a physical device, Android system splash animation or a manufacturer's launcher. Test those on hardware before claiming device coverage.
- Follow the platform [release policy](../BUILD.md#release-policy). The visual identity was approved for Android Beta 12 and Windows Beta 1 r3.
