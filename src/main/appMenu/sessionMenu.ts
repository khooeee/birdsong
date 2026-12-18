import type { BrowserWindow } from "electron";
import type { KeybindingId, KeybindingOverrides } from "../../shared/keybindings/keybindings";
import type { WindowCommand } from "../../shared/windowEvents";
import { menuKeybinding } from "./menuKeybinding";
import { commandMenuItem } from "./commandMenuItem";
import { SESSION_MENU_IDS } from "./sessionMenuIds";

/**
 * Session menu: the session commands and their shortcuts. Each item's id is its event;
 * File Explorer mode keeps only FILES_MODE_SESSION_COMMANDS enabled.
 */
export function sessionMenu(win: () => BrowserWindow | null, bindings: KeybindingOverrides): Electron.MenuItemConstructorOptions {
  const item = (label: string, id: KeybindingId | undefined, event: WindowCommand) =>
    ({ ...commandMenuItem(win, label, id ? menuKeybinding(id, bindings) : undefined, event), id: event });
  return {
    id: SESSION_MENU_IDS.sessionMenu,
    label: "Session",
    submenu: [
      item("New Session…", "newSession", "birdsong:new-session"),
      item("Go to Home", "openHome", "birdsong:open-home"),
      item("Go to Home Files", "openHomeFiles", "birdsong:home-files"),
      item("Fork", "forkSession", "birdsong:fork-session"),
      item("Rename…", "renameSession", "birdsong:rename-session"),
      item("Pin / Unpin", "togglePin", "birdsong:toggle-pin"),
      item("Snooze…", "snoozeSession", "birdsong:snooze-session"),
      item("Mark as Unread / Read", "toggleUnread", "birdsong:mark-unread"),
      { type: "separator" },
      item("Focus Prompt", "focusPrompt", "birdsong:focus-prompt"),
      item("Choose Model…", "chooseModel", "birdsong:choose-model"),
      item("Choose Effort…", "chooseEffort", "birdsong:choose-effort"),
      item("Filter Sessions", "filterSessions", "birdsong:focus-filter"),
      item("Bookmarks", "openBookmarks", "birdsong:open-bookmarks"),
      item("Jump to Bottom", "jumpToBottom", "birdsong:jump-to-bottom"),
      { type: "separator" },
      item("Next Session", "nextSession", "birdsong:next-session"),
      item("Previous Session", "previousSession", "birdsong:prev-session"),
      item("Back", "sessionBack", "birdsong:session-back"),
      item("Forward", "sessionForward", "birdsong:session-forward"),
      { type: "separator" },
      item("Close Session", "closeSession", "birdsong:close-session"),
    ],
  };
}
