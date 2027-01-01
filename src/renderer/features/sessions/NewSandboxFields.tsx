import { useEffect, useState, type KeyboardEvent } from "react";
import { sandboxRepository } from "../../../shared/sandboxRepository";

interface Props {
  repo: string;
  busy: boolean;
  onChange: (value: string) => void;
  onKeyDown: (event: KeyboardEvent) => void;
}

export function NewSandboxFields({ repo, busy, onChange, onKeyDown }: Props) {
  const [info, setInfo] = useState<Awaited<ReturnType<typeof window.birdsong.getSandboxKeyInfo>>>();
  useEffect(() => {
    void window.birdsong.getSandboxKeyInfo().then(setInfo).catch(() => undefined);
  }, []);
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
      {info && (!info.api || !info.claude) ? (
        <div className="new-session-config-error">Add your Agent 37 key and Claude token in Settings → Sandbox.</div>
      ) : (
        <div className="settings-note">
          Claude Code starts from GitHub’s default branch in a new Linux sandbox billed to Agent 37.
          {" "}{info?.github ? "The sandbox receives your saved GitHub token." : "A GitHub token is needed to push changes."}
          {" "}Keep this computer awake during work. Closing the session deletes the sandbox.
        </div>
      )}
    </>
  );
}
