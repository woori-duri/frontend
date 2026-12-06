/**
 * 담당자: 김수아
 * 날짜: 2026-12-01
 * 기능: 승인 담당자에게 서버 업종명을 포함한 검토 대기 템플릿과 심사 이력을 표시합니다.
 */
import { canDecideTemplate, isApprover } from "../../utils/bankPermissions.js";
import * as d from "../../utils/safeReactData.js";
import { B, Head, Panel, status } from "../../components/ui/BankControls.jsx";
const { ind } = d;
export default function Page(state) {
  const { page, user, open, templates, pts, getP, db } = state;
  const templateIndustry = (template) => template.api_draft?.industry || ind(template.industry_id);
  if (page === "review" && isApprover(user)) {
    const history = db.review_history.slice().reverse();
    const ts = templates.filter((t) => t.status === "IN_REVIEW"),
      ps = pts.filter((t) => t.status === "IN_REVIEW");
    return (
      <>
        <Head title="심사·승인" desc="업종 및 플랫폼 템플릿의 승인 요청을 확인합니다." />
        <Panel>
          <h2>업종 템플릿 승인 대기 ({ts.length})</h2>
          {ts.map((t) => (
            <div className="between ref" key={t.template_id}>
              <span>
                {templateIndustry(t)?.industry_name || "업종 미확인"} {t.version}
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
