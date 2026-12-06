/**
 * 담당자: 김다윤
 * 날짜: 2026-12-06
 * 기능: 기존 화면의 API 요청에 공통 서버 주소와 인증 쿠키 전달 설정을 적용합니다.
 */
import { apiFetch } from "@/utils/api.js";
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 대시보드 API를 처음 열 때와 정해진 간격마다 다시 읽고, 탭이 숨겨지면 멈췄다가 돌아오면 바로 다시 읽습니다.
 */
import { useCallback, useEffect, useRef, useState } from "react";

async function getJson(url) {
  const response = await apiFetch(url, {});
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "데이터를 불러오지 못했습니다.");
  return result;
}

/**
 * url이 null이면 읽지 않습니다. intervalMs마다 다시 읽고, 읽는 중에는 겹쳐 요청하지 않습니다.
 * 반환: { data, error, loading, refreshedAt, reload }
 */
export default function useLiveData(url, intervalMs = 5000) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(url));
  const [refreshedAt, setRefreshedAt] = useState(null);
  const busy = useRef(false);
  const current = useRef(url);
  current.current = url;

  const reload = useCallback(async () => {
    const target = current.current;
    if (!target || busy.current) return;
    busy.current = true;
    try {
      const result = await getJson(target);
      if (current.current !== target) return;
      setData(result);
      setError("");
      setRefreshedAt(new Date());
    } catch (e) {
      if (current.current === target) setError(e.message);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!url) return undefined;
    setLoading(true);
    reload();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") reload();
    }, intervalMs);
    const onVisible = () => document.visibilityState === "visible" && reload();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [url, intervalMs, reload]);

  return { data, error, loading, refreshedAt, reload };
}
