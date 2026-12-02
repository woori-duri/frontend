/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 리포트 공통 표시 형식, 조회 상태, 표와 시계열을 제공합니다.
 */
import { useEffect, useRef, useState } from "react";
import { getAnalytics } from "./analyticsApi.js";

const numeric = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 });
const timestamp = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Seoul",
  dateStyle: "short",
  timeStyle: "short",
});
const dayFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" });
export const number = (n, unit = "") => (Number.isFinite(n) ? numeric.format(n) + unit : "—");
const integer = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 0 });
export const won = (n) => (Number.isFinite(n) ? integer.format(n) + "원" : "—");
export const count = (n) => number(n, "건");
export const percent = (n) => number(n, "%");
export const kst = (value) => (value ? timestamp.format(new Date(value)) : "—");
export const kstDay = (value) => dayFormat.format(new Date(value));
export const paymentPeriod = { start_date: "2026-11-01", end_date: "2026-11-27" };
export const trainingPeriod = { start_date: "2026-06-01", end_date: "2026-11-27" };
export const grains = [
  ["DAY", "일별"],
  ["WEEK", "주별"],
  ["MONTH", "월별"],
  ["QUARTER", "분기별"],
];
export const dimensions = [
  ["industry", "업종"],
  ["platform_id", "플랫폼"],
  ["merchant_id", "입점사"],
  ["payment_method", "결제수단"],
  ["card_issuer", "카드사"],
  ["card_type", "카드 유형"],
  ["card_owner_type", "개인·법인"],
  ["installment_months", "할부"],
  ["easy_pay_provider", "간편결제"],
  ["weekday", "요일"],
  ["hour", "시간대"],
];
const codes = {
  ACC: "숙박",
  AIR: "항공",
  DLV: "배달",
  PHM: "의약품",
  PRF: "문화·공연",
  TRV: "여행",
  CARD: "카드",
  EASY_PAY: "간편결제",
  WOORI: "우리카드",
  CREDIT: "신용",
  DEBIT: "체크",
  PERSONAL: "개인",
  CORPORATE: "법인",
  KB: "국민카드",
  SHINHAN: "신한카드",
  SAMSUNG: "삼성카드",
  HYUNDAI: "현대카드",
  LOTTE: "롯데카드",
  NH: "농협카드",
  HANA: "하나카드",
  BC: "BC카드",
};
export function dimensionLabel(key, value) {
  if (value == null) return "미확인";
  if (key === "weekday") return ["월", "화", "수", "목", "금", "토", "일"][Number(value)] ?? value;
  if (key === "hour" || key === "time_band") return value + "시";
  if (key === "installment_months") return Number(value) === 0 ? "일시불" : value + "개월";
  return codes[value] ?? value;
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 요청 조건별로 최신 응답을 표시하고 모델 미지원과 서버 오류를 구분합니다.
 */
export function useAnalytics(path, params = {}) {
  const query = JSON.stringify(params);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const key = JSON.stringify([path, query, attempt]);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    getAnalytics(path, JSON.parse(query), controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key, status: "ready", data });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          const status = error.code === "INSUFFICIENT_DATA" ? "unavailable" : "error";
          setResult({
            key,
            status,
            message: error.status ? error.message : "분석 서버의 응답을 확인해 주세요.",
          });
        }
      });
    return () => controller.abort();
  }, [path, query, key]);
  return {
    ...(result?.key === key ? result : { status: "loading" }),
    retry: () => setAttempt((value) => value + 1),
  };
}

const stateLabels = {
  loading: "로딩 중",
  empty: "데이터 없음",
  error: "연동 오류",
  unavailable: "모델 결과 없음",
};
export function Source({ children, model = false }) {
  return <span className={`analytics-source ${model ? "is-model" : ""}`}>{children}</span>;
}

