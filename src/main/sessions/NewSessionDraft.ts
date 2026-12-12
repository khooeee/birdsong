import { homedir } from "node:os";
import type { AgentKind } from "../../shared/agentKind";
import type { ConfigMenuCategory } from "../../shared/configMenuCategory";
import type { CreateSessionInput } from "../../shared/createSessionInput";
import type { NewSessionDraftChoices } from "../../shared/newSessionDraftChoices";
import { sameNameSet } from "../../shared/sameNameSet";
import type { SessionModelConfig } from "../../shared/session";
import type { SessionConfigPickers } from "../../shared/sessionConfigPickers";
import { configChoices } from "../../shared/sessionConfigSelect";
import type { WarmSessionPool } from "../acp/WarmSessionPool";
import type { AcpSession } from "../acp/session";
import { getAppSettings } from "../appSettings";
import { isMissingFolder } from "../files/isMissingFolder";
import { rememberAgentConfig } from "./rememberAgentConfig";
import type { SessionEventListener } from "./SessionEventListener";

type Draft = {
  id: string;
  acp: AcpSession;
  ready: boolean;
  updating: boolean;
};

function draftOptions(acp: AcpSession) {
  return acp.config.pickers().options.filter((option) => option.category !== "model_config");
}

function pickers(acp: AcpSession): SessionConfigPickers {
  return { options: draftOptions(acp), modelConfig: acp.config.snapshot() };
}

function draftChoices(acp: AcpSession): NewSessionDraftChoices {
  return {
    options: draftOptions(acp),
    supportsSteering: getAppSettings().agentSteering[acp.agent],
  };
}

/** Holds the desktop modal's agent and prepares independent choices for phones and workflow steps. */
export class NewSessionDraft {
  private draft: Draft | undefined;
  private unwatchCommands: (() => void) | undefined;
  private readonly previews = new Map<string, Promise<SessionConfigPickers>>();
  private readonly configuring = new Set<AcpSession>();
  private closing = false;

  constructor(
    private readonly warm: WarmSessionPool<AcpSession>,
    private readonly open: (agent: AgentKind, cwd: string, mcpServersOff: string[]) => AcpSession,
    private readonly send: SessionEventListener<"sessionDraft:commands">,
  ) {}

  /** Phones and workflow steps can ask independently, including several steps with the same agent. */
  async preview(agent: AgentKind, cwd: string, config: SessionModelConfig, off = getAppSettings().lastMcpServersOff) {
    const key = JSON.stringify([agent, cwd, config.modelValue, config.effortValue, off]);
    const pending = this.previews.get(key);
    if (pending) return pending;
    const request = this.loadPickers(agent, cwd, config, off);
    this.previews.set(key, request);
    try {
      return await request;
    } finally {
      this.previews.delete(key);
    }
  }

  private async loadPickers(agent: AgentKind, folder: string, config: SessionModelConfig, off: string[]) {
    // A workflow has no run folder yet, and a phone may be about to create a folder.
    const cwd = !folder || (await isMissingFolder(folder)) ? homedir() : folder;
    const ready = await this.warm.inspect(agent, cwd, (acp) => {
      if (acp.connectionClosed || !sameNameSet(off, acp.mcpServersOff)) return;
      const current = acp.config.snapshot();
      if (config.modelValue !== undefined && config.modelValue !== current?.modelValue) return;
      if (config.effortValue !== undefined && config.effortValue !== current?.effortValue) return;
      return pickers(acp);
    });
    if (ready) return ready;
    // Changing the model can change the effort list. Never mutate the desktop draft or a shared warm session.
    const acp = this.open(agent, cwd, off);
    try {
      await this.configure(acp, config);
      return pickers(acp);
    } finally {
      await acp.dispose();
    }
  }

  /** Apply explicit choices before publishing the session or sending its first prompt. */
  async prepare(input: CreateSessionInput, off: string[]): Promise<AcpSession | null> {
    const { agent, cwd, draftId, modelValue, effortValue } = input;
    if (draftId) return this.claim(draftId, agent, cwd, off);
    if (modelValue === undefined && effortValue === undefined) return null;
    const warm = sameNameSet(off, getAppSettings().lastMcpServersOff) ? this.warm.take(agent, cwd) : null;
    const acp = warm && (await warm.started) ? warm.acp : this.open(agent, cwd, off);
    try {
      await this.configure(acp, { modelValue, effortValue });
      const current = acp.config.snapshot();
      if (modelValue !== undefined && current?.modelValue !== modelValue) {
        throw new Error(`Model "${modelValue}" is no longer available for ${agent}.`);
      }
      if (effortValue !== undefined && current?.effortValue !== effortValue) {
        throw new Error(`Effort "${effortValue}" is no longer available for this model.`);
      }
      if (input.rememberConfig) rememberAgentConfig(agent, current);
      return acp;
    } catch (error) {
      await acp.dispose();
      throw error;
    }
  }

