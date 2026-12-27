import { listenForMenuDismiss } from "../shortcuts/listenForMenuDismiss";
import { listenForWindowEvents } from "../shortcuts/listenForWindowEvents";
import { sendWindowEvent } from "../shortcuts/sendWindowEvent";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toggleDetailsVisible } from "./details";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { dialogOpen } from "../shortcuts/dialogOpen";
import { MeatballIcon } from "./MeatballIcon";
import { FindHistoryIcon } from "./FindHistoryIcon";
import { AgentHealthIcon } from "./AgentHealthIcon";
import { GearIcon } from "./GearIcon";
import { ZenModeIcon } from "./ZenModeIcon";
import { AgentHealthModal } from "../agentHealth/AgentHealthModal";
import { ComputersMenuItems } from "../computers/ComputersMenuItems";
import { ConnectionsDialog } from "../computers/ConnectionsDialog";
import { UsageIcon } from "../usage/UsageIcon";
import { UsageModal } from "../usage/UsageModal";
import { LazySettingsModal } from "./LazySettingsModal";
import { WakeSnoozeMenuItem } from "../sessions/WakeSnoozeMenuItem";
import "./menus.css";
import "./settingsShortcuts.css";

/** The rail's meatball (More) menu, including group wake actions when available. */
export function SettingsMenu({ groups }: { groups: readonly string[] }) {
  const hint = useKeybindingHints();
  const zen = hint("zenMode");
  const settings = hint("openSettings");
  const findHistory = hint("findHistory");
  const usage = hint("openUsage");
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<string>();
  const [healthOpen, setHealthOpen] = useState(false);
  const [usageOpen, setUsageOpen] = useState(false);
  const [connectionsOpen, setConnectionsOpen] = useState(false);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const focusMore = () => rootRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
  const closeThen = (action: () => Promise<void>) => () => {
    setOpen(false);
    void action();
  };

  useEffect(() => {
    const openSettings = (section?: string) => {
      if (dialogOpen()) return;
      setOpen(false);
      setSettingsSection(section);
      setSettingsOpen(true);
    };
    const openHealth = () => {
      if (dialogOpen()) return;
      setOpen(false);
      setHealthOpen(true);
    };
    const openUsage = () => {
      setOpen(false);
      setUsageOpen(true);
    };
    const openConnections = () => {
      setOpen(false);
      setConnectionsOpen(true);
    };
    return listenForWindowEvents({
      "birdsong:connect-computer": openConnections,
      "birdsong:open-settings": openSettings,
      "birdsong:open-agent-health": openHealth,
      "birdsong:open-usage": openUsage,
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = rootRef.current?.getBoundingClientRect();
      if (!rect) return;
      setPos({ left: rect.right + 8, top: rect.top });
    };
    place();
    window.addEventListener("resize", place);
    const stopListening = listenForMenuDismiss([rootRef, menuRef], () => setOpen(false));
    return () => {
      window.removeEventListener("resize", place);
      stopListening();
    };
  }, [open]);

  return (
    <div className="rail-settings" ref={rootRef}>
      {open &&
        createPortal(
          <div
            ref={menuRef}
            className="settings-menu"
            role="menu"
            style={{ left: pos.left, top: pos.top }}
          >
            <WakeSnoozeMenuItem groups={groups} onWake={() => {
              focusMore();
              setOpen(false);
            }} />
            <button
              type="button"
              role="menuitem"
              className="settings-item"
              aria-keyshortcuts={findHistory.keys}
              onClick={closeThen(async () => {
                sendWindowEvent("birdsong:find-sessions");
              })}
            >
              <FindHistoryIcon />
              Find in History
              {findHistory.shortcut && <kbd className="settings-shortcut">{findHistory.shortcut}</kbd>}
            </button>
            <button
              type="button"
              role="menuitem"
              className="settings-item"
              aria-keyshortcuts={usage.keys}
              onClick={closeThen(async () => {
                focusMore();
                setUsageOpen(true);
              })}
            >
              <UsageIcon />
              Usage
              {usage.shortcut && <kbd className="settings-shortcut">{usage.shortcut}</kbd>}
            </button>
            <div className="context-separator" role="separator" />
            <ComputersMenuItems onConnect={() => setConnectionsOpen(true)} onDismiss={() => {
              focusMore();
              setOpen(false);
            }} />
            <div className="context-separator" role="separator" />
            <button
              type="button"
              role="menuitem"
              className="settings-item"
              onClick={closeThen(async () => setHealthOpen(true))}
            >
              <AgentHealthIcon />
              Agent Health
            </button>
            <button
              type="button"
              role="menuitem"
              className="settings-item"
              aria-keyshortcuts={settings.keys}
              onClick={closeThen(async () => {
                focusMore();
                setSettingsSection(undefined);
                setSettingsOpen(true);
              })}
            >
              <GearIcon size={16} />
              Settings
              {settings.shortcut && <kbd className="settings-shortcut">{settings.shortcut}</kbd>}
            </button>
            <button
              type="button"
              role="menuitem"
              className="settings-item"
              aria-keyshortcuts={zen.keys}
              onClick={() => toggleDetailsVisible()}
            >
              <ZenModeIcon />
              Toggle Zen Mode
              {zen.shortcut && <kbd className="settings-shortcut">{zen.shortcut}</kbd>}
            </button>
          </div>,
          document.body,
        )}
      {settingsOpen &&
        createPortal(
          <LazySettingsModal
            initialSection={settingsSection}
            onClose={() => {
              setSettingsOpen(false);
              setSettingsSection(undefined);
            }}
          />,
          document.body,
        )}
      {healthOpen && createPortal(<AgentHealthModal onClose={() => setHealthOpen(false)} />, document.body)}
      {connectionsOpen && createPortal(<ConnectionsDialog onClose={() => setConnectionsOpen(false)} />, document.body)}
      {usageOpen && createPortal(<UsageModal onClose={() => setUsageOpen(false)} />, document.body)}
      <button
        type="button"
        className={`rail-session ${open ? "active" : ""}`}
        data-tooltip="More"
        data-tooltip-align="center"
        aria-label="More"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          if (open) {
            setOpen(false);
            return;
          }
          const rect = rootRef.current?.getBoundingClientRect();
          if (rect) {
            setPos({ left: rect.right + 8, top: rect.top });
          }
          setOpen(true);
        }}
      >
        <MeatballIcon />
      </button>
    </div>
  );
}
