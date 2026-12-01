/**
 * 담당자: 김수아
 * 날짜: 2026-12-01
 * 기능: 승인 담당자가 DB의 업종 검토본을 조회하고 승인하도록 연결합니다.
 */
import { useEffect, useState } from "react";
import { canDecideTemplate, isApprover } from "../../utils/bankPermissions.js";
import * as d from "../../utils/safeReactData.js";
import { B, Head, Panel, status } from "../../components/ui/BankControls.jsx";
const { ind } = d;
export default function Page(state) {
  const { page, user, open, templates, pts, getP, db } = state;
  const [dbReviews, setDbReviews] = useState([]);
  const [apiError, setApiError] = useState("");
  const [busyId, setBusyId] = useState(null);
  useEffect(() => {
    if (page !== "review" || !isApprover(user)) return;
    let active = true;
    fetch("/api/v1/industry-templates?status=IN_REVIEW")
      .then(async (response) => {
        if (!response.ok) throw new Error("DB 승인 대기 목록을 불러오지 못했습니다.");
        return response.json();
      })
      .then((rows) => {
        if (active) {
          setDbReviews(rows);
          setApiError("");
        }
      })
      .catch((error) => {
        if (active) setApiError(error.message);
      });
    return () => {
      active = false;
    };
  }, [page, user]);
  /**
   * 담당자: 김수아
   * 날짜: 2026-12-01
   * 기능: 검토 중인 업종 템플릿을 승인 API로 처리하고 DB 목록에서 제거합니다.
   */
  async function approveDbTemplate(template) {
    setBusyId(template.template_id);
    setApiError("");
    try {
      const response = await fetch(`/api/v1/industry-templates/${template.template_id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approver_id: user.user_id, approved: true }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "승인에 실패했습니다.");
      if (result.status !== "APPROVED") throw new Error("승인 상태를 확인하지 못했습니다.");
      setDbReviews((rows) => rows.filter((row) => row.template_id !== template.template_id));
    } catch (error) {
      setApiError(error.message);
    } finally {
      setBusyId(null);
    }
  }
  if (page === "review" && isApprover(user)) {
    const history = db.review_history.slice().reverse();
    const ts = templates.filter((t) => t.status === "IN_REVIEW"),
      ps = pts.filter((t) => t.status === "IN_REVIEW");
    return (
      <>
        <Head title="심사·승인" desc="업종 및 플랫폼 템플릿의 승인 요청을 확인합니다." />
        <Panel>
          <h2>DB 업종 템플릿 승인 대기 ({dbReviews.length})</h2>
          {apiError && (
            <p className="error" role="alert">
              {apiError}
            </p>
          )}
          {dbReviews.map((template) => (
            <div className="between ref" key={template.template_id}>
              <span>
                {ind(template.industry_id)?.industry_name || template.industry_id}{" "}
                {template.version}
              </span>
              <B disabled={busyId !== null} onClick={() => approveDbTemplate(template)}>
                {busyId === template.template_id ? "승인 중…" : "승인"}
              </B>
            </div>
          ))}
          {!dbReviews.length && !apiError && <p className="empty">DB 승인 대기 건이 없습니다.</p>}
        </Panel>
        <Panel>
          <h2>시연용 업종 템플릿 승인 대기 ({ts.length})</h2>
          {ts.map((t) => (
            <div className="between ref" key={t.template_id}>
              <span>
                {ind(t.industry_id).industry_name} {t.version}
              </span>
              <B onClick={() => open(t)}>{canDecideTemplate(user, t) ? "검토" : "조회"}</B>
            </div>
          ))}
          {!ts.length && <p className="empty">승인 대기 건이 없습니다.</p>}
        </Panel>
        <Panel>
          <h2>플랫폼 템플릿 승인 대기 ({ps.length})</h2>
          {ps.map((t) => (
            <div className="between ref" key={t.platform_template_id}>
              <span>
                {getP(t.platform_id).platform_name} {t.version}
              </span>
              <B onClick={() => open(t, "platform")}>
                {canDecideTemplate(user, t) ? "검토" : "조회"}
              </B>
            </div>
          ))}
          {!ps.length && <p className="empty">승인 대기 건이 없습니다.</p>}
        </Panel>
        <Panel>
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
                        {entry.subject} {entry.version}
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
            <p className="empty">기록된 심사 이력이 없습니다.</p>
          )}
        </Panel>
      </>
    );
  }
  return null;
}
