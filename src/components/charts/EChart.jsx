/** 담당자: 최윤하 / 날짜: 2026-12-07 / 기능: 차트 런타임을 필요할 때 불러오고 로딩 영역을 유지합니다. */
import { lazy, Suspense } from "react";

const ChartRuntime = lazy(() => import("./ChartRuntime.jsx"));

export default function EChart(props) {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-label="차트 불러오는 중"
          style={{ height: props.height ?? 320, background: "#F8FAFC" }}
        />
      }
    >
      <ChartRuntime {...props} />
    </Suspense>
  );
}
