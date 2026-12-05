import type { AgentSignIn } from "../../../shared/agentSignIn";

const STATE_LABELS: Record<AgentSignIn["state"], string> = {
  signedIn: "Signed in",
  signedOut: "Signed out",
  unknown: "Sign-in not checked",
};

/** Sign-in state from the CLI's own status command, with the terminal command to sign in when needed. */
export function AgentSignInLine({ signIn, loginCommand }: { signIn: AgentSignIn; loginCommand: string }) {
  const { state, detail } = signIn;
  return (
    <>
      <p className={`health-sign-in ${state}`}>
        {STATE_LABELS[state]}
        {detail && <span className="health-dim"> · {detail}</span>}
      </p>
      {state !== "signedIn" && (
        <p className="health-dim">
          To sign in, run <code>{loginCommand}</code> in a terminal.
        </p>
      )}
    </>
  );
}
