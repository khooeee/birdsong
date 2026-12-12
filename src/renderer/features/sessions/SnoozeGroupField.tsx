import { ModalSelect } from "../modals/ModalSelect";

export function SnoozeGroupField({ group, groups, disabled, onChange }: {
  group: string;
  groups: readonly string[];
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="snooze-group-field">
      <label>
        Group Name
        <input value={group} disabled={disabled} required onChange={(event) => onChange(event.target.value)} />
      </label>
      {groups.length > 0 && (
        <ModalSelect aria-label="Existing groups" value="" disabled={disabled}
          onChange={(event) => onChange(event.target.value)}>
          <option value="" disabled>Choose existing…</option>
          {groups.map((name) => <option key={name} value={name}>{name}</option>)}
        </ModalSelect>
      )}
    </div>
  );
}
