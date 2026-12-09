/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 도입 신청 목록의 상태 필터와 갱신을 유지하며 서버 페이지를 조회합니다.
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
 * 기능: 등록 담당 대시보드에서 도입 전 체험 화면으로 들어온 예비 플랫폼의 도입 신청(회사·담당자 연락처·체험 규칙·체험 요약)을 상태별로 보여 주고 연락함·종료로 처리합니다.
 */
import { useState } from "react";
import Pagination, { PageSizeSelect } from "../../../../components/ui/Pagination.jsx";
import { useLiveServerPagination } from "../../../../hooks/useServerPagination.js";
import {
  Card,
  Chips,
  Empty,
  LiveBadge,
  kstTime,
} from "../../../../components/dashboard/DashboardParts.jsx";
import { eok } from "../../../login/TrialSimulator.jsx";

const POLL = 10000;
const API = "/api/v1/platform-onboarding/requests";
const FILTERS = [
  ["OPEN", "새 신청"],
  ["CONTACTED", "연락함"],
  ["CLOSED", "종료"],
  ["ALL", "전체"],
];
const STATUS = {
  RECEIVED: ["새 신청", "blue"],
  CONTACTED: ["연락함", "orange"],
  CLOSED: ["종료", "purple"],
};

function trialText(json) {
  try {
    const t = JSON.parse(json ?? "{}");
    if (t.orderCount == null) return "체험 요약 없음";
    return `${t.source === "UPLOAD" ? "자체 거래 파일" : `예시 데이터 ${t.weeks ?? "-"}주`} · 거래 ${Number(t.orderCount).toLocaleString("ko-KR")} 건 · ${eok(t.orderAmount)}`;
  } catch {
    return "체험 요약 없음";
  }
}

export default function OnboardingRequestsCard() {
  const [status, setStatus] = useState("OPEN");
  const [error, setError] = useState("");
  const list = useLiveServerPagination(`${API}?status=${status}`, POLL);
  const counts = Object.fromEntries((list.data?.counts ?? []).map((c) => [c.status, c.count]));
  const countOf = (key) =>
    key === "OPEN"
      ? (counts.RECEIVED ?? 0)
      : key === "ALL"
        ? Object.values(counts).reduce((a, b) => a + b, 0)
        : (counts[key] ?? 0);
  const items = list.data?.items ?? [];

  /**
   * 담당자: 최종관
   * 날짜: 2026-12-06
   * 기능: 신청 한 건을 연락함 또는 종료로 바꾸고 목록을 다시 읽습니다. 서버가 거절하면 사유를 보여 줍니다.
   */
  async function act(id, next) {
    setError("");
    try {
      const response = await apiFetch(`${API}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "처리하지 못했습니다.");
      list.reload();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <Card
      title="도입 신청"
      sub="도입 전 체험 화면에서 예비 플랫폼이 남긴 신청입니다"
      action={<LiveBadge refreshedAt={list.refreshedAt} error={list.error} seconds={POLL / 1000} />}
    >
      <Chips
        items={FILTERS.map(([key, label]) => ({ key, label, count: countOf(key) }))}
        value={status}
        onChange={setStatus}
      />
      <div className="list-page-tools">
        <PageSizeSelect value={list.pageSize} onChange={list.setPageSize} disabled={list.loading} />
      </div>
      {(error || (list.error && !list.data)) && (
        <div className="dash-hint">{error || list.error}</div>
      )}
      {list.data && items.length === 0 ? (
        <Empty tone="green" title="해당하는 도입 신청이 없습니다" />
      ) : (
        <ul className="inq-cards">
          {items.map((r) => (
            <li key={r.requestId} className="inq-card">
              <div className="inq-card-head">
                <b>
                  #{r.requestId} {r.companyName} · {r.industryName}
                </b>
                <span className={`status status-${(STATUS[r.status] ?? ["", "blue"])[1]}`}>
                  {(STATUS[r.status] ?? [r.status])[0]}
                </span>
              </div>
              <div className="meta">
                {r.contactName} · {r.contactEmail}
                {r.contactPhone ? ` · ${r.contactPhone}` : ""} · {kstTime(r.createdAt)} 접수
              </div>
              <div className="meta">
                체험 규칙 {r.templateVersion} · {trialText(r.trialSummary)}
                {r.monthlyOrderCount != null
                  ? ` · 월 예상 주문 ${r.monthlyOrderCount.toLocaleString("ko-KR")} 건`
                  : ""}
              </div>
              {r.message && <p className="body">{r.message}</p>}
              {r.status !== "CLOSED" && (
                <div
                  className="actions"
                  style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}
                >
                  {r.status === "RECEIVED" && (
                    <button
                      type="button"
                      className="dash-btn primary"
                      onClick={() => act(r.requestId, "CONTACTED")}
                    >
                      연락함으로 표시
                    </button>
                  )}
                  <button
                    type="button"
                    className="dash-btn"
                    onClick={() => act(r.requestId, "CLOSED")}
                  >
                    종료
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <Pagination
        {...list}
        onChange={list.setPage}
        itemCount={items.length}
        disabled={list.loading}
      />
    </Card>
  );
}
