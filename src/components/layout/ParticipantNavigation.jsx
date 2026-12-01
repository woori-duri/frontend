/**
 * 담당자: 김다윤
 * 날짜: 2026-11-26
 * 기능: 플랫폼·입점자의 기존 메뉴와 역할 전환을 목업의 상단 탐색 디자인으로 표시합니다.
 */
import { menus, roles } from "../../constants/navigation.js";
import WonBrand from "./WonBrand.jsx";
export default function ParticipantNavigation({ role, page, navigate, navigateRole }) {
  return (
    <header className="won-bank-header">
      <div className="won-header-inner">
        <WonBrand onClick={() => navigate(menus[role][0])} />
        <div className="won-header-actions">
          <span className="won-environment">시연 환경</span>
          <span className="won-user">
            {role === "플랫폼 운영자" ? "우리배달" : "한강분식"}
            <small>{role}</small>
          </span>
          <select
            aria-label="사용자 역할"
            value={role}
            onChange={(e) => navigateRole(e.target.value)}
          >
            {roles.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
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
