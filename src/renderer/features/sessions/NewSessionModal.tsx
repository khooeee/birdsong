import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { AGENT_KINDS, type AgentKind } from "../../../shared/agentKind";
import { orderAgents } from "../../../shared/orderAgents";
import type { CreateSessionInput } from "../../../shared/createSessionInput";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import { sandboxRepository } from "../../../shared/sandboxRepository";
import { remoteComputer } from "../computers/remoteComputer";
import { NewSandboxFields } from "./NewSandboxFields";
import { NewSessionRunIn } from "./NewSessionRunIn";
import { generatesSessionTitles } from "../../../shared/generatesSessionTitles";
import { shellCommand } from "../../../shared/shellCommand";
import { applyPromptImagePaste } from "../chat/applyPromptImagePaste";
import { ComposerPrompt } from "../chat/ComposerPrompt";
import { Modal } from "../modals/Modal";
import { getAppSettingsCache, patchAppSettings } from "../settings/appSettingsCache";
import { useModalShortcut } from "../shortcuts/useModalShortcut";
import { AgentRadioGrid } from "./AgentRadioGrid";
import { CreateMenu } from "./CreateMenu";
import { randomSessionTitle } from "./sessionTitle";
import { useAvailableAgents } from "./useAvailableAgents";
import { NewSessionConfigSelect } from "./NewSessionConfigSelect";
import { NewSessionMcpServers } from "./NewSessionMcpServers";
import { SessionFolderField } from "./SessionFolderField";
import { useNewSessionDraft } from "./useNewSessionDraft";
import { useNewSessionPrompt } from "./useNewSessionPrompt";
import { useRecentFolders } from "./useRecentFolders";
import { useSandboxKeyInfo } from "./useSandboxKeyInfo";
import { useSessionMcpChoices } from "./useSessionMcpChoices";
import "./newSessionModal.css";

interface Props {
  onCancel: () => void;
  onCreate: (input: CreateSessionInput) => Promise<void>;
}

