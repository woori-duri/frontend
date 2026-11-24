/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 원본 업종 및 플랫폼 템플릿의 승인 대기 목록을 표시합니다.
 */
import * as d from "../../utils/safeReactData.js";
import { B, Head, Panel, status } from "../../components/ui/BankControls.jsx";
const { ind } = d;
export default function Page(state) {
  const { page, filter, open, templates, pts, getP, p } = state;
  if (page === "review") {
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
                {ind(t.industry_id).industry_name} {t.version}
              </span>
              <B onClick={() => open(t)}>검토</B>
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
              <B onClick={() => open(t, "platform")}>검토</B>
            </div>
          ))}
          {!ps.length && <p className="empty">승인 대기 건이 없습니다.</p>}
        </Panel>
      </>
    );
  }
  return null;
}
