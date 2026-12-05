import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { PlanningMode } from "../../shared/planningMode";
import { planModeOption } from "./planModeOption";

export class PlanModeConfig {
  private choice: ReturnType<typeof planModeOption> = null;
  private previous: PlanningMode | undefined;
  private restoring = false;

  constructor(
    private readonly setOption: (id: string, value: string) => Promise<void>,
    private readonly report: (available: boolean, mode?: PlanningMode) => void,
  ) {}

  snapshot(): PlanningMode | undefined {
    return this.active ? this.previous : undefined;
  }

  get active(): boolean {
    return !!this.choice && this.choice.option.currentValue === this.choice.plan.value;
  }

  get available(): boolean {
    return this.choice !== null;
  }

  note(options: acp.SessionConfigOption[]): void {
    this.noteChoice(planModeOption(options));
  }

  noteCurrentMode(modeId: string): void {
    const choice = this.choice;
    // Legacy mode notifications are separate from Codex's collaboration mode.
    if (!choice || choice.option.id === "collaboration_mode") return;
    if (choice.plan.value !== modeId && !choice.other.some(({ value }) => value === modeId)) return;
    this.noteChoice({ ...choice, option: { ...choice.option, currentValue: modeId } });
  }

  private noteChoice(choice: ReturnType<typeof planModeOption>): void {
    const old = this.choice;
    const before = this.snapshot();
    this.choice = choice;
    if (this.choice) {
      const { option, other } = this.choice;
      const previous = this.active && this.previous?.configId === option.id &&
        other.some(({ value }) => value === this.previous?.previousValue)
        ? this.previous.previousValue
        : other.find(({ value }) => value === option.currentValue)?.value
          ?? other.find(({ value }) => /(^|#)default$/i.test(value))?.value ?? other[0]!.value;
      if (this.previous?.configId !== option.id || this.previous.previousValue !== previous) {
        this.previous = { configId: option.id, previousValue: previous };
      }
    }
    if (!this.restoring && (!!old !== !!this.choice || before !== this.snapshot())) this.replay();
  }

  replay(): void {
    this.report(this.available, this.snapshot());
  }

  async restore(mode: PlanningMode, loadConfig: () => Promise<void>): Promise<void> {
    this.restoring = true;
    try {
      await loadConfig();
      if (this.choice?.option.id !== mode.configId) throw new Error("The agent no longer offers the saved Plan mode");
      await this.setActive(true);
      if (this.choice?.other.some(({ value }) => value === mode.previousValue)) this.previous = mode;
    } finally {
      this.restoring = false;
    }
    this.replay();
  }

  async setActive(active: boolean): Promise<void> {
    if (!this.choice || !this.previous) throw new Error("The agent doesn't offer Plan mode");
    if (this.active === active) return;
    const value = active ? this.choice.plan.value : this.previous.previousValue;
    await this.setOption(this.choice.option.id, value);
    if (this.choice?.option.currentValue !== value) throw new Error("The agent did not switch to the selected mode");
  }
}
