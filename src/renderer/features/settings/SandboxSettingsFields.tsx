import { useEffect, useState } from "react";
import type { Agent37Keys } from "../../../shared/agent37Keys";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";

const labels = {
  api: "Agent 37 API key",
  claude: "Claude Code token",
  github: "GitHub token (optional)",
};
const mask = "•".repeat(16);

/** Keys for Agent 37 sandbox sessions. Saved values are never read back, only whether each is set. */
export function SandboxSettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    void window.birdsong.getSandboxKeyInfo().then(
      (sandboxKeyInfo) => onChange({ sandboxKeyInfo }),
      () => setFailed(true),
    );
  }, [onChange]);
  const edits = draft.sandboxKeys;
  const info = draft.sandboxKeyInfo;
  return (
    <>
      <div className="settings-note">
        Create a Claude token with <code>claude setup-token</code>. Each new Agent 37 sandbox receives the
        Claude token and any saved GitHub token. Limit GitHub access to trusted repositories. The Agent 37 key stays here.
      </div>
      {(Object.keys(labels) as (keyof Agent37Keys)[]).map((key) => {
        const saved = info?.[key] ? mask : "";
        const change = (value: string) => {
          const next = { ...edits };
          if (value === saved) delete next[key];
          else next[key] = value.replace(/•/g, "");
          onChange({ sandboxKeys: Object.keys(next).length ? next : undefined });
        };
        return (
          <div className="settings-field" key={key}>
            <label>
              {labels[key]}
              <input type="password" spellCheck={false} autoComplete="off" disabled={busy || !info}
                value={edits?.[key] ?? saved}
                onFocus={(event) => edits?.[key] === undefined && event.target.select()}
                onChange={(event) => change(event.target.value)} />
            </label>
          </div>
        );
      })}
      {failed && <div className="settings-warning">Couldn’t read sandbox key status.</div>}
      <div className="settings-note">
        Without a GitHub token you can clone public repos. To push and open pull requests, grant access to
        contents and pull requests. Clearing a field stops using that key here. Existing sandboxes keep their tokens.
      </div>
    </>
  );
}
