/**
 * 담당자: 최종관
 * 날짜: 2026-12-07
 * 기능: 정산 운영 화면 아래쪽(실시간 처리 로그·문제 유형별 현황·정산 현황)에서 볼 정산 날짜를 실제로 실행한 날짜 중에서만 고르게 하고, 실행한 날이 없으면 빈 칸으로 보여 줍니다.
 */
import { settleLabel } from "./settleDay.js";

export default function DayPicker({ value, days = [], onChange }) {
  // 실행한 날짜만 고를 수 있습니다. 아직 실행 전이면 칸 모양은 그대로 두고 비활성으로 보여 줍니다.
  const options = value && !days.includes(value) ? [...days, value].sort() : days;
  if (!options.length)
    return (
      <label className="day-picker">
        <span>조회 날짜</span>
        <select disabled value="">
          <option value="">아직 실행한 정산이 없습니다</option>
        </select>
      </label>
    );
  return (
    <label className="day-picker">
      <span>조회 날짜</span>
      <select value={value ?? ""} onChange={(e) => onChange?.(e.target.value)}>
        {options.map((date) => (
          <option key={date} value={date}>
            {settleLabel(date)}
          </option>
        ))}
      </select>
    </label>
  );
}