  /** Until adopted, these agents belong to neither the rail nor the warm pool. */
  private async configure(acp: AcpSession, config: SessionModelConfig): Promise<void> {
    if (this.closing) throw new Error("Birdsong is closing");
    this.configuring.add(acp);
    try {
      await acp.start({ quiet: true });
      await acp.config.restore(config);
      if (!acp.sessionId || acp.connectionClosed) throw new Error("Agent session closed");
    } finally {
      this.configuring.delete(acp);
    }
  }

  async dispose(): Promise<void> {
    this.closing = true;
    await Promise.all([this.discard(), ...Array.from(this.configuring, (acp) => acp.dispose())]);
  }

  /** The agent's available choices, or null when `cwd` doesn't exist yet. */
  async start(id: string, agent: AgentKind, cwd: string, mcpServersOff: string[]): Promise<NewSessionDraftChoices | null> {
    void this.discard().catch(() => undefined);
    if (await isMissingFolder(cwd)) return null;
    // Warm sessions leave out the last choices; other choices need their own agent session.
    const warm = sameNameSet(mcpServersOff, getAppSettings().lastMcpServersOff) ? this.warm.take(agent, cwd) : null;
    const acp = warm?.acp ?? this.open(agent, cwd, mcpServersOff);
    const draft = { id, acp, ready: false, updating: false };
    this.draft = draft;
    this.watchCommands(draft, acp);
    try {
      const started = warm ? await warm.started : await acp.start({ quiet: true }).then(() => true);
      if (this.draft !== draft || acp.connectionClosed) throw new Error("Agent session closed");
      if (!started) throw new Error("Could not start the agent");
      // Preselect the agent's last model and effort; a choice it no longer offers keeps its default.
      await acp.config.restore(getAppSettings().lastAgentConfig?.[agent] ?? null).catch(() => undefined);
      if (this.draft !== draft || acp.connectionClosed) throw new Error("Agent session closed");
      draft.ready = true;
      return draftChoices(acp);
    } catch (error) {
      await this.discard(id);
      throw error;
    }
  }

  async select(id: string, category: ConfigMenuCategory, value: string): Promise<NewSessionDraftChoices> {
    const draft = this.requireReady(id);
    const option = draftOptions(draft.acp).find((option) => option.category === category);
    if (!option || !configChoices(option).some((choice) => choice.value === value)) {
      throw new Error("This choice is no longer available");
    }
    draft.updating = true;
    try {
      if (option.currentValue !== value) await draft.acp.config.set(option.id, value);
      return draftChoices(draft.acp);
    } finally {
      draft.updating = false;
    }
  }

  private claim(id: string, agent: AgentKind, cwd: string, mcpServersOff: readonly string[]): AcpSession {
    const draft = this.requireReady(id);
    if (draft.acp.agent !== agent || draft.acp.cwd !== cwd || !sameNameSet(draft.acp.mcpServersOff, mcpServersOff)) {
      throw new Error("Agent, folder or MCP servers changed");
    }
    this.stopWatchingCommands();
    this.draft = undefined;
    rememberAgentConfig(agent, draft.acp.config.snapshot());
    return draft.acp;
  }

  async discard(id?: string): Promise<void> {
    const draft = this.draft;
    if (!draft || (id !== undefined && id !== draft.id)) return;
    this.stopWatchingCommands();
    this.draft = undefined;
    await draft.acp.dispose();
  }

  private watchCommands(draft: Draft, acp: AcpSession): void {
    this.stopWatchingCommands();
    this.unwatchCommands = acp.watchSlashCommands((commands) => {
      if (this.draft !== draft) return;
      this.send("sessionDraft:commands", { id: draft.id, commands: [...commands] });
    });
  }

  private stopWatchingCommands(): void {
    this.unwatchCommands?.();
    this.unwatchCommands = undefined;
  }

  private requireReady(id: string): Draft {
    const draft = this.draft;
    if (draft?.id !== id || !draft.ready || draft.acp.connectionClosed) {
      throw new Error("Agent session closed. Reopen the modal to load its choices again.");
    }
    if (draft.updating) throw new Error("Wait for the agent to update its choices");
    return draft;
  }
}
