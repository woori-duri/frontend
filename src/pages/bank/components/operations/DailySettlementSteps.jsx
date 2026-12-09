/** 담당자: 김다윤 / 날짜: 2026-12-09 / 기능: 테스트 안내를 박스 우측 상단에 분리하고 실행 가능한 정산 버튼을 점멸로 강조합니다. */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 기준 날짜와 시작 준비 완료 상태를 두 줄로 구분합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 단계 번호와 이름을 한 줄로 표시하고 각 단계의 중복 설명을 한 문장으로 통합합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 테스트 정산 실행을 표시하고 단계별 처리 설명을 한 문장으로 간략히 안내합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 시뮬레이션 실행 날짜와 단계별 처리 결과의 시각적 우선순위를 표시합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 정산 시연의 핵심 기능, 단계별 아이콘과 실제 실행 상태를 표시합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 단계 번호와 진행 표시를 하나의 행에 배치해 정산 시연 흐름을 표시합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 정산 모의 시연의 날짜, 실행 버튼과 순서가 있는 단계 카드를 표시합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-06
 * 기능: 기존 화면의 API 요청에 공통 서버 주소와 인증 쿠키 전달 설정을 적용합니다.
 */
import { apiFetch } from "@/utils/api.js";
/**
 * 담당자: 최종관
 * 날짜: 2026-12-08
 * 기능: 정산 모의 시연 화면에서 기준 날짜를 한 번 정한 뒤(그 전 거래분은 시작 준비로 처리), "12월 2일 정산 실행 (12/1 거래분)"처럼 정산일과 거래분을 밝힌 버튼을 누를 때마다 다음 거래일의 PG 마감 → 대외계 수집 → 정산 → 지급(환불 처리 포함) 4단계를 3초 간격으로 이어서 실행하며 진행 중인 단계에 불·로딩 표시를, 다음 단계에 깜빡임을 보여 주고, 5초마다 진행 상태를 확인해 다른 담당자가 실행 중이면 정산 실행 버튼을 잠그며, 보여 주는 날짜·처리한 날짜 목록과 단계 완료를 화면 아래쪽 정산 현황에 알립니다.
 *       이미 끝난 단계는 DB에 남은 입금·정산 기록으로 결과를 다시 보여 줍니다. 기준 날짜 기본값은 11/30이고, 시작 준비만 끝난 상태에서는 아래쪽 조회 날짜에 실행한 날짜를 넣지 않습니다.
 */
import { useEffect, useRef, useState } from "react";
import Button from "../../../../components/ui/Button.jsx";
import Icon from "../../../../components/ui/Icon.jsx";
import Panel from "../../../../components/ui/Panel.jsx";
import { money } from "../../../../utils/format.js";
import { addDays, dayLabel, prepLabel, runDay, settleLabel, shortDay } from "./settleDay.js";

const STEPS = [
  {
    key: "PG_CLOSE",
    no: "01",
    icon: "credit-card",
    label: "PG 마감",
    path: "pg-close",
    detail: "결제를 마감하고 정산 재원을 입금합니다.",
  },
  {
    key: "COLLECT",
    no: "02",
    icon: "database",
    label: "대외계 수집",
    path: "external-collect",
    detail: "주문·결제·입금 자료의 서명을 검증해 저장합니다.",
  },
  {
    key: "SETTLE",
    no: "03",
    icon: "calculator",
    label: "정산",
    path: "settle",
    detail: "지급액을 계산해 승인하고 조건 미충족 건은 보류합니다.",
  },
  {
    key: "PAYOUT",
    no: "04",
    icon: "wallet",
    label: "지급",
    path: "payout",
    detail: "지급일에 송금하고 취소 건은 환불합니다.",
  },
];

const won = (amount) => money(Math.round(Number(amount ?? 0)));

/** 단계 응답을 화면에 보여 줄 한 줄 요약으로 바꿉니다. */
function summarize(step, r) {
  if (step === "PG_CLOSE")
    return `배치 ${r.batches} 건 · 결제 ${r.payments} 건 · ${won(r.amount)}${r.insufficient ? ` · 잔액 부족 ${r.insufficient} 건` : ""}`;
  if (step === "COLLECT") {
    const failed = (r.steps ?? []).filter((s) => s.status !== "OK");
    const count = (r.steps ?? []).reduce((sum, s) => sum + (s.count ?? 0), 0);
    return failed.length
      ? `수집 실패: ${failed.map((s) => s.step).join(", ")}`
      : `수집 ${count} 건 완료`;
  }
  if (step === "SETTLE")
    return `신규 ${r.items} 건 · 계산 ${r.calculated} 건 · 승인 ${r.approved} 건${r.held ? ` · 보류 ${r.held} 건` : ""}`;
  const refund = r.refundsCompleted
    ? ` · 고객 환불 ${r.refundsCompleted} 건 ${won(r.refundAmount)}`
    : "";
  return `송금 ${r.payouts} 건 · ${won(r.amount)}${r.blocked ? ` · 지급 막힘 ${r.blocked} 건` : ""}${refund}`;
}

