/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 원본 정산 정책과 입점사 데이터를 safe_demo의 화면 표시 형식으로 변환합니다.
 */
import { confirmationEventLabel } from "./bankPolicy.js";

/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 원본의 거래 확정·수수료·환불·특화 조건을 누락 없이 표시용 규칙으로 변환합니다.
 */
export function policyToRules(policy, industry, prefix) {
  const rule = (key, name, value, required = "필수") => ({
    id: `${prefix}-${key}`,
    name,
    value,
    required,
    origin: "manual",
  });
  return [
    rule("recipients", "수취 대상", policy.recipients.selected.join(", ")),
    rule(
      "fee",
      "수수료 정책",
      `${policy.fee_policy.rate} % (허용 ${policy.fee_policy.min}~${policy.fee_policy.max} %)`,
    ),
    rule(
      "confirm",
      "정산 기준 시점",
      `${confirmationEventLabel(policy.confirm_rule, industry)} 수신 후 ${policy.confirm_rule.days}일 확정`,
    ),
    rule("cycle", "정산 지급기한", payoutLabel(policy)),
    ...policy.refund_policy.rules.map((item, index) =>
      rule(`refund-${index}`, item.when, item.result === "FULL" ? "전액 환불" : "검토 필요"),
    ),
    rule(
      "refund-deadline",
      "환급 검토 기한",
      `${policy.refund_policy.deadline_business_days}영업일 (적용 조건 검토 필요)`,
    ),
    ...policy.custom_fields.map((field) =>
      rule(
        `custom-${field.key}`,
        field.label,
        Array.isArray(field.default_value)
          ? field.default_value.filter(Boolean).join(" ~ ") || "미설정"
          : field.default_value || "미설정",
        field.required ? "필수" : "선택",
      ),
    ),
  ];
}

export function payoutLabel(policy) {
  return `확정 후 ${policy.settlement_cycle.payout_days}${policy.settlement_cycle.day_basis === "BUSINESS" ? "영업일" : "일"} 이내`;
}

/**
 * 담당자: 김수아
 * 날짜: 2026-11-24
 * 기능: 원본에 없는 사업자번호와 지역을 임의 생성하지 않고 입점사 표시 데이터를 구성합니다.
 */
export function merchantToView(merchant, account, cycle, rate) {
  return {
    ...merchant,
    id: merchant.merchant_id ?? merchant.merchant_code,
    name: merchant.merchant_name,
    businessNumber: "미제공",
    region: "미제공",
    account: account?.account_number ?? merchant.account,
    cycle,
    rate,
    status: merchant.status === "ACTIVE" ? "정상" : "확인 필요",
  };
}
