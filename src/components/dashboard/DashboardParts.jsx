/** 담당자: 최윤하 / 날짜: 2026-12-08 / 기능: 대시보드 그래프의 강조색과 보조색에 브랜드 토큰을 적용합니다. */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 권한별 대시보드가 함께 쓰는 머리글·알림 띠·숫자 카드·업무일 칸·막대그래프·이력·실시간 표시 부품과 형식 함수를 제공합니다.
 */

const PATHS = {
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  check: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  bell: <path d="M6 16h12l-2-3V9a4 4 0 0 0-8 0v4zM10 20h4" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  pause: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M10 9v6M14 9v6" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3 2 20h20z" />
      <path d="M12 10v4M12 17h.01" />
    </>
  ),
  send: <path d="m3 11 18-8-8 18-2-8z" />,
  pen: <path d="m4 20 4-1 11-11-3-3L5 16z" />,
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  refund: (
    <>
      <path d="M4 12a8 8 0 1 0 3-6.2" />
      <path d="M4 4v4h4" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5z" />
      <path d="m3 13 9 5 9-5" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3" />
      <circle cx="17" cy="9" r="2" />
      <path d="M3 20c0-4 2-6 6-6s6 2 6 6M15 15c4 0 6 2 6 5" />
    </>
  ),
  file: (
    <>
      <path d="M6 2h8l4 4v16H6z" />
      <path d="M14 2v5h5M9 12h6M9 16h6" />
    </>
  ),
  chevron: <path d="m9 6 6 6-6 6" />,
};

export function DIcon({ name, size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {PATHS[name] ?? PATHS.chart}
    </svg>
  );
}

const WEEKDAYS = "일월화수목금토";

/** 원 단위 금액 */
export const won = (value) => `${Math.round(Number(value ?? 0)).toLocaleString("ko-KR")}원`;
/** 건수 */
export const count = (value) => `${Number(value ?? 0).toLocaleString("ko-KR")}건`;
/** 2026-12-04 → 12.04 (금) */
export function day(date, withWeek = true) {
  if (!date) return "-";
  // 한국 정오는 같은 날 UTC 03시라 UTC 요일이 한국 요일과 같습니다.
  const week = WEEKDAYS[new Date(`${date}T12:00:00+09:00`).getUTCDay()];
  const label = `${date.slice(5, 7)}.${date.slice(8, 10)}`;
  return withWeek ? `${label} (${week})` : label;
}
/** 2026-12-04 → 12/4 */
export const shortDay = (date) =>
  date ? `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}` : "";
/** 서버의 UTC 시각(끝에 Z가 없을 수 있음)을 한국 시각 MM.DD HH:mm로 */
export function kstTime(value, withDate = true) {
  if (!value) return "-";
  const text = String(value);
  const date = new Date(text.endsWith("Z") || text.includes("+") ? text : `${text}Z`);
  const parts = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value ?? "";
  return withDate
    ? `${get("month")}.${get("day")} ${get("hour")}:${get("minute")}`
    : `${get("hour")}:${get("minute")}`;
}

export function DashHead({ title, badge, tone = "blue", desc, children }) {
  return (
    <div className="dash-head">
      <div>
        <h1>
          {title} {badge && <span className={`status status-${tone}`}>{badge}</span>}
        </h1>
        {desc && <p>{desc}</p>}
      </div>
      <div className="dash-tools">{children}</div>
    </div>
  );
}

