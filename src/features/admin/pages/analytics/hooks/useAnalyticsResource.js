import { useCallback, useEffect, useState } from "react";
import { toAdminAnalyticsError } from "../model/adminAnalyticsError";

/**
 * Một tài nguyên analytics chỉ đọc: gọi, kiểm hợp đồng, nuốt lỗi huỷ, cho phép tải lại.
 *
 * Ba endpoint của trang này khác nhau đúng ba thứ — hàm gọi, hàm kiểm, giá trị rỗng — nên
 * ba bản hook sao chép chỉ khiến một lần sửa phải sửa ba chỗ.
 *
 * `emptyValue` phải ỔN ĐỊNH theo tham chiếu giữa các lần render, nếu không effect sẽ tự
 * kích hoạt lại vô hạn: truyền hằng số hoặc giá trị đã useMemo.
 */
export function useAnalyticsResource({
  fetcher,
  parse,
  emptyValue,
  query,
  enabled = true,
  errorMessage,
}) {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState(() => ({
    data: emptyValue,
    loading: enabled,
    error: null,
  }));

  useEffect(() => {
    if (!enabled) {
      queueMicrotask(() => setState({ data: emptyValue, loading: false, error: null }));
      return undefined;
    }

    const controller = new AbortController();
    let active = true;
    queueMicrotask(() => {
      if (active) setState({ data: emptyValue, loading: true, error: null });
    });

    fetcher({ params: query, signal: controller.signal })
      .then((response) => parse(response.data))
      .then((data) => {
        if (active) setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        // Huỷ request không phải lỗi: nó là effect trước bị dọn khi bộ lọc đổi.
        if (!active || error?.code === "ERR_CANCELED") return;
        setState({
          data: emptyValue,
          loading: false,
          error: toAdminAnalyticsError(error, errorMessage),
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [enabled, query, reloadKey, fetcher, parse, emptyValue, errorMessage]);

  const refetch = useCallback(() => setReloadKey((value) => value + 1), []);
  return { ...state, refetch };
}
