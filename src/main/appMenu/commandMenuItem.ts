import type { BrowserWindow, MenuItemConstructorOptions } from "electron";
import type { KeybindingId, KeybindingOverrides } from "../../shared/keybindings/keybindings";
import type { WindowCommand } from "../../shared/windowEvents";
import { menuKeybinding } from "./menuKeybinding";

/**
 * Makes menu items that send an event to the renderer as a menu command (see useMenuCommands), each showing its
 * keybinding. The renderer's key handlers own the shortcut; the accelerator is shown, not registered (macOS always
 * registers it).
 */
export function commandMenuItem(win: () => BrowserWindow | null, bindings: KeybindingOverrides) {
  return (label: string, id: KeybindingId | undefined, event: WindowCommand): MenuItemConstructorOptions => ({
    label,
    accelerator: id && menuKeybinding(id, bindings),
    registerAccelerator: false,
    click: () => {
      win()?.webContents.send("menu:command", event);
    },
  });
}
