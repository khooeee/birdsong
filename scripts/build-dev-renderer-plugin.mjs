import { buildDevRenderer } from "./build-dev-renderer.mjs";

/** After the main bundle is built for `npm start`, emit the bundled renderer. */
export function buildDevRendererPlugin() {
  let production = false;
  return {
    name: "birdsong:build-dev-renderer",
    apply: "build",
    configResolved(config) {
      production = config.mode === "production";
    },
    async closeBundle() {
      if (production) return;
      await buildDevRenderer();
    },
  };
}
