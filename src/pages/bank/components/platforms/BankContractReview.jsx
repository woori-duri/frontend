/** 담당자: 최종관 | 날짜: 2026-12-09 | 기능: 계약 상세와 목록에서 최신 재대조 실패 사유를 표시합니다. */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 계약 대조 UI에 중복 환불 규칙 제거와 검토 결과 표시 수정을 병합합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 기존 계약 대조 결과에 맞춰 수정·확인 필요 행과 실패 행을 강조합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 플랫폼 상세 계약과 정산계좌 목록에 독립적인 페이지 이동을 제공합니다.
 */
import Pagination, { PageSizeSelect } from "../../../../components/ui/Pagination.jsx";
import useListPagination from "../../../../hooks/useListPagination.js";
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-06
 * 기능: 기존 화면의 API 요청에 공통 서버 주소와 인증 쿠키 전달 설정을 적용합니다.
 */
import { apiFetch } from "@/utils/api.js";
/**
 * 담당자: 김수아
 * 날짜: 2026-12-03
 * 기능: 계약서 AI 대조 결과를 읽기 쉬운 카드로 표시하고 개별 계약 수정과 재대조를 처리합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-07
 * 기능: 되살린 계약서 원문으로 AI 대조가 동작하도록, 종료(RETIRED) 판본은 대조하지 않고 현재 정책과 같은 기준으로 저장된 결과는 다시 부르지 않고 재사용합니다. 대조에서 불합이 나오면 승인된 계약서도 담당자가 바로 고쳐 다시 대조할 수 있고, 모든 계약서가 "통과"해야 승인 요청 단계로 넘어갑니다. 새 플랫폼 안내와 화면 문구도 정리합니다.
 */
/** 담당자: 최윤하 / 날짜: 2026-12-07 / 기능: 계약 검토 보기 전환에 공통 내부 탭을 사용합니다. */
import { useEffect, useRef, useState } from "react";
import { B, Chip, Head } from "../../../../components/ui/BankControls.jsx";
import Tabs from "../../../../components/ui/Tabs.jsx";

const fields = [
  ["recipients_text", "수취 대상"],
  ["fee_policy_text", "수수료 정책"],
  ["confirm_rule_text", "정산 기준 시점"],
  ["settlement_cycle_text", "정산 지급기한"],
  ["refund_policy_text", "취소·환불 처리"],
  ["hold_policy_text", "지급보류"],
];

/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 3단계에서 실제로 입력한 정책값(수취 대상, 기간별 환불 공제율과 환급 기한, 보류율, 확정 이벤트 이름)을 대조 화면의 "적용 정책"에 그대로 보여줍니다.
 */
const EVENT_NAMES = {
  FLIGHT_USED: "탑승 완료",
  DELIVERY_ACCEPTED: "납품 검수 완료",
  PAYMENT_APPROVED: "PG 결제 승인",
};
/**
 * 담당자: 최종관
 * 날짜: 2026-12-08
 * 기능: 기간별 공제율 행과 같은 시점의 "담당자 검토" 규칙을 빼서, 상속받은 취소 시점이 대조에 두 번(공제율·REVIEW) 들어가 불일치가 나지 않게 합니다.
 */
