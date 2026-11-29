/**
 * 담당자: 김다윤
 * 날짜: 2026-11-29
 * 기능: 업종 템플릿 목록에서 서비스 설명을 받아 시연 초안 편집 화면을 엽니다.
 */
import { useState } from "react";
import { readIndustryDraftDescription } from "../../utils/industryDraftDescription.js";
import * as d from "../../utils/safeReactData.js";
import { Chip, B, Input, Head, Panel, Metrics, status } from "../../components/ui/BankControls.jsx";
const { ind } = d;
import AiDraftDialog from "./components/templates/AiDraftDialog.jsx";
import TemplateEditor from "./components/templates/TemplateEditor.jsx";

export default function Page(state) {
  const [aiOpen, setAiOpen] = useState(false);
  const {
    db,
    page,
    view,
    q,
    setQ,
    filter,
    setFilter,
    writer,
    open,
    beginIndustryDraft,
    templates,
    platforms,
  } = state;
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-29
   * 기능: 서비스 설명에서 확인한 업종과 명시된 거래 확정 기준으로 새 버전의 초안을 엽니다.
   */
  function createAiDraft(description) {
    if (!writer) return "작성 담당자만 초안을 만들 수 있습니다.";
    if (!description.trim()) return "업종이나 운영하는 서비스를 설명해 주세요.";
    const { matches, platformEvent } = readIndustryDraftDescription(description);
    if (matches.length === 0) {
      return "숙박, 여행, 의약품, 항공, 문화, 배달 중 해당하는 업종을 설명에 포함해 주세요.";
    }
    if (matches.length > 1) {
      return "여러 업종이 확인됐습니다. 첫 줄에 ‘업종: 숙박’처럼 초안을 만들 업종을 적어 주세요.";
    }

    const [industry] = matches;
    const existing = templates.filter((t) => t.industry_id === industry.industry_id);
    const version = existing.length
      ? Math.max(...existing.map((t) => Number(t.version.slice(1).split(".")[0]))) + 1
      : 1;
    const draft = d.createMockIndustryDraft(industry.industry_name, version, db.law);
    if (platformEvent && platformEvent !== industry.event) {
      draft.confirm_rule.event = "CUSTOM";
      draft.confirm_rule.platform_event_name = platformEvent;
    }
    setAiOpen(false);
    beginIndustryDraft(draft);
    return "";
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
            {["all", "DRAFT", "IN_REVIEW", "APPROVED", "REJECTED"].map((s) => (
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
    return <TemplateEditor {...state} />;
  }
  return null;
}
