/**
 * 담당자: 김다윤
 * 날짜: 2026-12-10
 * 기능: 새 문의 알림을 표시하고 문의 카드의 제목·접수 정보·내용을 구분해 제공합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 은행 문의함의 필터별 결과를 페이지별로 조회하며 현재 페이지를 갱신합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-06
 * 기능: 기존 화면의 API 요청에 공통 서버 주소와 인증 쿠키 전달 설정을 적용합니다.
 */
import { apiFetch } from "@/utils/api.js";
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 정산 담당 대시보드에 받은 문의(답변 대기 건수·최근 문의) 띠를 보여 주고, 누르면 문의함 패널에서 입점자·플랫폼 문의를 걸러 보고 확인 중·답변·종료로 처리합니다.
 */
import { useState } from "react";
import Pagination, { PageSizeSelect } from "../../../../components/ui/Pagination.jsx";
import { useLiveServerPagination } from "../../../../hooks/useServerPagination.js";
import useLiveData from "../../../../hooks/useLiveData.js";
import { Chips, DIcon, Empty, kstTime } from "../../../../components/dashboard/DashboardParts.jsx";
import { INQUIRY_STATUS, INQUIRY_TYPES } from "../../../../components/settlement/InquiryDesk.jsx";

const POLL = 10000;
const API = "/api/settlements/inquiries/bank";
const STATUS_FILTERS = [
  ["ALL", "전체"],
  ["OPEN", "답변 대기"],
  ["ANSWERED", "답변 완료"],
  ["CLOSED", "종료"],
];
const REQUESTERS = [
  ["", "전체"],
  ["MERCHANT", "입점자"],
  ["PLATFORM", "플랫폼"],
];

/** 문의를 남긴 쪽 이름: 플랫폼 문의는 플랫폼, 입점자 문의는 입점사(플랫폼). */
function who(q) {
  return q.requesterType === "PLATFORM"
    ? q.platformName
    : `${q.merchantName ?? "입점사"} (${q.platformName})`;
}

export default function InquiryInbox() {
  const [open, setOpen] = useState(false);
  const summary = useLiveData(`${API}?status=OPEN&page=0&size=2`, POLL);
  const counts = Object.fromEntries((summary.data?.counts ?? []).map((c) => [c.status, c.count]));
  const waiting = (counts.RECEIVED ?? 0) + (counts.IN_REVIEW ?? 0);
  const hasNewInquiry = (counts.RECEIVED ?? 0) > 0;

  return (
    <>
      <button type="button" className="inbox-strip" onClick={() => setOpen(true)}>
        <span className="who">
          <span
            className={`stat-icon stat-${waiting ? "orange" : "green"}${hasNewInquiry ? " inbox-new-inquiry" : ""}`}
            aria-label={hasNewInquiry ? "새 문의 있음" : undefined}
          >
            <DIcon name="bell" />
          </span>
          <span>
            <b>
              받은 문의 · 답변 대기{" "}
              <span className={waiting ? "n" : ""}>{waiting.toLocaleString("ko-KR")} 건</span>
            </b>
            {summary.error && <span className="dash-muted">문의를 불러오지 못했습니다</span>}
            <span className="open">문의함 열기 ›</span>
          </span>
        </span>
        <span className="inbox-status-counts">
          {[
            ["RECEIVED", "새 문의"],
            ["IN_REVIEW", "확인 중"],
            ["ANSWERED", "답변 완료"],
          ].map(([key, label]) => (
            <span key={key}>
              <span>{label}</span>
              <strong>{(counts[key] ?? 0).toLocaleString("ko-KR")}</strong>
            </span>
          ))}
        </span>
      </button>
      {open && <InboxDrawer onClose={() => setOpen(false)} onChanged={summary.reload} />}
    </>
  );
}

