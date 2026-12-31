import * as acp from "@agentclientprotocol/sdk/unstable";
import type { AgentKind } from "../../shared/agentKind";
import type { SessionModelConfig } from "../../shared/session";
import type { SessionConfigPickers } from "../../shared/sessionConfigPickers";
import { configChoices, type SessionConfigSelect } from "../../shared/sessionConfigSelect";
import type { LegacyAgentMode } from "./LegacyAgentMode";
import { modelConfigFromOptions } from "./modelConfigFromOptions";
import { speedOption } from "./speedOption";

const PICKER_CATEGORIES = new Set<unknown>(["model", "thought_level", "speed", "model_config"]);

type ConfigDeps = {
  agent: AgentKind;
  connection: () => acp.ClientConnection | null;
  sessionId: () => string | null;
  onModelConfig: (config: SessionModelConfig) => void;
  /** Values the agent's preset sets on every session, by option id. */
  pinned?: Record<string, string>;
};

/** The agent's session config options (model, effort, ...): latest reported set, and changing one. */
export class SessionConfigOptions {
  private options: acp.SessionConfigOption[] = [];
  /** Last model, effort and speed sent to callbacks; unchanged reports are skipped (each one emits and persists). */
  private reported: SessionModelConfig | null = null;

  constructor(private readonly deps: ConfigDeps, initial?: SessionModelConfig) {
    this.reported = initial ?? null;
  }

  snapshot(): SessionModelConfig | null {
    return this.reported;
  }

  /** The model, effort, speed and per-model settings offered by the connected agent. */
  pickers(): SessionConfigPickers {
    const options = this.options.filter((option): option is SessionConfigSelect =>
      option.type === "select" && PICKER_CATEGORIES.has(option.category),
    );
    return { options, modelConfig: this.snapshot() };
  }

  /** Record the full set from session/new, load, resume, fork, set_config_option or config_option_update. */
  note(options: acp.SessionConfigOption[] | null | undefined): void {
    if (!options) return;
    this.options = options.map((option) =>
      option.category === "speed" && option.type === "select" ? speedOption(option, this.deps.agent) : option);
    const config = modelConfigFromOptions(this.options);
    if (!config) return;
    if (
      config.model === this.reported?.model && config.effort === this.reported?.effort
      && config.modelValue === this.reported?.modelValue && config.effortValue === this.reported?.effortValue
      && config.speed === this.reported?.speed && config.speedValue === this.reported?.speedValue
    ) return;
    this.reported = config;
    this.deps.onModelConfig(config);
  }

  /** Report the current model, effort and speed again, to callbacks that replaced the warm pool's no-op ones. */
  replay(): void {
    if (this.reported) this.deps.onModelConfig(this.reported);
  }

  /** Start from a parent session's options without reporting; the fork's record already has them. */
  inherit(parent: SessionConfigOptions): void {
    this.options = parent.options;
    this.reported = parent.reported;
  }

  /** Restore model first: changing it can replace the available efforts and speeds. Then reapply pinned values. */
  async restore(config: SessionModelConfig | null): Promise<void> {
    if (config) {
      await this.restoreOption("model", config.modelValue);
      await this.restoreOption("thought_level", config.effortValue);
      // An agent may refuse a faster speed, such as one that needs paid credits. The session still works without it.
      await this.restoreOption("speed", config.speedValue).catch((error: unknown) => {
        console.warn("[acp] Could not restore the speed:", error);
      });
    }
    await this.applyPinned();
  }

  /** Returns true when the adapter already reopened in a non-Plan mode. */
  async restoreLegacyMode({ configId, previousValue }: LegacyAgentMode): Promise<boolean> {
    const option = this.options.find((entry) => entry.id === configId);
    if (option?.type !== "select") return false;
    const choices = configChoices(option);
    const current = choices.find(({ value }) => value === option.currentValue);
    if (!current) return false;
    if (!/^(plan|plan mode)$/i.test(current.name.trim()) && !/(^|#)plan$/i.test(current.value)) return true;
    const previous = choices.find(({ value }) => value === previousValue && value !== current.value)
      ?? choices.find(({ value }) => /(^|#)default$/i.test(value));
    if (previous) await this.set(configId, previous.value);
    // Some agents read the last prompt's mode on reattach. Keep the fallback until a reattach confirms it.
    return false;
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
    const choices = configChoices(option);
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
