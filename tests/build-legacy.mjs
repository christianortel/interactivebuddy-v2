// Build the archived test fixture separately. Never add legacy.html to dist.
import { rename, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "vite";
import config from "../vite.config.js";

const outDir = resolve("tests/artifacts/legacy");
await build({
  ...config,
  configFile: false,
  build: {
    ...config.build,
    outDir,
    rollupOptions: { input: { index: resolve("legacy.html") } }
  }
});
await rename(resolve(outDir, "legacy.html"), resolve(outDir, "index.html"));

// A clean checkout has no optional private packs. Serve a valid empty
// manifest so that every request, including this one, must succeed.
const manifest = resolve(outDir, "assets/private/manifest.json");
if (!existsSync(manifest)) {
  await writeFile(manifest, JSON.stringify({ packs: [] }), { flag: "wx" });
}
