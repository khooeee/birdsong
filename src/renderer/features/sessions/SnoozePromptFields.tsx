import type { SnoozePrompts } from "../../../shared/snoozePrompts";

/** The optional prompts sent when a snooze ends: one per result while waiting for checks, otherwise one. */
export function SnoozePromptFields({ checks, prompts, onChange, disabled }: {
  checks: boolean;
  prompts: SnoozePrompts;
  onChange: (prompts: SnoozePrompts) => void;
  disabled: boolean;
}) {
  const field = (key: keyof SnoozePrompts, label: string) => (
    <label key={key}>
      {label}
      <textarea rows={3} placeholder="Optional" value={prompts[key] ?? ""} disabled={disabled}
        onChange={(event) => onChange({ ...prompts, [key]: event.target.value })} />
    </label>
  );
  return checks
    ? <>{field("ifPassed", "Prompt if passed")}{field("ifFailed", "Prompt if failed")}</>
    : field("prompt", "Prompt");
}
