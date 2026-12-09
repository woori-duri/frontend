/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 김수아
 * 날짜: 2026-12-03
 * 기능: 거래 확정 기준과 상속된 환불 처리 문구를 포함한 정책 입력값을 검증합니다.
 */
/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 플랫폼의 직접 입력 기준 또는 기존 업종 기본 기준을 표시합니다.
 */
export function platformConfirmationLabel(rule, industry) {
  return typeof rule.platform_event_name === "string"
    ? rule.platform_event_name.trim() || "플랫폼 기준 미입력"
    : industry.event;
}

export function confirmationEventLabel(rule, industry) {
  return rule.trigger_source === "PG" ? "PG 결제 승인" : platformConfirmationLabel(rule, industry);
}

/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 수취 대상과 수수료·확정 시점·지급기한을 한국어로 요약합니다.
 */
export function summary(p, i, k) {
  switch (k) {
    case "recipients":
      return p.recipients.selected.join(", ");
    case "fee_policy":
      return `${p.fee_policy.rate} % (허용 ${p.fee_policy.min}~${p.fee_policy.max} %)`;
    case "confirm_rule": {
      const label = `${confirmationEventLabel(p.confirm_rule, i)} 전문 수신`;
      return Number.isInteger(p.confirm_rule.days) ? `${label} + ${p.confirm_rule.days}일` : label;
    }
    case "settlement_cycle": {
      const cycle = p.settlement_cycle;
      if (fixedPayoutLabel(cycle)) return fixedPayoutLabel(cycle);
      const frequency = {
        DAILY: "매일",
        WEEKLY: "주 1회",
        TWICE_MONTHLY: "월 2회",
        MONTHLY: "월 1회",
        AFTER_EVENT: `${confirmationEventLabel(p.confirm_rule, i)} 후`,
        CONTRACTUAL: "계약 주기",
      }[cycle.frequency];
      const weekday = {
        MONDAY: "월요일",
        TUESDAY: "화요일",
        WEDNESDAY: "수요일",
        THURSDAY: "목요일",
        FRIDAY: "금요일",
        SATURDAY: "토요일",
        SUNDAY: "일요일",
      }[cycle.payout_weekday];
      const cadence = [
        frequency,
        weekday,
        cycle.payout_day_of_month ? `매월 ${cycle.payout_day_of_month}일` : "",
      ]
        .filter(Boolean)
        .join(" · ");
      const days =
        cycle.payout_days === "" || cycle.payout_days == null
          ? "지급기한 미입력"
          : `확정 후 ${cycle.payout_days}${cycle.day_basis === "BUSINESS" ? "영업일" : "달력일"} 이내`;
      return [cadence, days].filter(Boolean).join(" · ");
    }
    case "refund_policy": {
      // 최종관 2026-12-08: 승인된 기간별 공제율(예: 0·5·10%)이 있는데도 "전액 환불 검토"로만 보이던 요약을 실제 공제율로 보여 줍니다.
      const refund = p.refund_policy;
      const deadline = `환급 ${refund.deadline_business_days}${refund.day_type === "CALENDAR_DAY" ? "달력일" : "영업일"}`;
      const rows = (refund.review_groups || [])
        .flatMap((group) => group.rows || [])
        .filter((row) => String(row.when || "").trim() && row.rate !== "" && row.rate != null);
      return rows.length
        ? `${rows.map((row) => `${row.when} ${row.rate}%`).join(", ")} · ${deadline}`
        : `전액 환불 검토 · ${deadline}`;
    }
    default:
      return p.custom_fields.map((x) => x.label).join(", ") || "없음";
  }
}

/**
 * 담당자: 김수아
 * 날짜: 2026-12-03
 * 기능: 화면에서 입력하는 수취 대상·지급기한·환불 정책 값을 검증합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-07
 * 기능: 필수 항목을 비워도 넘어가던 경우(정산 기준 시점·플랫폼 거래완료 기준 미선택, 지급 주기·일수 기준 미선택, 취소·환불 조건 0 건, 플랫폼 템플릿의 공제율 빈칸)를 막도록 검사를 보강했습니다.
 */
