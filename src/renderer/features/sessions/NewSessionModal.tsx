import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { AGENT_KINDS, type AgentKind } from "../../../shared/agentKind";
import type { CreateSessionInput } from "../../../shared/createSessionInput";
import { errorMessage } from "../../../shared/errorMessage";
import { generatesSessionTitles } from "../../../shared/generatesSessionTitles";
import { shellCommand } from "../../../shared/shellCommand";
import { applyPromptImagePaste } from "../chat/applyPromptImagePaste";
import { ComposerPrompt } from "../chat/ComposerPrompt";
import { Modal } from "../modals/Modal";
import { ModalSelect } from "../modals/ModalSelect";
import { getAppSettingsCache, patchAppSettings } from "../settings/appSettingsCache";
import { useWorkflowNames } from "../workflows/useWorkflowNames";
import { AgentRadioGrid } from "./AgentRadioGrid";
import { randomSessionTitle } from "./sessionTitle";
import { useAgentShortcuts } from "./useAgentShortcuts";
import { useAvailableAgents } from "./useAvailableAgents";
import { useModalPromptFocusShortcut } from "./useModalPromptFocusShortcut";
import { NewSessionConfigSelect } from "./NewSessionConfigSelect";
import { NewSessionMcpServers } from "./NewSessionMcpServers";
import { SessionFolderField } from "./SessionFolderField";
import { useNewSessionDraft } from "./useNewSessionDraft";
import { useRecentFolders } from "./useRecentFolders";
import { useSessionMcpChoices } from "./useSessionMcpChoices";
import "./newSessionModal.css";

interface Props {
  onCancel: () => void;
  onCreate: (input: CreateSessionInput) => Promise<void>;
}

