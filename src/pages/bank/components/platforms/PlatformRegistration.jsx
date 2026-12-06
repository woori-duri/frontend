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
import { useState } from "react";
import { ind } from "../../../../utils/safeReactData.js";
import { policyKeys, policyLabels } from "../../../../constants/industries.js";
import { summary } from "../../../../utils/bankPolicy.js";
import { B, F, Input, Head, Panel, Row } from "../../../../components/ui/BankControls.jsx";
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
  const matches = approved.filter((t) =>
    `${ind(t.industry_id).industry_name} ${ind(t.industry_id).industry_code} ${t.version}`
      .toLocaleLowerCase()
      .includes(industryQuery.trim().toLocaleLowerCase()),
  );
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
  function pickPlatform(p) {
    setPlatformName(p.platform_name);
    setErr("");
    if (selected && bankIndustryId(selected) === p.industry_id) return;
    const own =
      approved.find((t) => Number(t.backend_template_id) === Number(p.industry_template_id)) ||
      approved.find((t) => bankIndustryId(t) === p.industry_id);
    if (own) setBaseId(String(own.template_id));
  }
  return (
    <>
      <Head
        title="신규 플랫폼 등록"
        desc="플랫폼명을 입력하고, 적용할 업종 템플릿의 승인 버전을 선택하세요."
        action={<B onClick={() => go("platform")}>목록으로</B>}
      />
      <Steps step={step} />
      <div className="policy-layout registration-layout">
        <Panel>
          <h2>{step === 1 ? "플랫폼 및 업종 선택" : "제휴 플랫폼 정보 확인"}</h2>
          {step === 1 ? (
            <>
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
              {bankPlatforms.length > 0 && (
                <>
                  <div className="registration-picker-heading">
                    <div>
                      <h3>은행에 등록된 플랫폼에서 선택</h3>
                      <p>
                        고르면 그 플랫폼의 입점사·계약서·정산계좌로 새 버전을 등록합니다. 목록에
                        없는 이름은 신규 플랫폼으로 등록됩니다.
                      </p>
                    </div>
                    <span>{bankPlatforms.length}곳</span>
                  </div>
                  <div
                    className="template-rows registration-options"
                    role="group"
                    aria-label="은행에 등록된 플랫폼 선택"
                  >
                    {bankPlatforms.map((p) => {
                      const active = existing?.platform_id === p.platform_id;
                      return (
                        <button
                          key={p.platform_id}
                          type="button"
                          className={`template-btn registration-option${active ? " selected" : ""}`}
                          aria-pressed={active}
                          disabled={p.reviewing}
                          onClick={() => pickPlatform(p)}
                        >
                          <span
                            className={`registration-radio${active ? " checked" : ""}`}
                            aria-hidden="true"
                          >
                            {active && <span />}
                          </span>
                          <span>
                            <strong>{p.platform_name}</strong>
                            <span className="code">
                              {p.industry_name} · 입점사 {p.merchant_count}곳
                              {p.reviewing ? " · 승인 심사 중" : ""}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
              <div className="registration-picker-heading">
                <div>
                  <h3>적용할 업종 승인 버전</h3>
                  <p>선택한 버전이 플랫폼 정책의 기준이 됩니다.</p>
                </div>
                <span>{approved.length}개 선택 가능</span>
              </div>
              <F label="업종 또는 버전 검색">
                <Input
                  value={industryQuery}
                  onChange={setIndustryQuery}
                  placeholder="업종명 또는 버전 검색"
                />
              </F>
              {approved.length > 0 && (
                <div
                  className="template-rows registration-options"
                  role="group"
                  aria-label="업종 템플릿 승인 버전 선택"
                >
                  {matches.map((t) => {
                    const active = String(t.template_id) === String(baseId);
                    return (
                      <button
                        key={t.template_id}
                        type="button"
                        className={`template-btn registration-option${active ? " selected" : ""}`}
                        aria-pressed={active}
                        onClick={() => {
                          setBaseId(active ? "" : String(t.template_id));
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
                              ind(t.industry_id)?.industry_code
                            }
                          />
                        </span>
                        <span>
                          <strong>{ind(t.industry_id).industry_name}</strong>
                          <span className="code">
                            {ind(t.industry_id).industry_code} · {t.version}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                  {matches.length === 0 && <p className="muted">검색 결과가 없습니다.</p>}
                </div>
              )}
              {selected ? (
                <div className="registration-selection-summary">
                  <h3>선택한 승인 버전</h3>
                  <Row k="업종" v={industry.industry_name} />
                  <Row k="선택 버전" v={selected.version} />
                  {policyKeys.map((key, n) => (
                    <Row key={key} k={policyLabels[n]} v={summary(selected, industry, key)} />
                  ))}
                </div>
              ) : null}
              {!approved.length && (
                <div className="note warn">업종 템플릿을 먼저 승인해 주세요.</div>
              )}
              <div className="actions">
                <B
                  primary
                  disabled={!selected || !platformName.trim() || !writer}
                  onClick={() => setStep(2)}
                >
                  다음
                </B>
              </div>
            </>
          ) : (
            <>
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
                      ? `기존 플랫폼 새 버전 · 입점사 ${existing.merchant_count}곳`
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
