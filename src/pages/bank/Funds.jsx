/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 계좌를 클릭했을 때만 거래 원장을 우측 사이드바로 표시합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 계좌 목록에서 기존 동결 상태를 확인 필요 색으로 표시합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 서버 페이지네이션으로 계좌 목록과 선택한 계좌의 거래 원장을 표시합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 서버 페이지네이션으로 계좌 목록을 조회하고 선택한 계좌의 거래 원장을 표시합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 건수와 금액 열에 공통 숫자 정렬을 적용합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-06
 * 기능: 기존 화면의 API 요청에 공통 서버 주소와 인증 쿠키 전달 설정을 적용합니다.
 */
import FundsLedgerDrawer from "./components/funds/FundsLedgerDrawer.jsx";
import { apiFetch } from "@/utils/api.js";
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 모의 자금관리 화면에서 PG 누적 입금·보관 중 재원·지급 완료·환불 완료 카드와 계좌 목록, 계좌별 거래 원장을 보여 줍니다.
 */
import { useCallback, useEffect, useState } from "react";
import { money } from "../../utils/format.js";
import Status from "../../components/ui/Status.jsx";
import Panel from "../../components/ui/Panel.jsx";
import useServerPagination from "../../hooks/useServerPagination.js";
import Pagination, { PageSizeSelect } from "../../components/ui/Pagination.jsx";
import { DEFAULT_PAGE_SIZE, lastPageIndex } from "../../utils/pagination.js";

const TYPES = {
  FUND: "재원 계좌",
  PLATFORM: "플랫폼 계좌",
  MERCHANT: "입점사 계좌",
  EXTERNAL_CLEARING: "외부 결제망",
  PG_RETURN: "PG 반환 계좌",
};
const ACCOUNT_STATUS = { ACTIVE: "정상", FROZEN: "동결", CLOSED: "해지" };

const won = (amount) => money(Math.round(Number(amount ?? 0)));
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

/** 원장 한 줄이 어떤 돈의 이동인지 사람이 읽을 수 있게 바꿉니다. */
function entryLabel(entry) {
  if (entry.deposit_id) return { title: "PG 입금", ref: `입금 ID ${entry.deposit_id}` };
  if (entry.transfer_payout_id)
    return { title: "지급 송금", ref: `지급 ID ${entry.transfer_payout_id}` };
  if (entry.refund_id) return { title: "환불", ref: `환불 ID ${entry.refund_id}` };
  return { title: "기타 이동", ref: `원장 ID ${entry.entry_id}` };
}

/**
 * 담당자: 최종관
 * 날짜: 2026-12-08
 * 기능: 계좌 종류별 잔액 합계와 환불 완료 합계로 PG 누적 입금·보관 중 재원·지급 완료·환불 완료 카드 4개를 만들고, 입금이 없을 때 PG 누적 입금이 -0원으로 보이지 않게 합니다.
 */
function fundCards(summary, refunds) {
  const row = (key) => summary.find((r) => r.owner_type === key);
  const sum = (key) => Number(row(key)?.balance ?? 0);
  const fundHeld = Number(row("FUND")?.held_balance ?? 0);
  return [
    {
      // 외부 결제망은 PG 입금 때만 줄어드는 상대계정이라, 부호를 뒤집으면 PG에서 받은 누적 입금액이다.
      title: "PG 누적 입금액",
      // 잔액이 0이면 부호를 뒤집은 값이 -0이 되어 "-0원"으로 보이므로 0으로 바꾼다.
      amount: -sum("EXTERNAL_CLEARING") || 0,
      details: [],
    },
    {
      title: "재원 계좌 보관 잔액",
      amount: sum("FUND"),
      details: [`보류액 ${won(fundHeld)}`, `가용 ${won(sum("FUND") - fundHeld)}`],
    },
    {
      title: "플랫폼·입점사 지급 완료액",
      amount: sum("PLATFORM") + sum("MERCHANT"),
      details: [`플랫폼 ${won(sum("PLATFORM"))}`, `입점사 ${won(sum("MERCHANT"))}`],
    },
    {
      // 지금 환불은 대부분 PG가 은행에 보내기 전에 빼고 고객에게 직접 돌려준 건이라 은행 돈이 움직이지 않는다.
      title: "고객 환불 완료액",
      error: refunds ? null : "환불 합계를 불러오지 못했습니다",
      amount: refunds ? Number(refunds.amount) : 0,
      details: [`은행 반환 ${won(sum("PG_RETURN"))}`],
    },
  ];
}

