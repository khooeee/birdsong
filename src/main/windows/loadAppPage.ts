import type { BrowserWindow } from "electron";
import path from "node:path";

/** Show Birdsong in a window. `npm start` builds the renderer first, so both launches load the same files. */
export function loadAppPage(win: BrowserWindow): void {
  void win.loadFile(path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`));
}
