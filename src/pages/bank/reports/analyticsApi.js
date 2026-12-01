/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 개발 프록시를 통해 정보계 분석 API를 조회하고 HTTP 오류를 전달합니다.
 */
export const analyticsPath = "/analytics-api";

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 전달받은 필터가 있을 때만 쿼리를 붙이고 실패 시 HTTP 오류를 반환합니다.
 */
export async function getAnalytics(path, params = {}, signal) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === "" || value === "all") continue;
    if (Array.isArray(value)) value.forEach((item) => query.append(key, item));
    else query.set(key, value);
  }
  const suffix = query.size ? `?${query}` : "";
  const response = await fetch(`${analyticsPath}${path}${suffix}`, { signal });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const error = new Error(body.fail_reason || `분석 API 요청 실패 (${response.status})`);
    error.status = response.status;
    error.code = body.code;
    throw error;
  }
  return response.json();
}
