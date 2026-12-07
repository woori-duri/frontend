/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 상태의 업무적 의미에 맞는 공통 배지 색상을 적용합니다.
 */
function Status({ children, tone }) {
  const label = String(children);
  const inferred =
    tone ||
    (/실패|오류|반려/.test(label)
      ? "red"
      : /보류|대기|보완|확인\s*필요|미승인/.test(label)
        ? "orange"
        : /완료|승인|정상|활성/.test(label)
          ? "green"
          : "blue");
  return <span className={`status status-${inferred}`}>{children}</span>;
}

export default Status;
