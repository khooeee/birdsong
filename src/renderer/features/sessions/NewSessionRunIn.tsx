import type { SandboxProvider } from "../../../shared/sandboxProvider";
import { ModalSelect } from "../modals/ModalSelect";

interface Props {
  provider: SandboxProvider | null;
  busy: boolean;
  onChange: (provider: SandboxProvider | null) => void;
}

export function NewSessionRunIn({ provider, busy, onChange }: Props) {
  return (
    <label>
      Run in
      <ModalSelect
        value={provider ?? "local"}
        disabled={busy}
        onChange={(e) => {
          const value = e.target.value;
          onChange(value === "agent37" || value === "daytona" ? value : null);
        }}
      >
        <option value="local">This Mac</option>
        <option value="agent37">Agent 37 sandbox</option>
        <option value="daytona">Daytona sandbox</option>
      </ModalSelect>
    </label>
  );
}
