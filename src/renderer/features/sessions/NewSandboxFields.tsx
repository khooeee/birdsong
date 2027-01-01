import type { KeyboardEvent } from "react";
import { sandboxProviderLabel, type SandboxProvider } from "../../../shared/sandboxProvider";
import { sandboxRepository } from "../../../shared/sandboxRepository";
import type { useSandboxKeyInfo } from "./useSandboxKeyInfo";

interface Props {
  provider: SandboxProvider;
  repo: string;
  keys: ReturnType<typeof useSandboxKeyInfo>;
  busy: boolean;
  onChange: (value: string) => void;
  onKeyDown: (event: KeyboardEvent) => void;
}

export function NewSandboxFields({ provider, repo, keys, busy, onChange, onKeyDown }: Props) {
  const label = sandboxProviderLabel(provider);
  return (
    <>
      <label>
        GitHub repository
        <input type="text" placeholder="owner/repo" value={repo} disabled={busy}
          spellCheck={false} autoComplete="off" onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown} />
      </label>
      {repo && !sandboxRepository(repo) && (
        <div className="new-session-config-error">Enter owner/repo or a GitHub repository URL.</div>
      )}
      {keys.missing ? (
        <div className="new-session-config-error">Add your {label} API key and Claude token in Settings → Sandbox.</div>
      ) : (
        <div className="settings-note">
          Claude Code starts from GitHub’s default branch in a new Linux sandbox billed to {label}.
          {" "}{keys.info?.github ? "The sandbox receives your saved GitHub token." : "A GitHub token is needed to push changes."}
          {" "}Keep this computer awake during work. Closing the session deletes the sandbox.
        </div>
      )}
    </>
  );
}
