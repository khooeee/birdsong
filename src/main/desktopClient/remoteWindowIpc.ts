import type { BrowserWindow } from "electron";
import type { AppSettings } from "../../shared/appSettings";
import { ipcChannels, type HostChannel, type IpcChannel } from "../../shared/desktopLink/ipcChannels";
import type { HostLinkStatus } from "../../shared/desktopLink/hostLinkStatus";
import type { Cores3Status } from "../../shared/cores3Status";
import type { EditContextMenuOptions } from "../../shared/editContextMenuOptions";
import type { VoiceConnectionEvent } from "../../shared/voiceConnectionEvent";
import { showEditContextMenu } from "../contextMenus/showEditContextMenu";
import { showFileContextMenu } from "../contextMenus/showFileContextMenu";
import { showImageContextMenu } from "../contextMenus/showImageContextMenu";
import { readClipboardPng } from "../images/readClipboardPng";
import type { RemoteSettings } from "./RemoteSettings";
import type { RemoteVoice } from "./RemoteVoice";

type Deps = {
  call: (channel: HostChannel, args: readonly unknown[]) => Promise<unknown>;
  settings: RemoteSettings;
  voice: RemoteVoice;
  image: (name: string) => Promise<Buffer>;
  status: () => HostLinkStatus;
  retry: () => void;
  /** The mode or word wrap changed, which the menus show. */
  onViewSettings: () => void;
};

const NO_CORES3: Cores3Status = { supported: false, paired: false, state: "off", error: null };

/**
 * Answers a remote window's page. Handlers on the window's own `ipc` come before `ipcMain`'s, so requests about
 * sessions go to the other computer and requests about this one's hardware and keys are refused. Voice uses this
 * computer's microphone for a session over there. The rest, such as the theme and native menus, reach `ipcMain` as
 * from any window.
 */
export function remoteWindowIpc(win: BrowserWindow, { call, settings, voice, image, status, retry, onViewSettings }: Deps): void {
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
  handle("files:contextMenu", async (sessionId: string, relPath: string, canAdd: boolean) => {
    const { root, file } = (await call("files:menuPaths", [sessionId, relPath])) as { root: string; file: string };
    return showFileContextMenu(win, root, file, canAdd);
  });
  handle("edit:contextMenu", async (options: EditContextMenuOptions = {}) => {
    const githubHosts = options.link ? ((await call("github:hosts", []).catch(() => [])) as string[]) : [];
    showEditContextMenu(win, options, { snoozeTypes: settings.current()?.snoozeTypes ?? [], githubHosts });
  });

  handle("voice:toggle", (sessionId: string) => voice.toggle(sessionId));
  handle("voice:mic", (sessionId: string, paused: boolean) => voice.setMicPaused(sessionId, paused));
  handle("voice:status", () => voice.status);
  win.webContents.ipc.on("voice:connection", (_event, event: VoiceConnectionEvent) => voice.handleConnection(event));
  win.webContents.ipc.on("voice:direct:audio", (_event, pcm: ArrayBuffer) => voice.audio(new Uint8Array(pcm)));

  // Nothing opens files from Finder here.
  handle("cores3:status", () => NO_CORES3);
  handle("files:openFilesReady", () => undefined);
}
