/** What the transcript edit context menu offers beyond Copy, read from the DOM under the cursor. */
export interface EditContextMenuOptions {
  link?: string;
  code?: string;
  /** Message markdown for Copy Message. */
  markdown?: string;
  canCopy?: boolean;
  canFind?: boolean;
  turnDetails?: { turnId: string; eventId: string };
}
