import { useCallback, useEffect, useState } from "react";
import { walletApi } from "../api/walletApi";
import { toCommerceError } from "../model/commerceError";
import { parseWalletPageEnvelope } from "../model/walletContract";

const emptyPage = (page, pageSize) => ({
  items: [],
  totalItems: 0,
  page,
  pageSize,
  totalPages: 0,
});

/** The signed-in user's wallet history (newest first, as returned by the API). */
export function useMyWalletTransactions({ page, limit }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState(() => ({
    data: emptyPage(page, limit),
    loading: true,
    error: null,
  }));

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    queueMicrotask(() => {
      if (active) setState({ data: emptyPage(page, limit), loading: true, error: null });
    });

    walletApi
      .getMine({ page, limit, signal: controller.signal })
      .then((response) => parseWalletPageEnvelope(response.data))
      .then((data) => {
        if (active) setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        if (!active || error?.code === "ERR_CANCELED") return;
        setState({
          data: emptyPage(page, limit),
          loading: false,
          error: toCommerceError(error, "Unable to load your wallet history."),
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [limit, page, reloadKey]);

  const refetch = useCallback(() => setReloadKey((value) => value + 1), []);
  return { ...state, refetch };
}
