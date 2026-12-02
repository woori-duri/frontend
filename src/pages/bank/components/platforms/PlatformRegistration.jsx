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
        <aside>
          <Panel>
            <h2>등록 안내</h2>
            <div className="note spaced">
              플랫폼명을 입력하고 상속할 업종 승인본의 버전을 고릅니다. 선택한 버전은 플랫폼 정책의
              원본으로 고정됩니다.
            </div>
            <Row k="템플릿 출처" v="업종 템플릿 승인본" />
            <Row k="플랫폼 연동" v="은행 DB" />
            <Row k="파일 업로드" v="사용하지 않음" />
          </Panel>
        </aside>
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
              <F label="업종 검색">
                <Input
                  value={industryQuery}
                  onChange={setIndustryQuery}
                  placeholder="업종명 또는 버전 검색"
                />
              </F>
              {industryQuery.trim() ? (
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
                          {t.industry_id === 1 ? "✚" : t.industry_id === 2 ? "✈" : "▤"}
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
                  {approved.length > 0 && matches.length === 0 && (
                    <p className="muted">검색 결과가 없습니다.</p>
                  )}
                </div>
              ) : (
                <p className="muted">
                  업종명이나 버전을 검색하면 선택할 수 있는 항목이 표시됩니다.
                </p>
              )}
              {selected ? (
                <>
                  <Row k="업종" v={industry.industry_name} />
                  <Row k="선택 버전" v={selected.version} />
                  {policyKeys.map((key, n) => (
                    <Row key={key} k={policyLabels[n]} v={summary(selected, industry, key)} />
                  ))}
                </>
              ) : (
                <p className="empty registration-empty">
                  저장된 업종 템플릿의 승인 버전을 선택해 주세요.
                </p>
              )}
              {!approved.length && (
                <div className="note warn">업종 템플릿을 먼저 승인해 주세요.</div>
              )}
              <div className="actions">
                <B
                  primary
                  disabled={!selected || !platformName.trim() || !writer}
                  onClick={() => setStep(2)}
                >
                  다음: 제휴 플랫폼 연동
                </B>
              </div>
            </>
          ) : (
            <>
              <Row
                k="상속할 업종 템플릿"
                v={`${industry?.industry_name || ""} ${selected?.version || ""}`}
              />
              <div className="note spaced">
                플랫폼 기본 정보를 확인한 뒤 정산 정책과 지급보류, 계약서·입점사 확인을 진행합니다.
                최종 승인 요청은 마지막 단계에서 등록합니다.
              </div>
              <Row k="플랫폼명" v={platformName} />
              <div className="actions">
                <B onClick={() => setStep(1)}>이전: 버전 선택</B>
                <B primary disabled={!platformName.trim() || !writer} onClick={linkPlatform}>
                  다음: 정산 정책·지급보류
                </B>
              </div>
            </>
          )}
        </Panel>
      </div>
    </>
  );
}
