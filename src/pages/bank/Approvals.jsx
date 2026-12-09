/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 승인 요청을 클릭하기 전에는 선택하지 않고 업종·플랫폼 헤더와 큰 본문으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 승인 대기 목록은 선택 상태를 강조하고 심사 이력은 반려 상태를 표시합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 검토 요청과 심사 이력을 각각 페이지별로 탐색합니다.
 */
import Pagination, { PageSizeSelect } from "../../components/ui/Pagination.jsx";
import useListPagination from "../../hooks/useListPagination.js";
/** 담당자: 최윤하 / 날짜: 2026-12-07 / 기능: 기존 업종·플랫폼 승인 요청 구분을 복원하고 상세 검토와 이력 탭을 유지합니다. */
import { useState } from "react";
import { canDecideTemplate, isApprover } from "../../utils/bankPermissions.js";
import * as d from "../../utils/safeReactData.js";
import { B, Head, status } from "../../components/ui/BankControls.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
const { ind } = d;

export default function Page(state) {
  const { page, user, open, templates, pts, getP, db } = state;
  const [tab, setTab] = useState("pending");
  const [selectedId, setSelectedId] = useState(null);
  const history = db.review_history.slice().reverse();
  const industryRequests = templates
    .filter((item) => item.status === "IN_REVIEW")
    .map((item) => ({
      id: `industry-${item.template_id}`,
      type: "업종 템플릿",
      name:
        item.api_draft?.industry?.industry_name ||
        ind(item.industry_id)?.industry_name ||
        "업종 미확인",
      item,
      detail: "정산 기준 · 수수료 정책 · 관련 법령 근거",
      onOpen: () => open(item),
    }));
  const platformRequests = pts
    .filter((item) => item.status === "IN_REVIEW")
    .map((item) => ({
      id: `platform-${item.platform_template_id}`,
      type: "플랫폼 템플릿",
      name: getP(item.platform_id)?.platform_name || "플랫폼 미확인",
      item,
      detail: "계약 조건 · 지급 계좌 · 상속 정책",
      onOpen: () => open(item, "platform"),
    }));
  const requests = [...industryRequests, ...platformRequests];
  const pending = useListPagination(requests.length, tab);
  const historyPage = useListPagination(history.length, tab);
  if (page !== "review" || !isApprover(user)) return null;
  const visibleRequests = requests.slice(pending.start, pending.end);
  const selected = visibleRequests.find((item) => item.id === selectedId) ?? null;
  return (
    <div className="review-workspace">
      <Head title="심사·승인" desc="처리할 요청을 확인하고 근거와 변경 내용을 검토합니다." />
      <div className="review-summary">
        <div>
          <span>처리해야 할 심사</span>
          <strong>{requests.length} 건</strong>
          <small>
            업종 템플릿 {industryRequests.length} 건 · 플랫폼 템플릿 {platformRequests.length} 건
          </small>
        </div>
        <p>요청을 선택하면 검토할 항목과 버전을 확인할 수 있습니다.</p>
      </div>
      <Tabs
        items={[
          ["pending", `승인 대기 ${requests.length}`],
          ["history", "심사 이력"],
        ]}
        value={tab}
        onChange={setTab}
        label="심사 업무 보기"
      />
      {tab === "pending" ? (
        <div className={`review-columns${selected ? "" : " review-columns--empty"}`}>
          <section className="review-list" aria-label="검토 요청 목록">
            <div className="list-page-tools">
              <h2>검토 요청</h2>
              <PageSizeSelect value={pending.pageSize} onChange={pending.setPageSize} />
            </div>
            {[
              ["업종 템플릿", industryRequests],
              ["플랫폼 템플릿", platformRequests],
            ].map(([label, group]) => {
              const visibleGroup = visibleRequests.filter((request) => request.type === label);
              if (group.length && !visibleGroup.length) return null;
              return (
                <section
                  className="review-group"
                  key={label}
                  data-request-kind={label === "업종 템플릿" ? "industry" : "platform"}
                  aria-label={`${label} 승인 대기`}
                >
                  <h3>
                    <strong>
                      {label === "업종 템플릿" ? "업종 승인 대기" : "플랫폼 승인 대기"}
                    </strong>
                    <span className="review-group-count">{group.length} 건</span>
                  </h3>
                  {group.length ? (
                    visibleGroup.map((request) => (
                      <button
                        key={request.id}
                        type="button"
                        className={selected?.id === request.id ? "selected" : ""}
                        onClick={() => setSelectedId(request.id)}
                      >
                        <span>
                          <span className="review-request-name">
                            <span className="review-request-kind">
                              {label === "업종 템플릿" ? "업종" : "플랫폼"}
                            </span>
                            <strong>{request.name}</strong>
                          </span>
                          <span className="review-version">{request.item.version}</span>
                        </span>
                        <span aria-hidden="true">›</span>
                      </button>
                    ))
                  ) : (
                    <p className="review-group-empty">승인 대기 건이 없습니다.</p>
                  )}
                </section>
              );
            })}
            <Pagination
              total={requests.length}
              page={pending.page}
              pageSize={pending.pageSize}
              onChange={pending.setPage}
            />
          </section>
          {selected && (
            <section className="review-detail" aria-label="선택한 검토 요청">
              <div className="review-detail-top">
                <span>{selected.type}</span>
                <span className="review-pending">검토 대기</span>
              </div>
              <h2>{selected.name}</h2>
              <p className="review-version">{selected.item.version}</p>
              <div className="review-checklist">
                <h3>검토 항목</h3>
                <p>{selected.detail}</p>
              </div>
              <B primary onClick={selected.onOpen}>
                {canDecideTemplate(user, selected.item) ? "상세 검토 시작" : "상세 조회"}
              </B>
            </section>
          )}
        </div>
      ) : (
        <section className="review-history">
          <div className="list-page-tools">
            <h2>심사 이력</h2>
            <PageSizeSelect value={historyPage.pageSize} onChange={historyPage.setPageSize} />
          </div>
          {history.length ? (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>템플릿</th>
                    <th>처리</th>
                    <th>담당자</th>
                    <th>처리 시각</th>
                    <th>반려 사유</th>
                  </tr>
                </thead>
                <tbody>
                  {history.slice(historyPage.start, historyPage.end).map((entry) => (
                    <tr
                      key={entry.event_id}
                      data-work-attention={
                        entry.action === "REJECTED" ? "history-error" : undefined
                      }
                    >
                      <td>
                        {entry.subject} <small className="review-version">{entry.version}</small>
                      </td>
                      <td>{entry.action === "SUBMITTED" ? "승인 요청" : status[entry.action]}</td>
                      <td>{entry.actor_name}</td>
                      <td>
                        {new Date(entry.occurred_at).toLocaleString("ko-KR", {
                          timeZone: "Asia/Seoul",
                        })}
                      </td>
                      <td>{entry.reason || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="review-empty">기록된 심사 이력이 없습니다.</p>
          )}
          <Pagination
            total={history.length}
            page={historyPage.page}
            pageSize={historyPage.pageSize}
            onChange={historyPage.setPage}
          />
        </section>
      )}
    </div>
  );
}
