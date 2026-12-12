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
import { chordFromEvent, matchesKeybinding } from "../shortcuts/desktopKeybindings";
import { AgentSettingsFields } from "./AgentSettingsFields";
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
import { SettingsPanel } from "./SettingsPanel";
import { SettingsSearch } from "./SettingsSearch";
import type { SettingsSearchResult } from "./SettingsSearchResult";
import type { SettingsSection } from "./SettingsSection";
import { SettingsSidebar } from "./SettingsSidebar";
import { SnoozeSettingsFields } from "./SnoozeSettingsFields";
import { Modal } from "../modals/Modal";
import "./settingsModal.css";

const sectionOrder = settingsGroups.flatMap(({ sections }) => sections.map(({ id }) => id));

let lastSettingsSection: SettingsSection = "general";

export function SettingsModal({ onClose, initialSection }: { onClose: () => void; initialSection?: string }) {
  const [section, setSection] = useState(
    () => sectionOrder.find((id) => id === initialSection) ?? lastSettingsSection,
  );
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
  const bodyRef = useRef<HTMLDivElement>(null);
  const firstSectionRef = useRef<HTMLButtonElement>(null);
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<SettingsSearchResult | null>(null);
  const titleId = useId();
  const onChange = (patch: Partial<SettingsDraft>) => setDraft((prev) => ({ ...prev, ...patch }));

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.defaultPrevented) return;
    if (event.target instanceof HTMLElement && event.target.closest("dialog") === event.currentTarget &&
        matchesKeybinding(event.nativeEvent, "find")) {
      event.preventDefault();
      if (!event.repeat && !busy) window.dispatchEvent(new CustomEvent("birdsong:find"));
      return;
    }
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
    if (!searchResult) return;
    const { target, panel } = searchResult;
    panel.focus({ preventScroll: true });
    if (target === panel) {
      panel.scrollTop = 0;
      return;
    }
    if (!panel.contains(target)) return;
    target.scrollIntoView({ block: "center", inline: "nearest" });
    const outline = "inset 0 0 0 2px var(--accent-2)";
    const highlight = target.animate([
      { boxShadow: outline },
      { boxShadow: outline, offset: 0.7 },
      { boxShadow: "inset 0 0 0 2px transparent" },
    ], 1800);
    return () => highlight.cancel();
  }, [searchResult]);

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
      initialFocusRef={firstSectionRef}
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
      <header className="settings-header">
        <h2 id={titleId}>Settings</h2>
        <SettingsSearch
          bodyRef={bodyRef}
          titleId={titleId}
          section={section}
          busy={busy}
          onSearch={setSearching}
          onPick={(result) => {
            setSection(result.section);
            setSearchResult(result);
          }}
        />
      </header>
      <div ref={bodyRef} className="settings-body">
        <SettingsSidebar titleId={titleId} section={section} busy={busy} firstSectionRef={firstSectionRef} onSelect={setSection} />
        <SettingsPanel titleId={titleId} section="general" active={section}>
          <div className="settings-fields settings-fields-spaced">
            <GeneralSettingsFields draft={draft} busy={busy} onChange={onChange} />
          </div>
        </SettingsPanel>
        <SettingsPanel titleId={titleId} section="agent" active={section}>
          <div className="settings-fields settings-fields-spaced">
            <AgentSettingsFields draft={draft} busy={busy} onChange={onChange} />
          </div>
        </SettingsPanel>
        <SettingsPanel titleId={titleId} section="home" active={section}>
          <div className="settings-fields settings-fields-spaced">
            <HomeSettingsFields draft={draft} busy={busy} onChange={onChange} />
          </div>
        </SettingsPanel>
        <SettingsPanel titleId={titleId} section="keybindings" active={section}>
          {(section === "keybindings" || searching) && (
            <KeybindingFields
              bindings={draft.keybindings ?? getAppSettingsCache().keybindings}
              busy={busy}
              onChange={(keybindings) => onChange({ keybindings })}
            />
          )}
        </SettingsPanel>
        <SettingsPanel titleId={titleId} section="mcp" active={section}>
          <div className="settings-fields">
            <McpSettingsFields draft={draft} busy={busy} onChange={onChange} />
          </div>
        </SettingsPanel>
        <SettingsPanel titleId={titleId} section="mobile" active={section}>
          <div className="settings-fields settings-fields-spaced">
            <RemoteSettingsFields draft={draft} busy={busy} onChange={onChange} />
            <PushSettingsFields draft={draft} busy={busy} onChange={onChange} />
          </div>
        </SettingsPanel>
        <SettingsPanel titleId={titleId} section="theme" active={section}>
          {(section === "theme" || searching) && (
            <div className="settings-fields settings-fields-spaced">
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
        </SettingsPanel>
        <SettingsPanel titleId={titleId} section="voice" active={section}>
          <div className="settings-fields settings-fields-spaced">
            <VoiceSettingsFields draft={draft} busy={busy} onChange={onChange} />
          </div>
        </SettingsPanel>
        <SettingsPanel titleId={titleId} section="crons" active={section}>
          <div className="settings-fields">
            <CronsSettingsFields editor={crons} busy={busy} />
          </div>
        </SettingsPanel>
        <SettingsPanel titleId={titleId} section="snoozes" active={section}>
          <div className="settings-fields settings-fields-spaced">
            <SnoozeSettingsFields draft={draft} busy={busy} onChange={onChange} />
          </div>
        </SettingsPanel>
        <SettingsPanel titleId={titleId} section="workflows" active={section}>
          <div className="settings-fields">
            <WorkflowsSettingsFields editor={workflows} busy={busy} />
          </div>
        </SettingsPanel>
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
