# UI Designer editing surface

The canvas is the shared, offline manipulation layer of UI Designer. It edits the design document in logical GUI units. The project adapters generate pack files. Native form controls and sampled HUD values help review a layout. Actual Bedrock appearance and behavior require a game test.

## Using the surface

- Select a control, drag to position it and use a corner to resize it. Small controls keep a single lower-right grip. Zoom in to expose more handles. Double-click or double-tap to inspect.
- Shift, Ctrl, Command or Multiple selection adds or removes controls. Drag the empty desktop surface to enclose a group. Drag selected controls together. A selected parent moves its descendants once.
- Snap compares edges and centers of siblings, the parent and the safe area. Cyan guides show a match. The grid is the fallback. The gold line connects parent and control anchors.
- Align one free control within its parent or align several to the selection. Distribution spaces at least three selected controls along an axis. Forms and stack children follow source order. Drag a row to reorder it.
- Use the wheel or pinch to zoom around the pointer or midpoint. Space-drag, middle-drag or Pan moves the view. On touchscreens, drag empty space to pan and hold a control to open its menu. Escape cancels a drag. Lost pointer capture, an interrupted gesture and a second finger also discard unfinished edits.
- In Preview, interact with supported form controls or enter sample HUD values. Sliders, toggles, text fields, dropdowns, image actions and buttons use native browser focus and keyboard handling. These actions call the local form simulator.
- In Crop, move the rectangle or its edges. In Nine-slice, drag the four guides or enter inset values. The sample strip shows two destination sizes. Apply commits the UV and inset values. The original image stays unchanged.

## Integration notes

Load `ui-canvas.js` as a classic script and `ui-canvas.css` in the editor's shadow root. `SBCanvas.create(host, hooks)` owns a focusable stage and returns the following controls.

| Method | Purpose |
| --- | --- |
| `render(doc, options)` | Project the immutable document and current host state. The host supplies dimensions, selection, safe inset, grid, movement modes, preview state and sample bindings. |
| `rect(id)`, `reveal(id)` | Read document geometry or bring a control into view. |
| `align(mode)`, `nudge(dx,dy)` | Emit a document change for an eligible selection. |
| `reanchor(item, from, to)` | Change a mutable working copy while preserving its screen position where the expressions allow it. |
| `fit()`, `zoom(scale)` | Fit or choose an absolute scale. |
| `duration()`, `play()`, `pause()`, `seek(seconds)` | Sample supported transitions without rewriting source. |
| `cancel()`, `destroy()` | Cancel a gesture or dispose listeners, image references and scheduled frames. |

The host owns history, file writes, translation and texture lookup. Pointer movement only changes temporary presentation. A successful gesture emits one document through `change`. Preview never runs imported code. The surface accepts local image blob URLs and embedded PNG, JPEG or WebP data. It creates no project files by itself.

## Coverage and limits

Geometry covers the nine native anchor positions, pixels, simple percent and pixel sums, cross-axis sizing, common child extents, stacks, form rows and screen insets. Complex child measurements and fonts are estimates. The timeline samples numeric alpha, offset and size tracks. A simple flip book is estimated as a single vertical strip for taller images and a horizontal strip otherwise. Reversible playback is supported. Texture sampling is bounded to 1,024 pixels per dimension. Runtime factories, native renderers, complex bindings, exact text metrics, shaders and game input routing are outside this editing surface.

For reference, see the [JSON UI property inventory](https://wiki.bedrock.dev/json-ui/json-ui-documentation), [Mojang's sample UI](https://github.com/Mojang/bedrock-samples/blob/main/resource_pack/ui/progress_screen.json), [DDUI overview](https://learn.microsoft.com/en-us/minecraft/creator/documents/scripting/intro-to-ddui?view=minecraft-bedrock-stable) and [CustomForm API](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server-ui/customform?view=minecraft-bedrock-experimental). Support depends on the actual project SDK version. Visual comparison with an external JSON UI preview and tests in Minecraft are separate checks.

## Regression evidence

Run from the repository root with Node, Python Playwright and a Chromium browser. Set `CHROME` to the executable path when using an installed browser.

```sh
node v3/ui-canvas-test.cjs
python v3/ui-canvas-browser.py
```

Both commands passed on Windows x64 with Edge 159.0.4402.78 on December 29, 2026. Browser checks used the actual editing surface in an isolated shadow root, a desktop viewport and touch emulation in both orientations. They exercised pointer selection, drag, resize, snapping, locks, group movement, reanchoring, panning, wheel and pinch zoom, long press, motion, form reordering, keyboard activation, crop, nine-slice and teardown. A touch emulation run gives no evidence about physical Android hardware.

The browser harness times synchronous rendering through forced layout and a one-control keyboard nudge. The tables use the median of five runs per count, with a mix of labels and local test images. The last column is a single browser-reported JavaScript heap sample taken after each batch. It excludes native graphics memory and is affected by garbage collection.

| Controls | Draw, ms | Edit, ms | JS heap, bytes |
| ---: | ---: | ---: | ---: |
| 10 | 3.1 | 2.3 | 4,195,565 |
| 100 | 15.2 | 5.0 | 4,844,699 |
| 500 | 52.5 | 11.3 | 4,888,651 |
| 1,000 | 122.4 | 19.9 | 6,906,250 |

Large initial draws can exceed a frame. These measurements exclude the host editor, native file dialogs, asynchronous image decoding, display refresh and game runtime. This surface had no equivalent timing baseline in the previous beta.
