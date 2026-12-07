/** 담당자: 최윤하 / 날짜: 2026-12-07 / 기능: 금융 분석 차트의 색상과 축·툴팁 기본값을 통일합니다. */
export const chartColors = [
  "#0067AC",
  "#458BD0",
  "#0D9488",
  "#8B7BC7",
  "#E5A04B",
  "#94A3B8",
  "#DC2626",
];

export const chartBase = {
  color: chartColors,
  textStyle: { fontFamily: "Pretendard, sans-serif", color: "#111827" },
  animationDuration: 280,
  grid: { left: 16, right: 20, top: 38, bottom: 24, containLabel: true },
  tooltip: {
    trigger: "axis",
    renderMode: "richText",
    backgroundColor: "#fff",
    borderColor: "#E5E7EB",
    textStyle: { color: "#111827", fontSize: 13 },
  },
  legend: { bottom: 0, textStyle: { color: "#64748B", fontSize: 12 } },
  categoryAxis: {
    axisLine: { lineStyle: { color: "#E5E7EB" } },
    axisTick: { show: false },
    axisLabel: { color: "#64748B", fontSize: 12, hideOverlap: true },
  },
  valueAxis: {
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: "#64748B", fontSize: 12 },
    splitLine: { lineStyle: { color: "#EEF2F7" } },
  },
};
