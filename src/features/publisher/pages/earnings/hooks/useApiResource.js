import { useCallback, useEffect, useState } from "react";
import { toEarningsError } from "../model/earningsError";

/**
 * Loads one resource and reloads it when `deps` change or `refetch` is called.
 * `load` receives an AbortSignal and returns the parsed data.
 */
export function useApiResource(load, deps, { initialData = null, errorMessage } = {}) {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ data: initialData, loading: true, error: null });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    queueMicrotask(() => {
      if (active) setState((prev) => ({ data: prev.data, loading: true, error: null }));
    });
    load(controller.signal)
      .then((data) => {
        if (active) setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        if (!active || error?.code === "ERR_CANCELED") return;
        setState({ data: initialData, loading: false, error: toEarningsError(error, errorMessage) });
      });
    return () => {
      active = false;
      controller.abort();
    };
    // `load` is rebuilt every render; `deps` says when it really changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey]);

  const refetch = useCallback(() => setReloadKey((value) => value + 1), []);
  return { ...state, refetch };
}
