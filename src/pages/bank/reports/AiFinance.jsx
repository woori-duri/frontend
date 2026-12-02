/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 시연 세션 인증 안내와 실제 추론 결과를 은행 AI 금융 분석 화면에 표시합니다.
 */
import { useEffect, useRef, useState } from "react";
import { aiMode, askAi, demoLoginPath } from "./aiClient.js";
import { formatValue } from "./aiContract.js";
import AiChart, { DataTable } from "./AiChart.jsx";
import { Panel } from "./ReportUI.jsx";
import "../../../styles/pages/ai-finance.css";

const suggestions = [
  ["기본 결제·정산 통계", "최근 결제액과 거래 건수를 보여줘"],
  ["복합 조건 분석", "업종과 플랫폼별 결제액을 비교해줘"],
  ["미래 예측", "다음 달 결제액을 예측해줘"],
  ["공공데이터 융합", "관광 통계와 숙박 결제를 비교해줘"],
  ["이상징후 탐지", "이상징후 사례를 보여줘"],
  ["입점사·결제 패턴 군집", "결제 패턴 군집을 보여줘"],
  ["금융 업무·용어", "정산 수수료란 무슨 뜻이야?"],
];

const statusLabels = {
  needs_clarification: "추가 정보 필요",
  unsupported: "미지원 요청",
  validation_failed: "스키마 검증 실패",
  insufficient_data: "데이터 부족",
  inference_failed: "모델 추론 실패",
  connection_failed: "모델 연결 실패",
  execution_failed: "분석 엔진 실행 실패",
  forbidden: "권한 부족",
  model_loading: "모델 준비 중",
};

