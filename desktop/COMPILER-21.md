# Superior Bridge for Windows · Beta 1 r17

**Review candidate** · Windows x64 · File version 0.1.0.17 · IMe and Hirxs

[Build source](https://github.com/mexux0711-cyber/Bridge-PC/tree/959d08a4e42f91e21f477560a865c74293a59091) · [Compiler and export guide](../quality/COMPILER-21.md) · [Android Beta 21 source](https://github.com/mexux0711-cyber/Bridge-Movile/tree/588d33a15655b824c1634fd64d65c07fef5708dc)

- Check the whole export, including script-only packs. Review the rule and file location for each finding. Save any pending edits before compiling.
- Detect startup errors in scripts, missing static dependencies and invalid placement state references. Unresolved runtime checks stay visible for review.
- Build in isolation, invalidate stale reviews and check staged ZIP records, paths, entry points and pack links. The Windows file writer verifies the temporary output before replacing an existing destination.
- Continue using project backups when export stops. A successful handoff does not establish an import or successful in-game behavior.

The installer and portable archive contain the same 288 application files. The installer also includes an uninstaller. An isolated update from r16 retained a test project and WebView2 profile. Both Windows executables are unsigned. Compare each download with the checksum below.

| Candidate | Bytes | SHA-256 |
| --- | ---: | --- |
| `SuperiorBridge-0.1.0-beta.1-win-x64-r17-setup.exe` | 17,390,592 | `054da9bbf408a82cdfdeb31b5ac8c51ca56b3cf407a5998c5ef83fcab26bb462` |
| `SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip` | 17,205,466 | `d5f21b393963b69670bb31c6b4b7ebbfc3e8e999275bdc640948f6eebd06d6f9` |
