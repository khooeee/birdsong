import { defineConfig } from "vite";
import { noBuildWatch } from "./scripts/no-build-watch.mjs";

/** Main-process worker threads, each bundled into its own file beside main. */
export default defineConfig({
  plugins: [noBuildWatch()],
  build: {
    rollupOptions: {
      // Older Node versions leave `node:sqlite` out of the built-in modules Forge keeps external.
      external: ["node:sqlite"],
    },
  },
});
