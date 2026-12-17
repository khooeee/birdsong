/**
 * Vite plugin: build once instead of rebuilding on every change. Forge turns `build.watch` on
 * in dev, and merging configs ignores a `null` override, so this clears it after the merge.
 *
 * @returns {import("vite").Plugin}
 */
export function noBuildWatch() {
  return {
    name: "birdsong:no-build-watch",
    config(config) {
      if (config.build) config.build.watch = null;
    },
  };
}
