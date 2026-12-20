# Buddy Lab 2026

Open `arcade/index.html` in a modern browser after downloading or cloning the branch. Keep the files in this folder together. The game works offline and saves progress in the browser. Open the same file in the same browser to resume.

Drag Buddy and release to throw. Press **1–8** to pick a tool and **Q** to switch sets. For a first discovery, use **Freeze**, switch sets, then hit Buddy with **Hammer** before the ice melts.

| Key | Action |
| --- | --- |
| D | View discoveries |
| C | Choose a skin |
| V | Change rooms |
| S | Toggle slow motion |
| R | Reset the room and keep progress |
| M | Toggle sound |
| Space | Pause or resume |

## Build and test

From the repository root, use Node.js 22 or newer. Both commands use only built-in modules.

```sh
node --test arcade/physics.test.mjs
node arcade/build.mjs
```

The build creates `arcade/dist/Buddy Lab 2026.html`, a single file containing the game, artwork, fonts and font licenses. Open that file directly to play the portable version. A browser may give it a separate save from `arcade/index.html`.
