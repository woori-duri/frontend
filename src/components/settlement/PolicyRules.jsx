/**
 * 담당자: 김수아
 * 날짜: 2026-12-03
 * 기능: 업종 특화항목을 선택해 펼치고 정산 정책을 편집합니다.
 */
import { useState } from "react";
import { clone, uid } from "../../utils/safeReactData.js";
import { policyKeys as keys, policyLabels as labels } from "../../constants/industries.js";
import { platformConfirmationLabel, summary, fixedPayoutLabel } from "../../utils/bankPolicy.js";
import { B, F, Input, Sel } from "../ui/BankControls.jsx";
import RefundReview from "./RefundReview.jsx";
export default function Rules({
  p,
  i,
  onChange,
  base,
  locked,
  templateLayout = false,
  aiGenerated = false,
  feeBasis,
  feeEdited = false,
  evidenceFor = () => [],
  onOpenLaw,
}) {
  const [newCustomLabel, setNewCustomLabel] = useState("");
  const [newCustomFormat, setNewCustomFormat] = useState("");
  const [expandedCustomKeys, setExpandedCustomKeys] = useState([]);
  const [newRecipient, setNewRecipient] = useState("");
  const [addingRecipient, setAddingRecipient] = useState(false);
  const detailedFieldFormats = templateLayout;
  const confirmation = p.confirm_rule;
  const customPlatformEvent = typeof confirmation.platform_event_name === "string";
  const feeGuidance = !aiGenerated
    ? "수수료율과 허용 범위는 업계 사례를 참고한 검토값입니다. 계약 조건을 확인하세요."
    : feeEdited
      ? "담당자가 수정한 수수료 값입니다. 계약과 적용 근거를 확인하세요."
      : feeBasis?.reason?.includes("공개 사례")
        ? "수수료 값에 공개 사례가 반영됐습니다. 법령 근거와 계약 조건을 함께 확인하세요."
        : feeBasis?.origin === "LAW_REQUIREMENT" && feeBasis?.law_ids?.length
          ? "법령 근거를 참고한 수수료 값입니다. 해당 조항의 적용 조건을 확인하세요."
          : feeBasis?.origin === "DISPUTE_STANDARD" && feeBasis?.law_ids?.length
            ? "소비자분쟁해결기준을 참고한 값입니다. 실제 계약 적용 여부를 확인하세요."
            : feeBasis?.origin === "AI_RECOMMENDATION"
              ? "수수료율과 허용 범위는 사례 기반 제안값입니다. 계약 조건을 확인하세요."
              : "수수료 값의 적용 근거와 계약 조건을 확인하세요.";
  /**
   * 담당자: 김수아
   * 날짜: 2026-11-26
   * 기능: 정책의 중첩 필드를 복사하여 편집하고 변경 상태를 상위 화면에 전달합니다.
   */
  function set(k, path, v) {
    let a = clone(p),
      o = a[k];
    for (const x of path.slice(0, -1)) o = o[x];
    o[path.at(-1)] = v;
    if (k === "settlement_cycle" && a.confirm_rule.trigger_source === "PLATFORM") {
      a.settlement_cycle.frequency = "AFTER_EVENT";
      a.settlement_cycle.payout_week_offset = "";
      a.settlement_cycle.payout_weekday = "";
      a.settlement_cycle.payout_day_of_month = "";
    }
    onChange(a);
  }
  /**
   * 담당자: 김수아
   * 날짜: 2026-11-26
   * 기능: 담당자가 입력한 업종 특화 항목을 템플릿 초안에 추가합니다.
   */
  function addCustomField() {
    const type =
      newCustomFormat === "text" || newCustomFormat === "date_range" ? newCustomFormat : "number";
    onChange({
      ...p,
      custom_fields: [
        ...p.custom_fields,
        {
          key: String(uid()),
          label: newCustomLabel.trim(),
          type,
          format: newCustomFormat,
          required: false,
          default_value: type === "date_range" ? ["", ""] : "",
        },
      ],
    });
    setNewCustomLabel("");
    setNewCustomFormat("");
  }
  /**
   * 담당자: 김수아
   * 날짜: 2026-12-01
   * 기능: 담당자가 입력한 수취 대상을 중복 없이 후보와 선택 목록에 추가합니다.
   */
  function addRecipient() {
    const label = newRecipient.trim();
    if (!label || p.recipients.candidates.includes(label)) return;
    onChange({
      ...p,
      recipients: {
        ...p.recipients,
        candidates: [...p.recipients.candidates, label],
        selected: [...p.recipients.selected, label],
      },
    });
    setNewRecipient("");
    setAddingRecipient(false);
  }
  /**
   * 담당자: 김수아
   * 날짜: 2026-12-01
   * 기능: 수취 대상 후보를 삭제하면서 선택 목록에서도 함께 제거합니다.
   */
  function deleteRecipient(label) {
    onChange({
      ...p,
      recipients: {
        ...p.recipients,
        candidates: p.recipients.candidates.filter((candidate) => candidate !== label),
        selected: p.recipients.selected.filter((selected) => selected !== label),
      },
    });
  }
  /**
   * 담당자: 김수아
   * 날짜: 2026-11-29
   * 기능: 거래 확정 기준의 업종 기본값 또는 직접 입력값을 정책에 반영합니다.
   */
  /**
   * 담당자: 김수아
   * 날짜: 2026-12-01
   * 기능: 플랫폼 거래완료 기준을 업종 기본 제안 또는 담당자 입력값으로 바꿉니다.
   */
  function changePlatformEvent(mode) {
    const { platform_event_name, ...rule } = confirmation;
    const next =
      mode === "custom"
        ? { ...rule, event: "CUSTOM", platform_event_name: platform_event_name ?? "" }
        : { ...rule, event: i.event_code };
    onChange({ ...p, confirm_rule: next });
  }
  /**
   * 담당자: 김수아
   * 날짜: 2026-12-01
   * 기능: 담당자가 확인한 지급 주기를 선택하고 서로 맞지 않는 날짜 값을 비웁니다.
   */
  function changeSettlementFrequency(value) {
    const next = clone(p);
    next.settlement_cycle.frequency = value;
    next.settlement_cycle.payout_week_offset = "";
    if (value !== "WEEKLY") next.settlement_cycle.payout_weekday = "";
    if (value !== "MONTHLY") next.settlement_cycle.payout_day_of_month = "";
    onChange(next);
  }
  /**
   * 담당자: 김수아
   * 날짜: 2026-12-01
   * 기능: 플랫폼 거래완료를 선택하면 그 시점 이후 지급일수 입력으로 전환합니다.
   */
  function selectConfirmationSource(source) {
    const next = clone(p);
    next.confirm_rule.trigger_source = source;
    next.confirm_rule.event =
      source === "PG" ? "PAYMENT_APPROVED" : customPlatformEvent ? "CUSTOM" : i.event_code;
    if (source === "PLATFORM") {
      next.settlement_cycle.frequency = "AFTER_EVENT";
      next.settlement_cycle.payout_week_offset = "";
      next.settlement_cycle.payout_weekday = "";
      next.settlement_cycle.payout_day_of_month = "";
      if (!next.settlement_cycle.day_basis) next.settlement_cycle.day_basis = "BUSINESS";
    }
    onChange(next);
  }
  const refundReference = (evidenceFor?.("refund_policy") || [])[0];

  const card = (k, children, wide = false, headerExtra = null) => {
    if (aiGenerated && evidenceFor)
      headerExtra = evidenceFor(k).map((law) => (
        <button
          key={law.law_id}
          type="button"
          className="policy-reference-link"
          onClick={() => onOpenLaw(law)}
        >
          [근거 {law.evidence_number || law.law_id}]
        </button>
      ));
    const diff = base && JSON.stringify(p[k]) !== JSON.stringify(base[k]);
    const reviewed = p.status === "APPROVED" || p.ui_fields?.reviewed?.[k];
    const templateTopCard =
      templateLayout &&
      ["recipients", "fee_policy", "confirm_rule", "settlement_cycle"].includes(k);
    const templateHeader = templateLayout && k !== "custom_fields";
    const title =
      templateLayout && k === "settlement_cycle"
        ? "정산 주기 · 지급기한"
        : k === "custom_fields" && templateLayout
          ? `${i.industry_name} 업종 특화 항목`
          : labels[keys.indexOf(k)];
    return (
      <section
        className={
          "pcard " +
          (wide ? "wide " : "") +
          (templateTopCard ? "industry-template-top-card " : "") +
          (base || k === "custom_fields" ? "" : reviewed ? "reviewed" : "ai-pending")
        }
      >
        {templateHeader ? (
          <div className="pcard-head industry-template-pcard-head">
            <div className="industry-template-pcard-title">
              <h3>{title}</h3>
              <span className="required-badge">필수</span>
            </div>
            <div className="industry-template-pcard-actions">
              {headerExtra}
              {!templateTopCard && (
                <span className={"review-badge " + (reviewed ? "reviewed" : "")} aria-live="polite">
                  {k === "refund_policy"
                    ? "참고 기준 · 적용 검토"
                    : reviewed
                      ? "✓ 검토 완료"
                      : "AI 기본값"}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="pcard-head">
            <h3>{title}</h3>
            <div className="pcard-badges">
              {k !== "custom_fields" && <span className="required-badge">필수</span>}
              {!base && k !== "custom_fields" && (
                <span className={"review-badge " + (reviewed ? "reviewed" : "")} aria-live="polite">
                  {k === "refund_policy"
                    ? "참고 기준 · 적용 검토"
                    : reviewed
                      ? "✓ 검토 완료"
                      : "AI 기본값"}
                </span>
              )}
              {base && (
                <span className={"chip " + (diff ? "wait" : "inherited")}>
                  {diff ? "계약 수정" : "템플릿 상속"}
                </span>
              )}
              {headerExtra}
            </div>
          </div>
        )}
        {base && (
          <div className="original">
            <b>승인본</b>
            {summary(base, i, k)}
            {diff && !locked && (
              <button className="linkbtn" onClick={() => onChange({ ...p, [k]: clone(base[k]) })}>
                기준값 복원
              </button>
            )}
          </div>
        )}
        {k === "refund_policy" ? (
          children
        ) : (
          <fieldset disabled={locked && !(aiGenerated && k === "recipients")}>{children}</fieldset>
        )}
      </section>
    );
  };
  return (
    <div className="policy-fields">
      <div className="policygrid">
        {card(
          "recipients",
          <>
            <div className="recipient-options">
              {p.recipients.candidates.map((x) => {
                const selected = p.recipients.selected.includes(x);
                return (
                  <div className="recipient-option" key={x}>
                    <button
                      type="button"
                      className={"recipient-pill " + (selected ? "selected" : "")}
                      aria-pressed={selected}
                      onClick={() =>
                        set(
                          "recipients",
                          ["selected"],
                          selected
                            ? p.recipients.selected.filter((y) => y !== x)
                            : [...p.recipients.selected, x],
                        )
                      }
                    >
                      <span className="recipient-check">{selected ? "✓" : ""}</span>
                      {x}
                    </button>
                    {templateLayout && !locked && (
                      <button
                        type="button"
                        className="recipient-delete"
                        aria-label={`${x} 수취 대상 삭제`}
                        title="수취 대상 삭제"
                        onClick={() => deleteRecipient(x)}
                      >
                        ×
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {templateLayout && !locked && !addingRecipient && (
              <button
                type="button"
                className="recipient-add-trigger"
                onClick={() => setAddingRecipient(true)}
              >
                <span aria-hidden="true">＋</span> 수취 대상 추가
              </button>
            )}
            {templateLayout && !locked && addingRecipient && (
              <div className="recipient-add-form">
                {/* 최종관 2026-12-06: 계약서 제1조의 입점사 표기와 맞도록 업종별 수취 대상 예시를 보여준다. */}
                <Input
                  value={newRecipient}
                  onChange={setNewRecipient}
                  placeholder={i?.industry_name === "항공" ? "예: 항공사" : "예: 의약품 공급사"}
                  // 최종관 2026-12-06: 입력만 하고 추가 버튼을 누르지 않아 정책에 빠지는 일이 없도록 칸을 벗어나면 바로 추가한다.
                  onBlur={() => newRecipient.trim() && addRecipient()}
                  aria-label="새 수취 대상명"
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addRecipient();
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn"
                  disabled={
                    !newRecipient.trim() || p.recipients.candidates.includes(newRecipient.trim())
                  }
                  onClick={addRecipient}
                >
                  ＋ 수취 대상 추가
                </button>
                <button
                  type="button"
                  className="recipient-add-cancel"
                  onClick={() => {
                    setAddingRecipient(false);
                    setNewRecipient("");
                  }}
                >
                  취소
                </button>
              </div>
            )}
            {templateLayout && (
              <div className="policy-card-footer">
                <span>계약서의 지급 주체를 확인해 선택하세요.</span>
              </div>
            )}
          </>,
        )}
        {card(
          "fee_policy",
          templateLayout ? (
            <div className="industry-template-fee-content">
              <div className="industry-template-fee-controls">
                <div className="industry-template-fee-control">
                  <span>기본</span>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    aria-label="기본 수수료율"
                    value={p.fee_policy.rate}
                    onChange={(v) => set("fee_policy", ["rate"], v)}
                  />
                  <b>%</b>
                </div>
                <div className="industry-template-fee-control">
                  <span>허용</span>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    aria-label="수수료 허용 최소"
                    value={p.fee_policy.min}
                    onChange={(v) => set("fee_policy", ["min"], v)}
                  />
                  <b>~</b>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    aria-label="수수료 허용 최대"
                    value={p.fee_policy.max}
                    onChange={(v) => set("fee_policy", ["max"], v)}
                  />
                  <b>%</b>
                </div>
              </div>
              <div className="policy-card-footer">
                <span>
                  {aiGenerated && !feeEdited && !feeBasis?.law_ids?.length
                    ? "수수료율과 허용 범위는 사례 기반으로 제안한 값입니다."
                    : feeGuidance}
                </span>
              </div>
            </div>
          ) : (
            <div className="fee-layout">
              <F label="기본 수수료율">
                <div className="unit-input">
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={p.fee_policy.rate}
                    onChange={(v) => set("fee_policy", ["rate"], v)}
                  />
                  <span>%</span>
                </div>
              </F>
              <F label="허용 범위">
                <div className="range-input">
                  <div className="unit-input">
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={p.fee_policy.min}
                      onChange={(v) => set("fee_policy", ["min"], v)}
                    />
                    <span>%</span>
                  </div>
                  <b>~</b>
                  <div className="unit-input">
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={p.fee_policy.max}
                      onChange={(v) => set("fee_policy", ["max"], v)}
                    />
                    <span>%</span>
                  </div>
                </div>
              </F>
            </div>
          ),
        )}
        {card(
          "confirm_rule",
          <>
            {aiGenerated && !p.confirm_rule.trigger_source && (
              <div className="refund-empty-state">
                <strong>정산 기준 시점 확인 필요</strong>
                <p>법령이나 계약에서 확인된 기준이 없습니다. 근거와 계약을 확인한 뒤 선택하세요.</p>
                <button
                  type="button"
                  className="btn"
                  onClick={() => selectConfirmationSource("PG")}
                >
                  PG 결제 승인
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => selectConfirmationSource("PLATFORM")}
                >
                  플랫폼 거래완료
                </button>
              </div>
            )}
            {(!aiGenerated || p.confirm_rule.trigger_source) && (
              <div className="confirm-options">
                <button
                  type="button"
                  className={
                    "confirm-card " + (p.confirm_rule.trigger_source === "PG" ? "selected" : "")
                  }
                  aria-pressed={p.confirm_rule.trigger_source === "PG"}
                  onClick={() => selectConfirmationSource("PG")}
                >
                  <span className="radio-dot" />
                  <span>
                    <b>PG 결제 승인 시점</b>
                    <small>결제 승인으로 고정</small>
                  </span>
                </button>
                <button
                  type="button"
                  className={
                    "confirm-card " +
                    (p.confirm_rule.trigger_source === "PLATFORM" ? "selected" : "")
                  }
                  aria-pressed={p.confirm_rule.trigger_source === "PLATFORM"}
                  onClick={() => selectConfirmationSource("PLATFORM")}
                >
                  <span className="radio-dot" />
                  <span>
                    <b>플랫폼 거래 완료 시점</b>
                    <small>{platformConfirmationLabel(confirmation, i)}</small>
                  </span>
                </button>
              </div>
            )}
            {confirmation.trigger_source === "PLATFORM" && (
              <>
                <F label="플랫폼 거래완료 기준">
                  <Sel
                    value={customPlatformEvent ? "custom" : "default"}
                    opts={[
                      ["default", i.event],
                      ["custom", "직접 입력"],
                    ]}
                    onChange={changePlatformEvent}
                  />
                </F>
                {customPlatformEvent && (
                  <F label="거래완료 기준명">
                    <Input
                      value={confirmation.platform_event_name}
                      onChange={(value) => set("confirm_rule", ["platform_event_name"], value)}
                      placeholder="플랫폼에서 거래가 완료되는 이벤트를 입력하세요"
                      required
                    />
                  </F>
                )}
              </>
            )}
            {templateLayout && (
              <div className="policy-card-footer">
                <span>실제 정산 원금이 확정되는 시점을 확인하세요.</span>
              </div>
            )}
          </>,
          false,
          templateLayout && evidenceFor("confirm_rule")[0] && (
            <button
              type="button"
              className="policy-reference-link"
              onClick={() => onOpenLaw(evidenceFor("confirm_rule")[0])}
            >
              [근거 {evidenceFor("confirm_rule")[0].evidence_number}]{" "}
              {evidenceFor("confirm_rule")[0].law_name}
            </button>
          ),
        )}
        {card(
          "settlement_cycle",
          templateLayout ? (
            <div className="industry-template-policy-content">
              <div className="industry-template-inline-controls settlement-inline-controls">
                {confirmation.trigger_source === "PLATFORM" ? (
                  <strong>플랫폼 거래완료 후</strong>
                ) : (
                  <Sel
                    value={p.settlement_cycle.frequency ?? ""}
                    opts={[
                      ["", "주기 선택"],
                      ["DAILY", "매일"],
                      ["WEEKLY", "주 1회"],
                      ["TWICE_MONTHLY", "월 2회"],
                      ["MONTHLY", "월 1회"],
                      ["AFTER_EVENT", "결제 승인 후"],
                      ["CONTRACTUAL", "계약에 따름"],
                    ]}
                    onChange={changeSettlementFrequency}
                  />
                )}
                {confirmation.trigger_source !== "PLATFORM" &&
                  p.settlement_cycle.frequency === "WEEKLY" && (
                    <Sel
                      value={p.settlement_cycle.payout_weekday ?? ""}
                      opts={[
                        ["", "요일 선택"],
                        ["MONDAY", "월요일"],
                        ["TUESDAY", "화요일"],
                        ["WEDNESDAY", "수요일"],
                        ["THURSDAY", "목요일"],
                        ["FRIDAY", "금요일"],
                        ["SATURDAY", "토요일"],
                        ["SUNDAY", "일요일"],
                      ]}
                      onChange={(v) => set("settlement_cycle", ["payout_weekday"], v)}
                    />
                  )}
                {confirmation.trigger_source !== "PLATFORM" &&
                  p.settlement_cycle.frequency === "MONTHLY" && (
                    <>
                      <Input
                        type="number"
                        min="1"
                        max="31"
                        aria-label="매월 지급일"
                        placeholder="일"
                        value={p.settlement_cycle.payout_day_of_month ?? ""}
                        onChange={(v) => set("settlement_cycle", ["payout_day_of_month"], v)}
                      />
                      <span>일</span>
                    </>
                  )}
                {confirmation.trigger_source !== "PLATFORM" &&
                fixedPayoutLabel(p.settlement_cycle) ? null : (
                  <>
                    {confirmation.trigger_source !== "PLATFORM" &&
                      p.settlement_cycle.frequency !== "AFTER_EVENT" && <span>기준일 이후</span>}
                    <Input
                      type="number"
                      min="0"
                      max="365"
                      aria-label="정산 지급기한"
                      value={p.settlement_cycle.payout_days}
                      onChange={(v) => set("settlement_cycle", ["payout_days"], v)}
                    />
                    <Sel
                      value={p.settlement_cycle.day_basis}
                      opts={[
                        ["BUSINESS", "영업일"],
                        ["CALENDAR", "달력일"],
                      ]}
                      onChange={(v) => set("settlement_cycle", ["day_basis"], v)}
                    />
                    <span>이내 지급</span>
                  </>
                )}
              </div>
              <div className="policy-card-footer">
                <span>계약서의 지급 주기·기한과 휴일 처리 기준을 확인하세요.</span>
              </div>
            </div>
          ) : (
            <div className="payout-inline">
              <span>거래 확정 후</span>
              <div className="unit-input compact">
                <Input
                  type="number"
                  min="0"
                  value={p.settlement_cycle.payout_days}
                  onChange={(v) => set("settlement_cycle", ["payout_days"], v)}
                />
                <span>일</span>
              </div>
              <Sel
                value={p.settlement_cycle.day_basis}
                opts={[
                  ["BUSINESS", "영업일"],
                  ["CALENDAR", "달력일"],
                ]}
                onChange={(v) => set("settlement_cycle", ["day_basis"], v)}
              />
              <b>이내 지급</b>
            </div>
          ),
          false,
          templateLayout && evidenceFor("settlement_cycle")[0] && (
            <button
              type="button"
              className="policy-reference-link"
              onClick={() => onOpenLaw(evidenceFor("settlement_cycle")[0])}
            >
              [근거 {evidenceFor("settlement_cycle")[0].evidence_number}]{" "}
              {evidenceFor("settlement_cycle")[0].law_name}
            </button>
          ),
        )}
        {card(
          "refund_policy",
          <RefundReview
            policy={p.refund_policy}
            industryId={i.industry_id}
            industryName={i.industry_name}
            templateLayout={templateLayout}
            aiGenerated={aiGenerated}
            platform={Boolean(base)}
            locked={locked}
            onChange={(value) => onChange({ ...p, refund_policy: value })}
          />,
          true,
          templateLayout && refundReference && (
            <button
              type="button"
              className="policy-reference-link"
              onClick={() => onOpenLaw(refundReference)}
            >
              [근거 {refundReference.evidence_number || refundReference.law_id}]{" "}
              {refundReference.law_name}
            </button>
          ),
        )}
        {card(
          "custom_fields",
          <>
            {detailedFieldFormats && (
              <p className="custom-intro">
                {base
                  ? "상속된 업종 특화 항목을 확인하고 플랫폼 계약에 필요한 세부 값만 수정하세요."
                  : "업종별 예외 판단에 필요한 항목만 표시합니다. 법령 근거와 적용 조건을 확인하고 세부 값을 입력하세요."}
              </p>
            )}
            {(aiGenerated || base) && p.custom_fields.length > 0 && (
              <div className="custom-selection-bar" role="group" aria-label="업종 특화항목 선택">
                {p.custom_fields.map((c) => (
                  <button
                    type="button"
                    className={
                      "custom-selection-tab" +
                      (expandedCustomKeys.includes(c.key) ? " is-selected" : "")
                    }
                    key={c.key}
                    aria-expanded={expandedCustomKeys.includes(c.key)}
                    onClick={() =>
                      setExpandedCustomKeys((current) =>
                        current.includes(c.key)
                          ? current.filter((key) => key !== c.key)
                          : [...current, c.key],
                      )
                    }
                  >
                    {c.label || "새 항목"}
                  </button>
                ))}
              </div>
            )}
            <div className="custom-list">
              {detailedFieldFormats && !p.custom_fields.length && (
                <div className="custom-empty">
                  {aiGenerated
                    ? "연결된 법령에서 별도 업종 특화 항목을 확인하지 못했습니다. 필요한 예외 조건은 담당자가 추가할 수 있습니다."
                    : "등록된 업종 특화 항목이 없습니다. 필요한 예외 조건은 담당자가 추가할 수 있습니다."}
                </div>
              )}
              {p.custom_fields.map(
                (c, n) =>
                  (!base || expandedCustomKeys.includes(c.key)) && (
                    <div className="custom-field-option" key={c.key}>
                      {detailedFieldFormats && !base && !aiGenerated && (
                        <button
                          type="button"
                          className={
                            "custom-field-trigger" +
                            (expandedCustomKeys.includes(c.key) ? " is-open" : "")
                          }
                          aria-expanded={expandedCustomKeys.includes(c.key)}
                          onClick={() =>
                            setExpandedCustomKeys((current) =>
                              current.includes(c.key)
                                ? current.filter((key) => key !== c.key)
                                : [...current, c.key],
                            )
                          }
                        >
                          <span>{c.label || "새 항목"}</span>
                          <span aria-hidden="true">
                            {expandedCustomKeys.includes(c.key) ? "−" : "+"}
                          </span>
                        </button>
                      )}
                      {(!detailedFieldFormats || expandedCustomKeys.includes(c.key)) && (
                        <div className="custom custom-row">
                          <div
                            className={
                              "custom-grid " +
                              (detailedFieldFormats && c.format === "" ? "format-empty" : "")
                            }
                          >
                            <F label="항목명">
                              <Input
                                value={c.label}
                                onChange={(v) => set("custom_fields", [n, "label"], v)}
                              />
                            </F>
                            <F label="필수 여부">
                              <Sel
                                value={String(c.required)}
                                opts={[
                                  ["true", "필수"],
                                  ["false", "선택"],
                                ]}
                                onChange={(v) =>
                                  set("custom_fields", [n, "required"], v === "true")
                                }
                              />
                            </F>
                            <F label="입력 형식">
                              <Sel
                                value={
                                  detailedFieldFormats
                                    ? (c.format ?? (c.type === "number" ? "amount" : c.type))
                                    : c.type
                                }
                                opts={
                                  detailedFieldFormats
                                    ? [
                                        ["", "형식 선택"],
                                        ["text", "텍스트"],
                                        ["date_range", "날짜 범위"],
                                        ["percent", "비율 (%)"],
                                        ["amount", "금액 (원)"],
                                      ]
                                    : [
                                        ["text", "텍스트"],
                                        ["date_range", "날짜 범위"],
                                        ["number", "숫자"],
                                      ]
                                }
                                onChange={(v) => {
                                  let a = clone(p);
                                  a.custom_fields[n].type = detailedFieldFormats
                                    ? v === "date_range" || v === "text"
                                      ? v
                                      : v === ""
                                        ? "text"
                                        : "number"
                                    : v;
                                  if (detailedFieldFormats) a.custom_fields[n].format = v;
                                  a.custom_fields[n].default_value =
                                    v === "date_range" ? ["", ""] : "";
                                  onChange(a);
                                }}
                              />
                            </F>
                            {detailedFieldFormats && c.format === "" ? null : (
                              <F label="세부 값">
                                {c.type === "date_range" ? (
                                  <div className="date-range">
                                    {[0, 1].map((j) => (
                                      <Input
                                        key={j}
                                        type="date"
                                        value={c.default_value[j]}
                                        onChange={(v) =>
                                          set("custom_fields", [n, "default_value", j], v)
                                        }
                                      />
                                    ))}
                                  </div>
                                ) : detailedFieldFormats &&
                                  (c.format === "percent" || c.format === "amount") ? (
                                  <div className="unit-input">
                                    <Input
                                      type="number"
                                      placeholder={c.format === "percent" ? "0" : "금액 입력"}
                                      value={c.default_value}
                                      onChange={(v) =>
                                        set("custom_fields", [n, "default_value"], v)
                                      }
                                    />
                                    <span>{c.format === "percent" ? "%" : "원"}</span>
                                  </div>
                                ) : (
                                  <Input
                                    type={c.type === "number" ? "number" : "text"}
                                    value={c.default_value}
                                    onChange={(v) => set("custom_fields", [n, "default_value"], v)}
                                  />
                                )}
                              </F>
                            )}
                            <button
                              type="button"
                              className="delete-item"
                              onClick={() => {
                                if (aiGenerated && !base) {
                                  setExpandedCustomKeys((current) =>
                                    current.filter((key) => key !== c.key),
                                  );
                                  return;
                                }
                                onChange({
                                  ...p,
                                  custom_fields: p.custom_fields.filter((_, j) => j !== n),
                                });
                              }}
                            >
                              삭제
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ),
              )}
            </div>
            {detailedFieldFormats ? (
              <div className="custom-add-form">
                <F label="신규 항목명">
                  <Input
                    value={newCustomLabel}
                    onChange={setNewCustomLabel}
                    // 최종관 2026-12-06: 업종별 특화 항목 예시를 항공·의약품에 맞게 보여준다.
                    placeholder={
                      i?.industry_name === "의약품"
                        ? "예: 냉장 보관 온도 이탈 여부"
                        : "예: 기상특보 발효 여부"
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && newCustomLabel.trim() && newCustomFormat) {
                        addCustomField();
                      }
                    }}
                  />
                </F>
                <F label="적용 형식">
                  <Sel
                    value={newCustomFormat}
                    opts={[
                      ["", "형식 선택"],
                      ["date_range", "날짜 범위 (시작일 ~ 종료일)"],
                      ["text", "텍스트 규칙"],
                      ["percent", "비율 (%)"],
                      ["amount", "금액 (원)"],
                    ]}
                    onChange={setNewCustomFormat}
                  />
                </F>
                <button
                  type="button"
                  className="btn custom-add-button"
                  disabled={!newCustomLabel.trim() || !newCustomFormat || locked}
                  onClick={addCustomField}
                >
                  ＋ 담당자 항목 추가
                </button>
              </div>
            ) : (
              <div className="spaced">
                <B
                  onClick={() =>
                    onChange({
                      ...p,
                      custom_fields: [
                        ...p.custom_fields,
                        {
                          key: String(uid()),
                          label: "",
                          type: "text",
                          required: false,
                          default_value: "",
                        },
                      ],
                    })
                  }
                >
                  ＋ 항목 추가
                </B>
              </div>
            )}
          </>,
          true,
        )}
      </div>
    </div>
  );
}
