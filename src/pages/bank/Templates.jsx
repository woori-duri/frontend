/**
 * 담당자: 김수아
 * 날짜: 2026-11-30
 * 기능: 서비스 설명을 백엔드 AI 초안 API에 전달하고 생성 결과를 엽니다.
 */
import { useState } from "react";
import * as d from "../../utils/safeReactData.js";
import { readIndustryDraftDescription } from "../../utils/industryDraftDescription.js";
import { Chip, B, Input, Head, Panel, Metrics, status } from "../../components/ui/BankControls.jsx";
const { ind } = d;
import AiDraftDialog from "./components/templates/AiDraftDialog.jsx";
import TemplateEditor from "./components/templates/TemplateEditor.jsx";
import AiDraftReview from "./components/templates/AiDraftReview.jsx";

export default function Page(state) {
  const [aiOpen, setAiOpen] = useState(false);
  const [apiDraft, setApiDraft] = useState(null);
  const {
    page,
    view,
    setView,
    q,
    setQ,
    filter,
    setFilter,
    writer,
    open,
    templates,
    platforms,
    registerSubmittedIndustry,
  } = state;
  /**
   * 담당자: 김수아
   * 날짜: 2026-11-29
   * 기능: 서비스 설명에서 확인한 업종과 명시된 거래 확정 기준으로 새 버전의 초안을 엽니다.
   */
  async function createAiDraft(description) {
    if (!writer) return "작성 담당자만 초안을 만들 수 있습니다.";
    if (!description.trim()) return "업종이나 운영하는 서비스를 설명해 주세요.";
    const { matches } = readIndustryDraftDescription(description);
    if (matches.length === 0) {
      return "숙박, 여행, 의약품, 항공, 문화, 배달 중 해당하는 업종을 설명에 포함해 주세요.";
    }
    if (matches.length > 1) {
      return "여러 업종이 확인됐습니다. 첫 줄에 ‘업종: 숙박’처럼 초안을 만들 업종을 적어 주세요.";
    }

    const [industry] = matches;
    try {
      const response = await fetch("/api/v1/industry-templates/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          industry_name: industry.industry_name === "문화" ? "문화·공연" : industry.industry_name,
          description,
        }),
      });
      const draft = await response.json();
      if (!response.ok) return draft.message || "AI 초안 생성에 실패했습니다.";
      setAiOpen(false);
      setApiDraft(draft);
      setView("edit");
      return "";
    } catch {
      return "백엔드 연결을 확인해 주세요.";
    }
  }
  if (page === "industry" && apiDraft) {
    return (
      <AiDraftReview
        draft={apiDraft}
        onSubmitted={registerSubmittedIndustry}
        onBack={() => {
          setApiDraft(null);
          setView("list");
        }}
      />
    );
  }
  if (page === "industry" && view !== "edit") {
    let rows = templates.filter(
      (t) =>
        (filter === "all" || t.status === filter) &&
        `${ind(t.industry_id).industry_name} ${t.version}`.includes(q),
    );
    return (
      <>
        <Head
          title="업종 템플릿 관리"
          desc="법령 근거를 활용하여 업종별 정산 기준을 작성하고 승인합니다."
          action={
            <span title={writer ? undefined : "작성 담당자만 사용할 수 있습니다."}>
              <B primary disabled={!writer} onClick={() => setAiOpen(true)}>
                ＋ AI 초안 만들기
              </B>
            </span>
          }
        />
        {aiOpen && <AiDraftDialog onDismiss={() => setAiOpen(false)} onCreate={createAiDraft} />}
        <Metrics
          items={[
            [
              "운영 중인 업종",
              new Set(templates.filter((t) => t.status === "APPROVED").map((t) => t.industry_id))
                .size,
            ],
            ["승인 검토 대기", templates.filter((t) => t.status === "IN_REVIEW").length],
            ["등록 플랫폼", platforms.length],
          ]}
        />
        <Panel>
          <div className="between">
            <h2>템플릿 목록</h2>
            <span className="count">총 {rows.length}건</span>
          </div>
          <div className="tabs">
            {["all", "IN_REVIEW", "APPROVED", "REJECTED"].map((s) => (
              <button className={filter === s ? "active" : ""} key={s} onClick={() => setFilter(s)}>
                {status[s] || "전체"}
              </button>
            ))}
          </div>
          <div className="filters">
            <Input value={q} onChange={setQ} placeholder="업종명 또는 버전 검색" />
          </div>
          <div className="template-rows">
            {rows.map((t) => (
              <button className="template-btn" key={t.template_id} onClick={() => open(t)}>
                <span className="domainicon">
                  {t.industry_id === 1 ? "✚" : t.industry_id === 2 ? "✈" : "▤"}
                </span>
                <span>
                  <strong>{ind(t.industry_id).industry_name}</strong>
                  <span className="code">
                    {ind(t.industry_id).industry_code} · {t.version}
                  </span>
                </span>
                <Chip s={t.status} />
                <span>›</span>
              </button>
            ))}
          </div>
        </Panel>
      </>
    );
  }
  if (page === "industry" && view === "edit") {
    if (state.edit?.api_managed) {
      return (
        <AiDraftReview
          key={state.edit.backend_template_id}
          draft={state.edit.api_draft}
          onSubmitted={
            state.writer && state.edit.status === "REJECTED"
              ? state.registerSubmittedIndustry
              : undefined
          }
          onBack={() => state.go(state.user?.role === "APPROVER" ? "review" : "industry")}
          onDecide={state.decideIndustry}
          canDecide={state.user?.role === "APPROVER" && state.edit.status === "IN_REVIEW"}
          canManage={state.user?.role === "APPROVER" && state.edit.status === "APPROVED"}
          reviewerId={state.user?.user_id}
          onChanged={state.refreshIndustryTemplates}
          onDeleted={() => state.afterIndustryDeletion(state.edit.template_id)}
        />
      );
    }
    return <TemplateEditor {...state} />;
  }
  return null;
}
