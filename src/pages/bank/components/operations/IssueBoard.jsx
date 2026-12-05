/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 정산 운영 화면에서 정상 지급·대사 불일치·잔액 부족·계좌 오류·응답 단절·일부 지급 실패·이용 전·지급일 대기 등 유형별 실제 건수를 보여 주고, 유형을 누르면 해당 건 목록을 보여 줍니다.
 */
import { useEffect, useState } from "react";
import Button from "../../../../components/ui/Button.jsx";
import Panel from "../../../../components/ui/Panel.jsx";
import { money } from "../../../../utils/format.js";

/** 계정계 송금 상태로 판단하는 유형: 응답 단절(결과 없이 대기 중), 일부 지급 실패(실패). */
const TRANSFER_TYPES = [
  { type: "TRANSFER_PENDING", label: "응답 단절", status: "PENDING" },
  { type: "TRANSFER_FAILED", label: "일부 지급 실패", status: "FAILED" },
];
/** 표시 순서: 정상 지급 → 대기(지급일·이용 전) → 문제. 0건인 칸은 정상 지급을 빼고 맨 뒤로 보냅니다. */
const ORDER = [
  "PAID",
  "PAYOUT_WAITING",
  "SERVICE_NOT_COMPLETED",
  "TRADE_MISMATCH",
  "ACCOUNT_INVALID",
  "CONTRACT_NOT_FOUND",
  "PARTICIPANT_INACTIVE",
  "FUND_INSUFFICIENT",
  "TRANSFER_PENDING",
  "TRANSFER_FAILED",
];
/** 기다리면 처리되는 유형(주황). 나머지 0건이 아닌 유형은 문제(빨강)로 보입니다. */
const WAITING = ["PAYOUT_WAITING", "SERVICE_NOT_COMPLETED"];
const tone = (row) =>
  row.type === "PAID" ? "ok" : !row.count ? "" : WAITING.includes(row.type) ? "warn" : "danger";
const PAGE = 20;

/** 지급 예정일이 아직 없는 이유를 유형에 맞게 보여 줍니다. 이용 완료일이 있어야 정산 주기로 날짜가 정해집니다. */
const payoutDatePending = (type) =>
  type === "SERVICE_NOT_COMPLETED"
    ? "이용 완료 후 확정"
    : type === "TRADE_MISMATCH" || type?.startsWith("TRANSFER_")
      ? "-"
      : "정산 계산 후 확정";

const won = (amount) => (amount == null ? "-" : money(Math.round(Number(amount))));
const time = (value) =>
  value
    ? new Intl.DateTimeFormat("ko-KR", {
        timeZone: "Asia/Seoul",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date(value))
    : "-";

async function getJson(url) {
  const response = await fetch(url, { credentials: "same-origin" });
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

export default function IssueBoard({ refreshKey }) {
  const [counts, setCounts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [list, setList] = useState({ items: [], total: 0, page: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /**
   * 담당자: 최종관
   * 날짜: 2026-12-05
   * 기능: 정산계 문제 유형 건수와 계정계 송금 대기·실패 건수를 함께 불러와 정상→대기→문제 순으로 합치고 0건은 뒤로 보냅니다.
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
        ...TRANSFER_TYPES.map((t, i) => ({ type: t.type, label: t.label, count: transfers[i].total })),
      ];
      const ordered = ORDER.map((type) => merged.find((row) => row.type === type)).filter(Boolean);
      setCounts([
        ...ordered.filter((row) => row.type === "PAID" || row.count),
        ...ordered.filter((row) => row.type !== "PAID" && !row.count),
      ]);
    } catch (cause) {
      setError(cause.message);
    }
  }

  async function loadList(type, page = 0) {
    setLoading(true);
    setError("");
    try {
      const transfer = TRANSFER_TYPES.find((t) => t.type === type);
      const result = transfer
        ? await getJson(`/api/core/transfers?status=${transfer.status}&page=${page}&size=${PAGE}`)
        : await getJson(`/api/settlements/operations/issues/${type}?page=${page}&size=${PAGE}`);
      const items = transfer ? result.items.map(transferRow) : result.items;
      setList((prev) => ({
        items: page === 0 ? items : [...prev.items, ...items],
        total: result.total,
        page,
      }));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCounts();
    if (selected) loadList(selected, 0);
  }, [refreshKey]);

  useEffect(() => {
    if (selected) loadList(selected, 0);
  }, [selected]);

  const current = counts.find((row) => row.type === selected);

  return (
    <Panel title="문제 유형별 현황" action={<span className="muted">전체 기간 · 지금 상태 기준</span>}>
      <div className="issue-types">
        {counts.map((row) => (
          <button
            key={row.type}
            type="button"
            className={`issue-type ${tone(row)} ${selected === row.type ? "selected" : ""}`}
            onClick={() => setSelected(selected === row.type ? null : row.type)}
          >
            <small>{row.label}</small>
            <b>{row.count.toLocaleString("ko-KR")}건</b>
          </button>
        ))}
      </div>
      {error && (
        <p className="notice orange">
          <b>확인 필요</b>
          <span>{error}</span>
        </p>
      )}
      {current && (
        <>
          <div className="section-title-row">
            <div>
              <h4>{current.label}</h4>
              <p>
                {list.total.toLocaleString("ko-KR")}건 중 {list.items.length}건 표시
              </p>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>대상</th>
                  <th>플랫폼 / 판매자</th>
                  <th>주문</th>
                  <th>금액</th>
                  <th>지급 예정일</th>
                  <th>사유</th>
                  <th>확인 시각</th>
                </tr>
              </thead>
              <tbody>
                {list.items.map((row, index) => (
                  <tr key={`${row.reference}-${index}`}>
                    <td>
                      <b>{row.reference}</b>
                      <small>{row.requestRef ?? ""}</small>
                    </td>
                    <td>
                      <b>{row.platformName ?? "-"}</b>
                      <small>{row.merchantName ?? ""}</small>
                    </td>
                    <td>{row.orderId ?? "-"}</td>
                    <td>
                      <b>{won(row.amount)}</b>
                      {row.amountType === "ORDER" && <small>거래 금액(정산 전)</small>}
                    </td>
                    <td>{row.scheduledPayoutDate ?? payoutDatePending(selected)}</td>
                    <td className="muted">{row.reason ?? ""}</td>
                    <td>{time(row.checkedAt)}</td>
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
          {list.items.length < list.total && (
            <div className="button-row operations-more">
              <Button variant="ghost" disabled={loading} onClick={() => loadList(selected, list.page + 1)}>
                {loading ? "불러오는 중…" : "더 보기"}
              </Button>
            </div>
          )}
        </>
      )}
    </Panel>
  );
}
