import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { AgentKind } from "../../shared/agentKind";
import type { PlanModeConfig } from "./PlanModeConfig";
import type { TurnBuilder } from "./TurnBuilder";
import type { PromptRunner } from "./PromptRunner";
import { isRecord } from "../../shared/isRecord";
import { planReviewPermission } from "./planReviewPermission";

export class SessionPlanning {
  private proposal: { turnId: string; text: string } | null = null;
  private draft: { turnId: string; text: string } | null = null;
  private changing = false;

  constructor(
    private readonly agent: AgentKind,
    private readonly mode: PlanModeConfig,
    private readonly turns: TurnBuilder,
    private readonly sessionId: () => string | null,
  ) {}

  get changingMode(): boolean {
    return this.changing;
  }

  get active(): boolean {
    return this.mode.active;
  }

  /** Devin asks for approval by tool id only. Its plan-file update supplies the Markdown. */
  captureDraft(update: acp.SessionUpdate): void {
    if (this.agent !== "devin" || !this.mode.active) return;
    if (update.sessionUpdate !== "tool_call" || update._meta?.["cognition.ai/isPlanFileEdit"] !== true) return;
    const turnId = this.turns.activeTurnId();
    const input = update.rawInput;
    if (turnId && isRecord(input) && typeof input.content === "string" && input.content.trim()) {
      this.draft = { turnId, text: input.content.trim() };
    }
  }

  review(params: acp.RequestPermissionRequest, record: boolean): acp.RequestPermissionResponse | undefined {
    const review = planReviewPermission(this.agent, this.mode.active, params);
    if (!review) return undefined;
    const turnId = this.turns.activeTurnId();
    if (record && turnId) {
      const draft = this.draft?.turnId === turnId ? this.draft.text : "";
      this.proposal = { turnId, text: review.text || draft };
    }
    return review.response;
  }

  hasReview(turnId: string | null): boolean {
    return !!this.proposal && this.proposal.turnId === turnId;
  }

  /** A rejected review can still be a successful planning turn. */
  complete(turnId: string): void {
    const sessionId = this.sessionId();
    const proposal = this.proposal?.turnId === turnId ? this.proposal : null;
    if (proposal) this.proposal = null;
    if (this.draft?.turnId === turnId) this.draft = null;
    if (!sessionId || !this.mode.active) return;
    if (!proposal && (this.agent === "claude" || this.agent === "codex")) return;
    this.turns.markPlan(turnId, sessionId, proposal?.text);
  }

  setActive(active: boolean, busy: boolean): Promise<void> {
    return this.changeMode(busy, () => this.mode.setActive(active));
  }

  build(eventId: string, runner: PromptRunner): Promise<string> {
    return this.changeMode(runner.busy, async () => {
      const plan = this.turns.latestPlan(this.sessionId());
      if (!this.mode.active || plan?.id !== eventId) throw new Error("This plan is no longer current");
      await this.mode.setActive(false);
      // Include the exact approved version, including plans that only arrived as tool input.
      return runner.prompt(`Implement this plan:\n\n${plan.text}`, {
        wait: false,
        displayText: "Implement the plan above.",
      });
    });
  }

  private async changeMode<T>(busy: boolean, change: () => Promise<T>): Promise<T> {
    if (this.changing || busy) throw new Error("Wait for the current turn to finish");
    this.changing = true;
    try {
      return await change();
    } finally {
      this.changing = false;
    }
  }
}
