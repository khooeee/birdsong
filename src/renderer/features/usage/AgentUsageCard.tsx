import type { AgentUsage } from "../../../shared/agentUsage";
import { formatSignIn } from "./formatSignIn";
import { UsageMeterRow } from "./UsageMeterRow";
import { UsageResetCredits } from "./UsageResetCredits";

/** One agent in the Usage window: its login, limits, reset credits, notes and errors, or a link to its usage page. */
export function AgentUsageCard({ name, usage, now, resetBusy, onUseReset }: {
  name: string;
  usage: AgentUsage | undefined;
  now: number;
  resetBusy: boolean;
  onUseReset: (creditId: string) => void;
}) {
  const login = formatSignIn(usage?.signIn, now);
  return (
    <li className="usage-agent">
      <div className="usage-agent-header">
        <h3>{name}</h3>
        {usage?.plan && <span className="usage-plan">{usage.plan}</span>}
      </div>
      {!usage ? <p className="usage-dim">Reading…</p> : (
        <>
          {login && <p className={`usage-login ${login.tone}`}>{login.text}</p>}
          {usage.error && <p className="usage-error" role="alert">{usage.error}</p>}
          {usage.meters.length > 0 && (
            <div className="usage-meters">
              {usage.meters.map((meter) => <UsageMeterRow key={meter.label} meter={meter} now={now} />)}
            </div>
          )}
          {usage.resetCredits?.length ? (
            <UsageResetCredits credits={usage.resetCredits} busy={resetBusy} onUse={onUseReset} />
          ) : null}
          {usage.notes.map((note) => <p key={note} className="usage-dim">{note}</p>)}
          {usage.page && (
            <>
              <p>
                <a href={usage.page.url} target="_blank" rel="noopener noreferrer">
                  {usage.page.label ?? usage.page.url.replace(/^https?:\/\//, "")}
                </a>
              </p>
              {usage.page.hint && <p className="usage-dim">{usage.page.hint}</p>}
            </>
          )}
        </>
      )}
    </li>
  );
}
