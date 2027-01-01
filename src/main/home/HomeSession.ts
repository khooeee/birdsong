import { isAgentKind } from "../../shared/agentKind";
import type { Session } from "../../shared/session";
import { getAppSettings } from "../appSettings";
import { isFolder } from "../files/isFolder";
import { createSession } from "../sessions/createSession";
import { openSession } from "../sessions/openSession";
import type { SessionDeps } from "../sessions/SessionDeps";
import type { SessionView } from "../sessions/SessionView";
import { setSessionStatus } from "../sessions/setSessionStatus";
import { softCloseSession } from "../sessions/softCloseSession";

const HOME_TITLE = "Home";

/**
 * The Home session: one chat pinned above every other session, in the folder and agent from Settings.
 * Replacing it closes the old chat (Find in History still has it) and starts an empty one.
 */
export class HomeSession {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly deps: SessionDeps) {}

  /** The open Home chat, if Home is on. */
  current(): Session | undefined {
    const { state } = this.deps;
    return state.homeId ? state.sessions.get(state.homeId) : undefined;
  }

  /** Match Home to Settings: start it, replace it after a folder or agent change, or close it when Home is off. */
  sync(): Promise<void> {
    return this.serial(async () => {
      const { state } = this.deps;
      const { homeCwd, homeAgent } = getAppSettings();
      const home = this.current();
      const enabled = !!homeCwd && isAgentKind(homeAgent);
      if (home ? enabled && home.cwd === homeCwd && home.agent === homeAgent : !enabled) {
        if (home && homeCwd && home.status !== "running" && !(await isFolder(homeCwd))) {
          setSessionStatus(state, home.id, "error", `Home folder not found: ${homeCwd}`);
        }
        return;
      }
      await this.replace(null);
    });
  }

  /** A new, empty Home chat in the same folder, shown in `view` (null for none) and wherever the old one was. */
  startFresh(view: SessionView | null = this.deps.state.mainView): Promise<void> {
    return this.serial(() => this.replace(view));
  }

  /** Show Home in `view`, starting it first if needed. False when Home is off. */
  open(view: SessionView = this.deps.state.mainView): Promise<boolean> {
    return this.serial(async () => {
      const { homeCwd, homeAgent } = getAppSettings();
      if (!homeCwd || !isAgentKind(homeAgent)) return false;
      if (!this.current()) await this.replace(view);
      const home = this.current();
      return home ? openSession(this.deps, home.id, view) : false;
    });
  }

  /** The Home chat, started in the background if needed. Throws when Home is off or its folder is missing. */
  ensure(): Promise<Session> {
    return this.serial(async () => {
      const { homeCwd, homeAgent } = getAppSettings();
      if (!homeCwd) throw new Error("Home is off. Turn it on in Settings.");
      if (!isAgentKind(homeAgent)) throw new Error("Choose a supported Home agent in Settings.");
      if (!(await isFolder(homeCwd))) throw new Error(`Home folder not found: ${homeCwd}`);
      if (!this.current()) await this.replace(null);
      const home = this.current();
      if (!home) throw new Error("Home did not start");
      return home;
    });
  }

  /** Close the current Home chat, then start one from Settings, shown in `view` and wherever the old one was. */
  private async replace(view: SessionView | null): Promise<void> {
    const { state, persistence } = this.deps;
    const oldId = state.homeId;
    const views = state.views().filter((open) => open === view || (oldId !== null && open.activeTabId === oldId));
    state.homeId = null;
    if (oldId && state.sessions.has(oldId)) {
      await softCloseSession(this.deps, oldId);
      state.emitSessions();
    }
    const { homeCwd, homeAgent } = getAppSettings();
    if (homeCwd && isAgentKind(homeAgent)) {
      const input = { agent: homeAgent, cwd: homeCwd, title: HOME_TITLE, pin: true };
      const session = await createSession(this.deps, input, views, true);
      if (!(await isFolder(homeCwd)) && session.status !== "error") {
        setSessionStatus(state, session.id, "error", `Home folder not found: ${homeCwd}`);
      }
    } else {
      void persistence.persist();
    }
  }

  /** One change at a time, so a settings save and ⌘1 can't both start a Home chat. */
  private serial<T>(run: () => Promise<T>): Promise<T> {
    const next = this.queue.then(run, run);
    this.queue = next.catch(() => undefined);
    return next;
  }
}
