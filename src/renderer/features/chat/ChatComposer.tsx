import { useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "../../../shared/session";
import type { TranscriptTurn } from "../../../shared/transcript";
import { formatAgentError } from "../../../shared/formatAgentError";
import { hasRunningShell } from "../../../shared/hasRunningShell";
import { isShellTurn } from "../../../shared/isShellTurn";
import { shellCommand } from "../../../shared/shellCommand";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { findBarHasFocus } from "../find/findBarHasFocus";
import { isSandboxStarting } from "../sessions/isSandboxStarting";
import { sessionListKeepsFocus } from "../sessions/sessionListKeepsFocus";
import { ComposerConfigPick } from "./ComposerConfigPick";
import { ComposerPrompt } from "./ComposerPrompt";
import { ComposerResumeNotice } from "./ComposerResumeNotice";
import { applyPromptImagePaste } from "./applyPromptImagePaste";
import { applyComposerHistoryEdit } from "./applyComposerHistoryEdit";
import { applyComposerHistoryKey } from "./applyComposerHistoryKey";
import { emptyComposerHistory, type ComposerHistoryState } from "./composerHistoryState";
import { formatSessionUsage } from "./formatSessionUsage";
import { composerDraftStore } from "./composerDraftStore";
import { useComposerDraft } from "./useComposerDraft";
import { useSendingMessage } from "./useSendingMessage";
import { useSelectSuggestedDraft } from "./useSelectSuggestedDraft";
import { userPromptHistory } from "./userPromptHistory";
import "./composer.css";

export function ChatComposer({
  session,
  turns,
  promptFocus,
  onSend,
  onRunShell,
  onInterrupt,
}: {
  session: Session;
  turns: TranscriptTurn[];
  promptFocus: number;
  onSend: (text: string, revision?: number, messageId?: string) => Promise<void>;
  onRunShell: (command: string, revision?: number) => Promise<void>;
  onInterrupt: () => void;
}) {
  const draft = useComposerDraft(session.id);
  const ownDraft = composerDraftStore.ownText(session.id);
  const [sending, setSending] = useState<ReadonlySet<string>>(() => new Set());
  const [historyState, setHistoryState] = useState<ComposerHistoryState>(emptyComposerHistory);
  const [sendError, setSendError] = useState<{ sessionId: string; message: string } | null>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const previousSession = useRef({ id: session.id, status: session.status });
  const history = useMemo(() => userPromptHistory(turns), [turns]);
  const running = session.status === "running";
  const activeTurn = running
    ? turns.findLast((turn) => turn.status === "running" && !turn.user?.queued && !isShellTurn(turn))
    : undefined;
  const canSteer = session.supportsSteering && activeTurn?.user !== null;
  // A `!` first switches the composer to the shell: it runs on the Mac and never prompts the agent.
  const command = shellCommand(draft);
  const shellRunning = useMemo(() => hasRunningShell(turns), [turns]);
  const sendingMessage = useSendingMessage(session.id, turns);
  const sandboxStarting = isSandboxStarting(session);
  const showStop = (running || shellRunning || !!sendingMessage || sandboxStarting) && !draft.trim();
  const stopLabel = shellRunning ? "Stop command" : sendingMessage && !running ? "Stop sending"
    : sandboxStarting ? "Stop setup" : "Stop agent";
  const stopHint = useKeybindingHints()("stopAgent", stopLabel);
  const sendLabel = showStop ? stopHint.tooltip : command !== null ? "Run command" : running
    ? (canSteer ? "Steer agent" : "Queue message")
    : "Send message";
  // Commands don't need the agent, so they run while it connects.
  const canSend = !sending.has(session.id) && !(session.sandbox && command !== null) &&
    (command !== null ? command !== "" : draft.trim() !== "" && session.status !== "connecting");
  const usageLabel = session.usage ? formatSessionUsage(session.usage) : null;
  const { model, effort, speed, faster } = session.modelConfig ?? {};
  const suggestion = session.promptSuggestion;
  // An unsent message already says it in the transcript.
  const sessionError = turns.at(-1)?.user?.unsent?.endsWith(session.error ?? "") ? null : session.error;
  useSelectSuggestedDraft(promptRef, session.id, draft, ownDraft ? undefined : suggestion);

  const setDraftFromUser = (text: string) => {
    setHistoryState((state) => applyComposerHistoryEdit(state, text));
    composerDraftStore.edit(session.id, text);
  };

  const showConfigError = (message: string) => setSendError({ sessionId: session.id, message });

  const send = () => {
    if (!canSend) return;
    const text = draft;
    setSending((current) => new Set(current).add(session.id));
    setHistoryState(emptyComposerHistory);
    setSendError(null);
    const verb = command !== null ? "run" : "send";
    const messageId = crypto.randomUUID();
    const message = command === null ? { id: messageId, role: "user" as const, text, at: Date.now() } : undefined;
    void composerDraftStore.submit(session.id, text, message, (revision) =>
      command !== null ? onRunShell(command, revision) : onSend(text, revision, messageId),
    ).catch((error: unknown) => {
      setSendError({ sessionId: session.id, message: `Could not ${verb} “${text}”: ${formatAgentError(error)}` });
    }).finally(() => {
      setSending((current) => {
        const remaining = new Set(current);
        remaining.delete(session.id);
        return remaining;
      });
    });
  };

  const promptFocusSeen = useRef(promptFocus);
  useEffect(() => {
    if (promptFocusSeen.current === promptFocus) return;
    promptFocusSeen.current = promptFocus;
    promptRef.current?.focus();
  }, [promptFocus]);

  useEffect(() => {
    setHistoryState(emptyComposerHistory);
  }, [session.id]);

  useEffect(() => {
    // A tab whose find bar had focus when it was left gets it back instead.
    const frame = requestAnimationFrame(() => {
      if (!findBarHasFocus() && !sessionListKeepsFocus(session.id)) promptRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [session.id]);

  useEffect(() => {
    const previous = previousSession.current;
    if (previous.id === session.id && previous.status === "connecting" && session.status === "ready" &&
        !sessionListKeepsFocus(session.id)) {
      promptRef.current?.focus();
    }
    previousSession.current = { id: session.id, status: session.status };
  }, [session.id, session.status]);

  return (
    <div className="composer" data-session-composer="true">
      {(sessionError || sendError?.sessionId === session.id) && (
        <div className="composer-error" role="alert">
          {sessionError}
          {sessionError && sendError?.sessionId === session.id ? " · " : ""}
          {sendError?.sessionId === session.id ? sendError.message : ""}
        </div>
      )}
      {session.resumeAt !== undefined && <ComposerResumeNotice resumeAt={session.resumeAt} onCancel={onInterrupt} />}
      <div className={`composer-box${command !== null ? " shell" : ""}`}>
        <ComposerPrompt
          draft={draft}
          promptRef={promptRef}
          commands={session.slashCommands ?? []}
          onDraftChange={setDraftFromUser}
          placeholder={
            session.status === "connecting"
              ? "Draft your message while the session is being created…"
              : running
                ? `${canSteer ? "Steer the agent" : "Queue a follow-up"}… (Enter to send, Shift+Enter for newline)`
                : session.sandbox ? "Message Claude in the sandbox…" : "Message the agent… (Enter to send, Shift+Enter for newline, ! for shell)"
          }
          onPaste={(e) => {
            if (session.sandbox) return;
            void applyPromptImagePaste({
              event: e.nativeEvent,
              sessionId: session.id,
              draft,
              textarea: e.currentTarget,
              onDraftChange: setDraftFromUser,
              onError: (message) => setSendError({ sessionId: session.id, message }),
            });
          }}
          onKeyDown={(e) => {
            if ((e.key === "ArrowUp" || e.key === "ArrowDown") && !e.metaKey && !e.altKey && !e.ctrlKey && !e.shiftKey) {
              // An untouched suggestion is not the user's text: Up still opens their history.
              const next = applyComposerHistoryKey(historyState, e.key, ownDraft, history, suggestion?.text);
              if (!next) return false;
              setHistoryState(next.state);
              const returning = next.state.index === null;
              const selectSuggestion = returning && !!suggestion;
              composerDraftStore.edit(session.id, returning ? "" : next.draft, selectSuggestion);
              requestAnimationFrame(() => {
                const el = promptRef.current;
                if (!el) return;
                const end = next.draft.length;
                el.setSelectionRange(selectSuggestion ? 0 : end, end);
              });
              return true;
            }
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              send();
              return true;
            }
            return false;
          }}
        />
        <div className="composer-actions">
          {command !== null ? (
            <div className="composer-meta">
              {session.sandbox ? "Ask Claude to run the command without !" :
                <><span className="composer-shell-label">Shell</span>{" · "}{session.cwd}</>}
            </div>
          ) : (
            <div className="composer-meta">
              {session.agent}
              {model && (
                <ComposerConfigPick key={`model-${session.id}`} sessionId={session.id} kind="model" label={model}
                  onError={showConfigError} />
              )}
              {effort && (
                <ComposerConfigPick key={`effort-${session.id}`} sessionId={session.id} kind="effort"
                  label={`${effort.toLowerCase()} effort`} onError={showConfigError} />
              )}
              {speed && (
                <ComposerConfigPick key={`speed-${session.id}`} sessionId={session.id} kind="speed"
                  label={`${speed.toLowerCase()} speed`} highlighted={faster} onError={showConfigError} />
              )}
              {" · "}{session.status === "connecting" ? "Creating" : session.status}
              {usageLabel ? (
                <>
                  {" · "}
                  <span className="composer-usage" data-tooltip={usageLabel.detail}>
                    {usageLabel.percent}
                  </span>
                </>
              ) : null}
            </div>
          )}
          <button
            type="button"
            className="btn primary composer-send"
            aria-label={sendLabel}
            data-tooltip={sendLabel}
            data-tooltip-align="center"
            disabled={!showStop && !canSend}
            onClick={showStop ? onInterrupt : send}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              {showStop ? (
                <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
              ) : (
                <path d="M12 19V5M5 12l7-7 7 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              )}
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
