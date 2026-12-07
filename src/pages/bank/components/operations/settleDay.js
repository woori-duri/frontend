/**
 * 담당자: 최종관
 * 날짜: 2026-12-07
 * 기능: 날짜별 정산의 거래일(그날 거래분)을 "다음 날 정산 실행" 기준의 화면 문구(예: 12월 2일 정산 (12/1 거래분))로 바꿔 줍니다.
 */

/** "2026-12-01"에 n일을 더한 날짜 문자열(시간대 영향 없이 계산). */
export function addDays(date, n) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
/** "12월 1일" */
export const dayLabel = (date) =>
  date ? `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일` : "";
/** "12/1" */
export const shortDay = (date) =>
  date ? `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}` : "";
/** 거래일의 거래를 정산하는 날(다음 날). 거래일 12/1 → "12월 2일" */
export const runDay = (tradeDate) => (tradeDate ? dayLabel(addDays(tradeDate, 1)) : "");
/** 거래일 12/1 → "12월 2일 정산 (12/1 거래분)" */
export const settleLabel = (tradeDate) =>
  tradeDate ? `${runDay(tradeDate)} 정산 (${shortDay(tradeDate)} 거래분)` : "";
/** 기준 날짜 12/1 → "시작 준비 (12/1 이전 거래분)" */
export const prepLabel = (startDate) =>
  `시작 준비 (${shortDay(startDate)} 이전 거래분)`;

/** 아래쪽 화면 제목용. 아직 실행한 정산이 없으면 그렇다고 적습니다. */
export const viewLabel = (tradeDate) => (tradeDate ? settleLabel(tradeDate) : "실행 전");
