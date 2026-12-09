/** 담당자: 김다윤 / 날짜: 2026-12-10 / 기능: 서비스 전체 글씨를 기존 크기에서 2px 축소합니다. */
/** 담당자: 김다윤 / 날짜: 2026-12-10 / 기능: 서비스 공통 크기에 맞춰 글씨를 축소하고 정보의 위계를 유지합니다. */
/** 담당자: 김다윤 / 날짜: 2026-12-09 / 기능: 직접 지정된 본문·차트 글씨를 전체 페이지 공통 기준인 20px로 확대합니다. */
import ReportMetrics from "./components/reports/ReportMetrics.jsx";
/** 담당자: 김다윤 / 날짜: 2026-12-09 / 기능: 종합·상세·예측·이상징후 요약을 동일한 ReportMetrics 컴포넌트로 표시합니다. */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 리포트 조회 달력의 날짜 범위와 시작·종료 순서를 제한하고 차트 및 기간 정보를 표시합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 기본 본문과 UI 글씨를 16px 기준으로 통일합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 차트와 화면에 직접 지정된 글씨 크기를 2px 확대합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 업무 검토가 필요한 이상징후 목록을 차트와 구분해 표시합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 행 수가 많은 리포트 분석표의 표시 범위를 페이지별로 나눕니다.
 */
import Pagination, { PageSizeSelect } from "../../components/ui/Pagination.jsx";
import useListPagination from "../../hooks/useListPagination.js";
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 금융 리포트의 탭 간 조회 조건과 날짜별 분석표를 제공합니다.
 */
import { createContext, useContext, useEffect, useRef, useState } from "react";
import Button from "../../components/ui/Button.jsx";
import Icon from "../../components/ui/Icon.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import EChart from "../../components/charts/EChart.jsx";
import { chartBase, chartColors } from "../../components/charts/chartTheme.js";
import AnomalyReviewPanel from "./components/reports/AnomalyReviewPanel.jsx";
import DailySalesBubbleChart from "./components/reports/DailySalesBubbleChart.jsx";
import FinancialChat from "./components/reports/FinancialChat.jsx";
import MerchantClusterChart from "./components/reports/MerchantClusterChart.jsx";
import { ReportFailure, ReportSkeleton } from "./components/reports/ReportFeedback.jsx";
import ReportTrend from "./components/reports/ReportTrend.jsx";
import TimeChart from "./components/reports/TimeChart.jsx";
import { apiFetch } from "../../utils/api.js";
import { reportLabel } from "../../utils/reportLabels.js";

const endpoint = "/api/reports/analytics";
const tabs = [
  ["overview", "종합 현황"],
  ["statistics", "상세 통계"],
  ["forecast", "미래 예측"],
  ["anomalies", "이상징후"],
  ["patterns", "패턴 분석"],
  ["chat", "AI 금융 분석"],
];
const sections = {
  statistics: [
    ["transactions", "거래 실적"],
    ["methods", "결제 특성"],
    ["time-region", "시간·지역"],
    ["settlements", "정산 실적"],
  ],
  forecast: [
    ["gross_sales", "결제액 예측"],
    ["transaction_count", "거래량 예측"],
  ],
  anomalies: [
    ["individual", "개별 거래"],
    ["merchant-alerts", "입점사 이상징후"],
  ],
  patterns: [
    ["merchants", "입점사 유형"],
    ["payments", "결제 유형"],
    ["rules", "연관 패턴"],
  ],
};
const patternPaths = {
  merchants: "merchant-clustering",
  payments: "payment-clustering",
  rules: "association-rules",
};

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
const won = (value) => (value == null ? "—" : `${number.format(BigInt(value))} 원`);
const shortMoneyFormat = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1 });
const shortWon = (value) => {
  if (value == null) return "—";
  const amount = Number(value);
  const magnitude = Math.abs(amount);
  if (magnitude >= 100_000_000) return `${shortMoneyFormat.format(amount / 100_000_000)}억원`;
  if (magnitude >= 10_000) return `${shortMoneyFormat.format(amount / 10_000)}만원`;
  return won(Math.round(amount));
};
const ratio = (value) => (value == null ? "—" : percent.format(value));
const elapsed = (seconds) =>
  seconds == null ? "—" : `${Math.floor(seconds / 60)}분 ${Math.floor(seconds % 60)}초`;

const PlatformNames = createContext({});
function PlatformName({ id }) {
  const names = useContext(PlatformNames);
  return names[String(id)] || `이름 미확인 (${id})`;
}

const REPORT_DEFAULT_START_DATE = "2026-10-01";
const REPORT_DEFAULT_END_DATE = "2026-11-30";
function initialPeriod(startDate = REPORT_DEFAULT_START_DATE, endDate = REPORT_DEFAULT_END_DATE) {
  return {
    start_date: startDate,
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
  const [attempt, setAttempt] = useState(0);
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
        if (!controller.signal.aborted) setResult({ path, revision, attempt, data });
      } catch (error) {
        if (!controller.signal.aborted)
          setResult({ path, revision, attempt, error: error.message });
      }
    }
    load();
    return () => controller.abort();
  }, [path, revision, attempt]);
  const current =
    result?.path === path && result.revision === revision && result.attempt === attempt;
  return { ...(current ? result : {}), retry: () => setAttempt((value) => value + 1) };
}

