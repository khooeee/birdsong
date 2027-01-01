import { useCallback, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import type { AppliedTheme } from "../../../shared/appliedTheme";
import type { ThemeSettings } from "../../../shared/themeSettings";
import { Cores3SettingsFields } from "../cores3/Cores3SettingsFields";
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
import { OpenTelemetrySettingsFields } from "./OpenTelemetrySettingsFields";
import { keybindingError } from "../../../shared/keybindings/validateKeybindings";
import { voiceIdleMinutesError } from "../../../shared/voiceIdleMinutesError";
import { HomeSettingsFields } from "./HomeSettingsFields";
import { patchFromDraft } from "./patchFromDraft";
import { PushSettingsFields } from "./PushSettingsFields";
import { RemoteSettingsFields } from "./RemoteSettingsFields";
import { SandboxSettingsFields } from "./SandboxSettingsFields";
import type { SettingsDraft } from "./SettingsDraft";
import { settingsGroups } from "./settingsGroups";
import { SettingsPanel } from "./SettingsPanel";
import { SettingsSearch } from "./SettingsSearch";
import type { SettingsSearchResult } from "./SettingsSearchResult";
import type { SettingsSection } from "./SettingsSection";
import { SettingsSidebar } from "./SettingsSidebar";
import { SnoozeTypeList } from "./SnoozeTypeList";
import { TerminalCommandFields } from "./TerminalCommandFields";
import { unsavedSettingsSections } from "./unsavedSettingsSections";
import { useSearchResultHighlight } from "./useSearchResultHighlight";
import { Modal } from "../modals/Modal";
import "./settingsModal.css";
import { sendWindowEvent } from "../shortcuts/sendWindowEvent";

const sectionOrder = settingsGroups.flatMap(({ sections }) => sections.map(({ id }) => id));

let lastSettingsSection: SettingsSection = "general";

export function SettingsModal({ onClose, initialSection }: { onClose: () => void; initialSection?: string }) {
  const [section, setSection] = useState(
    () => sectionOrder.find((id) => id === initialSection) ?? lastSettingsSection,
  );
  const [draft, setDraft] = useState(() => draftFromSettings(getAppSettingsCache()));
  const [theme, setTheme] = useState(() => themePreferences.get());
  const [previewAppearance, setPreviewAppearance] = useState<AppliedTheme>();
  const [saving, setSaving] = useState<"preset" | "settings" | null>(null);
  const crons = useCronsEditor();
  const workflows = useWorkflowsEditor();
  const busy = saving !== null || crons.busy || workflows.busy;
  const savedTheme = themePreferences.get();
  const changed = unsavedSettingsSections(draft, getAppSettingsCache(), theme,
    saving === "preset" ? { ...savedTheme, preset: theme.preset } : savedTheme);
  // Lists that save on their own: an entry being edited must be saved or cancelled first.
  const lists = [{ id: "crons", name: "cron", editor: crons }, { id: "workflows", name: "workflow", editor: workflows }] as const;
  const marked = new Set(changed);
  for (const { id, editor } of lists) if (editor.dirty) marked.add(id);
  const list = lists.find(({ id }) => id === section);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const firstSectionRef = useRef<HTMLButtonElement>(null);
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<SettingsSearchResult | null>(null);
  const titleId = useId();
  const onChange = useCallback((patch: Partial<SettingsDraft>) => setDraft((prev) => ({ ...prev, ...patch })), []);

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.defaultPrevented || (event.target instanceof Element && event.target.closest("dialog") !== event.currentTarget)) return;
    if (matchesKeybinding(event.nativeEvent, "find")) {
      event.preventDefault();
      if (!event.repeat && !busy) sendWindowEvent("birdsong:find");
      return;
    }
    // The workflow editor handles Escape in its own dialog.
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

  useSearchResultHighlight(searchResult);

  useLayoutEffect(() => {
    themePreferences.preview(theme, section === "theme" ? previewAppearance : undefined);
  }, [theme, section, previewAppearance]);

  const close = () => {
    themePreferences.restore();
    dialogRef.current?.close();
  };

  const openSession = (sessionId: string) => {
    if (changed.size > 0) {
      setError("Save or cancel your other settings changes first.");
      return;
    }
    void window.birdsong.setActiveTab(sessionId);
    close();
  };

  const selectPreset = async (preset: ThemeSettings["preset"]) => {
    setError(null);
    const previousAppearance = previewAppearance;
    setPreviewAppearance(undefined);
    setTheme({ ...theme, preset });
    if (preset === "custom" && !themePreferences.get().custom) return;
    setSaving("preset");
    try {
      await themePreferences.save({ preset });
    } catch (err) {
      setTheme(theme);
      setPreviewAppearance(previousAppearance);
      setError(ipcErrorMessage(err));
    } finally {
      setSaving(null);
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
    const idleError = voiceIdleMinutesError(draft.voiceIdleMinutes);
    if (idleError) {
      setSection("voice");
      setError(idleError);
      return;
    }
    setSaving("settings");
    setError(null);
    let savingSection: SettingsSection = "mcp";
    try {
      // First, since invalid text keeps the modal open.
      if (draft.mcpServers !== null) {
        await window.birdsong.saveMcpServers(draft.mcpServers);
        onChange({ savedMcpServers: draft.mcpServers, mcpServers: null });
      }
      if (draft.sandboxKeys) {
        savingSection = "sandbox";
        const sandboxKeyInfo = await window.birdsong.saveSandboxKeys(draft.sandboxKeys);
        onChange({ sandboxKeys: undefined, sandboxKeyInfo });
      }
      savingSection = "voice";
      if (draft.voicePreferences) {
        const saved = await window.birdsong.saveVoicePreferences(draft.voicePreferences);
        onChange({ savedVoicePreferences: saved, voicePreferences: null });
      }
      if (draft.voiceKey !== null && draft.voiceKeyInfo) {
        await window.birdsong.setVoiceKey(draft.voiceKey);
        onChange({ voiceKeyInfo: { ...draft.voiceKeyInfo, hasKey: !!draft.voiceKey.trim() }, voiceKey: null });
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
          setSaving(null);
          return;
        }
        patch.homeCwd = check.cwd;
      }
      savingSection = patch.keybindings !== undefined ? "keybindings" : "general";
      await patchAppSettings(patch);
      if (changed.has("theme")) {
        savingSection = "theme";
        await themePreferences.save(theme);
      }
      close();
    } catch (err) {
      setSection(savingSection);
      setError(ipcErrorMessage(err));
      setSaving(null);
    }
  };

  // Match the sidebar order and keep hidden panels mounted for search and unsaved edits.
  const fields = { draft, busy, onChange };
  const panels: Record<SettingsSection, ReactNode> = {
    general: <GeneralSettingsFields {...fields} />,
    agent: <AgentSettingsFields {...fields} />,
    home: <HomeSettingsFields {...fields} />,
    keybindings: (section === "keybindings" || searching) && (
      <KeybindingFields
        bindings={draft.keybindings ?? getAppSettingsCache().keybindings}
        busy={busy}
        onChange={(keybindings) => onChange({ keybindings })}
      />
    ),
    mcp: <McpSettingsFields {...fields} />,
    mobile: (
      <>
        <RemoteSettingsFields {...fields} />
        <PushSettingsFields {...fields} />
        <Cores3SettingsFields busy={busy} />
      </>
    ),
    opentelemetry: <OpenTelemetrySettingsFields {...fields} />,
    sandbox: <SandboxSettingsFields {...fields} />,
    terminal: <TerminalCommandFields busy={busy} />,
    theme: (section === "theme" || searching) && (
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
    ),
    voice: <VoiceSettingsFields {...fields} />,
    crons: <CronsSettingsFields editor={crons} busy={busy} onOpenSession={openSession}
      workflowNames={workflows.snapshot?.workflows.map(({ name }) => name) ?? []} />,
    snoozes: <SnoozeTypeList {...fields} />,
    workflows: <WorkflowsSettingsFields editor={workflows} busy={busy} snoozeTypes={draft.snoozeTypes} />,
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
        <SettingsSidebar titleId={titleId} section={section} unsaved={marked} busy={busy}
          firstSectionRef={firstSectionRef} onSelect={setSection} />
        {sectionOrder.map((id) => (
          <SettingsPanel key={id} titleId={titleId} section={id} active={section}>
            {panels[id]}
          </SettingsPanel>
        ))}
      </div>
      <footer className="settings-footer">
        {shownError && <div className="settings-warning" role="alert">{shownError}</div>}
        <button type="button" className="btn" disabled={busy} onClick={close}>
          Cancel
        </button>
        <button type="button" className="btn primary" disabled={busy || changed.size === 0} onClick={() => void save()}>
          Save
        </button>
      </footer>
    </Modal>
  );
}
