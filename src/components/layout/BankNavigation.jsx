/**
 * 담당자: 최윤하
 * 날짜: 2026-12-03
 * 기능: 은행 업무 메뉴와 시연 계정 제어를 사이드바와 헤더에 표시합니다.
 */
import Icon from "../ui/Icon.jsx";
import WonBrand from "./WonBrand.jsx";
import { B } from "../ui/BankControls.jsx";
import { bankConsoleMenus } from "../../constants/bankNavigation.js";
import { bankRoleLabel, canAccessBankPage } from "../../utils/bankPermissions.js";
const menuIcons = {
  dashboard: "grid",
  industry: "file",
  platform: "grid",
  merchant: "users",
  review: "check",
  settlement: "arrows",
  funds: "wallet",
  reports: "chart",
};

export default function BankNavigation({ state, navigateRole }) {
  const { page, user, go, logout } = state;
  const roleLabel = bankRoleLabel(user);
  return (
    <>
      <aside className="won-bank-sidebar">
        <WonBrand onClick={() => go("dashboard")} />
        <nav className="won-bank-menu" aria-label="은행 업무 메뉴">
          {bankConsoleMenus
            .filter(([key]) => canAccessBankPage(user, key))
            .map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={page === key ? "active" : ""}
                aria-current={page === key ? "page" : undefined}
                onClick={() => go(key)}
              >
                <Icon name={menuIcons[key]} />
                {label}
              </button>
            ))}
        </nav>
      </aside>
      <header className="won-bank-header">
        <div className="won-header-inner">
          <div className="won-header-actions">
            <span className="won-environment">은행 관리자</span>
            <select
              aria-label="시연 화면 전환"
              value=""
              onChange={(event) => navigateRole(event.target.value)}
            >
              <option value="" disabled>
                시연 화면 전환
              </option>
              <option>플랫폼 운영자</option>
              <option>입점자</option>
            </select>
            <span className="won-user">
              {user.name}
              {user.name !== roleLabel && <small>{roleLabel}</small>}
            </span>
            <B onClick={logout}>로그아웃</B>
          </div>
        </div>
      </header>
    </>
  );
}
