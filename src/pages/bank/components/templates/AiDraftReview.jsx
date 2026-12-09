/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 상세 정책의 기존 반려 또는 검토 상태를 안내 영역에서 강조합니다.
 */
import { templateAttention } from "../../../../utils/bankAttention.js";
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 등록된 업종 상세 검토에서 공통 본문 제목, 정책과 법령 영역을 표시합니다.
 */
/**
 * 담당자: 김수아
 * 날짜: 2026-12-08
 * 기능: 정산 템플릿의 제목, 메타데이터, 정책 및 법령을 하나의 문서 영역에 배치합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-06
 * 기능: 기존 화면의 API 요청에 공통 서버 주소와 인증 쿠키 전달 설정을 적용합니다.
 */
import { apiFetch } from "@/utils/api.js";
/**
 * 담당자: 김수아
 * 날짜: 2026-12-02
 * 기능: AI 초안의 환불 기준 원문을 보존하며 정책을 검토해 저장합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-07
 * 기능: DB 초기 자료 형식(수취 대상 코드 목록·trigger_source·day_basis·일수별 수수료율 목록)으로 저장된 업종·플랫폼 템플릿도 편집 화면에 상속되도록 변환하고(소비자 환급기한이 없으면 기본값 3영업일), 저장할 때는 정산 계산이 읽는 원래 칸(trigger_source·event 코드·day_basis)을 함께 맞춰 남깁니다.
 */
import { useRef, useState } from "react";
import { Chip } from "../../../../components/ui/BankControls.jsx";
import Rules from "../../../../components/settlement/PolicyRules.jsx";
import IndustryTemplateHeader, {
  IndustryTemplateBack,
  IndustryTemplateList,
} from "./IndustryTemplateHeader.jsx";
import { industries } from "../../../../constants/industries.js";
import { refundGroups } from "../../../../utils/accommodationRefund.js";
import { fixedPayoutLabel } from "../../../../utils/bankPolicy.js";
import RejectionDialog from "./RejectionDialog.jsx";

/** 초기 자료의 거래 확정 행사 코드 → 같은 뜻의 업종 기본 행사 코드. 화면 표시용이며 저장 코드는 바꾸지 않습니다. */
const STORED_EVENT_ALIASES = {
  FLIGHT_COMPLETED: "FLIGHT_USED",
  DELIVERY_COMPLETED: "DELIVERY_ACCEPTED",
};
const STORED_MERCHANT_LABELS = {
  ACC: "숙박업자",
  AIR: "항공사",
  PHM: "의약품 공급사",
  PRF: "공연 주최사",
  TRV: "여행사",
  DLV: "음식점",
};

/**
 * 담당자: 최종관
 * 날짜: 2026-12-07
 * 기능: 초기 자료 형식으로 저장된 정책을 AI 초안 형식으로 보완합니다. 원래 칸은 지우지 않고 화면이 읽는 칸만 더하며, 이미 AI 형식이면 그대로 돌려줍니다.
 */
export function normalizeStoredPolicy(draft) {
  if (!draft) return draft;
  const out = { ...draft };
  const recipients = draft.recipients;
  if (recipients && !recipients.option_details && Array.isArray(recipients.options)) {
    out.recipients = {
      ...recipients,
      option_details: recipients.options.map((code) => ({
        code,
        label:
          code === "PLATFORM"
            ? "플랫폼"
            : code === "MERCHANT"
              ? STORED_MERCHANT_LABELS[draft.industry?.industry_code] || "공급사"
              : code,
        execution_owner_type: code,
      })),
    };
  }
  const confirm = draft.confirm_rule;
  if (confirm && confirm.source === undefined && confirm.trigger_source)
    out.confirm_rule = { ...confirm, source: confirm.trigger_source };
  const cycle = draft.settlement_cycle;
  if (cycle && !cycle.day_type && cycle.day_basis)
    out.settlement_cycle = { ...cycle, day_type: cycle.day_basis };
  if (Array.isArray(draft.refund_policy)) {
    // 일수별 수수료율 목록: 이용일까지 남은 일수가 많을수록 수수료가 낮습니다.
    out.refund_policy = {
      stored_rates: draft.refund_policy,
      groups: [
        {
          group_key: "stored",
          group_name: "취소·환불 조건",
          conditions: [...draft.refund_policy]
            .sort((a, b) => Number(b.days) - Number(a.days))
            .map((row, index) => ({
              rule_id: `stored-${index}`,
              cancel_timing: `이용일 ${row.days}일 전 취소`,
              deduction_rate: row.fee_rate_percent ?? null,
              responsible_party: "CONSUMER",
              legal_standard: "",
              basis: { origin: "STORED", reason: "승인된 템플릿에 저장된 값입니다.", law_ids: [] },
            })),
        },
      ],
      // 인공지능 초안과 같이, 법령 값이 없으면 소비자 환급기한 기본값 3영업일을 넣는다(IndustryDraftDefaults와 같은 값).
      refund_deadline_days: 3,
      day_type: "BUSINESS_DAY",
    };
  }
  return out;
}

