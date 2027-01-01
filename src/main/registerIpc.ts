import { BrowserWindow, ipcMain } from "electron";
import { sandboxKeys } from "./sandbox/sandboxKeys";
import { themeSettingsStore } from "./storage/themeSettingsStore";
import type { ThemeSettings } from "../shared/themeSettings";
import { readClipboardPng } from "./images/readClipboardPng";
import { savePastedImage } from "./images/savePastedImage";
import { showEditContextMenu } from "./contextMenus/showEditContextMenu";
import { showComposerContextMenu } from "./contextMenus/showComposerContextMenu";
import { showImageContextMenu } from "./contextMenus/showImageContextMenu";
import { resolveFolderPickerStart } from "./files/resolveFolderPickerStart";
import { githubHosts } from "./github/githubHosts";
import type { SessionManager } from "./sessions/SessionManager";
import { openSessionFolder } from "./sessions/openSessionFolder";
import type { ControlServer } from "./control/ControlServer";
import type { AppWindows } from "./windows/AppWindows";
import { setKeybindingRecording } from "./appMenu/installKeybindingDispatch";
import type { EditContextMenuOptions } from "../shared/editContextMenuOptions";
import { registerPushKeyIpc } from "./push/registerPushKeyIpc";
import { windowDialog } from "./dialogs/windowDialog";
import { afterFirstPaint } from "./lifecycle/afterFirstPaint";
import { startupTimings } from "./lifecycle/startupTimings";

type Context = {
  sessions: SessionManager;
  control: ControlServer;
  windows: AppWindows;
};

/** The requests only this computer answers for its windows: menus, dialogs, clipboard, theme and pairing. */
export function registerIpc({ sessions, control, windows }: Context): void {
  const getMainWindow = () => windows.own.current;
  ipcMain.handle("edit:contextMenu", (event, opts: EditContextMenuOptions = {}) => {
    showEditContextMenu(BrowserWindow.fromWebContents(event.sender), opts,
      { snoozeTypes: sessions.getSettings().snoozeTypes, githubHosts: githubHosts.list() });
  });
  ipcMain.handle("image:contextMenu", (event, name: string) => {
    showImageContextMenu(BrowserWindow.fromWebContents(event.sender), name);
  });
  ipcMain.handle(
    "composer:contextMenu",
    (
      event,
      opts?: { canCut?: boolean; canCopy?: boolean; canSelectAll?: boolean },
    ) => {
      showComposerContextMenu(BrowserWindow.fromWebContents(event.sender), opts);
    },
  );
  ipcMain.on("prompt:completionListenerReady", ({ sender }) => {
    if (sender === getMainWindow()?.webContents) sessions.snoozes.startWatches();
  });
  ipcMain.on("startup:mark", ({ sender }, mark: unknown, at: unknown) => {
    if (sender !== getMainWindow()?.webContents) return;
    if (typeof at === "number") startupTimings.mark(mark, at);
    if (mark === "renderer.firstPaint") afterFirstPaint.note();
  });
  ipcMain.handle("sessions:openFolder", (_e, sessionId: string) => openSessionFolder(requireSession(sessionId).id));
  ipcMain.handle("fs:pickFolder", async (_e, startPath?: string) => {
    const defaultPath = await resolveFolderPickerStart(startPath);
    return windowDialog.pickOne(getMainWindow(), {
      properties: ["openDirectory", "createDirectory"],
      ...(defaultPath ? { defaultPath } : {}),
    });
  });
  ipcMain.on("settings:keybinding-recording", (event, recording: unknown) => {
    if (typeof recording === "boolean") setKeybindingRecording(event.sender, recording);
  });
  ipcMain.handle("sandbox:keyInfo", () => sandboxKeys.info());
  ipcMain.handle("sandbox:saveKeys", (_event, patch) => sandboxKeys.update(patch));
  ipcMain.handle("theme:get", () => themeSettingsStore.get());
  ipcMain.handle("theme:update", async (event, patch: Partial<ThemeSettings>) => {
    const theme = await themeSettingsStore.update(patch);
    windows.shareTheme(event.sender);
    return theme;
  });
  ipcMain.handle("remote:status", () => control.status());
  registerPushKeyIpc(getMainWindow);
  ipcMain.handle("control:rotateToken", async () => {
    await control.rotateToken();
    return control.status();
  });
  ipcMain.handle("images:saveClipboard", async (_e, sessionId: string | null) => {
    if (sessionId) requireSession(sessionId);
    const png = await readClipboardPng();
    if (!png) return null;
    return savePastedImage(png, "image/png");
  });

  function requireSession(sessionId: string) {
    const session = sessions.getSession(sessionId);
    if (!session) throw new Error("This agent session no longer exists.");
    return session;
  }
}
