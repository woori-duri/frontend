/**
 * 담당자: 김다윤
 * 날짜: 2026-11-26
 * 기능: 목업의 근거 패널·AI 검토·정산 미리보기와 업종 템플릿 승인 흐름을 연결합니다.
 */
import * as d from "../../../../utils/safeReactData.js";
import { Chip, B, F, Head } from "../../../../components/ui/BankControls.jsx";
import Rules from "../../../../components/settlement/PolicyRules.jsx";
import TemplatePreview from "./TemplatePreview.jsx";
import EvidencePanel from "./EvidencePanel.jsx";
const { ind, clone, uid } = d;
export default function TemplateEditor(state) {
  const {
    db,
    edit,
    setEdit,
    why,
    setWhy,
    writer,
    approver,
    go,
    saveIndustry,
    decideIndustry,
    templates,
  } = state;

  let i = ind(edit.industry_id),
    locked = !writer || ["APPROVED", "IN_REVIEW"].includes(edit.status);
  const reviewKeys = d.keys.filter((key) => key !== "custom_fields");
  const reviewed = edit.ui_fields?.reviewed || {};
  const pending =
    edit.status === "APPROVED" ? 0 : reviewKeys.filter((key) => !reviewed[key]).length;
  const industryCode = i.industry_id === 3 ? "HTL-01" : i.industry_code;
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-26
   * 기능: 변경한 정책 카드의 담당자 검토 표시를 템플릿 초안에 함께 기록합니다.
   */
  function changePolicy(next) {
    const changed = reviewKeys.filter(
      (key) => JSON.stringify(next[key]) !== JSON.stringify(edit[key]),
    );
    setEdit({
      ...next,
      ui_fields: {
        ...next.ui_fields,
        reviewed: { ...reviewed, ...Object.fromEntries(changed.map((key) => [key, true])) },
      },
    });
  }
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-26
   * 기능: 선택한 AI 제안 항목에 담당자 검토 완료 표시를 기록합니다.
   */
  const markReviewed = (keys) =>
    setEdit({
      ...edit,
      ui_fields: {
        ...edit.ui_fields,
        reviewed: { ...reviewed, ...Object.fromEntries(keys.map((key) => [key, true])) },
      },
    });
  return (
    <div className="industry-editor-page">
      <Head
        title={i.industry_name + " 정산 템플릿"}
        desc="업종별 정산 기준 및 법령 근거 검토"
        action={<B onClick={() => go("industry")}>목록으로</B>}
      />
      <section className="template-flow-bar">
        <div>
          <Chip s={edit.status} />
          <b>{edit.version}</b>
          <span className="muted">실제 AI·법령 API 미연결</span>
        </div>
        <div>
          <span className="chip inherited" aria-live="polite">
            {pending ? `AI 제안 ${pending}건 검토 대기` : "제안 검토 완료"}
          </span>
          {!locked && <B onClick={() => markReviewed(reviewKeys)}>AI 제안 검토 표시</B>}
          {writer && !locked && (
            <>
              <B onClick={() => saveIndustry(false)}>초안 저장</B>
              <B primary onClick={() => saveIndustry(true)}>
                승인 요청
              </B>
            </>
          )}
          {edit.status === "APPROVED" && <B onClick={() => go("platform")}>플랫폼에서 확인</B>}
        </div>
      </section>
      <div className="policy-layout industry-layout">
        <aside className="law-sidebar">
          <div id="industry-evidence-panel">
            <EvidencePanel references={edit.law_refs} laws={db.law} industryId={i.industry_id} />
          </div>
        </aside>
        <div className="policy-main">
          <section
            className={
              "template-summary" + (i.industry_id === 3 ? " accommodation-template-summary" : "")
            }
          >
            <div>
              {i.industry_id === 3 ? (
                <div className="accommodation-summary-title">
                  <span className="industry-code">업종 코드: {industryCode}</span>
                  <h2>
                    {i.industry_name} 정산 템플릿 {edit.version}
                  </h2>
                  <Chip s={edit.status} />
                </div>
              ) : (
                <>
                  <span className="industry-code">업종 코드: {industryCode}</span>
                  <h2>
                    {i.industry_name} 정산 템플릿 {edit.version}
                  </h2>
                </>
              )}
              <p>
                {i.industry_id === 3
                  ? "숙박 플랫폼 및 입점 가맹점 간 에스크로 정산 배분·지급기한·환불 공제율 표준 규칙을 정의합니다."
                  : `${i.industry_name} 플랫폼 및 입점 가맹점 간 에스크로 정산 배분·지급기한·환불 처리 기준을 정의합니다.`}
              </p>
            </div>
            <div className="summary-meta">
              <div>
                <span>최종 수정일</span>
                <strong>
                  {edit.updated_at || edit.approved_at
                    ? new Date(edit.updated_at || edit.approved_at).toLocaleDateString("ko-KR", {
                        timeZone: "Asia/Seoul",
                      })
                    : "작성 중"}
                </strong>
              </div>
              {i.industry_id !== 3 && (
                <>
                  <span className="summary-divider" aria-hidden="true" />
                  <div>
                    <span>템플릿 상태</span>
                    <Chip s={edit.status} />
                  </div>
                </>
              )}
              <span className="summary-divider" aria-hidden="true" />
              <div>
                <span>통화 / 정산단위</span>
                <strong>KRW (원단위 절사)</strong>
              </div>
            </div>
          </section>
          {edit.rejection_reason && <p className="note warn">{edit.rejection_reason}</p>}
          <section className="industry-policy-section">
            <div className="industry-policy-heading">
              <h2>기본 정산 · 수수료 규칙</h2>
              <p>
                파란색 테두리 항목은 목업의 시연용 제안값입니다. 실제 AI·공식 법령 검증 결과가
                아닙니다.
              </p>
            </div>
            <Rules p={edit} i={i} onChange={changePolicy} locked={locked} />
          </section>
          {edit.status === "IN_REVIEW" && approver && (
            <F label="반려 사유">
              <textarea value={why} onChange={(e) => setWhy(e.target.value)} />
            </F>
          )}
          {((approver && edit.status === "IN_REVIEW") ||
            (writer && edit.status === "APPROVED")) && (
            <div className="actions">
              {approver && edit.status === "IN_REVIEW" && (
                <>
                  <B onClick={() => decideIndustry(false)}>반려</B>
                  <B primary onClick={() => decideIndustry(true)}>
                    승인
                  </B>
                </>
              )}
              {writer && edit.status === "APPROVED" && (
                <B
                  primary
                  onClick={() =>
                    setEdit({
                      ...clone(edit),
                      template_id: uid(),
                      version:
                        "v" +
                        (Math.max(
                          ...templates
                            .filter((t) => t.industry_id === i.industry_id)
                            .map((t) => Number(t.version.slice(1).split(".")[0])),
                        ) +
                          1) +
                        ".0",
                      status: "DRAFT",
                      approved_by: null,
                      approved_at: null,
                      ui_fields: { ...edit.ui_fields, reviewed: {} },
                    })
                  }
                >
                  새 버전 초안
                </B>
              )}
            </div>
          )}
        </div>
      </div>
      <TemplatePreview policy={edit} industry={i} />
    </div>
  );
}
