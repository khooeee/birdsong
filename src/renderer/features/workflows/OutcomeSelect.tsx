import { ModalSelect } from "../modals/ModalSelect";

/** Picks one of the outcomes some steps can end as. */
export function OutcomeSelect({ label, value, options, hint, disabled, onChange }: {
  label: string;
  value: string;
  options: string[];
  /** Shown when there is nothing to pick. */
  hint: string;
  disabled: boolean;
  onChange: (outcome: string) => void;
}) {
  // Keep showing a choice its step no longer offers; saving explains it.
  const shown = value && !options.includes(value) ? [value, ...options] : options;
  return (
    <label>
      {label}
      <ModalSelect required value={value} disabled={disabled || !shown.length} onChange={(event) => onChange(event.target.value)}>
        <option value="" disabled>{shown.length ? "Choose an outcome" : hint}</option>
        {shown.map((outcome) => <option key={outcome} value={outcome}>{outcome}</option>)}
      </ModalSelect>
    </label>
  );
}