export function NewSessionModal({ onCancel, onCreate }: Props) {
  const prefs = getAppSettingsCache();
  const [agent, setAgent] = useState<AgentKind>(prefs.lastAgent);
  const [cwd, setCwd] = useState(prefs.lastCwd);
  const recentFolders = useRecentFolders();
  const [prompt, setPrompt] = useState("");
  const [title, setTitle] = useState(randomSessionTitle);
  const [plan, setPlan] = useState(prefs.lastPlan);
  const [pin, setPin] = useState(prefs.lastPin);
  const workflowNames = useWorkflowNames();
  const [workflow, setWorkflow] = useState("");
  const mcpChoices = useSessionMcpChoices();
  const [pickedMcpOff, setMcpOff] = useState<string[] | null>(null);
  // The Mac's last choices, which a phone may have changed since this window's settings loaded.
  const mcpOff = pickedMcpOff ?? mcpChoices?.off ?? prefs.lastMcpServersOff;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const available = useAvailableAgents();
  const [learnedSteering, setLearnedSteering] = useState(prefs.agentSteering);
  const agentOptions = useMemo(
    () => AGENT_KINDS.filter((kind) => available === null || available.includes(kind)),
    [available],
  );
  // Fall back when the remembered agent is no longer installed.
  const selectedAgent = agentOptions.includes(agent) ? agent : agentOptions[0];
  const draft = useNewSessionDraft(selectedAgent, cwd, mcpOff);
  // Persisted from each agent's last connection; the selected agent's draft corrects it live.
  const steering = useMemo(
    () => (selectedAgent && draft.supportsSteering !== undefined
      ? { ...learnedSteering, [selectedAgent]: draft.supportsSteering }
      : learnedSteering),
    [learnedSteering, selectedAgent, draft.supportsSteering],
  );

  useEffect(() => {
    let live = true;
    void window.birdsong.getSettings().then(
      (settings) => { if (live) setLearnedSteering(settings.agentSteering); },
      () => undefined,
    );
    return () => { live = false; };
  }, []);
  const planUnavailable = draft.supportsPlanning === false;
  // Agents that title themselves get the first prompt; the rest (Kilo, Muse Code, OpenCode, Pi) a title.
  const asksPrompt = !!workflow || generatesSessionTitles(selectedAgent);
  // A `!` first switches the prompt to the shell, as in the chat composer: Create runs it in the new session.
  const command = asksPrompt && !workflow ? shellCommand(prompt) : null;
  const canCreate = !!selectedAgent && !!cwd.trim() && (asksPrompt || !!title.trim()) && command !== ""
    && !busy && !draft.updating;

  useEffect(() => {
    const input = fieldRef.current;
    if (!input) return;
    input.focus();
    input.select();
  }, [asksPrompt]);

  const create = async () => {
    if (!canCreate) return;
    const named = command !== null
      ? { shell: command, autoTitle: true }
      : asksPrompt
        ? { prompt: prompt.trim() || undefined, autoTitle: true, workflow: workflow || undefined }
        : { title: title.trim() };
    setBusy(true);
    setError(null);
    try {
      if (!(await window.birdsong.confirmCreateFolder(cwd))) {
        setBusy(false);
        return;
      }
      await patchAppSettings({
        lastAgent: selectedAgent,
        lastCwd: cwd,
        lastPlan: plan,
        lastPin: pin,
        lastMcpServersOff: mcpOff,
      });
      await onCreate({
        agent: selectedAgent,
        cwd,
        pin,
        plan: plan && !planUnavailable,
        mcpServersOff: mcpOff,
        draftId: draft.id,
        ...named,
      });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  const createOnEnter = (event: ReactKeyboardEvent) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    void create();
  };

  useModalPromptFocusShortcut(fieldRef);
  useAgentShortcuts(agentOptions, setAgent, busy);

  return (
    <Modal
      ref={dialogRef}
      className="modal new-session-modal"
      aria-labelledby="new-session-title"
      dismissDisabled={busy}
      onClose={onCancel}
    >
      <h2 id="new-session-title">New agent session</h2>
      <AgentRadioGrid
        agents={agentOptions}
        value={selectedAgent}
        steering={steering}
        disabled={busy}
        onChange={setAgent}
        onKeyDown={createOnEnter}
      />
      <div className="new-session-config">
        <NewSessionConfigSelect
          label="Model"
          config={draft.options.find((option) => option.category === "model")}
          loading={draft.loading}
          disabled={busy || draft.updating}
          onChange={(value) => void draft.select("model", value)}
        />
        <NewSessionConfigSelect
          label="Effort"
          config={draft.options.find((option) => option.category === "thought_level")}
          loading={draft.loading}
          disabled={busy || draft.updating}
          onChange={(value) => void draft.select("thought_level", value)}
        />
        {draft.error && <div className="new-session-config-error" role="status">{draft.error}</div>}
        {draft.missingFolder && (
          <div className="new-session-config-note" role="status">
            This folder doesn't exist yet. You'll be asked to create it.
          </div>
        )}
      </div>
      {mcpChoices && (
        <NewSessionMcpServers
          servers={mcpChoices.servers}
          off={mcpOff}
          disabled={busy}
          onChange={setMcpOff}
          onKeyDown={createOnEnter}
        />
      )}
      <label>
        Session Folder
        <SessionFolderField
          value={cwd}
          recent={recentFolders}
          disabled={busy}
          onChange={setCwd}
          onSubmit={() => void create()}
        />
      </label>
      {workflowNames.length > 0 && (
        <label>
          Workflow
          <ModalSelect value={workflow} disabled={busy} onChange={(e) => setWorkflow(e.target.value)}>
            <option value="">None</option>
            {workflowNames.map((name) => <option key={name} value={name}>{name}</option>)}
          </ModalSelect>
        </label>
      )}
      <label>
        {command !== null ? <span className="new-session-shell-label">Shell</span> : asksPrompt ? "Prompt" : "Title"}
        {asksPrompt ? (
          <ComposerPrompt
            className={command !== null ? "new-session-prompt shell" : "new-session-prompt"}
            draft={prompt}
            placeholder="Message the agent… (Enter to send, Shift+Enter for newline, ! for shell)"
            promptRef={fieldRef}
            commands={draft.commands}
            disabled={busy}
            onDraftChange={setPrompt}
            onPaste={(e) => {
              void applyPromptImagePaste({
                event: e.nativeEvent,
                sessionId: null,
                draft: prompt,
                textarea: e.currentTarget,
                onDraftChange: setPrompt,
                onError: setError,
              });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                void create();
                return true;
              }
              return false;
            }}
          />
        ) : (
          <textarea
            ref={fieldRef}
            className="new-session-prompt"
            value={title}
            disabled={busy}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={createOnEnter}
            spellCheck={false}
          />
        )}
      </label>
      <div className="modal-checks">
        <label className="modal-check" title={planUnavailable ? "This agent doesn't offer Plan mode" : undefined}>
          <input
            type="checkbox"
            checked={plan && !planUnavailable}
            disabled={busy || !selectedAgent || planUnavailable}
            onChange={(e) => setPlan(e.target.checked)}
            onKeyDown={createOnEnter}
          />
          Plan
        </label>
        <label className="modal-check">
          <input
            type="checkbox"
            checked={pin}
            disabled={busy}
            onChange={(e) => setPin(e.target.checked)}
            onKeyDown={createOnEnter}
          />
          Pin
        </label>
      </div>
      {error && <div style={{ color: "var(--danger)" }}>{error}</div>}
      <div className="composer-actions" style={{ justifyContent: "flex-end" }}>
        <button type="button" className="btn" disabled={busy} onClick={() => dialogRef.current?.close()}>
          Cancel
        </button>
        <button
          type="button"
          className="btn primary"
          disabled={!canCreate}
          onClick={() => void create()}
        >
          {busy ? "Starting…" : "Create"}
        </button>
      </div>
    </Modal>
  );
}
