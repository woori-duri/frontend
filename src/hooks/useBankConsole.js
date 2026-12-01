/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 은행 시연 세션과 템플릿 소유권·상태 및 심사 이력을 관리합니다.
 */
import { useEffect, useRef, useState } from "react";
import {
  bankPageFromLocation,
  canAccessBankPage,
  canDecideTemplate,
  canEditTemplate,
  isApprover,
  isWriter,
} from "../utils/bankPermissions.js";
import { authenticateDemoAccount } from "../data/demoAccounts.js";
import * as d from "../utils/safeReactData.js";
import { policyLabels as labels } from "../constants/industries.js";
import { summary, validate } from "../utils/bankPolicy.js";
import { sourceDatabase } from "../data/sourceDatabase.js";
import { toEditorPolicy } from "../pages/bank/components/templates/AiDraftReview.jsx";
const { ind, keys, clone, now, uid } = d;
export default function useBankConsole() {
  const [db, setDb] = useState(() => ({ ...clone(sourceDatabase), review_history: [] })),
    [user, setUser] = useState(null),
    [login, setLogin] = useState("admin"),
    [pw, setPw] = useState(""),
    [page, setPage] = useState(() => bankPageFromLocation(window.location)),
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
    [detailTab, setDetailTab] = useState("policy");
  const writer = isWriter(user);
  const store = useRef(db);
  const [storageLoaded, setStorageLoaded] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("woori-bank-console-data") || "null");
      if (saved?.db) {
        const sanitized = {
          ...saved.db,
          industry_template: (saved.db.industry_template || []).filter(
            (row) => row.status === "APPROVED",
          ),
        };
        store.current = sanitized;
        setDb(sanitized);
      }
    } catch {
      localStorage.removeItem("woori-bank-console-data");
    }
    setStorageLoaded(true);
  }, []);
  useEffect(() => {
    if (storageLoaded) localStorage.setItem("woori-bank-console-data", JSON.stringify({ db }));
  }, [db, storageLoaded]);
  useEffect(() => {
    if (!storageLoaded) return;
    const draft = JSON.parse(sessionStorage.getItem("woori-bank-console-draft") || "null");
    if (draft?.page === bankPageFromLocation(window.location) && draft.view === "new") {
      setView("new");
      setStep(draft.step || 1);
      setBaseId(draft.baseId || "");
      setPlatformName(draft.platformName || "");
    }
  }, [storageLoaded]);
  useEffect(() => {
    const route = bankPageFromLocation(window.location);
    if (route === "platform" && view === "new")
      sessionStorage.setItem(
        "woori-bank-console-draft",
        JSON.stringify({ page: route, view, step, baseId, platformName }),
      );
    else sessionStorage.removeItem("woori-bank-console-draft");
  }, [view, step, baseId, platformName]);
  const pendingIndustry = useRef(null);

  /**
   * 담당자: 김수아
   * 날짜: 2026-12-01
   * 기능: DB 업종 템플릿을 목록과 플랫폼 선택에 반영합니다.
   */
  async function refreshIndustryTemplates() {
    const response = await fetch("/api/v1/industry-templates");
    if (!response.ok) throw new Error("업종 템플릿 조회에 실패했습니다.");
    const rows = await response.json();
    const mapped = rows
      .filter((row) => ["IN_REVIEW", "APPROVED", "REJECTED"].includes(row.status))
      .map((row) => ({
        ...toEditorPolicy(row),
        template_id: -row.template_id,
        backend_template_id: row.template_id,
        industry_id: row.industry_id,
        version: row.version,
        status: row.status,
        approved_by: row.approved_by,
        approved_at: row.approved_at,
        rejection_reason: row.rejection_reason,
        law_refs: row.law_refs,
        api_draft: row,
        created_by: 1,
        api_managed: true,
      }));
    const next = {
      ...store.current,
      industry_template: [
        ...store.current.industry_template.filter(
          (item) => !item.api_managed && item.status === "APPROVED",
        ),
        ...mapped,
      ],
    };
    commit(next);
    setEdit((current) =>
      current?.api_managed
        ? mapped.find((row) => row.backend_template_id === current.backend_template_id) || current
        : current,
    );
  }

  async function registerSubmittedIndustry() {
    await refreshIndustryTemplates();
  }

  async function afterIndustryDeletion(templateId) {
    const original = store.current.industry_template.find((row) => row.template_id === templateId);
    if (original) {
      commit({
        ...store.current,
        platform_template: store.current.platform_template.map((row) =>
          row.industry_template_id === templateId
            ? {
                ...row,
                industry_snapshot: row.industry_snapshot || d.policy(original),
                industry_version: row.industry_version || original.version,
              }
            : row,
        ),
      });
    }
    await refreshIndustryTemplates();
    go("industry");
  }

  useEffect(() => {
    function updatePage() {
      const next = bankPageFromLocation(window.location);
      setPage(next);
      setView("list");
      setEdit(null);
      pendingIndustry.current = null;
      setWhy("");
      setErr("");
    }
    window.addEventListener("hashchange", updatePage);
    return () => window.removeEventListener("hashchange", updatePage);
  }, []);

  /**
   * 담당자: 김수아
   * 날짜: 2026-11-29
   * 기능: 계정 로그인을 검증하거나 로그아웃할 때 이전 작업 화면과 사용자 상태를 정리합니다.
   */
  async function signIn() {
    setErr("");
    try {
      const account = await authenticateDemoAccount(login, pw);
      if (!account) return setErr("아이디 또는 비밀번호를 확인하세요.");
      go(bankPageFromLocation(window.location));
      setUser(account);
    } catch {
      setErr("시연 로그인은 HTTPS 또는 localhost에서 사용할 수 있습니다.");
    } finally {
      setPw("");
    }
  }

  useEffect(() => {
    if (user && storageLoaded) {
      refreshIndustryTemplates().catch(() => setErr("DB 업종 템플릿 목록을 불러오지 못했습니다."));
    }
  }, [user?.user_id, storageLoaded]);

  function logout() {
    setUser(null);
    setPw("");
    setLogin("");
    setModal("");
    go("industry");
  }

  const resolveIndustry = () =>
    store.current.industry_template.find((row) => row.template_id === edit?.template_id) ??
    pendingIndustry.current;
  const resolvePlatform = () =>
    store.current.platform_template.find(
      (row) => row.platform_template_id === edit?.platform_template_id,
    );

  /**
   * 담당자: 김수아
   * 날짜: 2026-11-29
   * 기능: 승인 요청과 승인·반려 행위를 담당자와 시각 및 사유와 함께 시연 이력에 추가합니다.
   */
  function reviewHistory(kind, template, action, reason = null) {
    const id = kind === "industry" ? template.template_id : template.platform_template_id;
    const subject =
      kind === "industry"
        ? ind(template.industry_id).industry_name
        : store.current.platform.find((row) => row.platform_id === template.platform_id)
            ?.platform_name;
    return [
      ...store.current.review_history,
      {
        event_id: uid(),
        kind,
        id,
        subject,
        version: template.version,
        action,
        actor_id: user.user_id,
        actor_name: user.name,
        occurred_at: now(),
        reason,
      },
    ];
  }
  /**
   * 담당자: 김수아
   * 날짜: 2026-11-24
   * 기능: 메모리의 은행 템플릿·플랫폼 데이터를 갱신합니다.
   */
  function commit(next) {
    store.current = next;
    setDb(next);
  }
  /**
   * 담당자: 김수아
   * 날짜: 2026-11-24
   * 기능: 메뉴 이동 시 검색·검토·상세 상태를 초기화합니다.
   */
  function go(p) {
    window.history.replaceState(null, "", `#${p}`);
    pendingIndustry.current = null;
    setEdit(null);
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
   * 담당자: 김수아
   * 날짜: 2026-11-24
   * 기능: 검토 또는 편집할 템플릿의 복사본을 엽니다.
   */
  function open(t, p = "industry") {
    if (!canAccessBankPage(user, p) || !t) return;
    window.history.replaceState(null, "", `#${p}`);
    setPage(p);
    setEdit(clone(t));
    setView("edit");
    setErr("");
    setWhy("");
    setStep(p === "platform" ? 3 : 1);
    setDetailTab("policy");
  }
  /**
   * 담당자: 김수아
   * 날짜: 2026-11-24
   * 기능: 저장 결과를 표시하고 목록으로 돌아갑니다.
   */
  function finish(text) {
    pendingIndustry.current = null;
    setEdit(null);
    setView(isApprover(user) ? "review" : "list");
    setErr("");
    setMsg(text);
  }
  /**
   * 담당자: 김수아
   * 날짜: 2026-11-29
   * 기능: 현재 로그인 계정을 작성자로 지정해 신규 업종 초안을 엽니다.
   */
  function beginIndustryDraft(draft) {
    if (!writer) return;
    pendingIndustry.current = { ...draft, status: "DRAFT", created_by: user.user_id };
    open(pendingIndustry.current);
  }

  /**
   * 담당자: 김수아
   * 날짜: 2026-11-29
   * 기능: 초안을 검증하고 저장하거나 업종 승인 요청을 등록합니다.
   */
  function saveIndustry(submit) {
    const current = resolveIndustry();
    if (!canEditTemplate(user, current) || current.template_id !== edit?.template_id) return;
    const error = submit ? validate(edit) : "";
    if (error) return setErr(error);
    const t = {
      ...edit,
      created_by: current.created_by,
      status: submit ? "IN_REVIEW" : current.status,
      rejection_reason: submit ? null : current.rejection_reason,
      updated_at: now(),
    };
    commit({
      ...store.current,
      ...(submit && { review_history: reviewHistory("industry", t, "SUBMITTED") }),
      industry_template: [
        ...store.current.industry_template.filter((x) => x.template_id !== t.template_id),
        t,
      ],
    });
    finish(submit ? "승인 요청을 저장했습니다." : "초안을 저장했습니다.");
  }
  /**
   * 담당자: 김수아
   * 날짜: 2026-11-24
   * 기능: 승인자가 업종 템플릿을 승인하거나 사유와 함께 반려합니다.
   */
  async function decideIndustry(ok, rejectionReason = why, targetTemplate = null) {
    const current =
      targetTemplate ??
      (edit?.template_id
        ? store.current.industry_template.find((row) => row.template_id === edit.template_id)
        : resolveIndustry());
    if (!canDecideTemplate(user, current) || current.template_id !== edit?.template_id) return;
    if (!ok && !rejectionReason.trim()) return setErr("반려 사유를 입력하세요.");
    if (current.api_managed) {
      try {
        const response = await fetch(
          `/api/v1/industry-templates/${current.backend_template_id}/${ok ? "approve" : "reject"}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reviewer_id: user.user_id, reason: rejectionReason }),
          },
        );
        if (!response.ok) {
          const detail = await response.json().catch(() => ({}));
          throw new Error(detail.message || "승인 처리에 실패했습니다.");
        }
      } catch (cause) {
        setErr(cause.message);
        return;
      }
    }
    const t = {
      ...current,
      status: ok ? "APPROVED" : "REJECTED",
      approved_by: ok ? user.user_id : null,
      approved_at: ok ? now() : null,
      rejection_reason: ok ? null : rejectionReason.trim(),
    };
    commit({
      ...store.current,
      review_history: reviewHistory("industry", t, t.status, t.rejection_reason),
      industry_template: store.current.industry_template.map((x) =>
        x.template_id === t.template_id ? t : x,
      ),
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
  const base =
    edit && page === "platform"
      ? getT(edit.industry_template_id) || edit.industry_snapshot || edit.final_fields
      : null;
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
   * 담당자: 김수아
   * 날짜: 2026-11-26
   * 기능: 승인 업종 템플릿에 입력한 플랫폼과 모의 계약·입점사·계좌를 연결합니다.
   */
  async function linkPlatform() {
    if (!writer) return;
    const b = getT(Number(baseId));
    const sample = d.candidates.find((x) => x.industry_id === b?.industry_id);
    const name = platformName.trim();
    if (!sample || !b || b.status !== "APPROVED") return setErr("승인 업종 템플릿을 선택하세요.");
    if (b.api_managed) {
      try {
        const response = await fetch(
          `/api/v1/industry-templates/${b.backend_template_id}/approved`,
        );
        if (!response.ok) throw new Error("DB에서 승인된 업종 템플릿만 선택할 수 있습니다.");
      } catch (cause) {
        return setErr(cause.message);
      }
    }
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
    t.created_by = user.user_id;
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
   * 담당자: 김수아
   * 날짜: 2026-11-24
   * 기능: 원본 상속값과 비교하여 플랫폼 정책 변경분을 기록합니다.
   */
  function updatePolicy(v) {
    if (!canEditTemplate(user, resolvePlatform())) return;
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
   * 담당자: 김수아
   * 날짜: 2026-11-24
   * 기능: 현재 정책을 계약 조항과 모의 대조하고 검토 상태를 초기화합니다.
   */
  function compare() {
    if (!canEditTemplate(user, resolvePlatform())) return;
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
   * 담당자: 김수아
   * 날짜: 2026-11-24
   * 기능: 현재 정책으로 대조한 계약서의 담당자 검토를 기록합니다.
   */
  function reviewContracts() {
    if (!canEditTemplate(user, resolvePlatform())) return;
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
   * 담당자: 김수아
   * 날짜: 2026-11-24
   * 기능: 플랫폼과 입점사의 모의 정산 계좌 확인 결과를 기록합니다.
   */
  function verify() {
    if (!canEditTemplate(user, resolvePlatform())) return;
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
   * 담당자: 김수아
   * 날짜: 2026-11-24
   * 기능: 정책·보류율·계약 검토·계좌 확인을 검증하고 승인 요청을 저장합니다.
   */
  function savePlatform(submit) {
    const current = resolvePlatform();
    if (!canEditTemplate(user, current)) return;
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
    const t = {
      ...edit,
      created_by: current.created_by,
      status: submit ? "IN_REVIEW" : current.status,
      rejection_reason: submit ? null : current.rejection_reason,
    };
    commit({
      ...store.current,
      ...(submit && { review_history: reviewHistory("platform", t, "SUBMITTED") }),
      platform_template: store.current.platform_template.map((x) =>
        x.platform_template_id === t.platform_template_id ? t : x,
      ),
      platform_merchant_contract: db.platform_merchant_contract.map((c) =>
        c.platform_template_id === t.platform_template_id
          ? { ...c, status: submit ? "IN_REVIEW" : c.status }
          : c,
      ),
    });
    finish(submit ? "플랫폼 승인 요청 완료" : "플랫폼 초안 저장 완료");
  }
  /**
   * 담당자: 김수아
   * 날짜: 2026-11-24
   * 기능: 플랫폼 승인과 입점사 활성화 및 계약 최종 조건을 반영합니다.
   */
  function decidePlatform(ok, rejectionReason = why, targetTemplate = null) {
    const current =
      targetTemplate ??
      (edit?.platform_template_id
        ? store.current.platform_template.find(
            (row) => row.platform_template_id === edit.platform_template_id,
          )
        : resolvePlatform());
    if (!canDecideTemplate(user, current)) return;
    if (!ok && !rejectionReason.trim()) return setErr("반려 사유를 입력하세요.");
    if (ok && accounts.some((a) => !a.is_verified)) return setErr("계좌 확인이 필요합니다.");
    const t = {
      ...current,
      status: ok ? "APPROVED" : "REJECTED",
      approved_by: ok ? user.user_id : null,
      approved_at: ok ? now() : null,
      rejection_reason: ok ? null : rejectionReason.trim(),
    };
    commit({
      ...store.current,
      review_history: reviewHistory("platform", t, t.status, t.rejection_reason),
      platform_template: store.current.platform_template.map((x) =>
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
   * 담당자: 김수아
   * 날짜: 2026-11-24
   * 기능: 승인된 플랫폼과 계약서에서 새 버전 초안을 생성합니다.
   */
  function forkPlatform() {
    const current = resolvePlatform();
    if (!writer || current?.status !== "APPROVED") return;
    const t = {
      ...clone(current),
      created_by: user.user_id,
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
    signIn,
    logout,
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
    writer,
    beginIndustryDraft,
    registerSubmittedIndustry,
    afterIndustryDeletion,
    refreshIndustryTemplates,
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
