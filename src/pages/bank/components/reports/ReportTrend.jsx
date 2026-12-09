/** 담당자: 김다윤 / 날짜: 2026-12-09 / 기능: 차트 데이터 날짜를 달력으로 선택하고 제공된 날짜 범위 및 실제 데이터 존재 여부를 검증합니다. */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 기존 리포트의 시계열에서 날짜를 선택해 해당 날짜의 응답값을 확인하고 예측 기준일을 그래프에 전달합니다.
 */
import { useState } from "react";

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 계열별 날짜를 정렬하고 선택한 날짜에 관측된 값만 표시합니다.
 */
export default function ReportTrend({ Chart, series, format, axisFormat, label, forecastThrough }) {
  const [selected, setSelected] = useState(null);
  const dates = [...new Set(series.flatMap(({ points }) => points.map(({ date }) => date)))].sort();
  if (!dates.length) return null;
  const date = selected && dates.includes(selected) ? selected : dates.at(-1);
  return (
    <div className="report-trend">
      <Chart
        series={series}
        format={format}
        axisFormat={axisFormat}
        label={label}
        selectedDate={date}
        forecastThrough={forecastThrough}
      />
      <div className="report-trend-values">
        <label>
          <span>조회 날짜</span>
          {dates.length > 1 ? (
            <input
              type="date"
              aria-label="조회 날짜"
              value={date}
              min={dates[0]}
              max={dates.at(-1)}
              onChange={(event) => {
                const next = event.target.value;
                event.target.setCustomValidity(
                  next && !dates.includes(next) ? "데이터가 있는 날짜를 선택해 주세요." : "",
                );
                if (dates.includes(next)) setSelected(next);
                else event.target.reportValidity();
              }}
            />
          ) : (
            <time dateTime={date}>{date}</time>
          )}
        </label>
        <dl aria-live="polite">
          {series.map(({ name, points }) => {
            const point = points.find((point) => point.date === date);
            return (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{point ? format(point.displayValue ?? point.value) : "—"}</dd>
              </div>
            );
          })}
        </dl>
      </div>
    </div>
  );
}