/** 몇 초마다 다시 읽는 중인지와 마지막으로 읽은 시각을 보여 줍니다. */
export function LiveBadge({ refreshedAt, error, seconds }) {
  const time = refreshedAt
    ? new Intl.DateTimeFormat("ko-KR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(refreshedAt)
    : "-";
  return (
    <span
      className={`dash-live${error ? " error" : ""}`}
      title={error || `${seconds}초마다 자동으로 새로 읽습니다`}
    >
      <i />
      {error ? "연결 확인 중" : `실시간 · ${time} 갱신`}
    </span>
  );
}

export function Notice({ tone = "blue", icon = "bell", children }) {
  return (
    <div className={`dash-notice ${tone}`}>
      <DIcon name={icon} />
      <span>{children}</span>
    </div>
  );
}

/** 숫자 카드. onClick이 있으면 눌러서 관련 화면으로 이동합니다. */
export function Stat({
  label,
  value,
  note,
  tone = "blue",
  icon = "chart",
  muted = false,
  onClick,
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      className={`stat-card dash-stat${onClick ? " link" : ""}`}
      onClick={onClick}
    >
      <span className={`stat-icon stat-${muted ? "gray" : tone}`}>
        <DIcon name={icon} />
      </span>
      <span className="stat-copy">
        <span>{label}</span>
        <strong className={muted ? "v-muted" : `v-${tone}`}>{value}</strong>
        <small>{note}</small>
      </span>
      {onClick && <DIcon name="chevron" size={16} />}
    </Tag>
  );
}

export function Card({ title, sub, action, children, className = "" }) {
  return (
    <section className={`panel dash-card ${className}`}>
      {(title || action) && (
        <div className="panel-title">
          <h3>
            {title} {sub && <span className="dash-muted">{sub}</span>}
          </h3>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function LinkText({ children, onClick }) {
  return (
    <button type="button" className="dash-link" onClick={onClick}>
      {children} ›
    </button>
  );
}

const STEP_STATE = { DONE: "done", RUNNING: "running", NEXT: "next", PENDING: "" };

/** 업무일 8칸: 점 4개(마감·수집·정산·지급)와 한 줄 설명 */
export function DayStrip({ days, label }) {
  return (
    <div className="dash-days">
      {days.map((d) => (
        <div key={d.date} className={`${STEP_STATE[d.state] ?? ""}${d.weekend ? " weekend" : ""}`}>
          <b>
            {shortDay(d.date)} <small>{day(d.date).slice(-3)}</small>
          </b>
          <span className="dots">
            {[0, 1, 2, 3].map((k) => (
              <i key={k} className={k < d.stepsDone ? "ok" : ""} />
            ))}
          </span>
          <span className="dash-day-note">{label(d)}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * 날짜별 막대그래프. bars: [{ key, label, value, kind: "done"|"plan"|"none", text }]
 * 한 막대만 크게 튀면(나머지 최대의 4배 이상) 축을 나머지에 맞추고 그 막대를 끊어 그립니다.
 */
export function BarChart({ bars, unit = "건", dividerAfter }) {
  const W = 760;
  const H = 180;
  const left = 50;
  const base = 150;
  const top = 26;
  const values = bars.map((b) => Number(b.value) || 0);
  const sorted = [...values].sort((a, b) => b - a);
  const broken = sorted[0] > 0 && sorted[1] >= 0 && sorted[0] >= Math.max(sorted[1], 1) * 4;
  const rawMax = broken ? Math.max(sorted[1], 1) : Math.max(sorted[0], 1);
  const step = niceStep(rawMax);
  const axisMax = step * 4;
  const slot = (W - left - 10) / bars.length;
  const x = (i) => left + slot * i + slot / 2;
  const h = (v) => (Math.min(v, axisMax) / axisMax) * (base - top);
  const divider = dividerAfter == null ? null : left + slot * (dividerAfter + 1);
  return (
    <svg className="dash-chart" viewBox={`0 0 ${W} ${H}`} role="img">
      {[0, 1, 2, 3, 4].map((k) => (
        <g key={k}>
          <line
            x1={left}
            x2={W - 10}
            y1={base - ((base - top) / 4) * k}
            y2={base - ((base - top) / 4) * k}
            stroke={k ? "#eef2f7" : "#dbe3ee"}
          />
          <text
            x={left - 8}
            y={base - ((base - top) / 4) * k + 4}
            textAnchor="end"
            fontSize="11"
            fill="#94a3b8"
          >
            {compact(step * k)}
          </text>
        </g>
      ))}
      {divider && (
        <>
          <line
            x1={divider}
            x2={divider}
            y1={10}
            y2={base}
            stroke="#94a3b8"
            strokeDasharray="4 4"
          />
          <text x={divider + 6} y={20} fontSize="11" fill="var(--text-muted)">
            이후 = 지급일 대기(승인 완료)
          </text>
        </>
      )}
      {bars.map((b, i) => {
        const v = Number(b.value) || 0;
        const tall = broken && v > axisMax;
        const height = tall ? base - top + 8 : h(v);
        const fill =
          b.kind === "plan"
            ? "var(--brand-slate)"
            : b.kind === "none"
              ? "#e2e8f0"
              : "var(--primary)";
        return (
          <g key={b.key}>
            {v > 0 && (
              <rect
                x={x(i) - 17}
                y={base - height}
                width="34"
                height={Math.max(height, 1.5)}
                rx="4"
                fill={fill}
              />
            )}
            {tall && (
              <path d={`M${x(i) - 20} ${base - height + 30} l40 -8 v7 l-40 8z`} fill="#fff" />
            )}
            {v > 0 && (
              <text
                x={x(i)}
                y={base - height - 6}
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="800"
                fill={b.kind === "plan" ? "var(--text-muted)" : "var(--primary)"}
              >
                {b.text ?? compact(v)}
              </text>
            )}
            <text
              x={x(i)}
              y={base + 18}
              textAnchor="middle"
              fontSize="11.5"
              fill="var(--text-muted)"
            >
              {b.label}
            </text>
          </g>
        );
      })}
      <text x={W - 10} y={H - 2} textAnchor="end" fontSize="10.5" fill="#94a3b8">
        단위: {unit}
      </text>
    </svg>
  );
}

function niceStep(max) {
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw || 1));
  const n = raw / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow;
}

function compact(v) {
  if (v >= 100000000) return `${(v / 100000000).toFixed(v % 100000000 ? 1 : 0)}억`;
  if (v >= 10000) return `${Math.round(v / 10000).toLocaleString("ko-KR")}만`;
  return Number(v).toLocaleString("ko-KR");
}

/** 가로 구성 막대 한 줄 */
export function BarRow({ label, value, max, color, onClick, active }) {
  const width = max ? Math.max((value / max) * 100, value ? 1.5 : 0) : 0;
  return (
    <button
      type="button"
      className={`dash-bar${active ? " active" : ""}`}
      onClick={onClick}
      disabled={!onClick}
    >
      <span>{label}</span>
      <span className="track">
        <i style={{ width: `${width}%`, background: color }} />
      </span>
      <b>{Number(value).toLocaleString("ko-KR")}</b>
    </button>
  );
}

/** 처리 이력 세로 줄 */
export function Timeline({ items }) {
  return (
    <ul className="dash-tl">
      {items.map((it, i) => (
        <li key={i} className={it.tone === "HOLD" ? "hold" : ""}>
          <i className={it.tone === "DONE" ? "ok" : it.tone === "HOLD" ? "hold" : "wait"} />
          <span>
            {it.title}
            {it.detail && <small>{it.detail}</small>}
          </span>
          <time>{it.time}</time>
        </li>
      ))}
    </ul>
  );
}

export function Empty({ title, children, tone = "green" }) {
  return (
    <div className={`dash-empty ${tone}`}>
      <DIcon name={tone === "green" ? "check" : "file"} size={30} />
      <b>{title}</b>
      {children && <small>{children}</small>}
    </div>
  );
}

export function Chips({ items, value, onChange }) {
  return (
    <div className="dash-chips">
      {items.map((it) => (
        <button
          key={it.key}
          type="button"
          className={value === it.key ? "on" : ""}
          onClick={() => onChange(it.key)}
        >
          {it.label}
          <b>{Number(it.count ?? 0).toLocaleString("ko-KR")}</b>
        </button>
      ))}
    </div>
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 실데이터 조회 중에는 스켈레톤을 표시하고 실패 시 같은 조회를 다시 실행할 수 있게 합니다.
 */
export function LoadState({ loading, error, data, onRetry }) {
  if (data) return null;
  if (error)
    return (
      <div className="dash-load-error">
        <p role="alert">{error}</p>
        {onRetry && (
          <button className="button button-secondary" type="button" onClick={onRetry}>
            다시 시도
          </button>
        )}
      </div>
    );
  if (!loading) return null;
  return (
    <div className="dash-loading" role="status">
      <span>불러오는 중…</span>
      <div className="dash-loading-preview" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}
