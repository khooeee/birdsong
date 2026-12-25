import { app, BrowserWindow, dialog, nativeTheme } from "electron";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { applyAppIcon } from "./main/lifecycle/applyAppIcon";
import { installAboutPanel } from "./main/lifecycle/installAboutPanel";
import { installDockBadge } from "./main/lifecycle/installDockBadge";
import { installExternalLinks } from "./main/lifecycle/installExternalLinks";
import { installNavigationGuard } from "./main/lifecycle/installNavigationGuard";
import { installPermissionGuard } from "./main/lifecycle/installPermissionGuard";
import { installImageProtocol } from "./main/images/installImageProtocol";
import { SessionManager } from "./main/sessions/SessionManager";
import { installQuitHandler } from "./main/lifecycle/installQuitHandler";
import { confirmQuit } from "./main/lifecycle/confirmQuit";
import { installSingleInstanceLock } from "./main/lifecycle/installSingleInstanceLock";
import { installStdioGuards } from "./main/lifecycle/installStdioGuards";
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
import { registerIpc } from "./main/registerIpc";
import { registerHomeIpc } from "./main/home/registerHomeIpc";
import { registerWorkflowIpc } from "./main/workflows/registerWorkflowIpc";
import { registerFileIpc } from "./main/files/registerFileIpc";
import { registerTerminalCommandIpc } from "./main/terminalCommand/registerTerminalCommandIpc";
import { FileOpenQueue } from "./main/files/FileOpenQueue";
import { installFinderOpen } from "./main/files/installFinderOpen";
import type { SessionFileWatcher } from "./main/files/SessionFileWatcher";
import { confirmRendererUnsaved } from "./main/files/confirmRendererUnsaved";
import { installKeybindingDispatch } from "./main/appMenu/installKeybindingDispatch";
import { buildAppMenu } from "./main/appMenu/buildAppMenu";
import { refreshSessionMenuItems } from "./main/appMenu/refreshSessionMenuItems";
import type { AppMenuOptions } from "./main/appMenu/AppMenuOptions";
import { VoiceAgent } from "./main/voice/VoiceAgent";
import { registerVoiceIpc } from "./main/voice/registerVoiceIpc";
import { shellEnv } from "./main/shellEnv/shellEnv";
import { telemetry } from "./main/telemetry/telemetry";
import { themeSettingsStore } from "./main/storage/themeSettingsStore";
import { settingsDir } from "./main/storage/userDataPaths";
import { afterFirstPaint } from "./main/lifecycle/afterFirstPaint";
import { startupTimings } from "./main/lifecycle/startupTimings";
import { errorMessage } from "./shared/errorMessage";
import { INITIAL_THEME_ARG } from "./shared/initialThemeArg";
import { resolveThemeStyle } from "./shared/resolveThemeStyle";

installStdioGuards((error) => {
  if (!app.isReady()) return;
  const detail = error.stack ?? String(error);
  if (!control.crashRecovery.armed) {
    dialog.showErrorBox("A JavaScript error occurred in the main process", detail);
    return;
  }
  // A blocking error box would leave the phone offline until someone dismisses it.
  console.error(detail);
  try {
    writeFileSync(path.join(userData, "last-crash.log"), `${new Date().toISOString()}\n${detail}\n`, { mode: 0o600 });
  } catch {
    // A full disk must not block recovery.
  }
  app.exit(1);
});

app.setName("Birdsong");
const userData = path.join(app.getPath("appData"), "Birdsong");
mkdirSync(userData, { recursive: true });
app.setPath("userData", userData);
startupTimings.setLaunch(Boolean(MAIN_WINDOW_VITE_DEV_SERVER_URL));
startupTimings.mark("main.loaded");
installImageProtocol();

const sessions = new SessionManager();
let mainWindow: BrowserWindow | null = null;
const crons = new CronScheduler((job, at) => {
  if (!mainWindow) return;
  void runCron(sessions, job, at).then(({ sessionId, error }) => {
    if (!error) return;
    notifyCronFailed(job, at, { error, sessionId }, { sessions, push: control.push, getWindow: () => mainWindow });
  });
});
let fileWatcher: SessionFileWatcher | null = null;
const voice = new VoiceAgent({
  sessions,
  getWindow: () => mainWindow,
});
const cores3Sessions = new Cores3Sessions(sessions);
const cores3 = new Cores3Link({
  sessions: cores3Sessions,
  deviceId: () => sessions.getSettings().cores3DeviceId,
  saveDeviceId: (cores3DeviceId) => sessions.updateSettings({ cores3DeviceId }),
  startCall: (channel) => void startCores3Call(cores3Sessions, voice, channel),
  onStatus: (status) => mainWindow?.webContents.send("cores3:status", status),
});
const fileOpens = new FileOpenQueue(sessions, () => mainWindow);
const control = new ControlServer(sessions, voice, (paths) => fileOpens.add(paths));
new WaitingAlerts(sessions, control.push, () => mainWindow);
sessions.setObserver(voice.observer);

