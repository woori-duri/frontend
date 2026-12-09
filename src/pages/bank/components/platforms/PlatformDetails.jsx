/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-09
 * 기능: 플랫폼 템플릿 상태를 구분하고 정책 설정 단계의 이전·다음 버튼을 같은 크기로 표시합니다.
 */
import { templateAttention } from "../../../../utils/bankAttention.js";
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 플랫폼 상세 상단에 목록 이동과 승인본 관리 버튼을 하나의 그룹으로 표시합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 플랫폼 정산 정책 상세의 제목과 관리 버튼을 묶고 상태 및 버전을 표시합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-06
 * 기능: 기존 화면의 API 요청에 공통 서버 주소와 인증 쿠키 전달 설정을 적용합니다.
 */
import { apiFetch } from "@/utils/api.js";
/**
 * 담당자: 김수아
 * 날짜: 2026-12-03
 * 기능: 플랫폼 정산 정책과 지급보류 사유를 검증하고 계약 및 지급보류 조건을 표시합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-07
 * 기능: 지급보류를 선택 사항으로 바꿔, 사용을 선택했을 때만 보류율과 사유를 반드시 입력하게 합니다.
 */
/** 담당자: 최윤하 / 날짜: 2026-12-07 / 기능: 플랫폼 정책 상세 전환에 공통 내부 탭을 사용합니다. */
import { useEffect, useRef, useState } from "react";
import Tabs from "../../../../components/ui/Tabs.jsx";
import * as d from "../../../../utils/safeReactData.js";
import { policyKeys as keys, policyLabels as labels } from "../../../../constants/industries.js";
import { summary, validate } from "../../../../utils/bankPolicy.js";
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
import BankContractReview, { resetFreshReviews } from "./BankContractReview.jsx";
import {
  canDecideTemplate,
  canEditTemplate,
  isApprover,
} from "../../../../utils/bankPermissions.js";
import RejectionDialog from "../templates/RejectionDialog.jsx";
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
      // 담당자: 최종관 / 날짜: 2026-12-05 / 기능: 승인본 관리 권한을 로그인 역할로 판단합니다.
      isApprover(user) && Boolean(edit.db_managed) && edit.status === "APPROVED",
    locked = !canEditTemplate(user, edit) && !(canManageApproved && editingApproved),
    h = edit.hold_policy,
    changedSections = keys.filter(
      (key) => JSON.stringify(edit.final_fields[key]) !== JSON.stringify(base[key]),
    ).length;
  const versions = pts.filter((version) => version.platform_id === p.platform_id);
  const holdRate = Number(h.hold_rate);
  const holdRateInvalid =
    h.hold_rate == null || !Number.isFinite(holdRate) || holdRate <= 0 || holdRate > 100;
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
      const response = await apiFetch(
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
      const response = await apiFetch(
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
    const changed = keys.filter((key) => JSON.stringify(next[key]) !== JSON.stringify(base[key]));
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
      // 최종관 2026-12-06: 은행 DB에 아직 없는 새 플랫폼은 입점사·계약이 없으므로 조회하지 않는다.
      if (p.new_platform) {
        setSourceInquiry({
          platform_id: p.platform_id,
          platform_name: p.platform_name,
          local_demo: true,
          new_platform: true,
          settlement_account: [],
          common_contracts: [],
          merchants: [],
        });
        return;
      }
      let bankPlatformId = p.platform_id;
      if (!edit.db_managed && String(p.platform_code || "").startsWith("PL-MOCK-")) {
        const bankResponse = await apiFetch(
          `/api/v1/platform-registration/bank-platforms?${new URLSearchParams({ name: p.platform_name })}`,
          { signal: controller.signal },
        );
        if (!bankResponse.ok) throw new Error("은행 플랫폼 조회에 실패했습니다.");
        const candidates = (await bankResponse.json()).filter(
          (row) =>
            !row.platform_code.startsWith("PL-MOCK-") && row.platform_name === p.platform_name,
        );
        if (candidates.length !== 1)
          throw new Error(
            "은행 플랫폼을 하나로 식별할 수 없습니다. 등록 단계에서 플랫폼을 다시 선택해 주세요.",
          );
        bankPlatformId = candidates[0].platform_id;
      }
      const lookupUrl = `/api/v1/platform-registration/platforms/${encodeURIComponent(bankPlatformId)}/merchants`;
      const response = await apiFetch(lookupUrl, { signal: controller.signal });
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
    p.new_platform,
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
   * 담당자: 최종관
   * 날짜: 2026-12-08
   * 기능: 지급보류를 "사용"·"미사용" 두 선택지로 고르게 해, 이미 켜진 버튼을 다시 눌러 모르는 사이에 꺼지는 일을 막고 다시 켜면 직전 보류율을 되살립니다.
   */
  const lastHoldRate = useRef(null);
  const chooseHold = (enabled) => {
    if (enabled === Boolean(h.enabled)) return;
    if (enabled) {
      const rate = Number(h.hold_rate) > 0 ? h.hold_rate : (lastHoldRate.current ?? h.hold_rate);
      changeHold({ enabled: true, hold_rate: rate });
    } else {
      if (Number(h.hold_rate) > 0) lastHoldRate.current = h.hold_rate;
      changeHold({ enabled: false, hold_rate: h.hold_rate == null ? h.hold_rate : 0 });
    }
  };
  /**
   * 담당자: 김수아
   * 날짜: 2026-12-03
   * 기능: 지급보류가 켜졌을 때 보류율과 사유를 확인하고 수정할 입력란으로 안내합니다.
   */
  // 최종관 2026-12-07: 지급보류는 선택 사항이다. 사용을 선택했을 때만 보류율과 사유를 반드시 입력하게 한다.
  const validateHoldPolicy = () => {
    if (h.enabled && (holdRateInvalid || !h.reason?.trim())) {
      setHoldError(true);
      setErr("");
      setStep(3);
      requestAnimationFrame(() => {
        const target = document.getElementById(
          h.hold_rate == null
            ? "platform-hold-enabled"
            : holdRateInvalid
              ? "platform-hold-rate"
              : "platform-hold-reason",
        );
        target?.scrollIntoView({ behavior: "smooth", block: "center" });
        target?.focus({ preventScroll: true });
      });
      return false;
    }
    setHoldError(false);
    return true;
  };
  /**
   * 담당자: 김수아
   * 날짜: 2026-12-03
   * 기능: 지급보류 설정이 유효한 경우에만 플랫폼 템플릿 승인 요청을 제출합니다.
   */
  const requestApproval = () => {
    if (!validateHoldPolicy()) return;
    savePlatform(true);
  };
  return (
    <>
      <button type="button" className="detail-back" onClick={state.returnFromDetail}>
        ← 이전 화면으로
      </button>
      <Head
        title={p.platform_name + " 정산 템플릿 " + edit.version}
        desc={
          i.industry_name +
          " · 상속 원본 " +
          (base?.version || edit.industry_version || "버전 미확인")
        }
        action={
          <div className="actions platform-detail-actions">
            <B onClick={() => go("platform")}>목록으로</B>
            {canManageApproved && (
              <>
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
                <button
                  type="button"
                  className="btn danger"
                  disabled={manageBusy || editingApproved}
                  onClick={deleteApprovedPlatform}
                >
                  삭제
                </button>
              </>
            )}
          </div>
        }
      />
      <div className="platform-detail-meta" data-work-attention={templateAttention(edit.status)}>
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
      </div>
      {manageError && (
        <p className="note warn" role="alert">
          {manageError}
        </p>
      )}
      {manageNotice && <p className="note">{manageNotice}</p>}
      {edit.rejection_reason && <p className="note warn">{edit.rejection_reason}</p>}
      {contractRoute ? null : locked ? (
        <Tabs
          items={[
            ["policy", "정산 정책"],
            ["verification", "계약서·입점사 확인"],
            ["summary", "최종 정책 요약"],
          ]}
          value={detailTab}
          onChange={setDetailTab}
          className="platform-detail-tabs"
          label="플랫폼 정책 상세"
          level="secondary"
        />
      ) : (
        <Steps step={step} />
      )}
      {!contractRoute && (locked ? detailTab === "policy" : step === 3) && (
        <div className="industry-editor-page industry-template-editor platform-template-editor">
          <div className="industry-template-workspace">
            <div className="platform-policy-intro">
              <div>
                <h2>정산·지급 정책 설정</h2>
                <p>
                  {p.platform_name} · {edit.version} · {i.industry_name}{" "}
                  {base?.version || edit.industry_version || "버전 미확인"} 승인본 상속
                </p>
              </div>
              <div className="platform-policy-progress" aria-label="정책 편집 상태">
                <span>
                  <b>{changedSections}</b>개 수정
                </span>
              </div>
            </div>
            <div className="policy-main platform-template-main">
              <section className="industry-policy-section">
                <div className="industry-policy-heading">
                  <h2>기본 정산 · 수수료 규칙</h2>
                  <p>업종 승인 템플릿의 값을 확인하고 플랫폼 계약 조건에 맞게 수정하세요.</p>
                </div>
                <Rules
                  p={edit.final_fields}
                  i={i}
                  onChange={
                    canManageApproved && editingApproved ? changeManagedPolicy : updatePolicy
                  }
                  base={base}
                  locked={locked}
                  templateLayout
                  aiGenerated={Boolean(base.api_managed)}
                />
              </section>
              <section className="pcard platform-hold-card">
                <h3>
                  지급보류 정책 <span className="optional-badge">선택</span>
                </h3>
                <p className="platform-hold-description">
                  필요할 때만 사용합니다. 사용을 선택하면 정산 회차마다 보류할 비율과 사유를 반드시
                  입력해야 합니다.
                </p>
                <fieldset disabled={locked}>
                  <div className="section platform-hold-toggle-row">
                    <div className="platform-hold-choices">
                      <button
                        id="platform-hold-enabled"
                        type="button"
                        className={"platform-hold-choice" + (h.enabled ? " selected" : "")}
                        aria-pressed={h.enabled}
                        onClick={() => chooseHold(true)}
                      >
                        <span className="radio-dot" aria-hidden="true" />
                        <span className="platform-hold-choice-copy">
                          <b>
                            {h.hold_rate == null
                              ? "조건부 지급보류 사용"
                              : "매 정산 회차 지급보류 사용"}
                          </b>
                          <small>
                            {h.hold_rate == null
                              ? "선택하면 정해진 조건에 따라 지급을 보류합니다."
                              : "선택하면 정산 회차마다 설정한 비율만큼 지급을 보류합니다."}
                          </small>
                        </span>
                        {h.enabled && (
                          <span className="platform-hold-choice-state" aria-hidden="true">
                            선택됨
                          </span>
                        )}
                      </button>
                      <button
                        id="platform-hold-disabled"
                        type="button"
                        className={"platform-hold-choice" + (!h.enabled ? " selected" : "")}
                        aria-pressed={!h.enabled}
                        onClick={() => chooseHold(false)}
                      >
                        <span className="radio-dot" aria-hidden="true" />
                        <span className="platform-hold-choice-copy">
                          <b>지급보류 미사용</b>
                          <small>정산금을 보류 없이 지급일에 모두 지급합니다.</small>
                        </span>
                        {!h.enabled && (
                          <span className="platform-hold-choice-state" aria-hidden="true">
                            선택됨
                          </span>
                        )}
                      </button>
                    </div>
                    {holdError && h.enabled && h.hold_rate == null && (
                      <p className="platform-hold-field-error" role="alert">
                        지급보류율을 설정해 주세요.
                      </p>
                    )}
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
                          aria-invalid={holdError && holdRateInvalid}
                          aria-describedby={
                            holdError && holdRateInvalid ? "platform-hold-rate-error" : undefined
                          }
                          // 최종관 2026-12-06: 입점사 계약서 제6조(회차마다 10 % 보류)에 맞춘 예시를 보여준다.
                          placeholder="예: 10"
                          value={h.hold_rate}
                          onChange={(v) => changeHold({ hold_rate: v })}
                        />
                        {holdError && holdRateInvalid && (
                          <span
                            className="platform-hold-field-error"
                            id="platform-hold-rate-error"
                            role="alert"
                          >
                            0 % 초과 100 % 이하로 입력해 주세요.
                          </span>
                        )}
                      </F>
                      <F label="설정 사유">
                        <textarea
                          id="platform-hold-reason"
                          required={h.enabled}
                          aria-invalid={holdError && !h.reason?.trim()}
                          aria-describedby={
                            holdError && !h.reason?.trim()
                              ? "platform-hold-reason-error"
                              : undefined
                          }
                          placeholder={
                            i.industry_name === "의약품"
                              ? "예: 의약품 결제 취소·차지백 위험 대비, 위험 해소 시 해제"
                              : "예: 항공권 결제 취소·차지백 위험 대비, 위험 해소 시 해제"
                          }
                          value={h.reason}
                          onChange={(e) => changeHold({ reason: e.target.value })}
                        />
                        {holdError && !h.reason?.trim() && (
                          <span
                            className="platform-hold-field-error"
                            id="platform-hold-reason-error"
                            role="alert"
                          >
                            설정 사유를 입력해 주세요.
                          </span>
                        )}
                      </F>
                    </>
                  )}
                </fieldset>
              </section>
            </div>
          </div>
          {!locked && !canManageApproved && (
            <div className="actions platform-step-actions">
              {!edit.db_managed && edit.status === "DRAFT" && (
                <B onClick={state.returnToPlatformConfirmation}>이전</B>
              )}
              <B
                primary
                onClick={() => {
                  if (!validateHoldPolicy()) return;
                  // 최종관 2026-12-06: 승인 요청 때만 하던 정책 검사를 4단계로 넘어가기 전에도 해서, 빈 칸이 있는 채로 AI 대조를 하지 않게 한다.
                  const policyError = validate(edit.final_fields, { platform: true });
                  if (policyError) return setErr(policyError);
                  // 최종관 2026-12-08: 4단계에 새로 들어올 때마다 AI 대조를 다시 실행해야 "통과"가 보이게 한다.
                  resetFreshReviews();
                  setStep(4);
                  setErr("");
                }}
              >
                다음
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
          setListSnapshot={setListSnapshot}
          stateQ={q}
          stateFilter={filter}
          onBack={onContractBack}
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
            onNext={() => setStep(5)}
            contractId={contractRoute?.[1]}
            ownerName={contractRoute?.[2] ? decodeURIComponent(contractRoute[2]) : ""}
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
            v={`${contracts.filter((c) => c.reviewed_at).length}/${contracts.length} 건`}
          />
          <Row
            k="계좌 확인"
            v={`${accounts.filter((a) => a.is_verified).length}/${accounts.length} 건`}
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
