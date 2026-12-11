import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import type { AppliedTheme } from "../../../shared/appliedTheme";
import type { ThemeSettings } from "../../../shared/themeSettings";
import { CronsSettingsFields } from "../crons/CronsSettingsFields";
import { useCronsEditor } from "../crons/useCronsEditor";
import { ThemeSettingsFields } from "../theme/ThemeSettingsFields";
import { themePreferences } from "../theme/themePreferences";
import { McpSettingsFields } from "../mcp/McpSettingsFields";
import { VoiceSettingsFields } from "../voice/VoiceSettingsFields";
import { useWorkflowsEditor } from "../workflows/useWorkflowsEditor";
import { WorkflowsSettingsFields } from "../workflows/WorkflowsSettingsFields";
import { voiceKeyPresence } from "../voice/voiceKeyPresence";
import { chordFromEvent } from "../shortcuts/desktopKeybindings";
import { getAppSettingsCache, patchAppSettings } from "./appSettingsCache";
import { draftFromSettings } from "./draftFromSettings";
import { GeneralSettingsFields } from "./GeneralSettingsFields";
import { KeybindingFields } from "./KeybindingFields";
import { keybindingError } from "../../../shared/keybindings/validateKeybindings";
import { HomeSettingsFields } from "./HomeSettingsFields";
import { patchFromDraft } from "./patchFromDraft";
import { PushSettingsFields } from "./PushSettingsFields";
import { RemoteSettingsFields } from "./RemoteSettingsFields";
import type { SettingsDraft } from "./SettingsDraft";
import { settingsGroups } from "./settingsGroups";
import type { SettingsSection } from "./SettingsSection";
import { SettingsSidebar } from "./SettingsSidebar";
import { Modal } from "../modals/Modal";
import "./settingsModal.css";

const sectionOrder = settingsGroups.flatMap(({ sections }) => sections.map(({ id }) => id));

let lastSettingsSection: SettingsSection = "general";

function resolveSection(initial?: string): SettingsSection {
  return initial && (sectionOrder as readonly string[]).includes(initial)
    ? (initial as SettingsSection)
    : lastSettingsSection;
}

