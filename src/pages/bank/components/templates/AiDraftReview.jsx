import { useRef, useState } from "react";
import { Chip } from "../../../../components/ui/BankControls.jsx";
import Rules from "../../../../components/settlement/PolicyRules.jsx";
import TemplatePreview from "./TemplatePreview.jsx";
import IndustryTemplateHeader from "./IndustryTemplateHeader.jsx";
import { industries } from "../../../../constants/industries.js";
import { refundGroups } from "../../../../utils/accommodationRefund.js";

function toEditorPolicy(draft) {
  const candidateDetails = draft.recipients?.option_details || [];
  const candidates = candidateDetails.map((item) => item.label);
  const selectedCodes = draft.recipients?.selected || [];
  const displaySelected = selectedCodes.length ? selectedCodes : ["PLATFORM"];
  const groups = refundGroups(draft).map((group, index) => ({
    key: group.group_key || `group-${index}`,
    label: group.group_name || "환불 조건",
    rows: (group.conditions || []).map((rule, rowIndex) => ({
      key: rule.rule_id || `rule-${rowIndex}`,
      when: rule.cancel_timing || "",
      rate: rule.deduction_rate ?? null,
      reference_rate: rule.deduction_rate ?? null,
      legal_standard: rule.legal_standard || "",
    })),
  }));
  if (!groups.length) groups.push({ key: "pending", label: "환불 조건 확인 필요",
    rows: [{ key: "pending", when: "법령 근거 확인 필요", rate: null, reference_rate: null }] });
  return {
    status: draft.status || "DRAFT",
    recipients: { candidates, selected: candidateDetails
      .filter((item) => displaySelected.includes(item.code)).map((item) => item.label) },
    fee_policy: { rate: draft.fee_policy?.rate ?? "", min: draft.fee_policy?.min ?? "", max: draft.fee_policy?.max ?? "" },
    confirm_rule: { trigger_source: draft.confirm_rule?.source || "", event: draft.confirm_rule?.event || "",
      days: draft.confirm_rule?.delay_days ?? "" },
    settlement_cycle: { payout_days: draft.settlement_cycle?.payout_days ?? "",
      day_basis: draft.settlement_cycle?.day_type === "BUSINESS_DAY" ? "BUSINESS"
        : draft.settlement_cycle?.day_type === "CALENDAR_DAY" ? "CALENDAR" : "" },
    refund_policy: { review_groups: groups, rules: groups.flatMap((group) => group.rows.map((row) => ({
      when: row.when, result: "REVIEW" }))), deadline_business_days: draft.refund_policy?.refund_deadline_days ?? "" },
    custom_fields: (draft.custom_fields || []).map((field, index) => ({
      key: field.key || `field-${index}`, label: field.name || field.key || "항목명 확인 필요",
      type: field.format === "date_range" ? "date_range" : field.format === "number" ? "number" : "text",
      format: field.format || "", required: Boolean(field.required),
      default_value: field.format === "date_range" ? ["", ""] : field.value ?? "",
    })),
  };
}

