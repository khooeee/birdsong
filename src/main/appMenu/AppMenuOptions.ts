import type { BrowserWindow } from "electron";
import type { ConnectedComputer } from "../../shared/desktopLink/connectedComputer";
import type { KeybindingOverrides } from "../../shared/keybindings/keybindings";
import type { WindowMenuState } from "../windows/WindowMenuState";

/** Getters the application menu reads from the main process. */
export type AppMenuOptions = {
  /** The window menu commands go to. */
  getWindow: () => BrowserWindow | null;
  getMenuState: () => WindowMenuState;
  getEditorWordWrap: () => boolean;
  getKeybindings: () => KeybindingOverrides;
  /** Other computers whose windows can be opened. */
  getComputers: () => ConnectedComputer[];
  /** Bring this computer's window to the front, opening it if it was closed. */
  showOwnWindow: () => void;
  showComputer: (id: string) => void;
};
