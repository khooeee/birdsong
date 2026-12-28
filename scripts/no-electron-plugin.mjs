/**
 * Vite plugin: fail the server's build when anything it bundles imports Electron, and say what does.
 *
 * @returns {import("vite").Plugin}
 */
export function noElectronPlugin() {
  return {
    name: "birdsong:no-electron",
    enforce: "pre",
    resolveId(source, importer) {
      if (source !== "electron" && !source.startsWith("electron/")) return null;
      this.error(`${importer} imports electron, which birdsong-server doesn't have. Go through src/main/platform/ instead.`);
    },
  };
}
