import { BrowserWindow, clipboard, Menu } from "electron";
import type { EditContextMenuOptions } from "../../shared/editContextMenuOptions";
import { linkSnoozeItems, type LinkSnoozes } from "./linkSnoozeItems";

/** Native Copy (+ optional Copy Link / Copy Code / Copy Message / Find / Turn Details / Snooze until). */
export function showEditContextMenu(
  win: BrowserWindow | null,
  opts: EditContextMenuOptions,
  linkSnoozes: LinkSnoozes,
): void {
  if (!win || win.isDestroyed()) return;
  const items: Electron.MenuItemConstructorOptions[] = [];
  if (opts.link) {
    items.push(
      { label: "Copy Link", click: () => void clipboard.writeText(opts.link!) },
      { type: "separator" },
    );
  }
  items.push({ role: "copy", enabled: !!opts.canCopy });
  if (opts.code) {
    items.push({
      label: "Copy Code",
      click: () => void clipboard.writeText(opts.code!),
    });
  }
  if (opts.markdown) {
    items.push({
      label: "Copy Message",
      click: () => void clipboard.writeText(opts.markdown!),
    });
  }
  if (opts.canFind || opts.turnDetails) {
    items.push({ type: "separator" });
  }
  if (opts.canFind) {
    items.push({
      label: "Find in Message",
      click: () => win.webContents.send("find:open-scoped"),
    });
  }
  if (opts.turnDetails) {
    items.push({
      label: "Turn Details",
      click: () => win.webContents.send("turn:details", opts.turnDetails),
    });
  }
  const snoozes = linkSnoozeItems(win, opts.link, linkSnoozes);
  if (snoozes.length) items.push({ type: "separator" }, ...snoozes);
  Menu.buildFromTemplate(items).popup({ window: win });
}
