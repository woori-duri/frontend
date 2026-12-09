/** 담당자: 김다윤 / 날짜: 2026-12-10 / 기능: 서비스 전체 글씨를 기존 크기에서 2px 축소합니다. */
/** 담당자: 김다윤 / 날짜: 2026-12-10 / 기능: 서비스 공통 크기에 맞춰 글씨를 축소하고 정보의 위계를 유지합니다. */
/** 담당자: 김다윤 / 날짜: 2026-12-09 / 기능: 직접 지정된 본문·차트 글씨를 전체 페이지 공통 기준인 20px로 확대합니다. */
/** 담당자: 김다윤 / 날짜: 2026-12-09 / 기능: 시계열 축에 날짜와 고정 금액 단위를 표시하고 눈금에는 숫자만 표시합니다. */
/** 담당자: 최윤하 / 날짜: 2026-12-08 / 기능: 실제·예측 시계열과 금융 AI의 복수 예측 계열을 공통 차트로 표시합니다. */
import EChart from "../../../../components/charts/EChart.jsx";
import { chartBase, chartColors } from "../../../../components/charts/chartTheme.js";

export default function TimeChart({
  series,
  format,
  axisFormat = format,
  label,
  selectedDate,
  forecastThrough,
  compact = false,
}) {
  const dates = [...new Set(series.flatMap(({ points }) => points.map(({ date }) => date)))].sort();
  if (!dates.length) return <p className="report-message">표시할 시계열 데이터가 없습니다.</p>;
  const combined =
    series.some(({ name }) => name === "결제액") &&
    series.some(({ name }) => name === "실제 지급액");
  const sample = String(format(1));
  const maximum = Math.max(
    0,
    ...series.flatMap(({ points }) => points.map(({ value }) => Math.abs(Number(value) || 0))),
  );
  const isMoney = sample.includes("원");
  const divisor = isMoney ? (maximum >= 100000000 ? 100000000 : maximum >= 10000 ? 10000 : 1) : 1;
  const unit = isMoney
    ? divisor === 100000000
      ? "억원"
      : divisor === 10000
        ? "만원"
        : "원"
    : sample.replace(/[\d.,+\-\s]/g, "");
  const numericAxis = (value) =>
    isMoney
      ? new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 }).format(value / divisor)
      : String(axisFormat(value)).replace(/[^\d.,+\-]/g, "");
  const option = {
    ...chartBase,
    grid: { ...chartBase.grid, top: 52, right: 40, bottom: series.length > 1 ? 84 : 60 },
    tooltip: {
      ...chartBase.tooltip,
      formatter: (items) =>
        [
          items[0]?.axisValue,
          ...items
            .filter((item) => item.value != null)
            .map((item) => `${item.seriesName}: ${format(item.value)}`),
        ].join("\n"),
    },
    legend: {
      ...chartBase.legend,
      show: series.length > 1,
      ...(compact && { type: "scroll", left: 16, right: 16 }),
    },
    xAxis: {
      type: "category",
      name: "날짜 (월-일)",
      nameLocation: "middle",
      nameGap: 32,
      nameTextStyle: { color: "#475569", fontSize: 16 },
      data: dates,
      ...chartBase.categoryAxis,
      axisLabel: {
        ...chartBase.categoryAxis.axisLabel,
        formatter: (value) =>
          /^\d{4}-\d{2}-\d{2}$/.test(value) || !compact ? value.slice(5) : value,
      },
    },
    yAxis: {
      type: "value",
      ...chartBase.valueAxis,
      name: `${isMoney ? "금액" : unit.includes("%") ? "비율" : "수치"}${unit ? ` (${unit})` : ""}`,
      nameTextStyle: { color: "#475569", fontSize: 16, align: "left" },
      axisLabel: { ...chartBase.valueAxis.axisLabel, formatter: numericAxis },
    },
    series: series.map((line, index) => ({
      name: line.name,
      type: combined && index === 0 ? "bar" : "line",
      data: dates.map((date) => {
        const point = line.points.find((entry) => entry.date === date);
        return point && (!compact || point.value != null) && Number.isFinite(Number(point.value))
          ? Number(point.value)
          : null;
      }),
      itemStyle: {
        color: line.markDetected
          ? chartColors[6]
          : line.forecast
            ? "#D97706"
            : chartColors[index % chartColors.length],
      },
      lineStyle: {
        type: line.forecast ? "dashed" : "solid",
        width: compact && line.markDetected ? 0 : line.forecast ? 3.5 : 3,
      },
      symbol: line.markDetected ? "diamond" : line.forecast ? "triangle" : "circle",
      symbolSize: line.markDetected ? 9 : 5,
      showSymbol: Boolean(
        line.markDetected ||
        (compact && line.points.filter(({ value }) => value != null).length === 1),
      ),
      barMaxWidth: 22,
      connectNulls: false,
      markArea:
        index === 0 && forecastThrough && dates.some((date) => date > forecastThrough)
          ? {
              silent: true,
              itemStyle: { color: "#FFF4DF", opacity: 0.55 },
              data: [
                [{ xAxis: dates.find((date) => date > forecastThrough) }, { xAxis: dates.at(-1) }],
              ],
            }
          : undefined,
      markLine:
        index === 0 && selectedDate
          ? {
              silent: true,
              symbol: "none",
              lineStyle: { color: "#94A3B8", type: "dashed" },
              label: { show: false },
              data: [{ xAxis: selectedDate }],
            }
          : undefined,
    })),
  };
  return (
    <figure className="report-time-chart">
      <EChart option={option} label={label} height={compact ? 306 : 370} />
    </figure>
  );
}
