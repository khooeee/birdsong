import type { Session } from "../../../shared/session";
import type { TranscriptTurn } from "../../../shared/transcript";
import { isSandboxStarting } from "../sessions/isSandboxStarting";
import { ThinkingIndicator } from "./ThinkingIndicator";

/** Under a sandbox session's messages: the step it is at while it starts, or Try Again when Claude couldn't start. */
export function SandboxStart({ session, turns }: { session: Session; turns: TranscriptTurn[] }) {
  const { sandbox } = session;
  if (!sandbox || sandbox.deleted || session.status === "running") return null;
  if (isSandboxStarting(session)) {
    const steps = { creating: "Creating sandbox", installing: "Installing Claude", cloning: `Cloning ${sandbox.repo}` };
    return <ThinkingIndicator label={sandbox.setup ? steps[sandbox.setup] : "Starting Claude"} />;
  }
  if (session.agentSessionId && turns.at(-1)?.user?.unsent === undefined) return null;
  return (
    <button type="button" className="btn sandbox-retry"
      onClick={() => void window.birdsong.retrySandbox(session.id).catch(console.error)}>
      Try Again
    </button>
  );
}
