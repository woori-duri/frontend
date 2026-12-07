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
          <span>값을 볼 날짜</span>
          {dates.length > 1 ? (
            <select value={date} onChange={(event) => setSelected(event.target.value)}>
              {dates.map((day) => (
                <option key={day}>{day}</option>
              ))}
            </select>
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
