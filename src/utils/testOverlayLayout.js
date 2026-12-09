/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 테스트 안내창을 강조 영역과 겹치지 않는 위치에 배치하고 공간 부족 시 중앙 모달로 전환합니다.
 */
export function testOverlayLayout(area, cardHeight, viewportHeight) {
  const gap = 20;
  if (area && area.top >= cardHeight + gap + 16)
    return { top: area.top - gap - cardHeight, spotlight: true };
  if (area && area.top + area.height + gap + cardHeight <= viewportHeight - 16)
    return { top: area.top + area.height + gap, spotlight: true };
  return { top: Math.max(16, (viewportHeight - cardHeight) / 2), spotlight: false };
}
