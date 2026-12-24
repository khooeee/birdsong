import type { AnttState } from "./anttToken";

/** What Rattle carries from one token or line to the next. Kept flat, because CodeMirror copies it one level deep. */
export interface RattleState extends AnttState {
  /** Open block comments, which nest. */
  commentDepth: number;
  /** What ends the open string, such as `"` or `"##`. */
  stringEnd: string | null;
  /** The open string has no escapes, as in `r"\d+"`. */
  isRawString: boolean;
  /** Open brackets of an attribute, counting its own. */
  attributeDepth: number;
  /** Set from a contract word or `ghost` until its AnTT ends. Ghost items may have two blocks: `: { type } = { value }`. */
  awaitsAntt: "contract" | "ghost" | null;
  /** Open braces of an AnTT block, counting its own. */
  anttDepth: number;
  /** For each open bracket, the indentation of the line it is on. */
  indents: number[];
}
