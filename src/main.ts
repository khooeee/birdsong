import { app, dialog, nativeTheme } from "electron";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { applyAppIcon } from "./main/lifecycle/applyAppIcon";
import { installAboutPanel } from "./main/lifecycle/installAboutPanel";
import { installDockBadge } from "./main/lifecycle/installDockBadge";
import { installImageProtocol } from "./main/images/installImageProtocol";
import { installQuitHandler } from "./main/lifecycle/installQuitHandler";
import { confirmQuit } from "./main/lifecycle/confirmQuit";
import { installSingleInstanceLock } from "./main/lifecycle/installSingleInstanceLock";
import { installStdioGuards } from "./main/lifecycle/installStdioGuards";
import { reportMainError } from "./main/lifecycle/reportMainError";
import { Cores3Link } from "./main/cores3/Cores3Link";
import { Cores3Sessions } from "./main/cores3/Cores3Sessions";
import { registerCores3Ipc } from "./main/cores3/registerCores3Ipc";
import { startCores3Call } from "./main/cores3/startCores3Call";
import { Computers } from "./main/desktopClient/Computers";
import { registerComputersIpc } from "./main/desktopClient/registerComputersIpc";
import { registerIpc } from "./main/registerIpc";
import { Engine } from "./main/engine/Engine";
import { ownWindowIpc } from "./main/ipc/ownWindowIpc";
import { CrashRecovery } from "./main/lifecycle/CrashRecovery";
import { ownWindowAlerts } from "./main/notifications/ownWindowAlerts";
import { currentPlatform } from "./main/platform/currentPlatform";
import { electronPlatform } from "./main/platform/electron/electronPlatform";
import { registerFileWindowIpc } from "./main/files/registerFileWindowIpc";
import { registerVoiceWindowIpc } from "./main/voice/registerVoiceWindowIpc";
import { registerWorkflowFileIpc } from "./main/workflows/registerWorkflowFileIpc";
import { registerTerminalCommandIpc } from "./main/terminalCommand/registerTerminalCommandIpc";
import { FileOpenQueue } from "./main/files/FileOpenQueue";
import { installFinderOpen } from "./main/files/installFinderOpen";
import { buildAppMenu } from "./main/appMenu/buildAppMenu";
import { refreshSessionMenuItems } from "./main/appMenu/refreshSessionMenuItems";
import type { AppMenuOptions } from "./main/appMenu/AppMenuOptions";
import { MicHolder } from "./main/voice/MicHolder";
import { shellEnv } from "./main/shellEnv/shellEnv";
import { encryptedSecretFile } from "./main/storage/encryptedSecretFile";
import { dataLock } from "./main/storage/dataLock";
import { computersPath, settingsDir } from "./main/storage/userDataPaths";
import { afterFirstPaint } from "./main/lifecycle/afterFirstPaint";
import { startupTimings } from "./main/lifecycle/startupTimings";
import { AppWindows } from "./main/windows/AppWindows";
import { errorMessage } from "./shared/errorMessage";

currentPlatform.set(electronPlatform);
const crashRecovery = new CrashRecovery([process.execPath, ...process.argv.slice(1)]);
installStdioGuards((error) => reportMainError(error, () => crashRecovery.armed));

app.setName("Birdsong");
const userData = path.join(app.getPath("appData"), "Birdsong");
mkdirSync(userData, { recursive: true });
app.setPath("userData", userData);
startupTimings.setLaunch(Boolean(MAIN_WINDOW_VITE_DEV_SERVER_URL));
startupTimings.mark("main.loaded");
installImageProtocol();

