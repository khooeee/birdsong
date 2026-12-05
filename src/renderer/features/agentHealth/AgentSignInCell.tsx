import type { AgentSignIn } from "../../../shared/agentSignIn";

const STATE_LABELS: Record<AgentSignIn["state"], string> = {
  signedIn: "Yes",
  signedOut: "No",
  unknown: "Unknown",
};

/** The Signed in column: the CLI's own answer, its account, and the command to sign in when needed. */
export function AgentSignInCell({ signIn, loginCommand }: { signIn: AgentSignIn; loginCommand: string }) {
  const { state, detail } = signIn;
  return (
    <td>
      <div className={`health-sign-in ${state}`}>{STATE_LABELS[state]}</div>
      {detail && <div className="health-dim">{detail}</div>}
      {state !== "signedIn" && (
        <div className="health-dim">
          Run <code>{loginCommand}</code> in a terminal to sign in.
        </div>
      )}
    </td>
  );
}
