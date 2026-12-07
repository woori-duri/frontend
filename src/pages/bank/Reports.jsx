/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 은행 리포트의 조건과 데이터 기준을 안내하고 통계·모델 시각화 및 금융 AI 탭을 제공합니다.
 */
import { useEffect, useRef, useState } from "react";
import Button from "../../components/ui/Button.jsx";
import FinancialChat from "./components/reports/FinancialChat.jsx";
import ReportTrend from "./components/reports/ReportTrend.jsx";
import { apiFetch } from "../../utils/api.js";

const endpoint = "/api/reports/analytics";
const tabs = [
  ["statistics", "기본 통계"],
  ["forecast", "미래 예측"],
  ["anomalies", "이상징후 탐지"],
  ["merchants", "입점사 분석"],
  ["payments", "결제 패턴 분석"],
  ["chat", "금융 AI 분석"],
];
const reportPaths = {
  statistics: "statistics",
  forecast: "forecast",
  anomalies: "anomalies",
  merchants: "merchant-clustering",
  payments: "payment-clustering",
};
const tabPanelStyle = { display: "grid", gap: 20, padding: "18px 0", minWidth: 0 };
const headingStyle = { fontSize: "1rem", fontWeight: 700, margin: "0 0 12px" };

function queryFor(filters) {
  return new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
}
const number = new Intl.NumberFormat("ko-KR");
const percent = new Intl.NumberFormat("ko-KR", { style: "percent", maximumFractionDigits: 1 });
const seoulDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" });
const dateTime = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Asia/Seoul",
});
const count = (value) => (value == null ? "—" : number.format(value));
const won = (value) => (value == null ? "—" : `${number.format(BigInt(value))}원`);
const ratio = (value) => (value == null ? "—" : percent.format(value));
const elapsed = (seconds) =>
  seconds == null ? "—" : `${Math.floor(seconds / 60)}분 ${Math.floor(seconds % 60)}초`;

function initialPeriod(endDate = "") {
  const start = endDate ? new Date(Date.parse(endDate) - 29 * 86400000) : null;
  return {
    start_date: start ? start.toISOString().slice(0, 10) : "",
    end_date: endDate,
    industry: "",
    platform_id: "",
    merchant_id: "",
  };
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 공통 API 주소와 로그인 쿠키로 분석 요청을 보내고 조회 조건 변경 시 이전 요청을 취소합니다.
 */
function useReport(path, revision = 0) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await apiFetch(`${endpoint}/${path}`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (response.status === 401) throw new Error("리포트를 보려면 다시 로그인해 주세요.");
        if (response.status === 403) throw new Error("은행 리포트 조회 권한이 필요합니다.");
        if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) {
          throw new Error(`리포트 조회에 실패했습니다. (HTTP ${response.status})`);
        }
        const data = await response.json();
        if (!controller.signal.aborted) setResult({ path, revision, data });
      } catch (error) {
        if (!controller.signal.aborted) setResult({ path, revision, error: error.message });
      }
    }
    load();
    return () => controller.abort();
  }, [path, revision]);
  return result?.path === path && result.revision === revision ? result : {};
}

