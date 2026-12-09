/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 상세 화면 이동과 완료 알림 표시를 관리하고 플랫폼 초안에 상속된 환불 기준을 갱신합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-07
 * 기능: 공통 API·쿠키 설정을 유지하며 은행 메뉴를 일반 URL 및 브라우저 탐색 기록과 동기화합니다.
 */
import { LOCATION_CHANGE_EVENT, navigateTo } from "../utils/navigation.js";
import { apiFetch } from "@/utils/api.js";
/**
 * 담당자: 김수아
 * 날짜: 2026-12-03
 * 기능: 은행 콘솔의 템플릿 상태와 플랫폼 승인 요청 검증을 관리합니다.
 */
import { useEffect, useRef, useState } from "react";
import {
  bankHomePage,
  bankPageFromLocation,
  isBankPageRoute,
  canAccessBankPage,
  canDecideTemplate,
  canEditTemplate,
  isApprover,
  isBankUser,
  isWriter,
} from "../utils/bankPermissions.js";
import { fetchCurrentUser, loginWithServer, logoutFromServer } from "../utils/authApi.js";
import * as d from "../utils/safeReactData.js";
import { policyLabels as labels } from "../constants/industries.js";
import { summary, validate } from "../utils/bankPolicy.js";
import { sourceDatabase } from "../data/sourceDatabase.js";
import { toApiDraft, toEditorPolicy } from "../pages/bank/components/templates/AiDraftReview.jsx";
const { ind, keys, clone, now, uid } = d;
const emptyBankData = {
  industry_template: [],
  platform_template: [],
  merchant: [],
  review_history: [],
};
const parseJson = (value) => (typeof value === "string" ? JSON.parse(value) : value);
/**
 * 담당자: 최종관
 * 날짜: 2026-12-07
 * 기능: 저장된 지급보류 설정(초기 자료는 rate_percent, 화면 저장분은 hold_rate)을 화면 형식으로 맞춥니다.
 */
function toEditorHold(policy) {
  if (!policy) return { enabled: false, hold_rate: 0, reason: "" };
  return {
    enabled: Boolean(policy.enabled),
    hold_rate: Number(policy.hold_rate ?? policy.rate_percent ?? 0),
    reason: policy.reason || "",
  };
}

