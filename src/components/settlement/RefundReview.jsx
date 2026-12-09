/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 김수아
 * 날짜: 2026-12-02
 * 기능: 상속된 환불 기준 원문과 플랫폼 처리 선택값을 함께 표시합니다.
 */
/** 담당자: 최윤하 / 날짜: 2026-12-07 / 기능: 환불 기준 구분에 공통 내부 탭을 사용합니다. */
import { useState } from "react";
import { getReviewGroups } from "../../data/mockupPolicy.js";
import { clone } from "../../utils/safeReactData.js";
import { F, Input, Sel } from "../ui/BankControls.jsx";
import Tabs from "../ui/Tabs.jsx";

/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 입점사 계약서 제5조(결제일로부터 7일 10 %·14일 5 %·21일 0 %)와 맞도록 업종과 행 순서에 따른 취소 조건·공제율 예시를 만듭니다.
 */
const REFUND_EXAMPLE_STEPS = [
  [7, 10],
  [14, 5],
  [21, 0],
];
function refundExample(industryName, index) {
  const [days, rate] = REFUND_EXAMPLE_STEPS[index] || REFUND_EXAMPLE_STEPS.at(-1);
  const subject = industryName === "의약품" ? "의약품 주문 취소" : "항공권 취소";
  return { when: `예: 결제일로부터 ${days}일 이내 ${subject}`, rate: `예: ${rate}` };
}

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
  const groups = aiGenerated ? policy.review_groups || [] : getReviewGroups(policy, industryId);
  const [active, setActive] = useState(groups[0]?.key);
  const group = groups.find((g) => g.key === active) || groups[0];
  const emptyAiRules = aiGenerated && (!group || group.rows.length === 0);
  /**
   * 담당자: 김수아
   * 날짜: 2026-12-01
   * 기능: 빈 수수료율을 검토 필요로 유지하며 현재 시즌의 검토 기준을 갱신합니다.
   */
  function changeRate(index, value) {
    if (value !== "" && (!/^\d+(?:\.\d*)?$/.test(value) || Number(value) > 100)) return;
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
  /**
   * 담당자: 김수아
   * 날짜: 2026-12-01
   * 기능: 근거가 없는 초안에는 빈 그룹을 만들고 담당자 입력 행을 추가합니다.
   */
  function addTiming() {
    const next = clone(groups);
    let selected = next.find((g) => g.key === group?.key);
    if (!selected) {
      selected = { key: "staff-conditions", label: "취소·환불 조건", rows: [] };
      next.push(selected);
      setActive(selected.key);
    }
    selected.rows.push({
      key: `custom-${crypto.randomUUID()}`,
      when: "",
      rate: null,
      legal_standard: "",
      source: "UNVERIFIED",
    });
    onChange({ ...policy, review_groups: next });
  }
  function deleteTiming(index) {
    const next = clone(groups);
    const selected = next.find((g) => g.key === group.key);
    selected.rows = selected.rows.filter((_, rowIndex) => rowIndex !== index);
    onChange({ ...policy, review_groups: next });
  }
  function changeRule(index, field, value) {
    onChange({
      ...policy,
      rules: policy.rules.map((rule, rowIndex) =>
        rowIndex === index ? { ...rule, [field]: value } : rule,
      ),
    });
  }
  function addRule() {
    onChange({ ...policy, rules: [...policy.rules, { when: "", result: "REVIEW" }] });
  }
  function deleteRule(index) {
    onChange({ ...policy, rules: policy.rules.filter((_, rowIndex) => rowIndex !== index) });
  }
  return (
    <div className={aiGenerated ? "refund-review ai-refund-review" : "refund-review"}>
      {!templateLayout && (
        <div className="review-intro">
          <span className="chip inherited">전액 환불만 지원</span>
          <span>수수료 기준은 검토용이며 자동 공제에 사용되지 않습니다.</span>
        </div>
      )}
      {platform && !templateLayout && (
        <fieldset disabled={locked}>
          <div className="scroll">
            <table className="refundtbl">
              <thead>
                <tr>
                  <th>취소 조건</th>
                  <th>환불 처리</th>
                  <th>관리</th>
                </tr>
              </thead>
              <tbody>
                {policy.rules.map((rule, n) => (
                  <tr key={n}>
                    <td>
                      {/* 최종관 2026-12-06: 계약서 제5조와 같은 형식의 취소 조건 예시를 보여준다. */}
                      <Input
                        aria-label={`취소 조건 ${n + 1}`}
                        placeholder={refundExample(industryName, n).when}
                        value={rule.when}
                        onChange={(when) => changeRule(n, "when", when)}
                      />
                    </td>
                    <td>
                      <Sel
                        value={["FULL", "REVIEW"].includes(rule.result) ? rule.result : "REVIEW"}
                        opts={[
                          ["FULL", "전액 환불"],
                          ["REVIEW", "담당자 개별 검토"],
                        ]}
                        onChange={(result) => changeRule(n, "result", result)}
                      />
                      {(rule.legal_standard ||
                        (!["FULL", "REVIEW"].includes(rule.result) && rule.result)) && (
                        <div className="ai-refund-legal-result">
                          {rule.legal_standard || rule.result}
                        </div>
                      )}
                    </td>
                    <td className="refund-rule-actions">
                      <button
                        type="button"
                        className="refund-row-delete"
                        onClick={() => deleteRule(n)}
                        aria-label={`취소 환불 규칙 ${n + 1}행 삭제`}
                      >
                        삭제
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button type="button" className="refund-row-add" onClick={addRule}>
              + 행 추가
            </button>
          </div>
        </fieldset>
      )}
      {!templateLayout && (
        <div className="between spaced">
          <h3>{platform ? "취소·환불 수수료 검토 기준" : "취소 시점별 참고 기준"}</h3>
          <span className="chip wait">{platform ? "담당자 검토" : "참고 자료"}</span>
        </div>
      )}
      {(!aiGenerated || groups.length > 0) && (
        <div className={templateLayout ? "industry-template-season-row" : undefined}>
          <Tabs
            items={groups.map((g) => ({
              value: g.key,
              label: templateLayout ? g.label.replace(" · ", " ") : g.label,
            }))}
            value={group.key}
            onChange={setActive}
            label="취소 기준 구분"
            level="secondary"
          />
          {templateLayout && (
            <div className="season-indicator">
              조회 중인 시즌: <strong>{group.label.replace(" · ", " ")}</strong>
            </div>
          )}
        </div>
      )}
      {emptyAiRules ? (
        <div className="refund-empty-state">
          <strong>적용 기준 확인 필요</strong>
          <p>등록된 취소·환불 조건이 없습니다. 계약과 근거를 확인한 뒤 조건을 추가하세요.</p>
          <button type="button" className="refund-row-add" disabled={locked} onClick={addTiming}>
            ＋ 조건 추가
          </button>
        </div>
      ) : (
        <div className={`scroll${aiGenerated ? " refund-edit-table" : ""}`}>
          <table>
            <thead>
              <tr>
                <th>
                  {aiGenerated && industryName === "숙박"
                    ? "취소 시점 (숙박 예정일 기준)"
                    : "취소 시점"}
                </th>
                <th>
                  {aiGenerated
                    ? "환불 및 위약금 공제 처리"
                    : platform
                      ? "수수료 기준 (검토용)"
                      : templateLayout
                        ? "예상 공제율"
                        : "참고 수수료"}
                </th>
                {templateLayout && !aiGenerated && (
                  <>
                    <th>예상 환급액</th>
                    <th>검토 상태</th>
                  </>
                )}
                {aiGenerated && <th>관리</th>}
              </tr>
            </thead>
            <tbody>
              {group.rows.map((row, n) => (
                <tr key={row.key || n}>
                  <td>
                    {aiGenerated ? (
                      <Input
                        aria-label={`취소 시점 ${n + 1}`}
                        value={row.when}
                        placeholder={refundExample(industryName, n).when}
                        disabled={locked}
                        onChange={(value) => changeTiming(n, value)}
                      />
                    ) : (
                      row.when
                    )}
                  </td>
                  <td data-quantity="true">
                    {platform || aiGenerated ? (
                      <div className="review-rate-wrap">
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          step="any"
                          disabled={locked}
                          aria-label={`${row.when || `취소 조건 ${n + 1}`} 공제율`}
                          value={row.rate ?? ""}
                          // 최종관 2026-12-06: 계약서 제5조 예시(7일 10 %·14일 5 %·21일 0 %)에 맞춘 공제율 예시를 보여준다.
                          placeholder={refundExample(industryName, n).rate}
                          onChange={(v) => changeRate(n, v)}
                        />
                        <span>% 공제</span>
                      </div>
                    ) : row.reference_rate == null ? (
                      "개별 검토"
                    ) : (
                      <span className="reference-rate">
                        {row.reference_rate} %
                        {!templateLayout && (
                          <>
                            {" "}
                            <span className="chip wait">적용 검토</span>
                          </>
                        )}
                      </span>
                    )}
                  </td>
                  {aiGenerated && (
                    <td className="refund-rule-actions">
                      <button
                        type="button"
                        className="refund-row-delete"
                        disabled={locked}
                        onClick={() => deleteTiming(n)}
                        aria-label={`취소 환불 조건 ${n + 1}행 삭제`}
                      >
                        삭제
                      </button>
                    </td>
                  )}
                  {templateLayout && !aiGenerated && (
                    <>
                      <td data-quantity="true">
                        {row.reference_rate == null
                          ? "확인 필요"
                          : row.reference_rate === 0
                            ? "전액 환불"
                            : `${100 - row.reference_rate} % 환불`}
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
      )}
      {aiGenerated && !emptyAiRules && (
        <button type="button" className="refund-row-add" disabled={locked} onClick={addTiming}>
          ＋ 조건 추가
        </button>
      )}
      {templateLayout ? (
        <>
          {!aiGenerated && (
            <div className="refund-current-handling">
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
            </div>
          )}
          {!aiGenerated && (
            <div className="refund-inheritance-note">
              플랫폼에는 전액 환불 조건을 상속하고, 상세 공제율은 업종 기준에서 참고합니다.
            </div>
          )}
        </>
      ) : (
        <div className="note warn spaced">
          {platform
            ? "빈 값은 0 %가 아닌 ‘검토 필요’로 유지됩니다. 수치를 입력해도 부분환불이나 자동 공제를 실행하지 않습니다."
            : "기간과 비율은 계약 및 적용 법령과 대조한 뒤 입력해 주세요."}
        </div>
      )}
      <div className={templateLayout ? "refund-deadline-row" : ""}>
        <fieldset disabled={locked} className="refund-deadline">
          <F label="소비자 환급 기한">
            <div className="unit-input compact refund-deadline-input">
              <Input
                type="number"
                min="1"
                max="365"
                value={policy.deadline_business_days}
                placeholder="예: 7"
                onChange={(v) => onChange({ ...policy, deadline_business_days: v })}
              />
              <span>일</span>
            </div>
          </F>
        </fieldset>
        {templateLayout && (
          <p className="refund-deadline-hint">
            {aiGenerated
              ? `법령 값이 없으면 기본값 3영업일을 표시합니다. 적용 법령, 거래 유형과 기산점을 확인하세요. 소비자 환급기한이며 입점사 정산기한과 다릅니다.`
              : `${policy.deadline_business_days}${policy.day_type === "CALENDAR_DAY" ? "달력일" : "영업일"}은 시연용 제안값 · 적용 조건과 기산점 검토 필요`}
          </p>
        )}
      </div>
    </div>
  );
}
