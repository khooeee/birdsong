import { useLayoutEffect, useRef, useState } from "react";
import type { AgentKind } from "../../../shared/agentKind";
import { AGENT_LABELS } from "../../../shared/agentLabels";
import type { Session } from "../../../shared/session";
import { resumeElsewhere } from "./resumeElsewhere";
import { useAvailableAgents } from "./useAvailableAgents";

/** Continue with, and a flyout of the other installed agents in the saved order. */
export function ResumeElsewhereItem({
  session,
  onDismiss,
}: {
  session: Session;
  onDismiss: () => void;
}) {
  const available = useAvailableAgents();
  const agents = (available ?? []).filter((agent) => agent !== session.agent);
  const disabled = !session.cwd.trim() || agents.length === 0;
  const rowRef = useRef<HTMLDivElement>(null);
  const flyoutRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [alignLeft, setAlignLeft] = useState(false);
  const [alignUp, setAlignUp] = useState(false);

  const show = () => {
    if (!disabled) setOpen(true);
  };

  useLayoutEffect(() => {
    const row = rowRef.current?.getBoundingClientRect();
    const flyout = flyoutRef.current;
    if (!open || !row || !flyout) return;
    setAlignLeft(row.right + flyout.offsetWidth - 4 > window.innerWidth && row.left > flyout.offsetWidth);
    const height = flyout.offsetHeight;
    const downOverflows = row.top + height > window.innerHeight;
    const upOverflows = row.bottom - height < 0;
    setAlignUp(downOverflows && (!upOverflows || row.bottom - height < row.top + height - window.innerHeight));
  }, [open, agents.length]);

  const choose = (agent: AgentKind) => {
    resumeElsewhere(session, agent);
    onDismiss();
  };

  return (
    <div
      ref={rowRef}
      className="context-submenu"
      onMouseEnter={show}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        role="menuitem"
        className="context-item"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : show())}
      >
        Continue with
        <span className="settings-shortcut" aria-hidden="true">›</span>
      </button>
      {open && !disabled && (
        <div
          ref={flyoutRef}
          className={`context-flyout${alignLeft ? " align-left" : ""}${alignUp ? " align-up" : ""}`}
          role="menu"
        >
          {agents.map((agent) => (
            <button
              key={agent}
              type="button"
              role="menuitem"
              className="context-item"
              onClick={() => choose(agent)}
            >
              {AGENT_LABELS[agent]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
