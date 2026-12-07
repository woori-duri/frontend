/**
 * 담당자: 김다윤
 * 날짜: 2026-12-06
 * 기능: 기존 화면의 API 요청에 공통 서버 주소와 인증 쿠키 전달 설정을 적용합니다.
 */
import { apiFetch } from "@/utils/api.js";
/**
 * 담당자: 최종관
 * 날짜: 2026-12-07
 * 기능: 정산 운영 화면에서 정산 모의 시연(4단계 연속 실행)을 실행하고, 그 바로 아래에 5초마다 갱신되는 실시간 처리 로그와 고른 정산일의 정산 현황(눌러서 펼침)을,
 *       맨 아래에 문제 유형별 현황(고른 날짜 처리 + 미해결 누적, 단계 실행 중 실시간 갱신)을 실제 데이터로 보여 줍니다. 건수 카드를 누르면 그 상태의 요청만 표에 남기고(다시 누르면 전체),
 *       요청마다 보류 사유별 건수를 보여 줍니다. 판매자 상세 위·아래의 돌아가기 버튼으로 플랫폼 목록에 돌아옵니다.
 *       실시간 처리 로그와 문제 유형별 현황 제목 옆의 조회 날짜로 처리한 정산일을 골라 그날 로그·현황·정산 현황을 다시 봅니다(새 정산을 실행하면 그 날짜로 따라갑니다).
 */
import { useEffect, useState } from "react";
import { money } from "../../utils/format.js";
import Status from "../../components/ui/Status.jsx";
import Button from "../../components/ui/Button.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import Panel from "../../components/ui/Panel.jsx";
import DailySettlementSteps from "./components/operations/DailySettlementSteps.jsx";
import IssueBoard from "./components/operations/IssueBoard.jsx";
import ActivityLog from "./components/operations/ActivityLog.jsx";
import { settleLabel, viewLabel } from "./components/operations/settleDay.js";

const API = "/api/settlements/operations";
const REQUEST_STATUS = {
  RECEIVED: "접수",
  PROCESSING: "처리 중",
  COMPLETED: "완료",
  HELD: "보류",
};
const APPROVAL_STATUS = {
  PENDING: "승인 대기",
  APPROVED: "승인",
  HELD: "보류",
  CANCELED: "취소",
};
const PAYOUT_STATUS = {
  SCHEDULED: "지급 예정",
  RESERVED: "지급 준비",
  PAID: "지급 완료",
  CANCELED: "취소",
  HELD: "보류",
};
const ITEM_PAGE = 50;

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
      }).format(
        new Date(
          value.endsWith("Z") || value.includes("+") ? value : `${value}Z`,
        ),
      )
    : "-";

async function getJson(url) {
  const response = await apiFetch(url, {});
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 403)
      throw new Error("정산 담당자만 조회할 수 있습니다.");
    throw new Error(result.message || "정산 현황을 불러오지 못했습니다.");
  }
  return result;
}

/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 정산 요청 목록을 모두 받아, 고른 날짜의 일별 정산 요청(AUTO-yyyyMMdd)만 골라 돌려줍니다.
 *       요청 접수 시각은 실제 처리 시각이라 날짜 조회 조건 대신 요청 번호의 업무일로 고릅니다.
 */
async function fetchDailyRequests(date) {
  const reference = `AUTO-${date.replaceAll("-", "")}`;
  const rows = [];
  for (let page = 0; page < 20; page += 1) {
    const result = await getJson(`${API}?page=${page}&size=100`);
    rows.push(...result.items);
    if (rows.length >= result.total || result.items.length === 0) break;
  }
  return rows.filter((row) => row.externalRequestId === reference);
}

