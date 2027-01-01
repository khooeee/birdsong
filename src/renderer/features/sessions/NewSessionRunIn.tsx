import { ModalSelect } from "../modals/ModalSelect";

interface Props {
  sandbox: boolean;
  busy: boolean;
  onChange: (sandbox: boolean) => void;
}

export function NewSessionRunIn({ sandbox, busy, onChange }: Props) {
  return (
    <label>
      Run in
      <ModalSelect
        value={sandbox ? "sandbox" : "local"}
        disabled={busy}
        onChange={(e) => onChange(e.target.value === "sandbox")}
      >
        <option value="local">This Mac</option>
        <option value="sandbox">Agent 37 sandbox</option>
      </ModalSelect>
    </label>
  );
}
