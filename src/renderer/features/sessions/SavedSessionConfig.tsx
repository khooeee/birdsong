import { useEffect, useState } from "react";
import type { AgentKind } from "../../../shared/agentKind";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import { configChoices, type SessionConfigSelect } from "../../../shared/sessionConfigSelect";
import { NewSessionConfigSelect } from "./NewSessionConfigSelect";

interface Props {
  agent: AgentKind;
  modelValue?: string;
  effortValue?: string;
  disabled: boolean;
  onChange: (modelValue?: string, effortValue?: string) => void;
}

/**
 * Model and effort for sessions that a workflow step or cron starts later.
 * Keeps the saved values separate from the preview agent's current defaults.
 */
export function SavedSessionConfig({ agent, modelValue, effortValue, disabled, onChange }: Props) {
  const [model, setModel] = useState<SessionConfigSelect>();
  const [result, setResult] = useState<{ modelValue?: string; effort?: SessionConfigSelect; error?: string }>();
  const current = result?.modelValue === modelValue ? result : undefined;

  useEffect(() => {
    let active = true;
    void window.birdsong.workflowAgentConfig(agent, modelValue).then(
      ({ options }) => {
        if (!active) return;
        const model = options.find((option) => option.category === "model");
        setModel(model);
        if (modelValue && model?.currentValue !== modelValue) {
          setResult({ modelValue, error: "This model is no longer available. Choose another model or Agent default." });
          return;
        }
        setResult({ modelValue, effort: options.find((option) => option.category === "thought_level") });
      },
      (error) => { if (active) setResult({ modelValue, error: ipcErrorMessage(error) }); },
    );
    return () => { active = false; };
  }, [agent, modelValue]);

  const efforts = current?.effort ? configChoices(current.effort) : [];
  const unavailableEffort = current && effortValue && !efforts.some(({ value }) => value === effortValue);
  const error = current?.error ?? (unavailableEffort ? "Choose an available effort or Agent default." : undefined);
  return (
    <div className="new-session-config">
      <NewSessionConfigSelect kind="model" label="Model" config={model} override={modelValue ?? ""}
        loading={!model && !current} disabled={disabled} onChange={(value) => onChange(value || undefined)} />
      <NewSessionConfigSelect kind="effort" label="Effort" config={current?.effort} override={effortValue ?? ""}
        loading={!current} disabled={disabled} onChange={(value) => onChange(modelValue, value || undefined)} />
      {error && <div className="new-session-config-error" role="status">{error}</div>}
    </div>
  );
}
