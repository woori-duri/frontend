/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 정산 내역과 로그 제목 스타일을 통일하고 중복 설명과 조회 안내를 제거합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 정산 목록의 접수 시각을 날짜 없이 서울 시간으로 표시합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 정산 목록의 보류 사유와 상세 사유 열을 구분해 우측 정렬합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 정산 조회 탭과 본문을 하나의 영역으로 묶고 중복 제목을 제거합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 정산 현황 요약 카드의 숫자와 건수 단위를 띄워 표시합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 정산 현황·처리 결과·실시간 로그를 탭으로 나누고 숨겨진 로그도 계속 기록합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 정산 운영 제목의 시뮬레이션 배지와 중복 안내 박스를 제거합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 정산 시뮬레이션 전체 안내와 실행·로그·문제·거래분 조회 순서를 표시합니다.
 */
import Tabs from "../../components/ui/Tabs.jsx";
import DayPicker from "./components/operations/DayPicker.jsx";
import { Head } from "../../components/ui/BankControls.jsx";
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 정산 회차의 플랫폼 목록과 선택 요청의 판매자 거래를 페이지별로 조회합니다.
 */
import Pagination, { PageSizeSelect } from "../../components/ui/Pagination.jsx";
import useListPagination from "../../hooks/useListPagination.js";
import useServerPagination from "../../hooks/useServerPagination.js";
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 정산 시연, 실시간 로그와 검색 가능한 정산 현황을 업무 영역별로 표시합니다.
 */
import Icon from "@/components/ui/Icon.jsx";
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
import { apiFetch } from "@/utils/api.js";
/**
 * 담당자: 최종관
 * 날짜: 2026-12-08
 * 기능: 정산 운영 화면에서 정산 모의 시연(4단계 연속 실행)을 실행하고, 그 바로 아래에 5초마다 갱신되는 실시간 처리 로그와 고른 정산일의 정산 현황(눌러서 펼침)을,
 *       맨 아래에 문제 유형별 현황(고른 날짜 처리 + 미해결 누적, 단계 실행 중 실시간 갱신)을 실제 데이터로 보여 줍니다. 건수 카드를 누르면 그 상태의 요청만 표에 남기고(다시 누르면 전체),
 *       요청마다 보류 사유별 건수를 보여 줍니다. 판매자 상세 위·아래의 돌아가기 버튼으로 플랫폼 목록에 돌아옵니다.
 *       실시간 처리 로그와 문제 유형별 현황 제목 옆의 조회 날짜로 처리한 정산일을 골라 그날 로그·현황·정산 현황을 다시 봅니다(새 정산을 실행하면 그 날짜로 따라갑니다).
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { money } from "../../utils/format.js";
import Status from "../../components/ui/Status.jsx";
import Button from "../../components/ui/Button.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import Panel from "../../components/ui/Panel.jsx";
import DailySettlementSteps from "./components/operations/DailySettlementSteps.jsx";
import SettlementTestHint from "./components/operations/SettlementTestHint.jsx";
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

const requestTone = {
  RECEIVED: "neutral",
  PROCESSING: "blue",
  COMPLETED: "green",
  HELD: "orange",
};
const approvalTone = {
  PENDING: "orange",
  APPROVED: "green",
  HELD: "orange",
  CANCELED: "neutral",
};
const payoutTone = {
  SCHEDULED: "neutral",
  RESERVED: "blue",
  PAID: "green",
  CANCELED: "neutral",
  HELD: "orange",
};

const won = (amount) => money(Math.round(Number(amount ?? 0)));
const time = (value) =>
  value
    ? new Intl.DateTimeFormat("ko-KR", {
        timeZone: "Asia/Seoul",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date(value.endsWith("Z") || value.includes("+") ? value : `${value}Z`))
    : "-";

async function getJson(url, signal) {
  const response = await apiFetch(url, { signal });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 403) throw new Error("정산 담당자만 조회할 수 있습니다.");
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
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 서버의 전체 요청 페이지에서 업무일에 해당하는 정산 요청을 모읍니다.
 */