export function Panel({ title, note, action, children, className = "" }) {
  return (
    <section className={`analytics-panel ${className}`}>
      <div className="analytics-panel-head">
        <div>
          <h3>{title}</h3>
          {note && <p>{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Result({
  query,
  empty = false,
  children,
  emptyText = "선택한 조건에 해당하는 데이터가 없습니다.",
}) {
  const status = query.status === "ready" && empty ? "empty" : query.status;
  if (status === "ready") return children;
  return (
    <div className={`analytics-state is-${status}`} role={status === "error" ? "alert" : "status"}>
      <strong>{stateLabels[status]}</strong>
      <span>
        {query.message || (status === "empty" ? emptyText : "분석 데이터를 불러오고 있습니다.")}
      </span>
      {(status === "error" || status === "unavailable") && (
        <button type="button" onClick={query.retry}>
          다시 조회
        </button>
      )}
    </div>
  );
}

export function Select({ label, value, options, onChange }) {
  return (
    <label className="analytics-field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function PeriodForm({
  draft,
  setDraft,
  applied,
  onApply,
  children,
  source,
  presets = [],
  scope = [],
}) {
  const valid = draft.start_date && draft.end_date && draft.start_date <= draft.end_date;
  return (
    <form
      className="analytics-filters"
      onSubmit={(event) => {
        event.preventDefault();
        if (valid) onApply(draft);
      }}
    >
      <div className="analytics-filter-status">
        <span>
          적용 기간{" "}
          <strong>
            {applied.start_date} ~ {applied.end_date}
          </strong>{" "}
          {scope.length > 0 && (
            <span className="analytics-filter-chips">
              {scope.map((item, index) => (
                <span key={index}>{item}</span>
              ))}
            </span>
          )}
        </span>
        {source}
      </div>
      <div className="analytics-fields">
        <label className="analytics-field">
          <span>시작일</span>
          <input
            type="date"
            required
            value={draft.start_date}
            onChange={(event) => setDraft({ ...draft, start_date: event.target.value })}
          />
        </label>
        <label className="analytics-field">
          <span>종료일</span>
          <input
            type="date"
            required
            min={draft.start_date || undefined}
            value={draft.end_date}
            onChange={(event) => setDraft({ ...draft, end_date: event.target.value })}
          />
        </label>
        {children}
        <button className="analytics-primary" type="submit" disabled={!valid}>
          조회
        </button>
        {presets.map(([label, period]) => (
          <button
            key={label}
            className="analytics-preset"
            type="button"
            onClick={() => {
              const next = { ...draft, ...period };
              setDraft(next);
              onApply(next);
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </form>
  );
}

export function Meta({ children }) {
  return (
    <details className="analytics-disclosure analytics-meta">
      <summary>데이터 기준 및 집계 정보</summary>
      <p>{children}</p>
    </details>
  );
}

export function Kpis({ items }) {
  return (
    <div className="analytics-kpis">
      {items.map(([label, value, note, amount]) => (
        <div className="analytics-kpi" key={label}>
          <span>{label}</span>
          <strong title={Number.isFinite(amount) ? won(amount) : undefined}>
            {Number.isFinite(amount) && Math.abs(amount) >= 1000000
              ? number(
                  amount / (Math.abs(amount) >= 1e8 ? 1e8 : 1e4),
                  Math.abs(amount) >= 1e8 ? "억원" : "만원",
                )
              : value}
          </strong>
          {note && <small>{note}</small>}
        </div>
      ))}
    </div>
  );
}

export function Table({ rows, columns, label, pageSize = 10 }) {
  const [page, setPage] = useState(0);
  const last = Math.max(0, Math.ceil(rows.length / pageSize) - 1);
  const current = Math.min(page, last);
  if (!rows.length) return <p className="analytics-muted">표시할 항목이 없습니다.</p>;
  return (
    <>
      <div className="analytics-table-scroll" tabIndex={0} role="region" aria-label={label}>
        <table aria-label={label}>
          <thead>
            <tr>
              {columns.map(([title, , numeric]) => (
                <th key={title} scope="col" className={numeric ? "is-number" : undefined}>
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(current * pageSize, (current + 1) * pageSize).map((row, index) => (
              <tr key={row.id ?? current * pageSize + index}>
                {columns.map(([title, render, numeric]) => (
                  <td key={title} className={numeric ? "is-number" : undefined}>
                    {render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {last > 0 && (
        <div className="analytics-pagination">
          <span>
            {number(current * pageSize + 1)}–
            {number(Math.min((current + 1) * pageSize, rows.length))} / {number(rows.length)}
          </span>
          <button type="button" disabled={current === 0} onClick={() => setPage(current - 1)}>
            이전
          </button>
          <button type="button" disabled={current === last} onClick={() => setPage(current + 1)}>
            다음
          </button>
        </div>
      )}
    </>
  );
}

const compact = new Intl.NumberFormat("ko-KR", { notation: "compact", maximumFractionDigits: 1 });
const colors = ["#1466c3", "#087d70", "#7448b6"];
const day = 86400000;

function chartScale(values) {
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values);
  const target = (high - low || 1) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const step = Math.max(
    values.every(Number.isInteger) ? 1 : 0,
    ([1, 2, 2.5, 5, 10].find((factor) => factor * magnitude >= target) ?? 10) * magnitude,
  );
  const first = Math.floor(low / step);
  const last = Math.max(first + 1, Math.ceil(high / step));
  return Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step);
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 시간 간격에 맞춘 축과 범례를 그리고 마우스와 키보드로 관측값을 확인합니다.
 */
export function Timeline({
  rows,
  series,
  unit,
  format = number,
  label,
  daySpacing = false,
  connect = true,
  dateRange,
  area = false,
  forecastStart,
  highlightAnomalies = false,
}) {
  const chart = useRef(null);
  const [width, setWidth] = useState(660);
  const [activeDate, setActiveDate] = useState(null);
  useEffect(() => {
    const element = chart.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.max(470, Math.floor(entry.contentRect.width))),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [rows.length > 0]);

  const values = rows.flatMap((row) => series.map(([key]) => row[key])).filter(Number.isFinite);
  if (!values.length) return <p className="analytics-muted">시계열 데이터가 없습니다.</p>;

  const grid = chartScale(values);
  const min = grid[0],
    max = grid.at(-1);
  const top = 17,
    baseline = 200,
    left = 61,
    right = width - 29;
  const plot = right - left;
  const dates = rows.map((row) => Date.parse(row.date));
  const timeStart = daySpacing ? Date.parse(dateRange?.[0] ?? rows[0].date) : NaN;
  const timeEnd = daySpacing ? Date.parse(dateRange?.[1] ?? rows.at(-1).date) : NaN;
  const timeAxis = timeEnd > timeStart;
  const span = (timeEnd - timeStart) / day;
  const barWidth = timeAxis ? Math.max(1.5, Math.min(25, (plot / (span + 1)) * 0.69)) : 24;
  const drawable = connect ? plot : plot - 32;
  const start = connect ? left : left + 16;
  const x = (index) =>
    timeAxis
      ? start + ((dates[index] - timeStart) / (timeEnd - timeStart)) * drawable
      : rows.length === 1
        ? start + drawable / 2
        : start + (index / (rows.length - 1)) * drawable;
  const y = (value) => baseline - ((value - min) / (max - min)) * (baseline - top);
  const tickCapacity = Math.max(2, Math.floor(drawable / 91) + 1);
  const makeOffsets = (end) => {
    const size = Math.min(tickCapacity, end + 1);
    return Array.from({ length: size }, (_, i) => Math.round((i * end) / Math.max(1, size - 1)));
  };
  const ticks = timeAxis
    ? makeOffsets(Math.round(span)).map((offset) => ({
        position: start + (offset / span) * drawable,
        text: new Date(timeStart + offset * day).toISOString().slice(5, 10),
      }))
    : makeOffsets(rows.length - 1).map((index) => ({
        position: x(index),
        text: rows[index].date.slice(5),
      }));
  const active = rows.find((row) => row.date === activeDate);
  const forecastIndex = rows.findIndex((row) => row.date === forecastStart);
  const boundary = forecastIndex > 0 ? (x(forecastIndex - 1) + x(forecastIndex)) / 2 : left;

  return (
    <figure className="analytics-chart" aria-label={label}>
      <figcaption>
        <span>{unit}</span>
        <div>
          {series.length > 1 &&
            series.map(([key, name, dashed], i) => (
              <span key={key}>
                <i style={{ borderColor: colors[i], borderStyle: dashed ? "dashed" : "solid" }} />
                {name}
              </span>
            ))}
        </div>
      </figcaption>
      <div className="analytics-chart-scroll" ref={chart}>
        <svg
          className="analytics-plot"
          width={width}
          height="235"
          viewBox={`0 0 ${width} 235`}
          role="group"
          aria-label={label}
          onPointerLeave={() => setActiveDate(null)}
        >
          {forecastIndex >= 0 && (
            <rect
              className="analytics-forecast-zone"
              x={boundary}
              y={top}
              width={right - boundary}
              height={baseline - top}
              rx="3"
            />
          )}
          {grid.map((value) => (
            <g key={value}>
              <line
                className={value === 0 ? "analytics-zero-line" : "analytics-grid-line"}
                x1={left}
                x2={right}
                y1={y(value)}
                y2={y(value)}
              />
              <text x={left - 10} y={y(value) + 4} textAnchor="end">
                {compact.format(value)}
              </text>
            </g>
          ))}
          {ticks.map(({ position, text }, index) => (
            <text key={index} x={position} y="223" textAnchor="middle">
              {text}
            </text>
          ))}
          {active && (
            <line
              className="analytics-active-line"
              x1={x(rows.indexOf(active))}
              x2={x(rows.indexOf(active))}
              y1={top}
              y2={baseline}
            />
          )}
          {series.map(([key, name, dashed], index) => {
            const color = connect ? colors[index] : "#3568d4";
            let previous = null;
            return (
              <g key={key}>
                {rows.map((row, i) => {
                  const value = row[key];
                  if (!Number.isFinite(value)) {
                    previous = null;
                    return null;
                  }
                  const point = [x(i), y(value)];
                  const segment = previous;
                  previous = point;
                  return (
                    <g key={row.date} opacity={active && !connect && active !== row ? 0.42 : 1}>
                      {area && index === 0 && segment && (
                        <path
                          d={`M ${segment[0]} ${y(0)} L ${segment[0]} ${segment[1]} L ${point[0]} ${point[1]} L ${point[0]} ${y(0)} Z`}
                          fill={color}
                          fillOpacity="0.085"
                        />
                      )}
                      {connect && segment && (
                        <line
                          x1={segment[0]}
                          y1={segment[1]}
                          x2={point[0]}
                          y2={point[1]}
                          stroke={color}
                          strokeWidth="2.5"
                          strokeDasharray={dashed ? "6 5" : undefined}
                        />
                      )}
                      {connect ? (
                        <circle
                          cx={point[0]}
                          cy={point[1]}
                          r={active === row ? 5 : rows.length > 50 ? 2 : 3}
                          fill={dashed ? "#fff" : color}
                          stroke={dashed ? color : "#fff"}
                          strokeWidth="1.5"
                        >
                          <title>{`${row.date} · ${name} ${format(value)}`}</title>
                        </circle>
                      ) : (
                        <rect
                          x={point[0] - barWidth / 2}
                          y={Math.min(y(0), point[1])}
                          width={barWidth}
                          height={Math.abs(y(0) - point[1])}
                          rx={Math.min(4, barWidth / 4)}
                          fill={color}
                        >
                          <title>{`${row.date} · ${name} ${format(value)}`}</title>
                        </rect>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}
          {highlightAnomalies &&
            rows.map((row, i) =>
              row.anomaly && Number.isFinite(row[series[0]?.[0]]) ? (
                <circle
                  key={`anomaly-${i}`}
                  cx={x(i)}
                  cy={y(row[series[0][0]])}
                  r="9"
                  fill="none"
                  stroke="#d35462"
                  strokeWidth="3"
                >
                  <title>{`${row.date} · 이상점 · ${format(row[series[0][0]])}`}</title>
                </circle>
              ) : null,
            )}
          {rows.map((row, i) => {
            const position = x(i);
            const from = i ? (x(i - 1) + position) / 2 : left;
            const to = i === rows.length - 1 ? right : (position + x(i + 1)) / 2;
            const description = series
              .filter(([key]) => Number.isFinite(row[key]))
              .map(([key, name]) => `${name} ${format(row[key])}`)
              .join(" · ");
            return (
              <rect
                key={row.date}
                className="analytics-chart-target"
                x={from}
                y={top}
                width={Math.max(0, to - from)}
                height={baseline - top}
                tabIndex={rows.length <= 45 ? 0 : undefined}
                aria-label={`${row.date} · ${description}`}
                role="img"
                onPointerEnter={() => setActiveDate(row.date)}
                onFocus={() => setActiveDate(row.date)}
                onBlur={() => setActiveDate(null)}
              />
            );
          })}
        </svg>
      </div>
      <div className="analytics-chart-readout">
        {active ? (
          <>
            <strong>{active.date}</strong>
            {series
              .filter(([key]) => Number.isFinite(active[key]))
              .map(([key, name]) => (
                <span key={key}>
                  {name} <b>{format(active[key])}</b>
                </span>
              ))}
          </>
        ) : (
          <span>
            {rows[0].date} ~ {rows.at(-1).date}
          </span>
        )}
      </div>
    </figure>
  );
}

export function Bars({ rows, label, format = number, max }) {
  const scale = max ?? Math.max(1, ...rows.map(([, value]) => value));
  return (
    <div className="analytics-bars" aria-label={label}>
      {rows.map(([name, value], index) => (
        <div key={index}>
          <span>{name}</span>
          <div className="analytics-bar-track">
            <div style={{ width: `${(value / scale) * 100}%` }} />
          </div>
          <strong>{format(value)}</strong>
        </div>
      ))}
    </div>
  );
}
