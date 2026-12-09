/**
 * 담당자: 최윤하
 * 날짜: 2026-12-09
 * 기능: 금융 AI 응답을 표시하고 플랫폼 번호와 코드를 등록된 이름으로 변환합니다.
 */
import { reportLabel } from "../../../../utils/reportLabels.js";

const number = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("ko-KR", { style: "percent", maximumFractionDigits: 2 });
const shortNumber = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1 });
const internalField =
  /^(series_id|level|lead_day|weather_.*_used|.*_loaded_at|debug(?:_.*)?|metadata|context_token|(?:model|run|request|execution|trace|job|tool|timing|duration|elapsed|latency|runtime)(?:_.*)?|(?:created|updated|started|finished|executed)_at|.*_ms)$/;
const calendarDate = /^\d{4}-\d{2}-\d{2}$/;
const formats = {
  percent: percent.format,
  percentagePoint: (value) => `${number.format(Number(value) * 100)}%p`,
  won: (value) => `${number.format(value)}원`,
  count: (value) => `${number.format(value)}건`,
  multiple: (value) => `${number.format(value)}배`,
  number: number.format,
};
const metricLabels = {
  gross_sales: "결제금액",
  transaction_count: "거래건수",
  payment_amount_sum: "결제금액 합계",
  support: "지지도",
  confidence: "신뢰도",
  lift: "향상도",
};
const columnLabels = { ...metricLabels, antecedent: "선행 조건", consequent: "후행 조건" };

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-09
 * 기능: 플랫폼 코드 안의 업종 코드를 보존하면서 분석 결과의 용어와 독립된 업종 코드를 바꿉니다.
 */
