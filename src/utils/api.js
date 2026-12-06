/**
 * 담당자: 김다윤
 * 날짜: 2026-12-06
 * 기능: 환경별 공통 API 주소를 적용하고 로그인 쿠키를 포함해 서버에 요청합니다.
 */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");

/**
 * 담당자: 김다윤
 * 날짜: 2026-12-06
 * 기능: API 경로에 환경별 서버 주소를 붙이고 요청 옵션을 유지하면서 인증 쿠키를 전달합니다.
 */
export function apiFetch(path, options = {}) {
  if (!path.startsWith("/api/")) {
    throw new Error("API 요청 경로는 /api/로 시작해야 합니다.");
  }
  return fetch(`${API_BASE_URL}${path}`, { ...options, credentials: "include" });
}
