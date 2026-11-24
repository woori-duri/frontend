import Icon from "./Icon.jsx";

function StatCard({ label, value, note, tone = "blue", onClick }) {
  return (
    <button className="stat-card" onClick={onClick}>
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
