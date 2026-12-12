import { useCallback, useEffect, useState } from "react";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";

type State<T> = { items: T[]; loading: boolean; error: string | null };

/** Keep the last successful list available if a refresh fails. */
export function useInworldCatalog<T>(enabled: boolean, list: (refresh: boolean) => Promise<T[]>) {
  const [state, setState] = useState<State<T>>({ items: [], loading: false, error: null });

  const load = useCallback((refresh: boolean) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    list(refresh).then(
      (items) => setState({ items, loading: false, error: null }),
      (error: unknown) => setState((prev) => ({ ...prev, loading: false, error: ipcErrorMessage(error) })),
    );
  }, [list]);

  useEffect(() => {
    if (enabled) load(false);
  }, [enabled, load]);

  const refresh = useCallback(() => load(true), [load]);
  return { ...state, refresh };
}
