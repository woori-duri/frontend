/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 정산 정책과 상속 정책을 편집하고 플랫폼 거래완료 기준을 설정합니다.
 */
import { useState } from "react";
import { clone, uid } from "../../utils/safeReactData.js";
import { policyKeys as keys, policyLabels as labels } from "../../constants/industries.js";
import { platformConfirmationLabel, summary } from "../../utils/bankPolicy.js";
import { B, F, Input, Sel } from "../ui/BankControls.jsx";
import RefundReview from "./RefundReview.jsx";
export default function Rules({
  p,
  i,
  onChange,
  base,
  locked,
  onOpenEvidence,
  templateLayout = false,
  aiGenerated = false,
}) {
  const [newCustomLabel, setNewCustomLabel] = useState("");
  const [newCustomFormat, setNewCustomFormat] = useState("");
  const detailedFieldFormats = templateLayout || i.industry_id === 3;
  const confirmation = p.confirm_rule;
  const customPlatformEvent = typeof confirmation.platform_event_name === "string";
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
   * 날짜: 2026-11-29
   * 기능: 거래 확정 기준의 업종 기본값 또는 직접 입력값을 정책에 반영합니다.
   */
  function changePlatformEvent(mode) {
    const { platform_event_name, ...rule } = confirmation;
    const next =
      mode === "custom"
        ? { ...rule, event: "CUSTOM", platform_event_name: platform_event_name ?? "" }
        : { ...rule, event: i.event_code };
    onChange({ ...p, confirm_rule: next });
  }

  const card = (k, children, wide = false, headerExtra = null) => {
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
              <span className={"review-badge " + (reviewed ? "reviewed" : "")} aria-live="polite">
                {k === "refund_policy"
                  ? "참고 기준 · 적용 검토"
                  : reviewed
                    ? "✓ 검토 완료"
                    : "AI 기본값"}
              </span>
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
        {k === "refund_policy" ? children : <fieldset disabled={locked && !(aiGenerated && k === "recipients")}>{children}</fieldset>}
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
                  <button
                    type="button"
                    className={"recipient-pill " + (selected ? "selected" : "")}
                    key={x}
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
                );
              })}
            </div>
            {templateLayout && (
              <div className="policy-card-footer">
                <span>{i.industry_name} 업종 AI 추천 후보 · 복수 지정 가능</span>
                <strong>{p.recipients.selected.length}개 대상 선택됨</strong>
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
                <span>입점 계약 기본 수수료율 및 협의 허용 구간</span>
                <strong>
                  {p.fee_policy.min}% ~ {p.fee_policy.max}% 이내
                </strong>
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
            <div className="confirm-options">
              <button
                type="button"
                className={
                  "confirm-card " + (p.confirm_rule.trigger_source === "PG" ? "selected" : "")
                }
                aria-pressed={p.confirm_rule.trigger_source === "PG"}
                onClick={() =>
                  onChange({
                    ...p,
                    confirm_rule: {
                      ...p.confirm_rule,
                      trigger_source: "PG",
                      event: "PAYMENT_APPROVED",
                    },
                  })
                }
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
                  "confirm-card " + (p.confirm_rule.trigger_source === "PLATFORM" ? "selected" : "")
                }
                aria-pressed={p.confirm_rule.trigger_source === "PLATFORM"}
                onClick={() =>
                  onChange({
                    ...p,
                    confirm_rule: {
                      ...p.confirm_rule,
                      trigger_source: "PLATFORM",
                      event: customPlatformEvent ? "CUSTOM" : i.event_code,
                    },
                  })
                }
              >
                <span className="radio-dot" />
                <span>
                  <b>플랫폼 거래완료 시점</b>
                  <small>{platformConfirmationLabel(confirmation, i)}</small>
                </span>
              </button>
            </div>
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
            {!aiGenerated && <F
              label={
                p.confirm_rule.trigger_source === "PG"
                  ? "결제 승인 후 경과일"
                  : "거래완료 전문 수신 후 경과일"
              }
            >
              <div className="unit-input compact">
                <Input
                  type="number"
                  min="0"
                  value={p.confirm_rule.days}
                  onChange={(v) => set("confirm_rule", ["days"], v)}
                />
                <span>일</span>
              </div>
            </F>}
          </>,
          false,
          templateLayout && onOpenEvidence && (
            <button
              type="button"
              className="policy-reference-link"
              onClick={() => onOpenEvidence(3)}
            >
              [근거 ③]
            </button>
          ),
        )}
        {card(
          "settlement_cycle",
          templateLayout ? (
            <div className="industry-template-policy-content">
              <div className="industry-template-inline-controls settlement-inline-controls">
                <span>거래</span>
                <span>확정 후</span>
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
              </div>
              <div className="policy-card-footer">
                <span>지급기한은 계약 및 적용 근거 확인 후 확정</span>
                <strong>
                  {p.settlement_cycle.day_basis === "BUSINESS" ? "영업일 기준" : "달력일 기준"} 이체
                </strong>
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
          templateLayout && onOpenEvidence && (
            <button
              type="button"
              className="policy-reference-link"
              onClick={() => onOpenEvidence(3)}
            >
              [근거 ③]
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
          templateLayout && onOpenEvidence && (
            <div className="refund-reference-links">
              <button type="button" onClick={() => onOpenEvidence(1)}>
                [근거 ①] {i.industry_id === 3 ? "소비자분쟁해결기준" : "업종별 기준"}
              </button>
              <button type="button" onClick={() => onOpenEvidence(2)}>
                [근거 ②] 전자상거래법
              </button>
            </div>
          ),
        )}
        {card(
          "custom_fields",
          <>
            {!base && detailedFieldFormats && (
              <p className="custom-intro">
                AI가 업종 표준 항목명만 제안합니다. 세부 값은 담당자가 입력하고, 불필요한 항목은
                삭제할 수 있습니다.
              </p>
            )}
            <div className="custom-list">
              {detailedFieldFormats && !p.custom_fields.length && (
                <div className="custom-empty">
                  등록된 업종 특화 항목이 없습니다. 아래 입력란에서 신규 항목을 추가해 주세요.
                </div>
              )}
              {p.custom_fields.map((c, n) => (
                <div className="custom custom-row" key={c.key}>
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
                        onChange={(v) => set("custom_fields", [n, "required"], v === "true")}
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
                          a.custom_fields[n].default_value = v === "date_range" ? ["", ""] : "";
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
                                onChange={(v) => set("custom_fields", [n, "default_value", j], v)}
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
                              onChange={(v) => set("custom_fields", [n, "default_value"], v)}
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
                      onClick={() =>
                        onChange({ ...p, custom_fields: p.custom_fields.filter((_, j) => j !== n) })
                      }
                    >
                      삭제
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {!base && detailedFieldFormats ? (
              <div className="custom-add-form">
                <F label="신규 항목명">
                  <Input
                    value={newCustomLabel}
                    onChange={setNewCustomLabel}
                    placeholder="예: 연박 정산 기준, 인원 추가 요금"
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