export function NewSessionModal({ onCancel, onCreate }: Props) {
  const prefs = getAppSettingsCache();
  const [agent, setAgent] = useState<AgentKind>(prefs.lastAgent);
  const [sandbox, setSandbox] = useState(false);
  const [repo, setRepo] = useState("");
  const sandboxKeys = useSandboxKeyInfo(sandbox);
  const [cwd, setCwd] = useState(prefs.lastCwd);
  const recentFolders = useRecentFolders();
  const { prompt, setPrompt, clearSavedPrompt } = useNewSessionPrompt();
  const [title, setTitle] = useState(randomSessionTitle);
  const [pin, setPin] = useState(prefs.lastPin);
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
    () => orderAgents(prefs.agentOrder, AGENT_KINDS.filter((kind) => available === null || available.includes(kind))),
    [available, prefs.agentOrder],
  );
  // Fall back when the remembered agent is no longer installed.
  const selectedAgent = sandbox ? "claude" : agentOptions.includes(agent) ? agent : agentOptions[0];
  const draft = useNewSessionDraft(sandbox ? undefined : selectedAgent, cwd, mcpOff);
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
  // Agents that title themselves get the first prompt; Muse Code gets a title.
  const asksPrompt = generatesSessionTitles(selectedAgent);
  // A `!` first switches the prompt to the shell, as in the chat composer: Create runs it in the new session.
  const command = asksPrompt ? shellCommand(prompt) : null;
  const canCreate = !!selectedAgent && (sandbox ? !!sandboxRepository(repo) && !sandboxKeys.missing && command === null : !!cwd.trim()) && (asksPrompt || !!title.trim()) && command !== ""
    && !busy && !draft.updating;

  useEffect(() => {
    const input = fieldRef.current;
    if (!input) return;
    // Typing replaces the random title but adds to a prompt kept from last time.
    if (asksPrompt) input.setSelectionRange(input.value.length, input.value.length);
    else input.select();
    input.focus();
  }, [asksPrompt]);

  const create = async (todo?: true) => {
    if (!canCreate) return;
    const named = command !== null
      ? { shell: command, autoTitle: true }
      : asksPrompt
        ? { prompt: prompt.trim() || undefined, autoTitle: true, todo }
        : { title: title.trim() };
    setBusy(true);
    setError(null);
    try {
      if (sandbox) {
        await onCreate({ agent: "claude", cwd: "", sandboxRepo: repo, pin, ...named });
        clearSavedPrompt();
        return;
      }
      if (!(await window.birdsong.confirmCreateFolder(cwd))) {
        setBusy(false);
        return;
      }
      await patchAppSettings({
        lastAgent: selectedAgent,
        lastCwd: cwd,
        lastPin: pin,
        lastMcpServersOff: mcpOff,
      });
      await onCreate({
        agent: selectedAgent,
        cwd,
        pin,
        mcpServersOff: mcpOff,
        draftId: draft.id,
        ...named,
      });
      clearSavedPrompt();
    } catch (err) {
      setError(ipcErrorMessage(err));
      setBusy(false);
    }
  };

  const createOnEnter = (event: ReactKeyboardEvent) => {
    if (event.key !== "Enter" || event.shiftKey || event.repeat || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void create();
  };

  const speed = draft.options.find((option) => option.category === "speed");

  useModalShortcut("focusPrompt", () => fieldRef.current?.focus());

  return (
    <Modal
      ref={dialogRef}
      className="modal new-session-modal"
      aria-labelledby="new-session-title"
      dismissDisabled={busy}
      onClose={onCancel}
    >
      <h2 id="new-session-title">New agent session</h2>
      {remoteComputer === null && <NewSessionRunIn sandbox={sandbox} busy={busy}
        onChange={(value) => { setSandbox(value); setError(null); }} />}
      {sandbox ? (
        <NewSandboxFields repo={repo} keys={sandboxKeys} busy={busy} onChange={setRepo} onKeyDown={createOnEnter} />
      ) : (
        <>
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
              kind="model"
              label="Model"
              config={draft.options.find((option) => option.category === "model")}
              loading={draft.loading}
              disabled={busy || draft.updating}
              onChange={(value) => void draft.select("model", value)}
            />
            <NewSessionConfigSelect
              kind="effort"
              label="Effort"
              config={draft.options.find((option) => option.category === "thought_level")}
              loading={draft.loading}
              disabled={busy || draft.updating}
              onChange={(value) => void draft.select("thought_level", value)}
            />
            {speed && (
              <NewSessionConfigSelect
                kind="speed"
                label="Speed"
                config={speed}
                loading={draft.loading}
                disabled={busy || draft.updating}
                onChange={(value) => void draft.select("speed", value)}
              />
            )}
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
        </>
      )}
      <label>
        {command !== null ? <span className="new-session-shell-label">{sandbox ? "Ask Claude to run the command without !" : "Shell"}</span> : asksPrompt ? "Prompt" : "Title"}
        {asksPrompt ? (
          <ComposerPrompt
            className={command !== null ? "new-session-prompt shell" : "new-session-prompt"}
            draft={prompt}
            placeholder={sandbox ? "Message Claude in the sandbox…" : "Message the agent… (Enter to send, Shift+Enter for newline, ! for shell)"}
            promptRef={fieldRef}
            commands={draft.commands}
            disabled={busy}
            onDraftChange={setPrompt}
            onPaste={(e) => {
              if (sandbox) return;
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
        <div className="create-button">
          <button type="button" className="btn primary" disabled={!canCreate} onClick={() => void create()}>
            {busy ? "Starting…" : "Create"}
          </button>
          {asksPrompt && !sandbox && (
            <CreateMenu
              disabled={!canCreate}
              todoDisabled={command !== null || !prompt.trim()}
              onCreateTodo={() => void create(true)}
            />
          )}
        </div>
      </div>
    </Modal>
  );
}
