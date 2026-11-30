import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import { CronsSettings } from "../crons/CronsSettings";
import { RemindersSettings } from "../reminders/RemindersSettings";
import type { AppliedTheme } from "../../../shared/appliedTheme";
import type { ThemeSettings } from "../../../shared/themeSettings";
import { ThemeSettingsFields } from "../theme/ThemeSettingsFields";
import { themePreferences } from "../theme/themePreferences";
import { McpSettingsFields } from "../mcp/McpSettingsFields";
import { VoiceSettingsFields } from "../voice/VoiceSettingsFields";
import { voiceKeyPresence } from "../voice/voiceKeyPresence";
import { chordFromEvent } from "../shortcuts/desktopKeybindings";
import { getAppSettingsCache, patchAppSettings } from "./appSettingsCache";
import { BellIcon } from "./BellIcon";
import { CalendarIcon } from "./CalendarIcon";
import { draftFromSettings } from "./draftFromSettings";
import { GearIcon } from "./GearIcon";
import { GeneralSettingsFields } from "./GeneralSettingsFields";
import { KeyboardIcon } from "./KeyboardIcon";
import { KeybindingFields } from "./KeybindingFields";
import { keybindingError } from "../../../shared/keybindings/validateKeybindings";
import { HomeSettingsFields } from "./HomeSettingsFields";
import { patchFromDraft } from "./patchFromDraft";
import { PushSettingsFields } from "./PushSettingsFields";
import { RemoteSettingsFields } from "./RemoteSettingsFields";
import { ServerIcon } from "./ServerIcon";
import { ThemeIcon } from "./ThemeIcon";
import type { SettingsDraft } from "./SettingsDraft";
import "../modals/modal.css";
import "./settingsModal.css";

const settingsGroups = [
  {
    id: "general",
    label: null,
    sections: [
      { id: "general", label: "General", Icon: GearIcon },
      { id: "keybindings", label: "Keybindings", Icon: KeyboardIcon },
      { id: "mcp", label: "MCP servers", Icon: ServerIcon },
    ],
  },
  {
    id: "appearance",
    label: "Appearance",
    sections: [{ id: "theme", label: "Theme", Icon: ThemeIcon }],
  },
  {
    id: "schedule",
    label: "Schedule",
    sections: [
      { id: "crons", label: "CRONs", Icon: CalendarIcon },
      { id: "reminders", label: "Reminders", Icon: BellIcon },
    ],
  },
] as const;

type SettingsSection = (typeof settingsGroups)[number]["sections"][number]["id"];
const sectionOrder = settingsGroups.flatMap(({ sections }) => sections.map(({ id }) => id));

