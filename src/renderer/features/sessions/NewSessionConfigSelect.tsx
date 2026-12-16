import { hasLongChoiceList } from "../../../shared/hasLongChoiceList";
import { configChoices, type SessionConfigSelect } from "../../../shared/sessionConfigSelect";
import { ModalSelect } from "../modals/ModalSelect";
import { modelRows } from "../modelPicker/modelRows";
import { ModelSelect } from "../modelPicker/ModelSelect";

interface Props {
  label: string;
  config: SessionConfigSelect | undefined;
  /** A saved workflow override, with "" meaning the agent's default at run time. */
  override?: string;
  loading: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
}

export function NewSessionConfigSelect({ label, config, override, loading, disabled, onChange }: Props) {
  const choices = config?.options ?? [];
  const current = override ?? config?.currentValue ?? "";
  const currentChoice = config && configChoices(config).find((choice) => choice.value === current);
  const missingName = current || (loading ? "Loading…" : "Agent default");
  const canReset = !!override;
  if (config && hasLongChoiceList(config)) {
    const rows = modelRows(config);
    return (
      <ModelSelect label={label} value={current} valueName={currentChoice?.name ?? missingName} disabled={disabled}
        rows={canReset ? [{ value: "", name: "Agent default" }, ...rows] : rows} onChange={onChange} />
    );
  }
  return (
    <label>
      {label}
      <ModalSelect value={current} disabled={disabled || (!choices.length && !canReset)}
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
