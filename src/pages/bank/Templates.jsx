/**
 * 담당자: 김수아
 * 날짜: 2026-12-01
 * 기능: DB 업종 초안을 재조회하고 생성·수정·검토 후 같은 버전을 다시 엽니다.
 */
import { useEffect, useState } from "react";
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
  const [dbTemplates, setDbTemplates] = useState([]);
  const [dbError, setDbError] = useState("");
  const { page, view, setView, q, setQ, filter, setFilter, writer, open, templates, platforms } =
    state;
  useEffect(() => {
    if (page !== "industry" || apiDraft) return;
    let active = true;
    fetch("/api/v1/industry-templates")
      .then(async (response) => {
        if (!response.ok) throw new Error("DB 업종 템플릿을 불러오지 못했습니다.");
        return response.json();
      })
      .then((rows) => {
        if (active) {
          setDbTemplates(rows);
          setDbError("");
        }
      })
      .catch((error) => {
        if (active) setDbError(error.message);
      });
    return () => {
      active = false;
    };
  }, [page, apiDraft]);
  /**
   * 담당자: 김수아
   * 날짜: 2026-12-01
   * 기능: DB에 보관된 업종 버전의 전체 초안과 법령 근거를 다시 불러옵니다.
   */
  async function openDbDraft(templateId) {
    try {
      const response = await fetch(`/api/v1/industry-templates/${templateId}`);
      const detail = await response.json();
      if (!response.ok) throw new Error(detail.message || "초안을 불러오지 못했습니다.");
      setApiDraft(detail);
      setView("edit");
    } catch (error) {
      setDbError(error.message);
    }
  }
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
        onBack={() => {
          setApiDraft(null);
          setView("list");
        }}
      />
    );
  }
  if (page === "industry" && view !== "edit") {
    const mockIds = new Set(dbTemplates.map((template) => template.template_id));
    const allTemplates = [
      ...dbTemplates,
      ...templates.filter((template) => !mockIds.has(template.template_id)),
    ];
    const rows = allTemplates.filter(
      (template) =>
        (filter === "all" || template.status === filter) &&
        `${ind(template.industry_id)?.industry_name || template.industry_id} ${template.version}`.includes(
          q,
        ),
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
              new Set(allTemplates.filter((t) => t.status === "APPROVED").map((t) => t.industry_id))
                .size,
            ],
            ["승인 검토 대기", allTemplates.filter((t) => t.status === "IN_REVIEW").length],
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
          {dbError && (
            <p className="error" role="alert">
              {dbError}
            </p>
          )}
          <div className="template-rows">
            {rows.map((t) => (
              <button
                className="template-btn"
                key={t.template_id}
                onClick={() => (mockIds.has(t.template_id) ? openDbDraft(t.template_id) : open(t))}
              >
                <span className="domainicon">
                  {t.industry_id === 1 ? "✚" : t.industry_id === 2 ? "✈" : "▤"}
                </span>
                <span>
                  <strong>{ind(t.industry_id)?.industry_name || t.industry_id}</strong>
                  <span className="code">
                    {ind(t.industry_id)?.industry_code || "DB"} · {t.version}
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
