import { app, powerMonitor, shell } from "electron";
import { join } from "node:path";
import type { Platform } from "../Platform";
import { allowMic } from "./allowMic";
import { electronSecrets } from "./electronSecrets";
import { KeepAwake } from "./KeepAwake";

const awake = new KeepAwake();

/** The desktop app. Paths are getters because main sets the data folder after imports run. */
export const electronPlatform: Platform = {
  get version() {
    return app.getVersion();
  },
  get dataDir() {
    return app.getPath("userData");
  },
  /** Packaged builds only look inside the app: a `node_modules` in the launch directory must never stand in for it. */
  get adaptersDir() {
    return app.isPackaged ? join(process.resourcesPath, "app.asar.unpacked") : process.cwd();
  },
  /** The packaged extraResource, or `assets` in a dev checkout; never the launch directory when packaged. */
  get assetsDir() {
    return app.isPackaged ? process.resourcesPath : join(process.cwd(), "assets");
  },
  secrets: electronSecrets,
  trash: (path) => shell.trashItem(path),
  keepAwake: (on) => awake.set(on),
  onWake(listener) {
    powerMonitor.on("resume", listener);
    return () => powerMonitor.off("resume", listener);
  },
  onReturn: (listener) => void app.on("browser-window-focus", listener),
  allowMic,
};
