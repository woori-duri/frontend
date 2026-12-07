/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 금융 AI 대화 문맥을 이어가고 기존 분석 카드와 시각화를 표시합니다.
 */
import { useEffect, useRef, useState } from "react";
import Button from "../../../../components/ui/Button.jsx";
import { apiFetch } from "../../../../utils/api.js";
import { createFinancialChatSession } from "./financialChatSession.js";
import { ReportFailure, ReportSkeleton } from "./ReportFeedback.jsx";

const suggestedQuestions = [
  "최근 7일간 총 결제액이 얼마야?",
  "최근 7일간 업종별 결제 실적을 비교해 줘.",
  "향후 30일간 결제액을 예측해 줘.",
  "최근 7일간 검토가 필요한 이상 패턴을 알려줘.",
];
const toolLabels = {
  get_statistics: "기본 통계",
  compare_periods: "기간 비교",
  get_transaction_trend: "거래 추이",
  forecast_transactions: "미래 예측",
  detect_anomalies: "이상징후",
  analyze_merchant_clusters: "입점사 군집",
  analyze_payment_clusters: "결제 유형 군집",
  find_association_rules: "연관규칙",
  dynamic_analysis: "맞춤형 통계",
};
const sentences = new Intl.Segmenter("ko-KR", { granularity: "sentence" });

const number = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("ko-KR", {
  style: "percent",
  maximumFractionDigits: 2,
});

function cell(value, field) {
  if (value == null) return "—";
  if (field.includes("cancel_rate") || field.endsWith("_change_ratio")) {
    return percent.format(value);
  }
  if (typeof value === "number") return number.format(value);
  if (Array.isArray(value)) return value.map((item) => cell(item, field)).join(", ") || "—";
  if (typeof value === "object") {
    const keys = ["merchant_id", "platform_id", "amount_delta", "count_delta"];
    return keys
      .filter((key) => value[key] != null)
      .map((key) => cell(value[key], key))
      .join(" · ");
  }
  if (typeof value === "boolean") return value ? "예" : "아니요";
  return String(value).replace(/^(\d{4}-\d{2}-\d{2})T00:00:00(?:\.0+)?$/, "$1");
}

