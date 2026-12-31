import { useEffect, useState } from "react";
import type { AgentKind } from "../../../shared/agentKind";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import { configChoices, type SessionConfigSelect } from "../../../shared/sessionConfigSelect";
import { NewSessionConfigSelect } from "./NewSessionConfigSelect";

interface Props {
  agent: AgentKind;
  modelValue?: string;
  effortValue?: string;
  speedValue?: string;
  disabled: boolean;
  onChange: (choices: Pick<Props, "modelValue" | "effortValue" | "speedValue">) => void;
}

/**
 * Model, effort and speed for sessions that a workflow step or cron starts later.
 * Keeps the saved values separate from the preview agent's current defaults.
 */
export function SavedSessionConfig({ agent, modelValue, effortValue, speedValue, disabled, onChange }: Props) {
  const [model, setModel] = useState<SessionConfigSelect>();
  const [result, setResult] = useState<{ modelValue?: string; effort?: SessionConfigSelect; speed?: SessionConfigSelect; error?: string }>();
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
        setResult({
          modelValue,
          effort: options.find((option) => option.category === "thought_level"),
          speed: options.find((option) => option.category === "speed"),
        });
      },
      (error) => { if (active) setResult({ modelValue, error: ipcErrorMessage(error) }); },
    );
    return () => { active = false; };
  }, [agent, modelValue]);

  const efforts = current?.effort ? configChoices(current.effort) : [];
  const unavailableEffort = current && effortValue && !efforts.some(({ value }) => value === effortValue);
  const error = current?.error ?? (unavailableEffort ? "Choose an available effort or Agent default." : undefined);
  const unavailableSpeed = current && !error && speedValue &&
    !(current.speed && configChoices(current.speed).some(({ value }) => value === speedValue));
  return (
    <div className="new-session-config">
      <NewSessionConfigSelect kind="model" label="Model" config={model} override={modelValue ?? ""}
        loading={!model && !current} disabled={disabled} onChange={(value) => onChange({ modelValue: value || undefined, effortValue: undefined, speedValue: undefined })} />
      <NewSessionConfigSelect kind="effort" label="Effort" config={current?.effort} override={effortValue ?? ""}
        loading={!current} disabled={disabled} onChange={(value) => onChange({ modelValue, effortValue: value || undefined, speedValue })} />
      {(current?.speed || speedValue) && (
        <NewSessionConfigSelect kind="speed" label="Speed" config={current?.speed} override={speedValue ?? ""}
          loading={!current} disabled={disabled}
          onChange={(value) => onChange({ modelValue, effortValue, speedValue: value || undefined })} />
      )}
      {error && <div className="new-session-config-error" role="status">{error}</div>}
      {unavailableSpeed && (
        <div className="new-session-config-note" role="status">This model doesn't offer the saved speed, so runs ignore it.</div>
      )}
    </div>
  );
}
