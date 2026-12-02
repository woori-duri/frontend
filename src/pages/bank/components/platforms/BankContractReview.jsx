/**
 * 담당자: 김수아
 * 날짜: 2026-12-02
 * 기능: 입점사 목록 진입 시 모든 계약을 자동 대조하고 계약별 결과와 오류를 표시합니다.
 */
import { useEffect, useRef, useState } from "react";
import { B, Chip, Head, Panel } from "../../../../components/ui/BankControls.jsx";

const fields = [
  ["recipients_text", "수취 대상"],
  ["fee_policy_text", "수수료 정책"],
  ["confirm_rule_text", "거래 확정 시점"],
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
  return (
    contract.source_text?.split("\n").find((line) => line.startsWith(`제${index + 1}조 `)) || ""
  );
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
  openContract,
  setListSnapshot,
  stateQ,
  stateFilter,
  onSave,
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
    Promise.all(
      reviewable.map(async (contract) => {
        try {
          const result = await readResponse(
            await fetch(`/api/v1/platform-registration/contracts/${contract.contract_id}/review`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ final_fields: policy, hold_policy: holdPolicy }),
              signal: controller.signal,
            }),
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
      }),
    );
    return () => controller.abort();
  }, [batchKey, inquiry]);

  const select = (contract, owner) =>
    openContract(
      {
        ...contract,
        comparison_result: batchResults[contract.contract_id] || contract.comparison_result,
      },
      owner,
    );
  const startEditing = () => {
    setDraft({
      source_text: active.source_text || "",
      ...Object.fromEntries(fields.map(([field], index) => [field, clauseText(active, index)])),
    });
  };
  const close = () => onBack();
  const canEdit = !locked && !active?.localDemo && ["DRAFT", "REJECTED"].includes(active?.status);
  const priority = { MISMATCH: 0, REVIEW: 1, MATCH: 2 };
  const resultItems = Array.isArray(review?.items)
    ? [...review.items].sort((a, b) => (priority[a.status] ?? 3) - (priority[b.status] ?? 3))
    : [];
  const runReviewFor = async (contract = active) => {
    if (!contract) return setActionError("먼저 검증할 계약을 선택하세요.");
    setWorking(true);
    setActionError("");
    try {
      const result = await readResponse(
        await fetch(`/api/v1/platform-registration/contracts/${contract.contract_id}/review`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ final_fields: policy, hold_policy: holdPolicy }),
        }),
      );
      setReview(result);
      setActive(contract);
      refresh();
    } catch (cause) {
      setActionError(cause.message);
    } finally {
      setWorking(false);
    }
  };
  const runReview = () => runReviewFor(active);
  const save = async () => {
    if (!canEdit || !draft || working) return;
    setWorking(true);
    setActionError("");
    try {
      const updated = await readResponse(
        await fetch(`/api/v1/platform-registration/contracts/${active.contract_id}`, {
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
  const contractList = (contracts, owner) =>
    contracts?.length
      ? contracts.map((contract) => (
          <section className="section" key={contract.contract_id}>
            <div className="between">
              <b>
                {contract.contract_version} · {contract.status}
              </b>
              <B onClick={() => select(contract, owner)}>원문·상세 보기</B>
            </div>
            <p>
              {batchResults[contract.contract_id]?.items || savedReview(contract)?.items
                ? (batchResults[contract.contract_id] || savedReview(contract)).items.some(
                    (item) => item.status === "MISMATCH",
                  )
                  ? "수정 필요"
                  : (batchResults[contract.contract_id] || savedReview(contract)).items.every(
                        (item) => item.status === "MATCH",
                      )
                    ? "통과"
                    : "담당자 확인 필요"
                : batchErrors[contract.contract_id]
                  ? "대조 실패"
                  : batchProgress && batchProgress.done < batchProgress.total
                    ? "AI 대조 중…"
                    : "AI 정책 대조 전"}{" "}
              ·{" "}
              {contract.fee_bps == null
                ? "수수료 미설정"
                : `수수료 ${(contract.fee_bps / 100).toFixed(2)}%`}
            </p>
            {batchErrors[contract.contract_id] && (
              <p className="note warn">{batchErrors[contract.contract_id]}</p>
            )}
            <details>
              <summary>계약서 원문 펼쳐보기</summary>
              <pre className="contract-review-source">
                {contract.source_text || "등록된 계약 원문이 없습니다."}
              </pre>
            </details>
            {!locked && !contract.localDemo && (
              <B
                primary
                disabled={working}
                onClick={() => {
                  setActive(contract);
                  setOwner(owner);
                  setReview(savedReview(contract));
                  setDraft(null);
                  setTab("result");
                  runReviewFor(contract);
                }}
              >
                {working && String(active?.contract_id) === String(contract.contract_id)
                  ? "AI 대조 중…"
                  : "이 계약 AI 대조"}
              </B>
            )}
            {(batchResults[contract.contract_id] || savedReview(contract))?.items
              ?.filter((item) => item.status !== "MATCH")
              .map((item) => (
                <p key={`${contract.contract_id}-${item.field}`}>
                  <Chip
                    s={
                      item.status === "MATCH"
                        ? "일치"
                        : item.status === "MISMATCH"
                          ? "불일치"
                          : "확인 필요"
                    }
                  />
                  {fields.find(([field]) => field === item.field)?.[1] || item.field}: {item.reason}
                  {item.suggestion ? ` · 제안: ${item.suggestion}` : ""}
                </p>
              ))}
          </section>
        ))
      : "계약 없음";
  return (
    <>
      {active && (
        <>
          <Head title="계약 검토" desc="정산 정책 기준으로 계약 조항을 확인합니다." />
          <main className="contract-review-page">
            <B onClick={onBack}>← 입점사 목록</B>
            <header className="contract-review-header">
              <div className="between">
                <h2 id="contract-review-title">{ownerName} 계약 검토</h2>
                <B onClick={close} disabled={working}>
                  닫기
                </B>
              </div>
              <p className="muted">
                {active.contract_version} · {active.status}
              </p>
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
                  <div className="between">
                    <p className="muted">3단계 정산 정책 기준 · 계약 조항 6개</p>
                    {!locked && !active.localDemo && (
                      <B primary onClick={runReview} disabled={working}>
                        {working ? "대조 중…" : "계약서 AI 대조"}
                      </B>
                    )}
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
                    <section className="section contract-result-row" key={item.field}>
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
                      <p>
                        <b>계약 조항</b> · {active[item.field] || "등록된 조항 없음"}
                      </p>
                      <p>
                        <b>적용 정책</b> · {policyValue(item.field, policy, holdPolicy)}
                      </p>
                      <p>{item.reason}</p>
                      {item.suggestion && <p className="muted">수정 제안 · {item.suggestion}</p>}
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
        <Panel>
          <div className="between">
            <h2>입점사 및 정산 계좌</h2>
            <B onClick={refresh}>다시 조회</B>
          </div>
          <p className="muted">
            {inquiry?.local_demo
              ? "현재 시연 데이터에 연결된 입점사와 공통·개별 계약을 표시합니다."
              : "은행 DB의 플랫폼에 연결된 입점사 전체와 공통·개별 계약 전체를 표시합니다."}
          </p>
          {busy && <p className="empty">입점사와 계약을 불러오는 중입니다.</p>}
          {batchProgress && batchProgress.total > 0 && (
            <p className="muted" role="status">
              계약서 AI 대조 {batchProgress.done}/{batchProgress.total}건 완료
            </p>
          )}
          {error && <p className="note warn">{error}</p>}
          {inquiry && (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>입점사</th>
                    <th>코드</th>
                    <th>상태</th>
                    <th>계약 전체</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>플랫폼 공통</td>
                    <td>—</td>
                    <td>—</td>
                    <td>{contractList(common, "플랫폼 공통")}</td>
                  </tr>
                  {merchants.map((merchant) => (
                    <tr key={merchant.merchant_id ?? merchant.merchant_external_id ?? merchant.merchant_code}>
                      <td>{merchant.merchant_name}</td>
                      <td>{merchant.merchant_code}</td>
                      <td>{merchant.status || merchant.merchant_status || "—"}</td>
                      <td>{contractList(merchant.contracts, merchant.merchant_name)}</td>
                    </tr>
                  ))}
                  {!merchants.length && (
                    <tr>
                      <td colSpan={4}>등록된 입점사가 없습니다.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          <h3>정산 계좌</h3>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>수취 주체</th>
                  <th>정산 계좌</th>
                  <th>확인 상태</th>
                </tr>
              </thead>
              <tbody>
                {!visibleAccounts.length && (
                  <tr>
                    <td colSpan={3}>연결된 정산계좌가 없습니다.</td>
                  </tr>
                )}
                {visibleAccounts.map((account) => (
                  <tr key={account.account_id ?? `${account.owner_type}-${account.merchant_id ?? "platform"}`}>
                    <td>{account.account_holder || account.owner_type}</td>
                    <td>{[account.bank_name, account.account_number].filter(Boolean).join(" ")}</td>
                    <td>
                      <Chip s={account.is_verified ? "확인 완료" : "미확인"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!locked && (
            <div className="actions">
              <B onClick={onBack}>이전: 정책 수정</B>
              <B onClick={onSave}>초안 저장</B>
              <B primary onClick={next}>
                최종 확인 →
              </B>
            </div>
          )}
        </Panel>
      )}
    </>
  );
}
