/** 담당자: 최윤하 / 날짜: 2026-12-08 / 기능: 실제·예측 시계열을 공통 ECharts 복합 차트로 표시합니다. */
import EChart from "../../../../components/charts/EChart.jsx";
import { chartBase, chartColors } from "../../../../components/charts/chartTheme.js";

export default function TimeChart({
  series,
  format,
  axisFormat = format,
  label,
  selectedDate,
  forecastThrough,
  overview = false,
}) {
  const dates = [...new Set(series.flatMap(({ points }) => points.map(({ date }) => date)))].sort();
  if (!dates.length) return <p className="report-message">표시할 시계열 데이터가 없습니다.</p>;
  const combined =
    series.some(({ name }) => name === "결제액") &&
    series.some(({ name }) => name === "실제 지급액");
  const overviewColors = ["#a6bad8", chartColors[0]];
  const option = {
    ...chartBase,
    grid: {
      ...chartBase.grid,
      top: overview ? 16 : chartBase.grid.top,
      bottom: series.length > 1 ? 48 : 30,
    },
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
    legend: { ...chartBase.legend, show: series.length > 1 },
    xAxis: {
      type: "category",
      data: dates,
      ...chartBase.categoryAxis,
      axisLabel: { ...chartBase.categoryAxis.axisLabel, formatter: (value) => value.slice(5) },
    },
    yAxis: {
      type: "value",
      ...chartBase.valueAxis,
      axisLabel: { ...chartBase.valueAxis.axisLabel, formatter: axisFormat },
    },
    series: series.map((line, index) => ({
      name: line.name,
      type: combined && index === 0 ? "bar" : "line",
      data: dates.map((date) => {
        const point = line.points.find((entry) => entry.date === date);
        return point && Number.isFinite(Number(point.value)) ? Number(point.value) : null;
      }),
      itemStyle: {
        color: line.markDetected
          ? chartColors[6]
          : line.forecast
            ? chartColors[2]
            : ((overview ? overviewColors[index] : undefined) ??
              chartColors[index % chartColors.length]),
      },
      lineStyle: { type: line.forecast ? "dashed" : "solid", width: 2 },
      symbol: line.markDetected ? "diamond" : "circle",
      symbolSize: line.markDetected ? 9 : 5,
      showSymbol: Boolean(line.markDetected),
      barMaxWidth: 22,
      connectNulls: false,
      markArea:
        index === 0 && forecastThrough && dates.some((date) => date > forecastThrough)
          ? {
              silent: true,
              itemStyle: { color: "#EAF4FC", opacity: 0.55 },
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
      <EChart option={option} label={label} height={overview ? 320 : 370} />
    </figure>
  );
}
