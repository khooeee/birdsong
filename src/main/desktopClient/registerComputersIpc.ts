import { BrowserWindow, ipcMain, session } from "electron";
import { windowDialog } from "../dialogs/windowDialog";
import type { AppWindows } from "../windows/AppWindows";
import type { Computers } from "./Computers";
import { remotePartition } from "./remotePartition";

/** The list of other computers, the same in every window. */
export function registerComputersIpc(computers: Computers, windows: AppWindows): void {
  ipcMain.handle("computers:list", () => computers.list());
  ipcMain.handle("computers:add", async (_e, link: string, name: string) => {
    windows.showRemote(await computers.add(link, name));
  });
  ipcMain.handle("computers:open", (_e, id: string) => windows.showRemote(id));
  ipcMain.handle("computers:openOwn", () => windows.own.show());
  ipcMain.handle("computers:rename", (_e, id: string, name: string) => computers.rename(id, name));
  ipcMain.handle("computers:remove", async (event, id: string) => {
    const name = computers.find(id)?.name ?? "this computer";
    const ok = await windowDialog.confirm(BrowserWindow.fromWebContents(event.sender), {
      type: "warning",
      action: "Delete",
      defaultCancel: true,
      message: `Delete the connection to ${name}?`,
      detail: `Its sessions stay on ${name}. To connect again, copy its pairing link there.`,
    });
    if (!ok || !(await windows.closeRemote(id))) return;
    await computers.remove(id);
    await session.fromPartition(remotePartition(id)).clearStorageData();
  });
  computers.subscribe((list) => {
    for (const { webContents } of windows.all()) webContents.send("computers:changed", list);
  });
}
