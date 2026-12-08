import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import type { SessionMcpServer } from "../../../shared/sessionMcpServer";

type Props = {
  servers: SessionMcpServer[];
  off: readonly string[];
  disabled: boolean;
  onChange: (off: string[]) => void;
  onKeyDown: (event: ReactKeyboardEvent) => void;
};

/** A checkbox per MCP server; the new session leaves out the unchecked ones. */
export function NewSessionMcpServers({ servers, off, disabled, onChange, onKeyDown }: Props) {
  const toggle = (name: string, on: boolean) => {
    onChange(on ? off.filter((other) => other !== name) : [...off, name]);
  };

  return (
    <div className="new-session-mcp" role="group" aria-labelledby="new-session-mcp-label">
      <span id="new-session-mcp-label">MCP Servers</span>
      <div className="new-session-mcp-list">
        {servers.map(({ name, problem }) => (
          <label key={name} className={problem ? "modal-check unavailable" : "modal-check"} title={problem ?? undefined}>
            <input
              type="checkbox"
              checked={!problem && !off.includes(name)}
              disabled={disabled || !!problem}
              onChange={(e) => toggle(name, e.target.checked)}
              onKeyDown={onKeyDown}
            />
            {name}
          </label>
        ))}
      </div>
    </div>
  );
}
