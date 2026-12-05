import { useState } from "react";
import { formatAgentError } from "../../../shared/formatAgentError";

export function PlanBuildButton({
  eventId,
  onBuild,
}: {
  eventId: string;
  onBuild?: (eventId: string) => Promise<void>;
}) {
  const [building, setBuilding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const build = async () => {
    if (!onBuild || building) return;
    setBuilding(true);
    setError(null);
    try {
      await onBuild(eventId);
    } catch (error) {
      setError(formatAgentError(error));
    } finally {
      setBuilding(false);
    }
  };

  return (
    <div className="plan-actions">
      <button type="button" className="btn primary" disabled={!onBuild || building} onClick={() => void build()}>
        Build
      </button>
      {error ? <span className="plan-error" role="alert">{error}</span> : null}
    </div>
  );
}
