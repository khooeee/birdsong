import { useLayoutEffect, useRef, useState } from "react";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import { BellIcon } from "../icons/BellIcon";

/** A direct action for one group, or a flyout that lets the user pick which group to wake. */
export function WakeSnoozeMenuItem({ groups, onWake }: { groups: readonly string[]; onWake: () => void }) {
  const [open, setOpen] = useState(false);
  const [alignLeft, setAlignLeft] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const flyout = useRef<HTMLDivElement>(null);
  const focusOnOpen = useRef(false);

  useLayoutEffect(() => {
    if (!open || !flyout.current || !trigger.current) return;
    setAlignLeft(trigger.current.getBoundingClientRect().right + flyout.current.offsetWidth - 4 > window.innerWidth);
    if (focusOnOpen.current) {
      flyout.current.querySelector("button")?.focus();
      focusOnOpen.current = false;
    }
  }, [open, groups]);

  const openAndFocus = () => {
    if (open) flyout.current?.querySelector("button")?.focus();
    else {
      focusOnOpen.current = true;
      setOpen(true);
    }
  };

  const wake = (group: string) => {
    onWake();
    void window.birdsong.wakeSnoozeGroup(group).catch((error) => window.alert(ipcErrorMessage(error)));
  };
  if (!groups.length) return null;
  if (groups.length === 1) {
    return (
      <button type="button" role="menuitem" className="settings-item" onClick={() => wake(groups[0]!)}>
        <BellIcon />
        Wake snoozed group
      </button>
    );
  }
  return (
    <div className="context-submenu" onMouseEnter={() => setOpen(true)} onMouseLeave={() => {
      if (!flyout.current?.contains(document.activeElement)) setOpen(false);
    }} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button ref={trigger} type="button" role="menuitem" className="settings-item"
        aria-haspopup="menu" aria-expanded={open} onClick={openAndFocus}
        onKeyDown={(event) => {
          if (event.key !== "ArrowRight") return;
          event.preventDefault();
          openAndFocus();
        }}>
        <BellIcon />
        Wake snoozed groups
        <span className="settings-shortcut" aria-hidden="true">›</span>
      </button>
      {open && (
        <div ref={flyout} className={`context-flyout wake-snooze-flyout${alignLeft ? " align-left" : ""}`}
          role="menu" aria-label="Wake snoozed groups" onKeyDown={(event) => {
            if (event.key !== "Escape" && event.key !== "ArrowLeft") return;
            event.preventDefault();
            event.stopPropagation();
            trigger.current?.focus();
            setOpen(false);
          }}>
          {groups.map((group) => (
            <button key={group} type="button" role="menuitem" className="context-item" onClick={() => wake(group)}>
              {group}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
