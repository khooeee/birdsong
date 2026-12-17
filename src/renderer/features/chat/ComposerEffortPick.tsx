import { formatAgentError } from "../../../shared/formatAgentError";

interface Props {
  sessionId: string;
  label: string;
  onError: (message: string) => void;
}

/** Clickable effort label that opens the agent's effort choices as a native menu. */
export function ComposerEffortPick({ sessionId, label, onError }: Props) {
  const open = () => void window.birdsong.showEffortMenu(sessionId).catch((error: unknown) =>
    onError(`Could not change ${label}: ${formatAgentError(error)}`));
  return (
    <>
      {" · "}
      <button type="button" className="composer-meta-pick" onClick={open}>{label}</button>
    </>
  );
}
