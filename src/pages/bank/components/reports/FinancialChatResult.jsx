/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 금융 AI 답변의 요약, 분석 기간, 지표, 시각화와 상세 데이터를 대화 안에 표시합니다.
 */
import EChart from "../../../../components/charts/EChart.jsx";
import { chartBase, chartColors } from "../../../../components/charts/chartTheme.js";
import {
  analysisTitle,
  formatCell,
  formatMetric,
  numericValue,
  presentFinancialResult,
} from "./financialChatPresentation.js";
import TimeChart from "./TimeChart.jsx";

const statusLabels = {
  clarify: "분석 조건을 조금 더 알려주세요",
  reject: "분석할 수 있는 범위를 안내합니다",
  no_data: "조건에 맞는 데이터가 없습니다",
  partial: "확인할 수 있는 결과를 먼저 정리했습니다",
};

const sentences = new Intl.Segmenter("ko-KR", { granularity: "sentence" });

function period(start, end) {
  return start && end ? `${start} ~ ${end}` : null;
}

function AnalysisPeriods({ tools, asOf }) {
  const periods = new Set(
    tools.flatMap(({ tool, metadata }) => {
      const forecast = tool === "forecast_transactions";
      const main = forecast
        ? period(metadata?.target_start_date, metadata?.target_end_date)
        : period(metadata?.start_date, metadata?.end_date);
      const previous = period(metadata?.previous_start_date, metadata?.previous_end_date);
      return [
        main && `${forecast ? "예측 기간" : "분석 기간"} ${main}`,
        previous && `비교 기간 ${previous}`,
      ].filter(Boolean);
    }),
  );
  if (asOf) periods.add(`데이터 기준일 ${asOf}`);
  return (
    periods.size > 0 && (
      <ul className="report-ai-periods">
        {[...periods].map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    )
  );
}

function KpiValue({ value, unit }) {
  if (unit === "원" && numericValue(value) != null) return formatMetric(value, "won", true);
  if (unit === "%" && numericValue(value) != null) return `${formatMetric(value)} %`;
  return `${numericValue(value) == null ? value : formatMetric(value)}${unit ?? ""}`;
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 실제 분석 수치를 기존 ECharts와 시계열 컴포넌트에 연결해 단위와 예측 구간을 표시합니다.
 */
function AnalysisChart({ chart }) {
  const { title, type, series, forecast, through } = chart;
  const format = (value) => formatMetric(value, chart.format);
  const axisFormat = (value) => formatMetric(value, chart.format, true);
  if (type === "line") {
    const dates = series.flatMap(({ points }) => points.map(({ x }) => String(x))).sort();
    const lines = series.flatMap(({ name, points, forecast: predicted }) => {
      const label = `${name} · ${predicted ? "예측값" : "실제값"}`;
      const values = points.map(({ x, y }) => ({ date: String(x), value: y }));
      const flagged = points.filter((point) => point.flagged && point.y != null);
      return [
        { name: label, points: values, forecast: predicted },
        ...(flagged.length
          ? [
              {
                name: `${name} · 이상징후`,
                points: flagged.map(({ x, y }) => ({ date: String(x), value: y })),
                markDetected: true,
              },
            ]
          : []),
      ];
    });
    return (
      <>
        {forecast && (
          <p className="report-ai-note">
            점선은 예측값입니다 · {dates[0]} ~ {dates.at(-1)}
            {through && ` · 관측 기준일 ${through}`}
          </p>
        )}
        <TimeChart
          series={lines}
          format={format}
          axisFormat={axisFormat}
          label={title}
          forecastThrough={forecast ? through : undefined}
          selectedDate={forecast ? dates[0] : undefined}
          compact
        />
      </>
    );
  }

  if (type === "pie" || type === "scatter") {
    const points = series[0].points.filter(({ y }) => y != null);
    return (
      <EChart
        label={title}
        height={300}
        option={{
          ...chartBase,
          tooltip: {
            ...chartBase.tooltip,
            trigger: "item",
            formatter: ({ name, value }) =>
              type === "pie" ? `${name}: ${format(value)}` : `${value[0]}, ${format(value[1])}`,
          },
          ...(type === "scatter" && {
            xAxis: { type: "value", ...chartBase.valueAxis },
            yAxis: { type: "value", ...chartBase.valueAxis, axisLabel: { formatter: axisFormat } },
          }),
          series: [
            {
              type,
              ...(type === "pie" ? { radius: ["35%", "63%"], label: { show: false } } : {}),
              data: points.map(({ x, y }) =>
                type === "pie" ? { name: x, value: y } : [Number(x), y],
              ),
            },
          ],
        }}
      />
    );
  }

  return (
    <div className="report-ai-bar">
      <EChart
        label={title}
        height={Math.max(190, series[0].points.length * (series.length > 1 ? 42 : 30) + 75)}
        option={{
          ...chartBase,
          grid: { ...chartBase.grid, top: 16, right: 32, bottom: series.length > 1 ? 48 : 22 },
          tooltip: {
            ...chartBase.tooltip,
            formatter: (items) =>
              [
                items[0]?.axisValue,
                ...items
                  .filter(({ value }) => value != null)
                  .map(({ seriesName, value }) => `${seriesName}: ${format(value)}`),
              ].join("\n"),
          },
          legend: { ...chartBase.legend, show: series.length > 1 },
          xAxis: {
            type: "value",
            ...chartBase.valueAxis,
            axisLabel: { ...chartBase.valueAxis.axisLabel, formatter: axisFormat },
          },
          yAxis: {
            type: "category",
            inverse: true,
            data: series[0].points.map(({ x }) => x),
            ...chartBase.categoryAxis,
            axisLabel: { ...chartBase.categoryAxis.axisLabel, width: 112, overflow: "truncate" },
          },
          series: series.map(({ name, points }, index) => ({
            name,
            type: "bar",
            barMaxWidth: 18,
            data: points.map(({ y }) => ({
              value: y,
              itemStyle: {
                color: y < 0 ? "#B45353" : chartColors[index % chartColors.length],
                borderRadius: y < 0 ? [4, 0, 0, 4] : [0, 4, 4, 0],
              },
            })),
          })),
        }}
      />
    </div>
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 별도 주요 지표가 없으면 선별 결과 표에 표시된 수치로 요약 카드를 구성합니다.
 */
function rankedIndicators(tables, ranking, labels) {
  const sortKey = ranking?.sort_by;
  const table = tables.find(
    ({ columns }) =>
      columns.some(({ key }) =>
        ranking ? key === ranking.group_by[0] : key === "platform_id" || key === "industry",
      ) &&
      (!sortKey || columns.some(({ key }) => key === sortKey)) &&
      columns.some(({ key }) => ["payment_amount_sum", "cancel_rate"].includes(key)),
  );
  if (!table || (!sortKey && table.rows.length !== 1)) return [];
  const row = table.rows[0];
  const key = row.platform_id != null ? "platform_id" : "industry";
  return table.columns
    .filter(
      ({ key }) =>
        ["payment_amount_sum", "payment_amount_sum_change_ratio", "cancel_rate"].includes(key) &&
        row[key] != null,
    )
    .map(({ key: metric, label }) => ({
      label,
      value: formatCell(row, metric, labels),
      title:
        sortKey && table.rows.length > 1
          ? `1위 · ${formatCell(row, key, labels)}`
          : formatCell(row, key, labels),
    }));
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 복합 금융 분석 응답의 전체 설명과 도구별 결과를 차트 우선 순서로 표시합니다.
 */
export default function FinancialChatResult({
  result,
  directory,
  ReportTable,
  dataAsOf,
  onPrepare,
  alternative,
}) {
  const { tables, charts, tools, labels } = presentFinancialResult(result, directory);
  const summary = labels
    .phrase(result.summary)
    .split(/\n+/)
    .flatMap((paragraph) => [...sentences.segment(paragraph)].map(({ segment }) => segment.trim()))
    .filter(Boolean);
  const responseKpis = (result.kpis ?? []).filter(({ label, value }) => label && value != null);
  const ranking = tools.find(
    ({ tool, arguments: args }) =>
      tool === "dynamic_analysis" &&
      args?.sort_by &&
      args.group_by?.length === 1 &&
      ["platform_id", "industry"].includes(args.group_by[0]),
  )?.arguments;
  const indicators = rankedIndicators(tables, ranking, labels);
  const rankTable =
    ranking?.sort_by === "cancel_rate" && ranking.group_by[0] === "platform_id"
      ? tables.find(
          ({ rows }) => rows[0].platform_id != null && numericValue(rows[0].cancel_rate) != null,
        )
      : null;
  if (rankTable && /(?:요청 조건 분석|취소율.*(?:결과|기준))/.test(summary[0])) {
    const row = rankTable.rows[0];
    const { start_date: start, end_date: end } = ranking.filters ?? {};
    const days = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
    const period = days > 0 ? `${start}~${end} (${days}일간) ` : "조회 기간 중 ";
    const name = formatCell(row, "platform_id", labels);
    const rate = new Intl.NumberFormat("ko-KR", {
      style: "percent",
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(row.cancel_rate);
    summary[0] = `${period}취소율이 가장 ${ranking.descending === false ? "낮은" : "높은"} 플랫폼은 ${name}이며, 취소율은 ${rate}입니다.`;
  }
  const kpis = responseKpis.length ? responseKpis : indicators;
  const insights = [
    ...new Set([
      ...summary.slice(2),
      ...(result.insights ?? [])
        .filter((item) => typeof item === "string" && item.trim())
        .map(labels.phrase),
    ]),
  ].filter((item) => !summary.slice(0, 2).includes(item));
  const hasResults = ["success", "partial"].includes(result.status);
  const ranked = result.metadata?.follow_up_ranks?.includes(1);
  return (
    <div className="report-ai-result">
      <section className="report-ai-summary">
        <h4>{hasResults ? "핵심 분석 결과" : statusLabels[result.status]}</h4>
        {hasResults && statusLabels[result.status] && (
          <p className="report-ai-status">{statusLabels[result.status]}</p>
        )}
        {summary.slice(0, hasResults ? 2 : undefined).map((text, index) => (
          <p key={index}>{text}</p>
        ))}
        {result.status === "clarify" && (
          <p className="report-ai-note">
            조회할 플랫폼이나 업종, 기간, 확인할 지표를 적어 다시 요청해 주세요.
          </p>
        )}
        {result.status === "no_data" && (
          <p className="report-ai-note">기간을 넓히거나 조건을 줄여 다시 요청해 주세요.</p>
        )}
        {hasResults && (
          <AnalysisPeriods tools={tools} asOf={result.metadata?.data_as_of ?? dataAsOf} />
        )}
      </section>
      {kpis.length > 0 && (
        <section className="report-ai-section">
          <h4>주요 지표</h4>
          <dl className="report-ai-kpis">
            {kpis.map(({ label, value, unit, title }, index) => (
              <div key={index}>
                <dt>{labels.label(label)}</dt>
                <dd>
                  <b>
                    <KpiValue
                      value={
                        typeof value === "string" && numericValue(value) == null
                          ? labels.label(value)
                          : value
                      }
                      unit={unit}
                    />
                  </b>
                  {title && <small>{labels.label(title)}</small>}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {charts.length > 0 && (
        <section className="report-ai-section">
          <h4>차트로 보는 분석 결과</h4>
          {charts.map((chart, index) => (
            <section className="report-ai-chart" key={index}>
              <h5>{chart.title}</h5>
              {chart.derived && (
                <p className="report-ai-note">아래 상세 데이터의 수치를 시각화했습니다.</p>
              )}
              <AnalysisChart chart={chart} />
            </section>
          ))}
        </section>
      )}
      {hasResults && insights.length > 0 && (
        <section>
          <h4>눈여겨볼 점</h4>
          <ul className="report-ai-insights">
            {insights.map((insight, index) => (
              <li key={index}>{insight}</li>
            ))}
          </ul>
        </section>
      )}
      {tables.length > 0 && (
        <section className="report-ai-tables">
          <h4>상세 데이터</h4>
          {tables.map(({ title, columns, rows, truncated }, index) => (
            <details className="report-ai-table-detail" key={index}>
              <summary>
                {labels.label(analysisTitle(title, rows))}{" "}
                <small>· {rows.length.toLocaleString("ko-KR")}행</small>
              </summary>
              <ReportTable
                columns={columns.map(({ label }) => label)}
                rows={rows.map((row, rowIndex) => ({
                  key: rowIndex,
                  cells: columns.map(({ key }) => formatCell(row, key, labels)),
                }))}
              />
              {truncated && <p className="report-ai-note">응답에 포함된 행만 표시합니다.</p>}
            </details>
          ))}
        </section>
      )}
      {onPrepare && (result.status === "no_data" || (hasResults && ranked)) && (
        <section className="report-ai-section report-ai-followups">
          <h4>{hasResults ? "이어서 살펴보기" : "다른 분석 시작하기"}</h4>
          {hasResults ? (
            <button
              type="button"
              onClick={() => onPrepare("그중 1위의 같은 기간 취소율을 보여줘.")}
            >
              1위 대상의 같은 기간 취소율
            </button>
          ) : (
            <button type="button" onClick={() => onPrepare(alternative)}>
              성장 플랫폼 3 곳의 결제 전망
            </button>
          )}
        </section>
      )}
    </div>
  );
}