function ReportTable({ columns, rows }) {
  return (
    <div style={{ overflowX: "auto", maxHeight: 360 }}>
      <table style={{ width: "100%" }}>
        <thead>
          <tr>
            {columns.map((label) => (
              <th key={label} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, cells }) => (
            <tr key={key}>
              {cells.map((cell, index) => (
                <td key={columns[index]}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReportMessage({ children, error = false }) {
  return (
    <p className="report-message" role={error ? "alert" : "status"}>
      {children}
    </p>
  );
}

function ReportState({ result, children }) {
  if (result.error) return <ReportMessage error>{result.error}</ReportMessage>;
  if (!result.data) return <ReportMessage>정보계 데이터를 조회하고 있습니다.</ReportMessage>;
  return children(result.data);
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: API의 날짜와 값으로 시계열을 그리며 리포트에서 선택한 날짜와 예측선을 구분합니다.
 */
function TimeChart({ series, format, label, fractional = false, selectedDate }) {
  const points = series.flatMap((line) => line.points);
  if (!points.length) return null;
  const earliest = Math.min(...points.map((point) => Date.parse(point.date)));
  const latest = Math.max(...points.map((point) => Date.parse(point.date)));
  const maximum = Math.max(1, ...points.map((point) => point.value));
  const dateLabel = (day) => new Date(day).toISOString().slice(0, 10);
  const coord = ({ date, value }) => [
    latest === earliest ? 300 : ((Date.parse(date) - earliest) / (latest - earliest)) * 600,
    145 - (value / maximum) * 140,
  ];
  const selectedX = selectedDate ? coord({ date: selectedDate, value: 0 })[0] : null;
  return (
    <figure style={{ margin: 0 }}>
      <div className="chart" style={selectedDate ? undefined : { height: "auto", paddingLeft: 66 }}>
        <div className="chart-y">
          {[1, 0.5, 0].map((fraction) => (
            <span key={fraction}>
              {format(fractional ? maximum * fraction : Math.round(maximum * fraction))}
            </span>
          ))}
        </div>
        <svg viewBox="0 0 600 150" preserveAspectRatio="none" role="img" aria-label={label}>
          {[5, 75, 145].map((y) => (
            <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="var(--line, #dbe3ea)" />
          ))}
          {selectedX != null && (
            <line className="report-chart-cursor" x1={selectedX} x2={selectedX} y1="5" y2="145" />
          )}
          {series.map((line, index) => {
            const className = line.forecast || index > 0 ? "line2" : "line1";
            const segments = [];
            line.points.forEach((point, position) => {
              const previous = line.points[position - 1];
              if (
                !previous ||
                (line.showGaps && Date.parse(point.date) - Date.parse(previous.date) > 86400000)
              ) {
                segments.push([]);
              }
              segments.at(-1).push(coord(point));
            });
            return segments.map((segment, segmentIndex) =>
              segment.length === 1 ? (
                <circle
                  key={`${line.name}-${segmentIndex}`}
                  className={className}
                  cx={segment[0][0]}
                  cy={segment[0][1]}
                  r="4"
                />
              ) : (
                <polyline
                  key={`${line.name}-${segmentIndex}`}
                  className={className}
                  points={segment.map((pair) => pair.join(",")).join(" ")}
                />
              ),
            );
          })}
        </svg>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".75rem" }}>
          <span>{dateLabel(earliest)}</span>
          {earliest !== latest && <span>{dateLabel(latest)}</span>}
        </div>
      </div>
      <figcaption className="chart-legend" style={{ fontSize: ".75rem" }}>
        {series.map((line, index) => (
          <span key={line.name}>
            <i className={line.forecast || index > 0 ? "green" : "blue"} />
            {line.name}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 매출과 지급액을 날짜별 그래프 및 원 단위 상세 금액으로 표시합니다.
 */
function Trend({ points }) {
  if (!points.length) return <p>조회 기간에 매출·지급 내역이 없습니다.</p>;
  return (
    <>
      <ReportTrend
        Chart={TimeChart}
        label="일별 매출 및 지급액"
        format={won}
        series={[
          {
            name: "매출",
            points: points.map(({ date, gross_sales }) => ({
              date,
              value: Number(gross_sales),
              displayValue: gross_sales,
            })),
          },
          {
            name: "지급액",
            points: points.map(({ date, paid_amount }) => ({
              date,
              value: Number(paid_amount),
              displayValue: paid_amount,
            })),
          },
        ]}
      />
      <details>
        <summary>일별 금액 보기</summary>
        <ReportTable
          columns={["날짜", "매출", "지급액"]}
          rows={points.map((point) => ({
            key: point.date,
            cells: [point.date, won(point.gross_sales), won(point.paid_amount)],
          }))}
        />
      </details>
    </>
  );
}

function AnalysisSection({ title, children }) {
  return (
    <section>
      <h3 style={headingStyle}>{title}</h3>
      {children}
    </section>
  );
}

function Distribution({ rows, value, format, fractional = false }) {
  const maximum = fractional ? 1 : Math.max(1, ...rows.map(value));
  return (
    <ul style={{ display: "grid", gap: 9, listStyle: "none", padding: 0, margin: "0 0 18px" }}>
      {rows.map((row) => (
        <li key={row.cluster} style={{ display: "grid", gap: 5 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
            <span>{row.name}</span>
            <strong>{format(value(row))}</strong>
          </div>
          <meter
            aria-label={row.name}
            min={0}
            max={maximum}
            value={value(row)}
            style={{ width: "100%" }}
          />
        </li>
      ))}
    </ul>
  );
}

function Statistics({ summary, trends, settlements }) {
  if (summary.status === "NO_DATA")
    return <ReportMessage>조회 조건에 맞는 결제·지급 데이터가 없습니다.</ReportMessage>;
  const data = summary.data;
  const metrics = [
    ["총 매출", won(data.gross_sales), `이전 기간 대비 ${ratio(data.gross_sales_change_ratio)}`],
    ["지급액", won(data.paid_amount), "완료된 입점사 지급"],
    [
      "거래건수",
      `${count(data.transaction_count)}건`,
      `취소 ${count(data.cancel_count)}건 · ${won(data.cancel_amount)}`,
    ],
    [
      "지급 실패율",
      ratio(data.failure_rate),
      `${count(data.failed_payout_count)} / ${count(data.terminal_payout_count)}건`,
    ],
  ];
  return (
    <>
      <AnalysisSection title="주요 지표">
        <div className="metrics">
          {metrics.map(([label, value, note]) => (
            <div key={label}>
              <span>{label}</span>
              <b>{value}</b>
              <small>{note}</small>
            </div>
          ))}
        </div>
      </AnalysisSection>
      <div className="report-grid report-comparison">
        <AnalysisSection title="일별 매출과 지급액">
          <Trend points={trends} />
        </AnalysisSection>
        <AnalysisSection title="업종별 지급 비중">
          {settlements.industry_breakdown.length ? (
            <ReportTable
              columns={["업종", "지급액", "비중"]}
              rows={settlements.industry_breakdown.map((row) => ({
                key: row.industry ?? "",
                cells: [
                  row.industry ?? "미분류",
                  won(row.paid_amount),
                  <span className="report-share">
                    <meter
                      min={0}
                      max={1}
                      value={row.share}
                      aria-label={`${row.industry ?? "미분류"} 지급 비중`}
                    />
                    {ratio(row.share)}
                  </span>,
                ],
              }))}
            />
          ) : (
            <p>완료된 지급 내역이 없습니다.</p>
          )}
        </AnalysisSection>
      </div>
      <AnalysisSection title="처리 품질">
        <div className="metrics">
          <div>
            <span>평균 처리시간</span>
            <b>{elapsed(data.average_processing_seconds)}</b>
          </div>
          <div>
            <span>중앙값</span>
            <b>{elapsed(data.median_processing_seconds)}</b>
            <small>표본 {count(data.processing_sample_count)}건</small>
          </div>
          <div>
            <span>마지막 정보계 적재</span>
            <b>{data.last_loaded_at ? dateTime.format(new Date(data.last_loaded_at)) : "—"}</b>
          </div>
          <div>
            <span>기간 내 미지급 잔액</span>
            <b>{won(data.outstanding_amount)}</b>
            <small>{data.outstanding_amount == null && "과거 잔액 이력 없음"}</small>
          </div>
        </div>
      </AnalysisSection>
      <AnalysisSection title="결제수단별 실적">
        {data.payment_methods.length ? (
          <ReportTable
            columns={["결제수단", "건수", "매출"]}
            rows={data.payment_methods.map((row) => ({
              key: row.payment_method ?? "",
              cells: [
                row.payment_method ?? "미분류",
                count(row.transaction_count),
                won(row.gross_sales),
              ],
            }))}
          />
        ) : (
          <p>결제 내역이 없습니다.</p>
        )}
      </AnalysisSection>
    </>
  );
}

function ModelResult({ output, empty, children }) {
  if (!output) return <ReportMessage>이 분석의 응답이 아직 제공되지 않습니다.</ReportMessage>;
  if (output.status === "READY") return children(output.data);
  if (output.status === "NO_DATA") return <ReportMessage>{empty}</ReportMessage>;
  const message = {
    MODEL_FILE_MISSING: "저장된 모델 파일이 없습니다.",
    ROW_LIMIT: "모델 입력 한도를 초과했습니다. 기간을 줄이거나 필터를 선택해 주세요.",
    INVALID_TRANSACTION_DATA: "정보계 결제 데이터의 형식을 확인해 주세요.",
    INFERENCE_FAILED: "모델 추론 중 오류가 발생했습니다.",
  }[output.reason];
  return <ReportMessage error>{message ?? "현재 모델 결과를 계산할 수 없습니다."}</ReportMessage>;
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 선택한 예측 기간과 계열의 추정값을 실제 결제와 구분하고 날짜별 값을 표시합니다.
 */
function ForecastView({ rows, through, applied, revision }) {
  const [seriesId, setSeriesId] = useState("TOTAL");
  const [field, setField] = useState("gross_sales");
  const series = [...new Map(rows.map((row) => [row.series_id, row])).values()];
  const selected = series.find((row) => row.series_id === seriesId) ?? series[0];
  const points = rows.filter((row) => row.series_id === selected.series_id);
  const firstTarget = points[0].date;
  const lastTarget = points.at(-1).date;
  const today = seoulDay.format(new Date());
  const predictionLabel =
    lastTarget < today
      ? "과거 구간 예측"
      : firstTarget < today
        ? "과거 날짜 포함 예측"
        : "미래 예측";
  const actualFilters = {
    ...applied,
    end_date: through,
    ...(selected.level !== "total" ? { industry: selected.industry } : {}),
    ...(selected.level === "platform" ? { platform_id: selected.platform_id } : {}),
  };
  const actual = useReport(
    field === "gross_sales" ? `statistics?${queryFor(actualFilters)}` : null,
    revision,
  );
  const actualPoints = (actual.data?.trends ?? []).map(({ date, gross_sales }) => ({
    date,
    value: Number(gross_sales),
    displayValue: gross_sales,
  }));
  const label = field === "gross_sales" ? "결제금액" : "거래건수";
  const format = field === "gross_sales" ? won : count;
  const chartSeries = [
    ...(actualPoints.length
      ? [{ name: "실제 결제금액", points: actualPoints, showGaps: true }]
      : []),
    {
      name: `예상 ${label}`,
      forecast: true,
      points: points.map((point) => ({
        date: point.date,
        value: Number(point[field]),
        displayValue: point[field],
      })),
    },
  ];
  return (
    <AnalysisSection title="결제 예측">
      <div className="filter-bar report-model-controls">
        <label>
          <span>예측 계열</span>
          <select
            aria-label="예측 계열"
            value={selected.series_id}
            onChange={(event) => setSeriesId(event.target.value)}
          >
            {series.map((row) => (
              <option key={row.series_id} value={row.series_id}>
                {row.level === "total"
                  ? "선택 범위 전체"
                  : row.level === "industry"
                    ? `업종 · ${row.industry}`
                    : `플랫폼 · ${row.industry} / ${row.platform_id}`}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>그래프 지표</span>
          <select
            aria-label="예측 그래프 지표"
            value={field}
            onChange={(event) => setField(event.target.value)}
          >
            <option value="gross_sales">결제금액</option>
            <option value="transaction_count">거래건수</option>
          </select>
        </label>
      </div>
      <p className="report-meta">
        <strong>{predictionLabel}</strong> {firstTarget} ~ {lastTarget}
      </p>
      <p className="report-meta">
        기상 관측 {points.some((row) => row.weather_observation_used) ? "반영" : "자료 없음"}
        {" · 기상 예보 "}
        {points.filter((row) => row.weather_forecast_used).length}/{points.length}일 반영
      </p>
      <ReportTrend
        Chart={TimeChart}
        series={chartSeries}
        format={format}
        label={`실제 및 예상 ${label} 추이`}
      />
      {field === "transaction_count" ? (
        <p>일별 실제 거래건수는 현재 통계 API에서 제공되지 않습니다.</p>
      ) : actual.error ? (
        <p role="alert">실제 결제 추이 · {actual.error}</p>
      ) : !actual.data ? (
        <p role="status">실제 결제 추이를 조회하고 있습니다.</p>
      ) : !actualPoints.length ? (
        <p role="status">선택한 계열의 실제 결제 추이가 없습니다.</p>
      ) : null}
      <ReportTable
        columns={["날짜", "예상 결제금액", "예상 거래건수"]}
        rows={points.map((row) => ({
          key: row.date,
          cells: [row.date, won(row.gross_sales), count(row.transaction_count)],
        }))}
      />
    </AnalysisSection>
  );
}

function AlertContributors({ alert }) {
  if (!alert.contributors?.length) return "—";
  return (
    <details>
      <summary>
        {alert.family === "cancel" ? "취소금액 변동" : "매출 변동"} 상위 {alert.contributors.length}
        개
      </summary>
      <ReportTable
        columns={["입점사", "금액 증감", "건수 증감", "절대 금액 변동 비중"]}
        rows={alert.contributors.map((row) => ({
          key: row.merchant_id,
          cells: [row.merchant_id, won(row.amount_delta), count(row.count_delta), ratio(row.share)],
        }))}
      />
    </details>
  );
}

function MerchantClusters({ rows }) {
  return (
    <>
      <p>군집 특성은 입점사별 지표의 평균입니다.</p>
      <Distribution
        rows={rows}
        value={(row) => row.count}
        format={(value) => `${count(value)}곳`}
      />
      <ReportTable
        columns={[
          "군집",
          "입점사 수",
          "일평균 매출",
          "일평균 건수",
          "평균 결제액",
          "거래 발생일 비율",
          "14일 취소율",
          "간편결제 비중",
        ]}
        rows={rows.map((row) => ({
          key: row.cluster,
          cells: [
            row.name,
            count(row.count),
            won(row.daily_sales),
            count(row.daily_count),
            won(row.avg_payment_amount),
            ratio(row.active_day_ratio),
            ratio(row.cancel_rate_14d),
            ratio(row.easy_pay_share),
          ],
        }))}
      />
      <details>
        <summary>입점사별 군집 분류 보기</summary>
        <ReportTable
          columns={["업종", "플랫폼", "입점사", "군집", "관측일", "거래건수"]}
          rows={rows.flatMap((row) =>
            row.merchants.map((merchant) => ({
              key: JSON.stringify([merchant.industry, merchant.platform_id, merchant.merchant_id]),
              cells: [
                merchant.industry,
                merchant.platform_id,
                merchant.merchant_id,
                row.name,
                count(merchant.history_days),
                count(merchant.transaction_count),
              ],
            })),
          )}
        />
      </details>
    </>
  );
}

function PaymentClusters({ rows }) {
  return (
    <ReportTable
      columns={[
        "군집",
        "거래건수",
        "거래 비중",
        "평균 결제액",
        "결제액 중앙값",
        "최다 결제 시간",
        "저녁 비중",
        "주말 비중",
        "간편결제 비중",
        "신용카드 비중",
      ]}
      rows={rows.map((row) => ({
        key: row.cluster,
        cells: [
          row.name,
          count(row.count),
          ratio(row.share),
          won(row.avg_payment_amount),
          won(row.median_payment_amount),
          `${row.peak_hour}시`,
          ratio(row.evening_share),
          ratio(row.weekend_share),
          ratio(row.easy_pay_share),
          ratio(row.credit_card_share),
        ],
      }))}
    />
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 이상징후 평가와 탐지 규모를 표시하고 응답에 포함된 경보 날짜를 확인할 수 있도록 합니다.
 */
function AnomalyDetails({ alerts, alert_count, scored_windows }) {
  const daily = new Map();
  alerts.forEach(({ date }) => daily.set(date, (daily.get(date) ?? 0) + 1));
  const points = [...daily]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, value]) => ({ date, value }));
  return (
    <AnalysisSection title="이상징후 탐지 결과">
      <div className="metrics report-anomaly-metrics">
        <div>
          <span>평가 구간</span>
          <b>{count(scored_windows)}건</b>
        </div>
        <div>
          <span>탐지 경보</span>
          <b>{count(alert_count)}건</b>
        </div>
      </div>
      {alerts.length ? (
        <>
          {alert_count > alerts.length && (
            <p>그래프와 표는 응답에 포함된 최근 {alerts.length}건 기준입니다.</p>
          )}
          <ReportTrend
            Chart={TimeChart}
            label="탐지된 경보의 발생일별 건수"
            format={count}
            series={[{ name: "발생일별 경보", points, showGaps: true }]}
          />
          <AnalysisSection title="경보 상세">
            <ReportTable
              columns={["날짜", "업종", "플랫폼", "유형", "점수", "입점사별 변동"]}
              rows={alerts.map((row) => ({
                key: JSON.stringify([row.date, row.industry, row.platform_id, row.family]),
                cells: [
                  row.date,
                  row.industry,
                  row.platform_id,
                  row.family === "cancel" ? "취소율" : "결제 패턴",
                  row.score.toFixed(3),
                  <AlertContributors alert={row} />,
                ],
              }))}
            />
          </AnalysisSection>
        </>
      ) : (
        <ReportMessage>평가한 구간에서 탐지된 이상징후가 없습니다.</ReportMessage>
      )}
    </AnalysisSection>
  );
}

function AnalysisDetail({ tab, data, applied, revision }) {
  switch (tab) {
    case "statistics":
      return <Statistics {...data} />;
    case "forecast":
      return (
        <ModelResult output={data} empty="예측 기준일까지 연속 7일 이상의 관측 이력이 필요합니다.">
          {(rows) => (
            <ForecastView
              rows={rows}
              through={data.metadata.through}
              applied={applied}
              revision={revision}
            />
          )}
        </ModelResult>
      );
    case "anomalies":
      return (
        <ModelResult output={data} empty="조회 기간에 점수를 산출할 연속 관측 이력이 부족합니다.">
          {(details) => <AnomalyDetails {...details} />}
        </ModelResult>
      );
    case "merchants":
      return (
        <ModelResult output={data} empty="기준일까지 연속 관측 요건을 충족한 입점사가 없습니다.">
          {(rows) => (
            <AnalysisSection title="입점사 군집 분포와 특성">
              <MerchantClusters rows={rows} />
            </AnalysisSection>
          )}
        </ModelResult>
      );
    default:
      return null;
  }
}

function PaymentAnalysis({ clustering, rules }) {
  return (
    <>
      <AnalysisSection title="결제 군집 분포와 특성">
        <ReportState result={clustering}>
          {(data) => (
            <ModelResult output={data} empty="조회 기간에 분석 가능한 결제가 없습니다.">
              {(rows) => (
                <>
                  <Distribution rows={rows} value={(row) => row.share} format={ratio} fractional />
                  <PaymentClusters rows={rows} />
                </>
              )}
            </ModelResult>
          )}
        </ReportState>
      </AnalysisSection>
      <AnalysisSection title="결제 연관규칙">
        <ReportState result={rules}>
          {(data) => (
            <ModelResult
              output={data}
              empty="선택한 조건에서 탐색 기준을 충족한 연관규칙이 없습니다."
            >
              {({ rules, rule_count, sample_count }) => (
                <>
                  <p>
                    분석 표본 {count(sample_count)}건 · 규칙 {count(rule_count)}개
                    {rule_count > rules.length && ` · ${rules.length}개 표시`}
                  </p>
                  <ReportTable
                    columns={["조건", "결과", "지지도", "신뢰도", "향상도", "비교 기준"]}
                    rows={rules.map((rule) => ({
                      key: JSON.stringify([rule.antecedent, rule.consequent]),
                      cells: [
                        rule.antecedent,
                        rule.consequent,
                        ratio(rule.support),
                        ratio(rule.confidence),
                        `${rule.lift.toFixed(2)}배`,
                        rule.comparison_scope,
                      ],
                    }))}
                  />
                </>
              )}
            </ModelResult>
          )}
        </ReportState>
      </AnalysisSection>
    </>
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-06
 * 기능: 탭을 선택하거나 방향키를 눌러 현재 분석 화면으로 이동합니다.
 */
function ReportTabs({ tab, onSelect }) {
  function move(event, index) {
    const targets = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    const next = targets[event.key];
    if (typeof next !== "number") return;
    event.preventDefault();
    const selected = tabs[next][0];
    onSelect(selected);
    event.currentTarget.parentElement.querySelectorAll("button")[next]?.focus();
  }
  return (
    <div
      role="tablist"
      aria-label="분석 기능"
      style={{
        display: "flex",
        overflowX: "auto",
        borderBottom: "1px solid var(--line, #dbe3ea)",
        gap: 16,
      }}
    >
      {tabs.map(([id, title], index) => (
        <button
          key={id}
          id={`report-tab-${id}`}
          type="button"
          role="tab"
          aria-selected={id === tab}
          aria-controls="report-analysis"
          tabIndex={id === tab ? 0 : -1}
          onClick={() => onSelect(id)}
          onKeyDown={(event) => move(event, index)}
          style={{
            background: "transparent",
            border: 0,
            whiteSpace: "nowrap",
            padding: "12px 8px",
            borderBottom: id === tab ? "3px solid var(--blue, #2563eb)" : "3px solid transparent",
            color: id === tab ? "var(--blue, #2563eb)" : "inherit",
            fontWeight: id === tab ? 700 : 500,
          }}
        >
          {title}
        </button>
      ))}
    </div>
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 리포트 필터와 금융 AI 탭을 연결하고 선택한 분석 결과를 표시합니다.
 */
function Reports() {
  const [tab, setTab] = useState("statistics");
  const [draft, setDraft] = useState(initialPeriod);
  const [applied, setApplied] = useState(null);
  const periodInitialized = useRef(false);
  const [validation, setValidation] = useState("");
  const [revision, setRevision] = useState(0);
  const [horizon, setHorizon] = useState(7);
  const options = useReport("filters", revision);
  const filters = options.data?.data;
  const latest = filters?.latest_observed_date;
  const defaultEndDate = filters?.default_end_date ?? latest;
  useEffect(() => {
    if (!defaultEndDate || periodInitialized.current) return;
    periodInitialized.current = true;
    const defaults = initialPeriod(defaultEndDate);
    setDraft(defaults);
    setApplied(defaults);
  }, [defaultEndDate]);

  const query = applied ? queryFor(applied) : null;
  const filtersChanged = Boolean(applied && String(queryFor(draft)) !== String(query));
  const analysis = useReport(
    query && reportPaths[tab]
      ? `${reportPaths[tab]}?${query}${tab === "forecast" ? `&horizon=${horizon}` : ""}`
      : null,
    revision,
  );
  const rules = useReport(
    query && tab === "payments" ? `association-rules?${query}` : null,
    revision,
  );
  const merchants = filters?.merchants.filter((entry) => entry.platform_id === draft.platform_id);
  const change = (event) => {
    periodInitialized.current = true;
    const { name, value } = event.target;
    setDraft((current) => ({
      ...current,
      [name]: value,
      ...(name === "platform_id" ? { merchant_id: "" } : {}),
    }));
  };
  const apply = (event) => {
    event.preventDefault();
    const days = (Date.parse(draft.end_date) - Date.parse(draft.start_date)) / 86400000 + 1;
    if (!(days >= 1 && days <= 366)) {
      setValidation("조회 기간을 1일에서 366일 사이로 선택해 주세요.");
      return;
    }
    periodInitialized.current = true;
    setValidation("");
    setApplied(draft);
    setRevision((current) => current + 1);
  };

  if (tab === "chat") {
    return (
      <>
        <ReportTabs tab={tab} onSelect={setTab} />
        <div
          id="report-analysis"
          role="tabpanel"
          aria-labelledby="report-tab-chat"
          style={tabPanelStyle}
        >
          <FinancialChat view={{ AnalysisSection, ReportTable, TimeChart, Distribution }} />
        </div>
      </>
    );
  }

  return (
    <>
      <ReportTabs tab={tab} onSelect={setTab} />
      <div className="report-insights">
        <form className="filter-bar report-filters" onSubmit={apply} aria-label="리포트 조회 조건">
          <label>
            <span>시작일</span>
            <input
              type="date"
              name="start_date"
              value={draft.start_date}
              onChange={change}
              required
            />
          </label>
          <label>
            <span>종료일</span>
            <input type="date" name="end_date" value={draft.end_date} onChange={change} required />
          </label>
          <label>
            <span>업종</span>
            <select aria-label="업종" name="industry" value={draft.industry} onChange={change}>
              <option value="">업종 전체</option>
              {filters?.industries.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label>
            <span>플랫폼</span>
            <select
              aria-label="플랫폼"
              name="platform_id"
              value={draft.platform_id}
              onChange={change}
            >
              <option value="">플랫폼 전체</option>
              {filters?.platforms.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label>
            <span>입점사</span>
            <select
              aria-label="입점사"
              name="merchant_id"
              value={draft.merchant_id}
              onChange={change}
              disabled={!draft.platform_id}
            >
              <option value="">입점사 전체</option>
              {merchants?.map(({ merchant_id }) => (
                <option key={merchant_id}>{merchant_id}</option>
              ))}
            </select>
          </label>
          <Button type="submit">조건 적용</Button>
        </form>
        {validation && <ReportMessage error>{validation}</ReportMessage>}
        {applied && (
          <div className="report-context">
            <p>
              <strong>적용 기간</strong> {applied.start_date} ~ {applied.end_date}
            </p>
            {latest && (
              <p>
                <strong>최신 관측 완료일</strong> {latest}
              </p>
            )}
            {filters?.latest_observation_loaded_at && (
              <p>
                <strong>마지막 정보계 적재</strong>{" "}
                {dateTime.format(new Date(filters.latest_observation_loaded_at))}
              </p>
            )}
          </div>
        )}
        {filtersChanged && <ReportMessage>조건을 적용하면 아래 결과가 갱신됩니다.</ReportMessage>}
        {options.error && (
          <ReportMessage error>업종·플랫폼·입점사 필터를 불러오지 못했습니다.</ReportMessage>
        )}
        {options.data?.status === "NO_DATA" && (
          <ReportMessage>
            현재 연결된 정보계에서 조회 가능한 결제·정산 데이터가 없습니다.
          </ReportMessage>
        )}
        <div
          id="report-analysis"
          role="tabpanel"
          aria-labelledby={`report-tab-${tab}`}
          style={{ ...tabPanelStyle, paddingTop: 4 }}
        >
          {applied && tab === "forecast" && (
            <div className="filter-bar report-model-controls">
              <label>
                <span>예측 기간</span>
                <select
                  aria-label="예측 기간"
                  value={horizon}
                  onChange={(event) => setHorizon(Number(event.target.value))}
                >
                  <option value={7}>7일</option>
                  <option value={30}>30일</option>
                </select>
              </label>
            </div>
          )}
          {applied ? (
            tab === "payments" ? (
              <PaymentAnalysis clustering={analysis} rules={rules} />
            ) : (
              <ReportState result={analysis}>
                {(data) => (
                  <>
                    {data.metadata?.through && (
                      <p className="report-meta">
                        분석 기준일 {data.metadata.through}
                        {data.metadata.latest_observed_date &&
                          ` · 선택 범위 최신 관측일 ${data.metadata.latest_observed_date}`}
                      </p>
                    )}
                    <AnalysisDetail
                      key={tab}
                      tab={tab}
                      data={data}
                      applied={applied}
                      revision={revision}
                    />
                  </>
                )}
              </ReportState>
            )
          ) : (
            <ReportMessage>
              {options.data || options.error
                ? "조회 기간을 선택해 주세요."
                : "최신 관측 완료일을 확인하고 있습니다."}
            </ReportMessage>
          )}
        </div>
      </div>
    </>
  );
}

export default Reports;
