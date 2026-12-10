import { useCallback, useEffect, useRef, useState } from "react";
import { getEligibility } from "./reportApi";

export default function useReportResource(key, load) {
  const [result, setResult] = useState({});
  const request = useRef(null);

  const refresh = useCallback(async () => {
    if (key === null) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setResult((current) => ({ key, data: current.key === key ? current.data : null, loading: true }));
    try {
      const data = await load(controller.signal);
      if (!controller.signal.aborted) {
        setResult({ key, data, loading: false });
        return data;
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setResult((current) => ({ key, data: current.data, error, loading: false }));
      }
    }
  }, [key, load]);

  useEffect(() => {
    refresh();
    return () => request.current?.abort();
  }, [refresh]);

  return result.key === key
    ? { ...result, refresh }
    : { data: null, loading: key !== null, refresh };
}

export function useReportEligibility(productId, enabled = true, revision = "") {
  const load = useCallback((signal) => getEligibility(productId, signal), [productId]);
  return useReportResource(enabled ? `${productId ?? "system"}:${revision}` : null, load);
}
