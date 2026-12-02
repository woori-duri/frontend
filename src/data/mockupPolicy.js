/**
 * 담당자: 김다윤
 * 날짜: 2026-12-02
 * 기능: 제공된 목업의 숙박 취소 수수료 참고표와 누락된 환불 규칙의 안전한 기본값을 정의합니다.
 */
export const accommodationReviewGroups = [
  ["peak_weekday", "성수기 · 주중", [0, 10, 30, 50, 80]],
  ["peak_weekend", "성수기 · 주말", [0, 20, 40, 60, 90]],
  ["off_weekday", "비수기 · 주중", [0, 0, 10, 30, 50]],
  ["off_weekend", "비수기 · 주말", [0, 10, 20, 40, 60]],
].map(([key, label, rates]) => ({
  key,
  label,
  rows: [
    "이용 10일 전까지",
    "이용 7일 전까지",
    "이용 5일 전까지",
    "이용 3일 전까지",
    "이용 1일 전 ~ 당일",
  ].map((when, n) => ({
    key: `r${n}`,
    when,
    rate: null,
    reference_rate: rates[n],
  })),
}));

/**
 * 담당자: 김다윤
 * 날짜: 2026-11-26
 * 기능: 기존 정책을 보존하면서 목업의 취소 수수료 검토 항목을 준비합니다.
 */
export function getReviewGroups(policy, industryId) {
  if (policy?.review_groups?.length) return policy.review_groups;
  if (industryId === 3) return accommodationReviewGroups;
  return [
    {
      key: "standard",
      label: "기본 취소 기준",
      rows: (Array.isArray(policy?.rules) ? policy.rules : []).map((rule, n) => ({
        key: `r${n}`,
        when: rule.when,
        rate: null,
      })),
    },
  ];
}
