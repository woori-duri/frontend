/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 업종 템플릿 초안과 플랫폼·계약·계좌 생성 로직을 제공합니다.
 */
import { industries, policyKeys as keys } from "../constants/industries.js";
import { demoAccounts as users } from "../data/demoAccounts.js";
import { platformCandidates as candidates } from "../data/platformCandidates.js";
import { accommodationReviewGroups } from "../data/mockupPolicy.js";
import { sourceDatabase } from "../data/sourceDatabase.js";
const law = sourceDatabase.law;
export { industries, keys, candidates, law };
export const ind = (id) => industries.find((x) => x.industry_id === Number(id));
export const clone = (x) => JSON.parse(JSON.stringify(x));
export const now = () => new Date().toISOString();
let lastId = 0;
export const uid = () => (lastId = Math.max(Date.now() * 1000, lastId + 1));
/**
 * 담당자: 김수아
 * 날짜: 2026-11-26
 * 기능: 업종별 정산 초안, 법령 참조와 숙박 특화 항목을 생성합니다.
 */
export function draft(id, v = 1, lawTable = law) {
  const i = ind(id);
  const evidence = lawTable.filter(
    (l) => l.category === "COMMON" || l.category === i.industry_code,
  );
  const specific = evidence.find((l) => l.category === i.industry_code);
  const cases = [
    ["납품 전 주문 취소", "납품 후 반품 승인 대기"],
    ["항공사 운항 취소", "탑승객 사정으로 취소"],
    ["숙소 귀책 예약 취소", "이용자 요청으로 예약 취소"],
    ["여행사 귀책 출발 취소", "여행자 요청으로 출발 전 취소"],
    ["조리·출고 전 취소", "조리·출고 후 취소"],
    ["주최 측 공연 취소", "관람객 요청으로 예매 취소"],
  ][id - 1];
  return {
    template_id: uid(),
    industry_id: i.industry_id,
    version: "v" + v + ".0",
    status: "DRAFT",
    approved_by: null,
    approved_at: null,
    rejection_reason: null,
    recipients: { candidates: [i.recipient, "플랫폼", "제휴 공급사"], selected: [i.recipient] },
    fee_policy: { rate: 10, min: 0, max: 15 },
    confirm_rule: { trigger_source: "PLATFORM", event: i.event_code, days: 0 },
    settlement_cycle: { payout_days: 3, day_basis: "BUSINESS" },
    refund_policy: {
      mode: "FULL_ONLY",
      deadline_business_days: 3,
      rules: [
        { when: cases[0], result: "FULL" },
        { when: cases[1], result: "REVIEW" },
      ],
      basis_note: specific?.source_text || "",
    },
    custom_fields: [
      {
        key: "option",
        label: ["유통 구분", "운항 구분", "성수기 기간", "여행 유형", "배송 방식", "공연 유형"][
          id - 1
        ],
        type: id === 3 ? "date_range" : "text",
        ...(id === 3 ? { format: "date_range" } : {}),
        required: false,
        default_value: id === 3 ? ["", ""] : "",
      },
      ...(id === 3
        ? [
            {
              key: "weather-alert-cancel",
              label: "기상특보 당일 취소",
              type: "text",
              format: "",
              required: false,
              default_value: "",
            },
          ]
        : []),
    ],
    law_refs: evidence.map((l) => ({
      law_id: l.law_id,
      provision: l.provision,
      version_label: l.version_label,
    })),
  };
}
/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 등록된 여섯 업종의 모의 AI 초안을 생성하고 업종별 기본 데이터를 설정합니다.
 */
export function createMockIndustryDraft(industryName, version = 1, lawTable = law) {
  const name = String(industryName || "").trim();
  const industry = industries.find((i) => i.industry_name === name);
  if (!industry) return null;

  const template = { ...draft(industry.industry_id, version, lawTable), created_at: now() };
  const accommodation = industry.industry_code === "ACCOMMODATION";
  template.custom_fields[0] = {
    ...template.custom_fields[0],
    type: "text",
    format: "",
    required: accommodation,
    default_value: "",
  };
  if (accommodation) {
    template.refund_policy.review_groups = clone(accommodationReviewGroups);
  }
  return template;
}
export const policy = (t) => Object.fromEntries(keys.map((k) => [k, clone(t[k])]));
/**
 * 담당자: 김수아
 * 날짜: 2026-11-24
 * 기능: 초기 승인 템플릿과 플랫폼·입점사·계약·계좌를 생성합니다.
 */
