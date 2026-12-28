// Build the archived test fixture separately. Never add legacy.html to dist.
import { rename } from "node:fs/promises";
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
