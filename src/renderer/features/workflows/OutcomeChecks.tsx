import { useId } from "react";
import { CheckField } from "../modals/CheckField";

/** A checkbox per outcome some steps can end as; a group matches any checked one. */
export function OutcomeChecks({ label, value, options, disabled, onChange }: {
  label: string;
  value: readonly string[];
  options: readonly string[];
  disabled: boolean;
  onChange: (outcomes: string[]) => void;
}) {
  const id = useId();
  // Still checked, but no step gives it anymore. Unchecking removes it.
  const missing = value.filter((outcome) => !options.includes(outcome));
  const all = [...options, ...missing];
  const toggle = (outcome: string, on: boolean) => onChange(on
    ? all.filter((other) => other === outcome || value.includes(other))
    : value.filter((other) => other !== outcome));

  return (
    <div className="workflow-outcome-checks" role="group" aria-labelledby={id}>
      <span id={id}>{label}</span>
      {all.map((outcome) => {
        const unavailable = missing.includes(outcome);
        return (
          <CheckField key={outcome} unavailable={unavailable} checked={value.includes(outcome)} disabled={disabled}
            aria-invalid={unavailable || undefined} onChange={(on) => toggle(outcome, on)}>
            {unavailable ? `${outcome} (unavailable)` : outcome}
          </CheckField>
        );
      })}
      {!all.length && <span className="crons-hint">No outcomes yet</span>}
    </div>
  );
}
