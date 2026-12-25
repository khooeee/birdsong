import { useEffect, useRef, useState } from "react";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";

/**
 * Loads a saved list for Settings, tracks the entry being edited, and saves each change right away. `read` and
 * `write` must be stable.
 */
export function useListEditor<Entry, Snapshot extends { revision: string; errors: string[] }>(
  read: () => Promise<Snapshot>,
  write: (entries: Entry[], revision: string) => Promise<Snapshot>,
) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // -1 creates an entry; null shows the list.
  const [editing, setEditing] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);
  const addRef = useRef<HTMLButtonElement>(null);
  const blocked = busy || !snapshot || snapshot.errors.length > 0;

  useEffect(() => {
    let stopped = false;
    read().then((result) => {
      if (!stopped) setSnapshot(result);
    }).catch((err) => {
      if (!stopped) setError(ipcErrorMessage(err));
    });
    return () => { stopped = true; };
  }, [read]);

  const edit = (index: number) => {
    setError(null);
    setEditing(index);
  };

  const cancelEdit = () => {
    setEditing(null);
    setDirty(false);
    setError(null);
    requestAnimationFrame(() => addRef.current?.focus());
  };

  const run = async (action: (current: Snapshot) => Promise<void>) => {
    if (blocked) return;
    setBusy(true);
    setError(null);
    try {
      await action(snapshot);
    } catch (err) {
      setError(ipcErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const save = (entries: Entry[]) => run(async ({ revision }) => {
    setSnapshot(await write(entries, revision));
    cancelEdit();
  });

  return { snapshot, busy, blocked, error, setError, editing, dirty, setDirty, edit, cancelEdit, save, run, addRef };
}
