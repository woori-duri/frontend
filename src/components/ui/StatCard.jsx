import Icon from "./Icon.jsx";

/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 선택된 카드를 표시하는 active 값을 받을 수 있게 했습니다(넘기지 않으면 기존과 같음).
 */
function StatCard({ label, value, note, tone = "blue", onClick, active = false }) {
  return (
    <button type="button" className={`stat-card${active ? " active" : ""}`} onClick={onClick} aria-pressed={active}>
      <span className={`stat-icon stat-${tone}`}>
        <Icon name={tone === "green" ? "check" : tone === "orange" ? "bell" : "chart"} />
      </span>
      <span className="stat-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{note}</small>
      </span>
      <Icon name="chevron" size={16} />
    </button>
  );
}

export default StatCard;
