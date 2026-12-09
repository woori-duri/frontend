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
/** 담당자: 최윤하 / 날짜: 2026-12-07 / 기능: 실제 일별 결제액을 ECharts 주·요일 히트맵으로 표시합니다. */
import EChart from "../../../../components/charts/EChart.jsx";
import { chartBase } from "../../../../components/charts/chartTheme.js";

const days = ["월", "화", "수", "목", "금", "토", "일"];
const dayMs = 86_400_000;
export default function DailySalesHeatmap({ points, format }) {
  if (!points.length)
    return <p className="report-message">조회 기간에 일별 집계 결과가 없습니다.</p>;
  const dates = points.map(({ date }) => date).sort();
  const first = Date.parse(dates[0]);
  const monday = first - ((new Date(first).getUTCDay() + 6) % 7) * dayMs;
  const weeks = Array.from(
    { length: Math.floor((Date.parse(dates.at(-1)) - monday) / (7 * dayMs)) + 1 },
    (_, index) => new Date(monday + index * 7 * dayMs).toISOString().slice(0, 10),
  );
  const data = points.map(({ date, gross_sales }) => {
    const timestamp = Date.parse(date);
    return [
      Math.floor((timestamp - monday) / (7 * dayMs)),
      (new Date(timestamp).getUTCDay() + 6) % 7,
      Number(gross_sales),
      date,
    ];
  });
  const maximum = Math.max(1, ...data.map((item) => item[2]));
  const option = {
    ...chartBase,
    grid: { ...chartBase.grid, left: 34, right: 20, top: 12, bottom: 62 },
    tooltip: {
      ...chartBase.tooltip,
      trigger: "item",
      formatter: ({ value }) => `${value[3]} · ${format(value[2])}`,
    },
    legend: { show: false },
    xAxis: {
      type: "category",
      data: weeks.map((date) => date.slice(5)),
      ...chartBase.categoryAxis,
    },
    yAxis: { type: "category", data: days, inverse: true, ...chartBase.categoryAxis },
    visualMap: {
      min: 0,
      max: maximum,
      calculable: false,
      orient: "horizontal",
      left: "center",
      bottom: 0,
      text: ["높음", "낮음"],
      inRange: { color: ["#EAF4FC", "#0067AC"] },
      textStyle: { fontSize: 16, color: "#64748B" },
    },
    series: [
      {
        type: "heatmap",
        data,
        itemStyle: { borderColor: "#fff", borderWidth: 2 },
        emphasis: { itemStyle: { borderColor: "#0067AC" } },
      },
    ],
  };
  return (
    <figure className="report-heatmap">
      <EChart option={option} label="주별·요일별 일일 결제액" height={320} />
    </figure>
  );
}