function Result({ result, view }) {
  const { AnalysisSection, ReportTable, TimeChart, Distribution } = view;
  const tools = result.metadata?.tool_statuses ?? [];
  const used = [
    ...new Set(
      tools
        .filter(({ status }) => status === "READY")
        .map(({ tool }) => toolLabels[tool])
        .filter(Boolean),
    ),
  ];
  const tables = (result.tables ?? []).filter(({ rows }) => rows.length > 0);
  const charts = (result.charts ?? []).filter(
    ({ title, type, points }) =>
      points.length > 0 &&
      (type === "line" || type === "bar") &&
      !(
        title.startsWith("이상징후") &&
        tables.some((table) => title.startsWith(`${table.title} · `))
      ),
  );
  const summary = Array.from(sentences.segment(result.summary), ({ segment }) => segment);
  const status = {
    error: "분석 오류",
    clarify: "질문 확인",
    reject: "분석 범위 안내",
    no_data: "조회 결과 없음",
    partial: "일부 분석 완료",
  }[result.status];
  return (
    <div className="report-ai-result">
      <h3>{status ?? "분석 결과"}</h3>
      <p role={result.status === "error" ? "alert" : "status"}>
        {summary.slice(0, 2).join("").trim()}
      </p>
      {summary.length > 2 && (
        <details>
          <summary>나머지 요약 보기</summary>
          <p>{summary.slice(2).join("").trim()}</p>
        </details>
      )}
      {result.kpis?.length > 0 && (
        <dl className="metrics report-ai-kpis">
          {result.kpis.map(({ label, value, unit, title }, index) => (
            <div key={index}>
              <dt>{label}</dt>
              <dd>
                <b>
                  {number.format(value)}
                  {unit}
                </b>
                <small>{title}</small>
              </dd>
            </div>
          ))}
        </dl>
      )}
      {charts.map(({ title, points, type, show_gaps: showGaps, format }, index) => {
        const axisFormat = format === "percent" ? percent.format : number.format;
        const forecastThrough = title.startsWith("미래 예측 · ")
          ? tools.find(
              ({ tool, status, metadata }) =>
                tool === "forecast_transactions" &&
                status === "READY" &&
                metadata?.target_start_date === points[0].x,
            )?.metadata.through
          : undefined;
        return (
          <AnalysisSection title={title} key={index}>
            {type === "line" ? (
              <div className="report-trend">
                <TimeChart
                  label={title}
                  format={axisFormat}
                  fractional={format === "percent"}
                  forecastThrough={forecastThrough}
                  series={[
                    {
                      name: forecastThrough ? "예측값" : title,
                      forecast: Boolean(forecastThrough),
                      showGaps,
                      points: points.map(({ x, y }) => ({
                        date: cell(x, "date"),
                        value: Number(y),
                      })),
                    },
                  ]}
                />
              </div>
            ) : (
              <Distribution
                rows={points.map(({ x, y }, index) => ({
                  cluster: index,
                  name: x,
                  value: Number(y),
                }))}
                value={(row) => Math.abs(row.value)}
                format={(_, row) => axisFormat(row.value)}
                fractional={format === "percent"}
              />
            )}
          </AnalysisSection>
        );
      })}
      {tables.map(({ title, columns, rows, truncated }, index) => {
        const table = (
          <>
            <ReportTable
              columns={columns.map(({ label }) => label)}
              rows={rows.map((row, rowIndex) => ({
                key: rowIndex,
                cells: columns.map(({ key }) => cell(row[key], key)),
              }))}
            />
            {truncated && <small>표시 한도를 적용한 결과입니다.</small>}
          </>
        );
        return charts.some(
          (chart) => chart.title === title || chart.title.startsWith(`${title} · `),
        ) ? (
          <details className="report-ai-table-detail" key={index}>
            <summary>{title} 상세 표 보기</summary>
            {table}
          </details>
        ) : (
          <AnalysisSection title={title} key={index}>
            {table}
          </AnalysisSection>
        );
      })}
      {result.insights?.length > 0 && (
        <ul className="report-ai-insights">
          {result.insights.map((insight, index) => (
            <li key={index}>{insight}</li>
          ))}
        </ul>
      )}
      {(result.metadata?.data_as_of || used.length > 0) && (
        <footer className="report-ai-sources">
          {result.metadata?.data_as_of && (
            <span>정보계 데이터 기준일 {result.metadata.data_as_of}</span>
          )}
          {used.length > 0 && <span>활용한 분석 도구 {used.join(", ")}</span>}
        </footer>
      )}
    </div>
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 리포트의 기본 기간을 안내하고 금융 질문의 요청·완료·오류 상태를 표시합니다.
 */
export default function FinancialChat({ view, defaultStartDate, defaultEndDate }) {
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState([]);
  const requestRef = useRef(null);
  const inputRef = useRef(null);
  const [session] = useState(() => createFinancialChatSession(apiFetch));
  useEffect(
    () => () => {
      requestRef.current?.abort();
      session.reset();
    },
    [session],
  );
  const pending = turns.at(-1)?.pending;

  function ask(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text || requestRef.current) return;
    setQuestion("");
    runAnalysis({ id: turns.length, text });
  }

  function startConversation() {
    requestRef.current?.abort();
    requestRef.current = null;
    session.reset();
    setQuestion("");
    setTurns([]);
    inputRef.current?.focus();
  }

  /**
   * 담당자: 최윤하
   * 날짜: 2026-12-08
   * 기능: 현재 대화의 문맥으로 분석을 요청하고 초기화된 대화에는 늦은 응답을 반영하지 않습니다.
   */
  async function runAnalysis({ id, text, retry = false }) {
    if (requestRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    const updateTurn = (value) =>
      setTurns((current) =>
        current.map((turn) => (turn.id === id ? { id, text, ...value, pending: false } : turn)),
      );
    const turn = { id, text, pending: true };
    setTurns((current) =>
      retry ? current.map((item) => (item.id === id ? turn : item)) : [...current, turn],
    );
    try {
      const body = await session.ask(text, controller.signal);
      if (!controller.signal.aborted)
        updateTurn(body.status === "error" ? { error: body.summary } : { result: body });
    } catch (error) {
      if (!controller.signal.aborted) updateTurn({ error: error.message });
    } finally {
      if (requestRef.current === controller) requestRef.current = null;
    }
  }

  const current = turns.at(-1);
  const renderTurn = (turn) => (
    <>
      {turn.pending && <ReportSkeleton label="금융 데이터를 분석하고 있습니다." />}
      {turn.error &&
        (turn === current ? (
          <ReportFailure onRetry={() => runAnalysis({ ...turn, retry: true })}>
            {turn.error}
          </ReportFailure>
        ) : (
          <p role="alert">{turn.error}</p>
        ))}
      {turn.result && <Result result={turn.result} view={view} />}
    </>
  );

  return (
    <section className="report-ai" aria-labelledby="report-ai-title">
      <header className="report-ai-header">
        <h2 id="report-ai-title">우리두리 금융 AI</h2>
        {defaultStartDate && defaultEndDate && (
          <p>기본 조회 기간 {defaultStartDate} ~ {defaultEndDate} (KST)</p>
        )}
      </header>
      {turns.length > 1 && (
        <details className="report-ai-history">
          <summary>이전 분석 결과 {turns.length - 1}개 보기</summary>
          {turns.slice(0, -1).map((turn) => (
            <details key={turn.id}>
              <summary>{turn.text}</summary>
              {renderTurn(turn)}
            </details>
          ))}
        </details>
      )}
      {current && (
        <article
          className="report-ai-current"
          aria-label="현재 분석 리포트"
          aria-busy={Boolean(pending)}
        >
          <p className="report-ai-question">{current.text}</p>
          {renderTurn(current)}
        </article>
      )}
      <section className="report-ai-suggestions" aria-labelledby="report-ai-suggestions">
        <h3 id="report-ai-suggestions">추천 분석 질문</h3>
        <div>
          {suggestedQuestions.map((text) => (
            <button
              key={text}
              type="button"
              onClick={() => {
                setQuestion(text);
                inputRef.current?.focus();
              }}
            >
              {text} <span aria-hidden="true">↗</span>
            </button>
          ))}
        </div>
      </section>
      <form className="report-ai-composer" onSubmit={ask} aria-label="금융 AI 분석 요청">
        <label htmlFor="report-ai-question">분석 질문</label>
        <textarea
          id="report-ai-question"
          ref={inputRef}
          placeholder="최근 7일간 결제 추이를 보여줘."
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={1000}
          rows={2}
        />
        <div>
          <small>이전 분석을 이어서 질문할 수 있습니다.</small>
          {turns.length > 0 && (
            <Button variant="secondary" onClick={startConversation}>
              새 대화
            </Button>
          )}
          <Button type="submit" disabled={pending || !question.trim()}>
            분석 요청
          </Button>
        </div>
      </form>
    </section>
  );
}
