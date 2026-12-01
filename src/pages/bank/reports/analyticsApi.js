/**
 * 담당자: 최윤하
 * 날짜: 2026-12-01
 * 기능: 개발 프록시를 통해 정보계 통계 API를 조회하고 HTTP 오류를 전달합니다.
 */
export const analyticsPath = "/analytics-api";

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-01
 * 기능: 지원되는 기간과 필터를 쿼리로 전달하고 실패 시 Mock 대체 없이 오류를 반환합니다.
 */
export async function getAnalytics(path, params, signal) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === "" || value === "all") continue;
    if (Array.isArray(value)) value.forEach((item) => query.append(key, item));
    else query.set(key, value);
  }
  const response = await fetch(`${analyticsPath}${path}?${query}`, { signal });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const error = new Error(body.fail_reason || `분석 API 요청 실패 (${response.status})`);
    error.status = response.status;
    error.code = body.code;
    throw error;
  }
  return response.json();
}
