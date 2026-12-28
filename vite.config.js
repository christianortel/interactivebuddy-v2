import { cpSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  plugins: [copyOfflineRuntimeAssets()],
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: false
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
    strictPort: false
  },
  build: {
    target: "es2022",
    assetsInlineLimit: 0,
    rollupOptions: {
      input: {
        classic: resolve(process.cwd(), "index.html")
      }
    }
  }
});

function copyOfflineRuntimeAssets() {
  let dist, classic;
  return {
    name: "copy-offline-runtime-assets",
    configResolved(config) {
      dist = resolve(config.root, config.build.outDir);
      classic = Boolean(config.build.rollupOptions.input?.classic);
    },
    closeBundle() {
      const root = process.cwd();
      if (classic) {
        // Only the emulator ships. No private files or sandbox bundles in dist.
        const runtime = resolve(root, "node_modules/@ruffle-rs/ruffle");
        cpSync(runtime, resolve(dist, "runtime"), {
          recursive: true,
          filter: path => path === runtime || /\.(js|wasm)$|LICENSE_(APACHE|MIT)$/.test(path)
        });
        return;
      }
      for (const folder of ["assets/packs", "assets/private", "vendor"]) {
        const source = resolve(root, folder);
        const target = resolve(dist, folder);
        if (existsSync(source)) {
          cpSync(source, target, { recursive: true });
        }
      }
    }
  };
}
