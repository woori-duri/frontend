/**
 * 담당자: 김다윤
 * 날짜: 2026-11-26
 * 기능: 목업의 승인 업종 버전 선택과 플랫폼명 입력 순서로 플랫폼 등록을 진행합니다.
 */
import { ind } from "../../../../utils/safeReactData.js";
import { policyKeys, policyLabels } from "../../../../constants/industries.js";
import { summary } from "../../../../utils/bankPolicy.js";
import { B, F, Input, Sel, Head, Panel, Row } from "../../../../components/ui/BankControls.jsx";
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
  const selected = getT(Number(baseId));
  const industry = selected && ind(selected.industry_id);
  const approved = templates.filter((t) => t.status === "APPROVED");
  return (
    <>
      <Head
        title="신규 플랫폼 등록"
        desc="저장된 업종 템플릿의 버전을 먼저 선택하고, 해당 업종의 제휴 플랫폼을 연결합니다."
        action={<B onClick={() => go("platform")}>목록으로</B>}
      />
      <Steps step={step} />
      <div className="policy-layout registration-layout">
        <aside>
          <Panel>
            <h2>등록 안내</h2>
            <div className="note spaced">
              상속할 업종 승인본의 버전을 먼저 고릅니다. 선택한 버전은 플랫폼 정책의 원본으로
              고정됩니다.
            </div>
            <Row k="템플릿 출처" v="업종 템플릿 승인본" />
            <Row k="플랫폼 연동" v="모의 API" />
            <Row k="파일 업로드" v="사용하지 않음" />
          </Panel>
        </aside>
        <Panel>
          <h2>{step === 1 ? "업종 템플릿 버전 선택" : "제휴 플랫폼 정보 입력"}</h2>
          {step === 1 ? (
            <>
              <F label="저장된 업종 템플릿 · 필수">
                <Sel
                  value={baseId}
                  onChange={(value) => {
                    setBaseId(value);
                    setPlatformName("");
                    setErr("");
                  }}
                  opts={[
                    ["", "업종과 버전을 선택해 주세요"],
                    ...approved.map((t) => [
                      String(t.template_id),
                      `${ind(t.industry_id).industry_name} · ${t.version} 승인본`,
                    ]),
                  ]}
                />
              </F>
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
                <B primary disabled={!selected || !writer} onClick={() => setStep(2)}>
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
                기본 정보를 입력하면 계약서·입점사·계좌 데이터를 시연용으로 생성합니다.
              </div>
              <F label="플랫폼명 · 필수">
                <Input
                  value={platformName}
                  onChange={setPlatformName}
                  placeholder="예: 우리트래블"
                  maxLength={80}
                />
              </F>
              <p className="muted" role="status">입력 내용은 이 브라우저에 임시 저장되어 새로고침 후에도 복원됩니다.</p>
              <div className="actions">
                <B onClick={() => setStep(1)}>이전: 버전 선택</B>
                <B primary disabled={!platformName.trim() || !writer} onClick={linkPlatform}>
                  입력 정보로 등록 진행
                </B>
              </div>
            </>
          )}
        </Panel>
      </div>
    </>
  );
}
