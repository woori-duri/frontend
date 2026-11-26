/**
 * 담당자: 김다윤
 * 날짜: 2026-11-26
 * 기능: 편집 중인 수수료와 지급기한으로 목업의 정산 예시를 계산해 표시합니다.
 */
import { useState } from "react";
import { F, Input } from "../../../../components/ui/BankControls.jsx";

export default function TemplatePreview({ policy, industry }) {
  const [amount, setAmount] = useState(1000000);
  const rate = Number(policy.fee_policy.rate);
  const valid =
    Number.isFinite(amount) && amount >= 0 && Number.isFinite(rate) && rate >= 0 && rate <= 100;
  const fee = valid ? Math.round((amount * rate) / 100) : null;
  const confirmationEvent =
    policy.confirm_rule.trigger_source === "PG" ? "PG 결제 승인" : industry.event;
  const dayBasis = policy.settlement_cycle.day_basis === "BUSINESS" ? "영업일" : "달력일";

  return (
    <section className="template-simulation" aria-label="정산 시뮬레이션">
      <div className="template-simulation-inner">
        <div className="simulation-amount">
          <div className="simulation-title">
            <span aria-hidden="true">₩</span>
            <strong>정산 시뮬레이션</strong>
          </div>
          <F label="결제 금액">
            <div className="simulation-input">
              <Input type="number" min="0" value={amount} onChange={setAmount} />
              <span>원 기준</span>
            </div>
          </F>
        </div>
        <div className="simulation-results">
          <div>
            <span>공제 수수료 ({rate || 0}%)</span>
            <strong>{fee == null ? "금액 확인 필요" : `-${fee.toLocaleString()}원`}</strong>
          </div>
          <div>
            <span>예상 지급액</span>
            <strong>
              {fee == null ? "금액 확인 필요" : `${(amount - fee).toLocaleString()}원`}
            </strong>
          </div>
          <div>
            <span>지급 일정</span>
            <strong>
              {confirmationEvent}+{policy.confirm_rule.days || 0}일 확정 후{" "}
              {policy.settlement_cycle.payout_days || 0}
              {dayBasis} 이내
            </strong>
          </div>
        </div>
      </div>
      <p className="simulation-disclaimer">
        시연용 단일 거래 예시이며 실제 정산·지급은 실행되지 않습니다.
      </p>
    </section>
  );
}
