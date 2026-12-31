import type { ToolCallUpdate } from "@agentclientprotocol/sdk/unstable";
import { isRecord } from "../../../shared/isRecord";
import { ShellOutputBuffer } from "../../shell/ShellOutputBuffer";
import { toolCallText } from "./toolCallText";

/** Command output that agents stream on the tool call itself, by tool call id. */
export class ToolCallOutputs {
  private readonly buffers = new Map<string, ShellOutputBuffer>();

  note({ toolCallId, content, _meta }: ToolCallUpdate): void {
    if (!isRecord(_meta)) return;
    // Codex sends what is new. A command can move to the background later, so this is kept from its start.
    const delta = _meta.terminal_output_delta;
    if (isRecord(delta) && typeof delta.data === "string") {
      const buffer = this.buffers.get(toolCallId) ?? new ShellOutputBuffer();
      buffer.append(delta.data);
      this.buffers.set(toolCallId, buffer);
      return;
    }
    // Devin sends everything so far each time, and both send the whole output with the exit.
    if (_meta["cognition.ai/terminalPreview"] !== true && !isRecord(_meta.terminal_exit)) return;
    const text = toolCallText(content);
    if (!text) return;
    const buffer = new ShellOutputBuffer();
    buffer.append(text);
    this.buffers.set(toolCallId, buffer);
  }

  has(toolCallId: string | undefined): boolean {
    return !!toolCallId && this.buffers.has(toolCallId);
  }

  text(toolCallId: string | undefined): string {
    return (toolCallId && this.buffers.get(toolCallId)?.text()) || "";
  }

  drop(toolCallId: string): void {
    this.buffers.delete(toolCallId);
  }
}
