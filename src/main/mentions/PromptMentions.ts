import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { Session } from "../../shared/session";

/** What a prompt's `@` mentions point at, found when it is delivered. */
export interface PromptMentions {
  /** Files and folders that exist, as ACP resource links. */
  links: Array<Extract<acp.ContentBlock, { type: "resource_link" }>>;
  /** Other Birdsong sessions, named by title. */
  sessions: Array<Pick<Session, "id" | "title" | "agent" | "cwd">>;
}
