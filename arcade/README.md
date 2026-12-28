# Buddy Lab 2026

## Play on iPhone

The iPhone app runs the same game files as the desktop edition. All 16 tools, nine skins, three rooms, eight discoveries, prices and physics come from this folder. The app runs offline once installed. Progress is local to each installation. Safari and the app have separate saves.

Tap a tool and then tap or hold in the room. With **Grab**, drag Buddy and release to throw. **More** and **Back** switch the two tool sets. Tap the shirt to change skins, the cube to change rooms, or the trophy to open Discoveries. Rotate to use either layout. Leaving the app pauses the simulation and releases any held tool.

### Install with Xcode

1. On a Mac, keep the entire `arcade` folder together and open [BuddyLab.xcodeproj](ios/BuddyLab.xcodeproj). No npm install is needed.
2. For the simulator, choose the **BuddyLab** scheme and an iPhone running iOS 16 or later, then press **Run**.
3. For a physical iPhone, sign in to Xcode with your Apple Account. Under **BuddyLab → Signing & Capabilities**, choose your team, keep automatic signing enabled and use a unique bundle identifier if prompted.
4. Pair your iPhone with the Mac, enable Developer Mode if prompted, select your phone as the destination and press **Run**. See [Apple’s device and signing guide](https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices).

### Preview on the same Wi-Fi from Windows

On a trusted home network with Node.js 22 or later on the PC, double-click **Play on iPhone.cmd**. Choose the network shared with your iPhone if prompted. Scan the QR code with Camera or open the printed address in Safari. Keep the window open and press **Ctrl+C** to stop sharing. The preview serves only the game. Each launch creates a new temporary link. Safari keeps its save as long as you use the same browser, PC address and port.

## Play on desktop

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

### iPhone checks

From a full repository checkout with Node.js and Playwright, run the touch tests in WebKit and Chromium.

```sh
npm ci
npx playwright install webkit chromium
node arcade/checks/mobile.mjs
```

On a Mac with Xcode, run the same build checks as the iPhone workflow. Both compare all the packaged game files byte for byte with this folder.

```sh
bash arcade/checks/iphone.sh --device
bash arcade/checks/iphone.sh
```

The device command produces `arcade/output/iphone/BuddyLab-unsigned.ipa` for ARM64. It requires signing and provisioning before installation. The simulator command builds and launches the game, checks the rendered room and tool tray, and saves `portrait.png` and `BuddyLab-Simulator.zip` in the same output folder. The simulator app runs only in an iPhone simulator.
