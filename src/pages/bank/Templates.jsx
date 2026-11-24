/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 원본 업종 템플릿의 목록·AI 초안·근거·편집·승인·버전을 표시합니다.
 */
import * as d from "../../utils/safeReactData.js";
import {
  Chip,
  B,
  F,
  Input,
  Head,
  Panel,
  Metrics,
  status,
} from "../../components/ui/BankControls.jsx";
const { ind } = d;
import TemplateEditor from "./components/templates/TemplateEditor.jsx";

export default function Page(state) {
  const {
    db,
    page,
    view,
    edit,
    q,
    setQ,
    filter,
    setFilter,
    aiOpen,
    setAiOpen,
    aiName,
    setAiName,
    aiError,
    setAiError,
    writer,
    open,
    templates,
    platforms,
    p,
  } = state;
  if (page === "industry" && view === "list") {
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
            <B
              primary
              disabled={!writer}
              onClick={() => {
                setAiOpen(true);
                setAiName("");
                setAiError("");
              }}
            >
              ＋ AI 초안 만들기
            </B>
          }
        />
        {aiOpen && (
          <section className="ai-create-card">
            <div className="ai-create-head">
              <h2>새 업종 추가</h2>
              <button
                type="button"
                className="icon-close"
                aria-label="닫기"
                onClick={() => {
                  setAiOpen(false);
                  setAiName("");
                  setAiError("");
                }}
              >
                ×
              </button>
            </div>
            <div className="ai-create-row">
              <F label="업종명">
                <Input
                  value={aiName}
                  onChange={(v) => {
                    setAiName(v);
                    setAiError("");
                  }}
                  placeholder="예: 배달"
                />
              </F>
              <div className="ai-guidance">
                <b>AI 초안 생성 범위</b>
                <span>
                  관련 법령 및 업종 데이터를 기반으로 정산 규칙을 제안합니다. 은행 승인 전에는
                  정산에 적용되지 않습니다.
                </span>
              </div>
              <B
                primary
                onClick={() => {
                  const name = aiName.trim();
                  if (!name) {
                    setAiError("업종명을 입력하세요.");
                    return;
                  }
                  const existing = templates.filter(
                    (t) => ind(t.industry_id).industry_name === name,
                  );
                  const version = existing.length
                    ? Math.max(...existing.map((t) => Number(t.version.slice(1).split(".")[0]))) + 1
                    : 1;
                  const draft = d.createMockIndustryDraft(name, version, db.law);
                  if (!draft) {
                    setAiError(
                      "현재 시연 환경에서 관련 근거 데이터를 확보하지 못했습니다. 지원 업종은 숙박, 여행, 배달, 문화입니다.",
                    );
                    return;
                  }
                  setAiOpen(false);
                  setAiName("");
                  open(draft);
                }}
              >
                AI 초안 생성
              </B>
            </div>
            {aiError && (
              <p className="ai-error" role="alert">
                {aiError}
              </p>
            )}
          </section>
        )}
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