function toApiDraft(policy, original) {
  const nullableNumber = (value) => value === "" || value == null ? null : Number(value);
  const revised = (key, next) => JSON.stringify(policy[key]) === JSON.stringify(toEditorPolicy(original)[key])
    ? original[key]?.basis
    : { origin: "UNVERIFIED", reason: "담당자가 입력한 값입니다. 계약 및 법령 근거 확인이 필요합니다.",
      law_ids: [], needs_review: true };
  const selectedCodes = [...new Set((original.recipients?.option_details || [])
    .filter((item) => policy.recipients.selected.includes(item.label)).map((item) => item.code))];
  const customFields = policy.custom_fields.map((field) => {
    const source = (original.custom_fields || []).find((item) => item.key === field.key);
    return { ...source, key: field.key, name: field.label, format: field.format || field.type,
      required: field.required, value: field.default_value === "" ? null : field.default_value,
      basis: source?.basis || { origin: "UNVERIFIED", reason: "담당자 입력 항목", law_ids: [], needs_review: true } };
  });
  const updatedRefundGroups = refundGroups(original).map((group, groupIndex) => ({
    ...group,
    conditions: (group.conditions || []).map((rule, ruleIndex) => {
      const edited = policy.refund_policy.review_groups?.[groupIndex]?.rows?.[ruleIndex];
      if (!edited) return rule;
      const timing = edited.when?.trim() || null;
      const rate = nullableNumber(edited.rate);
      if (timing === (rule.cancel_timing || null) && rate === (rule.deduction_rate ?? null)) return rule;
      return { ...rule, cancel_timing: timing, deduction_rate: rate,
        basis: { origin: "UNVERIFIED", reason: "담당자가 수정한 취소 시점 또는 공제율입니다. 법령 근거를 다시 확인해 주세요.",
          law_ids: [], needs_review: true } };
    }),
  }));
  return {
    recipients: { ...original.recipients, selected: selectedCodes },
    fee_policy: { ...original.fee_policy, rate: nullableNumber(policy.fee_policy.rate),
      min: nullableNumber(policy.fee_policy.min), max: nullableNumber(policy.fee_policy.max),
      basis: revised("fee_policy") },
    confirm_rule: { ...original.confirm_rule, source: policy.confirm_rule.trigger_source || null,
      event: policy.confirm_rule.event || null, delay_days: nullableNumber(policy.confirm_rule.days),
      basis: revised("confirm_rule") },
    settlement_cycle: { ...original.settlement_cycle, payout_days: nullableNumber(policy.settlement_cycle.payout_days),
      day_type: policy.settlement_cycle.day_basis === "BUSINESS" ? "BUSINESS_DAY"
        : policy.settlement_cycle.day_basis === "CALENDAR" ? "CALENDAR_DAY" : null,
      basis: revised("settlement_cycle") },
    refund_policy: { ...original.refund_policy, groups: updatedRefundGroups,
      refund_deadline_days: nullableNumber(policy.refund_policy.deadline_business_days),
      day_type: policy.refund_policy.deadline_business_days === "" ? null : "BUSINESS_DAY",
      basis: revised("refund_policy") },
    custom_fields: customFields,
  };
}

