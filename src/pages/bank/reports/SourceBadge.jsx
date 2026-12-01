/**
 * 담당자: 최윤하
 * 날짜: 2026-12-01
 * 기능: 정보계 조회 및 저장 모델 예측을 포함한 리포트 데이터 출처를 표시합니다.
 */
const labels = {
  db: "DB 연동",
  model: "AI 모델 연동",
  mock: "MOCK",
  error: "연동 오류",
  empty: "데이터 없음",
  loading: "로딩 중",
  unsupported: "미지원",
};

export default function SourceBadge({ status = "mock" }) {
  return (
    <span
      className={`report-source-badge is-${status}`}
      aria-label={`데이터 출처: ${labels[status]}`}
    >
      {labels[status]}
    </span>
  );
}
