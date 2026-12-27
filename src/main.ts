import { app, dialog, nativeTheme } from "electron";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { applyAppIcon } from "./main/lifecycle/applyAppIcon";
import { installAboutPanel } from "./main/lifecycle/installAboutPanel";
import { installDockBadge } from "./main/lifecycle/installDockBadge";
import { installImageProtocol } from "./main/images/installImageProtocol";
import { SessionManager } from "./main/sessions/SessionManager";
import { installQuitHandler } from "./main/lifecycle/installQuitHandler";
import { confirmQuit } from "./main/lifecycle/confirmQuit";
import { installSingleInstanceLock } from "./main/lifecycle/installSingleInstanceLock";
import { installStdioGuards } from "./main/lifecycle/installStdioGuards";
import { reportMainError } from "./main/lifecycle/reportMainError";
import { ControlServer } from "./main/control/ControlServer";
import { Cores3Link } from "./main/cores3/Cores3Link";
import { Cores3Sessions } from "./main/cores3/Cores3Sessions";
import { registerCores3Ipc } from "./main/cores3/registerCores3Ipc";
import { startCores3Call } from "./main/cores3/startCores3Call";
import { CronScheduler } from "./main/crons/CronScheduler";
import { notifyCronFailed } from "./main/crons/notifyCronFailed";
import { WaitingAlerts } from "./main/notifications/WaitingAlerts";
import { registerCronIpc } from "./main/crons/registerCronIpc";
import { runCron } from "./main/crons/runCron";
import { Computers } from "./main/desktopClient/Computers";
import { registerComputersIpc } from "./main/desktopClient/registerComputersIpc";
import { DesktopConnections } from "./main/desktopHost/DesktopConnections";
import { HostIpc } from "./main/ipc/HostIpc";
import { registerIpc } from "./main/registerIpc";
import { registerHomeIpc } from "./main/home/registerHomeIpc";
import { registerWorkflowIpc } from "./main/workflows/registerWorkflowIpc";
import { registerFileIpc } from "./main/files/registerFileIpc";
import { registerTerminalCommandIpc } from "./main/terminalCommand/registerTerminalCommandIpc";
import { FileOpenQueue } from "./main/files/FileOpenQueue";
import { installFinderOpen } from "./main/files/installFinderOpen";
import type { SessionFileWatcher } from "./main/files/SessionFileWatcher";
import { buildAppMenu } from "./main/appMenu/buildAppMenu";
import { refreshSessionMenuItems } from "./main/appMenu/refreshSessionMenuItems";
import type { AppMenuOptions } from "./main/appMenu/AppMenuOptions";
import { MicHolder } from "./main/voice/MicHolder";
import { VoiceAgent } from "./main/voice/VoiceAgent";
import { registerVoiceIpc } from "./main/voice/registerVoiceIpc";
import { shellEnv } from "./main/shellEnv/shellEnv";
import { telemetry } from "./main/telemetry/telemetry";
import { encryptedSecretFile } from "./main/storage/encryptedSecretFile";
import { computersPath, settingsDir } from "./main/storage/userDataPaths";
import { afterFirstPaint } from "./main/lifecycle/afterFirstPaint";
import { startupTimings } from "./main/lifecycle/startupTimings";
import { AppWindows } from "./main/windows/AppWindows";
import { errorMessage } from "./shared/errorMessage";

installStdioGuards((error) => reportMainError(error, () => control.crashRecovery.armed));

app.setName("Birdsong");
const userData = path.join(app.getPath("appData"), "Birdsong");
mkdirSync(userData, { recursive: true });
app.setPath("userData", userData);
startupTimings.setLaunch(Boolean(MAIN_WINDOW_VITE_DEV_SERVER_URL));
startupTimings.mark("main.loaded");
installImageProtocol();

const sessions = new SessionManager();
const ipc = new HostIpc(sessions.views.main);
const computers = new Computers(
  encryptedSecretFile(computersPath, "computers", "the connections to other computers"),
  () => control.mobileToken,
);
const mic = new MicHolder();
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
const getOwnWindow = () => windows.own.current;
const crons = new CronScheduler((job, at) => {
  if (!windows.front) return;
  void runCron(sessions, job, at).then(({ sessionId, error }) => {
    if (error) notifyCronFailed(job, at, { error, sessionId }, { sessions, push: control.push, ownWindow: windows.own });
  });
});
let fileWatcher: SessionFileWatcher | null = null;
const voice = new VoiceAgent({ sessions, getWindow: getOwnWindow, mic });
const cores3Sessions = new Cores3Sessions(sessions);
const cores3 = new Cores3Link({
  sessions: cores3Sessions,
  deviceId: () => sessions.getSettings().cores3DeviceId,
  saveDeviceId: (cores3DeviceId) => sessions.updateSettings({ cores3DeviceId }),
  startCall: (channel) => void startCores3Call(cores3Sessions, voice, channel),
  onStatus: (status) => getOwnWindow()?.webContents.send("cores3:status", status),
});
const fileOpens = new FileOpenQueue(sessions, windows.own);
const desktops = new DesktopConnections(ipc, sessions);
const control = new ControlServer(sessions, voice, desktops, (paths) => fileOpens.add(paths));
new WaitingAlerts(sessions, control.push, windows.own);
sessions.setObserver(voice.observer);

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
      mkdirSync(settingsDir(), { recursive: true, mode: 0o700 });
    } catch (error) {
      dialog.showErrorBox("Could not open Birdsong settings", errorMessage(error));
      app.exit(1);
      return;
    }
    startupTimings.mark("app.ready");
    applyAppIcon();
    installAboutPanel();
    registerIpc({ ipc, sessions, control, windows, refreshMenus });
    registerVoiceIpc(ipc, voice, getOwnWindow);
    registerCores3Ipc(cores3, getOwnWindow);
    registerHomeIpc(ipc, sessions);
    registerCronIpc(ipc, sessions);
    registerWorkflowIpc(ipc, sessions);
    registerTerminalCommandIpc();
    registerComputersIpc(computers, windows);
    fileWatcher = registerFileIpc(ipc, sessions);
    startupTimings.mark("ipc.registered");
    nativeTheme.on("updated", () => windows.applyTheme());
    afterFirstPaint.start(() => {
      void control.apply(sessions.getSettings()).then(() => {
        sessions.startAfterPaint();
        sessions.find.prepare();
        sessions.historyCleanup.start();
        void crons.start();
        telemetry.current();
      }).catch(console.error);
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
      voice.stop();
      cores3.stop();
      fileWatcher?.dispose();
      crons.stop();
      await sessions.historyCleanup.stop();
      await sessions.disposeAll(interrupted);
      await sessions.find.dispose();
      await telemetry.stop();
      await control.stop();
    },
  );
}
