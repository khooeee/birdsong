import { ModalSelect } from "../modals/ModalSelect";

/** Picks one of the outcomes some steps can end as. */
export function OutcomeSelect({ label, value, options, disabled, onChange }: {
  label: string;
  value: string;
  options: string[];
  disabled: boolean;
  onChange: (outcome: string) => void;
}) {
  const missing = !!value && !options.includes(value);
  return (
    <label>
      {label}
      <ModalSelect required value={value} disabled={disabled || !options.length} aria-invalid={missing}
        onChange={(event) => onChange(event.target.value)}>
        <option value="" disabled>{options.length ? "Choose an outcome" : "No outcomes yet"}</option>
        {missing && <option disabled value={value}>{value} (unavailable)</option>}
        {options.map((outcome) => <option key={outcome} value={outcome}>{outcome}</option>)}
      </ModalSelect>
    </label>
  );
}
