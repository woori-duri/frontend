/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 실제 시연 프록시를 기본으로 사용하고 명시적 Mock 모드와 세션 오류를 구분합니다.
 */
import { getMockAnswer } from "./aiMock.js";
import { normalizeResponse } from "./aiContract.js";

export const aiMode = import.meta.env.VITE_AI_ANALYTICS_MODE === "mock" ? "mock" : "api";
export const demoLoginPath = "/ai-analytics/demo/login";
const apiPath = import.meta.env.VITE_AI_ANALYTICS_PATH || "/ai-analytics/query";
const timeoutMs = Math.max(190000, Number(import.meta.env.VITE_AI_ANALYTICS_TIMEOUT_MS) || 220000);

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 세션 인증 필요와 요청 실패를 구분하고 실제 요청을 Mock 응답으로 대체하지 않습니다.
 */
export async function askAi(question, signal) {
  if (aiMode === "mock") return normalizeResponse(getMockAnswer(question));
  if (!apiPath || !apiPath.startsWith("/") || apiPath.startsWith("//"))
    throw new Error("AI 분석 API 상대 경로가 설정되지 않았습니다.");
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal?.addEventListener("abort", cancel, { once: true });
  const timer = setTimeout(cancel, timeoutMs);
  try {
    const response = await fetch(apiPath, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ question }),
      signal: controller.signal,
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      if (response.status === 403 && body.detail === "시연 세션 인증이 필요합니다.") {
        const error = new Error(
          "시연 인증 세션이 필요합니다. 인증 화면에서 세션을 시작한 뒤 다시 질문해 주세요.",
        );
        error.code = "DEMO_SESSION_REQUIRED";
        throw error;
      }
      throw new Error(
        response.status === 403
          ? "분석 요청 권한이 없습니다."
          : `AI 분석 요청 실패 (${response.status})`,
      );
    }
    return normalizeResponse(await response.json());
  } catch (error) {
    if (controller.signal.aborted && !signal?.aborted)
      throw new Error("AI 분석 응답 제한 시간을 초과했습니다.");
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}
