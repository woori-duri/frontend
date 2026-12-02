/**
 * 담당자: 김수아
 * 날짜: 2026-12-02
 * 기능: 플랫폼 정책과 은행 DB 입점사·계약 및 지급보류 조건을 표시하고 환불 정책 누락을 안전하게 처리합니다.
 */
import { useEffect, useState } from "react";
import * as d from "../../../../utils/safeReactData.js";
import { policyKeys as keys, policyLabels as labels } from "../../../../constants/industries.js";
import { summary } from "../../../../utils/bankPolicy.js";
import { getReviewGroups } from "../../../../data/mockupPolicy.js";
import {
  Chip,
  B,
  F,
  Input,
  Head,
  Panel,
  Row,
  status,
} from "../../../../components/ui/BankControls.jsx";
import Rules from "../../../../components/settlement/PolicyRules.jsx";
import Steps from "./RegistrationSteps.jsx";
import BankContractReview from "./BankContractReview.jsx";
import { canDecideTemplate, canEditTemplate } from "../../../../utils/bankPermissions.js";
import RejectionDialog from "../templates/RejectionDialog.jsx";
import IndustryTemplateHeader from "../templates/IndustryTemplateHeader.jsx";
import { toApiDraft } from "../templates/AiDraftReview.jsx";
const { ind, industries } = d;
export default function PlatformDetails(state) {
  const [rejectOpen, setRejectOpen] = useState(false);
  const [holdError, setHoldError] = useState(false);
  const [sourceInquiry, setSourceInquiry] = useState(null);
  const [sourceInquiryBusy, setSourceInquiryBusy] = useState(false);
  const [sourceInquiryError, setSourceInquiryError] = useState("");
  const [sourceInquiryRefresh, setSourceInquiryRefresh] = useState(0);
  const [matchedSourcePlatform, setMatchedSourcePlatform] = useState(null);
  const [editingApproved, setEditingApproved] = useState(false);
  const [manageBusy, setManageBusy] = useState(false);
  const [manageError, setManageError] = useState("");
  const [manageNotice, setManageNotice] = useState("");
  const {
    db,
    edit,
    setEdit,
    step,
    setStep,
    filter,
    setErr,
    detailTab,
    setDetailTab,
    writer,
    user,
    go,
    open,
    base,
    p,
    pts,
    contracts,
    accounts,
    updatePolicy,
    compare,
    reviewContracts,
    savePlatform,
    decidePlatform,
    forkPlatform,
    contractRoute,
    onContractBack,
    setListSnapshot,
    openContract,
    q,
    setView,
    view,
    refreshPlatformTemplates,
  } = state;

  const frontendIndustryCode = {
    AIR: "AIR",
    PHM: "PHARMA",
    ACC: "ACCOMMODATION",
    PRF: "CULTURE",
    TRV: "TRAVEL",
    DLV: "DELIVERY",
  }[p.industry_code];
  const fallbackIndustry =
    industries.find((industry) => industry.industry_code === frontendIndustryCode) ||
    ind(p.industry_id);
  const i = {
      ...fallbackIndustry,
      industry_code: p.industry_code || fallbackIndustry.industry_code,
      industry_name: p.industry_name || fallbackIndustry.industry_name,
    },
    canManageApproved =
      user?.role === "APPROVER" && Boolean(edit.db_managed) && edit.status === "APPROVED",
    locked = !canEditTemplate(user, edit) && !(canManageApproved && editingApproved),
    h = edit.hold_policy,
    changedSections = keys.filter(
      (key) => JSON.stringify(edit.final_fields[key]) !== JSON.stringify(base[key]),
    ).length,
    feeReviewCount = getReviewGroups(
      edit.final_fields.refund_policy || { rules: [] },
      i.industry_id,
    )
      .flatMap((group) => group.rows)
      .filter((row) => row.rate == null).length;
  const versions = pts.filter((version) => version.platform_id === p.platform_id);
  const verificationVisible = contractRoute
    ? true
    : locked
      ? detailTab === "verification"
      : step === 4;
  useEffect(() => {
    if (contractRoute && detailTab !== "verification") setDetailTab("verification");
    if (contractRoute && step !== 4) setStep(4);
    if (contractRoute && view !== "contract-review") setView("contract-review");
  }, [contractRoute, detailTab, step, view]);

  /**
   * 담당자: 김수아
   * 날짜: 2026-12-02
   * 기능: 승인담당자가 승인된 플랫폼 정책을 DB에 수정 저장합니다.
   */
  async function saveApprovedPlatform() {
    if (!canManageApproved || !editingApproved || manageBusy) return;
    setManageBusy(true);
    setManageError("");
    setManageNotice("");
    try {
      const finalFields = toApiDraft(edit.final_fields, edit.api_draft);
      const overrides = Object.fromEntries(
        Object.keys(edit.override_fields || {}).map((key) => [key, finalFields[key]]),
      );
      const response = await fetch(
        `/api/v1/platform-registration/templates/${edit.platform_template_id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reviewer_id: user.user_id,
            override_fields: overrides,
            final_fields: finalFields,
            hold_policy: edit.hold_policy,
          }),
        },
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "플랫폼 템플릿 수정에 실패했습니다.");
      setEdit({
        ...edit,
        api_draft: { ...edit.api_draft, ...finalFields },
      });
      await refreshPlatformTemplates();
      setEditingApproved(false);
      setManageNotice("플랫폼 템플릿을 수정했습니다.");
    } catch (cause) {
      setManageError(cause.message || "플랫폼 템플릿 수정에 실패했습니다.");
    } finally {
      setManageBusy(false);
    }
  }

  /**
   * 담당자: 김수아
   * 날짜: 2026-12-02
   * 기능: 승인담당자가 승인된 플랫폼 템플릿을 DB에서 삭제하고 계약은 보존합니다.
   */
  async function deleteApprovedPlatform() {
    if (!canManageApproved || manageBusy) return;
    if (
      !window.confirm(
        "이 승인된 플랫폼 템플릿을 DB에서 삭제할까요? 연결된 계약 데이터는 보존하고 템플릿 연결만 해제합니다.",
      )
    )
      return;
    setManageBusy(true);
    setManageError("");
    try {
      const response = await fetch(
        `/api/v1/platform-registration/templates/${edit.platform_template_id}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reviewer_id: user.user_id }),
        },
      );
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.message || "플랫폼 템플릿 삭제에 실패했습니다.");
      }
      go("platform");
    } catch (cause) {
      setManageError(cause.message || "플랫폼 템플릿 삭제에 실패했습니다.");
    } finally {
      setManageBusy(false);
    }
  }

  /**
   * 담당자: 김수아
   * 날짜: 2026-12-02
   * 기능: 승인담당자 수정 시 변경된 정책과 업종 상속 차이를 편집 상태에 반영합니다.
   */
  function changeManagedPolicy(next) {
    const changed = keys.filter(
      (key) => JSON.stringify(next[key]) !== JSON.stringify(base[key]),
    );
    setEdit({
      ...edit,
      final_fields: next,
      override_fields: Object.fromEntries(changed.map((key) => [key, next[key]])),
    });
  }

  /**
   * 담당자: 김수아
   * 날짜: 2026-12-01
   * 기능: 은행 DB 조회에 없는 시연 플랫폼은 현재 저장된 입점사·계약으로 표시합니다.
   */
  useEffect(() => {
    if (!verificationVisible) return undefined;
    const controller = new AbortController();
    setSourceInquiryBusy(true);
    setSourceInquiryError("");
    setSourceInquiry(null);
    const lookup = async () => {
      let bankPlatformId = p.platform_id;
      if (!edit.db_managed && String(p.platform_code || "").startsWith("PL-MOCK-")) {
        const bankResponse = await fetch(`/api/v1/platform-registration/bank-platforms?${new URLSearchParams({ name: p.platform_name })}`, { signal: controller.signal });
        if (!bankResponse.ok) throw new Error("은행 플랫폼 조회에 실패했습니다.");
        const candidates = (await bankResponse.json()).filter((row) =>
          !row.platform_code.startsWith("PL-MOCK-") && row.platform_name === p.platform_name,
        );
        if (candidates.length !== 1) throw new Error("은행 플랫폼을 하나로 식별할 수 없습니다. 등록 단계에서 플랫폼을 다시 선택해 주세요.");
        bankPlatformId = candidates[0].platform_id;
      }
      const lookupUrl = `/api/v1/platform-registration/platforms/${encodeURIComponent(bankPlatformId)}/merchants`;
      const response = await fetch(
        lookupUrl,
        { signal: controller.signal },
      );
      const body = await response.text();
      let result;
      try {
        result = body ? JSON.parse(body) : null;
      } catch {
        throw new Error(`입점사 조회 응답을 읽을 수 없습니다 (${response.status}).`);
      }
      if (!response.ok) {
        const localMerchants = db.merchant.filter(
          (merchant) => merchant.platform_id === p.platform_id,
        );
        if (response.status === 404 && localMerchants.length) {
          const localContracts = db.platform_merchant_contract.filter(
            (contract) => contract.platform_id === p.platform_id,
          );
          setSourceInquiry({
            platform_id: p.platform_id,
            platform_name: p.platform_name,
            local_demo: true,
            settlement_account: accounts,
            common_contracts: localContracts.filter((contract) => contract.merchant_id == null),
            merchants: localMerchants.map((merchant) => ({
              ...merchant,
              contracts: localContracts.filter(
                (contract) => contract.merchant_id === merchant.merchant_id,
              ),
            })),
          });
          return;
        }
        throw new Error(
          result?.message || result?.detail || `입점사 조회 실패 (${response.status})`,
        );
      }
      setSourceInquiry(result);
    };
    lookup()
      .catch((cause) => {
        if (!controller.signal.aborted)
          setSourceInquiryError(cause.message || "입점사·계약 조회에 실패했습니다.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setSourceInquiryBusy(false);
      });
    return () => controller.abort();
  }, [
    verificationVisible,
    p.platform_id,
    p.platform_name,
    p.industry_code,
    db.merchant,
    db.platform_merchant_contract,
    accounts,
    i.industry_code,
    sourceInquiryRefresh,
  ]);
  /**
   * 담당자: 김수아
   * 날짜: 2026-11-26
   * 기능: 플랫폼 전용 지급보류 설정을 편집 중인 정책에 반영합니다.
   */
  const changeHold = (v) => {
    setHoldError(false);
    setEdit({ ...edit, hold_policy: { ...h, ...v } });
  };
  /**
   * 담당자: 김수아
   * 날짜: 2026-12-02
   * 기능: 지급보류 설정이 유효하지 않으면 정책 화면의 수정할 입력란으로 안내합니다.
   */
  const requestApproval = () => {
    if (
      h.enabled &&
      (!Number.isFinite(h.hold_rate) || h.hold_rate <= 0 || h.hold_rate > 100 || !h.reason?.trim())
    ) {
      setHoldError(true);
      setErr("");
      setStep(3);
      requestAnimationFrame(() => {
        const target = document.getElementById(
          h.hold_rate == null
            ? "platform-hold-enabled"
            : !Number.isFinite(h.hold_rate) || h.hold_rate <= 0 || h.hold_rate > 100
              ? "platform-hold-rate"
              : "platform-hold-reason",
        );
        target?.scrollIntoView({ behavior: "smooth", block: "center" });
        target?.focus({ preventScroll: true });
      });
      return;
    }
    setHoldError(false);
    savePlatform(true);
  };
  return (
    <>
      <Head
        title={p.platform_name + " 정산 템플릿 " + edit.version}
        desc={i.industry_name + " · 상속 원본 " + base.version}
        action={<B onClick={() => go("platform")}>목록으로</B>}
      />
      <div className="between">
        <Chip s={edit.status} />
        <span className="muted">플랫폼 상태: {status[p.status]}</span>
        {versions.length > 1 && (
          <F label="템플릿 버전">
            <select
              value={edit.platform_template_id}
              onChange={(event) =>
                open(
                  versions.find(
                    (version) => String(version.platform_template_id) === event.target.value,
                  ),
                  "platform",
                )
              }
            >
              {versions.map((version) => (
                <option key={version.platform_template_id} value={version.platform_template_id}>
                  {version.version} · {status[version.status]}
                </option>
              ))}
            </select>
          </F>
        )}
        {canManageApproved && (
          <div className="actions">
            {editingApproved ? (
              <>
                <B disabled={manageBusy} onClick={() => setEditingApproved(false)}>
                  수정 취소
                </B>
                <B primary disabled={manageBusy} onClick={saveApprovedPlatform}>
                  {manageBusy ? "저장 중…" : "수정 저장"}
                </B>
              </>
            ) : (
              <B onClick={() => setEditingApproved(true)}>수정하기</B>
            )}
            <B disabled={manageBusy || editingApproved} onClick={deleteApprovedPlatform}>
              삭제
            </B>
          </div>
        )}
      </div>
      {manageError && <p className="note warn" role="alert">{manageError}</p>}
      {manageNotice && <p className="note">{manageNotice}</p>}
      {edit.rejection_reason && <p className="note warn">{edit.rejection_reason}</p>}
      {contractRoute ? null : locked ? (
        <div className="tabs">
          {[
            ["policy", "정산 정책"],
            ["verification", "계약서·입점사 확인"],
            ["summary", "최종 정책 요약"],
          ].map(([k, l]) => (
            <button
              key={k}
              className={detailTab === k ? "active" : ""}
              onClick={() => setDetailTab(k)}
            >
              {l}
            </button>
          ))}
        </div>
      ) : (
        <Steps step={step} />
      )}
      {!contractRoute && (locked ? detailTab === "policy" : step === 3) && (
        <div className="industry-editor-page industry-template-editor platform-template-editor">
          <IndustryTemplateHeader
            go={go}
            backTarget="platform"
            sectionLabel="플랫폼 정산 템플릿"
            industryName={i.industry_name}
          >
            <Chip s={edit.status} />
            <B onClick={() => go("platform")}>플랫폼 목록</B>
          </IndustryTemplateHeader>
          <div className="industry-template-workspace">
            <section className="template-flow-bar">
              <div>
                <b className="template-flow-status">플랫폼 템플릿 · {edit.version}</b>
                <span className="industry-template-role">
                  {p.platform_name} · {i.industry_name} 업종 승인본 상속
                </span>
              </div>
              <span className="chip inherited">
                상속 {keys.length - changedSections}개 · 수정 {changedSections}개
              </span>
            </section>
            <div className="platform-template-summary">
              <section className="template-summary industry-template-summary">
                <div>
                  <div className="industry-template-summary-title">
                    <span className="industry-code">
                      업종 코드: {p.industry_code || i.industry_code}
                    </span>
                    <h1>{p.platform_name} 정산 템플릿</h1>
                    <Chip s={edit.status} />
                  </div>
                  <p>
                    {i.industry_name} 업종 템플릿의 정산 정책을 상속했습니다. 플랫폼 계약에 맞게
                    담당자가 수정할 수 있으며, 업종 승인본에는 영향을 주지 않습니다.
                  </p>
                </div>
                <div className="summary-meta">
                  <div>
                    <span>상속 업종 템플릿</span>
                    <strong>
                      {i.industry_name} · {base.version}
                    </strong>
                  </div>
                  <span className="summary-divider" aria-hidden="true" />
                  <div>
                    <span>통화 / 정산단위</span>
                    <strong>KRW (원단위 절사)</strong>
                  </div>
                </div>
              </section>
              <div className="platform-template-meta">
                <Row k="플랫폼" v={p.platform_name} />
                <Row
                  k="연결 입점사"
                  v={`${p.merchant_count ?? db.merchant.filter((m) => m.platform_id === p.platform_id).length}개사`}
                />
                <Row k="수수료 검토 필요" v={`${feeReviewCount}건`} />
              </div>
            </div>
            <div className="policy-main platform-template-main">
              <div className="note platform-template-inherit-note">
                <b>
                  {i.industry_name} {base.version} 승인 템플릿 상속
                </b>
                <span>
                  {" "}
                  업종 템플릿의 정산 항목과 환불 규칙을 그대로 가져왔습니다. 법령 근거 패널은
                  표시하지 않습니다.
                </span>
              </div>
              <section className="industry-policy-section">
                <div className="industry-policy-heading">
                  <h2>기본 정산 · 수수료 규칙</h2>
                  <p>업종 승인 템플릿의 값을 확인하고 플랫폼 계약 조건에 맞게 수정하세요.</p>
                </div>
                <Rules
                  p={edit.final_fields}
                  i={i}
                  onChange={canManageApproved && editingApproved ? changeManagedPolicy : updatePolicy}
                  base={base}
                  locked={locked}
                  templateLayout
                  aiGenerated={Boolean(base.api_managed)}
                />
              </section>
              <section className="pcard platform-hold-card">
                <div className="between">
                  <h3>지급보류 정책</h3>
                  <span className="chip inherited">플랫폼 전용</span>
                </div>
                <p className="platform-hold-description">
                  업종 템플릿에서 상속되지 않는 플랫폼별 지급보류 기준입니다.
                </p>
                {holdError && (
                  <p className="note warn" role="alert">
                    지급보류를 사용하려면 보류율을 0% 초과 100% 이하로 설정하고 설정 사유를
                    입력하세요. 사용하지 않으려면 체크를 해제하세요.
                  </p>
                )}
                <fieldset disabled={locked}>
                  <div className="section">
                    <label className="hold-policy-toggle">
                      <input
                        id="platform-hold-enabled"
                        type="checkbox"
                        checked={h.enabled}
                        onChange={(e) =>
                          changeHold({
                            enabled: e.target.checked,
                            hold_rate: e.target.checked ? h.hold_rate : 0,
                          })
                        }
                      />
                      <span>
                        {h.hold_rate == null
                          ? "조건부 지급보류 사용"
                          : "매 정산 회차 지급보류 사용"}
                      </span>
                    </label>
                  </div>
                  {h.enabled && h.hold_rate == null && (
                    <>
                      <Row k="설정 사유" v={(h.reasons || []).join(", ")} />
                      <Row k="해제 조건" v={h.release_condition || "—"} />
                      <Row k="통지 필요" v={h.notice_required ? "예" : "아니요"} />
                    </>
                  )}
                  {h.enabled && h.hold_rate != null && (
                    <>
                      <F label="지급보류율 (%)">
                        <Input
                          id="platform-hold-rate"
                          type="number"
                          min="0"
                          max="100"
                          value={h.hold_rate}
                          onChange={(v) => changeHold({ hold_rate: v })}
                        />
                      </F>
                      <F label="설정 사유">
                        <textarea
                          id="platform-hold-reason"
                          value={h.reason}
                          onChange={(e) => changeHold({ reason: e.target.value })}
                        />
                      </F>
                      <Row
                        k="100만원 지급 예정액 기준"
                        v={`보류 ${Math.round((1000000 * (Number(h.hold_rate) || 0)) / 100).toLocaleString()}원 / 지급 ${Math.round(1000000 * (1 - (Number(h.hold_rate) || 0) / 100)).toLocaleString()}원`}
                      />
                    </>
                  )}
                </fieldset>
              </section>
            </div>
          </div>
          {!locked && !canManageApproved && (
            <div className="actions">
              <B onClick={() => savePlatform(false)}>초안 저장</B>
              <B
                primary
                onClick={() => {
                  setStep(4);
                  setErr("");
                }}
              >
                계약서 대조 및 입점사 확인 →
              </B>
            </div>
          )}
        </div>
      )}
      {contractRoute ? (
        <BankContractReview
          inquiry={sourceInquiry}
          busy={sourceInquiryBusy}
          error={sourceInquiryError}
          refresh={() => setSourceInquiryRefresh((value) => value + 1)}
          policy={edit.final_fields}
          holdPolicy={edit.hold_policy}
          accounts={accounts}
          locked={locked}
          contractId={contractRoute[1]}
          ownerName={decodeURIComponent(contractRoute[2] || "")}
          openContract={openContract}
          setListSnapshot={setListSnapshot}
          stateQ={q}
          stateFilter={filter}
          onBack={onContractBack}
          onSave={() => savePlatform(false)}
          onNext={() => setStep(5)}
        />
      ) : (
        verificationVisible && (
          <BankContractReview
            inquiry={sourceInquiry}
            busy={sourceInquiryBusy}
            error={sourceInquiryError}
            refresh={() => setSourceInquiryRefresh((value) => value + 1)}
            policy={edit.final_fields}
            holdPolicy={edit.hold_policy}
            accounts={accounts}
            locked={locked}
            onSave={() => savePlatform(false)}
            onNext={() => setStep(5)}
            contractId={contractRoute?.[1]}
            ownerName={contractRoute?.[2] ? decodeURIComponent(contractRoute[2]) : ""}
            openContract={openContract}
            setListSnapshot={setListSnapshot}
            stateQ={q}
            stateFilter={filter}
            onBack={() => {
              if (contractRoute) onContractBack();
              else setStep(3);
            }}
          />
        )
      )}
      {!contractRoute && (locked ? detailTab === "summary" : step === 5) && (
        <Panel>
          <h2>{locked ? "최종 정책 요약" : "최종 승인 요청"}</h2>
          {keys.map((k, n) => (
            <Row key={k} k={labels[n]} v={summary(edit.final_fields, i, k)} />
          ))}
          <Row
            k="지급보류"
            v={
              h.enabled
                ? h.hold_rate == null
                  ? `조건부 · ${(h.reasons || []).join(", ")}`
                  : h.hold_rate + "% · " + h.reason
                : "미사용"
            }
          />
          <Row
            k="계약 검토"
            v={`${contracts.filter((c) => c.reviewed_at).length}/${contracts.length}건`}
          />
          <Row
            k="계좌 확인"
            v={`${accounts.filter((a) => a.is_verified).length}/${accounts.length}건`}
          />
          {!locked && !canManageApproved && (
            <div className="actions">
              <B onClick={() => setStep(4)}>이전</B>
              <B primary onClick={requestApproval}>
                {edit.status === "REJECTED" ? "재승인 요청" : "승인 요청"}
              </B>
            </div>
          )}
        </Panel>
      )}
      {canDecideTemplate(user, edit) && (
        <Panel>
          <div className="actions industry-review-actions">
            <B onClick={() => setRejectOpen(true)}>반려</B>
            <B primary onClick={() => decidePlatform(true)}>
              최종 승인
            </B>
          </div>
        </Panel>
      )}
      {rejectOpen && (
        <RejectionDialog
          onDismiss={() => setRejectOpen(false)}
          onSubmit={(reason) => {
            decidePlatform(false, reason);
            setRejectOpen(false);
          }}
        />
      )}
      {writer && edit.status === "APPROVED" && (
        <div className="actions">
          <B primary onClick={forkPlatform}>
            새 버전 초안
          </B>
        </div>
      )}
    </>
  );
}