function InboxDrawer({ onClose, onChanged }) {
  const [status, setStatus] = useState("OPEN");
  const [requester, setRequester] = useState("");
  const [selected, setSelected] = useState(null);
  const query = `${API}?status=${status}${requester ? `&requester=${requester}` : ""}`;
  const list = useLiveServerPagination(query, POLL);
  const counts = Object.fromEntries((list.data?.counts ?? []).map((c) => [c.status, c.count]));
  const countOf = (key) =>
    key === "OPEN"
      ? (counts.RECEIVED ?? 0) + (counts.IN_REVIEW ?? 0)
      : key === "ALL"
        ? Object.values(counts).reduce((a, b) => a + b, 0)
        : (counts[key] ?? 0);
  const items = list.data?.items ?? [];

  const changed = () => {
    list.reload();
    onChanged();
  };

  return (
    <>
      <button className="drawer-scrim" onClick={onClose} aria-label="닫기" />
      <aside className="drawer inbox">
        <div className="drawer-head">
          <div>
            <small>입점자·플랫폼이 남긴 정산 문의</small>
            <h2>정산 문의함</h2>
          </div>
          <button type="button" className="sidebar-close" onClick={onClose}>
            닫기
          </button>
        </div>
        <div className="drawer-body">
          <div className="inbox-filters">
            <Chips
              items={STATUS_FILTERS.map(([key, label]) => ({ key, label, count: countOf(key) }))}
              value={status}
              onChange={(key) => {
                setStatus(key);
                setSelected(null);
              }}
            />
            <div className="inq-types">
              {REQUESTERS.map(([key, label]) => (
                <button
                  key={key || "all"}
                  type="button"
                  className={requester === key ? "on" : ""}
                  onClick={() => {
                    setRequester(key);
                    setSelected(null);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="list-page-tools">
            <PageSizeSelect
              value={list.pageSize}
              onChange={list.setPageSize}
              disabled={list.loading}
            />
          </div>
          {list.error && !list.data && <div className="dash-hint">{list.error}</div>}
          {list.data && items.length === 0 ? (
            <Empty tone="green" title="해당하는 문의가 없습니다" />
          ) : (
            <ul className="inq-cards">
              {items.map((q) => (
                <InboxCard
                  key={q.inquiryId}
                  q={q}
                  open={selected === q.inquiryId}
                  onToggle={() => setSelected(selected === q.inquiryId ? null : q.inquiryId)}
                  onChanged={changed}
                />
              ))}
            </ul>
          )}
          <Pagination
            {...list}
            onChange={(page) => {
              if (page !== list.page) setSelected(null);
              list.setPage(page);
            }}
            itemCount={items.length}
            disabled={list.loading}
          />
        </div>
      </aside>
    </>
  );
}

/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 문의 한 건을 펼쳐 전체 내용을 보고, 확인 중으로 바꾸거나 답변을 보내거나 종료합니다. 서버가 거절하면 사유를 보여 줍니다.
 */
function InboxCard({ q, open, onToggle, onChanged }) {
  const [answer, setAnswer] = useState(q.answer ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const closed = q.status === "CLOSED";

  async function act(status) {
    setBusy(true);
    setError("");
    try {
      const response = await apiFetch(`${API}/${q.inquiryId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, answer: status === "IN_REVIEW" ? null : answer }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "처리하지 못했습니다.");
      onChanged();
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li
      className={`inq-card bank-inquiry-card clickable${open ? " on" : ""}`}
      onClick={open ? undefined : onToggle}
    >
      <div className="inq-card-head">
        <div className="bank-inquiry-title">
          <span className={`inq-tag ${q.requesterType === "PLATFORM" ? "platform" : "merchant"}`}>
            {q.requesterType === "PLATFORM" ? "플랫폼" : "입점자"}
          </span>
          <button
            type="button"
            aria-expanded={open}
            onClick={(event) => {
              event.stopPropagation();
              onToggle();
            }}
          >
            {INQUIRY_TYPES[q.type] ?? q.type}
          </button>
          <span className="bank-inquiry-number">#{q.inquiryId}</span>
        </div>
        <span className={`status status-${(INQUIRY_STATUS[q.status] ?? ["", "blue"])[1]}`}>
          {(INQUIRY_STATUS[q.status] ?? [q.status])[0]}
        </span>
      </div>
      <dl className="bank-inquiry-meta">
        <div>
          <dt>문의자</dt>
          <dd>{who(q)}</dd>
        </div>
        <div>
          <dt>접수일</dt>
          <dd>{kstTime(q.createdAt)}</dd>
        </div>
        <div className="bank-inquiry-order">
          <dt>주문번호</dt>
          <dd>{q.orderId || "일반 문의"}</dd>
        </div>
      </dl>
      <p className={`body${open ? "" : " clip"}`}>{q.content}</p>
      {q.answer && !open && (
        <div className="inq-answer">
          <b>보낸 답변 · {kstTime(q.answeredAt)}</b>
          {q.answer}
        </div>
      )}
      {open && (
        <div className="inbox-reply" onClick={(e) => e.stopPropagation()}>
          <textarea
            value={answer}
            maxLength={2000}
            disabled={closed || busy}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="입점자·플랫폼에게 보낼 답변을 입력하세요."
          />
          {error && <div className="dash-hint">{error}</div>}
          <div className="actions">
            <button type="button" className="dash-btn" onClick={onToggle}>
              접기
            </button>
            {!closed && q.status !== "IN_REVIEW" && (
              <button
                type="button"
                className="dash-btn"
                disabled={busy}
                onClick={() => act("IN_REVIEW")}
              >
                확인 중으로 표시
              </button>
            )}
            {!closed && (
              <button
                type="button"
                className="dash-btn"
                disabled={busy}
                onClick={() => act("CLOSED")}
              >
                종료
              </button>
            )}
            {!closed && (
              <button
                type="button"
                className="dash-btn primary"
                disabled={busy || !answer.trim()}
                onClick={() => act("ANSWERED")}
              >
                {q.answer ? "답변 수정" : "답변 보내기"}
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
