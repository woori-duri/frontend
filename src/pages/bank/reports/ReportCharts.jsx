/**
 * 담당자: 최윤하
 * 날짜: 2026-12-01
 * 기능: 시연 예측 기간과 값 Tooltip을 반영해 리포트 차트를 렌더링합니다.
 */
export const formatWon = (value) => `${new Intl.NumberFormat("ko-KR").format(Math.round(value))}원`;
export const formatCount = (value) => new Intl.NumberFormat("ko-KR").format(Math.round(value));
export const formatAmount = (value) =>
  value >= 100000000
    ? `${(value / 100000000).toFixed(2).replace(/\.00$/, "")}억 원`
    : value >= 10000
      ? `${(value / 10000).toFixed(0)}만 원`
      : formatWon(value);

const point = (index, value, length, max, width = 640, height = 210) => {
  const x = 32 + index * ((width - 64) / Math.max(length - 1, 1));
  const y = height - 28 - (value / Math.max(max, 1)) * (height - 56);
  return [x, y];
};
export function TrendChart({ items, forecast = false, forecastCount = 3 }) {
  const width = 640;
  const height = 210;
  const values = items.map((item) => item.amount);
  const max = Math.max(...values, 1) * 1.18;
  const lineValues = forecast ? values : items.map((item) => item.count);
  const lineMax = Math.max(...lineValues, 1) * 1.18;
  const observedLength = forecast ? Math.max(items.length - forecastCount, 1) : items.length;
  const observed = lineValues.slice(0, observedLength);
  const predicted = forecast ? values.slice(observedLength - 1) : [];
  const predictedStart = point(
    observedLength - 1,
    values[observedLength - 1],
    values.length,
    max,
    width,
    height,
  );
  const predictedPoints = predicted
    .map((value, index) =>
      point(observedLength - 1 + index, value, values.length, max, width, height).join(","),
    )
    .join(" ");
  return (
    <div className="report-chart-wrap">
      <svg
        className="report-trend-chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={forecast ? "실측값과 시연 예측값 추이" : "결제액 및 거래 건수 추이"}
        preserveAspectRatio="none"
      >
        {[0, 1, 2, 3].map((step) => (
          <line
            key={step}
            x1="32"
            x2="608"
            y1={28 + step * 51}
            y2={28 + step * 51}
            className="report-gridline"
          />
        ))}
        {forecast && (
          <rect
            x={predictedStart[0]}
            y="20"
            width={608 - predictedStart[0]}
            height="164"
            fill="#f1f5ff"
          />
        )}
        {items.map((item, index) => {
          const [x, y] = point(index, item.amount, items.length, max, width, height);
          return (
            <rect
              key={index}
              x={x - 10}
              y={y}
              width="20"
              height={height - 28 - y}
              rx="3"
              fill={forecast && index >= observedLength ? "#c5d7ff" : "#9fc4ff"}
              opacity="0.75"
            >
              <title>{`${item.label}: ${formatWon(item.amount)} · ${forecast && index >= observedLength ? "시연 예측" : "시연 관측"}`}</title>
            </rect>
          );
        })}
        <polyline
          points={observed
            .map((value, index) =>
              point(index, value, values.length, lineMax, width, height).join(","),
            )
            .join(" ")}
          className="report-observed-line"
        />
        {forecast && <polyline points={predictedPoints} className="report-predicted-line" />}
        {forecast && (
          <>
            <polyline
              points={predicted
                .map((value, index) => {
                  const [x, y] = point(
                    observedLength - 1 + index,
                    value * 1.15,
                    values.length,
                    max,
                    width,
                    height,
                  );
                  return `${x},${y}`;
                })
                .join(" ")}
              className="report-band-line"
            />
            <polyline
              points={predicted
                .map((value, index) => {
                  const [x, y] = point(
                    observedLength - 1 + index,
                    value * 0.85,
                    values.length,
                    max,
                    width,
                    height,
                  );
                  return `${x},${y}`;
                })
                .join(" ")}
              className="report-band-line"
            />
          </>
        )}
        {items.map(
          (item, index) =>
            index % Math.max(1, Math.floor(items.length / 6)) === 0 && (
              <text
                key={index}
                x={point(index, 0, items.length, max, width, height)[0]}
                y="203"
                textAnchor="middle"
                className="report-axis-label"
              >
                {item.label}
              </text>
            ),
        )}
      </svg>
      <div className="report-legend">
        <span>
          <i className="report-swatch blue" />
          {forecast ? "과거 실측 예시" : "결제액"}
        </span>
        {forecast ? (
          <>
            <span>
              <i className="report-swatch dashed" />
              예측 예시
            </span>
            <span>
              <i className="report-swatch pale" />
              예측 구간 예시
            </span>
          </>
        ) : (
          <span>
            <i className="report-swatch dashed" />
            거래 건수
          </span>
        )}
      </div>
    </div>
  );
}

export function DonutChart({ items, total }) {
  let offset = 0;
  const gradient = items
    .map((item) => {
      const start = offset;
      offset += item.share;
      return `${item.color} ${start}% ${offset}%`;
    })
    .join(", ");
  return (
    <div className="report-donut-layout">
      <div className="report-donut" style={{ background: `conic-gradient(${gradient})` }}>
        <div>
          <strong>{formatAmount(total)}</strong>
          <small>총 결제액</small>
        </div>
      </div>
      <div className="report-donut-legend">
        {items.map((item) => (
          <div key={item.id}>
            <i style={{ background: item.color }} />
            <span>{item.name}</span>
            <b>{item.share.toFixed(1)}%</b>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BarList({ items, valueKey = "growth", unit = "%", formatter }) {
  const max = Math.max(...items.map((item) => Math.abs(item[valueKey])), 1);
  return (
    <div className="report-bar-list">
      {items.map((item) => (
        <div className="report-bar-row" key={item.id ?? item.name}>
          <span>{item.name}</span>
          <div className="report-bar-track">
            <i
              style={{
                width: `${Math.max((Math.abs(item[valueKey]) / max) * 100, 3)}%`,
                background: item.color ?? "#477cf1",
              }}
            />
          </div>
          <strong>
            {formatter ? formatter(item[valueKey]) : `${item[valueKey].toFixed(1)}${unit}`}
          </strong>
        </div>
      ))}
    </div>
  );
}

export function SegmentPlot({ segments, onSelect }) {
  return (
    <div
      className="report-segment-plot"
      role="img"
      aria-label="거래 빈도와 평균 결제액 기준 고객 군집 분포 예시"
    >
      <div className="report-plot-grid" />
      <span className="report-y-label">평균 결제액 ↑</span>
      <span className="report-x-label">거래 빈도 →</span>
      {segments.map((segment) => (
        <button
          key={segment.id}
          type="button"
          onClick={() => onSelect(segment)}
          title={`${segment.name}: ${segment.share}%`}
          style={{
            left: `${segment.x}%`,
            bottom: `${segment.y}%`,
            background: segment.color,
            width: `${24 + segment.share}px`,
            height: `${24 + segment.share}px`,
          }}
        >
          <span className="sr-only">{segment.name}</span>
        </button>
      ))}
    </div>
  );
}
