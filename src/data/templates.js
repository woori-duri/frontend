/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: safe-react의 의약품·항공 승인 템플릿을 기존 템플릿 화면에 연결합니다.
 */
import { sourceDatabase } from "./sourceDatabase.js";
import { policyToRules, payoutLabel } from "../utils/importedData.js";

const initialTemplates = sourceDatabase.industry_template.map((template) => {
  const industry = sourceDatabase.industry.find(
    (item) => item.industry_id === template.industry_id,
  );
  return {
    ...template,
    id: `industry-template-${template.template_id}`,
    industry: industry.industry_name,
    version: template.version,
    cycle: payoutLabel(template),
    publishedAt: template.approved_at.slice(0, 10).replaceAll("-", ". "),
    status: template.status === "APPROVED" ? "승인·배포됨" : "승인 대기",
    rate: template.fee_policy.max,
    defaultRate: template.fee_policy.rate,
    rules: policyToRules(template, industry, `template-${template.template_id}`),
    evidence: template.law_refs.map((ref) =>
      sourceDatabase.law.find((item) => item.law_id === ref.law_id),
    ),
  };
});

export { initialTemplates };
