import type { UsageResetCredit } from "../../../shared/usageResetCredit";
import { formatCreditExpiry } from "./formatCreditExpiry";

/** Earned resets the account can spend now. Each button asks before it spends one. */
export function UsageResetCredits({ credits, busy, onUse }: {
  credits: UsageResetCredit[];
  busy: boolean;
  onUse: (creditId: string) => void;
}) {
  return (
    <div className="usage-resets">
      <h4>Usage limit resets</h4>
      {credits.map((credit) => (
        <div key={credit.id} className="usage-reset">
          <div className="usage-reset-text">
            <span>{credit.title}</span>
            <span className="usage-dim">{formatCreditExpiry(credit.expiresAt)}</span>
          </div>
          <button type="button" className="btn" disabled={busy}
            onClick={() => {
              if (window.confirm(`Use "${credit.title}" now? It restores your usage limits and can't be undone.`)) onUse(credit.id);
            }}>
            Use reset
          </button>
        </div>
      ))}
    </div>
  );
}
