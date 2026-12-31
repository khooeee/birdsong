import type { SessionConfigPickers } from "../../shared/sessionConfigPickers";
import { configChoices } from "../../shared/sessionConfigSelect";
import type { SessionConfigOptions } from "../acp/SessionConfigOptions";
import type { SessionDeps } from "./SessionDeps";

/** Desktop and remote model, effort and speed pickers connect the session's agent on demand. */
export class SessionConfig {
  constructor(private readonly deps: SessionDeps) {}

  async pickers(sessionId: string): Promise<SessionConfigPickers> {
    return (await this.connect(sessionId)).pickers();
  }

  /** Check the choice is still available. Changing the model can replace the effort and speed choices. */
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
