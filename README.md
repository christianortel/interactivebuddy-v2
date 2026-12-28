# Interactive Buddy v2

An in-progress browser physics sandbox inspired by the Flash game. Drag a ragdoll, toss a baseball across the room and switch tools from the top menu. The current build runs in a 550 × 400 canvas that scales to fit the window.

[Run the current build](#run-the-current-build) · [See the earlier Buddy Lab prototype](#buddy-lab-2026) · [Implementation status](docs/PARITY_MATRIX.md)

![Current controls. Under Items, choose Hand then Open Hand to drag, or Objects then Baseballs to throw. Modes includes an FPS Counter.](docs/first-controls.svg)

## Run the current build

Install a current Node.js 22 release with npm. From the repository root, run the following commands.

```sh
npm ci
npm run dev
```

This [development command](package.json) builds the project first, then serves the output with Vite preview. Open the URL it prints, usually [127.0.0.1:5173](http://127.0.0.1:5173/). After editing the source, rebuild with `npm run build` and serve `dist/` with `npm run preview`.

### First minute in the room

1. Choose **Items → Hand → Open Hand**. Grab a limb, move the pointer and release. Compare a slow drag with a quick flick.
2. Select **Items → Objects → Baseballs**. Move the pointer across the room as you click to change the ball’s starting velocity.
3. Select **Modes → FPS Counter**. The counter appears in the lower-right corner. Reload the same URL and check that the selected item and mode persisted.

A fresh save starts with Open Hand and zero cash. Tools, purchases and active modes use [browser storage](src/parity/save.ts). Changing the host or port can give you a different save.

### What is implemented

[The canvas entry point](index.html) loads the [TypeScript runtime](src/parity/main.ts). It handles pointer input, physics, menus and local saves. Some behavior is still being tuned. A clean checkout can show placeholder graphics when private assets are absent. The [status matrix](docs/PARITY_MATRIX.md) distinguishes implemented features from verified ones. The [gap ledger](docs/GAP_LEDGER.md) tracks outstanding work.

For the [browser checks](tests/parity-checks.mjs), build the app and install Playwright’s Chromium browser first.

```sh
npm run build
npx playwright install chromium
npm run test:parity
```

The checks cover startup, a fixed scoring case and requests leaving localhost. See the [test plan](docs/TEST_PLAN.md) for wider coverage.

## Buddy Lab 2026

The earlier Matter.js prototype has a radial tool wheel, missions, a shop and a replay bar. The screenshot below comes from its visual tests. The [current Vite build](vite.config.js) excludes [legacy.html](legacy.html).

![Earlier Buddy Lab prototype with the tool wheel open, missions and shop on the right, and the tool rail below](tests/baselines/visual/radial-wheel.png)

[Stage](tests/baselines/visual/stage.png) · [Shop](tests/baselines/visual/shop.png) · [Skin preview](tests/baselines/visual/textured-skin.png) · [Buddy Lab branch](https://github.com/christianortel/interactivebuddy-v2/tree/codex/buddy-2026)

Run `npm run build:legacy-tests` before the Buddy Lab static smoke, CDP smoke or Python browser checks. They use `tests/artifacts/legacy/` so the production build in `dist/` stays separate. CI also runs `npm run test:parity` against `dist/`.

The [archived Buddy Lab notes](docs/BUDDY_LAB_HISTORY.md) preserve the original controls, asset pack instructions, regression commands and implementation log. For the legacy prototype, see the [asset pack guide](docs/asset-packs.md) and [Matter.js license](vendor/matter-js.LICENSE).

This is an independent fan project. The original game and its assets belong to their respective owners.