export function toEditorPolicy(stored) {
  // 최종관 2026-12-07: 초기 자료 형식으로 저장된 템플릿도 같은 칸으로 읽습니다.
  const draft = normalizeStoredPolicy(stored);
  const cultureTravelEvent =
    draft.industry?.industry_code === "PRF" &&
    draft.confirm_rule?.source === "PLATFORM" &&
    draft.confirm_rule?.event === "TOUR_END";
  const confirmEvent = cultureTravelEvent ? "PERFORMANCE_END" : draft.confirm_rule?.event || "";
  const frontendIndustryCode =
    { PHM: "PHARMA", ACC: "ACCOMMODATION", PRF: "CULTURE", TRV: "TRAVEL", DLV: "DELIVERY" }[
      draft.industry?.industry_code
    ] || draft.industry?.industry_code;
  const defaultEvent = industries.find((item) => item.industry_code === frontendIndustryCode);
  const candidateDetails = draft.recipients?.option_details || [];
  const candidates = candidateDetails.map((item) => item.label);
  const selectedCodes = draft.recipients?.selected || [];
  const displaySelected = selectedCodes.length ? selectedCodes : ["PLATFORM"];
  const customFieldNames = {
    weather_disaster_use_impossible: "기상 악화로 이용 불가한 경우",
    infectious_disease_contract_impossible: "감염병으로 계약 이행이 불가능한 경우",
    weather_disaster_cancellation: "기상 악화로 인한 취소 여부",
    infectious_disease_cancellation: "감염병으로 인한 취소 여부",
  };
  const groups = refundGroups(draft).map((group, index) => ({
    key: group.group_key || `group-${index}`,
    label: group.group_name || "환불 조건",
    rows: (group.conditions || []).map((rule, rowIndex) => ({
      key: rule.rule_id || `rule-${rowIndex}`,
      when: rule.cancel_timing || "",
      rate:
        rule.deduction_rate != null &&
        Number.isFinite(Number(rule.deduction_rate)) &&
        Number(rule.deduction_rate) >= 0 &&
        Number(rule.deduction_rate) <= 100
          ? Number(rule.deduction_rate)
          : null,
      legal_standard: rule.legal_standard || "",
      source: rule.basis?.origin || "UNVERIFIED",
    })),
  }));
  return {
    status: draft.status || "DRAFT",
    recipients: {
      candidates,
      selected: candidateDetails
        .filter((item) => displaySelected.includes(item.code))
        .map((item) => item.label),
    },
    fee_policy: {
      rate: draft.fee_policy?.rate ?? "",
      min: draft.fee_policy?.min ?? "",
      max: draft.fee_policy?.max ?? "",
    },
    confirm_rule: {
      ...(draft.confirm_rule?.source === "PLATFORM" &&
      confirmEvent !== defaultEvent?.event_code &&
      STORED_EVENT_ALIASES[confirmEvent] !== defaultEvent?.event_code
        ? {
            platform_event_name:
              {
                CHECKOUT: "체크아웃",
                CHECKIN: "체크인",
                DELIVERY_ACCEPTED: "납품 검수 완료",
                TRAVEL_COMPLETED: "여행 완료",
                PERFORMANCE_COMPLETED: "공연 종료",
                FLIGHT_USED: "탑승 완료",
                TOUR_END: "여행 종료",
                DELIVERED: "배송 완료",
                PERFORMANCE_END: "공연 관람 완료",
              }[confirmEvent] || confirmEvent,
          }
        : {}),
      trigger_source: draft.confirm_rule?.source || "",
      event: confirmEvent,
    },
    settlement_cycle: {
      payout_week_offset: "",
      frequency:
        draft.confirm_rule?.source === "PLATFORM"
          ? "AFTER_EVENT"
          : (draft.settlement_cycle?.frequency ?? ""),
      payout_weekday:
        draft.confirm_rule?.source === "PLATFORM"
          ? ""
          : (draft.settlement_cycle?.payout_weekday ?? ""),
      payout_day_of_month:
        draft.confirm_rule?.source === "PLATFORM"
          ? ""
          : (draft.settlement_cycle?.payout_day_of_month ?? ""),
      payout_days: draft.settlement_cycle?.payout_days ?? "",
      day_basis:
        draft.settlement_cycle?.day_type === "BUSINESS_DAY"
          ? "BUSINESS"
          : draft.settlement_cycle?.day_type === "CALENDAR_DAY"
            ? "CALENDAR"
            : "",
    },
    refund_policy: {
      review_groups: groups,
      rules: groups.flatMap((group) =>
        group.rows.map((row) => ({
          when: row.when,
          result: "REVIEW",
          legal_standard: row.legal_standard,
        })),
      ),
      deadline_business_days: draft.refund_policy?.refund_deadline_days ?? "",
      day_type: draft.refund_policy?.day_type || "BUSINESS_DAY",
    },
    custom_fields: (draft.custom_fields || [])
      .filter(
        (field) =>
          field.name?.trim() &&
          !/^custom_\d+$/i.test(field.name.trim()) &&
          ![
            "성수기",
            "성수기 기간",
            "유통 구분",
            "운항 구분",
            "여행 유형",
            "배송 방식",
            "공연 유형",
          ].includes(field.name?.trim()),
      )
      .map((field, index) => ({
        key: field.key || `field-${index}`,
        label:
          customFieldNames[field.name.trim()] ||
          (/^[a-z][a-z0-9]*(?:_[a-z0-9]+)+$/i.test(field.name.trim())
            ? field.name
                .trim()
                .toLowerCase()
                .split("_")
                .map(
                  (word) =>
                    ({
                      weather: "기상",
                      disaster: "재난",
                      use: "이용",
                      impossible: "불가",
                      infectious: "감염성",
                      disease: "질병",
                      contract: "계약",
                      cancellation: "취소",
                      cancel: "취소",
                      delivery: "배송",
                      flight: "항공편",
                      departure: "출발",
                      event: "행사",
                      performance: "공연",
                      medicine: "의약품",
                      pharmaceutical: "의약품",
                      recall: "회수",
                      return: "반품",
                      status: "상태",
                      check: "확인",
                      required: "필요 여부",
                      date: "일자",
                      start: "시작",
                      end: "종료",
                      reason: "사유",
                      type: "유형",
                      or: "또는",
                      and: "및",
                    })[word] || word,
                )
                .join(" ")
            : field.name.trim()),
        type:
          field.format === "date_range"
            ? "date_range"
            : field.format === "number"
              ? "number"
              : "text",
        format: field.format || "",
        required: Boolean(field.required),
        default_value: field.format === "date_range" ? ["", ""] : (field.value ?? ""),
      })),
  };
}

