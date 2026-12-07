/**
 * 담당자: 최종관
 * 날짜: 2026-12-07
 * 기능: 정산 운영 화면에서 5초마다 PG 마감·대외계 수집·입금·정산·송금·환불 처리 건수와 금액을 조회해, 늘어난 만큼을 실행한 날짜·단계가 붙은 한 줄 로그로 쌓고
 *       위에서 고른 날짜에 생긴 기록만 전체·PG 마감·대외계 수집·정산·지급 탭으로 골라 보며, 새 줄은 아주 연하게 깜빡여 알리고, 기록은 브라우저에 저장해 다른 화면에 다녀와도 남깁니다.
 */
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/utils/api.js";
import Panel from "../../../../components/ui/Panel.jsx";
import Button from "../../../../components/ui/Button.jsx";
import { money } from "../../../../utils/format.js";

const INTERVAL_MS = 5000;
/** 새 줄이 깜빡이는 시간. 이 시간이 지나면 탭을 바꿔 다시 그려도 깜빡이지 않습니다. */
const BLINK_MS = 1200;
const MAX_BATCHES = 300;
const STORAGE_KEY = "wooriduri:operations-activity:v1";

const TABS = [
  { key: "ALL", label: "전체" },
  { key: "PG_CLOSE", label: "PG 마감" },
  { key: "COLLECT", label: "대외계 수집" },
  { key: "SETTLE", label: "정산" },
  { key: "PAYOUT", label: "지급" },
];
const STEP_LABEL = {
  START: "시작 준비",
  PG_CLOSE: "PG 마감",
  COLLECT: "대외계 수집",
  SETTLE: "정산",
  PAYOUT: "지급",
};
const GROUP_TONE = {
  PG: "pg",
  수집: "collect",
  입금: "deposit",
  정산: "settle",
  지급: "payout",
  환불: "refund",
};
/** 화면을 연 뒤(지우기 뒤) 누적으로 보여 줄 칸. key가 이 접두어로 시작하는 항목의 늘어난 값을 더합니다. */
const TOTALS = [
  { label: "PG → 은행 송금", prefixes: ["pg-fund:BANK_REMITTANCE"] },
  { label: "은행 재원 계좌 입금", prefixes: ["deposit:"] },
  {
    label: "입점사·플랫폼 송금",
    prefixes: ["transfer:MERCHANT", "transfer:PLATFORM"],
  },
  { label: "고객 환불 완료", prefixes: ["refund:COMPLETED"] },
];

const won = (amount) => money(Math.round(Number(amount ?? 0)));
const clock = (value) =>
  new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(value));
const dayLabel = (date) =>
  date ? `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일` : "";

/**
 * 담당자: 최종관
 * 날짜: 2026-12-07
 * 기능: 단계 버튼 밖에서 생긴 변화(예: 다른 화면의 처리)는 항목 종류로 가장 가까운 단계를 정합니다.
 */
function guessStep(line) {
  if (line.group === "PG") return "PG_CLOSE";
  if (line.group === "수집" || line.group === "입금") return "COLLECT";
  if (line.group === "정산") return "SETTLE";
  if (line.key === "refund:REQUESTED") return "COLLECT";
  return "PAYOUT";
}

/** 직전 조회와 이번 조회의 항목별 누적을 비교해 늘어난 항목만 돌려줍니다. 처음 보는 항목은 0에서 늘어난 것으로 봅니다. */
function diff(previous, metrics) {
  return metrics
    .map((metric) => {
      const before = previous[metric.key] ?? { count: 0, amount: 0 };
      return {
        key: metric.key,
        group: metric.group,
        label: metric.label,
        delta: metric.count - before.count,
        amountDelta:
          metric.amount == null ? null : Number(metric.amount) - before.amount,
      };
    })
    .filter((line) => line.delta > 0 || (line.amountDelta ?? 0) > 0);
}

/** 브라우저에 저장된 기록을 읽습니다. 형식이 깨졌으면 빈 기록으로 시작합니다. */
function loadSaved() {
  try {
    const saved = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? "null",
    );
    if (saved && Array.isArray(saved.batches)) return saved;
  } catch {
    // 저장값이 깨졌으면 새로 시작합니다.
  }
  return { batches: [], totals: {}, previous: null };
}

