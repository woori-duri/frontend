/** 담당자: 김다윤 / 날짜: 2026-12-10 / 기능: 서비스 전체 글씨를 기존 크기에서 2px 축소합니다. */
/** 담당자: 김다윤 / 날짜: 2026-12-09 / 기능: 차트 계열을 파랑·주황·초록·보라 등 서로 다른 색으로 구분합니다. */
/** 담당자: 최윤하 / 날짜: 2026-12-07 / 기능: 금융 분석 차트의 색상과 축·툴팁 기본값을 통일합니다. */
export const chartColors = [
  "#0067AC",
  "#EA8A23",
  "#0D9488",
  "#8B5CC7",
  "#C45087",
  "#94A3B8",
  "#DC2626",
];

export const chartBase = {
  color: chartColors,
  textStyle: { fontFamily: "Pretendard, sans-serif", fontSize: 16, color: "#111827" },
  animationDuration: 280,
  grid: { left: 16, right: 20, top: 38, bottom: 24, containLabel: true },
  tooltip: {
    trigger: "axis",
    renderMode: "richText",
    backgroundColor: "#fff",
    borderColor: "#E5E7EB",
    textStyle: { color: "#111827", fontSize: 16 },
  },
  legend: { bottom: 0, textStyle: { color: "#64748B", fontSize: 16 } },
  categoryAxis: {
    axisLine: { lineStyle: { color: "#E5E7EB" } },
    axisTick: { show: false },
    axisLabel: { color: "#64748B", fontSize: 16, hideOverlap: true },
  },
  valueAxis: {
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: "#64748B", fontSize: 16 },
    splitLine: { lineStyle: { color: "#EEF2F7" } },
  },
};