/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 이 화면에서 누르지 않은(이미 끝난) 단계의 결과를 그날 PG 입금 기록과 정산 요청 목록으로 요약합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: ④ 지급 요약은 정산 요청 합계(과거 밀린 건 포함) 대신 그날 지급 실행 구간에 실제로 끝난 지급·환불만 보여 줍니다.
 */
function pastSummary(step, deposits, requests, day) {
  const sum = (key) => requests.reduce((total, row) => total + Number(row[key] ?? 0), 0);
  if ((step === "PG_CLOSE" || step === "COLLECT") && deposits?.deposits)
    return step === "PG_CLOSE"
      ? `PG 입금 배치 ${deposits.deposits} 건 · ${won(deposits.amount)}`
      : `PG 입금 ${deposits.deposits} 건 · ${won(deposits.amount)} 은행 반영`;
  if (step === "SETTLE" && requests.length)
    return `정산 요청 ${requests.length} 건 · 판매자 항목 ${sum("itemCount")} 건 · 승인 ${sum("approvedCount")} 건${sum("heldCount") ? ` · 보류 ${sum("heldCount")} 건` : ""}`;
  if (step === "PAYOUT" && day)
    return `이날 판매자 지급 ${day.paidCount} 건 · ${won(day.paidAmount)}${day.refundCount ? ` · 고객 환불 ${day.refundCount} 건 ${won(day.refundAmount)}` : ""}`;
  return null;
}

