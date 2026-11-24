/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 공통 은행 메뉴에 원본 콘솔의 식별자와 표시 아이콘을 연결합니다.
 */
import { menus } from "./navigation.js";

const bankMenuDetails = {
  대시보드: ["dashboard", "◈"],
  "업종 템플릿": ["industry", "▤"],
  "플랫폼 관리": ["platform", "▦"],
  "입점사 관리": ["merchant", "▣"],
  심사·승인: ["review", "✓"],
  "정산 운영": ["settlement", "↻"],
  "모의 자금관리": ["funds", "₩"],
  리포트: ["reports", "▥"],
};

export const bankConsoleMenus = menus["은행 관리자"].map((label) => {
  const [id, icon] = bankMenuDetails[label];
  return [id, label, icon];
});
