/**
 * 담당자: 김다윤
 * 날짜: 2026-11-26
 * 기능: 업종 템플릿 목록과 중앙 AI 초안 생성 모달 및 편집·승인 흐름을 표시합니다.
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
  const closeAiModal = () => {
    setAiOpen(false);
    setAiName("");
    setAiError("");
  };
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-26
   * 기능: 입력한 업종의 시연 초안을 만들고 상세 편집 화면을 엽니다.
   */
  const createAiDraft = () => {
    const name = aiName.trim();
    if (!name) {
      setAiError("업종명을 입력하세요.");
      return;
    }
    const existing = templates.filter((t) => ind(t.industry_id).industry_name === name);
    const version = existing.length
      ? Math.max(...existing.map((t) => Number(t.version.slice(1).split(".")[0]))) + 1
      : 1;
    const draft = d.createMockIndustryDraft(name, version, db.law);
    if (!draft) {
      setAiError("현재 시연 환경에서 해당 업종의 근거 데이터를 확인하지 못했습니다.");
      return;
    }
    setAiOpen(false);
    setAiName("");
    open(draft);
  };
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
          <div className="ai-create-overlay">
            <section
              className="ai-create-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ai-create-title"
            >
              <div className="ai-create-head">
                <div>
                  <h2 id="ai-create-title">AI 초안 만들기</h2>
                  <p>업종명을 입력하면 관련 정산 규칙 초안을 제안합니다.</p>
                </div>
                <button
                  type="button"
                  className="icon-close"
                  aria-label="닫기"
                  onClick={closeAiModal}
                >
                  ×
                </button>
              </div>
              <F label="업종명">
                <Input
                  value={aiName}
                  onChange={(v) => {
                    setAiName(v);
                    setAiError("");
                  }}
                  placeholder="업종명을 입력하세요"
                  required
                  aria-invalid={Boolean(aiError)}
                  aria-describedby={aiError ? "ai-create-error" : "ai-create-guidance"}
                />
              </F>
              <div className="ai-guidance" id="ai-create-guidance">
                <span className="ai-guidance-icon" aria-hidden="true">
                  i
                </span>
                <div>
                  <b>시연 초안 안내</b>
                  <span>
                    관련 법령 및 업종 데이터를 기반으로 제안하며, 승인 전에는 실제 정산에 적용되지
                    않습니다.
                  </span>
                </div>
              </div>
              {aiError && (
                <p className="ai-error" id="ai-create-error" role="alert">
                  {aiError}
                </p>
              )}
              <div className="ai-create-actions">
                <B onClick={closeAiModal}>취소</B>
                <B primary onClick={createAiDraft}>
                  초안 생성하기 →
                </B>
              </div>
            </section>
          </div>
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
