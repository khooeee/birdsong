import { join } from "node:path";
import type { Platform } from "../../main/platform/Platform";
import { dataDir } from "./dataDir";
import { moveToTrash } from "./moveToTrash";
import { onWake } from "./onWake";
import { packageRoot } from "./packageRoot";
import { plainSecrets } from "./plainSecrets";
import { SleepBlocker } from "./SleepBlocker";

const sleep = new SleepBlocker();
/** How often to look again for what the desktop app looks for when its window gets focus. */
const RETURN_MS = 10 * 60_000;

/** `birdsong-server`: plain Node, no window, keychain or microphone. */
export const serverPlatform: Platform = {
  version: BIRDSONG_VERSION,
  dataDir: dataDir(),
  get adaptersDir() {
    return packageRoot();
  },
  get assetsDir() {
    return join(packageRoot(), "assets");
  },
  secrets: plainSecrets,
  trash: moveToTrash,
  keepAwake: (on) => sleep.set(on),
  onWake,
  onReturn: (listener) => void setInterval(listener, RETURN_MS).unref(),
  // Calls come from other devices' microphones.
  allowMic: async () => undefined,
};
