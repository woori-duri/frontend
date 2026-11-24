import { roles } from "../../constants/navigation.js";
import Icon from "../ui/Icon.jsx";

function Header({ role, setMobileOpen, navigateRole }) {
  return (
    <header>
      <button className="mobile-menu" onClick={() => setMobileOpen(true)} aria-label="메뉴 열기">
        ☰
      </button>
      <div className="search">
        <Icon name="search" />
        <input aria-label="검색" placeholder="회차, 입점사, 지급 ID 검색" />
      </div>
      <div className="top-actions">
        <span className="updated">2025. 06. 18. 10:16 기준</span>
        <button className="icon-button" aria-label="알림">
          <Icon name="bell" />
          <i>2</i>
        </button>
        <div className="org">
          <span>
            {role === "은행 관리자"
              ? "우리가상은행"
              : role === "플랫폼 운영자"
                ? "우리배달"
                : "한강분식"}
          </span>
          <small>{role}</small>
        </div>
        <label className="role-switch">
          <span>역할 전환</span>
          <select value={role} onChange={(e) => navigateRole(e.target.value)}>
            {roles.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      </div>
    </header>
  );
}

export default Header;
