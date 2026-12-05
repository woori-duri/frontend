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
import { menus, roles } from "../../constants/navigation.js";
import WonBrand from "./WonBrand.jsx";
export default function ParticipantNavigation({
  role,
  page,
  navigate,
  navigateRole,
  companyName,
  canSwitchRole,
  onLogout,
}) {
  return (
    <header className="won-bank-header">
      <div className="won-header-inner">
        <WonBrand onClick={() => navigate(menus[role][0])} />
        <div className="won-header-actions">
          <span className="won-user">
            {companyName}
            <small>{role}</small>
          </span>
          {canSwitchRole && (
            <select
              aria-label="사용자 역할"
              value={role}
              onChange={(e) => navigateRole(e.target.value)}
            >
              {roles.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          )}
          <button type="button" className="button button-ghost" onClick={onLogout}>
            로그아웃
          </button>
        </div>
      </div>
      <nav className="won-bank-menu" aria-label={`${role} 메뉴`}>
        {menus[role].map((menu) => (
          <button
            key={menu}
            type="button"
            className={page === menu ? "active" : ""}
            aria-current={page === menu ? "page" : undefined}
            onClick={() => navigate(menu)}
          >
            {menu}
          </button>
        ))}
      </nav>
    </header>
  );
}
