/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 통합 탭 UI를 유지하며 완료 단계 수 감소로 초기화를 판별해 환불 상태 변경 시 로그를 보존합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 통합 탭에서는 중복 로그 제목을 생략하고 갱신 상태만 표시합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 처리 로그를 업무 역순과 최신 시각순으로 표시하고 요약 숫자와 단위 사이에 간격을 둡니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 정산 운영의 공통 조회 날짜를 사용할 때 중복 날짜 선택기를 숨깁니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 로그를 수집·입금·정산·지급의 업무 순서로 정렬하고 단계 추정 표시를 제거합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 처리 로그를 고정 헤더가 있는 표로 표시하고 직접 실행과 연결되지 않은 기록은 단계 추정으로 안내합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 로그의 일시정지·지우기 조작을 제거하고 5초 간격 자동 갱신을 유지합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 실시간 처리 로그 제목과 갱신 제어를 업무 도구 영역으로 표시합니다.
 */
import Icon from "../../../../components/ui/Icon.jsx";
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 실시간 처리 로그의 실제 갱신 성공 여부와 제어 상태를 표시합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-08
 * 기능: 정산 운영 화면에서 5초마다 PG 마감·대외계 수집·입금·정산·계좌별 묶음 송금·건별 원장·환불 처리 건수와 금액을 조회해, 늘어난 만큼을 실행한 날짜·단계가 붙은 한 줄 로그로 쌓고
 *       제목 옆 조회 날짜에서 고른 정산일(예: 12월 2일 정산 (12/1 거래분))에 생긴 기록만 전체·PG 마감·대외계 수집·정산·지급 탭으로 골라 보며, 새 줄은 아주 연하게 깜빡여 알리고, 기록은 브라우저에 저장해 다른 화면에 다녀와도 남깁니다.
 */
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/utils/api.js";
import Panel from "../../../../components/ui/Panel.jsx";
import Tabs from "../../../../components/ui/Tabs.jsx";
import { money } from "../../../../utils/format.js";
import DayPicker from "./DayPicker.jsx";
import { prepLabel, runDay, settleLabel, viewLabel } from "./settleDay.js";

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
const GROUP_ORDER = { PG: 0, 수집: 1, 입금: 2, 정산: 3, 지급: 4, 환불: 5 };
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
    label: "입점사·플랫폼 계좌별 묶음 송금",
    prefixes: ["batch:MERCHANT", "batch:PLATFORM"],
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
/** 로그 한 줄이 어느 정산 실행의 어느 단계에서 생겼는지. 시작 준비는 기준 날짜 이전 거래분입니다. */
const stepLabel = (step, date) =>
  step === "START"
    ? prepLabel(date)
    : `${date ? `${runDay(date)} ` : ""}${STEP_LABEL[step] ?? step}`;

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
        amountDelta: metric.amount == null ? null : Number(metric.amount) - before.amount,
      };
    })
    .filter((line) => line.delta > 0 || (line.amountDelta ?? 0) > 0);
}

/** 브라우저에 저장된 기록을 읽습니다. 형식이 깨졌으면 빈 기록으로 시작합니다. */
function loadSaved() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
    if (saved && Array.isArray(saved.batches)) return saved;
  } catch {
    // 저장값이 깨졌으면 새로 시작합니다.
  }
  return { batches: [], totals: {}, previous: null };
}

async function fetchActivity() {
  const response = await apiFetch("/api/analytics/operations/activity", {});
  if (!response.ok) {
    if (response.status === 403) throw new Error("정산 담당자만 볼 수 있습니다.");
    throw new Error("처리 현황을 불러오지 못했습니다.");
  }
  return response.json();
}

