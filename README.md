# Interactive Buddy · Desktop

Play the original **Interactive Buddy v1.02** by Shock Value on your computer. This project runs your own Flash file in [Ruffle](https://ruffle.rs/). The file supplies the menus, physics, skins, effects, tools, stores and progression. The game runs on its original 550 × 400 stage at 40 fps.

## Windows

Double-click [Play Interactive Buddy.cmd](Play%20Interactive%20Buddy.cmd). The launcher uses the original Windows installation under `%USERPROFILE%\Saved Games\Interactive Buddy`, including the existing save folder. It opens an 1100 × 800 window with the game in its original proportions.

On a new PC, put Ruffle Desktop on your PATH and place your own file at `reference\private\interactive-buddy-v1.02.swf`. The launcher also recognizes `Player\ruffle.exe` and `Player\Interactive Buddy.swf` in the installation folder.

## Browser

With Node.js 22 and npm installed, run

```sh
npm ci
npm run dev
```

Open the local address printed by Vite and click **Choose game**. Select your own .swf file once. The browser remembers it locally when storage is available. Return to the same address to keep playing. To choose a different file, open the address with `?choose` at the end.

The browser and Windows launcher have separate saves. The Git repository and browser distribution contain no game file or saved progress. [Version details](reference/TARGET_BUILD.md) identify the local v1.02 file. Playback depends on Ruffle's Flash support.

## Verification

Run `npm run build`, `npx playwright install chromium` and `npm run test:classic`. The test loads a generated Flash frame, checks its size and color, reloads the page and detects requests outside the local server.

## Earlier projects

The [browser sandbox](sandbox.html) and [Buddy Lab](legacy.html) are preserved as development fixtures. Their checks use `npm run test:parity` and `npm run build:legacy-tests` respectively. They build under `tests/artifacts`, separate from the desktop player in `dist`. The [earlier development notes](https://github.com/christianortel/interactivebuddy-v2/blob/55e4fb6004879db6472fd7e8ee3bebeac24515ef/README.md) cover those experiments.

This is an independent player. Interactive Buddy and its assets belong to their respective owners.