export function seed() {
  let templates = [1, 2].map((id) => ({
    ...draft(id),
    template_id: id,
    status: "APPROVED",
    approved_by: 2,
    approved_at: now(),
  }));
  let db = {
    industry: industries,
    law,
    user_account: users.map(({ demoCredentialDigest, ...u }) => u),
    industry_template: templates,
    platform: [],
    platform_template: [],
    merchant: [],
    settlement_account: [],
    platform_merchant_contract: [],
  };
  candidates.slice(0, 4).forEach((c) => {
    const { p, t, ms, as, cs } = bundle(c, templates[c.industry_id - 1]);
    p.status = "ACTIVE";
    t.status = "APPROVED";
    t.approved_by = 2;
    t.approved_at = now();
    ms.forEach((m) => (m.status = "ACTIVE"));
    as.forEach((a) => {
      a.is_verified = true;
      a.core_account_id = a.account_id;
    });
    cs.forEach((c) => {
      c.status = "APPROVED";
      c.reviewed_by = 1;
      c.reviewed_at = now();
      c.fee_bps = 1000;
      c.terms = clone(t.final_fields);
    });
    db.platform.push(p);
    db.platform_template.push(t);
    db.merchant.push(...ms);
    db.settlement_account.push(...as);
    db.platform_merchant_contract.push(...cs);
  });
  return db;
}
/**
 * 담당자: 김수아
 * 날짜: 2026-11-24
 * 기능: 후보 플랫폼에 승인본을 상속하고 연결된 계약과 계좌를 생성합니다.
 */
export function bundle(c, b) {
  const id = uid(),
    tid = uid();
  const p = {
    platform_id: id,
    platform_code: c.platform_code,
    platform_name: c.platform_name,
    industry_id: c.industry_id,
    status: "DRAFT",
    created_at: now(),
    stats: c.stats,
  };
  const t = {
    platform_template_id: tid,
    platform_id: id,
    industry_template_id: b.template_id,
    version: "v1.0",
    status: "DRAFT",
    final_fields: policy(b),
    override_fields: {},
    hold_policy: { enabled: false, hold_rate: 0, reason: "", analysis_basis: null },
    created_at: now(),
  };
  const as = [];
  function account(owner, name, number, mid) {
    const a = {
      account_id: uid(),
      owner_type: owner,
      bank_code: "MOCK_BANK",
      bank_name: "모의 우리은행",
      account_number: number,
      account_holder: name,
      is_verified: false,
      status: "ACTIVE",
      platform_id: owner === "PLATFORM" ? id : null,
      merchant_id: mid ?? null,
      core_account_id: null,
      created_at: now(),
    };
    as.push(a);
    return a.account_id;
  }
  p.settlement_account_id = account("PLATFORM", p.platform_name, c.account);
  const ms = c.merchants.map((m) => {
    const mid = uid();
    return {
      ...m,
      merchant_id: mid,
      platform_id: id,
      settlement_account_id: account("MERCHANT", m.merchant_name, m.account, mid),
      status: "DRAFT",
      created_at: now(),
    };
  });
  const cs = [null, ...ms].map((m) => {
    const i = ind(c.industry_id),
      fee = m ? 10 : 12;
    const text = [
      `${i.recipient}에 정산금을 지급한다.`,
      `수수료 ${fee}%`,
      `${i.event} 수신 후 0일 확정`,
      `확정 후 3영업일 이내 지급`,
      "사업자 귀책 취소 시 전액 환불",
      "별도 지급보류 정책은 합의 후 적용",
    ];
    return {
      contract_id: uid(),
      platform_id: id,
      platform_template_id: tid,
      merchant_id: m?.merchant_id ?? null,
      contract_version: "v1.0",
      file_ref: "mock-api/" + c.platform_code + "/" + (m?.merchant_code || "common"),
      source_text: text.join("\n"),
      recipients_text: text[0],
      fee_policy_text: text[1],
      confirm_rule_text: text[2],
      settlement_cycle_text: text[3],
      refund_policy_text: text[4],
      hold_policy_text: text[5],
      comparison_result: null,
      reviewed_by: null,
      reviewed_at: null,
      status: "DRAFT",
      effective_from: "2026-11-24",
      effective_to: null,
      created_at: now(),
    };
  });
  return { p, t, ms, as, cs };
}
