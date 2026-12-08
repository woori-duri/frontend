/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 등록된 업종 템플릿 상세와 은행 업무 화면에서 공통 탐색 셸을 사용합니다.
 */
/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 기존 은행 업무 상태와 페이지를 유지하며 목업의 상단 탐색 레이아웃을 조립합니다.
 */
/**
 * 담당자: 김수아
 * 날짜: 2026-12-08
 * 기능: 공통 탐색을 사용하는 은행 업무 화면에 전용 레이아웃 스타일 범위를 지정합니다.
 */
import BankNavigation from "./BankNavigation.jsx";
import { B } from "../ui/BankControls.jsx";
import DetailDrawer from "../overlays/DetailDrawer.jsx";
import ActionModal from "../overlays/ActionModal.jsx";
import BankLogin from "../../pages/bank/BankLogin.jsx";
import BankRoutes from "../../app/routes/BankRoutes.jsx";
/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 로그인 상태를 서버에서 확인하는 동안에는 로그인 화면을 잠깐 띄우지 않고 기다립니다.
 */
export default function BankConsole({ state, legacyState }) {
  const { user, authChecking, msg, setMsg, err, modal, setModal } = state;
  const { navigateRole } = legacyState;
  if (!user && authChecking) return <div className="bank-console" aria-busy="true" />;
  if (!user)
    return (
      <div className="bank-console">
        <BankLogin {...state} />
      </div>
    );
  const standaloneDraft = state.page === "industry" && state.view === "edit" && !state.edit;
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
        className={standaloneDraft ? "shell industry-template-shell" : "shell bank-workspace-shell"}
      >
        {!standaloneDraft && <BankNavigation state={sessionState} navigateRole={navigateRole} />}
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
