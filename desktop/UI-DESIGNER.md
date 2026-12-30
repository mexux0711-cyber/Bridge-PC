# Superior Bridge for Windows · Beta 1 revision 6

**Windows Beta 1 r6** · `0.1.0-beta.1` · Windows x64 · IMe and Hirxs

Open **Create → UI Designer** or press **Ctrl+Alt+U** inside a project. Choose a HUD, a shop or per-player settings. Switch between Design, Split and Code, try an action in Preview and review the generated files before writing to the project.

- Use the same JSON UI controls, form adapters, editable templates, layers, diagnostics and simulation as Android Beta 16.
- Place native screen elements with anchors and guides. Use the timeline to try supported transitions. Move form rows to change their order.
- Set up a purchase by editing its price, item and messages on the existing visual event board.
- Open a complete `.brproject` from Android and export it again for mobile editing. Keep an independent project backup before trying the beta.
- Keep transient Chromium `.crswap` files out of Dash and Live Sync during writes.
- The Windows integration keeps the designer full-width in WebView2. The version of the host and installer resources is 0.1.0.6.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `SuperiorBridge-0.1.0-beta.1-win-x64-r6-setup.exe` | 16,922,112 | `56e7189e6416dda16c21a7a8639bc2ce8a8d245f5d96acf2247ea095514b37a5` |
| `SuperiorBridge-0.1.0-beta.1-win-x64-r6-portable.zip` | 16,733,129 | `cf12a0f1f764bf605db792ec71b58961f2304ab3652bf08d67a494b96b3340c6` |

Use one distribution. For the portable edition, extract the entire ZIP before opening `BridgePC.exe`. The installer updates the existing per-user installation. The [setup guide](installer/README.md) describes the supported workflow. WebView2 is required. The setup program is unsigned. Verify its checksum before use. Preview uses local sample data. Confirm game rendering, server permissions and world behavior in a test world.

[Five editable projects, add-ons and templates](https://github.com/mexux0711-cyber/Bridge-Movile/raw/refs/heads/main/examples/SuperiorBridge-UI-Designer-examples.zip) · [Screenshots](../evidence/ui16) · [Beginner guide](../quality/UI-DESIGNER.md) · [Forms and versions](../quality/UI-FORMS.md) · [Examples and interchange](../quality/UI-EXCHANGE.md) · [Verification](../quality/UI-RESULTS.md)
