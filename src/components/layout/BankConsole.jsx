/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 원본 은행 콘솔의 사이드바·헤더·로그인과 메뉴별 화면을 조립합니다.
 */
import { bankConsoleMenus as menus } from "../../constants/bankNavigation.js";
import { B } from "../ui/BankControls.jsx";
import DetailDrawer from "../overlays/DetailDrawer.jsx";
import ActionModal from "../overlays/ActionModal.jsx";
import BankLogin from "../../pages/bank/BankLogin.jsx";
import BankRoutes from "../../app/routes/BankRoutes.jsx";
export default function BankConsole({ state, legacyState }) {
  const { page, user, go, setUser, setPw, setErr, msg, setMsg, err, modal, setModal } = state;
  const { navigateRole } = legacyState;
  if (!user)
    return (
      <div className="bank-console">
        <BankLogin {...state} />
      </div>
    );
  const content = <BankRoutes state={state} legacyState={legacyState} />;
  return (
    <div className="bank-console">
      <div className="shell">
        <aside className="nav">
          <div className="brand">
            <span className="mark">W</span>우리SAFE정산
          </div>
          <div className="subbrand">기업 정산 업무 콘솔</div>
          <div className="navlabel">은행 업무</div>
          {menus.map(([k, l, ic]) => (
            <button className={page === k ? "on" : ""} key={k} onClick={() => go(k)}>
              <span className="nav-icon">{ic}</span>
              {l}
            </button>
          ))}
          <div className="bottom">
            <span className="live" />
            로컬 시연 환경
            <button
              onClick={() => {
                setUser(null);
                setPw("");
                setErr("");
              }}
            >
              ↪ 로그아웃
            </button>
          </div>
        </aside>
        <div className="workspace">
          <header className="top">
            <span>은행 업무 / {menus.find((m) => m[0] === page)?.[1]}</span>
            <div className="profile">
              <select
                aria-label="사용자 역할"
                value="은행 관리자"
                onChange={(e) => navigateRole(e.target.value)}
              >
                <option>은행 관리자</option>
                <option>플랫폼 운영자</option>
                <option>입점자</option>
              </select>
              <span className="avatar">{user.name[0]}</span>
              <b>{user.name}</b>
              <span>{user.role}</span>
              <B
                onClick={() => {
                  setUser(null);
                  setPw("");
                  setErr("");
                }}
              >
                로그아웃
              </B>
            </div>
          </header>
          <main>
            {msg && (
              <div className="banner" onClick={() => setMsg("")}>
                {msg} <span style={{ float: "right" }}>×</span>
              </div>
            )}
            {content}
            {err && (
              <div className="error spaced" role="alert">
                {err}
              </div>
            )}
          </main>
        </div>
        {modal && (
          <div className="overlay">
            <div className="panel">
              <h2>{modal}</h2>
              <p className="spaced">아직 구현 중입니다.</p>
              <div className="actions">
                <B primary onClick={() => setModal("")}>
                  확인
                </B>
              </div>
            </div>
          </div>
        )}
      </div>
      {legacyState.drawer && (
        <DetailDrawer
          title={legacyState.drawer}
          data={legacyState.data}
          onClose={() => legacyState.setDrawer(null)}
        />
      )}
      {legacyState.modal && (
        <ActionModal
          title={legacyState.modal}
          reason={legacyState.reason}
          setReason={legacyState.setReason}
          onClose={legacyState.closeModal}
          onConfirm={legacyState.confirmModal}
        />
      )}
      {legacyState.toast && <div className="toast">{legacyState.toast}</div>}
    </div>
  );
}
