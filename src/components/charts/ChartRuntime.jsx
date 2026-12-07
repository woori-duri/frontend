/** 담당자: 최윤하 / 날짜: 2026-12-07 / 기능: ECharts 6 인스턴스의 크기 변경·옵션 갱신·정리를 공통 처리합니다. */
import { useEffect, useRef } from "react";
import * as echarts from "echarts/core";
import { BarChart, LineChart, PieChart, ScatterChart, HeatmapChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  MarkAreaComponent,
  MarkLineComponent,
  VisualMapComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

echarts.use([
  BarChart,
  LineChart,
  PieChart,
  ScatterChart,
  HeatmapChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  MarkAreaComponent,
  MarkLineComponent,
  VisualMapComponent,
  CanvasRenderer,
]);

export default function EChart({ option, label, height = 320, onClick }) {
  const node = useRef(null);
  const instance = useRef(null);
  useEffect(() => {
    if (!node.current) return;
    const chart = echarts.init(node.current, null, { renderer: "canvas" });
    instance.current = chart;
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(node.current);
    return () => {
      observer.disconnect();
      chart.dispose();
      instance.current = null;
    };
  }, []);
  useEffect(() => {
    instance.current?.setOption(option, { notMerge: true });
    instance.current?.resize();
  }, [option]);
  useEffect(() => {
    const chart = instance.current;
    if (!chart || !onClick) return;
    chart.on("click", onClick);
    return () => chart.off("click", onClick);
  }, [onClick]);
  return (
    <div ref={node} role="img" aria-label={label} style={{ width: "100%", height, minWidth: 0 }} />
  );
}
