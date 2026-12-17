import { configChoices, type SessionConfigSelect } from "../../../shared/sessionConfigSelect";
import { ModalSelect } from "../modals/ModalSelect";
import { modelRows } from "../modelPicker/modelRows";
import { ModelSelect } from "../modelPicker/ModelSelect";

interface Props {
  label: string;
  /** Open Birdsong's model list with its filter box instead of a native dropdown. */
  filterable?: boolean;
  config: SessionConfigSelect | undefined;
  /** A saved workflow override, with "" meaning the agent's default at run time. */
  override?: string;
  loading: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
}

export function NewSessionConfigSelect({ label, filterable, config, override, loading, disabled, onChange }: Props) {
  const choices = config?.options ?? [];
  const current = override ?? config?.currentValue ?? "";
  const currentChoice = config && configChoices(config).find((choice) => choice.value === current);
  const missingName = current || (loading ? "Loading…" : "Agent default");
  const canReset = !!override;
  const locked = disabled || (!choices.length && !canReset);
  if (filterable) {
    const rows = config ? modelRows(config) : [];
    return (
      <ModelSelect label={label} value={current} valueName={currentChoice?.name ?? missingName} disabled={locked}
        rows={canReset ? [{ value: "", name: "Agent default" }, ...rows] : rows} onChange={onChange} />
    );
  }
  return (
    <label>
      {label}
      <ModalSelect value={current} disabled={locked}
        onChange={(event) => onChange(event.target.value)}>
        {canReset && <option value="">Agent default</option>}
        {!currentChoice && <option value={current}>{missingName}</option>}
        {choices.map((entry) =>
          "group" in entry ? (
            <optgroup key={entry.group} label={entry.name}>
              {entry.options.map((option) => (
                <option key={option.value} value={option.value}>{option.name}</option>
              ))}
            </optgroup>
          ) : <option key={entry.value} value={entry.value}>{entry.name}</option>,
        )}
      </ModalSelect>
    </label>
  );
}