const railMode = () => sessions.getSettings().railMode;
const hasSessions = () => {
  const { pinned, unpinned } = sessions.list();
  return pinned.length + unpinned.length > 0;
};

const menuOptions: AppMenuOptions = {
  getMainWindow: () => mainWindow,
  getRailMode: railMode,
  getHasSessions: hasSessions,
  getEditorWordWrap: () => sessions.getSettings().editorWordWrap,
  getKeybindings: () => sessions.getSettings().keybindings,
};

function refreshMenus() {
  refreshSessionMenuItems(railMode(), hasSessions(), sessions.getSettings().editorWordWrap);
}

sessions.subscribe((channel, _payload) => {
  if (channel === "sessions:changed") refreshMenus();
  if (channel === "keybindings:changed") buildAppMenu(menuOptions);
});

const createWindow = async () => {
  startupTimings.mark("sessions.init.start");
  await sessions.init();
  startupTimings.mark("sessions.init.end");
  buildAppMenu(menuOptions);
  const theme = themeSettingsStore.get();
  const applied = resolveThemeStyle(theme, nativeTheme.shouldUseDarkColors);

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    title: "Birdsong",
    // Matches --bg-1, so the window is already themed before the page paints.
    backgroundColor: applied.colors.background,
    icon: applyAppIcon(),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      additionalArguments: [INITIAL_THEME_ARG + JSON.stringify({ ...theme, mode: applied.appearance })],
      contextIsolation: true,
      autoplayPolicy: "no-user-gesture-required",
      // Hidden, the page stops animating and polling. Desktop voice turns throttling off while it runs (VoiceRendererLink).
      backgroundThrottling: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  installKeybindingDispatch(mainWindow.webContents, menuOptions.getKeybindings);
  installExternalLinks(mainWindow.webContents);
  installNavigationGuard(mainWindow.webContents);
  installPermissionGuard(mainWindow.webContents.session);
  sessions.setWindow(mainWindow);
  startupTimings.mark("window.created");
  mainWindow.once("ready-to-show", () => startupTimings.mark("window.readyToShow"));
  mainWindow.once("show", () => startupTimings.mark("window.shown"));
  mainWindow.webContents.once("did-finish-load", () => startupTimings.mark("window.didFinishLoad"));

  // `npm start` builds the renderer first, so both launches load the same files.
  mainWindow.loadFile(
    path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
  );
  startupTimings.mark("window.loadStarted");

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
};

/** Keep the native background in sync with the saved or system appearance. */
function applyWindowTheme(): void {
  const theme = resolveThemeStyle(themeSettingsStore.get(), nativeTheme.shouldUseDarkColors);
  mainWindow?.setBackgroundColor(theme.colors.background);
}

if (installSingleInstanceLock(() => mainWindow)) {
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
    registerIpc({
      sessions,
      control,
      getMainWindow: () => mainWindow,
      refreshMenus,
      applyWindowTheme,
    });
    registerVoiceIpc(voice);
    registerCores3Ipc(cores3);
    registerHomeIpc(sessions);
    registerCronIpc(sessions);
    registerWorkflowIpc(sessions);
    registerTerminalCommandIpc();
    fileWatcher = registerFileIpc(sessions);
    startupTimings.mark("ipc.registered");
    nativeTheme.on("updated", applyWindowTheme);
    afterFirstPaint.start(() => {
      void control.apply(sessions.getSettings()).then(() => {
        sessions.startAfterPaint();
        sessions.find.prepare();
        sessions.historyCleanup.start();
        void crons.start();
        telemetry.current();
      }).catch(console.error);
    });
    void createWindow().then(() => {
      installDockBadge(sessions);
    });
  });

  app.on("window-all-closed", () => app.quit());

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow();
  });

  let interrupted: string[] = [];
  installQuitHandler(
    async () => {
      interrupted = sessions.runningSessionIds();
      return (await confirmRendererUnsaved(mainWindow)) &&
        confirmQuit(mainWindow, interrupted.length);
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
