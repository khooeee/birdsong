import { app } from "electron";
import type { FileOpenQueue } from "./FileOpenQueue";

/**
 * Open files Finder hands to Birdsong (Open With, or a drop on the Dock icon).
 * When they launch Birdsong, macOS sends them before `ready`, so install this first.
 */
export function installFinderOpen(files: FileOpenQueue): void {
  app.on("open-file", (event, file) => {
    event.preventDefault();
    files.add([file]);
  });
}
