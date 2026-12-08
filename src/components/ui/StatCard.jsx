/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 공통 지표에 실제 확인 필요 건수의 시각적 강조를 지원합니다.
 */
import Icon from "./Icon.jsx";

/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 선택된 카드를 표시하는 active 값을 받을 수 있게 했습니다(넘기지 않으면 기존과 같음).
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 요약 카드를 지표명, 금액, 상태 설명 순으로 표시합니다.
 */
function StatCard({ label, value, note, tone = "blue", onClick, active = false, attention }) {
  const Element = onClick ? "button" : "div";
  return (
    <Element
      type={onClick ? "button" : undefined}
      className={`stat-card${active ? " active" : ""}`}
      onClick={onClick}
      data-work-attention={attention}
      aria-pressed={onClick ? active : undefined}
    >
      <span className="stat-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        <small data-tone={tone}>{note}</small>
      </span>
      {onClick && <Icon name="chevron" size={16} />}
    </Element>
  );
}

export default StatCard;
