import { app, dialog, type BrowserWindow } from "electron";

/**
 * Holds every quit until the user confirms (when work is running) and state is saved. `closeOne` closes a window
 * while others stay open, or is false for the last one.
 */
export function installQuitHandler(
  closeOne: (win: BrowserWindow) => boolean,
  confirm: () => Promise<boolean>,
  saveAndDispose: () => Promise<void>,
): void {
  let quitting = false;
  let saved = false;

  // Closing the last window quits the app. Hold it open so the prompt shows over it and Cancel keeps it.
  app.on("browser-window-created", (_event, win) => {
    win.on("close", (event) => {
      if (saved) return;
      event.preventDefault();
      if (!closeOne(win)) app.quit();
    });
  });

  app.on("before-quit", (event) => {
    if (saved) return;
    event.preventDefault();
    if (quitting) return;
    quitting = true;

    void confirm()
      .then(async (ok) => {
        if (!ok) {
          quitting = false;
          return;
        }
        await saveAndDispose();
        saved = true;
        app.quit();
      })
      .catch((error: unknown) => {
        quitting = false;
        dialog.showErrorBox(
          "Could not save Birdsong",
          `The app has stayed open so you can retry quitting.\n\n${String(error)}`,
        );
      });
  });
}
