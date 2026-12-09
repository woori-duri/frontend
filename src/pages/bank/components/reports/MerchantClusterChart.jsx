/** 담당자: 김다윤 / 날짜: 2026-12-10 / 기능: 서비스 전체 글씨를 기존 크기에서 2px 축소합니다. */
/** 담당자: 김다윤 / 날짜: 2026-12-10 / 기능: 서비스 공통 크기에 맞춰 글씨를 축소하고 정보의 위계를 유지합니다. */
/** 담당자: 김다윤 / 날짜: 2026-12-09 / 기능: 직접 지정된 본문·차트 글씨를 전체 페이지 공통 기준인 20px로 확대합니다. */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 군집 차트 축 제목을 그래프 안쪽 여백과 하단에 배치해 잘림을 방지합니다.
 */
/** 담당자: 최윤하 / 날짜: 2026-12-07 / 기능: 실제 군집 좌표와 입점사 수를 ECharts 산점도로 표시합니다. */
import EChart from "../../../../components/charts/EChart.jsx";
import { chartBase, chartColors } from "../../../../components/charts/chartTheme.js";

export default function MerchantClusterChart({ rows, format }) {
  const points = rows.filter((row) => row.avg_payment_amount != null && row.daily_count != null);
  if (!points.length)
    return (
      <p className="report-meta">평균 결제액과 일평균 거래 건수가 함께 제공된 군집이 없습니다.</p>
    );
  const option = {
    ...chartBase,
    grid: { left: 32, right: 36, top: 68, bottom: 76, containLabel: true },
    tooltip: {
      ...chartBase.tooltip,
      trigger: "item",
      formatter: ({ data }) =>
        `${data.name}\n평균 결제액 ${format.won(data.value[0])}\n일평균 ${format.count(data.value[1])} 건\n입점사 ${format.count(data.value[2])} 곳`,
    },
    legend: { show: false },
    xAxis: {
      type: "value",
      name: "평균 결제액 (원)",
      nameLocation: "middle",
      nameGap: 44,
      nameTextStyle: { fontSize: 16 },
      ...chartBase.valueAxis,
      axisLabel: {
        ...chartBase.valueAxis.axisLabel,
        formatter: (value) => new Intl.NumberFormat("ko-KR").format(value),
      },
    },
    yAxis: {
      type: "value",
      name: "일평균 거래 건수 (건)",
      ...chartBase.valueAxis,
      nameGap: 24,
      nameTextStyle: { align: "left", padding: [0, 0, 0, -12], fontSize: 16 },
    },
    series: points.map((row, index) => ({
      name: row.name,
      type: "scatter",
      data: [
        {
          name: row.name,
          value: [Number(row.avg_payment_amount), Number(row.daily_count), row.count],
        },
      ],
      symbolSize: Math.min(32, 12 + Math.sqrt(row.count) * 3),
      itemStyle: { color: chartColors[index % chartColors.length] },
    })),
  };
  return (
    <figure className="report-merchant-clusters">
      <EChart option={option} label="입점사 군집별 평균 결제액과 일평균 거래 건수" height={380} />
      <figcaption className="report-meta">
        점 하나는 입점사 군집 하나를 나타냅니다. 점이 클수록 입점사가 많습니다.
      </figcaption>
    </figure>
  );
}