export function validate(p, { platform = false } = {}) {
  const f = p.fee_policy;
  // 최종관 2026-12-07: 필수 항목이 빈 채로 넘어가지 않게 먼저 확인한다.
  const missing = requiredMissing(p, platform);
  if (missing) return missing;
  if (
    p.confirm_rule.trigger_source === "PLATFORM" &&
    p.confirm_rule.event === "CUSTOM" &&
    !p.confirm_rule.platform_event_name?.trim()
  ) {
    return "플랫폼 거래완료 기준명을 입력하세요.";
  }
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
    (p.confirm_rule.trigger_source === "PLATFORM" &&
      p.confirm_rule.days != null &&
      p.confirm_rule.days !== "" &&
      (!Number.isInteger(p.confirm_rule.days) ||
        p.confirm_rule.days < 0 ||
        p.confirm_rule.days > 365)) ||
    (p.confirm_rule.trigger_source !== "PLATFORM" && p.confirm_rule.trigger_source !== "PG") ||
    !Number.isInteger(p.settlement_cycle.payout_days) ||
    p.settlement_cycle.payout_days < 0 ||
    p.settlement_cycle.payout_days > 365
  )
    return "거래 확정 방식, 확정 후 경과일과 정산 지급기한을 확인하세요.";
  if (
    !Number.isInteger(p.refund_policy.deadline_business_days) ||
    p.refund_policy.deadline_business_days < 1 ||
    p.refund_policy.deadline_business_days > 365
  )
    return "환불 기한을 확인하세요.";
  if (p.refund_policy.rules.some((r) => !r.when.trim() || !r.result?.trim()))
    return "환불 조건과 처리 방식을 확인하세요.";
  // 최종관 2026-12-06: 회색 예시만 보이고 취소 시점이 빈 줄이 그대로 넘어가 AI 대조가 "확인 필요"가 되지 않게 막는다.
  if (p.refund_policy.review_groups?.some((g) => g.rows.some((r) => !String(r.when || "").trim())))
    return "취소·환불 조건에 취소 시점이 비어 있는 줄이 있습니다. 회색 글씨는 예시이니 직접 입력하고, 쓰지 않는 줄은 삭제하세요.";
  if (
    p.refund_policy.review_groups?.some((g) =>
      g.rows.some(
        (r) => r.rate !== null && (!Number.isFinite(r.rate) || r.rate < 0 || r.rate > 100),
      ),
    )
  )
    return "취소 수수료 기준은 0~100 % 또는 검토 필요(빈 값)로 입력하세요.";
  if (
    p.custom_fields.some(
      (c) =>
        !c.label.trim() ||
        (c.required &&
          (c.format === "" ||
            (Array.isArray(c.default_value)
              ? c.default_value.some((x) => !x)
              : c.default_value == null || String(c.default_value).trim() === ""))) ||
        (c.type === "date_range" &&
          c.default_value[0] &&
          c.default_value[1] &&
          c.default_value[0] > c.default_value[1]),
    )
  )
    return "업종 특화 항목을 확인하세요.";
  return "";
}

/**
 * 담당자: 최종관
 * 날짜: 2026-12-07
 * 기능: 필수 항목 중 비어 있는 첫 항목의 안내 문구를 돌려주고, 모두 채워졌으면 빈 문자열을 돌려줍니다.
 */
function requiredMissing(p, platform) {
  const confirm = p.confirm_rule || {};
  if (confirm.trigger_source !== "PLATFORM" && confirm.trigger_source !== "PG")
    return "정산 기준 시점을 선택하세요(PG 결제 승인 또는 플랫폼 거래완료).";
  if (
    confirm.trigger_source === "PLATFORM" &&
    !String(confirm.event || confirm.platform_event_name || "").trim()
  )
    return "플랫폼 거래완료 기준을 선택하세요.";
  const cycle = p.settlement_cycle || {};
  if (confirm.trigger_source === "PG" && !cycle.frequency) return "정산 주기를 선택하세요.";
  if (!fixedPayoutLabel(cycle) && cycle.day_basis !== "BUSINESS" && cycle.day_basis !== "CALENDAR")
    return "지급기한의 일수 기준(영업일 또는 달력일)을 선택하세요.";
  const refund = p.refund_policy || {};
  const rows = (refund.review_groups || []).flatMap((group) => group.rows || []);
  if (!rows.length && !(refund.rules || []).length)
    return "취소·환불 조건을 한 개 이상 입력하세요.";
  // 플랫폼 템플릿은 실제 계약 조건이므로 공제율이 필수다. 계약금 환급처럼 공제율이 없는 법령 기준 줄만 빈칸을 허용한다.
  if (
    platform &&
    rows.some(
      (row) =>
        (row.rate === null || row.rate === "" || row.rate === undefined) &&
        !String(row.legal_standard || "").includes("계약금 환급"),
    )
  )
    return "취소·환불 조건마다 공제율을 입력하세요.";
  return "";
}

// 담당자: 김수아 / 날짜: 2026-12-01 / 기능: 고정 지급일을 경과일 지급기한과 구분합니다.
export function fixedPayoutLabel(cycle) {
  if (cycle.frequency === "MONTHLY" && cycle.payout_day_of_month)
    return `매월 ${cycle.payout_day_of_month}일 지급`;
  const weekdays = {
    MONDAY: "월요일",
    TUESDAY: "화요일",
    WEDNESDAY: "수요일",
    THURSDAY: "목요일",
    FRIDAY: "금요일",
    SATURDAY: "토요일",
    SUNDAY: "일요일",
  };
  if (cycle.frequency === "WEEKLY" && weekdays[cycle.payout_weekday])
    return `주 1회 ${weekdays[cycle.payout_weekday]} 지급`;
  return "";
}
