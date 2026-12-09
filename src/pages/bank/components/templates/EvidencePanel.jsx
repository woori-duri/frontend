/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 업종별 근거와 공통 자료를 같은 순서의 카드와 상세 대화상자로 표시합니다.
 */
import { useImperativeHandle, useRef, useState } from "react";
import { B, Panel } from "../../../../components/ui/BankControls.jsx";

export default function EvidencePanel({ ref, references, laws, industry }) {
  const dialog = useRef(null);
  const [selected, setSelected] = useState(null);
  const linkedLaws = references.map((reference) =>
    laws.find((law) => law.law_id === reference.law_id),
  );
  const industryLaw = linkedLaws.find((law) => law?.category === industry.industry_code);
  const evidence = [
    {
      key: "industry-cancellation",
      law: industryLaw,
      title:
        industry.industry_id === 3
          ? "소비자분쟁해결기준 별표 2 · 숙박업 (76~77쪽)"
          : industryLaw?.law_name || `${industry.industry_name} 업종별 기준`,
      summary:
        industry.industry_id === 3
          ? "기후변화·천재지변 및 소비자 귀책사유에 따른 계약 해제 시 위약금 산정 기준"
          : industryLaw?.provision || "업종별 취소 및 환불 기준 확인",
      detail:
        industry.industry_id === 3
          ? "시즌과 취소 시점을 구분하는 시연용 검토 자료입니다. 수수료율은 미확정이며 공식 원문과 계약 조건을 확인한 뒤 플랫폼에서 검토합니다."
          : industryLaw?.source_text || "연결된 업종별 자료를 확인해 주세요.",
      linkedText: "적용 위치: 취소 · 환불 처리 테이블",
    },
    {
      key: "ecommerce-refund",
      law: laws.find((entry) => entry.law_id === 1),
      title: "전자상거래 등에서의 소비자보호에 관한 법률 제18조",
      summary: "청약철회 및 3영업일 이내 대금 환급",
      detail:
        "청약철회 및 환급 기한의 적용 조건과 기산점을 확인하기 위한 시연용 안내입니다. 공식 법령 원문이 아니며 화면의 기한을 일률적인 법정 기한으로 확정하지 않습니다.",
      linkedText: "적용 위치: 취소 · 환불 처리 (환불 기한)",
    },
    {
      key: "settlement-term-demo",
      law: null,
      title: "정산 약정 검토 자료 (시연)",
      summary: "결제대금예치업자 등의 정산주기 고지 및 약정 기한 내 지급 의무",
      detail:
        "거래 확정 이벤트와 정산 지급기한을 계약에 맞게 검토하기 위한 시연용 자료입니다. 공식 법령 원문이나 특정 지급기한을 보장하는 근거가 아닙니다.",
      linkedText: "적용 위치: 정산 기준 시점, 정산 주기 · 지급기한",
    },
  ];
  const items = evidence.map(({ key, title, summary, law, detail, linkedText }) => ({
    key,
    title,
    summary,
    selected: {
      ...law,
      law_name: title,
      provision: summary,
      version_label: law?.version_label || "시연 자료",
      source_text: detail,
      linkedText,
    },
  }));
  /**
   * 담당자: 김수아
   * 날짜: 2026-11-29
   * 기능: 근거 번호로 연결된 자료를 선택하고 상세 대화상자를 엽니다.
   */
  function open(number) {
    const item = items[number - 1];
    if (!item || dialog.current.open) return;
    setSelected(item.selected);
    dialog.current.showModal();
  }

  useImperativeHandle(ref, () => ({ open }));

  return (
    <>
      <Panel>
        <div className="between evidence-heading">
          <h2>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              aria-hidden="true"
            >
              <path
                d="M12 6.25V20m0-13.75C9.5 4.8 6 4.8 3 6.25V20c3-1.5 6.5-1.5 9 0m0-13.75c2.5-1.45 6-1.45 9 0V20c-3-1.5-6.5-1.5-9 0"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            법령 및 근거 자료
          </h2>
          <span className="chip inherited">검토 자료 {items.length} 건</span>
        </div>
        <div className="law-ai-note">
          <b>
            <span aria-hidden="true">★ </span>시연용 근거 자료 · 원문 확인 필요
          </b>
          <span>
            은행 담당자가 표준 템플릿 값을 검토 후 등록하며, 플랫폼 계약 조건에 따라 최종
            조정합니다.
          </span>
        </div>
        <div className="law-list">
          {items.map((item, index) => (
            <button
              className="evidence-button"
              type="button"
              key={item.key}
              onClick={() => open(index + 1)}
            >
              <span className="law-number">{index + 1}</span>
              <span>
                <b>{item.title}</b>
                <small>{item.summary}</small>
              </span>
              <span aria-hidden="true">›</span>
            </button>
          ))}
        </div>
      </Panel>
      <dialog
        ref={dialog}
        className="evidence-dialog"
        aria-labelledby="evidence-title"
        onClose={() => setSelected(null)}
      >
        <div className="between">
          <span className="eyebrow">법령 및 근거 자료</span>
          <button
            type="button"
            className="icon-close"
            aria-label="근거 자료 닫기"
            onClick={() => dialog.current.close()}
          >
            ×
          </button>
        </div>
        <h2 id="evidence-title">{selected?.law_name || "근거 자료"}</h2>
        <p className="muted">
          {selected?.provision} · {selected?.version_label}
        </p>
        {selected?.linkedText && <p className="muted">{selected.linkedText}</p>}
        <div className="evidence-source">
          {selected?.source_text || "원문 자료를 확인해 주세요."}
        </div>
        <div className="note">
          시연용으로 제공된 자료입니다. 실제 적용 전 공식 원문과 계약 조건을 확인해 주세요.
        </div>
        <div className="actions">
          {selected?.source_url && (
            <a href={selected.source_url} target="_blank" rel="noreferrer">
              원문 자료 열기
            </a>
          )}
          <B primary onClick={() => dialog.current.close()}>
            확인
          </B>
        </div>
      </dialog>
    </>
  );
}
