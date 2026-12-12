import { useEffect, useMemo, useRef, useState } from "react";
import type { ConfigMenuCategory } from "../../../shared/configMenuCategory";
import type { Session } from "../../../shared/session";
import type { TranscriptTurn } from "../../../shared/transcript";
import { formatAgentError } from "../../../shared/formatAgentError";
import { hasRunningShell } from "../../../shared/hasRunningShell";
import { isShellTurn } from "../../../shared/isShellTurn";
import { shellCommand } from "../../../shared/shellCommand";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { findBarHasFocus } from "../find/findBarHasFocus";
import { sessionListKeepsFocus } from "../sessions/sessionListKeepsFocus";
import { ComposerPrompt } from "./ComposerPrompt";
import { ComposerResumeNotice } from "./ComposerResumeNotice";
import { applyPromptImagePaste } from "./applyPromptImagePaste";
import { applyComposerHistoryEdit } from "./applyComposerHistoryEdit";
import { applyComposerHistoryKey } from "./applyComposerHistoryKey";
import { emptyComposerHistory, type ComposerHistoryState } from "./composerHistoryState";
import { formatSessionUsage } from "./formatSessionUsage";
import { composerDraftStore } from "./composerDraftStore";
import { useComposerDraft } from "./useComposerDraft";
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
  onSend: (text: string, revision?: number) => Promise<void>;
  onRunShell: (command: string, revision?: number) => Promise<void>;
  onInterrupt: () => void;
}) {
  const draft = useComposerDraft(session.id);
  const ownDraft = composerDraftStore.ownText(session.id);
  const [sending, setSending] = useState<ReadonlySet<string>>(() => new Set());
  const [historyState, setHistoryState] = useState<ComposerHistoryState>(emptyComposerHistory);
  const [sendError, setSendError] = useState<{ sessionId: string; message: string } | null>(null);
  const [changingPlan, setChangingPlan] = useState<string | null>(null);
  const planning = !!session.planningMode;
  const settingPlan = changingPlan === session.id;
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const previousSession = useRef({ id: session.id, status: session.status });
  const history = useMemo(() => userPromptHistory(turns), [turns]);
  const running = session.status === "running";
  const activeTurn = running
    ? turns.findLast((turn) => turn.status === "running" && !turn.user?.queued && !isShellTurn(turn))
    : undefined;
  const canSteer = session.supportsSteering && !planning && activeTurn?.user !== null;
  // A `!` first switches the composer to the shell: it runs on the Mac and never prompts the agent.
  const command = shellCommand(draft);
  const shellRunning = useMemo(() => hasRunningShell(turns), [turns]);
  const showStop = (running || shellRunning) && !draft.trim();
  const stopHint = useKeybindingHints()("stopAgent", shellRunning ? "Stop command" : "Stop agent");
  const sendLabel = showStop ? stopHint.tooltip : command !== null ? "Run command" : running
    ? (canSteer ? "Steer agent" : "Queue message")
    : "Send message";
  // Commands don't need the agent, so they run while it connects.
  const canSend = !sending.has(session.id) &&
    (command !== null ? command !== "" : draft.trim() !== "" && session.status !== "connecting" && !settingPlan);
  const usageLabel = session.usage ? formatSessionUsage(session.usage) : null;
  const { model, effort } = session.modelConfig ?? {};
  const suggestion = session.promptSuggestion;
  useSelectSuggestedDraft(promptRef, session.id, draft, ownDraft ? undefined : suggestion);

  const setDraftFromUser = (text: string) => {
    setHistoryState((state) => applyComposerHistoryEdit(state, text));
    composerDraftStore.edit(session.id, text);
  };

  /** Clickable model/effort label that opens the agent's picker. */
  const configPick = (category: ConfigMenuCategory, label: string | undefined) => {
    if (!label) return null;
    const openMenu = () => {
      void window.birdsong.showConfigMenu(session.id, category).catch((error: unknown) => {
        setSendError({ sessionId: session.id, message: `Could not change ${label}: ${formatAgentError(error)}` });
      });
    };
    return (
      <>
        {" · "}
        <button type="button" className="composer-meta-pick" onClick={openMenu}>{label}</button>
      </>
    );
  };

  const togglePlan = async () => {
    setChangingPlan(session.id);
    setSendError(null);
    try {
      await window.birdsong.setPlanningMode(session.id, !planning);
    } catch (error) {
      setSendError({ sessionId: session.id, message: `Could not change Plan mode. ${formatAgentError(error)}` });
    } finally {
      setChangingPlan((id) => id === session.id ? null : id);
    }
  };

  const send = () => {
    if (!canSend) return;
    const text = draft;
    setSending((current) => new Set(current).add(session.id));
    setHistoryState(emptyComposerHistory);
    setSendError(null);
    const verb = command !== null ? "run" : "send";
    void composerDraftStore.submit(session.id, text, (revision) =>
      command !== null ? onRunShell(command, revision) : onSend(text, revision),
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
    <div className="composer">
      {(session.error || sendError?.sessionId === session.id) && (
        <div className="composer-error" role="alert">
          {session.error}
          {session.error && sendError?.sessionId === session.id ? " · " : ""}
          {sendError?.sessionId === session.id ? sendError.message : ""}
        </div>
      )}
      {session.resumeAt !== undefined && <ComposerResumeNotice resumeAt={session.resumeAt} onCancel={onInterrupt} />}
      <div className={`composer-box${command !== null ? " shell" : ""}${planning ? " planning" : ""}`}>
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
                : planning ? "Describe or revise the plan…"
                  : "Message the agent… (Enter to send, Shift+Enter for newline, ! for shell)"
          }
          onPaste={(e) => {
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
              <span className="composer-shell-label">Shell</span>{" · "}{session.cwd}
            </div>
          ) : (
            <div className="composer-meta">
              {session.supportsPlanning && (
                <button
                  type="button"
                  className="composer-plan"
                  aria-label="Plan mode"
                  aria-pressed={planning}
                  disabled={running || settingPlan || session.status === "connecting"}
                  onClick={() => void togglePlan()}
                >
                  {planning ? "Plan mode" : "Plan"}
                </button>
              )}
              {session.agent}
              {configPick("model", model)}
              {configPick("thought_level", effort && `${effort.toLowerCase()} effort`)}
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