export default function ActivityLog({
  activeStep,
  date,
  days,
  started,
  doneCount,
  onDateChange,
  showDatePicker = true,
  hideHeading = false,
}) {
  const saved = useRef(loadSaved());
  const previous = useRef(saved.current.previous);
  // 서버에서 끝난 단계 수. 한 번의 시연 안에서는 줄지 않으므로, 줄었다면 데이터가 초기화된 것입니다.
  const seenDone = useRef(saved.current.doneCount ?? null);
  const active = useRef(activeStep);
  const selectedDate = useRef(date);
  selectedDate.current = date;
  const queue = useRef(Promise.resolve());
  const [batches, setBatches] = useState(saved.current.batches);
  const [tab, setTab] = useState("ALL");
  const [checkedAt, setCheckedAt] = useState(null);
  const [error, setError] = useState("");
  const [blinking, setBlinking] = useState(() => new Set());

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ batches, previous: previous.current, doneCount: seenDone.current }),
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
          result.metrics.map((m) => [m.key, { count: m.count, amount: Number(m.amount ?? 0) }]),
        );
        // 환불 상태별 건수처럼 줄어드는 항목도 있으므로, 건수가 줄었다고 기록을 지우지 않습니다(늘어난 것만 기록).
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
      () => setBlinking((old) => new Set([...old].filter((id) => !ids.includes(id)))),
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
    const tick = () => {
      if (document.visibilityState !== "hidden") poll(active.current);
    };
    tick();
    const timer = window.setInterval(tick, INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, []);

  // 최종관 2026-12-07: 서버가 아직 시작 준비 전이라고 알려 주면, 브라우저에 남은 기록은 모두 예전 데이터의 것이므로 지웁니다.
  useEffect(() => {
    if (started === false) setBatches((old) => (old.length ? [] : old));
  }, [started]);

  // 최종관 2026-12-08: 끝난 단계 수가 전에 본 것보다 줄었으면 데이터가 초기화된 뒤 다시 시작한 것이므로 예전 기록을 지웁니다.
  // (건수가 줄어드는 것으로 판단하면 환불 상태가 바뀔 때도 기록이 지워져서 이 방식으로 바꿨습니다.)
  useEffect(() => {
    if (doneCount == null) return;
    if (seenDone.current != null && doneCount < seenDone.current) setBatches([]);
    seenDone.current = doneCount;
  }, [doneCount]);

  /** 고른 날짜에 생긴 기록만 보여 주고, 탭 숫자와 합계 칸도 그 날짜 기준으로 셉니다. */
  // 아직 실행한 정산이 없으면 시작 준비 기록만 보여 줍니다.
  const ofDate = batches.filter((batch) =>
    date ? batch.date === date : started !== false && batch.step === "START",
  );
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
    )
    .sort(
      (a, b) =>
        (GROUP_ORDER[b.group] ?? 6) - (GROUP_ORDER[a.group] ?? 6) ||
        new Date(b.batch.at).getTime() - new Date(a.batch.at).getTime(),
    );

  const actions = (
    <div className="activity-actions">
      {showDatePicker && <DayPicker value={date} days={days} onChange={onDateChange} />}
      <span className={`activity-live ${error ? "failed" : activeStep ? "busy" : ""}`}>
        <i aria-hidden="true" />
        {activeStep
          ? `${stepLabel(activeStep.step, activeStep.date)} 처리 중`
          : `5초마다 확인${checkedAt ? ` · 마지막 ${clock(checkedAt)}` : ""}`}
        {error && " · 조회 실패"}
      </span>
    </div>
  );

  return (
    <Panel
      className="activity-panel"
      title={
        hideHeading ? null : (
          <span className="operations-section-heading">
            <Icon name="activity" size={20} /> 실시간 처리 로그
          </span>
        )
      }
      action={hideHeading ? null : actions}
    >
      {hideHeading && <div className="activity-inline-status">{actions}</div>}
      <Tabs
        items={TABS.map((item) => [item.key, item.label])}
        value={tab}
        onChange={setTab}
        label="단계별 로그"
        level="secondary"
        renderLabel={({ value, label }) => (
          <>
            {label}
            <span className="activity-tab-count">{lineCount(value)}</span>
          </>
        )}
      />

      <div className="activity-totals">
        {TOTALS.map((total) => {
          const value = totals[total.label] ?? { count: 0, amount: 0 };
          return (
            <div key={total.label}>
              <span>{total.label}</span>
              <b>{won(value.amount)}</b>
              <small>
                {value.count.toLocaleString("ko-KR")}
                {"\u00a0"} 건 · {viewLabel(date)} 기록 합계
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

      <div
        className="activity-log activity-log-scroll"
        role="region"
        aria-label="실시간 처리 로그 목록"
        tabIndex={0}
      >
        <table className="activity-log-table" aria-label="실시간 처리 로그">
          <thead>
            <tr>
              <th scope="col">기록 시각</th>
              <th scope="col">정산일·단계</th>
              <th scope="col">유형</th>
              <th scope="col">처리 내용</th>
              <th scope="col" className="activity-count">
                증가 건수
              </th>
              <th scope="col" className="activity-amount">
                반영 금액
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className={blinking.has(row.batch.id) ? "blink" : ""}>
                <td>
                  <time>{clock(row.batch.at)}</time>
                </td>
                <td className="activity-step">{stepLabel(row.batch.step, row.batch.date)}</td>
                <td>
                  <span className={`activity-group ${GROUP_TONE[row.group] ?? ""}`}>
                    {row.group}
                  </span>
                </td>
                <td className="activity-text">{row.label}</td>
                <td className="activity-count" data-quantity="true">
                  +{row.delta.toLocaleString("ko-KR")}
                  {"\u00a0"} 건
                </td>
                <td className="activity-amount" data-quantity="true">
                  {row.amountDelta ? won(row.amountDelta) : "—"}
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={6} className="activity-empty">
                  {!checkedAt
                    ? "처리 현황을 불러오는 중…"
                    : tab === "ALL"
                      ? !date
                        ? "아직 실행한 정산이 없습니다. 위 정산 프로세스 실행에서 정산을 실행하면 들어오고 나가는 내용이 5초마다 여기에 쌓입니다."
                        : `${settleLabel(date)}에 생긴 기록이 아직 없습니다. 이 날짜의 정산을 실행하면 들어오고 나가는 내용이 5초마다 여기에 쌓입니다.`
                      : `${settleLabel(date)} ${TABS.find((t) => t.key === tab)?.label} 단계에서 생긴 기록이 아직 없습니다.`}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
