/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 수취 대상·수수료·거래 확정·환불·특화 항목과 상속 차이를 편집합니다.
 */
import { clone, uid } from "../../utils/safeReactData.js";
import { policyKeys as keys, policyLabels as labels } from "../../constants/industries.js";
import { summary } from "../../utils/bankPolicy.js";
import { B, F, Input, Sel } from "../ui/BankControls.jsx";
export default function Rules({ p, i, onChange, base, locked }) {
  function set(k, path, v) {
    let a = clone(p),
      o = a[k];
    for (const x of path.slice(0, -1)) o = o[x];
    o[path.at(-1)] = v;
    onChange(a);
  }
  const card = (k, children, wide = false) => {
    const diff = base && JSON.stringify(p[k]) !== JSON.stringify(base[k]);
    return (
      <section className={"pcard " + (wide ? "wide" : "") + (base ? "" : " ai-pending")}>
        <div className="pcard-head">
          <h3>{labels[keys.indexOf(k)]}</h3>
          <div className="pcard-badges">
            <span className="required-badge">필수</span>
            {base && (
              <span className={"chip " + (diff ? "wait" : "inherited")}>
                {diff ? "계약 수정" : "템플릿 상속"}
              </span>
            )}
            {!base && k === "refund_policy" && <span className="chip ai">근거 검토</span>}
          </div>
        </div>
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
        {children}
      </section>
    );
  };
  return (
    <fieldset disabled={locked}>
      <div className="policygrid">
        {card(
          "recipients",
          <div className="recipient-options">
            {p.recipients.candidates.map((x) => {
              const selected = p.recipients.selected.includes(x);
              return (
                <button
                  type="button"
                  className={"recipient-pill " + (selected ? "selected" : "")}
                  key={x}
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
          </div>,
        )}
        {card(
          "fee_policy",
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
          </div>,
        )}
        {card(
          "confirm_rule",
          <>
            <div className="confirm-options">
              <button
                type="button"
                className={
                  "confirm-card " + (p.confirm_rule.trigger_source === "PLATFORM" ? "selected" : "")
                }
                onClick={() =>
                  onChange({
                    ...p,
                    confirm_rule: {
                      ...p.confirm_rule,
                      trigger_source: "PLATFORM",
                      event: i.event_code,
                    },
                  })
                }
              >
                <span className="radio-dot" />
                <span>
                  <b>플랫폼 거래완료 시점</b>
                  <small>{i.event}</small>
                </span>
              </button>
              <button
                type="button"
                className={
                  "confirm-card " + (p.confirm_rule.trigger_source === "PG" ? "selected" : "")
                }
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
            </div>
            <F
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
            </F>
          </>,
        )}
        {card(
          "settlement_cycle",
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
          </div>,
        )}
        {card(
          "refund_policy",
          <>
            <table className="refundtbl">
              <thead>
                <tr>
                  <th>취소 조건</th>
                  <th>환불 처리 방식</th>
                </tr>
              </thead>
              <tbody>
                {p.refund_policy.rules.map((r, n) => (
                  <tr key={n}>
                    <td>
                      <Input
                        value={r.when}
                        onChange={(v) => set("refund_policy", ["rules", n, "when"], v)}
                      />
                    </td>
                    <td>
                      <Sel
                        value={r.result}
                        opts={[
                          ["FULL", "전액 환불"],
                          ["REVIEW", "개별 검토"],
                        ]}
                        onChange={(v) => set("refund_policy", ["rules", n, "result"], v)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="refund-deadline">
              <span>환불 기한</span>
              <div className="unit-input compact">
                <Input
                  type="number"
                  min="1"
                  value={p.refund_policy.deadline_business_days}
                  onChange={(v) => set("refund_policy", ["deadline_business_days"], v)}
                />
                <span>영업일 이내</span>
              </div>
            </div>
          </>,
          true,
        )}
        {card(
          "custom_fields",
          <>
            <div className="custom-list">
              {p.custom_fields.map((c, n) => (
                <div className="custom custom-row" key={c.key}>
                  <div className="custom-grid">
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
                        value={c.type}
                        opts={[
                          ["text", "텍스트"],
                          ["date_range", "날짜 범위"],
                          ["number", "숫자"],
                        ]}
                        onChange={(v) => {
                          let a = clone(p);
                          a.custom_fields[n].type = v;
                          a.custom_fields[n].default_value = v === "date_range" ? ["", ""] : "";
                          onChange(a);
                        }}
                      />
                    </F>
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
                      ) : (
                        <Input
                          type={c.type === "number" ? "number" : "text"}
                          value={c.default_value}
                          onChange={(v) => set("custom_fields", [n, "default_value"], v)}
                        />
                      )}
                    </F>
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
          </>,
          true,
        )}
      </div>
    </fieldset>
  );
}
