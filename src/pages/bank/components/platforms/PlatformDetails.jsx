/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 플랫폼 정책·지급보류·계약 검증·계좌 확인과 최종 승인을 표시합니다.
 */
import * as d from "../../../../utils/safeReactData.js";
import { policyKeys as keys, policyLabels as labels } from "../../../../constants/industries.js";
import { summary } from "../../../../utils/bankPolicy.js";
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
const { ind, clone } = d;
export default function PlatformDetails(state) {
  const {
    db,
    edit,
    setEdit,
    step,
    setStep,
    filter,
    setErr,
    why,
    setWhy,
    detailTab,
    setDetailTab,
    writer,
    approver,
    go,
    open,
    base,
    p,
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
    locked = !writer || ["APPROVED", "IN_REVIEW"].includes(edit.status),
    h = edit.hold_policy,
    s = p.stats;
  const changeHold = (v) => setEdit({ ...edit, hold_policy: { ...h, ...v } });
  return (
    <>
      <Head
        title={p.platform_name + " 정산 템플릿 " + edit.version}
        desc={p.platform_code + " · " + i.industry_name + " · 상속 원본 " + base.version}
        action={<B onClick={() => go("platform")}>목록으로</B>}
      />
      <div className="between">
        <Chip s={edit.status} />
        <span className="muted">플랫폼 상태: {status[p.status]}</span>
      </div>
      {edit.rejection_reason && <p className="note warn">{edit.rejection_reason}</p>}
      {locked ? (
        <div className="tabs">
          {[
            ["policy", "정산 정책"],
            ["contracts", "계약서 검증"],
            ["accounts", "입점사·계좌"],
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
                <Row k="연동 코드" v={p.platform_code} />
                <Row k="업종" v={i.industry_name} />
                <Row k="상속 원본" v={base.version} />
                <Row
                  k="입점사"
                  v={db.merchant.filter((m) => m.platform_id === p.platform_id).length + "개사"}
                />
                <div className="note spaced">연동된 기본 정보는 조회 전용입니다.</div>
              </Panel>
              <Panel>
                <h2>과거 거래 분석</h2>
                <p className="muted">최근 3개월 · 모의 데이터</p>
                <Row k="결제 건수" v={s.total.toLocaleString()} />
                <Row k="취소·환불" v={s.refund.toLocaleString()} />
                <Row k="건수 비율" v={((s.refund / s.total) * 100).toFixed(1) + "%"} />
                <Row k="금액 비율" v={((s.refund_amount / s.amount) * 100).toFixed(1) + "%"} />
              </Panel>
            </aside>
            <div>
              <h2>상속 정산 기준</h2>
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
                    <label>
                      <input
                        type="checkbox"
                        checked={h.enabled}
                        onChange={(e) =>
                          changeHold({
                            enabled: e.target.checked,
                            hold_rate: e.target.checked ? h.hold_rate : 0,
                          })
                        }
                      />{" "}
                      매 정산 회차 지급보류 사용
                    </label>
                  </div>
                  {h.enabled && (
                    <>
                      <div className="note spaced">
                        환불 발생률 {((s.refund / s.total) * 100).toFixed(1)}%, 환불 금액 비율{" "}
                        {((s.refund_amount / s.amount) * 100).toFixed(1)}%를 참고해 환불 재원 확보
                        필요성을 검토합니다. 비율은 계약·법령 검토 후 담당자가 결정합니다.
                      </div>
                      <div className="actions">
                        <B
                          onClick={() =>
                            changeHold({
                              reason: `최근 3개월 취소·환불 ${s.refund.toLocaleString()}건(전체 대비 ${((s.refund / s.total) * 100).toFixed(1)}%), 환불 금액 비율 ${((s.refund_amount / s.amount) * 100).toFixed(1)}%로 환불 재원 부족 위험에 대비한 일부 지급보류 검토 필요.`,
                              analysis_basis: clone(s),
                            })
                          }
                        >
                          ✦ 분석 사유 제안 (Mock)
                        </B>
                      </div>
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
      {(locked ? detailTab === "contracts" : step === 4) && (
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
      {(locked ? detailTab === "accounts" : step === 4) && (
        <Panel>
          <div className="between">
            <h2>입점사 및 정산 계좌</h2>
            {!locked && <B onClick={verify}>모의 계좌 일괄 확인</B>}
          </div>
          <table>
            <thead>
              <tr>
                <th>수취 주체</th>
                <th>연동 코드</th>
                <th>모의 계좌</th>
                <th>확인 상태</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.account_id}>
                  <td>{a.account_holder}</td>
                  <td>
                    {a.owner_type === "PLATFORM"
                      ? p.platform_code
                      : db.merchant.find((m) => m.merchant_id === a.merchant_id)?.merchant_code}
                  </td>
                  <td>{a.account_number}</td>
                  <td>
                    <Chip s={a.is_verified ? "확인 완료" : "미확인"} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
      {!locked && step === 5 && (
        <Panel>
          <h2>최종 승인 요청</h2>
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
          <div className="actions">
            <B onClick={() => setStep(4)}>이전</B>
            <B primary onClick={() => savePlatform(true)}>
              승인 요청
            </B>
          </div>
        </Panel>
      )}
      {locked && approver && edit.status === "IN_REVIEW" && (
        <Panel>
          <F label="반려 사유 (반려 시 필수)">
            <textarea value={why} onChange={(e) => setWhy(e.target.value)} />
          </F>
          <div className="actions">
            <B onClick={() => decidePlatform(false)}>반려</B>
            <B primary onClick={() => decidePlatform(true)}>
              최종 승인
            </B>
          </div>
        </Panel>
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
