import type { BrowserWindow } from "electron";
import type { KeybindingId, KeybindingOverrides } from "../../shared/keybindings/keybindings";
import type { WindowCommand } from "../../shared/windowEvents";
import { menuKeybinding } from "./menuKeybinding";
import { commandMenuItem } from "./commandMenuItem";

/** File menu: the File Explorer mode commands and their shortcuts. Disabled in Sessions mode. */
export function fileMenu(win: () => BrowserWindow | null, bindings: KeybindingOverrides): Electron.MenuItemConstructorOptions {
  const item = (label: string, id: KeybindingId | undefined, event: WindowCommand) =>
    commandMenuItem(win, label, id ? menuKeybinding(id, bindings) : undefined, event);
  return {
    id: "file-menu",
    label: "File",
    submenu: [
      item("New File", "newFile", "birdsong:new-file"),
      item("Open File…", "openFile", "birdsong:open-file"),
      item("Go to File…", "goToFile", "birdsong:go-to-file"),
      item("Find in Files…", "findInFiles", "birdsong:find-in-files"),
      { type: "separator" },
      item("Save", "saveFile", "birdsong:save-file"),
      item("Save As…", undefined, "birdsong:save-file-as"),
      { type: "separator" },
      item("Next File", "nextFile", "birdsong:next-file"),
      item("Previous File", "previousFile", "birdsong:prev-file"),
      { type: "separator" },
      item("Close File", "closeFile", "birdsong:close-file"),
    ],
  };
}