function withoutDuplicateRules(refund) {
  if (!refund) return refund;
  const timings = new Set(
    (refund.review_groups || [])
      .flatMap((group) => group.rows || [])
      .map((row) => String(row.when || "").trim())
      .filter(Boolean),
  );
  return {
    ...refund,
    rules: (refund.rules || []).filter((rule) => !timings.has(String(rule.when || "").trim())),
  };
}
function reviewPolicy(policy) {
  return policy?.refund_policy
    ? { ...policy, refund_policy: withoutDuplicateRules(policy.refund_policy) }
    : policy;
}
const RULE_RESULTS = { FULL: "전액 환불", REVIEW: "담당자 검토" };
function refundSummary(refund) {
  if (!refund) return "";
  const clean = withoutDuplicateRules(refund);
  const rows = [
    ...(clean.review_groups || []).flatMap((group) => group.rows || []),
    ...(clean.rules || []).map((rule) => ({ when: rule.when, result: rule.result })),
  ].filter((row) => String(row.when || "").trim());
  const parts = rows.map((row) =>
    row.result
      ? `${row.when} ${RULE_RESULTS[row.result] || row.result}`
      : row.rate === null || row.rate === undefined || row.rate === ""
        ? row.when
        : `${row.when} ${row.rate} % 공제`,
  );
  if (refund.deadline_business_days)
    parts.push(
      `환급 기한 ${refund.deadline_business_days}${refund.day_type === "CALENDAR_DAY" ? "일" : "영업일"}`,
    );
  return parts.join(" · ");
}
function policyValue(field, policy, holdPolicy) {
  const cycle = policy.settlement_cycle || {};
  const values = {
    recipients_text: (policy.recipients?.selected || []).join(", "),
    fee_policy_text: `${policy.fee_policy?.rate ?? "—"} % (상한 ${policy.fee_policy?.max ?? "—"} %)`,
    confirm_rule_text: EVENT_NAMES[policy.confirm_rule?.event] || policy.confirm_rule?.event || "",
    settlement_cycle_text:
      cycle.payout_days === undefined || cycle.payout_days === ""
        ? ""
        : `확정 후 ${cycle.payout_days}${String(cycle.day_basis || "").startsWith("CALENDAR") ? "일" : "영업일"} 이내`,
    refund_policy_text: refundSummary(policy.refund_policy),
    hold_policy_text: holdPolicy.enabled
      ? `${holdPolicy.hold_rate} % 보류${holdPolicy.reason ? ` · ${holdPolicy.reason}` : ""}`
      : "지급보류 미사용",
  };
  return values[field] || "정책값 없음";
}

/**
 * 담당자: 최종관
 * 날짜: 2026-12-08
 * 기능: 이번에 4단계(계약 정보 확인)에 들어와 AI 대조를 실행한 계약서만 기억해, 예전에 저장된 대조 결과만으로 "통과"가 보이지 않게 합니다.
 */
// 계약서 상세 화면을 열면 이 컴포넌트가 새로 그려지므로, 단계 안에서 유지되도록 모듈에 둡니다. 새로고침하거나 3단계에서 넘어오면 비웁니다.
const freshReviews = new Set();
export function resetFreshReviews() {
  freshReviews.clear();
}
const isFresh = (contract) => freshReviews.has(String(contract?.contract_id));
function savedReview(contract) {
  try {
    return typeof contract.comparison_result === "string"
      ? JSON.parse(contract.comparison_result)
      : contract.comparison_result;
  } catch {
    return null;
  }
}

function clauseText(contract, index) {
  const field = fields[index][0];
  if (contract[field]) return contract[field];
  const line = contract.source_text
    ?.split("\n")
    .find((entry) => entry.startsWith(`제${index + 1}조 `));
  return line?.split(":").slice(1).join(":").trim() || "";
}

