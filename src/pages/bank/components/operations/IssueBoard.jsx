/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 처리 결과 목록의 사유 열을 우측 정렬할 수 있도록 구분합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 통합 탭 화면에서는 처리 결과의 중복 제목을 생략합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 처리 결과와 미해결 항목 제목을 명확히 하고 공통 조회 날짜 사용 시 중복 선택기를 숨깁니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 문제 유형별 상세 금액과 서울 시간 기준의 로그 시각을 표시합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 선택한 정산일 결과와 미해결 누적 문제를 외형으로 구분합니다.
 */
import { issueAttention } from "../../../../utils/bankAttention.js";
import Icon from "../../../../components/ui/Icon.jsx";
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 선택한 문제 유형과 송금 내역을 서버 페이지 단위로 표시합니다.
 */
import Pagination, { PageSizeSelect } from "../../../../components/ui/Pagination.jsx";
import useServerPagination from "../../../../hooks/useServerPagination.js";
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-06
 * 기능: 기존 화면의 API 요청에 공통 서버 주소와 인증 쿠키 전달 설정을 적용합니다.
 */
import { apiFetch } from "@/utils/api.js";
/**
 * 담당자: 최종관
 * 날짜: 2026-12-07
 * 기능: 정산 운영 화면에서 제목 옆 조회 날짜로 정산일(예: 12월 2일 정산 (12/1 거래분))을 고르게 하고, 정상 지급·환불 완료·지급일 대기·이용 전·환불 대기·대사 불일치·계좌 오류·응답 단절·일부 지급 실패 등 유형별 실제 건수를 보여 주고, 유형을 누르면 해당 건 목록(환불은 실제 환불 완료 시각 포함)을 보여 줍니다.
 *       정상 지급·환불 완료는 고른 날짜의 ④ 지급 실행 구간에 끝난 건만(일별), 나머지 대기·문제는 지금까지 쌓인 미해결 건(누적)으로 나눠 보여 줍니다.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import DayPicker from "./DayPicker.jsx";
import { settleLabel, viewLabel } from "./settleDay.js";
import Panel from "../../../../components/ui/Panel.jsx";
import { money } from "../../../../utils/format.js";

/** 계정계 송금 상태로 판단하는 유형: 응답 단절(결과 없이 대기 중), 일부 지급 실패(실패). */
const TRANSFER_TYPES = [
  { type: "TRANSFER_PENDING", label: "응답 단절", status: "PENDING" },
  { type: "TRANSFER_FAILED", label: "일부 지급 실패", status: "FAILED" },
];
/** 고른 날짜에 끝난 처리(일별). 목록은 그날 ④ 지급 구간으로 잘라 조회합니다. */
const DAY_TYPES = [
  { type: "PAID", key: "paid", label: "정상 지급" },
  { type: "REFUND_DONE", key: "refund", label: "환불 완료" },
];
/** 미해결 누적 표시 순서: 대기(지급일·이용 전·환불) → 문제. 0 건인 칸은 맨 뒤로 보냅니다. */
const ORDER = [
  "PAYOUT_WAITING",
  "SERVICE_NOT_COMPLETED",
  "REFUND_REQUESTED",
  "TRADE_MISMATCH",
  "ACCOUNT_INVALID",
  "CONTRACT_NOT_FOUND",
  "PARTICIPANT_INACTIVE",
  "TRANSFER_PENDING",
  "TRANSFER_FAILED",
];
/** 지급 예정일이 아직 없는 이유를 유형에 맞게 보여 줍니다. 이용 완료일이 있어야 정산 주기로 날짜가 정해집니다. */
const payoutDatePending = (type) =>
  type === "SERVICE_NOT_COMPLETED"
    ? "이용 완료 후 확정"
    : type === "TRADE_MISMATCH" || type?.startsWith("REFUND_") || type?.startsWith("TRANSFER_")
      ? "-"
      : "정산 계산 후 확정";

const won = (amount) => (amount == null ? "-" : money(Math.round(Number(amount))));
const logTime = (value) =>
  value
    ? new Intl.DateTimeFormat("ko-KR", {
        timeZone: "Asia/Seoul",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(new Date(value))
    : "-";

async function getJson(url, signal) {
  const response = await apiFetch(url, { signal });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 403) throw new Error("정산 담당자만 조회할 수 있습니다.");
    throw new Error(result.message || "문제 유형 정보를 불러오지 못했습니다.");
  }
  return result;
}

/** 송금 목록 한 줄을 문제 목록 한 줄 모양으로 맞춥니다. */
const transferRow = (t) => ({
  reference: `지급 ID ${t.payout_id}`,
  platformName: null,
  merchantName: `계좌 ${t.from_account_id} → ${t.to_account_id}`,
  orderId: null,
  amount: t.amount,
  scheduledPayoutDate: null,
  requestRef: null,
  reason: t.failure_reason || (t.status === "PENDING" ? "은행 결과를 아직 받지 못함" : "송금 실패"),
  checkedAt: t.completed_at || t.requested_at,
});

/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 숫자가 바뀌면 이전 값에서 새 값까지 짧게 올라가거나 내려가는 모습으로 보여 줍니다.
 */
