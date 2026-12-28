// Run after npm run build. This single-frame SWF paints a teal 550 × 400 stage at 40 fps.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const frame = Buffer.from("46575308240000007800055f00000fa00000280100441100000000430215d8cb40000000", "hex");
const server = await preview({ configFile: false, preview: { host: "127.0.0.1", port: 8766 } });
let browser;
try {
  const url = server.resolvedUrls.local[0];
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const page = await browser.newPage({ serviceWorkers: "block" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route(/^https?:/, route => {
    if (route.request().url().startsWith(url)) return route.continue();
    errors.push("Unexpected network request: " + route.request().url());
    return route.abort();
  });

  async function checkFrame() {
    await page.waitForFunction(() => document.querySelector("ruffle-player")?.ruffle().metadata);
    const player = page.locator("ruffle-player");
    const meta = await player.evaluate(el => el.ruffle().metadata);
    assert.deepEqual([meta.width, meta.height, meta.frameRate], [550, 400, 40]);
    await page.waitForFunction(() => {
      const canvas = document.querySelector("ruffle-player").shadowRoot.querySelector("canvas");
      if (!canvas?.width || !canvas.height) return false;
      const ctx = canvas.getContext("2d");
      return [0.05, 0.5, 0.95].every(t => {
        const [r, g, b, a] = ctx.getImageData(t * canvas.width, t * canvas.height, 1, 1).data;
        return r === 21 && g === 216 && b === 203 && a === 255;
      });
    });
    const box = await player.locator("canvas").boundingBox();
    assert.ok(box && box.width > 0 && Math.abs(box.width - box.height * 550 / 400) < 2, "Visible 550:400 playfield");
  }

  await page.goto(url);
  await page.getByText("Choose game", { exact: true }).waitFor({ state: "visible" });
  await page.locator("#file").setInputFiles({
    name: "game.swf", mimeType: "application/x-shockwave-flash", buffer: frame
  });
  await checkFrame();
  await page.reload();
  await checkFrame();
  assert.deepEqual(errors, []);
  console.log("Verified local file selection, Flash playback, aspect ratio, saved file reload and offline operation.");
} finally {
  await Promise.all([browser?.close(), server.close()]);
}