export function analysisText(text) {
  return text
    .replace(
      /선행 집계에서 선택한 (.+?)에 (.+?)[을를] 적용했습니다\./g,
      "선별 대상 $1의 $2 결과를 확인했습니다.",
    )
    .replace(/선행 집계에서 (?:확인한|선택한)/g, "조건에 맞는 대상을 먼저 찾았습니다. 이어서")
    .replace(/선행 분석|선행 집계/g, "대상 선별")
    .replace(/입점사 군집/g, "대표 입점사 유형")
    .replace(/결제 (?:패턴|유형) 군집/g, "대표 결제 유형")
    .replace(/이 군집/g, "이 유형")
    .replace(/군집명/g, "유형 이름")
    .replace(/군집/g, "유형")
    .replace(/연관\s*규칙/g, "자주 함께 나타나는 결제 특징")
    .replace(/기본 통계/g, "기본 현황")
    .replace(/맞춤형 (?:통계|분석)/g, "요청 조건 분석")
    .replace(/지지도/g, "전체 거래 중 함께 나타난 비율")
    .replace(/신뢰도/g, "첫 특징이 있을 때 다음 특징이 나타난 비율")
    .replace(/향상도/g, "평소 대비 함께 나타나는 정도")
    .replace(/원승인(?:\s*결제금액|액|금액)?/g, "취소 전 승인금액")
    .replace(
      /평가 구간 (\d+)개 중 경보 (\d+)개가 탐지됐습니다/g,
      "$1개 구간을 살펴 이상징후 $2건을 확인했습니다",
    )
    .replace(
      /이며 (\d+)개 구간으로 집계했습니다\./g,
      "입니다. 아래에서 $1개 시점의 흐름을 확인할 수 있습니다.",
    )
    .replace(/도구 적용/g, "추가 분석")
    .replace(/모델 추정치/g, "예측 결과")
    .replace(/(?<![\w-])(?:AIR|PHM|ACC|PRF|TRV|DLV)(?![\w-])/g, reportLabel);
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-09
 * 기능: 응답의 플랫폼 번호와 코드, 입점사 번호를 관리 API의 이름으로 표시합니다.
 */
function resultLabels(result, directory) {
  const kinds = { platform_id: "플랫폼", merchant_id: "입점사" };
  const names = { platform_id: new Map(), merchant_id: new Map() };
  const found = { platform_id: new Set(), merchant_id: new Set() };
  function register(row, fromResult) {
    for (const key of Object.keys(kinds)) {
      const id = String(row[key] ?? "");
      if (!id || id === "ALL") continue;
      if (fromResult) found[key].add(id);
      const name = row[key.replace("_id", "_name")];
      if (
        typeof name === "string" &&
        name.trim() &&
        name.trim() !== id &&
        name.trim() !== `${kinds[key]} ${id}`
      )
        names[key].set(id, name.trim());
    }
  }
  function inspect(value) {
    if (!value || typeof value !== "object") return;
    register(value, true);
    Object.values(value).forEach(inspect);
  }
  result.tables?.forEach(({ rows }) => inspect(rows));
  result.metadata?.tool_statuses?.forEach(({ arguments: args }) => inspect(args));
  directory.forEach((row) => {
    if (row.platform_code) register({ ...row, platform_id: row.platform_code }, false);
    register(row, false);
  });
  const entity = (key, value) =>
    value === "ALL"
      ? `전체 ${kinds[key]}`
      : (names[key].get(String(value)) ?? `${kinds[key]} ${value}`);
  const bare = new Map();
  for (const key of Object.keys(kinds)) {
    for (const id of found[key]) bare.set(id, bare.has(id) ? null : key);
  }
  const token = "([A-Za-z0-9_][A-Za-z0-9_-]*)";
  const explicit = new RegExp(`(플랫폼|입점사) +${token}`, "g");
  const replaceExplicit = (text) =>
    text.replace(explicit, (match, kind, id) => {
      const key = kind === "플랫폼" ? "platform_id" : "merchant_id";
      return found[key].has(id) || names[key].has(id) || id === "ALL" || /^\d+$/.test(id)
        ? entity(key, id)
        : match;
    });
  const label = (text) =>
    String(text)
      .split(" · ")
      .map((part) => {
        const key = bare.get(part);
        return key ? entity(key, part) : replaceExplicit(analysisText(part));
      })
      .join(" · ");
  const phrase = (text) => {
    const markers = [];
    const rendered = analysisText(text).replace(explicit, (...args) => {
      const replacement = replaceExplicit(args[0]);
      markers.push(replacement);
      return `\u0000${markers.length - 1}\u0000`;
    });
    return rendered
      .replace(
        /(^|[\s‘“(,])([A-Za-z0-9_][A-Za-z0-9_-]*)(?=(?:[의은는이가을를에]|[,’”)])|\s+(?:[+-]?\d+[.,\d]*%|등)|\s*[·(])/g,
        (match, before, id) => {
          const key = bare.get(id);
          return key ? before + entity(key, id) : match;
        },
      )
      .replace(/\u0000(\d+)\u0000/g, (_, index) => markers[index]);
  };
  return { entity, label, phrase };
}

export function dateLabel(value) {
  return typeof value === "string"
    ? value.replace(/^(\d{4}-\d{2}-\d{2})T00:00:00(?:\.0+)?$/, "$1")
    : value;
}

export function numericValue(value) {
  if (typeof value !== "number" && !(typeof value === "string" && value.trim())) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function metricFormat(key = "") {
  if (/(^|_)(rate|share|ratio)_(difference|delta)$/.test(key)) return "percentagePoint";
  if (/(^|_)(ratio|rate|share|support|confidence)(_|$)/.test(key)) return "percent";
  if (key === "lift") return "multiple";
  if (key === "count" || /(^|_)count(_|$)/.test(key)) return "count";
  if (/(^|_)(amount|sales)(_|$)/.test(key)) return "won";
  return "number";
}

export function formatMetric(value, format = "number", compact = false) {
  if (compact && format === "won") {
    const magnitude = Math.abs(value);
    if (magnitude >= 100_000_000) return `${shortNumber.format(value / 100_000_000)}억원`;
    if (magnitude >= 10_000) return `${shortNumber.format(value / 10_000)}만원`;
  }
  return (formats[format] ?? formats.number)(value);
}

function entityLabel(row, key) {
  const value = row[key];
  if (value == null || value === "") return null;
  if (key === "platform_id")
    return value === "ALL" ? "전체 플랫폼" : row.platform_name || `플랫폼 ${value}`;
  if (key === "merchant_id")
    return value === "ALL" ? "전체 입점사" : row.merchant_name || `입점사 ${value}`;
  if (key === "cluster") return analysisText(row.cluster_name || `유형 ${value}`);
  return String(reportLabel(value));
}

export function formatCell(row, key, labels) {
  const value = row[key];
  if (value == null) return "—";
  if (["platform_id", "merchant_id"].includes(key) && labels) return labels.entity(key, value);
  if (["platform_id", "merchant_id", "cluster"].includes(key)) return entityLabel(row, key) ?? "—";
  if (key === "group" && labels) return labels.label(value);
  if (Array.isArray(value)) {
    return value.map((item) => formatCell({ [key]: item }, key, labels)).join(", ") || "—";
  }
  if (typeof value === "object") {
    return (
      ["merchant_id", "platform_id", "amount_delta", "count_delta"]
        .filter((field) => value[field] != null)
        .map((field) => formatCell(value, field, labels))
        .join(" · ") || "—"
    );
  }
  if (typeof value === "boolean") return value ? "예" : "아니요";
  const format = metricFormat(key);
  if ((typeof value === "number" || format !== "number") && numericValue(value) != null) {
    return formatMetric(value, format);
  }
  const text = dateLabel(String(value));
  return labels ? labels.phrase(text) : analysisText(reportLabel(text));
}

function displayTable(table) {
  const columns = (table.columns ?? [])
    .filter(({ key, label }) => !internalField.test(key) && !internalField.test(label))
    .map(({ key, label }) => ({
      key,
      sourceLabel: label,
      label: analysisText(label && label !== key ? label : (columnLabels[key] ?? key)),
    }));
  return { ...table, columns };
}

export function analysisTitle(title, rows) {
  return title
    .split(" · ")
    .map((part, index) => {
      if (!index) return analysisText(part);
      if (part === "플랫폼 ALL") return "전체 플랫폼";
      const row = rows.find((item) => String(item.platform_id) === part);
      return row ? entityLabel(row, "platform_id") : analysisText(reportLabel(part));
    })
    .filter((part, index, parts) => index === 0 || part !== parts[index - 1])
    .join(" · ");
}

const categories = [
  "industry",
  "platform_id",
  "merchant_id",
  "card_company",
  "card_type",
  "payment_method",
  "cluster",
  "anomaly_type",
];

function numericColumns({ columns, rows }) {
  return columns.filter(({ key }) => {
    if (!rows.some((row) => numericValue(row[key]) != null)) return false;
    return metricFormat(key) !== "number" || /^(anomaly_score|score|alert_count)$/.test(key);
  });
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 날짜와 대상이 중복 없이 식별되는 표의 실제 수치를 시계열로 변환합니다.
 */
function timeSeries(table, fields, dateKey, forecast, columns) {
  const groups = Map.groupBy(table.rows, (row) =>
    JSON.stringify(fields.map((key) => row[key] ?? null)),
  );
  return columns.flatMap(({ key, label }) => {
    const series = [...groups.values()].map((rows) => {
      const points = rows.map((row) => ({
        x: dateLabel(row[dateKey]),
        y: numericValue(row[key]),
        flagged: row.is_anomaly === true,
      }));
      const target = fields
        .filter((field) => rows[0][field] !== "ALL")
        .map((field) => entityLabel(rows[0], field))
        .filter(Boolean)
        .join(" · ");
      return { name: target || label, points, forecast };
    });
    if (
      series.some(
        ({ points }) =>
          points.some(({ x }) => !calendarDate.test(x)) ||
          new Set(points.map(({ x }) => x)).size !== points.length,
      )
    )
      return [];
    const graphSeries = series.filter(({ points }) => points.some(({ y }) => y != null));
    return graphSeries.length
      ? [
          {
            title: `${analysisTitle(table.title, table.rows)} · ${forecast ? `예측 ${label}` : label}`,
            type: "line",
            derived: true,
            format: metricFormat(key),
            metric: key,
            series: graphSeries,
            forecast,
          },
        ]
      : [];
  });
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 집계 또는 비교 결과의 순위와 부호를 보존해 범주별 막대 데이터를 만듭니다.
 */
function categoryCharts(table, fields, columns) {
  const { rows, title } = table;
  const ranked = rows.every(({ rank }) => numericValue(rank) != null)
    ? [...rows].sort((left, right) => left.rank - right.rank)
    : rows;
  const rules =
    table.columns.some(({ key }) => key === "antecedent") &&
    table.columns.some(({ key }) => key === "consequent");
  const labels = ranked.map((row) =>
    rules
      ? `${formatCell(row, "antecedent")} → ${formatCell(row, "consequent")}`
      : fields
          .map((key) => entityLabel(row, key))
          .filter(Boolean)
          .join(" · "),
  );
  if (labels.some((label) => !label) || new Set(labels).size !== labels.length) return [];

  const paired = new Set(
    columns
      .filter(({ key }) => columns.some((column) => column.key === `${key}_previous`))
      .map(({ key }) => key),
  );
  return columns.flatMap(({ key, label }) => {
    if (key.endsWith("_previous") && paired.has(key.slice(0, -9))) return [];
    const data = (field) =>
      ranked.map((row, index) => ({ x: labels[index], y: numericValue(row[field]) }));
    const grouped =
      !rules && fields.length === 2 && !paired.has(key)
        ? groupedCategories(ranked, fields, key)
        : null;
    return [
      {
        title: `${analysisTitle(title, rows)} · ${label}`,
        type: "bar",
        derived: true,
        format: metricFormat(key),
        series: paired.has(key)
          ? [
              { name: "현재 기간", points: data(key) },
              { name: "비교 기간", points: data(`${key}_previous`) },
            ]
          : (grouped ?? [{ name: label, points: data(key) }]),
      },
    ];
  });
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 두 범주의 교차 집계값을 재집계하지 않고 비교 막대의 각 계열에 배치합니다.
 */
function groupedCategories(rows, [category, group], key) {
  const labels = [...new Set(rows.map((row) => entityLabel(row, category)))];
  const groups = Map.groupBy(rows, (row) => entityLabel(row, group));
  if (labels.length < 2 || groups.size < 2 || labels.includes(null) || groups.has(null))
    return null;
  return [...groups].map(([name, entries]) => {
    const values = new Map(
      entries.map((row) => [entityLabel(row, category), numericValue(row[key])]),
    );
    return { name, points: labels.map((x) => ({ x, y: values.get(x) ?? null })) };
  });
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 동일한 예측 지표와 일자 집합을 가진 계열을 비교 차트로 모읍니다.
 */
function mergeForecasts(charts) {
  const groups = new Map();
  return charts.reduce((result, chart) => {
    if (!chart.forecast || chart.series.length !== 1 || !chart.metric) return [...result, chart];
    const key = JSON.stringify([
      chart.metric,
      chart.through,
      chart.series[0].points.map(({ x }) => x).sort(),
    ]);
    const existing = groups.get(key);
    if (!existing) {
      const item = { ...chart, series: [...chart.series] };
      groups.set(key, item);
      return [...result, item];
    }
    if (existing.series.some(({ name }) => name === chart.series[0].name))
      return [...result, chart];
    existing.title = `미래 예측 비교 · ${metricLabels[chart.metric] ?? chart.metric}`;
    existing.series.push(chart.series[0]);
    return result;
  }, []);
}

function responseChart(chart, tools, tables) {
  if (typeof chart.title !== "string" || !["line", "bar", "pie", "scatter"].includes(chart.type))
    return null;
  const table = [...tables]
    .sort((left, right) => right.title.length - left.title.length)
    .find(({ title }) => chart.title === title || chart.title.startsWith(`${title} · `));
  const forecast = chart.type === "line" && chart.title.startsWith("미래 예측");
  const points = (chart.points ?? []).flatMap(({ x, y }) => {
    const label = dateLabel(x);
    if (label == null || label === "") return [];
    const value = numericValue(y);
    if (value == null && y != null) return [];
    if (chart.type === "scatter" && numericValue(label) == null) return [];
    const row =
      chart.type !== "scatter" &&
      table?.rows.find((item) => String(item.platform_id) === String(label));
    return [{ x: row ? entityLabel(row, "platform_id") : reportLabel(label), y: value }];
  });
  if (!points.some(({ y }) => y != null)) return null;
  const firstDate = points
    .map(({ x }) => x)
    .filter((x) => calendarDate.test(x))
    .sort()[0];
  const through = forecast
    ? tools.find(
        ({ tool, metadata }) =>
          tool === "forecast_transactions" && metadata?.target_start_date === firstDate,
      )?.metadata.through
    : undefined;
  const column = table?.columns.find(({ sourceLabel }) =>
    chart.title.endsWith(` · ${sourceLabel}`),
  );
  const format = column ? metricFormat(column.key) : chart.format;
  const title = analysisTitle(chart.title, table?.rows ?? []);
  const seriesName =
    forecast && column ? title.split(" · ").slice(1, -1).join(" · ") || "전체" : title;
  return {
    title,
    table,
    through,
    metric: column?.key,
    format: ["currency", "krw", "원"].includes(format) ? "won" : format,
    forecast,
    type: chart.type,
    series: [{ name: seriesName, points, forecast }],
  };
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: API 차트를 우선 사용하고 대응 차트가 없는 표는 실제 날짜·대상·지표가 명확할 때만 시각화합니다.
 */
export function presentFinancialResult(result, directory = []) {
  const labels = resultLabels(result, directory);
  const tools = (result.metadata?.tool_statuses ?? []).filter(({ status }) => status === "READY");
  const tables = (result.tables ?? []).filter(({ rows }) => rows?.length).map(displayTable);
  const charts = (result.charts ?? [])
    .map((chart) => responseChart(chart, tools, tables))
    .filter(Boolean);
  const visualizations = tables.flatMap((table) => {
    const related = charts.filter((chart) => chart.table === table);
    if (related.length) return related;

    const columns = numericColumns(table);
    const fields = categories.filter((key) => table.rows.some((row) => row[key] != null));
    const dateKey = table.columns.find(({ key }) =>
      ["date", "payment_date", "target_date", "anomaly_date"].includes(key),
    )?.key;
    if (dateKey) {
      const forecast = table.title.startsWith("미래 예측");
      const first = table.rows.map((row) => dateLabel(row[dateKey])).sort()[0];
      const through = forecast
        ? tools.find(
            ({ tool, metadata }) =>
              tool === "forecast_transactions" && metadata?.target_start_date === first,
          )?.metadata.through
        : undefined;
      return timeSeries(table, fields, dateKey, forecast, columns).map((chart) => ({
        ...chart,
        through,
      }));
    }
    return categoryCharts(table, fields, columns);
  });
  const displayCharts = [...visualizations, ...charts.filter((chart) => !chart.table)].map(
    (chart) => ({
      ...chart,
      title: labels.label(chart.title),
      series: chart.series.map((series) => ({
        ...series,
        name: labels.label(series.name),
        points:
          chart.type === "scatter" || chart.type === "line"
            ? series.points
            : series.points.map((point) => ({ ...point, x: labels.label(point.x) })),
      })),
    }),
  );
  return {
    tools,
    labels,
    charts: mergeForecasts(displayCharts),
    tables: tables.filter(({ columns }) => columns.length),
  };
}
