import { configChoices, type SessionConfigSelect } from "../../../shared/sessionConfigSelect";
import type { ChoiceKind } from "../choicePicker/choiceKind";
import { choiceRows } from "../choicePicker/choiceRows";
import { ChoiceSelect } from "../choicePicker/ChoiceSelect";

interface Props {
  kind: ChoiceKind;
  label: string;
  config: SessionConfigSelect | undefined;
  /** A saved workflow step or cron override, with "" meaning the agent's default at run time. */
  override?: string;
  loading: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
}

export function NewSessionConfigSelect({ kind, label, config, override, loading, disabled, onChange }: Props) {
  const choices = config?.options ?? [];
  const current = override ?? config?.currentValue ?? "";
  const currentChoice = config && configChoices(config).find((choice) => choice.value === current);
  const missingName = current || (loading ? "Loading…" : "Agent default");
  const canReset = !!override;
  const locked = disabled || (!choices.length && !canReset);
  const rows = config ? choiceRows(config) : [];
  return (
    <ChoiceSelect kind={kind} label={label} value={current} valueName={currentChoice?.name ?? missingName}
      disabled={locked} rows={canReset ? [{ value: "", name: "Agent default" }, ...rows] : rows} onChange={onChange} />
  );
}