export default function useBankConsole() {
  const [db, setDb] = useState(() => ({
      ...clone(sourceDatabase),
      ...clone(emptyBankData),
    })),
    [user, setUser] = useState(null),
    [authChecking, setAuthChecking] = useState(true),
    [login, setLogin] = useState(""),
    [pw, setPw] = useState(""),
    [page, setPage] = useState(() => bankPageFromLocation(window.location)),
    [view, setView] = useState("list"),
    [detailReturnPage, setDetailReturnPage] = useState(null),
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
  const storageLoaded = true;
  const [dbIndustryTemplates, setDbIndustryTemplates] = useState([]);
  const [industryListError, setIndustryListError] = useState("");
  const [dbPlatformTemplates, setDbPlatformTemplates] = useState([]);
  const [platformListError, setPlatformListError] = useState("");
  /**
   * 담당자: 김수아
   * 날짜: 2026-12-02
   * 기능: DB에 저장된 플랫폼 템플릿만 콘솔 목록과 상세 편집 상태에 반영합니다.
   */
  async function refreshPlatformTemplates() {
    const response = await apiFetch("/api/v1/platform-registration/templates");
    if (!response.ok) throw new Error("플랫폼 템플릿 DB 조회에 실패했습니다.");
    const rows = await response.json();
    setDbPlatformTemplates(rows);
    const parse = (value) => (typeof value === "string" ? JSON.parse(value) : value);
    const dbTemplates = rows.map((row) => {
      const finalFields = parse(row.final_fields) || {};
      const originalDraft = {
        ...finalFields,
        status: row.status,
        industry: {
          industry_code: row.industry_code,
          industry_name: row.industry_name,
        },
        recipients: parse(finalFields.recipients) || {},
        fee_policy: parse(finalFields.fee_policy) || {},
        confirm_rule: parse(finalFields.confirm_rule) || {},
        settlement_cycle: parse(finalFields.settlement_cycle) || {},
        refund_policy: parse(finalFields.refund_policy) || {},
        custom_fields: parse(finalFields.custom_fields) || [],
      };
      const editorFields = toEditorPolicy(originalDraft);
      return {
        ...row,
        override_fields: parse(row.override_fields) || {},
        final_fields: editorFields,
        api_draft: originalDraft,
        // 최종관 2026-12-07: 초기 자료의 보류율(rate_percent)도 화면 칸(hold_rate)으로 읽습니다.
        hold_policy: toEditorHold(parse(row.hold_policy)),
        industry_snapshot: editorFields,
        db_managed: true,
        created_by: null,
      };
    });
    const dbPlatforms = rows.map((row) => ({
      platform_id: row.platform_id,
      platform_code: row.platform_code,
      platform_name: row.platform_name,
      industry_id: row.industry_id,
      status: row.status === "APPROVED" ? "ACTIVE" : "DRAFT",
    }));
    commit({
      ...store.current,
      platform: [
        ...store.current.platform.filter(
          (item) => !dbPlatforms.some((row) => row.platform_id === item.platform_id),
        ),
        ...dbPlatforms,
      ],
      platform_template: dbTemplates,
    });
    setPlatformListError("");
  }
  useEffect(() => {
    localStorage.removeItem("woori-bank-console-data");
    sessionStorage.removeItem("woori-bank-console-draft");
  }, []);
  const pendingIndustry = useRef(null);

  useEffect(() => {
    if (!msg) return;
    const timeout = window.setTimeout(() => setMsg(""), 5000);
    return () => window.clearTimeout(timeout);
  }, [msg]);

  // 열린 플랫폼 초안에도 초기 요율표 변환을 적용하되 담당자가 편집한 환불 조건은 보존한다.
  useEffect(() => {
    if (page !== "platform" || !Array.isArray(edit?.api_draft?.refund_policy)) return;
    const inherited = edit.industry_snapshot?.refund_policy;
    if (
      !inherited ||
      JSON.stringify(edit.final_fields?.refund_policy) !== JSON.stringify(inherited)
    )
      return;
    const refundPolicy = toEditorPolicy(edit.api_draft).refund_policy;
    if (JSON.stringify(inherited) === JSON.stringify(refundPolicy)) return;
    setEdit({
      ...edit,
      industry_snapshot: { ...edit.industry_snapshot, refund_policy: refundPolicy },
      final_fields: { ...edit.final_fields, refund_policy: refundPolicy },
    });
  }, [edit, page]);

  /**
   * 담당자: 김수아
   * 날짜: 2026-12-02
   * 기능: DB 업종을 화면의 업종 코드에 맞춰 템플릿 목록과 플랫폼 선택에 반영합니다.
   */
  async function refreshIndustryTemplates() {
    const response = await apiFetch("/api/v1/industry-templates");
    if (!response.ok) throw new Error("업종 템플릿 조회에 실패했습니다.");
    const rows = await response.json();
    const mapped = rows
      .filter((row) => ["IN_REVIEW", "APPROVED", "REJECTED"].includes(row.status))
      .map((row) => {
        const code = row.industry?.industry_code;
        const name = row.industry?.industry_name;
        const industry =
          d.industries.find(
            (item) =>
              ({
                PHM: "PHARMA",
                ACC: "ACCOMMODATION",
                PRF: "CULTURE",
                TRV: "TRAVEL",
                DLV: "DELIVERY",
              })[code] === item.industry_code || code === item.industry_code,
          ) || d.industries.find((item) => name?.startsWith(item.industry_name));
        return {
          ...toEditorPolicy(row),
          template_id: -row.template_id,
          backend_template_id: row.template_id,
          industry_id: industry?.industry_id ?? row.industry?.industry_id ?? row.industry_id,
          version: row.version,
          status: row.status,
          approved_by: row.approved_by,
          approved_at: row.approved_at,
          rejection_reason: row.rejection_reason,
          law_refs: row.law_refs,
          api_draft: row,
          created_by: null,
          api_managed: true,
        };
      });
    setDbIndustryTemplates(mapped);
    setIndustryListError("");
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
    window.addEventListener("popstate", updatePage);
    window.addEventListener(LOCATION_CHANGE_EVENT, updatePage);
    return () => {
      window.removeEventListener("popstate", updatePage);
      window.removeEventListener(LOCATION_CHANGE_EVENT, updatePage);
    };
  }, []);

  /**
   * 담당자: 김수아
   * 날짜: 2026-11-29
   * 기능: 계정 로그인을 검증하거나 로그아웃할 때 이전 작업 화면과 사용자 상태를 정리합니다.
   */
  /**
   * 담당자: 최종관
   * 날짜: 2026-12-05
   * 기능: 백엔드 로그인 API로 로그인하고, 주소에 화면이 있으면 그 화면으로, 없으면 역할별 첫 화면으로 보냅니다.
   *       은행 담당자 역할이 없는 계정은 은행 화면에 들이지 않습니다.
   */
  async function signIn() {
    setErr("");
    try {
      const account = await loginWithServer(login, pw);
      if (!isBankUser(account)) {
        await logoutFromServer();
        return setErr("은행 담당자 계정으로 로그인해 주세요.");
      }
      go(
        isBankPageRoute(window.location)
          ? bankPageFromLocation(window.location)
          : bankHomePage(account),
      );
      setUser(account);
    } catch (error) {
      setErr(error.message);
    } finally {
      setPw("");
    }
  }

  // 담당자: 최종관 / 날짜: 2026-12-05 / 기능: 새로고침해도 로그인 쿠키가 유효하면 로그인 상태를 되살립니다.
  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((account) => {
        if (active && isBankUser(account)) setUser(account);
      })
      .finally(() => active && setAuthChecking(false));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user && storageLoaded) {
      refreshIndustryTemplates().catch((error) => setIndustryListError(error.message));
      refreshPlatformTemplates().catch((error) => setPlatformListError(error.message));
    }
  }, [user?.user_id, storageLoaded]);
  useEffect(() => {
    if (user && page === "platform" && view === "list")
      refreshPlatformTemplates().catch((error) => setPlatformListError(error.message));
  }, [user?.user_id, page, view]);

  // 담당자: 최종관 / 날짜: 2026-12-05 / 기능: 로그인이 만료되면 지금 화면 주소는 그대로 두고 로그인 화면을 띄워, 다시 로그인하면 같은 화면으로 돌아가게 합니다.
  function expireSession() {
    setUser(null);
    setModal("");
    setPw("");
    setErr("로그인 시간이 끝났습니다. 다시 로그인해 주세요.");
  }

  // 담당자: 최종관 / 날짜: 2026-12-05 / 기능: 서버 로그인 쿠키를 지우고 은행 로그인 주소(#/bank/login)로 돌아가, 다음 로그인 때 역할별 첫 화면이 열리게 합니다.
  function logout() {
    logoutFromServer();
    setUser(null);
    setPw("");
    setLogin("");
    setModal("");
    go("industry");
    navigateTo("/bank/login", { replace: true });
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
   * 날짜: 2026-12-02
   * 기능: 메모리의 은행 템플릿·플랫폼 데이터를 갱신합니다.
   */
  function commit(next) {
    store.current = next;
    setDb(next);
  }
  /**
   * 담당자: 김수아
   * 날짜: 2026-12-03
   * 기능: 메뉴 이동 시 검색·검토·상세 상태를 초기화합니다.
   */
  function go(p) {
    navigateTo(`/bank/${p}`);
    pendingIndustry.current = null;
    setEdit(null);
    setPage(p);
    setView("list");
    setDetailReturnPage(null);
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
    if (view !== "edit") setDetailReturnPage(page);
    navigateTo(`/bank/${p}`);
    setPage(p);
    setEdit(clone(t));
    setView("edit");
    setErr("");
    setMsg("");
    setWhy("");
    setStep(p === "platform" ? 3 : 1);
    setDetailTab("policy");
  }
  const returnFromDetail = () => go(detailReturnPage || page);
  /**
   * 담당자: 김수아
   * 날짜: 2026-12-09
   * 기능: 저장 결과를 표시하고 플랫폼 관리에서는 역할과 관계없이 플랫폼 목록으로 돌아갑니다.
   */
  function finish(text) {
    pendingIndustry.current = null;
    setEdit(null);
    setView(page !== "platform" && isApprover(user) ? "review" : "list");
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
        ? (dbIndustryTemplates.find((row) => row.template_id === edit.template_id) ??
          store.current.industry_template.find((row) => row.template_id === edit.template_id))
        : resolveIndustry());
    if (!canDecideTemplate(user, current) || current.template_id !== edit?.template_id) return;
    if (!ok && !rejectionReason.trim()) return setErr("반려 사유를 입력하세요.");
    if (current.api_managed) {
      try {
        const response = await apiFetch(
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
      await refreshIndustryTemplates();
      finish(ok ? "승인 완료" : "반려 완료");
      return;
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
  const templates = dbIndustryTemplates,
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
   * 날짜: 2026-12-02
   * 기능: 승인 업종을 상속하는 플랫폼 초안을 만들고 정산 정책 설정 단계로 이동합니다.
   */
  /**
   * 담당자: 최종관
   * 날짜: 2026-12-07
   * 기능: 은행 DB에 이미 있는 플랫폼은 그 플랫폼의 새 버전 템플릿으로, 없는 이름은 새 플랫폼으로 진행합니다. 심사 중인 템플릿이 있는 플랫폼만 막고, 버전은 기존 버전 다음 번호로 정하며, 기존 플랫폼은 가장 최근 승인 버전의 지급보류 설정을 이어받습니다.
   */
  async function linkPlatform() {
    if (!writer) return;
    const b = getT(Number(baseId));
    const name = platformName.trim();
    if (!b || b.status !== "APPROVED" || !b.backend_template_id)
      return setErr("DB에 승인된 업종 템플릿을 선택하세요.");
    if (!name) return setErr("플랫폼명을 입력하세요.");
    const sameName = dbPlatformTemplates.filter((x) => x.platform_name.trim() === name);
    if (sameName.some((x) => x.status === "IN_REVIEW"))
      return setErr(
        "이 플랫폼은 이미 승인 심사 중인 템플릿이 있습니다. 심사가 끝난 뒤 다시 등록하세요.",
      );
    if (edit?.industry_template_id === b.template_id && p?.platform_name === name) {
      setView("edit");
      setStep(3);
      setErr("");
      return;
    }
    let bankPlatforms;
    try {
      const response = await apiFetch(
        `/api/v1/platform-registration/bank-platforms?${new URLSearchParams({ name })}`,
      );
      if (!response.ok) throw new Error("은행 플랫폼 조회에 실패했습니다.");
      bankPlatforms = await response.json();
    } catch (cause) {
      return setErr(cause.message);
    }
    const bankIndustryId = b.api_draft?.industry?.industry_id ?? b.industry_id;
    const candidates = bankPlatforms.filter(
      (row) =>
        Number(row.industry_id) === Number(bankIndustryId) &&
        !row.platform_code.startsWith("PL-MOCK-"),
    );
    if (candidates.length > 1)
      return setErr("동일한 플랫폼이 여러 개입니다. 플랫폼 코드를 확인해 주세요.");
    if (!candidates.length && bankPlatforms.some((row) => row.platform_name === name))
      return setErr("같은 이름의 플랫폼이 다른 업종으로 이미 등록되어 있습니다.");
    // 은행 DB에 없는 플랫폼은 새 플랫폼으로 등록한다. 코드는 승인 요청 때 정해진다.
    const isNew = !candidates.length;
    const bankPlatform = isNew ? { platform_id: uid(), platform_code: null } : candidates[0];
    const fields = toEditorPolicy(b.api_draft);
    const platformId = bankPlatform.platform_id;
    // 기존 플랫폼은 v1.0, v2.0 … 중 가장 큰 번호 다음, 버전이 다른 형식이면 등록된 템플릿 수 다음 번호를 쓴다.
    const versionNumbers = sameName
      .map((x) => /^v(\d+)\.0$/.exec(String(x.version))?.[1])
      .filter(Boolean)
      .map(Number);
    const nextVersion = isNew ? 1 : Math.max(sameName.length, ...versionNumbers, 0) + 1;
    const template = {
      platform_template_id: uid(),
      platform_id: platformId,
      industry_template_id: b.template_id,
      backend_industry_template_id: b.backend_template_id,
      industry_snapshot: clone(fields),
      version: `v${nextVersion}.0`,
      status: "DRAFT",
      created_by: user.user_id,
      created_at: now(),
      override_fields: {},
      final_fields: clone(fields),
      api_draft: b.api_draft,
      // 기존 플랫폼의 새 버전은 가장 최근 승인 버전의 지급보류 설정을 이어받는다(지급보류는 업종이 아니라 플랫폼 설정).
      hold_policy: isNew
        ? { enabled: false, hold_rate: 0, reason: "" }
        : toEditorHold(
            parseJson(
              sameName
                .filter(
                  (x) => x.status === "APPROVED" && Number(x.platform_id) === Number(platformId),
                )
                .sort((x, y) => Number(y.platform_template_id) - Number(x.platform_template_id))[0]
                ?.hold_policy,
            ),
          ),
      rejection_reason: null,
    };
    // 기존 플랫폼은 목록에서 불러온 항목(은행 업종 ID)을 이 항목으로 바꿔 화면 업종이 섞이지 않게 한다.
    const loaded = db.platform.find((row) => row.platform_id === platformId);
    const platform = {
      platform_id: platformId,
      platform_code: bankPlatform.platform_code,
      platform_name: name,
      new_platform: isNew,
      industry_id: b.industry_id,
      industry_code: b.api_draft?.industry?.industry_code,
      industry_name: b.api_draft?.industry?.industry_name,
      status: isNew ? "DRAFT" : loaded?.status || "ACTIVE",
    };
    commit({
      ...db,
      platform: [...db.platform.filter((row) => row.platform_id !== platformId), platform],
      platform_template: [...pts, template],
    });
    setPlatformName("");
    setBaseId("");
    open(template, "platform");
  }

  /** 담당자: 최윤하 | 날짜: 2026-12-09 | 기능: 정책 초안을 유지하고 플랫폼 정보 확인 단계로 돌아갑니다. */
  function returnToPlatformConfirmation() {
    setBaseId(String(edit.industry_template_id));
    setPlatformName(p.platform_name);
    setView("new");
    setStep(2);
    setErr("");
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
   * 기능: 정책·보류율·계좌 확인을 검증하고 플랫폼 승인 요청을 저장합니다.
   */
  async function savePlatform(submit) {
    const current = resolvePlatform();
    if (!canEditTemplate(user, current)) return;
    // 최종관 2026-12-07: 플랫폼 템플릿은 공제율까지 필수로 검사한다.
    let error = submit ? validate(edit.final_fields, { platform: true }) : "";
    const h = edit.hold_policy;
    // 최종관 2026-12-06: 지급보류를 필수로 바꿔, 끈 상태로는 플랫폼 템플릿 승인 요청을 보내지 않는다.
    if (
      submit &&
      (!h.enabled ||
        !Number.isFinite(h.hold_rate) ||
        h.hold_rate <= 0 ||
        h.hold_rate > 100 ||
        !h.reason?.trim())
    )
      error = "지급보류는 필수입니다. 지급보류율과 근거를 확인하세요.";
    if (submit && accounts.some((a) => !a.is_verified)) error = "모의 정산 계좌 확인이 필요합니다.";
    if (error) return setErr(error);
    const t = {
      ...edit,
      created_by: current.created_by,
      status: submit ? "IN_REVIEW" : current.status,
      rejection_reason: submit ? null : current.rejection_reason,
    };
    if (submit) {
      const platform = store.current.platform.find((row) => row.platform_id === t.platform_id);
      const industry = getT(t.industry_template_id);
      const backendIndustryId = industry?.backend_template_id || t.backend_industry_template_id;
      if (!backendIndustryId) return setErr("DB에 승인된 업종 템플릿을 선택해 주세요.");
      const finalFields = t.api_draft ? toApiDraft(t.final_fields, t.api_draft) : t.final_fields;
      const overrideFields = Object.fromEntries(
        Object.keys(t.override_fields || {}).map((key) => [key, finalFields[key]]),
      );
      try {
        const response = await apiFetch("/api/v1/platform-registration/templates/request-review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            platform_name: platform.platform_name,
            platform_code: platform.platform_code,
            industry_template_id: backendIndustryId,
            version: t.version,
            override_fields: overrideFields,
            final_fields: finalFields,
            hold_policy: t.hold_policy,
          }),
        });
        if (!response.ok) throw new Error("플랫폼 템플릿 DB 저장에 실패했습니다.");
        const saved = await response.json();
        await refreshPlatformTemplates();
        const persisted = (
          await (await apiFetch("/api/v1/platform-registration/templates")).json()
        ).find((row) => row.platform_template_id === saved.platform_template_id);
        if (!persisted) throw new Error("저장된 플랫폼 템플릿을 조회하지 못했습니다.");
        finish("플랫폼 승인 요청 완료");
        return;
      } catch (cause) {
        return setErr(cause.message);
      }
    }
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
  async function decidePlatform(ok, rejectionReason = why, targetTemplate = null) {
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
    if (current?.db_managed) {
      try {
        const response = await apiFetch(
          `/api/v1/platform-registration/templates/${current.platform_template_id}/decision`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: ok ? "APPROVED" : "REJECTED",
              reviewer_id: user.user_id,
              reason: rejectionReason,
            }),
          },
        );
        if (!response.ok) throw new Error("플랫폼 템플릿 심사 결과 저장에 실패했습니다.");
        await refreshPlatformTemplates();
      } catch (cause) {
        return setErr(cause.message);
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
    authChecking,
    signIn,
    logout,
    expireSession,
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
    returnFromDetail,
    detailReturnPage,
    finish,
    saveIndustry,
    decideIndustry,
    templates,
    industryListError,
    platforms,
    pts,
    dbPlatformTemplates,
    platformListError,
    getP,
    getT,
    latest,
    base,
    p,
    contracts,
    accounts,
    linkPlatform,
    returnToPlatformConfirmation,
    updatePolicy,
    compare,
    reviewContracts,
    verify,
    savePlatform,
    decidePlatform,
    forkPlatform,
  };
}
