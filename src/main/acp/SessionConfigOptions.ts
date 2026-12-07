import * as acp from "@agentclientprotocol/sdk/unstable";
import type { SessionModelConfig } from "../../shared/session";
import type { PlanningMode } from "../../shared/planningMode";
import { PlanModeConfig } from "./PlanModeConfig";
import { modelConfigFromOptions } from "./modelConfigFromOptions";

type ConfigDeps = {
  connection: () => acp.ClientConnection | null;
  sessionId: () => string | null;
  onModelConfig: (config: SessionModelConfig) => void;
  onPlanningMode: (available: boolean, mode?: PlanningMode) => void;
  /** Values the agent's preset sets on every session, by option id. */
  pinned?: Record<string, string>;
};

type RestoreConfig = { model: SessionModelConfig | null; planning?: PlanningMode };

/** The agent's session config options (model, effort, ...): latest reported set, and changing one. */
export class SessionConfigOptions {
  private options: acp.SessionConfigOption[] = [];
  readonly planning: PlanModeConfig;
  /** Last model/effort sent to callbacks; unchanged reports are skipped (each one emits and persists). */
  private reported: SessionModelConfig | null = null;

  constructor(
    private readonly deps: ConfigDeps,
    initial?: SessionModelConfig,
    private savedPlanningMode?: PlanningMode,
  ) {
    this.reported = initial ?? null;
    this.planning = new PlanModeConfig((id, value) => this.set(id, value), deps.onPlanningMode);
  }

  snapshot(): SessionModelConfig | null {
    return this.reported;
  }

  get pendingPlanningMode(): PlanningMode | undefined {
    return this.savedPlanningMode;
  }

  snapshotForRestore(): RestoreConfig {
    return { model: this.snapshot(), planning: this.planning.snapshot() ?? this.savedPlanningMode };
  }

  async restoreSession(
    options: acp.SessionConfigOption[] | null | undefined,
    { model, planning }: RestoreConfig,
  ): Promise<void> {
    const load = () => {
      this.note(options);
      return this.restore(model);
    };
    if (!planning) return load();
    // Keep the saved mode until confirmed so a failed restore can be retried before prompting.
    this.savedPlanningMode = planning;
    await this.planning.restore(planning, load);
    this.savedPlanningMode = undefined;
  }

  list(): acp.SessionConfigOption[] {
    return this.options;
  }

  /** Record the full set from session/new, load, resume, fork, set_config_option or config_option_update. */
  note(options: acp.SessionConfigOption[] | null | undefined): void {
    if (!options) return;
    this.options = options;
    this.planning.note(options);
    const config = modelConfigFromOptions(options);
    if (!config) return;
    if (
      config.model === this.reported?.model && config.effort === this.reported?.effort
      && config.modelValue === this.reported?.modelValue && config.effortValue === this.reported?.effortValue
    ) return;
    this.reported = config;
    this.deps.onModelConfig(config);
  }

  /** Report the current model/effort again, to callbacks that replaced the warm pool's no-op ones. */
  replay(): void {
    if (this.reported) this.deps.onModelConfig(this.reported);
    this.planning.replay();
  }

  /** Start from a parent session's options without reporting; the fork's record already has them. */
  inherit(parent: SessionConfigOptions): void {
    this.options = parent.options;
    this.reported = parent.reported;
  }

  /** Restore model first: changing it can replace the available effort options. Then reapply pinned values. */
  async restore(config: SessionModelConfig | null): Promise<void> {
    if (config) {
      await this.restoreOption("model", config.modelValue);
      await this.restoreOption("thought_level", config.effortValue);
    }
    await this.applyPinned();
  }

  private async applyPinned(): Promise<void> {
    for (const [configId, value] of Object.entries(this.deps.pinned ?? {})) {
      const option = this.options.find((entry) => entry.id === configId);
      if (option?.type === "select" && option.currentValue !== value) await this.set(configId, value);
    }
  }

  private async restoreOption(category: string, value?: string): Promise<void> {
    if (value === undefined) return;
    const option = this.options.find((entry) => entry.category === category);
    if (option?.type !== "select") return;
    const choices = option.options.flatMap((entry) => "group" in entry ? entry.options : [entry]);
    if (value !== option.currentValue && choices.some((entry) => entry.value === value)) {
      await this.set(option.id, value);
    }
  }

  /** Select a value; the agent replies with the updated set. */
  async set(configId: string, value: string): Promise<void> {
    const connection = this.deps.connection();
    const sessionId = this.deps.sessionId();
    if (!connection || !sessionId) throw new Error("Session not ready");
    const response = await connection.agent.request(acp.methods.agent.session.setConfigOption, {
      sessionId,
      configId,
      value,
    });
    this.note(response.configOptions);
  }
}