async function fetchDailyRequests(date, signal) {
  const reference = `AUTO-${date.replaceAll("-", "")}`;
  const rows = [];
  let received = 0;
  for (let page = 0; ; page += 1) {
    const result = await getJson(`${API}?page=${page}&size=100`, signal);
    rows.push(...result.items.filter((row) => row.externalRequestId === reference));
    received += result.items.length;
    if (received >= result.total || result.items.length === 0) break;
  }
  return rows;
}

function Operations() {
  const [date, setDate] = useState(null);
  /** 정산을 실행한 거래일 목록. 조회 날짜에서 고를 수 있습니다. */
  const [days, setDays] = useState([]);
  // 최종관 2026-12-07: 서버에서 시작 준비를 했는지. 모르면 null.
  const [started, setStarted] = useState(null);
  // 최종관 2026-12-08: 서버에서 끝난 단계 수. 모르면 null.
  const [doneCount, setDoneCount] = useState(null);
  /** 실행 중인 날짜·단계({ step, date }). 실행 중이면 문제 유형별 현황이 실시간으로 갱신되고, 실시간 처리 로그가 그 단계 기록으로 묶습니다. */
  const [activeStep, setActiveStep] = useState(null);
  const live = Boolean(activeStep);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [nameFilter, setNameFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(null);
  const loadItems = useCallback(
    (page, size, signal) => getJson(`${API}/${selectedId}/items?page=${page}&size=${size}`, signal),
    [selectedId],
  );
  const [refreshKey, setRefreshKey] = useState(0);
  const [open, setOpen] = useState(true);
  const [issueSelectionKey, setIssueSelectionKey] = useState(0);
  const detailWorkspace = useRef(null);
  const tabScrollPosition = useRef(null);
  const [detailTab, setDetailTab] = useState(() => {
    try {
      return sessionStorage.getItem("operations.focusIssue") ? "issues" : "overview";
    } catch {
      return "overview";
    }
  });
  /**
   * 담당자: 김다윤
   * 날짜: 2026-12-09
   * 기능: 탭 본문이 짧아지거나 다시 조회되어도 화면이 이동하지 않도록 기존 높이와 스크롤을 보존합니다.
   */
  function changeDetailTab(tab) {
    const workspace = detailWorkspace.current;
    if (workspace) {
      workspace.style.minHeight = `${workspace.getBoundingClientRect().height}px`;
      const positions = [];
      for (let parent = workspace.parentElement; parent; parent = parent.parentElement) {
        positions.push({ element: parent, top: parent.scrollTop, left: parent.scrollLeft });
      }
      tabScrollPosition.current = { positions, top: window.scrollY, left: window.scrollX };
    }
    if (tab === "issues") setIssueSelectionKey((key) => key + 1);
    setDetailTab(tab);
  }

  useLayoutEffect(() => {
    const saved = tabScrollPosition.current;
    if (!saved) return;
    tabScrollPosition.current = null;
    for (const { element, top, left } of saved.positions) {
      element.scrollTo({ top, left, behavior: "instant" });
    }
    window.scrollTo({ top: saved.top, left: saved.left, behavior: "instant" });
  }, [detailTab, issueSelectionKey]);

  const items = useServerPagination(
    selectedId == null ? null : JSON.stringify([date, selectedId]),
    loadItems,
    refreshKey,
    0,
    { keepPreviousData: true },
  );

  async function loadRequests(target, signal) {
    // 아직 실행한 정산이 없으면 비워 둡니다.
    if (!target) {
      setLoading(false);
      return setRequests([]);
    }
    setLoading(true);
    setError("");
    try {
      const result = await fetchDailyRequests(target, signal);
      if (!signal.aborted) setRequests(result);
    } catch (cause) {
      if (signal.aborted) return;
      setError(cause.message);
      setRequests([]);
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    setSelectedId(null);
  }, [date]);

  useEffect(() => {
    const request = new AbortController();
    loadRequests(date, request.signal);
    return () => request.abort();
  }, [date, refreshKey]);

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
  }

  // "진행 중" 카드는 접수·처리 중을 함께 보여 준다.
  const matchesStatus = (status) =>
    statusFilter === "all" ||
    status === statusFilter ||
    (statusFilter === "IN_PROGRESS" && (status === "RECEIVED" || status === "PROCESSING"));
  const visible = requests.filter(
    (row) =>
      matchesStatus(row.status) &&
      (!nameFilter.trim() || row.platformName.includes(nameFilter.trim())),
  );
  const overview = useListPagination(
    visible.length,
    JSON.stringify([date, statusFilter, nameFilter]),
  );
  const count = (status) => requests.filter((row) => row.status === status).length;
  // 같은 카드를 다시 누르면 전체로 돌아간다.
  const pickStatus = (status) => setStatusFilter(statusFilter === status ? "all" : status);
  const selected = requests.find((row) => row.requestId === selectedId);

  return (
    <div className="settlement-operations">
      <Head
        title="정산 운영"
        desc="결제 데이터 수집부터 정산 금액 산정, 최종 지급까지 은행의 정산 처리 과정을 확인합니다."
      />
      <div className="operations-test-toolbar">
        <SettlementTestHint />
      </div>
      <DailySettlementSteps
        onDateChange={setDate}
        onDaysChange={setDays}
        onStartedChange={setStarted}
        onDoneCountChange={setDoneCount}
        onStepDone={refreshAfterStep}
        onRunningChange={setActiveStep}
        requests={requests}
      />
      <div className="operations-workspace-layout">
        <section
          ref={detailWorkspace}
          className="operations-detail-workspace"
          aria-label="정산 내역 확인"
        >
          <div className="operations-detail-navigation">
            <div className="operations-detail-heading">
              <div>
                <h2>정산 내역 확인</h2>
              </div>
              <DayPicker value={date} days={days} onChange={setDate} />
            </div>
            <Tabs
              items={[
                ["overview", "정산 현황"],
                ["issues", "처리 결과·문제"],
              ]}
              value={detailTab}
              onChange={changeDetailTab}
              label="정산 내역 보기"
              idPrefix="operations-detail-tab"
              panelId={`operations-detail-${detailTab}`}
            />
          </div>
          <div
            id="operations-detail-issues"
            role="tabpanel"
            aria-labelledby="operations-detail-tab-issues"
            hidden={detailTab !== "issues"}
            tabIndex={0}
            className="operations-detail-panel"
          >
            <IssueBoard
              selectionKey={issueSelectionKey}
              refreshKey={refreshKey}
              date={date}
              live={live}
              days={days}
              onDateChange={setDate}
              showDatePicker={false}
              hideHeading
            />
          </div>
          <div
            id="operations-detail-overview"
            role="tabpanel"
            aria-labelledby="operations-detail-tab-overview"
            hidden={detailTab !== "overview"}
            tabIndex={0}
            className="operations-detail-panel"
          >
            <section className="operations-overview">
              <button
                type="button"
                id="operations-overview-toggle"
                aria-controls="operations-overview-body"
                className="operations-toggle"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
              >
                <b className="operations-date">{viewLabel(date)} 현황</b>
                <span className="muted">
                  요청 {requests.length} 건 · 완료 {count("COMPLETED")} 건 · 보류 {count("HELD")} 건
                </span>
                <span className="operations-toggle-icon">
                  {open ? "접기" : "펼치기"} <Icon name="chevron-down" size={20} />
                </span>
              </button>
              <div
                id="operations-overview-body"
                role="region"
                aria-labelledby="operations-overview-toggle"
                hidden={!open}
                className="operations-overview-body"
              >
                {open && (
                  <div className="operations-toolbar">
                    <label className="operations-search">
                      <Icon name="search" />
                      <input
                        aria-label="플랫폼 이름"
                        placeholder="플랫폼 이름"
                        value={nameFilter}
                        onChange={(e) => setNameFilter(e.target.value)}
                      />
                    </label>
                    <select
                      aria-label="정산 상태"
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
                      <Icon name="arrows" size={16} /> 새로 고침
                    </Button>
                  </div>
                )}

                {open &&
                  (!selected ? (
                    <>
                      <div className="stats operations-stats">
                        <StatCard
                          label="정산 요청"
                          value={`${requests.length}\u00a0 건`}
                          note={`${viewLabel(date)} 플랫폼별`}
                          onClick={() => setStatusFilter("all")}
                          active={statusFilter === "all"}
                        />
                        <StatCard
                          label="완료"
                          value={`${count("COMPLETED")}\u00a0 건`}
                          note="지급까지 끝남"
                          tone="green"
                          onClick={() => pickStatus("COMPLETED")}
                          active={statusFilter === "COMPLETED"}
                        />
                        <StatCard
                          label="진행 중"
                          value={`${count("RECEIVED") + count("PROCESSING")}\u00a0 건`}
                          note="접수·처리 중"
                          tone="blue"
                          onClick={() => pickStatus("IN_PROGRESS")}
                          active={statusFilter === "IN_PROGRESS"}
                        />
                        <StatCard
                          label="보류"
                          value={`${count("HELD")}\u00a0 건`}
                          note="확인 필요"
                          attention={count("HELD") > 0 ? "warning" : undefined}
                          tone={count("HELD") > 0 ? "orange" : "blue"}
                          onClick={() => pickStatus("HELD")}
                          active={statusFilter === "HELD"}
                        />
                      </div>
                      <section className="operations-results">
                        <div className="list-page-tools">
                          <h3>플랫폼별 정산 현황</h3>
                          <PageSizeSelect
                            value={overview.pageSize}
                            onChange={overview.setPageSize}
                          />
                        </div>
                        <div className="table-wrap operations-table">
                          <table>
                            <thead>
                              <tr>
                                <th>플랫폼 / 요청</th>
                                <th className="num">판매자 항목</th>
                                <th className="num">승인</th>
                                <th className="num">보류</th>
                                <th className="num">지급 완료</th>
                                <th className="num">정산 기준 금액</th>
                                <th className="num">판매자 지급액</th>
                                <th>정산 상태</th>
                                <th className="operations-overview-reason">보류 사유</th>
                                <th className="operations-received-time">접수 시각</th>
                              </tr>
                            </thead>
                            <tbody>
                              {visible.slice(overview.start, overview.end).map((row) => (
                                <tr
                                  key={row.requestId}
                                  className="table-row-action"
                                  data-work-attention={
                                    row.status === "HELD" ? "warning" : undefined
                                  }
                                  onClick={() => openDetail(row.requestId)}
                                >
                                  <td>
                                    <b>{row.platformName}</b>
                                    <small>{row.externalRequestId}</small>
                                  </td>
                                  <td className="num" data-quantity="true">
                                    {row.itemCount} 건
                                  </td>
                                  <td className="num" data-quantity="true">
                                    {row.approvedCount} 건
                                  </td>
                                  <td className="num" data-quantity="true">
                                    {row.heldCount} 건
                                  </td>
                                  <td className="num" data-quantity="true">
                                    {row.paidCount} 건
                                  </td>
                                  <td className="num" data-quantity="true">
                                    {won(row.settlementBaseAmount)}
                                  </td>
                                  <td className="num" data-quantity="true">
                                    <b>{won(row.sellerPayoutAmount)}</b>
                                  </td>
                                  <td>
                                    <Status tone={requestTone[row.status]}>
                                      {REQUEST_STATUS[row.status] ?? row.status}
                                    </Status>
                                  </td>
                                  <td className="muted operations-overview-reason">
                                    {row.holdReasons ?? "-"}
                                  </td>
                                  <td className="operations-received-time">
                                    {time(row.receivedAt)}
                                  </td>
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
                        <Pagination
                          total={visible.length}
                          page={overview.page}
                          pageSize={overview.pageSize}
                          onChange={overview.setPage}
                        />
                      </section>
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
                            판매자 항목 {selected.itemCount} 건 · 승인 {selected.approvedCount} 건 ·
                            보류 {selected.heldCount} 건 · 지급 완료 {selected.paidCount} 건
                          </p>
                        </div>
                        <div className="round-total">
                          <span>정산 기준 금액</span>
                          <b>{won(selected.settlementBaseAmount)}</b>
                          <Status tone={requestTone[selected.status]}>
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
                            {items.total} 건 중 {items.items.length} 건 표시
                          </p>
                        </div>
                      </div>
                      <div className="list-page-tools">
                        <PageSizeSelect
                          value={items.pageSize}
                          onChange={items.setPageSize}
                          disabled={items.loading}
                        />
                      </div>
                      {items.error && (
                        <p className="notice orange" role="alert">
                          {items.error}
                        </p>
                      )}
                      <div className="table-wrap" aria-busy={items.loading}>
                        <table>
                          <thead>
                            <tr>
                              <th>판매자 / 주문</th>
                              <th className="num">정산 기준 금액</th>
                              <th className="num">수수료</th>
                              <th className="num">판매자 정산액</th>
                              <th>지급 예정일</th>
                              <th>승인</th>
                              <th>판매자 지급</th>
                              <th>사유</th>
                            </tr>
                          </thead>
                          <tbody>
                            {items.items.map((item, index) => (
                              <tr
                                key={item.itemId}
                                data-work-attention={
                                  item.approvalStatus === "HELD" ||
                                  item.merchantPayoutStatus === "HELD" ||
                                  item.itemGroup === "HELD"
                                    ? "warning"
                                    : undefined
                                }
                                className={
                                  index > 0 && items.items[index - 1].itemGroup !== item.itemGroup
                                    ? "operations-group-start"
                                    : ""
                                }
                              >
                                <td>
                                  <b>{item.merchantName}</b>
                                  <small>{item.orderId}</small>
                                </td>
                                <td className="num" data-quantity="true">
                                  {item.settlementBaseAmount == null
                                    ? "-"
                                    : won(item.settlementBaseAmount)}
                                </td>
                                <td className="num" data-quantity="true">
                                  {item.sellerSettlementAmount == null
                                    ? "-"
                                    : won(item.platformFeeAmount)}
                                </td>
                                <td className="num" data-quantity="true">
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
                                  <Status tone={approvalTone[item.approvalStatus]}>
                                    {APPROVAL_STATUS[item.approvalStatus] ?? item.approvalStatus}
                                  </Status>
                                </td>
                                <td>
                                  {item.merchantPayoutStatus ? (
                                    <Status tone={payoutTone[item.merchantPayoutStatus]}>
                                      {PAYOUT_STATUS[item.merchantPayoutStatus] ??
                                        item.merchantPayoutStatus}
                                    </Status>
                                  ) : (
                                    "-"
                                  )}
                                </td>
                                <td
                                  className={`operations-reason ${item.itemGroup === "HELD" ? "operations-held" : "muted"}`}
                                >
                                  {item.reason ?? (item.itemGroup === "DONE" ? "" : "-")}
                                </td>
                              </tr>
                            ))}
                            {!items.items.length && (
                              <tr>
                                <td colSpan={8} className="muted">
                                  {items.loading ? "불러오는 중…" : "판매자 항목이 없습니다."}
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                      <Pagination
                        {...items}
                        onChange={items.setPage}
                        itemCount={items.items.length}
                        disabled={items.loading}
                      />
                      <div className="button-row operations-more">
                        <Button variant="ghost" onClick={backToList}>
                          ← 플랫폼 목록으로 돌아가기
                        </Button>
                      </div>
                    </Panel>
                  ))}
              </div>
            </section>
          </div>
        </section>
        <aside className="operations-live-sidebar" aria-label="실시간 처리 로그">
          <ActivityLog
            activeStep={activeStep}
            date={date}
            days={days}
            started={started}
            doneCount={doneCount}
            onDateChange={setDate}
            showDatePicker={false}
          />
        </aside>
      </div>
      {error && (
        <p className="notice orange operations-guide">
          <b>확인 필요</b>
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export default Operations;