export function SettingsModal({ onClose, initialSection }: { onClose: () => void; initialSection?: string }) {
  const [section, setSection] = useState<SettingsSection>(() => resolveSection(initialSection));
  const [draft, setDraft] = useState(() => draftFromSettings(getAppSettingsCache()));
  const [theme, setTheme] = useState(() => themePreferences.get());
  const [previewAppearance, setPreviewAppearance] = useState<AppliedTheme>();
  const [saving, setSaving] = useState(false);
  const crons = useCronsEditor();
  const workflows = useWorkflowsEditor();
  const busy = saving || crons.busy || workflows.busy;
  // Lists that save on their own: an entry being edited must be saved or cancelled first.
  const lists = [{ id: "crons", name: "cron", editor: crons }, { id: "workflows", name: "workflow", editor: workflows }] as const;
  const list = lists.find(({ id }) => id === section);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const onChange = (patch: Partial<SettingsDraft>) => setDraft((prev) => ({ ...prev, ...patch }));

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.defaultPrevented) return;
    // Escape leaves the cron or workflow form first; a second Escape closes Settings.
    if (event.key === "Escape" && list && list.editor.editing !== null && !busy && !event.nativeEvent.isComposing) {
      event.preventDefault();
      list.editor.cancelEdit();
      return;
    }
    const chord = chordFromEvent(event.nativeEvent);
    if (chord !== "Control+Tab" && chord !== "Control+Shift+Tab") return;
    event.preventDefault();
    if (busy) return;

    const step = chord === "Control+Tab" ? 1 : -1;
    const next = sectionOrder[(sectionOrder.indexOf(section) + step + sectionOrder.length) % sectionOrder.length];
    setSection(next);
    document.getElementById(`${titleId}-${next}`)?.focus();
  };

  useLayoutEffect(() => () => themePreferences.restore(), []);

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
    setSaving(true);
    try {
      await themePreferences.save({ preset });
    } catch (err) {
      setTheme(theme);
      setPreviewAppearance(previousAppearance);
      setError(ipcErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const save = async () => {
    const unsaved = lists.find(({ editor }) => editor.editing !== null);
    if (unsaved) {
      setSection(unsaved.id);
      setError(null);
      unsaved.editor.setError(`Save or cancel the ${unsaved.name} you’re editing first.`);
      return;
    }
    if (draft.keybindings && keybindingError(draft.keybindings)) {
      setSection("keybindings");
      return;
    }
    setSaving(true);
    setError(null);
    let savingSection: SettingsSection = "mcp";
    try {
      // First, since invalid text keeps the modal open.
      if (draft.mcpServers !== null) await window.birdsong.saveMcpServers(draft.mcpServers);
      savingSection = "voice";
      if (draft.voiceKey !== null) {
        await window.birdsong.setVoiceKey(draft.voiceKey);
        voiceKeyPresence.refresh();
      }
      savingSection = "general";
      const prefs = getAppSettingsCache();
      const patch = patchFromDraft(draft, prefs);
      if (patch.homeCwd !== prefs.homeCwd || patch.homeAgent !== prefs.homeAgent) {
        savingSection = "home";
        const check = await window.birdsong.checkHomeChange(patch.homeCwd ?? "", patch.homeAgent ?? prefs.homeAgent);
        if (!check.ok) {
          if (check.error) {
            setSection("home");
            setError(check.error);
          }
          setSaving(false);
          return;
        }
        patch.homeCwd = check.cwd;
      }
      savingSection = patch.keybindings !== undefined ? "keybindings" : "general";
      await patchAppSettings(patch);
      if (JSON.stringify(theme) !== JSON.stringify(themePreferences.get())) {
        savingSection = "theme";
        await themePreferences.save(theme);
      }
      close();
    } catch (err) {
      setSection(savingSection);
      setError(ipcErrorMessage(err));
      setSaving(false);
    }
  };

  const shownError = error ?? list?.editor.error;

  return (
    <Modal
      ref={dialogRef}
      className="modal settings-modal"
      aria-labelledby={titleId}
      dismissDisabled={busy}
      onKeyDown={onKeyDown}
      onClose={() => {
        lastSettingsSection = section;
        themePreferences.restore();
        onClose();
      }}
    >
      <h2 id={titleId}>Settings</h2>
      <div className="settings-body">
        <SettingsSidebar titleId={titleId} section={section} busy={busy} onSelect={setSection} />
        <section
          id={`${titleId}-general-panel`}
          className="settings-panel"
          aria-labelledby={`${titleId}-general`}
          hidden={section !== "general"}
        >
          <div className="settings-fields">
            <GeneralSettingsFields draft={draft} busy={busy} onChange={onChange} />
          </div>
        </section>
        <section
          id={`${titleId}-home-panel`}
          className="settings-panel"
          aria-labelledby={`${titleId}-home`}
          hidden={section !== "home"}
        >
          <div className="settings-fields">
            <HomeSettingsFields draft={draft} busy={busy} onChange={onChange} />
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
          id={`${titleId}-mobile-panel`}
          className="settings-panel"
          aria-labelledby={`${titleId}-mobile`}
          hidden={section !== "mobile"}
        >
          <div className="settings-fields">
            <RemoteSettingsFields draft={draft} busy={busy} onChange={onChange} />
            <PushSettingsFields draft={draft} busy={busy} onChange={onChange} />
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
          id={`${titleId}-voice-panel`}
          className="settings-panel"
          aria-labelledby={`${titleId}-voice`}
          hidden={section !== "voice"}
        >
          <div className="settings-fields">
            <VoiceSettingsFields draft={draft} busy={busy} onChange={onChange} />
          </div>
        </section>
        <section
          id={`${titleId}-crons-panel`}
          className="settings-panel"
          aria-labelledby={`${titleId}-crons`}
          hidden={section !== "crons"}
        >
          <div className="settings-fields">
            <CronsSettingsFields editor={crons} busy={busy} />
          </div>
        </section>
        <section
          id={`${titleId}-workflows-panel`}
          className="settings-panel"
          aria-labelledby={`${titleId}-workflows`}
          hidden={section !== "workflows"}
        >
          <div className="settings-fields">
            <WorkflowsSettingsFields editor={workflows} busy={busy} />
          </div>
        </section>
      </div>
      <footer className="settings-footer">
        {shownError && <div className="settings-warning" role="alert">{shownError}</div>}
        <button type="button" className="btn" disabled={busy} onClick={close}>
          Cancel
        </button>
        <button type="button" className="btn primary" disabled={busy} onClick={() => void save()}>
          Save
        </button>
      </footer>
    </Modal>
  );
}