const mic = new MicHolder();
const engine: Engine = new Engine({
  // With no window open the app is starting or quitting.
  cronsMayRun: () => windows.front !== null,
  onReachable: (reachable) => crashRecovery.set(reachable),
  getWindow: () => windows.own.current,
  mic,
  onHandle: ownWindowIpc(() => engine.sessions.views.main),
  openFiles: (paths) => fileOpens.add(paths),
  showAlert: (alert) => showAlert(alert),
  // Keep command availability and the Word Wrap checkmark in sync with settings.
  onSettings: (patch) => {
    if (patch.railMode !== undefined || patch.editorWordWrap !== undefined) refreshMenus();
  },
});
const { sessions, voice, control } = engine;
const computers = new Computers(
  encryptedSecretFile(computersPath, "computers", "the connections to other computers"),
  () => control.mobileToken,
);
const windows = new AppWindows({
  sessions,
  computers,
  mic,
  onOwnClosed: () => {
    voice.stopDesktop();
    cores3.stop();
  },
  onMenuState: () => refreshMenus(),
  onChanged: () => buildAppMenu(menuOptions),
});
const showAlert = ownWindowAlerts(sessions, windows.own);
const getOwnWindow = () => windows.own.current;
const cores3Sessions = new Cores3Sessions(sessions);
const cores3 = new Cores3Link({
  sessions: cores3Sessions,
  deviceId: () => sessions.getSettings().cores3DeviceId,
  saveDeviceId: (cores3DeviceId) => sessions.updateSettings({ cores3DeviceId }),
  startCall: (channel) => void startCores3Call(cores3Sessions, voice, channel),
  onStatus: (status) => getOwnWindow()?.webContents.send("cores3:status", status),
});
const fileOpens = new FileOpenQueue(sessions, windows.own);

const menuOptions: AppMenuOptions = {
  getWindow: () => windows.front,
  getMenuState: () => windows.menuState,
  getEditorWordWrap: () => sessions.getSettings().editorWordWrap,
  getKeybindings: () => sessions.getSettings().keybindings,
  getComputers: () => computers.list(),
  showOwnWindow: () => windows.own.show(),
  showComputer: (id) => windows.showRemote(id),
};

function refreshMenus() {
  const { railMode, hasSessions } = windows.menuState;
  refreshSessionMenuItems(railMode, hasSessions, sessions.getSettings().editorWordWrap);
}

sessions.subscribe((channel, _payload) => {
  if (channel === "sessions:changed") refreshMenus();
  if (channel === "keybindings:changed") buildAppMenu(menuOptions);
});
computers.subscribe(() => buildAppMenu(menuOptions));

async function openWindows(): Promise<void> {
  startupTimings.mark("sessions.init.start");
  await Promise.all([sessions.init(), computers.load()]);
  startupTimings.mark("sessions.init.end");
  await windows.restore();
  installDockBadge(sessions);
}

if (installSingleInstanceLock(() => windows.front)) {
  // Forge forwards Ctrl+C and sends SIGTERM for an intentional restart.
  if (process.defaultApp) {
    process.on("SIGINT", () => app.quit());
    process.on("SIGTERM", () => app.quit());
  }
  // Finder sends files before `ready` when they launch Birdsong.
  installFinderOpen(fileOpens);
  // Agents start from the user's shell environment; read it while the window loads.
  void shellEnv.get();
  app.on("ready", () => {
    try {
      if (!dataLock.take(userData)) {
        dialog.showErrorBox("Birdsong server is running on this computer", "It has your sessions open, and only one program can use them at a time. Run “birdsong-server stop” in a terminal, then open Birdsong again.");
        app.exit(1);
        return;
      }
      mkdirSync(settingsDir(), { recursive: true, mode: 0o700 });
    } catch (error) {
      dialog.showErrorBox("Could not open Birdsong settings", errorMessage(error));
      app.exit(1);
      return;
    }
    startupTimings.mark("app.ready");
    applyAppIcon();
    installAboutPanel();
    engine.register();
    registerIpc({ sessions, control, windows });
    registerVoiceWindowIpc(voice, getOwnWindow);
    registerCores3Ipc(cores3, getOwnWindow);
    registerWorkflowFileIpc();
    registerTerminalCommandIpc();
    registerComputersIpc(computers, windows);
    registerFileWindowIpc(sessions);
    startupTimings.mark("ipc.registered");
    nativeTheme.on("updated", () => windows.applyTheme());
    afterFirstPaint.start(() => {
      void engine.start().catch(console.error);
    });
    void openWindows();
  });

  app.on("window-all-closed", () => app.quit());

  let interrupted: string[] = [];
  installQuitHandler(
    (win) => windows.closeOne(win),
    async () => {
      interrupted = sessions.runningSessionIds();
      return (await windows.settleUnsaved()) && confirmQuit(windows.front, interrupted.length);
    },
    async () => {
      cores3.stop();
      await engine.stop(interrupted);
    },
  );
}
