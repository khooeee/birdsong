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
import type { SessionView } from "./SessionView";

type Draft = {
  id: string;
  /** The window whose New Session dialog it belongs to. */
  view: SessionView;
  acp: AcpSession;
  unwatchCommands: () => void;
  ready: boolean;
  updating: boolean;
  /** The speed to use with any model that offers it, since switching models can hide the choice. */
  speedValue?: string;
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

/** Holds the agent of each window's New Session dialog and prepares independent choices for phones and workflow steps. */
export class NewSessionDraft {
  private readonly drafts = new Map<string, Draft>();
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
    const key = JSON.stringify([agent, cwd, config.modelValue, config.effortValue, config.speedValue, off]);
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
      // A model without speeds reports none, so only another speed needs a fresh session.
      if (config.speedValue !== undefined && current?.speedValue && config.speedValue !== current.speedValue) return;
      return pickers(acp);
    });
    if (ready) return ready;
    // Changing the model can change the effort list. Never mutate a window's draft or a shared warm session.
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
    const { agent, cwd, draftId, modelValue, effortValue, speedValue } = input;
    if (draftId) return this.claim(draftId, agent, cwd, off);
    if (modelValue === undefined && effortValue === undefined && speedValue === undefined) return null;
    const warm = sameNameSet(off, getAppSettings().lastMcpServersOff) ? this.warm.take(agent, cwd) : null;
    const acp = warm && (await warm.started) ? warm.acp : this.open(agent, cwd, off);
    try {
      await this.configure(acp, { modelValue, effortValue, speedValue });
      const current = acp.config.snapshot();
      if (modelValue !== undefined && current?.modelValue !== modelValue) {
        throw new Error(`Model "${modelValue}" is no longer available for ${agent}.`);
      }
      if (effortValue !== undefined && current?.effortValue !== effortValue) {
        throw new Error(`Effort "${effortValue}" is no longer available for this model.`);
      }
      // A speed the model no longer offers is left out: the work still gets done.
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
    await Promise.all([
      ...Array.from(this.drafts.keys(), (id) => this.discard(id)),
      ...Array.from(this.configuring, (acp) => acp.dispose()),
    ]);
  }

  /** The agent's available choices, or null when `cwd` doesn't exist yet. Replaces the window's previous draft. */
  async start(
    id: string, agent: AgentKind, cwd: string, mcpServersOff: string[], view: SessionView,
  ): Promise<NewSessionDraftChoices | null> {
    void this.discardFor(view).catch(() => undefined);
    if (await isMissingFolder(cwd)) return null;
    // Warm sessions leave out the last choices; other choices need their own agent session.
    const warm = sameNameSet(mcpServersOff, getAppSettings().lastMcpServersOff) ? this.warm.take(agent, cwd) : null;
    const acp = warm?.acp ?? this.open(agent, cwd, mcpServersOff);
    const unwatchCommands = acp.watchSlashCommands((commands) =>
      this.send("sessionDraft:commands", { id, commands: [...commands] }));
    const draft: Draft = { id, view, acp, unwatchCommands, ready: false, updating: false };
    const last = getAppSettings().lastAgentConfig?.[agent] ?? null;
    draft.speedValue = last?.speedValue;
    this.drafts.set(id, draft);
    const gone = () => this.drafts.get(id) !== draft || acp.connectionClosed;
    try {
      await (warm ? warm.ready : acp.start({ quiet: true }));
      if (gone()) throw new Error("Agent session closed");
      // Preselect the agent's last model, effort and speed; a choice it no longer offers keeps its default.
      await acp.config.restore(last).catch(() => undefined);
      if (gone()) throw new Error("Agent session closed");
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
      if (category === "speed") draft.speedValue = value;
      if (category === "model") await draft.acp.config.restore({ speedValue: draft.speedValue });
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
    draft.unwatchCommands();
    this.drafts.delete(id);
    rememberAgentConfig(agent, draft.acp.config.snapshot());
    return draft.acp;
  }

  async discard(id: string): Promise<void> {
    const draft = this.drafts.get(id);
    if (!draft) return;
    draft.unwatchCommands();
    this.drafts.delete(id);
    await draft.acp.dispose();
  }

  /** Drop what a window's New Session dialog left behind, such as after a reload or a lost connection. */
  async discardFor(view: SessionView): Promise<void> {
    const ids = [...this.drafts.values()].filter((draft) => draft.view === view).map(({ id }) => id);
    await Promise.all(ids.map((id) => this.discard(id)));
  }

  private requireReady(id: string): Draft {
    const draft = this.drafts.get(id);
    if (!draft?.ready || draft.acp.connectionClosed) {
      throw new Error("Agent session closed. Reopen the modal to load its choices again.");
    }
    if (draft.updating) throw new Error("Wait for the agent to update its choices");
    return draft;
  }
}