export default function AiDraftReview({ draft, onBack }) {
  const [policy, setPolicy] = useState(() => toEditorPolicy(draft));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [savedDraft, setSavedDraft] = useState(draft);
  const evidenceDialog = useRef(null);
  const [selectedLaw, setSelectedLaw] = useState(null);
  const industry = industries.find((item) => item.industry_name === draft.industry?.industry_name)
    || industries.find((item) => item.industry_id === draft.industry_id) || industries[0];
  const laws = draft.laws || [];
  function changePolicy(next) {
    setPolicy(next);
    setNotice("");
  }
  async function saveDraft(submit = false) {
    setSaving(true);
    setError("");
    try {
      const payload = toApiDraft(policy, savedDraft);
      const response = await fetch(`/api/v1/industry-templates/${draft.template_id}/draft`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error("초안 저장에 실패했습니다.");
      if (submit) {
        const review = await fetch(`/api/v1/industry-templates/${draft.template_id}/request-review`, { method: "POST" });
        if (!review.ok) {
          const detail = await review.json().catch(() => ({}));
          throw new Error(detail.message || "승인 요청에 실패했습니다. 초안은 저장되었습니다.");
        }
      }
      setSavedDraft({ ...savedDraft, ...payload, status: submit ? "IN_REVIEW" : "DRAFT" });
      setNotice(submit ? "승인 요청을 등록했습니다." : "수정한 초안을 DB에 저장했습니다.");
    } catch (cause) { setError(cause.message); }
    finally { setSaving(false); }
  }
  return <div className="industry-editor-page industry-template-editor ai-draft-original">
    <IndustryTemplateHeader go={onBack} industryName={industry.industry_name}>
      <span className="chip inherited">{savedDraft.status === "IN_REVIEW" ? "승인 검토 대기" : "AI 초안 · 담당자 검토"}</span>
      {savedDraft.status === "DRAFT" && <>
        <button type="button" className="btn" disabled={saving} onClick={() => saveDraft(false)}>{saving ? "저장 중…" : "초안 저장"}</button>
        <button type="button" className="btn primary" disabled={saving} onClick={() => saveDraft(true)}>승인 요청</button>
      </>}
      <button type="button" className="btn" onClick={onBack}>목록으로</button>
    </IndustryTemplateHeader>
    <div className="industry-template-workspace">
      <section className="template-flow-bar"><div><b className="template-flow-status">AI 초안 · 템플릿 ID {draft.template_id}</b>
        <span className="industry-template-role">{saving ? "처리 중…" : savedDraft.status === "IN_REVIEW" ? "승인 검토 대기" : "담당자 검토 필요"}</span></div>
        <button type="button" className="btn" onClick={onBack}>템플릿 목록</button></section>
      <div className="policy-layout industry-layout">
        <aside className="law-sidebar"><section className="panel ai-draft-law-panel">
          <div className="evidence-heading"><h2>법령 및 근거 자료</h2><span className="chip inherited">검토 자료 {laws.length}건</span></div>
          <div className="law-ai-note"><b>AI 사용 근거 · 원문 확인 필요</b><p>담당자가 적용 범위와 계약 조건을 확인해 주세요.</p></div>
          <div className="ai-draft-law-list">{laws.map((law, index) => <button type="button" className="evidence-button" key={law.law_id}
            onClick={() => { setSelectedLaw(law); evidenceDialog.current?.showModal(); }}>
            <span className="law-number">{index + 1}</span><span><b>{law.law_name}</b><small>{law.provision}</small></span><span>›</span>
          </button>)}</div></section></aside>
        <div className="policy-main"><section className="template-summary industry-template-summary"><div>
          <div className="industry-template-summary-title"><span className="industry-code">업종 코드: {draft.industry?.industry_code || industry.industry_code}</span>
            <h1>{industry.industry_name} 정산 템플릿 AI 초안</h1><Chip s={savedDraft.status || "DRAFT"} /></div>
          <p>플랫폼 및 제휴 공급자 간 정산 기준을 검토합니다. 미확정 값은 계약 확인 후 입력해 주세요.</p></div>
          <div className="summary-meta"><div><span>템플릿 ID</span><strong>{draft.template_id}</strong></div><span className="summary-divider" />
            <div><span>통화 / 정산단위</span><strong>KRW (원단위 절사)</strong></div></div></section>
          {error && <p className="note warn" role="alert">{error}</p>}
          {notice && <p className="note" role="status">{notice}</p>}
          <section className="industry-policy-section"><div className="industry-policy-heading"><h2>기본 정산 · 수수료 규칙</h2>
            <p>AI 생성값과 법령 근거를 검토해 주세요. 수수료·지급기한의 제안값은 계약 확정값이 아닙니다.</p></div>
            {savedDraft.fee_policy?.basis?.origin === "AI_RECOMMENDATION" &&
              <p className="note warn">수수료 제안값: {savedDraft.fee_policy.basis.reason} 담당자 검토 후 저장해 주세요.</p>}
            {savedDraft.status === "DRAFT" && draft.industry?.industry_code === "ACC" && refundGroups(savedDraft).length === 4 &&
              <button type="button" className="btn" onClick={() => {
                setPolicy((current) => ({ ...current, refund_policy: toEditorPolicy(savedDraft).refund_policy }));
                setNotice("숙박 법령의 취소 시점과 공제율을 행별로 구성했습니다. 초안 저장을 눌러 DB에 반영해 주세요.");
              }}>숙박 법령 기준으로 취소·환불 표 구성</button>}
            <Rules p={policy} i={industry} onChange={changePolicy} locked={savedDraft.status !== "DRAFT"} templateLayout aiGenerated />
          </section></div>
      </div>
    </div>
    <TemplatePreview policy={policy} industry={industry} />
    <dialog ref={evidenceDialog} className="evidence-dialog" aria-label="법령 원문">
      <div className="between"><h2>{selectedLaw?.law_name}</h2><button type="button" className="icon-close" onClick={() => evidenceDialog.current?.close()}>×</button></div>
      <p>{selectedLaw?.provision} · {selectedLaw?.version_label}</p><div className="evidence-source">{selectedLaw?.source_text}</div>
    </dialog>
  </div>;
}