async function getJson(url, signal) {
  const response = await apiFetch(url, { signal });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 403) throw new Error("정산 담당자만 조회할 수 있습니다.");
    throw new Error(result.message || "계좌 정보를 불러오지 못했습니다.");
  }
  return result;
}

function Funds() {
  const [type, setType] = useState("FUND");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [accounts, setAccounts] = useState({ items: [], total: 0, summary: [] });
  const [refunds, setRefunds] = useState(null);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const accountQuery = `${type}:${page}:${pageSize}`;
  const accountRows = accounts.queryKey === accountQuery ? accounts.items : [];

  /**
   * 담당자: 최윤하
   * 날짜: 2026-12-08
   * 기능: 선택한 종류와 페이지 크기로 계좌를 조회하고 응답 범위를 벗어난 페이지를 보정합니다.
   */
  async function loadAccounts(signal) {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ page: String(page), size: String(pageSize) });
      if (type !== "all") query.set("owner_type", type);
      const result = await getJson(`/api/core/accounts?${query}`, signal);
      if (signal.aborted) return;
      const last = lastPageIndex(result.total, pageSize);
      if (page > last) {
        setPage(last);
        return;
      }
      setAccounts({ ...result, queryKey: accountQuery });
    } catch (cause) {
      if (!signal.aborted) setError(cause.message);
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }

  const accountId = selected?.account_id;
  const loadLedger = useCallback(
    (page, size, signal) =>
      getJson(`/api/core/accounts/${accountId}/ledger-entries?page=${page}&size=${size}`, signal),
    [accountId],
  );
  const ledger = useServerPagination(accountId, loadLedger, selected);

  useEffect(() => {
    const request = new AbortController();
    loadAccounts(request.signal);
    return () => request.abort();
  }, [type, page, pageSize]);

  useEffect(() => {
    // 카드 하나만 쓰는 값이라 실패해도 화면 전체 오류로 띄우지 않고 카드에 안내한다.
    getJson("/api/settlements/operations/issues/refund-total")
      .then(setRefunds)
      .catch(() => setRefunds(null));
  }, []);

  return (
    <div className="bank-funds">
      {error && (
        <p className="notice orange">
          <b>확인 필요</b>
          <span>{error}</span>
        </p>
      )}
      <div className="account-grid">
        {fundCards(accounts.summary, refunds).map((card) => (
          <div className="account-card" key={card.title}>
            <span>{card.title}</span>
            {card.error && <small>{card.error}</small>}
            <b>{won(card.amount)}</b>
            <div>
              {card.details.map((detail) => (
                <span key={detail}>{detail}</span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="funds-workspace">
        <Panel
          className="funds-section funds-accounts"
          title="계좌 목록"
          action={
            <div className="funds-list-tools">
              <select
                aria-label="계좌 종류"
                disabled={loading}
                value={type}
                onChange={(e) => {
                  setType(e.target.value);
                  setPage(0);
                  setSelected(null);
                }}
              >
                <option value="all">종류 전체</option>
                {Object.entries(TYPES).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <PageSizeSelect
                value={pageSize}
                disabled={loading}
                onChange={(size) => {
                  setPage(0);
                  setPageSize(size);
                }}
              />
            </div>
          }
        >
          <div className="table-wrap operations-table">
            <table>
              <thead>
                <tr>
                  <th>예금주 / 계좌</th>
                  <th>종류</th>
                  <th className="num">잔액</th>
                  <th className="num">보류액</th>
                  <th className="num">가용액</th>
                  <th>상태</th>
                  <th>최근 변경</th>
                </tr>
              </thead>
              <tbody>
                {accountRows.map((a) => (
                  <tr
                    key={a.account_id}
                    data-work-attention={a.status === "FROZEN" ? "warning" : undefined}
                    className={`table-row-action${selected?.account_id === a.account_id ? " funds-account-selected" : ""}`}
                    tabIndex={0}
                    role="button"
                    aria-label={`${a.holder_name} 거래 원장 보기`}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelected(a);
                      }
                    }}
                    onClick={() => {
                      if (selected === a) return;
                      setSelected(a);
                    }}
                  >
                    <td>
                      <b>{a.holder_name}</b>
                      <small>
                        계좌 ID {a.account_id} · {a.account_number}
                      </small>
                    </td>
                    <td>{TYPES[a.owner_type] ?? a.owner_type}</td>
                    <td className="num" data-quantity="true">
                      <b>{won(a.balance)}</b>
                    </td>
                    <td className="num" data-quantity="true">
                      {won(a.held_balance)}
                    </td>
                    <td className="num" data-quantity="true">
                      {won(Number(a.balance) - Number(a.held_balance))}
                    </td>
                    <td>
                      <Status
                        tone={
                          a.status === "FROZEN"
                            ? "orange"
                            : a.status === "CLOSED"
                              ? "neutral"
                              : undefined
                        }
                      >
                        {ACCOUNT_STATUS[a.status] ?? a.status}
                      </Status>
                    </td>
                    <td>{time(a.updated_at)}</td>
                  </tr>
                ))}
                {!accountRows.length && (
                  <tr>
                    <td colSpan={7} className="muted">
                      {loading ? "불러오는 중…" : "계좌가 없습니다."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            total={accounts.total}
            page={page}
            pageSize={pageSize}
            itemCount={accountRows.length}
            onChange={setPage}
            disabled={loading}
          />
        </Panel>

        {selected && (
          <FundsLedgerDrawer
            title={`거래 원장 · ${selected.holder_name}`}
            onClose={() => setSelected(null)}
          >
            <Panel className="funds-section funds-ledger">
              <div className="funds-ledger-table-tools">
                <PageSizeSelect
                  value={ledger.pageSize}
                  onChange={ledger.setPageSize}
                  disabled={ledger.loading}
                />
              </div>
              <>
                {ledger.error && (
                  <p className="notice orange" role="alert">
                    {ledger.error}
                  </p>
                )}
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>시각</th>
                        <th>거래 내용</th>
                        <th className="num">입금</th>
                        <th className="num">출금</th>
                        <th className="num">거래 후 잔액</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ledger.items.map((entry) => {
                        const label = entryLabel(entry);
                        const credit = entry.entry_side === "CREDIT";
                        return (
                          <tr key={entry.entry_id}>
                            <td>{time(entry.occurred_at)}</td>
                            <td>
                              <b>{label.title}</b>
                              <small>{label.ref}</small>
                            </td>
                            <td className="num positive" data-quantity="true">
                              {credit ? won(entry.amount) : "—"}
                            </td>
                            <td className="num" data-quantity="true">
                              {credit ? "—" : won(entry.amount)}
                            </td>
                            <td className="num" data-quantity="true">
                              <b>{won(entry.balance_after)}</b>
                            </td>
                          </tr>
                        );
                      })}
                      {!ledger.items.length && (
                        <tr>
                          <td colSpan={5} className="muted">
                            {ledger.loading ? "불러오는 중…" : "거래 기록이 없습니다."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <Pagination
                  {...ledger}
                  onChange={ledger.setPage}
                  itemCount={ledger.items.length}
                  disabled={ledger.loading}
                />
              </>
            </Panel>
          </FundsLedgerDrawer>
        )}
      </div>
    </div>
  );
}

export default Funds;
