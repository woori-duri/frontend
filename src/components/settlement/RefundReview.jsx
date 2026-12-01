/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 시즌별 취소 참고 비율과 적용 검토 표시를 제공하고 전액 환불과 담당자 검토를 구분합니다.
 */
import { useState } from "react";
import { getReviewGroups } from "../../data/mockupPolicy.js";
import { clone } from "../../utils/safeReactData.js";
import { F, Input, Sel } from "../ui/BankControls.jsx";

export default function RefundReview({
  policy,
  industryId,
  industryName,
  platform,
  locked,
  onChange,
  templateLayout,
  aiGenerated = false,
}) {
  const groups = getReviewGroups(policy, industryId);
  const [active, setActive] = useState(groups[0].key);
  const group = groups.find((g) => g.key === active) || groups[0];
  /**
   * 담당자: 김수아
   * 날짜: 2026-11-29
   * 기능: 빈 수수료율을 검토 필요로 유지하며 현재 시즌의 검토 기준을 갱신합니다.
   */
  function changeRate(index, value) {
    const next = clone(groups);
    const selected = next.find((g) => g.key === group.key);
    selected.rows[index].rate = value === "" ? null : value;
    onChange({ ...policy, review_groups: next });
  }
  function changeTiming(index, value) {
    const next = clone(groups);
    next.find((g) => g.key === group.key).rows[index].when = value;
    onChange({ ...policy, review_groups: next });
  }
  return (
    <div className={aiGenerated ? "refund-review ai-refund-review" : "refund-review"}>
      {!templateLayout && (
        <div className="review-intro">
          <span className="chip inherited">전액 환불만 지원</span>
          <span>수수료 기준은 검토용이며 자동 공제에 사용되지 않습니다.</span>
        </div>
      )}
      {platform && (
        <fieldset disabled={locked}>
          <div className="scroll">
            <table className="refundtbl">
              <thead>
                <tr>
                  <th>취소 조건</th>
                  <th>환불 처리</th>
                </tr>
              </thead>
              <tbody>
                {policy.rules.map((rule, n) => (
                  <tr key={n}>
                    <td>
                      <Input
                        aria-label={`취소 조건 ${n + 1}`}
                        value={rule.when}
                        onChange={(when) =>
                          onChange({
                            ...policy,
                            rules: policy.rules.map((r, j) => (j === n ? { ...r, when } : r)),
                          })
                        }
                      />
                    </td>
                    <td>
                      <Sel
                        value={rule.result}
                        opts={[
                          ["FULL", "전액 환불"],
                          ["REVIEW", "담당자 개별 검토"],
                        ]}
                        onChange={(result) =>
                          onChange({
                            ...policy,
                            rules: policy.rules.map((r, j) => (j === n ? { ...r, result } : r)),
                          })
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </fieldset>
      )}
      {!templateLayout && (
        <div className="between spaced">
          <h3>{platform ? "취소·환불 수수료 검토 기준" : "취소 시점별 참고 기준"}</h3>
          <span className="chip wait">{platform ? "담당자 검토" : "참고 자료"}</span>
        </div>
      )}
      <div className={templateLayout ? "industry-template-season-row" : undefined}>
        <div className="tabs season-tabs" role="tablist" aria-label="취소 기준 구분">
          {groups.map((g) => (
            <button
              key={g.key}
              type="button"
              role="tab"
              aria-selected={group.key === g.key}
              className={group.key === g.key ? "active" : ""}
              onClick={() => setActive(g.key)}
            >
              {templateLayout ? g.label.replace(" · ", " ") : g.label}
            </button>
          ))}
        </div>
        {templateLayout && (
          <div className="season-indicator">
            조회 중인 시즌: <strong>{group.label.replace(" · ", " ")}</strong>
          </div>
        )}
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>{aiGenerated && industryId === 3 ? "취소 시점 (숙박 예정일 기준)" : "취소 시점"}</th>
              <th>
                  {aiGenerated ? "환불 및 위약금 공제 처리" : platform ? "수수료 기준 (검토용)" : templateLayout ? "예상 공제율" : "참고 수수료"}
              </th>
              {templateLayout && !aiGenerated && (
                <>
                  <th>예상 환급액</th>
                  <th>검토 상태</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {group.rows.map((row, n) => (
              <tr key={row.key || n}>
                <td>{aiGenerated ? <Input aria-label={`취소 시점 ${n + 1}`} value={row.when}
                  placeholder="취소 시점 입력" disabled={locked} onChange={(value) => changeTiming(n, value)} /> : row.when}</td>
                <td>
                  {platform || aiGenerated ? (
                    <div className="review-rate-wrap">
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        step="any"
                        disabled={locked}
                        aria-label={`${row.when} 수수료율`}
                        value={row.rate ?? ""}
                        placeholder="검토 필요"
                        onChange={(v) => changeRate(n, v)}
                      />
                      <span>% 공제</span>
                      {aiGenerated && row.rate == null && row.legal_standard?.includes("계약금 환급") &&
                        <span className="ai-refund-legal-result">법령: 계약금 환급</span>}
                    </div>
                  ) : row.reference_rate == null ? (
                    "개별 검토"
                  ) : (
                    <span className="reference-rate">
                      {row.reference_rate}%
                      {!templateLayout && (
                        <>
                          {" "}
                          <span className="chip wait">적용 검토</span>
                        </>
                      )}
                    </span>
                  )}
                </td>
                {templateLayout && !aiGenerated && (
                  <>
                    <td>
                      {row.reference_rate == null
                        ? "확인 필요"
                        : row.reference_rate === 0
                          ? "전액 환불"
                          : `${100 - row.reference_rate}% 환불`}
                    </td>
                    <td>
                      <span
                        className={
                          n === 0 && row.reference_rate != null ? "chip inherited" : "chip wait"
                        }
                      >
                        {n === 0 && row.reference_rate != null ? "기준 확인" : "적용 검토"}
                      </span>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {templateLayout ? (
        <>
          <div className="refund-reference-note">
            <strong>{aiGenerated ? "AI가 추출한 법령 조건 · 담당자 검토 필요" : "목업 예시 참고표 · 조회 전용 · 공식 원문 미검증"}</strong>
            <br />
            {aiGenerated ? "환불 조건의 적용 범위와 원문을 확인해 주세요." : industryId === 3
              ? "숙박 · 소비자 귀책 취소 · 시즌별 참고 기준."
              : `${industryName} 업종의 취소 · 환불 검토 기준입니다.`}{" "}
            <strong>{aiGenerated ? "각 조건의 법령 적용 여부를 확인해 주세요." : "수치·기간은 화면 구성 예시이며 공식 원문 검증 전입니다."}</strong>
          </div>
          <p className="refund-source-hint">
            근거 원문 · 귀책사유 · 시즌 · 예외 조건을 함께 확인합니다.
          </p>
          {!aiGenerated && <div className="refund-current-handling">
            <div className="refund-current-heading">
              <strong>현재 서비스 환불 처리</strong>
              <span className="chip inherited">전액 환불만 지원</span>
            </div>
            <div className="refund-current-grid">
              <span>사업자 귀책 취소 등 전액 환불 가능 조건</span>
              <strong>전액 환불</strong>
              <span>일부 공제·예외 사유가 있는 취소</span>
              <strong>담당자 개별 검토</strong>
            </div>
            <p>부분환불 자동 실행은 제공하지 않습니다.</p>
          </div>}
          {!aiGenerated && <div className="refund-inheritance-note">
            플랫폼에는 전액 환불 조건을 상속하고, 상세 공제율은 업종 기준에서 참고합니다.
          </div>}
          <div className="note warn spaced">
            <strong>부분환불 기준은 참고용으로만 보존</strong> · 이 표의 비율로 환불액을 자동
            계산하거나 실행하지 않습니다.
          </div>
        </>
      ) : (
        <div className="note warn spaced">
          {platform
            ? "빈 값은 0%가 아닌 ‘검토 필요’로 유지됩니다. 수치를 입력해도 부분환불이나 자동 공제를 실행하지 않습니다."
            : "기간과 비율은 제공된 목업의 화면 구성 예시입니다. 공식 법령 원문 및 계약과 대조한 후 적용 여부를 결정해 주세요."}
        </div>
      )}
      <div className={templateLayout ? "refund-deadline-row" : ""}>
        <fieldset disabled={locked} className="refund-deadline">
          <F label="환불 기한 (영업일 이내)">
            <Input
              type="number"
              min="1"
              max="365"
              value={policy.deadline_business_days}
              onChange={(v) => onChange({ ...policy, deadline_business_days: v })}
            />
          </F>
        </fieldset>
        {templateLayout && (
          <p className="refund-deadline-hint">
            {aiGenerated ? "법령과 계약에서 환불 기한을 확인해 주세요." : `${policy.deadline_business_days}영업일은 시연용 제안값 · 적용 조건과 기산점 검토 필요`}
          </p>
        )}
      </div>
    </div>
  );
}
