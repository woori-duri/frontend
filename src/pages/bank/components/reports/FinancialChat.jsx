/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 은행 리포트에서 금융 질문을 보내고 실제 분석 답변과 시각화를 표시합니다.
 */
import { useEffect, useRef, useState } from "react";
import Button from "../../../../components/ui/Button.jsx";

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
  return (
    <>
      <p role="status">{result.summary}</p>
      {result.metadata?.data_as_of && <small>데이터 기준일 {result.metadata.data_as_of}</small>}
      {result.insights?.length > 0 && (
        <ul style={{ listStyle: "disc", paddingLeft: 20 }}>
          {result.insights.map((insight, index) => (
            <li key={index}>{insight}</li>
          ))}
        </ul>
      )}
      {result.kpis?.length > 0 && (
        <div className="metrics">
          {result.kpis.map(({ label, value, unit, title }, index) => (
            <div key={index}>
              <span>{label}</span>
              <b>
                {number.format(value)}
                {unit}
              </b>
              <small>{title}</small>
            </div>
          ))}
        </div>
      )}
      {result.charts?.map(({ title, points, type, show_gaps: showGaps, format }, index) => {
        const axisFormat = (value) =>
          format === "percent" ? percent.format(value) : number.format(value);
        return (
          <AnalysisSection title={title} key={index}>
            {type === "line" ? (
              <TimeChart
                label={title}
                format={axisFormat}
                fractional={format === "percent"}
                series={[
                  {
                    name: title,
                    showGaps,
                    points: points.map(({ x, y }) => ({ date: x, value: Number(y) })),
                  },
                ]}
              />
            ) : (
              <Distribution
                rows={points.map(({ x, y }, index) => ({
                  cluster: index,
                  name: x,
                  value: Number(y),
                }))}
                value={(row) => row.value}
                format={axisFormat}
              />
            )}
          </AnalysisSection>
        );
      })}
      {result.tables?.map(({ title, columns, rows, truncated }, index) => (
        <AnalysisSection title={title} key={index}>
          <ReportTable
            columns={columns.map(({ label }) => label)}
            rows={rows.map((row, rowIndex) => ({
              key: rowIndex,
              cells: columns.map(({ key }) => cell(row[key], key)),
            }))}
          />
          {truncated && <small>표시 한도를 적용한 결과입니다.</small>}
        </AnalysisSection>
      ))}
    </>
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 인증 쿠키로 질문을 중계 서버에 보내고 요청·완료·오류 상태를 대화에 표시합니다.
 */
export default function FinancialChat({ view }) {
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState([]);
  const requestRef = useRef(null);
  useEffect(() => () => requestRef.current?.abort(), []);
  const pending = turns.at(-1)?.pending;

  async function ask(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text || requestRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    const id = turns.length;
    const updateTurn = (value) =>
      setTurns((current) =>
        current.map((turn) => (turn.id === id ? { ...turn, ...value, pending: false } : turn)),
      );
    setTurns((current) => [...current, { id, text, pending: true }]);
    setQuestion("");
    try {
      const response = await fetch("/api/reports/analytics/chat", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text }),
        signal: controller.signal,
      });
      if (response.status === 401) throw new Error("금융 AI를 사용하려면 다시 로그인해 주세요.");
      if (response.status === 403) throw new Error("은행 리포트 조회 권한이 필요합니다.");
      const body = await response.json().catch(() => null);
      if (typeof body?.summary !== "string") {
        throw new Error("분석 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.");
      }
      if (!controller.signal.aborted) updateTurn({ result: body });
    } catch (error) {
      if (!controller.signal.aborted) updateTurn({ error: error.message });
    } finally {
      requestRef.current = null;
    }
  }

  return (
    <>
      <form className="filter-bar" onSubmit={ask}>
        <input
          aria-label="금융 분석 질문"
          placeholder="최근 7일 결제 추이와 이상징후를 보여줘"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={1000}
          style={{ flex: "1 1 250px", minWidth: 0 }}
        />
        <Button type="submit" disabled={pending || !question.trim()}>
          분석 요청
        </Button>
      </form>
      {turns.map((turn) => (
        <view.AnalysisSection title={turn.text} key={turn.id}>
          {turn.pending && <p role="status">금융 데이터를 분석하고 있습니다.</p>}
          {turn.error && <p role="alert">{turn.error}</p>}
          {turn.result && <Result result={turn.result} view={view} />}
        </view.AnalysisSection>
      ))}
    </>
  );
}