function Operations() {
  const [date, setDate] = useState(null);
  /** 정산을 실행한 거래일 목록. 조회 날짜에서 고를 수 있습니다. */
  const [days, setDays] = useState([]);
  // 최종관 2026-12-07: 서버에서 시작 준비를 했는지. 모르면 null.
  const [started, setStarted] = useState(null);
  /** 실행 중인 날짜·단계({ step, date }). 실행 중이면 문제 유형별 현황이 실시간으로 갱신되고, 실시간 처리 로그가 그 단계 기록으로 묶습니다. */
  const [activeStep, setActiveStep] = useState(null);
  const live = Boolean(activeStep);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [nameFilter, setNameFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(null);
  const [items, setItems] = useState({ rows: [], total: 0, page: 0 });
  const [itemsLoading, setItemsLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [open, setOpen] = useState(false);

  async function loadRequests(target = date) {
    // 아직 실행한 정산이 없으면 비워 둡니다.
    if (!target) return setRequests([]);
    setLoading(true);
    setError("");
    try {
      setRequests(await fetchDailyRequests(target));
    } catch (cause) {
      setError(cause.message);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }

  async function loadItems(requestId, page = 0) {
    setItemsLoading(true);
    setError("");
    try {
      const result = await getJson(
        `${API}/${requestId}/items?page=${page}&size=${ITEM_PAGE}`,
      );
      setItems((prev) => ({
        rows: page === 0 ? result.items : [...prev.rows, ...result.items],
        total: result.total,
        page,
      }));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setItemsLoading(false);
    }
  }

  useEffect(() => {
    setSelectedId(null);
    loadRequests(date);
  }, [date]);

  useEffect(() => {
    if (selectedId) loadItems(selectedId, 0);
  }, [selectedId]);

  /** 판매자 상세에서 플랫폼 목록으로 돌아가고, 보던 위치(정산 현황)로 화면을 옮깁니다. */
  function backToList() {
    setSelectedId(null);
    requestAnimationFrame(() =>
      document
        .querySelector(".operations-toggle")
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }

  /** 행을 누르면 판매자 상세를 열고 그 위치로 화면을 옮깁니다. */
  function openDetail(requestId) {
    setSelectedId(requestId);
    requestAnimationFrame(() =>
      document
        .querySelector(".operations-back")
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }

  function refreshAfterStep() {
    setRefreshKey((key) => key + 1);
    loadRequests();
    if (selectedId) loadItems(selectedId, 0);
  }

  // "진행 중" 카드는 접수·처리 중을 함께 보여 준다.
  const matchesStatus = (status) =>
    statusFilter === "all" ||
    status === statusFilter ||
    (statusFilter === "IN_PROGRESS" &&
      (status === "RECEIVED" || status === "PROCESSING"));
  const visible = requests.filter(
    (row) =>
      matchesStatus(row.status) &&
      (!nameFilter.trim() || row.platformName.includes(nameFilter.trim())),
  );
  const count = (status) =>
    requests.filter((row) => row.status === status).length;
  // 같은 카드를 다시 누르면 전체로 돌아간다.
  const pickStatus = (status) =>
    setStatusFilter(statusFilter === status ? "all" : status);
  const selected = requests.find((row) => row.requestId === selectedId);

  return (
    <>
      <DailySettlementSteps
        onDateChange={setDate}
        onDaysChange={setDays}
        onStartedChange={setStarted}
        onStepDone={refreshAfterStep}
        onRunningChange={setActiveStep}
        requests={requests}
      />
      <ActivityLog
        activeStep={activeStep}
        date={date}
        days={days}
        started={started}
        onDateChange={setDate}
      />
      <button
        type="button"
        className="operations-toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <b className="operations-date">{viewLabel(date)} 현황</b>
        <span className="muted">
          요청 {requests.length}건 · 완료 {count("COMPLETED")}건 · 보류{" "}
          {count("HELD")}건
        </span>
        <span className="operations-toggle-icon">
          {open ? "접기 ▴" : "펼치기 ▾"}
        </span>
      </button>
      {open && (
        <div className="filter-bar">
          <input
            placeholder="플랫폼 이름"
            value={nameFilter}
            onChange={(e) => setNameFilter(e.target.value)}
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">상태 전체</option>
            <option value="IN_PROGRESS">진행 중(접수·처리 중)</option>
            {Object.entries(REQUEST_STATUS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <Button
            variant="ghost"
            onClick={() => refreshAfterStep()}
            disabled={loading || !date}
          >
            새로 고침
          </Button>
        </div>
      )}
      {error && (
        <p className="notice orange operations-guide">
          <b>확인 필요</b>
          <span>{error}</span>
        </p>
      )}

      {open &&
        (!selected ? (
          <>
            <div className="stats operations-stats">
              <StatCard
                label="정산 요청"
                value={`${requests.length}건`}
                note={`${viewLabel(date)} 플랫폼별`}
                onClick={() => setStatusFilter("all")}
                active={statusFilter === "all"}
              />
              <StatCard
                label="완료"
                value={`${count("COMPLETED")}건`}
                note="지급까지 끝남"
                tone="green"
                onClick={() => pickStatus("COMPLETED")}
                active={statusFilter === "COMPLETED"}
              />
              <StatCard
                label="진행 중"
                value={`${count("RECEIVED") + count("PROCESSING")}건`}
                note="접수·처리 중"
                tone="blue"
                onClick={() => pickStatus("IN_PROGRESS")}
                active={statusFilter === "IN_PROGRESS"}
              />
              <StatCard
                label="보류"
                value={`${count("HELD")}건`}
                note="확인 필요"
                tone="orange"
                onClick={() => pickStatus("HELD")}
                active={statusFilter === "HELD"}
              />
            </div>
            <Panel title="플랫폼별 정산 현황">
              <div className="notice blue operations-guide">
                <b>조회 방법</b>
                <span>
                  위의 조회 날짜에서 정산일을 고르면 그날 정산 요청이 플랫폼별로 나옵니다.
                  행을 선택하면 판매자별 정산·지급 상태가 열립니다.
                </span>
              </div>
              <div className="table-wrap operations-table">
                <table>
                  <thead>
                    <tr>
                      <th>플랫폼 / 요청</th>
                      <th>판매자 항목</th>
                      <th>승인</th>
                      <th>보류</th>
                      <th>지급 완료</th>
                      <th>정산 기준 금액</th>
                      <th>판매자 지급액</th>
                      <th>정산 상태</th>
                      <th>보류 사유</th>
                      <th>접수 시각</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((row) => (
                      <tr
                        key={row.requestId}
                        onClick={() => openDetail(row.requestId)}
                      >
                        <td>
                          <b>{row.platformName}</b>
                          <small>{row.externalRequestId}</small>
                        </td>
                        <td>{row.itemCount}건</td>
                        <td>{row.approvedCount}건</td>
                        <td>{row.heldCount}건</td>
                        <td>{row.paidCount}건</td>
                        <td>{won(row.settlementBaseAmount)}</td>
                        <td>
                          <b>{won(row.sellerPayoutAmount)}</b>
                        </td>
                        <td>
                          <Status>
                            {REQUEST_STATUS[row.status] ?? row.status}
                          </Status>
                        </td>
                        <td className="muted">{row.holdReasons ?? "-"}</td>
                        <td>{time(row.receivedAt)}</td>
                      </tr>
                    ))}
                    {!visible.length && (
                      <tr>
                        <td colSpan={10} className="muted">
                          {loading
                            ? "불러오는 중…"
                            : requests.length
                              ? "이 상태의 정산 요청이 없습니다. 같은 카드를 다시 누르거나 정산 요청 카드를 누르면 전체로 돌아갑니다."
                              : `${settleLabel(date)} 정산 요청이 아직 없습니다. 이 날짜의 정산을 실행하면 생깁니다.`}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Panel>
          </>
        ) : (
          <Panel>
            <div className="button-row operations-back">
              <Button variant="ghost" onClick={backToList}>
                ← 플랫폼 목록으로 돌아가기
              </Button>
            </div>
            <div className="round-head">
              <div>
                <div className="eyebrow">
                  {selected.platformName} · {selected.externalRequestId}
                </div>
                <h2>{viewLabel(date)}</h2>
                <p>
                  판매자 항목 {selected.itemCount}건 · 승인{" "}
                  {selected.approvedCount}건 · 보류 {selected.heldCount}건 ·
                  지급 완료 {selected.paidCount}건
                </p>
              </div>
              <div className="round-total">
                <span>정산 기준 금액</span>
                <b>{won(selected.settlementBaseAmount)}</b>
                <Status>
                  {REQUEST_STATUS[selected.status] ?? selected.status}
                </Status>
              </div>
            </div>
            <div className="amount-equation">
              <div>
                <span>정산 기준 금액</span>
                <b>{won(selected.settlementBaseAmount)}</b>
              </div>
              <i>−</i>
              <div>
                <span>플랫폼 수수료</span>
                <b>
                  {won(
                    Number(selected.settlementBaseAmount ?? 0) -
                      Number(selected.sellerPayoutAmount ?? 0),
                  )}
                </b>
              </div>
              <i>=</i>
              <div>
                <span>판매자 지급액</span>
                <b>{won(selected.sellerPayoutAmount)}</b>
              </div>
            </div>
            <div className="section-title-row">
              <div>
                <h4>판매자별 정산·지급 (확인 필요 → 진행 중 → 끝남 순)</h4>
                <p>
                  {items.total}건 중 {items.rows.length}건 표시
                </p>
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>판매자 / 주문</th>
                    <th>정산 기준 금액</th>
                    <th>수수료</th>
                    <th>판매자 정산액</th>
                    <th>지급 예정일</th>
                    <th>승인</th>
                    <th>판매자 지급</th>
                    <th>사유</th>
                  </tr>
                </thead>
                <tbody>
                  {items.rows.map((item, index) => (
                    <tr
                      key={item.itemId}
                      className={
                        index > 0 &&
                        items.rows[index - 1].itemGroup !== item.itemGroup
                          ? "operations-group-start"
                          : ""
                      }
                    >
                      <td>
                        <b>{item.merchantName}</b>
                        <small>{item.orderId}</small>
                      </td>
                      <td>
                        {item.settlementBaseAmount == null
                          ? "-"
                          : won(item.settlementBaseAmount)}
                      </td>
                      <td>
                        {item.sellerSettlementAmount == null
                          ? "-"
                          : won(item.platformFeeAmount)}
                      </td>
                      <td>
                        {item.sellerSettlementAmount == null ? (
                          <>
                            <b>{won(item.orderAmount)}</b>
                            <small>거래 금액(정산 전)</small>
                          </>
                        ) : (
                          <b>{won(item.sellerSettlementAmount)}</b>
                        )}
                      </td>
                      <td>{item.scheduledPayoutDate ?? "-"}</td>
                      <td>
                        <Status>
                          {APPROVAL_STATUS[item.approvalStatus] ??
                            item.approvalStatus}
                        </Status>
                      </td>
                      <td>
                        {item.merchantPayoutStatus ? (
                          <Status>
                            {PAYOUT_STATUS[item.merchantPayoutStatus] ??
                              item.merchantPayoutStatus}
                          </Status>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td
                        className={
                          item.itemGroup === "HELD"
                            ? "operations-held"
                            : "muted"
                        }
                      >
                        {item.reason ?? (item.itemGroup === "DONE" ? "" : "-")}
                      </td>
                    </tr>
                  ))}
                  {!items.rows.length && (
                    <tr>
                      <td colSpan={8} className="muted">
                        {itemsLoading
                          ? "불러오는 중…"
                          : "판매자 항목이 없습니다."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {items.rows.length < items.total && (
              <div className="button-row operations-more">
                <Button
                  variant="ghost"
                  disabled={itemsLoading}
                  onClick={() => loadItems(selected.requestId, items.page + 1)}
                >
                  {itemsLoading ? "불러오는 중…" : "더 보기"}
                </Button>
              </div>
            )}
            <div className="button-row operations-more">
              <Button variant="ghost" onClick={backToList}>
                ← 플랫폼 목록으로 돌아가기
              </Button>
            </div>
          </Panel>
        ))}
      <IssueBoard
        refreshKey={refreshKey}
        date={date}
        live={live}
        days={days}
        onDateChange={setDate}
      />
    </>
  );
}

export default Operations;
