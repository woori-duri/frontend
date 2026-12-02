/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 실제 추론 API 응답의 허용 필드와 ChartSpec을 검증하고 표시 형식을 제공합니다.
 */
export const chartTypes = new Set([
  "line",
  "bar",
  "grouped_bar",
  "stacked_bar",
  "donut",
  "scatter",
  "heatmap",
  "anomaly",
  "table",
]);

export const formatValue = (value, unit) => {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value !== "number" || !Number.isFinite(value)) return String(value);
  const formatted = new Intl.NumberFormat("ko-KR", {
    maximumFractionDigits: unit === "KRW" || unit === "count" ? 0 : 2,
  }).format(value);
  return unit === "KRW"
    ? `${formatted}원`
    : unit === "count"
      ? `${formatted}건`
      : unit === "percent"
        ? `${formatted}%`
        : formatted;
};

const plain = (value) => value && typeof value === "object" && !Array.isArray(value);
const safeText = (value) => (typeof value === "string" ? value : "");
const safeList = (value) => (Array.isArray(value) ? value : []);

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 서버가 보낸 차트 정의에서 허용된 필드와 숫자만 통과시켜 실행 가능한 내용을 배제합니다.
 */
export function normalizeChart(spec) {
  if (!plain(spec) || !chartTypes.has(spec.type)) return null;
  const data = safeList(spec.data).filter(plain).slice(0, 500);
  const series = safeList(spec.series)
    .filter((item) => plain(item) && typeof item.key === "string" && typeof item.label === "string")
    .slice(0, 8)
    .map(({ key, label, unit, role }) => ({
      key,
      label,
      unit: safeText(unit) || safeText(spec.unit),
      role: safeText(role),
    }));
  const xKey = safeText(spec.x_key);
  const yKey = safeText(spec.y_key);
  const units = new Set(series.map((item) => item.unit).filter(Boolean));
  const validRows = data.map((row) =>
    Object.fromEntries(
      Object.entries(row).filter(
        ([key, value]) =>
          (key === xKey ||
            key === yKey ||
            series.some((item) => item.key === key) ||
            key === "cluster" ||
            key === "anomaly") &&
          (value === null ||
            typeof value === "string" ||
            typeof value === "boolean" ||
            (typeof value === "number" && Number.isFinite(value))),
      ),
    ),
  );
  return {
    id: safeText(spec.id),
    type: spec.type,
    title: safeText(spec.title) || "분석 시각화",
    xKey,
    yKey,
    xLabel: safeText(spec.x_label),
    yLabel: safeText(spec.y_label),
    unit: safeText(spec.unit),
    series,
    data: validRows,
    forecastStart: safeText(spec.forecast_start),
    mixedUnits: units.size > 1,
  };
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 추론 성공과 분석 실행 성공을 구분하고 실패 응답의 수치 결과를 차단합니다.
 */
export function normalizeResponse(raw) {
  if (!plain(raw)) throw new Error("분석 응답 형식을 확인할 수 없습니다.");
  const metadata = plain(raw.metadata) ? raw.metadata : {};
  const analysis = plain(raw.analysis) ? raw.analysis : {};
  const status = safeText(raw.status) || "unknown";
  const success =
    status === "success" && analysis.validated === true && analysis.execution_status === "success";
  return {
    requestId: safeText(raw.request_id),
    status,
    intent: safeText(raw.intent),
    answer: safeText(raw.answer),
    insights: success ? safeList(raw.insights).filter((item) => typeof item === "string") : [],
    kpis: success
      ? safeList(raw.kpis)
          .filter(plain)
          .map((item) => ({
            label: safeText(item.label),
            value: item.value,
            unit: safeText(item.unit),
            changeRate: item.change_rate,
          }))
      : [],
    charts: success ? safeList(raw.visualizations).map(normalizeChart).filter(Boolean) : [],
    tables: success
      ? safeList(raw.tables)
          .filter(plain)
          .map((table) => ({
            title: safeText(table.title),
            columns: safeList(table.columns)
              .filter((column) => plain(column) && typeof column.key === "string")
              .slice(0, 15)
              .map((column) => ({
                key: column.key,
                label: safeText(column.label) || column.key,
                unit: safeText(column.unit),
              })),
            rows: safeList(table.rows)
              .filter(plain)
              .slice(0, 500)
              .map((row) =>
                Object.fromEntries(
                  Object.entries(row).filter(
                    ([, value]) =>
                      value == null || ["string", "number", "boolean"].includes(typeof value),
                  ),
                ),
              ),
          }))
      : [],
    analysis: {
      tool: safeText(analysis.tool),
      validated: analysis.validated,
      executionStatus: safeText(analysis.execution_status),
      arguments: plain(analysis.arguments) ? analysis.arguments : {},
    },
    metadata: {
      inferenceSource: safeText(metadata.inference_source),
      dataSource: safeText(metadata.data_source),
      model: safeText(metadata.model),
      modelVersion: safeText(metadata.model_version),
      warnings: safeList(metadata.warnings).filter((item) => typeof item === "string"),
      latencyMs: metadata.latency_ms,
    },
    period: plain(raw.period) ? raw.period : null,
    filters: plain(raw.filters) ? raw.filters : null,
    success,
  };
}
