/**
 * 담당자: 김다윤
 * 날짜: 2026-11-26
 * 기능: 기존 은행 메뉴·역할 전환·로그아웃을 목업의 상단 탐색 디자인으로 표시합니다.
 */
import WonBrand from "./WonBrand.jsx";
import { B } from "../ui/BankControls.jsx";
import { bankConsoleMenus } from "../../constants/bankNavigation.js";
import { demoAccounts } from "../../data/demoAccounts.js";
export default function BankNavigation({ state, navigateRole }) {
  const { page, user, go, setUser, setPw, setErr } = state;
  const logout = () => {
    setUser(null);
    setPw("");
    setErr("");
  };
  return (
    <header className="won-bank-header">
      <div className="won-header-inner">
        <WonBrand onClick={() => go("dashboard")} />
        <div className="won-header-actions">
          <span className="won-environment">시연 환경</span>
          <select
            aria-label="사용자 역할"
            value="은행 관리자"
            onChange={(e) => navigateRole(e.target.value)}
          >
            <option>은행 관리자</option>
            <option>플랫폼 운영자</option>
            <option>입점자</option>
          </select>
          <select
            aria-label="은행 시연 담당자"
            value={user.role}
            onChange={(e) => {
              const next = demoAccounts.find((account) => account.role === e.target.value);
              if (next) {
                setUser(next);
                setErr("");
              }
            }}
          >
            <option value="TEMPLATE_MANAGER">작성 담당자</option>
            <option value="APPROVER">승인 담당자</option>
          </select>
          <span className="won-user">
            {user.name}
            <small>{user.role === "APPROVER" ? "승인 담당자" : "작성 담당자"}</small>
          </span>
          <B onClick={logout}>로그아웃</B>
        </div>
      </div>
      <nav className="won-bank-menu" aria-label="은행 업무 메뉴">
        {bankConsoleMenus.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={page === key ? "active" : ""}
            aria-current={page === key ? "page" : undefined}
            onClick={() => go(key)}
          >
            {label}
          </button>
        ))}
      </nav>
    </header>
  );
}