async function callApi(path, body) {
  const response = await apiFetch(`/api/demo/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 403) throw new Error("정산 담당자만 실행할 수 있습니다.");
    throw new Error(result.message || "처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
  }
  return result;
}

const PAUSE_MS = 3000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default function DailySettlementSteps({
  onDateChange,
  onDaysChange,
  onStartedChange,
  onDoneCountChange,
  onStepDone,
  onRunningChange,
  requests = [],
}) {
  const [progress, setProgress] = useState(null);
  // 화면에 보여 주는 날짜. 하루를 다 끝내면 다음 정산 실행을 누를 때까지 그날 결과를 그대로 보여 줍니다.
  const [view, setView] = useState(null);
  const [startDate, setStartDate] = useState("2026-11-30");
  const [running, setRunning] = useState(null);
  // 단계가 끝나고 다음 단계로 넘어가기 전 3초 동안 깜빡이는 단계.
  const [blink, setBlink] = useState(null);
  const [busy, setBusy] = useState(false);
  const [runHighlight, setRunHighlight] = useState(false);
  const [results, setResults] = useState({});
  const [error, setError] = useState("");
  const [failedStep, setFailedStep] = useState(null);
  const [deposits, setDeposits] = useState(null);
  const [day, setDay] = useState(null);
  const doneCount = useRef(null);
  const viewRef = useRef(null);
  const busyRef = useRef(false);
  const alive = useRef(true);
  viewRef.current = view;
  busyRef.current = busy;
  // 개발 모드(StrictMode)는 화면을 붙였다 떼었다 다시 붙이므로, 붙을 때마다 다시 켜 둬야 이어서 진행이 멈추지 않습니다.
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  /** 하루가 다 끝났으면 그날을, 아니면 다음에 처리할 날짜를 보여 줄 날짜로 고릅니다. */
  function viewDate(now) {
    // 시작 준비는 정산 실행이 아니므로 보여 줄 날짜를 고를 때 빼고 봅니다.
    const last = now.completed?.filter((c) => c.step !== "START").at(-1);
    return now.nextStep === "PG_CLOSE" && last ? last.date : now.nextDate;
  }

  async function load() {
    try {
      const now = await callApi("progress");
      setProgress(now);
      setView((current) => current ?? (now.startDate ? viewDate(now) : null));
      return now;
    } catch (cause) {
      setError(cause.message);
      return null;
    }
  }
  useEffect(() => {
    load();
  }, []);

  /**
   * 담당자: 최종관
   * 날짜: 2026-12-07
   * 기능: 5초마다 진행 상태를 확인합니다. 다른 담당자가 단계를 끝내거나 다른 날짜를 처리하기 시작하면 새로고침 없이 그 날짜와 결과를 보여 줍니다.
   */
  useEffect(() => {
    const timer = setInterval(async () => {
      if (document.hidden || busyRef.current) return;
      const now = await load();
      const count = now?.completed?.length;
      if (count === undefined) return;
      if (now.running && now.running.step !== "START") setView(now.running.date);
      if (doneCount.current !== null && count !== doneCount.current) {
        if (!now.running) setView(viewDate(now));
        loadDeposits(viewRef.current);
        loadDay(viewRef.current);
        onStepDone?.();
      }
      doneCount.current = count;
    }, 5000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (progress) doneCount.current = progress.completed.length;
  }, [progress?.completed?.length]);

  // 내 화면에서 진행하는 중이 아닌데 서버가 실행 중이라고 알려 준 작업. 다른 담당자(또는 다른 탭)가 누른 것입니다.
  const other = busy ? null : (progress?.running ?? null);
  /** 담당자: 김다윤 / 날짜: 2026-12-09 / 기능: 실행 가능한 정산 버튼의 배경 상태를 정확히 1초마다 전환합니다. */
  useEffect(() => {
    if (busy || other) {
      setRunHighlight(false);
      return;
    }
    const timer = window.setInterval(() => setRunHighlight((value) => !value), 1000);
    return () => window.clearInterval(timer);
  }, [busy, other]);
  // 아래쪽에서 고를 수 있게 실제로 정산을 실행한(또는 실행 중인) 거래일 목록을 알립니다. 시작 준비는 넣지 않습니다.
  const dayList = [
    ...new Set([
      ...(progress?.completed ?? []).filter((c) => c.step !== "START").map((c) => c.date),
      ...(busy && view ? [view] : []),
    ]),
  ].sort();
  useEffect(() => {
    onDaysChange?.(dayList);
  }, [dayList.join()]);
  // 최종관 2026-12-07: 서버 기준으로 시작 준비를 했는지(또는 하는 중인지) 알립니다. 아래 로그가 예전 기록을 지울지 정할 때 씁니다.
  const started = progress
    ? Boolean(progress.startDate) || progress.running?.step === "START" || busy
    : null;
  useEffect(() => {
    onStartedChange?.(started);
  }, [started]);
  // 최종관 2026-12-08: 서버에서 끝난 단계 수를 알립니다. 아래 로그가 데이터 초기화를 알아챌 때 씁니다.
  const serverDone = progress ? (progress.completed?.length ?? 0) : null;
  useEffect(() => {
    onDoneCountChange?.(serverDone);
  }, [serverDone]);
  // 아직 실행하지 않은 날짜는 아래쪽에 보내지 않습니다(실행 전 상태로 보입니다).
  useEffect(() => {
    onDateChange?.(view && dayList.includes(view) ? view : (dayList.at(-1) ?? null));
  }, [view, dayList.join()]);
  // 단계가 도는 동안 아래 문제 유형별 현황과 실시간 처리 로그가 어느 날짜·단계 기록인지 알 수 있게 실행 중인 단계를 알립니다.
  const activeKey = running
    ? `${running}|${running === "START" ? startDate : view}`
    : other
      ? `${other.step}|${other.date}`
      : null;
  useEffect(() => {
    if (running)
      onRunningChange?.({
        step: running,
        date: running === "START" ? startDate : view,
      });
    else if (other) onRunningChange?.({ step: other.step, date: other.date });
    else onRunningChange?.(null);
  }, [activeKey]);
  async function loadDeposits(date = view) {
    if (!date) return;
    try {
      setDeposits(await callApi(`deposits?date=${date}`));
    } catch {
      setDeposits(null);
    }
  }
  /** 보여 주는 날짜의 ④ 지급 구간에 끝난 지급·환불 합계. 아직 지급 전이면 비웁니다. */
  async function loadDay(date = view) {
    if (!date) return;
    try {
      const window = await callApi(`payout-window?date=${date}`);
      if (!window.from) return setDay(null);
      const response = await apiFetch(
        `/api/settlements/operations/issues/processed?from=${window.from}&to=${window.to}`,
        {},
      );
      setDay(response.ok ? await response.json() : null);
    } catch {
      setDay(null);
    }
  }
  useEffect(() => {
    setDeposits(null);
    setDay(null);
    loadDeposits(view);
    loadDay(view);
  }, [view]);

  const isDone = (date, step) =>
    (progress?.completed ?? []).some((c) => c.date === date && c.step === step);

  /**
   * 담당자: 최종관
   * 날짜: 2026-12-07
   * 기능: 기준 날짜를 한 번 정하고, 그 전날까지의 자료를 서버가 미리 마감·수집하게 합니다.
   */
  async function start() {
    setError("");
    setRunning("START");
    try {
      const now = await callApi("start", { date: startDate });
      setProgress(now);
      setView(now.nextDate);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setRunning(null);
    }
  }

  /**
   * 담당자: 최종관
   * 날짜: 2026-12-07
   * 기능: 다음 처리 날짜의 남은 단계를 PG 마감 → 대외계 수집 → 정산 → 지급 순서로 이어서 실행합니다.
   *       한 단계가 끝나면 다음 단계를 3초 동안 깜빡여 넘어가는 것을 보여 주고, 하루 4단계를 마치면 멈춥니다.
   *       수집은 그날 하루치를 다음 날 00:00 기준으로 가져오며, 실패하면 그 단계에서 멈추고 정산 실행을 다시 눌러 이어 갈 수 있습니다.
   */
  /**
   * 담당자: 최윤하
   * 날짜: 2026-12-08
   * 기능: 기존 순차 실행에서 오류가 발생한 날짜와 단계를 화면 상태로 표시합니다.
   */
  async function resume() {
    const date = progress.nextDate;
    const first = STEPS.findIndex((s) => s.key === progress.nextStep);
    setFailedStep(null);
    setError("");
    setView(date);
    setBusy(true);
    try {
      for (let i = first; i < STEPS.length; i++) {
        const step = STEPS[i];
        if (i > first) {
          setBlink(step.key);
          await sleep(PAUSE_MS);
          setBlink(null);
          if (!alive.current) return;
        }
        setRunning(step.key);
        try {
          const body = step.key === "COLLECT" ? { asOf: `${addDays(date, 1)}T00:00:00` } : { date };
          const result = await callApi(step.path, body);
          if (step.key === "COLLECT" && result.steps?.some((item) => item.status !== "OK")) {
            setFailedStep({ date, key: step.key });
          }
          setResults((prev) => ({
            ...prev,
            [`${date}|${step.key}`]: summarize(step.key, result),
          }));
          await load();
          loadDeposits(date);
          loadDay(date);
          onStepDone?.();
        } catch (cause) {
          setFailedStep((current) => current ?? { date, key: step.key });
          setError(cause.message);
          await load();
          return;
        } finally {
          setRunning(null);
        }
      }
    } finally {
      setBlink(null);
      setBusy(false);
    }
  }

  const TITLE = (
    <>
      <span className="demo-workflow-icon">
        <Icon name="workflow" size={24} />
      </span>
      <span className="demo-heading-copy">
        <span className="demo-heading-title">정산 프로세스 실행</span>
        <span className="demo-description">
          날짜별 정산 흐름을 4단계로 실행하고 처리 결과를 확인합니다.
        </span>
      </span>
    </>
  );
  if (!progress)
    return (
      <Panel title={TITLE} className="demo-panel">
        {error ? <p className="notice orange">{error}</p> : <p className="muted">불러오는 중…</p>}
      </Panel>
    );

  if (!progress.enabled)
    return (
      <Panel title={TITLE} className="demo-panel">
        <p className="notice orange">
          자동 마감·수집이 켜져 있어 날짜별 정산을 진행할 수 없습니다. 서버 설정을 확인해 주세요.
        </p>
      </Panel>
    );

  if (!progress.startDate)
    return (
      <Panel title={TITLE} className="demo-panel">
        <div className="daily-start">
          <span>기준 날짜</span>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          <Button onClick={start} disabled={running !== null || other !== null || !startDate}>
            {running === "START" || other
              ? "준비 중…"
              : `기준 날짜 정하기 (${prepLabel(startDate || "")})`}
          </Button>
          {(running === "START" || other) && <span className="demo-spinner" />}
        </div>
        {other && <OtherRunning other={other} />}
        <p className="notice blue">
          <b>안내</b>
          <span>
            기준 날짜 이전 거래분({shortDay(startDate)} 이전)의 결제·입금 자료를 먼저 모두 마감하고
            수집합니다. 기준 날짜는 한 번만 정할 수 있고, 그 뒤로는 정산 실행을 누를 때마다 전날
            거래분을 하루씩 정산합니다(예: {settleLabel(startDate)}).
          </span>
        </p>
        {error && <p className="notice orange">{error}</p>}
      </Panel>
    );

  const shown = view ?? progress.nextDate;
  const dayDone = STEPS.every((s) => isDone(shown, s.key));
  const canResume = !busy && other === null;
  const stepState = (step) => {
    if (running === step.key) return "active";
    if (other && other.step === step.key && other.date === shown) return "active";
    if (blink === step.key) return "blink";
    if (isDone(shown, step.key)) return "done";
    if (failedStep?.date === shown && failedStep.key === step.key) return "failed";
    return "";
  };

  return (
    <Panel
      title={TITLE}
      className="demo-panel"
      action={
        <span className="muted">
          <span>기준 날짜 {dayLabel(progress.startDate)}</span>
          <span>{prepLabel(progress.startDate)} 완료</span>
        </span>
      }
    >
      <div className="demo-bar" data-run-highlight={runHighlight ? "on" : "off"}>
        <div>
          <small>
            {dayDone && shown !== progress.nextDate ? "최근 실행 정산일" : "현재 정산일"}
          </small>
          <b>{runDay(shown)}</b>
          <em className="demo-trade-day">{shortDay(shown)} 거래분</em>
          <span className={`demo-day-state ${busy || other ? "active" : dayDone ? "done" : ""}`}>
            {busy || other
              ? "처리 중"
              : dayDone
                ? "완료"
                : shown === progress.nextDate && progress.nextStep !== "PG_CLOSE"
                  ? `${STEPS.find((s) => s.key === progress.nextStep)?.label}부터 이어서 진행`
                  : "대기"}
          </span>
        </div>
        <Button onClick={resume} disabled={!canResume}>
          <Icon name="play" size={16} />
          {busy || other
            ? "처리 중…"
            : `${runDay(progress.nextDate)} 정산 실행 (${shortDay(progress.nextDate)} 거래분)`}
        </Button>
      </div>

      <ol className="daily-steps">
        {STEPS.map((step) => {
          const state = stepState(step);
          const summary =
            results[`${shown}|${step.key}`] ??
            (isDone(shown, step.key) ? pastSummary(step.key, deposits, requests, day) : null);
          return (
            <li key={step.key} className={`daily-step ${state}`}>
              <div className="demo-step-marker">
                <span className="demo-step-icon">
                  <Icon name={step.icon} size={24} />
                </span>
                {state === "active" && <span className="demo-spinner" aria-label="처리 중" />}
              </div>
              <div className="demo-step-heading">
                <span className="demo-step-number">STEP {step.no}</span>
                <span aria-hidden="true">-</span>
                <b>{step.label}</b>
              </div>
              <div className="demo-step-description">
                <em className="daily-step-detail">{step.detail}</em>
              </div>
              <div className="demo-step-result">{summary}</div>
              <span className={`daily-step-state ${state}`}>
                {state === "done" && <Icon name="check" size={14} />}
                {state === "failed" && <Icon name="alert" size={14} />}
                {{ active: "처리 중", blink: "다음 단계", done: "완료", failed: "실패" }[state] ??
                  "대기"}
              </span>
            </li>
          );
        })}
      </ol>

      {other && <OtherRunning other={other} />}
      {error && (
        <p className="notice orange">
          <b>확인 필요</b>
          <span>{error} 정산 실행을 다시 누르면 멈춘 단계부터 이어서 진행합니다.</span>
        </p>
      )}
    </Panel>
  );
}

/**
 * 담당자: 최종관
 * 날짜: 2026-12-07
 * 기능: 다른 담당자가 실행 중인 날짜·단계와 시작 시각을 알려 주고, 끝나면 자동으로 다음 단계가 열린다고 안내합니다.
 */
function OtherRunning({ other }) {
  const label =
    other.step === "START"
      ? prepLabel(other.date)
      : `${settleLabel(other.date)} ${STEPS.find((s) => s.key === other.step)?.label ?? other.step}`;
  const since = new Date(other.startedAt).toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  return (
    <p className="notice blue">
      <b>처리 중</b>
      <span>
        다른 담당자가 {label}을 실행 중입니다({since} 시작). 끝나면 이 화면도 자동으로 다음 단계로
        넘어갑니다.
      </span>
    </p>
  );
}
