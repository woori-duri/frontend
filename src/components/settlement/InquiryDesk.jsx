/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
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
 * 기능: 입점자 문의·이의제기와 플랫폼 문의·보완 요청이 함께 쓰는 문의 작성 양식(정산 건·유형·내용)과 내 문의 목록(처리 상태·은행 답변)을 실데이터로 보여 줍니다.
 */
import { useState } from "react";
import useLiveData from "../../hooks/useLiveData.js";
import { Card, Empty, LiveBadge, kstTime } from "../dashboard/DashboardParts.jsx";
import SettlementPicker from "./SettlementPicker.jsx";

const POLL = 10000;
const MAX = 2000;
export const INQUIRY_TYPES = {
  AMOUNT: "금액 산식 확인",
  DELAY: "지급 지연",
  DISPUTE: "이의제기",
  ACCOUNT: "지급 계좌",
  SUPPLEMENT: "자료 보완",
  OTHER: "기타",
};
export const INQUIRY_STATUS = {
  RECEIVED: ["접수됨", "blue"],
  IN_REVIEW: ["은행 확인 중", "orange"],
  ANSWERED: ["답변 완료", "green"],
  CLOSED: ["종료", "purple"],
};

/**
 * apiBase: 접수·내 문의 API(/api/settlements/inquiries/merchant 또는 /platform).
 * pickerUrl: 정산 건 목록 API. types: 고를 수 있는 유형 키. showMerchant: 입점사 이름 표시(플랫폼용).
 */
export default function InquiryDesk({
  apiBase,
  pickerUrl,
  types,
  title,
  placeholder,
  showMerchant = false,
}) {
  const [item, setItem] = useState(null);
  const [type, setType] = useState(types[0]);
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState(null);
  const list = useLiveData(`${apiBase}?page=0&size=20`, POLL);
  const inquiries = list.data?.items ?? [];

  /**
   * 담당자: 최종관
   * 날짜: 2026-12-06
   * 기능: 고른 정산 건·유형·내용으로 문의를 접수하고, 성공하면 양식을 비우고 내 문의 목록을 다시 읽습니다.
   */
  async function submit(event) {
    event.preventDefault();
    if (!content.trim()) {
      setMessage({ ok: false, text: "문의 내용을 입력해 주세요." });
      return;
    }
    setSending(true);
    setMessage(null);
    try {
      const response = await apiFetch(apiBase, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, itemId: item?.itemId ?? null, content }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "문의를 접수하지 못했습니다.");
      setContent("");
      setItem(null);
      setMessage({
        ok: true,
        text: `문의 #${result.inquiryId}가 접수되었습니다. 오른쪽에서 처리 상태를 볼 수 있습니다.`,
      });
      list.reload();
    } catch (cause) {
      setMessage({ ok: false, text: cause.message });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="dash">
      <div className="dash-row r-3-2">
        <Card title={title} sub="은행 정산 담당자에게 전달됩니다">
          <form onSubmit={submit} className="inq-form">
            <SettlementPicker
              url={pickerUrl}
              value={item}
              onChange={setItem}
              showMerchant={showMerchant}
            />
            <div className="inq-field">
              <span className="inq-label">문의 유형</span>
              <div className="inq-types">
                {types.map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={type === key ? "on" : ""}
                    onClick={() => setType(key)}
                  >
                    {INQUIRY_TYPES[key]}
                  </button>
                ))}
              </div>
            </div>
            <div className="inq-field">
              <span className="inq-label">
                문의 내용{" "}
                <small>
                  {content.length.toLocaleString("ko-KR")} / {MAX.toLocaleString("ko-KR")}
                </small>
              </span>
              <textarea
                value={content}
                maxLength={MAX}
                onChange={(e) => setContent(e.target.value)}
                placeholder={placeholder}
              />
            </div>
            {message && (
              <div className={`dash-hint${message.ok ? " blue" : ""}`}>{message.text}</div>
            )}
            <div className="inq-submit">
              <small>문의 제출만으로 정산 금액, 계좌 또는 원장 잔액은 바뀌지 않습니다.</small>
              <button type="submit" className="dash-btn primary" disabled={sending}>
                {sending ? "접수 중…" : "문의 제출"}
              </button>
            </div>
          </form>
        </Card>

        <Card
          title="내 문의"
          sub={list.data ? `${list.data.total.toLocaleString("ko-KR")} 건 · 최근 순` : ""}
          action={
            <LiveBadge refreshedAt={list.refreshedAt} error={list.error} seconds={POLL / 1000} />
          }
        >
          {list.error && !list.data ? (
            <div className="dash-hint">{list.error}</div>
          ) : inquiries.length === 0 ? (
            <Empty tone="gray" title="아직 남긴 문의가 없습니다">
              문의를 남기면 여기에서 처리 상태와 은행 답변을 볼 수 있습니다.
            </Empty>
          ) : (
            <ul className="inq-cards">
              {inquiries.map((q) => (
                <li key={q.inquiryId} className="inq-card">
                  <div className="inq-card-head">
                    <b>
                      #{q.inquiryId} {INQUIRY_TYPES[q.type] ?? q.type}
                    </b>
                    <span
                      className={`status status-${(INQUIRY_STATUS[q.status] ?? ["", "blue"])[1]}`}
                    >
                      {(INQUIRY_STATUS[q.status] ?? [q.status])[0]}
                    </span>
                  </div>
                  <div className="meta">
                    {q.orderId
                      ? `${showMerchant && q.merchantName ? `${q.merchantName} · ` : ""}${q.orderId}`
                      : "일반 문의"}{" "}
                    · {kstTime(q.createdAt)} 접수
                  </div>
                  <p className="body">{q.content}</p>
                  {q.answer && (
                    <div className="inq-answer">
                      <b>은행 답변 · {kstTime(q.answeredAt)}</b>
                      {q.answer}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
