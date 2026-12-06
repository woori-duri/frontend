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
import { useEffect, useRef, useState } from "react";
import { B, Chip, Head } from "../../../../components/ui/BankControls.jsx";

const fields = [
  ["recipients_text", "수취 대상"],
  ["fee_policy_text", "수수료 정책"],
  ["confirm_rule_text", "정산 기준 시점"],
  ["settlement_cycle_text", "정산 지급기한"],
  ["refund_policy_text", "취소·환불 처리"],
  ["hold_policy_text", "지급보류"],
];

function policyValue(field, policy, holdPolicy) {
  const values = {
    recipients_text: policy.recipients?.selected?.join(", "),
    fee_policy_text: `${policy.fee_policy?.rate ?? "—"}% (상한 ${policy.fee_policy?.max ?? "—"}%)`,
    confirm_rule_text: policy.confirm_rule?.event,
    settlement_cycle_text: `${policy.settlement_cycle?.payout_days ?? "—"}일`,
    refund_policy_text: policy.refund_policy?.basis_note || policy.refund_policy?.mode,
    hold_policy_text: holdPolicy.enabled ? `${holdPolicy.hold_rate}% 보류` : "지급보류 미사용",
  };
  return values[field] || "정책값 없음";
}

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
    return contract ? savedReview(contract) : null;
  });
  const [working, setWorking] = useState(false);
  const [actionError, setActionError] = useState("");
  const [batchResults, setBatchResults] = useState({});
  const [batchErrors, setBatchErrors] = useState({});
  const [batchProgress, setBatchProgress] = useState(null);
  const reviewedBatch = useRef("");
  const common = inquiry?.common_contracts || [];
  const merchants = inquiry?.merchants || [];
  const allContracts = [...common, ...merchants.flatMap((merchant) => merchant.contracts || [])];
  const policyKey = JSON.stringify({ policy, holdPolicy });
  const batchKey = `${inquiry?.platform_id || ""}:${allContracts.map((contract) => contract.contract_id).join(",")}:${policyKey}`;
  const visibleAccounts = inquiry?.settlement_account ?? accounts;
  const next = () => onNext();

  /**
   * 담당자: 김수아
   * 날짜: 2026-12-02
   * 기능: 입점사 목록에 들어오면 조회된 모든 계약을 현재 정산 및 지급보류 정책과 자동 대조합니다.
   */
  useEffect(() => {
    if (!inquiry || !allContracts.length || reviewedBatch.current === batchKey) return undefined;
    reviewedBatch.current = batchKey;
    const controller = new AbortController();
    const reviewable = allContracts.filter(
      (contract) => !inquiry.local_demo && contract.contract_id,
    );
    setBatchResults({});
    setBatchErrors({});
    setBatchProgress({ done: 0, total: reviewable.length });
    if (!reviewable.length) return () => controller.abort();
    let done = 0;
    const reviewEach = async () => {
      for (const contract of reviewable) {
        if (controller.signal.aborted) break;
        try {
          const result = await readResponse(
            await apiFetch(
              `/api/v1/platform-registration/contracts/${contract.contract_id}/review`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ final_fields: policy, hold_policy: holdPolicy }),
                signal: controller.signal,
              },
            ),
          );
          if (!controller.signal.aborted)
            setBatchResults((previous) => ({ ...previous, [contract.contract_id]: result }));
        } catch (cause) {
          if (!controller.signal.aborted)
            setBatchErrors((previous) => ({ ...previous, [contract.contract_id]: cause.message }));
        } finally {
          if (!controller.signal.aborted)
            setBatchProgress({ done: ++done, total: reviewable.length });
        }
      }
    };
    reviewEach();
    return () => controller.abort();
  }, [batchKey, inquiry]);

  const select = (contract, selectedOwner) => {
    setActive(contract);
    setOwner(selectedOwner);
    setReview(batchResults[contract.contract_id] || savedReview(contract));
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
  const canEdit = !locked && !active?.localDemo && ["DRAFT", "REJECTED"].includes(active?.status);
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
      const result = await readResponse(
        await apiFetch(`/api/v1/platform-registration/contracts/${active.contract_id}/review`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ final_fields: policy, hold_policy: holdPolicy }),
        }),
      );
      setReview(result);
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
  const contractStatus = (contract) => {
    const result = batchResults[contract.contract_id] || savedReview(contract);
    if (result?.items?.length) {
      if (result.items.some((item) => item.status === "MISMATCH")) return "수정 필요";
      if (result.items.every((item) => item.status === "MATCH")) return "통과";
      return "확인 필요";
    }
    if (batchErrors[contract.contract_id]) return "대조 실패";
    if (batchProgress && batchProgress.done < batchProgress.total) return "대조 중";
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
              <div className="tabs" role="group" aria-label="계약 검토 보기">
                <button
                  type="button"
                  className={tab === "result" ? "active" : ""}
                  aria-pressed={tab === "result"}
                  onClick={() => setTab("result")}
                >
                  대조 결과
                </button>
                <button
                  type="button"
                  className={tab === "source" ? "active" : ""}
                  aria-pressed={tab === "source"}
                  onClick={() => setTab("source")}
                >
                  계약 원문
                </button>
              </div>
            </header>
            <div className="contract-review-body">
              {actionError && (
                <p className="note warn" role="alert">
                  {actionError}
                </p>
              )}
              {tab === "result" ? (
                <>
                  <div className="contract-review-toolbar">
                    <div>
                      <strong>계약 조건 대조 결과</strong>
                      <p className="muted">정산·지급 정책 기준 · 계약 조항 6개</p>
                    </div>
                  </div>
                  {active.localDemo && (
                    <p className="note">시연 계약은 원문을 열어볼 수 있습니다.</p>
                  )}
                  {!resultItems.length && <p className="note">저장된 대조 결과가 없습니다.</p>}
                  {!review?.policy_snapshot && resultItems.length > 0 && (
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
                입점사 <b>{merchants.length}곳</b>
              </span>
              <span>
                계약서 <b>{contractRows.length}건</b>
              </span>
              <span>
                정산계좌 <b>{visibleAccounts.length}건</b>
              </span>
            </div>
          </section>
          {busy && <p className="empty">입점사와 계약을 불러오는 중입니다.</p>}
          {batchProgress && batchProgress.total > 0 && (
            <p className="muted" role="status">
              계약서 AI 대조 {batchProgress.done}/{batchProgress.total}건 완료
            </p>
          )}
          {error && <p className="note warn">{error}</p>}
          <section className="panel contract-info-section contract-info-contracts">
            <div className="contract-info-heading">
              <h2>입점사 목록 · 계약서</h2>
              <p className="muted">
                입점사별 계약 상태를 확인하고 필요한 계약서를 상세 검토합니다.
              </p>
            </div>
            {inquiry && (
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
                    {contractRows.map(({ contract, owner, code }) => (
                      <tr key={contract.contract_id}>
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
            )}
          </section>
          <section className="panel contract-info-section contract-info-accounts">
            <div className="contract-info-heading">
              <h2>정산계좌</h2>
              <p className="muted">수취 주체별 등록된 정산계좌를 이 화면에서 바로 확인합니다.</p>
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
                  {visibleAccounts.map((account) => (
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
          </section>
          {!locked && (
            <div className="actions">
              <B onClick={onBack}>이전</B>
              <B primary onClick={next}>
                다음
              </B>
            </div>
          )}
        </div>
      )}
    </>
  );
}
