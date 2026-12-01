/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 편집 중인 수수료와 지급기한으로 목업의 정산 예시를 계산해 표시합니다.
 */
import { useState } from "react";
import { confirmationEventLabel } from "../../../../utils/bankPolicy.js";
import { F, Input } from "../../../../components/ui/BankControls.jsx";

export default function TemplatePreview({ policy, industry }) {
  const [amount, setAmount] = useState(100000);
  const rate = Number(policy.fee_policy.rate);
  const valid =
    Number.isSafeInteger(amount) &&
    amount >= 0 &&
    policy.fee_policy.rate !== "" &&
    policy.fee_policy.rate != null &&
    Number.isFinite(rate) &&
    rate >= 0 &&
    rate <= 100;
  const fee = valid ? Math.floor((amount * rate) / 100) : null;
  const confirmationEvent = confirmationEventLabel(policy.confirm_rule, industry);
  const dayBasis = policy.settlement_cycle.day_basis === "BUSINESS" ? "영업일" : "달력일";
  const scheduleKnown = policy.confirm_rule.days !== "" && policy.confirm_rule.days != null
    && policy.settlement_cycle.payout_days !== "" && policy.settlement_cycle.payout_days != null
    && Boolean(policy.settlement_cycle.day_basis);

  return (
    <section className="template-simulation" aria-label="정산 시뮬레이션">
      <div className="template-simulation-inner">
        <div className="simulation-amount">
          <div className="simulation-title">
            <span aria-hidden="true">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="5" y="3" width="14" height="18" rx="2" />
                <path d="M9 7h6m-6 4h.01m3 0h.01m3 0h.01m-6 3h.01m3 0h.01m3 0v3m-6 0h.01m3 0h.01" />
              </svg>
            </span>
            <strong>정산 시뮬레이션</strong>
          </div>
          <F label="결제 금액">
            <div className="simulation-input">
              <Input type="number" min="0" step={10000} value={amount} onChange={setAmount} />
              <span>원 기준</span>
            </div>
          </F>
        </div>
        <div className="simulation-results">
          <div>
            <span>공제 수수료 ({rate || 0}%)</span>
            <strong>{fee == null ? "금액 확인 필요" : `-${fee.toLocaleString("ko-KR")}원`}</strong>
          </div>
          <div>
            <span>예상 지급액</span>
            <strong>
              {fee == null ? "금액 확인 필요" : `${(amount - fee).toLocaleString("ko-KR")}원`}
            </strong>
          </div>
          <div>
            <span>지급 일정</span>
            <strong>
              {scheduleKnown ? <>{confirmationEvent}+{policy.confirm_rule.days}일 확정 후{" "}
                {policy.settlement_cycle.payout_days}{dayBasis} 이내</> : "계약·법령 확인 필요"}
            </strong>
          </div>
        </div>
      </div>
      <p className="simulation-disclaimer sr-only">
        시연용 단일 거래 예시이며 실제 정산·지급은 실행되지 않습니다.
      </p>
    </section>
  );
}
