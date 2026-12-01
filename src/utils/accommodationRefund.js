export function refundGroups(draft) {
  const existing = draft.refund_policy?.groups || [];
  if (draft.industry?.industry_code !== "ACC" || existing.some((group) =>
    group.conditions?.some((rule) => rule.cancel_timing && rule.deduction_rate != null))) return existing;
  const law = draft.laws?.find((item) => item.category === "ACC" && item.source_text?.includes("[1) 성수기"));
  if (!law) return existing;
  const source = law.source_text;
  const sections = [
    ["peak_weekday", "성수기 · 주중", 1], ["peak_weekend", "성수기 · 주말", 2],
    ["off_weekday", "비수기 · 주중", 3], ["off_weekend", "비수기 · 주말", 4],
  ];
  const parsed = sections.map(([key, label, number]) => {
    const start = source.indexOf(`[${number})`);
    const end = source.indexOf(`[${number + 1})`, start + 1);
    const section = start < 0 ? "" : source.slice(start, end < 0 ? undefined : end);
    const consumer = section.match(/- 소비자의[^\n]*\n([\s\S]*?)(?=\n- 사업자의|\n\[|$)/)?.[1] || "";
    const conditions = consumer.split(/\r?\n/).map((line, index) => {
      const match = line.trim().match(/^·\s*(.*?)\s*→\s*(.*)$/);
      if (!match) return null;
      const timing = match[1].replaceAll("사용예정일 ", "").replaceAll(" 취소", "").trim();
      const rate = match[2].match(/총요금의\s*(\d+(?:\.\d+)?)%\s*공제/);
      return { rule_id: `${key}_${index}`, condition: match[1], cancel_timing: timing,
        deduction_rate: rate ? Number(rate[1]) : null, responsible_party: "CONSUMER",
        legal_standard: match[2], basis: { origin: "DISPUTE_STANDARD", reason: "숙박업 소비자 취소 기준 원문",
          law_ids: [law.law_id], needs_review: true }, exceptions: [] };
    }).filter(Boolean);
    return { group_key: key, group_name: label, conditions };
  }).filter((group) => group.conditions.length);
  return parsed.length === 4 ? parsed : existing;
}
