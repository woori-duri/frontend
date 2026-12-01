/**
 * 담당자: 김다윤
 * 날짜: 2026-11-26
 * 기능: 전체 역할에 목업의 우리은행 WON 기업정산 브랜드를 표시합니다.
 */
export default function WonBrand({ onClick }) {
  const content = (
    <>
      <span className="won-mark">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2.2" />
          <path
            d="M7.5 10.5L9.8 14.5L12 11L14.2 14.5L16.5 10.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="won-brand-copy">
        <strong>
          <b>우리은행</b> WON 기업정산
        </strong>
        <small>B2B 플랫폼 에스크로 · 정산 규칙 관리 시스템</small>
      </span>
    </>
  );
  return onClick ? (
    <button
      type="button"
      className="won-brand won-brand-button"
      aria-label="대시보드로 이동"
      onClick={onClick}
    >
      {content}
    </button>
  ) : (
    <div className="won-brand">{content}</div>
  );
}
