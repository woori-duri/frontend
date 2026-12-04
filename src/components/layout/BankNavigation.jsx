/**
 * 담당자: 김수아
 * 날짜: 2026-12-03
 * 기능: 은행 업무 메뉴 이동 시 새 화면을 맨 위에서 표시하고 계정·역할 탐색을 연결합니다.
 */
import WonBrand from "./WonBrand.jsx";
import { B } from "../ui/BankControls.jsx";
import { bankConsoleMenus } from "../../constants/bankNavigation.js";
import { bankRoleLabel, canAccessBankPage } from "../../utils/bankPermissions.js";
export default function BankNavigation({ state, navigateRole }) {
  const { page, user, go, logout } = state;
  const navigate = (key) => {
    go(key);
    window.scrollTo(0, 0);
  };
  return (
    <header className="won-bank-header">
      <div className="won-header-inner">
        <WonBrand onClick={() => navigate("dashboard")} />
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
            <small>{bankRoleLabel(user)}</small>
          </span>
          <B onClick={logout}>로그아웃</B>
        </div>
      </div>
      <nav className="won-bank-menu" aria-label="은행 업무 메뉴">
        {bankConsoleMenus
          .filter(([key]) => canAccessBankPage(user, key))
          .map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={page === key ? "active" : ""}
              aria-current={page === key ? "page" : undefined}
              onClick={() => navigate(key)}
            >
              {label}
            </button>
          ))}
      </nav>
    </header>
  );
}
