/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 공통 은행 메뉴에 원본 콘솔의 식별자와 표시 아이콘을 연결합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 은행 업무 메뉴를 공통 아웃라인 아이콘에 연결합니다.
 */
import { menus } from "./navigation.js";

const bankMenuDetails = {
  대시보드: ["dashboard", "grid"],
  "업종 템플릿": ["industry", "file"],
  "플랫폼 관리": ["platform", "building"],
  "입점사 관리": ["merchant", "users"],
  심사·승인: ["review", "check"],
  "정산 운영": ["settlement", "arrows"],
  "모의 자금관리": ["funds", "wallet"],
  리포트: ["reports", "chart"],
};

export const bankConsoleMenus = menus["은행 관리자"].map((label) => {
  const [id, icon] = bankMenuDetails[label];
  return [id, label, icon];
});
