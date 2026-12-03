/**
 * 담당자: 최윤하
 * 날짜: 2026-12-03
 * 기능: 은행 업무의 좌측 메뉴와 세션 헤더를 업무 화면에 연결합니다.
 */
import BankNavigation from "./BankNavigation.jsx";
import { B } from "../ui/BankControls.jsx";
import DetailDrawer from "../overlays/DetailDrawer.jsx";
import ActionModal from "../overlays/ActionModal.jsx";
import BankLogin from "../../pages/bank/BankLogin.jsx";
import BankRoutes from "../../app/routes/BankRoutes.jsx";
export default function BankConsole({ state, legacyState }) {
  const { user, msg, setMsg, err, modal, setModal } = state;
  const { navigateRole } = legacyState;
  if (!user)
    return (
      <div className="bank-console">
        <BankLogin {...state} />
      </div>
    );
  const industryEditor = state.page === "industry" && state.view === "edit";
  const sessionState = {
    ...state,
    logout: () => {
      legacyState.setDrawer(null);
      legacyState.closeModal();
      state.logout();
    },
  };
  const content = <BankRoutes state={sessionState} legacyState={legacyState} />;
  return (
    <div className="bank-console">
      <div
        className={industryEditor ? "shell industry-template-shell" : "shell bank-workspace-shell"}
      >
        {!industryEditor && <BankNavigation state={sessionState} navigateRole={navigateRole} />}
        <div className="workspace">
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
