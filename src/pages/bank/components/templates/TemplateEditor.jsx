/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 업종 상세의 반려 및 검토 메타데이터에 업무 강조를 적용합니다.
 */
import { templateAttention } from "../../../../utils/bankAttention.js";
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 업종 정산 정책 상세에 공통 본문 제목과 우측 심사 액션을 배치합니다.
 */
/**
 * 담당자: 김수아
 * 날짜: 2026-12-08
 * 기능: 정산 템플릿의 제목, 메타데이터, 정책 및 법령을 하나의 문서 영역에 배치합니다.
 */
/**
 * 담당자: 김수아
 * 날짜: 2026-12-01
 * 기능: 여섯 업종의 템플릿을 시뮬레이션 없이 편집하고 승인 흐름을 연결합니다.
 */
import { useRef, useState } from "react";
import {
  bankRoleLabel,
  canDecideTemplate,
  canEditTemplate,
} from "../../../../utils/bankPermissions.js";
import * as d from "../../../../utils/safeReactData.js";
import { Chip, B, F, status as templateStatus } from "../../../../components/ui/BankControls.jsx";
import Rules from "../../../../components/settlement/PolicyRules.jsx";
import { IndustryTemplateBack, IndustryTemplateList } from "./IndustryTemplateHeader.jsx";
import EvidencePanel from "./EvidencePanel.jsx";
import RejectionDialog from "./RejectionDialog.jsx";
const { ind, clone, uid } = d;
export default function TemplateEditor(state) {
  const {
    db,
    edit,
    setEdit,
    why,
    setWhy,
    writer,
    user,
    logout,
    beginIndustryDraft,
    go,
    saveIndustry,
    decideIndustry,
    templates,
  } = state;

  const evidence = useRef(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const i = ind(edit.industry_id),
    locked = !canEditTemplate(user, edit);
  const canDecide = canDecideTemplate(user, edit);
  const reviewKeys = d.keys.filter((key) => key !== "custom_fields");
  const reviewed = edit.ui_fields?.reviewed || {};
  const pending =
    edit.status === "APPROVED" ? 0 : reviewKeys.filter((key) => !reviewed[key]).length;
  const industryCode = i.industry_id === 3 ? "HTL-01" : i.industry_code;
  const modifiedAt = edit.updated_at || edit.approved_at || edit.created_at;
  /**
   * 담당자: 김수아
   * 날짜: 2026-11-29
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
   * 담당자: 김수아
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
  const reviewStatus = (
    <span className={pending ? "chip inherited" : "chip ok"} aria-live="polite">
      {pending > 0 && <span className="proposal-dot" aria-hidden="true" />}
      {pending ? `AI 제안 ${pending} 건 검토 대기` : "✓ 전체 항목 검토 완료"}
    </span>
  );
  const reviewActions = (
    <>
      {reviewStatus}
      {!locked && pending > 0 && <B onClick={() => markReviewed(reviewKeys)}>AI 제안 검토 표시</B>}
      {!locked && (
        <>
          <B onClick={() => saveIndustry(false)}>초안 저장</B>
          <B primary onClick={() => saveIndustry(true)}>
            {edit.status === "REJECTED" ? "재승인 요청" : "승인 요청"}
          </B>
        </>
      )}
    </>
  );
  /**
   * 담당자: 김수아
   * 날짜: 2026-11-29
   * 기능: 승인된 정책을 복사해 다음 버전의 업종 초안을 엽니다.
   */
  function createNextVersion() {
    const latest = Math.max(
      ...templates
        .filter((t) => t.industry_id === i.industry_id)
        .map((t) => Number(t.version.slice(1).split(".")[0])),
    );
    beginIndustryDraft({
      ...clone(edit),
      template_id: uid(),
      version: `v${latest + 1}.0`,
      status: "DRAFT",
      approved_by: null,
      approved_at: null,
      rejection_reason: null,
      updated_at: null,
      created_at: d.now(),
      ui_fields: { ...edit.ui_fields, reviewed: {} },
    });
  }

  return (
    <div className="industry-editor-page industry-template-editor industry-template-detail industry-detail-in-workspace">
      <div className="industry-template-workspace">
        {state.detailReturnPage === "review" && (
          <IndustryTemplateBack go={go} onBack={state.returnFromDetail} />
        )}
        <div className="industry-template-document">
          <section className="template-summary industry-template-summary">
            <div className="industry-template-intro">
              <div className="industry-template-summary-title">
                <h1>{i.industry_name} 정산 템플릿</h1>
              </div>
              <p>
                {i.industry_name} 플랫폼 및 입점 가맹점 간 에스크로 정산 배분·지급기한·환불 공제율
                표준 규칙을 정의합니다.
              </p>
            </div>
            <div className="industry-template-header-actions">
              <IndustryTemplateList go={go} />
              {reviewActions}
              {canDecide && (
                <>
                  <B onClick={() => setRejectOpen(true)}>반려</B>
                  <B primary onClick={() => decideIndustry(true)}>
                    승인
                  </B>
                </>
              )}
            </div>
            <div
              className="industry-template-context"
              data-work-attention={templateAttention(edit.status)}
            >
              <div className="industry-template-meta">
                <span>업종 코드: {industryCode}</span>
                <span>{edit.version}</span>
                <Chip s={edit.status} />
              </div>
              <div className="summary-meta">
                <div>
                  <span>최종 수정일</span>
                  <strong>
                    {modifiedAt ? (
                      <time dateTime={modifiedAt}>
                        {new Date(modifiedAt)
                          .toLocaleDateString("ko-KR", {
                            timeZone: "Asia/Seoul",
                            year: "numeric",
                            month: "2-digit",
                            day: "2-digit",
                          })
                          .replace(/\s/g, "")
                          .replace(/\.$/, "")}
                      </time>
                    ) : (
                      "작성 중"
                    )}
                  </strong>
                </div>
                <span className="summary-divider" aria-hidden="true" />
                <div>
                  <span>통화 / 정산단위</span>
                  <strong>KRW (원단위 절사)</strong>
                </div>
              </div>
              <div className="template-flow-bar">
                <div>
                  <b className="template-flow-status">
                    {templateStatus[edit.status]} · {edit.version}
                  </b>
                  <span className="industry-template-role">
                    {user.name} · {bankRoleLabel(user)}
                  </span>
                  <span className="muted">실제 AI·법령 API 미연결</span>
                </div>
                <div>
                  {edit.status === "APPROVED" && (
                    <B primary onClick={() => go("platform")}>
                      플랫폼에서 확인
                    </B>
                  )}
                  {writer && edit.status === "APPROVED" && (
                    <B onClick={createNextVersion}>새 버전 초안</B>
                  )}
                  <B onClick={() => go("platform")}>플랫폼 관리</B>
                  <B onClick={logout}>로그아웃</B>
                </div>
              </div>
            </div>
          </section>
          <div className="policy-layout industry-layout">
            <div className="policy-main">
              {edit.rejection_reason && <p className="note warn">{edit.rejection_reason}</p>}
              <section className="industry-policy-section">
                <div className="industry-policy-heading">
                  <h2>기본 정산 · 수수료 규칙</h2>
                  <p>
                    파란색 테두리 항목은 목업의 시연용 제안값입니다. 실제 AI·공식 법령 검증 결과가
                    아닙니다.
                  </p>
                </div>
                <Rules
                  p={edit}
                  i={i}
                  onChange={changePolicy}
                  locked={locked}
                  templateLayout
                  onOpenEvidence={(number) => evidence.current.open(number)}
                />
              </section>
            </div>
            <aside className="law-sidebar">
              <EvidencePanel ref={evidence} references={edit.law_refs} laws={db.law} industry={i} />
            </aside>
          </div>
        </div>
      </div>
      {rejectOpen && (
        <RejectionDialog
          onDismiss={() => setRejectOpen(false)}
          onSubmit={(reason) => {
            decideIndustry(false, reason);
            setRejectOpen(false);
          }}
        />
      )}
    </div>
  );
}
