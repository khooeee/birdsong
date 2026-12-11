import { ipcMain } from "electron";
import { installTerminalCommands } from "./installTerminalCommands";
import { readTerminalCommands } from "./readTerminalCommands";

/** Renderer → main channels for installing the `birdsong` terminal command. */
export function registerTerminalCommandIpc(): void {
  ipcMain.handle("terminalCommand:read", () => readTerminalCommands());
  ipcMain.handle("terminalCommand:install", () => installTerminalCommands());
}
