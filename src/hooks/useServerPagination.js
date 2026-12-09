/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 페이지 전환 중 같은 조회 조건의 기존 행을 유지하는 옵션으로 목록 높이 급감을 방지합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 서버가 제공하는 목록 페이지를 교체하고 조회 범위를 벗어난 페이지를 보정합니다.
 */
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../utils/api.js";
import { DEFAULT_PAGE_SIZE, lastPageIndex } from "../utils/pagination.js";

export default function useServerPagination(
  scope,
  load,
  revision,
  pollMs = 0,
  { keepPreviousData = false } = {},
) {
  const [position, setPosition] = useState({ scope, page: 0, pageSize: DEFAULT_PAGE_SIZE });
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const { pageSize } = position;
  const page = position.scope === scope ? position.page : 0;
  if (position.scope !== scope) setPosition({ scope, page: 0, pageSize });

  useEffect(() => {
    if (scope == null) return;
    const request = new AbortController();
    let busy = false;
    async function refresh() {
      if (busy) return;
      busy = true;
      try {
        const data = await load(page, pageSize, request.signal);
        if (request.signal.aborted) return;
        const last = lastPageIndex(data.total, pageSize);
        if (page > last) {
          setPosition({ scope, page: last, pageSize });
          return;
        }
        setResult({
          scope,
          page,
          pageSize,
          revision,
          attempt,
          data,
          total: data.total,
          refreshedAt: new Date(),
        });
      } catch (error) {
        if (request.signal.aborted) return;
        setResult((current) => ({
          scope,
          page,
          pageSize,
          revision,
          attempt,
          data:
            current?.scope === scope && current.page === page && current.pageSize === pageSize
              ? current.data
              : undefined,
          refreshedAt: current?.scope === scope ? current.refreshedAt : undefined,
          error: error.message,
          total: current?.scope === scope ? current.total : 0,
        }));
      } finally {
        busy = false;
      }
    }
    refresh();
    if (!pollMs) return () => request.abort();
    const refreshVisible = () => document.visibilityState === "visible" && refresh();
    const timer = setInterval(refreshVisible, pollMs);
    document.addEventListener("visibilitychange", refreshVisible);
    window.addEventListener("focus", refreshVisible);
    return () => {
      request.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshVisible);
      window.removeEventListener("focus", refreshVisible);
    };
  }, [scope, page, pageSize, load, revision, pollMs, attempt]);

  const matchingScope = scope != null && result?.scope === scope;
  const matchingPage = matchingScope && result.page === page && result.pageSize === pageSize;
  const visibleData =
    matchingPage || (keepPreviousData && matchingScope && result.pageSize === pageSize)
      ? result.data
      : undefined;
  return {
    page,
    pageSize,
    items: visibleData?.items ?? [],
    data: visibleData,
    refreshedAt: matchingScope ? result.refreshedAt : undefined,
    total: matchingScope ? result.total : 0,
    error: matchingPage ? result.error : undefined,
    loading:
      scope != null &&
      (!matchingPage || result.revision !== revision || result.attempt !== attempt),
    reload: () => setAttempt((value) => value + 1),
    setPage: (nextPage) => setPosition({ scope, page: nextPage, pageSize }),
    setPageSize: (size) => setPosition({ scope, page: 0, pageSize: size }),
  };
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 조회 조건을 유지하며 서버 목록의 현재 페이지를 주기적으로 갱신합니다.
 */
export function useLiveServerPagination(url, intervalMs) {
  const load = useCallback(
    async (page, size, signal) => {
      const query = new URLSearchParams({ page: String(page), size: String(size) });
      const response = await apiFetch(`${url}${url.includes("?") ? "&" : "?"}${query}`, { signal });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "데이터를 불러오지 못했습니다.");
      return data;
    },
    [url],
  );
  return useServerPagination(url, load, undefined, intervalMs);
}
