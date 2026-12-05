/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 모의 자금관리 화면에서 계정계의 실제 계좌 종류별 잔액 합계, 계좌 목록, 계좌별 거래 원장을 보여 줍니다(가짜 데이터 제거).
 */
import { useEffect, useState } from "react";
import { money } from "../../utils/format.js";
import Status from "../../components/ui/Status.jsx";
import Button from "../../components/ui/Button.jsx";
import Panel from "../../components/ui/Panel.jsx";

const TYPES = {
  FUND: "재원 계좌",
  PLATFORM: "플랫폼 계좌",
  MERCHANT: "입점사 계좌",
  EXTERNAL_CLEARING: "외부 결제망",
  PG_RETURN: "PG 반환 계좌",
};
const CARD_TYPES = ["FUND", "PLATFORM", "MERCHANT", "EXTERNAL_CLEARING"];
const ACCOUNT_STATUS = { ACTIVE: "정상", FROZEN: "동결", CLOSED: "해지" };
const PAGE = 20;
const LEDGER_PAGE = 50;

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
  if (entry.transfer_payout_id) return { title: "지급 송금", ref: `지급 ID ${entry.transfer_payout_id}` };
  if (entry.refund_id) return { title: "환불", ref: `환불 ID ${entry.refund_id}` };
  return { title: "기타 이동", ref: `원장 ID ${entry.entry_id}` };
}

async function getJson(url) {
  const response = await fetch(url, { credentials: "same-origin" });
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
  const [accounts, setAccounts] = useState({ items: [], total: 0, summary: [] });
  const [selected, setSelected] = useState(null);
  const [ledger, setLedger] = useState({ items: [], total: 0, page: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /**
   * 담당자: 최종관
   * 날짜: 2026-12-05
   * 기능: 고른 종류의 계좌 목록과 종류별 잔액 합계를 계정계 API에서 불러옵니다.
   */
  async function loadAccounts() {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ page: String(page), size: String(PAGE) });
      if (type !== "all") query.set("owner_type", type);
      setAccounts(await getJson(`/api/core/accounts?${query}`));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadLedger(account, ledgerPage = 0) {
    setError("");
    try {
      const result = await getJson(
        `/api/core/accounts/${account.account_id}/ledger-entries?page=${ledgerPage}&size=${LEDGER_PAGE}`,
      );
      setLedger((prev) => ({
        items: ledgerPage === 0 ? result.items : [...prev.items, ...result.items],
        total: result.total,
        page: ledgerPage,
      }));
    } catch (cause) {
      setError(cause.message);
    }
  }

  useEffect(() => {
    loadAccounts();
  }, [type, page]);

  useEffect(() => {
    if (selected) loadLedger(selected, 0);
  }, [selected]);

  const summary = (key) => accounts.summary.find((row) => row.owner_type === key);
  const lastPage = Math.max(0, Math.ceil(accounts.total / PAGE) - 1);

  return (
    <>
      <div className="notice blue">
        <b>모의 계정계</b>
        <span>
          실제 은행 연결 없이 PG 입금과 지급 송금을 계좌 원장에 기록합니다. 같은 지급 ID는 한 번만
          송금되어 중복 이동을 막습니다.
        </span>
      </div>
      {error && (
        <p className="notice orange">
          <b>확인 필요</b>
          <span>{error}</span>
        </p>
      )}
      <div className="account-grid">
        {CARD_TYPES.map((key) => {
          const row = summary(key);
          const balance = Number(row?.balance ?? 0);
          const held = Number(row?.held_balance ?? 0);
          return (
            <Panel key={key}>
              <div className="account-card">
                <span>{TYPES[key]}</span>
                <small>{row ? `${row.accounts}개 계좌 합계` : "계좌 없음"}</small>
                <b>{won(balance)}</b>
                <div>
                  <span>보류액 {won(held)}</span>
                  <span>가용 {won(balance - held)}</span>
                </div>
              </div>
            </Panel>
          );
        })}
      </div>

      <Panel
        title="계좌 목록"
        action={
          <select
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
        }
      >
        <div className="table-wrap operations-table">
          <table>
            <thead>
              <tr>
                <th>예금주 / 계좌</th>
                <th>종류</th>
                <th>잔액</th>
                <th>보류액</th>
                <th>가용액</th>
                <th>상태</th>
                <th>최근 변경</th>
              </tr>
            </thead>
            <tbody>
              {accounts.items.map((a) => (
                <tr key={a.account_id} onClick={() => setSelected(a)}>
                  <td>
                    <b>{a.holder_name}</b>
                    <small>
                      계좌 ID {a.account_id} · {a.account_number}
                    </small>
                  </td>
                  <td>{TYPES[a.owner_type] ?? a.owner_type}</td>
                  <td>
                    <b>{won(a.balance)}</b>
                  </td>
                  <td>{won(a.held_balance)}</td>
                  <td>{won(Number(a.balance) - Number(a.held_balance))}</td>
                  <td>
                    <Status>{ACCOUNT_STATUS[a.status] ?? a.status}</Status>
                  </td>
                  <td>{time(a.updated_at)}</td>
                </tr>
              ))}
              {!accounts.items.length && (
                <tr>
                  <td colSpan={7} className="muted">
                    {loading ? "불러오는 중…" : "계좌가 없습니다."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {accounts.total > PAGE && (
          <div className="button-row operations-more">
            <Button variant="ghost" disabled={page === 0 || loading} onClick={() => setPage(page - 1)}>
              이전
            </Button>
            <span className="muted">
              {page + 1} / {lastPage + 1}
            </span>
            <Button variant="ghost" disabled={page >= lastPage || loading} onClick={() => setPage(page + 1)}>
              다음
            </Button>
          </div>
        )}
      </Panel>

      <Panel title={selected ? `거래 원장 · ${selected.holder_name}` : "거래 원장"}>
        {!selected ? (
          <p className="muted">위 계좌 목록에서 계좌를 선택하면 입금·출금 원장이 나옵니다.</p>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>시각</th>
                    <th>거래 내용</th>
                    <th>입금</th>
                    <th>출금</th>
                    <th>거래 후 잔액</th>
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
                        <td className="positive">{credit ? won(entry.amount) : "—"}</td>
                        <td>{credit ? "—" : won(entry.amount)}</td>
                        <td>
                          <b>{won(entry.balance_after)}</b>
                        </td>
                      </tr>
                    );
                  })}
                  {!ledger.items.length && (
                    <tr>
                      <td colSpan={5} className="muted">
                        거래 기록이 없습니다.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {ledger.items.length < ledger.total && (
              <div className="button-row operations-more">
                <Button variant="ghost" onClick={() => loadLedger(selected, ledger.page + 1)}>
                  더 보기 ({ledger.items.length} / {ledger.total})
                </Button>
              </div>
            )}
          </>
        )}
      </Panel>
    </>
  );
}

export default Funds;
