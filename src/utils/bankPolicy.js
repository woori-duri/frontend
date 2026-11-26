/**
 * 담당자: 김다윤
 * 날짜: 2026-11-26
 * 기능: 정산 정책 요약과 목업의 수수료 검토·날짜 범위를 포함한 승인 검증을 제공합니다.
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
 * 날짜: 2026-11-26
 * 기능: 수취 대상·수수료·지급기한·검토용 비율·특화 항목과 날짜 범위를 검증합니다.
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
    p.confirm_rule.days > 365 ||
    !Number.isInteger(p.settlement_cycle.payout_days) ||
    p.settlement_cycle.payout_days < 0 ||
    p.settlement_cycle.payout_days > 365
  )
    return "경과일과 지급기한을 확인하세요.";
  if (
    !Number.isInteger(p.refund_policy.deadline_business_days) ||
    p.refund_policy.deadline_business_days < 1 ||
    p.refund_policy.deadline_business_days > 365
  )
    return "환불 기한을 확인하세요.";
  if (p.refund_policy.rules.some((r) => !r.when.trim() || !["FULL", "REVIEW"].includes(r.result)))
    return "환불 조건과 처리 방식을 확인하세요.";
  if (
    p.refund_policy.review_groups?.some((g) =>
      g.rows.some(
        (r) => r.rate !== null && (!Number.isFinite(r.rate) || r.rate < 0 || r.rate > 100),
      ),
    )
  )
    return "취소 수수료 기준은 0~100% 또는 검토 필요(빈 값)로 입력하세요.";
  if (
    p.custom_fields.some(
      (c) =>
        !c.label.trim() ||
        (c.required &&
          (Array.isArray(c.default_value)
            ? c.default_value.some((x) => !x)
            : c.default_value == null || String(c.default_value).trim() === "")) ||
        (c.type === "date_range" &&
          c.default_value[0] &&
          c.default_value[1] &&
          c.default_value[0] > c.default_value[1]),
    )
  )
    return "업종 특화 항목을 확인하세요.";
  return "";
}
