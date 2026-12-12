import { ModalSelect } from "../modals/ModalSelect";

/** Keep a cron's saved name visible if the workflow was renamed or deleted. */
export function WorkflowSelect({ names, value, disabled, onChange }: {
  names: string[];
  value: string;
  disabled: boolean;
  onChange: (name: string) => void;
}) {
  if (!names.length && !value) return null;
  const selected = names.find((name) => name.toLowerCase() === value.trim().toLowerCase());
  return (
    <label>
      Workflow
      <ModalSelect value={selected ?? value} disabled={disabled} onChange={(event) => onChange(event.target.value)}>
        <option value="">None</option>
        {value && !selected && <option value={value} disabled>{value} (unavailable)</option>}
        {names.map((name) => <option key={name} value={name}>{name}</option>)}
      </ModalSelect>
    </label>
  );
}
