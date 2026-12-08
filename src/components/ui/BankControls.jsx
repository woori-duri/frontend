/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 기존 상태 문구에 호출자가 지정한 업무 상태 배지 색상을 적용합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 은행 콘솔의 버튼·입력·상태·표시용 공통 UI를 제공합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 은행 화면의 공통 제목과 요약 카드에서 제목과 숫자에 우선순위를 둡니다.
 */
export const status = {
  DRAFT: "초안",
  IN_REVIEW: "검토 중",
  APPROVED: "승인",
  REJECTED: "반려",
  ACTIVE: "사용 중",
  SUSPENDED: "중지",
};
const Chip = ({ s, tone }) => (
  <span
    data-work-badge={tone}
    className={
      "chip " +
      (["ACTIVE", "APPROVED"].includes(s)
        ? "ok"
        : s === "IN_REVIEW"
          ? "wait"
          : s === "REJECTED"
            ? "no"
            : "")
    }
  >
    {status[s] || s}
  </span>
);
const B = ({ children, onClick, primary, disabled }) => (
  <button className={"btn " + (primary ? "primary" : "")} onClick={onClick} disabled={disabled}>
    {children}
  </button>
);
const F = ({ label, children }) => (
  <label className="field">
    {label}
    {children}
  </label>
);
const Input = ({ value, onChange, type = "text", ...props }) => (
  <input
    type={type}
    value={value ?? ""}
    onChange={(e) =>
      onChange(
        type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value,
      )
    }
    {...props}
  />
);
const Sel = ({ value, onChange, opts, ...props }) => (
  <select value={value} onChange={(e) => onChange(e.target.value)} {...props}>
    {opts.map(([v, l]) => (
      <option key={v} value={v}>
        {l}
      </option>
    ))}
  </select>
);
const Head = ({ title, desc, action }) => (
  <div className="head">
    <div>
      <h1>{title}</h1>
      <p>{desc}</p>
    </div>
    {action}
  </div>
);
const Panel = ({ children }) => <section className="panel">{children}</section>;
const Row = ({ k, v }) => (
  <div className="rule">
    <span>{k}</span>
    <strong>{v}</strong>
  </div>
);
const Metrics = ({ items, className = "" }) => (
  <div className={`metrics ${className}`}>
    {items.map(([k, v]) => (
      <div className="metric" key={k}>
        <div>
          <small>{k}</small>
          <b>{v}</b>
        </div>
      </div>
    ))}
  </div>
);

export { Chip, B, F, Input, Sel, Head, Panel, Row, Metrics };
