/**
 * 담당자: 김다윤
 * 날짜: 2026-11-26
 * 기능: 목업 기반 업종 검토와 템플릿 우선 플랫폼 등록 및 은행 승인 상태를 관리합니다.
 */
import { useState } from "react";
import * as d from "../utils/safeReactData.js";
import { policyLabels as labels } from "../constants/industries.js";
import { summary, validate } from "../utils/bankPolicy.js";
import { sourceDatabase } from "../data/sourceDatabase.js";
const { ind, keys, clone, now, uid } = d;
export default function useBankConsole() {
  const [db, setDb] = useState(() => clone(sourceDatabase)),
    [user, setUser] = useState(null),
    [login, setLogin] = useState("admin"),
    [pw, setPw] = useState(""),
    [page, setPage] = useState("industry"),
    [view, setView] = useState("list"),
    [selected, setSelected] = useState(null),
    [edit, setEdit] = useState(null),
    [step, setStep] = useState(1),
    [candidate, setCandidate] = useState(""),
    [baseId, setBaseId] = useState(""),
    [platformName, setPlatformName] = useState(""),
    [domain, setDomain] = useState("3"),
    [q, setQ] = useState(""),
    [filter, setFilter] = useState("all"),
    [msg, setMsg] = useState(""),
    [err, setErr] = useState(""),
    [why, setWhy] = useState(""),
    [modal, setModal] = useState(""),
    [detailTab, setDetailTab] = useState("policy"),
    [aiOpen, setAiOpen] = useState(false),
    [aiName, setAiName] = useState(""),
    [aiError, setAiError] = useState("");
  const writer = user?.role === "TEMPLATE_MANAGER",
    approver = user?.role === "APPROVER";
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-24
   * 기능: 메모리의 은행 템플릿·플랫폼 데이터를 갱신합니다.
   */
  function commit(next) {
    setDb(next);
  }
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-24
   * 기능: 메뉴 이동 시 검색·검토·상세 상태를 초기화합니다.
   */
  function go(p) {
    setPage(p);
    setView("list");
    setSelected(null);
    setQ("");
    setFilter("all");
    setErr("");
    setMsg("");
    setWhy("");
    setDetailTab("policy");
  }
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-24
   * 기능: 검토 또는 편집할 템플릿의 복사본을 엽니다.
   */
  function open(t, p = "industry") {
    setPage(p);
    setEdit(clone(t));
    setView("edit");
    setErr("");
    setWhy("");
    setStep(p === "platform" ? 3 : 1);
    setDetailTab("policy");
  }
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-24
   * 기능: 저장 결과를 표시하고 목록으로 돌아갑니다.
   */
  function finish(text) {
    setView("list");
    setErr("");
    setMsg(text);
  }
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-24
   * 기능: 초안을 검증하고 저장하거나 업종 승인 요청을 등록합니다.
   */
  function saveIndustry(submit) {
    if (!writer) return;
    const error = submit ? validate(edit) : "";
    if (error) return setErr(error);
    const t = { ...edit, status: submit ? "IN_REVIEW" : "DRAFT", rejection_reason: null };
    commit({
      ...db,
      industry_template: [
        ...db.industry_template.filter((x) => x.template_id !== t.template_id),
        t,
      ],
    });
    finish(submit ? "승인 요청을 저장했습니다." : "초안을 저장했습니다.");
  }
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-24
   * 기능: 승인자가 업종 템플릿을 승인하거나 사유와 함께 반려합니다.
   */
  function decideIndustry(ok) {
    if (!approver || edit.status !== "IN_REVIEW") return;
    if (!ok && !why.trim()) return setErr("반려 사유를 입력하세요.");
    const t = {
      ...edit,
      status: ok ? "APPROVED" : "REJECTED",
      approved_by: ok ? user.user_id : null,
      approved_at: ok ? now() : null,
      rejection_reason: ok ? null : why,
    };
    commit({
      ...db,
      industry_template: db.industry_template.map((x) => (x.template_id === t.template_id ? t : x)),
    });
    finish(ok ? "승인 완료" : "반려 완료");
  }
  const templates = db.industry_template,
    platforms = db.platform,
    pts = db.platform_template;
  const getP = (id) => platforms.find((p) => p.platform_id === id),
    getT = (id) => templates.find((t) => t.template_id === id),
    latest = (id) =>
      pts
        .filter((t) => t.platform_id === id)
        .sort((a, b) => b.platform_template_id - a.platform_template_id)[0];
  const base = edit && page === "platform" ? getT(edit.industry_template_id) : null;
  const p = edit && page === "platform" ? getP(edit.platform_id) : null;
  const contracts = p
    ? db.platform_merchant_contract.filter(
        (c) => c.platform_template_id === edit.platform_template_id,
      )
    : [];
  const accounts = p
    ? db.settlement_account.filter(
        (a) =>
          a.platform_id === p.platform_id ||
          db.merchant.some(
            (m) => m.platform_id === p.platform_id && m.merchant_id === a.merchant_id,
          ),
      )
    : [];
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-26
   * 기능: 승인 업종 템플릿에 입력한 플랫폼과 모의 계약·입점사·계좌를 연결합니다.
   */
  function linkPlatform() {
    if (!writer) return;
    const b = getT(Number(baseId));
    const sample = d.candidates.find((x) => x.industry_id === b?.industry_id);
    const name = platformName.trim();
    if (!sample || !b || b.status !== "APPROVED") return setErr("승인 업종 템플릿을 선택하세요.");
    if (!name) return setErr("플랫폼명을 입력하세요.");
    if (platforms.some((x) => x.platform_name.trim() === name))
      return setErr("이미 등록된 플랫폼명입니다.");
    let codeNumber = 1;
    while (platforms.some((x) => x.platform_code === `PL-MOCK-${codeNumber}`)) codeNumber++;
    const c = {
      ...clone(sample),
      platform_name: name,
      platform_code: `PL-MOCK-${codeNumber}`,
      account: `MOCK-P-${codeNumber}`,
      merchants: sample.merchants.map((m, n) => ({
        ...m,
        merchant_name: `${name} 제휴사 ${n + 1}`,
        merchant_code: `M-MOCK-${codeNumber}-${n + 1}`,
        account: `MOCK-M-${codeNumber}-${n + 1}`,
      })),
    };
    const { p, t, ms, as, cs } = d.bundle(c, b);
    commit({
      ...db,
      platform: [...platforms, p],
      platform_template: [...pts, t],
      merchant: [...db.merchant, ...ms],
      settlement_account: [...db.settlement_account, ...as],
      platform_merchant_contract: [...db.platform_merchant_contract, ...cs],
    });
    open(t, "platform");
    setStep(3);
  }
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-24
   * 기능: 원본 상속값과 비교하여 플랫폼 정책 변경분을 기록합니다.
   */
  function updatePolicy(v) {
    setEdit({
      ...edit,
      final_fields: v,
      override_fields: Object.fromEntries(
        keys
          .filter((k) => JSON.stringify(v[k]) !== JSON.stringify(base[k]))
          .map((k) => [k, clone(v[k])]),
      ),
    });
  }
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-24
   * 기능: 현재 정책을 계약 조항과 모의 대조하고 검토 상태를 초기화합니다.
   */
  function compare() {
    const rows = contracts.map((c) => {
      let fee = Number(c.fee_policy_text.match(/\d+/)?.[0]);
      let pol = edit.final_fields;
      const vals = [
        c.recipients_text,
        c.fee_policy_text,
        c.confirm_rule_text,
        c.settlement_cycle_text,
        c.refund_policy_text,
        c.hold_policy_text,
      ];
      const expected = [
        pol.recipients.selected.join(", "),
        pol.fee_policy.rate + "%",
        summary(pol, ind(p.industry_id), "confirm_rule"),
        summary(pol, ind(p.industry_id), "settlement_cycle"),
        "전액 환불 조건 검토",
        edit.hold_policy.enabled ? edit.hold_policy.hold_rate + "% 보류" : "미사용",
      ];
      return {
        ...c,
        comparison_snapshot: JSON.stringify([edit.final_fields, edit.hold_policy]),
        comparison_result: vals.map((v, n) => ({
          field: [...labels.slice(0, 5), "지급보류"][n],
          source: v,
          expected: expected[n],
          result:
            n === 0
              ? v.includes(pol.recipients.selected[0])
                ? "일치"
                : "확인 필요"
              : n === 1
                ? fee >= pol.fee_policy.min && fee <= pol.fee_policy.max
                  ? fee === pol.fee_policy.rate
                    ? "일치"
                    : "허용 범위 내 차이"
                  : "범위 초과"
                : "담당자 확인 필요",
        })),
        reviewed_by: null,
        reviewed_at: null,
      };
    });
    commit({
      ...db,
      platform_merchant_contract: db.platform_merchant_contract.map(
        (c) => rows.find((x) => x.contract_id === c.contract_id) || c,
      ),
    });
    setMsg("모의 조항 대조가 완료되었습니다. 실제 AI 호출은 연결되지 않았습니다.");
  }
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-24
   * 기능: 현재 정책으로 대조한 계약서의 담당자 검토를 기록합니다.
   */
  function reviewContracts() {
    if (
      contracts.some(
        (c) =>
          !c.comparison_result ||
          c.comparison_snapshot !== JSON.stringify([edit.final_fields, edit.hold_policy]),
      )
    )
      return setErr("현재 정책으로 계약서 대조를 다시 실행하세요.");
    commit({
      ...db,
      platform_merchant_contract: db.platform_merchant_contract.map((c) =>
        c.platform_template_id === edit.platform_template_id
          ? { ...c, reviewed_by: user.user_id, reviewed_at: now() }
          : c,
      ),
    });
    setMsg("계약서 검토를 기록했습니다. 정책 변경 후에는 다시 대조해야 합니다.");
    setErr("");
  }
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-24
   * 기능: 플랫폼과 입점사의 모의 정산 계좌 확인 결과를 기록합니다.
   */
  function verify() {
    commit({
      ...db,
      settlement_account: db.settlement_account.map((a) =>
        accounts.some((x) => x.account_id === a.account_id)
          ? { ...a, is_verified: true, core_account_id: a.account_id }
          : a,
      ),
    });
    setMsg("모의 계정계 계좌 확인 완료");
  }
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-24
   * 기능: 정책·보류율·계약 검토·계좌 확인을 검증하고 승인 요청을 저장합니다.
   */
  function savePlatform(submit) {
    if (!writer) return;
    let error = submit ? validate(edit.final_fields) : "";
    const h = edit.hold_policy;
    if (
      submit &&
      h.enabled &&
      (!Number.isFinite(h.hold_rate) || h.hold_rate <= 0 || h.hold_rate > 100 || !h.reason.trim())
    )
      error = "지급보류율과 근거를 확인하세요.";
    if (
      submit &&
      contracts.some(
        (c) =>
          !c.reviewed_at ||
          c.comparison_snapshot !== JSON.stringify([edit.final_fields, edit.hold_policy]),
      )
    )
      error = "현재 정책의 계약서 대조 및 담당자 확인이 필요합니다.";
    if (submit && accounts.some((a) => !a.is_verified)) error = "모의 정산 계좌 확인이 필요합니다.";
    if (error) return setErr(error);
    const t = { ...edit, status: submit ? "IN_REVIEW" : "DRAFT", rejection_reason: null };
    commit({
      ...db,
      platform_template: pts.map((x) =>
        x.platform_template_id === t.platform_template_id ? t : x,
      ),
      platform_merchant_contract: db.platform_merchant_contract.map((c) =>
        c.platform_template_id === t.platform_template_id
          ? { ...c, status: submit ? "IN_REVIEW" : "DRAFT" }
          : c,
      ),
    });
    finish(submit ? "플랫폼 승인 요청 완료" : "플랫폼 초안 저장 완료");
  }
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-24
   * 기능: 플랫폼 승인과 입점사 활성화 및 계약 최종 조건을 반영합니다.
   */
  function decidePlatform(ok) {
    if (!approver || edit.status !== "IN_REVIEW") return;
    if (!ok && !why.trim()) return setErr("반려 사유를 입력하세요.");
    if (ok && accounts.some((a) => !a.is_verified)) return setErr("계좌 확인이 필요합니다.");
    const t = {
      ...edit,
      status: ok ? "APPROVED" : "REJECTED",
      approved_by: ok ? user.user_id : null,
      approved_at: ok ? now() : null,
      rejection_reason: ok ? null : why,
    };
    commit({
      ...db,
      platform_template: pts.map((x) =>
        x.platform_template_id === t.platform_template_id ? t : x,
      ),
      platform: platforms.map((x) =>
        x.platform_id === p.platform_id && ok ? { ...x, status: "ACTIVE" } : x,
      ),
      merchant: db.merchant.map((m) =>
        m.platform_id === p.platform_id && ok ? { ...m, status: "ACTIVE" } : m,
      ),
      platform_merchant_contract: db.platform_merchant_contract.map((c) =>
        c.platform_template_id === t.platform_template_id
          ? {
              ...c,
              status: ok ? "APPROVED" : "REJECTED",
              fee_bps: ok
                ? Math.round(
                    Number(c.fee_policy_text.match(/\d+/)?.[0] || t.final_fields.fee_policy.rate) *
                      100,
                  )
                : null,
              terms: ok ? clone(t.final_fields) : null,
            }
          : c,
      ),
    });
    finish(ok ? "플랫폼 승인 완료" : "플랫폼 반려 완료");
  }
  /**
   * 담당자: 김다윤
   * 날짜: 2026-11-24
   * 기능: 승인된 플랫폼과 계약서에서 새 버전 초안을 생성합니다.
   */
  function forkPlatform() {
    const t = {
      ...clone(edit),
      platform_template_id: uid(),
      version:
        "v" +
        (Math.max(
          ...pts
            .filter((x) => x.platform_id === p.platform_id)
            .map((x) => Number(x.version.slice(1).split(".")[0])),
        ) +
          1) +
        ".0",
      status: "DRAFT",
      approved_by: null,
      approved_at: null,
      rejection_reason: null,
      created_at: now(),
    };
    const cs = contracts.map((c) => ({
      ...clone(c),
      contract_id: uid(),
      platform_template_id: t.platform_template_id,
      contract_version: t.version,
      status: "DRAFT",
      comparison_result: null,
      reviewed_by: null,
      reviewed_at: null,
      fee_bps: null,
      terms: null,
    }));
    commit({
      ...db,
      platform_template: [...pts, t],
      platform_merchant_contract: [...db.platform_merchant_contract, ...cs],
    });
    open(t, "platform");
  }
  return {
    db,
    setDb,
    user,
    setUser,
    login,
    setLogin,
    pw,
    setPw,
    page,
    setPage,
    view,
    setView,
    edit,
    setEdit,
    step,
    setStep,
    candidate,
    setCandidate,
    baseId,
    setBaseId,
    platformName,
    setPlatformName,
    q,
    setQ,
    filter,
    setFilter,
    msg,
    setMsg,
    err,
    setErr,
    why,
    setWhy,
    modal,
    setModal,
    detailTab,
    setDetailTab,
    aiOpen,
    setAiOpen,
    aiName,
    setAiName,
    aiError,
    setAiError,
    writer,
    approver,
    commit,
    go,
    open,
    finish,
    saveIndustry,
    decideIndustry,
    templates,
    platforms,
    pts,
    getP,
    getT,
    latest,
    base,
    p,
    contracts,
    accounts,
    linkPlatform,
    updatePolicy,
    compare,
    reviewContracts,
    verify,
    savePlatform,
    decidePlatform,
    forkPlatform,
  };
}
