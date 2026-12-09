/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-02
 * 기능: 승인된 업종 버전을 선택하고 플랫폼 정산 설정 초안을 시작합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 은행 DB에 이미 등록된 플랫폼을 골라 그 플랫폼의 새 버전 템플릿을 등록할 수 있게 선택 목록과 등록 구분 표시를 추가합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-08
 * 기능: 등록 1단계에서 검색과 선택 상태를 일정한 크기의 목록 및 정책 미리보기 안에 표시합니다.
 */
import { useState } from "react";
import { ind } from "../../../../utils/safeReactData.js";
import { policyKeys, policyLabels } from "../../../../constants/industries.js";
import { summary } from "../../../../utils/bankPolicy.js";
import { B, F, Input, Head, Panel } from "../../../../components/ui/BankControls.jsx";
import Steps from "./RegistrationSteps.jsx";
import IndustryIcon from "../../../../components/ui/IndustryIcon.jsx";

export default function PlatformRegistration({
  step,
  setStep,
  baseId,
  setBaseId,
  platformName,
  setPlatformName,
  go,
  templates,
  getT,
  linkPlatform,
  writer,
  setErr,
  dbPlatformTemplates = [],
}) {
  const [industryQuery, setIndustryQuery] = useState("");
  const selected = getT(Number(baseId));
  const industry = selected && ind(selected.industry_id);
  const approved = templates.filter((t) => t.status === "APPROVED" && t.api_managed);
  const query = industryQuery.trim().toLocaleLowerCase();
  const visibleTemplates = query
    ? approved.filter((t) =>
        `${ind(t.industry_id).industry_name} ${ind(t.industry_id).industry_code} ${t.version}`
          .toLocaleLowerCase()
          .includes(query),
      )
    : [];
  // 은행 업종 ID: 업종 템플릿은 화면용 ID와 은행 DB ID가 달라 API 초안의 값을 먼저 쓴다.
  const bankIndustryId = (t) => Number(t?.api_draft?.industry?.industry_id ?? t?.industry_id);
  const bankPlatforms = Object.values(
    dbPlatformTemplates.reduce((acc, row) => {
      const p = (acc[row.platform_id] ||= {
        platform_id: row.platform_id,
        platform_name: row.platform_name,
        industry_id: Number(row.industry_id),
        industry_name: row.industry_name,
        industry_template_id: row.industry_template_id,
        merchant_count: Number(row.merchant_count || 0),
        reviewing: false,
      });
      if (row.status === "IN_REVIEW") p.reviewing = true;
      return acc;
    }, {}),
  )
    .filter((p) => !selected || p.industry_id === bankIndustryId(selected))
    .sort((a, b) => a.platform_name.localeCompare(b.platform_name, "ko"));
  const existing = bankPlatforms.find((p) => p.platform_name === platformName.trim());
  return (
    <>
      <button type="button" className="detail-back" onClick={() => go("platform")}>
        ← 플랫폼 목록으로
      </button>
      <Head
        title="신규 플랫폼 등록"
        desc="플랫폼명을 입력하고, 적용할 업종 템플릿의 승인 버전을 선택하세요."
        action={<B onClick={() => go("platform")}>목록으로</B>}
      />
      <Steps step={step} />
      <div
        className={`policy-layout registration-layout${step === 1 ? " registration-layout--selection" : ""}`}
      >
        <Panel>
          {step === 1 ? (
            <>
              <div className="registration-template-layout">
                <section aria-labelledby="registration-picker-title">
                  <h3 id="registration-picker-title">적용할 업종 승인 버전</h3>
                  <F label={<span className="sr-only">업종 또는 버전 검색</span>}>
                    <Input
                      value={industryQuery}
                      onChange={setIndustryQuery}
                      placeholder="업종명 또는 버전 검색"
                      onKeyDown={(event) => {
                        if (event.key === "Escape") setIndustryQuery("");
                      }}
                    />
                  </F>
                  <div className="registration-scroll-pane registration-results">
                    {visibleTemplates.length > 0 ? (
                      <div
                        className="registration-options"
                        role="group"
                        aria-label="업종 템플릿 승인 버전 선택"
                      >
                        {visibleTemplates.map((t) => {
                          const active = String(t.template_id) === String(baseId);
                          const optionIndustry = ind(t.industry_id);
                          return (
                            <button
                              key={t.template_id}
                              type="button"
                              className={`template-btn registration-option${active ? " selected" : ""}`}
                              aria-pressed={active}
                              onClick={() => {
                                setBaseId(active ? "" : String(t.template_id));
                                setIndustryQuery("");
                                setErr("");
                              }}
                            >
                              <span
                                className={`registration-radio${active ? " checked" : ""}`}
                                aria-hidden="true"
                              >
                                {active && <span />}
                              </span>
                              <span className="domainicon">
                                <IndustryIcon
                                  code={
                                    t.api_draft?.industry?.industry_code ||
                                    optionIndustry.industry_code
                                  }
                                />
                              </span>
                              <span className="registration-option-text">
                                <strong>{optionIndustry.industry_name}</strong>
                                <span className="code">
                                  {optionIndustry.industry_code} · {t.version}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="registration-empty-state" role="status">
                        <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24">
                          <circle cx="10.5" cy="10.5" r="6.5" />
                          <path d="m15.5 15.5 5 5" />
                        </svg>
                        <strong>
                          {query ? "검색 결과가 없습니다." : "업종 템플릿을 검색해 주세요."}
                        </strong>
                        <p>
                          {query
                            ? approved.length
                              ? "업종명 또는 버전을 확인해 주세요."
                              : "업종 템플릿을 먼저 승인해 주세요."
                            : "업종명 또는 버전을 입력하면 선택 가능한 승인 버전이 표시됩니다."}
                        </p>
                      </div>
                    )}
                  </div>
                </section>
                <section aria-labelledby="registration-preview-title">
                  <h3 id="registration-preview-title">선택한 템플릿 미리보기</h3>
                  <div
                    className="registration-scroll-pane registration-selection-summary"
                    role="region"
                    aria-labelledby="registration-preview-title"
                    aria-live="polite"
                    tabIndex={0}
                  >
                    {selected ? (
                      <>
                        <div className="registration-preview-version">
                          <span className="domainicon">
                            <IndustryIcon
                              code={
                                selected.api_draft?.industry?.industry_code ||
                                industry.industry_code
                              }
                            />
                          </span>
                          <div>
                            <strong>{industry.industry_name}</strong>
                            <span>{selected.version}</span>
                          </div>
                        </div>
                        <dl className="registration-preview-metrics">
                          <div>
                            <dt>수수료율</dt>
                            <dd className="registration-preview-rate">
                              {selected.fee_policy.rate} %
                            </dd>
                            <dd className="registration-preview-range">
                              허용 범위 {selected.fee_policy.min}~{selected.fee_policy.max} %
                            </dd>
                          </div>
                          <div>
                            <dt>정산 지급기한</dt>
                            <dd>{summary(selected, industry, "settlement_cycle")}</dd>
                          </div>
                        </dl>
                        <dl className="registration-preview-details">
                          {policyKeys.map((key, n) =>
                            key === "fee_policy" || key === "settlement_cycle" ? null : (
                              <div key={key}>
                                <dt>{policyLabels[n]}</dt>
                                <dd>{summary(selected, industry, key)}</dd>
                              </div>
                            ),
                          )}
                        </dl>
                      </>
                    ) : (
                      <div className="registration-empty-state">
                        <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24">
                          <path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
                          <path d="M9 10h6m-6 4h4" />
                        </svg>
                        <strong>선택된 템플릿이 없습니다.</strong>
                        <p>승인 버전을 선택하면 정산 정책을 확인할 수 있습니다.</p>
                      </div>
                    )}
                  </div>
                </section>
              </div>
              <div className="registration-name-field">
                <F label="플랫폼명 · 필수">
                  <Input
                    value={platformName}
                    onChange={(value) => {
                      setPlatformName(value);
                      setErr("");
                    }}
                    placeholder="예: 누리항공"
                    maxLength={80}
                  />
                </F>
                <div className="actions">
                  <B
                    primary
                    disabled={!selected || !platformName.trim() || !writer}
                    onClick={() => setStep(2)}
                  >
                    다음 단계 <span aria-hidden="true">→</span>
                  </B>
                </div>
              </div>
            </>
          ) : (
            <>
              <h2>제휴 플랫폼 정보 확인</h2>
              <div className="registration-review-intro">
                <span className="registration-review-icon" aria-hidden="true">
                  ✓
                </span>
                <div>
                  <h3>연동할 플랫폼 정보를 확인해 주세요</h3>
                  <p>
                    이 정보로 플랫폼 정책 초안을 생성합니다. 다음 단계에서 정산 정책을 설정할 수
                    있습니다.
                  </p>
                </div>
              </div>
              <div className="registration-review-grid">
                <div className="registration-review-item">
                  <span>플랫폼명</span>
                  <strong>{platformName}</strong>
                </div>
                <div className="registration-review-item">
                  <span>등록 구분</span>
                  <strong>
                    {existing
                      ? `기존 플랫폼 새 버전 · 입점사 ${existing.merchant_count} 곳`
                      : "신규 플랫폼"}
                  </strong>
                </div>
                <div className="registration-review-item">
                  <span>적용 업종</span>
                  <strong>{industry?.industry_name || ""}</strong>
                </div>
                <div className="registration-review-item">
                  <span>승인 템플릿 버전</span>
                  <strong>{selected?.version || ""}</strong>
                </div>
              </div>
              <div className="actions">
                <B onClick={() => setStep(1)}>이전</B>
                <B primary disabled={!platformName.trim() || !writer} onClick={linkPlatform}>
                  다음
                </B>
              </div>
            </>
          )}
        </Panel>
      </div>
    </>
  );
}
