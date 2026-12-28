import { readFileSync } from "node:fs";
import { builtinModules } from "node:module";
import { defineConfig } from "vite";
import { serverPackages } from "./scripts/lib/server-packages.mjs";
import { noElectronPlugin } from "./scripts/no-electron-plugin.mjs";

const { version } = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };

/** `birdsong-server`, with its worker threads beside it. */
export default defineConfig({
  plugins: [noElectronPlugin()],
  define: { BIRDSONG_VERSION: JSON.stringify(version) },
  publicDir: false,
  resolve: {
    // Load the Node.js entry, as Forge does for the desktop app's main process.
    conditions: ["node"],
    mainFields: ["module", "jsnext:main", "jsnext"],
  },
  build: {
    outDir: "dist/server",
    target: "node22",
    minify: false,
    lib: {
      entry: {
        server: "src/server.ts",
        searchIndexWorker: "src/main/find/searchIndex/searchIndexWorker.ts",
        historyWorker: "src/main/history/historyWorker.ts",
      },
      formats: ["cjs"],
      fileName: (_format, name) => `${name}.cjs`,
    },
    rollupOptions: {
      external: [...builtinModules, /^node:/, ...serverPackages],
      output: { chunkFileNames: "[name]-[hash].cjs" },
    },
  },
});
