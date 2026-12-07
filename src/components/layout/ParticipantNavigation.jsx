/**
 * 담당자: 김다윤
 * 날짜: 2026-11-26
 * 기능: 플랫폼·입점자의 기존 메뉴와 역할 전환을 목업의 상단 탐색 디자인으로 표시합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 상단 바에 로그인한 회사 이름과 로그아웃을 표시하고, 시연 환경 표시를 빼며, 역할 전환은 전체 권한 계정에게만 보여 줍니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 플랫폼·입점자 업무 메뉴와 권한별 프로필 동작을 공통 탐색에 연결합니다.
 */
import { menus, roles } from "../../constants/navigation.js";
import ConsoleNavigation from "./ConsoleNavigation.jsx";

const icons = {
  대시보드: "grid",
  "내 정산 대시보드": "grid",
  거래·정산: "arrows",
  "정산 예정·내역": "arrows",
  "입점사 관리": "users",
  "정산 명세": "file",
  "정산 명세서": "file",
  "지급 계좌": "wallet",
  "문의·보완 요청": "message",
  문의·이의제기: "message",
};

export default function ParticipantNavigation({
  role,
  page,
  navigate,
  navigateRole,
  companyName,
  canSwitchRole,
  onLogout,
}) {
  const [dashboard, ...menuItems] = menus[role];
  const groups = [
    { name: "현황", items: [[dashboard, dashboard, icons[dashboard]]] },
    { name: "정산 업무", items: menuItems.map((menu) => [menu, menu, icons[menu]]) },
  ];

  return (
    <ConsoleNavigation
      groups={groups}
      label={`${role} 메뉴`}
      page={page}
      navigate={navigate}
      name={companyName}
      role={role}
      switchRoles={canSwitchRole ? roles.filter((option) => option !== role) : []}
      navigateRole={navigateRole}
      onLogout={onLogout}
    />
  );
}