function ReportTable({ columns, rows, numericColumns = [] }) {
  const pagination = useListPagination(rows.length, JSON.stringify(rows.map((row) => row.key)));
  const paged = rows.length > 10;
  return (
    <>
      {paged && (
        <div className="list-page-tools">
          <PageSizeSelect value={pagination.pageSize} onChange={pagination.setPageSize} />
        </div>
      )}
      <div style={{ overflowX: "auto", maxHeight: 360 }}>
        <table style={{ width: "100%" }}>
          <thead>
            <tr>
              {columns.map((label, index) => (
                <th
                  key={label}
                  scope="col"
                  className={numericColumns.includes(index) ? "num" : undefined}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(pagination.start, pagination.end).map(({ key, cells }) => (
              <tr key={key}>
                {cells.map((cell, index) => (
                  <td
                    key={columns[index]}
                    className={numericColumns.includes(index) ? "num" : undefined}
                  >
                    {reportLabel(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {paged && (
        <Pagination
          total={rows.length}
          page={pagination.page}
          pageSize={pagination.pageSize}
          onChange={pagination.setPage}
        />
      )}
    </>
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
  if (result.error) return <ReportFailure onRetry={result.retry}>{result.error}</ReportFailure>;
  if (!result.data) return <ReportSkeleton />;
  if (result.data.status === "UNAVAILABLE") {
    if (result.data.reason === "ROW_LIMIT") {
      return (
        <ReportMessage>
          모델 입력 한도를 초과했습니다. 기간을 줄이거나 필터를 선택해 주세요.
        </ReportMessage>
      );
    }
    return (
      <ReportFailure onRetry={result.retry}>
        {modelErrors[result.data.reason] ?? "현재 모델 결과를 계산할 수 없습니다."}
      </ReportFailure>
    );
  }
  return children(result.data);
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 매출과 지급액을 날짜별 그래프 및 원 단위 상세 금액으로 표시합니다.
 */
function Trend({ points, overview = false, periodLabel = "일별" }) {
  if (!points.length) return <p>조회 기간에 매출·지급 내역이 없습니다.</p>;
  const series = [
    { name: "결제액", field: "gross_sales" },
    { name: "실제 지급액", field: "paid_amount" },
  ].map(({ name, field }) => ({
    name,
    points: points.map((point) => ({
      date: point.date,
      value: Number(point[field]),
      displayValue: point[field],
    })),
  }));
  const label = `${periodLabel} 결제 및 지급 추이`;
  if (overview)
    return (
      <div className="report-trend">
        <TimeChart series={series} format={won} axisFormat={shortWon} label={label} />
      </div>
    );
  return (
    <>
      <ReportTrend
        Chart={TimeChart}
        label={label}
        format={won}
        axisFormat={shortWon}
        series={series}
      />
      <details>
        <summary>{periodLabel} 금액 보기</summary>
        <ReportTable
          columns={[periodLabel === "일별" ? "날짜" : "집계 구간 시작일", "결제액", "지급액"]}
          numericColumns={[1, 2]}
          rows={points.map((point) => ({
            key: point.date,
            cells: [point.date, won(point.gross_sales), won(point.paid_amount)],
          }))}
        />
      </details>
    </>
  );
}

function AnalysisSection({ title, action, children }) {
  return (
    <section>
      {action ? (
        <div className="report-section-heading">
          <h3 className="report-section-title">{title}</h3>
          {action}
        </div>
      ) : (
        <h3 className="report-section-title">{title}</h3>
      )}
      {children}
    </section>
  );
}

function Distribution({ rows, value, format, fractional = false }) {
  if (!rows.length) return <p className="report-meta">표시할 비교 데이터가 없습니다.</p>;
  const option = {
    ...chartBase,
    grid: { ...chartBase.grid, left: 12, right: 68, top: 12, bottom: 20 },
    tooltip: {
      ...chartBase.tooltip,
      trigger: "item",
      formatter: ({ name, dataIndex }) => {
        const row = rows[rows.length - 1 - dataIndex];
        return `${name}: ${format(value(row), row)}`;
      },
    },
    legend: { show: false },
    xAxis: { type: "value", max: fractional ? 1 : undefined, ...chartBase.valueAxis },
    yAxis: {
      type: "category",
      data: rows.map((row) => row.name).reverse(),
      ...chartBase.categoryAxis,
    },
    series: [
      {
        type: "bar",
        data: rows
          .map(value)
          .reverse()
          .map((amount, index) => ({
            value: amount,
            itemStyle: { color: chartColors[index % chartColors.length] },
          })),
        barMaxWidth: 20,
        label: {
          show: true,
          position: "right",
          formatter: ({ dataIndex }) => {
            const row = rows[rows.length - 1 - dataIndex];
            return format(value(row), row);
          },
          color: "#111827",
          fontSize: 16,
        },
      },
    ],
  };
  return (
    <EChart
      option={option}
      label="군집별 특성 비교"
      height={Math.max(280, rows.length * 38 + 70)}
    />
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 종합 현황에 핵심 지표와 두 차트를 표시하고 각 차트의 상세 화면을 연결합니다.
 */
function Overview({ summary, trends, settlements, onOpenDetails }) {
  if (summary.status === "NO_DATA")
    return <ReportMessage>조회 조건에 맞는 결제·지급 데이터가 없습니다.</ReportMessage>;

  const data = summary.data;
  const change = data.gross_sales_change_ratio;
  const industries = [...settlements.industry_breakdown].sort(
    (left, right) => right.share - left.share,
  );

  return (
    <>
      <ReportMetrics
        className="report-overview-kpis"
        title="주요 거래 현황"
        items={[
          {
            label: "총 결제액",
            value: shortWon(data.gross_sales),
            fullValue: won(data.gross_sales),
            note:
              change == null
                ? "이전 기간 비교값 없음"
                : `${change > 0 ? "+" : ""}${ratio(change)} 직전 동일 기간 대비`,
          },
          {
            label: "총 결제 건수",
            value: `${count(data.transaction_count)} 건`,
            note: `취소 ${count(data.cancel_count)} 건`,
          },
          {
            label: "실제 지급액",
            value: shortWon(data.paid_amount),
            fullValue: won(data.paid_amount),
            note: "완료된 입점사 지급",
          },
          {
            label: "지급 실패율",
            value: ratio(data.failure_rate),
            note: `${count(data.terminal_payout_count)} 건 중 ${count(data.failed_payout_count)} 건 실패`,
          },
        ]}
      />
      <section className="report-overview-trend">
        <div className="report-overview-section-heading">
          <h2>결제 및 지급 추이</h2>
          <button type="button" onClick={() => onOpenDetails("transactions")}>
            거래 실적 보기 <Icon name="chevron" size={14} />
          </button>
        </div>
        <Trend points={trends} overview />
      </section>
      <section>
        <div className="report-overview-section-heading">
          <h2>업종별 지급 비중</h2>
          <button type="button" onClick={() => onOpenDetails("settlements")}>
            정산 실적 보기 <Icon name="chevron" size={14} />
          </button>
        </div>
        {industries.length ? (
          <EChart
            option={{
              ...chartBase,
              grid: { ...chartBase.grid, left: 8, right: 48, top: 12, bottom: 16 },
              tooltip: {
                ...chartBase.tooltip,
                trigger: "item",
                formatter: ({ name, value }) => `${name}: ${ratio(value)}`,
              },
              legend: { show: false },
              xAxis: {
                type: "value",
                max: 1,
                ...chartBase.valueAxis,
                axisLabel: { ...chartBase.valueAxis.axisLabel, formatter: (value) => ratio(value) },
              },
              yAxis: {
                type: "category",
                data: industries.map(({ industry }) => reportLabel(industry) ?? "미분류").reverse(),
                ...chartBase.categoryAxis,
              },
              series: [
                {
                  type: "bar",
                  data: industries.map(({ share }) => share).reverse(),
                  barMaxWidth: 20,
                  itemStyle: { color: chartColors[0] },
                  label: {
                    show: true,
                    position: "right",
                    formatter: ({ value }) => ratio(value),
                    fontSize: 16,
                    color: "#111827",
                  },
                },
              ],
            }}
            label="업종별 지급 비중"
            height={320}
          />
        ) : (
          <p>완료된 지급 내역이 없습니다.</p>
        )}
      </section>
    </>
  );
}

const trendPeriods = [
  ["day", "일별"],
  ["week", "주별"],
  ["month", "월별"],
  ["quarter", "분기별"],
];

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 한국 날짜 기준 일별 금액을 월요일 시작 주, 월 또는 분기 단위로 합산합니다.
 */
function groupTrend(points, period) {
  if (period === "day") return points;
  const totals = new Map();
  for (const point of points) {
    const day = new Date(point.date);
    if (period === "week") {
      day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
    } else {
      day.setUTCDate(1);
      if (period === "quarter") day.setUTCMonth(Math.floor(day.getUTCMonth() / 3) * 3);
    }
    const date = day.toISOString().slice(0, 10);
    const total = totals.get(date) ?? { date, gross_sales: 0n, paid_amount: 0n };
    total.gross_sales += BigInt(point.gross_sales);
    total.paid_amount += BigInt(point.paid_amount);
    totals.set(date, total);
  }
  return [...totals.values()].sort((left, right) => left.date.localeCompare(right.date));
}

function TransactionTrend({ points }) {
  const [period, setPeriod] = useState("day");
  return (
    <AnalysisSection
      title="결제 및 지급 추이"
      action={
        <Tabs
          items={trendPeriods}
          value={period}
          onChange={setPeriod}
          label="집계 단위"
          level="secondary"
        />
      }
    >
      {period !== "day" && <p className="report-meta">조회 기간에 포함된 날짜만 합산합니다.</p>}
      <Trend
        points={groupTrend(points, period)}
        periodLabel={trendPeriods.find(([id]) => id === period)[1]}
      />
    </AnalysisSection>
  );
}

function WeekdaySales({ points }) {
  if (!points.length) return <p>조회 기간에 결제 내역이 없습니다.</p>;
  const days = ["월", "화", "수", "목", "금", "토", "일"];
  const totals = days.map((name, cluster) => ({ name: `${name}요일`, cluster, amount: 0n }));
  for (const { date, gross_sales } of points) {
    totals[(new Date(date).getUTCDay() + 6) % 7].amount += BigInt(gross_sales);
  }
  return (
    <Distribution
      rows={totals}
      value={(row) => Number(row.amount)}
      format={(_, row) => won(row.amount)}
    />
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 결제수단별 거래 건수의 비중을 도넛과 상세 표로 표시합니다.
 */
function PaymentMethodStatistics({ methods, total }) {
  if (!methods.length || !total) return <p>결제 내역이 없습니다.</p>;
  const rows = [...methods].sort((left, right) => right.transaction_count - left.transaction_count);
  const segments = rows.map((row) => ({ ...row, share: row.transaction_count / total }));
  return (
    <>
      <EChart
        option={{
          ...chartBase,
          tooltip: {
            ...chartBase.tooltip,
            trigger: "item",
            formatter: ({ name, value, percent: share }) =>
              `${name}: ${count(value)} 건 (${share} %)`,
          },
          legend: { ...chartBase.legend, bottom: 0 },
          series: [
            {
              type: "pie",
              radius: ["38%", "60%"],
              center: ["50%", "44%"],
              label: {
                show: true,
                position: "outside",
                formatter: "{d}%",
                color: "#172033",
                distanceToLabelLine: 6,
                edgeDistance: 18,
                bleedMargin: 8,
                fontWeight: 700,
                fontSize: 16,
              },
              labelLine: { show: true, length: 16, length2: 16, lineStyle: { width: 1.5 } },
              labelLayout: { hideOverlap: true },
              avoidLabelOverlap: true,
              data: segments.map((row) => ({
                name: reportLabel(row.payment_method) ?? "미분류",
                value: row.transaction_count,
              })),
            },
          ],
        }}
        label="결제수단별 거래 건수 비중"
        height={320}
      />
      <details>
        <summary>결제수단별 상세 실적 보기</summary>
        <ReportTable
          columns={["결제수단", "거래건수", "비중", "결제액"]}
          numericColumns={[1, 2, 3]}
          rows={segments.map((row) => ({
            key: row.payment_method ?? "",
            cells: [
              reportLabel(row.payment_method) ?? "미분류",
              count(row.transaction_count),
              ratio(row.share),
              won(row.gross_sales),
            ],
          }))}
        />
      </details>
    </>
  );
}

function PayoutOutcomes({ successful, failed }) {
  const total = successful + failed;
  if (!total) return <p>조회 기간에 성공·실패 결과가 집계된 지급 건이 없습니다.</p>;
  const outcomes = [
    ["성공", successful],
    ["실패", failed],
  ];
  return (
    <>
      <div className="report-payout-bar" aria-hidden="true">
        {outcomes.map(([label, value]) => (
          <span key={label} style={{ width: `${(value / total) * 100}%` }} />
        ))}
      </div>
      <ul className="report-payout-legend">
        {outcomes.map(([label, value]) => (
          <li key={label}>
            <i aria-hidden="true" />
            {label}{" "}
            <strong>
              {count(value)} 건 · {ratio(value / total)}
            </strong>
          </li>
        ))}
      </ul>
    </>
  );
}

function Statistics({ summary, trends, settlements, section }) {
  if (summary.status === "NO_DATA")
    return <ReportMessage>조회 조건에 맞는 결제·지급 데이터가 없습니다.</ReportMessage>;
  const data = summary.data;
  const industryBreakdown = (
    <AnalysisSection title="업종별 지급 비중">
      {settlements.industry_breakdown.length ? (
        <ReportTable
          columns={["업종", "지급액", "비중"]}
          numericColumns={[1, 2]}
          rows={settlements.industry_breakdown.map((row) => ({
            key: row.industry ?? "",
            cells: [
              reportLabel(row.industry) ?? "미분류",
              won(row.paid_amount),
              <span className="report-share">
                <span
                  className="report-share-track"
                  role="img"
                  aria-label={`${reportLabel(row.industry) ?? "미분류"} 지급 비중 ${ratio(row.share)}`}
                  style={{ "--share": `${Math.max(0, Math.min(100, row.share * 100))}%` }}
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
  );
  if (section === "transactions")
    return (
      <>
        <ReportMetrics
          title="선택 범위 거래 실적"
          items={[
            {
              label: "결제금액",
              value: shortWon(data.gross_sales),
              fullValue: won(data.gross_sales),
            },
            { label: "거래건수", value: `${count(data.transaction_count)} 건` },
            {
              label: "취소금액",
              value: shortWon(data.cancel_amount),
              fullValue: won(data.cancel_amount),
            },
            { label: "취소건수", value: `${count(data.cancel_count)} 건` },
          ]}
        />
        <TransactionTrend points={trends} />
      </>
    );
  if (section === "time-region")
    return (
      <>
        <AnalysisSection title="주·요일별 결제액">
          <DailySalesBubbleChart points={trends} format={won} />
          <details>
            <summary>요일별 합계 보기</summary>
            <WeekdaySales points={trends} />
          </details>
        </AnalysisSection>
        <ReportMessage>
          현재 통계 API는 요일별 결제액으로 합산할 수 있는 일별 금액을 제공합니다. 시간대별 거래량과
          지역별 결제 집계는 아직 제공되지 않습니다.
        </ReportMessage>
      </>
    );
  if (section === "settlements")
    return (
      <>
        <AnalysisSection title="지급 결과 비중">
          <PayoutOutcomes
            successful={data.terminal_payout_count - data.failed_payout_count}
            failed={data.failed_payout_count}
          />
        </AnalysisSection>
        {industryBreakdown}
        <ReportMetrics
          title="처리 품질"
          items={[
            { label: "평균 처리시간", value: elapsed(data.average_processing_seconds) },
            {
              label: "중앙값",
              value: elapsed(data.median_processing_seconds),
              note: `표본 ${count(data.processing_sample_count)} 건`,
            },
            {
              label: "마지막 정보계 적재",
              value: data.last_loaded_at ? dateTime.format(new Date(data.last_loaded_at)) : "—",
            },
            {
              label: "기간 내 미지급 잔액",
              value: shortWon(data.outstanding_amount),
              fullValue: won(data.outstanding_amount),
              note: data.outstanding_amount == null ? "과거 잔액 이력 없음" : null,
            },
          ]}
        />
      </>
    );
  return (
    <AnalysisSection title="결제수단별 거래 비중">
      <PaymentMethodStatistics methods={data.payment_methods} total={data.transaction_count} />
    </AnalysisSection>
  );
}

const modelErrors = {
  MODEL_FILE_MISSING: "저장된 모델 파일이 없습니다.",
  INVALID_TRANSACTION_DATA: "정보계 결제 데이터의 형식을 확인해 주세요.",
  INFERENCE_FAILED: "모델 추론 중 오류가 발생했습니다.",
};

function ModelResult({ output, empty, children }) {
  if (!output) return <ReportMessage>이 분석의 응답이 아직 제공되지 않습니다.</ReportMessage>;
  if (output.status === "READY") return children(output.data);
  if (output.status === "NO_DATA") return <ReportMessage>{empty}</ReportMessage>;
  return (
    <ReportMessage error>
      {modelErrors[output.reason] ?? "현재 모델 결과를 계산할 수 없습니다."}
    </ReportMessage>
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 선택한 예측 기간과 계열의 추정값을 실제 결제와 구분하고 날짜별 값을 표시합니다.
 */
function ForecastView({ rows, through, applied, revision, field }) {
  const [seriesId, setSeriesId] = useState("TOTAL");
  const series = [...new Map(rows.map((row) => [row.series_id, row])).values()];
  const selected = series.find((row) => row.series_id === seriesId) ?? series[0];
  const points = rows
    .filter((row) => row.series_id === selected.series_id)
    .sort((left, right) => left.date.localeCompare(right.date));
  const total = points.reduce((sum, point) => sum + BigInt(point[field]), 0n);
  const peak = points.reduce((highest, point) =>
    BigInt(point[field]) > BigInt(highest[field]) ? point : highest,
  );
  const weatherDays = points.filter((row) => row.weather_forecast_used).length;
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
  const hasActualPeriod = Boolean(through && through >= applied.start_date);
  const actual = useReport(
    field === "gross_sales" && hasActualPeriod ? `statistics?${queryFor(actualFilters)}` : null,
    revision,
  );
  const actualPoints = (actual.data?.trends ?? []).map(({ date, gross_sales }) => ({
    date,
    value: Number(gross_sales),
    displayValue: gross_sales,
  }));
  const label = field === "gross_sales" ? "결제금액" : "거래건수";
  const format = field === "gross_sales" ? won : (value) => `${count(value)} 건`;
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
    <AnalysisSection title={`${label} 예측`}>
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
                    ? `업종 · ${reportLabel(row.industry)}`
                    : `플랫폼 · ${reportLabel(row.industry)} / ${row.platform_id}`}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="report-meta">
        <strong>실제 데이터 기준일</strong> {through} · <strong>{predictionLabel} 대상 기간</strong>{" "}
        {firstTarget} ~ {lastTarget} (KST)
      </p>
      <ReportMetrics
        items={[
          { label: `${points.length}일 예상 ${label} 합계`, value: format(total) },
          { label: `예상 ${label} 최고일`, value: peak.date, note: format(peak[field]) },
        ]}
      />
      <div className="report-forecast-chart">
        <ReportTrend
          Chart={TimeChart}
          series={chartSeries}
          format={format}
          axisFormat={field === "gross_sales" ? shortWon : format}
          label={actualPoints.length ? `실제 및 예상 ${label} 추이` : `예상 ${label} 추이`}
          forecastThrough={through}
        />
      </div>
      {field === "transaction_count" ? (
        <p>일별 실제 거래건수는 현재 통계 API에서 제공되지 않습니다.</p>
      ) : actual.error ? (
        <ReportFailure onRetry={actual.retry}>실제 결제 추이 · {actual.error}</ReportFailure>
      ) : !hasActualPeriod ? (
        <p role="status">조회 시작일부터 예측 기준일까지 비교할 실제 결제 기간이 없습니다.</p>
      ) : !actual.data ? (
        <ReportSkeleton compact label="실제 결제 추이를 조회하고 있습니다." />
      ) : !actualPoints.length ? (
        <p role="status">선택한 계열의 실제 결제 추이가 없습니다.</p>
      ) : null}
      <div className="report-forecast-inputs">
        <h4>예측에 활용한 데이터</h4>
        <ul>
          <li>내부 거래 이력</li>
          <li>공휴일 달력</li>
          <li>
            기상 관측 {points.some((row) => row.weather_observation_used) ? "반영" : "자료 없음"}
          </li>
          <li>
            기상 예보 {weatherDays}/{points.length}일 반영
          </li>
        </ul>
      </div>
      <details>
        <summary>날짜별 예측값 보기</summary>
        <ReportTable
          columns={["날짜", "예상 결제금액", "예상 거래건수"]}
          numericColumns={[1, 2]}
          rows={points.map((row) => ({
            key: row.date,
            cells: [row.date, won(row.gross_sales), count(row.transaction_count)],
          }))}
        />
      </details>
    </AnalysisSection>
  );
}

const clusterAmountFormat = new Intl.NumberFormat("ko-KR", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const clusterAmount = (value) =>
  value == null ? "결제액 미집계" : `건당 ${clusterAmountFormat.format(Number(value))} 원`;

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 군집 평균 지표로 입점사 유형 이름을 만들고 산점도와 비교표에 같은 이름을 적용합니다.
 */
/** 담당자: 김다윤 / 날짜: 2026-12-09 / 기능: 군집별 식별 배지와 평균 결제액·거래 빈도를 두 줄로 구분합니다. */
function ClusterProfile({ row }) {
  return (
    <div className="report-cluster-profile">
      <span className="report-cluster-badge">군집 {row.cluster}</span>
      <div>
        <strong>{clusterAmount(row.avg_payment_amount)}</strong>
        <small>
          {row.daily_count == null
            ? `주요 결제 시간 ${row.peak_hour}시`
            : `일평균 ${count(row.daily_count)}건`}
        </small>
      </div>
    </div>
  );
}

function MerchantClusters({ rows }) {
  const profiles = rows.map((row) => ({
    ...row,
    name: `${clusterAmount(row.avg_payment_amount)} · ${row.daily_count == null ? "거래 빈도 미집계" : `일평균 ${count(row.daily_count)}건`}`,
  }));
  return (
    <>
      <MerchantClusterChart rows={profiles} format={{ won, count, ratio }} />
      <h4 className="report-cluster-heading">입점사 유형별 주요 특성</h4>
      <ReportTable
        numericColumns={[1, 2, 3, 4, 5, 6, 7]}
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
        rows={profiles.map((row) => ({
          key: row.cluster,
          cells: [
            <ClusterProfile row={row} />,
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
          numericColumns={[4, 5]}
          rows={profiles.flatMap((row) =>
            row.merchants.map((merchant) => ({
              key: JSON.stringify([merchant.industry, merchant.platform_id, merchant.merchant_id]),
              cells: [
                reportLabel(merchant.industry),
                merchant.platform_id,
                merchant.merchant_id,
                <ClusterProfile row={row} />,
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
  const profiles = [...rows]
    .sort((left, right) => right.share - left.share)
    .map((row) => ({
      ...row,
      name: `${clusterAmount(row.avg_payment_amount)} · 최다 ${row.peak_hour}시형`,
    }));
  return (
    <>
      <p className="report-meta">
        결제금액, 결제수단, 시간대 등의 특성으로 분류합니다. 동일 고객의 여러 결제도 건별로
        집계합니다.
      </p>
      <Distribution
        rows={profiles}
        value={(row) => row.share}
        format={(value, row) => `${count(row.count)} 건 · ${ratio(value)}`}
        fractional
      />
      <h4 className="report-cluster-heading">결제 유형별 주요 특성</h4>
      <ReportTable
        numericColumns={[1, 2, 3, 4, 5, 6, 7, 8, 9]}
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
        rows={profiles.map((row) => ({
          key: row.cluster,
          cells: [
            <ClusterProfile row={row} />,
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
    </>
  );
}

const anomalyTitles = {
  payment: "결제 패턴 변화",
  cancel: "취소 패턴 변화",
};

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 플랫폼 단위 탐지 현황을 요약하고 선택한 경보의 검토 근거를 우측 패널로 연결합니다.
 */
function AnomalyDetails({ alerts, alert_count, scored_windows }) {
  const [selected, setSelected] = useState(null);
  const alertPages = useListPagination(
    alerts.length,
    JSON.stringify(alerts.map(({ date, platform_id, family }) => [date, platform_id, family])),
  );
  const daily = new Map();
  alerts.forEach(({ date }) => daily.set(date, (daily.get(date) ?? 0) + 1));
  const points = [...daily]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, value]) => ({ date, value }));

  return (
    <>
      <ReportMetrics
        title="이상징후 모니터링"
        items={[
          { label: "전체 탐지", value: `${count(alert_count)} 건` },
          { label: "평가 구간", value: `${count(scored_windows)} 건` },
          {
            label: "평가 대비 탐지 비율",
            value: ratio(scored_windows ? alert_count / scored_windows : null),
          },
        ]}
      />
      {alerts.length ? (
        <>
          <AnalysisSection title="날짜별 이상 패턴 탐지 건수">
            {alert_count > alerts.length && (
              <p className="report-meta">
                차트와 목록에 최근 {count(alerts.length)} 건을 표시합니다. 전체 탐지 건수는{" "}
                {count(alert_count)} 건입니다.
              </p>
            )}
            <div className="report-anomaly-chart">
              <ReportTrend
                Chart={TimeChart}
                label="응답에 포함된 이상 패턴의 기준일별 탐지 건수"
                format={(value) => `${count(value)} 건`}
                series={[{ name: "탐지 건수", points, showGaps: true, markDetected: true }]}
              />
            </div>
          </AnalysisSection>
          <AnalysisSection title="검토 필요 항목">
            <div className="list-page-tools">
              <span>전체 {count(alerts.length)}건</span>
              <PageSizeSelect value={alertPages.pageSize} onChange={alertPages.setPageSize} />
            </div>
            <ul className="report-anomaly-list">
              {alerts.slice(alertPages.start, alertPages.end).map((row) => (
                <li key={JSON.stringify([row.date, row.industry, row.platform_id, row.family])}>
                  <button
                    type="button"
                    data-work-attention="warning"
                    aria-haspopup="dialog"
                    onClick={() => setSelected(row)}
                  >
                    <span className="report-anomaly-indicator">
                      <Icon name="bell" size={17} />
                    </span>
                    <span>
                      <strong>{anomalyTitles[row.family]}</strong>
                      <small>
                        {row.date} · {reportLabel(row.industry)} ·{" "}
                        <PlatformName id={row.platform_id} />
                      </small>
                    </span>
                    <Icon name="chevron" />
                  </button>
                </li>
              ))}
            </ul>
            <Pagination
              total={alerts.length}
              page={alertPages.page}
              pageSize={alertPages.pageSize}
              onChange={alertPages.setPage}
              itemCount={Math.min(alertPages.pageSize, alerts.length - alertPages.start)}
            />
          </AnalysisSection>
        </>
      ) : (
        <ReportMessage>평가한 구간에서 탐지된 이상 패턴이 없습니다.</ReportMessage>
      )}
      {selected && (
        <AnomalyReviewPanel
          alert={selected}
          title={anomalyTitles[selected.family]}
          Table={ReportTable}
          format={{ count, won, ratio }}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}

function AnalysisDetail({ tab, section, data, applied, revision, onOpenDetails }) {
  switch (tab) {
    case "overview":
      return <Overview {...data} onOpenDetails={onOpenDetails} />;
    case "statistics":
      return <Statistics {...data} section={section} />;
    case "forecast":
      return (
        <ModelResult output={data} empty="예측 기준일까지 연속 7일 이상의 관측 이력이 필요합니다.">
          {(rows) => (
            <ForecastView
              rows={rows}
              through={data.metadata.through}
              applied={applied}
              revision={revision}
              field={section}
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
    case "patterns":
      if (section !== "merchants") return <PaymentAnalysis section={section} data={data} />;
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

function PaymentAnalysis({ section, data }) {
  if (section === "payments")
    return (
      <AnalysisSection title="개별 결제 유형별 분포">
        <ModelResult output={data} empty="조회 기간에 분석 가능한 결제가 없습니다.">
          {(rows) => <PaymentClusters rows={rows} />}
        </ModelResult>
      </AnalysisSection>
    );
  return (
    <AnalysisSection title="결제 연관규칙">
      <ModelResult output={data} empty="선택한 조건에서 탐색 기준을 충족한 연관규칙이 없습니다.">
        {({ rules, rule_count, sample_count }) => (
          <>
            <p>
              분석 표본 {count(sample_count)} 건 · 규칙 {count(rule_count)} 개
              {rule_count > rules.length && ` · ${rules.length} 개 표시`}
            </p>
            {rules.length > 0 && (
              <details className="report-rule-distribution">
                <summary>지지도·신뢰도·향상도 비교 보기</summary>
                <EChart
                  option={{
                    ...chartBase,
                    tooltip: {
                      ...chartBase.tooltip,
                      trigger: "item",
                      formatter: ({ data }) =>
                        `${data.name}\n지지도 ${ratio(data.value[0])}\n신뢰도 ${ratio(data.value[1])}\n향상도 ${data.value[2].toFixed(2)}배`,
                    },
                    legend: { show: false },
                    xAxis: {
                      type: "value",
                      name: "지지도",
                      ...chartBase.valueAxis,
                      axisLabel: { ...chartBase.valueAxis.axisLabel, formatter: ratio },
                    },
                    yAxis: {
                      type: "value",
                      name: "신뢰도",
                      ...chartBase.valueAxis,
                      axisLabel: { ...chartBase.valueAxis.axisLabel, formatter: ratio },
                    },
                    series: [
                      {
                        type: "scatter",
                        data: rules.map((rule) => ({
                          name: `${rule.antecedent} → ${rule.consequent}`,
                          value: [rule.support, rule.confidence, rule.lift],
                        })),
                        symbolSize: (value) => Math.min(36, 10 + Math.max(0, value[2]) * 6),
                        itemStyle: { color: chartColors[0], opacity: 0.8 },
                      },
                    ],
                  }}
                  label="결제 연관규칙 지지도·신뢰도·향상도 버블 차트"
                  height={370}
                />
              </details>
            )}
            <ReportTable
              columns={["조건", "결과", "지지도", "신뢰도", "향상도", "비교 기준"]}
              numericColumns={[2, 3, 4]}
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
    </AnalysisSection>
  );
}

const reportMenuPaths = {
  forecast: "m3 17 6-6 4 4 8-8m-5 0h5v5",
  anomalies: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM12 8v4m0 3v.1",
  patterns:
    "M12 8v4m-6 4v-4h12v4M14 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM8 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
  chat: "M10 3c0 4-3 7-7 7 4 0 7 3 7 7 0-4 3-7 7-7-4 0-7-3-7-7zm8 11v6m-3-3h6",
};

function ReportMenuIcon({ tab }) {
  if (tab === "overview") return <Icon name="grid" size={17} />;
  if (tab === "statistics") return <Icon name="chart" size={17} />;
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={reportMenuPaths[tab]} />
    </svg>
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 주 메뉴와 하위 메뉴를 클릭 또는 방향키로 전환합니다.
 */
function ReportTabs({ items, selected, onSelect, group, label, panelId, statisticsTab }) {
  return (
    <Tabs
      items={items}
      value={selected}
      onChange={onSelect}
      label={label}
      level={group === "main" ? "primary" : "secondary"}
      className={`report-internal-tabs report-internal-tabs--${group}`}
      idPrefix={`report-${group}`}
      panelId={panelId}
      getTabRef={(id, element) => {
        if (id === "statistics" && statisticsTab) statisticsTab.current = element;
      }}
      renderLabel={({ value, label: title }) => (
        <>
          {group === "main" && <ReportMenuIcon tab={value} />}
          {title}
        </>
      )}
    />
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 활성 메뉴와 조회 조건으로 현재 필요한 분석 API 주소만 결정합니다.
 */
function reportRequest(tab, section, query, horizon) {
  if (!query) return null;
  const path = {
    overview: "statistics",
    statistics: "statistics",
    forecast: "forecast",
    anomalies: section === "merchant-alerts" ? "anomalies" : null,
    patterns: patternPaths[section],
  }[tab];
  if (!path) return null;
  return `${path}?${query}${tab === "forecast" ? `&horizon=${horizon}` : ""}`;
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 리포트 필터와 금융 AI 탭을 연결하고 선택한 분석 결과를 표시합니다.
 */
function Reports({ platforms = [] }) {
  const platformNames = Object.fromEntries(
    platforms.map((platform) => [String(platform.platform_id), platform.platform_name]),
  );
  const [tab, setTab] = useState("overview");
  const [selectedSections, setSelectedSections] = useState({});
  const openDetails = (id) => {
    setSelectedSections((current) => ({ ...current, statistics: id }));
    setTab("statistics");
    statisticsTab.current?.focus();
    statisticsTab.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  const statisticsTab = useRef(null);
  const items = sections[tab];
  const section =
    selectedSections[tab] ?? (tab === "anomalies" ? "merchant-alerts" : items?.[0][0]);
  const [draft, setDraft] = useState(initialPeriod);
  const [applied, setApplied] = useState(initialPeriod);
  const [validation, setValidation] = useState("");
  const [revision, setRevision] = useState(0);
  const [horizon, setHorizon] = useState(7);
  const options = useReport("filters");
  const filters = options.data?.data;
  const latest = filters?.latest_observed_date;
  const calendarMax = latest || seoulDay.format(new Date());
  const calendarMin = new Date(Date.parse(`${calendarMax}T00:00:00Z`) - 365 * 86400000)
    .toISOString()
    .slice(0, 10);
  const defaultStartDate = REPORT_DEFAULT_START_DATE;
  const defaultEndDate = REPORT_DEFAULT_END_DATE;

  const query = applied ? queryFor(applied) : null;
  const filtersChanged = Boolean(applied && String(queryFor(draft)) !== String(query));
  const analysis = useReport(reportRequest(tab, section, query, horizon), revision);
  const merchants = filters?.merchants.filter((entry) => entry.platform_id === draft.platform_id);
  const change = (event) => {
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
    if (draft.start_date < calendarMin || draft.end_date > calendarMax) {
      setValidation(`선택 가능한 기간은 ${calendarMin} ~ ${calendarMax}입니다.`);
      return;
    }
    if (!(days >= 1 && days <= 366)) {
      setValidation("조회 기간을 1일에서 366일 사이로 선택해 주세요.");
      return;
    }
    setValidation("");
    event.currentTarget.querySelector(".report-period").open = false;
    setApplied(draft);
    setRevision((current) => current + 1);
  };

  return (
    <PlatformNames.Provider value={platformNames}>
      <div className="bank-report-body">
        <header className="bank-report-heading">
          <h1>금융 리포트</h1>
          <p>결제·정산 현황과 금융 데이터를 분석합니다.</p>
        </header>
        <ReportTabs
          items={tabs}
          selected={tab}
          onSelect={setTab}
          group="main"
          label="금융 리포트 메뉴"
          panelId="report-main-panel"
          statisticsTab={statisticsTab}
        />
        <div id="report-main-panel" role="tabpanel" aria-labelledby={`report-main-${tab}`}>
          {tab === "chat" ? (
            <div className="report-insights report-chat-content">
              <FinancialChat
                defaultStartDate={defaultStartDate}
                defaultEndDate={defaultEndDate}
                dataAsOf={latest}
                ReportTable={ReportTable}
              />
            </div>
          ) : (
            <div className="report-insights">
              <form
                className="filter-bar report-filters"
                onSubmit={apply}
                aria-label="리포트 조회 조건"
              >
                <details className="report-period">
                  <summary aria-label="조회 기간 선택">
                    {draft.start_date || draft.end_date
                      ? `${draft.start_date || "시작일"} ~ ${draft.end_date || "종료일"}`
                      : "조회 기간 선택"}
                  </summary>
                  <div className="report-period-fields">
                    <label>
                      <span>시작일</span>
                      <input
                        type="date"
                        name="start_date"
                        min={calendarMin}
                        max={
                          draft.end_date && draft.end_date < calendarMax
                            ? draft.end_date
                            : calendarMax
                        }
                        required
                        value={draft.start_date}
                        onChange={change}
                      />
                    </label>
                    <label>
                      <span>종료일</span>
                      <input
                        type="date"
                        name="end_date"
                        min={draft.start_date || calendarMin}
                        max={calendarMax}
                        required
                        value={draft.end_date}
                        onChange={change}
                      />
                    </label>
                    <Button
                      type="button"
                      onClick={(event) => {
                        const details = event.currentTarget.closest("details");
                        details.open = false;
                        details.querySelector("summary").focus();
                      }}
                    >
                      기간 선택 완료
                    </Button>
                  </div>
                </details>
                <label>
                  <select
                    aria-label="업종"
                    name="industry"
                    value={draft.industry}
                    onChange={change}
                  >
                    <option value="">전체 업종</option>
                    {filters?.industries.map((value) => (
                      <option key={value} value={value}>
                        {reportLabel(value)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <select
                    aria-label="플랫폼"
                    name="platform_id"
                    value={draft.platform_id}
                    onChange={change}
                  >
                    <option value="">전체 플랫폼</option>
                    {filters?.platforms.map((value) => (
                      <option key={value} value={value}>
                        {platformNames[String(value)] || `이름 미확인 (${value})`}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <select
                    aria-label="입점사"
                    name="merchant_id"
                    value={draft.merchant_id}
                    onChange={change}
                    disabled={!draft.platform_id}
                  >
                    <option value="">전체 입점사</option>
                    {merchants?.map(({ merchant_id }) => (
                      <option key={merchant_id}>{merchant_id}</option>
                    ))}
                  </select>
                </label>
                <Button type="submit">조건 적용</Button>
              </form>
              {validation && <ReportMessage error>{validation}</ReportMessage>}
              {filtersChanged && (
                <ReportMessage>조건을 적용하면 아래 결과가 갱신됩니다.</ReportMessage>
              )}
              {options.error && (
                <ReportFailure onRetry={options.retry}>
                  업종·플랫폼·입점사 필터를 불러오지 못했습니다.
                </ReportFailure>
              )}
              {items && (
                <ReportTabs
                  items={items}
                  selected={section}
                  onSelect={(id) => setSelectedSections((current) => ({ ...current, [tab]: id }))}
                  group="sub"
                  label={`${tabs.find(([id]) => id === tab)[1]} 하위 메뉴`}
                  panelId="report-analysis"
                />
              )}
              <div
                id="report-analysis"
                role={items ? "tabpanel" : undefined}
                aria-labelledby={items ? `report-sub-${section}` : undefined}
                className={`report-analysis-content${tab === "overview" ? " report-overview" : ""}`}
              >
                {applied && tab === "forecast" && (
                  <Tabs
                    items={[
                      [7, "7일 예측"],
                      [30, "30일 예측"],
                    ]}
                    value={horizon}
                    onChange={setHorizon}
                    label="예측 기간"
                    level="secondary"
                  />
                )}
                {tab === "anomalies" && section === "individual" ? (
                  <ReportMessage>
                    현재 이상징후 API는 플랫폼 단위 경보를 제공합니다. 개별 거래 탐지 내역은 아직
                    제공되지 않습니다.
                  </ReportMessage>
                ) : applied ? (
                  <ReportState result={analysis}>
                    {(data) => (
                      <>
                        {data.metadata?.through &&
                          !["forecast", "anomalies", "patterns"].includes(tab) && (
                            <dl className="report-analysis-dates">
                              <div>
                                <dt>분석 기준일</dt>
                                <dd>{data.metadata.through}</dd>
                              </div>
                              {data.metadata.latest_observed_date && (
                                <div>
                                  <dt>선택 범위 최신 관측일</dt>
                                  <dd>{data.metadata.latest_observed_date}</dd>
                                </div>
                              )}
                            </dl>
                          )}
                        <AnalysisDetail
                          key={tab}
                          tab={tab}
                          section={section}
                          data={data}
                          applied={applied}
                          revision={revision}
                          onOpenDetails={openDetails}
                        />
                      </>
                    )}
                  </ReportState>
                ) : options.data?.status === "NO_DATA" ? (
                  <ReportMessage>
                    현재 연결된 정보계에서 조회 가능한 결제·정산 데이터가 없습니다.
                  </ReportMessage>
                ) : options.data || options.error ? (
                  <ReportMessage>조회 기간을 선택해 주세요.</ReportMessage>
                ) : (
                  <ReportSkeleton label="최신 관측 완료일을 확인하고 있습니다." />
                )}
              </div>
              {applied && (
                <div className="report-context">
                  <p>
                    <strong>적용 기간</strong>
                    <span>
                      {applied.start_date} ~ {applied.end_date}
                    </span>
                  </p>
                  {latest && (
                    <p>
                      <strong>최신 관측 완료일</strong>
                      <span>{latest}</span>
                    </p>
                  )}
                  {filters?.latest_observation_loaded_at && (
                    <p>
                      <strong>마지막 정보계 적재</strong>
                      <span>{dateTime.format(new Date(filters.latest_observation_loaded_at))}</span>
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </PlatformNames.Provider>
  );
}

export default Reports;
