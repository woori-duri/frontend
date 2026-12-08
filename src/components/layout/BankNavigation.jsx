/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 심사에서 연 업종 상세의 공통 메뉴에 심사·승인 업무 맥락을 표시합니다.
 */
/**
 * 담당자: 김수아
 * 날짜: 2026-12-03
 * 기능: 은행 업무 메뉴 이동 시 새 화면을 맨 위에서 표시하고 계정·역할 탐색을 연결합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 은행 메뉴를 업무별로 그룹화하고 기존 권한 조건으로 화면 전환을 표시합니다.
 */
import ConsoleNavigation from "./ConsoleNavigation.jsx";
import { bankConsoleMenus } from "../../constants/bankNavigation.js";
import { bankRoleLabel } from "../../utils/bankPermissions.js";

const groups = [
  { name: "현황", items: bankConsoleMenus.filter(([key]) => key === "dashboard") },
  {
    name: "등록·심사",
    items: bankConsoleMenus.filter(([key]) =>
      ["industry", "platform", "merchant", "review"].includes(key),
    ),
  },
  {
    name: "정산·분석",
    items: bankConsoleMenus.filter(([key]) => ["settlement", "funds", "reports"].includes(key)),
  },
];

export default function BankNavigation({ state, navigateRole }) {
  const { page, user, go, logout, view, detailReturnPage } = state;
  const activePage =
    page === "industry" && view === "edit" && detailReturnPage === "review" ? "review" : page;
  return (
    <ConsoleNavigation
      groups={groups}
      label="은행 업무 메뉴"
      page={activePage}
      navigate={go}
      name={user.name}
      role={bankRoleLabel(user)}
      switchRoles={user.role === "SUPER_ADMIN" ? ["플랫폼 운영자", "입점자"] : []}
      navigateRole={navigateRole}
      onLogout={logout}
    />
  );
}
