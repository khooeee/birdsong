import { ControlServer } from "../control/ControlServer";
import { CronScheduler } from "../crons/CronScheduler";
import { notifyCronFailed } from "../crons/notifyCronFailed";
import { registerCronIpc } from "../crons/registerCronIpc";
import { runCron } from "../crons/runCron";
import { DesktopConnections } from "../desktopHost/DesktopConnections";
import { registerFileIpc } from "../files/registerFileIpc";
import type { SessionFileWatcher } from "../files/SessionFileWatcher";
import { registerHomeIpc } from "../home/registerHomeIpc";
import { HostIpc } from "../ipc/HostIpc";
import { registerHostIpc } from "../ipc/registerHostIpc";
import { WaitingAlerts } from "../notifications/WaitingAlerts";
import { SessionManager } from "../sessions/SessionManager";
import { telemetry } from "../telemetry/telemetry";
import { MicHolder } from "../voice/MicHolder";
import { registerVoiceIpc } from "../voice/registerVoiceIpc";
import { VoiceAgent } from "../voice/VoiceAgent";
import { registerWorkflowIpc } from "../workflows/registerWorkflowIpc";
import type { Program } from "./Program";

/**
 * Everything that runs without a window: sessions, crons, voice, and the control server other devices connect to.
 * The desktop app and `birdsong-server` both run one.
 */
export class Engine {
  readonly sessions = new SessionManager();
  readonly voice: VoiceAgent;
  readonly control: ControlServer;
  private readonly ipc: HostIpc;
  private readonly crons: CronScheduler;
  private fileWatcher: SessionFileWatcher | null = null;

  constructor(private readonly program: Program) {
    const { sessions } = this;
    const { cronsMayRun, getWindow = () => null, mic = new MicHolder(), onHandle, onReachable, openFiles, showAlert } = program;
    this.ipc = new HostIpc(onHandle);
    this.voice = new VoiceAgent({ sessions, getWindow, mic });
    const desktops = new DesktopConnections(this.ipc, sessions);
    this.control = new ControlServer({ sessions, voice: this.voice, desktops, openFiles, onReachable });
    this.crons = new CronScheduler((job, at) => {
      if (!cronsMayRun()) return;
      void runCron(sessions, job, at).then(({ sessionId, error }) => {
        if (error) notifyCronFailed(job, at, { error, sessionId }, { push: this.control.push, showAlert });
      });
    });
    new WaitingAlerts(sessions, this.control.push, showAlert);
    sessions.setObserver(this.voice.observer);
  }

  /** Answer the requests any window can make. */
  register(): void {
    const { ipc, sessions, control, voice } = this;
    registerHostIpc({ ipc, sessions, control, onSettings: this.program.onSettings });
    registerVoiceIpc(ipc, voice);
    registerHomeIpc(ipc, sessions);
    registerCronIpc(ipc, sessions);
    registerWorkflowIpc(ipc, sessions);
    this.fileWatcher = registerFileIpc(ipc, sessions);
  }

  /** Start listening and the background work. Interrupted sessions resume if Settings or `alwaysResume` says so. */
  async start({ alwaysResume = false } = {}): Promise<void> {
    const { sessions } = this;
    await this.control.apply(sessions.getSettings());
    sessions.startBackground({ resume: alwaysResume || sessions.getSettings().resumeOnLaunch });
    sessions.find.prepare();
    sessions.historyCleanup.start();
    void this.crons.start();
    telemetry.current();
  }

  /** Save everything and stop the agents. `interrupted` sessions can resume next time. */
  async stop(interrupted: string[]): Promise<void> {
    const { sessions } = this;
    this.voice.stop();
    this.fileWatcher?.dispose();
    this.crons.stop();
    await sessions.historyCleanup.stop();
    await sessions.disposeAll(interrupted);
    await sessions.find.dispose();
    await telemetry.stop();
    await this.control.stop();
  }
}
