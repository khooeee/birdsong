import type { ToolCallUpdate } from "@agentclientprotocol/sdk/unstable";

/** The text blocks of a tool call's content, one per line. */
export function toolCallText(content: ToolCallUpdate["content"]): string {
  return (content ?? [])
    .flatMap((block) => (block.type === "content" && block.content.type === "text" ? [block.content.text] : []))
    .join("\n");
}