/** 키 순서와 상관없이 같은 값이면 같은 문자열이 되도록 정렬해 직렬화한다. 서버 저장본처럼 undefined 키는 뺀다. */
function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.keys(value)
      .filter((key) => value[key] !== undefined)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(",")}}`;
  return JSON.stringify(value ?? null);
}

async function readResponse(response) {
  const body = await response.text();
  let value;
  try {
    value = body ? JSON.parse(body) : null;
  } catch {
    throw new Error(`서버 응답을 읽을 수 없습니다 (${response.status}).`);
  }
  if (!response.ok)
    throw new Error(value?.message || value?.detail || `요청 실패 (${response.status})`);
  return value;
}

export default function BankContractReview({
  inquiry,
  busy,
  error,
  refresh,
  policy,
  holdPolicy,
  accounts,
  locked,
  onBack,
  contractId,
  ownerName,
  setListSnapshot,
  stateQ,
  stateFilter,
  onNext,
}) {
  const [tab, setTab] = useState("result");
  const [active, setActive] = useState(() => {
    const contracts = [
      ...(inquiry?.common_contracts || []),
      ...(inquiry?.merchants || []).flatMap((merchant) => merchant.contracts || []),
    ];
    return (
      contracts.find((contract) => String(contract.contract_id) === String(contractId)) || null
    );
  });
  const [owner, setOwner] = useState(ownerName);
  const [draft, setDraft] = useState(null);
  const [editField, setEditField] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [review, setReview] = useState(() => {
    const contracts = [
      ...(inquiry?.common_contracts || []),
      ...(inquiry?.merchants || []).flatMap((merchant) => merchant.contracts || []),
    ];
    const contract = contracts.find((item) => String(item.contract_id) === String(contractId));
    return contract && isFresh(contract) ? savedReview(contract) : null;
  });
  const [working, setWorking] = useState(false);
  const [actionError, setActionError] = useState("");
  const [batchResults, setBatchResults] = useState({});
  const [batchErrors, setBatchErrors] = useState({});
  const [batchProgress, setBatchProgress] = useState(null);
  const reviewController = useRef(null);
  const common = inquiry?.common_contracts || [];
  const merchants = inquiry?.merchants || [];
  const allContracts = [...common, ...merchants.flatMap((merchant) => merchant.contracts || [])];
  const visibleAccounts = inquiry?.settlement_account ?? accounts;
  // 최종관 2026-12-07: 종료 판본을 뺀 모든 계약서가 지금 정책과 AI 대조를 "통과"해야 다음 단계(승인 요청)로 넘어간다.
  const [gateError, setGateError] = useState("");
  const next = () => {
    const blocked = locked
      ? []
      : reviewTargets.filter((contract) => contractStatus(contract) !== "통과");
    if (blocked.length) {
      setGateError(
        `AI 대조를 통과하지 못한 계약서가 ${blocked.length} 건 있습니다. 계약서를 열어 불합 항목을 고친 뒤 다시 대조해 모두 "통과"가 되어야 승인 요청으로 넘어갈 수 있습니다.`,
      );
      return;
    }
    setGateError("");
    onNext();
  };

  /**
   * 담당자: 김수아
   * 날짜: 2026-12-02
   * 기능: 입점사 목록에 들어오면 조회된 모든 계약을 현재 정산 및 지급보류 정책과 자동 대조합니다.
   */
  /**
   * 담당자: 최종관
   * 날짜: 2026-12-06
   * 기능: 자동 대조를 없애고, 담당자가 "AI 대조 실행" 버튼을 누를 때만 계약서를 현재 정산·지급보류 정책과 대조합니다. 종료(RETIRED) 판본은 대조하지 않습니다.
   */
  const currentPolicy = stableStringify({
    final_fields: reviewPolicy(policy),
    hold_policy: holdPolicy,
  });
  const isStale = (result) =>
    Boolean(result?.items?.length) && stableStringify(result.policy_snapshot) !== currentPolicy;
  const reviewTargets = allContracts.filter(
    (contract) => !inquiry?.local_demo && contract.contract_id && contract.status !== "RETIRED",
  );
  const reviewing = Boolean(batchProgress && batchProgress.done < batchProgress.total);
  useEffect(() => () => reviewController.current?.abort(), []);
  async function runReview(targets) {
    if (!targets.length || reviewing) return;
    reviewController.current?.abort();
    const controller = new AbortController();
    reviewController.current = controller;
    const ids = new Set(targets.map((contract) => contract.contract_id));
    const keep = (previous) =>
      Object.fromEntries(
        Object.entries(previous).filter(([id]) => !ids.has(Number(id)) && !ids.has(id)),
      );
    setBatchResults(keep);
    setBatchErrors(keep);
    setBatchProgress({ done: 0, total: targets.length });
    let done = 0;
    for (const contract of targets) {
      if (controller.signal.aborted) break;
      try {
        const result = await readResponse(
          await apiFetch(`/api/v1/platform-registration/contracts/${contract.contract_id}/review`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ final_fields: reviewPolicy(policy), hold_policy: holdPolicy }),
            signal: controller.signal,
          }),
        );
        if (controller.signal.aborted) break;
        freshReviews.add(String(contract.contract_id));
        setBatchResults((previous) => ({ ...previous, [contract.contract_id]: result }));
        if (String(active?.contract_id) === String(contract.contract_id)) setReview(result);
      } catch (cause) {
        if (!controller.signal.aborted)
          setBatchErrors((previous) => ({ ...previous, [contract.contract_id]: cause.message }));
      } finally {
        if (!controller.signal.aborted) setBatchProgress({ done: ++done, total: targets.length });
      }
    }
  }

  const select = (contract, selectedOwner) => {
    setActive(contract);
    setOwner(selectedOwner);
    setReview(
      batchResults[contract.contract_id] || (isFresh(contract) ? savedReview(contract) : null),
    );
    setTab("result");
    setDraft(null);
    setEditField(null);
    setActionError("");
  };
  const startEditing = () => {
    setDraft({
      source_text: active.source_text || "",
      ...Object.fromEntries(fields.map(([field], index) => [field, clauseText(active, index)])),
    });
  };
  const close = () => {
    if (contractId) onBack();
    else {
      setActive(null);
      setReview(null);
    }
  };
  // 최종관 2026-12-07: 승인된 계약서도 담당자가 고칠 수 있다. 종료(RETIRED) 판본만 막는다.
  const canEdit =
    !locked && !active?.localDemo && Boolean(active?.status) && active.status !== "RETIRED";
  const priority = { MISMATCH: 0, REVIEW: 1, MATCH: 2 };
  const resultItems = Array.isArray(review?.items)
    ? [...review.items].sort((a, b) => (priority[a.status] ?? 3) - (priority[b.status] ?? 3))
    : [];
  /**
   * 담당자: 김수아
   * 날짜: 2026-12-03
   * 기능: 현재 계약서의 한 항목을 저장하고 최신 정책으로 다시 대조합니다.
   */
  const saveField = async () => {
    if (!canEdit || !editField || !editValue.trim() || working) return;
    setWorking(true);
    setActionError("");
    try {
      const updated = await readResponse(
        await apiFetch(`/api/v1/platform-registration/contracts/${active.contract_id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ [editField]: editValue.trim() }),
        }),
      );
      setActive(updated);
      setEditField(null);
      // 고치기 전 대조 결과가 목록에 남아 "수정 필요"로 보이지 않게 지운다.
      setBatchResults((previous) => {
        const nextResults = { ...previous };
        delete nextResults[active.contract_id];
        return nextResults;
      });
      const result = await readResponse(
        await apiFetch(`/api/v1/platform-registration/contracts/${active.contract_id}/review`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ final_fields: reviewPolicy(policy), hold_policy: holdPolicy }),
        }),
      );
      setReview(result);
      freshReviews.add(String(active.contract_id));
      setBatchResults((previous) => ({ ...previous, [active.contract_id]: result }));
      refresh();
    } catch (cause) {
      setActionError(cause.message);
    } finally {
      setWorking(false);
    }
  };
  const save = async () => {
    if (!canEdit || !draft || working) return;
    setWorking(true);
    setActionError("");
    try {
      const updated = await readResponse(
        await apiFetch(`/api/v1/platform-registration/contracts/${active.contract_id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draft),
        }),
      );
      setActive({ ...active, ...updated });
      setTab("result");
      setDraft(null);
      setReview(null);
      setBatchResults((previous) => {
        const nextResults = { ...previous };
        delete nextResults[active.contract_id];
        return nextResults;
      });
      refresh();
    } catch (cause) {
      setActionError(cause.message);
    } finally {
      setWorking(false);
    }
  };
  const contractRows = [
    ...common.map((contract) => ({ contract, owner: "플랫폼 공통", code: "—" })),
    ...merchants.flatMap((merchant) =>
      (merchant.contracts || []).map((contract) => ({
        contract,
        owner: merchant.merchant_name,
        code: merchant.merchant_code || "—",
      })),
    ),
  ];
  const scope = JSON.stringify([inquiry?.platform_id, stateQ, stateFilter]);
  const contractPage = useListPagination(contractRows.length, scope);
  const accountPage = useListPagination(visibleAccounts.length, scope);
  const contractStatus = (contract) => {
    if (contract.status === "RETIRED") return "이전 판본";
    if (batchErrors[contract.contract_id]) return "대조 실패";
    const result =
      batchResults[contract.contract_id] || (isFresh(contract) ? savedReview(contract) : null);
    if (result?.items?.length) {
      if (!batchResults[contract.contract_id] && isStale(result)) return "다시 대조 필요";
      if (result.items.some((item) => item.status === "MISMATCH")) return "수정 필요";
      if (result.items.every((item) => item.status === "MATCH")) return "통과";
      return "확인 필요";
    }
    if (reviewing && !batchResults[contract.contract_id]) return "대조 중";
    return "대조 전";
  };
  const maskedAccountNumber = (number) => {
    if (!number) return "";
    const value = String(number);
    return value.length <= 4
      ? "••••"
      : `${"•".repeat(Math.min(value.length - 4, 8))}${value.slice(-4)}`;
  };
  return (
    <>
      {active && (
        <>
          <Head title="계약 검토" desc="정산 정책 기준으로 계약 조항을 확인합니다." />
          <main className="contract-review-page">
            <div className="contract-review-back">
              <B onClick={close}>← 입점사 목록</B>
            </div>
            <header className="contract-review-header">
              <h2 id="contract-review-title">{owner} 계약 검토</h2>
              <Tabs
                items={[
                  ["result", "대조 결과"],
                  ["source", "계약 원문"],
                ]}
                value={tab}
                onChange={setTab}
                label="계약 검토 보기"
                level="secondary"
              />
            </header>
            <div className="contract-review-body">
              {actionError && (
                <p className="note warn" role="alert">
                  {actionError}
                </p>
              )}
              {tab === "result" && batchErrors[active.contract_id] && (
                <p className="note warn" role="alert">
                  AI 대조에 실패했습니다. {batchErrors[active.contract_id]}
                  {resultItems.length > 0 && " 아래에는 이전 대조 결과가 표시됩니다."}
                </p>
              )}
              {tab === "result" ? (
                <>
                  <div className="contract-review-toolbar">
                    <div>
                      <strong>계약 조건 대조 결과</strong>
                      <p className="muted">정산·지급 정책 기준 · 계약 조항 6 개</p>
                    </div>
                    {!active.localDemo && active.contract_id && active.status !== "RETIRED" && (
                      <B
                        primary
                        disabled={reviewing || working}
                        onClick={() => runReview([active])}
                      >
                        {reviewing
                          ? "AI 대조 중…"
                          : resultItems.length
                            ? "AI 다시 대조"
                            : "AI 대조 실행"}
                      </B>
                    )}
                  </div>
                  {active.localDemo && (
                    <p className="note">은행 DB에 저장되지 않은 계약이라 원문만 볼 수 있습니다.</p>
                  )}
                  {!resultItems.length && (
                    <p className="note">
                      저장된 대조 결과가 없습니다. "AI 대조 실행"을 누르면 계약서 원문을 현재 정책과
                      대조합니다.
                    </p>
                  )}
                  {(!review?.policy_snapshot || isStale(review)) && resultItems.length > 0 && (
                    <p className="note warn">
                      이 결과는 저장 당시 정책과 현재 정책이 달라 재대조가 필요할 수 있습니다.
                    </p>
                  )}
                  {resultItems.map((item) => (
                    <section
                      className={`section contract-result-row contract-result-${item.status.toLowerCase()}`}
                      key={item.field}
                    >
                      <div className="between">
                        <h3>{fields.find(([field]) => field === item.field)?.[1] || item.field}</h3>
                        <Chip
                          s={
                            item.status === "MATCH"
                              ? "일치"
                              : item.status === "MISMATCH"
                                ? "불일치"
                                : "담당자 확인 필요"
                          }
                        />
                      </div>
                      <div className="contract-result-values">
                        <div>
                          <span>계약서 값</span>
                          <strong>{item.contract_value || "원문에서 확인되지 않음"}</strong>
                        </div>
                        <div>
                          <span>적용 정책</span>
                          <strong>{policyValue(item.field, policy, holdPolicy)}</strong>
                        </div>
                      </div>
                      <p className="contract-result-reason">{item.reason}</p>
                      {(item.suggestion || item.evidence) && (
                        <details className="contract-result-details">
                          <summary>수정 제안 · 원문 근거 보기</summary>
                          {item.suggestion && (
                            <p>
                              <b>수정 제안</b> · {item.suggestion}
                            </p>
                          )}
                          {item.evidence && (
                            <p>
                              <b>원문 근거</b> · {item.evidence}
                            </p>
                          )}
                        </details>
                      )}
                      {canEdit &&
                        item.status === "MISMATCH" &&
                        (editField === item.field ? (
                          <div className="actions">
                            <input
                              aria-label={`${fields.find(([field]) => field === item.field)?.[1]} 수정값`}
                              value={editValue}
                              disabled={working}
                              onChange={(event) => setEditValue(event.target.value)}
                            />
                            <B primary disabled={working || !editValue.trim()} onClick={saveField}>
                              수정 저장
                            </B>
                            <B disabled={working} onClick={() => setEditField(null)}>
                              취소
                            </B>
                          </div>
                        ) : (
                          <B
                            onClick={() => {
                              setEditField(item.field);
                              setEditValue(item.contract_value || "");
                            }}
                          >
                            이 항목 수정
                          </B>
                        ))}
                    </section>
                  ))}
                </>
              ) : draft ? (
                <>
                  <p className="muted">
                    원문과 항목별 문구를 함께 수정하세요. 저장 후 다시 대조할 수 있습니다.
                  </p>
                  {[["source_text", "계약 원문"], ...fields].map(([field, label]) => (
                    <label className="section contract-review-field" key={field}>
                      {label}
                      <textarea
                        rows={field === "source_text" ? 10 : 3}
                        value={draft[field]}
                        disabled={working}
                        onChange={(event) => setDraft({ ...draft, [field]: event.target.value })}
                      />
                    </label>
                  ))}
                  <div className="actions">
                    <B
                      disabled={working}
                      onClick={() => {
                        setDraft(null);
                        setActionError("");
                      }}
                    >
                      수정 취소
                    </B>
                    <B primary disabled={working} onClick={save}>
                      수정안 저장
                    </B>
                  </div>
                </>
              ) : (
                <>
                  {canEdit && (
                    <div className="actions">
                      <B onClick={startEditing} disabled={working}>
                        수정안 작성
                      </B>
                    </div>
                  )}
                  <p className="contract-review-source">
                    {active.source_text || "등록된 계약 원문이 없습니다."}
                  </p>
                </>
              )}
            </div>
          </main>
        </>
      )}
      {!active && (
        <div className="contract-info-page">
          <section className="panel contract-info-summary">
            <div className="between">
              <div>
                <h2>계약정보 확인</h2>
                <p className="muted">입점사 계약과 정산계좌를 확인하고 다음 단계로 진행하세요.</p>
              </div>
            </div>
            <div className="contract-info-counts">
              <span>
                입점사 <b>{merchants.length} 곳</b>
              </span>
              <span>
                계약서 <b>{contractRows.length} 건</b>
              </span>
              <span>
                정산계좌 <b>{visibleAccounts.length} 건</b>
              </span>
            </div>
          </section>
          {busy && <p className="empty">입점사와 계약을 불러오는 중입니다.</p>}
          {inquiry && reviewTargets.length > 0 && (
            <div className="actions">
              <span className="muted" role="status">
                {batchProgress && batchProgress.total > 0
                  ? `계약서 AI 대조 ${batchProgress.done}/${batchProgress.total} 건 완료`
                  : `계약서 ${reviewTargets.length} 건을 3단계 정책과 AI로 대조할 수 있습니다. 한 건에 15~20초 걸립니다.`}
              </span>
              <B primary disabled={reviewing} onClick={() => runReview(reviewTargets)}>
                {reviewing ? "AI 대조 중…" : "AI 대조 실행"}
              </B>
            </div>
          )}
          {error && <p className="note warn">{error}</p>}
          {/* 최종관 2026-12-06: 새 플랫폼은 아직 은행에 등록된 입점사·계약이 없다고 안내한다. */}
          {inquiry?.new_platform && (
            <p className="note">
              새로 등록하는 플랫폼이라 아직 은행에 등록된 입점사와 계약이 없습니다. 등록 승인 요청
              후 플랫폼 코드가 정해지고, 입점사는 승인 뒤에 연결합니다.
            </p>
          )}
          <section className="panel contract-info-section contract-info-contracts">
            <div className="contract-info-heading">
              <h2>입점사 목록 · 계약서</h2>
              <p className="muted">
                입점사별 계약 상태를 확인하고 필요한 계약서를 상세 검토합니다.
              </p>
            </div>
            {inquiry && (
              <>
                <div className="list-page-tools">
                  <PageSizeSelect
                    value={contractPage.pageSize}
                    onChange={contractPage.setPageSize}
                  />
                </div>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>입점사 / 구분</th>
                        <th>입점사 코드</th>
                        <th>계약서</th>
                        <th>AI 대조</th>
                        <th>상세</th>
                      </tr>
                    </thead>
                    <tbody>
                      {contractRows
                        .slice(contractPage.start, contractPage.end)
                        .map(({ contract, owner, code }) => (
                          <tr
                            key={contract.contract_id}
                            data-work-attention={
                              {
                                "대조 실패": "error",
                                "수정 필요": "warning",
                                "확인 필요": "warning",
                                "다시 대조 필요": "warning",
                              }[contractStatus(contract)]
                            }
                          >
                            <td>
                              <b>{owner}</b>
                            </td>
                            <td>{code}</td>
                            <td>
                              <b>{owner === "플랫폼 공통" ? "공통 계약서" : "개별 계약서"}</b>
                              <small>
                                {contract.contract_version} · {contract.status}
                              </small>
                            </td>
                            <td>
                              <span
                                className={`contract-info-status ${contractStatus(contract) === "통과" ? "ok" : contractStatus(contract) === "수정 필요" || contractStatus(contract) === "대조 실패" ? "error" : "pending"}`}
                              >
                                {contractStatus(contract)}
                              </span>
                              {batchErrors[contract.contract_id] && (
                                <small className="contract-info-error">
                                  {batchErrors[contract.contract_id]}
                                </small>
                              )}
                            </td>
                            <td>
                              <B onClick={() => select(contract, owner)}>계약서 보기 →</B>
                            </td>
                          </tr>
                        ))}
                      {!contractRows.length && (
                        <tr>
                          <td colSpan={5}>등록된 계약서가 없습니다.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <Pagination
                  total={contractRows.length}
                  page={contractPage.page}
                  pageSize={contractPage.pageSize}
                  onChange={contractPage.setPage}
                />
              </>
            )}
          </section>
          <section className="panel contract-info-section contract-info-accounts">
            <div className="contract-info-heading">
              <h2>정산계좌</h2>
              <p className="muted">수취 주체별 등록된 정산계좌를 이 화면에서 바로 확인합니다.</p>
            </div>
            <div className="list-page-tools">
              <PageSizeSelect value={accountPage.pageSize} onChange={accountPage.setPageSize} />
            </div>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>수취 주체</th>
                    <th>정산 계좌</th>
                  </tr>
                </thead>
                <tbody>
                  {!visibleAccounts.length && (
                    <tr>
                      <td colSpan={2}>연결된 정산계좌가 없습니다.</td>
                    </tr>
                  )}
                  {visibleAccounts.slice(accountPage.start, accountPage.end).map((account) => (
                    <tr
                      key={
                        account.account_id ??
                        `${account.owner_type}-${account.merchant_id ?? "platform"}`
                      }
                    >
                      <td>{account.account_holder || account.owner_type}</td>
                      <td>
                        {[account.bank_name, maskedAccountNumber(account.account_number)]
                          .filter(Boolean)
                          .join(" ") || "등록된 계좌 정보 없음"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              total={visibleAccounts.length}
              page={accountPage.page}
              pageSize={accountPage.pageSize}
              onChange={accountPage.setPage}
            />
          </section>
          {!locked && gateError && (
            <p className="note warn" role="alert">
              {gateError}
            </p>
          )}
          {!locked && (
            <div className="actions">
              <B onClick={onBack}>이전</B>
              <B primary onClick={next} disabled={reviewing}>
                다음
              </B>
            </div>
          )}
        </div>
      )}
    </>
  );
}
