# Sketch Canvas

One local GitHub Copilot canvas for p5.js and Three.js. Open **Sketch Canvas** and pick a sketch from the session's `sketches/` folder, or use the folder button to open another folder. The canvas accepts an explicit `folderPath` as well.

- **p5.js:** Existing `.js` sketches still run in global mode (`setup()` and `draw()`). The controls panel can edit top-level literal constants directly in the source. The pinned p5.js 1.11.11 runtime is integrity-checked, downloaded on first use, and cached separately from P5 Canvas.
- **Three.js:** Use `.three.js` for single-file ES modules that import `three` and `three/addons/controls/OrbitControls.js` and render into `#stage`. **New sketch → Three.js** offers an orbiting prism and eight Living Signals starters; a starter becomes a normal editable file only when you create it. Drag to orbit and scroll to zoom in the included scenes. WebGL 2 is required; preview errors do not disable editing or saving.

The picker labels each engine based on the filename, not the code. Both use the same CodeMirror editor, live preview, and revision-checked autosave. If the file changes on disk while you edit, autosave pauses and asks which version to keep. Previews run in separate sandboxed frames, with only the selected engine loaded; local asset imports, other Three.js add-ons, and network fetches are not supported.

## Install

Use the GitHub Copilot app with canvas-extension support and Node.js 22+ with npm. Choose one installation method for Sketch Canvas:

- **Direct extension:** In **Customize → Install canvas extension**, paste `https://github.com/weastler/sketch-canvas/tree/sketch-dist/sketch-canvas`. To pin a release, use the [1.1.0 extension folder](https://github.com/weastler/sketch-canvas/tree/sketch-dist-v1.1.0/sketch-canvas) or extract the direct ZIP from the [Sketch Canvas 1.1.0 release](https://github.com/weastler/sketch-canvas/releases/tag/sketch-v1.1.0) into your Copilot extensions directory.
- **Plugin:** Add `weastler/sketch-canvas` in **Customize** marketplace settings, then install **sketch-canvas**. In the CLI, the same catalog uses its original marketplace ID:

  ```sh
  copilot plugin marketplace add weastler/sketch-canvas
  copilot plugin install sketch-canvas@p5-canvas
  ```

If you already added the `p5-canvas` marketplace, refresh it rather than adding a second copy. The old **p5-canvas** plugin and [v1.0.1 release](https://github.com/weastler/p5-canvas/releases/tag/v1.0.1) are still available. Sketch Canvas uses a different extension ID and cache; it doesn't replace or migrate your existing installation, drafts, or sketches.

## Build and test locally

```sh
export npm_config_registry=https://packagefeedproxy.microsoft.io/npm/
npm ci --ignore-scripts
npm test
npm run prepare:extension
npm run prepare:plugin
```

Use `P5_TEST_BROWSER=/path/to/chromium` if a Chromium-based browser isn't detected. The build emits a direct extension at `dist/sketch-canvas/` and an Agent Plugins package at `dist/plugin/`. Both include the required Three.js 0.180.0 modules and MIT notice, not user data. Use a session-scoped copy for evaluation.

Publishing runs only after the package tests and Windows runtime check pass. Builds from `main` update `sketch-dist`; a `sketch-vX.Y.Z` tag on `main` matching the package version creates the `sketch-dist-vX.Y.Z` snapshot and release ZIPs without moving `sketch-dist`. Feature branch builds cannot publish. The original `dist` branch and p5 release tags are unchanged.