function CountUp({ value, format = (n) => n.toLocaleString("ko-KR") }) {
  const [shown, setShown] = useState(value ?? 0);
  const from = useRef(value ?? 0);
  useEffect(() => {
    if (value == null) return undefined;
    const start = from.current;
    const began = performance.now();
    let frame;
    const step = (now) => {
      const t = Math.min(1, (now - began) / 700);
      const next = Math.round(start + (value - start) * (1 - (1 - t) ** 3));
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(step);
      else from.current = value;
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      from.current = value;
    };
  }, [value]);
  return format(shown);
}

export default function IssueBoard({
  refreshKey,
  date,
  live = false,
  days,
  onDateChange,
  showDatePicker = true,
  hideHeading = false,
}) {
  const [counts, setCounts] = useState([]);
  /** { window: 그날 지급 구간, processed: 그날 지급·환불 합계 } */
  const [day, setDay] = useState(null);
  // 담당자: 최종관 / 날짜: 2026-12-06 / 기능: 대시보드에서 누른 유형이 있으면 그 유형 목록을 바로 엽니다(정상 지급·환불 완료는 그날 칸).
  const [selected, setSelected] = useState(() => {
    const focus = sessionStorage.getItem("operations.focusIssue");
    sessionStorage.removeItem("operations.focusIssue");
    if (!focus) return null;
    return DAY_TYPES.some((t) => t.type === focus) ? `DAY:${focus}` : focus;
  });
  const [error, setError] = useState("");

  /**
   * 담당자: 최종관
   * 날짜: 2026-12-05
   * 기능: 정산계 문제 유형 건수와 계정계 송금 대기·실패 건수를 함께 불러와 정상→대기→문제 순으로 합치고 0 건은 뒤로 보냅니다.
   */
  async function loadCounts() {
    setError("");
    try {
      const [summary, ...transfers] = await Promise.all([
        getJson("/api/settlements/operations/issues"),
        ...TRANSFER_TYPES.map((t) => getJson(`/api/core/transfers?status=${t.status}&size=1`)),
      ]);
      const merged = [
        ...summary.types,
        ...TRANSFER_TYPES.map((t, i) => ({
          type: t.type,
          label: t.label,
          count: transfers[i].total,
        })),
      ];
      const ordered = ORDER.map((type) => merged.find((row) => row.type === type)).filter(Boolean);
      setCounts([...ordered.filter((row) => row.count), ...ordered.filter((row) => !row.count)]);
    } catch (cause) {
      setError(cause.message);
    }
  }

  /**
   * 담당자: 최종관
   * 날짜: 2026-12-06
   * 기능: 고른 날짜의 ④ 지급 실행 구간을 받아 그 구간에 끝난 판매자 지급·고객 환불 건수와 금액을 불러옵니다.
   */
  async function loadDay() {
    if (!date) return setDay(null);
    try {
      const window = await getJson(`/api/demo/payout-window?date=${date}`);
      if (!window.from) return setDay({ window: null, processed: null });
      const processed = await getJson(
        `/api/settlements/operations/issues/processed?from=${window.from}&to=${window.to}`,
      );
      setDay({ window, processed });
    } catch (cause) {
      setDay(null);
      setError(cause.message);
    }
  }

  const daily = selected?.startsWith("DAY:");
  const range = daily && day?.window ? `&from=${day.window.from}&to=${day.window.to}` : "";
  const loadList = useCallback(
    async (page, size, signal) => {
      const type = daily ? selected.slice(4) : selected;
      const transfer = TRANSFER_TYPES.find((item) => item.type === type);
      const query = `page=${page}&size=${size}`;
      const result = transfer
        ? await getJson(`/api/core/transfers?status=${transfer.status}&${query}`, signal)
        : await getJson(`/api/settlements/operations/issues/${type}?${query}${range}`, signal);
      return transfer ? { ...result, items: result.items.map(transferRow) } : result;
    },
    [daily, selected, range],
  );
  const scope = !selected || (daily && !range) ? null : JSON.stringify([date, selected]);
  const list = useServerPagination(scope, loadList, refreshKey);
  const { loading } = list;

  useEffect(() => {
    loadCounts();
  }, [refreshKey]);

  useEffect(() => {
    loadDay();
  }, [refreshKey, date]);

  /**
   * 담당자: 최종관
   * 날짜: 2026-12-06
   * 기능: 날짜별 단계가 실행되는 동안 1.5초마다 그날 처리 건수와 미해결 누적 건수를 다시 불러와 실시간으로 보여 줍니다.
   */
  useEffect(() => {
    if (!live) return undefined;
    const timer = setInterval(() => {
      loadDay();
      loadCounts();
    }, 1500);
    return () => clearInterval(timer);
  }, [live, date]);

  const dayType = selected?.startsWith("DAY:")
    ? DAY_TYPES.find((t) => `DAY:${t.type}` === selected)
    : null;
  const current = dayType
    ? { label: `${settleLabel(date)} ${dayType.label}` }
    : counts.find((row) => row.type === selected);
  const listType = dayType ? dayType.type : selected;

  return (
    <Panel
      title={hideHeading ? null : "처리 결과와 미해결 항목"}
      className="operations-issues"
      action={
        showDatePicker ? <DayPicker value={date} days={days} onChange={onDateChange} /> : null
      }
    >
      <p className="issue-row-title">
        <b>{viewLabel(date)} 처리</b>
        <span className="muted">
          {!date
            ? "정산 프로세스 실행에서 정산을 실행하면 여기에 그날 결과가 나옵니다"
            : day?.window?.source === "RUNNING"
              ? live
                ? "실시간 갱신 중 · 이날 ④ 지급에서 끝난 건"
                : "이날 ④ 지급 전"
              : day?.window
                ? "이날 ④ 지급에서 끝난 건"
                : "이날 ④ 지급을 아직 하지 않았습니다"}
        </span>
      </p>
      <div className="issue-types issue-types-daily">
        {DAY_TYPES.map((t) => {
          const count = day?.processed?.[`${t.key}Count`];
          const amount = day?.processed?.[`${t.key}Amount`];
          return (
            <button
              key={t.type}
              type="button"
              className={`issue-type ${count ? "ok" : ""} ${selected === `DAY:${t.type}` ? "selected" : ""}`}
              aria-pressed={selected === `DAY:${t.type}`}
              onClick={() => setSelected(selected === `DAY:${t.type}` ? null : `DAY:${t.type}`)}
            >
              <small>{t.label}</small>
              <b>
                {count == null ? (
                  "-"
                ) : (
                  <>
                    <CountUp value={count} />건
                  </>
                )}
              </b>
              {count ? (
                <small>
                  <CountUp value={Number(amount)} format={(n) => won(n)} />
                </small>
              ) : null}
            </button>
          );
        })}
      </div>
      <p className="issue-row-title issue-row-separator">
        <b>미해결 누적</b>
        <span className="muted">전체 기간 · 지금 상태 기준</span>
      </p>
      <div className="issue-types issue-types-unresolved">
        {counts.map((row) => (
          <button
            key={row.type}
            type="button"
            className={`issue-type ${selected === row.type ? "selected" : ""}`}
            data-work-attention={row.count > 0 ? issueAttention(row.type) : undefined}
            aria-pressed={selected === row.type}
            onClick={() => setSelected(selected === row.type ? null : row.type)}
          >
            <small>
              {row.count > 0 && issueAttention(row.type) === "error" && (
                <Icon name="alert" size={14} />
              )}{" "}
              {row.label}
            </small>
            <b>
              <CountUp value={row.count} />건
            </b>
          </button>
        ))}
      </div>
      {(list.error || error) && (
        <p className="notice orange">
          <b>확인 필요</b>
          <span>{list.error || error}</span>
        </p>
      )}
      {current && (
        <>
          <div className="section-title-row">
            <div>
              <h4>{current.label}</h4>
              <p>
                {list.total.toLocaleString("ko-KR")} 건 중 {list.items.length} 건 표시
              </p>
            </div>
          </div>
          <div className="list-page-tools">
            <PageSizeSelect value={list.pageSize} onChange={list.setPageSize} disabled={loading} />
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>대상</th>
                  <th>플랫폼 / 판매자</th>
                  <th>주문</th>
                  <th className="num">금액</th>
                  <th>{listType?.startsWith("REFUND_") ? "환불 완료 시각" : "지급 예정일"}</th>
                  <th>사유</th>
                  <th>{listType?.startsWith("REFUND_") ? "요청 수신 시각" : "확인 시각"}</th>
                </tr>
              </thead>
              <tbody>
                {list.items.map((row, index) => (
                  <tr
                    key={`${row.reference}-${index}`}
                    data-work-attention={issueAttention(listType)}
                  >
                    <td>
                      <b>{row.reference}</b>
                      <small>{row.requestRef ?? ""}</small>
                    </td>
                    <td>
                      <b>{row.platformName ?? "-"}</b>
                      <small>{row.merchantName ?? ""}</small>
                    </td>
                    <td>{row.orderId ?? "-"}</td>
                    <td className="num" data-quantity="true">
                      <b>{won(row.amount)}</b>
                      {row.amountType === "ORDER" && <small>거래 금액(정산 전)</small>}
                      {row.amountType === "REFUND" && <small>환불 금액</small>}
                    </td>
                    <td>
                      {listType?.startsWith("REFUND_") ? (
                        row.scheduledPayoutDate ? (
                          <b>{logTime(row.scheduledPayoutDate)}</b>
                        ) : (
                          "환불 전"
                        )
                      ) : (
                        (row.scheduledPayoutDate ?? payoutDatePending(listType))
                      )}
                    </td>
                    <td className="muted operations-reason">{row.reason ?? ""}</td>
                    <td>{logTime(row.checkedAt)}</td>
                  </tr>
                ))}
                {!list.items.length && (
                  <tr>
                    <td colSpan={7} className="muted">
                      {loading ? "불러오는 중…" : "해당하는 건이 없습니다."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            {...list}
            onChange={list.setPage}
            itemCount={list.items.length}
            disabled={loading}
          />
        </>
      )}
    </Panel>
  );
}
