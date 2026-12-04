/**
 * 담당자: 김다윤
 * 날짜: 2026-12-02
 * 기능: 승인된 업종 버전을 선택하고 플랫폼 정산 설정 초안을 시작합니다.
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
                  placeholder="예: 우리트래블"
                  maxLength={80}
                />
              </F>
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
