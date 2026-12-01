import { useContext } from "react";
import { EventActionButton } from "../copy/EventActionButton";
import { LineIcon } from "../icons/LineIcon";
import { SubagentOpenContext } from "./SubagentOpenContext";
import "./subagents.css";

/** Opens a subagent row's own transcript in the right rail. */
export function OpenSubagentButton({ sessionId, subagentId }: { sessionId: string; subagentId: string }) {
  const openSubagent = useContext(SubagentOpenContext);
  return (
    <EventActionButton label="Open Subagent" onAction={() => openSubagent(sessionId, subagentId)}>
      <LineIcon>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M15 3v18" />
      </LineIcon>
    </EventActionButton>
  );
}
