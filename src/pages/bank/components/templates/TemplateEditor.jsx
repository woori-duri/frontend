/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 업종 템플릿의 법령 근거·정책 편집과 승인·반려·새 버전 생성을 표시합니다.
 */
import * as d from "../../../../utils/safeReactData.js";
import { summary } from "../../../../utils/bankPolicy.js";
import { Chip, B, F, Head, Panel, status } from "../../../../components/ui/BankControls.jsx";
import Rules from "../../../../components/settlement/PolicyRules.jsx";
const { ind, clone, uid } = d;
export default function TemplateEditor(state) {
  const {
    db,
    edit,
    setEdit,
    filter,
    why,
    setWhy,
    writer,
    approver,
    go,
    open,
    saveIndustry,
    decideIndustry,
    templates,
    p,
  } = state;

  let i = ind(edit.industry_id),
    locked = !writer || ["APPROVED", "IN_REVIEW"].includes(edit.status);
  return (
    <>
      <Head
        title={i.industry_name + " 정산 템플릿"}
        desc="업종별 정산 기준 및 법령 근거 검토"
        action={<B onClick={() => go("industry")}>목록으로</B>}
      />
      <div className="policy-layout industry-layout">
        <aside className="law-sidebar">
          <Panel>
            <h2>법령 및 근거 자료</h2>
            <div className="law-ai-note">
              AI 법령 매핑 안내
              <br />
              <span>은행 담당자가 표준 템플릿 값을 검토 후 등록합니다.</span>
            </div>
            <div className="law-list">
              {edit.law_refs.map((r, n) => {
                let l = db.law.find((x) => x.law_id === r.law_id);
                return (
                  <details className="law-card" key={r.law_id} open={n === 0}>
                    <summary>
                      <span className="law-number">{n + 1}</span>
                      <span>
                        <b>{l.law_name}</b>
                        <small>
                          {l.provision} · {l.version_label}
                        </small>
                      </span>
                    </summary>
                    <p>{l.source_text}</p>
                    {l.source_url && (
                      <a href={l.source_url} target="_blank" rel="noreferrer">
                        근거 상세 조회 ↗
                      </a>
                    )}
                  </details>
                );
              })}
            </div>
          </Panel>
        </aside>
        <div className="policy-main">
          <section className="template-summary">
            <div>
              <span className="industry-code">업종 코드: {i.industry_code}</span>
              <h2>{i.industry_name} 정산 템플릿</h2>
            </div>
            <div className="summary-meta">
              <Chip s={edit.status} />
              <span>버전 {edit.version}</span>
            </div>
          </section>
          {edit.rejection_reason && <p className="note warn">{edit.rejection_reason}</p>}
          <Rules p={edit} i={i} onChange={setEdit} locked={locked} />
          {edit.status === "IN_REVIEW" && approver && (
            <F label="반려 사유">
              <textarea value={why} onChange={(e) => setWhy(e.target.value)} />
            </F>
          )}
          <div className="actions">
            {writer && !locked && (
              <>
                <B onClick={() => saveIndustry(false)}>초안 저장</B>
                <B primary onClick={() => saveIndustry(true)}>
                  승인 요청
                </B>
              </>
            )}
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
                  })
                }
              >
                새 버전 초안
              </B>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