function Answer({ result }) {
  const { metadata, analysis } = result;
  const source =
    metadata.inferenceSource === "LOCAL_MODEL"
      ? result.status === "model_loading"
        ? "온프레미스 모델 준비 중"
        : result.status === "inference_failed"
          ? "온프레미스 추론 실패"
          : "온프레미스 모델 응답"
      : metadata.inferenceSource === "MOCK_MODEL"
        ? "Mock 모델"
        : "모델 출처 미확인";
  const dataSource =
    metadata.dataSource === "MOCK"
      ? "Mock 분석 데이터"
      : metadata.dataSource === "REAL_ANALYTICS_API" || metadata.dataSource === "REAL"
        ? "실제 분석 데이터"
        : metadata.dataSource === "NONE"
          ? "데이터 조회 없음"
          : "데이터 출처 미확인";
  return (
    <div className="ai-answer">
      <div className="ai-answer-label">
        <strong>분석 응답</strong>
        <span>
          {source} · {dataSource}
        </span>
      </div>
      {statusLabels[result.status] && (
        <div className="ai-state-label">{statusLabels[result.status]}</div>
      )}
      {analysis.executionStatus && analysis.executionStatus !== "success" && (
        <div className="ai-state-label">분석 실행: {analysis.executionStatus}</div>
      )}
      <p className="ai-answer-text">{result.answer || "표시할 분석 설명이 없습니다."}</p>
      {result.success && result.kpis.length > 0 && (
        <div className="analytics-kpis">
          {result.kpis.map((item, index) => (
            <div className="analytics-kpi" key={index}>
              <span>{item.label}</span>
              <strong title={formatValue(item.value, item.unit)}>
                {formatValue(item.value, item.unit)}
              </strong>
              {typeof item.changeRate === "number" && (
                <small>변화율 {formatValue(item.changeRate, "percent")}</small>
              )}
            </div>
          ))}
        </div>
      )}
      {result.success && result.insights.length > 0 && (
        <Panel title="핵심 인사이트">
          <ul className="ai-insights">
            {result.insights.map((insight, index) => (
              <li key={index}>{insight}</li>
            ))}
          </ul>
        </Panel>
      )}
      {result.success &&
        result.charts.map((chart, index) => <AiChart key={chart.id || index} spec={chart} />)}
      {result.success &&
        result.tables.map((table, index) => (
          <Panel title={table.title || "상세 데이터"} key={index}>
            <DataTable title={table.title} columns={table.columns} rows={table.rows} />
          </Panel>
        ))}
      {(result.period ||
        result.filters ||
        analysis.tool ||
        Object.keys(analysis.arguments).length > 0 ||
        metadata.warnings.length > 0) && (
        <details className="analytics-disclosure ai-provenance">
          <summary>분석 기준·도구·한계</summary>
          {result.period && (
            <p>
              분석 기간: {String(result.period.start_date ?? "—")} ~{" "}
              {String(result.period.end_date ?? "—")}
            </p>
          )}
          {result.filters && (
            <p>
              필터:{" "}
              {Object.entries(result.filters)
                .map(([key, value]) => `${key} ${String(value)}`)
                .join(" · ")}
            </p>
          )}
          {analysis.tool && <p>분석 도구: {analysis.tool}</p>}
          {Object.keys(analysis.arguments).length > 0 && (
            <p>
              분석 조건:{" "}
              {Object.entries(analysis.arguments)
                .map(([key, value]) => `${key} ${String(value)}`)
                .join(" · ")}
            </p>
          )}
          {metadata.warnings.map((warning, index) => (
            <p key={index}>{warning}</p>
          ))}
        </details>
      )}
      {metadata.model && (
        <p className="analytics-meta">
          모델: {metadata.model}
          {metadata.modelVersion ? ` · ${metadata.modelVersion}` : " · 버전 미제공"}
        </p>
      )}
    </div>
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 시연 세션 오류와 모델 준비 상태를 알리고 실제 경과 시간을 기록합니다.
 */
export default function AiFinance() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [pending, setPending] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [connection, setConnection] = useState("확인 전");
  const controller = useRef(null);
  const end = useRef(null);
  const latestModel = [...messages].reverse().find((item) => item.result)?.result.metadata;
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pending]);
  useEffect(() => {
    if (!pending) return undefined;
    const timer = setInterval(() => setElapsed((performance.now() - pending.started) / 1000), 100);
    return () => clearInterval(timer);
  }, [pending]);
  useEffect(() => () => controller.current?.abort(), []);

  const send = async (value = question) => {
    const clean = value.trim();
    if (!clean || controller.current) return;
    const request = new AbortController();
    controller.current = request;
    const started = performance.now();
    setElapsed(0);
    setPending({ question: clean, started });
    setMessages((current) => [...current, { role: "user", text: clean }]);
    setQuestion("");
    try {
      const result = await askAi(clean, request.signal);
      if (!request.signal.aborted) {
        if (aiMode === "api")
          setConnection(
            result.status === "model_loading"
              ? "모델 준비 중"
              : result.metadata.inferenceSource === "LOCAL_MODEL"
                ? "최근 모델 응답 확인"
                : "모델 출처 미확인",
          );
        setMessages((current) => [...current, { role: "assistant", result, question: clean }]);
      }
    } catch (error) {
      if (!request.signal.aborted) {
        if (aiMode === "api") setConnection("최근 요청 실패");
        setMessages((current) => [
          ...current,
          {
            role: "error",
            text: error.message || "분석 요청에 실패했습니다.",
            question: clean,
            code: error.code,
          },
        ]);
      }
    } finally {
      if (controller.current === request) {
        controller.current = null;
        setPending(null);
      }
    }
  };

  const cancel = () => {
    if (!controller.current) return;
    controller.current.abort();
    controller.current = null;
    setMessages((current) => [
      ...current,
      {
        role: "notice",
        text: "브라우저 요청을 취소했습니다. 서버의 GPU 추론 중단 여부는 확인되지 않았습니다.",
      },
    ]);
    setPending(null);
  };

  return (
    <section className="ai-finance analytics-stack" aria-label="AI 금융 분석">
      <div className="analytics-panel ai-intro">
        <div>
          <h3>AI 금융 데이터 분석</h3>
          <p>자연어로 질문하고 분석 설명, 지표, 그래프와 상세 데이터를 함께 확인합니다.</p>
        </div>
        <div className="ai-model-meta">
          <span>
            {aiMode === "mock" ? "Mock 모델 · Mock 분석 데이터" : "실제 API 모드 · 연결 확인 전"}
          </span>
          <span>
            모델: {latestModel?.model || "미확인"} · 버전: {latestModel?.modelVersion || "미확인"}
          </span>
          <span>온프레미스 연결: {aiMode === "mock" ? "확인되지 않음" : connection}</span>
        </div>
      </div>
      {messages.length === 0 && (
        <Panel title="추천 질문" note="지원 여부는 실제 백엔드 연동 후 확인됩니다.">
          <div className="ai-suggestions">
            {suggestions.map(([category, prompt]) => (
              <button type="button" key={category} onClick={() => setQuestion(prompt)}>
                <small>{category}</small>
                <span>{prompt}</span>
              </button>
            ))}
          </div>
        </Panel>
      )}
      <div className="ai-conversation" aria-live="polite">
        {messages.map((message, index) => (
          <div key={index} className={`ai-message is-${message.role}`}>
            {message.role === "user" ? (
              <>
                <strong>질문</strong>
                <p>{message.text}</p>
              </>
            ) : message.result ? (
              <>
                <Answer result={message.result} />
                {message.result.status === "model_loading" && (
                  <button
                    type="button"
                    disabled={Boolean(pending)}
                    onClick={() => send(message.question)}
                  >
                    다시 시도
                  </button>
                )}
              </>
            ) : (
              <div role={message.role === "error" ? "alert" : undefined}>
                <strong>{message.role === "error" ? "요청 오류" : "안내"}</strong>
                <p>{message.text}</p>
                {message.code === "DEMO_SESSION_REQUIRED" && (
                  <a
                    className="ai-login-link"
                    href={demoLoginPath}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    시연 인증 화면 열기
                  </a>
                )}
                {message.question && (
                  <button
                    type="button"
                    disabled={Boolean(pending)}
                    onClick={() => send(message.question)}
                  >
                    다시 시도
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
        {pending && (
          <div className="ai-message is-waiting" role="status">
            <strong>
              요청 전송 · 응답 대기 중 <span className="ai-dots">···</span>
            </strong>
            <p>경과 시간 {elapsed.toFixed(1)}초</p>
            <button type="button" onClick={cancel}>
              요청 취소
            </button>
          </div>
        )}
        <div ref={end} />
      </div>
      <form
        className="analytics-panel ai-compose"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <label htmlFor="ai-question">분석 질문</label>
        <textarea
          id="ai-question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send();
            }
          }}
          placeholder="분석할 내용을 입력해 주세요"
          rows={3}
        />
        <div>
          <small>
            Enter 전송 · Shift+Enter 줄바꿈 · 현재 화면의 대화만 표시하며 이전 질문의 문맥은 서버에
            전송하지 않습니다.
          </small>
          <button
            className="analytics-primary"
            type="submit"
            disabled={Boolean(pending) || !question.trim()}
          >
            질문 전송
          </button>
        </div>
      </form>
    </section>
  );
}
