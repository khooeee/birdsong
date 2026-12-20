import { buildDevRenderer } from "./build-dev-renderer.mjs";

/**
 * For `npm start`, build the bundled renderer alongside the main bundle.
 *
 * Forge launches Electron as soon as main's `closeBundle` starts, without waiting for other
 * plugins' `closeBundle`. `writeBundle` finishes before that, so the page is on disk first.
 */
export function buildDevRendererPlugin() {
  let production = false;
  let renderer = null;
  return {
    name: "birdsong:build-dev-renderer",
    apply: "build",
    configResolved(config) {
      production = config.mode === "production";
    },
    buildStart() {
      if (production) return;
      renderer = buildDevRenderer();
      // If main fails to build, `writeBundle` never awaits this.
      renderer.catch(() => {});
    },
    async writeBundle() {
      await renderer;
    },
  };
}