let lastSettingsSection: SettingsSection = "general";

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const [section, setSection] = useState(lastSettingsSection);
  const [draft, setDraft] = useState(() => draftFromSettings(getAppSettingsCache()));
  const [theme, setTheme] = useState(() => themePreferences.get());
  const [previewAppearance, setPreviewAppearance] = useState<AppliedTheme>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const isScheduleSection = section === "crons" || section === "reminders";
  const onChange = (patch: Partial<SettingsDraft>) => setDraft((prev) => ({ ...prev, ...patch }));

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.defaultPrevented) return;
    const chord = chordFromEvent(event.nativeEvent);
    if (chord !== "Control+Tab" && chord !== "Control+Shift+Tab") return;
    event.preventDefault();
    if (busy) return;

    const step = chord === "Control+Tab" ? 1 : -1;
    const next = sectionOrder[(sectionOrder.indexOf(section) + step + sectionOrder.length) % sectionOrder.length];
    setSection(next);
    document.getElementById(`${titleId}-${next}`)?.focus();
  };

  useLayoutEffect(() => {
    dialogRef.current?.showModal();
    return () => themePreferences.restore();
  }, []);

  useLayoutEffect(() => {
    themePreferences.preview(theme, section === "theme" ? previewAppearance : undefined);
  }, [theme, section, previewAppearance]);

  const close = () => {
    themePreferences.restore();
    dialogRef.current?.close();
  };

  const selectPreset = async (preset: ThemeSettings["preset"]) => {
    setError(null);
    const previousAppearance = previewAppearance;
    setPreviewAppearance(undefined);
    setTheme({ ...theme, preset });
    if (preset === "custom" && !themePreferences.get().custom) return;
    setBusy(true);
    try {
      await themePreferences.save({ preset });
    } catch (err) {
      setTheme(theme);
      setPreviewAppearance(previousAppearance);
      setError(ipcErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (draft.keybindings && keybindingError(draft.keybindings)) {
      setSection("keybindings");
      return;
    }
    setBusy(true);
    setError(null);
    let savingSection: SettingsSection = "mcp";
    try {
      // First, since invalid text keeps the modal open.
      if (draft.mcpServers !== null) await window.birdsong.saveMcpServers(draft.mcpServers);
      savingSection = "general";
      if (draft.voiceKey !== null) {
        await window.birdsong.setVoiceKey(draft.voiceKey);
        voiceKeyPresence.refresh();
      }
      const prefs = getAppSettingsCache();
      const patch = patchFromDraft(draft, prefs);
      if (patch.homeCwd !== prefs.homeCwd || patch.homeAgent !== prefs.homeAgent) {
        const check = await window.birdsong.checkHomeChange(patch.homeCwd ?? "", patch.homeAgent ?? prefs.homeAgent);
        if (!check.ok) {
          if (check.error) {
            setSection("general");
            setError(check.error);
          }
          setBusy(false);
          return;
        }
        patch.homeCwd = check.cwd;
      }
      if (patch.keybindings !== undefined) savingSection = "keybindings";
      await patchAppSettings(patch);
      if (JSON.stringify(theme) !== JSON.stringify(themePreferences.get())) {
        savingSection = "theme";
        await themePreferences.save(theme);
      }
      close();
    } catch (err) {
      setSection(savingSection);
      setError(ipcErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal settings-modal"
      aria-labelledby={titleId}
      closedby={busy ? "none" : "any"}
      onKeyDown={onKeyDown}
      onClose={() => {
        lastSettingsSection = section;
        themePreferences.restore();
        onClose();
      }}
    >
      <h2 id={titleId}>Settings</h2>
      <div className="settings-body">
        <nav className="settings-sidebar" aria-label="Settings sections">
          {settingsGroups.map((group) => (
            <div
              key={group.id}
              className="settings-nav-group"
              role="group"
              aria-labelledby={group.label ? `${titleId}-${group.id}-group` : undefined}
            >
              {group.label && <h3 id={`${titleId}-${group.id}-group`}>{group.label}</h3>}
              {group.sections.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  id={`${titleId}-${id}`}
                  type="button"
                  aria-current={section === id ? "true" : undefined}
                  aria-controls={`${titleId}-${id}-panel`}
                  disabled={busy}
                  onClick={() => setSection(id)}
                >
                  <Icon />
                  {label}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <section
          id={`${titleId}-general-panel`}
          className="settings-panel"
          aria-labelledby={`${titleId}-general`}
          hidden={section !== "general"}
        >
          <div className="settings-fields">
            <GeneralSettingsFields draft={draft} busy={busy} onChange={onChange} />
            <HomeSettingsFields draft={draft} busy={busy} onChange={onChange} />
            <VoiceSettingsFields draft={draft} busy={busy} onChange={onChange} />
            <RemoteSettingsFields draft={draft} busy={busy} onChange={onChange} />
            <PushSettingsFields draft={draft} busy={busy} onChange={onChange} />
          </div>
        </section>
        <section
          id={`${titleId}-keybindings-panel`}
          className="settings-panel"
          aria-labelledby={`${titleId}-keybindings`}
          hidden={section !== "keybindings"}
        >
          {section === "keybindings" && (
            <KeybindingFields
              bindings={draft.keybindings ?? getAppSettingsCache().keybindings}
              busy={busy}
              onChange={(keybindings) => onChange({ keybindings })}
            />
          )}
        </section>
        <section
          id={`${titleId}-mcp-panel`}
          className="settings-panel"
          aria-labelledby={`${titleId}-mcp`}
          hidden={section !== "mcp"}
        >
          <div className="settings-fields">
            <McpSettingsFields draft={draft} busy={busy} onChange={onChange} />
          </div>
        </section>
        <section
          id={`${titleId}-theme-panel`}
          className="settings-panel"
          aria-labelledby={`${titleId}-theme`}
          hidden={section !== "theme"}
        >
          {section === "theme" && (
            <div className="settings-fields">
              <ThemeSettingsFields
                draft={theme}
                busy={busy}
                previewAppearance={previewAppearance}
                onPreviewAppearance={setPreviewAppearance}
                onChange={(next) => {
                  if (next.mode !== theme.mode) setPreviewAppearance(undefined);
                  setTheme(next);
                }}
                onPreset={(preset) => void selectPreset(preset)}
              />
            </div>
          )}
        </section>
        <section
          id={`${titleId}-crons-panel`}
          className="settings-panel"
          aria-labelledby={`${titleId}-crons`}
          hidden={section !== "crons"}
        >
          <CronsSettings active={section === "crons"} busy={busy} setBusy={setBusy} />
        </section>
        <section
          id={`${titleId}-reminders-panel`}
          className="settings-panel"
          aria-labelledby={`${titleId}-reminders`}
          hidden={section !== "reminders"}
        >
          <RemindersSettings active={section === "reminders"} busy={busy} setBusy={setBusy} />
        </section>
      </div>
      <footer className="settings-footer">
        {!isScheduleSection && error && <div className="settings-warning" role="alert">{error}</div>}
        <button type="button" className="btn" disabled={busy} onClick={close}>
          {isScheduleSection ? "Close" : "Cancel"}
        </button>
        {!isScheduleSection && (
          <button type="button" className="btn primary" disabled={busy} onClick={() => void save()}>
            Save
          </button>
        )}
      </footer>
    </dialog>
  );
}
