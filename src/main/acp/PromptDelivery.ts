import type { AgentKind } from "../../shared/agentKind";

/** Steer outcomes include a completion; prompt mode must be started by the caller after opening a turn. */
type DeliveryDecision =
  | { mode: "injected" | "startedNewTurn"; completion: Promise<void> }
  | { mode: "prompt" };

type SteeringMethod = "_session/steering" | "_x.ai/interject";
type SteeringStyle = SteeringMethod | "midTurnPrompt" | null;

interface Options {
  agent: AgentKind;
  isRunning: () => boolean;
  prompt: (text: string, id: string) => Promise<void>;
  steer: (method: SteeringMethod, text: string) => Promise<"injected" | "startedNewTurn" | "promptRequired">;
  /** Send a prompt into the running turn without waiting for it. */
  injectPrompt: (text: string) => void;
  onSupport: (supported: boolean) => void;
}

function steeringStyle(agent: AgentKind, metadata: unknown): SteeringStyle {
  if (metadata && typeof metadata === "object") {
    const steering = "steering" in metadata ? metadata.steering : null;
    if (steering && typeof steering === "object" && "supported" in steering && steering.supported === true) {
      return "_session/steering";
    }
    if ("cognition.ai/midTurnPrompts" in metadata && metadata["cognition.ai/midTurnPrompts"] === true) {
      return "midTurnPrompt";
    }
  }
  // Neither CLI advertises its native steering mechanism in ACP initialize.
  if (agent === "antigravity") return "midTurnPrompt";
  if (agent === "grok") return "_x.ai/interject";
  return null;
}

export class PromptDelivery {
  private style: SteeringStyle = null;
  private dispatch = Promise.resolve();

  constructor(private options: Options) {}

  configure(metadata: unknown): void {
    this.style = steeringStyle(this.options.agent, metadata);
    this.options.onSupport(this.style !== null);
  }

  send(text: string, id: string): Promise<void> {
    return this.enqueue(text).then((decision) => {
      if (decision.mode === "prompt") return this.options.prompt(text, id);
      return decision.completion;
    });
  }

  /**
   * Resolve once delivery is decided. Prompt mode does not start the agent
   * request — the caller must open a turn first, then call `startPrompt`. `queue` skips steering, so the prompt
   * waits behind a running turn as its own.
   */
  enqueue(text: string, queue = false): Promise<DeliveryDecision> {
    // Serialize delivery decisions, but don't hold this lock for a whole prompt.
    const delivery = this.dispatch.then(() => this.deliver(text, queue));
    this.dispatch = delivery.then(() => undefined, () => undefined);
    return delivery;
  }

  startPrompt(text: string, id: string): Promise<void> {
    return this.options.prompt(text, id);
  }

  private async deliver(text: string, queue: boolean): Promise<DeliveryDecision> {
    if (queue || !this.style || !this.options.isRunning()) return { mode: "prompt" };
    if (this.style === "midTurnPrompt") {
      this.options.injectPrompt(text);
      return { mode: "injected", completion: Promise.resolve() };
    }
    try {
      const outcome = await this.options.steer(this.style, text);
      if (outcome === "promptRequired") return { mode: "prompt" };
      return { mode: outcome, completion: Promise.resolve() };
    } catch (error) {
      if (!error || typeof error !== "object" || !("code" in error) || error.code !== -32601) throw error;
      // The installed agent has no such method. Queue this message and future ones on this connection.
      this.style = null;
      this.options.onSupport(false);
      return { mode: "prompt" };
    }
  }
}
