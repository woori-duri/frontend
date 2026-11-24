/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 신규 플랫폼의 후보 선택과 승인 템플릿 상속을 진행합니다.
 */
import * as d from "../../../../utils/safeReactData.js";
import { policyKeys as keys, policyLabels as labels } from "../../../../constants/industries.js";
import { summary } from "../../../../utils/bankPolicy.js";
import { B, F, Sel, Head, Panel, Row, status } from "../../../../components/ui/BankControls.jsx";
import Steps from "./RegistrationSteps.jsx";
const { ind } = d;
export default function PlatformRegistration(state) {
  const {
    step,
    setStep,
    candidate,
    setCandidate,
    baseId,
    setBaseId,
    filter,
    go,
    templates,
    platforms,
    getT,
    p,
    linkPlatform,
  } = state;

  let cs = d.candidates.filter((c) => !platforms.some((p) => p.platform_code === c.platform_code));
  let c = cs.find((x) => x.platform_code === candidate);
  let bs = c
    ? templates.filter((t) => t.industry_id === c.industry_id && t.status === "APPROVED")
    : [];
  return (
    <>
      <Head
        title="신규 플랫폼 등록"
        desc="플랫폼 API 연동 시뮬레이션 · 수동 파일 업로드 없음"
        action={<B onClick={() => go("platform")}>목록으로</B>}
      />
      <Steps step={step} />
      <Panel>
        <h2>{step === 1 ? "제휴 플랫폼 정보 연동" : "업종 승인 템플릿 상속"}</h2>
        {step === 1 ? (
          <>
            <F label="제휴 신청 플랫폼">
              <Sel
                value={candidate}
                onChange={(v) => {
                  setCandidate(v);
                  setBaseId("");
                }}
                opts={[
                  ["", "선택하세요"],
                  ...cs.map((c) => [
                    c.platform_code,
                    c.platform_name + " · " + ind(c.industry_id).industry_name,
                  ]),
                ]}
              />
            </F>
            {c && (
              <>
                <Row k="플랫폼 코드" v={c.platform_code} />
                <Row k="업종" v={ind(c.industry_id).industry_name} />
                <Row
                  k="연동 데이터"
                  v={`공통 계약서 1건 · 개별 계약서 ${c.merchants.length}건 · 입점사 ${c.merchants.length}개사 · 과거 거래 집계`}
                />
              </>
            )}
            <div className="actions">
              <B primary disabled={!c} onClick={() => setStep(2)}>
                모의 API 데이터 불러오기 →
              </B>
            </div>
          </>
        ) : (
          <>
            <F label="승인 템플릿">
              <Sel
                value={baseId}
                onChange={setBaseId}
                opts={[
                  ["", "선택하세요"],
                  ...bs.map((t) => [
                    String(t.template_id),
                    ind(t.industry_id).industry_name + " " + t.version,
                  ]),
                ]}
              />
            </F>
            {!bs.length && (
              <p className="note warn">
                승인된 업종 템플릿이 없습니다. 업종 템플릿부터 승인하세요.
              </p>
            )}
            {baseId &&
              keys.map((k, n) => (
                <Row
                  key={k}
                  k={labels[n]}
                  v={summary(getT(Number(baseId)), ind(c.industry_id), k)}
                />
              ))}
            <div className="actions">
              <B onClick={() => setStep(1)}>이전</B>
              <B primary disabled={!baseId} onClick={linkPlatform}>
                승인본 상속 및 등록
              </B>
            </div>
          </>
        )}
      </Panel>
    </>
  );
}
