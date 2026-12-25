import { useEffect, useState } from "react";
import { formatBytes } from "../../../shared/formatBytes";
import { historyLimits } from "../../../shared/historyLimits";
import type { HistoryStatus } from "../../../shared/historyStatus";
import { ModalSelect } from "../modals/ModalSelect";
import { SettingsCard } from "./SettingsCard";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";

const ageLabels: Record<number, string> = { 0: "Never", 6: "6 months", 12: "1 year", 24: "2 years" };

function sessionCount(count: number): string {
  return `${count.toLocaleString()} ${count === 1 ? "session" : "sessions"}`;
}

function usageText({ bytes, sessions, oldestUsedAt }: HistoryStatus): string {
  const oldest = oldestUsedAt === null
    ? "" : ` · oldest last used ${new Date(oldestUsedAt).toLocaleDateString(undefined, { dateStyle: "long" })}`;
  return `${formatBytes(bytes)} · ${sessionCount(sessions)}${oldest}`;
}

/** How much space history takes, its limits, and what saving them would remove. */
export function HistorySettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  const { historyMaxGb, historyMaxMonths } = draft;
  const [status, setStatus] = useState<HistoryStatus | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    setFailed(false);
    window.birdsong.checkHistory({ historyMaxGb, historyMaxMonths }).then(
      (next) => current && setStatus(next),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
      // What the previous limits remove no longer applies.
      setStatus((last) => last && { ...last, removes: { sessions: 0, bytes: 0 }, staysOverLimit: false });
    };
  }, [historyMaxGb, historyMaxMonths]);

  return (
    <SettingsCard title="History">
      <div className="settings-note">
        {failed ? "Could not measure your history." : status ? usageText(status) : "Measuring your history…"}
      </div>
      <label>
        Maximum size
        <ModalSelect value={historyMaxGb} disabled={busy}
          onChange={(e) => onChange({ historyMaxGb: Number(e.target.value) })}>
          {historyLimits.sizesGb.map((gb) => <option key={gb} value={gb}>{gb ? `${gb} GB` : "No limit"}</option>)}
        </ModalSelect>
      </label>
      <label>
        Remove sessions unused for
        <ModalSelect value={historyMaxMonths} disabled={busy}
          onChange={(e) => onChange({ historyMaxMonths: Number(e.target.value) })}>
          {historyLimits.months.map((months) => <option key={months} value={months}>{ageLabels[months]}</option>)}
        </ModalSelect>
      </label>
      <div className="settings-note">
        Past either limit, the sessions you used longest ago move to the Trash. Sessions used in the last 30 days always
        stay, and so do Home and pinned, snoozed, unread, running or bookmarked sessions and ones with an unsent draft.
      </div>
      {!!status?.removes.sessions && (
        <div className="settings-warning" role="status">
          These limits move {sessionCount(status.removes.sessions)} ({formatBytes(status.removes.bytes)}) to the Trash.
        </div>
      )}
      {status?.staysOverLimit && (
        <div className="settings-note" role="status">
          History stays over the maximum size, because the sessions that always stay take more than that.
        </div>
      )}
    </SettingsCard>
  );
}
