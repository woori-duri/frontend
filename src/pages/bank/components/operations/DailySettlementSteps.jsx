/**
 * 담당자: 김다윤
 * 날짜: 2026-12-06
 * 기능: 기존 화면의 API 요청에 공통 서버 주소와 인증 쿠키 전달 설정을 적용합니다.
 */
import { apiFetch } from "@/utils/api.js";
/**
 * 담당자: 최종관
 * 날짜: 2026-12-07
 * 기능: 정산 운영 화면에서 날짜를 고르고 PG 마감 → 대외계 수집 → 정산 → 지급(환불 처리 포함) 4단계를 실행 중인 날짜·단계와 함께 순서대로 실행하며 진행 상황과 단계별 결과를 보여 주고, 고른 날짜와 단계 완료를 화면 아래쪽 정산 현황에 알립니다.
 *       이미 끝난 단계는 DB에 남은 입금·정산 기록으로 결과를 다시 보여 줍니다.
 */
import { useEffect, useState } from "react";
import Button from "../../../../components/ui/Button.jsx";
import Panel from "../../../../components/ui/Panel.jsx";
import { money } from "../../../../utils/format.js";

const STEPS = [
  {
    key: "PG_CLOSE",
    no: "①",
    label: "PG 마감",
    desc: "PG사 결제 마감·입금 배치 생성",
    path: "pg-close",
  },
  {
    key: "COLLECT",
    no: "②",
    label: "대외계 수집",
    desc: "주문·결제·입금 자료를 은행으로 수집",
    path: "external-collect",
  },
  {
    key: "SETTLE",
    no: "③",
    label: "정산",
    desc: "정산 금액 계산과 자동 승인",
    path: "settle",
  },
  {
    key: "PAYOUT",
    no: "④",
    label: "지급",
    desc: "지급 예정일이 된 건 송금 · 환불 처리",
    path: "payout",
  },
];
const DAYS_SHOWN = 8;

/** "2026-12-01"에 n일을 더한 날짜 문자열을 돌려줍니다(시간대 영향 없이 계산). */
function addDays(date, n) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
const dayLabel = (date) =>
  `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일`;
const won = (amount) => money(Math.round(Number(amount ?? 0)));

/** 단계 응답을 화면에 보여 줄 한 줄 요약으로 바꿉니다. */
function summarize(step, r) {
  if (step === "PG_CLOSE")
    return `배치 ${r.batches}건 · 결제 ${r.payments}건 · ${won(r.amount)}${r.insufficient ? ` · 잔액 부족 ${r.insufficient}건` : ""}`;
  if (step === "COLLECT") {
    const failed = (r.steps ?? []).filter((s) => s.status !== "OK");
    const count = (r.steps ?? []).reduce((sum, s) => sum + (s.count ?? 0), 0);
    return failed.length
      ? `수집 실패: ${failed.map((s) => s.step).join(", ")}`
      : `수집 ${count}건 완료`;
  }
  if (step === "SETTLE")
    return `신규 ${r.items}건 · 계산 ${r.calculated}건 · 승인 ${r.approved}건${r.held ? ` · 보류 ${r.held}건` : ""}`;
  const refund = r.refundsCompleted
    ? ` · 고객 환불 ${r.refundsCompleted}건 ${won(r.refundAmount)}`
    : "";
  return `송금 ${r.payouts}건 · ${won(r.amount)}${r.blocked ? ` · 지급 막힘 ${r.blocked}건` : ""}${refund}`;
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
  const sum = (key) =>
    requests.reduce((total, row) => total + Number(row[key] ?? 0), 0);
  if ((step === "PG_CLOSE" || step === "COLLECT") && deposits?.deposits)
    return step === "PG_CLOSE"
      ? `PG 입금 배치 ${deposits.deposits}건 · ${won(deposits.amount)}`
      : `PG 입금 ${deposits.deposits}건 · ${won(deposits.amount)} 은행 반영`;
  if (step === "SETTLE" && requests.length)
    return `정산 요청 ${requests.length}건 · 판매자 항목 ${sum("itemCount")}건 · 승인 ${sum("approvedCount")}건${sum("heldCount") ? ` · 보류 ${sum("heldCount")}건` : ""}`;
  if (step === "PAYOUT" && day)
    return `이날 판매자 지급 ${day.paidCount}건 · ${won(day.paidAmount)}${day.refundCount ? ` · 고객 환불 ${day.refundCount}건 ${won(day.refundAmount)}` : ""}`;
  return null;
}

