import { useEffect, useRef, useState } from "react";
import type { CronInput } from "../../../shared/cronInput";
import type { CronsSnapshot } from "../../../shared/cronsSnapshot";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";

/** Loads the crons for Settings, tracks the one being edited, and saves each change right away. */
export function useCronsEditor() {
  const [snapshot, setSnapshot] = useState<CronsSnapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // -1 creates a cron; null shows the list.
  const [editing, setEditing] = useState<number | null>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const blocked = busy || !snapshot || snapshot.errors.length > 0;

  useEffect(() => {
    let stopped = false;
    window.birdsong.getCrons().then((result) => {
      if (!stopped) setSnapshot(result);
    }).catch((err) => {
      if (!stopped) setError(ipcErrorMessage(err));
    });
    return () => { stopped = true; };
  }, []);

  const edit = (index: number) => {
    setError(null);
    setEditing(index);
  };

  const cancelEdit = () => {
    setEditing(null);
    setError(null);
    requestAnimationFrame(() => addRef.current?.focus());
  };

  const save = async (crons: CronInput[]) => {
    if (blocked) return;
    setBusy(true);
    setError(null);
    try {
      setSnapshot(await window.birdsong.saveCrons(crons, snapshot.revision));
      cancelEdit();
    } catch (err) {
      setError(ipcErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return { snapshot, busy, blocked, error, setError, editing, edit, cancelEdit, save, addRef };
}
