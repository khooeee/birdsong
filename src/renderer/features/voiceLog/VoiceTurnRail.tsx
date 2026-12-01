import { useMemo, type RefObject } from "react";
import { RightRailLayout } from "../chat/RightRailLayout";
import { useShowRightRail } from "../chat/useShowRightRail";
import { groupVoiceTurns } from "./groupVoiceTurns";
import { useVoiceLog } from "./useVoiceLog";
import { VoiceLogRow } from "./VoiceLogRow";
import { voiceTurnDetails } from "./voiceTurnDetails";
import "../chat/transcript.css";
import "./voiceLog.css";

/** Keeps the Voice Log rail's width apart from the session tabs' rails. */
const RAIL_ID = "voice-log";

/** Right rail for the Voice Log: one voice turn in full, with its tool calls, searches, notices and token usage. */
export function VoiceTurnRail({ turnId, scrollRef }: { turnId: string; scrollRef: RefObject<HTMLDivElement | null> }) {
  const entries = useVoiceLog();
  const turn = useMemo(() => (entries ? groupVoiceTurns(entries).turns.get(turnId) : undefined), [entries, turnId]);
  useShowRightRail(RAIL_ID);

  return (
    <RightRailLayout
      label="Turn Details"
      scrollRef={scrollRef}
      onClose={voiceTurnDetails.close}
    >
      <div className="transcript">
        {!entries && <div className="empty">Loading…</div>}
        {entries && !turn && <div className="empty">This turn is no longer in the log.</div>}
        {turn?.map((entry, index) => (
          // A turn only grows at the end, so the index is a stable key.
          <VoiceLogRow key={index} entry={entry} newDay={false} />
        ))}
      </div>
    </RightRailLayout>
  );
}
