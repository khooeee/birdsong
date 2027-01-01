import type { BrowserWindow, MenuItemConstructorOptions } from "electron";
import type { AppMenuOptions } from "./AppMenuOptions";
import { commandMenuItem } from "./commandMenuItem";

/** Window menu: this computer's window, one for each connected computer, and connecting to another. */
export function windowMenu(
  win: () => BrowserWindow | null,
  { getComputers, getKeybindings, showOwnWindow, showComputer }: AppMenuOptions,
): MenuItemConstructorOptions {
  return {
    label: "Window",
    submenu: [
      // No close role: it binds Cmd/Ctrl+W, which closes the active session in the renderer.
      { role: "minimize" },
      { type: "separator" },
      { label: "This Computer", click: showOwnWindow },
      // A native menu drops a single "&" as a shortcut marker and shows "&&" as "&".
      ...getComputers().map(({ id, name }) => ({ label: name.replaceAll("&", "&&"), click: () => showComputer(id) })),
      { type: "separator" },
      commandMenuItem(win, getKeybindings())("Connect to Another Desktop…", undefined, "birdsong:connect-computer"),
    ],
  };
}
