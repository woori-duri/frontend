/** 담당자: 최윤하 / 날짜: 2026-12-07 / 기능: 제공된 우리두리 로고와 서비스명을 공통 탐색 헤더에 표시합니다. */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 로그인과 공통 탐색에서 첨부된 WOORIDURI 로고 이미지를 표시합니다.
 */
export default function WonBrand({ onClick }) {
  const content = (
    <>
      <img className="won-brand-logo" src="/branding/wooriduri-wordmark.png" alt="WOORIDURI" />
      <span className="won-brand-copy">
        <small>기업 결제·정산 플랫폼</small>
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
