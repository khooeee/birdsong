import type { BrowserWindow } from "electron";
import type { AppSettings } from "../../shared/appSettings";
import { ipcChannels, type HostChannel, type IpcChannel } from "../../shared/desktopLink/ipcChannels";
import type { HostLinkStatus } from "../../shared/desktopLink/hostLinkStatus";
import type { Cores3Status } from "../../shared/cores3Status";
import type { EditContextMenuOptions } from "../../shared/editContextMenuOptions";
import type { SecretKeyInfo } from "../../shared/secretKeyInfo";
import { voiceOff } from "../../shared/voiceOff";
import { showEditContextMenu } from "../contextMenus/showEditContextMenu";
import { showFileContextMenu } from "../contextMenus/showFileContextMenu";
import { showImageContextMenu } from "../contextMenus/showImageContextMenu";
import { readClipboardPng } from "../images/readClipboardPng";
import type { RemoteSettings } from "./RemoteSettings";

type Deps = {
  call: (channel: HostChannel, args: readonly unknown[]) => Promise<unknown>;
  settings: RemoteSettings;
  image: (name: string) => Promise<Buffer>;
  status: () => HostLinkStatus;
  retry: () => void;
  /** The mode or word wrap changed, which the menus show. */
  onViewSettings: () => void;
};

const NO_CORES3: Cores3Status = { supported: false, paired: false, state: "off", error: null };
const NO_VOICE_KEY: SecretKeyInfo = { hasKey: false, secure: true };

/**
 * Answers a remote window's page. Handlers on the window's own `ipc` come before `ipcMain`'s, so requests about
 * sessions go to the other computer and requests about this one's hardware and keys are refused. The rest, such as
 * the theme and native menus, reach `ipcMain` as from any window.
 */
export function remoteWindowIpc(win: BrowserWindow, { call, settings, image, status, retry, onViewSettings }: Deps): void {
  const handle = (channel: IpcChannel, handler: (...args: any[]) => unknown) => {
    win.webContents.ipc.removeHandler(channel);
    win.webContents.ipc.handle(channel, (_event, ...args) => handler(...args));
  };
  for (const channel of ipcChannels.host) handle(channel, (...args) => call(channel, args));
  for (const channel of ipcChannels.own) {
    handle(channel, () => { throw new Error("This can only be changed on the other computer."); });
  }

  handle("settings:get", () => settings.read());
  handle("settings:update", async (patch: Partial<AppSettings>) => {
    const next = await settings.update(patch);
    if (patch.railMode !== undefined || patch.editorWordWrap !== undefined) onViewSettings();
    return next;
  });
  handle("hostLink:status", status);
  handle("hostLink:retry", retry);

  // The clipboard and menus are this computer's, the files and images the other one's.
  handle("images:saveClipboard", async (sessionId: string | null) => {
    const png = await readClipboardPng();
    return png ? call("images:savePaste", [sessionId, "image/png", png]) : null;
  });
  handle("image:contextMenu", (name: string) => showImageContextMenu(win, name, image));
  handle("files:contextMenu", async (sessionId: string, relPath: string) => {
    const { root, file } = (await call("files:menuPaths", [sessionId, relPath])) as { root: string; file: string };
    return showFileContextMenu(win, root, file);
  });
  handle("edit:contextMenu", async (options: EditContextMenuOptions = {}) => {
    const githubHosts = options.link ? ((await call("github:hosts", []).catch(() => [])) as string[]) : [];
    showEditContextMenu(win, options, { snoozeTypes: settings.current()?.snoozeTypes ?? [], githubHosts });
  });

  // Without a key the page hides voice, and nothing opens files from Finder here.
  handle("voice:status", () => voiceOff);
  handle("voice:keyInfo", () => NO_VOICE_KEY);
  handle("cores3:status", () => NO_CORES3);
  handle("files:homeFilesReady", () => undefined);
}
