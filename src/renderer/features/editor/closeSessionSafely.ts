/** Close a session from the UI, first offering to save its files with unsaved edits. */
export async function closeSessionSafely(sessionId: string): Promise<void> {
  const { fileBufferStore } = await import("./fileBufferStore");
  const unsaved = fileBufferStore.dirtyFiles().filter((file) => file.sessionId === sessionId);
  const { resolveUnsavedFiles } = await import("./resolveUnsavedFiles");
  if (!(await resolveUnsavedFiles(unsaved))) return;
  await window.birdsong.closeSession(sessionId);
}
