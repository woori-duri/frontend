/**
 * 담당자: 김수아
 * 날짜: 2026-12-01
 * 기능: 여섯 업종의 환불 중복 시점을 정리하고 숙박업의 분쟁기준 원문을 표시합니다.
 */
const conflictMessage = "같은 취소 시점에 서로 다른 환불 기준이 있어 검토가 필요합니다.";

/**
 * 담당자: 김수아
 * 날짜: 2026-12-01
 * 기능: 한 그룹에서 같은 취소 시점의 조건을 하나로 합치고 상충하는 기준은 미확정으로 표시합니다.
 */
function deduplicate(groups) {
  return groups.map((group) => {
    const seen = new Map();
    const conditions = [];
    for (const rule of group.conditions || []) {
      const timing = (rule.cancel_timing || "").replace(/\s+/g, "").toLowerCase();
      const key = timing || `condition:${(rule.condition || "").replace(/\s+/g, "").toLowerCase()}`;
      const previous = seen.get(key);
      if (!previous) {
        const copy = { ...rule };
        seen.set(key, copy);
        conditions.push(copy);
        continue;
      }
      const same = previous.condition?.trim() === rule.condition?.trim() &&
        previous.deduction_rate === rule.deduction_rate &&
        previous.responsible_party === rule.responsible_party;
      if (same) {
        previous.basis = {
          ...previous.basis,
          law_ids: [...new Set([...(previous.basis?.law_ids || []), ...(rule.basis?.law_ids || [])])],
        };
      }
      if (!same) {
        const extra = rule.condition?.trim();
        if (extra && !previous.condition?.includes(extra)) {
          previous.condition = [previous.condition?.trim(), extra].filter(Boolean).join(" / ");
        }
        previous.deduction_rate = null;
        previous.legal_standard = conflictMessage;
        previous.basis = {
          origin: "UNVERIFIED",
          reason: "동일 취소 시점의 조건 또는 공제율이 충돌합니다.",
          law_ids: [],
          needs_review: true,
        };
      }
    }
    return { ...group, conditions };
  });
}

export function refundGroups(draft) {
  const existing = draft.refund_policy?.groups || [];
  if (draft.industry?.industry_code !== "ACC") return deduplicate(existing);
  const law = draft.laws?.find(
    (item) => item.category === "ACC" && item.source_text?.includes("[1) 성수기"),
  );
  if (!law) return deduplicate(existing);
  const source = law.source_text;
  const sections = [
    ["peak_weekday", "성수기 · 주중", 1],
    ["peak_weekend", "성수기 · 주말", 2],
    ["off_weekday", "비수기 · 주중", 3],
    ["off_weekend", "비수기 · 주말", 4],
  ];
  const parsed = sections
    .map(([key, label, number]) => {
      const start = source.indexOf(`[${number})`);
      const end = source.indexOf(`[${number + 1})`, start + 1);
      const section = start < 0 ? "" : source.slice(start, end < 0 ? undefined : end);
      const consumer =
        section.match(/- 소비자의[^\n]*\n([\s\S]*?)(?=\n- 사업자의|\n\[|$)/)?.[1] || "";
      const conditions = consumer
        .split(/\r?\n/)
        .map((line, index) => {
          const match = line.trim().match(/^·\s*(.*?)\s*→\s*(.*)$/);
          if (!match) return null;
          const timing = match[1].replaceAll("사용예정일 ", "").replaceAll(" 취소", "").trim();
          const rate = match[2].match(/총요금의\s*(\d+(?:\.\d+)?)%\s*공제/);
          return {
            rule_id: `${key}_${index}`,
            condition: match[1],
            cancel_timing: timing,
            deduction_rate: rate ? Number(rate[1]) : null,
            responsible_party: "CONSUMER",
            legal_standard: match[2],
            basis: {
              origin: "DISPUTE_STANDARD",
              reason: "숙박업 소비자 취소 기준 원문",
              law_ids: [law.law_id],
              needs_review: true,
            },
            exceptions: [],
          };
        })
        .filter(Boolean);
      return { group_key: key, group_name: label, conditions };
    })
    .filter((group) => group.conditions.length);
  if (existing.length) {
    return deduplicate(existing.map((group) => {
      const matched = parsed.find(
        (reference) =>
          reference.group_key === group.group_key ||
          reference.group_name.replace(/\s|·/g, "") === group.group_name?.replace(/\s|·/g, ""),
      );
      const refundText = matched?.conditions.find(
        (rule) =>
          rule.condition.includes("24시간") &&
          rule.condition.includes("10일") &&
          rule.legal_standard?.includes("계약금 환급"),
      )?.legal_standard;
      return {
        ...group,
        conditions: (group.conditions || []).map((rule) => {
          const timing = `${rule.cancel_timing || ""} ${rule.condition || ""}`;
          if (rule.deduction_rate != null || rule.legal_standard || !refundText) return rule;
          if (/24시간/.test(timing) || (/10일\s*전/.test(timing) && /계약금 환급/.test(timing)))
            return { ...rule, legal_standard: refundText };
          if (/10일\s*전/.test(timing) && /성수기/.test(group.group_name || ""))
            return { ...rule, legal_standard: refundText };
          return rule;
        }),
      };
    }));
  }
  return deduplicate(parsed.length === 4 ? parsed : existing);
}