async function callApi(path, body) {
  const response = await apiFetch(`/api/demo/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 403)
      throw new Error("정산 담당자만 실행할 수 있습니다.");
    throw new Error(
      result.message ||
        "처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
    );
  }
  return result;
}

export default function DailySettlementSteps({
  onDateChange,
  onStepDone,
  onRunningChange,
  requests = [],
}) {
  const [progress, setProgress] = useState(null);
  const [selected, setSelected] = useState(null);
  const [startDate, setStartDate] = useState("2026-12-01");
  const [running, setRunning] = useState(null);
  const [results, setResults] = useState({});
  const [error, setError] = useState("");
  const [deposits, setDeposits] = useState(null);
  const [day, setDay] = useState(null);

  async function load() {
    try {
      const now = await callApi("progress");
      setProgress(now);
      setSelected((current) => current ?? now.nextDate);
    } catch (cause) {
      setError(cause.message);
    }
  }
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    if (selected) onDateChange?.(selected);
  }, [selected]);
  // 단계가 도는 동안 아래 문제 유형별 현황이 실시간으로 숫자를 갱신하고,
  // 실시간 처리 로그가 어느 날짜·단계에서 생긴 기록인지 표시하도록 실행 중인 단계를 알립니다(담당자: 최종관, 2026-12-07).
  useEffect(() => {
    onRunningChange?.(
      running
        ? { step: running, date: running === "START" ? startDate : selected }
        : null,
    );
  }, [running]);
  async function loadDeposits(date = selected) {
    if (!date) return;
    try {
      setDeposits(await callApi(`deposits?date=${date}`));
    } catch {
      setDeposits(null);
    }
  }
  /** 고른 날짜의 ④ 지급 구간에 끝난 지급·환불 합계. 아직 지급 전이면 비웁니다. */
  async function loadDay(date = selected) {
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
    loadDeposits(selected);
    loadDay(selected);
  }, [selected]);

  const isDone = (date, step) =>
    (progress?.completed ?? []).some((c) => c.date === date && c.step === step);

  /**
   * 담당자: 최종관
   * 날짜: 2026-12-05
   * 기능: 첫 처리 날짜를 정하고, 그 전날까지의 자료를 서버가 미리 마감·수집하게 합니다.
   */
  async function start() {
    setError("");
    setRunning("START");
    try {
      const now = await callApi("start", { date: startDate });
      setProgress(now);
      setSelected(now.nextDate);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setRunning(null);
    }
  }

  /**
   * 담당자: 최종관
   * 날짜: 2026-12-05
   * 기능: 고른 날짜의 단계를 실행하고 결과 요약을 남긴 뒤 진행 상황을 다시 불러옵니다.
   *       수집은 그날 하루치를 다음 날 00:00 기준으로 가져옵니다.
   */
  async function runStep(step) {
    setError("");
    setRunning(step.key);
    try {
      const body =
        step.key === "COLLECT"
          ? { asOf: `${addDays(selected, 1)}T00:00:00` }
          : { date: selected };
      const result = await callApi(step.path, body);
      setResults((prev) => ({
        ...prev,
        [`${selected}|${step.key}`]: summarize(step.key, result),
      }));
      await load();
      loadDeposits();
      loadDay();
      onStepDone?.();
    } catch (cause) {
      setError(cause.message);
      await load();
    } finally {
      setRunning(null);
    }
  }

  if (!progress)
    return (
      <Panel title="날짜별 정산 처리">
        {error ? (
          <p className="notice orange">{error}</p>
        ) : (
          <p className="muted">불러오는 중…</p>
        )}
      </Panel>
    );

  if (!progress.enabled)
    return (
      <Panel title="날짜별 정산 처리">
        <p className="notice orange">
          자동 마감·수집이 켜져 있어 날짜별 정산을 진행할 수 없습니다. 서버
          설정을 확인해 주세요.
        </p>
      </Panel>
    );

  if (!progress.startDate)
    return (
      <Panel title="날짜별 정산 처리">
        <div className="daily-start">
          <span>처리 시작일</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Button onClick={start} disabled={running !== null || !startDate}>
            {running === "START" ? "준비 중…" : "시작일 정하기"}
          </Button>
        </div>
        <p className="notice blue">
          <b>안내</b>
          <span>
            시작일 전날까지의 결제·입금 자료를 먼저 모두 마감하고 수집합니다.
            시작일은 한 번만 정할 수 있습니다.
          </span>
        </p>
        {error && <p className="notice orange">{error}</p>}
      </Panel>
    );

  const days = Array.from(
    {
      length: Math.max(
        DAYS_SHOWN,
        Math.round(
          (Date.parse(progress.nextDate) - Date.parse(progress.startDate)) /
            864e5,
        ) + 1,
      ),
    },
    (_, i) => addDays(progress.startDate, i),
  );
  const dayState = (date) =>
    STEPS.every((s) => isDone(date, s.key))
      ? "done"
      : date === progress.nextDate
        ? "current"
        : "waiting";
  const canRun = (step) =>
    running === null &&
    selected === progress.nextDate &&
    step.key === progress.nextStep;

  return (
    <Panel
      title="날짜별 정산 처리"
      action={
        <span className="muted">
          다음 처리: {dayLabel(progress.nextDate)}{" "}
          {STEPS.find((s) => s.key === progress.nextStep)?.label}
        </span>
      }
    >
      <div className="daily-dates">
        {days.map((date) => (
          <button
            key={date}
            type="button"
            className={`daily-date ${dayState(date)} ${selected === date ? "selected" : ""}`}
            onClick={() => setSelected(date)}
          >
            <b>{dayLabel(date)}</b>
            <small>
              {
                { done: "완료", current: "진행 중", waiting: "대기" }[
                  dayState(date)
                ]
              }
            </small>
          </button>
        ))}
      </div>

      <div className="daily-steps">
        {STEPS.map((step) => {
          const done = isDone(selected, step.key);
          const summary =
            results[`${selected}|${step.key}`] ??
            (done ? pastSummary(step.key, deposits, requests, day) : null);
          return (
            <div
              key={step.key}
              className={`daily-step ${done ? "done" : canRun(step) ? "current" : ""}`}
            >
              <div>
                <b>
                  {step.no} {step.label}
                </b>
                <small>{step.desc}</small>
                {summary && <p>{summary}</p>}
              </div>
              {done ? (
                <span className="daily-step-done">완료</span>
              ) : (
                <Button onClick={() => runStep(step)} disabled={!canRun(step)}>
                  {running === step.key ? "처리 중…" : "실행"}
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {selected !== progress.nextDate && dayState(selected) === "waiting" && (
        <p className="notice">
          <b>순서</b>
          <span>
            {dayLabel(progress.nextDate)}을 먼저 끝내야 {dayLabel(selected)}{" "}
            단계를 실행할 수 있습니다.
          </span>
        </p>
      )}
      {error && (
        <p className="notice orange">
          <b>확인 필요</b>
          <span>{error}</span>
        </p>
      )}
    </Panel>
  );
}
