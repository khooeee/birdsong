import { isBareEscape } from "../shortcuts/isBareEscape";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toggleDetailsVisible } from "./details";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { dialogOpen } from "../shortcuts/dialogOpen";
import { MeatballIcon } from "./MeatballIcon";
import { FindHistoryIcon } from "./FindHistoryIcon";
import { AgentHealthIcon } from "./AgentHealthIcon";
import { CalendarIcon } from "./CalendarIcon";
import { GearIcon } from "./GearIcon";
import { ZenModeIcon } from "./ZenModeIcon";
import { OPEN_SETTINGS_EVENT } from "./openSettingsEvent";
import { AgentHealthModal } from "../agentHealth/AgentHealthModal";
import { CronsModal } from "../crons/CronsModal";
import { UsageIcon } from "../usage/UsageIcon";
import { UsageModal } from "../usage/UsageModal";
import { OPEN_AGENT_HEALTH_EVENT } from "../agentHealth/openAgentHealthEvent";
import { SettingsModal } from "./SettingsModal";
import "./menus.css";
import "./settingsShortcuts.css";

/** The rail's meatball (More) menu, as on iOS and Daylight: Find in History and Usage, then Agent Health, Crons and app settings, each with a leading icon. */
export function SettingsMenu() {
  const hint = useKeybindingHints();
  const zen = hint("zenMode");
  const settings = hint("openSettings");
  const findHistory = hint("findHistory");
  const usage = hint("openUsage");
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<string>();
  const [healthOpen, setHealthOpen] = useState(false);
  const [cronsOpen, setCronsOpen] = useState(false);
  const [usageOpen, setUsageOpen] = useState(false);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const focusMore = () => rootRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
  const closeThen = (action: () => Promise<void>) => () => {
    setOpen(false);
    void action();
  };

  useEffect(() => {
    const openSettings = (event: Event) => {
      if (dialogOpen()) return;
      setOpen(false);
      setSettingsSection(event instanceof CustomEvent && typeof event.detail === "string" ? event.detail : undefined);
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
    window.addEventListener(OPEN_SETTINGS_EVENT, openSettings);
    window.addEventListener(OPEN_AGENT_HEALTH_EVENT, openHealth);
    window.addEventListener("birdsong:open-usage", openUsage);
    return () => {
      window.removeEventListener(OPEN_SETTINGS_EVENT, openSettings);
      window.removeEventListener(OPEN_AGENT_HEALTH_EVENT, openHealth);
      window.removeEventListener("birdsong:open-usage", openUsage);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = rootRef.current?.getBoundingClientRect();
      if (!rect) return;
      setPos({ left: rect.right + 8, top: rect.top });
    };
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (isBareEscape(event)) {
        event.preventDefault();
        setOpen(false);
      }
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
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
            <button
              type="button"
              role="menuitem"
              className="settings-item"
              aria-keyshortcuts={findHistory.keys}
              onClick={closeThen(async () => {
                window.dispatchEvent(new CustomEvent("birdsong:find-sessions"));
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
              onClick={closeThen(async () => setCronsOpen(true))}
            >
              <CalendarIcon />
              Crons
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
          <SettingsModal
            initialSection={settingsSection}
            onClose={() => {
              setSettingsOpen(false);
              setSettingsSection(undefined);
            }}
          />,
          document.body,
        )}
      {healthOpen && createPortal(<AgentHealthModal onClose={() => setHealthOpen(false)} />, document.body)}
      {cronsOpen && createPortal(<CronsModal onClose={() => setCronsOpen(false)} />, document.body)}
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
