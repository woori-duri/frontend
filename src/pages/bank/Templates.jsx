/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 업종 템플릿 목록에서 승인 검토와 반려 항목을 구분합니다.
 */
import { templateAttention } from "../../utils/bankAttention.js";
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 업종별 그룹 순서를 유지하며 템플릿 목록의 표시 범위를 제한합니다.
 */
import Pagination, { PageSizeSelect } from "../../components/ui/Pagination.jsx";
import useListPagination from "../../hooks/useListPagination.js";
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 등록된 API 업종 템플릿 상세를 공통 은행 업무 본문에 연결합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-06
 * 기능: 기존 화면의 API 요청에 공통 서버 주소와 인증 쿠키 전달 설정을 적용합니다.
 */
import { apiFetch } from "@/utils/api.js";
/**
 * 담당자: 김수아
 * 날짜: 2026-12-02
 * 기능: DB 조회 업종 템플릿 목록과 AI 초안 검토 화면을 표시합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 승인 담당 판단을 시연 역할 문자열 대신 로그인 역할(isApprover)로 바꿔 전체 권한 계정도 승인할 수 있게 합니다.
 */
/** 담당자: 최윤하 / 날짜: 2026-12-07 / 기능: 업종 템플릿 상태 전환에 공통 내부 탭을 사용합니다. */
import { useState } from "react";
import * as d from "../../utils/safeReactData.js";
import { isApprover } from "../../utils/bankPermissions.js";
import { readIndustryDraftDescription } from "../../utils/industryDraftDescription.js";
import { Chip, B, Input, Head, Metrics, status } from "../../components/ui/BankControls.jsx";
const { ind } = d;
import AiDraftDialog from "./components/templates/AiDraftDialog.jsx";
import TemplateEditor from "./components/templates/TemplateEditor.jsx";
import AiDraftReview from "./components/templates/AiDraftReview.jsx";
import IndustryIcon from "../../components/ui/IndustryIcon.jsx";
import Tabs from "../../components/ui/Tabs.jsx";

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
    industryListError,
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
      const response = await apiFetch("/api/v1/industry-templates/generate", {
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
  const templateIndustry = (template) => template.api_draft?.industry || ind(template.industry_id);
  const rows = templates.filter(
    (t) =>
      (filter === "all" || t.status === filter) &&
      `${templateIndustry(t)?.industry_name || ""} ${templateIndustry(t)?.industry_code || ""} ${t.version}`.includes(
        q,
      ),
  );
  const groups = new Map();
  rows.forEach((template) => {
    const code = templateIndustry(template)?.industry_code || String(template.industry_id);
    groups.set(code, [...(groups.get(code) || []), template]);
  });
  const ordered = [...groups.values()].flat();
  const pagination = useListPagination(ordered.length, JSON.stringify([q, filter, view]));
  const pageRows = new Set(ordered.slice(pagination.start, pagination.end));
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
          className="compact-metrics"
          items={[
            [
              "운영 중인 업종",
              `${new Set(templates.filter((t) => t.status === "APPROVED").map((t) => t.industry_id)).size} 개`,
            ],
            ["승인 검토 대기", `${templates.filter((t) => t.status === "IN_REVIEW").length} 건`],
            ["등록 템플릿", `${templates.length} 개`],
          ]}
        />
        <section className="industry-catalog">
          <div className="between">
            <h2>템플릿 목록</h2>
            <span className="count">총 {rows.length} 건</span>
          </div>
          <Tabs
            items={["all", "IN_REVIEW", "APPROVED", "REJECTED"].map((s) => [
              s,
              status[s] || "전체",
            ])}
            value={filter}
            onChange={setFilter}
            label="템플릿 상태"
            level="secondary"
          />
          <div className="filters">
            <Input
              value={q}
              onChange={setQ}
              placeholder="업종명 또는 버전 검색"
              aria-label="업종명 또는 버전 검색"
            />
            <PageSizeSelect value={pagination.pageSize} onChange={pagination.setPageSize} />
          </div>
          <div className="industry-group-grid">
            {industryListError && <p className="empty">{industryListError}</p>}
            {!industryListError && rows.length === 0 && (
              <p className="empty">등록된 업종 템플릿이 없습니다. AI 초안을 만들어 주세요.</p>
            )}
            {[...groups.entries()]
              .filter(([, versions]) => versions.some((row) => pageRows.has(row)))
              .map(([code, versions]) => (
                <section className="industry-group" key={code}>
                  <div className="industry-group-heading">
                    <IndustryIcon code={code} />
                    <div>
                      <h3>{templateIndustry(versions[0])?.industry_name || "업종 미확인"}</h3>
                      <small>템플릿 {versions.length} 개 버전</small>
                    </div>
                  </div>
                  <div className="industry-versions">
                    {versions
                      .filter((row) => pageRows.has(row))
                      .map((t) => (
                        <button
                          key={t.template_id}
                          type="button"
                          data-work-attention={templateAttention(t.status)}
                          onClick={() => open(t)}
                        >
                          <span>
                            <strong>{t.version}</strong>
                            <small>{templateIndustry(t)?.industry_code || ""}</small>
                          </span>
                          <Chip s={t.status} />
                        </button>
                      ))}
                  </div>
                </section>
              ))}
          </div>
          <Pagination
            total={rows.length}
            page={pagination.page}
            pageSize={pagination.pageSize}
            onChange={pagination.setPage}
          />
        </section>
      </>
    );
  }
  if (page === "industry" && view === "edit") {
    if (state.edit?.api_managed) {
      return (
        <AiDraftReview
          key={state.edit.backend_template_id}
          inWorkspace
          showReturn={state.detailReturnPage === "review"}
          draft={state.edit.api_draft}
          onSubmitted={
            state.writer && state.edit.status === "REJECTED"
              ? state.registerSubmittedIndustry
              : undefined
          }
          onBack={() => state.go("industry")}
          onReturn={state.returnFromDetail}
          onDecide={state.decideIndustry}
          canDecide={isApprover(state.user) && state.edit.status === "IN_REVIEW"}
          canManage={
            isApprover(state.user) &&
            state.edit.status === "APPROVED" &&
            !/^(AIR|PHM)-/.test(state.edit.version)
          }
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
