import { useEffect, useState } from "react";
import type { AgentKind } from "../../../shared/agentKind";
import type { ConfigMenuCategory } from "../../../shared/configMenuCategory";
import type { NewSessionDraftChoices } from "../../../shared/newSessionDraftChoices";
import type { SlashCommand } from "../../../shared/session";
import { errorMessage } from "../../../shared/errorMessage";

type DraftState = {
  id: string;
  agent: AgentKind;
  cwd: string;
  /** The MCP servers it leaves out, sorted and joined, so a change starts a new draft. */
  mcpKey: string;
  choices: NewSessionDraftChoices | null;
  commands: SlashCommand[];
  updating: boolean;
  missingFolder?: boolean;
  error?: string;
};

export function useNewSessionDraft(agent: AgentKind | undefined, cwd: string, mcpServersOff: readonly string[]) {
  const [state, setState] = useState<DraftState | null>(null);
  const mcpKey = [...new Set(mcpServersOff)].sort().join("\n");
  const draft = state?.agent === agent && state?.cwd === cwd && state?.mcpKey === mcpKey ? state : null;

  useEffect(() => window.birdsong.onSessionDraftCommands(({ id, commands }) => {
    setState((current) => current?.id === id ? { ...current, commands } : current);
  }), []);

  useEffect(() => {
    if (!agent || !cwd.trim()) return;
    const id = crypto.randomUUID();
    const initial = { id, agent, cwd, mcpKey, choices: null, commands: [] as SlashCommand[], updating: false };
    let active = true;
    let started = false;
    const finish = (result: Partial<DraftState>) => {
      if (!active) return;
      setState((current) => ({
        ...initial,
        ...(current?.id === id ? { commands: current.commands } : {}),
        ...result,
      }));
    };
    setState(initial);
    // Wait for folder edits and MCP toggles to settle before starting an agent process.
    const timer = setTimeout(() => {
      started = true;
      void window.birdsong.startSessionDraft(id, agent, cwd, mcpKey ? mcpKey.split("\n") : []).then(
        (choices) => finish(choices ? { choices } : { missingFolder: true }),
        (error) => finish({ error: errorMessage(error) }),
      );
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
      if (started) void window.birdsong.discardSessionDraft(id).catch(() => undefined);
    };
  }, [agent, cwd, mcpKey]);

  const select = async (category: ConfigMenuCategory, value: string) => {
    if (!draft?.choices || draft.updating) return;
    const update = (result: Partial<DraftState>) => {
      setState((current) => current?.id === draft.id ? { ...current, ...result } : current);
    };
    update({ updating: true, error: undefined });
    try {
      const choices = await window.birdsong.selectSessionDraftConfig(draft.id, category, value);
      update({ choices });
    } catch (error) {
      update({ error: errorMessage(error) });
    } finally {
      update({ updating: false });
    }
  };

  return {
    id: draft?.choices ? draft.id : undefined,
    options: draft?.choices?.options ?? [],
    supportsPlanning: draft?.choices?.supportsPlanning,
    supportsSteering: draft?.choices?.supportsSteering,
    commands: draft?.commands ?? [],
    loading: !!agent && !!cwd.trim() && !draft?.choices && !draft?.error && !draft?.missingFolder,
    updating: draft?.updating ?? false,
    missingFolder: draft?.missingFolder ?? false,
    error: draft?.error,
    select,
  };
}
