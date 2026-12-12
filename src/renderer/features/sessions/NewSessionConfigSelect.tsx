import { configChoices, type SessionConfigSelect } from "../../../shared/sessionConfigSelect";
import { ModalSelect } from "../modals/ModalSelect";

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
  const includesCurrent = config && configChoices(config).some((choice) => choice.value === current);
  const canReset = !!override;
  return (
    <label>
      {label}
      <ModalSelect value={current} disabled={disabled || (!choices.length && !canReset)}
        onChange={(event) => onChange(event.target.value)}>
        {canReset && <option value="">Agent default</option>}
        {!includesCurrent && <option value={current}>{current || (loading ? "Loading…" : "Agent default")}</option>}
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
