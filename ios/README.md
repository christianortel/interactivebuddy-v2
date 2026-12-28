# Interactive Buddy on iPhone

The Classic app runs your own Flash file offline using the bundled [Ruffle player](https://ruffle.rs/). It keeps the 550 × 400 play area in proportion. The game supplies the menus, economy, skins, sound and physics. The public project contains the player only. The [project reference](../reference/TARGET_BUILD.md) identifies version 1.02.

## Play from a Windows PC over Wi-Fi

1. Connect both devices to the same trusted private network.
2. Double-click **Play on iPhone.cmd** in the project folder. Pick the shared network if prompted.
3. Scan the QR code with your iPhone Camera or enter the printed address in Safari. Turn the phone sideways for larger menus.
4. Press **Ctrl+C** in the PC window to stop sharing. Each session gets a new temporary address. Keep the window open for page reloads.

This preview serves the player and your game from the PC. The preview is separate from the installed app. Safari saves depend on keeping the same PC address, browser and site data.

## Install the offline app

On a Mac, open **Classic.xcodeproj** inside this folder. Select the Classic target and enable automatic signing under **Signing & Capabilities**. Choose your Apple Account team, set a unique bundle identifier if prompted, select the connected iPhone running iOS 16 or newer, then press **Run**. See [Apple’s device and signing instructions](https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices).

If you prepared the app with your own `web/game.swf`, it opens immediately. Otherwise, tap **Choose Game** once and select your file in Files. You can also open a different SWF from Files. A successful import takes precedence over the bundled file. Progress is local to this installation.

The GitHub workflow produces an unsigned ARM64 player. An unsigned IPA requires signing and provisioning before installation.

## Controls

Tap menus and tap a category to reveal the next column. For example, choose **Items → Objects → Baseballs**. Tap in the room or drag and release to throw. With **Open Hand**, drag Buddy directly. The player pauses during app interruptions. You can use a connected keyboard for the original game's keyboard shortcuts.

## Prepare a fresh source checkout

Skip this step if the `web/runtime` directory is already present. From the repository root with Node.js 22 or newer, run

```sh
npm ci --prefix ios --ignore-scripts --no-fund --no-audit
node ios/prepare.mjs
```

For the Wi-Fi preview, use your local `ios/web/game.swf` or the existing private reference file. A native build can also import a file directly on the phone. The player fetches no game from the internet.

## Verification

The Mac build checks that the unsigned app contains the offline player and no SWFs. For the simulator only, it generates a solid-color Flash test frame, launches the app and checks the rendered pixels. The simulator test never needs a copy of the game.

To check the original menus locally, install the repository's Playwright dependency and its WebKit browser. Run `node ios/checks/touch.mjs path/to/your-file.swf`. This uses an isolated browser profile, blocks HTTP requests and writes local screenshots under the ignored `ios/output` folder.
