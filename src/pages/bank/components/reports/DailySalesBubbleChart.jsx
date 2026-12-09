/** 담당자: 김다윤 / 날짜: 2026-12-10 / 기능: 서비스 전체 글씨를 기존 크기에서 2px 축소합니다. */
/** 담당자: 김다윤 / 날짜: 2026-12-10 / 기능: 서비스 공통 크기에 맞춰 글씨를 축소하고 정보의 위계를 유지합니다. */
/** 담당자: 김다윤 / 날짜: 2026-12-09 / 기능: 직접 지정된 본문·차트 글씨를 전체 페이지 공통 기준인 20px로 확대합니다. */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 주·요일 격자에서 원의 면적으로 일별 결제액을 비교하는 달력형 버블 차트를 표시합니다.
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
export default function DailySalesBubbleChart({ points, format }) {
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
    grid: { ...chartBase.grid, left: 46, right: 28, top: 28, bottom: 58 },
    tooltip: {
      ...chartBase.tooltip,
      trigger: "item",
      formatter: ({ value }) => `${value[3]} · ${format(value[2])}`,
    },
    legend: { show: false },
    xAxis: {
      type: "category",
      name: "주 시작일 (월-일)",
      nameLocation: "middle",
      nameGap: 32,
      nameTextStyle: { fontSize: 16, color: "#475569" },
      data: weeks.map((date) => date.slice(5)),
      ...chartBase.categoryAxis,
      boundaryGap: true,
      splitLine: { show: true, lineStyle: { color: "#dbe3ed", type: "dashed" } },
    },
    yAxis: {
      type: "category",
      data: days,
      inverse: true,
      ...chartBase.categoryAxis,
      splitLine: { show: true, lineStyle: { color: "#e3e9f1", type: "dashed" } },
      splitArea: { show: true, areaStyle: { color: ["#f6f8fc", "#fff"] } },
    },
    series: [
      {
        type: "scatter",
        symbol: "circle",
        symbolSize: (value) => (value[2] > 0 ? Math.max(8, Math.sqrt(value[2] / maximum) * 44) : 6),
        dimensions: ["week", "weekday", "amount", "date"],
        encode: { x: "week", y: "weekday", value: "amount", tooltip: ["date", "amount"] },
        data,
        itemStyle: { color: "#7956bc", opacity: 0.85, borderColor: "#fff", borderWidth: 2 },
        emphasis: {
          scale: 1.15,
          itemStyle: { color: "#53328c", opacity: 1, borderColor: "#38215e", borderWidth: 2 },
        },
      },
    ],
  };
  return (
    <figure className="report-heatmap">
      <EChart
        option={option}
        label="달력형 버블 차트: 주별·요일별 결제액, 원의 면적이 클수록 결제액이 큽니다"
        height={480}
      />
      <figcaption className="report-bubble-legend">
        <span>일별 결제액</span>
        {[0.25, 0.5, 1].map((share) => (
          <span key={share}>
            <i
              aria-hidden="true"
              style={{ width: Math.sqrt(share) * 32, height: Math.sqrt(share) * 32 }}
            />
            {format(Math.round(maximum * share))}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
