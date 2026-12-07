/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 리포트 분석 영역의 조회 중 상태와 실패한 요청의 재시도를 표시합니다.
 */
export function ReportSkeleton({ label = "정보계 데이터를 조회하고 있습니다.", compact = false }) {
  return (
    <div className="report-skeleton" role="status">
      <span>{label}</span>
      <div
        className={compact ? "report-skeleton-line" : "report-skeleton-chart"}
        aria-hidden="true"
      />
    </div>
  );
}

export function ReportFailure({ children, onRetry }) {
  return (
    <div className="report-failure">
      <p role="alert">{children}</p>
      <button type="button" onClick={onRetry}>
        다시 시도
      </button>
    </div>
  );
}
