/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 정보계 코드의 요청값은 유지하고 금융 리포트 표시값만 한국어로 변환합니다.
 */
const labels = {
  AIR: "항공",
  PHM: "의약품",
  ACC: "숙박",
  PRF: "문화·공연",
  TRV: "여행",
  DLV: "배달",
  CARD: "카드",
  EASY_PAY: "간편결제",
  APPROVED: "승인",
  CANCELED: "취소",
  SUCCEEDED: "지급 완료",
  FAILED: "실패",
  PENDING: "대기",
  SCHEDULED: "지급 예정",
  NORMAL: "정상",
  ANOMALY: "이상",
};

export function reportLabel(value) {
  return typeof value === "string" ? (labels[value] ?? value) : value;
}
