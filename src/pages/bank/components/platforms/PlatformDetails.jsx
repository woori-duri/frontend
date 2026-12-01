/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 상속 정책·취소 검토·계약·계좌와 승인 요약을 표시하고 지급보류율과 사유를 직접 입력합니다.
 */
import { useState } from "react";
import * as d from "../../../../utils/safeReactData.js";
import { policyKeys as keys, policyLabels as labels } from "../../../../constants/industries.js";
import { summary } from "../../../../utils/bankPolicy.js";
import { getReviewGroups } from "../../../../data/mockupPolicy.js";
import {
  Chip,
  B,
  F,
  Input,
  Head,
  Panel,
  Row,
  status,
} from "../../../../components/ui/BankControls.jsx";
import Rules from "../../../../components/settlement/PolicyRules.jsx";
import Steps from "./RegistrationSteps.jsx";
import { canDecideTemplate, canEditTemplate } from "../../../../utils/bankPermissions.js";
import RejectionDialog from "../templates/RejectionDialog.jsx";
const { ind } = d;
export default function PlatformDetails(state) {
  const [rejectOpen, setRejectOpen] = useState(false);
  const {
    db,
    edit,
    setEdit,
    step,
    setStep,
    filter,
    setErr,
    detailTab,
    setDetailTab,
    writer,
    user,
    go,
    open,
    base,
    p,
    pts,
    contracts,
    accounts,
    updatePolicy,
    compare,
    reviewContracts,
    verify,
    savePlatform,
    decidePlatform,
    forkPlatform,
  } = state;

  const i = ind(p.industry_id),
    locked = !canEditTemplate(user, edit),
    h = edit.hold_policy,
    changedSections = keys.filter(
      (key) => JSON.stringify(edit.final_fields[key]) !== JSON.stringify(base[key]),
    ).length,
    feeReviewCount = getReviewGroups(edit.final_fields.refund_policy, i.industry_id)
      .flatMap((group) => group.rows)
      .filter((row) => row.rate == null).length;
  const versions = pts.filter((version) => version.platform_id === p.platform_id);
  /**
   * 담당자: 김수아
   * 날짜: 2026-11-26
   * 기능: 플랫폼 전용 지급보류 설정을 편집 중인 정책에 반영합니다.
   */
  const changeHold = (v) => setEdit({ ...edit, hold_policy: { ...h, ...v } });
  return (
    <>
      <Head
        title={p.platform_name + " 정산 템플릿 " + edit.version}
        desc={i.industry_name + " · 상속 원본 " + base.version}
        action={<B onClick={() => go("platform")}>목록으로</B>}
      />
      <div className="between">
        <Chip s={edit.status} />
        <span className="muted">플랫폼 상태: {status[p.status]}</span>
        {versions.length > 1 && (
          <F label="템플릿 버전">
            <select
              value={edit.platform_template_id}
              onChange={(event) =>
                open(
                  versions.find(
                    (version) => String(version.platform_template_id) === event.target.value,
                  ),
                  "platform",
                )
              }
            >
              {versions.map((version) => (
                <option key={version.platform_template_id} value={version.platform_template_id}>
                  {version.version} · {status[version.status]}
                </option>
              ))}
            </select>
          </F>
        )}
      </div>
      {edit.rejection_reason && <p className="note warn">{edit.rejection_reason}</p>}
      {locked ? (
        <div className="tabs">
          {[
            ["policy", "정산 정책"],
            ["verification", "계약서·입점사 확인"],
            ["summary", "최종 정책 요약"],
          ].map(([k, l]) => (
            <button
              key={k}
              className={detailTab === k ? "active" : ""}
              onClick={() => setDetailTab(k)}
            >
              {l}
            </button>
          ))}
        </div>
      ) : (
        <Steps step={step} />
      )}
      {(locked ? detailTab === "policy" : step === 3) && (
        <>
          <div className="policy-layout">
            <aside>
              <Panel>
                <h2>플랫폼 기본 정보</h2>
                <Row k="플랫폼명" v={p.platform_name} />
                <Row k="업종" v={i.industry_name} />
                <Row k="상속 원본" v={base.version} />
                <Row
                  k="입점사"
                  v={db.merchant.filter((m) => m.platform_id === p.platform_id).length + "개사"}
                />
                <div className="note spaced">연동된 기본 정보는 조회 전용입니다.</div>
              </Panel>
              <Panel>
                <h2>상속·수정 현황</h2>
                <Row k="상속 유지" v={`${keys.length - changedSections}개 항목`} />
                <Row k="플랫폼 수정" v={`${changedSections}개 항목`} />
                <Row k="수수료 검토 필요" v={`${feeReviewCount}건`} />
                <div className="note spaced">
                  업종 승인본은 그대로 보존하며 수정한 정책 섹션만 플랫폼 버전에 저장합니다.
                </div>
              </Panel>
            </aside>
            <div>
              <div className="note spaced">
                <b>
                  {i.industry_name} {base.version} 승인본 상속
                </b>
                <br />
                플랫폼 계약 조건을 확인하여 수정해 주세요. 취소 수수료는 검토용 기준이며 환불은 전액
                처리만 지원합니다.
              </div>
              <Rules
                p={edit.final_fields}
                i={i}
                onChange={updatePolicy}
                base={base}
                locked={locked}
              />
              <section className="pcard spaced">
                <div className="between">
                  <h3>지급보류 정책</h3>
                  <span className="chip inherited">플랫폼 전용</span>
                </div>
                <fieldset disabled={locked}>
                  <div className="section">
                    <label className="hold-policy-toggle">
                      <input
                        type="checkbox"
                        checked={h.enabled}
                        onChange={(e) =>
                          changeHold({
                            enabled: e.target.checked,
                            hold_rate: e.target.checked ? h.hold_rate : 0,
                          })
                        }
                      />
                      <span>매 정산 회차 지급보류 사용</span>
                    </label>
                  </div>
                  {h.enabled && (
                    <>
                      <F label="지급보류율 (%)">
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={h.hold_rate}
                          onChange={(v) => changeHold({ hold_rate: v })}
                        />
                      </F>
                      <F label="설정 사유">
                        <textarea
                          value={h.reason}
                          onChange={(e) => changeHold({ reason: e.target.value })}
                        />
                      </F>
                      <Row
                        k="100만원 지급 예정액 기준"
                        v={`보류 ${Math.round((1000000 * (Number(h.hold_rate) || 0)) / 100).toLocaleString()}원 / 지급 ${Math.round(1000000 * (1 - (Number(h.hold_rate) || 0) / 100)).toLocaleString()}원`}
                      />
                    </>
                  )}
                </fieldset>
              </section>
            </div>
          </div>
          {!locked && (
            <div className="actions">
              <B onClick={() => savePlatform(false)}>초안 저장</B>
              <B
                primary
                onClick={() => {
                  setStep(4);
                  setErr("");
                }}
              >
                계약서 대조 및 입점사 확인 →
              </B>
            </div>
          )}
        </>
      )}
      {(locked ? detailTab === "verification" : step === 4) && (
        <Panel>
          <div className="between">
            <h2>연동 계약서 AI 대조</h2>
            {!locked && (
              <B primary onClick={compare}>
                ✦ 계약서 대조 (Mock)
              </B>
            )}
          </div>
          <p className="muted tight">
            공통 및 개별 계약서 원문은 연동된 시연 데이터입니다. 자동 대조는 법적 적합성 판정이
            아닙니다.
          </p>
          {contracts.map((c) => (
            <details className="ref" key={c.contract_id} open={c.merchant_id === null}>
              <summary>
                {c.merchant_id
                  ? db.merchant.find((m) => m.merchant_id === c.merchant_id)?.merchant_name
                  : "플랫폼 공통 계약서"}{" "}
                · {c.contract_version} <Chip s={c.reviewed_at ? "확인 완료" : "확인 필요"} />
              </summary>
              <pre>{c.source_text}</pre>
              {c.comparison_result && (
                <table>
                  <thead>
                    <tr>
                      <th>항목</th>
                      <th>계약서 원문</th>
                      <th>최종 정책</th>
                      <th>대조 결과</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.comparison_result.map((r) => (
                      <tr key={r.field}>
                        <td>{r.field}</td>
                        <td>{r.source}</td>
                        <td>{r.expected}</td>
                        <td>{r.result}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </details>
          ))}
          {!locked && (
            <div className="actions">
              <B onClick={reviewContracts}>담당자 검토 확인</B>
            </div>
          )}
        </Panel>
      )}
      {(locked ? detailTab === "verification" : step === 4) && (
        <Panel>
          <div className="between">
            <h2>입점사 및 정산 계좌</h2>
            {!locked && <B onClick={verify}>모의 계좌 일괄 확인</B>}
          </div>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>수취 주체</th>
                  <th>모의 계좌</th>
                  <th>확인 상태</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((a) => (
                  <tr key={a.account_id}>
                    <td>{a.account_holder}</td>
                    <td>{a.account_number}</td>
                    <td>
                      <Chip s={a.is_verified ? "확인 완료" : "미확인"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!locked && (
            <div className="actions">
              <B onClick={() => setStep(3)}>정책 수정</B>
              <B onClick={() => savePlatform(false)}>초안 저장</B>
              <B primary onClick={() => setStep(5)}>
                최종 확인 →
              </B>
            </div>
          )}
        </Panel>
      )}
      {(locked ? detailTab === "summary" : step === 5) && (
        <Panel>
          <h2>{locked ? "최종 정책 요약" : "최종 승인 요청"}</h2>
          {keys.map((k, n) => (
            <Row key={k} k={labels[n]} v={summary(edit.final_fields, i, k)} />
          ))}
          <Row k="지급보류" v={h.enabled ? h.hold_rate + "% · " + h.reason : "미사용"} />
          <Row
            k="계약 검토"
            v={`${contracts.filter((c) => c.reviewed_at).length}/${contracts.length}건`}
          />
          <Row
            k="계좌 확인"
            v={`${accounts.filter((a) => a.is_verified).length}/${accounts.length}건`}
          />
          {!locked && (
            <div className="actions">
              <B onClick={() => setStep(4)}>이전</B>
              <B primary onClick={() => savePlatform(true)}>
                {edit.status === "REJECTED" ? "재승인 요청" : "승인 요청"}
              </B>
            </div>
          )}
        </Panel>
      )}
      {canDecideTemplate(user, edit) && (
        <Panel>
          <div className="actions industry-review-actions">
            <B onClick={() => setRejectOpen(true)}>반려</B>
            <B primary onClick={() => decidePlatform(true)}>
              최종 승인
            </B>
          </div>
        </Panel>
      )}
      {rejectOpen && (
        <RejectionDialog
          onDismiss={() => setRejectOpen(false)}
          onSubmit={(reason) => {
            decidePlatform(false, reason);
            setRejectOpen(false);
          }}
        />
      )}
      {writer && edit.status === "APPROVED" && (
        <div className="actions">
          <B primary onClick={forkPlatform}>
            새 버전 초안
          </B>
        </div>
      )}
    </>
  );
}
