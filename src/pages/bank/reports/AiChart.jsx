/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 검증된 AI ChartSpec을 기존 리포트 차트와 표 형식으로 시각화합니다.
 */
import { Bars, Panel, Table, Timeline } from "./ReportUI.jsx";
import { formatValue } from "./aiContract.js";

const colors = [
  "#1466c3",
  "#087d70",
  "#7448b6",
  "#dc8a36",
  "#d35462",
  "#4b90a7",
  "#7e9b42",
  "#8b93aa",
];
const number = (value) => typeof value === "number" && Number.isFinite(value);

export function DataTable({ title, columns, rows }) {
  const safeRows = Array.isArray(rows)
    ? rows.filter((row) => row && typeof row === "object").slice(0, 500)
    : [];
  const safeColumns = Array.isArray(columns)
    ? columns.filter((column) => column && typeof column.key === "string").slice(0, 15)
    : [];
  if (!safeColumns.length) return <p className="analytics-muted">표 열 정보가 없습니다.</p>;
  return (
    <Table
      label={title || "분석 상세 데이터"}
      rows={safeRows}
      columns={safeColumns.map((column) => [
        column.label || column.key,
        (row) => formatValue(row[column.key], column.unit),
        Boolean(column.unit),
      ])}
    />
  );
}

function BarChart({ spec }) {
  const { data, series, xKey, type } = spec;
  const max = Math.max(
    1,
    ...data.flatMap((row) =>
      type === "stacked_bar"
        ? [
            series.reduce(
              (sum, item) => sum + (number(row[item.key]) ? Math.max(0, row[item.key]) : 0),
              0,
            ),
          ]
        : series.map((item) => (number(row[item.key]) ? Math.abs(row[item.key]) : 0)),
    ),
  );
  if (type === "bar" && series.length === 1)
    return (
      <Bars
        label={spec.title}
        rows={data
          .filter((row) => number(row[series[0].key]))
          .map((row) => [String(row[xKey] ?? "미확인"), row[series[0].key]])}
        max={max}
        format={(value) => formatValue(value, series[0].unit)}
      />
    );
  return (
    <div className="ai-bars" role="img" aria-label={spec.title}>
      <div className="ai-legend">
        {series.map((item, index) => (
          <span key={item.key}>
            <i style={{ background: colors[index % colors.length] }} />
            {item.label}
            {item.unit ? ` (${item.unit})` : ""}
          </span>
        ))}
      </div>
      {data.map((row, rowIndex) => (
        <div className="ai-bars-row" key={rowIndex}>
          <span>{String(row[xKey] ?? "미확인")}</span>
          <div className={type === "stacked_bar" ? "ai-bars-stack" : "ai-bars-group"}>
            {series.map(
              (item, index) =>
                number(row[item.key]) && (
                  <div
                    key={item.key}
                    className="ai-bars-segment"
                    style={{
                      width: `${Math.max(1, (Math.abs(row[item.key]) / max) * 100)}%`,
                      background: colors[index % colors.length],
                    }}
                    title={`${item.label}: ${formatValue(row[item.key], item.unit)}`}
                    aria-label={`${item.label}: ${formatValue(row[item.key], item.unit)}`}
                  />
                ),
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function DonutChart({ spec }) {
  const item = spec.series[0];
  const validRows = spec.data.filter((row) => number(row[item.key]) && row[item.key] >= 0);
  const values = validRows.map((row) => row[item.key]);
  const total = values.reduce((sum, value) => sum + value, 0);
  if (!total) return <p className="analytics-muted">구성비를 계산할 데이터가 없습니다.</p>;
  let current = 0;
  const gradient = values
    .map((value, index) => {
      const from = current;
      current += (value / total) * 100;
      return `${colors[index % colors.length]} ${from}% ${current}%`;
    })
    .join(", ");
  return (
    <div className="analytics-mix">
      <div
        className="analytics-ring"
        role="img"
        aria-label={spec.title}
        style={{ background: `conic-gradient(${gradient})` }}
      >
        <div>
          <strong>{formatValue(total, item.unit)}</strong>
          <small>합계</small>
        </div>
      </div>
      <ul>
        {validRows.map((row, index) => (
          <li key={index}>
            <i style={{ background: colors[index % colors.length] }} />
            <span>{String(row[spec.xKey] ?? "미확인")}</span>
            <b title={formatValue(values[index], item.unit)}>
              {formatValue((values[index] / total) * 100, "percent")}
            </b>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PointChart({ spec }) {
  const yKey = spec.yKey || spec.series[0]?.key;
  const points = spec.data.filter((row) => number(row[spec.xKey]) && number(row[yKey]));
  if (!points.length)
    return <p className="analytics-muted">좌표 데이터가 없어 산점도를 표시할 수 없습니다.</p>;
  const xs = points.map((row) => row[spec.xKey]);
  const ys = points.map((row) => row[yKey]);
  const minX = Math.min(...xs),
    maxX = Math.max(...xs),
    minY = Math.min(...ys),
    maxY = Math.max(...ys);
  const px = (value) => 52 + ((value - minX) / (maxX - minX || 1)) * 560;
  const py = (value) => 205 - ((value - minY) / (maxY - minY || 1)) * 175;
  const clusters = [...new Set(points.map((row) => String(row.cluster ?? "전체")))];
  return (
    <div className="ai-point-chart">
      <svg viewBox="0 0 660 245" role="img" aria-label={spec.title}>
        <line x1="52" y1="205" x2="612" y2="205" stroke="#90a9c5" />
        <line x1="52" y1="30" x2="52" y2="205" stroke="#90a9c5" />
        {points.map((row, index) => (
          <circle
            key={index}
            cx={px(row[spec.xKey])}
            cy={py(row[yKey])}
            r={row.anomaly ? 7 : 5}
            fill={
              row.anomaly
                ? "#d35462"
                : colors[clusters.indexOf(String(row.cluster ?? "전체")) % colors.length]
            }
            stroke="#fff"
            strokeWidth="1.5"
          >
            <title>{`${row.cluster ?? "관측값"} · ${spec.xLabel || spec.xKey} ${formatValue(row[spec.xKey])} · ${spec.yLabel || yKey} ${formatValue(row[yKey], spec.series[0]?.unit)}${row.anomaly ? " · 이상점" : ""}`}</title>
          </circle>
        ))}
        <text x="330" y="238" textAnchor="middle">
          {spec.xLabel || spec.xKey}
        </text>
        <text x="8" y="18">
          {spec.yLabel || yKey}
        </text>
      </svg>
      <div className="ai-legend">
        {clusters.map((cluster, index) => (
          <span key={cluster}>
            <i style={{ background: colors[index % colors.length] }} />
            {cluster}
          </span>
        ))}
        {points.some((row) => row.anomaly) && <span>● 이상점</span>}
      </div>
    </div>
  );
}

function HeatmapChart({ spec }) {
  const item = spec.series[0];
  const rows = spec.data.filter(
    (row) => row[spec.xKey] != null && row[spec.yKey] != null && number(row[item.key]),
  );
  if (!rows.length)
    return <p className="analytics-muted">교차 집계 데이터가 없어 히트맵을 표시할 수 없습니다.</p>;
  const xs = [...new Set(rows.map((row) => String(row[spec.xKey])))];
  const ys = [...new Set(rows.map((row) => String(row[spec.yKey])))];
  const max = Math.max(1, ...rows.map((row) => row[item.key]));
  return (
    <div className="analytics-table-scroll" role="region" aria-label={spec.title} tabIndex={0}>
      <table className="ai-heatmap">
        <thead>
          <tr>
            <th>
              {spec.yLabel || spec.yKey} / {spec.xLabel || spec.xKey}
            </th>
            {xs.map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ys.map((y) => (
            <tr key={y}>
              <th scope="row">{y}</th>
              {xs.map((x) => {
                const point = rows.find(
                  (row) => String(row[spec.xKey]) === x && String(row[spec.yKey]) === y,
                );
                const value = point?.[item.key];
                return (
                  <td
                    key={x}
                    style={
                      number(value)
                        ? { background: `rgb(20 102 195 / ${0.08 + (value / max) * 0.7})` }
                        : undefined
                    }
                    title={number(value) ? formatValue(value, item.unit) : "데이터 없음"}
                  >
                    {number(value) ? formatValue(value, item.unit) : "—"}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 차트 유형과 단위를 확인해 적합한 그래프 또는 데이터 안내로 전환합니다.
 */
export default function AiChart({ spec }) {
  const series = spec.series;
  const rows = spec.data;
  const negativeBars =
    ["bar", "grouped_bar", "stacked_bar", "donut"].includes(spec.type) &&
    rows.some((row) => series.some((item) => number(row[item.key]) && row[item.key] < 0));
  let content;
  if (spec.mixedUnits)
    content = (
      <p className="analytics-muted">서로 다른 단위가 섞여 있어 그래프 대신 데이터를 표시합니다.</p>
    );
  else if (negativeBars)
    content = (
      <p className="analytics-muted">음수 값이 포함되어 있어 그래프 대신 데이터를 표시합니다.</p>
    );
  else if (!rows.length || (!series.length && spec.type !== "table"))
    content = <p className="analytics-muted">시각화에 필요한 데이터가 없습니다.</p>;
  else if (spec.type === "table")
    content = (
      <DataTable
        title={spec.title}
        rows={rows}
        columns={[
          { key: spec.xKey, label: spec.xLabel || spec.xKey },
          ...series.map((item) => ({ key: item.key, label: item.label, unit: item.unit })),
        ]}
      />
    );
  else if (spec.type === "line" || spec.type === "anomaly") {
    const dates = rows.map((row) => String(row[spec.xKey] ?? ""));
    content = dates.every(Boolean) ? (
      <Timeline
        label={spec.title}
        rows={rows.map((row) => ({ ...row, date: String(row[spec.xKey]) }))}
        series={series.map((item) => [item.key, item.label, item.role === "forecast"])}
        unit={spec.yLabel || series[0].unit}
        format={(value) => formatValue(value, series[0].unit)}
        forecastStart={spec.forecastStart}
        highlightAnomalies={spec.type === "anomaly"}
      />
    ) : (
      <p className="analytics-muted">시계열 축 정보가 없습니다.</p>
    );
  } else if (["bar", "grouped_bar", "stacked_bar"].includes(spec.type))
    content = <BarChart spec={spec} />;
  else if (spec.type === "donut") content = <DonutChart spec={spec} />;
  else if (spec.type === "scatter") content = <PointChart spec={spec} />;
  else if (spec.type === "heatmap") content = <HeatmapChart spec={spec} />;
  return (
    <Panel
      title={spec.title}
      note={[spec.xLabel, spec.yLabel, spec.unit].filter(Boolean).join(" · ")}
    >
      {content}
      {spec.type === "anomaly" && rows.some((row) => row.anomaly) && (
        <p className="ai-anomaly-note">붉은 테두리: 서버가 표시한 이상점</p>
      )}
      {(spec.mixedUnits || negativeBars) && (
        <DataTable
          title={spec.title}
          rows={rows}
          columns={[
            { key: spec.xKey, label: spec.xLabel || spec.xKey },
            ...series.map((item) => ({ key: item.key, label: item.label, unit: item.unit })),
          ]}
        />
      )}
      {!["table", "heatmap"].includes(spec.type) && rows.length > 0 && (
        <details className="analytics-disclosure">
          <summary>차트 데이터와 범례</summary>
          <DataTable
            title={spec.title}
            rows={rows}
            columns={[
              { key: spec.xKey, label: spec.xLabel || spec.xKey },
              ...series.map((item) => ({ key: item.key, label: item.label, unit: item.unit })),
            ]}
          />
        </details>
      )}
    </Panel>
  );
}