export function toApiDraft(policy, stored) {
  // 최종관 2026-12-07: 원본이 초기 자료 형식이어도 같은 칸으로 비교·저장합니다.
  const original = normalizeStoredPolicy(stored);
  const nullableNumber = (value) => (value === "" || value == null ? null : Number(value));
  const revised = (key, next) =>
    JSON.stringify(policy[key]) === JSON.stringify(toEditorPolicy(original)[key])
      ? original[key]?.basis
      : {
          origin: "UNVERIFIED",
          reason: "담당자가 입력한 값입니다. 계약 및 법령 근거 확인이 필요합니다.",
          law_ids: [],
          needs_review: true,
        };
  const originalDetails = original.recipients?.option_details || [];
  const addedDetails = policy.recipients.candidates
    .filter((label) => !originalDetails.some((item) => item.label === label))
    .map((label) => ({
      code: `CUSTOM_${crypto.randomUUID()}`,
      label,
      basis: {
        origin: "UNVERIFIED",
        reason: "담당자가 추가한 수취 대상입니다. 계약상 지급 주체를 확인해 주세요.",
        law_ids: [],
        needs_review: true,
      },
    }));
  const optionDetails = [...originalDetails, ...addedDetails].filter((item) =>
    policy.recipients.candidates.includes(item.label),
  );
  const selectedCodes = [
    ...new Set(
      optionDetails
        .filter((item) => policy.recipients.selected.includes(item.label))
        .map((item) => item.code),
    ),
  ];
  const customFields = policy.custom_fields.map((field) => {
    const source = (original.custom_fields || []).find((item) => item.key === field.key);
    return {
      ...source,
      key: field.key,
      name: field.label,
      format: field.format || field.type,
      required: field.required,
      value: field.default_value === "" ? null : field.default_value,
      basis: source?.basis || {
        origin: "UNVERIFIED",
        reason: "담당자 입력 항목",
        law_ids: [],
        needs_review: true,
      },
    };
  });
  const updatedRefundGroups = (policy.refund_policy.review_groups || []).map(
    (group, groupIndex) => {
      const sourceGroup = refundGroups(original).find(
        (source, sourceIndex) => (source.group_key || `group-${sourceIndex}`) === group.key,
      );
      return {
        ...(sourceGroup || { group_key: group.key, group_name: group.label, conditions: [] }),
        group_name: group.label,
        conditions: (group.rows || [])
          .map((edited, rowIndex) => {
            const sourceRule = sourceGroup?.conditions?.find(
              (rule, sourceIndex) => (rule.rule_id || `rule-${sourceIndex}`) === edited.key,
            );
            const timing = edited.when?.trim() || null;
            const rate =
              edited.legal_standard?.includes("계약금 환급") &&
              edited.legal_standard?.includes("공제") === false
                ? null
                : nullableNumber(edited.rate);
            if (!timing && !sourceRule) return null;
            if (
              sourceRule &&
              timing === (sourceRule.cancel_timing || null) &&
              rate === (sourceRule.deduction_rate ?? null) &&
              (edited.legal_standard?.trim() || "") === (sourceRule.legal_standard || "")
            )
              return sourceRule;
            return {
              ...(sourceRule || { rule_id: edited.key || `${group.key}-rule-${rowIndex}` }),
              cancel_timing: timing,
              deduction_rate: rate,
              responsible_party: sourceRule?.responsible_party || "CONSUMER",
              legal_standard: edited.legal_standard?.trim() || "",
              basis: {
                origin: "UNVERIFIED",
                reason: "담당자가 입력한 취소·환불 조건입니다. 계약 및 법령 근거를 확인해 주세요.",
                law_ids: [],
                needs_review: true,
              },
            };
          })
          .filter(Boolean),
      };
    },
  );
  const originalPolicy = toEditorPolicy(original);
  const feeUnchanged =
    JSON.stringify(policy.fee_policy) === JSON.stringify(originalPolicy.fee_policy);
  const refundDeadlineUnchanged =
    policy.refund_policy.deadline_business_days ===
      originalPolicy.refund_policy.deadline_business_days &&
    policy.refund_policy.day_type === originalPolicy.refund_policy.day_type;
  const result = {
    recipients: { ...original.recipients, option_details: optionDetails, selected: selectedCodes },
    fee_policy: {
      ...original.fee_policy,
      rate: feeUnchanged
        ? (original.fee_policy?.rate ?? null)
        : nullableNumber(policy.fee_policy.rate),
      min: feeUnchanged
        ? (original.fee_policy?.min ?? null)
        : nullableNumber(policy.fee_policy.min),
      max: feeUnchanged
        ? (original.fee_policy?.max ?? null)
        : nullableNumber(policy.fee_policy.max),
      basis: revised("fee_policy"),
    },
    confirm_rule: {
      ...original.confirm_rule,
      source: policy.confirm_rule.trigger_source || null,
      event:
        policy.confirm_rule.trigger_source === "PLATFORM"
          ? policy.confirm_rule.platform_event_name?.trim() || policy.confirm_rule.event || null
          : policy.confirm_rule.trigger_source === "PG"
            ? "PAYMENT_APPROVED"
            : null,
      basis: revised("confirm_rule"),
    },
    settlement_cycle: {
      ...original.settlement_cycle,
      payout_week_offset: null,
      frequency:
        policy.confirm_rule.trigger_source === "PLATFORM"
          ? "AFTER_EVENT"
          : policy.settlement_cycle.frequency || null,
      payout_weekday:
        policy.confirm_rule.trigger_source === "PLATFORM"
          ? null
          : policy.settlement_cycle.payout_weekday || null,
      payout_day_of_month:
        policy.confirm_rule.trigger_source === "PLATFORM"
          ? null
          : nullableNumber(policy.settlement_cycle.payout_day_of_month),
      settlement_event: null,
      payout_days: fixedPayoutLabel(policy.settlement_cycle)
        ? null
        : nullableNumber(policy.settlement_cycle.payout_days),
      day_type:
        policy.settlement_cycle.day_basis === "BUSINESS"
          ? "BUSINESS_DAY"
          : policy.settlement_cycle.day_basis === "CALENDAR"
            ? "CALENDAR_DAY"
            : null,
      basis:
        policy.confirm_rule.trigger_source === "PLATFORM" &&
        original.settlement_cycle?.frequency !== "AFTER_EVENT"
          ? {
              origin: "UNVERIFIED",
              reason:
                "담당자가 플랫폼 거래완료 이후 지급일수 기준으로 전환했습니다. 계약 확인이 필요합니다.",
              law_ids: [],
              needs_review: true,
            }
          : revised("settlement_cycle"),
    },
    refund_policy: {
      ...original.refund_policy,
      groups: updatedRefundGroups,
      refund_deadline_days: refundDeadlineUnchanged
        ? (original.refund_policy?.refund_deadline_days ?? null)
        : nullableNumber(policy.refund_policy.deadline_business_days),
      day_type: refundDeadlineUnchanged
        ? (original.refund_policy?.day_type ?? null)
        : policy.refund_policy.deadline_business_days === ""
          ? null
          : policy.refund_policy.day_type || "BUSINESS_DAY",
      basis: revised("refund_policy"),
    },
    custom_fields: customFields,
  };
  // 최종관 2026-12-07: 정산 계산은 계약의 trigger_source·event 코드·day_basis를 읽으므로, 원본에 그 칸이 있으면 바뀐 값으로 함께 맞춥니다.
  if (original.confirm_rule?.trigger_source !== undefined)
    result.confirm_rule.trigger_source = result.confirm_rule.source;
  if (original.settlement_cycle?.day_basis !== undefined)
    result.settlement_cycle.day_basis = result.settlement_cycle.day_type;
  return result;
}

