# Superior Bridge for Windows · Beta 1 revision 8

**Pre-release** · Windows x64 · File version 0.1.0.8 · IMe and Hirxs

This revision pairs with [Android Beta 17.1](https://github.com/mexux0711-cyber/Bridge-Movile/tree/2b75c750d93777594afa09afdf2d04bcdb96e232). Use the [r8 build source](https://github.com/mexux0711-cyber/Bridge-PC/commit/591053a178c72a951480130a4fd07d1aca68ec05) to inspect this revision. GitHub generates the source archives for the original Beta 1 tag.

- Automatic export and Quick Deploy use one history per pack UUID on this device. Save As cancellation no longer spends a version. Verify import inside Minecraft after a handoff.
- Check block faces, state values, permutation conditions and linked resources in the export review. Compare the affected values and open the original file before changing anything.
- Keep the current editor text when saving a separate copy after an external change. Inspect a recoverable draft when reopening the file. Failed writes release the save queue and allow another attempt.
- WebView2 reports download completion to the editor. The host protects pending writes when closing and offers recovery after a renderer failure.

## Files and checksums

[Windows Beta 1 release](https://github.com/mexux0711-cyber/Bridge-PC/releases/tag/v0.1.0-beta.1) · [Optional Android diagnostics tool (ZIP)](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-Android-Diagnostics.zip)

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| [SuperiorBridge-0.1.0-beta.1-win-x64-r8-setup.exe](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r8-setup.exe) | 16,997,888 | `b25dfe834b8acea1b06b882017d1a7c57787c922e62150e663b2be20779448bd` |
| [SuperiorBridge-0.1.0-beta.1-win-x64-r8-portable.zip](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r8-portable.zip) | 16,810,434 | `4ddb5a379b94a336b474523ed1527872784a18738d3f9bbf5f9c315e3b9f6326` |

The installer and the application have no Authenticode signature. Check the hashes before using the files. Keep a separate backup of projects and templates. The installer uses the existing per-user identity. Extract the complete portable folder before starting BridgePC.exe.

The installer payload matched all 246 portable files plus the uninstaller. Isolated install, reinstall, rollback and data-retention checks passed. The browser and host suites use isolated profiles and simulated Minecraft paths. They do not establish successful in-game import.

[Stability guide](../quality/STABILITY.md) · [Test results and limits](../quality/STABILITY-RESULTS.md) · [Windows measurements](checks/MEASURE.md) · [Build](../BUILD.md)
