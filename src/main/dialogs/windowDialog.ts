import { dialog, type BrowserWindow } from "electron";

type Parent = BrowserWindow | null | undefined;

type Confirmation = Pick<Electron.MessageBoxOptions, "type" | "message" | "detail"> & {
  action: string;
  defaultCancel?: boolean;
};

function live(win: Parent): BrowserWindow | null {
  return win && !win.isDestroyed() ? win : null;
}

/** Native dialogs attached to `win` while it is alive; free-standing once it is closed or missing. */
export const windowDialog = {
  message(win: Parent, options: Electron.MessageBoxOptions): Promise<Electron.MessageBoxReturnValue> {
    const parent = live(win);
    return parent ? dialog.showMessageBox(parent, options) : dialog.showMessageBox(options);
  },

  /** The primary action or Cancel. Escape always cancels. */
  async confirm(win: Parent, { action, defaultCancel, ...options }: Confirmation): Promise<boolean> {
    const { response } = await windowDialog.message(win, {
      ...options,
      buttons: [action, "Cancel"],
      defaultId: defaultCancel ? 1 : 0,
      cancelId: 1,
    });
    return response === 0;
  },

  open(win: Parent, options: Electron.OpenDialogOptions): Promise<Electron.OpenDialogReturnValue> {
    const parent = live(win);
    return parent ? dialog.showOpenDialog(parent, options) : dialog.showOpenDialog(options);
  },

  /** The first path the open dialog returns, or null when canceled. */
  async pickOne(win: Parent, options: Electron.OpenDialogOptions): Promise<string | null> {
    const result = await windowDialog.open(win, options);
    return result.canceled ? null : result.filePaths[0] ?? null;
  },

  save(win: Parent, options: Electron.SaveDialogOptions): Promise<Electron.SaveDialogReturnValue> {
    const parent = live(win);
    return parent ? dialog.showSaveDialog(parent, options) : dialog.showSaveDialog(options);
  },
};
