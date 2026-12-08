/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 업종 템플릿 공통 헤더에 브랜드, 탐색 경로, 주요 작업을 표시합니다.
 */

/**
 * 담당자: 김수아
 * 날짜: 2026-12-08
 * 기능: 공통 헤더에 브랜드와 탐색 경로를 표시하고 본문에서 사용할 이동 버튼을 제공합니다.
 */
import WonBrand from "../../../../components/layout/WonBrand.jsx";

export default function IndustryTemplateHeader({
  go,
  industryName,
  backTarget = "industry",
  sectionLabel = "업종별 표준 템플릿",
}) {
  return (
    <header className="industry-template-header">
      <div className="industry-template-header-inner">
        <div className="industry-template-header-identity">
          <WonBrand onClick={() => go("dashboard")} />
          <nav aria-label="현재 위치" className="industry-template-breadcrumb">
            <button type="button" onClick={() => go(backTarget)}>
              정산 템플릿 관리
            </button>
            <span aria-hidden="true">›</span>
            <span>{sectionLabel}</span>
            <span aria-hidden="true">›</span>
            <strong aria-current="page">{industryName}</strong>
          </nav>
        </div>
      </div>
    </header>
  );
}

export function IndustryTemplateBack({ go, onBack, backTarget = "industry" }) {
  return (
    <button
      type="button"
      className="industry-template-return"
      onClick={onBack || (() => go(backTarget))}
      aria-label="이전 화면으로 돌아가기"
    >
      <span aria-hidden="true">←</span> 뒤로
    </button>
  );
}

export function IndustryTemplateList({ go, backTarget = "industry" }) {
  return (
    <button type="button" className="industry-template-back btn" onClick={() => go(backTarget)}>
      목록으로
    </button>
  );
}
