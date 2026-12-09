/**
 * 담당자: 최윤하
 * 날짜: 2026-12-10
 * 기능: 대체 계획이 빠르게 완료되면 분석 진행 상태를 잠시 유지합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 금융 AI 대화별 문맥 토큰을 메모리에 보관하고 채팅 응답 상태에 따라 갱신합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 채팅 요청에 직전 문맥을 전달하고 종료되거나 만료된 문맥을 초기화합니다.
 */
const LOCAL_PLAN_MINIMUM_MS = 1400;

function waitForLoading(delay, signal) {
  if (delay <= 0 || signal?.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", finish);
      resolve();
    };
    const timer = setTimeout(finish, delay);
    signal?.addEventListener("abort", finish, { once: true });
  });
}

export function createFinancialChatSession(fetchChat) {
  let contextToken;
  let conversation = 0;

  return {
    reset() {
      contextToken = undefined;
      conversation += 1;
    },

    async ask(question, signal) {
      const startedAt = performance.now();
      const requestConversation = conversation;
      const response = await fetchChat("/api/reports/analytics/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, context_token: contextToken }),
        signal,
      });
      const current = () => requestConversation === conversation && !signal?.aborted;
      if (response.status === 401 || response.status === 403) {
        if (current()) contextToken = undefined;
        throw new Error(
          response.status === 401
            ? "금융 AI를 사용하려면 다시 로그인해 주세요."
            : "은행 리포트 조회 권한이 필요합니다.",
        );
      }
      const body = await response.json().catch(() => null);
      if (response.status === 409) {
        if (current()) contextToken = undefined;
        return {
          status: "clarify",
          summary: "이전 대화 문맥을 이어갈 수 없습니다. 조회할 대상과 기간을 다시 입력해 주세요.",
        };
      }
      if ([502, 503, 504].includes(response.status)) {
        throw new Error("지금은 금융 분석을 이용하기 어렵습니다. 잠시 후 다시 시도해 주세요.");
      }
      if (typeof body?.summary !== "string") {
        throw new Error("분석 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.");
      }
      if (response.ok && ["success", "partial"].includes(body.status)) {
        if (current() && body.metadata?.used_local_plan) {
          await waitForLoading(LOCAL_PLAN_MINIMUM_MS - (performance.now() - startedAt), signal);
        }
        if (current()) {
          const next = body.metadata?.context_token;
          if (typeof next === "string" && next.length > 0) contextToken = next;
        }
      }
      // 화면 상태에는 대화 문맥 토큰을 보관하지 않습니다.
      if (body.metadata && Object.hasOwn(body.metadata, "context_token")) {
        const metadata = { ...body.metadata };
        delete metadata.context_token;
        return { ...body, metadata };
      }
      return body;
    },
  };
}
