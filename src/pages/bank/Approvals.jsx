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
  if (page !== "review" || !isApprover(user)) return null;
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
  const selected = requests.find((item) => item.id === selectedId) ?? requests[0];
  return (
    <div className="review-workspace">
      <Head title="심사·승인" desc="처리할 요청을 확인하고 근거와 변경 내용을 검토합니다." />
      <div className="review-summary">
        <div>
          <span>처리해야 할 심사</span>
          <strong>{requests.length}건</strong>
          <small>
            업종 템플릿 {industryRequests.length}건 · 플랫폼 템플릿 {platformRequests.length}건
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
            <h2>검토 요청</h2>
            {[
              ["업종 템플릿", industryRequests],
              ["플랫폼 템플릿", platformRequests],
            ].map(([label, group]) => (
              <section className="review-group" key={label} aria-label={`${label} 승인 대기`}>
                <h3>
                  {label} 승인 대기 <span>{group.length}건</span>
                </h3>
                {group.length ? (
                  group.map((request) => (
                    <button
                      key={request.id}
                      type="button"
                      className={selected.id === request.id ? "selected" : ""}
                      onClick={() => setSelectedId(request.id)}
                    >
                      <span>
                        <strong>{request.name}</strong>
                        <span className="review-version">{request.item.version}</span>
                      </span>
                      <span aria-hidden="true">›</span>
                    </button>
                  ))
                ) : (
                  <p className="review-group-empty">승인 대기 건이 없습니다.</p>
                )}
              </section>
            ))}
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
          <h2>심사 이력</h2>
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
                  {history.map((entry) => (
                    <tr key={entry.event_id}>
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
        </section>
      )}
    </div>
  );
}