async function fetchActivity() {
  const response = await apiFetch("/api/analytics/operations/activity", {});
  if (!response.ok) {
    if (response.status === 403)
      throw new Error("정산 담당자만 볼 수 있습니다.");
    throw new Error("처리 현황을 불러오지 못했습니다.");
  }
  return response.json();
}

export default function ActivityLog({ activeStep, date }) {
  const saved = useRef(loadSaved());
  const previous = useRef(saved.current.previous);
  const active = useRef(activeStep);
  const selectedDate = useRef(date);
  selectedDate.current = date;
  const queue = useRef(Promise.resolve());
  const [batches, setBatches] = useState(saved.current.batches);
  const [tab, setTab] = useState("ALL");
  const [paused, setPaused] = useState(false);
  const [checkedAt, setCheckedAt] = useState(null);
  const [error, setError] = useState("");
  const [blinking, setBlinking] = useState(() => new Set());

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ batches, previous: previous.current }),
    );
  }, [batches, checkedAt]);

  /**
   * 담당자: 최종관
   * 날짜: 2026-12-07
   * 기능: 처리 현황을 한 번 조회해 늘어난 항목을 실행 중인 날짜·단계(없으면 항목 종류로 고른 단계) 묶음으로 만듭니다.
   *       조회는 한 줄로 세워 차례로 돌려, 겹친 조회가 같은 변화를 두 번 기록하지 않게 합니다.
   */
  function poll(tag) {
    queue.current = queue.current.then(async () => {
      try {
        const result = await fetchActivity();
        const at = result.observedAt ?? new Date().toISOString();
        const current = Object.fromEntries(
          result.metrics.map((m) => [
            m.key,
            { count: m.count, amount: Number(m.amount ?? 0) },
          ]),
        );
        if (previous.current) {
          const changed = diff(previous.current, result.metrics);
          if (changed.length) addBatches(changed, at, tag);
        }
        previous.current = current;
        setCheckedAt(at);
        setError("");
      } catch (cause) {
        setError(cause.message);
      }
    });
    return queue.current;
  }

  function addBatches(changed, at, tag) {
    const groups = new Map();
    for (const line of changed) {
      const step = tag?.step ?? guessStep(line);
      const id = `${at}-${step}`;
      if (!groups.has(id))
        groups.set(id, {
          id,
          at,
          step,
          // 버튼 밖에서 생긴 변화는 그때 화면에서 보고 있던 날짜의 기록으로 둡니다.
          date: tag?.date ?? selectedDate.current ?? null,
          guessed: !tag,
          lines: [],
        });
      groups.get(id).lines.push(line);
    }
    setBatches((old) => [...groups.values(), ...old].slice(0, MAX_BATCHES));
    // 방금 들어온 줄만 잠깐 깜빡이게 하고, 저장된 기록을 다시 그릴 때는 깜빡이지 않습니다.
    const ids = [...groups.keys()];
    setBlinking((old) => new Set([...old, ...ids]));
    window.setTimeout(
      () =>
        setBlinking(
          (old) => new Set([...old].filter((id) => !ids.includes(id))),
        ),
      BLINK_MS,
    );
  }

  // 단계가 시작되면 그 전 변화를 먼저 정리하고, 끝나면 바로 한 번 더 조회해 그 단계 기록으로 마감합니다.
  useEffect(() => {
    const ended = active.current;
    if (activeStep && !ended) poll(null);
    if (!activeStep && ended) poll(ended);
    active.current = activeStep;
  }, [activeStep]);

  useEffect(() => {
    if (paused) return undefined;
    const tick = () => {
      if (document.visibilityState !== "hidden") poll(active.current);
    };
    tick();
    const timer = window.setInterval(tick, INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused]);

  /** 고른 날짜의 기록만 지웁니다. 다른 날짜 기록은 남깁니다. */
  function clear() {
    setBatches((old) => old.filter((batch) => batch.date !== date));
  }

  /** 고른 날짜에 생긴 기록만 보여 주고, 탭 숫자와 합계 칸도 그 날짜 기준으로 셉니다. */
  const ofDate = batches.filter((batch) => batch.date === date);
  const inTab = (batch, key) => key === "ALL" || batch.step === key;
  const totals = Object.fromEntries(
    TOTALS.map((total) => {
      const lines = ofDate
        .flatMap((batch) => batch.lines)
        .filter((line) => total.prefixes.some((p) => line.key.startsWith(p)));
      return [
        total.label,
        {
          count: lines.reduce((n, line) => n + line.delta, 0),
          amount: lines.reduce((n, line) => n + (line.amountDelta ?? 0), 0),
        },
      ];
    }),
  );
  const lineCount = (key) =>
    ofDate.filter((b) => inTab(b, key)).reduce((n, b) => n + b.lines.length, 0);
  const rows = ofDate
    .filter((batch) => inTab(batch, tab))
    .flatMap((batch) =>
      batch.lines.map((line) => ({
        ...line,
        batch,
        id: `${batch.id}-${line.key}`,
      })),
    );

  return (
    <Panel
      className="activity-panel"
      title={date ? `${dayLabel(date)} 실시간 처리 로그` : "실시간 처리 로그"}
      action={
        <div className="activity-actions">
          <span
            className={`activity-live ${paused ? "paused" : activeStep ? "busy" : ""}`}
          >
            <i aria-hidden="true" />
            {paused
              ? "일시정지"
              : activeStep
                ? `${dayLabel(activeStep.date)} ${STEP_LABEL[activeStep.step] ?? ""} 처리 중`
                : `5초마다 확인${checkedAt ? ` · 마지막 ${clock(checkedAt)}` : ""}`}
          </span>
          <Button variant="ghost" onClick={() => setPaused(!paused)}>
            {paused ? "다시 보기" : "일시정지"}
          </Button>
          <Button variant="ghost" onClick={clear} disabled={!ofDate.length}>
            지우기
          </Button>
        </div>
      }
    >
      <div className="activity-tabs" role="tablist" aria-label="단계별 로그">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`activity-tab ${tab === item.key ? "active" : ""}`}
            onClick={() => setTab(item.key)}
          >
            {item.label}
            <span className="activity-tab-count">{lineCount(item.key)}</span>
          </button>
        ))}
      </div>

      <div className="activity-totals">
        {TOTALS.map((total) => {
          const value = totals[total.label] ?? { count: 0, amount: 0 };
          return (
            <div key={total.label}>
              <span>{total.label}</span>
              <b>{won(value.amount)}</b>
              <small>
                {value.count.toLocaleString("ko-KR")}건 · {dayLabel(date)} 기록
                합계
              </small>
            </div>
          );
        })}
      </div>
      {error && (
        <p className="notice orange">
          <b>확인 필요</b>
          <span>{error}</span>
        </p>
      )}

      <ol className="activity-log" aria-live="polite">
        {rows.map((row) => (
          <li
            key={row.id}
            className={blinking.has(row.batch.id) ? "blink" : ""}
          >
            <time>{clock(row.batch.at)}</time>
            <span className="activity-step">
              {row.batch.date ? `${dayLabel(row.batch.date)} ` : ""}
              {STEP_LABEL[row.batch.step] ?? row.batch.step}
              {row.batch.guessed ? " · 버튼 밖" : ""}
            </span>
            <span className={`activity-group ${GROUP_TONE[row.group] ?? ""}`}>
              {row.group}
            </span>
            <span className="activity-text">{row.label}</span>
            <span className="activity-count">
              +{row.delta.toLocaleString("ko-KR")}건
            </span>
            <span className="activity-amount">
              {row.amountDelta ? won(row.amountDelta) : ""}
            </span>
          </li>
        ))}
        {!rows.length && (
          <li className="activity-empty">
            {!checkedAt
              ? "처리 현황을 불러오는 중…"
              : tab === "ALL"
                ? `${dayLabel(date)}에 생긴 기록이 아직 없습니다. 이 날짜의 단계를 실행하면 들어오고 나가는 내용이 5초마다 여기에 쌓입니다.`
                : `${dayLabel(date)} ${TABS.find((t) => t.key === tab)?.label} 단계에서 생긴 기록이 아직 없습니다.`}
          </li>
        )}
      </ol>
    </Panel>
  );
}
