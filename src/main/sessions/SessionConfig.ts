import type { BrowserWindow } from "electron";
import type { SessionConfigPickers } from "../../shared/sessionConfigPickers";
import { configChoices } from "../../shared/sessionConfigSelect";
import type { SessionConfigOptions } from "../acp/SessionConfigOptions";
import { showEffortMenu } from "../contextMenus/showEffortMenu";
import type { SessionDeps } from "./SessionDeps";

/** Desktop and remote model and effort pickers connect the session's agent on demand. */
export class SessionConfig {
  constructor(private readonly deps: SessionDeps) {}

  /** Pop up the effort choices as a native menu and apply the pick. */
  async showEffortMenu(win: BrowserWindow | null, sessionId: string): Promise<void> {
    const config = await this.connect(sessionId);
    const choice = await showEffortMenu(win, config.pickers().options);
    if (choice) await config.set(choice.configId, choice.value);
  }

  async pickers(sessionId: string): Promise<SessionConfigPickers> {
    return (await this.connect(sessionId)).pickers();
  }

  /** Check the choice is still available. Changing the model can replace the effort choices. */
  async setOption(sessionId: string, configId: string, value: string): Promise<SessionConfigPickers> {
    const config = await this.connect(sessionId);
    const option = config.pickers().options.find((entry) => entry.id === configId);
    if (!option) throw new Error(`Unknown config option: ${configId}`);
    if (!configChoices(option).some((choice) => choice.value === value)) {
      throw new Error("This choice is no longer available");
    }
    if (option.currentValue !== value) await config.set(configId, value);
    return config.pickers();
  }

  private async connect(sessionId: string): Promise<SessionConfigOptions> {
    const session = await this.deps.hydration.ensure(sessionId);
    if (!session) throw new Error("No session");
    return (await this.deps.agents.ensureSession(session)).config;
  }
}
