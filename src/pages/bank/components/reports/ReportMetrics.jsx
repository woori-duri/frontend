/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 모든 리포트 탭의 요약을 같은 제목·구분선·수치·보조 설명 구조로 표시합니다.
 */
export default function ReportMetrics({ title, items, className = "" }) {
  return (
    <section className={`report-summary-section ${className}`.trim()}>
      {title && <h2 className="report-section-title">{title}</h2>}
      <dl className="report-summary-grid" style={{ "--summary-columns": items.length }}>
        {items.map(({ label, value, note, fullValue }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <b title={fullValue}>{value}</b>
              <small>{note || "\u00a0"}</small>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
