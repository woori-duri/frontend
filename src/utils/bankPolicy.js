/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 정산 정책 요약과 승인 요청 전 유효성 검증을 제공합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 수취 대상과 수수료·확정 시점·지급기한을 한국어로 요약합니다.
 */
export function summary(p, i, k) {
  switch (k) {
    case "recipients":
      return p.recipients.selected.join(", ");
    case "fee_policy":
      return `${p.fee_policy.rate}% (허용 ${p.fee_policy.min}~${p.fee_policy.max}%)`;
    case "confirm_rule":
      return `${p.confirm_rule.trigger_source === "PG" ? "PG 결제 승인" : i.event} 전문 수신 + ${p.confirm_rule.days}일`;
    case "settlement_cycle":
      return `확정 후 ${p.settlement_cycle.payout_days}${p.settlement_cycle.day_basis === "BUSINESS" ? "영업일" : "달력일"} 이내`;
    case "refund_policy":
      return `전액 환불 검토 · ${p.refund_policy.deadline_business_days}영업일`;
    default:
      return p.custom_fields.map((x) => x.label).join(", ") || "없음";
  }
}

/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 수취 대상·수수료 범위·지급기한·환불·특화 항목을 검증합니다.
 */
export function validate(p) {
  const f = p.fee_policy;
  if (!p.recipients.selected.length) return "수취 대상을 선택하세요.";
  if (
    ![f.min, f.max, f.rate].every(Number.isFinite) ||
    f.min < 0 ||
    f.max > 100 ||
    f.min > f.rate ||
    f.rate > f.max
  )
    return "수수료 허용 범위를 확인하세요.";
  if (
    !Number.isInteger(p.confirm_rule.days) ||
    p.confirm_rule.days < 0 ||
    !Number.isInteger(p.settlement_cycle.payout_days) ||
    p.settlement_cycle.payout_days < 0
  )
    return "경과일과 지급기한을 확인하세요.";
  if (
    !Number.isInteger(p.refund_policy.deadline_business_days) ||
    p.refund_policy.deadline_business_days < 1
  )
    return "환불 기한을 확인하세요.";
  if (
    p.custom_fields.some(
      (c) =>
        !c.label.trim() ||
        (c.required &&
          (Array.isArray(c.default_value)
            ? c.default_value.some((x) => !x)
            : String(c.default_value).trim() === "")),
    )
  )
    return "업종 특화 항목을 확인하세요.";
  return "";
}