export default function AiDraftReview({
  draft,
  onBack,
  onReturn,
  inWorkspace = false,
  showReturn = false,
  onSubmitted,
  onDecide,
  canDecide = false,
  canManage = false,
  reviewerId,
  onChanged,
  onDeleted,
}) {
  const [policy, setPolicy] = useState(() => toEditorPolicy(draft));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [rejectOpen, setRejectOpen] = useState(false);
  const [editingRegistered, setEditingRegistered] = useState(false);
  const [savedDraft, setSavedDraft] = useState(draft);
  const evidenceDialog = useRef(null);
  const [selectedLaw, setSelectedLaw] = useState(null);
  const frontendIndustryCode =
    {
      PHM: "PHARMA",
      ACC: "ACCOMMODATION",
      PRF: "CULTURE",
      TRV: "TRAVEL",
      DLV: "DELIVERY",
    }[draft.industry?.industry_code] || draft.industry?.industry_code;
  const matchedIndustry =
    industries.find((item) => item.industry_code === frontendIndustryCode) ||
    industries.find((item) => draft.industry?.industry_name?.startsWith(item.industry_name)) ||
    industries.find((item) => item.industry_id === draft.industry_id) ||
    industries[0];
  const industry = {
    ...matchedIndustry,
    industry_code: draft.industry?.industry_code || matchedIndustry.industry_code,
    industry_name: draft.industry?.industry_name || matchedIndustry.industry_name,
  };
  const citedIds = new Set((savedDraft.law_refs || []).map((ref) => ref.law_id));
  const laws = (savedDraft.laws || []).filter((law) => citedIds.has(law.law_id));
  const locationNames = {
    recipients: "정산 수취 대상",
    fee_policy: "수수료 기준",
    confirm_rule: "정산 기준 시점",
    settlement_cycle: "정산 주기 · 지급기한",
    refund_policy: "취소 · 환불 조건",
    custom_fields: "업종 특화 항목",
  };
  const evidenceKind = (law) => {
    if (law?.law_type === "DISPUTE_STANDARD") return "분쟁 해결 기준";
    if (law?.law_type === "LAW_REQUIREMENT" || law?.law_type === "LAW") return "법령 조항";
    return "참고 근거";
  };
  const selectedLocations = [
    ...new Set(
      (
        (savedDraft.law_refs || []).find((ref) => ref.law_id === selectedLaw?.law_id)
          ?.field_paths || []
      )
        .map((path) => locationNames[path.split(".")[0]])
        .filter(Boolean),
    ),
  ];
  function openEvidence(law) {
    setSelectedLaw(law);
    evidenceDialog.current?.showModal();
  }
  const evidenceFor = (path) =>
    (savedDraft.law_refs || [])
      .filter((ref) =>
        (ref.field_paths || []).some((field) => field === path || field.startsWith(`${path}.`)),
      )
      .map((ref) => laws.find((law) => law.law_id === ref.law_id))
      .filter(Boolean)
      .slice(0, 2)
      .map((law) => ({ ...law, evidence_number: laws.indexOf(law) + 1 }));
  const evidenceBadge = (path) =>
    evidenceFor(path).map((law) => (
      <button
        key={law.law_id}
        type="button"
        className="policy-reference-link"
        onClick={() => openEvidence(law)}
      >
        [근거 {laws.indexOf(law) + 1}] {law.law_name}
      </button>
    ));
  function changePolicy(next) {
    setPolicy(next);
    setNotice("");
  }
  async function saveRegistered() {
    setSaving(true);
    setError("");
    try {
      const response = await apiFetch(`/api/v1/industry-templates/${draft.template_id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...toApiDraft(policy, savedDraft),
          law_refs: savedDraft.law_refs || [],
          reviewer_id: reviewerId,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "템플릿 수정에 실패했습니다.");
      setSavedDraft(result);
      setEditingRegistered(false);
      await onChanged?.();
      setNotice("템플릿을 수정했습니다.");
    } catch (cause) {
      setError(cause.message);
    } finally {
      setSaving(false);
    }
  }
  async function deleteRegistered() {
    if (!window.confirm("이 업종 템플릿을 DB에서 삭제할까요?")) return;
    setSaving(true);
    setError("");
    try {
      const response = await apiFetch(`/api/v1/industry-templates/${draft.template_id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewer_id: reviewerId }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.message || "템플릿 삭제에 실패했습니다.");
      }
      await onDeleted?.();
    } catch (cause) {
      setError(cause.message);
    } finally {
      setSaving(false);
    }
  }
  async function saveDraft(submit = false) {
    setSaving(true);
    setError("");
    try {
      if (
        submit &&
        policy.confirm_rule.trigger_source === "PLATFORM" &&
        (!Number.isInteger(policy.settlement_cycle.payout_days) ||
          policy.settlement_cycle.payout_days < 0 ||
          policy.settlement_cycle.payout_days > 365 ||
          !policy.settlement_cycle.day_basis)
      )
        throw new Error("플랫폼 거래완료 이후 지급일수와 영업일 기준을 입력해 주세요.");
      const fixedPayout = Boolean(fixedPayoutLabel(policy.settlement_cycle));
      if (
        submit &&
        (!policy.confirm_rule.trigger_source ||
          !policy.settlement_cycle.frequency ||
          (!fixedPayout &&
            (!Number.isInteger(policy.settlement_cycle.payout_days) ||
              policy.settlement_cycle.payout_days < 0 ||
              policy.settlement_cycle.payout_days > 365 ||
              !policy.settlement_cycle.day_basis)))
      )
        throw new Error("거래 확정 방식과 계약상 지급 주기·기한을 확인해 입력해 주세요.");
      if (
        policy.refund_policy.review_groups.some((group) =>
          group.rows.some(
            (row) => row.key?.startsWith("custom-") && (!row.when.trim() || row.rate == null),
          ),
        )
      )
        throw new Error("추가한 취소·환불 조건의 시점과 공제율을 입력해 주세요.");
      const payload = toApiDraft(policy, savedDraft);
      if (submit) {
        const resubmitting = savedDraft.status === "REJECTED";
        const response = await apiFetch(
          resubmitting
            ? `/api/v1/industry-templates/${draft.template_id}/resubmit`
            : "/api/v1/industry-templates/request-review",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...payload,
              industry_id: draft.industry_id,
              industry: draft.industry,
              version: draft.version,
              law_refs: draft.law_refs || [],
            }),
          },
        );
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || "승인 요청에 실패했습니다.");
        const submitted = { ...savedDraft, ...payload, ...result, status: "IN_REVIEW" };
        setSavedDraft(submitted);
        await onSubmitted?.();
        setNotice("승인 요청을 등록했습니다.");
      } else {
        setNotice("검토 후 승인 요청을 제출해 주세요.");
      }
    } catch (cause) {
      setError(cause.message);
    } finally {
      setSaving(false);
    }
  }
  return (
    <div
      className={`industry-editor-page industry-template-editor industry-template-detail ai-draft-original${inWorkspace ? " industry-detail-in-workspace" : ""}`}
    >
      {!inWorkspace && <IndustryTemplateHeader go={onBack} industryName={industry.industry_name} />}
      <div className="industry-template-workspace">
        {(!inWorkspace || showReturn) && (
          <IndustryTemplateBack go={onBack} onBack={onReturn || onBack} />
        )}
        <div className="industry-template-document">
          <section className="template-summary industry-template-summary">
            <div className="industry-template-intro">
              <div className="industry-template-summary-title">
                {!inWorkspace && (
                  <span className="industry-code">
                    업종 코드: {draft.industry?.industry_code || industry.industry_code}
                  </span>
                )}
                <h1>
                  {industry.industry_name} 정산 템플릿
                  {!inWorkspace && (
                    <>
                      {" "}
                      <span className="industry-template-version">
                        {savedDraft.status === "DRAFT" ? "AI 초안" : draft.version}
                      </span>
                    </>
                  )}
                </h1>
                {!inWorkspace && <Chip s={savedDraft.status || "DRAFT"} />}
              </div>
              <p>
                플랫폼 및 제휴 공급자 간 정산 기준을 검토합니다. 미확정 값은 계약 확인 후 입력해
                주세요.
              </p>
            </div>
            <div className="industry-template-header-actions">
              {canDecide && (
                <>
                  <button type="button" className="btn" onClick={() => setRejectOpen(true)}>
                    반려
                  </button>
                  <button type="button" className="btn primary" onClick={() => onDecide(true)}>
                    승인
                  </button>
                </>
              )}
              {canManage && (
                <>
                  {editingRegistered ? (
                    <>
                      <button
                        type="button"
                        className="btn"
                        disabled={saving}
                        onClick={() => {
                          setPolicy(toEditorPolicy(savedDraft));
                          setEditingRegistered(false);
                        }}
                      >
                        수정 취소
                      </button>
                      <button
                        type="button"
                        className="btn primary"
                        disabled={saving}
                        onClick={saveRegistered}
                      >
                        수정 저장
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn"
                      disabled={saving}
                      onClick={() => setEditingRegistered(true)}
                    >
                      수정하기
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn"
                    disabled={saving}
                    onClick={deleteRegistered}
                  >
                    삭제
                  </button>
                </>
              )}
              {["DRAFT", "REJECTED"].includes(savedDraft.status) && onSubmitted && (
                <>
                  <button
                    type="button"
                    className="btn primary"
                    disabled={saving}
                    onClick={() => saveDraft(true)}
                  >
                    {savedDraft.status === "REJECTED" ? "재승인 요청" : "승인 요청"}
                  </button>
                </>
              )}
              <button type="button" className="btn" onClick={onBack}>
                목록으로
              </button>
            </div>
            <div
              className="industry-template-context"
              data-work-attention={templateAttention(savedDraft.status)}
            >
              {inWorkspace && (
                <div className="industry-template-meta">
                  <span>업종 코드: {draft.industry?.industry_code || industry.industry_code}</span>
                  <span>{savedDraft.status === "DRAFT" ? "AI 초안" : draft.version}</span>
                  <Chip s={savedDraft.status || "DRAFT"} />
                </div>
              )}
              <div className="summary-meta">
                <div>
                  <span>템플릿 ID</span>
                  <strong>{draft.template_id}</strong>
                </div>
                <span className="summary-divider" />
                <div>
                  <span>통화 / 정산단위</span>
                  <strong>KRW (원단위 절사)</strong>
                </div>
              </div>
              <div className="template-flow-bar">
                <div>
                  <b className="template-flow-status">
                    {savedDraft.status === "DRAFT" ? "AI 초안" : "업종 템플릿"} · 버전{" "}
                    {draft.version}
                  </b>
                  <span className="chip inherited">
                    {savedDraft.status === "IN_REVIEW"
                      ? "승인 검토 대기"
                      : savedDraft.status === "APPROVED"
                        ? "승인"
                        : savedDraft.status === "REJECTED"
                          ? "반려"
                          : "AI 초안 · 담당자 검토"}
                  </span>
                  <span className="industry-template-role">
                    {saving
                      ? "처리 중…"
                      : savedDraft.status === "IN_REVIEW"
                        ? "승인 검토 대기"
                        : "담당자 검토 필요"}
                  </span>
                </div>
                {!inWorkspace && (
                  <div>
                    <IndustryTemplateList go={onBack} />
                    <button type="button" className="btn" onClick={onBack}>
                      템플릿 목록
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>
          <div className="policy-layout industry-layout">
            <div className="policy-main">
              {error && (
                <p className="note warn" role="alert">
                  {error}
                </p>
              )}
              {savedDraft.status === "REJECTED" && savedDraft.rejection_reason && (
                <p className="note warn">반려 사유: {savedDraft.rejection_reason}</p>
              )}
              {notice && (
                <p className="note" role="status">
                  {notice}
                </p>
              )}
              <section className="industry-policy-section">
                <div className="industry-policy-heading">
                  <h2>기본 정산 · 수수료 규칙</h2>
                  <p>
                    AI 생성값과 법령 근거를 검토해 주세요. 수수료·지급기한의 제안값은 계약 확정값이
                    아닙니다.
                  </p>
                </div>
                <Rules
                  p={policy}
                  i={industry}
                  onChange={changePolicy}
                  locked={
                    !editingRegistered &&
                    (!onSubmitted || !["DRAFT", "REJECTED"].includes(savedDraft.status))
                  }
                  templateLayout
                  aiGenerated
                  feeBasis={savedDraft.fee_policy?.basis}
                  feeEdited={
                    JSON.stringify(policy.fee_policy) !==
                    JSON.stringify(toEditorPolicy(savedDraft).fee_policy)
                  }
                  evidenceFor={evidenceFor}
                  onOpenLaw={openEvidence}
                />
              </section>
            </div>
            <aside className="law-sidebar">
              <section className="panel ai-draft-law-panel">
                <div className="evidence-heading">
                  <h2>법령 및 근거 자료</h2>
                  <span className="chip inherited">준법감시 {laws.length} 건</span>
                </div>
                <div className="law-ai-note">
                  <b>AI가 연결한 참고 근거 · 담당자 확인 필요</b>
                  <p>
                    아래 자료가 연결된 항목을 확인하고, 적용 조건과 예외는 원문 및 계약에서 검토해
                    주세요.
                  </p>
                </div>
                <div className="ai-draft-law-list">
                  {laws.map((law, index) => (
                    <button
                      type="button"
                      className="evidence-button"
                      key={law.law_id}
                      onClick={() => openEvidence(law)}
                    >
                      <span className="law-number">{index + 1}</span>
                      <span className="ai-law-copy">
                        <b>{law.law_name}</b>
                        <span className="ai-law-meta">
                          <i>{evidenceKind(law)}</i>
                          <span>{law.version_label || "판본 확인 필요"}</span>
                        </span>
                        <small>{law.provision || law.summary || "연결된 조문 정보 없음"}</small>
                        <span className="ai-law-locations">
                          {(
                            (savedDraft.law_refs || []).find((ref) => ref.law_id === law.law_id)
                              ?.field_paths || []
                          )
                            .map((path) => locationNames[path.split(".")[0]])
                            .filter((name, i, all) => name && all.indexOf(name) === i)
                            .map((name) => (
                              <i key={name}>{name}</i>
                            ))}
                        </span>
                      </span>
                      <span aria-hidden="true">›</span>
                    </button>
                  ))}
                </div>
              </section>
            </aside>
          </div>
        </div>
      </div>
      {rejectOpen && (
        <RejectionDialog
          onDismiss={() => setRejectOpen(false)}
          onSubmit={(reason) => {
            onDecide(false, reason);
            setRejectOpen(false);
          }}
        />
      )}
      <dialog
        ref={evidenceDialog}
        className="evidence-dialog ai-evidence-dialog"
        aria-labelledby="ai-evidence-title"
      >
        <div className="ai-evidence-header">
          <span className="law-number">
            {laws.findIndex((law) => law.law_id === selectedLaw?.law_id) + 1}
          </span>
          <div>
            <small>{evidenceKind(selectedLaw)} · 담당자 검토용</small>
            <h2 id="ai-evidence-title">
              {selectedLaw?.law_name} {selectedLaw?.provision}
            </h2>
          </div>
          <button
            type="button"
            className="icon-close"
            onClick={() => evidenceDialog.current?.close()}
          >
            ×
          </button>
        </div>
        <div className="ai-evidence-summary">
          <span className="ai-evidence-label">AI 요약</span>
          <b>{selectedLaw?.summary || "요약 정보가 없어 조문 원문을 확인해 주세요."}</b>
          <p>
            {selectedLaw?.detail && selectedLaw.detail !== selectedLaw.summary
              ? selectedLaw.detail
              : "해당 기준의 적용 조건과 예외는 원문 및 계약 내용을 확인해 주세요."}
          </p>
        </div>
        <div className="ai-evidence-facts">
          <span>
            <b>조문</b>
            {selectedLaw?.provision || "정보 없음"}
          </span>
          <span>
            <b>판본</b>
            {selectedLaw?.version_label || "정보 없음"}
          </span>
          <span>
            <b>시행일</b>
            {selectedLaw?.effective_from || "정보 없음"}
          </span>
          <span>
            <b>검증일</b>
            {selectedLaw?.verified_at || "정보 없음"}
          </span>
        </div>
        <div className="ai-evidence-footer">
          <span>적용 위치: {selectedLocations.join(", ") || "담당자 확인 필요"}</span>
          <button
            type="button"
            className="btn primary"
            onClick={() => evidenceDialog.current?.close()}
          >
            확인
          </button>
        </div>
        <details className="ai-evidence-original">
          <summary>법령 원문 보기</summary>
          <div className="evidence-source">
            {selectedLaw?.source_text || "등록된 원문이 없습니다."}
          </div>
        </details>
        {selectedLaw?.source_url && (
          <a
            className="ai-evidence-source-link"
            href={selectedLaw.source_url}
            target="_blank"
            rel="noreferrer"
          >
            공식 원문 열기
          </a>
        )}
      </dialog>
    </div>
  );
}
