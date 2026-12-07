/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 역할별 업무 메뉴와 프로필 동작을 공통 헤더와 사이드바에 표시합니다.
 */
import { useEffect, useRef } from "react";
import Icon from "../ui/Icon.jsx";
import WonBrand from "./WonBrand.jsx";

export default function ConsoleNavigation({
  groups,
  label,
  page,
  navigate,
  name,
  role,
  switchRoles = [],
  navigateRole,
  onLogout,
}) {
  const profile = useRef(null);
  const profileTrigger = useRef(null);
  useEffect(() => {
    const closeOutside = (event) => {
      if (profile.current?.open && !profile.current.contains(event.target)) {
        profile.current.open = false;
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);
  const openPage = (key) => {
    navigate(key);
    window.scrollTo(0, 0);
  };
  const currentGroup = groups.find(({ items }) => items.some(([key]) => key === page));
  const currentPage = currentGroup?.items.find(([key]) => key === page)?.[1] ?? "대시보드";

  return (
    <>
      <aside className="won-sidebar" aria-label={label}>
        <div className="won-sidebar-brand">
          <WonBrand onClick={() => openPage(groups[0].items[0][0])} />
        </div>
        <nav className="won-bank-menu" aria-label={label}>
          {groups.map(({ name: groupName, items }) => (
            <div key={groupName} className="won-nav-group" role="group" aria-label={groupName}>
              <span className="won-nav-label">{groupName}</span>
              {items.map(([key, title, icon]) => (
                <button
                  key={key}
                  type="button"
                  aria-current={page === key ? "page" : undefined}
                  onClick={() => openPage(key)}
                >
                  <Icon name={icon} />
                  <span>{title}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <header className="won-bank-header">
        <div className="won-header-inner">
          <div className="won-header-path" aria-label="현재 화면">
            <span>{currentGroup?.name}</span>
            <Icon name="chevron" size={14} />
            <strong>{currentPage}</strong>
          </div>
          <details
            ref={profile}
            className="won-profile"
            onBlur={(event) => {
              if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
                profile.current.open = false;
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && profile.current.open) {
                profile.current.open = false;
                profileTrigger.current.focus();
              }
            }}
          >
            <summary ref={profileTrigger} className="won-profile-trigger">
              <span className="won-profile-avatar">
                <Icon name="user" />
              </span>
              <span className="won-user">
                <strong>{name || role}</strong>
                {name && <small>{role}</small>}
              </span>
              <Icon name="chevron-down" size={16} />
            </summary>
            <div className="won-profile-actions">
              {switchRoles.length > 0 && (
                <div className="won-profile-switch" role="group" aria-label="화면 전환">
                  <span>화면 전환</span>
                  {switchRoles.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        profile.current.open = false;
                        navigateRole(option);
                      }}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  profile.current.open = false;
                  onLogout();
                }}
              >
                <Icon name="logout" size={16} /> 로그아웃
              </button>
            </div>
          </details>
        </div>
      </header>
    </>
  );
}
